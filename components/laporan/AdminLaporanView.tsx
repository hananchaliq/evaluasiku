"use client";

import * as React from "react";
import { Download, Printer } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/StateViews";
import { computeSchoolAdminRecap } from "@/lib/analytics-engine";
import { exportRowsToXlsx } from "@/lib/csv-xlsx";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";

export function AdminLaporanView() {
  const { state: master } = usePhase2Store();
  const { assessments, loading, error, retry } = usePhase3Store();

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

  const { classStats, subjectStats } = computeSchoolAdminRecap(
    assessments,
    master.classes,
    master.subjects
  );

  const handleExportSchool = () => {
    exportRowsToXlsx(
      "laporan-sekolah-evaluasiku.xlsx",
      "RekapKelas",
      classStats.map((c) => ({
        Kelas: c.nama,
        TahunAjaran: c.tahunAjaran,
        JumlahSiswa: c.jumlahSiswa,
        PartisipasiPersen: c.partisipasi,
        RataRataNilai: c.rataRata,
      }))
    );
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-text">
            Laporan Rekapitulasi Sekolah
          </h2>
          <p className="text-sm text-text-muted">
            Ringkasan capaian per kelas, mata pelajaran, dan tingkat partisipasi siswa.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportSchool}>
            <Download className="h-4 w-4" />
            Ekspor Excel
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Cetak PDF
          </Button>
        </div>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Perbandingan Rata-rata Nilai &amp; Partisipasi per Kelas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classStats}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="nama" fontSize={12} />
                <YAxis domain={[0, 100]} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="rataRata" name="Rata-rata Skor" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                <Bar dataKey="partisipasi" name="Partisipasi (%)" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Rekap per Kelas</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-muted border-b border-border text-text-muted">
                <tr>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3 text-center">Siswa</th>
                  <th className="px-4 py-3 text-center">Partisipasi</th>
                  <th className="px-4 py-3 text-right">Rata-rata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {classStats.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-semibold text-text">
                      {c.nama} ({c.tahunAjaran})
                    </td>
                    <td className="px-4 py-3 text-center font-mono">{c.jumlahSiswa}</td>
                    <td className="px-4 py-3 text-center font-mono">{c.partisipasi}%</td>
                    <td className="px-4 py-3 text-right font-mono font-bold">{c.rataRata}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Rekap per Mata Pelajaran</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-muted border-b border-border text-text-muted">
                <tr>
                  <th className="px-4 py-3">Mata Pelajaran</th>
                  <th className="px-4 py-3 text-center">Asesmen</th>
                  <th className="px-4 py-3 text-right">Rata-rata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {subjectStats.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-semibold text-text">
                      [{s.kode}] {s.nama}
                    </td>
                    <td className="px-4 py-3 text-center font-mono">{s.jumlahAsesmen}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold">{s.rataRata}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
