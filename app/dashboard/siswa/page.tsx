import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SiswaDashboardView } from "@/components/dashboard/SiswaDashboardView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { getSiswaDashboardData } from "@/services/dashboard.service";

async function SiswaDashboardContent() {
  const profile = await getCurrentSessionProfile();

  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "siswa") {
    redirect(`/dashboard/${profile.role}`);
  }

  const data = await getSiswaDashboardData(profile);

  return (
    <DashboardShell
      profile={data.profile}
      title="Dashboard Siswa"
      breadcrumb="Ringkasan Belajar"
    >
      <SiswaDashboardView data={data} />
    </DashboardShell>
  );
}

export default function SiswaDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <SiswaDashboardContent />
    </Suspense>
  );
}
