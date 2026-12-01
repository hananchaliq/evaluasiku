"use client";

import { AnimatePresence, Reorder, motion } from "motion/react";
import * as React from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  GripVertical,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { RichTextLatex } from "@/components/ui/RichTextLatex";
import {
  assessmentStep1Schema,
  assessmentStep2Schema,
  assessmentStep3Schema,
} from "@/lib/validations/phase3";
import type {
  AssessmentKind,
  AssessmentQuestionRef,
  AssessmentSettings,
  AssessmentStatus,
  BankQuestionItem,
  ManagedAssessment,
  ManagedClass,
  ManagedUser,
  ProctoringMode,
  ShowResultMode,
  SubjectItem,
} from "@/types/database";

const DRAFT_KEY = "evaluasiku_assessment_wizard_draft_v1";

interface AssessmentWizardModalProps {
  open: boolean;
  editingAssessment: ManagedAssessment | null;
  partialLock?: boolean;
  remedialPreset?: {
    parentAssessment: ManagedAssessment;
    studentIds: string[];
  } | null;
  subjects: SubjectItem[];
  classes: ManagedClass[];
  students: ManagedUser[];
  questions: BankQuestionItem[];
  currentUser: { id: string; nama: string };
  onClose: () => void;
  onSave: (
    payload: Omit<
      ManagedAssessment,
      "id" | "guruId" | "guruNama" | "extensions" | "participants" | "createdAt" | "updatedAt"
    >
  ) => void;
}

const STEPS = [
  { num: 1, label: "Info Dasar" },
  { num: 2, label: "Pilih Soal" },
  { num: 3, label: "Pengaturan" },
  { num: 4, label: "Tinjau & Terbitkan" },
];

function toLocalDateTimeInput(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AssessmentWizardModal({
  open,
  editingAssessment,
  partialLock = false,
  remedialPreset = null,
  subjects,
  classes,
  students,
  questions,
  currentUser,
  onClose,
  onSave,
}: AssessmentWizardModalProps) {
  const [step, setStep] = React.useState(1);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [autoSavedAt, setAutoSavedAt] = React.useState<string | null>(null);

  // Step 1
  const [judul, setJudul] = React.useState("");
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.id ?? "");
  const [jenis, setJenis] = React.useState<AssessmentKind>("uh");
  const [targetClassIds, setTargetClassIds] = React.useState<string[]>([]);
  const [targetStudentIds, setTargetStudentIds] = React.useState<string[]>([]);
  const [instruksi, setInstruksi] = React.useState(
    "Kerjakan dengan jujur dan teliti. Periksa kembali jawaban sebelum mengumpulkan."
  );

  // Step 2
  const [selectedItems, setSelectedItems] = React.useState<AssessmentQuestionRef[]>([]);
  const [bankFilterSubject, setBankFilterSubject] = React.useState("semua");
  const [bankFilterTingkat, setBankFilterTingkat] = React.useState("semua");
  const [autoTopic, setAutoTopic] = React.useState("semua");
  const [autoMudah, setAutoMudah] = React.useState("2");
  const [autoSedang, setAutoSedang] = React.useState("2");
  const [autoSulit, setAutoSulit] = React.useState("1");

  // Step 3
  const [mulai, setMulai] = React.useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 3600_000).toISOString())
  );
  const [selesai, setSelesai] = React.useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 3 * 3600_000).toISOString())
  );
  const [durasiMenit, setDurasiMenit] = React.useState("45");
  const [settings, setSettings] = React.useState<AssessmentSettings>({
    maxAttempts: 1,
    shuffleQuestions: true,
    shuffleOptions: true,
    kkm: 75,
    showResultMode: "langsung",
    showExplanation: true,
    accessToken: "",
    proctoringMode: "standar",
  });

  // Step 4 preview
  const [showStudentPreview, setShowStudentPreview] = React.useState(false);

  // Initialize form
  React.useEffect(() => {
    if (!open) return;
    setStep(1);
    setErrors({});
    setShowStudentPreview(false);

    if (editingAssessment) {
      setJudul(editingAssessment.judul);
      setSubjectId(editingAssessment.subjectId);
      setJenis(editingAssessment.jenis);
      setTargetClassIds(editingAssessment.targetClassIds);
      setTargetStudentIds(editingAssessment.targetStudentIds);
      setInstruksi(editingAssessment.instruksi);
      setSelectedItems(editingAssessment.questions);
      setMulai(toLocalDateTimeInput(editingAssessment.mulai));
      setSelesai(toLocalDateTimeInput(editingAssessment.selesai));
      setDurasiMenit(String(editingAssessment.durasiMenit));
      setSettings(editingAssessment.settings);
      return;
    }

    if (remedialPreset) {
      const p = remedialPreset.parentAssessment;
      setJudul(`Remedial: ${p.judul}`);
      setSubjectId(p.subjectId);
      setJenis("remedial");
      setTargetClassIds([]);
      setTargetStudentIds(remedialPreset.studentIds);
      setInstruksi(`Asesmen remedial untuk ${p.judul}. Kerjakan dengan cermat.`);
      setSelectedItems(p.questions);
      setMulai(toLocalDateTimeInput(new Date(Date.now() + 3600_000).toISOString()));
      setSelesai(toLocalDateTimeInput(new Date(Date.now() + 4 * 3600_000).toISOString()));
      setDurasiMenit(String(p.durasiMenit));
      setSettings(p.settings);
      return;
    }

    // Try restore auto-saved draft for new assessment
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        setJudul(draft.judul ?? "");
        setSubjectId(draft.subjectId ?? subjects[0]?.id ?? "");
        setJenis(draft.jenis ?? "uh");
        setTargetClassIds(draft.targetClassIds ?? []);
        setTargetStudentIds(draft.targetStudentIds ?? []);
        setInstruksi(draft.instruksi ?? "");
        setSelectedItems(draft.selectedItems ?? []);
        if (draft.mulai) setMulai(draft.mulai);
        if (draft.selesai) setSelesai(draft.selesai);
        if (draft.durasiMenit) setDurasiMenit(draft.durasiMenit);
        if (draft.settings) setSettings(draft.settings);
        return;
      }
    } catch {
      // Ignore
    }

    setJudul("");
    setSubjectId(subjects[0]?.id ?? "");
    setJenis("uh");
    setTargetClassIds(classes[0] ? [classes[0].id] : []);
    setTargetStudentIds([]);
    setSelectedItems([]);
  }, [open, editingAssessment, remedialPreset, subjects, classes]);

  // Auto-save draft when creating new assessment
  React.useEffect(() => {
    if (!open || editingAssessment || remedialPreset) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            judul,
            subjectId,
            jenis,
            targetClassIds,
            targetStudentIds,
            instruksi,
            selectedItems,
            mulai,
            selesai,
            durasiMenit,
            settings,
          })
        );
        setAutoSavedAt(
          new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        );
      } catch {
        // Ignore
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    open,
    editingAssessment,
    remedialPreset,
    judul,
    subjectId,
    jenis,
    targetClassIds,
    targetStudentIds,
    instruksi,
    selectedItems,
    mulai,
    selesai,
    durasiMenit,
    settings,
  ]);

  const questionMap = React.useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const totalSkor = React.useMemo(
    () => selectedItems.reduce((sum, item) => sum + Number(item.bobot || 0), 0),
    [selectedItems]
  );

  const availableTopics = React.useMemo(() => {
    const set = new Set<string>();
    questions
      .filter((q) => !q.deletedAt && q.status !== "arsip")
      .forEach((q) => set.add(q.topikNama));
    return [...set];
  }, [questions]);

  const filteredBank = React.useMemo(() => {
    return questions
      .filter((q) => !q.deletedAt && q.status !== "arsip")
      .filter((q) => {
        if (bankFilterSubject !== "semua" && q.subjectId !== bankFilterSubject) return false;
        if (bankFilterTingkat !== "semua" && q.tingkat !== bankFilterTingkat) return false;
        return true;
      });
  }, [questions, bankFilterSubject, bankFilterTingkat]);

  const handleAutoCompose = () => {
    const pool = questions.filter(
      (q) =>
        !q.deletedAt &&
        q.status !== "arsip" &&
        (autoTopic === "semua" || q.topikNama === autoTopic)
    );
    const pick = (tingkat: string, count: number) =>
      pool.filter((q) => q.tingkat === tingkat).slice(0, Math.max(0, count));

    const picked = [
      ...pick("mudah", Number(autoMudah)),
      ...pick("sedang", Number(autoSedang)),
      ...pick("sulit", Number(autoSulit)),
    ];

    if (picked.length === 0) {
      setErrors({ items: "Tidak ada soal yang cocok di Bank Soal untuk komposisi tersebut." });
      return;
    }

    setErrors({});
    setSelectedItems(
      picked.map((q, idx) => ({
        questionId: q.id,
        urutan: idx + 1,
        bobot: q.bobot,
      }))
    );
  };

  const toggleQuestion = (q: BankQuestionItem) => {
    if (partialLock) return;
    setSelectedItems((prev) => {
      const exists = prev.some((item) => item.questionId === q.id);
      if (exists) {
        return prev
          .filter((item) => item.questionId !== q.id)
          .map((item, i) => ({ ...item, urutan: i + 1 }));
      }
      return [...prev, { questionId: q.id, urutan: prev.length + 1, bobot: q.bobot }];
    });
  };

  const handleReorder = (newOrder: AssessmentQuestionRef[]) => {
    if (partialLock) return;
    setSelectedItems(newOrder.map((item, idx) => ({ ...item, urutan: idx + 1 })));
  };

  const validateCurrentStep = (): boolean => {
    setErrors({});
    if (step === 1) {
      const res = assessmentStep1Schema.safeParse({
        judul,
        subjectId,
        jenis,
        targetClassIds,
        targetStudentIds,
        instruksi,
      });
      if (!res.success) {
        const errs: Record<string, string> = {};
        res.error.issues.forEach((i) => {
          errs[String(i.path[0] ?? "form")] = i.message;
        });
        setErrors(errs);
        return false;
      }
      if (targetClassIds.length === 0 && targetStudentIds.length === 0) {
        setErrors({ target: "Pilih minimal 1 kelas atau siswa target." });
        return false;
      }
    } else if (step === 2) {
      const res = assessmentStep2Schema.safeParse({ items: selectedItems });
      if (!res.success) {
        setErrors({ items: res.error.issues[0]?.message ?? "Pilih minimal 1 soal" });
        return false;
      }
    } else if (step === 3) {
      const res = assessmentStep3Schema.safeParse({
        mulai,
        selesai,
        durasiMenit,
        ...settings,
      });
      if (!res.success) {
        const errs: Record<string, string> = {};
        res.error.issues.forEach((i) => {
          errs[String(i.path[0] ?? "form")] = i.message;
        });
        setErrors(errs);
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((s) => Math.min(4, s + 1));
    }
  };

  const handlePublishAction = (targetStatus: AssessmentStatus) => {
    const startIso =
      targetStatus === "berlangsung"
        ? new Date().toISOString()
        : new Date(mulai).toISOString();
    const endIso = new Date(selesai).toISOString();

    if (!editingAssessment && !remedialPreset) {
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }
    }

    onSave({
      judul: judul.trim(),
      subjectId,
      jenis,
      status: targetStatus,
      instruksi: instruksi.trim(),
      targetClassIds,
      targetStudentIds,
      isRemedial: jenis === "remedial" || Boolean(remedialPreset),
      parentAssessmentId: remedialPreset?.parentAssessment.id ?? editingAssessment?.parentAssessmentId ?? null,
      questions: selectedItems.map((q, idx) => ({ ...q, urutan: idx + 1 })),
      mulai: startIso,
      selesai: endIso,
      durasiMenit: Number(durasiMenit),
      settings,
    });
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
            className="w-full max-w-5xl rounded-2xl border border-border bg-surface shadow-elevated max-h-[92vh] flex flex-col overflow-hidden"
          >
            {/* Wizard Header + Stepper */}
            <div className="border-b border-border px-6 py-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading text-lg font-bold text-text">
                    {editingAssessment
                      ? `Edit Asesmen${partialLock ? " (Terkunci Sebagian)" : ""}`
                      : remedialPreset
                        ? "Buat Asesmen Remedial"
                        : "Wizard Pembuatan Asesmen"}
                  </h3>
                  {autoSavedAt && !editingAssessment && (
                    <p className="text-[11px] text-success font-medium">
                      Draf tersimpan otomatis pukul {autoSavedAt}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-text-subtle hover:bg-surface-muted"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 4-Step Indicator */}
              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((s) => {
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => s.num < step && setStep(s.num)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        active
                          ? "border-primary bg-primary-soft text-primary-soft-text"
                          : done
                            ? "border-success/40 bg-success-soft/40 text-success-soft-text"
                            : "border-border bg-surface-muted/50 text-text-subtle"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          active
                            ? "bg-primary text-white"
                            : done
                              ? "bg-success text-white"
                              : "bg-border text-text-muted"
                        }`}
                      >
                        {done ? <Check className="h-3 w-3" /> : s.num}
                      </span>
                      <span className="truncate hidden sm:inline">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wizard Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <Input
                      label="Judul Asesmen"
                      placeholder="Contoh: Ulangan Harian 1 — Limit Fungsi Aljabar"
                      value={judul}
                      onChange={(e) => setJudul(e.target.value)}
                      error={errors.judul}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Select
                        label="Mata Pelajaran"
                        value={subjectId}
                        onChange={(e) => setSubjectId(e.target.value)}
                      >
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            [{s.kode}] {s.nama}
                          </option>
                        ))}
                      </Select>
                      <Select
                        label="Jenis Asesmen"
                        value={jenis}
                        onChange={(e) => setJenis(e.target.value as AssessmentKind)}
                      >
                        <option value="kuis">Kuis</option>
                        <option value="tugas">Tugas</option>
                        <option value="uh">Ulangan Harian (UH)</option>
                        <option value="uts">Ujian Tengah Semester (UTS)</option>
                        <option value="uas">Ujian Akhir Semester (UAS)</option>
                        <option value="remedial">Remedial</option>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-text">
                        Kelas Target ({targetClassIds.length} dipilih)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {classes.map((c) => {
                          const checked = targetClassIds.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() =>
                                setTargetClassIds((prev) =>
                                  checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                                )
                              }
                              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                checked
                                  ? "border-primary bg-primary-soft text-primary-soft-text"
                                  : "border-border bg-surface text-text-muted hover:bg-surface-muted"
                              }`}
                            >
                              {c.nama} ({c.tahunAjaran})
                            </button>
                          );
                        })}
                      </div>
                      {errors.target && <p className="text-xs text-danger">{errors.target}</p>}
                    </div>

                    {jenis === "remedial" && (
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-text">
                          Siswa Target Remedial ({targetStudentIds.length} dipilih)
                        </label>
                        <div className="max-h-32 overflow-y-auto rounded-xl border border-border p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {students.map((st) => {
                            const checked = targetStudentIds.includes(st.id);
                            return (
                              <label
                                key={st.id}
                                className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs cursor-pointer hover:bg-surface-muted"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setTargetStudentIds((prev) =>
                                      checked ? prev.filter((id) => id !== st.id) : [...prev, st.id]
                                    )
                                  }
                                  className="h-3.5 w-3.5 rounded text-primary"
                                />
                                <span>{st.nama}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-text mb-1">
                        Instruksi Pengerjaan
                      </label>
                      <textarea
                        rows={3}
                        value={instruksi}
                        onChange={(e) => setInstruksi(e.target.value)}
                        className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                      />
                      {errors.instruksi && (
                        <p className="mt-1 text-xs text-danger">{errors.instruksi}</p>
                      )}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-5"
                  >
                    {partialLock && (
                      <div className="rounded-xl border border-warning/40 bg-warning-soft px-4 py-2.5 text-xs font-medium text-warning-soft-text">
                        Asesmen ini sudah memiliki pengumpul, sehingga komposisi dan urutan soal dikunci.
                      </div>
                    )}

                    {/* Auto Compose Box */}
                    {!partialLock && (
                      <div className="rounded-xl border border-border bg-surface-muted/60 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text">
                            <Wand2 className="h-4 w-4 text-primary" />
                            Susun Otomatis dari Komposisi Bank Soal
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
                          <Select
                            label="Topik"
                            value={autoTopic}
                            onChange={(e) => setAutoTopic(e.target.value)}
                          >
                            <option value="semua">Semua Topik</option>
                            {availableTopics.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </Select>
                          <Input
                            label="Mudah"
                            type="number"
                            min={0}
                            value={autoMudah}
                            onChange={(e) => setAutoMudah(e.target.value)}
                          />
                          <Input
                            label="Sedang"
                            type="number"
                            min={0}
                            value={autoSedang}
                            onChange={(e) => setAutoSedang(e.target.value)}
                          />
                          <Input
                            label="Sulit"
                            type="number"
                            min={0}
                            value={autoSulit}
                            onChange={(e) => setAutoSulit(e.target.value)}
                          />
                          <Button type="button" variant="secondary" onClick={handleAutoCompose}>
                            <Sparkles className="h-3.5 w-3.5" />
                            Susun
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Left: Bank Soal Picker */}
                      <div className="lg:col-span-6 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-text">
                            Pilih dari Bank Soal ({filteredBank.length})
                          </h4>
                          <div className="flex gap-2">
                            <select
                              value={bankFilterSubject}
                              onChange={(e) => setBankFilterSubject(e.target.value)}
                              className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                            >
                              <option value="semua">Semua Mapel</option>
                              {subjects.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.kode}
                                </option>
                              ))}
                            </select>
                            <select
                              value={bankFilterTingkat}
                              onChange={(e) => setBankFilterTingkat(e.target.value)}
                              className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                            >
                              <option value="semua">Semua Tingkat</option>
                              <option value="mudah">Mudah</option>
                              <option value="sedang">Sedang</option>
                              <option value="sulit">Sulit</option>
                            </select>
                          </div>
                        </div>

                        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                          {filteredBank.map((q) => {
                            const selected = selectedItems.some((i) => i.questionId === q.id);
                            return (
                              <div
                                key={q.id}
                                className={`rounded-xl border p-3 text-xs space-y-1.5 transition-colors ${
                                  selected
                                    ? "border-primary bg-primary-soft/40"
                                    : "border-border bg-surface"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <Badge variant="neutral">{q.topikNama}</Badge>
                                    <Badge
                                      variant={
                                        q.tingkat === "mudah"
                                          ? "success"
                                          : q.tingkat === "sedang"
                                            ? "warning"
                                            : "danger"
                                      }
                                    >
                                      {q.tingkat}
                                    </Badge>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={partialLock}
                                    onClick={() => toggleQuestion(q)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                                      selected
                                        ? "bg-primary text-white"
                                        : "bg-surface-muted text-text hover:bg-border"
                                    }`}
                                  >
                                    {selected ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                                    {selected ? "Terpilih" : "Tambah"}
                                  </button>
                                </div>
                                <RichTextLatex content={q.isi} className="text-xs line-clamp-2" />
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right: Drag-and-Drop Reorder Basket */}
                      <div className="lg:col-span-6 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-text">
                            Urutan Soal Terpilih ({selectedItems.length} soal)
                          </h4>
                          <span className="rounded-lg bg-primary-soft px-2.5 py-1 font-mono text-xs font-bold text-primary-soft-text">
                            Total Skor: {totalSkor}
                          </span>
                        </div>
                        {errors.items && <p className="text-xs text-danger">{errors.items}</p>}

                        {selectedItems.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-text-subtle">
                            Belum ada soal dipilih. Klik &ldquo;Tambah&rdquo; atau gunakan &ldquo;Susun Otomatis&rdquo;.
                          </div>
                        ) : (
                          <Reorder.Group
                            axis="y"
                            values={selectedItems}
                            onReorder={handleReorder}
                            className="max-h-72 overflow-y-auto space-y-2 pr-1"
                          >
                            {selectedItems.map((item, idx) => {
                              const q = questionMap.get(item.questionId);
                              return (
                                <Reorder.Item
                                  key={item.questionId}
                                  value={item}
                                  dragListener={!partialLock}
                                  className="flex items-center gap-2 rounded-xl border border-border bg-surface p-2.5 text-xs shadow-2xs"
                                >
                                  <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-text-subtle" />
                                  <span className="font-mono font-bold text-text-muted w-5">
                                    {idx + 1}.
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium text-text">
                                      {q?.isi.replace(/\$/g, "") ?? item.questionId}
                                    </p>
                                    <p className="text-[11px] text-text-subtle">
                                      {q?.topikNama} · {q?.tingkat}
                                    </p>
                                  </div>
                                  <input
                                    type="number"
                                    min={0.5}
                                    step={0.5}
                                    disabled={partialLock}
                                    value={item.bobot}
                                    onChange={(e) =>
                                      setSelectedItems((prev) =>
                                        prev.map((p) =>
                                          p.questionId === item.questionId
                                            ? { ...p, bobot: Number(e.target.value) || 1 }
                                            : p
                                        )
                                      )
                                    }
                                    className="w-16 rounded-lg border border-border bg-surface-muted px-2 py-1 text-right font-mono text-xs"
                                    title="Bobot soal"
                                  />
                                  {!partialLock && (
                                    <button
                                      type="button"
                                      onClick={() => q && toggleQuestion(q)}
                                      className="p-1 text-text-subtle hover:text-danger"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </Reorder.Item>
                              );
                            })}
                          </Reorder.Group>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Input
                        label="Waktu Mulai"
                        type="datetime-local"
                        value={mulai}
                        onChange={(e) => setMulai(e.target.value)}
                        error={errors.mulai}
                      />
                      <Input
                        label="Waktu Selesai"
                        type="datetime-local"
                        value={selesai}
                        onChange={(e) => setSelesai(e.target.value)}
                        error={errors.selesai}
                      />
                      <Input
                        label="Durasi Pengerjaan (Menit)"
                        type="number"
                        min={5}
                        value={durasiMenit}
                        onChange={(e) => setDurasiMenit(e.target.value)}
                        error={errors.durasiMenit}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Input
                        label="Maksimal Percobaan"
                        type="number"
                        min={1}
                        max={10}
                        value={settings.maxAttempts}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            maxAttempts: Number(e.target.value) || 1,
                          }))
                        }
                      />
                      <Input
                        label="KKM Ketuntasan"
                        type="number"
                        min={0}
                        max={100}
                        value={settings.kkm}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, kkm: Number(e.target.value) || 75 }))
                        }
                      />
                      <Input
                        label="Token Akses (Opsional)"
                        placeholder="Mis. UTS2026"
                        value={settings.accessToken}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, accessToken: e.target.value }))
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Select
                        label="Tampilkan Hasil Siswa"
                        value={settings.showResultMode}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            showResultMode: e.target.value as ShowResultMode,
                          }))
                        }
                      >
                        <option value="langsung">Langsung setelah mengumpulkan</option>
                        <option value="setelah_ditutup">Setelah jendela asesmen ditutup</option>
                        <option value="manual">Manual oleh guru</option>
                      </Select>
                      <Select
                        label="Mode Pengawasan (Anti-Kecurangan)"
                        value={settings.proctoringMode}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            proctoringMode: e.target.value as ProctoringMode,
                          }))
                        }
                      >
                        <option value="nonaktif">Nonaktif (Tugas Santai)</option>
                        <option value="standar">Standar (Deteksi pindah tab)</option>
                        <option value="ketat">Ketat (Layar penuh &amp; kunci tab)</option>
                      </Select>
                    </div>

                    <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium text-text">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.shuffleQuestions}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, shuffleQuestions: e.target.checked }))
                          }
                          className="h-4 w-4 rounded text-primary"
                        />
                        Acak urutan soal
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.shuffleOptions}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, shuffleOptions: e.target.checked }))
                          }
                          className="h-4 w-4 rounded text-primary"
                        />
                        Acak opsi jawaban
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.showExplanation}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, showExplanation: e.target.checked }))
                          }
                          className="h-4 w-4 rounded text-primary"
                        />
                        Tampilkan pembahasan setelah nilai rilis
                      </label>
                    </div>
                  </motion.div>
                )}

                {step === 4 && (
                  <motion.div
                    key="step-4"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-5"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-heading text-base font-bold text-text">
                        Ringkasan Asesmen
                      </h4>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowStudentPreview((p) => !p)}
                      >
                        <Eye className="h-4 w-4" />
                        {showStudentPreview ? "Lihat Ringkasan" : "Pratinjau sebagai Siswa"}
                      </Button>
                    </div>

                    {!showStudentPreview ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="rounded-xl border border-border p-4 space-y-2">
                          <p className="font-bold text-text text-sm">{judul}</p>
                          <p className="text-text-muted">
                            Mapel:{" "}
                            <strong className="text-text">
                              {subjects.find((s) => s.id === subjectId)?.nama}
                            </strong>{" "}
                            · Jenis: <strong className="uppercase">{jenis}</strong>
                          </p>
                          <p className="text-text-muted">
                            Jumlah Soal: <strong>{selectedItems.length} butir</strong> · Total Skor:{" "}
                            <strong className="font-mono">{totalSkor}</strong>
                          </p>
                          <p className="text-text-muted">Penyusun: {currentUser.nama}</p>
                        </div>

                        <div className="rounded-xl border border-border p-4 space-y-2">
                          <p className="text-text-muted">
                            Jadwal: <strong>{mulai.replace("T", " ")}</strong> s.d.{" "}
                            <strong>{selesai.replace("T", " ")}</strong>
                          </p>
                          <p className="text-text-muted">
                            Durasi: <strong>{durasiMenit} menit</strong> · KKM:{" "}
                            <strong>{settings.kkm}</strong>
                          </p>
                          <p className="text-text-muted">
                            Acak Soal: {settings.shuffleQuestions ? "Ya" : "Tidak"} · Acak Opsi:{" "}
                            {settings.shuffleOptions ? "Ya" : "Tidak"}
                          </p>
                          <p className="text-text-muted">
                            Pengawasan: <strong className="capitalize">{settings.proctoringMode}</strong>
                            {settings.accessToken ? ` · Token: ${settings.accessToken}` : ""}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-border bg-surface-muted/40 p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                          <div>
                            <p className="font-heading text-sm font-bold text-text">{judul}</p>
                            <p className="text-xs text-text-muted">{instruksi}</p>
                          </div>
                          <Badge variant="primary">Sisa Waktu: {durasiMenit}:00</Badge>
                        </div>
                        {selectedItems.slice(0, 3).map((item, idx) => {
                          const q = questionMap.get(item.questionId);
                          if (!q) return null;
                          return (
                            <div
                              key={item.questionId}
                              className="rounded-xl border border-border bg-surface p-4 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs text-text-muted">
                                <span className="font-bold text-text">Soal #{idx + 1}</span>
                                <span className="font-mono">Bobot {item.bobot}</span>
                              </div>
                              <RichTextLatex content={q.isi} />
                              {q.opsi.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  {q.opsi.map((opt) => (
                                    <div
                                      key={opt.id}
                                      className="rounded-lg border border-border px-3 py-1.5 text-xs"
                                    >
                                      <strong className="mr-2">{opt.kode}.</strong>
                                      {opt.teks}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-4 bg-surface">
              <Button
                type="button"
                variant="outline"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </Button>

              {step < 4 ? (
                <Button type="button" onClick={handleNext}>
                  Lanjut
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handlePublishAction("draf")}
                  >
                    Simpan Draf
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handlePublishAction("terjadwal")}
                  >
                    Jadwalkan
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handlePublishAction("berlangsung")}
                  >
                    Terbitkan Sekarang
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
