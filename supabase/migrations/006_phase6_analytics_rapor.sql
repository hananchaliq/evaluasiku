-- ============================================================================
-- EvaluasiKu — Fase 6: Analisis, Rapor, Rekomendasi Belajar & SQL Views/RPC
-- ============================================================================

-- 1. Tandai soal di Bank Soal yang boleh digunakan untuk latihan mandiri siswa
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS allow_practice BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Tabel Target Belajar Pribadi Siswa
CREATE TABLE IF NOT EXISTS public.student_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  siswa_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  target_skor INTEGER NOT NULL CHECK (target_skor BETWEEN 0 AND 100),
  catatan TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (siswa_id, subject_id)
);

-- 3. Tabel Catatan Guru untuk Rapor Perkembangan Siswa
CREATE TABLE IF NOT EXISTS public.teacher_report_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  siswa_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  guru_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  periode TEXT NOT NULL DEFAULT 'Semester Ganjil 2026/2027',
  catatan TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (siswa_id, periode)
);

-- ============================================================================
-- RLS untuk Tabel Baru Fase 6
-- ============================================================================
ALTER TABLE public.student_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_report_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "student_targets_own_or_guru_admin" ON public.student_targets
  FOR SELECT USING (
    siswa_id = auth.uid() OR public.current_user_role() IN ('admin', 'guru')
  );

CREATE POLICY "student_targets_siswa_manage" ON public.student_targets
  FOR ALL USING (siswa_id = auth.uid())
  WITH CHECK (siswa_id = auth.uid());

CREATE POLICY "teacher_report_notes_select" ON public.teacher_report_notes
  FOR SELECT USING (
    siswa_id = auth.uid() OR public.current_user_role() IN ('admin', 'guru')
  );

CREATE POLICY "teacher_report_notes_guru_admin_manage" ON public.teacher_report_notes
  FOR ALL USING (public.current_user_role() IN ('admin', 'guru'))
  WITH CHECK (public.current_user_role() IN ('admin', 'guru'));

-- Izinkan siswa membaca soal latihan mandiri (tanpa kunci rahasia ujian aktif)
CREATE POLICY "questions_practice_siswa_select" ON public.questions
  FOR SELECT USING (
    allow_practice = TRUE
    AND deleted_at IS NULL
    AND status = 'aktif'
    AND auth.uid() IS NOT NULL
  );

-- ============================================================================
-- SQL Views & RPC Agregasi Analisis (Server-Side)
-- ============================================================================
CREATE OR REPLACE VIEW public.v_assessment_summary AS
SELECT
  a.id AS assessment_id,
  a.judul,
  a.subject_id,
  COUNT(s.id) AS jumlah_peserta,
  COALESCE(ROUND(AVG(s.skor)::numeric, 1), 0) AS rata_rata,
  COALESCE(ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY s.skor)::numeric, 1), 0) AS median,
  COALESCE(ROUND(STDDEV_POP(s.skor)::numeric, 1), 0) AS simpangan_baku,
  COALESCE(
    ROUND(
      (COUNT(*) FILTER (WHERE s.skor >= COALESCE(st.kkm, 75))::numeric / NULLIF(COUNT(s.id), 0)) * 100,
      1
    ),
    0
  ) AS persen_tuntas
FROM public.assessments a
LEFT JOIN public.assessment_settings st ON st.assessment_id = a.id
LEFT JOIN public.submissions s ON s.assessment_id = a.id AND s.skor IS NOT NULL
WHERE a.deleted_at IS NULL
GROUP BY a.id, a.judul, a.subject_id, st.kkm;

CREATE OR REPLACE VIEW public.v_school_class_summary AS
SELECT
  c.id AS class_id,
  c.nama AS nama_kelas,
  c.tahun_ajaran,
  COUNT(DISTINCT cm.profile_id) AS total_anggota,
  COUNT(DISTINCT s.id) AS total_pengumpulan,
  COALESCE(ROUND(AVG(s.skor)::numeric, 1), 0) AS rata_rata_skor
FROM public.classes c
LEFT JOIN public.class_members cm ON cm.class_id = c.id
LEFT JOIN public.submissions s ON s.siswa_id = cm.profile_id AND s.skor IS NOT NULL
WHERE c.deleted_at IS NULL
GROUP BY c.id, c.nama, c.tahun_ajaran;

CREATE OR REPLACE FUNCTION public.rpc_question_item_analysis(p_assessment_id UUID)
RETURNS TABLE (
  question_id UUID,
  total_jawaban BIGINT,
  jumlah_benar BIGINT,
  tingkat_kesukaran NUMERIC
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    aq.question_id,
    COUNT(ans.id) AS total_jawaban,
    COUNT(ans.id) FILTER (WHERE ans.is_correct = TRUE) AS jumlah_benar,
    COALESCE(
      ROUND(
        (COUNT(ans.id) FILTER (WHERE ans.is_correct = TRUE)::numeric / NULLIF(COUNT(ans.id), 0)),
        2
      ),
      0
    ) AS tingkat_kesukaran
  FROM public.assessment_questions aq
  LEFT JOIN public.submissions s ON s.assessment_id = aq.assessment_id
  LEFT JOIN public.answers ans ON ans.submission_id = s.id AND ans.question_id = aq.question_id
  WHERE aq.assessment_id = p_assessment_id
  GROUP BY aq.question_id;
$$;
