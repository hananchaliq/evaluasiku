import { z } from "zod";

export const manualScoreSchema = z.object({
  submissionId: z.string().min(1),
  questionId: z.string().min(1),
  skorButir: z.coerce.number().min(0, "Skor tidak boleh negatif"),
  komentarGuru: z.string().max(1000).optional().default(""),
});

export const rubricCriterionSchema = z.object({
  id: z.string().min(1),
  nama: z.string().trim().min(2, "Nama kriteria minimal 2 karakter"),
  bobotMaks: z.coerce.number().min(1).max(100),
  levels: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        skor: z.coerce.number().min(0),
        deskripsi: z.string().trim().min(1),
      })
    )
    .min(2),
});

export const aiGradeEssaySchema = z.object({
  questionText: z.string().min(1),
  kunciRubrik: z.string().default(""),
  studentAnswer: z.string().min(1, "Jawaban siswa masih kosong"),
  maxBobot: z.coerce.number().min(1).max(100),
});

export const bonusPointsSchema = z.object({
  bonusPoints: z.coerce.number().min(-50).max(50),
  reason: z.string().trim().min(3, "Alasan minimal 3 karakter"),
});
