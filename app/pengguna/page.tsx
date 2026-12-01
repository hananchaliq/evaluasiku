import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PenggunaClientView } from "@/components/master/PenggunaClientView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function PenggunaContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell profile={profile} title="Manajemen Pengguna" breadcrumb="Admin / Pengguna">
      <PenggunaClientView currentRole={profile.role} />
    </DashboardShell>
  );
}

export default function PenggunaPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <PenggunaContent />
    </Suspense>
  );
}
