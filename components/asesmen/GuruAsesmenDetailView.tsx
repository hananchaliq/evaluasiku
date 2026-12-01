"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import * as React from "react";
import {
  ArrowLeft,
  Clock,
  Edit3,
  RefreshCw,
  TimerReset,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/StateViews";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import { usePhase4Store } from "@/lib/use-phase4-store";
import { extensionSchema } from "@/lib/validations/phase3";
import type {
  AssessmentParticipantItem,
  ManagedAssessment,
  Profile,
} from "@/types/database";
import { AssessmentWizardModal } from "./AssessmentWizardModal";

export function GuruAsesmenDetailView({
  assessmentId,
  profile,
}: {
  assessmentId: string;
  profile: Profile;
}) {
  const { state: master } = usePhase2Store();
  const { assessments, updateAssessments, loading, error, retry } = usePhase3Store();
  const { submissions } = usePhase4Store();

  const [editOpen, setEditOpen] = React.useState(false);
  const [remedialOpen, setRemedialOpen] = React.useState(false);
  const [extTarget, setExtTarget] = React.useState<AssessmentParticipantItem | null>(null);
  const [extMinutes, setExtMinutes] = React.useState("15");
  const [extReason, setExtReason] = React.useState("");
  const [extError, setExtError] = React.useState<string | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  if (profile.role === "siswa") {
    return (
      <ErrorState
        title="Akses Terbatas"
        description="Halaman detail pengelolaan asesmen hanya untuk Guru dan Administrator."
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={retry} />;
  }

  const assessment = assessments.find((a) => a.id === assessmentId);
  if (!assessment) {
    return (
      <ErrorState
        title="Asesmen tidak ditemukan"
        description="Asesmen mungkin telah dihapus atau ID tidak valid."
      />
    );
  }

  const activeSubjects = master.subjects.filter((s) => !s.deletedAt);
  const activeClasses = master.classes.filter((c) => !c.deletedAt);
  const activeStudents = master.users.filter((u) => !u.deletedAt && u.role === "siswa");
  const subject = activeSubjects.find((s) => s.id === assessment.subjectId);

  const hasSubmissions = assessment.participants.some(
    (p) => p.status === "dikumpulkan" || p.status === "dinilai"
  );

  const remedialCandidates = assessment.participants
    .filter((p) => p.skor !== null && p.skor !== undefined && p.skor < assessment.settings.kkm)
    .map((p) => p.siswaId);

  const handleSaveEdit = (
    payload: Omit<
      ManagedAssessment,
      "id" | "guruId" | "guruNama" | "extensions" | "participants" | "createdAt" | "updatedAt"
    >
  ) => {
    updateAssessments((prev) =>
      prev.map((a) =>
        a.id === assessment.id
          ? { ...a, ...payload, updatedAt: new Date().toISOString() }
          : a
      )
    );
    setEditOpen(false);
    showToast("Perubahan asesmen berhasil disimpan.");
  };

  const handleSaveRemedial = (
    payload: Omit<
      ManagedAssessment,
      "id" | "guruId" | "guruNama" | "extensions" | "participants" | "createdAt" | "updatedAt"
    >
  ) => {
    const now = new Date().toISOString();
    const participants: AssessmentParticipantItem[] = payload.targetStudentIds
      .map((id) => activeStudents.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => ({
        siswaId: s.id,
        nama: s.nama,
        kelasNama: s.kelasNama ?? "—",
        status: "belum_mulai",
        skor: null,
      }));

    const remedial: ManagedAssessment = {
      id: `asm-rem-${Date.now().toString(36)}`,
      guruId: profile.id,
      guruNama: profile.nama,
      ...payload,
      extensions: [],
      participants,
      createdAt: now,
      updatedAt: now,
    };

    updateAssessments((prev) => [remedial, ...prev]);
    setRemedialOpen(false);
    showToast(`Asesmen remedial "${remedial.judul}" berhasil dibuat.`);
  };

  const handleGrantExtension = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extTarget) return;
    const parsed = extensionSchema.safeParse({
      siswaId: extTarget.siswaId,
      extraMinutes: extMinutes,
      reason: extReason,
    });
    if (!parsed.success) {
      setExtError(parsed.error.issues[0]?.message ?? "Input tidak valid");
      return;
    }

    const baseEnd = new Date(assessment.selesai).getTime();
    const extendedUntil = new Date(
      Math.max(baseEnd, Date.now()) + parsed.data.extraMinutes * 60 * 1000
    ).toISOString();

    updateAssessments((prev) =>
      prev.map((a) => {
        if (a.id !== assessment.id) return a;
        const filtered = a.extensions.filter((ex) => ex.siswaId !== extTarget.siswaId);
        return {
          ...a,
          extensions: [
            ...filtered,
            {
              id: `ext-${Date.now().toString(36)}`,
              siswaId: extTarget.siswaId,
              extraMinutes: parsed.data.extraMinutes,
              extendedUntil,
              reason: parsed.data.reason,
              grantedByNama: profile.nama,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      })
    );

    showToast(
      `Perpanjangan waktu +${parsed.data.extraMinutes} menit diberikan untuk ${extTarget.nama}.`
    );
    setExtTarget(null);
    setExtReason("");
    setExtError(null);
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/asesmen"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Daftar Asesmen
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setRemedialOpen(true)}>
            <RefreshCw className="h-4 w-4" />
            Buat Remedial
          </Button>
          <Button size="sm" onClick={() => setEditOpen(true)}>
            <Edit3 className="h-4 w-4" />
            {hasSubmissions ? "Edit (Sebagian Terkunci)" : "Edit Asesmen"}
          </Button>
        </div>
      </div>

      {/* Ringkasan Asesmen */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{assessment.status.toUpperCase()}</Badge>
              <Badge variant="neutral">{assessment.jenis.toUpperCase()}</Badge>
              {subject && <Badge variant="success">{subject.nama}</Badge>}
            </div>
            <h2 className="font-heading text-xl font-bold text-text">{assessment.judul}</h2>
            <p className="text-sm text-text-muted">{assessment.instruksi}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border text-xs">
          <div>
            <span className="text-text-subtle">Durasi &amp; KKM</span>
            <p className="mt-0.5 font-semibold text-text">
              {assessment.durasiMenit} menit · KKM {assessment.settings.kkm}
            </p>
          </div>
          <div>
            <span className="text-text-subtle">Jumlah Soal</span>
            <p className="mt-0.5 font-semibold text-text">
              {assessment.questions.length} butir
            </p>
          </div>
          <div>
            <span className="text-text-subtle">Pengawasan</span>
            <p className="mt-0.5 font-semibold text-text capitalize">
              {assessment.settings.proctoringMode}
            </p>
          </div>
          <div>
            <span className="text-text-subtle">Batas Selesai</span>
            <p className="mt-0.5 font-semibold text-text">
              {new Date(assessment.selesai).toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>
      </Card>

      {/* Daftar Peserta & Perpanjangan Waktu */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <h3 className="font-heading text-sm font-bold text-text">
              Daftar Peserta ({assessment.participants.length} siswa)
            </h3>
          </div>
          {hasSubmissions && (
            <span className="text-[11px] font-medium text-warning-soft-text bg-warning-soft px-2.5 py-1 rounded-full">
              Sudah ada pengumpul — soal terkunci
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted border-b border-border text-xs font-semibold text-text-muted">
              <tr>
                <th className="px-4 py-3">Nama Siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Skor</th>
                <th className="px-4 py-3">Perpanjangan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {assessment.participants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-text-muted">
                    Belum ada peserta terdaftar pada asesmen ini.
                  </td>
                </tr>
              ) : (
                assessment.participants.map((p) => {
                  const ext = assessment.extensions.find((e) => e.siswaId === p.siswaId);
                  return (
                    <tr key={p.siswaId} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3 font-semibold text-text">{p.nama}</td>
                      <td className="px-4 py-3 text-xs text-text-muted">{p.kelasNama}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            p.status === "dinilai" || p.status === "dikumpulkan"
                              ? "success"
                              : p.status === "proses"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {p.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-text">
                        {p.skor ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {ext ? (
                          <span className="inline-flex items-center gap-1 text-primary font-semibold">
                            <Clock className="h-3.5 w-3.5" />+{ext.extraMinutes} mnt
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setExtTarget(p);
                            setExtMinutes("15");
                            setExtReason("");
                            setExtError(null);
                          }}
                        >
                          <TimerReset className="h-3.5 w-3.5" />
                          Perpanjang Waktu
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Log Peristiwa Integritas Sesi Siswa */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-bold text-text">
            Log Peristiwa &amp; Integritas Sesi Siswa
          </h3>
          <span className="text-xs text-text-muted">
            Catatan informatif untuk ditinjau guru (bukan hukuman otomatis)
          </span>
        </div>
        {(() => {
          const allEvents = submissions
            .filter((s) => s.assessmentId === assessment.id)
            .flatMap((s) =>
              s.events.map((ev) => ({ ...ev, siswaNama: s.siswaNama }))
            )
            .sort((a, b) => b.waktu.localeCompare(a.waktu));

          if (allEvents.length === 0) {
            return (
              <p className="text-xs text-text-muted py-3">
                Belum ada peristiwa sesi tercatat pada asesmen ini.
              </p>
            );
          }

          return (
            <div className="divide-y divide-border max-h-60 overflow-y-auto">
              {allEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        ev.jenis === "pindah_tab" || ev.jenis === "keluar_layar_penuh"
                          ? "warning"
                          : ev.jenis === "kumpulkan" || ev.jenis === "mulai"
                            ? "success"
                            : "neutral"
                      }
                    >
                      {ev.jenis.replace(/_/g, " ")}
                    </Badge>
                    <span className="font-semibold text-text">{ev.siswaNama}</span>
                    {ev.detail && <span className="text-text-muted">· {ev.detail}</span>}
                  </div>
                  <span className="font-mono text-text-subtle">
                    {new Date(ev.waktu).toLocaleTimeString("id-ID")}
                  </span>
                </div>
              ))}
            </div>
          );
        })()}
      </Card>

      {/* Modal Perpanjang Waktu */}
      <AnimatePresence>
        {extTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-heading text-base font-bold text-text">
                  Perpanjang Waktu — {extTarget.nama}
                </h3>
                <button
                  type="button"
                  onClick={() => setExtTarget(null)}
                  className="rounded-lg p-1 text-text-subtle hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleGrantExtension} className="mt-4 space-y-4">
                <Input
                  label="Tambahan Waktu (Menit)"
                  type="number"
                  min={5}
                  max={180}
                  value={extMinutes}
                  onChange={(e) => setExtMinutes(e.target.value)}
                />
                <Input
                  label="Alasan Perpanjangan"
                  placeholder="Contoh: Gangguan koneksi internet siswa"
                  value={extReason}
                  onChange={(e) => setExtReason(e.target.value)}
                  error={extError ?? undefined}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setExtTarget(null)}>
                    Batal
                  </Button>
                  <Button type="submit">Berikan Perpanjangan</Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Wizard (Partial Lock if submissions exist) */}
      <AssessmentWizardModal
        open={editOpen}
        editingAssessment={assessment}
        partialLock={hasSubmissions}
        subjects={activeSubjects}
        classes={activeClasses}
        students={activeStudents}
        questions={master.questions}
        currentUser={{ id: profile.id, nama: profile.nama }}
        onClose={() => setEditOpen(false)}
        onSave={handleSaveEdit}
      />

      {/* Remedial Wizard */}
      <AssessmentWizardModal
        open={remedialOpen}
        editingAssessment={null}
        remedialPreset={{
          parentAssessment: assessment,
          studentIds:
            remedialCandidates.length > 0
              ? remedialCandidates
              : assessment.participants.map((p) => p.siswaId),
        }}
        subjects={activeSubjects}
        classes={activeClasses}
        students={activeStudents}
        questions={master.questions}
        currentUser={{ id: profile.id, nama: profile.nama }}
        onClose={() => setRemedialOpen(false)}
        onSave={handleSaveRemedial}
      />
    </div>
  );
}
