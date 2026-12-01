"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  WifiOff,
} from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/Badge";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function FeaturesAndWorkflow() {
  const containerRef = React.useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) return;

      gsap.set("[data-bento-card]", { opacity: 0, y: 24 });

      ScrollTrigger.batch("[data-bento-card]", {
        start: "top 85%",
        once: true,
        onEnter: (elements) => {
          gsap.to(elements, {
            opacity: 1,
            y: 0,
            duration: 0.75,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform",
          });
        },
      });
    },
    { scope: containerRef }
  );

  return (
    <section
      id="fitur"
      ref={containerRef}
      className="py-16 sm:py-24 bg-bg border-b border-border/70"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Arsitektur Fitur
          </p>
          <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-text tracking-tight">
            Dirancang untuk realitas kelas di Indonesia.
          </h2>
        </div>

        {/* Asymmetric 12-Column Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Card 1: 7 cols */}
          <article
            data-bento-card
            className="md:col-span-7 rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <BookOpen className="h-5 w-5" />
                </span>
                <Badge variant="primary">6 Tipe Soal + LaTeX</Badge>
              </div>
              <h3 className="font-heading text-xl font-bold text-text">
                Bank Soal Kolaboratif dengan Pratinjau Siswa Live
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                Dukung Pilihan Ganda, PG Kompleks, Benar/Salah, Isian Singkat,
                Menjodohkan, dan Esai. Dilengkapi rumus matematika KaTeX, unggah gambar,
                impor/ekspor Excel, serta Draf AI Gemini yang selalu berstatus draf.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono text-text-muted">
              <span className="rounded-lg bg-surface-muted px-2.5 py-1">KaTeX Formula</span>
              <span className="rounded-lg bg-surface-muted px-2.5 py-1">Impor CSV/XLSX</span>
              <span className="rounded-lg bg-surface-muted px-2.5 py-1">Riwayat Revisi</span>
            </div>
          </article>

          {/* Card 2: 5 cols */}
          <article
            data-bento-card
            className="md:col-span-5 rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-text">
                  <WifiOff className="h-5 w-5" />
                </span>
                <Badge variant="warning">Ketahanan Sesi</Badge>
              </div>
              <h3 className="font-heading text-xl font-bold text-text">
                Autosave &amp; Antrean Offline
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                Jawaban tersimpan otomatis tiap perubahan. Saat sinyal terputus, jawaban
                masuk ke antrean lokal lalu dikirim ulang otomatis begitu tersambung.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-bg px-3.5 py-2.5 text-xs font-mono text-text-muted">
              Timer Server-Synced · Pemulihan Refresh
            </div>
          </article>

          {/* Card 3: 5 cols */}
          <article
            data-bento-card
            className="md:col-span-5 rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-soft text-success">
                  <ClipboardCheck className="h-5 w-5" />
                </span>
                <Badge variant="success">Koreksi &amp; Re-grade</Badge>
              </div>
              <h3 className="font-heading text-xl font-bold text-text">
                Rubrik Esai 2 Panel &amp; Re-grade Seketika
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                Koreksi uraian cepat dengan rubrik berkriteria, saran skor AI opsional,
                serta ubah kunci/anulir soal yang otomatis menghitung ulang seluruh nilai
                dengan audit log lengkap.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-bg px-3.5 py-2.5 text-xs font-mono text-text-muted">
              Audit Log · Remedial Otomatis &lt; KKM
            </div>
          </article>

          {/* Card 4: 7 cols */}
          <article
            data-bento-card
            className="md:col-span-7 rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <BarChart3 className="h-5 w-5" />
                </span>
                <Badge variant="primary">Analisis &amp; Rapor PDF</Badge>
              </div>
              <h3 className="font-heading text-xl font-bold text-text">
                Analisis Butir Soal, Heatmap Topik &amp; Rapor Massal
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                Deteksi butir soal bermasalah (kesukaran &amp; daya pembeda), pantau peta
                penguasaan topik per siswa, identifikasi siswa berisiko, dan cetak rapor
                PDF per siswa atau satu kelas sekaligus.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono text-text-muted">
              <span className="rounded-lg bg-surface-muted px-2.5 py-1">Radar Topik Siswa</span>
              <span className="rounded-lg bg-surface-muted px-2.5 py-1">Latihan Mandiri</span>
              <span className="rounded-lg bg-surface-muted px-2.5 py-1">Ekspor Excel/PDF</span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
