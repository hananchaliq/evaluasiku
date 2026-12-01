import { DashboardSkeleton } from "@/components/ui/Skeleton";

export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <DashboardSkeleton />
    </div>
  );
}
