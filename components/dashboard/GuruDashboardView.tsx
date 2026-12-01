"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  FileEdit,
  Plus,
  TrendingUp,
  Users,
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
import type { GuruDashboardData } from "@/types/database";

const ScoreDistributionChart = dynamic(
  () =>
    import("@/components/dashboard/GuruCharts").then(
      (m) => m.ScoreDistributionChart
    ),
  { ssr: false, loading: () => <Skeleton className="h-60 w-full" /> }
);

const ClassComparisonChart = dynamic(
  () =>
    import("@/components/dashboard/GuruCharts").then(
      (m) => m.ClassComparisonChart
    ),
  { ssr: false, loading: () => <Skeleton className="h-60 w-full" /> }
);

export function GuruDashboardView({ data }: { data: GuruDashboardData }) {
  const { state: master } = usePhase2Store();
  const { assessments } = usePhase3Store();

  const liveAsesmenBerjalan =
    assessments.length > 0
      ? assessments
          .filter((a) => a.status !== "diarsipkan")
          .slice(0, 5)
          .map((a) => {
            const sub = master.subjects.find((s) => s.id === a.subjectId);
            const kelasNames = master.classes
              .filter((c) => a.targetClassIds.includes(c.id))
              .map((c) => c.nama)
              .join(", ");
            const pengumpul = a.participants.filter(
              (p) => p.status === "dikumpulkan" || p.status === "dinilai"
            ).length;
            return {
              id: a.id,
              judul: a.judul,
              mapel: sub?.nama ?? "Mapel",
              kelas: kelasNames || "Target Khusus",
              status:
                a.status === "berlangsung"
                  ? ("Aktif" as const)
                  : a.status === "selesai"
                    ? ("Selesai" as const)
                    : ("Draft" as const),
              pengumpul,
              totalSiswa: Math.max(a.participants.length, 1),
              tenggat: new Date(a.selesai).toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              }),
            };
          })
      : data.asesmenBerjalan;

  return (
    <div className="space-y-6">
      {/* Sapaan + Tombol Cepat */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold text-primary">
              {formatTanggalIndonesia()}
            </p>
            <h2 className="mt-1 font-heading text-xl font-extrabold text-text sm:text-2xl">
              {getSapaanWaktu()}, {data.profile.nama}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {data.summary.perluDikoreksi} jawaban uraian menunggu penilaian
              dan {data.summary.asesmenAktif} asesmen sedang berlangsung.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/asesmen">
              <Button>
                <Plus className="h-4 w-4" />
                Buat Asesmen
              </Button>
            </Link>
            <Link href="/bank-soal">
              <Button variant="outline">
                <BookOpen className="h-4 w-4" />
                Tambah Soal
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* 4 Kartu Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Kelas Diampu"
          value={data.summary.kelasDiampu}
          helper="Semester Ganjil 2026/2027"
          icon={<Users className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Asesmen Aktif"
          value={data.summary.asesmenAktif}
          helper="2 kuis & 2 ulangan"
          icon={<ClipboardList className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Perlu Dikoreksi"
          value={data.summary.perluDikoreksi}
          helper="Jawaban esai/uraian"
          icon={<FileEdit className="h-5 w-5" />}
          tone="accent"
        />
        <StatCard
          label="Rata-rata Kelas"
          value={data.summary.rataRataKelas}
          decimals={1}
          helper="Lintas 5 kelas diampu"
          icon={<TrendingUp className="h-5 w-5" />}
          tone="primary"
        />
      </div>

      {/* Grid 12 Kolom */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Tabel Asesmen Berjalan */}
        <Card className="lg:col-span-12">
          <CardHeader>
            <div>
              <CardTitle>Asesmen Berjalan</CardTitle>
              <CardDescription>
                Pantau status publikasi dan progres pengumpulan siswa
              </CardDescription>
            </div>
            <Link href="/asesmen" className="text-xs font-semibold text-primary hover:underline">
              Kelola Asesmen
            </Link>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-text-muted">
                    <th className="pb-2.5 font-semibold">Judul Asesmen</th>
                    <th className="pb-2.5 font-semibold">Kelas</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                    <th className="pb-2.5 font-semibold">Progres Pengumpulan</th>
                    <th className="pb-2.5 font-semibold">Tenggat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {liveAsesmenBerjalan.map((row) => {
                    const pct = Math.round(
                      (row.pengumpul / Math.max(row.totalSiswa, 1)) * 100
                    );
                    const badgeVariant =
                      row.status === "Aktif"
                        ? "primary"
                        : row.status === "Selesai"
                          ? "success"
                          : "neutral";
                    return (
                      <tr key={row.id}>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-text">{row.judul}</p>
                          <p className="text-xs text-text-muted">{row.mapel}</p>
                        </td>
                        <td className="py-3 pr-4 text-xs font-medium text-text-muted">
                          {row.kelas}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={badgeVariant}>{row.status}</Badge>
                        </td>
                        <td className="py-3 pr-4 min-w-[180px]">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-text">
                              {row.pengumpul}/{row.totalSiswa} siswa
                            </span>
                            <span className="text-text-muted">{pct}%</span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 text-xs text-text-muted">
                          {row.tenggat}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Grafik Distribusi Nilai */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <div>
              <CardTitle>Distribusi Nilai</CardTitle>
              <CardDescription>
                Sebaran skor siswa pada asesmen terakhir
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ScoreDistributionChart data={data.distribusiNilai} />
          </CardContent>
        </Card>

        {/* Perbandingan Rata-rata Antar Kelas */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <div>
              <CardTitle>Perbandingan Rata-rata Kelas</CardTitle>
              <CardDescription>
                Capaian rata-rata lintas kelas yang diampu
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ClassComparisonChart data={data.perbandinganKelas} />
          </CardContent>
        </Card>

        {/* Butir Soal Tersulit */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle>Butir Soal Tersulit</CardTitle>
              <CardDescription>
                Persentase jawaban benar terendah
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.butirSoalTersulit.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-border bg-bg p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-primary">
                    {q.kode}
                  </span>
                  <Badge variant="danger">{q.persenBenar}% benar</Badge>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-text">
                  {q.ringkasan}
                </p>
                <p className="mt-1 text-[11px] text-text-muted">{q.mapel}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Siswa Perlu Perhatian */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-warning" />
                Siswa Perlu Perhatian
              </CardTitle>
              <CardDescription>
                Nilai menurun atau belum mengumpulkan
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.siswaPerluPerhatian.map((s) => (
              <div
                key={s.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-bg p-3.5"
              >
                <div>
                  <p className="font-heading text-sm font-bold text-text">
                    {s.nama}
                  </p>
                  <p className="text-xs text-text-muted">{s.kelas}</p>
                  <p className="mt-1 text-xs text-warning-soft-text">
                    {s.alasan}
                  </p>
                </div>
                <Badge variant="warning">{s.rataRata}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Antrean Perlu Dikoreksi */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                Antrean Koreksi Esai
              </CardTitle>
              <CardDescription>
                Jawaban uraian terbaru dari siswa
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.antreanKoreksi.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-bold text-text">
                    {item.siswa}
                  </p>
                  <p className="truncate text-xs text-text-muted">
                    {item.asesmen} • {item.kelas}
                  </p>
                  <p className="mt-1 text-[11px] text-text-subtle">
                    {item.jumlahEsai} soal uraian • {item.dikumpulkan}
                  </p>
                </div>
                <Link href="/nilai" className="shrink-0">
                  <Button size="sm" variant="outline">
                    Koreksi
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
