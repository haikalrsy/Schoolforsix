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
  assessmentType: "UH1" | "UH2" | "PTS" | "PAS";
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
  npsn: "20103214",
  name: "SMA Negeri 1 Prestasi Nusantara",
  address: "Jl. Pendidikan No. 45, Kebayoran Baru, Jakarta Selatan",
  phone: "(021) 789-2234",
  email: "info@nusantara.sch.id",
  status: "active",
};

export const DEMO_USERS: DemoUser[] = [
  {
    id: "1",
    email: "superadmin@schoolmind.id",
    fullName: "Ahmad Fauzi, S.Kom. (SysAdmin)",
    role: "SUPER_ADMIN",
    passwordPlain: "Admin123!",
  },
  {
    id: "2",
    email: "principal@nusantara.sch.id",
    fullName: "Dr. H. Bambang Soedirman, M.Pd.",
    role: "SCHOOL_PRINCIPAL",
    passwordPlain: "Kepsek123!",
  },
  {
    id: "3",
    email: "teacher.math@nusantara.sch.id",
    fullName: "Siti Rahmawati, S.Pd.",
    role: "TEACHER",
    passwordPlain: "Guru123!",
    profileId: "t1",
  },
  {
    id: "4",
    email: "teacher.physics@nusantara.sch.id",
    fullName: "Drs. Hendro Wibowo",
    role: "TEACHER",
    passwordPlain: "Guru123!",
    profileId: "t2",
  },
  {
    id: "5",
    email: "staff@nusantara.sch.id",
    fullName: "Rudi Hermawan, S.Kom.",
    role: "ADMIN_STAFF",
    passwordPlain: "Staff123!",
  },
  {
    id: "6",
    email: "student.fadhil@nusantara.sch.id",
    fullName: "Ahmad Fadhil Pratama",
    role: "STUDENT",
    passwordPlain: "Siswa123!",
    profileId: "s1",
  },
  {
    id: "7",
    email: "student.aisyah@nusantara.sch.id",
    fullName: "Aisyah Putri Maharani",
    role: "STUDENT",
    passwordPlain: "Siswa123!",
    profileId: "s2",
  },
  {
    id: "8",
    email: "parent.fadhil@nusantara.sch.id",
    fullName: "Ir. Budi Santoso",
    role: "PARENT",
    passwordPlain: "Ortu123!",
    profileId: "p1",
  },
];

export const INITIAL_STUDENTS: StudentItem[] = [
  {
    id: "s1",
    nisn: "0068412901",
    nis: "22231001",
    fullName: "Ahmad Fadhil Pratama",
    gender: "M",
    birthDate: "2006-04-12",
    birthPlace: "Jakarta",
    className: "XII-MIPA-1",
    gradeLevel: 12,
    major: "MIPA",
    academicStatus: "Aktif",
    email: "student.fadhil@nusantara.sch.id",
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
    className: "XII-MIPA-1",
    gradeLevel: 12,
    major: "MIPA",
    academicStatus: "Aktif",
    email: "student.aisyah@nusantara.sch.id",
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
    className: "XI-MIPA-2",
    gradeLevel: 11,
    major: "MIPA",
    academicStatus: "Aktif",
    email: "bagus.tri@nusantara.sch.id",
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
    className: "XI-MIPA-2",
    gradeLevel: 11,
    major: "MIPA",
    academicStatus: "Aktif",
    email: "cantika.dewi@nusantara.sch.id",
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
    className: "X-IPS-1",
    gradeLevel: 10,
    major: "IPS",
    academicStatus: "Aktif",
    email: "dicky.surya@nusantara.sch.id",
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
    className: "X-IPS-1",
    gradeLevel: 10,
    major: "IPS",
    academicStatus: "Aktif",
    email: "fatimah.azizah@nusantara.sch.id",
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
    className: "XI-IPS-1",
    gradeLevel: 11,
    major: "IPS",
    academicStatus: "Aktif",
    email: "gilang.pratama@nusantara.sch.id",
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
    className: "X-MIPA-1",
    gradeLevel: 10,
    major: "MIPA",
    academicStatus: "Aktif",
    email: "hana.lestari@nusantara.sch.id",
    gpa: 82.7,
    attendancePct: 95.4,
  },
];

export const INITIAL_TEACHERS: TeacherItem[] = [
  {
    id: "t1",
    nip: "197805122003122004",
    fullName: "Siti Rahmawati, S.Pd.",
    gender: "F",
    specialization: "Matematika",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["X-MIPA-1", "XI-MIPA-2", "XII-MIPA-1"],
    email: "teacher.math@nusantara.sch.id",
    phone: "0812-9844-3211",
  },
  {
    id: "t2",
    nip: "197203151998021002",
    fullName: "Drs. Hendro Wibowo",
    gender: "M",
    specialization: "Fisika",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["XI-MIPA-1", "XII-MIPA-1"],
    email: "teacher.physics@nusantara.sch.id",
    phone: "0811-3422-5566",
  },
  {
    id: "t3",
    nip: "198409202008012009",
    fullName: "Dewi Kartika, M.Pd.",
    gender: "F",
    specialization: "Bahasa Indonesia",
    employmentStatus: "Tetap (PNS)",
    assignedClasses: ["X-IPS-1", "XI-IPS-1", "XII-IPS-1"],
    email: "dewi.kartika@nusantara.sch.id",
    phone: "0813-7766-9900",
  },
  {
    id: "t4",
    nip: "198902142015031005",
    fullName: "Rian Hidayat, S.Si.",
    gender: "M",
    specialization: "Kimia",
    employmentStatus: "Kontrak (PPPK)",
    assignedClasses: ["X-MIPA-1", "XI-MIPA-2"],
    email: "rian.hidayat@nusantara.sch.id",
    phone: "0815-4433-2211",
  },
];

export const INITIAL_CLASSES: ClassItem[] = [
  { id: "c1", name: "X-MIPA-1", gradeLevel: 10, major: "MIPA", homeroomTeacher: "Rian Hidayat, S.Si.", studentCount: 36, averageScore: 81.2 },
  { id: "c2", name: "X-MIPA-2", gradeLevel: 10, major: "MIPA", homeroomTeacher: "Nurul Aini, S.Pd.", studentCount: 36, averageScore: 79.8 },
  { id: "c3", name: "X-IPS-1", gradeLevel: 10, major: "IPS", homeroomTeacher: "Dewi Kartika, M.Pd.", studentCount: 36, averageScore: 78.4 },
  { id: "c4", name: "XI-MIPA-1", gradeLevel: 11, major: "MIPA", homeroomTeacher: "Drs. Hendro Wibowo", studentCount: 36, averageScore: 82.5 },
  { id: "c5", name: "XI-MIPA-2", gradeLevel: 11, major: "MIPA", homeroomTeacher: "Siti Rahmawati, S.Pd.", studentCount: 36, averageScore: 78.1 },
  { id: "c6", name: "XI-IPS-1", gradeLevel: 11, major: "IPS", homeroomTeacher: "Agus Pratama, S.Pd.", studentCount: 36, averageScore: 77.9 },
  { id: "c7", name: "XII-MIPA-1", gradeLevel: 12, major: "MIPA", homeroomTeacher: "Dra. Sri Mulyani", studentCount: 36, averageScore: 86.4 },
  { id: "c8", name: "XII-IPS-1", gradeLevel: 12, major: "IPS", homeroomTeacher: "Bambang Irawan, M.Si.", studentCount: 36, averageScore: 80.6 },
];

export const INITIAL_SUBJECTS: SubjectItem[] = [
  { id: "sub1", code: "MAT-W", name: "Matematika Wajib", category: "GENERAL", passingGrade: 75, teacherName: "Siti Rahmawati, S.Pd." },
  { id: "sub2", code: "FIS-P", name: "Fisika Peminatan", category: "SCIENCE", passingGrade: 75, teacherName: "Drs. Hendro Wibowo" },
  { id: "sub3", code: "KIM-P", name: "Kimia Peminatan", category: "SCIENCE", passingGrade: 75, teacherName: "Rian Hidayat, S.Si." },
  { id: "sub4", code: "BIO-P", name: "Biologi Peminatan", category: "SCIENCE", passingGrade: 75, teacherName: "Dr. Lilis Suryani" },
  { id: "sub5", code: "BIN-W", name: "Bahasa Indonesia", category: "GENERAL", passingGrade: 75, teacherName: "Dewi Kartika, M.Pd." },
  { id: "sub6", code: "BIG-W", name: "Bahasa Inggris", category: "GENERAL", passingGrade: 75, teacherName: "Sarah Johnson, M.A." },
  { id: "sub7", code: "EKO-P", name: "Ekonomi Peminatan", category: "SOCIAL", passingGrade: 75, teacherName: "Agus Pratama, S.Pd." },
  { id: "sub8", code: "SOS-P", name: "Sosiologi Peminatan", category: "SOCIAL", passingGrade: 75, teacherName: "Bambang Irawan, M.Si." },
];

export const INITIAL_ACADEMIC_RECORDS: AcademicRecordItem[] = [
  { id: "ar1", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-MIPA-1", subjectName: "Fisika Peminatan", assessmentType: "PAS", score: 96, letterGrade: "A", semester: "Ganjil", academicYear: "2024/2025", assessedAt: "2024-11-20" },
  { id: "ar2", studentId: "s1", studentName: "Ahmad Fadhil Pratama", className: "XII-MIPA-1", subjectName: "Matematika Wajib", assessmentType: "PAS", score: 92, letterGrade: "A", semester: "Ganjil", academicYear: "2024/2025", assessedAt: "2024-11-21" },
  { id: "ar3", studentId: "s2", studentName: "Aisyah Putri Maharani", className: "XII-MIPA-1", subjectName: "Kimia Peminatan", assessmentType: "PAS", score: 94, letterGrade: "A", semester: "Ganjil", academicYear: "2024/2025", assessedAt: "2024-11-20" },
  { id: "ar4", studentId: "s3", studentName: "Bagus Tri Wicaksono", className: "XI-MIPA-2", subjectName: "Matematika Wajib", assessmentType: "UH2", score: 68, letterGrade: "C", semester: "Ganjil", academicYear: "2024/2025", assessedAt: "2024-11-15" },
  { id: "ar5", studentId: "s4", studentName: "Cantika Dewi Kirana", className: "XI-MIPA-2", subjectName: "Matematika Wajib", assessmentType: "UH2", score: 85, letterGrade: "B+", semester: "Ganjil", academicYear: "2024/2025", assessedAt: "2024-11-15" },
  { id: "ar6", studentId: "s5", studentName: "Dicky Surya Ramadhan", className: "X-IPS-1", subjectName: "Ekonomi Peminatan", assessmentType: "PTS", score: 82, letterGrade: "B", semester: "Ganjil", academicYear: "2024/2025", assessedAt: "2024-10-10" },
  { id: "ar7", studentId: "s6", studentName: "Fatimah Nur Azizah", className: "X-IPS-1", subjectName: "Sosiologi Peminatan", assessmentType: "PTS", score: 88, letterGrade: "A-", semester: "Ganjil", academicYear: "2024/2025", assessedAt: "2024-10-12" },
];

export const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  { id: "ach1", studentName: "Ahmad Fadhil Pratama", className: "XII-MIPA-1", title: "Medali Emas Olimpiade Sains Nasional (OSN) Fisika", category: "SCIENCE", level: "PROVINCE", rank: "1ST", awardedDate: "2024-11-10" },
  { id: "ach2", studentName: "Aisyah Putri Maharani", className: "XII-MIPA-1", title: "Juara 2 National Chemistry Olympiad", category: "ACADEMIC", level: "NATIONAL", rank: "2ND", awardedDate: "2024-10-15" },
  { id: "ach3", studentName: "Bagus Tri Wicaksono", className: "XI-MIPA-2", title: "Juara 1 Lomba Basket Antar-SMA Se-Jabodetabek (O2SN)", category: "SPORTS", level: "DISTRICT", rank: "1ST", awardedDate: "2024-09-22" },
  { id: "ach4", studentName: "Cantika Dewi Kirana", className: "XI-MIPA-2", title: "Medali Perak Festival Lomba Seni Siswa Nasional (FLS2N) Solo Vokal", category: "ARTS", level: "PROVINCE", rank: "2ND", awardedDate: "2024-08-30" },
];

export const INITIAL_FACILITIES: FacilityItem[] = [
  { id: "f1", code: "LAB-KOM-A", name: "Laboratorium Komputer A", category: "LAB", location: "Gedung B Lt. 2", conditionStatus: "GOOD", capacity: 40, lastInspectedAt: "2024-11-15" },
  { id: "f2", code: "LAB-KOM-B", name: "Laboratorium Komputer B", category: "LAB", location: "Gedung B Lt. 2", conditionStatus: "MINOR_DAMAGE", capacity: 40, lastInspectedAt: "2024-11-20" },
  { id: "f3", code: "LAB-KIM", name: "Laboratorium Kimia Terpadu", category: "LAB", location: "Gedung C Lt. 1", conditionStatus: "GOOD", capacity: 36, lastInspectedAt: "2024-11-10" },
  { id: "f4", code: "LAB-FIS", name: "Laboratorium Fisika", category: "LAB", location: "Gedung C Lt. 2", conditionStatus: "GOOD", capacity: 36, lastInspectedAt: "2024-11-12" },
  { id: "f5", code: "PERPUS-UTAMA", name: "Perpustakaan Digital Ki Hajar Dewantara", category: "LIBRARY", location: "Gedung A Lt. 1", conditionStatus: "GOOD", capacity: 100, lastInspectedAt: "2024-11-18" },
  { id: "f6", code: "AULA-SERBAGUNA", name: "Aula Graha Prestasi", category: "SPORTS", location: "Gedung Utama", conditionStatus: "GOOD", capacity: 500, lastInspectedAt: "2024-11-01" },
  { id: "f7", code: "R-KELAS-X1", name: "Ruang Kelas X-MIPA-1", category: "CLASSROOM", location: "Gedung A Lt. 2", conditionStatus: "GOOD", capacity: 36, lastInspectedAt: "2024-11-05" },
  { id: "f8", code: "R-KELAS-XI2", name: "Ruang Kelas XI-MIPA-2", category: "CLASSROOM", location: "Gedung B Lt. 1", conditionStatus: "MINOR_DAMAGE", capacity: 36, lastInspectedAt: "2024-11-14" },
  { id: "f9", code: "TOILET-SISWA-B", name: "Toilet Siswa Gedung B", category: "TOILET", location: "Gedung B Lt. 1", conditionStatus: "HEAVY_DAMAGE", capacity: 6, lastInspectedAt: "2024-11-22" },
];

export const INITIAL_FACILITY_REPORTS: FacilityReportItem[] = [
  {
    id: "fr1",
    facilityCode: "LAB-KOM-B",
    facilityName: "Laboratorium Komputer B",
    reporterName: "Rudi Hermawan, S.Kom.",
    title: "AC Ruang 2 Mengalami Kebocoran Air dan Tidak Dingin",
    description: "Unit pendingin AC split barat meneteskan air ke meja komputer no 12-14. Suhu ruangan mencapai 29C.",
    urgency: "HIGH",
    status: "INVESTIGATING",
    reportedAt: "2024-11-25T08:30:00Z",
  },
  {
    id: "fr2",
    facilityCode: "R-KELAS-XI2",
    facilityName: "Ruang Kelas XI-MIPA-2",
    reporterName: "Siti Rahmawati, S.Pd.",
    title: "Lampu Proyektor Berkedip dan Redup",
    description: "Proyektor infocus sering mati mendadak saat pembelajaran multimedia.",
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
