import bcrypt from "bcryptjs";
import prisma from "@/lib/db/prisma";
import {
  AcademicRecordItem,
  FacilityItem,
  FacilityReportItem,
  INITIAL_SCHOOL,
  StudentItem,
  TeacherItem,
} from "@/lib/data/mock-school-data";
import { chunkText, KnowledgeDoc } from "@/lib/rag/knowledge-store";

export type AuditActionType =
  | "LOGIN"
  | "LOGOUT"
  | "AI_PROMPT"
  | "RAG_SEARCH"
  | "UPLOAD_DOC"
  | "FACILITY_REPORT"
  | "FACILITY_UPDATE"
  | "STUDENT_CRUD"
  | "USER_CRUD"
  | "ACADEMIC_CRUD"
  | "FACILITY_CRUD"
  | "TRYOUT_SUBMIT"
  | "ML_RUN"
  | "EXPORT";

export interface TryoutAttemptRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  major: string;
  mode: "TKA" | "SNBT";
  subtestId: string;
  subtestName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  categoryLabel: string;
  targetPtn?: string;
  targetProdi?: string;
  targetPassingScore?: number;
  attemptedAt: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: AuditActionType;
  resource: string;
  details: string;
  ip: string;
}

function formatWibTimestamp(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  return `${formatter.format(date)} WIB`;
}

export function computeLetterGrade(score: number): string {
  if (score >= 90) return "A";
  if (score >= 82) return "A-";
  if (score >= 76) return "B+";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  return "D";
}

function parseNumericId(id: string): bigint | null {
  return /^\d+$/.test(id) ? BigInt(id) : null;
}

let cachedSchoolId: bigint | null = null;
async function getSchoolId(): Promise<bigint> {
  if (cachedSchoolId) return cachedSchoolId;
  const school = await prisma.school.findFirst({
    where: { npsn: INITIAL_SCHOOL.npsn },
    select: { id: true },
  });
  if (school) {
    cachedSchoolId = school.id;
    return school.id;
  }
  const anySchool = await prisma.school.findFirst({ select: { id: true } });
  if (anySchool) {
    cachedSchoolId = anySchool.id;
    return anySchool.id;
  }
  const created = await prisma.school.create({
    data: {
      npsn: INITIAL_SCHOOL.npsn,
      name: INITIAL_SCHOOL.name,
      address: INITIAL_SCHOOL.address,
      phone: INITIAL_SCHOOL.phone,
      email: INITIAL_SCHOOL.email,
      status: "active",
    },
  });
  cachedSchoolId = created.id;
  return created.id;
}

async function getActiveAcademicYearId(schoolId: bigint): Promise<bigint> {
  const ay = await prisma.academicYear.findFirst({
    where: { schoolId, isActive: true },
    select: { id: true },
  });
  if (ay) return ay.id;
  const created = await prisma.academicYear.create({
    data: {
      schoolId,
      name: "2024/2025",
      semester: "ODD",
      isActive: true,
      startDate: new Date("2024-07-15"),
      endDate: new Date("2025-06-20"),
    },
  });
  return created.id;
}

async function ensureClassId(schoolId: bigint, className: string, gradeLevel: number, major: string): Promise<bigint> {
  const academicYearId = await getActiveAcademicYearId(schoolId);
  const existing = await prisma.class.findFirst({
    where: { schoolId, academicYearId, name: className },
    select: { id: true },
  });
  if (existing) return existing.id;
  const created = await prisma.class.create({
    data: { schoolId, academicYearId, name: className, gradeLevel, major },
  });
  return created.id;
}

// ==========================================
// STUDENTS
// ==========================================
function mapStudentRow(sp: {
  id: bigint;
  externalId: string | null;
  nisn: string;
  nis: string;
  gender: string;
  birthDate: Date;
  birthPlace: string | null;
  academicStatus: string;
  gpa: unknown;
  attendancePct: unknown;
  user: { fullName: string; email: string };
  classStudents: Array<{ class: { name: string; gradeLevel: number; major: string | null } }>;
}): StudentItem {
  const cls = sp.classStudents[0]?.class;
  return {
    id: sp.externalId || sp.id.toString(),
    nisn: sp.nisn,
    nis: sp.nis,
    fullName: sp.user.fullName,
    gender: sp.gender === "F" ? "F" : "M",
    birthDate: sp.birthDate.toISOString().split("T")[0],
    birthPlace: sp.birthPlace || "Jakarta",
    className: cls?.name || "X-RPL-1",
    gradeLevel: cls?.gradeLevel || 10,
    major: cls?.major || "RPL",
    academicStatus: sp.academicStatus,
    email: sp.user.email,
    gpa: Number(sp.gpa ?? 82),
    attendancePct: Number(sp.attendancePct ?? 95),
  };
}

export async function getStudents(): Promise<StudentItem[]> {
  const rows = await prisma.studentProfile.findMany({
    include: {
      user: { select: { fullName: true, email: true } },
      classStudents: {
        include: { class: { select: { name: true, gradeLevel: true, major: true } } },
        take: 1,
      },
    },
    orderBy: { id: "asc" },
  });
  return rows.map(mapStudentRow);
}

export async function addStudent(student: StudentItem): Promise<StudentItem> {
  const schoolId = await getSchoolId();
  const passwordHash = await bcrypt.hash("Student@46", 10);
  const email = student.email || `${student.nisn}@student.smkn46jkt.sch.id`;

  const user = await prisma.user.upsert({
    where: { email },
    update: { fullName: student.fullName },
    create: {
      schoolId,
      email,
      fullName: student.fullName,
      passwordHash,
      isActive: true,
    },
  });

  const studentRole = await prisma.role.findUnique({ where: { name: "STUDENT" } });
  if (studentRole) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: studentRole.id } },
      update: {},
      create: { userId: user.id, roleId: studentRole.id },
    });
  }

  const sp = await prisma.studentProfile.create({
    data: {
      externalId: student.id,
      userId: user.id,
      nisn: student.nisn,
      nis: student.nis,
      gender: student.gender,
      birthDate: new Date(student.birthDate || "2008-01-01"),
      birthPlace: student.birthPlace,
      enrollmentYear: 2024 - (student.gradeLevel - 10),
      academicStatus: student.academicStatus || "active",
      gpa: student.gpa,
      attendancePct: student.attendancePct,
    },
  });

  const classId = await ensureClassId(schoolId, student.className, student.gradeLevel, student.major);
  await prisma.classStudent.create({
    data: { classId, studentId: sp.id, status: "enrolled" },
  });

  return { ...student, id: sp.externalId || sp.id.toString() };
}

export async function updateStudent(
  id: string,
  patch: Partial<Omit<StudentItem, "id">>
): Promise<StudentItem | null> {
  const numId = parseNumericId(id);
  const existing = await prisma.studentProfile.findFirst({
    where: numId ? { OR: [{ externalId: id }, { id: numId }] } : { externalId: id },
    include: {
      user: true,
      classStudents: { include: { class: true }, take: 1 },
    },
  });
  if (!existing) return null;

  if (patch.fullName || patch.email) {
    await prisma.user.update({
      where: { id: existing.userId },
      data: {
        ...(patch.fullName ? { fullName: patch.fullName } : {}),
        ...(patch.email ? { email: patch.email } : {}),
      },
    });
  }

  const updated = await prisma.studentProfile.update({
    where: { id: existing.id },
    data: {
      ...(patch.nisn ? { nisn: patch.nisn } : {}),
      ...(patch.nis ? { nis: patch.nis } : {}),
      ...(patch.gender ? { gender: patch.gender } : {}),
      ...(patch.birthDate ? { birthDate: new Date(patch.birthDate) } : {}),
      ...(patch.birthPlace ? { birthPlace: patch.birthPlace } : {}),
      ...(patch.academicStatus ? { academicStatus: patch.academicStatus } : {}),
      ...(patch.gpa !== undefined ? { gpa: patch.gpa } : {}),
      ...(patch.attendancePct !== undefined ? { attendancePct: patch.attendancePct } : {}),
    },
    include: {
      user: { select: { fullName: true, email: true } },
      classStudents: { include: { class: { select: { name: true, gradeLevel: true, major: true } } }, take: 1 },
    },
  });

  if (patch.className) {
    const schoolId = await getSchoolId();
    const classId = await ensureClassId(
      schoolId,
      patch.className,
      patch.gradeLevel ?? updated.classStudents[0]?.class.gradeLevel ?? 10,
      patch.major ?? updated.classStudents[0]?.class.major ?? "RPL"
    );
    await prisma.classStudent.deleteMany({ where: { studentId: existing.id } });
    await prisma.classStudent.create({ data: { classId, studentId: existing.id, status: "enrolled" } });
    const refreshed = await prisma.studentProfile.findUnique({
      where: { id: existing.id },
      include: {
        user: { select: { fullName: true, email: true } },
        classStudents: { include: { class: { select: { name: true, gradeLevel: true, major: true } } }, take: 1 },
      },
    });
    if (refreshed) return mapStudentRow(refreshed);
  }

  return mapStudentRow(updated);
}

export async function deleteStudent(id: string): Promise<StudentItem | null> {
  const numId = parseNumericId(id);
  const existing = await prisma.studentProfile.findFirst({
    where: numId ? { OR: [{ externalId: id }, { id: numId }] } : { externalId: id },
    include: {
      user: { select: { fullName: true, email: true } },
      classStudents: { include: { class: { select: { name: true, gradeLevel: true, major: true } } }, take: 1 },
    },
  });
  if (!existing) return null;

  const mapped = mapStudentRow(existing);
  await prisma.studentProfile.delete({ where: { id: existing.id } });
  return mapped;
}

// ==========================================
// TEACHERS
// ==========================================
export async function getTeachers(): Promise<TeacherItem[]> {
  const rows = await prisma.teacherProfile.findMany({
    include: {
      user: { select: { fullName: true, email: true } },
    },
    orderBy: { id: "asc" },
  });
  return rows.map((t) => ({
    id: t.externalId || t.id.toString(),
    nip: t.nip || "-",
    fullName: t.user.fullName,
    gender: t.gender === "F" ? "F" : "M",
    specialization: t.specialization || "Umum",
    employmentStatus: t.employmentStatus,
    assignedClasses: t.assignedClasses || [],
    email: t.user.email,
    phone: t.phone || "-",
  }));
}

// ==========================================
// ACADEMIC RECORDS
// ==========================================
function mapAcademicRow(r: {
  id: bigint;
  externalId: string | null;
  semester: string;
  assessmentType: string;
  score: unknown;
  letterGrade: string | null;
  assessedAt: Date;
  student: {
    id: bigint;
    externalId: string | null;
    user: { fullName: string };
    classStudents: Array<{ class: { name: string } }>;
  };
  classSubject: {
    class: { name: string; academicYear: { name: string } };
    subject: { name: string };
  };
}): AcademicRecordItem {
  return {
    id: r.externalId || r.id.toString(),
    studentId: r.student.externalId || r.student.id.toString(),
    studentName: r.student.user.fullName,
    className: r.classSubject.class.name || r.student.classStudents[0]?.class.name || "-",
    subjectName: r.classSubject.subject.name,
    assessmentType: r.assessmentType as AcademicRecordItem["assessmentType"],
    score: Number(r.score),
    letterGrade: r.letterGrade || computeLetterGrade(Number(r.score)),
    semester: r.semester,
    academicYear: r.classSubject.class.academicYear.name || "2024/2025",
    assessedAt: r.assessedAt.toISOString().split("T")[0],
  };
}

export async function getAcademicRecords(): Promise<AcademicRecordItem[]> {
  const rows = await prisma.academicRecord.findMany({
    include: {
      student: {
        include: {
          user: { select: { fullName: true } },
          classStudents: { include: { class: { select: { name: true } } }, take: 1 },
        },
      },
      classSubject: {
        include: {
          class: { include: { academicYear: { select: { name: true } } } },
          subject: { select: { name: true } },
        },
      },
    },
    orderBy: { id: "desc" },
  });
  return rows.map(mapAcademicRow);
}

export async function addAcademicRecord(record: AcademicRecordItem): Promise<AcademicRecordItem> {
  const schoolId = await getSchoolId();
  const numSid = parseNumericId(record.studentId);
  const student = await prisma.studentProfile.findFirst({
    where: numSid ? { OR: [{ externalId: record.studentId }, { id: numSid }] } : { externalId: record.studentId },
    include: { classStudents: { include: { class: true }, take: 1 } },
  });
  if (!student) {
    throw new Error(`Siswa dengan ID ${record.studentId} tidak ditemukan di database.`);
  }

  let classId = student.classStudents[0]?.classId;
  if (!classId) {
    classId = await ensureClassId(schoolId, record.className || "X-RPL-1", 10, "RPL");
  }

  const code = record.subjectName
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .slice(0, 24);
  const subject = await prisma.subject.upsert({
    where: { code },
    update: { name: record.subjectName },
    create: { code, name: record.subjectName, category: "GENERAL", passingGrade: 75 },
  });

  const teacher = await prisma.teacherProfile.findFirst({ select: { id: true } });
  if (!teacher) throw new Error("Tidak ada data guru untuk relasi mata pelajaran.");

  const cs = await prisma.classSubject.upsert({
    where: { classId_subjectId: { classId, subjectId: subject.id } },
    update: {},
    create: { classId, subjectId: subject.id, teacherId: teacher.id },
  });

  const created = await prisma.academicRecord.create({
    data: {
      externalId: record.id,
      classSubjectId: cs.id,
      studentId: student.id,
      semester: record.semester,
      assessmentType: record.assessmentType,
      score: record.score,
      letterGrade: record.letterGrade || computeLetterGrade(record.score),
      assessedAt: new Date(record.assessedAt || new Date()),
    },
    include: {
      student: {
        include: {
          user: { select: { fullName: true } },
          classStudents: { include: { class: { select: { name: true } } }, take: 1 },
        },
      },
      classSubject: {
        include: {
          class: { include: { academicYear: { select: { name: true } } } },
          subject: { select: { name: true } },
        },
      },
    },
  });

  return mapAcademicRow(created);
}

export async function updateAcademicRecord(
  id: string,
  patch: Partial<Omit<AcademicRecordItem, "id">>
): Promise<AcademicRecordItem | null> {
  const numId = parseNumericId(id);
  const existing = await prisma.academicRecord.findFirst({
    where: numId ? { OR: [{ externalId: id }, { id: numId }] } : { externalId: id },
  });
  if (!existing) return null;

  const updatedScore = patch.score !== undefined ? patch.score : Number(existing.score);
  const updated = await prisma.academicRecord.update({
    where: { id: existing.id },
    data: {
      ...(patch.semester ? { semester: patch.semester } : {}),
      ...(patch.assessmentType ? { assessmentType: patch.assessmentType } : {}),
      ...(patch.score !== undefined ? { score: patch.score, letterGrade: computeLetterGrade(updatedScore) } : {}),
      ...(patch.assessedAt ? { assessedAt: new Date(patch.assessedAt) } : {}),
    },
    include: {
      student: {
        include: {
          user: { select: { fullName: true } },
          classStudents: { include: { class: { select: { name: true } } }, take: 1 },
        },
      },
      classSubject: {
        include: {
          class: { include: { academicYear: { select: { name: true } } } },
          subject: { select: { name: true } },
        },
      },
    },
  });

  return mapAcademicRow(updated);
}

export async function deleteAcademicRecord(id: string): Promise<AcademicRecordItem | null> {
  const numId = parseNumericId(id);
  const existing = await prisma.academicRecord.findFirst({
    where: numId ? { OR: [{ externalId: id }, { id: numId }] } : { externalId: id },
    include: {
      student: {
        include: {
          user: { select: { fullName: true } },
          classStudents: { include: { class: { select: { name: true } } }, take: 1 },
        },
      },
      classSubject: {
        include: {
          class: { include: { academicYear: { select: { name: true } } } },
          subject: { select: { name: true } },
        },
      },
    },
  });
  if (!existing) return null;

  const mapped = mapAcademicRow(existing);
  await prisma.academicRecord.delete({ where: { id: existing.id } });
  return mapped;
}

// ==========================================
// FACILITIES & REPORTS
// ==========================================
function mapFacilityRow(f: {
  id: bigint;
  externalId: string | null;
  code: string;
  name: string;
  category: string;
  location: string;
  conditionStatus: string;
  capacity: number | null;
  lastInspectedAt: Date | null;
}): FacilityItem {
  return {
    id: f.externalId || f.id.toString(),
    code: f.code,
    name: f.name,
    category: f.category as FacilityItem["category"],
    location: f.location,
    conditionStatus: f.conditionStatus as FacilityItem["conditionStatus"],
    capacity: f.capacity ?? 30,
    lastInspectedAt: (f.lastInspectedAt ?? new Date()).toISOString().split("T")[0],
  };
}

export async function getFacilities(): Promise<FacilityItem[]> {
  const rows = await prisma.facility.findMany({ orderBy: { id: "asc" } });
  return rows.map(mapFacilityRow);
}

export async function addFacility(facility: FacilityItem): Promise<FacilityItem> {
  const schoolId = await getSchoolId();
  const created = await prisma.facility.create({
    data: {
      externalId: facility.id,
      schoolId,
      code: facility.code,
      name: facility.name,
      category: facility.category,
      location: facility.location,
      conditionStatus: facility.conditionStatus,
      capacity: facility.capacity,
      lastInspectedAt: new Date(facility.lastInspectedAt || new Date()),
    },
  });
  return mapFacilityRow(created);
}

export async function updateFacility(
  id: string,
  patch: Partial<Omit<FacilityItem, "id">>
): Promise<FacilityItem | null> {
  const numId = parseNumericId(id);
  const existing = await prisma.facility.findFirst({
    where: numId ? { OR: [{ externalId: id }, { id: numId }] } : { externalId: id },
  });
  if (!existing) return null;

  const updated = await prisma.facility.update({
    where: { id: existing.id },
    data: {
      ...(patch.code ? { code: patch.code } : {}),
      ...(patch.name ? { name: patch.name } : {}),
      ...(patch.category ? { category: patch.category } : {}),
      ...(patch.location ? { location: patch.location } : {}),
      ...(patch.conditionStatus ? { conditionStatus: patch.conditionStatus } : {}),
      ...(patch.capacity !== undefined ? { capacity: patch.capacity } : {}),
      ...(patch.lastInspectedAt ? { lastInspectedAt: new Date(patch.lastInspectedAt) } : {}),
    },
  });
  return mapFacilityRow(updated);
}

export async function deleteFacility(id: string): Promise<FacilityItem | null> {
  const numId = parseNumericId(id);
  const existing = await prisma.facility.findFirst({
    where: numId ? { OR: [{ externalId: id }, { id: numId }] } : { externalId: id },
  });
  if (!existing) return null;
  const mapped = mapFacilityRow(existing);
  await prisma.facility.delete({ where: { id: existing.id } });
  return mapped;
}

function mapFacilityReportRow(r: {
  id: bigint;
  externalId: string | null;
  title: string;
  description: string;
  urgency: string;
  status: string;
  reportedAt: Date;
  resolvedAt: Date | null;
  reporterName: string | null;
  resolutionNotes: string | null;
  facility: { code: string; name: string };
  reporterUser: { fullName: string };
}): FacilityReportItem {
  return {
    id: r.externalId || r.id.toString(),
    facilityCode: r.facility.code,
    facilityName: r.facility.name,
    reporterName: r.reporterName || r.reporterUser.fullName,
    title: r.title,
    description: r.description,
    urgency: r.urgency as FacilityReportItem["urgency"],
    status: r.status as FacilityReportItem["status"],
    reportedAt: r.reportedAt.toISOString(),
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : undefined,
    resolutionNotes: r.resolutionNotes || undefined,
  };
}

export async function getFacilityReports(): Promise<FacilityReportItem[]> {
  const rows = await prisma.facilityReport.findMany({
    include: {
      facility: { select: { code: true, name: true } },
      reporterUser: { select: { fullName: true } },
    },
    orderBy: { reportedAt: "desc" },
  });
  return rows.map(mapFacilityReportRow);
}

export async function addFacilityReport(report: FacilityReportItem): Promise<FacilityReportItem> {
  const facility = await prisma.facility.findFirst({
    where: { code: report.facilityCode },
  });
  if (!facility) throw new Error(`Fasilitas ${report.facilityCode} tidak ditemukan.`);

  const reporter = await prisma.user.findFirst({ select: { id: true } });
  if (!reporter) throw new Error("User pelapor tidak tersedia.");

  const created = await prisma.facilityReport.create({
    data: {
      externalId: report.id,
      facilityId: facility.id,
      reporterUserId: reporter.id,
      reporterName: report.reporterName,
      title: report.title,
      description: report.description,
      urgency: report.urgency,
      status: report.status,
      reportedAt: new Date(report.reportedAt || new Date()),
      resolvedAt: report.resolvedAt ? new Date(report.resolvedAt) : null,
      resolutionNotes: report.resolutionNotes,
    },
    include: {
      facility: { select: { code: true, name: true } },
      reporterUser: { select: { fullName: true } },
    },
  });
  return mapFacilityReportRow(created);
}

export async function updateFacilityReportStatus(
  id: string,
  status: FacilityReportItem["status"],
  resolutionNotes?: string
): Promise<FacilityReportItem | null> {
  const numId = parseNumericId(id);
  const existing = await prisma.facilityReport.findFirst({
    where: numId ? { OR: [{ externalId: id }, { id: numId }] } : { externalId: id },
  });
  if (!existing) return null;

  const updated = await prisma.facilityReport.update({
    where: { id: existing.id },
    data: {
      status,
      ...(resolutionNotes ? { resolutionNotes } : {}),
      ...(status === "REPAIRED" || status === "REJECTED" ? { resolvedAt: new Date() } : {}),
    },
    include: {
      facility: { select: { code: true, name: true } },
      reporterUser: { select: { fullName: true } },
    },
  });
  return mapFacilityReportRow(updated);
}

// ==========================================
// KNOWLEDGE BASE (RAG)
// ==========================================
export async function getKnowledgeDocs(): Promise<KnowledgeDoc[]> {
  const rows = await prisma.knowledgeDocument.findMany({
    include: { chunks: { orderBy: { chunkIndex: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((d) => ({
    id: d.externalId || d.id.toString(),
    title: d.title,
    category: d.category as KnowledgeDoc["category"],
    visibilityRole: d.visibilityRole as KnowledgeDoc["visibilityRole"],
    indexingStatus: d.indexingStatus as KnowledgeDoc["indexingStatus"],
    fileSize: d.fileSize,
    chunkCount: d.chunkCount || d.chunks.length,
    uploadedAt: d.createdAt.toISOString().split("T")[0],
    content: d.chunks.map((c) => c.content).join("\n"),
  }));
}

export async function addKnowledgeDoc(doc: KnowledgeDoc): Promise<KnowledgeDoc> {
  const schoolId = await getSchoolId();
  const chunks = chunkText(doc.content);
  const created = await prisma.knowledgeDocument.create({
    data: {
      externalId: doc.id,
      schoolId,
      title: doc.title,
      category: doc.category,
      fileUrl: `/knowledge/${doc.id}.txt`,
      fileSize: doc.fileSize,
      mimeType: "text/plain",
      indexingStatus: doc.indexingStatus,
      visibilityRole: doc.visibilityRole,
      chunkCount: chunks.length,
      chunks: {
        create: chunks.map((content, idx) => ({
          chunkIndex: idx,
          content,
          tokenCount: Math.ceil(content.length / 4),
        })),
      },
    },
  });
  return { ...doc, id: created.externalId || created.id.toString(), chunkCount: chunks.length };
}

// ==========================================
// AUDIT LOGS
// ==========================================
export async function getAuditLogs(): Promise<AuditEntry[]> {
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 250,
  });
  return rows.map((a) => ({
    id: a.id.toString(),
    timestamp: formatWibTimestamp(a.createdAt),
    actor: a.actorName || "System",
    role: a.actorRole || "SYSTEM",
    action: a.action as AuditActionType,
    resource: a.resourceType,
    details: a.summary || "",
    ip: a.ipAddress || "127.0.0.1",
  }));
}

export async function appendAuditLog(entry: Omit<AuditEntry, "id" | "timestamp">): Promise<AuditEntry> {
  const schoolId = await getSchoolId();
  const created = await prisma.auditLog.create({
    data: {
      schoolId,
      actorName: entry.actor,
      actorRole: entry.role,
      action: entry.action,
      resourceType: entry.resource,
      summary: entry.details,
      ipAddress: entry.ip,
    },
  });
  return {
    id: created.id.toString(),
    timestamp: formatWibTimestamp(created.createdAt),
    actor: created.actorName || entry.actor,
    role: created.actorRole || entry.role,
    action: created.action as AuditActionType,
    resource: created.resourceType,
    details: created.summary || entry.details,
    ip: created.ipAddress || entry.ip,
  };
}

// ==========================================
// TRYOUT LMS ATTEMPTS
// ==========================================
export async function getTryoutAttempts(): Promise<TryoutAttemptRecord[]> {
  const rows = await prisma.tryoutAttempt.findMany({
    orderBy: { attemptedAt: "desc" },
  });
  return rows.map((t) => ({
    id: t.externalId || t.id.toString(),
    studentId: t.studentExternalId,
    studentName: t.studentName,
    className: t.className,
    major: t.major,
    mode: t.mode === "TKA" ? "TKA" : "SNBT",
    subtestId: t.subtestId,
    subtestName: t.subtestName,
    score: t.score,
    correctCount: t.correctCount,
    totalQuestions: t.totalQuestions,
    categoryLabel: t.categoryLabel,
    targetPtn: t.targetPtn || undefined,
    targetProdi: t.targetProdi || undefined,
    targetPassingScore: t.targetPassingScore ?? undefined,
    attemptedAt: t.attemptedAt.toISOString(),
  }));
}

export async function addTryoutAttempt(attempt: TryoutAttemptRecord): Promise<TryoutAttemptRecord> {
  const schoolId = await getSchoolId();
  const created = await prisma.tryoutAttempt.create({
    data: {
      externalId: attempt.id,
      schoolId,
      studentExternalId: attempt.studentId,
      studentName: attempt.studentName,
      className: attempt.className,
      major: attempt.major,
      mode: attempt.mode,
      subtestId: attempt.subtestId,
      subtestName: attempt.subtestName,
      score: attempt.score,
      correctCount: attempt.correctCount,
      totalQuestions: attempt.totalQuestions,
      categoryLabel: attempt.categoryLabel,
      targetPtn: attempt.targetPtn,
      targetProdi: attempt.targetProdi,
      targetPassingScore: attempt.targetPassingScore,
      attemptedAt: new Date(attempt.attemptedAt || new Date()),
    },
  });
  return { ...attempt, id: created.externalId || created.id.toString() };
}
