import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { KelasClientView } from "@/components/master/KelasClientView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function KelasContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell profile={profile} title="Kelas & Rombongan Belajar" breadcrumb="Master / Kelas">
      <KelasClientView currentRole={profile.role} />
    </DashboardShell>
  );
}

export default function KelasPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <KelasContent />
    </Suspense>
  );
}
