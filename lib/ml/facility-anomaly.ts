import { mean, standardDeviation } from "simple-statistics";
import { FacilityItem, FacilityReportItem } from "@/lib/data/mock-school-data";

export interface FacilityReportSummaryItem {
  id: string;
  title: string;
  description: string;
  urgency: string;
  status: string;
  reporterName: string;
}

export interface FacilityAnomalyResult {
  facilityCode: string;
  facilityName: string;
  category: string;
  location: string;
  conditionStatus: string;
  incidentCount: number;
  openIncidentCount: number;
  weightedSeverityScore: number;
  zScore: number;
  anomalyScore: number; // Normalized 0 - 1
  severityClassification: "NORMAL" | "ELEVATED" | "ANOMALOUS";
  explanation: string;
  recommendedInspection: string;
  reports: FacilityReportSummaryItem[];
  needsHumanVerification: true;
}

const URGENCY_WEIGHT: Record<string, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

const STATUS_MULTIPLIER: Record<FacilityReportItem["status"], number> = {
  PENDING: 1.0,
  INVESTIGATING: 0.9,
  REPAIRED: 0.25,
  REJECTED: 0,
};

/**
 * Statistical Anomaly Detector for facility incident patterns.
 * Uses rolling categorical baseline mean + Z-score + status & urgency weighting.
 * Never automatically confirms physical damage; flags for human inspection.
 */
export function detectFacilityAnomalies(
  facilities: FacilityItem[],
  reports: FacilityReportItem[]
): {
  modelKey: string;
  version: string;
  algorithm: string;
  baselineMeanSeverity: number;
  baselineStdSeverity: number;
  anomalies: FacilityAnomalyResult[];
  generatedAt: string;
} {
  const facilityScores = facilities.map((fac) => {
    const facReports = reports.filter((r) => r.facilityCode === fac.code);
    const openReports = facReports.filter(
      (r) => r.status === "PENDING" || r.status === "INVESTIGATING"
    );

    const weightedSum = facReports.reduce((sum, r) => {
      const urgW = URGENCY_WEIGHT[r.urgency] || 1;
      const statusM = STATUS_MULTIPLIER[r.status] ?? 1;
      return sum + urgW * statusM;
    }, 0);

    const conditionFactor =
      fac.conditionStatus === "HEAVY_DAMAGE"
        ? 3
        : fac.conditionStatus === "MINOR_DAMAGE"
        ? 1.5
        : 0;

    return {
      fac,
      facReports,
      incidentCount: facReports.length,
      openIncidentCount: openReports.length,
      weightedScore: weightedSum + conditionFactor,
    };
  });

  const allWeights = facilityScores.map((s) => s.weightedScore);
  const mu = allWeights.length > 0 ? mean(allWeights) : 0;
  const sigma = allWeights.length > 1 ? Math.max(standardDeviation(allWeights), 0.5) : 1;

  const results: FacilityAnomalyResult[] = facilityScores.map((item) => {
    const zScore = (item.weightedScore - mu) / sigma;
    const anomalyScore = parseFloat((1 / (1 + Math.exp(-zScore))).toFixed(3));

    let severityClassification: "NORMAL" | "ELEVATED" | "ANOMALOUS" = "NORMAL";
    if (zScore >= 1.2 || item.weightedScore >= 4) {
      severityClassification = "ANOMALOUS";
    } else if (zScore >= 0.4 || item.openIncidentCount > 0) {
      severityClassification = "ELEVATED";
    }

    const reportTitles = item.facReports.map((r) => r.title).join(", ");
    const explanation =
      item.openIncidentCount > 0
        ? `Ada ${item.openIncidentCount} laporan kerusakan yang masih aktif: ${reportTitles}.`
        : item.incidentCount > 0
        ? `Pernah dilaporkan: ${reportTitles} (sudah ditangani).`
        : item.fac.conditionStatus !== "GOOD"
        ? `Status fasilitas tercatat ${item.fac.conditionStatus === "HEAVY_DAMAGE" ? "Rusak Berat" : "Rusak Ringan"} dan perlu pengecekan.`
        : "Tidak ada keluhan atau kerusakan yang dilaporkan.";

    const recommendedInspection =
      severityClassification === "ANOMALOUS"
        ? `Segera kirim petugas sarpras ke ${item.fac.location} untuk memeriksa dan memperbaiki laporan kerusakan.`
        : severityClassification === "ELEVATED"
        ? `Jadwalkan pengecekan rutin di ${item.fac.location} dalam 2–3 hari ke depan.`
        : "Kondisi aman, cukup pantau saat inspeksi berkala.";

    return {
      facilityCode: item.fac.code,
      facilityName: item.fac.name,
      category: item.fac.category,
      location: item.fac.location,
      conditionStatus: item.fac.conditionStatus,
      incidentCount: item.incidentCount,
      openIncidentCount: item.openIncidentCount,
      weightedSeverityScore: parseFloat(item.weightedScore.toFixed(2)),
      zScore: parseFloat(zScore.toFixed(2)),
      anomalyScore,
      severityClassification,
      explanation,
      recommendedInspection,
      reports: item.facReports.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        urgency: r.urgency,
        status: r.status,
        reporterName: r.reporterName,
      })),
      needsHumanVerification: true,
    };
  });

  results.sort((a, b) => b.anomalyScore - a.anomalyScore);

  return {
    modelKey: "facility_anomaly_detector",
    version: "v1.1.0",
    algorithm: "Status-Weighted Categorical Z-Score & Sigmoid Outlier Detection",
    baselineMeanSeverity: parseFloat(mu.toFixed(3)),
    baselineStdSeverity: parseFloat(sigma.toFixed(3)),
    anomalies: results,
    generatedAt: new Date().toISOString(),
  };
}
