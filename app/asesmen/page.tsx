import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GuruAsesmenView } from "@/components/asesmen/GuruAsesmenView";
import { SiswaAsesmenView } from "@/components/asesmen/SiswaAsesmenView";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function AsesmenContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell
      profile={profile}
      title={profile.role === "siswa" ? "Asesmen Saya" : "Asesmen"}
      breadcrumb={profile.role === "siswa" ? "Siswa / Asesmen" : "Guru / Asesmen"}
    >
      {profile.role === "siswa" ? (
        <SiswaAsesmenView profile={profile} />
      ) : (
        <GuruAsesmenView profile={profile} />
      )}
    </DashboardShell>
  );
}

export default function AsesmenPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <AsesmenContent />
    </Suspense>
  );
}
