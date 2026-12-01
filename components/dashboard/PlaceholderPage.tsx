import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/StateViews";
import { getCurrentSessionProfile } from "@/lib/auth-session";

interface PlaceholderPageProps {
  title: string;
  description: string;
}

async function PlaceholderContent({
  title,
  description,
}: PlaceholderPageProps) {
  const profile = await getCurrentSessionProfile();

  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell
      profile={profile}
      title={title}
      breadcrumb="Modul Fase 2"
    >
      <EmptyState
        title={`${title} Segera Hadir`}
        description={description}
        actionLabel="Kembali ke Dashboard"
        actionHref={`/dashboard/${profile.role}`}
      />
    </DashboardShell>
  );
}

export function PlaceholderModulePage(props: PlaceholderPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <PlaceholderContent {...props} />
    </Suspense>
  );
}
