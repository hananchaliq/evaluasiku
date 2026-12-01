"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import {
  ArrowUpDown,
  Download,
  Edit3,
  KeyRound,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { downloadCsvTemplate, parseSpreadsheetFile } from "@/lib/csv-xlsx";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { csvUserRowSchema, userFormSchema } from "@/lib/validations/phase2";
import type { ManagedUser, Role } from "@/types/database";

const PAGE_SIZE = 6;

interface CsvPreviewRow {
  rowNum: number;
  nama: string;
  email: string;
  role: string;
  kelas: string;
  valid: boolean;
  error?: string;
}

export function PenggunaClientView({ currentRole }: { currentRole: Role }) {
  const { state, updateState, loading, error, retry } = usePhase2Store();

  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<"semua" | Role>("semua");
  const [kelasFilter, setKelasFilter] = React.useState<string>("semua");
  const [sortBy, setSortBy] = React.useState<"nama" | "role" | "createdAt">("createdAt");
  const [sortAsc, setSortAsc] = React.useState(false);
  const [page, setPage] = React.useState(1);

  // Add/Edit Modal
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<ManagedUser | null>(null);
  const [formNama, setFormNama] = React.useState("");
  const [formEmail, setFormEmail] = React.useState("");
  const [formRole, setFormRole] = React.useState<Role>("siswa");
  const [formKelasId, setFormKelasId] = React.useState("");
  const [formPassword, setFormPassword] = React.useState("");
  const [formActive, setFormActive] = React.useState(true);
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});

  // CSV Import Modal
  const [csvModalOpen, setCsvModalOpen] = React.useState(false);
  const [csvRows, setCsvRows] = React.useState<CsvPreviewRow[]>([]);
  const [csvFileName, setCsvFileName] = React.useState("");

  // Confirm Dialogs
  const [deleteTarget, setDeleteTarget] = React.useState<ManagedUser | null>(null);
  const [resetTarget, setResetTarget] = React.useState<ManagedUser | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const activeClasses = React.useMemo(
    () => state.classes.filter((c) => !c.deletedAt),
    [state.classes]
  );

  const filteredUsers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users
      .filter((u) => !u.deletedAt)
      .filter((u) => {
        if (roleFilter !== "semua" && u.role !== roleFilter) return false;
        if (kelasFilter !== "semua" && u.kelasId !== kelasFilter) return false;
        if (!q) return true;
        return (
          u.nama.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.kelasNama?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        const cmp = a[sortBy].localeCompare(b[sortBy]);
        return sortAsc ? cmp : -cmp;
      });
  }, [state.users, search, roleFilter, kelasFilter, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const paginatedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  React.useEffect(() => {
    setPage(1);
  }, [search, roleFilter, kelasFilter]);

  if (currentRole !== "admin") {
    return (
      <ErrorState
        title="Akses Terbatas"
        description="Halaman Manajemen Pengguna hanya dapat diakses oleh Administrator sekolah."
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={retry} />;
  }

  const openAddModal = () => {
    setEditingUser(null);
    setFormNama("");
    setFormEmail("");
    setFormRole("siswa");
    setFormKelasId(activeClasses[0]?.id ?? "");
    setFormPassword("");
    setFormActive(true);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (u: ManagedUser) => {
    setEditingUser(u);
    setFormNama(u.nama);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormKelasId(u.kelasId ?? "");
    setFormPassword("");
    setFormActive(u.isActive);
    setFormErrors({});
    setFormOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = userFormSchema.safeParse({
      nama: formNama,
      email: formEmail,
      role: formRole,
      kelasId: formRole === "siswa" ? formKelasId || null : null,
      isActive: formActive,
      password: formPassword,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        errs[key] = issue.message;
      }
      setFormErrors(errs);
      return;
    }

    const selectedClass = activeClasses.find((c) => c.id === parsed.data.kelasId);
    if (editingUser) {
      updateState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                nama: parsed.data.nama,
                email: parsed.data.email,
                role: parsed.data.role,
                kelasId: parsed.data.kelasId ?? null,
                kelasNama: selectedClass?.nama ?? null,
                isActive: parsed.data.isActive,
              }
            : u
        ),
      }));
      showToast(`Data pengguna ${parsed.data.nama} diperbarui.`);
    } else {
      const newUser: ManagedUser = {
        id: `usr-${Date.now().toString(36)}`,
        nama: parsed.data.nama,
        email: parsed.data.email,
        role: parsed.data.role,
        kelasId: parsed.data.kelasId ?? null,
        kelasNama: selectedClass?.nama ?? null,
        isActive: parsed.data.isActive,
        createdAt: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
      }));
      showToast(`Pengguna baru ${parsed.data.nama} berhasil ditambahkan.`);
    }
    setFormOpen(false);
  };

  const handleToggleActive = (u: ManagedUser) => {
    updateState((prev) => ({
      ...prev,
      users: prev.users.map((item) =>
        item.id === u.id ? { ...item, isActive: !item.isActive } : item
      ),
    }));
    showToast(
      u.isActive ? `Akun ${u.nama} dinonaktifkan.` : `Akun ${u.nama} diaktifkan kembali.`
    );
  };

  const handleSoftDelete = () => {
    if (!deleteTarget) return;
    const now = new Date().toISOString();
    updateState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === deleteTarget.id ? { ...u, deletedAt: now, isActive: false } : u
      ),
    }));
    showToast(`Pengguna ${deleteTarget.nama} dihapus (soft delete).`);
    setDeleteTarget(null);
  };

  const handleResetPassword = () => {
    if (!resetTarget) return;
    showToast(`Tautan reset kata sandi dikirim ke ${resetTarget.email}.`);
    setResetTarget(null);
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const rawRows = await parseSpreadsheetFile(file);
    const existingEmails = new Set(
      state.users.filter((u) => !u.deletedAt).map((u) => u.email.toLowerCase())
    );

    const preview: CsvPreviewRow[] = rawRows.map((r, idx) => {
      const parsed = csvUserRowSchema.safeParse({
        nama: r.nama ?? "",
        email: r.email ?? "",
        role: (r.role ?? "").toLowerCase(),
        kelas: r.kelas ?? "",
      });

      if (!parsed.success) {
        return {
          rowNum: idx + 1,
          nama: r.nama ?? "",
          email: r.email ?? "",
          role: r.role ?? "",
          kelas: r.kelas ?? "",
          valid: false,
          error: parsed.error.issues[0]?.message ?? "Baris tidak valid",
        };
      }

      if (existingEmails.has(parsed.data.email.toLowerCase())) {
        return {
          rowNum: idx + 1,
          nama: parsed.data.nama,
          email: parsed.data.email,
          role: parsed.data.role,
          kelas: parsed.data.kelas,
          valid: false,
          error: "Email sudah terdaftar",
        };
      }

      return {
        rowNum: idx + 1,
        nama: parsed.data.nama,
        email: parsed.data.email,
        role: parsed.data.role,
        kelas: parsed.data.kelas,
        valid: true,
      };
    });

    setCsvRows(preview);
    setCsvModalOpen(true);
    e.target.value = "";
  };

  const handleConfirmCsvImport = () => {
    const validRows = csvRows.filter((r) => r.valid);
    if (validRows.length === 0) return;

    const newUsers: ManagedUser[] = validRows.map((r, idx) => {
      const matchedClass = activeClasses.find(
        (c) => c.nama.toLowerCase() === r.kelas.toLowerCase()
      );
      return {
        id: `usr-csv-${Date.now().toString(36)}-${idx}`,
        nama: r.nama,
        email: r.email,
        role: r.role as Role,
        kelasId: r.role === "siswa" ? matchedClass?.id ?? null : null,
        kelasNama: r.role === "siswa" ? matchedClass?.nama ?? (r.kelas || null) : null,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
    });

    updateState((prev) => ({
      ...prev,
      users: [...newUsers, ...prev.users],
    }));
    setCsvModalOpen(false);
    setCsvRows([]);
    showToast(`${newUsers.length} pengguna berhasil diimpor dari CSV.`);
  };

  const toggleSort = (field: "nama" | "role" | "createdAt") => {
    if (sortBy === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">Manajemen Pengguna</h2>
          <p className="text-sm text-text-muted">
            Kelola akun admin, guru, dan siswa beserta impor massal CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsvTemplate(
                "template-impor-pengguna.csv",
                ["nama", "email", "role", "kelas"],
                [
                  ["Ahmad Fauzi", "ahmad.fauzi@evaluasiku.sch.id", "siswa", "XI IPA 1"],
                  ["Dewi Lestari, S.Pd.", "dewi.lestari@evaluasiku.sch.id", "guru", ""],
                ]
              )
            }
          >
            <Download className="h-4 w-4" />
            Unduh Template CSV
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text hover:bg-surface-muted transition-colors">
            <Upload className="h-4 w-4" />
            <span>Impor CSV</span>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleCsvUpload}
              className="hidden"
            />
          </label>
          <Button size="sm" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Tambah Pengguna
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, atau kelas..."
              className="pl-9"
            />
          </div>
          <Select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as "semua" | Role)}
          >
            <option value="semua">Semua Peran</option>
            <option value="admin">Admin</option>
            <option value="guru">Guru</option>
            <option value="siswa">Siswa</option>
          </Select>
          <Select value={kelasFilter} onChange={(e) => setKelasFilter(e.target.value)}>
            <option value="semua">Semua Kelas</option>
            {activeClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nama}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Users Table */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          title="Pengguna tidak ditemukan"
          description="Ubah kata kunci pencarian atau tambahkan pengguna baru."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted text-xs font-semibold text-text-muted">
                <tr>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("nama")}
                      className="inline-flex items-center gap-1 hover:text-text"
                    >
                      Nama <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("role")}
                      className="inline-flex items-center gap-1 hover:text-text"
                    >
                      Peran <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-muted/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-text">{u.nama}</td>
                    <td className="px-4 py-3 text-xs text-text-muted">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          u.role === "admin"
                            ? "warning"
                            : u.role === "guru"
                              ? "primary"
                              : "neutral"
                        }
                      >
                        {u.role.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {u.kelasNama ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.isActive ? "success" : "danger"}>
                        {u.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="Edit pengguna"
                          className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          title={u.isActive ? "Nonaktifkan akun" : "Aktifkan akun"}
                          className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                        >
                          {u.isActive ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetTarget(u)}
                          title="Reset kata sandi"
                          className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          title="Hapus pengguna"
                          className="rounded-lg p-1.5 text-danger hover:bg-danger-soft"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-text-muted">
            <span>
              Menampilkan {paginatedUsers.length} dari {filteredUsers.length} pengguna
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </Button>
              <span className="px-2 font-semibold text-text">
                Hal {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Modal Tambah / Edit Pengguna */}
      <AnimatePresence>
        {formOpen && (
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
                  {editingUser ? "Edit Pengguna" : "Tambah Pengguna Baru"}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg p-1 text-text-subtle hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
                <Input
                  label="Nama Lengkap"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  error={formErrors.nama}
                />
                <Input
                  label="Email Sekolah"
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  error={formErrors.email}
                />
                <Select
                  label="Peran"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as Role)}
                  error={formErrors.role}
                >
                  <option value="siswa">Siswa</option>
                  <option value="guru">Guru</option>
                  <option value="admin">Admin</option>
                </Select>

                {formRole === "siswa" && (
                  <Select
                    label="Kelas / Rombel"
                    value={formKelasId}
                    onChange={(e) => setFormKelasId(e.target.value)}
                  >
                    <option value="">-- Belum Ditetapkan --</option>
                    {activeClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama} ({c.tahunAjaran})
                      </option>
                    ))}
                  </Select>
                )}

                {!editingUser && (
                  <Input
                    label="Kata Sandi Awal (Opsional)"
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    error={formErrors.password}
                  />
                )}

                <label className="flex items-center gap-2 text-xs font-medium text-text">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="h-4 w-4 rounded border-border text-primary"
                  />
                  Akun aktif dan dapat masuk
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit">Simpan Pengguna</Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Preview Impor CSV */}
      <AnimatePresence>
        {csvModalOpen && (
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
              className="w-full max-w-3xl rounded-2xl border border-border bg-surface p-6 shadow-elevated max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="font-heading text-base font-bold text-text">
                    Pratinjau Impor Massal ({csvFileName})
                  </h3>
                  <p className="text-xs text-text-muted">
                    Valid: {csvRows.filter((r) => r.valid).length} baris · Error:{" "}
                    {csvRows.filter((r) => !r.valid).length} baris
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCsvModalOpen(false)}
                  className="rounded-lg p-1 text-text-subtle hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 overflow-y-auto flex-1 border border-border rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-muted text-text-muted border-b border-border">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Nama</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">Peran</th>
                      <th className="px-3 py-2">Kelas</th>
                      <th className="px-3 py-2">Validasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {csvRows.map((row) => (
                      <tr key={row.rowNum} className={row.valid ? "" : "bg-danger-soft/40"}>
                        <td className="px-3 py-2 font-mono">{row.rowNum}</td>
                        <td className="px-3 py-2 font-medium">{row.nama || "—"}</td>
                        <td className="px-3 py-2">{row.email || "—"}</td>
                        <td className="px-3 py-2">{row.role || "—"}</td>
                        <td className="px-3 py-2">{row.kelas || "—"}</td>
                        <td className="px-3 py-2">
                          {row.valid ? (
                            <Badge variant="success">Siap Impor</Badge>
                          ) : (
                            <Badge variant="danger">{row.error}</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setCsvModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  disabled={csvRows.filter((r) => r.valid).length === 0}
                  onClick={handleConfirmCsvImport}
                >
                  Simpan {csvRows.filter((r) => r.valid).length} Baris Valid
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Soft Delete */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pengguna?"
        description={`Akun "${deleteTarget?.nama ?? ""}" akan ditandai terhapus (soft delete) dan tidak dapat masuk ke sistem.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm Reset Password */}
      <ConfirmDialog
        open={Boolean(resetTarget)}
        title="Reset Kata Sandi?"
        description={`Kirim tautan pengaturan ulang kata sandi ke ${resetTarget?.email ?? ""}?`}
        confirmLabel="Kirim Tautan"
        destructive={false}
        onConfirm={handleResetPassword}
        onCancel={() => setResetTarget(null)}
      />
    </div>
  );
}
