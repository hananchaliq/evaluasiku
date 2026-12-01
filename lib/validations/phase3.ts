import { z } from "zod";

export const assessmentStep1Schema = z.object({
  judul: z.string().trim().min(3, "Judul asesmen minimal 3 karakter").max(160),
  subjectId: z.string().min(1, "Pilih mata pelajaran"),
  jenis: z.enum(["kuis", "tugas", "uh", "uts", "uas", "remedial"]),
  targetClassIds: z.array(z.string()).default([]),
  targetStudentIds: z.array(z.string()).default([]),
  instruksi: z.string().trim().min(5, "Instruksi pengerjaan minimal 5 karakter"),
});

export const assessmentStep2Schema = z.object({
  items: z
    .array(
      z.object({
        questionId: z.string().min(1),
        urutan: z.number().int().min(1),
        bobot: z.coerce.number().min(0.5, "Bobot minimal 0.5").max(100),
      })
    )
    .min(1, "Pilih minimal 1 soal untuk asesmen"),
});

export const assessmentStep3Schema = z
  .object({
    mulai: z.string().min(1, "Waktu mulai wajib diisi"),
    selesai: z.string().min(1, "Waktu selesai wajib diisi"),
    durasiMenit: z.coerce.number().int().min(5, "Durasi minimal 5 menit").max(360),
    maxAttempts: z.coerce.number().int().min(1).max(10),
    shuffleQuestions: z.boolean(),
    shuffleOptions: z.boolean(),
    kkm: z.coerce.number().int().min(0).max(100),
    showResultMode: z.enum(["langsung", "setelah_ditutup", "manual"]),
    showExplanation: z.boolean(),
    accessToken: z.string().max(20).optional().default(""),
    proctoringMode: z.enum(["nonaktif", "standar", "ketat"]),
  })
  .refine(
    (data) => new Date(data.selesai).getTime() > new Date(data.mulai).getTime(),
    {
      message: "Waktu selesai harus lebih lambat dari waktu mulai",
      path: ["selesai"],
    }
  );

export const extensionSchema = z.object({
  siswaId: z.string().min(1, "Pilih siswa"),
  extraMinutes: z.coerce.number().int().min(5, "Minimal 5 menit").max(180, "Maksimal 180 menit"),
  reason: z.string().trim().min(3, "Alasan perpanjangan minimal 3 karakter"),
});
