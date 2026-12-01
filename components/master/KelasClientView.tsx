"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { Edit3, Plus, Search, Trash2, UserPlus, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { classFormSchema } from "@/lib/validations/phase2";
import type { ClassSubjectTeacher, ManagedClass, Role } from "@/types/database";

export function KelasClientView({ currentRole }: { currentRole: Role }) {
  const { state, updateState, loading, error, retry } = usePhase2Store();

  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingClass, setEditingClass] = React.useState<ManagedClass | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ManagedClass | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  // Form states
  const [nama, setNama] = React.useState("");
  const [tahunAjaran, setTahunAjaran] = React.useState("2025/2026");
  const [waliKelasId, setWaliKelasId] = React.useState("");
  const [memberIds, setMemberIds] = React.useState<string[]>([]);
  const [subjectTeachers, setSubjectTeachers] = React.useState<ClassSubjectTeacher[]>([]);
  const [memberSearch, setMemberSearch] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const activeClasses = React.useMemo(
    () =>
      state.classes
        .filter((c) => !c.deletedAt)
        .filter((c) => c.nama.toLowerCase().includes(search.trim().toLowerCase())),
    [state.classes, search]
  );

  const gurus = React.useMemo(
    () => state.users.filter((u) => !u.deletedAt && u.isActive && u.role === "guru"),
    [state.users]
  );
  const siswas = React.useMemo(
    () => state.users.filter((u) => !u.deletedAt && u.role === "siswa"),
    [state.users]
  );
  const activeSubjects = React.useMemo(
    () => state.subjects.filter((s) => !s.deletedAt),
    [state.subjects]
  );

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

  const openAdd = () => {
    setEditingClass(null);
    setNama("");
    setTahunAjaran("2025/2026");
    setWaliKelasId(gurus[0]?.id ?? "");
    setMemberIds([]);
    setSubjectTeachers([]);
    setMemberSearch("");
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (cls: ManagedClass) => {
    setEditingClass(cls);
    setNama(cls.nama);
    setTahunAjaran(cls.tahunAjaran);
    setWaliKelasId(cls.waliKelasId ?? "");
    setMemberIds(cls.memberIds);
    setSubjectTeachers(cls.subjectTeachers);
    setMemberSearch("");
    setErrors({});
    setModalOpen(true);
  };

  const toggleMember = (id: string) => {
    setMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const setTeacherForSubject = (subjectId: string, guruId: string) => {
    setSubjectTeachers((prev) => {
      const without = prev.filter((st) => st.subjectId !== subjectId);
      if (!guruId) return without;
      return [...without, { subjectId, guruId }];
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = classFormSchema.safeParse({
      nama,
      tahunAjaran,
      waliKelasId: waliKelasId || null,
      memberIds,
      subjectTeachers,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(errs);
      return;
    }

    if (editingClass) {
      updateState((prev) => ({
        ...prev,
        classes: prev.classes.map((c) =>
          c.id === editingClass.id
            ? {
                ...c,
                nama: parsed.data.nama,
                tahunAjaran: parsed.data.tahunAjaran,
                waliKelasId: parsed.data.waliKelasId ?? null,
                memberIds: parsed.data.memberIds,
                subjectTeachers: parsed.data.subjectTeachers,
              }
            : c
        ),
        users: prev.users.map((u) => {
          if (u.role !== "siswa") return u;
          if (parsed.data.memberIds.includes(u.id)) {
            return { ...u, kelasId: editingClass.id, kelasNama: parsed.data.nama };
          }
          if (u.kelasId === editingClass.id) {
            return { ...u, kelasId: null, kelasNama: null };
          }
          return u;
        }),
      }));
      showToast(`Kelas ${parsed.data.nama} diperbarui.`);
    } else {
      const newId = `cls-${Date.now().toString(36)}`;
      const newClass: ManagedClass = {
        id: newId,
        nama: parsed.data.nama,
        tahunAjaran: parsed.data.tahunAjaran,
        waliKelasId: parsed.data.waliKelasId ?? null,
        memberIds: parsed.data.memberIds,
        subjectTeachers: parsed.data.subjectTeachers,
        createdAt: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        classes: [newClass, ...prev.classes],
        users: prev.users.map((u) =>
          u.role === "siswa" && parsed.data.memberIds.includes(u.id)
            ? { ...u, kelasId: newId, kelasNama: parsed.data.nama }
            : u
        ),
      }));
      showToast(`Kelas baru ${parsed.data.nama} berhasil dibuat.`);
    }
    setModalOpen(false);
  };

  const handleSoftDelete = () => {
    if (!deleteTarget) return;
    const now = new Date().toISOString();
    updateState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === deleteTarget.id ? { ...c, deletedAt: now } : c
      ),
    }));
    showToast(`Kelas ${deleteTarget.nama} dihapus (soft delete).`);
    setDeleteTarget(null);
  };

  const userMap = new Map(state.users.map((u) => [u.id, u]));
  const subjectMap = new Map(activeSubjects.map((s) => [s.id, s]));

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">
            {currentRole === "admin"
              ? "Manajemen Kelas & Rombongan Belajar"
              : currentRole === "guru"
                ? "Kelas yang Diampu"
                : "Kelas Saya"}
          </h2>
          <p className="text-sm text-text-muted">
            {currentRole === "admin"
              ? "Atur rombel, tahun ajaran, anggota siswa, wali kelas, dan guru pengampu per mapel."
              : "Daftar kelas, wali kelas, dan mata pelajaran terkait."}
          </p>
        </div>

        {currentRole === "admin" && (
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Tambah Kelas
          </Button>
        )}
      </div>

      {/* Search */}
      <Card className="p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama kelas (mis. XI IPA 1)..."
            className="pl-9"
          />
        </div>
      </Card>

      {activeClasses.length === 0 ? (
        <EmptyState
          title="Belum ada data kelas"
          description="Tambahkan rombongan belajar baru untuk mulai mengatur anggota dan guru pengampu."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeClasses.map((cls) => {
            const wali = cls.waliKelasId ? userMap.get(cls.waliKelasId) : null;
            return (
              <Card key={cls.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-lg font-bold text-text">{cls.nama}</h3>
                      <Badge variant="primary">{cls.tahunAjaran}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-text-muted">
                      Wali Kelas:{" "}
                      <strong className="text-text">{wali?.nama ?? "Belum ditetapkan"}</strong>
                    </p>
                  </div>

                  {currentRole === "admin" && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(cls)}
                        className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                        title="Edit kelas"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cls)}
                        className="rounded-lg p-1.5 text-danger hover:bg-danger-soft"
                        title="Hapus kelas"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Members Summary */}
                <div className="rounded-xl bg-surface-muted/70 border border-border p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-text">
                      <Users className="h-3.5 w-3.5 text-primary" />
                      Anggota Kelas ({cls.memberIds.length} siswa)
                    </span>
                    {currentRole === "admin" && (
                      <button
                        type="button"
                        onClick={() => openEdit(cls)}
                        className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <UserPlus className="h-3 w-3" />
                        Atur Anggota
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cls.memberIds.length === 0 ? (
                      <span className="text-xs text-text-subtle">Belum ada siswa terdaftar.</span>
                    ) : (
                      cls.memberIds.slice(0, 6).map((id) => {
                        const m = userMap.get(id);
                        return (
                          <span
                            key={id}
                            className="rounded-lg bg-surface border border-border px-2 py-0.5 text-[11px] font-medium text-text"
                          >
                            {m?.nama ?? id}
                          </span>
                        );
                      })
                    )}
                    {cls.memberIds.length > 6 && (
                      <span className="text-[11px] text-text-subtle">
                        +{cls.memberIds.length - 6} lainnya
                      </span>
                    )}
                  </div>
                </div>

                {/* Subject Teachers */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-text-muted">Guru Pengampu Mapel</p>
                  {cls.subjectTeachers.length === 0 ? (
                    <p className="text-xs text-text-subtle">Belum ada guru pengampu ditetapkan.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {cls.subjectTeachers.map((st) => {
                        const sub = subjectMap.get(st.subjectId);
                        const guru = userMap.get(st.guruId);
                        if (!sub || !guru) return null;
                        return (
                          <div
                            key={st.subjectId}
                            className="rounded-lg border border-border px-2.5 py-1.5 text-xs"
                          >
                            <span className="font-semibold text-text">{sub.nama}: </span>
                            <span className="text-text-muted">{guru.nama}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Class Modal */}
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
              className="w-full max-w-2xl rounded-2xl border border-border bg-surface p-6 shadow-elevated max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-heading text-base font-bold text-text">
                  {editingClass ? `Edit Kelas ${editingClass.nama}` : "Tambah Kelas Baru"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-text-subtle hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="mt-4 overflow-y-auto space-y-5 pr-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Nama Kelas"
                    placeholder="XI IPA 1"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    error={errors.nama}
                  />
                  <Input
                    label="Tahun Ajaran"
                    placeholder="2025/2026"
                    value={tahunAjaran}
                    onChange={(e) => setTahunAjaran(e.target.value)}
                    error={errors.tahunAjaran}
                  />
                  <Select
                    label="Wali Kelas"
                    value={waliKelasId}
                    onChange={(e) => setWaliKelasId(e.target.value)}
                  >
                    <option value="">-- Pilih Wali Kelas --</option>
                    {gurus.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nama}
                      </option>
                    ))}
                  </Select>
                </div>

                {/* Multi-select Anggota Siswa */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text">
                      Anggota Siswa ({memberIds.length} dipilih)
                    </label>
                    <input
                      type="text"
                      placeholder="Filter siswa..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-border p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {siswas
                      .filter((s) =>
                        s.nama.toLowerCase().includes(memberSearch.trim().toLowerCase())
                      )
                      .map((s) => {
                        const checked = memberIds.includes(s.id);
                        return (
                          <label
                            key={s.id}
                            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                              checked ? "bg-primary-soft text-primary-soft-text font-semibold" : "hover:bg-surface-muted"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMember(s.id)}
                              className="h-3.5 w-3.5 rounded border-border text-primary"
                            />
                            <span className="truncate">{s.nama}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>

                {/* Guru Pengampu per Mapel */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-text">
                    Tetapkan Guru Pengampu per Mata Pelajaran
                  </label>
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-border divide-y divide-border">
                    {activeSubjects.map((sub) => {
                      const assigned =
                        subjectTeachers.find((st) => st.subjectId === sub.id)?.guruId ?? "";
                      return (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-text">
                            [{sub.kode}] {sub.nama}
                          </span>
                          <select
                            value={assigned}
                            onChange={(e) => setTeacherForSubject(sub.id, e.target.value)}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-text focus:border-primary focus:outline-none"
                          >
                            <option value="">-- Belum Ditentukan --</option>
                            {gurus.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.nama}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit">Simpan Kelas</Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kelas?"
        description={`Kelas "${deleteTarget?.nama ?? ""}" akan ditandai terhapus (soft delete).`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
