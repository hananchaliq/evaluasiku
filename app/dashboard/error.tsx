"use client";

import { ErrorState } from "@/components/ui/StateViews";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl p-6">
      <ErrorState
        title="Gagal memuat dashboard"
        description="Terjadi gangguan saat mengambil data dashboard. Silakan coba muat ulang."
        onRetry={reset}
      />
    </div>
  );
}
