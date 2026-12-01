"use client";

import { motion } from "motion/react";
import Link from "next/link";
import * as React from "react";
import { Calendar, CheckCircle2, Clock, Play, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { usePhase2Store } from "@/lib/use-phase2-store";
import { usePhase3Store } from "@/lib/use-phase3-store";
import type { ManagedAssessment, Profile } from "@/types/database";

function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}h ${hours}j ${mins}m`;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")}`;
}

export function SiswaAsesmenView({ profile }: { profile: Profile }) {
  const { state: master } = usePhase2Store();
  const { assessments, loading, error, retry, serverNowMs } = usePhase3Store();

  const [tab, setTab] = React.useState<"berlangsung" | "terjadwal" | "selesai">("berlangsung");
  const [notice, setNotice] = React.useState<string | null>(null);

  const subjectMap = React.useMemo(
    () => new Map(master.subjects.map((s) => [s.id, s])),
    [master.subjects]
  );

  const myAssessments = React.useMemo(() => {
    return assessments.filter((a) => {
      if (a.status === "draf" || a.status === "diarsipkan") return false;
      if (a.targetStudentIds.includes(profile.id)) return true;
      // Match class or show all active demo assessments for siswa
      const myClasses = master.classes
        .filter((c) => c.memberIds.includes(profile.id))
        .map((c) => c.id);
      if (myClasses.length === 0) return true;
      return a.targetClassIds.some((cid) => myClasses.includes(cid));
    });
  }, [assessments, master.classes, profile.id]);

  const tabItems = React.useMemo(
    () => myAssessments.filter((a) => a.status === tab),
    [myAssessments, tab]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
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

  const canStart = (a: ManagedAssessment) => {
    const startMs = new Date(a.mulai).getTime();
    const ext = a.extensions.find((e) => e.siswaId === profile.id);
    const endMs = ext
      ? Math.max(new Date(a.selesai).getTime(), new Date(ext.extendedUntil).getTime())
      : new Date(a.selesai).getTime();
    return serverNowMs >= startMs && serverNowMs <= endMs;
  };

  return (
    <div className="space-y-5">
      {notice && (
        <div className="rounded-xl border border-primary/30 bg-primary-soft px-4 py-3 text-xs font-semibold text-primary-soft-text">
          {notice}
        </div>
      )}

      <div>
        <h2 className="font-heading text-xl font-bold text-text">Asesmen Saya</h2>
        <p className="text-sm text-text-muted">
          Jadwal ujian dan tugas disinkronkan otomatis dengan waktu server.
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-border bg-surface p-1 gap-1">
        {(
          [
            { id: "berlangsung", label: "Berlangsung" },
            { id: "terjadwal", label: "Akan Datang" },
            { id: "selesai", label: "Selesai" },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          const count = myAssessments.filter((a) => a.status === t.id).length;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active ? "text-primary-foreground" : "text-text-muted hover:text-text"
              }`}
            >
              {active && (
                <motion.div
                  layoutId="siswa-asesmen-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-primary"
                />
              )}
              <span className="relative z-10">
                {t.label} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {tabItems.length === 0 ? (
        <EmptyState
          title="Tidak ada asesmen di kategori ini"
          description="Periksa tab lain untuk melihat jadwal asesmen Anda."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tabItems.map((a) => {
            const sub = subjectMap.get(a.subjectId);
            const startMs = new Date(a.mulai).getTime();
            const endMs = new Date(a.selesai).getTime();
            const activeWindow = canStart(a);
            const myRecord = a.participants.find((p) => p.siswaId === profile.id);

            return (
              <Card key={a.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="primary">{sub?.nama ?? "Mapel"}</Badge>
                      <Badge variant="neutral">{a.jenis.toUpperCase()}</Badge>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-text-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {a.durasiMenit} mnt
                    </span>
                  </div>

                  <div>
                    <h3 className="font-heading text-base font-bold text-text">{a.judul}</h3>
                    <p className="mt-1 text-xs text-text-muted line-clamp-2">{a.instruksi}</p>
                  </div>

                  <div className="rounded-xl bg-surface-muted/70 border border-border px-3 py-2.5 text-xs flex items-center justify-between">
                    {a.status === "terjadwal" ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-text-muted">
                          <Calendar className="h-3.5 w-3.5" />
                          Mulai dalam:
                        </span>
                        <span className="font-mono font-bold text-warning-soft-text">
                          {formatCountdown(startMs, serverNowMs)}
                        </span>
                      </>
                    ) : a.status === "berlangsung" ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-text-muted">
                          <Clock className="h-3.5 w-3.5 text-primary" />
                          Sisa waktu akses:
                        </span>
                        <span className="font-mono font-bold text-primary">
                          {formatCountdown(endMs, serverNowMs)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-text-muted">
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          Nilai Akhir:
                        </span>
                        <span className="font-mono font-bold text-text">
                          {myRecord?.skor ?? "Menunggu"}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] text-text-subtle">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Pengawasan: {a.settings.proctoringMode}
                  </span>

                  {a.status !== "selesai" && (
                    <Link href={activeWindow ? `/asesmen/${a.id}/kerjakan` : "#"}>
                      <Button size="sm" disabled={!activeWindow}>
                        <Play className="h-3.5 w-3.5" />
                        {activeWindow ? "Mulai" : "Belum Dibuka"}
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
