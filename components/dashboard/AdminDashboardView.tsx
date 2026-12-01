"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  ShieldAlert,
  UserCheck,
  UserPlus,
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
import { formatTanggalIndonesia, getSapaanWaktu } from "@/lib/utils";
import type { AdminDashboardData } from "@/types/database";

const DailyActivityAreaChart = dynamic(
  () =>
    import("@/components/dashboard/AdminCharts").then(
      (m) => m.DailyActivityAreaChart
    ),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> }
);

const ClassAverageBarChart = dynamic(
  () =>
    import("@/components/dashboard/AdminCharts").then(
      (m) => m.ClassAverageBarChart
    ),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> }
);

export function AdminDashboardView({ data }: { data: AdminDashboardData }) {
  return (
    <div className="space-y-6">
      {/* Header Admin */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold text-primary">
              {formatTanggalIndonesia()} • Tahun Ajaran 2026/2027
            </p>
            <h2 className="mt-1 font-heading text-xl font-extrabold text-text sm:text-2xl">
              {getSapaanWaktu()}, {data.profile.nama}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Ringkasan operasional sekolah, pertumbuhan aktivitas harian, dan
              kesehatan data pengguna.
            </p>
          </div>
          <Link href="/pengguna">
            <Button>
              <UserPlus className="h-4 w-4" />
              Tambah Pengguna
            </Button>
          </Link>
        </div>
      </Card>

      {/* 4 Kartu Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Siswa"
          value={data.summary.totalSiswa}
          helper="Terdaftar aktif"
          icon={<GraduationCap className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Total Guru"
          value={data.summary.totalGuru}
          helper="Pengampu mata pelajaran"
          icon={<UserCheck className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Jumlah Kelas"
          value={data.summary.totalKelas}
          helper="Tingkat X, XI, dan XII"
          icon={<BookOpen className="h-5 w-5" />}
          tone="accent"
        />
        <StatCard
          label="Asesmen Bulan Ini"
          value={data.summary.asesmenBulanIni}
          helper="Kuis, tugas & ulangan"
          icon={<ClipboardList className="h-5 w-5" />}
          tone="primary"
        />
      </div>

      {/* Grid 12 Kolom */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Grafik Aktivitas Harian */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Aktivitas Harian Sekolah</CardTitle>
              <CardDescription>
                Perbandingan pengguna aktif dan pengerjaan asesmen 7 hari terakhir
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <DailyActivityAreaChart data={data.aktivitasHarian} />
          </CardContent>
        </Card>

        {/* Rata-rata Nilai per Kelas */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Rata-rata Nilai per Kelas</CardTitle>
              <CardDescription>
                Capaian akademik agregat semester berjalan
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ClassAverageBarChart data={data.rataRataPerKelas} />
          </CardContent>
        </Card>

        {/* Tabel Pengguna Terbaru */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Pengguna Terbaru
              </CardTitle>
              <CardDescription>
                Akun yang baru dibuat oleh Administrator
              </CardDescription>
            </div>
            <Link href="/pengguna">
              <Button size="sm" variant="outline">
                <UserPlus className="h-3.5 w-3.5" />
                Tambah
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-text-muted">
                    <th className="pb-2.5 font-semibold">Nama</th>
                    <th className="pb-2.5 font-semibold">Peran</th>
                    <th className="pb-2.5 font-semibold">Kelas / Mapel</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {data.penggunaTerbaru.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-text">{u.nama}</p>
                        <p className="text-xs text-text-muted">{u.email}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge variant="primary" className="capitalize">
                          {u.role}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3 text-xs text-text-muted">
                        {u.kelasAtauMapel}
                      </td>
                      <td className="py-3">
                        <Badge
                          variant={
                            u.status === "Aktif" ? "success" : "warning"
                          }
                        >
                          {u.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Log Aktivitas & Kesehatan Data */}
        <div className="space-y-6 lg:col-span-5">
          {/* Kesehatan Data */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Kesehatan Data</CardTitle>
                <CardDescription>
                  Pemeriksaan otomatis kelengkapan master data
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data.kesehatanData.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-bg px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 text-xs font-medium text-text">
                    {item.tingkat === "aman" ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-warning" />
                    )}
                    <span>{item.label}</span>
                  </div>
                  <Badge
                    variant={item.tingkat === "aman" ? "success" : "warning"}
                  >
                    {item.id === "hk-4" ? `${item.jumlah}%` : item.jumlah}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Log Aktivitas Terbaru */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Log Aktivitas Terbaru
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.logAktivitas.map((log) => (
                <div
                  key={log.id}
                  className="border-l-2 border-primary/40 pl-3 text-xs"
                >
                  <p className="text-text">
                    <span className="font-semibold">{log.aktor}</span>{" "}
                    {log.aksi}{" "}
                    <span className="font-medium text-primary">
                      {log.target}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-subtle">
                    {log.waktu}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
