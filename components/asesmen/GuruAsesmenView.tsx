"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import * as React from "react";
import {
  Archive,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import type {
  AssessmentParticipantItem,
  AssessmentStatus,
  ManagedAssessment,
  Profile,
} from "@/types/database";
import { AssessmentWizardModal } from "./AssessmentWizardModal";

const STATUS_TABS: { id: "semua" | AssessmentStatus; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "draf", label: "Draf" },
  { id: "terjadwal", label: "Terjadwal" },
  { id: "berlangsung", label: "Berlangsung" },
  { id: "selesai", label: "Selesai" },
  { id: "diarsipkan", label: "Diarsipkan" },
];

const STATUS_BADGE: Record<
  AssessmentStatus,
  "neutral" | "warning" | "primary" | "success"
> = {
  draf: "neutral",
  terjadwal: "warning",
  berlangsung: "primary",
  selesai: "success",
  diarsipkan: "neutral",
};

export function GuruAsesmenView({ profile }: { profile: Profile }) {
  const { state: master } = usePhase2Store();
  const { assessments, updateAssessments, loading, error, retry } = usePhase3Store();

  const [viewMode, setViewMode] = React.useState<"daftar" | "kalender">("daftar");
  const [statusFilter, setStatusFilter] = React.useState<"semua" | AssessmentStatus>("semua");
  const [subjectFilter, setSubjectFilter] = React.useState("semua");
  const [search, setSearch] = React.useState("");

  const [wizardOpen, setWizardOpen] = React.useState(false);
  const [editingAssessment, setEditingAssessment] = React.useState<ManagedAssessment | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ManagedAssessment | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  // Calendar state
  const [calMonth, setCalMonth] = React.useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const activeSubjects = React.useMemo(
    () => master.subjects.filter((s) => !s.deletedAt),
    [master.subjects]
  );
  const activeClasses = React.useMemo(
    () => master.classes.filter((c) => !c.deletedAt),
    [master.classes]
  );
  const activeStudents = React.useMemo(
    () => master.users.filter((u) => !u.deletedAt && u.role === "siswa"),
    [master.users]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return assessments.filter((a) => {
      if (statusFilter !== "semua" && a.status !== statusFilter) return false;
      if (subjectFilter !== "semua" && a.subjectId !== subjectFilter) return false;
      if (!q) return true;
      return (
        a.judul.toLowerCase().includes(q) ||
        a.guruNama.toLowerCase().includes(q)
      );
    });
  }, [assessments, statusFilter, subjectFilter, search]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={retry} />;
  }

  const subjectMap = new Map(activeSubjects.map((s) => [s.id, s]));

  const buildParticipants = (
    targetClassIds: string[],
    targetStudentIds: string[]
  ): AssessmentParticipantItem[] => {
    const studentSet = new Set<string>(targetStudentIds);
    activeClasses
      .filter((c) => targetClassIds.includes(c.id))
      .forEach((c) => c.memberIds.forEach((id) => studentSet.add(id)));

    return [...studentSet]
      .map((id) => activeStudents.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => ({
        siswaId: s.id,
        nama: s.nama,
        kelasNama: s.kelasNama ?? "—",
        status: "belum_mulai",
        skor: null,
      }));
  };

  const handleSaveWizard = (
    payload: Omit<
      ManagedAssessment,
      "id" | "guruId" | "guruNama" | "extensions" | "participants" | "createdAt" | "updatedAt"
    >
  ) => {
    const now = new Date().toISOString();
    if (editingAssessment) {
      updateAssessments((prev) =>
        prev.map((a) =>
          a.id === editingAssessment.id
            ? { ...a, ...payload, updatedAt: now }
            : a
        )
      );
      showToast(`Asesmen "${payload.judul}" diperbarui.`);
    } else {
      const participants = buildParticipants(payload.targetClassIds, payload.targetStudentIds);
      const created: ManagedAssessment = {
        id: `asm-${Date.now().toString(36)}`,
        guruId: profile.id,
        guruNama: profile.nama,
        ...payload,
        extensions: [],
        participants,
        createdAt: now,
        updatedAt: now,
      };
      updateAssessments((prev) => [created, ...prev]);
      showToast(`Asesmen "${payload.judul}" berhasil disimpan (${payload.status}).`);
    }
    setWizardOpen(false);
    setEditingAssessment(null);
  };

  const handleDuplicate = (item: ManagedAssessment) => {
    const now = new Date().toISOString();
    const dup: ManagedAssessment = {
      ...item,
      id: `asm-dup-${Date.now().toString(36)}`,
      judul: `[Salinan] ${item.judul}`,
      status: "draf",
      guruId: profile.id,
      guruNama: profile.nama,
      extensions: [],
      participants: buildParticipants(item.targetClassIds, item.targetStudentIds),
      createdAt: now,
      updatedAt: now,
    };
    updateAssessments((prev) => [dup, ...prev]);
    showToast("Asesmen berhasil diduplikasi sebagai Draf.");
  };

  const handleArchive = (item: ManagedAssessment) => {
    updateAssessments((prev) =>
      prev.map((a) =>
        a.id === item.id
          ? {
              ...a,
              status: a.status === "diarsipkan" ? "draf" : "diarsipkan",
              updatedAt: new Date().toISOString(),
            }
          : a
      )
    );
    showToast(item.status === "diarsipkan" ? "Asesmen dipulihkan ke Draf." : "Asesmen diarsipkan.");
  };

  const handleSoftDelete = () => {
    if (!deleteTarget) return;
    const now = new Date().toISOString();
    updateAssessments((prev) =>
      prev.map((a) => (a.id === deleteTarget.id ? { ...a, deletedAt: now } : a))
    );
    showToast(`Asesmen "${deleteTarget.judul}" dihapus.`);
    setDeleteTarget(null);
  };

  // Calendar helpers
  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">
            {profile.role === "admin" ? "Semua Asesmen Sekolah" : "Manajemen Asesmen"}
          </h2>
          <p className="text-sm text-text-muted">
            Buat, jadwalkan, pantau peserta, dan kelola asesmen berbasis waktu server.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => setViewMode("daftar")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "daftar" ? "bg-surface text-text shadow-xs" : "text-text-muted"
              }`}
            >
              <List className="h-3.5 w-3.5" /> Daftar
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kalender")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "kalender" ? "bg-surface text-text shadow-xs" : "text-text-muted"
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" /> Kalender
            </button>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditingAssessment(null);
              setWizardOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Buat Asesmen
          </Button>
        </div>
      </div>

      {/* Status Tabs + Search */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active ? "text-primary-foreground" : "text-text-muted hover:bg-surface-muted"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="guru-asesmen-status-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-primary"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul asesmen atau nama guru..."
              className="pl-9"
            />
          </div>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="semua">Semua Mata Pelajaran</option>
            {activeSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Main View */}
      {viewMode === "daftar" ? (
        filtered.length === 0 ? (
          <EmptyState
            title="Belum ada asesmen"
            description="Buat asesmen pertama Anda melalui wizard 4 langkah atau ubah filter."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {filtered.map((item) => {
                const sub = subjectMap.get(item.subjectId);
                const totalSkor = item.questions.reduce((s, q) => s + q.bobot, 0);
                const submittedCount = item.participants.filter(
                  (p) => p.status === "dikumpulkan" || p.status === "dinilai"
                ).length;

                return (
                  <motion.div
                    layout
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                  >
                    <Card className="p-5 h-full flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={STATUS_BADGE[item.status]}>
                              {item.status.toUpperCase()}
                            </Badge>
                            <Badge variant="neutral">{item.jenis.toUpperCase()}</Badge>
                            {sub && <Badge variant="primary">{sub.kode}</Badge>}
                          </div>
                          <span className="font-mono text-xs text-text-muted">
                            {item.questions.length} soal · {totalSkor} poin
                          </span>
                        </div>

                        <div>
                          <Link
                            href={`/asesmen/${item.id}`}
                            className="font-heading text-base font-bold text-text hover:text-primary transition-colors"
                          >
                            {item.judul}
                          </Link>
                          <p className="mt-1 text-xs text-text-muted line-clamp-2">
                            {item.instruksi}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {item.durasiMenit} menit
                          </span>
                          <span>
                            Mulai:{" "}
                            {new Date(item.mulai).toLocaleString("id-ID", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          <span>
                            Pengumpul: <strong>{submittedCount}</strong>/{item.participants.length}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                        <Link
                          href={`/asesmen/${item.id}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Kelola &amp; Pantau Peserta
                        </Link>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(item)}
                            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
                            title="Duplikasi asesmen"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(item)}
                            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
                            title={item.status === "diarsipkan" ? "Pulihkan" : "Arsipkan"}
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="rounded-lg p-1.5 text-danger hover:bg-danger-soft"
                            title="Hapus asesmen"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )
      ) : (
        /* Calendar View */
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-text capitalize">
              {calMonth.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
            </h3>
            <div className="flex gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCalMonth(new Date(year, month - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCalMonth(new Date(year, month + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-text-muted">
            {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-20 rounded-xl bg-surface-muted/30" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dayItems = filtered.filter((a) => {
                const d = new Date(a.mulai);
                return (
                  d.getFullYear() === year &&
                  d.getMonth() === month &&
                  d.getDate() === dayNum
                );
              });
              return (
                <div
                  key={dayNum}
                  className="min-h-20 rounded-xl border border-border bg-surface p-1.5 space-y-1"
                >
                  <span className="text-[11px] font-mono font-semibold text-text-muted">
                    {dayNum}
                  </span>
                  {dayItems.map((a) => (
                    <Link
                      key={a.id}
                      href={`/asesmen/${a.id}`}
                      className="block truncate rounded-md bg-primary-soft px-1.5 py-0.5 text-[10px] font-semibold text-primary-soft-text hover:opacity-80"
                    >
                      {a.judul}
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <AssessmentWizardModal
        open={wizardOpen}
        editingAssessment={editingAssessment}
        subjects={activeSubjects}
        classes={activeClasses}
        students={activeStudents}
        questions={master.questions}
        currentUser={{ id: profile.id, nama: profile.nama }}
        onClose={() => {
          setWizardOpen(false);
          setEditingAssessment(null);
        }}
        onSave={handleSaveWizard}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Asesmen?"
        description={`Asesmen "${deleteTarget?.judul ?? ""}" akan dihapus (soft delete).`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
