import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { GuruDashboardView } from "@/components/dashboard/GuruDashboardView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { getGuruDashboardData } from "@/services/dashboard.service";

async function GuruDashboardContent() {
  const profile = await getCurrentSessionProfile();

  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "guru") {
    redirect(`/dashboard/${profile.role}`);
  }

  const data = await getGuruDashboardData(profile);

  return (
    <DashboardShell
      profile={data.profile}
      title="Dashboard Guru"
      breadcrumb="Manajemen Kelas & Asesmen"
    >
      <GuruDashboardView data={data} />
    </DashboardShell>
  );
}

export default function GuruDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <GuruDashboardContent />
    </Suspense>
  );
}
