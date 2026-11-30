import {
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
  INITIAL_CLASSES,
  INITIAL_ACADEMIC_RECORDS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_FACILITIES,
  INITIAL_FACILITY_REPORTS,
  INITIAL_SUBJECTS,
} from "@/lib/data/mock-school-data";
import { ToolName } from "@/types/ai";
import { SessionUser } from "@/types/rbac";
import { ANALYTICS_TOOLS } from "@/types/ai";

export interface ToolResult {
  success: boolean;
  data: unknown;
  error?: string;
  rowCount?: number;
  executionMs?: number;
}

function checkToolPermission(toolName: ToolName, user: SessionUser): boolean {
  const tool = ANALYTICS_TOOLS.find((t) => t.name === toolName);
  if (!tool) return false;
  if (user.role === "SUPER_ADMIN") return true;
  return tool.requiredRoles.includes(user.role);
}

export async function executeAnalyticsTool(
  toolName: ToolName,
  parameters: Record<string, unknown>,
  user: SessionUser
): Promise<ToolResult> {
  const start = Date.now();

  if (!checkToolPermission(toolName, user)) {
    return {
      success: false,
      data: null,
      error: `Akses ditolak: Peran ${user.role} tidak diizinkan menjalankan alat analitik "${toolName}".`,
      executionMs: Date.now() - start,
    };
  }

  try {
    switch (toolName) {
      case "get_student_statistics": {
        let students = [...INITIAL_STUDENTS];
        if (parameters.gradeLevel) {
          students = students.filter((s) => s.gradeLevel === parameters.gradeLevel);
        }
        if (parameters.academicStatus) {
          students = students.filter((s) => s.academicStatus === parameters.academicStatus);
        }
        if (user.role === "TEACHER") {
          students = students.filter((s) => ["XI-MIPA-2", "X-MIPA-1", "XII-MIPA-1"].includes(s.className));
        }

        const byGrade = [10, 11, 12].map((g) => ({
          grade: g,
          count: students.filter((s) => s.gradeLevel === g).length,
        }));
        const byMajor = ["MIPA", "IPS"].map((m) => ({
          major: m,
          count: students.filter((s) => s.major === m).length,
        }));

        return {
          success: true,
          data: {
            total: students.length,
            active: students.filter((s) => s.academicStatus === "Aktif").length,
            byGrade,
            byMajor,
          },
          rowCount: students.length,
          executionMs: Date.now() - start,
        };
      }

      case "get_average_academic_score": {
        let records = [...INITIAL_ACADEMIC_RECORDS];
        if (parameters.subjectName) {
          records = records.filter((r) =>
            r.subjectName.toLowerCase().includes(String(parameters.subjectName).toLowerCase())
          );
        }
        if (parameters.className) {
          records = records.filter((r) =>
            r.className.toLowerCase().includes(String(parameters.className).toLowerCase())
          );
        }
        if (parameters.assessmentType) {
          records = records.filter((r) => r.assessmentType === parameters.assessmentType);
        }
        if (user.role === "TEACHER") {
          records = records.filter((r) => ["XI-MIPA-2", "X-MIPA-1", "XII-MIPA-1"].includes(r.className));
        }

        const scores = records.map((r) => r.score);
        const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
        const passing = scores.filter((s) => s >= 75).length;

        return {
          success: true,
          data: {
            average: parseFloat(avg.toFixed(1)),
            highest: scores.length ? Math.max(...scores) : 0,
            lowest: scores.length ? Math.min(...scores) : 0,
            passingCount: passing,
            passingRate: scores.length ? parseFloat(((passing / scores.length) * 100).toFixed(1)) : 0,
            totalRecords: records.length,
            context: { subjectName: parameters.subjectName, className: parameters.className },
          },
          rowCount: records.length,
          executionMs: Date.now() - start,
        };
      }

      case "get_academic_trend": {
        const data = {
          labels: ["Sem 1 2022/2023", "Sem 2 2022/2023", "Sem 1 2023/2024", "Sem 2 2023/2024", "Sem 1 2024/2025"],
          mipa: [76.4, 77.8, 79.1, 81.3, 83.2],
          ips: [74.2, 75.1, 76.5, 78.0, 79.8],
          overall: [75.3, 76.5, 77.8, 79.7, 81.5],
          benchmark: [75, 75, 75, 75, 75],
        };
        return {
          success: true,
          data,
          rowCount: 5,
          executionMs: Date.now() - start,
        };
      }

      case "get_achievement_distribution": {
        let achievements = [...INITIAL_ACHIEVEMENTS];
        if (parameters.category && parameters.category !== "SEMUA") {
          achievements = achievements.filter((a) => a.category === parameters.category);
        }
        if (parameters.level && parameters.level !== "SEMUA") {
          achievements = achievements.filter((a) => a.level === parameters.level);
        }

        const byCategory = ["ACADEMIC", "SCIENCE", "SPORTS", "ARTS"].map((cat) => ({
          category: cat,
          count: INITIAL_ACHIEVEMENTS.filter((a) => a.category === cat).length,
        }));
        const byLevel = ["DISTRICT", "PROVINCE", "NATIONAL", "INTERNATIONAL"].map((lvl) => ({
          level: lvl,
          count: INITIAL_ACHIEVEMENTS.filter((a) => a.level === lvl).length,
        }));

        return {
          success: true,
          data: { total: achievements.length, byCategory, byLevel, achievements: achievements.slice(0, 10) },
          rowCount: achievements.length,
          executionMs: Date.now() - start,
        };
      }

      case "get_facility_report_summary": {
        let reports = [...INITIAL_FACILITY_REPORTS];
        if (parameters.status && parameters.status !== "SEMUA") {
          reports = reports.filter((r) => r.status === parameters.status);
        }
        if (parameters.urgency && parameters.urgency !== "SEMUA") {
          reports = reports.filter((r) => r.urgency === parameters.urgency);
        }

        const byStatus = ["PENDING", "INVESTIGATING", "REPAIRED", "REJECTED"].map((s) => ({
          status: s,
          count: INITIAL_FACILITY_REPORTS.filter((r) => r.status === s).length,
        }));
        const byUrgency = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((u) => ({
          urgency: u,
          count: INITIAL_FACILITY_REPORTS.filter((r) => r.urgency === u).length,
        }));

        return {
          success: true,
          data: { total: reports.length, byStatus, byUrgency, reports: reports.slice(0, 5) },
          rowCount: reports.length,
          executionMs: Date.now() - start,
        };
      }

      case "get_facility_condition_summary": {
        const good = INITIAL_FACILITIES.filter((f) => f.conditionStatus === "GOOD").length;
        const minor = INITIAL_FACILITIES.filter((f) => f.conditionStatus === "MINOR_DAMAGE").length;
        const heavy = INITIAL_FACILITIES.filter((f) => f.conditionStatus === "HEAVY_DAMAGE").length;
        const total = INITIAL_FACILITIES.length;
        return {
          success: true,
          data: {
            total,
            good,
            minorDamage: minor,
            heavyDamage: heavy,
            healthPct: parseFloat(((good / total) * 100).toFixed(1)),
            openReports: INITIAL_FACILITY_REPORTS.filter((r) => ["PENDING", "INVESTIGATING"].includes(r.status)).length,
          },
          rowCount: total,
          executionMs: Date.now() - start,
        };
      }

      case "get_class_performance": {
        let classes = [...INITIAL_CLASSES];
        if (parameters.gradeLevel) {
          classes = classes.filter((c) => c.gradeLevel === parameters.gradeLevel);
        }
        const sortBy = (parameters.sortBy as string) || "averageScore";
        classes.sort((a, b) =>
          sortBy === "studentCount"
            ? b.studentCount - a.studentCount
            : b.averageScore - a.averageScore
        );

        return {
          success: true,
          data: {
            classes: classes.map((c) => ({
              name: c.name,
              gradeLevel: c.gradeLevel,
              major: c.major,
              averageScore: c.averageScore,
              studentCount: c.studentCount,
              homeroomTeacher: c.homeroomTeacher,
            })),
            bestClass: classes[0]?.name,
            bestScore: classes[0]?.averageScore,
          },
          rowCount: classes.length,
          executionMs: Date.now() - start,
        };
      }

      case "get_subject_performance": {
        const subjectAverages: Record<string, number[]> = {};
        for (const rec of INITIAL_ACADEMIC_RECORDS) {
          if (!subjectAverages[rec.subjectName]) subjectAverages[rec.subjectName] = [];
          subjectAverages[rec.subjectName].push(rec.score);
        }

        let subjects = Object.entries(subjectAverages).map(([name, arr]) => ({
          name,
          average: parseFloat((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)),
          count: arr.length,
          belowKKM: arr.filter((s) => s < 75).length,
        }));

        const sortOrder = (parameters.sortOrder as string) || "asc";
        subjects.sort((a, b) =>
          sortOrder === "asc" ? a.average - b.average : b.average - a.average
        );

        return {
          success: true,
          data: { subjects, lowestSubject: subjects[0], highestSubject: subjects[subjects.length - 1] },
          rowCount: subjects.length,
          executionMs: Date.now() - start,
        };
      }

      case "get_recent_activities": {
        const limit = Math.min(Number(parameters.limit) || 5, 20);
        const activities = [
          { type: "ACHIEVEMENT", title: "Medali Emas OSN Fisika", actor: "Ahmad Fadhil Pratama", time: "10 mnt lalu" },
          { type: "ACADEMIC", title: "Input Nilai PAS Matematika XI-MIPA-2", actor: "Siti Rahmawati, S.Pd.", time: "45 mnt lalu" },
          { type: "FACILITY", title: "Laporan Kran Rusak Toilet Gedung B", actor: "Ahmad Fadhil Pratama", time: "2 jam lalu" },
          { type: "ACADEMIC", title: "Input Nilai PAS Fisika XII-MIPA-1", actor: "Drs. Hendro Wibowo", time: "3 jam lalu" },
          { type: "ACHIEVEMENT", title: "Juara 1 Basket O2SN", actor: "Bagus Tri Wicaksono", time: "1 hari lalu" },
        ].slice(0, limit);

        return {
          success: true,
          data: { activities },
          rowCount: activities.length,
          executionMs: Date.now() - start,
        };
      }

      default:
        return {
          success: false,
          data: null,
          error: `Alat analitik "${toolName}" tidak dikenal dalam registri.`,
          executionMs: Date.now() - start,
        };
    }
  } catch (err: unknown) {
    return {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Kesalahan eksekusi alat analitik.",
      executionMs: Date.now() - start,
    };
  }
}
