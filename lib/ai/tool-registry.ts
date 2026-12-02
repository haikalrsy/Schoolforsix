import {
  INITIAL_CLASSES,
  INITIAL_ACHIEVEMENTS,
  PARENT_CHILD_LINKS,
} from "@/lib/data/mock-school-data";
import {
  getStudents,
  getTeachers,
  getAcademicRecords,
  getFacilities,
  getFacilityReports,
} from "@/lib/data/runtime-store";
import { ToolName, ANALYTICS_TOOLS } from "@/types/ai";
import { SessionUser } from "@/types/rbac";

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

async function getTeacherAssignedClasses(user: SessionUser): Promise<string[]> {
  const teachers = await getTeachers();
  const teacher = teachers.find(
    (t) => t.id === user.profileId || t.email.toLowerCase() === user.email.toLowerCase()
  );
  return teacher ? teacher.assignedClasses : ["XI-RPL-1", "X-DKV-1", "XII-RPL-1"];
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
    const liveReports = await getFacilityReports();

    switch (toolName) {
      case "get_student_statistics": {
        let students = [...(await getStudents())];
        if (parameters.gradeLevel) {
          students = students.filter((s) => s.gradeLevel === Number(parameters.gradeLevel));
        }
        if (parameters.academicStatus) {
          students = students.filter((s) => s.academicStatus === parameters.academicStatus);
        }
        if (user.role === "TEACHER") {
          const classes = await getTeacherAssignedClasses(user);
          students = students.filter((s) => classes.includes(s.className));
        } else if (user.role === "PARENT") {
          const childIds = user.profileId ? PARENT_CHILD_LINKS[user.profileId] || [] : [];
          students = students.filter((s) => childIds.includes(s.id));
        } else if (user.role === "STUDENT") {
          students = students.filter((s) => s.id === user.profileId || s.email.toLowerCase() === user.email.toLowerCase());
        }

        const byGrade = [10, 11, 12].map((g) => ({
          grade: g,
          count: students.filter((s) => s.gradeLevel === g).length,
        }));
        const byMajor = ["BR", "MP", "AK", "DKV", "RPL"].map((m) => ({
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
        let records = [...(await getAcademicRecords())];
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
          const classes = await getTeacherAssignedClasses(user);
          records = records.filter((r) => classes.includes(r.className));
        } else if (user.role === "STUDENT") {
          records = records.filter((r) => r.studentId === user.profileId);
        } else if (user.role === "PARENT") {
          const childIds = user.profileId ? PARENT_CHILD_LINKS[user.profileId] || [] : [];
          records = records.filter((r) => childIds.includes(r.studentId));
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
        let reports = [...liveReports];
        if (parameters.status && parameters.status !== "SEMUA") {
          reports = reports.filter((r) => r.status === parameters.status);
        }
        if (parameters.urgency && parameters.urgency !== "SEMUA") {
          reports = reports.filter((r) => r.urgency === parameters.urgency);
        }

        const byStatus = ["PENDING", "INVESTIGATING", "REPAIRED", "REJECTED"].map((s) => ({
          status: s,
          count: liveReports.filter((r) => r.status === s).length,
        }));
        const byUrgency = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((u) => ({
          urgency: u,
          count: liveReports.filter((r) => r.urgency === u).length,
        }));

        return {
          success: true,
          data: { total: reports.length, byStatus, byUrgency, reports: reports.slice(0, 10) },
          rowCount: reports.length,
          executionMs: Date.now() - start,
        };
      }

      case "get_facility_condition_summary": {
        const facilities = await getFacilities();
        const good = facilities.filter((f) => f.conditionStatus === "GOOD").length;
        const minor = facilities.filter((f) => f.conditionStatus === "MINOR_DAMAGE").length;
        const heavy = facilities.filter((f) => f.conditionStatus === "HEAVY_DAMAGE").length;
        const total = facilities.length;
        return {
          success: true,
          data: {
            total,
            good,
            minorDamage: minor,
            heavyDamage: heavy,
            healthPct: parseFloat(((good / total) * 100).toFixed(1)),
            openReports: liveReports.filter((r) => ["PENDING", "INVESTIGATING"].includes(r.status)).length,
          },
          rowCount: total,
          executionMs: Date.now() - start,
        };
      }

      case "get_class_performance": {
        let classes = [...INITIAL_CLASSES];
        if (parameters.gradeLevel) {
          classes = classes.filter((c) => c.gradeLevel === Number(parameters.gradeLevel));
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
        let records = [...(await getAcademicRecords())];
        if (user.role === "TEACHER") {
          const classes = await getTeacherAssignedClasses(user);
          records = records.filter((r) => classes.includes(r.className));
        } else if (user.role === "STUDENT") {
          records = records.filter((r) => r.studentId === user.profileId);
        } else if (user.role === "PARENT") {
          const childIds = user.profileId ? PARENT_CHILD_LINKS[user.profileId] || [] : [];
          records = records.filter((r) => childIds.includes(r.studentId));
        }
        const subjectAverages: Record<string, number[]> = {};
        for (const rec of records) {
          if (!subjectAverages[rec.subjectName]) subjectAverages[rec.subjectName] = [];
          subjectAverages[rec.subjectName].push(rec.score);
        }

        const subjects = Object.entries(subjectAverages).map(([name, arr]) => ({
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
          { type: "ACHIEVEMENT", title: "Juara 1 LKS Web Technologies DKI Jakarta", actor: "Ahmad Fadhil Pratama", time: "10 mnt lalu" },
          { type: "ACADEMIC", title: "Input Nilai PAS Matematika XI-RPL-1", actor: "Reni, S.Pd.", time: "45 mnt lalu" },
          { type: "FACILITY", title: "Laporan Kran Rusak Toilet Gedung B", actor: "Ahmad Fadhil Pratama", time: "2 jam lalu" },
          { type: "ACADEMIC", title: "Input Nilai PAS DKV XI-DKV-1", actor: "Kukuh Pribadi, S.Pd.", time: "3 jam lalu" },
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
