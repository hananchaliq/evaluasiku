"use client";

import * as React from "react";
import {
  INITIAL_CLASSES,
  INITIAL_QUESTIONS,
  INITIAL_SUBJECTS,
  INITIAL_TOPICS,
  INITIAL_USERS,
} from "@/services/phase2.service";
import type {
  BankQuestionItem,
  ManagedClass,
  ManagedUser,
  SubjectItem,
  TopicItem,
} from "@/types/database";

const STORAGE_KEY = "evaluasiku_phase2_v1";

export interface Phase2State {
  users: ManagedUser[];
  classes: ManagedClass[];
  subjects: SubjectItem[];
  topics: TopicItem[];
  questions: BankQuestionItem[];
}

const DEFAULT_STATE: Phase2State = {
  users: INITIAL_USERS,
  classes: INITIAL_CLASSES,
  subjects: INITIAL_SUBJECTS,
  topics: INITIAL_TOPICS,
  questions: INITIAL_QUESTIONS,
};

export function usePhase2Store() {
  const [state, setState] = React.useState<Phase2State>(DEFAULT_STATE);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(() => {
    setLoading(true);
    setError(null);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Phase2State>;
        setState({
          users: parsed.users ?? INITIAL_USERS,
          classes: parsed.classes ?? INITIAL_CLASSES,
          subjects: parsed.subjects ?? INITIAL_SUBJECTS,
          topics: parsed.topics ?? INITIAL_TOPICS,
          questions: parsed.questions ?? INITIAL_QUESTIONS,
        });
      } else {
        setState(DEFAULT_STATE);
      }
    } catch {
      setError("Gagal memuat data lokal EvaluasiKu.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(loadData, 180);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const updateState = React.useCallback(
    (updater: (prev: Phase2State) => Phase2State) => {
      setState((prev) => {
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

  return { state, updateState, loading, error, retry: loadData };
}
