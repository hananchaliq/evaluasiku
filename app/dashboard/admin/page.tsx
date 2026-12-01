import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AdminDashboardView } from "@/components/dashboard/AdminDashboardView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { getAdminDashboardData } from "@/services/dashboard.service";

async function AdminDashboardContent() {
  const profile = await getCurrentSessionProfile();

  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "admin") {
    redirect(`/dashboard/${profile.role}`);
  }

  const data = await getAdminDashboardData(profile);

  return (
    <DashboardShell
      profile={data.profile}
      title="Dashboard Admin"
      breadcrumb="Administrasi Sekolah"
    >
      <AdminDashboardView data={data} />
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
