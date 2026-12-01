"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CheckCircle2, GraduationCap, Shield, Users } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { Button } from "@/components/ui/Button";

type AudienceRole = "guru" | "siswa" | "admin";

const ROLE_CONTENT: Record<
  AudienceRole,
  {
    label: string;
    icon: typeof Users;
    headline: string;
    points: string[];
    ctaLabel: string;
  }
> = {
  guru: {
    label: "Untuk Guru",
    icon: GraduationCap,
    headline: "Fokus mengajar, biarkan sistem mengurus teknis ujian dan rekap.",
    points: [
      "Susun soal 6 tipe dengan LaTeX & bagikan ke sesama guru sekolah.",
      "Jadwalkan asesmen lewat wizard 4 langkah dan pantau progres real-time.",
      "Koreksi esai 2 panel dengan rubrik, re-grade otomatis, dan cetak rapor PDF.",
    ],
    ctaLabel: "Masuk sebagai Guru Demo",
  },
  siswa: {
    label: "Untuk Siswa",
    icon: Users,
    headline: "Pengalaman ujian yang tenang, responsif di HP, dan progres terukur.",
    points: [
      "Hitung mundur akurat waktu server dan indikator simpan jawaban yang jelas.",
      "Navigasi nomor soal via bottom sheet di ponsel dengan penanda ragu-ragu.",
      "Lihat pembahasan, radar penguasaan topik, target pribadi, dan latihan mandiri.",
    ],
    ctaLabel: "Masuk sebagai Siswa Demo",
  },
  admin: {
    label: "Untuk Admin",
    icon: Shield,
    headline: "Kendali penuh master data sekolah, kelas, dan laporan partisipasi.",
    points: [
      "Impor massal akun guru & siswa dari CSV dengan validasi pratinjau per baris.",
      "Kelola rombongan belajar, wali kelas, guru pengampu mapel, dan KKM.",
      "Pantau rekap nilai sekolah per kelas/mapel serta ekspor cadangan JSON.",
    ],
    ctaLabel: "Masuk sebagai Admin Demo",
  },
};

export function AudienceAndPreview() {
  const [role, setRole] = React.useState<AudienceRole>("guru");
  const active = ROLE_CONTENT[role];
  const Icon = active.icon;

  return (
    <section
      id="untuk-siapa"
      className="py-16 sm:py-24 bg-surface border-b border-border/70"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Untuk Semua Peran Sekolah
            </p>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-text tracking-tight">
              Satu platform, pengalaman sesuai kebutuhan.
            </h2>
          </div>

          {/* Segmented Role Switcher with Motion layoutId */}
          <div className="inline-flex rounded-xl border border-border bg-bg p-1 self-start">
            {(["guru", "siswa", "admin"] as const).map((r) => {
              const isSelected = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`relative rounded-lg px-4 py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    isSelected ? "text-primary-foreground" : "text-text-muted hover:text-text"
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="home-role-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-primary"
                    />
                  )}
                  <span className="relative z-10">{r}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-bg p-6 sm:p-10 shadow-[var(--shadow-card)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={role}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-xl bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary-soft-text">
                  <Icon className="h-4 w-4" />
                  <span>{active.label}</span>
                </div>
                <h3 className="font-heading text-2xl sm:text-3xl font-extrabold text-text leading-snug">
                  {active.headline}
                </h3>
                <ul className="space-y-3">
                  {active.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm text-text-muted">
                      <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  <Link href="/login">
                    <Button size="lg">
                      {active.ctaLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-text-subtle">
                  Akses Cepat Demo Lokal
                </p>
                <p className="text-sm text-text-muted leading-relaxed">
                  Anda dapat mencoba seluruh fitur {active.label.toLowerCase()} langsung di
                  halaman masuk menggunakan akun demo satu klik tanpa perlu konfigurasi
                  server terlebih dahulu.
                </p>
                <div className="rounded-xl bg-surface-muted p-3 font-mono text-xs text-text">
                  Role: {role.toUpperCase()} · RLS &amp; Validasi Zod Aktif
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
