-- ============================================================================
-- EvaluasiKu — Fase 5: Penilaian, Rubrik, Re-grade & Audit Log Nilai
-- ============================================================================

-- 1. Lengkapi ASSESSMENT_SETTINGS (mode PG kompleks & publikasi nilai)
ALTER TABLE public.assessment_settings
  ADD COLUMN IF NOT EXISTS pg_kompleks_mode TEXT NOT NULL DEFAULT 'parsial'
    CHECK (pg_kompleks_mode IN ('semua_benar', 'parsial')),
  ADD COLUMN IF NOT EXISTS nilai_dipublikasi BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. Lengkapi ASSESSMENTS (anulir soal & nilai tambahan)
ALTER TABLE public.assessments
  ADD COLUMN IF NOT EXISTS annulled_question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS bonus_points NUMERIC(5,2) NOT NULL DEFAULT 0;

-- 3. Lengkapi ANSWERS (komentar guru, skor rubrik, saran AI)
ALTER TABLE public.answers
  ADD COLUMN IF NOT EXISTS komentar_guru TEXT,
  ADD COLUMN IF NOT EXISTS rubric_scores JSONB,
  ADD COLUMN IF NOT EXISTS ai_suggested_score NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS ai_suggested_reason TEXT;

-- 4. Tabel Rubrik Penilaian Esai (grading_rubrics)
CREATE TABLE IF NOT EXISTS public.grading_rubrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  guru_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kriteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (question_id, guru_id)
);

-- 5. Tabel Audit Log Perubahan Nilai (grade_audit_logs)
CREATE TABLE IF NOT EXISTS public.grade_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  siswa_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  aktor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  aktor_nama TEXT NOT NULL,
  aksi TEXT NOT NULL CHECK (
    aksi IN ('koreksi_manual', 'regrade_kunci', 'nilai_tambahan', 'anulir_soal', 'publikasi')
  ),
  skor_lama NUMERIC(5,2),
  skor_baru NUMERIC(5,2),
  catatan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS grade_audit_logs_assessment_idx
  ON public.grade_audit_logs (assessment_id, created_at DESC);

-- ============================================================================
-- RLS untuk Tabel Baru Fase 5
-- ============================================================================
ALTER TABLE public.grading_rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_audit_logs ENABLE ROW LEVEL SECURITY;

-- GRADING_RUBRICS
CREATE POLICY "grading_rubrics_select" ON public.grading_rubrics
  FOR SELECT USING (public.current_user_role() IN ('admin', 'guru'));

CREATE POLICY "grading_rubrics_manage" ON public.grading_rubrics
  FOR ALL USING (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  );

-- GRADE_AUDIT_LOGS
CREATE POLICY "grade_audit_logs_select" ON public.grade_audit_logs
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'guru')
    OR siswa_id = auth.uid()
  );

CREATE POLICY "grade_audit_logs_insert" ON public.grade_audit_logs
  FOR INSERT WITH CHECK (
    public.current_user_role() IN ('admin', 'guru')
  );
