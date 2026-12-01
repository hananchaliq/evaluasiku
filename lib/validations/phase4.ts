import { z } from "zod";

export const autosaveAnswerSchema = z.object({
  submissionId: z.string().min(1, "ID sesi wajib diisi"),
  assessmentId: z.string().min(1, "ID asesmen wajib diisi"),
  questionId: z.string().min(1, "ID soal wajib diisi"),
  jawaban: z.string().max(20000),
  ragu: z.boolean().default(false),
});

export const submitAssessmentSchema = z.object({
  submissionId: z.string().min(1, "ID sesi wajib diisi"),
  assessmentId: z.string().min(1, "ID asesmen wajib diisi"),
  reason: z.enum(["manual", "waktu_habis"]).default("manual"),
});

export const submissionEventSchema = z.object({
  submissionId: z.string().min(1),
  jenis: z.enum([
    "mulai",
    "pindah_tab",
    "keluar_layar_penuh",
    "offline",
    "online",
    "kumpulkan",
    "waktu_habis",
  ]),
  detail: z.string().max(300).optional(),
});
