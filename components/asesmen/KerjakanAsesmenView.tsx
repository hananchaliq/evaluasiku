"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Flag,
  Grid,
  Loader2,
  Lock,
  Maximize2,
  Play,
  Send,
  ShieldAlert,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { RichTextLatex } from "@/components/ui/RichTextLatex";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/StateViews";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import {
  computeObjectiveScore,
  seededShuffle,
  usePhase4Store,
} from "@/lib/use-phase4-store";
import type {
  BankQuestionItem,
  Profile,
  StudentSubmissionRecord,
} from "@/types/database";

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function KerjakanAsesmenView({
  assessmentId,
  profile,
}: {
  assessmentId: string;
  profile: Profile;
}) {
  const { state: master } = usePhase2Store();
  const { assessments, updateAssessments, loading, error, retry, serverNowMs } =
    usePhase3Store();
  const {
    submissions,
    loaded: subLoaded,
    persistSubmissions,
    enqueueOffline,
    flushOfflineQueue,
    logEvent,
  } = usePhase4Store();

  const [online, setOnline] = React.useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [saveState, setSaveState] = React.useState<"tersimpan" | "menyimpan" | "offline">(
    "tersimpan"
  );
  const [tokenInput, setTokenInput] = React.useState("");
  const [tokenError, setTokenError] = React.useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = React.useState(0);
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [submitModalOpen, setSubmitModalOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [integrityWarning, setIntegrityWarning] = React.useState<string | null>(null);
  const [sessionConflict, setSessionConflict] = React.useState(false);

  const sessionTokenRef = React.useRef<string>(
    `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  );
  const autosaveTimerRef = React.useRef<number | null>(null);
  const autoSubmittedRef = React.useRef(false);

  const assessment = assessments.find((a) => a.id === assessmentId);
  const existingSub = submissions.find(
    (s) => s.assessmentId === assessmentId && s.siswaId === profile.id
  );

  // Online/Offline listener + queue flush
  React.useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      setSaveState("menyimpan");
      void flushOfflineQueue().then(() => setSaveState("tersimpan"));
      if (existingSub && existingSub.status === "berlangsung") {
        logEvent(existingSub.id, "online", "Koneksi kembali tersambung");
      }
    };
    const handleOffline = () => {
      setOnline(false);
      setSaveState("offline");
      if (existingSub && existingSub.status === "berlangsung") {
        logEvent(existingSub.id, "offline", "Koneksi terputus sementara");
      }
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [existingSub, flushOfflineQueue, logEvent]);

  // Single active session check across tabs
  React.useEffect(() => {
    if (!existingSub || existingSub.status !== "berlangsung") return;
    if (existingSub.activeSessionToken !== sessionTokenRef.current) {
      // Adopt existing token on refresh if no other tab claims it
      persistSubmissions((prev) =>
        prev.map((s) =>
          s.id === existingSub.id
            ? { ...s, activeSessionToken: sessionTokenRef.current }
            : s
        )
      );
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === "evaluasiku_phase4_submissions_v1" && e.newValue) {
        try {
          const list = JSON.parse(e.newValue) as StudentSubmissionRecord[];
          const latest = list.find((s) => s.id === existingSub.id);
          if (latest && latest.activeSessionToken !== sessionTokenRef.current) {
            setSessionConflict(true);
          }
        } catch {
          // Ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [existingSub, persistSubmissions]);

  // Lightweight Integrity Listeners (pindah_tab & keluar_layar_penuh)
  React.useEffect(() => {
    if (!existingSub || existingSub.status !== "berlangsung" || !assessment) return;
    if (assessment.settings.proctoringMode === "nonaktif") return;

    const onVisibility = () => {
      if (document.hidden) {
        logEvent(existingSub.id, "pindah_tab", "Siswa berpindah tab atau meminimalkan jendela");
        setIntegrityWarning(
          "Perhatian: Perpindahan tab tercatat pada log sesi untuk ditinjau guru. Tetap fokus pada halaman asesmen."
        );
      }
    };

    const onFullscreenChange = () => {
      if (
        assessment.settings.proctoringMode === "ketat" &&
        !document.fullscreenElement
      ) {
        logEvent(existingSub.id, "keluar_layar_penuh", "Keluar dari mode layar penuh");
        setIntegrityWarning(
          "Mode pengawasan ketat aktif: keluar dari layar penuh telah dicatat."
        );
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [existingSub, assessment, logEvent]);

  const handleSubmitAssessment = React.useCallback(
    async (reason: "manual" | "waktu_habis") => {
      if (!existingSub || !assessment || existingSub.status !== "berlangsung" || submitting) {
        return;
      }
      setSubmitting(true);
      try {
        await fetch("/api/submissions/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submissionId: existingSub.id,
            assessmentId: assessment.id,
            reason,
          }),
        }).catch(() => null);

        const { skor, hasEssay } = computeObjectiveScore(
          assessment,
          master.questions,
          existingSub.answers
        );
        const submittedAt = new Date().toISOString();
        const finalStatus: "dikumpulkan" | "dinilai" = hasEssay
          ? "dikumpulkan"
          : "dinilai";

        persistSubmissions((prev) =>
          prev.map((s) =>
            s.id === existingSub.id
              ? {
                  ...s,
                  status: finalStatus,
                  submittedAt,
                  skor,
                  events: [
                    {
                      id: `evt-${Date.now().toString(36)}`,
                      jenis: reason === "waktu_habis" ? "waktu_habis" : "kumpulkan",
                      detail:
                        reason === "waktu_habis"
                          ? "Dikumpulkan otomatis saat waktu habis"
                          : "Dikumpulkan oleh siswa",
                      waktu: submittedAt,
                    },
                    ...s.events,
                  ],
                }
              : s
          )
        );

        updateAssessments((prev) =>
          prev.map((a) => {
            if (a.id !== assessment.id) return a;
            const exists = a.participants.some((p) => p.siswaId === profile.id);
            const nextParticipants = exists
              ? a.participants.map((p) =>
                  p.siswaId === profile.id
                    ? { ...p, status: finalStatus, skor, submittedAt }
                    : p
                )
              : [
                  ...a.participants,
                  {
                    siswaId: profile.id,
                    nama: profile.nama,
                    kelasNama: profile.kelas ?? "Siswa",
                    status: finalStatus,
                    skor,
                    submittedAt,
                  },
                ];
            return { ...a, participants: nextParticipants };
          })
        );
        setSubmitModalOpen(false);
      } finally {
        setSubmitting(false);
      }
    },
    [
      existingSub,
      assessment,
      submitting,
      master.questions,
      persistSubmissions,
      updateAssessments,
      profile.id,
      profile.nama,
      profile.kelas,
    ]
  );

  // Auto-submit when server-synced timer hits 0
  const remainingMs = existingSub
    ? Math.max(0, new Date(existingSub.expiresAt).getTime() - serverNowMs)
    : 0;

  React.useEffect(() => {
    if (
      existingSub &&
      existingSub.status === "berlangsung" &&
      remainingMs <= 0 &&
      !autoSubmittedRef.current
    ) {
      autoSubmittedRef.current = true;
      void handleSubmitAssessment("waktu_habis");
    }
  }, [existingSub, remainingMs, handleSubmitAssessment]);

  if (loading || !subLoaded) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={retry} />;
  }

  if (!assessment) {
    return (
      <ErrorState
        title="Asesmen tidak ditemukan"
        description="Periksa kembali tautan asesmen Anda."
      />
    );
  }

  const questionMap = new Map(master.questions.map((q) => [q.id, q]));

  const handleStartAssessment = () => {
    if (
      assessment.settings.accessToken &&
      tokenInput.trim() !== assessment.settings.accessToken.trim()
    ) {
      setTokenError("Token akses tidak sesuai.");
      return;
    }
    setTokenError(null);

    const rawIds = assessment.questions.map((q) => q.questionId);
    const questionOrder = assessment.settings.shuffleQuestions
      ? seededShuffle(rawIds, `${profile.id}:${assessment.id}`)
      : rawIds;

    const optionSeeds: Record<string, string[]> = {};
    for (const qId of questionOrder) {
      const q = questionMap.get(qId);
      if (!q) continue;
      const optIds = q.opsi.map((o) => o.id);
      optionSeeds[qId] =
        assessment.settings.shuffleOptions &&
        (q.tipe === "pilihan_ganda" || q.tipe === "pilihan_ganda_kompleks")
          ? seededShuffle(optIds, `${profile.id}:${qId}`)
          : optIds;
    }

    const startedAt = new Date(serverNowMs).toISOString();
    const ext = assessment.extensions.find((e) => e.siswaId === profile.id);
    const maxWindowEnd = ext
      ? Math.max(new Date(assessment.selesai).getTime(), new Date(ext.extendedUntil).getTime())
      : new Date(assessment.selesai).getTime();
    const durationEnd = serverNowMs + assessment.durasiMenit * 60 * 1000;
    const expiresAt = new Date(Math.min(durationEnd, maxWindowEnd)).toISOString();

    const newSub: StudentSubmissionRecord = {
      id: `sub-${Date.now().toString(36)}`,
      assessmentId: assessment.id,
      siswaId: profile.id,
      siswaNama: profile.nama,
      status: "berlangsung",
      questionOrder,
      optionSeeds,
      startedAt,
      expiresAt,
      activeSessionToken: sessionTokenRef.current,
      answers: {},
      events: [
        {
          id: `evt-${Date.now().toString(36)}`,
          jenis: "mulai",
          detail: "Siswa memulai sesi pengerjaan",
          waktu: startedAt,
        },
      ],
    };

    persistSubmissions((prev) => [...prev, newSub]);

    if (assessment.settings.proctoringMode === "ketat") {
      document.documentElement.requestFullscreen?.().catch(() => null);
    }
  };

  const handleAnswerChange = (questionId: string, jawaban: string, raguOverride?: boolean) => {
    if (!existingSub || existingSub.status !== "berlangsung") return;
    const prevRagu = existingSub.answers[questionId]?.ragu ?? false;
    const nextRagu = raguOverride ?? prevRagu;
    const nowIso = new Date().toISOString();

    persistSubmissions((prev) =>
      prev.map((s) =>
        s.id === existingSub.id
          ? {
              ...s,
              answers: {
                ...s.answers,
                [questionId]: {
                  questionId,
                  jawaban,
                  ragu: nextRagu,
                  waktuDijawab: nowIso,
                },
              },
            }
          : s
      )
    );

    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }

    if (!online) {
      setSaveState("offline");
      enqueueOffline({
        submissionId: existingSub.id,
        assessmentId: assessment.id,
        questionId,
        jawaban,
        ragu: nextRagu,
      });
      return;
    }

    setSaveState("menyimpan");
    autosaveTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/submissions/autosave", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submissionId: existingSub.id,
            assessmentId: assessment.id,
            questionId,
            jawaban,
            ragu: nextRagu,
          }),
        });
        if (!res.ok) throw new Error("Failed");
        setSaveState("tersimpan");
      } catch {
        setSaveState("offline");
        enqueueOffline({
          submissionId: existingSub.id,
          assessmentId: assessment.id,
          questionId,
          jawaban,
          ragu: nextRagu,
        });
      }
    }, 450);
  };

  const toggleRagu = (questionId: string) => {
    if (!existingSub) return;
    const cur = existingSub.answers[questionId];
    handleAnswerChange(questionId, cur?.jawaban ?? "", !(cur?.ragu ?? false));
  };

  // 1. PRE-START SCREEN
  if (!existingSub) {
    return (
      <div className="min-h-screen bg-bg p-4 sm:p-8 flex items-center justify-center">
        <Card className="w-full max-w-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/asesmen"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali
            </Link>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                online
                  ? "bg-success-soft text-success-soft-text"
                  : "bg-danger-soft text-danger-soft-text"
              }`}
            >
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {online ? "Koneksi Stabil (Online)" : "Sedang Offline"}
            </span>
          </div>

          <div>
            <Badge variant="primary">{assessment.jenis.toUpperCase()}</Badge>
            <h1 className="mt-2 font-heading text-2xl font-bold text-text">
              {assessment.judul}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{assessment.instruksi}</p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-surface-muted/60 p-4 text-center text-xs">
            <div>
              <span className="text-text-subtle">Durasi</span>
              <p className="mt-0.5 font-heading text-base font-bold text-text">
                {assessment.durasiMenit} mnt
              </p>
            </div>
            <div>
              <span className="text-text-subtle">Jumlah Soal</span>
              <p className="mt-0.5 font-heading text-base font-bold text-text">
                {assessment.questions.length} butir
              </p>
            </div>
            <div>
              <span className="text-text-subtle">KKM</span>
              <p className="mt-0.5 font-heading text-base font-bold text-text">
                {assessment.settings.kkm}
              </p>
            </div>
          </div>

          {/* Transparent Integrity Notice */}
          <div className="rounded-xl border border-primary/25 bg-primary-soft/40 p-4 text-xs space-y-1.5">
            <p className="font-bold text-primary-soft-text inline-flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4" />
              Transparansi Data Sesi &amp; Integritas
            </p>
            <p className="text-text-muted leading-relaxed">
              Selama asesmen berlangsung, sistem mencatat waktu mulai, penyimpanan jawaban
              otomatis, serta peristiwa perpindahan tab atau keluar layar penuh sebagai log
              untuk guru (bukan hukuman otomatis). Pastikan hanya membuka satu tab asesmen.
            </p>
          </div>

          {assessment.settings.accessToken && (
            <Input
              label="Token Akses Asesmen"
              placeholder="Masukkan token dari guru..."
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              error={tokenError ?? undefined}
            />
          )}

          <Button size="lg" className="w-full" onClick={handleStartAssessment}>
            <Play className="h-4 w-4" />
            Mulai Mengerjakan Sekarang
          </Button>
        </Card>
      </div>
    );
  }

  // 2. SUBMITTED / LOCKED SCREEN
  if (existingSub.status !== "berlangsung") {
    const showScore = assessment.settings.showResultMode === "langsung";
    return (
      <div className="min-h-screen bg-bg p-4 sm:p-8 flex items-center justify-center">
        <Card className="w-full max-w-lg p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-soft text-success">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <Badge variant="success">Terkunci &amp; Dikumpulkan</Badge>
            <h1 className="mt-2 font-heading text-xl font-bold text-text">
              {assessment.judul}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Jawaban Anda telah tersimpan aman pada{" "}
              {existingSub.submittedAt
                ? new Date(existingSub.submittedAt).toLocaleString("id-ID")
                : "-"}
              .
            </p>
          </div>

          {showScore && (
            <div className="rounded-2xl border border-border bg-surface-muted/60 p-4">
              <p className="text-xs text-text-muted">Skor Sementara (Soal Objektif)</p>
              <p className="mt-1 font-heading text-3xl font-extrabold text-primary">
                {existingSub.skor ?? 0}
              </p>
            </div>
          )}

          <Link href="/asesmen" className="block">
            <Button className="w-full">Kembali ke Daftar Asesmen</Button>
          </Link>
        </Card>
      </div>
    );
  }

  // 3. ACTIVE FOCUSED RUNNER
  const orderedIds = existingSub.questionOrder;
  const activeQuestionId = orderedIds[currentIdx];
  const activeQuestion: BankQuestionItem | undefined = activeQuestionId
    ? questionMap.get(activeQuestionId)
    : undefined;
  const activeAnswer = activeQuestionId ? existingSub.answers[activeQuestionId] : undefined;

  const answeredCount = orderedIds.filter(
    (id) => (existingSub.answers[id]?.jawaban ?? "").trim().length > 0
  ).length;
  const raguCount = orderedIds.filter((id) => existingSub.answers[id]?.ragu).length;
  const unansweredCount = orderedIds.length - answeredCount;

  const getOrderedOptions = (q: BankQuestionItem) => {
    const seedOrder = existingSub.optionSeeds[q.id];
    if (!seedOrder) return q.opsi;
    const map = new Map(q.opsi.map((o) => [o.id, o]));
    return seedOrder.map((id) => map.get(id)).filter((o): o is NonNullable<typeof o> => Boolean(o));
  };

  const renderNumberGrid = (onSelect?: () => void) => (
    <div className="grid grid-cols-5 gap-2">
      {orderedIds.map((qId, idx) => {
        const ans = existingSub.answers[qId];
        const isAnswered = (ans?.jawaban ?? "").trim().length > 0;
        const isRagu = ans?.ragu;
        const isCurrent = idx === currentIdx;

        return (
          <button
            key={qId}
            type="button"
            onClick={() => {
              setCurrentIdx(idx);
              onSelect?.();
            }}
            className={`h-10 rounded-xl font-mono text-xs font-bold border transition-all ${
              isCurrent ? "ring-2 ring-primary ring-offset-1" : ""
            } ${
              isRagu
                ? "bg-warning-soft border-warning text-warning-soft-text"
                : isAnswered
                  ? "bg-success-soft border-success/50 text-success-soft-text"
                  : "bg-surface border-border text-text-muted hover:bg-surface-muted"
            }`}
          >
            {idx + 1}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-bg flex flex-col overflow-x-hidden">
      {/* Focused Top Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate font-heading text-sm sm:text-base font-bold text-text">
              {assessment.judul}
            </h1>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>
                Progres: <strong>{answeredCount}</strong>/{orderedIds.length} terjawab
              </span>
              <span className="inline-flex items-center gap-1">
                {saveState === "tersimpan" && (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-success" /> Tersimpan
                  </>
                )}
                {saveState === "menyimpan" && (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Menyimpan...
                  </>
                )}
                {saveState === "offline" && (
                  <>
                    <CloudOff className="h-3.5 w-3.5 text-warning" /> Offline (Antrean)
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-sm sm:text-base font-extrabold tabular-nums ${
                remainingMs < 5 * 60 * 1000
                  ? "border-danger/40 bg-danger-soft text-danger-soft-text"
                  : "border-primary/30 bg-primary-soft text-primary-soft-text"
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTimer(remainingMs)}
            </div>

            {assessment.settings.proctoringMode === "ketat" && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                title="Mode Layar Penuh"
                onClick={() => document.documentElement.requestFullscreen?.().catch(() => null)}
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Integrity / Conflict Banners */}
      {sessionConflict && (
        <div className="bg-danger-soft border-b border-danger/30 px-4 py-2.5 text-center text-xs font-semibold text-danger-soft-text">
          <Lock className="inline h-3.5 w-3.5 mr-1" />
          Sesi aktif terdeteksi di tab/perangkat lain. Gunakan hanya satu tab untuk mengerjakan.
        </div>
      )}
      {integrityWarning && (
        <div className="bg-warning-soft border-b border-warning/30 px-4 py-2.5 text-xs font-medium text-warning-soft-text flex items-center justify-between gap-3">
          <span>
            <AlertTriangle className="inline h-3.5 w-3.5 mr-1.5" />
            {integrityWarning}
          </span>
          <button
            type="button"
            onClick={() => setIntegrityWarning(null)}
            className="font-bold hover:underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Question Area */}
        <div className="lg:col-span-8 space-y-5">
          {activeQuestion ? (
            <Card className="p-5 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <span className="font-heading text-sm font-bold text-text">
                  Soal Nomor {currentIdx + 1} dari {orderedIds.length}
                </span>
                <Badge variant="neutral">{activeQuestion.tipe.replace(/_/g, " ")}</Badge>
              </div>

              {activeQuestion.mediaUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeQuestion.mediaUrl}
                  alt="Lampiran soal"
                  className="max-h-64 w-full rounded-xl object-contain border border-border bg-surface-muted"
                />
              )}

              <RichTextLatex content={activeQuestion.isi} className="text-base" />

              {/* Answer Input by Question Type */}
              {(activeQuestion.tipe === "pilihan_ganda" ||
                activeQuestion.tipe === "benar_salah") && (
                <div className="space-y-2.5">
                  {getOrderedOptions(activeQuestion).map((opt) => {
                    const selected = activeAnswer?.jawaban === opt.kode;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAnswerChange(activeQuestion.id, opt.kode)}
                        className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                          selected
                            ? "border-primary bg-primary-soft/60"
                            : "border-border bg-surface hover:bg-surface-muted"
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                            selected
                              ? "bg-primary text-white"
                              : "bg-surface-muted text-text-muted"
                          }`}
                        >
                          {opt.kode}
                        </span>
                        <RichTextLatex content={opt.teks} className="pt-0.5" />
                      </button>
                    );
                  })}
                </div>
              )}

              {activeQuestion.tipe === "pilihan_ganda_kompleks" && (
                <div className="space-y-2.5">
                  <p className="text-xs text-text-muted">Pilih lebih dari satu jawaban yang benar:</p>
                  {getOrderedOptions(activeQuestion).map((opt) => {
                    const currentSet = new Set(
                      (activeAnswer?.jawaban ?? "")
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean)
                    );
                    const checked = currentSet.has(opt.kode);
                    const toggle = () => {
                      if (checked) currentSet.delete(opt.kode);
                      else currentSet.add(opt.kode);
                      handleAnswerChange(activeQuestion.id, [...currentSet].join(","));
                    };
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={toggle}
                        className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                          checked
                            ? "border-primary bg-primary-soft/60"
                            : "border-border bg-surface hover:bg-surface-muted"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          readOnly
                          className="mt-1 h-4 w-4 rounded text-primary"
                        />
                        <RichTextLatex content={opt.teks} />
                      </button>
                    );
                  })}
                </div>
              )}

              {activeQuestion.tipe === "isian_singkat" && (
                <Input
                  label="Jawaban Singkat Anda"
                  placeholder="Ketik jawaban singkat..."
                  value={activeAnswer?.jawaban ?? ""}
                  onChange={(e) => handleAnswerChange(activeQuestion.id, e.target.value)}
                />
              )}

              {activeQuestion.tipe === "menjodohkan" && (
                <div className="space-y-3">
                  <p className="text-xs text-text-muted">
                    Pilih pasangan yang sesuai untuk setiap pernyataan di sebelah kiri:
                  </p>
                  {(() => {
                    let matchMap: Record<string, string> = {};
                    try {
                      if (activeAnswer?.jawaban) {
                        matchMap = JSON.parse(activeAnswer.jawaban) as Record<string, string>;
                      }
                    } catch {
                      matchMap = {};
                    }
                    const rightChoices = seededShuffle(
                      activeQuestion.opsi.map((o) => o.pasanganTeks ?? ""),
                      `${profile.id}:${activeQuestion.id}:match`
                    );

                    return activeQuestion.opsi.map((opt) => (
                      <div
                        key={opt.id}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center rounded-xl border border-border p-3 bg-surface-muted/40"
                      >
                        <span className="text-sm font-medium text-text">{opt.teks}</span>
                        <select
                          value={matchMap[opt.kode] ?? ""}
                          onChange={(e) => {
                            const next = { ...matchMap, [opt.kode]: e.target.value };
                            handleAnswerChange(activeQuestion.id, JSON.stringify(next));
                          }}
                          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none"
                        >
                          <option value="">-- Pilih Pasangan --</option>
                          {rightChoices.map((rc) => (
                            <option key={rc} value={rc}>
                              {rc}
                            </option>
                          ))}
                        </select>
                      </div>
                    ));
                  })()}
                </div>
              )}

              {activeQuestion.tipe === "uraian" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-text">Jawaban Uraian / Esai</label>
                    <span className="font-mono text-text-muted">
                      {(activeAnswer?.jawaban ?? "").trim()
                        ? (activeAnswer?.jawaban ?? "").trim().split(/\s+/).length
                        : 0}{" "}
                      kata
                    </span>
                  </div>
                  <textarea
                    rows={6}
                    value={activeAnswer?.jawaban ?? ""}
                    onChange={(e) => handleAnswerChange(activeQuestion.id, e.target.value)}
                    placeholder="Tuliskan penjelasan lengkap Anda di sini..."
                    className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm text-text focus:border-primary focus:outline-none"
                  />
                </div>
              )}
            </Card>
          ) : null}

          {/* Bottom Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Sebelumnya
            </Button>

            <div className="flex items-center gap-2">
              {activeQuestion && (
                <Button
                  type="button"
                  variant={activeAnswer?.ragu ? "secondary" : "outline"}
                  size="lg"
                  onClick={() => toggleRagu(activeQuestion.id)}
                >
                  <Flag className="h-4 w-4" />
                  {activeAnswer?.ragu ? "Ditandai Ragu" : "Tandai Ragu"}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="lg"
                className="lg:hidden"
                onClick={() => setMobileSheetOpen(true)}
              >
                <Grid className="h-4 w-4" />
                Nomor
              </Button>
            </div>

            {currentIdx < orderedIds.length - 1 ? (
              <Button
                type="button"
                size="lg"
                onClick={() => setCurrentIdx((i) => Math.min(orderedIds.length - 1, i + 1))}
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" size="lg" onClick={() => setSubmitModalOpen(true)}>
                <Send className="h-4 w-4" />
                Kumpulkan
              </Button>
            )}
          </div>
        </div>

        {/* Desktop Question Number Grid */}
        <aside className="hidden lg:block lg:col-span-4">
          <Card className="p-5 space-y-4 sticky top-24">
            <h2 className="font-heading text-sm font-bold text-text">Navigasi Nomor Soal</h2>
            {renderNumberGrid()}
            <div className="space-y-1.5 border-t border-border pt-3 text-xs text-text-muted">
              <div className="flex items-center justify-between">
                <span>Terjawab</span>
                <strong className="text-success">{answeredCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Ragu-ragu</span>
                <strong className="text-warning">{raguCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Belum dijawab</span>
                <strong className="text-text">{unansweredCount}</strong>
              </div>
            </div>
            <Button
              type="button"
              className="w-full"
              onClick={() => setSubmitModalOpen(true)}
            >
              <Send className="h-4 w-4" />
              Selesai &amp; Kumpulkan
            </Button>
          </Card>
        </aside>
      </div>

      {/* Mobile Bottom Sheet Navigation */}
      <AnimatePresence>
        {mobileSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileSheetOpen(false)}
            className="fixed inset-0 z-50 flex items-end bg-slate-950/50 lg:hidden"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 360 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-2xl border-t border-border bg-surface p-5 space-y-4 max-h-[75vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-sm font-bold text-text">Pilih Nomor Soal</h3>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  className="rounded-lg p-1 text-text-subtle"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNumberGrid(() => setMobileSheetOpen(false))}
              <Button
                type="button"
                className="w-full"
                onClick={() => {
                  setMobileSheetOpen(false);
                  setSubmitModalOpen(true);
                }}
              >
                Kumpulkan Asesmen
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Summary & Submit Confirmation Dialog */}
      <AnimatePresence>
        {submitModalOpen && (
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
              className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated space-y-4"
            >
              <h3 className="font-heading text-lg font-bold text-text">
                Konfirmasi Pengumpulan Asesmen
              </h3>
              <p className="text-sm text-text-muted">
                Setelah dikumpulkan, jawaban terkunci dan tidak dapat diubah lagi.
              </p>
              <div className="rounded-xl border border-border bg-surface-muted/60 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>Soal terjawab</span>
                  <strong className="text-success">{answeredCount} soal</strong>
                </div>
                <div className="flex justify-between">
                  <span>Ditandai ragu-ragu</span>
                  <strong className="text-warning">{raguCount} soal</strong>
                </div>
                <div className="flex justify-between">
                  <span>Belum dijawab</span>
                  <strong className={unansweredCount > 0 ? "text-danger" : "text-text"}>
                    {unansweredCount} soal
                  </strong>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSubmitModalOpen(false)}
                  disabled={submitting}
                >
                  Periksa Kembali
                </Button>
                <Button
                  type="button"
                  isLoading={submitting}
                  onClick={() => void handleSubmitAssessment("manual")}
                >
                  Ya, Kumpulkan Sekarang
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
