import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GuruAsesmenDetailView } from "@/components/asesmen/GuruAsesmenDetailView";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function AsesmenDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }
  const { id } = await params;

  return (
    <DashboardShell
      profile={profile}
      title="Detail & Peserta Asesmen"
      breadcrumb="Guru / Asesmen / Detail"
    >
      <GuruAsesmenDetailView assessmentId={id} profile={profile} />
    </DashboardShell>
  );
}

export default function AsesmenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <AsesmenDetailContent params={params} />
    </Suspense>
  );
}
