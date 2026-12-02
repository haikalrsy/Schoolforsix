import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { TRYOUT_QUESTIONS } from "../lib/data/tryout-data";

const prisma = new PrismaClient();

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function parseOptions(rawJawaban: string): string[] {
  const lines = rawJawaban
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const cleaned = lines.map((l) => l.replace(/^[A-Ea-e][.)]\s*/, "").trim()).filter(Boolean);
  if (cleaned.length >= 4 && cleaned.length <= 5) {
    return cleaned;
  }
  return [];
}

function mapSubjectToSubtest(subject: string): { mode: "SNBT" | "TKA"; subtestId: string } | null {
  const s = subject.trim().toLowerCase();
  if (s === "bahasa indonesia") return { mode: "SNBT", subtestId: "SNBT_LBI" };
  if (s === "ekonomi" || s === "akuntansi") return { mode: "TKA", subtestId: "TKA_BISNIS" };
  if (s === "kesenian" || s === "seni budaya") return { mode: "TKA", subtestId: "TKA_DKV" };
  if (s === "sejarah") return { mode: "TKA", subtestId: "TKA_SEJARAH" };
  if (s === "ppkn") return { mode: "TKA", subtestId: "TKA_PPKN" };
  if (s === "sosiologi") return { mode: "TKA", subtestId: "TKA_SOSIOLOGI" };
  if (s === "geografi") return { mode: "TKA", subtestId: "TKA_GEOGRAFI" };
  if (s === "fisika") return { mode: "TKA", subtestId: "TKA_FISIKA" };
  if (s === "kimia") return { mode: "TKA", subtestId: "TKA_KIMIA" };
  if (s === "biologi") return { mode: "TKA", subtestId: "TKA_BIOLOGI" };
  return null;
}

async function main() {
  const csvPath = path.resolve(process.cwd(), "data", "indommlu.csv");
  console.log("📖 Reading", csvPath);
  const raw = fs.readFileSync(csvPath, "utf8");
  const rows = parseCsvRows(raw);
  const header = rows[0].map((h) => h.trim().toLowerCase());

  const idx = {
    id: header.indexOf("id"),
    sumber: header.indexOf("sumber"),
    kelas: header.indexOf("kelas"),
    subject: header.indexOf("subject"),
    level: header.indexOf("level"),
    soal: header.indexOf("soal"),
    jawaban: header.indexOf("jawaban"),
    kunci: header.indexOf("kunci"),
  };

  const MAX_PER_SUBTEST = 120;
  const keyLetters = ["A", "B", "C", "D", "E"];

  interface CandidateQuestion {
    sourceId: string;
    mode: string;
    subtestId: string;
    subject: string;
    level: string;
    grade: string | null;
    sourceName: string | null;
    prompt: string;
    options: string[];
    correctIndex: number;
    hotsScore: number;
  }

  const HOTS_KEYWORDS = [
    "berdasarkan", "perhatikan", "analisis", "simpulan", "kesimpulan", "mengapa",
    "dampak", "hubungan", "pernyataan", "manakah", "jika", "akibat", "faktor",
    "evaluasi", "bandingkan", "perbedaan", "tujuan", "gagasan", "ide pokok",
    "kalimat utama", "tidak sesuai", "kecuali", "tepat", "strategi",
  ];

  const bySubtest = new Map<string, CandidateQuestion[]>();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < 10) continue;

    const level = (r[idx.level] || "").trim();
    const levelUpper = level.toUpperCase();
    // Prioritize SMA, SMK, MA, or Seleksi PTN level questions
    if (!/(SMA|SMK|PTN)/.test(levelUpper) && levelUpper !== "MA") continue;

    const subject = (r[idx.subject] || "").trim();
    const mapping = mapSubjectToSubtest(subject);
    if (!mapping) continue;

    const prompt = (r[idx.soal] || "").trim();
    const options = parseOptions(r[idx.jawaban] || "");
    const kunci = (r[idx.kunci] || "").trim().toUpperCase();
    const correctIndex = keyLetters.indexOf(kunci);

    // Filter out short recall-only trivia (< 85 chars)
    if (prompt.length < 85 || options.length < 4 || correctIndex < 0 || correctIndex >= options.length) {
      continue;
    }

    const lowerPrompt = prompt.toLowerCase();
    let hotsScore = Math.min(prompt.length, 500) / 10;
    if (levelUpper.includes("PTN")) hotsScore += 120;
    else if (levelUpper.includes("XII") || (r[idx.kelas] || "").includes("12")) hotsScore += 60;
    else if (levelUpper.includes("XI") || (r[idx.kelas] || "").includes("11")) hotsScore += 30;
    for (const kw of HOTS_KEYWORDS) {
      if (lowerPrompt.includes(kw)) hotsScore += 18;
    }

    const list = bySubtest.get(mapping.subtestId) || [];
    list.push({
      sourceId: `indommlu-${String(r[idx.id] ?? i).trim()}`,
      mode: mapping.mode,
      subtestId: mapping.subtestId,
      subject: subject.slice(0, 120),
      level: level.slice(0, 32),
      grade: ((r[idx.kelas] || "").trim().slice(0, 16)) || null,
      sourceName: (r[idx.sumber] || "").trim().slice(0, 250) || null,
      prompt,
      options,
      correctIndex,
      hotsScore,
    });
    bySubtest.set(mapping.subtestId, list);
  }

  const perSubtestCount: Record<string, number> = {};
  const toInsert: Array<Omit<CandidateQuestion, "hotsScore">> = [];

  for (const [subtestId, candidates] of bySubtest.entries()) {
    candidates.sort((a, b) => b.hotsScore - a.hotsScore);
    const picked = candidates.slice(0, MAX_PER_SUBTEST);
    perSubtestCount[subtestId] = picked.length;
    for (const { hotsScore: _ignore, ...rest } of picked) {
      toInsert.push(rest);
    }
  }

  console.log("📦 Prepared HOTS IndoMMLU questions by subtest:", perSubtestCount);

  // Also seed curated HOTS questions for non-IndoMMLU subtests (SNBT_PU, SNBT_PK, SNBT_LBE, SNBT_PM, TKA_MAT, TKA_RPL)
  const indoSubtests = new Set(Object.keys(perSubtestCount));
  for (const q of TRYOUT_QUESTIONS) {
    if (indoSubtests.has(q.subtestId)) continue;
    toInsert.push({
      sourceId: `hots-${q.id}`,
      mode: q.mode,
      subtestId: q.subtestId,
      subject: q.topic,
      level: "HOTS-SNBT/UKK",
      grade: "12",
      sourceName: "SchoolMind Curated HOTS",
      prompt: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
    });
  }

  // Reset question_bank so subject-to-subtest mapping stays 100% aligned
  await prisma.questionBank.deleteMany({});

  // Batch insert into Neon
  const CHUNK = 100;
  let totalInserted = 0;
  for (let i = 0; i < toInsert.length; i += CHUNK) {
    const batch = toInsert.slice(i, i + CHUNK);
    const res = await prisma.questionBank.createMany({
      data: batch,
      skipDuplicates: true,
    });
    totalInserted += res.count;
  }

  const dbTotal = await prisma.questionBank.count();
  console.log(`✅ Imported ${totalInserted} new questions. Total in Neon question_bank: ${dbTotal}`);
}

main()
  .catch((e) => {
    console.error("❌ Import error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
