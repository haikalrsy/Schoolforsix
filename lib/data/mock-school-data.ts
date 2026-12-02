export interface SchoolData {
  id: string;
  npsn: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  status: string;
}

export interface DemoUser {
  id: string;
  email: string;
  fullName: string;
  role: "SUPER_ADMIN" | "SCHOOL_PRINCIPAL" | "TEACHER" | "ADMIN_STAFF" | "STUDENT" | "PARENT";
  passwordPlain: string;
  avatarUrl?: string;
  profileId?: string;
}

export interface StudentItem {
  id: string;
  nisn: string;
  nis: string;
  fullName: string;
  gender: "M" | "F";
  birthDate: string;
  birthPlace: string;
  className: string;
  gradeLevel: number;
  major: string;
  academicStatus: string;
  email: string;
  gpa: number;
  attendancePct: number;
}

export interface TeacherItem {
  id: string;
  nip: string;
  fullName: string;
  gender: "M" | "F";
  specialization: string;
  employmentStatus: string;
  assignedClasses: string[];
  email: string;
  phone: string;
}

export interface ClassItem {
  id: string;
  name: string;
  gradeLevel: number;
  major: string;
  homeroomTeacher: string;
  studentCount: number;
  averageScore: number;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  category: "GENERAL" | "SCIENCE" | "SOCIAL";
  passingGrade: number;
  teacherName: string;
}

export interface AcademicRecordItem {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  subjectName: string;
  assessmentType: "UH1" | "UH2" | "PTS" | "PAS" | "TKA";
  score: number;
  letterGrade: string;
  semester: string;
  academicYear: string;
  assessedAt: string;
}

export interface AchievementItem {
  id: string;
  studentName: string;
  className: string;
  title: string;
  category: "ACADEMIC" | "SPORTS" | "ARTS" | "SCIENCE";
  level: "DISTRICT" | "PROVINCE" | "NATIONAL" | "INTERNATIONAL";
  rank: "1ST" | "2ND" | "3RD" | "FINALIST";
  awardedDate: string;
}

export interface FacilityItem {
  id: string;
  code: string;
  name: string;
  category: "CLASSROOM" | "LAB" | "LIBRARY" | "SPORTS" | "TOILET" | "CANTEEN";
  location: string;
  conditionStatus: "GOOD" | "MINOR_DAMAGE" | "HEAVY_DAMAGE";
  capacity: number;
  lastInspectedAt: string;
}

export interface FacilityReportItem {
  id: string;
  facilityCode: string;
  facilityName: string;
  reporterName: string;
  title: string;
  description: string;
  urgency: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "PENDING" | "INVESTIGATING" | "REPAIRED" | "REJECTED";
  reportedAt: string;
  resolvedAt?: string;
  resolutionNotes?: string;
}

export const INITIAL_SCHOOL: SchoolData = {
  id: "1",
  npsn: "20103785",
  name: "SMK Negeri 46 Jakarta",
  address: "Jl. B7 Cipinang Pulo, Kel. Cipinang Besar Utara, Kec. Jatinegara, Jakarta Timur 13410",
  phone: "(021) 8195127",
  email: "smkn46jakarta@gmail.com",
  status: "active",
};

export const DEMO_USERS: DemoUser[] = [
  {
    id: "1",
    email: "superadmin@schoolmind.id",
    fullName: "Ahmad Fauzi, S.Kom. (Admin Utama)",
    role: "SUPER_ADMIN",
    passwordPlain: "Admin123!",
  },
  {
    id: "2",
    email: "principal@smkn46.sch.id",
    fullName: "Osda Ida Perida Manurung",
    role: "SCHOOL_PRINCIPAL",
    passwordPlain: "Kepsek123!",
  },
  {
    id: "3",
    email: "teacher.rpl@smkn46.sch.id",
    fullName: "Reni, S.Pd.",
    role: "TEACHER",
    passwordPlain: "Guru123!",
    profileId: "t1",
  },
  {
    id: "4",
    email: "teacher.dkv@smkn46.sch.id",
    fullName: "Kukuh Pribadi, S.Pd.",
    role: "TEACHER",
    passwordPlain: "Guru123!",
    profileId: "t2",
  },
  {
    id: "9",
    email: "teacher.ak@smkn46.sch.id",
    fullName: "Hilaliah, S.Pd.",
    role: "TEACHER",
    passwordPlain: "Guru123!",
    profileId: "t3",
  },
  {
    id: "10",
    email: "teacher.mp@smkn46.sch.id",
    fullName: "Irfan Mahmudi, S.E.",
    role: "TEACHER",
    passwordPlain: "Guru123!",
    profileId: "t4",
  },
  {
    id: "11",
    email: "teacher.br@smkn46.sch.id",
    fullName: "Niken Riyaningsih, S.Pd.",
    role: "TEACHER",
    passwordPlain: "Guru123!",
    profileId: "t5",
  },
  {
    id: "5",
    email: "staff@smkn46.sch.id",
    fullName: "Rudi Hermawan, S.Kom.",
    role: "ADMIN_STAFF",
    passwordPlain: "Staff123!",
  },
  {
    id: "6",
    email: "student.fadhil@smkn46.sch.id",
    fullName: "Ahmad Fadhil Pratama",
    role: "STUDENT",
    passwordPlain: "Siswa123!",
    profileId: "s1",
  },
  {
    id: "7",
    email: "student.aisyah@smkn46.sch.id",
    fullName: "Aisyah Putri Maharani",
    role: "STUDENT",
    passwordPlain: "Siswa123!",
    profileId: "s2",
  },
  {
    id: "8",
    email: "parent.fadhil@smkn46.sch.id",
    fullName: "Ir. Budi Santoso",
    role: "PARENT",
    passwordPlain: "Ortu123!",
    profileId: "p1",
  },
];

export const PARENT_CHILD_LINKS: Record<string, string[]> = {
  p1: ["s1"],
};

const BASE_STUDENTS: StudentItem[] = [
  {
    id: "s1",
    nisn: "0068412901",
    nis: "22231001",
    fullName: "Ahmad Fadhil Pratama",
    gender: "M",
    birthDate: "2006-04-12",
    birthPlace: "Jakarta",
    className: "XII-RPL-1",
    gradeLevel: 12,
    major: "RPL",
    academicStatus: "Aktif",
    email: "student.fadhil@smkn46.sch.id",
    gpa: 88.4,
    attendancePct: 98.2,
  },
  {
    id: "s2",
    nisn: "0068412902",
    nis: "22231002",
    fullName: "Aisyah Putri Maharani",
    gender: "F",
    birthDate: "2006-08-25",
    birthPlace: "Bandung",
    className: "XII-AK-1",
    gradeLevel: 12,
    major: "AK",
    academicStatus: "Aktif",
    email: "student.aisyah@smkn46.sch.id",
    gpa: 89.2,
    attendancePct: 99.1,
  },
  {
    id: "s3",
    nisn: "0071245890",
    nis: "23241015",
    fullName: "Bagus Tri Wicaksono",
    gender: "M",
    birthDate: "2007-02-18",
    birthPlace: "Surabaya",
    className: "XI-RPL-1",
    gradeLevel: 11,
    major: "RPL",
    academicStatus: "Aktif",
    email: "bagus.tri@smkn46.sch.id",
    gpa: 76.5,
    attendancePct: 92.4,
  },
  {
    id: "s4",
    nisn: "0071245891",
    nis: "23241016",
    fullName: "Cantika Dewi Kirana",
    gender: "F",
    birthDate: "2007-11-05",
    birthPlace: "Yogyakarta",
    className: "XI-DKV-1",
    gradeLevel: 11,
    major: "DKV",
    academicStatus: "Aktif",
    email: "cantika.dewi@smkn46.sch.id",
    gpa: 84.1,
    attendancePct: 96.0,
  },
  {
    id: "s5",
    nisn: "0082349012",
    nis: "24251020",
    fullName: "Dicky Surya Ramadhan",
    gender: "M",
    birthDate: "2008-09-14",
    birthPlace: "Semarang",
    className: "X-BR-1",
    gradeLevel: 10,
    major: "BR",
    academicStatus: "Aktif",
    email: "dicky.surya@smkn46.sch.id",
    gpa: 79.8,
    attendancePct: 94.5,
  },
  {
    id: "s6",
    nisn: "0082349013",
    nis: "24251021",
    fullName: "Fatimah Nur Azizah",
    gender: "F",
    birthDate: "2008-01-30",
    birthPlace: "Malang",
    className: "X-MP-1",
    gradeLevel: 10,
    major: "MP",
    academicStatus: "Aktif",
    email: "fatimah.azizah@smkn46.sch.id",
    gpa: 85.3,
    attendancePct: 97.8,
  },
  {
    id: "s7",
    nisn: "0071245892",
    nis: "23241022",
    fullName: "Gilang Pratama Putra",
    gender: "M",
    birthDate: "2007-06-19",
    birthPlace: "Jakarta",
    className: "XI-MP-1",
    gradeLevel: 11,
    major: "MP",
    academicStatus: "Aktif",
    email: "gilang.pratama@smkn46.sch.id",
    gpa: 78.2,
    attendancePct: 91.5,
  },
  {
    id: "s8",
    nisn: "0082349014",
    nis: "24251030",
    fullName: "Hana Lestari",
    gender: "F",
    birthDate: "2008-05-11",
    birthPlace: "Bogor",
    className: "X-DKV-1",
    gradeLevel: 10,
    major: "DKV",
    academicStatus: "Aktif",
    email: "hana.lestari@smkn46.sch.id",
    gpa: 82.7,
    attendancePct: 95.4,
  },
];

const CLASS_BLUEPRINTS = [
  { className: "X-BR-1", gradeLevel: 10, major: "BR" },
  { className: "X-MP-1", gradeLevel: 10, major: "MP" },
  { className: "X-DKV-1", gradeLevel: 10, major: "DKV" },
  { className: "XI-RPL-1", gradeLevel: 11, major: "RPL" },
  { className: "XI-DKV-1", gradeLevel: 11, major: "DKV" },
  { className: "XI-MP-1", gradeLevel: 11, major: "MP" },
  { className: "XII-RPL-1", gradeLevel: 12, major: "RPL" },
  { className: "XII-AK-1", gradeLevel: 12, major: "AK" },
] as const;

const MALE_FIRST_NAMES = [
  "Aditya", "Alif", "Arif", "Bima", "Daffa", "Danang", "Dimas", "Eko", "Fajar",
  "Farhan", "Galih", "Haikal", "Hendra", "Ilham", "Indra", "Kevin", "Lukman",
  "Naufal", "Rafi", "Raka", "Reza", "Rizky", "Satria", "Taufik", "Yoga",
];
const FEMALE_FIRST_NAMES = [
  "Adinda", "Alya", "Amelia", "Anisa", "Aulia", "Bella", "Citra", "Desi", "Dinda",
  "Eka", "Fitri", "Gita", "Intan", "Kartika", "Laras", "Maya", "Nadia", "Nabila",
  "Putri", "Rahma", "Rani", "Salsabila", "Siti", "Tiara", "Zahra",
];
const LAST_NAMES = [
  "Pratama", "Saputra", "Wijaya", "Kusuma", "Ramadhan", "Nugroho", "Hidayat",
  "Santoso", "Permana", "Maulana", "Anggraini", "Lestari", "Puspita", "Safitri",
  "Wulandari", "Utami", "Kurniawan", "Setiawan", "Firmansyah", "Hermawan",
];
const BIRTH_PLACES = ["Jakarta", "Bekasi", "Depok", "Bogor", "Tangerang", "Bandung", "Semarang"];

function generateStudentsPerClass(targetPerClass = 36): StudentItem[] {
  const result: StudentItem[] = [...BASE_STUDENTS];
  let seq = 9;

  for (let cIdx = 0; cIdx < CLASS_BLUEPRINTS.length; cIdx++) {
    const cls = CLASS_BLUEPRINTS[cIdx];
    const existingCount = result.filter((s) => s.className === cls.className).length;
    const needed = Math.max(0, targetPerClass - existingCount);

    for (let i = 0; i < needed; i++) {
      const seed = cIdx * 40 + i;
      const isMale = (seed + i) % 2 === 0;
      const firstList = isMale ? MALE_FIRST_NAMES : FEMALE_FIRST_NAMES;
      const firstName = firstList[(seed * 3 + i) % firstList.length];
      const lastName = LAST_NAMES[(seed * 5 + i * 2) % LAST_NAMES.length];
      const birthYear = cls.gradeLevel === 12 ? 2006 : cls.gradeLevel === 11 ? 2007 : 2008;
      const month = String(((seed + i) % 12) + 1).padStart(2, "0");
      const day = String(((seed * 2 + i) % 27) + 1).padStart(2, "0");
      const nisn = `00${birthYear - 2000}${String(100000 + seq).slice(-6)}`;
      const nis = `${birthYear - 1984}${String(1000 + seq).slice(-4)}`;
      const gpa = Number((74.5 + ((seed * 7 + i * 3) % 185) / 10).toFixed(1));
      const attendancePct = Number((89.5 + ((seed * 3 + i * 2) % 98) / 10).toFixed(1));

      result.push({
        id: `s${seq}`,
        nisn,
        nis,
        fullName: `${firstName} ${lastName}`,
        gender: isMale ? "M" : "F",
        birthDate: `${birthYear}-${month}-${day}`,
        birthPlace: BIRTH_PLACES[seed % BIRTH_PLACES.length],
        className: cls.className,
        gradeLevel: cls.gradeLevel,
        major: cls.major,
        academicStatus: "Aktif",
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${seq}@student.smkn46.sch.id`,
        gpa,
        attendancePct,
      });
      seq++;
    }
  }
  return result;
}

export const INITIAL_STUDENTS: StudentItem[] = generateStudentsPerClass(36);

export const INITIAL_TEACHERS: TeacherItem[] = [
  {
    id: "t1",
    nip: "197805122003122004",
    fullName: "Reni, S.Pd.",
    gender: "F",
    specialization: "Rekayasa Perangkat Lunak (RPL)",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["XI-RPL-1", "XII-RPL-1"],
    email: "teacher.rpl@smkn46.sch.id",
    phone: "(021) 8195127",
  },
  {
    id: "t2",
    nip: "197203151998021002",
    fullName: "Kukuh Pribadi, S.Pd.",
    gender: "M",
    specialization: "Desain Komunikasi Visual (DKV)",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["X-DKV-1", "XI-DKV-1"],
    email: "teacher.dkv@smkn46.sch.id",
    phone: "(021) 8195127",
  },
  {
    id: "t3",
    nip: "198409202008012009",
    fullName: "Hilaliah, S.Pd.",
    gender: "F",
    specialization: "Akuntansi dan Keuangan Lembaga (AK)",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["XII-AK-1"],
    email: "hilaliah@smkn46.sch.id",
    phone: "(021) 8195127",
  },
  {
    id: "t4",
    nip: "198602142010011005",
    fullName: "Irfan Mahmudi, S.E.",
    gender: "M",
    specialization: "Manajemen Perkantoran (MP)",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["X-MP-1", "XI-MP-1"],
    email: "irfan.mahmudi@smkn46.sch.id",
    phone: "(021) 8195127",
  },
  {
    id: "t5",
    nip: "198807112014032007",
    fullName: "Niken Riyaningsih, S.Pd.",
    gender: "F",
    specialization: "Bisnis Retail (BR)",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["X-BR-1"],
    email: "niken.riyaningsih@smkn46.sch.id",
    phone: "(021) 8195127",
  },
];

export const INITIAL_CLASSES: ClassItem[] = [
  { id: "c1", name: "X-BR-1", gradeLevel: 10, major: "BR", homeroomTeacher: "Niken Riyaningsih, S.Pd.", studentCount: 36, averageScore: 79.8 },
  { id: "c2", name: "X-MP-1", gradeLevel: 10, major: "MP", homeroomTeacher: "Irfan Mahmudi, S.E.", studentCount: 36, averageScore: 81.4 },
  { id: "c3", name: "X-DKV-1", gradeLevel: 10, major: "DKV", homeroomTeacher: "Kukuh Pribadi, S.Pd.", studentCount: 36, averageScore: 82.7 },
  { id: "c4", name: "XI-RPL-1", gradeLevel: 11, major: "RPL", homeroomTeacher: "Reni, S.Pd.", studentCount: 36, averageScore: 78.1 },
  { id: "c5", name: "XI-DKV-1", gradeLevel: 11, major: "DKV", homeroomTeacher: "Kukuh Pribadi, S.Pd.", studentCount: 36, averageScore: 84.1 },
  { id: "c6", name: "XI-MP-1", gradeLevel: 11, major: "MP", homeroomTeacher: "Irfan Mahmudi, S.E.", studentCount: 36, averageScore: 78.9 },
  { id: "c7", name: "XII-RPL-1", gradeLevel: 12, major: "RPL", homeroomTeacher: "Reni, S.Pd.", studentCount: 36, averageScore: 86.4 },
  { id: "c8", name: "XII-AK-1", gradeLevel: 12, major: "AK", homeroomTeacher: "Hilaliah, S.Pd.", studentCount: 36, averageScore: 84.6 },
];

export const INITIAL_SUBJECTS: SubjectItem[] = [
  { id: "sub1", code: "MAT-W", name: "Matematika", category: "GENERAL", passingGrade: 75, teacherName: "Reni, S.Pd." },
  { id: "sub2", code: "RPL-P", name: "Pemrograman Web & Perangkat Lunak", category: "SCIENCE", passingGrade: 75, teacherName: "Reni, S.Pd." },
  { id: "sub3", code: "AKL-P", name: "Akuntansi Keuangan Lembaga", category: "SOCIAL", passingGrade: 75, teacherName: "Hilaliah, S.Pd." },
  { id: "sub4", code: "DKV-P", name: "Desain Komunikasi Visual", category: "SCIENCE", passingGrade: 75, teacherName: "Kukuh Pribadi, S.Pd." },
  { id: "sub5", code: "MPL-P", name: "Manajemen Perkantoran & Layanan Bisnis", category: "SOCIAL", passingGrade: 75, teacherName: "Irfan Mahmudi, S.E." },
  { id: "sub6", code: "BR-P", name: "Pengelolaan Bisnis Retail", category: "SOCIAL", passingGrade: 75, teacherName: "Niken Riyaningsih, S.Pd." },
  { id: "sub7", code: "BIN-W", name: "Bahasa Indonesia", category: "GENERAL", passingGrade: 75, teacherName: "Niken Riyaningsih, S.Pd." },
  { id: "sub8", code: "BIG-W", name: "Bahasa Inggris", category: "GENERAL", passingGrade: 75, teacherName: "Hilaliah, S.Pd." },
];

export const INITIAL_ACADEMIC_RECORDS: AcademicRecordItem[] = [
  // Ahmad Fadhil Pratama (XII-RPL-1) - Sem 1 s/d Sem 5
  { id: "ar1", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", subjectName: "Pemrograman Web & Perangkat Lunak", assessmentType: "PAS", score: 96, letterGrade: "A", semester: "Sem 5", academicYear: "2024/2025", assessedAt: "2024-11-20" },
  { id: "ar2", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", subjectName: "Matematika", assessmentType: "PAS", score: 92, letterGrade: "A", semester: "Sem 5", academicYear: "2024/2025", assessedAt: "2024-11-21" },
  { id: "ar8", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", subjectName: "Pemrograman Web & Perangkat Lunak", assessmentType: "TKA", score: 91, letterGrade: "A", semester: "Sem 5", academicYear: "2024/2025", assessedAt: "2024-11-10" },
  { id: "ar9", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", subjectName: "Bahasa Inggris", assessmentType: "UH1", score: 89, letterGrade: "A-", semester: "Sem 4", academicYear: "2023/2024", assessedAt: "2024-05-12" },
  { id: "ar10", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", subjectName: "Matematika", assessmentType: "PTS", score: 86, letterGrade: "A-", semester: "Sem 3", academicYear: "2023/2024", assessedAt: "2023-10-18" },
  { id: "ar11", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", subjectName: "Bahasa Indonesia", assessmentType: "UH2", score: 84, letterGrade: "B+", semester: "Sem 2", academicYear: "2022/2023", assessedAt: "2023-04-20" },
  { id: "ar12", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", subjectName: "Matematika", assessmentType: "PAS", score: 83, letterGrade: "B+", semester: "Sem 1", academicYear: "2022/2023", assessedAt: "2022-12-08" },

  // Aisyah Putri Maharani (XII-AK-1)
  { id: "ar3", studentId: "s2", studentName: "Aisyah Putri Maharani", className: "XII-AK-1", subjectName: "Akuntansi Keuangan Lembaga", assessmentType: "PAS", score: 94, letterGrade: "A", semester: "Sem 5", academicYear: "2024/2025", assessedAt: "2024-11-20" },
  { id: "ar13", studentId: "s2", studentName: "Aisyah Putri Maharani", className: "XII-AK-1", subjectName: "Akuntansi Keuangan Lembaga", assessmentType: "TKA", score: 88, letterGrade: "A-", semester: "Sem 5", academicYear: "2024/2025", assessedAt: "2024-11-10" },
  { id: "ar14", studentId: "s2", studentName: "Aisyah Putri Maharani", className: "XII-AK-1", subjectName: "Matematika", assessmentType: "UH1", score: 87, letterGrade: "A-", semester: "Sem 4", academicYear: "2023/2024", assessedAt: "2024-04-16" },
  { id: "ar15", studentId: "s2", studentName: "Aisyah Putri Maharani", className: "XII-AK-1", subjectName: "Bahasa Inggris", assessmentType: "PAS", score: 90, letterGrade: "A", semester: "Sem 3", academicYear: "2023/2024", assessedAt: "2023-12-05" },
  { id: "ar16", studentId: "s2", studentName: "Aisyah Putri Maharani", className: "XII-AK-1", subjectName: "Bahasa Indonesia", assessmentType: "UH2", score: 85, letterGrade: "B+", semester: "Sem 2", academicYear: "2022/2023", assessedAt: "2023-05-02" },
  { id: "ar17", studentId: "s2", studentName: "Aisyah Putri Maharani", className: "XII-AK-1", subjectName: "Akuntansi Keuangan Lembaga", assessmentType: "PTS", score: 84, letterGrade: "B+", semester: "Sem 1", academicYear: "2022/2023", assessedAt: "2022-10-14" },

  // Bagus Tri Wicaksono (XI-RPL-1)
  { id: "ar4", studentId: "s3", studentName: "Bagus Tri Wicaksono", className: "XI-RPL-1", subjectName: "Matematika", assessmentType: "UH2", score: 68, letterGrade: "C", semester: "Sem 3", academicYear: "2024/2025", assessedAt: "2024-11-15" },
  { id: "ar18", studentId: "s3", studentName: "Bagus Tri Wicaksono", className: "XI-RPL-1", subjectName: "Pemrograman Web & Perangkat Lunak", assessmentType: "TKA", score: 78, letterGrade: "B", semester: "Sem 3", academicYear: "2024/2025", assessedAt: "2024-11-10" },
  { id: "ar19", studentId: "s3", studentName: "Bagus Tri Wicaksono", className: "XI-RPL-1", subjectName: "Bahasa Inggris", assessmentType: "PAS", score: 79, letterGrade: "B", semester: "Sem 2", academicYear: "2023/2024", assessedAt: "2024-06-05" },
  { id: "ar20", studentId: "s3", studentName: "Bagus Tri Wicaksono", className: "XI-RPL-1", subjectName: "Matematika", assessmentType: "PTS", score: 74, letterGrade: "C", semester: "Sem 1", academicYear: "2023/2024", assessedAt: "2023-10-11" },

  // Cantika Dewi Kirana (XI-DKV-1)
  { id: "ar5", studentId: "s4", studentName: "Cantika Dewi Kirana", className: "XI-DKV-1", subjectName: "Desain Komunikasi Visual", assessmentType: "UH2", score: 85, letterGrade: "B+", semester: "Sem 3", academicYear: "2024/2025", assessedAt: "2024-11-15" },
  { id: "ar21", studentId: "s4", studentName: "Cantika Dewi Kirana", className: "XI-DKV-1", subjectName: "Desain Komunikasi Visual", assessmentType: "TKA", score: 86, letterGrade: "A-", semester: "Sem 3", academicYear: "2024/2025", assessedAt: "2024-11-10" },
  { id: "ar22", studentId: "s4", studentName: "Cantika Dewi Kirana", className: "XI-DKV-1", subjectName: "Bahasa Indonesia", assessmentType: "PAS", score: 88, letterGrade: "A-", semester: "Sem 2", academicYear: "2023/2024", assessedAt: "2024-06-06" },

  // Dicky Surya Ramadhan (X-BR-1)
  { id: "ar6", studentId: "s5", studentName: "Dicky Surya Ramadhan", className: "X-BR-1", subjectName: "Pengelolaan Bisnis Retail", assessmentType: "PTS", score: 82, letterGrade: "B", semester: "Sem 1", academicYear: "2024/2025", assessedAt: "2024-10-10" },
  { id: "ar23", studentId: "s5", studentName: "Dicky Surya Ramadhan", className: "X-BR-1", subjectName: "Matematika", assessmentType: "UH1", score: 77, letterGrade: "B", semester: "Sem 1", academicYear: "2024/2025", assessedAt: "2024-09-20" },

  // Fatimah Nur Azizah (X-MP-1)
  { id: "ar7", studentId: "s6", studentName: "Fatimah Nur Azizah", className: "X-MP-1", subjectName: "Manajemen Perkantoran & Layanan Bisnis", assessmentType: "PTS", score: 88, letterGrade: "A-", semester: "Sem 1", academicYear: "2024/2025", assessedAt: "2024-10-12" },
  { id: "ar24", studentId: "s6", studentName: "Fatimah Nur Azizah", className: "X-MP-1", subjectName: "Bahasa Inggris", assessmentType: "TKA", score: 84, letterGrade: "B+", semester: "Sem 1", academicYear: "2024/2025", assessedAt: "2024-11-09" },

  // Gilang Pratama Putra (XI-MP-1)
  { id: "ar25", studentId: "s7", studentName: "Gilang Pratama Putra", className: "XI-MP-1", subjectName: "Manajemen Perkantoran & Layanan Bisnis", assessmentType: "UH1", score: 80, letterGrade: "B", semester: "Sem 3", academicYear: "2024/2025", assessedAt: "2024-10-15" },
  { id: "ar26", studentId: "s7", studentName: "Gilang Pratama Putra", className: "XI-MP-1", subjectName: "Bahasa Indonesia", assessmentType: "PAS", score: 78, letterGrade: "B", semester: "Sem 2", academicYear: "2023/2024", assessedAt: "2024-06-03" },

  // Hana Lestari (X-DKV-1)
  { id: "ar27", studentId: "s8", studentName: "Hana Lestari", className: "X-DKV-1", subjectName: "Desain Komunikasi Visual", assessmentType: "UH1", score: 84, letterGrade: "B+", semester: "Sem 1", academicYear: "2024/2025", assessedAt: "2024-10-08" },
  { id: "ar28", studentId: "s8", studentName: "Hana Lestari", className: "X-DKV-1", subjectName: "Matematika", assessmentType: "PTS", score: 81, letterGrade: "B", semester: "Sem 1", academicYear: "2024/2025", assessedAt: "2024-10-14" },
];

export const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  { id: "ach1", studentName: "Ahmad Fadhil Pratama", className: "XII-RPL-1", title: "Juara 1 LKS Web Technologies Tingkat Provinsi DKI Jakarta", category: "SCIENCE", level: "PROVINCE", rank: "1ST", awardedDate: "2024-11-10" },
  { id: "ach2", studentName: "Aisyah Putri Maharani", className: "XII-AK-1", title: "Juara 2 Olimpiade Akuntansi Nasional SMK", category: "ACADEMIC", level: "NATIONAL", rank: "2ND", awardedDate: "2024-10-15" },
  { id: "ach3", studentName: "Bagus Tri Wicaksono", className: "XI-RPL-1", title: "Juara 1 Lomba Basket Antar-SMK Se-Jakarta (O2SN)", category: "SPORTS", level: "DISTRICT", rank: "1ST", awardedDate: "2024-09-22" },
  { id: "ach4", studentName: "Cantika Dewi Kirana", className: "XI-DKV-1", title: "Medali Perak LKS Graphic Design Technology (DKV)", category: "ARTS", level: "PROVINCE", rank: "2ND", awardedDate: "2024-08-30" },
];

export const INITIAL_FACILITIES: FacilityItem[] = [
  { id: "f1", code: "LAB-RPL", name: "Laboratorium RPL (Rekayasa Perangkat Lunak)", category: "LAB", location: "Gedung B Lt. 2", conditionStatus: "GOOD", capacity: 40, lastInspectedAt: "2024-11-15" },
  { id: "f2", code: "LAB-DKV", name: "Laboratorium DKV (Desain Komunikasi Visual)", category: "LAB", location: "Gedung B Lt. 2", conditionStatus: "MINOR_DAMAGE", capacity: 40, lastInspectedAt: "2024-11-20" },
  { id: "f3", code: "LAB-AKL", name: "Laboratorium AKL (Akuntansi & Keuangan)", category: "LAB", location: "Gedung C Lt. 1", conditionStatus: "GOOD", capacity: 36, lastInspectedAt: "2024-11-10" },
  { id: "f4", code: "LAB-OTKP", name: "Laboratorium OTKP / Manajemen Perkantoran", category: "LAB", location: "Gedung C Lt. 2", conditionStatus: "GOOD", capacity: 36, lastInspectedAt: "2024-11-12" },
  { id: "f5", code: "LAB-BDP", name: "Laboratorium BDP / Bisnis Retail & TeFa", category: "LAB", location: "Gedung A Lt. 1", conditionStatus: "GOOD", capacity: 36, lastInspectedAt: "2024-11-18" },
  { id: "f6", code: "PERPUS-46", name: "Perpustakaan SMKN 46 Jakarta", category: "LIBRARY", location: "Gedung A Lt. 1", conditionStatus: "GOOD", capacity: 100, lastInspectedAt: "2024-11-18" },
  { id: "f7", code: "LAP-OLAHRAGA", name: "Lapangan Olahraga & Upacara", category: "SPORTS", location: "Area Tengah Sekolah", conditionStatus: "GOOD", capacity: 500, lastInspectedAt: "2024-11-01" },
  { id: "f8", code: "R-KELAS-XI1", name: "Ruang Kelas XI-RPL-1", category: "CLASSROOM", location: "Gedung B Lt. 1", conditionStatus: "MINOR_DAMAGE", capacity: 36, lastInspectedAt: "2024-11-14" },
  { id: "f9", code: "TOILET-SISWA-B", name: "Toilet Siswa Gedung B", category: "TOILET", location: "Gedung B Lt. 1", conditionStatus: "HEAVY_DAMAGE", capacity: 6, lastInspectedAt: "2024-11-22" },
];

export const INITIAL_FACILITY_REPORTS: FacilityReportItem[] = [
  {
    id: "fr1",
    facilityCode: "LAB-DKV",
    facilityName: "Laboratorium DKV (Desain Komunikasi Visual)",
    reporterName: "Kukuh Pribadi, S.Pd.",
    title: "AC Ruang Lab DKV Mengalami Kebocoran Air dan Tidak Dingin",
    description: "Unit pendingin AC split barat meneteskan air ke meja komputer grafis no 12-14. Suhu ruangan mencapai 29C.",
    urgency: "HIGH",
    status: "INVESTIGATING",
    reportedAt: "2024-11-25T08:30:00Z",
  },
  {
    id: "fr2",
    facilityCode: "R-KELAS-XI1",
    facilityName: "Ruang Kelas XI-RPL-1",
    reporterName: "Reni, S.Pd.",
    title: "Lampu Proyektor Berkedip dan Redup",
    description: "Proyektor infocus sering mati mendadak saat pembelajaran praktik.",
    urgency: "MEDIUM",
    status: "PENDING",
    reportedAt: "2024-11-27T10:15:00Z",
  },
  {
    id: "fr3",
    facilityCode: "TOILET-SISWA-B",
    facilityName: "Toilet Siswa Gedung B",
    reporterName: "Ahmad Fadhil Pratama",
    title: "Kran Air Utama Patah & Pintu Bilik No 2 Rusak",
    description: "Aliran air terbuang dan bilik toilet tidak dapat dikunci dari dalam.",
    urgency: "CRITICAL",
    status: "PENDING",
    reportedAt: "2024-11-28T13:45:00Z",
  },
];
