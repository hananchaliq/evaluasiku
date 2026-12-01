"use client";

import { Card } from "@/components/ui/Card";
import { CountUp } from "@/components/ui/MotionPrimitives";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  helper?: string;
  icon: React.ReactNode;
  tone?: "primary" | "accent" | "success" | "danger";
}

const toneClasses = {
  primary: "bg-primary-soft text-primary",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
};

export function StatCard({
  label,
  value,
  decimals = 0,
  suffix = "",
  helper,
  icon,
  tone = "primary",
}: StatCardProps) {
  return (
    <Card interactive className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-text-muted">{label}</p>
          <p className="mt-2 font-heading text-2xl font-extrabold text-text sm:text-3xl">
            <CountUp value={value} decimals={decimals} suffix={suffix} />
          </p>
          {helper && (
            <p className="mt-1 text-xs text-text-subtle">{helper}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
            toneClasses[tone]
          )}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}
