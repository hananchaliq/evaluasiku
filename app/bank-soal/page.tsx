import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BankSoalClientView } from "@/components/bank-soal/BankSoalClientView";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { getCurrentSessionProfile } from "@/lib/auth-session";

async function BankSoalContent() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <DashboardShell profile={profile} title="Bank Soal" breadcrumb="Guru / Bank Soal">
      <BankSoalClientView profile={profile} />
    </DashboardShell>
  );
}

export default function BankSoalPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <BankSoalContent />
    </Suspense>
  );
}
