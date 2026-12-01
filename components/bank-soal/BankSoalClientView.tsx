"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import {
  Archive,
  Copy,
  Download,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { RichTextLatex } from "@/components/ui/RichTextLatex";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import {
  downloadCsvTemplate,
  exportRowsToXlsx,
  parseSpreadsheetFile,
} from "@/lib/csv-xlsx";
import { usePhase2Store } from "@/lib/use-phase2-store";
import type {
  BankQuestionItem,
  Profile,
  QuestionDifficulty,
  QuestionStatus,
  QuestionType,
} from "@/types/database";
import { QuestionEditorModal } from "./QuestionEditorModal";

const TIPE_LABELS: Record<QuestionType, string> = {
  pilihan_ganda: "Pilihan Ganda",
  pilihan_ganda_kompleks: "PG Kompleks",
  benar_salah: "Benar / Salah",
  isian_singkat: "Isian Singkat",
  menjodohkan: "Menjodohkan",
  uraian: "Uraian / Esai",
};

export function BankSoalClientView({ profile }: { profile: Profile }) {
  const { state, updateState, loading, error, retry } = usePhase2Store();

  const [viewMode, setViewMode] = React.useState<"kartu" | "tabel">("kartu");
  const [search, setSearch] = React.useState("");
  const [filterSubject, setFilterSubject] = React.useState("semua");
  const [filterTopic, setFilterTopic] = React.useState("semua");
  const [filterTingkat, setFilterTingkat] = React.useState<"semua" | QuestionDifficulty>("semua");
  const [filterTipe, setFilterTipe] = React.useState<"semua" | QuestionType>("semua");
  const [filterTag, setFilterTag] = React.useState("semua");
  const [filterPembuat, setFilterPembuat] = React.useState<"semua" | "saya" | "dibagikan">("semua");
  const [filterStatus, setFilterStatus] = React.useState<"semua" | QuestionStatus>("semua");

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingQuestion, setEditingQuestion] = React.useState<BankQuestionItem | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BankQuestionItem | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const activeSubjects = React.useMemo(
    () => state.subjects.filter((s) => !s.deletedAt),
    [state.subjects]
  );

  const allTopics = React.useMemo(() => {
    const set = new Set<string>();
    state.questions.filter((q) => !q.deletedAt).forEach((q) => set.add(q.topikNama));
    return [...set].sort();
  }, [state.questions]);

  const allTags = React.useMemo(() => {
    const set = new Set<string>();
    state.questions
      .filter((q) => !q.deletedAt)
      .forEach((q) => q.tags.forEach((t) => set.add(t)));
    return [...set].sort();
  }, [state.questions]);

  const visibleQuestions = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.questions
      .filter((item) => !item.deletedAt)
      .filter((item) => {
        if (profile.role === "guru" && item.guruId !== profile.id && !item.isShared) {
          return false;
        }
        if (filterSubject !== "semua" && item.subjectId !== filterSubject) return false;
        if (filterTopic !== "semua" && item.topikNama !== filterTopic) return false;
        if (filterTingkat !== "semua" && item.tingkat !== filterTingkat) return false;
        if (filterTipe !== "semua" && item.tipe !== filterTipe) return false;
        if (filterTag !== "semua" && !item.tags.includes(filterTag)) return false;
        if (filterStatus !== "semua" && item.status !== filterStatus) return false;
        if (filterPembuat === "saya" && item.guruId !== profile.id) return false;
        if (filterPembuat === "dibagikan" && !item.isShared) return false;
        if (!q) return true;
        return (
          item.isi.toLowerCase().includes(q) ||
          item.topikNama.toLowerCase().includes(q) ||
          item.guruNama.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [
    state.questions,
    profile.role,
    profile.id,
    filterSubject,
    filterTopic,
    filterTingkat,
    filterTipe,
    filterTag,
    filterStatus,
    filterPembuat,
    search,
  ]);

  if (profile.role === "siswa") {
    return (
      <ErrorState
        title="Akses Terbatas"
        description="Bank Soal hanya dapat diakses oleh Guru dan Administrator."
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-24 w-full" />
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

  const canModify = (item: BankQuestionItem) =>
    profile.role === "admin" || item.guruId === profile.id;

  const handleSaveQuestion = (
    payload: Omit<
      BankQuestionItem,
      "id" | "guruId" | "guruNama" | "versions" | "createdAt" | "updatedAt"
    >,
    catatanRevisi: string
  ) => {
    const now = new Date().toISOString();
    if (editingQuestion) {
      updateState((prev) => ({
        ...prev,
        questions: prev.questions.map((q) => {
          if (q.id !== editingQuestion.id) return q;
          const nextVer = (q.versions[0]?.versionNumber ?? q.versions.length) + 1;
          return {
            ...q,
            ...payload,
            updatedAt: now,
            versions: [
              {
                id: `ver-${Date.now().toString(36)}`,
                versionNumber: nextVer,
                editedByNama: profile.nama,
                catatanRevisi,
                createdAt: now,
                isiSnapshot: payload.isi.slice(0, 120),
              },
              ...q.versions,
            ],
          };
        }),
      }));
      showToast("Perubahan soal berhasil disimpan.");
    } else {
      const newQuestion: BankQuestionItem = {
        id: `q-${Date.now().toString(36)}`,
        guruId: profile.id,
        guruNama: profile.nama,
        ...payload,
        versions: [
          {
            id: `ver-${Date.now().toString(36)}`,
            versionNumber: 1,
            editedByNama: profile.nama,
            catatanRevisi,
            createdAt: now,
            isiSnapshot: payload.isi.slice(0, 120),
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      updateState((prev) => ({
        ...prev,
        questions: [newQuestion, ...prev.questions],
      }));
      showToast("Soal baru berhasil ditambahkan ke Bank Soal.");
    }
    setEditorOpen(false);
    setEditingQuestion(null);
  };

  const handleDuplicate = (item: BankQuestionItem) => {
    const now = new Date().toISOString();
    const copy: BankQuestionItem = {
      ...item,
      id: `q-dup-${Date.now().toString(36)}`,
      guruId: profile.id,
      guruNama: profile.nama,
      status: "draf",
      isShared: false,
      isi: `[Salinan] ${item.isi}`,
      versions: [
        {
          id: `ver-${Date.now().toString(36)}`,
          versionNumber: 1,
          editedByNama: profile.nama,
          catatanRevisi: `Duplikasi dari soal ${item.guruNama}`,
          createdAt: now,
          isiSnapshot: item.isi.slice(0, 120),
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    updateState((prev) => ({ ...prev, questions: [copy, ...prev.questions] }));
    showToast("Soal berhasil diduplikasi sebagai Draf milik Anda.");
  };

  const handleArchiveToggle = (item: BankQuestionItem) => {
    const nextStatus: QuestionStatus = item.status === "arsip" ? "aktif" : "arsip";
    updateState((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === item.id ? { ...q, status: nextStatus, updatedAt: new Date().toISOString() } : q
      ),
    }));
    showToast(nextStatus === "arsip" ? "Soal diarsipkan." : "Soal diaktifkan kembali.");
  };

  const handleSoftDelete = () => {
    if (!deleteTarget) return;
    const now = new Date().toISOString();
    updateState((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === deleteTarget.id ? { ...q, deletedAt: now } : q
      ),
    }));
    showToast("Soal berhasil dihapus (soft delete).");
    setDeleteTarget(null);
  };

  const handleImportSpreadsheet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const rows = await parseSpreadsheetFile(file);
    const now = new Date().toISOString();
    const imported: BankQuestionItem[] = [];

    rows.forEach((r, idx) => {
      const isi = r.isi || r.pertanyaan || "";
      if (!isi) return;
      const mapelName = r.mapel || "";
      const matchedSub =
        activeSubjects.find(
          (s) =>
            s.nama.toLowerCase() === mapelName.toLowerCase() ||
            s.kode.toLowerCase() === mapelName.toLowerCase()
        ) ?? activeSubjects[0];
      const rawTipe = (r.tipe || "pilihan_ganda") as QuestionType;
      const validTipes: QuestionType[] = [
        "pilihan_ganda",
        "pilihan_ganda_kompleks",
        "benar_salah",
        "isian_singkat",
        "menjodohkan",
        "uraian",
      ];
      const tipe = validTipes.includes(rawTipe) ? rawTipe : "pilihan_ganda";
      const tingkat = (["mudah", "sedang", "sulit"].includes(r.tingkat)
        ? r.tingkat
        : "sedang") as QuestionDifficulty;

      const opsiList =
        tipe === "pilihan_ganda" || tipe === "pilihan_ganda_kompleks"
          ? ["A", "B", "C", "D"]
              .map((kode, i) => ({
                id: `imp-${Date.now()}-${idx}-${kode}`,
                kode,
                teks: r[`opsi_${kode.toLowerCase()}`] || `Opsi ${kode}`,
                isCorrect: (r.kunci || "A").toUpperCase().split(",").includes(kode),
                urutan: i + 1,
              }))
          : [];

      imported.push({
        id: `q-imp-${Date.now().toString(36)}-${idx}`,
        subjectId: matchedSub?.id ?? "sub-mat",
        topikNama: r.topik || "Umum",
        guruId: profile.id,
        guruNama: profile.nama,
        tipe,
        isi,
        mediaUrl: null,
        opsi: opsiList,
        kunci: r.kunci || "A",
        bobot: Number(r.bobot) || 10,
        pembahasan: r.pembahasan || "",
        tingkat,
        estimasiMenit: Number(r.estimasi_menit) || 3,
        status: "draf",
        isShared: false,
        tags: (r.tag || "Impor").split(",").map((t) => t.trim()).filter(Boolean),
        versions: [],
        createdAt: now,
        updatedAt: now,
      });
    });

    if (imported.length > 0) {
      updateState((prev) => ({
        ...prev,
        questions: [...imported, ...prev.questions],
      }));
      showToast(`${imported.length} soal berhasil diimpor sebagai Draf.`);
    } else {
      showToast("Tidak ada baris soal valid ditemukan dalam file.");
    }
    e.target.value = "";
  };

  const handleExportXlsx = () => {
    const rows = visibleQuestions.map((q) => ({
      Mapel: subjectMap.get(q.subjectId)?.nama ?? "",
      Topik: q.topikNama,
      Tipe: TIPE_LABELS[q.tipe],
      Tingkat: q.tingkat,
      Pertanyaan: q.isi,
      Kunci: q.kunci,
      Bobot: q.bobot,
      Status: q.status,
      Pembuat: q.guruNama,
      Tag: q.tags.join(", "),
    }));
    exportRowsToXlsx("bank-soal-evaluasiku.xlsx", "BankSoal", rows);
    showToast("Bank soal berhasil diekspor ke Excel (.xlsx).");
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      {/* Header Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">Bank Soal</h2>
          <p className="text-sm text-text-muted">
            Kelola 6 tipe soal dengan rumus LaTeX, pratinjau siswa, impor/ekspor, dan berbagi antar guru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsvTemplate(
                "template-impor-soal.csv",
                ["mapel", "topik", "tipe", "tingkat", "isi", "opsi_a", "opsi_b", "opsi_c", "opsi_d", "kunci", "bobot", "pembahasan", "tag"],
                [
                  [
                    "Matematika",
                    "Limit Fungsi Aljabar",
                    "pilihan_ganda",
                    "sedang",
                    "Nilai dari $\\lim_{x \\to 3} (2x + 1)$ adalah...",
                    "5",
                    "7",
                    "6",
                    "8",
                    "B",
                    "10",
                    "Substitusi langsung x=3 menghasilkan 2(3)+1 = 7.",
                    "UTS,Limit",
                  ],
                ]
              )
            }
          >
            <Download className="h-4 w-4" />
            Template CSV
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text hover:bg-surface-muted transition-colors">
            <Upload className="h-4 w-4" />
            <span>Impor CSV/Excel</span>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleImportSpreadsheet}
              className="hidden"
            />
          </label>
          <Button variant="outline" size="sm" onClick={handleExportXlsx}>
            <Download className="h-4 w-4" />
            Ekspor Excel
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingQuestion(null);
              setEditorOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Buat Soal
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-subtle" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pertanyaan, topik, tag, atau nama guru..."
              className="pl-9"
            />
          </div>
          <div className="inline-flex rounded-xl border border-border bg-surface-muted p-1 self-start">
            <button
              type="button"
              onClick={() => setViewMode("kartu")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "kartu" ? "bg-surface text-text shadow-xs" : "text-text-muted"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Kartu
            </button>
            <button
              type="button"
              onClick={() => setViewMode("tabel")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "tabel" ? "bg-surface text-text shadow-xs" : "text-text-muted"
              }`}
            >
              <List className="h-3.5 w-3.5" /> Tabel
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          <Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
            <option value="semua">Semua Mapel</option>
            {activeSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
          </Select>
          <Select value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)}>
            <option value="semua">Semua Topik</option>
            {allTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Select
            value={filterTingkat}
            onChange={(e) => setFilterTingkat(e.target.value as "semua" | QuestionDifficulty)}
          >
            <option value="semua">Semua Tingkat</option>
            <option value="mudah">Mudah</option>
            <option value="sedang">Sedang</option>
            <option value="sulit">Sulit</option>
          </Select>
          <Select
            value={filterTipe}
            onChange={(e) => setFilterTipe(e.target.value as "semua" | QuestionType)}
          >
            <option value="semua">Semua Tipe</option>
            {Object.entries(TIPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
          <Select value={filterTag} onChange={(e) => setFilterTag(e.target.value)}>
            <option value="semua">Semua Tag</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </Select>
          <Select
            value={filterPembuat}
            onChange={(e) => setFilterPembuat(e.target.value as "semua" | "saya" | "dibagikan")}
          >
            <option value="semua">Semua Pembuat</option>
            <option value="saya">Milik Saya</option>
            <option value="dibagikan">Dibagikan Sekolah</option>
          </Select>
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as "semua" | QuestionStatus)}
          >
            <option value="semua">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="draf">Draf</option>
            <option value="arsip">Arsip</option>
          </Select>
        </div>
      </Card>

      {/* Questions List (Card or Table) */}
      {visibleQuestions.length === 0 ? (
        <EmptyState
          title="Belum ada soal yang cocok"
          description="Sesuaikan filter pencarian atau buat butir soal baru."
        />
      ) : viewMode === "kartu" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {visibleQuestions.map((item) => {
              const sub = subjectMap.get(item.subjectId);
              const editable = canModify(item);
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
                          <Badge variant="primary">{sub?.kode ?? "MAPEL"}</Badge>
                          <Badge variant="neutral">{TIPE_LABELS[item.tipe]}</Badge>
                          <Badge
                            variant={
                              item.tingkat === "mudah"
                                ? "success"
                                : item.tingkat === "sedang"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {item.tingkat}
                          </Badge>
                          {item.status !== "aktif" && (
                            <Badge variant={item.status === "draf" ? "warning" : "neutral"}>
                              {item.status.toUpperCase()}
                            </Badge>
                          )}
                          {item.isShared && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary-soft-text">
                              <Share2 className="h-3 w-3" /> Dibagikan
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs text-text-muted">
                          Bobot {item.bobot}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-text-muted">
                        Topik: <span className="text-text">{item.topikNama}</span>
                      </p>

                      {item.mediaUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.mediaUrl}
                          alt="Gambar soal"
                          className="h-32 w-full rounded-xl object-cover border border-border"
                        />
                      )}

                      <RichTextLatex content={item.isi} className="line-clamp-4" />

                      {item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] text-text-muted"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                      <span className="text-text-subtle truncate">{item.guruNama}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicate(item)}
                          title="Duplikasi soal"
                          className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        {editable && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuestion(item);
                                setEditorOpen(true);
                              }}
                              title="Edit soal"
                              className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleArchiveToggle(item)}
                              title={item.status === "arsip" ? "Aktifkan" : "Arsipkan"}
                              className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text"
                            >
                              <Archive className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus soal"
                              className="rounded-lg p-1.5 text-danger hover:bg-danger-soft"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted text-xs font-semibold text-text-muted">
                <tr>
                  <th className="px-4 py-3">Mapel &amp; Topik</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Pertanyaan</th>
                  <th className="px-4 py-3">Tingkat</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleQuestions.map((item) => {
                  const sub = subjectMap.get(item.subjectId);
                  const editable = canModify(item);
                  return (
                    <tr key={item.id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-text">{sub?.nama}</div>
                        <div className="text-text-muted">{item.topikNama}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">{TIPE_LABELS[item.tipe]}</td>
                      <td className="px-4 py-3 max-w-md">
                        <RichTextLatex content={item.isi} className="line-clamp-2 text-xs" />
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            item.tingkat === "mudah"
                              ? "success"
                              : item.tingkat === "sedang"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {item.tingkat}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={item.status === "aktif" ? "primary" : "neutral"}>
                          {item.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(item)}
                            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
                            title="Duplikasi"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          {editable && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingQuestion(item);
                                  setEditorOpen(true);
                                }}
                                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"
                                title="Edit"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                className="rounded-lg p-1.5 text-danger hover:bg-danger-soft"
                                title="Hapus"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <QuestionEditorModal
        open={editorOpen}
        editingQuestion={editingQuestion}
        subjects={activeSubjects}
        topics={state.topics}
        currentUser={{ id: profile.id, nama: profile.nama }}
        onClose={() => {
          setEditorOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveQuestion}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Butir Soal?"
        description="Soal akan ditandai terhapus (soft delete) dari Bank Soal."
        confirmLabel="Ya, Hapus"
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
