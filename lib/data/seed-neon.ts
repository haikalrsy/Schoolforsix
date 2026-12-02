import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  INITIAL_SCHOOL,
  DEMO_USERS,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
  INITIAL_CLASSES,
  INITIAL_SUBJECTS,
  INITIAL_ACADEMIC_RECORDS,
  INITIAL_FACILITIES,
  INITIAL_FACILITY_REPORTS,
} from "./mock-school-data";
import { INITIAL_KNOWLEDGE_DOCS, chunkText } from "../rag/knowledge-store";

export const INITIAL_TRYOUT_SEED = [
  {
    externalId: "to-1",
    studentExternalId: "s1",
    studentName: "Ahmad Fadhil Pratama",
    className: "XII-RPL-1",
    major: "RPL",
    mode: "SNBT",
    subtestId: "SNBT_PU",
    subtestName: "Penalaran Umum",
    score: 780,
    correctCount: 4,
    totalQuestions: 5,
    categoryLabel: "Memenuhi Target",
    targetPtn: "Universitas Indonesia (UI)",
    targetProdi: "Ilmu Komputer",
    targetPassingScore: 765,
    attemptedAt: new Date("2024-11-28T09:15:00Z"),
  },
  {
    externalId: "to-2",
    studentExternalId: "s1",
    studentName: "Ahmad Fadhil Pratama",
    className: "XII-RPL-1",
    major: "RPL",
    mode: "SNBT",
    subtestId: "SNBT_PM",
    subtestName: "Penalaran Matematika",
    score: 900,
    correctCount: 5,
    totalQuestions: 5,
    categoryLabel: "Memenuhi Target",
    targetPtn: "Universitas Indonesia (UI)",
    targetProdi: "Ilmu Komputer",
    targetPassingScore: 765,
    attemptedAt: new Date("2024-11-29T10:30:00Z"),
  },
  {
    externalId: "to-3",
    studentExternalId: "s1",
    studentName: "Ahmad Fadhil Pratama",
    className: "XII-RPL-1",
    major: "RPL",
    mode: "TKA",
    subtestId: "TKA_RPL",
    subtestName: "Kejuruan RPL & Pemrograman",
    score: 100,
    correctCount: 5,
    totalQuestions: 5,
    categoryLabel: "Sangat Baik (Unggul)",
    attemptedAt: new Date("2024-11-30T13:00:00Z"),
  },
  {
    externalId: "to-4",
    studentExternalId: "s2",
    studentName: "Aisyah Putri Maharani",
    className: "XII-AK-1",
    major: "AK",
    mode: "SNBT",
    subtestId: "SNBT_PK",
    subtestName: "Pengetahuan Kuantitatif",
    score: 780,
    correctCount: 4,
    totalQuestions: 5,
    categoryLabel: "Memenuhi Target",
    targetPtn: "Universitas Indonesia (UI)",
    targetProdi: "Akuntansi",
    targetPassingScore: 745,
    attemptedAt: new Date("2024-11-29T14:20:00Z"),
  },
  {
    externalId: "to-5",
    studentExternalId: "s3",
    studentName: "Bagus Tri Wicaksono",
    className: "XI-RPL-1",
    major: "RPL",
    mode: "TKA",
    subtestId: "TKA_MAT",
    subtestName: "Matematika Kejuruan",
    score: 60,
    correctCount: 3,
    totalQuestions: 5,
    categoryLabel: "Cukup (Perlu Latihan)",
    attemptedAt: new Date("2024-11-28T15:10:00Z"),
  },
  {
    externalId: "to-6",
    studentExternalId: "s4",
    studentName: "Cantika Dewi Kirana",
    className: "XI-DKV-1",
    major: "DKV",
    mode: "TKA",
    subtestId: "TKA_DKV",
    subtestName: "Desain Komunikasi Visual",
    score: 80,
    correctCount: 4,
    totalQuestions: 5,
    categoryLabel: "Baik (Lulus Standar)",
    attemptedAt: new Date("2024-11-30T11:00:00Z"),
  },
];

export async function seedSchoolMindDatabase(prisma: PrismaClient) {
  // 1. School
  const school = await prisma.school.upsert({
    where: { npsn: INITIAL_SCHOOL.npsn },
    update: {
      name: INITIAL_SCHOOL.name,
      address: INITIAL_SCHOOL.address,
      phone: INITIAL_SCHOOL.phone,
      email: INITIAL_SCHOOL.email,
    },
    create: {
      npsn: INITIAL_SCHOOL.npsn,
      name: INITIAL_SCHOOL.name,
      address: INITIAL_SCHOOL.address,
      phone: INITIAL_SCHOOL.phone,
      email: INITIAL_SCHOOL.email,
      status: "active",
    },
  });

  // 2. Roles
  const roleDefs = [
    { name: "SUPER_ADMIN", displayName: "Administrator Utama", description: "Akses konfigurasi teknis dan sistem global" },
    { name: "SCHOOL_PRINCIPAL", displayName: "Kepala Sekolah", description: "Akses laporan strategis, analitik, dan intelijen AI" },
    { name: "TEACHER", displayName: "Guru Pendidik", description: "Pengelolaan nilai kelas dan siswa binaan" },
    { name: "ADMIN_STAFF", displayName: "Staf Tata Usaha", description: "Pengelolaan sarana prasarana dan inventaris sekolah" },
    { name: "STUDENT", displayName: "Peserta Didik", description: "Akses riwayat nilai pribadi dan pelaporan fasilitas" },
    { name: "PARENT", displayName: "Orang Tua / Wali", description: "Pemantauan perkembangan akademik anak binaan" },
  ];

  const roleMap = new Map<string, bigint>();
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { displayName: r.displayName, description: r.description },
      create: { name: r.name, displayName: r.displayName, description: r.description },
    });
    roleMap.set(r.name, role.id);
  }

  // 3. Demo Users
  const demoUserMap = new Map<string, bigint>();
  for (const userDef of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(userDef.passwordPlain, 10);
    const user = await prisma.user.upsert({
      where: { email: userDef.email },
      update: { fullName: userDef.fullName, passwordHash },
      create: {
        schoolId: school.id,
        email: userDef.email,
        fullName: userDef.fullName,
        passwordHash,
        isActive: true,
      },
    });
    demoUserMap.set(userDef.email, user.id);

    const roleId = roleMap.get(userDef.role);
    if (roleId) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId } },
        update: {},
        create: { userId: user.id, roleId },
      });
    }
  }

  // 4. Academic Year
  const academicYear = await prisma.academicYear.upsert({
    where: {
      schoolId_name_semester: {
        schoolId: school.id,
        name: "2024/2025",
        semester: "ODD",
      },
    },
    update: { isActive: true },
    create: {
      schoolId: school.id,
      name: "2024/2025",
      semester: "ODD",
      isActive: true,
      startDate: new Date("2024-07-15"),
      endDate: new Date("2025-06-20"),
    },
  });

  // 5. Teachers
  const teacherPasswordHash = await bcrypt.hash("Teacher@46", 10);
  const teacherByName = new Map<string, bigint>();
  let fallbackTeacherId: bigint | null = null;

  for (const t of INITIAL_TEACHERS) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: { fullName: t.fullName },
      create: {
        schoolId: school.id,
        email: t.email,
        fullName: t.fullName,
        passwordHash: teacherPasswordHash,
        isActive: true,
      },
    });

    const teacherRoleId = roleMap.get("TEACHER");
    if (teacherRoleId) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: teacherRoleId } },
        update: {},
        create: { userId: user.id, roleId: teacherRoleId },
      });
    }

    const tp = await prisma.teacherProfile.upsert({
      where: { userId: user.id },
      update: {
        externalId: t.id,
        nip: t.nip,
        gender: t.gender,
        phone: t.phone,
        assignedClasses: t.assignedClasses,
        employmentStatus: t.employmentStatus,
        specialization: t.specialization,
      },
      create: {
        externalId: t.id,
        userId: user.id,
        nip: t.nip,
        gender: t.gender,
        phone: t.phone,
        assignedClasses: t.assignedClasses,
        employmentStatus: t.employmentStatus,
        specialization: t.specialization,
      },
    });
    teacherByName.set(t.fullName, tp.id);
    if (!fallbackTeacherId) fallbackTeacherId = tp.id;
  }

  // 6. Classes
  const classByName = new Map<string, bigint>();
  for (const c of INITIAL_CLASSES) {
    const homeroomTeacherId = teacherByName.get(c.homeroomTeacher) ?? fallbackTeacherId;
    const cls = await prisma.class.upsert({
      where: {
        schoolId_academicYearId_name: {
          schoolId: school.id,
          academicYearId: academicYear.id,
          name: c.name,
        },
      },
      update: {
        gradeLevel: c.gradeLevel,
        major: c.major,
        homeroomTeacherId,
      },
      create: {
        schoolId: school.id,
        academicYearId: academicYear.id,
        homeroomTeacherId,
        gradeLevel: c.gradeLevel,
        name: c.name,
        major: c.major,
      },
    });
    classByName.set(c.name, cls.id);
  }

  // 7. Students (batched for fast Neon seeding)
  const studentPasswordHash = await bcrypt.hash("Student@46", 10);
  const studentByExternalId = new Map<string, bigint>();
  const studentClassMap = new Map<string, bigint>();
  const studentRoleId = roleMap.get("STUDENT");

  const CHUNK_SIZE = 12;
  for (let i = 0; i < INITIAL_STUDENTS.length; i += CHUNK_SIZE) {
    const batch = INITIAL_STUDENTS.slice(i, i + CHUNK_SIZE);
    await Promise.all(
      batch.map(async (s) => {
        const user = await prisma.user.upsert({
          where: { email: s.email },
          update: { fullName: s.fullName },
          create: {
            schoolId: school.id,
            email: s.email,
            fullName: s.fullName,
            passwordHash: studentPasswordHash,
            isActive: true,
          },
        });

        if (studentRoleId) {
          await prisma.userRole.upsert({
            where: { userId_roleId: { userId: user.id, roleId: studentRoleId } },
            update: {},
            create: { userId: user.id, roleId: studentRoleId },
          });
        }

        const sp = await prisma.studentProfile.upsert({
          where: { nisn: s.nisn },
          update: {
            externalId: s.id,
            nis: s.nis,
            gender: s.gender,
            birthDate: new Date(s.birthDate),
            birthPlace: s.birthPlace,
            academicStatus: s.academicStatus,
            gpa: s.gpa,
            attendancePct: s.attendancePct,
          },
          create: {
            externalId: s.id,
            userId: user.id,
            nisn: s.nisn,
            nis: s.nis,
            gender: s.gender,
            birthDate: new Date(s.birthDate),
            birthPlace: s.birthPlace,
            enrollmentYear: 2024 - (s.gradeLevel - 10),
            academicStatus: s.academicStatus,
            gpa: s.gpa,
            attendancePct: s.attendancePct,
          },
        });

        studentByExternalId.set(s.id, sp.id);

        const classId = classByName.get(s.className);
        if (classId) {
          studentClassMap.set(s.id, classId);
          await prisma.classStudent.upsert({
            where: { classId_studentId: { classId, studentId: sp.id } },
            update: { status: "enrolled" },
            create: { classId, studentId: sp.id, status: "enrolled" },
          });
        }
      })
    );
  }

  // 8. Subjects
  const subjectByName = new Map<string, { id: bigint; teacherId: bigint }>();
  for (const subj of INITIAL_SUBJECTS) {
    const sRow = await prisma.subject.upsert({
      where: { code: subj.code },
      update: {
        name: subj.name,
        category: subj.category,
        passingGrade: subj.passingGrade,
      },
      create: {
        code: subj.code,
        name: subj.name,
        category: subj.category,
        passingGrade: subj.passingGrade,
      },
    });
    const tId = teacherByName.get(subj.teacherName) ?? fallbackTeacherId!;
    subjectByName.set(subj.name, { id: sRow.id, teacherId: tId });
  }

  // 9. Academic Records
  for (const rec of INITIAL_ACADEMIC_RECORDS) {
    const studentId = studentByExternalId.get(rec.studentId);
    const classId = studentClassMap.get(rec.studentId) ?? classByName.get(rec.className);
    if (!studentId || !classId) continue;

    let subjInfo = subjectByName.get(rec.subjectName);
    if (!subjInfo) {
      const code = rec.subjectName
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .slice(0, 24);
      const sRow = await prisma.subject.upsert({
        where: { code },
        update: { name: rec.subjectName },
        create: { code, name: rec.subjectName, category: "GENERAL", passingGrade: 75 },
      });
      subjInfo = { id: sRow.id, teacherId: fallbackTeacherId! };
      subjectByName.set(rec.subjectName, subjInfo);
    }

    const cs = await prisma.classSubject.upsert({
      where: { classId_subjectId: { classId, subjectId: subjInfo.id } },
      update: {},
      create: {
        classId,
        subjectId: subjInfo.id,
        teacherId: subjInfo.teacherId,
      },
    });

    await prisma.academicRecord.upsert({
      where: { externalId: rec.id },
      update: {
        semester: rec.semester,
        assessmentType: rec.assessmentType,
        score: rec.score,
        letterGrade: rec.letterGrade,
        assessedAt: new Date(rec.assessedAt),
      },
      create: {
        externalId: rec.id,
        classSubjectId: cs.id,
        studentId,
        semester: rec.semester,
        assessmentType: rec.assessmentType,
        score: rec.score,
        letterGrade: rec.letterGrade,
        assessedAt: new Date(rec.assessedAt),
      },
    });
  }

  // 10. Facilities
  const facilityByCode = new Map<string, bigint>();
  for (const fac of INITIAL_FACILITIES) {
    const fRow = await prisma.facility.upsert({
      where: { code: fac.code },
      update: {
        externalId: fac.id,
        name: fac.name,
        category: fac.category,
        location: fac.location,
        conditionStatus: fac.conditionStatus,
        capacity: fac.capacity,
        lastInspectedAt: new Date(fac.lastInspectedAt),
      },
      create: {
        externalId: fac.id,
        schoolId: school.id,
        code: fac.code,
        name: fac.name,
        category: fac.category,
        location: fac.location,
        conditionStatus: fac.conditionStatus,
        capacity: fac.capacity,
        lastInspectedAt: new Date(fac.lastInspectedAt),
      },
    });
    facilityByCode.set(fac.code, fRow.id);
  }

  // 11. Facility Reports
  const defaultReporterId = Array.from(demoUserMap.values())[0];
  for (const rep of INITIAL_FACILITY_REPORTS) {
    const facilityId = facilityByCode.get(rep.facilityCode);
    if (!facilityId || !defaultReporterId) continue;
    await prisma.facilityReport.upsert({
      where: { externalId: rep.id },
      update: {
        title: rep.title,
        description: rep.description,
        urgency: rep.urgency,
        status: rep.status,
        reporterName: rep.reporterName,
        resolutionNotes: rep.resolutionNotes,
      },
      create: {
        externalId: rep.id,
        facilityId,
        reporterUserId: defaultReporterId,
        reporterName: rep.reporterName,
        title: rep.title,
        description: rep.description,
        urgency: rep.urgency,
        status: rep.status,
        reportedAt: new Date(rep.reportedAt),
        resolvedAt: rep.resolvedAt ? new Date(rep.resolvedAt) : null,
        resolutionNotes: rep.resolutionNotes,
      },
    });
  }

  // 12. Knowledge Docs & Chunks
  for (const doc of INITIAL_KNOWLEDGE_DOCS) {
    const existing = await prisma.knowledgeDocument.findUnique({
      where: { externalId: doc.id },
    });
    if (!existing) {
      const created = await prisma.knowledgeDocument.create({
        data: {
          externalId: doc.id,
          schoolId: school.id,
          title: doc.title,
          category: doc.category,
          fileUrl: `/knowledge/${doc.id}.txt`,
          fileSize: doc.fileSize,
          mimeType: "text/plain",
          indexingStatus: doc.indexingStatus,
          visibilityRole: doc.visibilityRole,
          chunkCount: doc.chunkCount,
        },
      });
      const chunks = chunkText(doc.content);
      await prisma.documentChunk.createMany({
        data: chunks.map((content, idx) => ({
          documentId: created.id,
          chunkIndex: idx,
          content,
          tokenCount: Math.ceil(content.length / 4),
        })),
      });
    }
  }

  // 13. Tryout Attempts
  for (const attempt of INITIAL_TRYOUT_SEED) {
    await prisma.tryoutAttempt.upsert({
      where: { externalId: attempt.externalId },
      update: {},
      create: {
        schoolId: school.id,
        ...attempt,
      },
    });
  }

  // 14. ML Models
  const defaultModels = [
    {
      modelKey: "academic_trend_forecast",
      version: "v1.2.0",
      algorithm: "Multi-Term Linear Regression & Holt-Winters Smoothing",
      hyperparameters: { alpha: 0.3, beta: 0.1, confidenceInterval: 0.95 },
    },
    {
      modelKey: "facility_anomaly_detector",
      version: "v1.0.4",
      algorithm: "Categorical Incident Z-Score & Outlier Scoring",
      hyperparameters: { thresholdZ: 2.58, pValue: 0.01, rollingWindowWeeks: 4 },
    },
    {
      modelKey: "student_segmentation",
      version: "v1.1.0",
      algorithm: "Normalized K-Means Clusterer (K=4)",
      hyperparameters: { k: 4, maxIterations: 100, features: ["consistency", "gpa", "attendance"] },
    },
  ];
  for (const m of defaultModels) {
    await prisma.mlModel.upsert({
      where: { modelKey: m.modelKey },
      update: { version: m.version, algorithm: m.algorithm, hyperparameters: m.hyperparameters },
      create: { ...m, isActive: true },
    });
  }

  // 15. Initial Audit Logs (only if audit_logs is empty)
  const auditCount = await prisma.auditLog.count({ where: { schoolId: school.id } });
  if (auditCount === 0) {
    await prisma.auditLog.createMany({
      data: [
        {
          schoolId: school.id,
          actorName: "Osda Ida Perida Manurung",
          actorRole: "SCHOOL_PRINCIPAL",
          action: "AI_PROMPT",
          resourceType: "tool:get_academic_trend",
          summary: "Menjalankan kueri tren nilai 5 semester via SchoolMind AI Assistant",
          ipAddress: "103.24.18.92",
        },
        {
          schoolId: school.id,
          actorName: "Rudi Hermawan, S.Kom.",
          actorRole: "ADMIN_STAFF",
          action: "EXPORT",
          resourceType: "facilities_inventory.csv",
          summary: "Ekspor data inventaris sarana prasarana (9 unit)",
          ipAddress: "103.24.18.45",
        },
        {
          schoolId: school.id,
          actorName: "Siti Rahmawati, S.Pd.",
          actorRole: "TEACHER",
          action: "ML_RUN",
          resourceType: "model:academic_trend_forecast",
          summary: "Evaluasi holdout backtest model regresi OLS",
          ipAddress: "182.1.44.12",
        },
        {
          schoolId: school.id,
          actorName: "Ahmad Fauzi, S.Kom.",
          actorRole: "SUPER_ADMIN",
          action: "UPLOAD_DOC",
          resourceType: "knowledge_documents:doc-4",
          summary: "Mengindeks SOP Audit Anggaran Sarpras (ADMIN_ONLY)",
          ipAddress: "103.24.18.10",
        },
        {
          schoolId: school.id,
          actorName: "Osda Ida Perida Manurung",
          actorRole: "SCHOOL_PRINCIPAL",
          action: "LOGIN",
          resourceType: "auth_session",
          summary: "Otentikasi sesi berhasil dengan cookie HttpOnly HMAC-SHA256",
          ipAddress: "103.24.18.92",
        },
      ],
    });
  }

  return school;
}
