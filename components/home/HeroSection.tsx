"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function HeroSection() {
  const containerRef = React.useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) return;

      // Orchestrated entrance (power3.out, GPU-only)
      gsap.from("[data-hero-stagger]", {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      // Multi-speed Parallax layers on scroll
      gsap.to("[data-parallax='slow']", {
        y: -48,
        ease: "none",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 0.9,
        },
      });

      gsap.to("[data-parallax='fast']", {
        y: -96,
        ease: "none",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 0.9,
        },
      });
    },
    { scope: containerRef }
  );

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden border-b border-border/70 bg-bg pt-14 pb-20 sm:pt-20 sm:pb-28"
    >
      {/* Subtle Blueprint Grid + Radial Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(79,70,229,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.08),transparent_50%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 space-y-6">
            <div data-hero-stagger>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary-soft px-3.5 py-1.5 text-xs font-semibold text-primary-soft-text">
                <Sparkles className="h-3.5 w-3.5" />
                Platform Evaluasi Pembelajaran Sekolah Modern
              </span>
            </div>

            <h1
              data-hero-stagger
              className="font-heading text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-text leading-[1.08]"
            >
              Ujian lebih tenang, koreksi lebih cepat, rapor lebih bermakna.
            </h1>

            <p
              data-hero-stagger
              className="max-w-xl text-base sm:text-lg text-text-muted leading-relaxed"
            >
              EvaluasiKu menyatukan bank soal LaTeX, penjadwalan berbasis waktu server,
              pengerjaan tahan putus koneksi, hingga analisis butir soal dan rapor PDF
              dalam satu alur terpadu untuk Guru, Siswa, dan Admin.
            </p>

            <div data-hero-stagger className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link href="/login">
                <Button size="lg" className="group">
                  <span>Mulai Demo Platform</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>
              </Link>
              <a href="#cara-kerja">
                <Button variant="outline" size="lg">
                  Lihat Alur Kerja
                </Button>
              </a>
            </div>

            {/* Key Metrics Strip */}
            <div
              data-hero-stagger
              className="grid grid-cols-3 gap-4 pt-6 border-t border-border/80 max-w-lg"
            >
              <div>
                <p className="font-heading text-2xl sm:text-3xl font-extrabold text-text">
                  6 Tipe
                </p>
                <p className="text-xs text-text-muted mt-0.5">Soal + Rumus KaTeX</p>
              </div>
              <div>
                <p className="font-heading text-2xl sm:text-3xl font-extrabold text-primary">
                  Autosave
                </p>
                <p className="text-xs text-text-muted mt-0.5">Tahan Putus &amp; Offline</p>
              </div>
              <div>
                <p className="font-heading text-2xl sm:text-3xl font-extrabold text-success">
                  1 Klik
                </p>
                <p className="text-xs text-text-muted mt-0.5">Rapor PDF &amp; Excel</p>
              </div>
            </div>
          </div>

          {/* Right Multi-Layer Parallax Stage */}
          <div className="lg:col-span-5 relative min-h-[380px] sm:min-h-[430px] flex items-center justify-center">
            {/* Base Card (Slow Parallax) */}
            <div
              data-parallax="slow"
              className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-elevated)] space-y-4"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Badge variant="primary">UH Matematika</Badge>
                  <span className="text-xs text-text-muted">XI IPA 1</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-primary-soft px-2.5 py-1 font-mono text-xs font-bold text-primary-soft-text">
                  <Clock className="h-3.5 w-3.5" /> 42:18
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-text-muted">Soal #1 · Pilihan Ganda</p>
                <p className="text-sm font-medium text-text leading-relaxed">
                  Tentukan nilai limit fungsi aljabar saat x mendekati 2 pada persamaan
                  kuadrat terfaktorisasi...
                </p>
              </div>

              <div className="space-y-2">
                <div className="rounded-xl border border-primary bg-primary-soft/60 px-3 py-2 text-xs font-semibold text-primary-soft-text flex items-center justify-between">
                  <span>B. 4</span>
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                </div>
                <div className="rounded-xl border border-border px-3 py-2 text-xs text-text-muted">
                  C. 0
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-text-subtle">
                <span className="inline-flex items-center gap-1 text-success font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" /> Tersimpan otomatis
                </span>
                <span>24 / 25 siswa aktif</span>
              </div>
            </div>

            {/* Floating Satellite Card (Fast Parallax) */}
            <div
              data-parallax="fast"
              className="hidden sm:flex absolute -bottom-2 -left-4 rounded-2xl border border-border bg-surface/95 backdrop-blur-md p-3.5 shadow-[var(--shadow-card)] items-center gap-3 max-w-[230px]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-text">Koreksi &amp; Analisis</p>
                <p className="text-[11px] text-text-muted">
                  Rata-rata kelas <strong className="text-success">84.5</strong> · Tuntas 92%
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
