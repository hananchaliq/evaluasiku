"use client";

import * as React from "react";
import { computeAssessmentTotalScore } from "@/lib/grading-engine";
import type {
  AnswerRecord,
  BankQuestionItem,
  ManagedAssessment,
  StudentSubmissionRecord,
  SubmissionEventType,
} from "@/types/database";

const SUBMISSIONS_KEY = "evaluasiku_phase4_submissions_v1";
const OFFLINE_QUEUE_KEY = "evaluasiku_phase4_offline_queue_v1";

interface OfflineQueueItem {
  submissionId: string;
  assessmentId: string;
  questionId: string;
  jawaban: string;
  ragu: boolean;
}

export function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function computeObjectiveScore(
  assessment: ManagedAssessment,
  questions: BankQuestionItem[],
  answers: Record<string, AnswerRecord>
): { skor: number; hasEssay: boolean } {
  const { skor, needsManualGrading } = computeAssessmentTotalScore(
    assessment,
    questions,
    answers
  );
  return { skor, hasEssay: needsManualGrading };
}

export function usePhase4Store() {
  const [submissions, setSubmissions] = React.useState<StudentSubmissionRecord[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SUBMISSIONS_KEY);
      if (raw) {
        setSubmissions(JSON.parse(raw) as StudentSubmissionRecord[]);
      }
    } catch {
      // Ignore
    } finally {
      setLoaded(true);
    }
  }, []);

  const persistSubmissions = React.useCallback(
    (updater: (prev: StudentSubmissionRecord[]) => StudentSubmissionRecord[]) => {
      setSubmissions((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    },
    []
  );

  const enqueueOffline = React.useCallback((item: OfflineQueueItem) => {
    try {
      const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
      const list = raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
      const filtered = list.filter(
        (x) => !(x.submissionId === item.submissionId && x.questionId === item.questionId)
      );
      filtered.push(item);
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(filtered));
    } catch {
      // Ignore
    }
  }, []);

  const flushOfflineQueue = React.useCallback(async () => {
    try {
      const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw) as OfflineQueueItem[];
      if (list.length === 0) return;

      const remaining: OfflineQueueItem[] = [];
      for (const item of list) {
        try {
          const res = await fetch("/api/submissions/autosave", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item),
          });
          if (!res.ok) remaining.push(item);
        } catch {
          remaining.push(item);
        }
      }
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    } catch {
      // Ignore
    }
  }, []);

  const logEvent = React.useCallback(
    (submissionId: string, jenis: SubmissionEventType, detail?: string) => {
      persistSubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                events: [
                  {
                    id: `evt-${Date.now().toString(36)}-${Math.random()
                      .toString(36)
                      .slice(2, 5)}`,
                    jenis,
                    detail,
                    waktu: new Date().toISOString(),
                  },
                  ...s.events,
                ],
              }
            : s
        )
      );
    },
    [persistSubmissions]
  );

  return {
    submissions,
    loaded,
    persistSubmissions,
    enqueueOffline,
    flushOfflineQueue,
    logEvent,
  };
}
