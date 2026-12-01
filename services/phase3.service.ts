import type { AssessmentStatus, ManagedAssessment } from "@/types/database";

export function computeEffectiveAssessmentStatus(
  assessment: Pick<ManagedAssessment, "status" | "mulai" | "selesai">,
  serverNowMs: number
): AssessmentStatus {
  if (assessment.status === "draf" || assessment.status === "diarsipkan") {
    return assessment.status;
  }
  const startMs = new Date(assessment.mulai).getTime();
  const endMs = new Date(assessment.selesai).getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return assessment.status;
  }
  if (serverNowMs < startMs) return "terjadwal";
  if (serverNowMs >= startMs && serverNowMs <= endMs) return "berlangsung";
  return "selesai";
}

export function buildInitialAssessments(): ManagedAssessment[] {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  return [
    {
      id: "asm-1",
      judul: "Ulangan Harian 1: Limit Fungsi Aljabar",
      subjectId: "sub-mat",
      guruId: "usr-guru-1",
      guruNama: "Ibu Ratna Sari, M.Pd.",
      jenis: "uh",
      status: "berlangsung",
      instruksi:
        "Kerjakan seluruh soal dengan teliti. Pastikan koneksi stabil sebelum menekan tombol Kumpulkan.",
      targetClassIds: ["cls-1", "cls-2"],
      targetStudentIds: [],
      isRemedial: false,
      questions: [
        { questionId: "q-1", urutan: 1, bobot: 10 },
        { questionId: "q-4", urutan: 2, bobot: 10 },
      ],
      mulai: new Date(now - 2 * hour).toISOString(),
      selesai: new Date(now + 4 * hour).toISOString(),
      durasiMenit: 45,
      settings: {
        maxAttempts: 1,
        shuffleQuestions: true,
        shuffleOptions: true,
        kkm: 75,
        showResultMode: "langsung",
        showExplanation: true,
        accessToken: "",
        proctoringMode: "standar",
      },
      extensions: [],
      participants: [
        {
          siswaId: "usr-siswa-1",
          nama: "Nadia Putri Pratama",
          kelasNama: "XI IPA 1",
          status: "dikumpulkan",
          skor: 90,
          submittedAt: new Date(now - 30 * 60 * 1000).toISOString(),
        },
        {
          siswaId: "usr-siswa-2",
          nama: "Raka Pratama Putra",
          kelasNama: "XI IPA 1",
          status: "proses",
          skor: null,
        },
        {
          siswaId: "usr-siswa-3",
          nama: "Siti Rahmawati",
          kelasNama: "XI IPA 2",
          status: "belum_mulai",
          skor: null,
        },
      ],
      createdAt: new Date(now - 3 * day).toISOString(),
      updatedAt: new Date(now - 1 * day).toISOString(),
    },
    {
      id: "asm-2",
      judul: "Kuis Kinematika Gerak Lurus",
      subjectId: "sub-fis",
      guruId: "usr-guru-2",
      guruNama: "Pak Hendra Wijaya, S.Si.",
      jenis: "kuis",
      status: "terjadwal",
      instruksi: "Siapkan kalkulator sederhana jika diperlukan. Dilarang membuka tab lain.",
      targetClassIds: ["cls-1"],
      targetStudentIds: [],
      isRemedial: false,
      questions: [{ questionId: "q-2", urutan: 1, bobot: 15 }],
      mulai: new Date(now + 1 * day).toISOString(),
      selesai: new Date(now + 1 * day + 2 * hour).toISOString(),
      durasiMenit: 30,
      settings: {
        maxAttempts: 1,
        shuffleQuestions: false,
        shuffleOptions: true,
        kkm: 75,
        showResultMode: "setelah_ditutup",
        showExplanation: true,
        accessToken: "FIS2026",
        proctoringMode: "ketat",
      },
      extensions: [],
      participants: [
        {
          siswaId: "usr-siswa-1",
          nama: "Nadia Putri Pratama",
          kelasNama: "XI IPA 1",
          status: "belum_mulai",
        },
        {
          siswaId: "usr-siswa-2",
          nama: "Raka Pratama Putra",
          kelasNama: "XI IPA 1",
          status: "belum_mulai",
        },
      ],
      createdAt: new Date(now - 2 * day).toISOString(),
      updatedAt: new Date(now - 2 * day).toISOString(),
    },
    {
      id: "asm-3",
      judul: "Tugas Algoritma & Pemrograman Dasar",
      subjectId: "sub-inf",
      guruId: "usr-guru-1",
      guruNama: "Ibu Ratna Sari, M.Pd.",
      jenis: "tugas",
      status: "selesai",
      instruksi: "Jawab pertanyaan dengan ringkas dan jelas.",
      targetClassIds: ["cls-1", "cls-3"],
      targetStudentIds: [],
      isRemedial: false,
      questions: [{ questionId: "q-3", urutan: 1, bobot: 10 }],
      mulai: new Date(now - 5 * day).toISOString(),
      selesai: new Date(now - 3 * day).toISOString(),
      durasiMenit: 25,
      settings: {
        maxAttempts: 2,
        shuffleQuestions: false,
        shuffleOptions: false,
        kkm: 80,
        showResultMode: "langsung",
        showExplanation: true,
        accessToken: "",
        proctoringMode: "nonaktif",
      },
      extensions: [],
      participants: [
        {
          siswaId: "usr-siswa-1",
          nama: "Nadia Putri Pratama",
          kelasNama: "XI IPA 1",
          status: "dinilai",
          skor: 92,
          submittedAt: new Date(now - 4 * day).toISOString(),
        },
        {
          siswaId: "usr-siswa-2",
          nama: "Raka Pratama Putra",
          kelasNama: "XI IPA 1",
          status: "dinilai",
          skor: 68,
          submittedAt: new Date(now - 4 * day).toISOString(),
        },
      ],
      createdAt: new Date(now - 6 * day).toISOString(),
      updatedAt: new Date(now - 3 * day).toISOString(),
    },
    {
      id: "asm-4",
      judul: "Draf UTS Semester Genap — Matematika",
      subjectId: "sub-mat",
      guruId: "usr-guru-1",
      guruNama: "Ibu Ratna Sari, M.Pd.",
      jenis: "uts",
      status: "draf",
      instruksi: "Masih dalam penyusunan soal oleh tim guru Matematika.",
      targetClassIds: ["cls-1", "cls-2"],
      targetStudentIds: [],
      isRemedial: false,
      questions: [
        { questionId: "q-1", urutan: 1, bobot: 10 },
        { questionId: "q-4", urutan: 2, bobot: 10 },
        { questionId: "q-6", urutan: 3, bobot: 20 },
      ],
      mulai: new Date(now + 7 * day).toISOString(),
      selesai: new Date(now + 7 * day + 2 * hour).toISOString(),
      durasiMenit: 90,
      settings: {
        maxAttempts: 1,
        shuffleQuestions: true,
        shuffleOptions: true,
        kkm: 75,
        showResultMode: "manual",
        showExplanation: false,
        accessToken: "",
        proctoringMode: "ketat",
      },
      extensions: [],
      participants: [],
      createdAt: new Date(now - 1 * day).toISOString(),
      updatedAt: new Date(now - 1 * day).toISOString(),
    },
  ];
}
