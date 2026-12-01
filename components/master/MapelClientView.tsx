"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { BookOpen, Edit3, Plus, Search, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { subjectFormSchema } from "@/lib/validations/phase2";
import type { Role, SubjectItem } from "@/types/database";

export function MapelClientView({ currentRole }: { currentRole: Role }) {
  const { state, updateState, loading, error, retry } = usePhase2Store();

  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingSubject, setEditingSubject] = React.useState<SubjectItem | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<SubjectItem | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const [kode, setKode] = React.useState("");
  const [nama, setNama] = React.useState("");
  const [kkm, setKkm] = React.useState("75");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const activeSubjects = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.subjects
      .filter((s) => !s.deletedAt)
      .filter(
        (s) =>
          s.nama.toLowerCase().includes(q) || s.kode.toLowerCase().includes(q)
      );
  }, [state.subjects, search]);

  if (currentRole !== "admin") {
    return (
      <ErrorState
        title="Akses Terbatas"
        description="Halaman Master Mata Pelajaran hanya dapat diakses oleh Administrator sekolah."
      />
    );
  }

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

  const openAdd = () => {
    setEditingSubject(null);
    setKode("");
    setNama("");
    setKkm("75");
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (sub: SubjectItem) => {
    setEditingSubject(sub);
    setKode(sub.kode);
    setNama(sub.nama);
    setKkm(String(sub.kkm));
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = subjectFormSchema.safeParse({ kode, nama, kkm });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(errs);
      return;
    }

    if (editingSubject) {
      updateState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === editingSubject.id
            ? { ...s, kode: parsed.data.kode, nama: parsed.data.nama, kkm: parsed.data.kkm }
            : s
        ),
      }));
      showToast(`Mata pelajaran ${parsed.data.nama} diperbarui.`);
    } else {
      const newSub: SubjectItem = {
        id: `sub-${Date.now().toString(36)}`,
        kode: parsed.data.kode,
        nama: parsed.data.nama,
        kkm: parsed.data.kkm,
        createdAt: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        subjects: [newSub, ...prev.subjects],
      }));
      showToast(`Mata pelajaran ${parsed.data.nama} berhasil ditambahkan.`);
    }
    setModalOpen(false);
  };

  const handleSoftDelete = () => {
    if (!deleteTarget) return;
    const now = new Date().toISOString();
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === deleteTarget.id ? { ...s, deletedAt: now } : s
      ),
    }));
    showToast(`Mata pelajaran ${deleteTarget.nama} dihapus (soft delete).`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">Master Mata Pelajaran</h2>
          <p className="text-sm text-text-muted">
            Kelola daftar mata pelajaran, kode mapel, dan KKM default sekolah.
          </p>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Tambah Mapel
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama mapel..."
            className="pl-9"
          />
        </div>
      </Card>

      {activeSubjects.length === 0 ? (
        <EmptyState
          title="Belum ada mata pelajaran"
          description="Tambahkan mata pelajaran baru untuk digunakan pada kelas dan bank soal."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeSubjects.map((sub) => (
            <Card key={sub.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <Badge variant="neutral">{sub.kode}</Badge>
                    <h3 className="mt-1.5 font-heading text-base font-bold text-text">
                      {sub.nama}
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(sub)}
                    className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                    title="Edit mapel"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(sub)}
                    className="rounded-lg p-1.5 text-danger hover:bg-danger-soft"
                    title="Hapus mapel"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="text-text-muted">KKM Default</span>
                <span className="font-mono font-bold text-text">{sub.kkm}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Add/Edit */}
      <AnimatePresence>
        {modalOpen && (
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
                  {editingSubject ? "Edit Mata Pelajaran" : "Tambah Mata Pelajaran"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-text-subtle hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSave} className="mt-4 space-y-4">
                <Input
                  label="Kode Mapel"
                  placeholder="Contoh: MAT"
                  value={kode}
                  onChange={(e) => setKode(e.target.value)}
                  error={errors.kode}
                />
                <Input
                  label="Nama Mata Pelajaran"
                  placeholder="Contoh: Matematika Peminatan"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  error={errors.nama}
                />
                <Input
                  label="KKM Default (0–100)"
                  type="number"
                  min={0}
                  max={100}
                  value={kkm}
                  onChange={(e) => setKkm(e.target.value)}
                  error={errors.kkm}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit">Simpan Mapel</Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Mata Pelajaran?"
        description={`Mata pelajaran "${deleteTarget?.nama ?? ""}" akan ditandai terhapus (soft delete).`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
