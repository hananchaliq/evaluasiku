import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function DashboardRedirectContent() {
  const profile = await getCurrentSessionProfile();

  if (!profile) {
    redirect("/login");
  }

  redirect(`/dashboard/${profile.role}`);
  return null;
}

export default function DashboardRootPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <DashboardRedirectContent />
    </Suspense>
  );
}
