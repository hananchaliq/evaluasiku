"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Play,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/dashboard/StatCard";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import { formatTanggalIndonesia, getSapaanWaktu } from "@/lib/utils";
import type { SiswaDashboardData } from "@/types/database";

const ProgressLineChart = dynamic(
  () =>
    import("@/components/dashboard/SiswaCharts").then(
      (m) => m.ProgressLineChart
    ),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> }
);

const TopicMasteryChart = dynamic(
  () =>
    import("@/components/dashboard/SiswaCharts").then(
      (m) => m.TopicMasteryChart
    ),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> }
);

const MAPEL_FILTERS = ["Semua", "Matematika Wajib", "Fisika", "Informatika"];

export function SiswaDashboardView({ data }: { data: SiswaDashboardData }) {
  const [selectedMapel, setSelectedMapel] = React.useState("Semua");
  const { state: master } = usePhase2Store();
  const { assessments } = usePhase3Store();

  const liveAsesmenMendatang = React.useMemo(() => {
    const active = assessments.filter(
      (a) => a.status === "berlangsung" || a.status === "terjadwal"
    );
    if (active.length === 0) return data.asesmenMendatang;
    return active.slice(0, 4).map((a) => {
      const sub = master.subjects.find((s) => s.id === a.subjectId);
      return {
        id: a.id,
        judul: a.judul,
        mapel: sub?.nama ?? "Mapel",
        tipe: a.jenis.toUpperCase() as "Kuis" | "Tugas" | "Ujian",
        tenggat: new Date(a.selesai).toLocaleString("id-ID", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
        durasiMenit: a.durasiMenit,
        status:
          a.status === "berlangsung"
            ? ("Tersedia" as const)
            : ("Segera" as const),
      };
    });
  }, [assessments, master.subjects, data.asesmenMendatang]);

  const filteredProgress = React.useMemo(
    () => data.progresNilai.filter((p) => p.mapel === selectedMapel),
    [data.progresNilai, selectedMapel]
  );

  const deadlineDays = new Set(data.tenggatKalender.map((t) => t.tanggal));

  return (
    <div className="space-y-6">
      {/* Sapaan Personal */}
      <Card className="border-primary/20 bg-gradient-to-r from-primary-soft/80 via-surface to-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold text-primary">
              {formatTanggalIndonesia()} • {data.profile.kelas ?? "Siswa"}
            </p>
            <h2 className="mt-1 font-heading text-xl font-extrabold text-text sm:text-2xl">
              {getSapaanWaktu()}, {data.profile.nama}!
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-text-muted">
              {data.motivasi}
            </p>
          </div>
          <Link href="/asesmen" className="shrink-0">
            <Button>
              <Play className="h-4 w-4" />
              Lihat Semua Asesmen
            </Button>
          </Link>
        </div>
      </Card>

      {/* 4 Kartu Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Rata-rata Nilai"
          value={data.summary.rataRataNilai}
          decimals={1}
          helper="Naik +2,1 dari bulan lalu"
          icon={<Award className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Asesmen Selesai"
          value={data.summary.asesmenSelesai}
          helper="Semester Ganjil 2026/2027"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Asesmen Akan Datang"
          value={data.summary.asesmenAkanDatang}
          helper="2 berstatus tersedia"
          icon={<Clock className="h-5 w-5" />}
          tone="accent"
        />
        <StatCard
          label="Streak Belajar"
          value={data.summary.streakBelajarHari}
          suffix=" Hari"
          helper="Pertahankan ritme belajarmu!"
          icon={<Flame className="h-5 w-5" />}
          tone="danger"
        />
      </div>

      {/* Grid 12 Kolom Utama */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Grafik Progres Nilai */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle>Progres Nilai Bulanan</CardTitle>
              <CardDescription>
                Pantau perkembangan nilai berdasarkan mata pelajaran
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MAPEL_FILTERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMapel(m)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${selectedMapel === m
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface-muted text-text-muted hover:text-text"
                    }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <ProgressLineChart data={filteredProgress} />
          </CardContent>
        </Card>

        {/* Penguasaan per Topik */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle>Penguasaan per Topik</CardTitle>
              <CardDescription>
                Hijau: kuat • Kuning: perlu ditingkatkan
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <TopicMasteryChart data={data.penguasaanTopik} />
          </CardContent>
        </Card>

        {/* Asesmen Mendatang */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Asesmen Mendatang</CardTitle>
              <CardDescription>
                Segera kerjakan sebelum batas waktu berakhir
              </CardDescription>
            </div>
            <Link href="/asesmen" className="text-xs font-semibold text-primary hover:underline">
              Semua
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {liveAsesmenMendatang.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-bg p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{item.mapel}</Badge>
                    <Badge
                      variant={
                        item.status === "Tersedia" ? "success" : "neutral"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-1.5 font-heading text-sm font-bold text-text">
                    {item.judul}
                  </p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Tenggat: {item.tenggat} • {item.durasiMenit} menit
                  </p>
                </div>
                <Link href="/asesmen" className="shrink-0">
                  <Button
                    size="sm"
                    variant={item.status === "Tersedia" ? "primary" : "outline"}
                  >
                    {item.status === "Tersedia" ? "Mulai" : "Lihat"}
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Rekomendasi Belajar */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-primary" />
                Rekomendasi Belajar
              </CardTitle>
              <CardDescription>
                3 topik prioritas berdasarkan nilai terendahmu
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.rekomendasiBelajar.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-border bg-bg p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="warning">{rec.mapel}</Badge>
                  <span className="text-xs font-semibold text-text-muted">
                    Skor saat ini: {rec.skorSaatIni}
                  </span>
                </div>
                <p className="mt-1.5 font-heading text-sm font-bold text-text">
                  {rec.topik}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">
                  {rec.saran}
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                  <Sparkles className="h-3 w-3" />
                  Estimasi latihan {rec.estimasiMenit} menit
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Hasil Terbaru */}
        <Card className="lg:col-span-8">
          <CardHeader>
            <div>
              <CardTitle>Hasil Terbaru</CardTitle>
              <CardDescription>
                Riwayat nilai asesmen yang telah dinilai
              </CardDescription>
            </div>
            <Link href="/nilai" className="text-xs font-semibold text-primary hover:underline">
              Detail Nilai
            </Link>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-text-muted">
                    <th className="pb-2.5 font-semibold">Asesmen</th>
                    <th className="pb-2.5 font-semibold">Mapel</th>
                    <th className="pb-2.5 font-semibold">Tanggal</th>
                    <th className="pb-2.5 font-semibold">Skor</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {data.hasilTerbaru.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-3 font-medium text-text">
                        {row.judul}
                      </td>
                      <td className="py-3 pr-3 text-xs text-text-muted">
                        {row.mapel}
                      </td>
                      <td className="py-3 pr-3 text-xs text-text-muted">
                        {row.tanggal}
                      </td>
                      <td className="py-3 pr-3 font-heading font-bold text-text">
                        {row.skor}
                      </td>
                      <td className="py-3">
                        <Badge
                          variant={
                            row.status === "Tuntas" ? "success" : "danger"
                          }
                        >
                          {row.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Kalender Mini Tenggat */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                Kalender Tenggat
              </CardTitle>
              <CardDescription>Desember 2026</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-text-subtle">
              {["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"].map((h) => (
                <div key={h} className="py-1">
                  {h}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
              {Array.from({ length: 14 }, (_, i) => i + 1).map((day) => {
                const hasDeadline = deadlineDays.has(day);
                return (
                  <div
                    key={day}
                    className={`flex h-8 flex-col items-center justify-center rounded-lg ${hasDeadline
                        ? "bg-primary-soft font-bold text-primary-soft-text"
                        : "text-text-muted"
                      }`}
                  >
                    <span>{day}</span>
                    {hasDeadline && (
                      <span className="h-1 w-1 rounded-full bg-primary" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-border pt-3">
              {data.tenggatKalender.map((t) => (
                <div
                  key={t.tanggal}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="truncate text-text">{t.judul}</span>
                  <span className="shrink-0 font-semibold text-primary">
                    {t.tanggal} Des
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
