export type Role = "admin" | "guru" | "siswa";

export interface Profile {
  id: string;
  nama: string;
  email: string;
  role: Role;
  avatar_url?: string | null;
  kelas?: string;
}

export interface NotificationItem {
  id: string;
  judul: string;
  pesan: string;
  waktu: string;
  dibaca: boolean;
  tipe: "info" | "peringatan" | "sukses";
}

export interface UpcomingAssessment {
  id: string;
  judul: string;
  mapel: string;
  tipe: "Kuis" | "Tugas" | "Ujian";
  tenggat: string;
  durasiMenit: number;
  status: "Tersedia" | "Segera" | "Berlangsung";
}

export interface ProgressPoint {
  bulan: string;
  nilai: number;
  mapel: string;
}

export interface TopicMastery {
  topik: string;
  skor: number;
  kategori: "Kuat" | "Perlu Ditingkatkan";
}

export interface RecentResult {
  id: string;
  judul: string;
  mapel: string;
  tanggal: string;
  skor: number;
  kkm: number;
  status: "Tuntas" | "Remedial";
}

export interface StudyRecommendation {
  id: string;
  topik: string;
  mapel: string;
  skorSaatIni: number;
  saran: string;
  estimasiMenit: number;
}

export interface SiswaDashboardData {
  profile: Profile;
  motivasi: string;
  summary: {
    rataRataNilai: number;
    asesmenSelesai: number;
    asesmenAkanDatang: number;
    streakBelajarHari: number;
  };
  asesmenMendatang: UpcomingAssessment[];
  progresNilai: ProgressPoint[];
  penguasaanTopik: TopicMastery[];
  hasilTerbaru: RecentResult[];
  rekomendasiBelajar: StudyRecommendation[];
  tenggatKalender: { tanggal: number; judul: string; mapel: string }[];
}

export interface RunningAssessment {
  id: string;
  judul: string;
  kelas: string;
  mapel: string;
  status: "Draft" | "Aktif" | "Selesai";
  pengumpul: number;
  totalSiswa: number;
  tenggat: string;
}

export interface HardestQuestion {
  id: string;
  kode: string;
  ringkasan: string;
  mapel: string;
  persenBenar: number;
}

export interface AttentionStudent {
  id: string;
  nama: string;
  kelas: string;
  alasan: string;
  rataRata: number;
}

export interface GradingQueueItem {
  id: string;
  siswa: string;
  kelas: string;
  asesmen: string;
  jumlahEsai: number;
  dikumpulkan: string;
}

export interface GuruDashboardData {
  profile: Profile;
  summary: {
    kelasDiampu: number;
    asesmenAktif: number;
    perluDikoreksi: number;
    rataRataKelas: number;
  };
  asesmenBerjalan: RunningAssessment[];
  distribusiNilai: { rentang: string; jumlah: number }[];
  perbandinganKelas: { kelas: string; rataRata: number }[];
  butirSoalTersulit: HardestQuestion[];
  siswaPerluPerhatian: AttentionStudent[];
  antreanKoreksi: GradingQueueItem[];
}

export interface AdminUserRow {
  id: string;
  nama: string;
  email: string;
  role: Role;
  kelasAtauMapel: string;
  status: "Aktif" | "Menunggu";
  dibuat: string;
}

export interface ActivityLogItem {
  id: string;
  aktor: string;
  aksi: string;
  target: string;
  waktu: string;
}

export interface AdminDashboardData {
  profile: Profile;
  summary: {
    totalSiswa: number;
    totalGuru: number;
    totalKelas: number;
    asesmenBulanIni: number;
  };
  aktivitasHarian: { hari: string; pengerjaan: number; login: number }[];
  rataRataPerKelas: { kelas: string; rataRata: number }[];
  penggunaTerbaru: AdminUserRow[];
  logAktivitas: ActivityLogItem[];
  kesehatanData: {
    id: string;
    label: string;
    jumlah: number;
    tingkat: "aman" | "peringatan";
  }[];
}

// ============================================================================
// FASE 2 — MASTER DATA & BANK SOAL
// ============================================================================

export type QuestionType =
  | "pilihan_ganda"
  | "pilihan_ganda_kompleks"
  | "benar_salah"
  | "isian_singkat"
  | "menjodohkan"
  | "uraian";

export type QuestionDifficulty = "mudah" | "sedang" | "sulit";

export type QuestionStatus = "draf" | "aktif" | "arsip";

export interface ManagedUser {
  id: string;
  nama: string;
  email: string;
  role: Role;
  kelasId?: string | null;
  kelasNama?: string | null;
  isActive: boolean;
  deletedAt?: string | null;
  createdAt: string;
}

export interface SubjectItem {
  id: string;
  kode: string;
  nama: string;
  kkm: number;
  deletedAt?: string | null;
  createdAt: string;
}

export interface ClassSubjectTeacher {
  subjectId: string;
  guruId: string;
}

export interface ManagedClass {
  id: string;
  nama: string;
  tahunAjaran: string;
  waliKelasId?: string | null;
  memberIds: string[];
  subjectTeachers: ClassSubjectTeacher[];
  deletedAt?: string | null;
  createdAt: string;
}

export interface TopicItem {
  id: string;
  subjectId: string;
  nama: string;
  deskripsi?: string | null;
}

export interface QuestionOptionItem {
  id: string;
  kode: string;
  teks: string;
  pasanganTeks?: string | null;
  isCorrect: boolean;
  urutan: number;
}

export interface QuestionVersionItem {
  id: string;
  versionNumber: number;
  editedByNama: string;
  catatanRevisi: string;
  createdAt: string;
  isiSnapshot: string;
}

export interface BankQuestionItem {
  id: string;
  subjectId: string;
  topicId?: string | null;
  topikNama: string;
  guruId: string;
  guruNama: string;
  tipe: QuestionType;
  isi: string;
  mediaUrl?: string | null;
  opsi: QuestionOptionItem[];
  kunci: string;
  bobot: number;
  pembahasan: string;
  tingkat: QuestionDifficulty;
  estimasiMenit: number;
  status: QuestionStatus;
  isShared: boolean;
  allowPractice?: boolean;
  tags: string[];
  versions: QuestionVersionItem[];
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// FASE 4 — PENGERJAAN ASESMEN (SISI SISWA)
// ============================================================================

export type StudentSubmissionStatus = "berlangsung" | "dikumpulkan" | "dinilai";

export type SubmissionEventType =
  | "mulai"
  | "pindah_tab"
  | "keluar_layar_penuh"
  | "offline"
  | "online"
  | "kumpulkan"
  | "waktu_habis";

export interface AnswerRecord {
  questionId: string;
  jawaban: string;
  ragu: boolean;
  waktuDijawab: string;
  skorButir?: number | null;
  komentarGuru?: string;
  rubricScores?: Record<string, number>;
}

export interface SubmissionEventRecord {
  id: string;
  jenis: SubmissionEventType;
  detail?: string;
  waktu: string;
}

export interface StudentSubmissionRecord {
  id: string;
  assessmentId: string;
  siswaId: string;
  siswaNama: string;
  status: StudentSubmissionStatus;
  questionOrder: string[];
  optionSeeds: Record<string, string[]>;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string | null;
  skor?: number | null;
  activeSessionToken: string;
  answers: Record<string, AnswerRecord>;
  events: SubmissionEventRecord[];
}

// ============================================================================
// FASE 3 — PEMBUATAN & PENJADWALAN ASESMEN
// ============================================================================

export type AssessmentKind = "kuis" | "tugas" | "uh" | "uts" | "uas" | "remedial";

export type AssessmentStatus =
  | "draf"
  | "terjadwal"
  | "berlangsung"
  | "selesai"
  | "diarsipkan";

export type ShowResultMode = "langsung" | "setelah_ditutup" | "manual";

export type ProctoringMode = "nonaktif" | "standar" | "ketat";

export interface AssessmentQuestionRef {
  questionId: string;
  urutan: number;
  bobot: number;
}

export interface AssessmentSettings {
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  kkm: number;
  showResultMode: ShowResultMode;
  showExplanation: boolean;
  accessToken: string;
  proctoringMode: ProctoringMode;
  pgKompleksMode?: "semua_benar" | "parsial";
  nilaiDipublikasi?: boolean;
}

export interface AssessmentExtensionItem {
  id: string;
  siswaId: string;
  extraMinutes: number;
  extendedUntil: string;
  reason: string;
  grantedByNama: string;
  createdAt: string;
}

export interface AssessmentParticipantItem {
  siswaId: string;
  nama: string;
  kelasNama: string;
  status: "belum_mulai" | "proses" | "dikumpulkan" | "dinilai";
  skor?: number | null;
  submittedAt?: string | null;
}

export interface ManagedAssessment {
  id: string;
  judul: string;
  subjectId: string;
  guruId: string;
  guruNama: string;
  jenis: AssessmentKind;
  status: AssessmentStatus;
  instruksi: string;
  targetClassIds: string[];
  targetStudentIds: string[];
  isRemedial: boolean;
  parentAssessmentId?: string | null;
  questions: AssessmentQuestionRef[];
  mulai: string;
  selesai: string;
  durasiMenit: number;
  settings: AssessmentSettings;
  extensions: AssessmentExtensionItem[];
  participants: AssessmentParticipantItem[];
  annulledQuestionIds?: string[];
  bonusPoints?: number;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// FASE 5 — PENILAIAN, RUBRIK & AUDIT LOG
// ============================================================================

export interface RubricLevel {
  label: string;
  skor: number;
  deskripsi: string;
}

export interface RubricCriterion {
  id: string;
  nama: string;
  bobotMaks: number;
  levels: RubricLevel[];
}

export interface GradingRubric {
  questionId: string;
  kriteria: RubricCriterion[];
}

export interface GradeAuditLogItem {
  id: string;
  submissionId: string;
  assessmentId: string;
  siswaId: string;
  siswaNama: string;
  aktorNama: string;
  aksi: "koreksi_manual" | "regrade_kunci" | "nilai_tambahan" | "anulir_soal" | "publikasi";
  skorLama: number | null;
  skorBaru: number | null;
  catatan: string;
  createdAt: string;
}
