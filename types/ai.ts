import { z } from "zod";

// ==========================================
// AI Message & Conversation Types
// ==========================================

export interface AiMessage {
  role: "user" | "assistant" | "system" | "tool";
  content: string | null;
  tool_call_id?: string;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
}

export interface SchoolMindVisualization {
  type: "line" | "bar" | "doughnut" | "table";
  title: string;
  labels: string[];
  series: Array<{ name: string; data: number[] }>;
  tableHeaders?: string[];
  tableRows?: string[][];
}

export interface SchoolMindSource {
  type: "database_table" | "document" | "calculated";
  name: string;
  count?: number;
  description?: string;
}

export interface SchoolMindResponse {
  answer: string;
  intent: string;
  insights: string[];
  visualization?: SchoolMindVisualization;
  sources: SchoolMindSource[];
  limitations: string[];
  generated_at: string;
}

// ==========================================
// Analytics Tool Definitions & Registry
// ==========================================

export type ToolName =
  | "get_student_statistics"
  | "get_average_academic_score"
  | "get_academic_trend"
  | "get_achievement_distribution"
  | "get_facility_report_summary"
  | "get_facility_condition_summary"
  | "get_class_performance"
  | "get_subject_performance"
  | "get_recent_activities";

export interface ToolDefinition {
  name: ToolName;
  description: string;
  parameters: Record<string, unknown>;
  requiredRoles: string[];
  auditLog: boolean;
}

export const ANALYTICS_TOOLS: ToolDefinition[] = [
  {
    name: "get_student_statistics",
    description: "Mendapatkan statistik agregat jumlah siswa, distribusi per jenjang kelas, jurusan, dan status keaktifan.",
    parameters: {
      type: "object",
      properties: {
        gradeLevel: { type: "number", description: "Filter per jenjang kelas (10, 11, atau 12). Kosongkan untuk semua kelas." },
        academicStatus: { type: "string", description: "Filter status (Aktif, Alumni, Pindah)" },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF", "STUDENT", "PARENT"],
    auditLog: false,
  },
  {
    name: "get_average_academic_score",
    description: "Menghitung rata-rata nilai akademik berdasarkan mata pelajaran, kelas, atau jenis penilaian.",
    parameters: {
      type: "object",
      properties: {
        subjectName: { type: "string", description: "Nama mata pelajaran spesifik (opsional)" },
        className: { type: "string", description: "Nama kelas (contoh: XI-MIPA-2)" },
        assessmentType: { type: "string", enum: ["UH1", "UH2", "PTS", "PAS"], description: "Jenis penilaian" },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "STUDENT", "PARENT"],
    auditLog: false,
  },
  {
    name: "get_academic_trend",
    description: "Mendapatkan data tren nilai akademik antar-semester untuk visualisasi grafik garis.",
    parameters: {
      type: "object",
      properties: {
        major: { type: "string", enum: ["MIPA", "IPS", "SEMUA"], description: "Jurusan yang akan dianalisis" },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "STUDENT", "PARENT"],
    auditLog: false,
  },
  {
    name: "get_achievement_distribution",
    description: "Mendapatkan distribusi prestasi siswa berdasarkan kategori, tingkat, dan periode waktu.",
    parameters: {
      type: "object",
      properties: {
        category: { type: "string", enum: ["ACADEMIC", "SPORTS", "ARTS", "SCIENCE", "SEMUA"] },
        level: { type: "string", enum: ["DISTRICT", "PROVINCE", "NATIONAL", "INTERNATIONAL", "SEMUA"] },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF", "STUDENT", "PARENT"],
    auditLog: false,
  },
  {
    name: "get_facility_report_summary",
    description: "Merangkum laporan kerusakan fasilitas berdasarkan status dan tingkat urgensi.",
    parameters: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["PENDING", "INVESTIGATING", "REPAIRED", "REJECTED", "SEMUA"] },
        urgency: { type: "string", enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL", "SEMUA"] },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"],
    auditLog: false,
  },
  {
    name: "get_facility_condition_summary",
    description: "Mendapatkan ringkasan kondisi seluruh fasilitas sekolah (baik, rusak ringan, rusak berat).",
    parameters: { type: "object", properties: {}, required: [] },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "ADMIN_STAFF", "STUDENT", "PARENT"],
    auditLog: false,
  },
  {
    name: "get_class_performance",
    description: "Membandingkan kinerja akademik antar kelas berdasarkan rata-rata nilai.",
    parameters: {
      type: "object",
      properties: {
        gradeLevel: { type: "number", description: "Filter per jenjang" },
        sortBy: { type: "string", enum: ["averageScore", "studentCount"], description: "Urutan hasil" },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL"],
    auditLog: false,
  },
  {
    name: "get_subject_performance",
    description: "Menganalisis kinerja rata-rata nilai per mata pelajaran dan mengidentifikasi mapel dengan nilai terendah.",
    parameters: {
      type: "object",
      properties: {
        sortOrder: { type: "string", enum: ["asc", "desc"], description: "Urutan: asc = nilai terendah dahulu" },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "TEACHER", "STUDENT", "PARENT"],
    auditLog: false,
  },
  {
    name: "get_recent_activities",
    description: "Mendapatkan log aktivitas terkini di sistem (nilai masuk, laporan fasilitas, prestasi baru).",
    parameters: {
      type: "object",
      properties: {
        limit: { type: "number", description: "Jumlah aktivitas (maks 20)", default: 5 },
      },
      required: [],
    },
    requiredRoles: ["SUPER_ADMIN", "SCHOOL_PRINCIPAL"],
    auditLog: false,
  },
];

// Zod schema to validate AI response structure
export const SchoolMindResponseSchema = z.object({
  answer: z.string().min(1),
  intent: z.string(),
  insights: z.array(z.string()),
  visualization: z
    .object({
      type: z.enum(["line", "bar", "doughnut", "table"]),
      title: z.string(),
      labels: z.array(z.string()),
      series: z.array(z.object({ name: z.string(), data: z.array(z.number()) })),
    })
    .optional(),
  sources: z.array(z.object({ type: z.string(), name: z.string(), count: z.number().optional() })),
  limitations: z.array(z.string()),
  generated_at: z.string(),
});
