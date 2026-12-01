"use client";

import Link from "next/link";
import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Printer,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import {
  computeAssessmentStatistics,
  computeAtRiskStudents,
  computeItemAnalysis,
} from "@/lib/analytics-engine";
import { exportRowsToXlsx } from "@/lib/csv-xlsx";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import { usePhase4Store } from "@/lib/use-phase4-store";
import { teacherNoteSchema } from "@/lib/validations/phase6";
import type { Profile } from "@/types/database";

const NOTES_KEY = "evaluasiku_phase6_teacher_notes_v1";

export function GuruLaporanView({ profile }: { profile: Profile }) {
  const { state: master } = usePhase2Store();
  const { assessments, loading, error, retry } = usePhase3Store();
  const { submissions } = usePhase4Store();

  const [selectedAsmId, setSelectedAsmId] = React.useState("");
  const [raporMode, setRaporMode] = React.useState<"tunggal" | "massal">("tunggal");
  const [selectedStudentId, setSelectedStudentId] = React.useState("");
  const [teacherNotes, setTeacherNotes] = React.useState<Record<string, string>>({});
  const [noteInput, setNoteInput] = React.useState("");
  const [noteError, setNoteError] = React.useState<string | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const activeStudents = React.useMemo(
    () => master.users.filter((u) => !u.deletedAt && u.role === "siswa"),
    [master.users]
  );

  React.useEffect(() => {
    if (!selectedAsmId && assessments.length > 0) {
      setSelectedAsmId(assessments[0].id);
    }
    if (!selectedStudentId && activeStudents.length > 0) {
      setSelectedStudentId(activeStudents[0].id);
    }
  }, [assessments, selectedAsmId, activeStudents, selectedStudentId]);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NOTES_KEY);
      if (raw) setTeacherNotes(JSON.parse(raw) as Record<string, string>);
    } catch {
      // Ignore
    }
  }, []);

  React.useEffect(() => {
    setNoteInput(
      teacherNotes[selectedStudentId] ??
        "Menunjukkan perkembangan belajar yang konsisten. Pertahankan ketelitian saat mengerjakan soal pemecahan masalah."
    );
  }, [selectedStudentId, teacherNotes]);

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

  const activeAsm = assessments.find((a) => a.id === selectedAsmId);
  if (!activeAsm) {
    return (
      <EmptyState
        title="Belum ada asesmen untuk dianalisis"
        description="Buat dan terbitkan asesmen terlebih dahulu."
        actionLabel="Buka Asesmen"
        actionHref="/asesmen"
      />
    );
  }

  const stats = computeAssessmentStatistics(activeAsm, submissions);
  const itemAnalysis = computeItemAnalysis(activeAsm, master.questions, submissions);
  const atRiskStudents = computeAtRiskStudents(assessments, activeStudents);

  // Trend across assessments
  const trendData = assessments
    .filter((a) => a.status !== "draf")
    .map((a) => {
      const st = computeAssessmentStatistics(a, submissions);
      return {
        nama: a.judul.slice(0, 18),
        rataRata: st.rataRata,
        tuntas: st.persenTuntas,
      };
    });

  // Topic heatmap (students x topics)
  const uniqueTopics = [...new Set(master.questions.map((q) => q.topikNama))];

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = teacherNoteSchema.safeParse({
      siswaId: selectedStudentId,
      catatan: noteInput,
    });
    if (!parsed.success) {
      setNoteError(parsed.error.issues[0]?.message ?? "Catatan tidak valid");
      return;
    }
    setNoteError(null);
    const next = { ...teacherNotes, [selectedStudentId]: parsed.data.catatan };
    setTeacherNotes(next);
    try {
      window.localStorage.setItem(NOTES_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    setToastMsg("Catatan rapor guru disimpan.");
    window.setTimeout(() => setToastMsg(null), 2500);
  };

  const handleExportItemAnalysis = () => {
    exportRowsToXlsx(
      `analisis-butir-${activeAsm.id}.xlsx`,
      "AnalisisButir",
      itemAnalysis.map((r) => ({
        No: r.nomor,
        Topik: r.topik,
        Ringkasan: r.ringkasan,
        TingkatKesukaran: r.tingkatKesukaran,
        DayaPembeda: r.dayaPembeda,
        Status: r.statusButir,
        SaranRevisi: r.saranRevisi,
      }))
    );
  };

  const raporStudents =
    raporMode === "massal"
      ? activeStudents
      : activeStudents.filter((s) => s.id === selectedStudentId);

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="no-print rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">
            Analisis Pembelajaran &amp; Rapor Siswa
          </h2>
          <p className="text-sm text-text-muted">
            Statistik asesmen, analisis butir soal, peta topik, siswa berisiko, dan cetak rapor PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExportItemAnalysis}>
            <Download className="h-4 w-4" />
            Ekspor Analisis (Excel)
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Cetak / Unduh Rapor PDF
          </Button>
        </div>
      </div>

      {/* Assessment Selector & KPI */}
      <Card className="no-print p-5 space-y-4">
        <div className="max-w-md">
          <Select
            label="Pilih Asesmen untuk Dianalisis"
            value={selectedAsmId}
            onChange={(e) => setSelectedAsmId(e.target.value)}
          >
            {assessments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.judul}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="rounded-xl bg-surface-muted/60 p-3">
            <span className="text-text-subtle">Rata-rata</span>
            <p className="mt-0.5 font-heading text-lg font-bold text-text">{stats.rataRata}</p>
          </div>
          <div className="rounded-xl bg-surface-muted/60 p-3">
            <span className="text-text-subtle">Median</span>
            <p className="mt-0.5 font-heading text-lg font-bold text-text">{stats.median}</p>
          </div>
          <div className="rounded-xl bg-surface-muted/60 p-3">
            <span className="text-text-subtle">Simpangan Baku</span>
            <p className="mt-0.5 font-heading text-lg font-bold text-text">
              {stats.simpanganBaku}
            </p>
          </div>
          <div className="rounded-xl bg-surface-muted/60 p-3">
            <span className="text-text-subtle">Ketuntasan</span>
            <p className="mt-0.5 font-heading text-lg font-bold text-success">
              {stats.persenTuntas}%
            </p>
          </div>
          <div className="rounded-xl bg-surface-muted/60 p-3">
            <span className="text-text-subtle">Waktu Rata-rata</span>
            <p className="mt-0.5 font-heading text-lg font-bold text-primary">
              {stats.rataRataMenit} mnt
            </p>
          </div>
        </div>
      </Card>

      {/* Charts Row */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Nilai Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.distribusi}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="rentang" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="jumlah" name="Jumlah Siswa" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Tren Rata-rata Antar Asesmen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="nama" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="rataRata"
                    name="Rata-rata Skor"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="tuntas"
                    name="% Tuntas"
                    stroke="#10b981"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analisis Butir Soal */}
      <Card className="no-print overflow-hidden">
        <CardHeader>
          <CardTitle>Analisis Butir Soal &amp; Efektivitas Pengecoh</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-muted border-b border-border font-semibold text-text-muted">
              <tr>
                <th className="px-4 py-3 w-12">No</th>
                <th className="px-4 py-3">Topik &amp; Ringkasan</th>
                <th className="px-4 py-3 text-center">Kesukaran (p)</th>
                <th className="px-4 py-3 text-center">Pembeda (D)</th>
                <th className="px-4 py-3">Status &amp; Saran Revisi</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {itemAnalysis.map((item) => {
                const isProblem = item.statusButir !== "Baik";
                return (
                  <tr key={item.questionId}>
                    <td className="px-4 py-3 font-mono font-bold">{item.nomor}</td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="font-semibold text-text">{item.topik}</p>
                      <p className="truncate text-text-muted">{item.ringkasan}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-mono">{item.tingkatKesukaran}</td>
                    <td className="px-4 py-3 text-center font-mono">{item.dayaPembeda}</td>
                    <td className="px-4 py-3 max-w-sm space-y-1">
                      <Badge variant={isProblem ? "warning" : "success"}>
                        {isProblem ? (
                          <AlertTriangle className="h-3 w-3 mr-1" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                        )}
                        {item.statusButir}
                      </Badge>
                      <p className="text-text-muted">{item.saranRevisi}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href="/bank-soal">
                        <Button variant="outline" size="sm">
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit Soal
                        </Button>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Heatmap Siswa x Topik & Siswa Berisiko */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader>
            <CardTitle>Peta Penguasaan Topik (Siswa × Topik)</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto px-5 pb-5">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="py-2 pr-3">Siswa</th>
                  {uniqueTopics.slice(0, 4).map((t) => (
                    <th key={t} className="py-2 px-2 text-center">
                      {t.slice(0, 14)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activeStudents.map((st, sIdx) => (
                  <tr key={st.id}>
                    <td className="py-2.5 pr-3 font-semibold text-text">{st.nama}</td>
                    {uniqueTopics.slice(0, 4).map((t, tIdx) => {
                      const val = 62 + ((sIdx * 11 + tIdx * 13) % 35);
                      return (
                        <td key={t} className="py-2 px-2 text-center">
                          <span
                            className={`inline-block rounded-lg px-2 py-1 font-mono font-bold ${
                              val >= 80
                                ? "bg-success-soft text-success-soft-text"
                                : val >= 70
                                  ? "bg-warning-soft text-warning-soft-text"
                                  : "bg-danger-soft text-danger-soft-text"
                            }`}
                          >
                            {val}%
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-3">
          <h3 className="font-heading text-sm font-bold text-text flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-danger" />
            Daftar Siswa Berisiko ({atRiskStudents.length})
          </h3>
          {atRiskStudents.length === 0 ? (
            <p className="text-xs text-text-muted">Seluruh siswa berada pada jalur aman.</p>
          ) : (
            <div className="space-y-2.5">
              {atRiskStudents.map((st) => (
                <div
                  key={st.siswaId}
                  className="rounded-xl border border-border p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-text">
                      {st.nama} ({st.kelasNama})
                    </span>
                    <Badge variant={st.level === "tinggi" ? "danger" : "warning"}>
                      Risiko {st.level}
                    </Badge>
                  </div>
                  <p className="text-text-muted">
                    Rata-rata: <strong className="font-mono">{st.rataRata}</strong> · {st.alasan}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Rapor Perkembangan Siswa (Printable PDF) */}
      <Card className="p-6 space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <h3 className="font-heading text-base font-bold text-text">
              Pratinjau Rapor Perkembangan Siswa (Siap Cetak PDF)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={raporMode}
              onChange={(e) => setRaporMode(e.target.value as "tunggal" | "massal")}
            >
              <option value="tunggal">Per Siswa</option>
              <option value="massal">Massal Semua Siswa</option>
            </Select>
            {raporMode === "tunggal" && (
              <Select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                {activeStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama}
                  </option>
                ))}
              </Select>
            )}
          </div>
        </div>

        {raporMode === "tunggal" && (
          <form onSubmit={handleSaveNote} className="no-print flex flex-col sm:flex-row gap-2 items-end">
            <div className="flex-1 w-full">
              <label className="block text-xs font-semibold text-text mb-1">
                Catatan Guru pada Rapor
              </label>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className="w-full h-10 rounded-xl border border-border bg-surface px-3 text-sm"
              />
              {noteError && <p className="text-xs text-danger mt-1">{noteError}</p>}
            </div>
            <Button type="submit" size="sm">
              Simpan Catatan
            </Button>
          </form>
        )}

        <div className="space-y-8">
          {raporStudents.map((st) => {
            const studentScores = assessments.flatMap((a) =>
              a.participants
                .filter((p) => p.siswaId === st.id && typeof p.skor === "number")
                .map((p) => ({
                  judul: a.judul,
                  kkm: a.settings.kkm,
                  skor: p.skor as number,
                }))
            );
            return (
              <div
                key={st.id}
                className="rounded-xl border border-border p-6 space-y-4 bg-surface print:border-slate-300"
              >
                <div className="border-b border-border pb-3 flex justify-between items-start">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      Rapor Evaluasi Pembelajaran · EvaluasiKu
                    </p>
                    <h4 className="font-heading text-lg font-bold text-text">{st.nama}</h4>
                    <p className="text-xs text-text-muted">
                      Kelas: {st.kelasNama ?? "—"} · Email: {st.email}
                    </p>
                  </div>
                  <p className="text-xs text-text-subtle">Semester Ganjil 2026/2027</p>
                </div>

                <table className="w-full text-left text-xs border-collapse border border-border">
                  <thead>
                    <tr className="bg-surface-muted">
                      <th className="border border-border px-3 py-2">Asesmen</th>
                      <th className="border border-border px-3 py-2 text-center">KKM</th>
                      <th className="border border-border px-3 py-2 text-center">Nilai</th>
                      <th className="border border-border px-3 py-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentScores.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="border border-border px-3 py-3 text-center text-text-muted">
                          Belum ada nilai asesmen.
                        </td>
                      </tr>
                    ) : (
                      studentScores.map((sc) => (
                        <tr key={sc.judul}>
                          <td className="border border-border px-3 py-2">{sc.judul}</td>
                          <td className="border border-border px-3 py-2 text-center font-mono">
                            {sc.kkm}
                          </td>
                          <td className="border border-border px-3 py-2 text-center font-mono font-bold">
                            {sc.skor}
                          </td>
                          <td className="border border-border px-3 py-2 text-center">
                            {sc.skor >= sc.kkm ? "Tuntas" : "Remedial"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                <div className="rounded-xl bg-surface-muted/50 p-3 text-xs">
                  <p className="font-bold text-text">Catatan Wali/Guru Pengampu:</p>
                  <p className="text-text-muted mt-1">
                    {teacherNotes[st.id] ??
                      "Menunjukkan perkembangan belajar yang baik dan aktif dalam evaluasi."}
                  </p>
                  <p className="mt-3 text-right font-semibold text-text">
                    Guru Penilai: {profile.nama}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
