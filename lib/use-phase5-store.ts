"use client";

import * as React from "react";
import type { GradeAuditLogItem, GradingRubric } from "@/types/database";

const RUBRICS_KEY = "evaluasiku_phase5_rubrics_v1";
const AUDIT_LOGS_KEY = "evaluasiku_phase5_audit_logs_v1";

const DEFAULT_RUBRICS: GradingRubric[] = [
  {
    questionId: "q-6",
    kriteria: [
      {
        id: "krit-1",
        nama: "Penentuan Titik Potong & Batas Integral",
        bobotMaks: 10,
        levels: [
          { label: "Lengkap", skor: 10, deskripsi: "Titik potong x=-2 dan x=2 tepat." },
          { label: "Sebagian", skor: 5, deskripsi: "Rumus benar namun salah hitung batas." },
          { label: "Kurang", skor: 0, deskripsi: "Tidak menentukan batas integral." },
        ],
      },
      {
        id: "krit-2",
        nama: "Hasil Akhir Integral Tentu",
        bobotMaks: 10,
        levels: [
          { label: "Tepat", skor: 10, deskripsi: "Hasil 32/3 satuan luas benar." },
          { label: "Mendekati", skor: 6, deskripsi: "Langkah integral benar, salah aritmetika." },
          { label: "Salah", skor: 0, deskripsi: "Tidak menyelesaikan integral." },
        ],
      },
    ],
  },
];

export function usePhase5Store() {
  const [rubrics, setRubrics] = React.useState<GradingRubric[]>(DEFAULT_RUBRICS);
  const [auditLogs, setAuditLogs] = React.useState<GradeAuditLogItem[]>([]);

  React.useEffect(() => {
    try {
      const rRaw = window.localStorage.getItem(RUBRICS_KEY);
      if (rRaw) setRubrics(JSON.parse(rRaw) as GradingRubric[]);
      const aRaw = window.localStorage.getItem(AUDIT_LOGS_KEY);
      if (aRaw) setAuditLogs(JSON.parse(aRaw) as GradeAuditLogItem[]);
    } catch {
      // Ignore
    }
  }, []);

  const saveRubric = React.useCallback((rubric: GradingRubric) => {
    setRubrics((prev) => {
      const next = [
        rubric,
        ...prev.filter((r) => r.questionId !== rubric.questionId),
      ];
      try {
        window.localStorage.setItem(RUBRICS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const appendAuditLog = React.useCallback(
    (entry: Omit<GradeAuditLogItem, "id" | "createdAt">) => {
      const newLog: GradeAuditLogItem = {
        ...entry,
        id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => {
        const next = [newLog, ...prev];
        try {
          window.localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    },
    []
  );

  return { rubrics, auditLogs, saveRubric, appendAuditLog };
}
