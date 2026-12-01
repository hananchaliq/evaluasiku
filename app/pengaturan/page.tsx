import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PengaturanClientView } from "@/components/pengaturan/PengaturanClientView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function PengaturanContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell profile={profile} title="Pengaturan" breadcrumb="Akun & Sistem">
      <PengaturanClientView profile={profile} />
    </DashboardShell>
  );
}

export default function PengaturanPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <PengaturanContent />
    </Suspense>
  );
}
