import { Suspense } from "react";
import { redirect } from "next/navigation";
import { KerjakanAsesmenView } from "@/components/asesmen/KerjakanAsesmenView";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function KerjakanContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }
  const { id } = await params;

  return <KerjakanAsesmenView assessmentId={id} profile={profile} />;
}

export default function KerjakanAsesmenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <KerjakanContent params={params} />
    </Suspense>
  );
}
