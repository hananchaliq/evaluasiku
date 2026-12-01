import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { KoreksiManualView } from "@/components/nilai/KoreksiManualView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function KoreksiContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell
      profile={profile}
      title="Koreksi Manual Esai"
      breadcrumb="Guru / Nilai / Koreksi"
    >
      <KoreksiManualView profile={profile} />
    </DashboardShell>
  );
}

export default function KoreksiPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <KoreksiContent />
    </Suspense>
  );
}
