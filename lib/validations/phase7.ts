import { z } from "zod";

export const profileSettingsSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  avatarUrl: z
    .string()
    .trim()
    .url("URL foto harus valid")
    .optional()
    .or(z.literal("")),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(6, "Kata sandi saat ini minimal 6 karakter"),
    newPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter"),
    confirmPassword: z.string().min(8),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

export const schoolSettingsSchema = z.object({
  namaSekolah: z.string().trim().min(3, "Nama sekolah minimal 3 karakter"),
  logoUrl: z.string().trim().optional().default(""),
  tahunAjaranAktif: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Format tahun ajaran harus YYYY/YYYY"),
  defaultKkm: z.coerce.number().int().min(0).max(100),
  defaultProctoringMode: z.enum(["nonaktif", "standar", "ketat"]),
  leaderboardEnabled: z.boolean(),
});

export const announcementSchema = z.object({
  judul: z.string().trim().min(3, "Judul minimal 3 karakter").max(120),
  isi: z.string().trim().min(5, "Isi pengumuman minimal 5 karakter").max(1000),
});
