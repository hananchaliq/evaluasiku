-- ============================================================================
-- EvaluasiKu — Fase 4: Pengerjaan Asesmen, Autosave, Ketahanan & Log Integritas
-- ============================================================================

-- 1. Perbarui tabel SUBMISSIONS
ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_status_check;

ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_status_check CHECK (
    status IN ('berlangsung', 'dikumpulkan', 'dinilai')
  );

ALTER TABLE public.submissions
  ALTER COLUMN status SET DEFAULT 'berlangsung';

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS question_order JSONB,
  ADD COLUMN IF NOT EXISTS option_seeds JSONB,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS active_session_token TEXT,
  ADD COLUMN IF NOT EXISTS violation_count INTEGER NOT NULL DEFAULT 0;

-- 2. Perbarui tabel ANSWERS
ALTER TABLE public.answers
  ADD COLUMN IF NOT EXISTS ragu BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS waktu_dijawab TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 3. Tabel Log Peristiwa Pengerjaan & Integritas (submission_events)
CREATE TABLE IF NOT EXISTS public.submission_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (
    jenis IN (
      'mulai',
      'pindah_tab',
      'keluar_layar_penuh',
      'offline',
      'online',
      'kumpulkan',
      'waktu_habis'
    )
  ),
  detail TEXT,
  waktu TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS submission_events_submission_idx
  ON public.submission_events (submission_id, waktu DESC);

-- ============================================================================
-- RLS untuk SUBMISSION_EVENTS
-- ============================================================================
ALTER TABLE public.submission_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "submission_events_select" ON public.submission_events
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'guru')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_events.submission_id
        AND s.siswa_id = auth.uid()
    )
  );

CREATE POLICY "submission_events_insert_own" ON public.submission_events
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_events.submission_id
        AND s.siswa_id = auth.uid()
        AND s.status = 'berlangsung'
    )
  );
