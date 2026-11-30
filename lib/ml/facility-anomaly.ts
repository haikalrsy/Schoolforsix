import { mean, standardDeviation } from "simple-statistics";
import { FacilityItem, FacilityReportItem } from "@/lib/data/mock-school-data";

export interface FacilityAnomalyResult {
  facilityCode: string;
  facilityName: string;
  category: string;
  location: string;
  incidentCount: number;
  weightedSeverityScore: number;
  zScore: number;
  anomalyScore: number; // Normalized 0 - 1
  severityClassification: "NORMAL" | "ELEVATED" | "ANOMALOUS";
  explanation: string;
  recommendedInspection: string;
  needsHumanVerification: true;
}

const URGENCY_WEIGHT: Record<string, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

/**
 * Statistical Anomaly Detector for facility incident patterns.
 * Uses rolling categorical baseline mean + Z-score + severity weighting.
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
  // Compute weighted severity score per facility
  const facilityScores = facilities.map((fac) => {
    const facReports = reports.filter((r) => r.facilityCode === fac.code);
    const weightedSum = facReports.reduce(
      (sum, r) => sum + (URGENCY_WEIGHT[r.urgency] || 1),
      0
    );
    // Add minor baseline factor for condition status if no open report
    const conditionFactor =
      fac.conditionStatus === "HEAVY_DAMAGE"
        ? 3
        : fac.conditionStatus === "MINOR_DAMAGE"
        ? 1.5
        : 0;

    return {
      fac,
      incidentCount: facReports.length,
      weightedScore: weightedSum + conditionFactor,
      facReports,
    };
  });

  const allWeights = facilityScores.map((s) => s.weightedScore);
  const mu = allWeights.length > 0 ? mean(allWeights) : 0;
  const sigma = allWeights.length > 1 ? Math.max(standardDeviation(allWeights), 0.5) : 1;

  const results: FacilityAnomalyResult[] = facilityScores.map((item) => {
    const zScore = (item.weightedScore - mu) / sigma;
    // Sigmoid-like normalization to 0..1 anomaly score
    const anomalyScore = parseFloat((1 / (1 + Math.exp(-zScore))).toFixed(3));

    let severityClassification: "NORMAL" | "ELEVATED" | "ANOMALOUS" = "NORMAL";
    if (zScore >= 1.5 || item.weightedScore >= 4) {
      severityClassification = "ANOMALOUS";
    } else if (zScore >= 0.5 || item.incidentCount > 0) {
      severityClassification = "ELEVATED";
    }

    const explanation =
      item.incidentCount > 0
        ? `Terdapat ${item.incidentCount} laporan insiden aktif dengan skor urgensi tertimbang ${item.weightedScore.toFixed(1)} (Z-score: ${zScore.toFixed(2)} terhadap rerata sekolah ${mu.toFixed(2)}).`
        : item.fac.conditionStatus !== "GOOD"
        ? `Status kondisi tercatat ${item.fac.conditionStatus} namun belum ada laporan insiden baru.`
        : `Pola insiden berada dalam batas normal (Z-score: ${zScore.toFixed(2)}).`;

    const recommendedInspection =
      severityClassification === "ANOMALOUS"
        ? `Prioritaskan inspeksi fisik langsung di ${item.fac.location} dalam 24 jam ke depan untuk verifikasi kondisi aktual.`
        : severityClassification === "ELEVATED"
        ? `Jadwalkan pengecekan rutin oleh teknisi sarpras pada minggu ini.`
        : `Pertahankan jadwal pemeliharaan berkala standar.`;

    return {
      facilityCode: item.fac.code,
      facilityName: item.fac.name,
      category: item.fac.category,
      location: item.fac.location,
      incidentCount: item.incidentCount,
      weightedSeverityScore: parseFloat(item.weightedScore.toFixed(2)),
      zScore: parseFloat(zScore.toFixed(2)),
      anomalyScore,
      severityClassification,
      explanation,
      recommendedInspection,
      needsHumanVerification: true,
    };
  });

  // Sort highest anomaly score first
  results.sort((a, b) => b.anomalyScore - a.anomalyScore);

  return {
    modelKey: "facility_anomaly_detector",
    version: "v1.0.4",
    algorithm: "Categorical Z-Score & Severity-Weighted Outlier Detection",
    baselineMeanSeverity: parseFloat(mu.toFixed(3)),
    baselineStdSeverity: parseFloat(sigma.toFixed(3)),
    anomalies: results,
    generatedAt: new Date().toISOString(),
  };
}
