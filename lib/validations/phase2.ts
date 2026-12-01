import { z } from "zod";

export const userFormSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  email: z.string().trim().email("Format email tidak valid"),
  role: z.enum(["admin", "guru", "siswa"], {
    message: "Pilih peran yang valid",
  }),
  kelasId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter")
    .optional()
    .or(z.literal("")),
});

export const csvUserRowSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter"),
  email: z.string().trim().email("Email tidak valid"),
  role: z.enum(["admin", "guru", "siswa"], {
    message: "Role harus admin, guru, atau siswa",
  }),
  kelas: z.string().optional().default(""),
});

export const subjectFormSchema = z.object({
  kode: z
    .string()
    .trim()
    .min(2, "Kode minimal 2 karakter")
    .max(12, "Kode maksimal 12 karakter")
    .transform((v) => v.toUpperCase()),
  nama: z.string().trim().min(2, "Nama mata pelajaran minimal 2 karakter").max(100),
  kkm: z.coerce
    .number()
    .int("KKM harus bilangan bulat")
    .min(0, "KKM minimal 0")
    .max(100, "KKM maksimal 100"),
});

export const classFormSchema = z.object({
  nama: z.string().trim().min(2, "Nama kelas minimal 2 karakter").max(60),
  tahunAjaran: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Format tahun ajaran harus YYYY/YYYY, contoh 2025/2026"),
  waliKelasId: z.string().optional().nullable(),
  memberIds: z.array(z.string()).default([]),
  subjectTeachers: z
    .array(
      z.object({
        subjectId: z.string().min(1),
        guruId: z.string().min(1),
      })
    )
    .default([]),
});

export const questionOptionSchema = z.object({
  id: z.string(),
  kode: z.string().min(1),
  teks: z.string().trim().min(1, "Teks opsi tidak boleh kosong"),
  pasanganTeks: z.string().optional().nullable(),
  isCorrect: z.boolean(),
  urutan: z.number().int().min(1),
});

export const questionFormSchema = z.object({
  subjectId: z.string().min(1, "Pilih mata pelajaran"),
  topicId: z.string().optional().nullable(),
  topikNama: z.string().trim().min(2, "Topik minimal 2 karakter"),
  tipe: z.enum([
    "pilihan_ganda",
    "pilihan_ganda_kompleks",
    "benar_salah",
    "isian_singkat",
    "menjodohkan",
    "uraian",
  ]),
  isi: z.string().trim().min(5, "Pertanyaan minimal 5 karakter"),
  mediaUrl: z.string().optional().nullable(),
  opsi: z.array(questionOptionSchema).default([]),
  kunci: z.string().default(""),
  bobot: z.coerce.number().min(0.5, "Bobot minimal 0.5").max(100, "Bobot maksimal 100"),
  pembahasan: z.string().default(""),
  tingkat: z.enum(["mudah", "sedang", "sulit"]),
  estimasiMenit: z.coerce.number().int().min(1, "Minimal 1 menit").max(120),
  status: z.enum(["draf", "aktif", "arsip"]).default("aktif"),
  isShared: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  catatanRevisi: z.string().optional().default("Pembaruan butir soal"),
});

export const aiQuestionRequestSchema = z.object({
  subjectNama: z.string().trim().min(2, "Mata pelajaran wajib diisi"),
  topik: z.string().trim().min(2, "Topik wajib diisi"),
  tingkat: z.enum(["mudah", "sedang", "sulit"]),
  tipe: z.enum([
    "pilihan_ganda",
    "pilihan_ganda_kompleks",
    "benar_salah",
    "isian_singkat",
    "menjodohkan",
    "uraian",
  ]),
});
