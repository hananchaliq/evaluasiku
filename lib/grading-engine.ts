import type {
  AnswerRecord,
  BankQuestionItem,
  ManagedAssessment,
} from "@/types/database";

export function normalizeShortAnswer(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLowerCase();
}

export function gradeQuestionItem(
  q: BankQuestionItem,
  bobot: number,
  answer: AnswerRecord | undefined,
  options: {
    pgKompleksMode?: "semua_benar" | "parsial";
    isAnnulled?: boolean;
  } = {}
): { earned: number; isCorrect: boolean | null } {
  if (options.isAnnulled) {
    return { earned: bobot, isCorrect: true };
  }

  const rawAns = answer?.jawaban?.trim() ?? "";

  if (q.tipe === "uraian") {
    if (typeof answer?.skorButir === "number") {
      const clamped = Math.max(0, Math.min(bobot, answer.skorButir));
      return { earned: clamped, isCorrect: clamped >= bobot * 0.6 };
    }
    return { earned: 0, isCorrect: null };
  }

  if (!rawAns) {
    return { earned: 0, isCorrect: false };
  }

  if (q.tipe === "pilihan_ganda" || q.tipe === "benar_salah") {
    const ok = rawAns.toLowerCase() === q.kunci.trim().toLowerCase();
    return { earned: ok ? bobot : 0, isCorrect: ok };
  }

  if (q.tipe === "pilihan_ganda_kompleks") {
    const expected = new Set(
      q.kunci
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    );
    const actual = new Set(
      rawAns
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    );

    if (options.pgKompleksMode === "semua_benar") {
      const exact =
        expected.size === actual.size &&
        [...expected].every((x) => actual.has(x));
      return { earned: exact ? bobot : 0, isCorrect: exact };
    }

    // Skor parsial: benar menambah proporsional, salah mengurangi proporsional
    if (expected.size === 0) return { earned: 0, isCorrect: false };
    let correctPicks = 0;
    let wrongPicks = 0;
    actual.forEach((a) => {
      if (expected.has(a)) correctPicks++;
      else wrongPicks++;
    });
    const ratio = Math.max(0, (correctPicks - wrongPicks) / expected.size);
    const earned = Math.round(bobot * ratio * 100) / 100;
    return { earned, isCorrect: correctPicks === expected.size && wrongPicks === 0 };
  }

  if (q.tipe === "isian_singkat") {
    // Mendukung daftar kunci alternatif dipisah | atau ;
    const alternatives = q.kunci
      .split(/[|;]/)
      .map(normalizeShortAnswer)
      .filter(Boolean);
    const normAns = normalizeShortAnswer(rawAns);
    const ok = alternatives.includes(normAns);
    return { earned: ok ? bobot : 0, isCorrect: ok };
  }

  if (q.tipe === "menjodohkan") {
    try {
      const parsed = JSON.parse(rawAns) as Record<string, string>;
      if (q.opsi.length === 0) return { earned: 0, isCorrect: false };
      let matched = 0;
      for (const opt of q.opsi) {
        if (
          normalizeShortAnswer(parsed[opt.kode] ?? "") ===
          normalizeShortAnswer(opt.pasanganTeks ?? "")
        ) {
          matched++;
        }
      }
      const earned = Math.round((matched / q.opsi.length) * bobot * 100) / 100;
      return { earned, isCorrect: matched === q.opsi.length };
    } catch {
      return { earned: 0, isCorrect: false };
    }
  }

  return { earned: 0, isCorrect: false };
}

export function computeAssessmentTotalScore(
  assessment: ManagedAssessment,
  questions: BankQuestionItem[],
  answers: Record<string, AnswerRecord>
): { skor: number; needsManualGrading: boolean } {
  const qMap = new Map(questions.map((q) => [q.id, q]));
  const annulledSet = new Set(assessment.annulledQuestionIds ?? []);
  let totalBobot = 0;
  let earnedBobot = 0;
  let needsManualGrading = false;

  for (const ref of assessment.questions) {
    const q = qMap.get(ref.questionId);
    if (!q) continue;
    totalBobot += ref.bobot;
    const ans = answers[q.id];

    if (
      q.tipe === "uraian" &&
      !annulledSet.has(q.id) &&
      typeof ans?.skorButir !== "number"
    ) {
      needsManualGrading = true;
    }

    const { earned } = gradeQuestionItem(q, ref.bobot, ans, {
      pgKompleksMode: assessment.settings.pgKompleksMode ?? "parsial",
      isAnnulled: annulledSet.has(q.id),
    });
    earnedBobot += earned;
  }

  const baseScore = totalBobot > 0 ? (earnedBobot / totalBobot) * 100 : 0;
  const bonus = assessment.bonusPoints ?? 0;
  const skor = Math.max(0, Math.min(100, Math.round((baseScore + bonus) * 10) / 10));

  return { skor, needsManualGrading };
}
