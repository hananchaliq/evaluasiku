"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { Badge } from "@/components/ui/Badge";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Susun Bank Soal Terstruktur",
    desc: "Buat 6 tipe soal lengkap dengan rumus LaTeX (KaTeX), gambar, tag topik, dan opsi Draf AI (Gemini) yang wajib ditinjau guru.",
    badge: "Bank Soal",
    previewTitle: "Editor Soal · Matematika XI",
    previewBody: "Hitung nilai limit $\\lim_{x \\to 2} (x^2 - 4)/(x - 2)$ • Bobot 10 • Pratinjau Siswa Live",
  },
  {
    num: "02",
    title: "Jadwalkan Lewat Wizard 4 Langkah",
    desc: "Pilih soal manual atau susun otomatis berdasarkan komposisi Mudah/Sedang/Sulit, atur urutan drag-and-drop, dan sinkronkan jadwal dengan waktu server.",
    badge: "Wizard Asesmen",
    previewTitle: "Penjadwalan · UH 1 Limit Fungsi",
    previewBody: "Jendela: 08:00 – 10:00 WIB • Durasi 45 Menit • Acak Soal & Opsi Aktif",
  },
  {
    num: "03",
    title: "Kerjakan Aman & Tahan Putus",
    desc: "Siswa mengerjakan di antarmuka fokus dengan autosave, antrean offline otomatis, timer akurat waktu server, dan pemulihan penuh setelah refresh.",
    badge: "Sisi Siswa",
    previewTitle: "Status Sesi · Tersimpan Otomatis",
    previewBody: "24/25 Soal Terjawab • Koneksi Stabil • Timer Server-Synced 28:14",
  },
  {
    num: "04",
    title: "Koreksi, Analisis & Rapor PDF",
    desc: "Nilai objektif keluar otomatis, esai dikoreksi lewat 2 panel + rubrik, analisis kesukaran butir soal tampil instan, dan rapor PDF siap dicetak.",
    badge: "Penilaian & Rapor",
    previewTitle: "Rekap & Rapor · Ketuntasan 92%",
    previewBody: "Rata-rata 84.5 • Daya Pembeda Butir Baik • Ekspor Excel & Rapor PDF",
  },
];

export function WorkflowPinnedSection() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = React.useState(0);

  useGSAP(
    () => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top+=72",
          end: "+=1400",
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          onUpdate: (self) => {
            const idx = Math.min(
              WORKFLOW_STEPS.length - 1,
              Math.floor(self.progress * WORKFLOW_STEPS.length)
            );
            setActiveIndex(idx);
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const current = WORKFLOW_STEPS[activeIndex];

  return (
    <section
      id="cara-kerja"
      ref={sectionRef}
      className="border-b border-border/70 bg-surface py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Alur Kerja Terintegrasi
          </p>
          <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-text tracking-tight">
            Dari bank soal hingga rapor siswa dalam satu alur.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Step Selector List */}
          <div className="lg:col-span-6 space-y-3">
            {WORKFLOW_STEPS.map((step, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary-soft/50"
                      : "border-border bg-bg/60 hover:bg-surface-muted/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-surface-muted text-text-muted"
                      }`}
                    >
                      {step.num}
                    </span>
                    <h3 className="font-heading text-base font-bold text-text">
                      {step.title}
                    </h3>
                  </div>
                  {active && (
                    <p className="mt-2.5 text-sm text-text-muted leading-relaxed pl-11">
                      {step.desc}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Stage Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-border bg-bg p-6 sm:p-8 shadow-[var(--shadow-card)] min-h-[280px] flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.num}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="primary">{current.badge}</Badge>
                    <span className="font-mono text-xs text-text-subtle">
                      Tahap {current.num} / 04
                    </span>
                  </div>
                  <h4 className="font-heading text-xl font-bold text-text">
                    {current.previewTitle}
                  </h4>
                  <p className="text-sm text-text-muted leading-relaxed">
                    {current.desc}
                  </p>
                  <div className="rounded-xl border border-border bg-surface p-4 font-mono text-xs text-text">
                    {current.previewBody}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Progress Dots */}
              <div className="mt-6 flex items-center gap-2">
                {WORKFLOW_STEPS.map((s, i) => (
                  <div
                    key={s.num}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === activeIndex ? "w-10 bg-primary" : "w-3 bg-border"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
