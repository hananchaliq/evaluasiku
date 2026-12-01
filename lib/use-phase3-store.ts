"use client";

import * as React from "react";
import {
  buildInitialAssessments,
  computeEffectiveAssessmentStatus,
} from "@/services/phase3.service";
import type { ManagedAssessment } from "@/types/database";

const STORAGE_KEY = "evaluasiku_phase3_assessments_v1";

export function usePhase3Store() {
  const [assessments, setAssessments] = React.useState<ManagedAssessment[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = React.useState(0);
  const [nowMs, setNowMs] = React.useState(() => Date.now());

  const syncServerTime = React.useCallback(async () => {
    try {
      const t0 = Date.now();
      const res = await fetch("/api/server-time", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { serverNowMs?: number };
      if (typeof json.serverNowMs === "number") {
        const t1 = Date.now();
        const latency = Math.round((t1 - t0) / 2);
        setServerOffsetMs(json.serverNowMs + latency - t1);
      }
    } catch {
      // Fallback to 0 offset if offline
    }
  }, []);

  const loadData = React.useCallback(() => {
    setLoading(true);
    setError(null);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setAssessments(JSON.parse(raw) as ManagedAssessment[]);
      } else {
        const seed = buildInitialAssessments();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        setAssessments(seed);
      }
    } catch {
      setError("Gagal memuat daftar asesmen.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void syncServerTime();
    const timer = window.setTimeout(loadData, 160);
    return () => window.clearTimeout(timer);
  }, [loadData, syncServerTime]);

  React.useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now() + serverOffsetMs);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [serverOffsetMs]);

  const updateAssessments = React.useCallback(
    (updater: (prev: ManagedAssessment[]) => ManagedAssessment[]) => {
      setAssessments((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  const serverNowMs = nowMs;

  const syncedAssessments = React.useMemo(
    () =>
      assessments
        .filter((a) => !a.deletedAt)
        .map((a) => ({
          ...a,
          status: computeEffectiveAssessmentStatus(a, serverNowMs),
        })),
    [assessments, serverNowMs]
  );

  return {
    assessments: syncedAssessments,
    updateAssessments,
    loading,
    error,
    retry: loadData,
    serverNowMs,
  };
}
