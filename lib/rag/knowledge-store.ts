import { UserRoleName } from "@/types/rbac";

export interface KnowledgeDoc {
  id: string;
  title: string;
  category: "REGULATION" | "CURRICULUM" | "SOP" | "GENERAL";
  visibilityRole: "ALL" | "TEACHER_AND_UP" | "ADMIN_ONLY";
  indexingStatus: "COMPLETED" | "INDEXING" | "FAILED";
  fileSize: number;
  chunkCount: number;
  uploadedAt: string;
  content: string;
}

export interface DocumentChunkItem {
  id: string;
  documentId: string;
  documentTitle: string;
  category: string;
  chunkIndex: number;
  content: string;
  score?: number;
}

export const INITIAL_KNOWLEDGE_DOCS: KnowledgeDoc[] = [
  {
    id: "doc-0",
    title: "Profil Resmi, Visi & Program Keahlian SMKN 46 Jakarta",
    category: "GENERAL",
    visibilityRole: "ALL",
    indexingStatus: "COMPLETED",
    fileSize: 52400,
    chunkCount: 3,
    uploadedAt: "2024-07-10",
    content: `IDENTITAS SEKOLAH. SMK Negeri 46 Jakarta (NPSN 20103785, Akreditasi A) beralamat di Jl. B7 Cipinang Pulo, Kel. Cipinang Besar Utara, Kec. Jatinegara, Jakarta Timur 13410. Kepala Sekolah: Osda Ida Perida Manurung.
VISI SEKOLAH. Mencetak generasi unggul yang berkarakter, kompeten, dan siap menghadapi tantangan masa depan.
PROGRAM KEAHLIAN & KETUA KOMPETENSI. 1) Akuntansi dan Keuangan Lembaga / AKL (Hilaliah, S.Pd.), 2) Manajemen Perkantoran dan Layanan Bisnis / MPLB (Irfan Mahmudi, S.E.), 3) Bisnis Retail / BDP (Niken Riyaningsih, S.Pd.), 4) Rekayasa Perangkat Lunak / RPL (Reni, S.Pd.), 5) Desain Komunikasi Visual / DKV (Kukuh Pribadi, S.Pd.).
EKSTRAKURIKULER RESMI. Pramuka, Paskibra, PMR, Futsal, Bola Voli, Bola Basket, Karate, Pencak Silat, Teater, Klub Literasi, Rohis, dan Rokris.`,
  },
  {
    id: "doc-1",
    title: "Pedoman Tata Tertib & Etika Peserta Didik TA 2024/2025",
    category: "REGULATION",
    visibilityRole: "ALL",
    indexingStatus: "COMPLETED",
    fileSize: 48200,
    chunkCount: 4,
    uploadedAt: "2024-07-15",
    content: `BAB I KETENTUAN KEHADIRAN. Jam masuk sekolah dimulai pukul 06.45 WIB. Siswa yang terlambat lebih dari 15 menit wajib melapor ke guru piket. Batas minimal kehadiran untuk mengikuti Penilaian Akhir Semester (PAS) adalah 85% dari total hari efektif belajar.
BAB II SERAGAM DAN KERAPIAN. Hari Senin-Selasa mengenakan seragam Putih Abu-abu lengkap dengan atribut dasi dan topi saat upacara. Hari Rabu mengenakan batik sekolah. Hari Kamis seragam khas daerah/almamater. Hari Jumat seragam Pramuka lengkap.
BAB III PENGGUNAAN GAWAI. Ponsel pintar hanya boleh digunakan di dalam kelas atas izin tertulis atau instruksi langsung guru pengampu untuk keperluan pembelajaran digital.`,
  },
  {
    id: "doc-2",
    title: "Panduan Implementasi Kurikulum Merdeka & Kriteria KKM",
    category: "CURRICULUM",
    visibilityRole: "ALL",
    indexingStatus: "COMPLETED",
    fileSize: 64100,
    chunkCount: 3,
    uploadedAt: "2024-07-20",
    content: `KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP/KKM). Nilai standar ketuntasan minimal di SMKN 46 Jakarta adalah 75.0 untuk seluruh mata pelajaran wajib maupun kejuruan. Siswa yang memperoleh nilai di bawah 75 berhak mengikuti program remedial maksimal 2 kali sebelum input rapor semester.
PEMBAGIAN FASE. Kelas X berada pada Fase E dengan mata pelajaran umum dan dasar kejuruan. Kelas XI dan XII berada pada Fase F sesuai kompetensi keahlian masing-masing: Bisnis Retail (BR), Manajemen Perkantoran (MP), Akuntansi (AK), Desain Komunikasi Visual (DKV), dan Rekayasa Perangkat Lunak (RPL).`,
  },
  {
    id: "doc-3",
    title: "SOP Penggunaan Lab Komputer, Studio DKV & Lab Perkantoran",
    category: "SOP",
    visibilityRole: "ALL",
    indexingStatus: "COMPLETED",
    fileSize: 39500,
    chunkCount: 3,
    uploadedAt: "2024-08-02",
    content: `PROSEDUR STUDIO DKV & LAB AKUNTANSI/PERKANTORAN. Siswa wajib merapikan perangkat praktik, mematikan monitor atau kamera setelah selesai, dan menjaga kebersihan meja kerja. Dilarang makan dan minum di dalam ruang praktik komputer maupun studio.
PROSEDUR LAB KOMPUTER. Pengguna wajib menjaga suhu ruangan tetap stabil di 20-23 derajat Celcius. Apabila unit AC bocor atau mati, segera hentikan pemakaian perangkat di bawah unit tersebut dan laporkan melalui menu Fasilitas SchoolForSix dengan tingkat urgensi HIGH.`,
  },
  {
    id: "doc-4",
    title: "Petunjuk Teknis Audit Anggaran & Pemeliharaan Sarpras Internal",
    category: "SOP",
    visibilityRole: "ADMIN_ONLY",
    indexingStatus: "COMPLETED",
    fileSize: 52300,
    chunkCount: 2,
    uploadedAt: "2024-09-10",
    content: `KEBIJAKAN ANGGARAN PERBAIKAN DARURAT. Laporan fasilitas dengan status CRITICAL (seperti kerusakan instalasi listrik, kebocoran atap lab komputer, atau kerusakan sanitasi utama) wajib ditindaklanjuti dalam maksimal 1x24 jam menggunakan dana taktis pemeliharaan BOS/Komite dengan persetujuan Kepala Sekolah dan Staf Tata Usaha.`,
  },
];

/**
 * Recursive character text splitter with overlap for RAG chunking
 */
export function chunkText(text: string, chunkSize = 420, overlap = 60): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (cleaned.length <= chunkSize) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    chunks.push(cleaned.slice(start, end).trim());
    if (end >= cleaned.length) break;
    start += chunkSize - overlap;
  }
  return chunks;
}

/**
 * Role-based access filter for Knowledge Documents.
 * Ensures unauthorized users never retrieve restricted documents.
 */
export function canViewDocument(doc: KnowledgeDoc, role: UserRoleName): boolean {
  if (role === "SUPER_ADMIN" || role === "SCHOOL_PRINCIPAL") return true;
  if (doc.visibilityRole === "ALL") return true;
  if (doc.visibilityRole === "TEACHER_AND_UP" && ["TEACHER", "ADMIN_STAFF"].includes(role)) {
    return true;
  }
  if (doc.visibilityRole === "ADMIN_ONLY" && role === "ADMIN_STAFF") {
    return true;
  }
  return false;
}

/**
 * Lexical + Semantic token overlap scorer for local/fallback retrieval
 * when external embedding provider is unavailable.
 */
export function searchKnowledgeChunks(
  query: string,
  role: UserRoleName,
  docs: KnowledgeDoc[] = INITIAL_KNOWLEDGE_DOCS,
  topK: number = 4
): DocumentChunkItem[] {
  const authorizedDocs = docs.filter((d) => canViewDocument(d, role));
  const queryTokens = query
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const scoredChunks: DocumentChunkItem[] = [];

  for (const doc of authorizedDocs) {
    const chunks = chunkText(doc.content);
    chunks.forEach((chunkContent, idx) => {
      const lower = chunkContent.toLowerCase() + " " + doc.title.toLowerCase();
      let matchScore = 0;
      for (const token of queryTokens) {
        if (lower.includes(token)) {
          matchScore += 1;
        }
      }
      const normalizedScore =
        queryTokens.length > 0 ? parseFloat((matchScore / queryTokens.length).toFixed(3)) : 0;

      if (normalizedScore > 0) {
        scoredChunks.push({
          id: `${doc.id}-c${idx}`,
          documentId: doc.id,
          documentTitle: doc.title,
          category: doc.category,
          chunkIndex: idx,
          content: chunkContent,
          score: Math.min(0.99, normalizedScore),
        });
      }
    });
  }

  scoredChunks.sort((a, b) => (b.score || 0) - (a.score || 0));
  return scoredChunks.slice(0, topK);
}
