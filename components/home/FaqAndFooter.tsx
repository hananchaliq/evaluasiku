"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, GraduationCap } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { Button } from "@/components/ui/Button";

const FAQS = [
  {
    q: "Bagaimana jika koneksi internet siswa terputus saat ujian berlangsung?",
    a: "Setiap jawaban disimpan otomatis (autosave). Bila koneksi terputus, jawaban masuk ke antrean lokal di browser dan otomatis dikirim ulang saat sinyal kembali tanpa menghilangkan progres atau mengacaukan sisa waktu server.",
  },
  {
    q: "Apakah guru bisa mengubah kunci jawaban setelah asesmen selesai?",
    a: "Bisa. Melalui menu Buku Nilai (/nilai), guru dapat mengubah kunci jawaban, menganulir soal, atau memberi nilai tambahan. Sistem otomatis melakukan re-grade pada seluruh pengumpul dan mencatatnya di Audit Log.",
  },
  {
    q: "Apakah draf soal dan saran nilai dari AI langsung dipublikasikan ke siswa?",
    a: "Tidak. Draf soal AI selalu berstatus Draf dan saran koreksi esai AI berstatus Saran, sehingga wajib ditinjau dan disetujui oleh guru terlebih dahulu.",
  },
  {
    q: "Apakah mendukung rumus matematika dan kimia?",
    a: "Ya, editor Bank Soal dan tampilan pengerjaan siswa mendukung penulisan rumus LaTeX ($...$ dan $$...$$) yang dirender tajam menggunakan KaTeX.",
  },
];

export function FaqAndFooter() {
  const [openIdx, setOpenIdx] = React.useState<number | null>(0);

  return (
    <>
      {/* FAQ Section */}
      <section id="faq" className="py-16 sm:py-24 bg-bg">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Pertanyaan Umum
            </p>
            <h2 className="font-heading text-3xl font-extrabold text-text tracking-tight">
              Hal yang sering ditanyakan
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-border bg-surface overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-heading text-sm sm:text-base font-bold text-text hover:bg-surface-muted/40 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-sm text-text-muted leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing CTA Banner */}
      <section className="px-4 sm:px-6 lg:px-8 pb-16">
        <div className="mx-auto max-w-7xl rounded-2xl bg-gradient-to-br from-primary via-indigo-600 to-indigo-900 p-8 sm:p-14 text-white shadow-[var(--shadow-elevated)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight">
              Siap menghadirkan evaluasi belajar yang lebih rapi di sekolah Anda?
            </h2>
            <p className="text-sm sm:text-base text-indigo-100 leading-relaxed">
              Coba langsung Mode Demo untuk peran Admin, Guru, atau Siswa dalam hitungan
              detik.
            </p>
          </div>
          <Link href="/login" className="shrink-0">
            <Button
              size="lg"
              className="bg-white text-indigo-950 hover:bg-indigo-50 font-bold"
            >
              Masuk ke EvaluasiKu
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-text-muted">
          <div className="flex items-center gap-2 font-heading font-bold text-text">
            <GraduationCap className="h-4 w-4 text-primary" />
            <span>EvaluasiKu</span>
          </div>
          <p>
            Platform Evaluasi Pembelajaran Sekolah · Next.js, Supabase, GSAP &amp; Lenis
          </p>
        </div>
      </footer>
    </>
  );
}
