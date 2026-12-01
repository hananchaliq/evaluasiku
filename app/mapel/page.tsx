import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { MapelClientView } from "@/components/master/MapelClientView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function MapelContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell profile={profile} title="Master Mata Pelajaran" breadcrumb="Admin / Mapel">
      <MapelClientView currentRole={profile.role} />
    </DashboardShell>
  );
}

export default function MapelPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <MapelContent />
    </Suspense>
  );
}
