import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { NilaiClientView } from "@/components/nilai/NilaiClientView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function NilaiContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell
      profile={profile}
      title={profile.role === "siswa" ? "Nilai & Progres" : "Nilai & Koreksi"}
      breadcrumb={profile.role === "siswa" ? "Siswa / Nilai" : "Guru / Nilai"}
    >
      <NilaiClientView profile={profile} />
    </DashboardShell>
  );
}

export default function NilaiPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <NilaiContent />
    </Suspense>
  );
}
