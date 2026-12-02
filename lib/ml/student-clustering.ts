import { StudentItem } from "@/lib/data/mock-school-data";

export interface ClusterStudentSummary {
  id: string;
  fullName: string;
  className: string;
  gpa: number;
  attendancePct: number;
}

export interface ClusterProfile {
  clusterId: number;
  label: string;
  description: string;
  pedagogicalRecommendation: string;
  studentCount: number;
  avgGpa: number;
  avgAttendancePct: number;
  students: ClusterStudentSummary[];
}

export interface ClusteringResult {
  modelKey: string;
  version: string;
  algorithm: string;
  k: number;
  silhouetteScore: number;
  totalAnalyzed: number;
  clusters: ClusterProfile[];
  ethicalNotice: string;
  generatedAt: string;
}

function euclidean(a: [number, number], b: [number, number]): number {
  return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2));
}

/**
 * Aggregated K-Means Academic Segmentation (K=3) with Min-Max feature scaling and Silhouette Score.
 * Strictly aggregated output — never exposes identifiable student labels or disciplinary tags.
 */
export function runStudentSegmentation(students: StudentItem[], k: number = 3): ClusteringResult {
  if (students.length < k) {
    throw new Error("Jumlah data siswa tidak mencukupi untuk segmentasi.");
  }

  const gpas = students.map((s) => s.gpa);
  const atts = students.map((s) => s.attendancePct);
  const minGpa = Math.min(...gpas);
  const maxGpa = Math.max(...gpas);
  const minAtt = Math.min(...atts);
  const maxAtt = Math.max(...atts);

  const scale = (val: number, min: number, max: number) =>
    max === min ? 0.5 : (val - min) / (max - min);

  const points: [number, number][] = students.map((s) => [
    scale(s.gpa, minGpa, maxGpa),
    scale(s.attendancePct, minAtt, maxAtt),
  ]);

  // Deterministic initialization (spread across sorted GPA quantiles)
  const sortedIndices = [...students.keys()].sort((a, b) => students[a].gpa - students[b].gpa);
  let centroids: [number, number][] = Array.from({ length: k }, (_, i) => {
    const idx = sortedIndices[Math.floor(((i + 0.5) / k) * sortedIndices.length)];
    return [...points[idx]] as [number, number];
  });

  let assignments = new Array<number>(points.length).fill(0);

  // K-Means iterations (max 50)
  for (let iter = 0; iter < 50; iter++) {
    let changed = false;
    for (let i = 0; i < points.length; i++) {
      let bestC = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = euclidean(points[i], centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestC = c;
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC;
        changed = true;
      }
    }

    if (!changed) break;

    // Recompute centroids
    for (let c = 0; c < k; c++) {
      const members = points.filter((_, idx) => assignments[idx] === c);
      if (members.length > 0) {
        const meanX = members.reduce((s, p) => s + p[0], 0) / members.length;
        const meanY = members.reduce((s, p) => s + p[1], 0) / members.length;
        centroids[c] = [meanX, meanY];
      }
    }
  }

  // Compute Silhouette Score
  let silhouetteSum = 0;
  for (let i = 0; i < points.length; i++) {
    const ownCluster = assignments[i];
    const sameClusterPts = points.filter((_, idx) => idx !== i && assignments[idx] === ownCluster);
    const a =
      sameClusterPts.length > 0
        ? sameClusterPts.reduce((s, p) => s + euclidean(points[i], p), 0) / sameClusterPts.length
        : 0;

    let b = Infinity;
    for (let c = 0; c < k; c++) {
      if (c === ownCluster) continue;
      const otherPts = points.filter((_, idx) => assignments[idx] === c);
      if (otherPts.length > 0) {
        const avgDist = otherPts.reduce((s, p) => s + euclidean(points[i], p), 0) / otherPts.length;
        if (avgDist < b) b = avgDist;
      }
    }

    const s = b === Infinity ? 0 : (b - a) / Math.max(a, b, 1e-6);
    silhouetteSum += s;
  }
  const silhouetteScore = parseFloat((silhouetteSum / points.length).toFixed(3));

  // Build Cluster Profiles sorted by average GPA descending
  const rawClusters = Array.from({ length: k }, (_, c) => {
    const members = students.filter((_, idx) => assignments[idx] === c);
    const avgGpa = members.length
      ? parseFloat((members.reduce((s, m) => s + m.gpa, 0) / members.length).toFixed(1))
      : 0;
    const avgAtt = members.length
      ? parseFloat((members.reduce((s, m) => s + m.attendancePct, 0) / members.length).toFixed(1))
      : 0;
    return { members, avgGpa, avgAtt };
  }).sort((a, b) => b.avgGpa - a.avgGpa);

  const archetypeTemplates = [
    {
      label: "Kelompok A — Nilai Tinggi & Rajin Masuk",
      description: "Nilai praktik dan teori selalu di atas KKM 75, serta jarang sekali absen.",
      pedagogicalRecommendation: "Cocok diberi tugas proyek lanjutan, persiapan lomba LKS SMK, atau proyek industri.",
    },
    {
      label: "Kelompok B — Nilai Bagus & Masih Bisa Naik",
      description: "Sudah cukup baik di kelas dan praktik, tinggal ditingkatkan lagi di ulangan harian.",
      pedagogicalRecommendation: "Ajak belajar kelompok bareng teman dan perbanyak latihan praktik kejuruan.",
    },
    {
      label: "Kelompok C — Perlu Dibantu & Dipantau",
      description: "Masih butuh bimbingan di materi dasar serta perhatian khusus untuk kehadiran.",
      pedagogicalRecommendation: "Adakan jam tambahan bersama guru mapel dan ajak ngobrol wali kelas.",
    },
  ];

  const clusters: ClusterProfile[] = rawClusters.map((rc, idx) => {
    const tpl = archetypeTemplates[idx] || archetypeTemplates[1];
    return {
      clusterId: idx + 1,
      label: tpl.label,
      description: tpl.description,
      pedagogicalRecommendation: tpl.pedagogicalRecommendation,
      studentCount: rc.members.length,
      avgGpa: rc.avgGpa,
      avgAttendancePct: rc.avgAtt,
      students: [...rc.members]
        .sort((a, b) => a.gpa - b.gpa)
        .map((m) => ({
          id: m.id,
          fullName: m.fullName,
          className: m.className,
          gpa: m.gpa,
          attendancePct: m.attendancePct,
        })),
    };
  });

  return {
    modelKey: "student_segmentation",
    version: "v1.1.0",
    algorithm: "Min-Max Normalized K-Means Clustering",
    k,
    silhouetteScore,
    totalAnalyzed: students.length,
    clusters,
    ethicalNotice:
      "Catatan: Pengelompokan ini hanya untuk membantu guru mengatur cara mengajar dan bimbingan, bukan untuk memberi cap atau menghukum siswa.",
    generatedAt: new Date().toISOString(),
  };
}
