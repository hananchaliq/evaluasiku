import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AdminLaporanView } from "@/components/laporan/AdminLaporanView";
import { GuruLaporanView } from "@/components/laporan/GuruLaporanView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/StateViews";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function LaporanContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell
      profile={profile}
      title={profile.role === "admin" ? "Laporan Sekolah" : "Analisis & Rapor"}
      breadcrumb={profile.role === "admin" ? "Admin / Laporan" : "Guru / Laporan"}
    >
      {profile.role === "admin" ? (
        <AdminLaporanView />
      ) : profile.role === "guru" ? (
        <GuruLaporanView profile={profile} />
      ) : (
        <ErrorState
          title="Akses Terbatas"
          description="Silakan buka halaman Progres Saya untuk melihat laporan belajar Anda."
        />
      )}
    </DashboardShell>
  );
}

export default function LaporanPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <LaporanContent />
    </Suspense>
  );
}
