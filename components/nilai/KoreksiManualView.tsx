"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { RichTextLatex } from "@/components/ui/RichTextLatex";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { computeAssessmentTotalScore } from "@/lib/grading-engine";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import { usePhase4Store } from "@/lib/use-phase4-store";
import { usePhase5Store } from "@/lib/use-phase5-store";
import type {
  BankQuestionItem,
  ManagedAssessment,
  Profile,
  RubricCriterion,
  StudentSubmissionRecord,
} from "@/types/database";

interface EssayQueueItem {
  submission: StudentSubmissionRecord;
  assessment: ManagedAssessment;
  question: BankQuestionItem;
  bobot: number;
}

export function KoreksiManualView({ profile }: { profile: Profile }) {
  const { state: master } = usePhase2Store();
  const { assessments, updateAssessments, loading, error, retry } = usePhase3Store();
  const { submissions, loaded: subLoaded, persistSubmissions } = usePhase4Store();
  const { rubrics, saveRubric, appendAuditLog } = usePhase5Store();

  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiSuggestion, setAiSuggestion] = React.useState<{
    score: number;
    reason: string;
  } | null>(null);
  const [saveBanner, setSaveBanner] = React.useState<string | null>(null);

  // Rubric quick editor
  const [rubricEditOpen, setRubricEditOpen] = React.useState(false);
  const [newCritName, setNewCritName] = React.useState("");
  const [newCritMax, setNewCritMax] = React.useState("10");

  const questionMap = React.useMemo(
    () => new Map(master.questions.map((q) => [q.id, q])),
    [master.questions]
  );

  // Build queue of essay answers from submitted sessions (plus seed demo entry if empty)
  const queue = React.useMemo<EssayQueueItem[]>(() => {
    const list: EssayQueueItem[] = [];
    for (const sub of submissions) {
      if (sub.status === "berlangsung") continue;
      const asm = assessments.find((a) => a.id === sub.assessmentId);
      if (!asm) continue;
      for (const ref of asm.questions) {
        const q = questionMap.get(ref.questionId);
        if (q && q.tipe === "uraian") {
          list.push({ submission: sub, assessment: asm, question: q, bobot: ref.bobot });
        }
      }
    }
    return list;
  }, [submissions, assessments, questionMap]);

  const currentItem = queue[selectedIdx];

  React.useEffect(() => {
    setAiSuggestion(null);
  }, [selectedIdx]);

  if (profile.role === "siswa") {
    return (
      <ErrorState
        title="Akses Terbatas"
        description="Halaman Koreksi Manual hanya dapat diakses oleh Guru dan Administrator."
      />
    );
  }

  if (loading || !subLoaded) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={retry} />;
  }

  const gradedCount = queue.filter(
    (item) => typeof item.submission.answers[item.question.id]?.skorButir === "number"
  ).length;
  const progressPct = queue.length > 0 ? Math.round((gradedCount / queue.length) * 100) : 100;

  const applyScoreAndComment = (
    item: EssayQueueItem,
    skorButir: number,
    komentarGuru?: string,
    rubricScores?: Record<string, number>
  ) => {
    const clamped = Math.max(0, Math.min(item.bobot, skorButir));
    const oldTotal = item.submission.skor ?? 0;

    const updatedAnswers = {
      ...item.submission.answers,
      [item.question.id]: {
        questionId: item.question.id,
        jawaban: item.submission.answers[item.question.id]?.jawaban ?? "",
        ragu: item.submission.answers[item.question.id]?.ragu ?? false,
        waktuDijawab:
          item.submission.answers[item.question.id]?.waktuDijawab ??
          new Date().toISOString(),
        skorButir: clamped,
        komentarGuru:
          komentarGuru ??
          item.submission.answers[item.question.id]?.komentarGuru ??
          "",
        rubricScores:
          rubricScores ??
          item.submission.answers[item.question.id]?.rubricScores,
      },
    };

    const { skor: newTotal, needsManualGrading } = computeAssessmentTotalScore(
      item.assessment,
      master.questions,
      updatedAnswers
    );

    const nextStatus = needsManualGrading ? "dikumpulkan" : "dinilai";

    persistSubmissions((prev) =>
      prev.map((s) =>
        s.id === item.submission.id
          ? { ...s, answers: updatedAnswers, skor: newTotal, status: nextStatus }
          : s
      )
    );

    updateAssessments((prev) =>
      prev.map((a) => {
        if (a.id !== item.assessment.id) return a;
        return {
          ...a,
          participants: a.participants.map((p) =>
            p.siswaId === item.submission.siswaId
              ? { ...p, skor: newTotal, status: nextStatus }
              : p
          ),
        };
      })
    );

    appendAuditLog({
      submissionId: item.submission.id,
      assessmentId: item.assessment.id,
      siswaId: item.submission.siswaId,
      siswaNama: item.submission.siswaNama,
      aktorNama: profile.nama,
      aksi: "koreksi_manual",
      skorLama: oldTotal,
      skorBaru: newTotal,
      catatan: `Koreksi esai (${clamped}/${item.bobot} poin)`,
    });

    setSaveBanner("Nilai & komentar tersimpan otomatis.");
    window.setTimeout(() => setSaveBanner(null), 2200);
  };

  const handleRequestAiSuggestion = async () => {
    if (!currentItem) return;
    const studentAnswer =
      currentItem.submission.answers[currentItem.question.id]?.jawaban ?? "";
    if (!studentAnswer.trim()) {
      setAiSuggestion({ score: 0, reason: "Siswa tidak mengisi jawaban untuk soal ini." });
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/grade-essay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionText: currentItem.question.isi,
          kunciRubrik: currentItem.question.kunci || currentItem.question.pembahasan,
          studentAnswer,
          maxBobot: currentItem.bobot,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setAiSuggestion({
          score: json.suggestedScore,
          reason: json.reason,
        });
      }
    } finally {
      setAiLoading(false);
    }
  };

  const activeRubric = currentItem
    ? rubrics.find((r) => r.questionId === currentItem.question.id)
    : undefined;

  const handleAddCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentItem || !newCritName.trim()) return;
    const max = Math.max(1, Number(newCritMax) || 10);
    const crit: RubricCriterion = {
      id: `krit-${Date.now().toString(36)}`,
      nama: newCritName.trim(),
      bobotMaks: max,
      levels: [
        { label: "Sangat Baik", skor: max, deskripsi: "Memenuhi seluruh kriteria." },
        { label: "Cukup", skor: Math.round(max * 0.6), deskripsi: "Memenuhi sebagian kriteria." },
        { label: "Kurang", skor: 0, deskripsi: "Belum memenuhi kriteria." },
      ],
    };
    saveRubric({
      questionId: currentItem.question.id,
      kriteria: [...(activeRubric?.kriteria ?? []), crit],
    });
    setNewCritName("");
    setRubricEditOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/nilai"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Buku Nilai
          </Link>
          <h2 className="font-heading text-xl font-bold text-text">
            Antrean Koreksi Manual (Esai / Uraian)
          </h2>
        </div>

        {saveBanner && (
          <Badge variant="success">{saveBanner}</Badge>
        )}
      </div>

      {/* Progress Bar */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 flex-1">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-text">Progres Koreksi Esai</span>
            <span className="font-mono text-primary">
              {gradedCount} / {queue.length} jawaban dikoreksi ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </Card>

      {queue.length === 0 ? (
        <EmptyState
          title="Antrean koreksi kosong"
          description="Belum ada jawaban uraian/esai yang dikumpulkan oleh siswa. Soal objektif sudah dinilai otomatis."
          actionLabel="Lihat Rekap Nilai"
          actionHref="/nilai"
        />
      ) : currentItem ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Panel: Student Answer & Question */}
          <Card className="lg:col-span-6 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="text-xs text-text-muted">{currentItem.assessment.judul}</p>
                <h3 className="font-heading text-base font-bold text-text">
                  {currentItem.submission.siswaNama}
                </h3>
              </div>
              <Badge variant="primary">
                Item {selectedIdx + 1} / {queue.length}
              </Badge>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-text-muted">
                Pertanyaan
              </p>
              <RichTextLatex content={currentItem.question.isi} />
            </div>

            <div className="rounded-xl border border-border bg-surface-muted/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-text">Jawaban Siswa</span>
                <span className="font-mono text-text-subtle">
                  {(currentItem.submission.answers[currentItem.question.id]?.jawaban ?? "")
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean).length}{" "}
                  kata
                </span>
              </div>
              <p className="text-sm text-text whitespace-pre-wrap leading-relaxed">
                {currentItem.submission.answers[currentItem.question.id]?.jawaban ||
                  "(Siswa tidak mengisi jawaban)"}
              </p>
            </div>

            {/* Quick Navigation */}
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={selectedIdx === 0}
                onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={selectedIdx >= queue.length - 1}
                onClick={() => setSelectedIdx((i) => Math.min(queue.length - 1, i + 1))}
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </Card>

          {/* Right Panel: Rubric, Key, Score Input, AI Suggestion */}
          <Card className="lg:col-span-6 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-heading text-base font-bold text-text">
                Rubrik &amp; Penilaian
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={aiLoading}
                onClick={handleRequestAiSuggestion}
              >
                <Sparkles className="h-4 w-4 text-accent" />
                Saran AI (Gemini)
              </Button>
            </div>

            {aiSuggestion && (
              <div className="rounded-xl border border-warning/40 bg-warning-soft p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-warning-soft-text">
                    Status: SARAN AI (Wajib Persetujuan Guru)
                  </span>
                  <span className="font-mono font-bold">
                    Saran: {aiSuggestion.score} / {currentItem.bobot}
                  </span>
                </div>
                <p className="text-warning-soft-text/90">{aiSuggestion.reason}</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => applyScoreAndComment(currentItem, aiSuggestion.score)}
                >
                  <Check className="h-3.5 w-3.5" />
                  Setujui &amp; Terapkan Skor ({aiSuggestion.score})
                </Button>
              </div>
            )}

            <div className="rounded-xl border border-border p-3 text-xs space-y-1">
              <p className="font-bold text-text-muted">Kunci / Acuan Jawaban</p>
              <RichTextLatex content={currentItem.question.kunci || "-"} className="text-xs" />
            </div>

            {/* Rubric Criteria */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-text">Rubrik Berkriteria</p>
                <button
                  type="button"
                  onClick={() => setRubricEditOpen((o) => !o)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Kriteria
                </button>
              </div>

              {rubricEditOpen && (
                <form
                  onSubmit={handleAddCriterion}
                  className="rounded-xl border border-border p-3 bg-surface-muted/40 flex flex-wrap gap-2 items-end"
                >
                  <Input
                    label="Nama Kriteria"
                    value={newCritName}
                    onChange={(e) => setNewCritName(e.target.value)}
                    placeholder="Mis. Ketepatan Konsep"
                  />
                  <Input
                    label="Maks Poin"
                    type="number"
                    value={newCritMax}
                    onChange={(e) => setNewCritMax(e.target.value)}
                  />
                  <Button type="submit" size="sm">
                    Simpan
                  </Button>
                </form>
              )}

              {activeRubric && activeRubric.kriteria.length > 0 ? (
                <div className="space-y-2">
                  {activeRubric.kriteria.map((crit) => {
                    const currentCritScores =
                      currentItem.submission.answers[currentItem.question.id]
                        ?.rubricScores ?? {};
                    return (
                      <div
                        key={crit.id}
                        className="rounded-xl border border-border p-3 space-y-2 text-xs"
                      >
                        <div className="flex justify-between font-semibold text-text">
                          <span>{crit.nama}</span>
                          <span className="font-mono">Maks {crit.bobotMaks}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {crit.levels.map((lvl) => {
                            const selected = currentCritScores[crit.id] === lvl.skor;
                            return (
                              <button
                                key={lvl.label}
                                type="button"
                                onClick={() => {
                                  const nextMap = {
                                    ...currentCritScores,
                                    [crit.id]: lvl.skor,
                                  };
                                  const sum = Object.values(nextMap).reduce(
                                    (a, b) => a + b,
                                    0
                                  );
                                  applyScoreAndComment(
                                    currentItem,
                                    sum,
                                    undefined,
                                    nextMap
                                  );
                                }}
                                className={`rounded-lg border px-2.5 py-1 text-left transition-colors ${
                                  selected
                                    ? "border-primary bg-primary-soft text-primary-soft-text font-semibold"
                                    : "border-border bg-surface hover:bg-surface-muted"
                                }`}
                              >
                                {lvl.label} ({lvl.skor})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-text-subtle">
                  Belum ada rubrik khusus; Anda dapat langsung memasukkan skor di bawah.
                </p>
              )}
            </div>

            {/* Direct Score & Comment */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <Input
                label={`Skor Soal (0 – ${currentItem.bobot})`}
                type="number"
                min={0}
                max={currentItem.bobot}
                step={0.5}
                value={
                  currentItem.submission.answers[currentItem.question.id]?.skorButir ?? ""
                }
                onChange={(e) =>
                  applyScoreAndComment(currentItem, Number(e.target.value) || 0)
                }
              />
              <div className="sm:col-span-2">
                <Input
                  label="Komentar Guru (Simpan Otomatis)"
                  placeholder="Berikan umpan balik konstruktif..."
                  value={
                    currentItem.submission.answers[currentItem.question.id]
                      ?.komentarGuru ?? ""
                  }
                  onChange={(e) =>
                    applyScoreAndComment(
                      currentItem,
                      currentItem.submission.answers[currentItem.question.id]
                        ?.skorButir ?? 0,
                      e.target.value
                    )
                  }
                />
              </div>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
