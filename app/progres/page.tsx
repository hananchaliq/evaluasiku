import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SiswaProgresView } from "@/components/progres/SiswaProgresView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function ProgresContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell
      profile={profile}
      title="Progres & Latihan Mandiri"
      breadcrumb="Siswa / Progres"
    >
      <SiswaProgresView profile={profile} />
    </DashboardShell>
  );
}

export default function ProgresPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <ProgresContent />
    </Suspense>
  );
}
