import { z } from "zod";

export const studentTargetSchema = z.object({
  subjectId: z.string().min(1, "Pilih mata pelajaran"),
  targetSkor: z.coerce
    .number()
    .int("Target skor harus bilangan bulat")
    .min(50, "Target minimal 50")
    .max(100, "Target maksimal 100"),
  catatan: z.string().max(200).optional().default(""),
});

export const teacherNoteSchema = z.object({
  siswaId: z.string().min(1),
  catatan: z.string().trim().min(5, "Catatan rapor minimal 5 karakter").max(600),
});
