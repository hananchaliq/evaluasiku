"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import * as React from "react";
import {
  ArrowUpDown,
  Award,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  EyeOff,
  History,
  KeyRound,
  PlusCircle,
  Printer,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { RichTextLatex } from "@/components/ui/RichTextLatex";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { exportRowsToXlsx } from "@/lib/csv-xlsx";
import {
  computeAssessmentTotalScore,
  gradeQuestionItem,
} from "@/lib/grading-engine";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import { usePhase4Store } from "@/lib/use-phase4-store";
import { usePhase5Store } from "@/lib/use-phase5-store";
import { bonusPointsSchema } from "@/lib/validations/phase5";
import type { ManagedAssessment, Profile } from "@/types/database";

export function NilaiClientView({ profile }: { profile: Profile }) {
  const { state: master, updateState: updateMaster } = usePhase2Store();
  const { assessments, updateAssessments, loading, error, retry } = usePhase3Store();
  const { submissions, persistSubmissions } = usePhase4Store();
  const { auditLogs, appendAuditLog } = usePhase5Store();

  const [selectedAsmId, setSelectedAsmId] = React.useState<string>("");
  const [kelasFilter, setKelasFilter] = React.useState("semua");
  const [tuntasFilter, setTuntasFilter] = React.useState<"semua" | "tuntas" | "remedial">("semua");
  const [search, setSearch] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"nama" | "skor">("skor");
  const [sortAsc, setSortAsc] = React.useState(false);

  // Modals for advanced actions
  const [regradeOpen, setRegradeOpen] = React.useState(false);
  const [regradeQId, setRegradeQId] = React.useState("");
  const [regradeNewKey, setRegradeNewKey] = React.useState("");

  const [bonusOpen, setBonusOpen] = React.useState(false);
  const [bonusVal, setBonusVal] = React.useState("5");
  const [bonusReason, setBonusReason] = React.useState("");
  const [bonusError, setBonusError] = React.useState<string | null>(null);

  const [detailAsm, setDetailAsm] = React.useState<ManagedAssessment | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  React.useEffect(() => {
    if (!selectedAsmId && assessments.length > 0) {
      setSelectedAsmId(assessments[0].id);
    }
  }, [assessments, selectedAsmId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={retry} />;
  }

  const questionMap = new Map(master.questions.map((q) => [q.id, q]));
  const subjectMap = new Map(master.subjects.map((s) => [s.id, s]));

  // ============================================================================
  // SISWA VIEW
  // ============================================================================
  if (profile.role === "siswa") {
    const published = assessments.filter((a) => {
      const isPublished = a.settings.nilaiDipublikasi !== false;
      const myRecord = a.participants.find((p) => p.siswaId === profile.id);
      return isPublished && myRecord && typeof myRecord.skor === "number";
    });

    return (
      <div className="space-y-5">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">Nilai &amp; Pembahasan Saya</h2>
          <p className="text-sm text-text-muted">
            Hasil asesmen yang telah dipublikasikan oleh guru beserta pembahasan soal.
          </p>
        </div>

        {published.length === 0 ? (
          <EmptyState
            title="Belum ada nilai dipublikasikan"
            description="Selesaikan asesmen Anda dan tunggu guru mempublikasikan hasil penilaian."
            actionLabel="Lihat Asesmen"
            actionHref="/asesmen"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {published.map((a) => {
              const myRecord = a.participants.find((p) => p.siswaId === profile.id)!;
              const skor = myRecord.skor ?? 0;
              const tuntas = skor >= a.settings.kkm;
              const sub = subjectMap.get(a.subjectId);

              return (
                <Card key={a.id} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="primary">{sub?.nama ?? "Mapel"}</Badge>
                      <h3 className="mt-2 font-heading text-base font-bold text-text">
                        {a.judul}
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="font-heading text-2xl font-extrabold text-primary">
                        {skor}
                      </span>
                      <p className="text-[11px] text-text-subtle">KKM {a.settings.kkm}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <Badge variant={tuntas ? "success" : "danger"}>
                      {tuntas ? "Tuntas" : "Perlu Remedial"}
                    </Badge>
                    <Button variant="outline" size="sm" onClick={() => setDetailAsm(a)}>
                      <Eye className="h-3.5 w-3.5" />
                      Rincian &amp; Pembahasan
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Modal Rincian & Pembahasan Siswa */}
        <AnimatePresence>
          {detailAsm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                className="w-full max-w-2xl rounded-2xl border border-border bg-surface p-6 shadow-elevated max-h-[85vh] flex flex-col"
              >
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h3 className="font-heading text-base font-bold text-text">
                    {detailAsm.judul}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDetailAsm(null)}
                    className="rounded-lg p-1 text-text-subtle hover:bg-surface-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 overflow-y-auto space-y-3 pr-1">
                  {(() => {
                    const mySub = submissions.find(
                      (s) => s.assessmentId === detailAsm.id && s.siswaId === profile.id
                    );
                    return detailAsm.questions.map((ref, idx) => {
                      const q = questionMap.get(ref.questionId);
                      if (!q) return null;
                      const ans = mySub?.answers[q.id];
                      const { isCorrect, earned } = gradeQuestionItem(q, ref.bobot, ans, {
                        pgKompleksMode: detailAsm.settings.pgKompleksMode,
                        isAnnulled: detailAsm.annulledQuestionIds?.includes(q.id),
                      });

                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-border p-4 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-text">Soal #{idx + 1}</span>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  isCorrect === true
                                    ? "success"
                                    : isCorrect === false
                                      ? "danger"
                                      : "neutral"
                                }
                              >
                                {isCorrect === true
                                  ? "Benar"
                                  : isCorrect === false
                                    ? "Salah"
                                    : "Esai"}
                              </Badge>
                              <span className="font-mono font-bold">
                                {earned}/{ref.bobot}
                              </span>
                            </div>
                          </div>
                          <RichTextLatex content={q.isi} className="text-xs" />
                          <p className="text-text-muted">
                            Jawaban Anda:{" "}
                            <strong className="text-text">{ans?.jawaban || "—"}</strong>
                          </p>
                          {detailAsm.settings.showExplanation && q.pembahasan && (
                            <div className="rounded-lg bg-surface-muted p-2.5">
                              <p className="font-bold text-text-muted mb-0.5">Pembahasan:</p>
                              <RichTextLatex content={q.pembahasan} className="text-xs" />
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ============================================================================
  // GURU / ADMIN VIEW
  // ============================================================================
  const activeAssessment = assessments.find((a) => a.id === selectedAsmId);

  const rows = activeAssessment
    ? activeAssessment.participants
        .filter((p) => {
          if (kelasFilter !== "semua" && p.kelasNama !== kelasFilter) return false;
          if (tuntasFilter === "tuntas" && (p.skor ?? 0) < activeAssessment.settings.kkm) {
            return false;
          }
          if (tuntasFilter === "remedial" && (p.skor ?? 0) >= activeAssessment.settings.kkm) {
            return false;
          }
          if (!search.trim()) return true;
          return p.nama.toLowerCase().includes(search.trim().toLowerCase());
        })
        .sort((a, b) => {
          const cmp =
            sortBy === "nama"
              ? a.nama.localeCompare(b.nama)
              : (a.skor ?? -1) - (b.skor ?? -1);
          return sortAsc ? cmp : -cmp;
        })
    : [];

  const scoredValues = rows
    .map((r) => r.skor)
    .filter((v): v is number => typeof v === "number");
  const avgScore =
    scoredValues.length > 0
      ? Math.round((scoredValues.reduce((a, b) => a + b, 0) / scoredValues.length) * 10) / 10
      : 0;
  const maxScore = scoredValues.length > 0 ? Math.max(...scoredValues) : 0;
  const minScore = scoredValues.length > 0 ? Math.min(...scoredValues) : 0;

  const regradeAllParticipants = (
    updatedAsm: ManagedAssessment,
    questionsList = master.questions,
    aksi: "regrade_kunci" | "nilai_tambahan" | "anulir_soal",
    catatan: string
  ) => {
    const asmSubs = submissions.filter((s) => s.assessmentId === updatedAsm.id);
    const updatedScores = new Map<string, number>();

    persistSubmissions((prev) =>
      prev.map((sub) => {
        if (sub.assessmentId !== updatedAsm.id) return sub;
        const { skor } = computeAssessmentTotalScore(
          updatedAsm,
          questionsList,
          sub.answers
        );
        updatedScores.set(sub.siswaId, skor);
        if ((sub.skor ?? 0) !== skor) {
          appendAuditLog({
            submissionId: sub.id,
            assessmentId: updatedAsm.id,
            siswaId: sub.siswaId,
            siswaNama: sub.siswaNama,
            aktorNama: profile.nama,
            aksi,
            skorLama: sub.skor ?? 0,
            skorBaru: skor,
            catatan,
          });
        }
        return { ...sub, skor };
      })
    );

    updateAssessments((prev) =>
      prev.map((a) => {
        if (a.id !== updatedAsm.id) return a;
        return {
          ...updatedAsm,
          participants: updatedAsm.participants.map((p) => {
            const nextSkor = updatedScores.get(p.siswaId);
            return typeof nextSkor === "number" ? { ...p, skor: nextSkor } : p;
          }),
        };
      })
    );
  };

  const handleTogglePublish = () => {
    if (!activeAssessment) return;
    const nextPub = !(activeAssessment.settings.nilaiDipublikasi ?? true);
    updateAssessments((prev) =>
      prev.map((a) =>
        a.id === activeAssessment.id
          ? {
              ...a,
              settings: { ...a.settings, nilaiDipublikasi: nextPub },
            }
          : a
      )
    );
    appendAuditLog({
      submissionId: "batch",
      assessmentId: activeAssessment.id,
      siswaId: "all",
      siswaNama: "Semua Peserta",
      aktorNama: profile.nama,
      aksi: "publikasi",
      skorLama: null,
      skorBaru: null,
      catatan: nextPub ? "Nilai dipublikasikan ke siswa" : "Publikasi nilai disembunyikan",
    });
    showToast(nextPub ? "Nilai dipublikasikan ke siswa." : "Publikasi nilai disembunyikan.");
  };

  const handleRegradeKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssessment || !regradeQId || !regradeNewKey.trim()) return;
    const updatedQuestions = master.questions.map((q) =>
      q.id === regradeQId ? { ...q, kunci: regradeNewKey.trim() } : q
    );
    updateMaster((prev) => ({ ...prev, questions: updatedQuestions }));
    regradeAllParticipants(
      activeAssessment,
      updatedQuestions,
      "regrade_kunci",
      `Ubah kunci soal menjadi "${regradeNewKey.trim()}" & re-grade otomatis`
    );
    setRegradeOpen(false);
    showToast("Kunci diperbarui dan seluruh pengumpul telah di-regrade otomatis.");
  };

  const handleBonusPoints = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssessment) return;
    const parsed = bonusPointsSchema.safeParse({
      bonusPoints: bonusVal,
      reason: bonusReason,
    });
    if (!parsed.success) {
      setBonusError(parsed.error.issues[0]?.message ?? "Input tidak valid");
      return;
    }
    const updatedAsm: ManagedAssessment = {
      ...activeAssessment,
      bonusPoints: (activeAssessment.bonusPoints ?? 0) + parsed.data.bonusPoints,
    };
    regradeAllParticipants(
      updatedAsm,
      master.questions,
      "nilai_tambahan",
      `Nilai tambahan +${parsed.data.bonusPoints} (${parsed.data.reason})`
    );
    setBonusOpen(false);
    setBonusReason("");
    setBonusError(null);
    showToast(`Nilai tambahan +${parsed.data.bonusPoints} diterapkan ke seluruh peserta.`);
  };

  const handleAnnulQuestion = (qId: string) => {
    if (!activeAssessment) return;
    const current = new Set(activeAssessment.annulledQuestionIds ?? []);
    const willAnnul = !current.has(qId);
    if (willAnnul) current.add(qId);
    else current.delete(qId);

    const updatedAsm: ManagedAssessment = {
      ...activeAssessment,
      annulledQuestionIds: [...current],
    };
    regradeAllParticipants(
      updatedAsm,
      master.questions,
      "anulir_soal",
      willAnnul ? `Anulir soal ${qId}` : `Batalkan anulir soal ${qId}`
    );
    showToast(willAnnul ? "Soal dianulir & skor dihitung ulang." : "Anulir soal dibatalkan.");
  };

  const handleAutoRemedial = () => {
    if (!activeAssessment) return;
    const belowKkm = activeAssessment.participants.filter(
      (p) => typeof p.skor === "number" && p.skor < activeAssessment.settings.kkm
    );
    if (belowKkm.length === 0) {
      showToast("Semua siswa yang dinilai sudah mencapai KKM.");
      return;
    }
    const now = Date.now();
    const remedial: ManagedAssessment = {
      ...activeAssessment,
      id: `asm-rem-auto-${now.toString(36)}`,
      judul: `Remedial Otomatis: ${activeAssessment.judul}`,
      jenis: "remedial",
      status: "terjadwal",
      isRemedial: true,
      parentAssessmentId: activeAssessment.id,
      targetClassIds: [],
      targetStudentIds: belowKkm.map((p) => p.siswaId),
      mulai: new Date(now + 3600_000).toISOString(),
      selesai: new Date(now + 24 * 3600_000).toISOString(),
      participants: belowKkm.map((p) => ({
        ...p,
        status: "belum_mulai",
        skor: null,
        submittedAt: null,
      })),
      extensions: [],
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    };
    updateAssessments((prev) => [remedial, ...prev]);
    showToast(`Asesmen remedial otomatis dibuat untuk ${belowKkm.length} siswa di bawah KKM.`);
  };

  const handleExportExcel = () => {
    if (!activeAssessment) return;
    const exportData = rows.map((r, i) => ({
      No: i + 1,
      Nama: r.nama,
      Kelas: r.kelasNama,
      Status: r.status,
      Skor: r.skor ?? 0,
      KKM: activeAssessment.settings.kkm,
      Keterangan:
        typeof r.skor === "number"
          ? r.skor >= activeAssessment.settings.kkm
            ? "Tuntas"
            : "Remedial"
          : "Belum Dinilai",
    }));
    exportRowsToXlsx(`rekap-nilai-${activeAssessment.id}.xlsx`, "RekapNilai", exportData);
    showToast("Rekap nilai berhasil diekspor ke Excel (.xlsx).");
  };

  const kelasOptions = activeAssessment
    ? [...new Set(activeAssessment.participants.map((p) => p.kelasNama))]
    : [];

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="no-print rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      {/* Header */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">
            Buku Nilai &amp; Rekapitulasi
          </h2>
          <p className="text-sm text-text-muted">
            Kelola rekap nilai, koreksi esai, re-grade otomatis, dan publikasi ke siswa.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/nilai/koreksi">
            <Button variant="secondary" size="sm">
              <ClipboardCheck className="h-4 w-4" />
              Antrean Koreksi Esai
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={handleExportExcel}>
            <Download className="h-4 w-4" />
            Ekspor Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Cetak / PDF
          </Button>
        </div>
      </div>

      {/* Assessment Selector & KPI Summary */}
      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <Select
              label="Pilih Asesmen"
              value={selectedAsmId}
              onChange={(e) => setSelectedAsmId(e.target.value)}
            >
              {assessments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.judul} ({a.status})
                </option>
              ))}
            </Select>
          </div>
          <Select
            label="Filter Kelas"
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value)}
          >
            <option value="semua">Semua Kelas</option>
            {kelasOptions.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </Select>
          <Select
            label="Status Ketuntasan"
            value={tuntasFilter}
            onChange={(e) =>
              setTuntasFilter(e.target.value as "semua" | "tuntas" | "remedial")
            }
          >
            <option value="semua">Semua Status</option>
            <option value="tuntas">Tuntas (≥ KKM)</option>
            <option value="remedial">Di Bawah KKM</option>
          </Select>
        </div>

        {activeAssessment && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border text-xs">
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <span className="text-text-subtle">Rata-rata</span>
              <p className="mt-0.5 font-heading text-lg font-bold text-text">{avgScore}</p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <span className="text-text-subtle">Tertinggi</span>
              <p className="mt-0.5 font-heading text-lg font-bold text-success">{maxScore}</p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <span className="text-text-subtle">Terendah</span>
              <p className="mt-0.5 font-heading text-lg font-bold text-danger">{minScore}</p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <span className="text-text-subtle">KKM</span>
              <p className="mt-0.5 font-heading text-lg font-bold text-primary">
                {activeAssessment.settings.kkm}
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Advanced Actions Bar */}
      {activeAssessment && (
        <Card className="no-print p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              variant={activeAssessment.settings.nilaiDipublikasi !== false ? "primary" : "outline"}
              size="sm"
              onClick={handleTogglePublish}
            >
              {activeAssessment.settings.nilaiDipublikasi !== false ? (
                <>
                  <Eye className="h-3.5 w-3.5" /> Nilai Dipublikasikan
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> Publikasikan Nilai
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const firstQId = activeAssessment.questions[0]?.questionId ?? "";
                setRegradeQId(firstQId);
                setRegradeNewKey(questionMap.get(firstQId)?.kunci ?? "");
                setRegradeOpen(true);
              }}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Ubah Kunci &amp; Re-grade
            </Button>
            <Button variant="outline" size="sm" onClick={() => setBonusOpen(true)}>
              <PlusCircle className="h-3.5 w-3.5" />
              Nilai Tambahan
            </Button>
            <Button variant="outline" size="sm" onClick={handleAutoRemedial}>
              <RefreshCw className="h-3.5 w-3.5" />
              Remedial Otomatis (&lt; KKM)
            </Button>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-subtle" />
            <Input
              placeholder="Cari nama siswa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-8 text-xs"
            />
          </div>
        </Card>
      )}

      {/* Spreadsheet Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted border-b border-border text-xs font-semibold text-text-muted">
              <tr>
                <th className="px-4 py-3 w-12">No</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy("nama");
                      setSortAsc((s) => !s);
                    }}
                    className="inline-flex items-center gap-1 hover:text-text"
                  >
                    Nama Siswa <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Status Pengerjaan</th>
                <th className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy("skor");
                      setSortAsc((s) => !s);
                    }}
                    className="inline-flex items-center gap-1 hover:text-text"
                  >
                    Skor Akhir <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 text-center">Ketuntasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-text-muted">
                    Tidak ada data peserta yang sesuai filter.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => {
                  const tuntas =
                    typeof r.skor === "number" &&
                    activeAssessment &&
                    r.skor >= activeAssessment.settings.kkm;
                  return (
                    <tr key={r.siswaId} className="hover:bg-surface-muted/40">
                      <td className="px-4 py-3 font-mono text-xs text-text-subtle">{idx + 1}</td>
                      <td className="px-4 py-3 font-semibold text-text">{r.nama}</td>
                      <td className="px-4 py-3 text-xs text-text-muted">{r.kelasNama}</td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral">{r.status.replace("_", " ")}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-text">
                        {r.skor ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {typeof r.skor === "number" ? (
                          <Badge variant={tuntas ? "success" : "danger"}>
                            {tuntas ? "Tuntas" : "Remedial"}
                          </Badge>
                        ) : (
                          <span className="text-xs text-text-subtle">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Anulir Soal & Audit Log */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-5">
        {activeAssessment && (
          <Card className="p-5 space-y-3">
            <h3 className="font-heading text-sm font-bold text-text flex items-center gap-2">
              <Ban className="h-4 w-4 text-warning" />
              Anulir Butir Soal (Skor Penuh Otomatis)
            </h3>
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {activeAssessment.questions.map((ref, idx) => {
                const q = questionMap.get(ref.questionId);
                const annulled = activeAssessment.annulledQuestionIds?.includes(ref.questionId);
                return (
                  <div
                    key={ref.questionId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-text">
                      #{idx + 1} · {q?.isi.replace(/\$/g, "") ?? ref.questionId}
                    </span>
                    <Button
                      variant={annulled ? "danger" : "outline"}
                      size="sm"
                      onClick={() => handleAnnulQuestion(ref.questionId)}
                    >
                      {annulled ? "Dianulir" : "Anulir"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <Card className="p-5 space-y-3">
          <h3 className="font-heading text-sm font-bold text-text flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Audit Log Perubahan Nilai
          </h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-text-muted py-4">
              Belum ada perubahan nilai tercatat.
            </p>
          ) : (
            <div className="divide-y divide-border max-h-52 overflow-y-auto text-xs">
              {auditLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="py-2 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-text">
                      {log.siswaNama} · <span className="text-primary">{log.aksi}</span>
                    </span>
                    <span className="font-mono text-text-subtle">
                      {new Date(log.createdAt).toLocaleTimeString("id-ID")}
                    </span>
                  </div>
                  <p className="text-text-muted">
                    Oleh {log.aktorNama}
                    {log.skorLama !== null && log.skorBaru !== null
                      ? ` · ${log.skorLama} → ${log.skorBaru}`
                      : ""}{" "}
                    · {log.catatan}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Modal Ubah Kunci & Re-grade */}
      <AnimatePresence>
        {regradeOpen && activeAssessment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-heading text-base font-bold text-text">
                  Ubah Kunci &amp; Re-grade Otomatis
                </h3>
                <button
                  type="button"
                  onClick={() => setRegradeOpen(false)}
                  className="rounded-lg p-1 text-text-subtle"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleRegradeKey} className="mt-4 space-y-4">
                <Select
                  label="Pilih Butir Soal"
                  value={regradeQId}
                  onChange={(e) => {
                    setRegradeQId(e.target.value);
                    setRegradeNewKey(questionMap.get(e.target.value)?.kunci ?? "");
                  }}
                >
                  {activeAssessment.questions.map((ref, idx) => (
                    <option key={ref.questionId} value={ref.questionId}>
                      Soal #{idx + 1} ({questionMap.get(ref.questionId)?.tipe ?? ""})
                    </option>
                  ))}
                </Select>
                <Input
                  label="Kunci Jawaban Baru"
                  value={regradeNewKey}
                  onChange={(e) => setRegradeNewKey(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setRegradeOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit">
                    <CheckCircle2 className="h-4 w-4" />
                    Simpan &amp; Re-grade
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Nilai Tambahan */}
      <AnimatePresence>
        {bonusOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-heading text-base font-bold text-text">
                  Beri Nilai Tambahan
                </h3>
                <button
                  type="button"
                  onClick={() => setBonusOpen(false)}
                  className="rounded-lg p-1 text-text-subtle"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleBonusPoints} className="mt-4 space-y-4">
                <Input
                  label="Tambahan Poin"
                  type="number"
                  value={bonusVal}
                  onChange={(e) => setBonusVal(e.target.value)}
                />
                <Input
                  label="Alasan / Catatan Audit"
                  placeholder="Mis. Kompensasi soal bonus"
                  value={bonusReason}
                  onChange={(e) => setBonusReason(e.target.value)}
                  error={bonusError ?? undefined}
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setBonusOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit">
                    <Award className="h-4 w-4" />
                    Terapkan ke Semua
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
