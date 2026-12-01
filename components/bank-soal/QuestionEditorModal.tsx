"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import {
  Eye,
  History,
  ImagePlus,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { RichTextLatex } from "@/components/ui/RichTextLatex";
import { questionFormSchema } from "@/lib/validations/phase2";
import type {
  BankQuestionItem,
  QuestionDifficulty,
  QuestionOptionItem,
  QuestionStatus,
  QuestionType,
  SubjectItem,
  TopicItem,
} from "@/types/database";

interface QuestionEditorModalProps {
  open: boolean;
  editingQuestion: BankQuestionItem | null;
  subjects: SubjectItem[];
  topics: TopicItem[];
  currentUser: { id: string; nama: string };
  onClose: () => void;
  onSave: (
    payload: Omit<
      BankQuestionItem,
      "id" | "guruId" | "guruNama" | "versions" | "createdAt" | "updatedAt"
    >,
    catatanRevisi: string
  ) => void;
}

const DEFAULT_PG_OPTIONS: QuestionOptionItem[] = [
  { id: "opt-1", kode: "A", teks: "", isCorrect: true, urutan: 1 },
  { id: "opt-2", kode: "B", teks: "", isCorrect: false, urutan: 2 },
  { id: "opt-3", kode: "C", teks: "", isCorrect: false, urutan: 3 },
  { id: "opt-4", kode: "D", teks: "", isCorrect: false, urutan: 4 },
];

const DEFAULT_BS_OPTIONS: QuestionOptionItem[] = [
  { id: "bs-1", kode: "Benar", teks: "Benar", isCorrect: true, urutan: 1 },
  { id: "bs-2", kode: "Salah", teks: "Salah", isCorrect: false, urutan: 2 },
];

const DEFAULT_MATCH_OPTIONS: QuestionOptionItem[] = [
  { id: "m-1", kode: "1", teks: "", pasanganTeks: "", isCorrect: true, urutan: 1 },
  { id: "m-2", kode: "2", teks: "", pasanganTeks: "", isCorrect: true, urutan: 2 },
];

export function QuestionEditorModal({
  open,
  editingQuestion,
  subjects,
  topics,
  currentUser,
  onClose,
  onSave,
}: QuestionEditorModalProps) {
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.id ?? "");
  const [topikNama, setTopikNama] = React.useState("");
  const [tipe, setTipe] = React.useState<QuestionType>("pilihan_ganda");
  const [isi, setIsi] = React.useState("");
  const [mediaUrl, setMediaUrl] = React.useState<string | null>(null);
  const [opsi, setOpsi] = React.useState<QuestionOptionItem[]>(DEFAULT_PG_OPTIONS);
  const [kunci, setKunci] = React.useState("A");
  const [bobot, setBobot] = React.useState("10");
  const [pembahasan, setPembahasan] = React.useState("");
  const [tingkat, setTingkat] = React.useState<QuestionDifficulty>("sedang");
  const [estimasiMenit, setEstimasiMenit] = React.useState("3");
  const [status, setStatus] = React.useState<QuestionStatus>("aktif");
  const [isShared, setIsShared] = React.useState(false);
  const [tagsText, setTagsText] = React.useState("");
  const [catatanRevisi, setCatatanRevisi] = React.useState("Pembaruan butir soal");

  const [rightTab, setRightTab] = React.useState<"preview" | "revisi">("preview");
  const [uploadingImg, setUploadingImg] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiNotice, setAiNotice] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!open) return;
    setErrors({});
    setUploadError(null);
    setAiNotice(null);
    setRightTab("preview");

    if (editingQuestion) {
      setSubjectId(editingQuestion.subjectId);
      setTopikNama(editingQuestion.topikNama);
      setTipe(editingQuestion.tipe);
      setIsi(editingQuestion.isi);
      setMediaUrl(editingQuestion.mediaUrl ?? null);
      setOpsi(editingQuestion.opsi.length ? editingQuestion.opsi : DEFAULT_PG_OPTIONS);
      setKunci(editingQuestion.kunci);
      setBobot(String(editingQuestion.bobot));
      setPembahasan(editingQuestion.pembahasan);
      setTingkat(editingQuestion.tingkat);
      setEstimasiMenit(String(editingQuestion.estimasiMenit));
      setStatus(editingQuestion.status);
      setIsShared(editingQuestion.isShared);
      setTagsText(editingQuestion.tags.join(", "));
      setCatatanRevisi("Revisi butir soal");
    } else {
      const firstSub = subjects[0]?.id ?? "";
      const firstTopic = topics.find((t) => t.subjectId === firstSub)?.nama ?? "";
      setSubjectId(firstSub);
      setTopikNama(firstTopic);
      setTipe("pilihan_ganda");
      setIsi("");
      setMediaUrl(null);
      setOpsi(DEFAULT_PG_OPTIONS);
      setKunci("A");
      setBobot("10");
      setPembahasan("");
      setTingkat("sedang");
      setEstimasiMenit("3");
      setStatus("aktif");
      setIsShared(false);
      setTagsText("");
      setCatatanRevisi("Pembuatan awal butir soal");
    }
  }, [open, editingQuestion, subjects, topics]);

  const handleTypeChange = (nextType: QuestionType) => {
    setTipe(nextType);
    if (nextType === "pilihan_ganda" || nextType === "pilihan_ganda_kompleks") {
      setOpsi(DEFAULT_PG_OPTIONS);
      setKunci("A");
    } else if (nextType === "benar_salah") {
      setOpsi(DEFAULT_BS_OPTIONS);
      setKunci("Benar");
    } else if (nextType === "menjodohkan") {
      setOpsi(DEFAULT_MATCH_OPTIONS);
      setKunci("1-A,2-B");
    } else {
      setOpsi([]);
      setKunci("");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setUploadError("Format gambar harus PNG, JPG, atau WEBP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError("Ukuran gambar maksimal 2 MB.");
      return;
    }

    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/question-image", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error ?? "Gagal mengunggah gambar.");
      } else {
        setMediaUrl(data.url);
      }
    } catch {
      setUploadError("Gagal menghubungi server upload.");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleAiGenerate = async () => {
    const subjectNama = subjects.find((s) => s.id === subjectId)?.nama ?? "Umum";
    if (!topikNama.trim()) {
      setErrors((prev) => ({ ...prev, topikNama: "Isi topik terlebih dahulu untuk draf AI." }));
      return;
    }
    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/ai/generate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectNama,
          topik: topikNama.trim(),
          tingkat,
          tipe,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAiNotice(json.error ?? "Gagal membuat draf AI.");
        return;
      }
      const draft = json.draft;
      setIsi(draft.isi ?? "");
      if (Array.isArray(draft.opsi) && draft.opsi.length > 0) {
        setOpsi(
          draft.opsi.map((o: { kode: string; teks: string; pasanganTeks?: string | null; isCorrect?: boolean }, i: number) => ({
            id: `ai-${Date.now()}-${i}`,
            kode: o.kode,
            teks: o.teks,
            pasanganTeks: o.pasanganTeks ?? null,
            isCorrect: Boolean(o.isCorrect),
            urutan: i + 1,
          }))
        );
      }
      setKunci(draft.kunci ?? "");
      setPembahasan(draft.pembahasan ?? "");
      setStatus("draf");
      setAiNotice(
        "Draf AI berhasil dibuat dan otomatis berstatus DRAF. Silakan tinjau sebelum mengaktifkan soal."
      );
    } catch {
      setAiNotice("Terjadi kendala saat membuat draf soal AI.");
    } finally {
      setAiLoading(false);
    }
  };

  const addOption = () => {
    const nextCode =
      tipe === "menjodohkan"
        ? String(opsi.length + 1)
        : String.fromCharCode(65 + opsi.length);
    setOpsi((prev) => [
      ...prev,
      {
        id: `opt-${Date.now().toString(36)}`,
        kode: nextCode,
        teks: "",
        pasanganTeks: tipe === "menjodohkan" ? "" : null,
        isCorrect: tipe === "menjodohkan",
        urutan: prev.length + 1,
      },
    ]);
  };

  const toggleCorrectOption = (optId: string) => {
    if (tipe === "pilihan_ganda" || tipe === "benar_salah") {
      const next = opsi.map((o) => ({ ...o, isCorrect: o.id === optId }));
      setOpsi(next);
      setKunci(next.find((o) => o.isCorrect)?.kode ?? "");
    } else if (tipe === "pilihan_ganda_kompleks") {
      const next = opsi.map((o) =>
        o.id === optId ? { ...o, isCorrect: !o.isCorrect } : o
      );
      setOpsi(next);
      setKunci(
        next
          .filter((o) => o.isCorrect)
          .map((o) => o.kode)
          .join(",")
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const parsed = questionFormSchema.safeParse({
      subjectId,
      topicId: topics.find((t) => t.nama.toLowerCase() === topikNama.trim().toLowerCase())?.id ?? null,
      topikNama,
      tipe,
      isi,
      mediaUrl,
      opsi,
      kunci,
      bobot,
      pembahasan,
      tingkat,
      estimasiMenit,
      status,
      isShared,
      tags,
      catatanRevisi,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(errs);
      return;
    }

    onSave(
      {
        subjectId: parsed.data.subjectId,
        topicId: parsed.data.topicId ?? null,
        topikNama: parsed.data.topikNama,
        tipe: parsed.data.tipe,
        isi: parsed.data.isi,
        mediaUrl: parsed.data.mediaUrl ?? null,
        opsi: parsed.data.opsi,
        kunci: parsed.data.kunci,
        bobot: parsed.data.bobot,
        pembahasan: parsed.data.pembahasan,
        tingkat: parsed.data.tingkat,
        estimasiMenit: parsed.data.estimasiMenit,
        status: parsed.data.status,
        isShared: parsed.data.isShared,
        tags: parsed.data.tags,
      },
      parsed.data.catatanRevisi
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            className="w-full max-w-6xl rounded-2xl border border-border bg-surface shadow-elevated max-h-[92vh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <h3 className="font-heading text-lg font-bold text-text">
                  {editingQuestion ? "Edit Butir Soal" : "Buat Butir Soal Baru"}
                </h3>
                <p className="text-xs text-text-muted">
                  Mendukung teks, gambar, dan rumus LaTeX (<code className="font-mono">$...$</code> / <code className="font-mono">$$...$$</code>) via KaTeX.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={aiLoading}
                  onClick={handleAiGenerate}
                >
                  <Sparkles className="h-4 w-4 text-accent" />
                  Buat Draf AI (Gemini)
                </Button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-text-subtle hover:bg-surface-muted"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {aiNotice && (
              <div className="border-b border-warning/30 bg-warning-soft px-6 py-2.5 text-xs font-medium text-warning-soft-text">
                {aiNotice}
              </div>
            )}

            {/* Split Editor & Live Student Preview */}
            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border"
            >
              {/* Left: Editor Form */}
              <div className="lg:col-span-7 p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Select
                    label="Mata Pelajaran"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Topik Pembelajaran"
                    placeholder="Contoh: Limit Fungsi"
                    value={topikNama}
                    onChange={(e) => setTopikNama(e.target.value)}
                    error={errors.topikNama}
                  />
                  <Select
                    label="Tipe Soal"
                    value={tipe}
                    onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
                  >
                    <option value="pilihan_ganda">Pilihan Ganda</option>
                    <option value="pilihan_ganda_kompleks">Pilihan Ganda Kompleks</option>
                    <option value="benar_salah">Benar / Salah</option>
                    <option value="isian_singkat">Isian Singkat</option>
                    <option value="menjodohkan">Menjodohkan</option>
                    <option value="uraian">Uraian / Esai</option>
                  </Select>
                </div>

                {/* Pertanyaan + Upload Gambar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text">
                      Pertanyaan (Rich Text &amp; LaTeX)
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>{uploadingImg ? "Mengunggah..." : "Sisipkan Gambar (Maks 2MB)"}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={4}
                    value={isi}
                    onChange={(e) => setIsi(e.target.value)}
                    placeholder="Tulis soal di sini... Contoh rumus: $\lim_{x \to 2} (x^2 - 4)$"
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text focus:border-primary focus:outline-none"
                  />
                  {errors.isi && <p className="text-xs text-danger">{errors.isi}</p>}
                  {uploadError && <p className="text-xs text-danger">{uploadError}</p>}
                  {mediaUrl && (
                    <div className="flex items-center gap-3 rounded-xl border border-border p-2 bg-surface-muted/50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={mediaUrl}
                        alt="Lampiran soal"
                        className="h-16 w-24 rounded-lg object-cover border border-border"
                      />
                      <button
                        type="button"
                        onClick={() => setMediaUrl(null)}
                        className="text-xs font-semibold text-danger hover:underline"
                      >
                        Hapus Gambar
                      </button>
                    </div>
                  )}
                </div>

                {/* Opsi Dinamis */}
                {(tipe === "pilihan_ganda" ||
                  tipe === "pilihan_ganda_kompleks" ||
                  tipe === "benar_salah") && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-text">
                        Opsi Jawaban ({tipe === "pilihan_ganda_kompleks" ? "Centang multi kunci" : "Pilih 1 kunci benar"})
                      </label>
                      {tipe !== "benar_salah" && (
                        <button
                          type="button"
                          onClick={addOption}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" /> Tambah Opsi
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {opsi.map((opt) => (
                        <div key={opt.id} className="flex items-center gap-2">
                          <input
                            type={tipe === "pilihan_ganda_kompleks" ? "checkbox" : "radio"}
                            name="kunci-benar"
                            checked={opt.isCorrect}
                            onChange={() => toggleCorrectOption(opt.id)}
                            className="h-4 w-4 text-primary"
                          />
                          <span className="w-12 shrink-0 rounded-lg bg-surface-muted px-2 py-1.5 text-center font-mono text-xs font-bold text-text">
                            {opt.kode}
                          </span>
                          <input
                            type="text"
                            value={opt.teks}
                            disabled={tipe === "benar_salah"}
                            onChange={(e) =>
                              setOpsi((prev) =>
                                prev.map((o) =>
                                  o.id === opt.id ? { ...o, teks: e.target.value } : o
                                )
                              )
                            }
                            placeholder={`Teks opsi ${opt.kode}`}
                            className="flex-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                          />
                          {tipe !== "benar_salah" && opsi.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpsi((prev) => prev.filter((o) => o.id !== opt.id))
                              }
                              className="p-1.5 text-text-subtle hover:text-danger"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tipe === "menjodohkan" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-text">
                        Pasangan Pernyataan &amp; Jawaban
                      </label>
                      <button
                        type="button"
                        onClick={addOption}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" /> Tambah Pasangan
                      </button>
                    </div>
                    <div className="space-y-2">
                      {opsi.map((opt) => (
                        <div key={opt.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={opt.teks}
                            onChange={(e) =>
                              setOpsi((prev) =>
                                prev.map((o) =>
                                  o.id === opt.id ? { ...o, teks: e.target.value } : o
                                )
                              )
                            }
                            placeholder={`Premis ${opt.kode}`}
                            className="rounded-xl border border-border bg-surface px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                          />
                          <input
                            type="text"
                            value={opt.pasanganTeks ?? ""}
                            onChange={(e) =>
                              setOpsi((prev) =>
                                prev.map((o) =>
                                  o.id === opt.id ? { ...o, pasanganTeks: e.target.value } : o
                                )
                              )
                            }
                            placeholder={`Pasangan ${opt.kode}`}
                            className="rounded-xl border border-border bg-surface px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(tipe === "isian_singkat" || tipe === "uraian") && (
                  <div>
                    <label className="block text-xs font-semibold text-text mb-1">
                      {tipe === "isian_singkat"
                        ? "Kunci Jawaban Singkat"
                        : "Kunci / Rubrik Penilaian Esai"}
                    </label>
                    <textarea
                      rows={2}
                      value={kunci}
                      onChange={(e) => setKunci(e.target.value)}
                      placeholder="Masukkan kunci jawaban..."
                      className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                )}

                {/* Metadata */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Select
                    label="Kesulitan"
                    value={tingkat}
                    onChange={(e) => setTingkat(e.target.value as QuestionDifficulty)}
                  >
                    <option value="mudah">Mudah</option>
                    <option value="sedang">Sedang</option>
                    <option value="sulit">Sulit</option>
                  </Select>
                  <Input
                    label="Bobot Nilai"
                    type="number"
                    step="0.5"
                    value={bobot}
                    onChange={(e) => setBobot(e.target.value)}
                  />
                  <Input
                    label="Estimasi (Menit)"
                    type="number"
                    value={estimasiMenit}
                    onChange={(e) => setEstimasiMenit(e.target.value)}
                  />
                  <Select
                    label="Status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as QuestionStatus)}
                  >
                    <option value="aktif">Aktif</option>
                    <option value="draf">Draf</option>
                    <option value="arsip">Arsip</option>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Tag (pisahkan dengan koma)"
                    placeholder="HOTS, UTS, Limit"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                  />
                  <Input
                    label="Catatan Revisi"
                    value={catatanRevisi}
                    onChange={(e) => setCatatanRevisi(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Pembahasan Soal
                  </label>
                  <textarea
                    rows={2}
                    value={pembahasan}
                    onChange={(e) => setPembahasan(e.target.value)}
                    placeholder="Tuliskan penjelasan langkah penyelesaian..."
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-text">
                  <input
                    type="checkbox"
                    checked={isShared}
                    onChange={(e) => setIsShared(e.target.checked)}
                    className="h-4 w-4 rounded border-border text-primary"
                  />
                  Bagikan soal ini ke sesama guru di sekolah (lihat &amp; duplikasi)
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Batal
                  </Button>
                  <Button type="submit">
                    {editingQuestion ? "Simpan Perubahan" : "Simpan Soal"}
                  </Button>
                </div>
              </div>

              {/* Right: Live Student Preview & Revision History */}
              <div className="lg:col-span-5 bg-surface-muted/40 p-6 flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-border pb-3">
                  <button
                    type="button"
                    onClick={() => setRightTab("preview")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      rightTab === "preview"
                        ? "bg-primary text-primary-foreground"
                        : "text-text-muted hover:bg-surface"
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Pratinjau Siswa
                  </button>
                  {editingQuestion && (
                    <button
                      type="button"
                      onClick={() => setRightTab("revisi")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        rightTab === "revisi"
                          ? "bg-primary text-primary-foreground"
                          : "text-text-muted hover:bg-surface"
                      }`}
                    >
                      <History className="h-3.5 w-3.5" />
                      Riwayat ({editingQuestion.versions.length})
                    </button>
                  )}
                </div>

                {rightTab === "preview" ? (
                  <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="primary">{tipe.replace(/_/g, " ")}</Badge>
                        <Badge
                          variant={
                            tingkat === "mudah"
                              ? "success"
                              : tingkat === "sedang"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {tingkat}
                        </Badge>
                      </div>
                      <span className="font-mono text-text-muted">
                        Bobot {bobot} · ~{estimasiMenit} mnt
                      </span>
                    </div>

                    {mediaUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaUrl}
                        alt="Pratinjau gambar soal"
                        className="max-h-48 w-full rounded-xl object-contain border border-border bg-surface-muted"
                      />
                    )}

                    <RichTextLatex
                      content={isi || "_Teks pertanyaan akan tampil di sini..._"}
                    />

                    {(tipe === "pilihan_ganda" ||
                      tipe === "pilihan_ganda_kompleks" ||
                      tipe === "benar_salah") && (
                      <div className="space-y-2 pt-1">
                        {opsi.map((opt) => (
                          <div
                            key={opt.id}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm ${
                              opt.isCorrect
                                ? "border-success/50 bg-success-soft/30"
                                : "border-border bg-surface"
                            }`}
                          >
                            <span className="font-mono text-xs font-bold text-text-muted mt-0.5">
                              {opt.kode}.
                            </span>
                            <RichTextLatex
                              content={opt.teks || "(opsi kosong)"}
                              className="text-sm"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {tipe === "menjodohkan" && (
                      <div className="space-y-2">
                        {opsi.map((opt) => (
                          <div
                            key={opt.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-text">{opt.teks || "..."}</span>
                            <span className="text-text-subtle">→</span>
                            <span className="font-medium text-primary">
                              {opt.pasanganTeks || "..."}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {(tipe === "isian_singkat" || tipe === "uraian") && (
                      <div className="rounded-xl border border-dashed border-border-strong p-3 text-xs text-text-subtle">
                        Area jawaban {tipe === "isian_singkat" ? "isian singkat" : "esai"} siswa
                      </div>
                    )}

                    {pembahasan && (
                      <div className="rounded-xl bg-surface-muted p-3 space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-text-muted">
                          Pembahasan
                        </p>
                        <RichTextLatex content={pembahasan} className="text-xs" />
                      </div>
                    )}

                    <p className="text-[11px] text-text-subtle">
                      Penyusun: {editingQuestion?.guruNama ?? currentUser.nama}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {editingQuestion?.versions.length === 0 ? (
                      <p className="text-xs text-text-muted">Belum ada riwayat revisi.</p>
                    ) : (
                      editingQuestion?.versions.map((v) => (
                        <div
                          key={v.id}
                          className="rounded-xl border border-border bg-surface p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-semibold text-text">
                            <span>Versi #{v.versionNumber}</span>
                            <span className="text-text-subtle">{v.editedByNama}</span>
                          </div>
                          <p className="text-text-muted">{v.catatanRevisi}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
