"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  Lock,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Role } from "@/types/database";

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email wajib diisi.")
    .email("Format email belum valid. Contoh: nama@sekolah.sch.id"),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [forgotInfo, setForgotInfo] = React.useState(false);
  const [demoLoading, setDemoLoading] = React.useState<Role | null>(null);
  const supabaseReady = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function loginDemo(role: Role) {
    setServerError(null);
    setDemoLoading(role);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Gagal masuk ke mode demo.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setServerError("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setDemoLoading(null);
    }
  }

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    setForgotInfo(false);

    if (!supabaseReady) {
      // Infer demo role from email prefix if user submits form without Supabase env
      const lower = values.email.toLowerCase();
      const inferredRole: Role = lower.includes("admin")
        ? "admin"
        : lower.includes("guru")
          ? "guru"
          : "siswa";
      await loginDemo(inferredRole);
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setServerError("Konfigurasi Supabase belum tersedia.");
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error || !data.user) {
      setServerError(
        "Email atau kata sandi tidak sesuai. Hubungi admin sekolah jika Anda mengalami kendala."
      );
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    const role = (profile?.role ??
      data.user.user_metadata?.role ??
      "siswa") as Role;

    router.push(`/dashboard/${role}`);
    router.refresh();
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-bg lg:grid-cols-12">
      {/* Kolom Kiri: Form Login */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-6 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto my-10 w-full max-w-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-heading text-xl font-extrabold text-text">
              EvaluasiKu
            </span>
          </div>

          <h1 className="mt-6 font-heading text-2xl font-extrabold text-text sm:text-3xl">
            Masuk ke akun sekolah Anda
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Gunakan email dan kata sandi yang didaftarkan oleh Admin sekolah.
          </p>

          {serverError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger-soft-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {forgotInfo && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-[var(--radius-control)] border border-primary/25 bg-primary-soft p-3.5 text-sm text-primary-soft-text"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Untuk keamanan akun sekolah, silakan hubungi Admin atau Wali
                Kelas untuk mengatur ulang kata sandi Anda.
              </span>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-6 space-y-4"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-text"
              >
                Email Sekolah
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
                />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@sekolah.sch.id"
                  className="pl-10"
                  hasError={Boolean(errors.email)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p id="email-error" className="mt-1.5 text-xs text-danger">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-text"
                >
                  Kata Sandi
                </label>
                <button
                  type="button"
                  onClick={() => setForgotInfo((prev) => !prev)}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Lupa kata sandi?
                </button>
              </div>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
                />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  className="pr-11 pl-10"
                  hasError={Boolean(errors.password)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-text-subtle hover:text-text cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="mt-1.5 text-xs text-danger">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
            >
              Masuk
            </Button>
          </form>

          {/* Akses Demo Cepat ketika Supabase belum dihubungkan */}
          {!supabaseReady && (
            <div className="mt-7 rounded-[var(--radius-card)] border border-border bg-surface p-4">
              <p className="text-xs font-semibold text-text">
                Pratinjau Cepat (Mode Demo Lokal)
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                Environment Supabase belum diisi. Pilih peran untuk mencoba
                dashboard secara langsung:
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(["siswa", "guru", "admin"] as Role[]).map((role) => (
                  <Button
                    key={role}
                    type="button"
                    variant="outline"
                    size="sm"
                    isLoading={demoLoading === role}
                    onClick={() => loginDemo(role)}
                    className="capitalize"
                  >
                    {role}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-text-subtle">
          Registrasi publik dinonaktifkan. Satu akun hanya terhubung dengan satu
          peran.
        </p>
      </div>

      {/* Kolom Kanan: Ilustrasi Gradient + Kutipan */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-indigo-600 to-indigo-900 p-12 text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-accent/25 blur-3xl"
        />

        <div className="relative z-10">
          <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            Evaluasi Pembelajaran Bermakna
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <blockquote className="font-heading text-3xl font-bold leading-snug">
            &ldquo;Penilaian yang baik tidak berhenti pada angka di rapor,
            melainkan menjadi peta bagi siswa untuk tahu langkah belajar
            berikutnya.&rdquo;
          </blockquote>
          <p className="mt-4 text-sm text-white/80">
            Tim Akademik EvaluasiKu • Mendukung Kurikulum Merdeka &amp; Analisis
            Kompetensi
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
          <div>
            <p className="text-xs text-white/75">Peran</p>
            <p className="font-heading text-base font-bold">Admin • Guru • Siswa</p>
          </div>
          <div>
            <p className="text-xs text-white/75">Keamanan</p>
            <p className="font-heading text-base font-bold">RLS + Middleware</p>
          </div>
          <div>
            <p className="text-xs text-white/75">Akses</p>
            <p className="font-heading text-base font-bold">Mobile-First</p>
          </div>
        </div>
      </div>
    </div>
  );
}
