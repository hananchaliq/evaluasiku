-- ============================================================================
-- EvaluasiKu — Fase 2: Master Data, Bank Soal, Revisi & Kebijakan RLS
-- ============================================================================

-- 1. Lengkapi tabel PROFILES (status aktif & soft delete)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 2. Lengkapi tabel CLASSES (wali kelas & soft delete)
ALTER TABLE public.classes
  ADD COLUMN IF NOT EXISTS wali_kelas_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 3. Lengkapi tabel SUBJECTS (kode mapel, KKM default & soft delete)
ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS kode TEXT,
  ADD COLUMN IF NOT EXISTS kkm INTEGER NOT NULL DEFAULT 75 CHECK (kkm BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS subjects_kode_unique_idx
  ON public.subjects (kode)
  WHERE kode IS NOT NULL AND deleted_at IS NULL;

-- 4. Tabel Guru Pengampu per Kelas & Mapel
CREATE TABLE IF NOT EXISTS public.class_subject_teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  guru_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (class_id, subject_id)
);

-- 5. Tabel Topik Pembelajaran
CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  deskripsi TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, nama)
);

-- 6. Lengkapi tabel QUESTIONS untuk 6 tipe soal, status draf/arsip, berbagi sekolah & media
ALTER TABLE public.questions
  DROP CONSTRAINT IF EXISTS questions_tipe_check;

ALTER TABLE public.questions
  ADD CONSTRAINT questions_tipe_check CHECK (
    tipe IN (
      'pilihan_ganda',
      'pilihan_ganda_kompleks',
      'benar_salah',
      'isian_singkat',
      'menjodohkan',
      'uraian'
    )
  );

ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS bobot NUMERIC(6,2) NOT NULL DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS pembahasan TEXT,
  ADD COLUMN IF NOT EXISTS estimasi_menit INTEGER NOT NULL DEFAULT 2 CHECK (estimasi_menit > 0),
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('draf', 'aktif', 'arsip')),
  ADD COLUMN IF NOT EXISTS is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS media_url TEXT,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 7. Tabel Tag Soal
CREATE TABLE IF NOT EXISTS public.question_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  UNIQUE (question_id, tag)
);

-- 8. Tabel Opsi Jawaban Terstruktur (mendukung PG, PG Kompleks, Benar/Salah, Menjodohkan)
CREATE TABLE IF NOT EXISTS public.question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  kode TEXT NOT NULL,
  teks TEXT NOT NULL,
  pasangan_teks TEXT,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  urutan INTEGER NOT NULL DEFAULT 1
);

-- 9. Tabel Riwayat Revisi Soal
CREATE TABLE IF NOT EXISTS public.question_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  snapshot JSONB NOT NULL,
  edited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  catatan_revisi TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Kebijakan RLS untuk Tabel Baru & Pembaruan RLS Questions
-- ============================================================================
ALTER TABLE public.class_subject_teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_versions ENABLE ROW LEVEL SECURITY;

-- CLASS_SUBJECT_TEACHERS
CREATE POLICY "cst_select_authenticated" ON public.class_subject_teachers
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "cst_admin_manage" ON public.class_subject_teachers
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- TOPICS
CREATE POLICY "topics_select_authenticated" ON public.topics
  FOR SELECT USING (auth.uid() IS NOT NULL AND deleted_at IS NULL);

CREATE POLICY "topics_guru_admin_manage" ON public.topics
  FOR ALL USING (public.current_user_role() IN ('admin', 'guru'))
  WITH CHECK (public.current_user_role() IN ('admin', 'guru'));

-- QUESTIONS (perbarui agar guru bisa melihat soal sendiri + soal yang dibagikan sekolah, namun hanya mengubah miliknya)
DROP POLICY IF EXISTS "questions_guru_admin_select" ON public.questions;
CREATE POLICY "questions_guru_admin_select" ON public.questions
  FOR SELECT USING (
    deleted_at IS NULL
    AND (
      public.current_user_role() = 'admin'
      OR (
        public.current_user_role() = 'guru'
        AND (guru_id = auth.uid() OR is_shared = TRUE)
      )
    )
  );

DROP POLICY IF EXISTS "questions_guru_admin_manage" ON public.questions;
CREATE POLICY "questions_guru_admin_manage" ON public.questions
  FOR ALL USING (
    public.current_user_role() = 'admin'
    OR (public.current_user_role() = 'guru' AND guru_id = auth.uid())
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR (public.current_user_role() = 'guru' AND guru_id = auth.uid())
  );

-- QUESTION_TAGS
CREATE POLICY "question_tags_select" ON public.question_tags
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_tags.question_id
        AND q.deleted_at IS NULL
        AND (
          public.current_user_role() = 'admin'
          OR (public.current_user_role() = 'guru' AND (q.guru_id = auth.uid() OR q.is_shared = TRUE))
        )
    )
  );

CREATE POLICY "question_tags_manage" ON public.question_tags
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_tags.question_id
        AND (public.current_user_role() = 'admin' OR q.guru_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_tags.question_id
        AND (public.current_user_role() = 'admin' OR q.guru_id = auth.uid())
    )
  );

-- QUESTION_OPTIONS
CREATE POLICY "question_options_select" ON public.question_options
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_options.question_id
        AND q.deleted_at IS NULL
        AND (
          public.current_user_role() = 'admin'
          OR (public.current_user_role() = 'guru' AND (q.guru_id = auth.uid() OR q.is_shared = TRUE))
        )
    )
  );

CREATE POLICY "question_options_manage" ON public.question_options
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_options.question_id
        AND (public.current_user_role() = 'admin' OR q.guru_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_options.question_id
        AND (public.current_user_role() = 'admin' OR q.guru_id = auth.uid())
    )
  );

-- QUESTION_VERSIONS
CREATE POLICY "question_versions_select" ON public.question_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_versions.question_id
        AND (
          public.current_user_role() = 'admin'
          OR (public.current_user_role() = 'guru' AND (q.guru_id = auth.uid() OR q.is_shared = TRUE))
        )
    )
  );

CREATE POLICY "question_versions_insert" ON public.question_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_versions.question_id
        AND (public.current_user_role() = 'admin' OR q.guru_id = auth.uid())
    )
  );

-- ============================================================================
-- Supabase Storage Bucket untuk Gambar Soal (maks 2MB, PNG/JPEG/WEBP)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'question-media',
  'question-media',
  TRUE,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "question_media_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'question-media');

CREATE POLICY "question_media_guru_admin_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'question-media'
    AND public.current_user_role() IN ('admin', 'guru')
  );

CREATE POLICY "question_media_guru_admin_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'question-media'
    AND public.current_user_role() IN ('admin', 'guru')
  );
