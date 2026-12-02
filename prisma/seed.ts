import { PrismaClient } from "@prisma/client";
import { seedSchoolMindDatabase } from "../lib/data/seed-neon";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting SchoolMind SMKN 46 Jakarta Database Seeder...");
  const school = await seedSchoolMindDatabase(prisma);
  console.log(`✅ Seeded ${school.name} (NPSN: ${school.npsn}) and all related records!`);
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
