"use client";

import * as React from "react";
import {
  CheckCircle2,
  Compass,
  Play,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { RichTextLatex } from "@/components/ui/RichTextLatex";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/StateViews";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import { studentTargetSchema } from "@/lib/validations/phase6";
import type { BankQuestionItem, Profile } from "@/types/database";

const TARGETS_KEY = "evaluasiku_phase6_student_targets_v1";

export function SiswaProgresView({ profile }: { profile: Profile }) {
  const { state: master } = usePhase2Store();
  const { assessments, loading, error, retry } = usePhase3Store();

  const [targets, setTargets] = React.useState<Record<string, number>>({
    "sub-mat": 85,
    "sub-fis": 80,
    "sub-inf": 88,
  });
  const [targetSubId, setTargetSubId] = React.useState("sub-mat");
  const [targetScore, setTargetScore] = React.useState("85");
  const [targetError, setTargetError] = React.useState<string | null>(null);

  // Interactive Practice State
  const [activePracticeQ, setActivePracticeQ] = React.useState<BankQuestionItem | null>(null);
  const [practiceAns, setPracticeAns] = React.useState("");
  const [practiceChecked, setPracticeChecked] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(TARGETS_KEY);
      if (raw) setTargets(JSON.parse(raw) as Record<string, number>);
    } catch {
      // Ignore
    }
  }, []);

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

  const activeSubjects = master.subjects.filter((s) => !s.deletedAt);
  const subjectMap = new Map(activeSubjects.map((s) => [s.id, s]));

  // Trend & Class comparison
  const historyRows = assessments.flatMap((a) => {
    const myRecord = a.participants.find((p) => p.siswaId === profile.id);
    if (!myRecord || typeof myRecord.skor !== "number") return [];
    const allScores = a.participants
      .map((p) => p.skor)
      .filter((s): s is number => typeof s === "number");
    const classAvg =
      allScores.length > 0
        ? Math.round((allScores.reduce((x, y) => x + y, 0) / allScores.length) * 10) / 10
        : 0;
    const sub = subjectMap.get(a.subjectId);
    return [
      {
        id: a.id,
        judul: a.judul,
        mapel: sub?.nama ?? "Mapel",
        nilaiSaya: myRecord.skor,
        rataRataKelas: classAvg,
        kkm: a.settings.kkm,
      },
    ];
  });

  const trendChartData =
    historyRows.length > 0
      ? historyRows.map((h) => ({
          nama: h.judul.slice(0, 16),
          nilaiSaya: h.nilaiSaya,
          rataRataKelas: h.rataRataKelas,
        }))
      : [
          { nama: "UH 1", nilaiSaya: 82, rataRataKelas: 78 },
          { nama: "Kuis 1", nilaiSaya: 88, rataRataKelas: 80 },
          { nama: "Tugas", nilaiSaya: 92, rataRataKelas: 84 },
        ];

  const radarData = [
    { topik: "Limit Fungsi", skor: 88 },
    { topik: "Turunan", skor: 72 },
    { topik: "Kinematika", skor: 78 },
    { topik: "Algoritma", skor: 92 },
    { topik: "Argumentasi", skor: 84 },
  ];

  const practiceQuestions = master.questions.filter(
    (q) => !q.deletedAt && q.status === "aktif" && q.allowPractice !== false
  );

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = studentTargetSchema.safeParse({
      subjectId: targetSubId,
      targetSkor: targetScore,
    });
    if (!parsed.success) {
      setTargetError(parsed.error.issues[0]?.message ?? "Target tidak valid");
      return;
    }
    setTargetError(null);
    const next = { ...targets, [parsed.data.subjectId]: parsed.data.targetSkor };
    setTargets(next);
    try {
      window.localStorage.setItem(TARGETS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-text">
          Progres Belajar &amp; Latihan Mandiri
        </h2>
        <p className="text-sm text-text-muted">
          Pantau tren nilai, penguasaan topik, target pribadi, dan kerjakan latihan mandiri tanpa mempengaruhi nilai resmi.
        </p>
      </div>

      {/* Charts Row: Trend + Class Avg & Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Tren Nilai &amp; Perbandingan Rata-rata Kelas (Anonim)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="nama" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="nilaiSaya"
                    name="Nilai Saya"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="rataRataKelas"
                    name="Rata-rata Kelas"
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Radar Penguasaan Topik</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="topik" fontSize={11} />
                  <PolarRadiusAxis domain={[0, 100]} fontSize={10} />
                  <Tooltip />
                  <Radar
                    name="Penguasaan (%)"
                    dataKey="skor"
                    stroke="#4f46e5"
                    fill="#4f46e5"
                    fillOpacity={0.25}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Target Pribadi & Perbandingan Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h3 className="font-heading text-sm font-bold text-text flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            Target Skor Pribadi
          </h3>
          <form onSubmit={handleSaveTarget} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <Select
                label="Mata Pelajaran"
                value={targetSubId}
                onChange={(e) => setTargetSubId(e.target.value)}
              >
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama}
                  </option>
                ))}
              </Select>
              <Input
                label="Target (50–100)"
                type="number"
                min={50}
                max={100}
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                error={targetError ?? undefined}
              />
            </div>
            <Button type="submit" size="sm">
              Simpan Target
            </Button>
          </form>

          <div className="space-y-2 pt-2 border-t border-border text-xs">
            {Object.entries(targets).map(([subId, val]) => (
              <div key={subId} className="flex items-center justify-between">
                <span className="text-text-muted">
                  {subjectMap.get(subId)?.nama ?? subId}
                </span>
                <Badge variant="primary">Target {val}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Perbandingan Skor vs Rata-rata Kelas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="nama" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="nilaiSaya" name="Nilai Saya" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="rataRataKelas" name="Rata-rata Kelas" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rekomendasi Belajar & Latihan Mandiri */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-base font-bold text-text flex items-center gap-2">
              <Compass className="h-4 w-4 text-primary" />
              Rekomendasi Topik Prioritas &amp; Latihan Soal Mandiri
            </h3>
            <p className="text-xs text-text-muted">
              Soal latihan diambil dari Bank Soal berstatus &ldquo;boleh latihan&rdquo;. Hasil tidak mempengaruhi nilai resmi.
            </p>
          </div>
          <Badge variant="success">Mode Latihan Bebas</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {practiceQuestions.slice(0, 4).map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-border p-4 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Badge variant="warning">{q.topikNama}</Badge>
                  <span className="text-text-subtle capitalize">{q.tingkat}</span>
                </div>
                <RichTextLatex content={q.isi} className="text-xs line-clamp-2" />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => {
                  setActivePracticeQ(q);
                  setPracticeAns("");
                  setPracticeChecked(false);
                }}
              >
                <Play className="h-3.5 w-3.5" />
                Latihan Soal Ini
              </Button>
            </div>
          ))}
        </div>

        {activePracticeQ && (
          <div className="rounded-2xl border border-primary/30 bg-primary-soft/25 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                <Sparkles className="h-4 w-4" />
                Latihan Mandiri — {activePracticeQ.topikNama}
              </span>
              <button
                type="button"
                onClick={() => setActivePracticeQ(null)}
                className="text-xs font-semibold text-text-muted hover:text-text"
              >
                Tutup
              </button>
            </div>

            <RichTextLatex content={activePracticeQ.isi} />

            {activePracticeQ.opsi.length > 0 ? (
              <div className="space-y-2">
                {activePracticeQ.opsi.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPracticeAns(opt.kode)}
                    className={`w-full flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs ${
                      practiceAns === opt.kode
                        ? "border-primary bg-primary-soft font-semibold"
                        : "border-border bg-surface"
                    }`}
                  >
                    <span className="font-mono font-bold">{opt.kode}.</span>
                    <RichTextLatex content={opt.teks} className="text-xs" />
                  </button>
                ))}
              </div>
            ) : (
              <Input
                placeholder="Ketik jawaban latihan Anda..."
                value={practiceAns}
                onChange={(e) => setPracticeAns(e.target.value)}
              />
            )}

            <Button size="sm" onClick={() => setPracticeChecked(true)}>
              Periksa Jawaban
            </Button>

            {practiceChecked && (
              <div className="rounded-xl border border-border bg-surface p-3 text-xs space-y-1">
                {practiceAns.trim().toLowerCase() ===
                activePracticeQ.kunci.trim().toLowerCase() ? (
                  <p className="font-bold text-success inline-flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" /> Tepat! Jawaban Anda benar.
                  </p>
                ) : (
                  <p className="font-bold text-danger inline-flex items-center gap-1">
                    <XCircle className="h-4 w-4" /> Belum tepat. Kunci: {activePracticeQ.kunci}
                  </p>
                )}
                <RichTextLatex content={activePracticeQ.pembahasan} className="text-xs" />
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
