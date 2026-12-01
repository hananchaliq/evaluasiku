import assert from "node:assert/strict";
import test from "node:test";
import {
  computeAssessmentTotalScore,
  gradeQuestionItem,
  normalizeShortAnswer,
} from "../grading-engine.ts";
import type { BankQuestionItem, ManagedAssessment } from "../../types/database.ts";

test("normalizeShortAnswer mengabaikan spasi berlebih dan huruf besar/kecil", () => {
  assert.equal(normalizeShortAnswer("  Fotosintesis   Alami "), "fotosintesis alami");
});

test("gradeQuestionItem menilai PG Kompleks secara parsial", () => {
  const q: BankQuestionItem = {
    id: "q-pgk",
    subjectId: "sub-mat",
    topikNama: "Aljabar",
    guruId: "g-1",
    guruNama: "Guru",
    tipe: "pilihan_ganda_kompleks",
    isi: "Pilih A dan C",
    opsi: [],
    kunci: "A,C",
    bobot: 10,
    pembahasan: "",
    tingkat: "sedang",
    estimasiMenit: 2,
    status: "aktif",
    isShared: false,
    tags: [],
    versions: [],
    createdAt: "",
    updatedAt: "",
  };

  // Memilih hanya A (1 dari 2 benar) -> skor parsial 5
  const partial = gradeQuestionItem(
    q,
    10,
    { questionId: "q-pgk", jawaban: "A", ragu: false, waktuDijawab: "" },
    { pgKompleksMode: "parsial" }
  );
  assert.equal(partial.earned, 5);
  assert.equal(partial.isCorrect, false);

  // Mode semua_benar -> 0
  const strict = gradeQuestionItem(
    q,
    10,
    { questionId: "q-pgk", jawaban: "A", ragu: false, waktuDijawab: "" },
    { pgKompleksMode: "semua_benar" }
  );
  assert.equal(strict.earned, 0);
});

test("gradeQuestionItem mendukung daftar kunci alternatif pada isian singkat", () => {
  const q: BankQuestionItem = {
    id: "q-is",
    subjectId: "sub-mat",
    topikNama: "Turunan",
    guruId: "g-1",
    guruNama: "Guru",
    tipe: "isian_singkat",
    isi: "Berapa 4+4?",
    opsi: [],
    kunci: "8 | delapan | 8,0",
    bobot: 10,
    pembahasan: "",
    tingkat: "mudah",
    estimasiMenit: 1,
    status: "aktif",
    isShared: false,
    tags: [],
    versions: [],
    createdAt: "",
    updatedAt: "",
  };

  const res = gradeQuestionItem(q, 10, {
    questionId: "q-is",
    jawaban: "  DELAPAN ",
    ragu: false,
    waktuDijawab: "",
  });
  assert.equal(res.earned, 10);
  assert.equal(res.isCorrect, true);
});

test("computeAssessmentTotalScore menghormati soal dianulir dan bonus poin", () => {
  const q1: BankQuestionItem = {
    id: "q-1",
    subjectId: "sub-mat",
    topikNama: "Limit",
    guruId: "g-1",
    guruNama: "Guru",
    tipe: "pilihan_ganda",
    isi: "Soal 1",
    opsi: [],
    kunci: "B",
    bobot: 10,
    pembahasan: "",
    tingkat: "mudah",
    estimasiMenit: 1,
    status: "aktif",
    isShared: false,
    tags: [],
    versions: [],
    createdAt: "",
    updatedAt: "",
  };

  const asm: ManagedAssessment = {
    id: "a-1",
    judul: "Tes",
    subjectId: "sub-mat",
    guruId: "g-1",
    guruNama: "Guru",
    jenis: "kuis",
    status: "berlangsung",
    instruksi: "Kerjakan",
    targetClassIds: [],
    targetStudentIds: [],
    isRemedial: false,
    questions: [{ questionId: "q-1", urutan: 1, bobot: 10 }],
    mulai: "",
    selesai: "",
    durasiMenit: 10,
    settings: {
      maxAttempts: 1,
      shuffleQuestions: false,
      shuffleOptions: false,
      kkm: 75,
      showResultMode: "langsung",
      showExplanation: true,
      accessToken: "",
      proctoringMode: "nonaktif",
    },
    extensions: [],
    participants: [],
    annulledQuestionIds: ["q-1"],
    bonusPoints: 0,
    createdAt: "",
    updatedAt: "",
  };

  const { skor } = computeAssessmentTotalScore(asm, [q1], {});
  assert.equal(skor, 100);
});
