import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  INITIAL_SCHOOL,
  DEMO_USERS,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
  INITIAL_CLASSES,
  INITIAL_SUBJECTS,
  INITIAL_FACILITIES,
  INITIAL_FACILITY_REPORTS,
} from "../lib/data/mock-school-data";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting SchoolMind Database Seeder...");

  // 1. Create or update School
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
  console.log(`✅ School seeded: ${school.name} (NPSN: ${school.npsn})`);

  // 2. Seed Roles
  const roleNames = [
    { name: "SUPER_ADMIN", displayName: "Administrator Utama", description: "Akses konfigurasi teknis dan sistem global" },
    { name: "SCHOOL_PRINCIPAL", displayName: "Kepala Sekolah", description: "Akses laporan strategis, analitik, dan intelijen AI" },
    { name: "TEACHER", displayName: "Guru Pendidik", description: "Pengelolaan nilai kelas dan siswa binaan" },
    { name: "ADMIN_STAFF", displayName: "Staf Tata Usaha", description: "Pengelolaan sarana prasarana dan inventaris sekolah" },
    { name: "STUDENT", displayName: "Peserta Didik", description: "Akses riwayat nilai pribadi dan pelaporan fasilitas" },
    { name: "PARENT", displayName: "Orang Tua / Wali", description: "Pemantauan perkembangan akademik anak binaan" },
  ];

  for (const r of roleNames) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { displayName: r.displayName, description: r.description },
      create: { name: r.name, displayName: r.displayName, description: r.description },
    });
  }
  console.log("✅ 6 Core Roles seeded successfully");

  // 3. Seed Users with hashed passwords
  for (const userDef of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(userDef.passwordPlain, 10);
    const user = await prisma.user.upsert({
      where: { email: userDef.email },
      update: {
        fullName: userDef.fullName,
        passwordHash,
      },
      create: {
        schoolId: school.id,
        email: userDef.email,
        fullName: userDef.fullName,
        passwordHash,
        isActive: true,
      },
    });

    const role = await prisma.role.findUnique({ where: { name: userDef.role } });
    if (role) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id },
      });
    }
  }
  console.log(`✅ ${DEMO_USERS.length} Demo users seeded with hashed credentials`);

  // 4. Seed ML Models Registry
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
      create: {
        modelKey: m.modelKey,
        version: m.version,
        algorithm: m.algorithm,
        hyperparameters: m.hyperparameters,
        isActive: true,
      },
    });
  }
  console.log("✅ ML Model Registry metadata seeded");

  console.log("🎉 Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
