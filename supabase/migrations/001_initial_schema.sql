-- ============================================================================
-- EvaluasiKu — Skema Database Awal & Kebijakan Row Level Security (RLS)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tabel Profil Pengguna (terhubung ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'guru', 'siswa')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Kelas
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Anggota Kelas (Guru & Siswa)
CREATE TABLE IF NOT EXISTS public.class_members (
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, profile_id)
);

-- 4. Mata Pelajaran
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Asesmen
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  judul TEXT NOT NULL,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  guru_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tipe TEXT NOT NULL CHECK (tipe IN ('kuis', 'tugas', 'ujian')),
  mulai TIMESTAMPTZ NOT NULL,
  selesai TIMESTAMPTZ NOT NULL,
  durasi INTEGER NOT NULL CHECK (durasi > 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'aktif', 'selesai')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Bank Soal
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  guru_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  tipe TEXT NOT NULL CHECK (tipe IN ('pilihan_ganda', 'isian', 'uraian')),
  isi TEXT NOT NULL,
  opsi JSONB,
  kunci TEXT,
  topik TEXT NOT NULL,
  tingkat TEXT NOT NULL CHECK (tingkat IN ('mudah', 'sedang', 'sulit')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Relasi Asesmen <-> Soal
CREATE TABLE IF NOT EXISTS public.assessment_questions (
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  urutan INTEGER NOT NULL DEFAULT 1,
  bobot NUMERIC(5,2) NOT NULL DEFAULT 1.0,
  PRIMARY KEY (assessment_id, question_id)
);

-- 8. Pengumpulan Asesmen (Submissions)
CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  siswa_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skor NUMERIC(5,2),
  status TEXT NOT NULL DEFAULT 'proses' CHECK (status IN ('proses', 'dikumpulkan', 'dinilai')),
  submitted_at TIMESTAMPTZ,
  UNIQUE (assessment_id, siswa_id)
);

-- 9. Jawaban Siswa
CREATE TABLE IF NOT EXISTS public.answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  jawaban TEXT,
  skor_butir NUMERIC(5,2),
  is_correct BOOLEAN,
  UNIQUE (submission_id, question_id)
);

-- 10. Notifikasi
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  judul TEXT NOT NULL,
  pesan TEXT NOT NULL,
  tipe TEXT NOT NULL DEFAULT 'info' CHECK (tipe IN ('info', 'peringatan', 'sukses')),
  dibaca BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Helper Function untuk membaca role pengguna saat ini
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- ============================================================================
-- Aktifkan RLS di semua tabel
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Kebijakan PROFILES
CREATE POLICY "profiles_select_own_or_admin_guru" ON public.profiles
  FOR SELECT USING (
    id = auth.uid() OR public.current_user_role() IN ('admin', 'guru')
  );

CREATE POLICY "profiles_admin_manage" ON public.profiles
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- Kebijakan CLASSES & SUBJECTS (baca untuk semua user login, kelola oleh admin)
CREATE POLICY "classes_select_authenticated" ON public.classes
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "classes_admin_manage" ON public.classes
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "subjects_select_authenticated" ON public.subjects
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "subjects_admin_manage" ON public.subjects
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- Kebijakan CLASS_MEMBERS
CREATE POLICY "class_members_select" ON public.class_members
  FOR SELECT USING (
    profile_id = auth.uid() OR public.current_user_role() IN ('admin', 'guru')
  );

CREATE POLICY "class_members_admin_manage" ON public.class_members
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- Kebijakan ASSESSMENTS
CREATE POLICY "assessments_select_role" ON public.assessments
  FOR SELECT USING (
    public.current_user_role() = 'admin'
    OR guru_id = auth.uid()
    OR (
      status IN ('aktif', 'selesai')
      AND EXISTS (
        SELECT 1 FROM public.class_members cm
        WHERE cm.class_id = assessments.class_id AND cm.profile_id = auth.uid()
      )
    )
  );

CREATE POLICY "assessments_guru_admin_manage" ON public.assessments
  FOR ALL USING (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  );

-- Kebijakan QUESTIONS (hanya admin & guru yang dapat melihat kunci jawaban)
CREATE POLICY "questions_guru_admin_select" ON public.questions
  FOR SELECT USING (public.current_user_role() IN ('admin', 'guru'));

CREATE POLICY "questions_guru_admin_manage" ON public.questions
  FOR ALL USING (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  );

-- Kebijakan ASSESSMENT_QUESTIONS
CREATE POLICY "assessment_questions_select" ON public.assessment_questions
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'guru')
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      JOIN public.class_members cm ON cm.class_id = a.class_id
      WHERE a.id = assessment_questions.assessment_id
        AND cm.profile_id = auth.uid()
        AND a.status = 'aktif'
    )
  );

CREATE POLICY "assessment_questions_guru_admin_manage" ON public.assessment_questions
  FOR ALL USING (public.current_user_role() IN ('admin', 'guru'))
  WITH CHECK (public.current_user_role() IN ('admin', 'guru'));

-- Kebijakan SUBMISSIONS
CREATE POLICY "submissions_select_own_or_guru_admin" ON public.submissions
  FOR SELECT USING (
    siswa_id = auth.uid()
    OR public.current_user_role() IN ('admin', 'guru')
  );

CREATE POLICY "submissions_siswa_insert_update" ON public.submissions
  FOR INSERT WITH CHECK (siswa_id = auth.uid());

CREATE POLICY "submissions_update_role" ON public.submissions
  FOR UPDATE USING (
    siswa_id = auth.uid() OR public.current_user_role() IN ('admin', 'guru')
  );

-- Kebijakan ANSWERS
CREATE POLICY "answers_select_own_or_guru_admin" ON public.answers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = answers.submission_id
        AND (s.siswa_id = auth.uid() OR public.current_user_role() IN ('admin', 'guru'))
    )
  );

CREATE POLICY "answers_insert_own" ON public.answers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = answers.submission_id AND s.siswa_id = auth.uid()
    )
  );

CREATE POLICY "answers_update_guru_admin" ON public.answers
  FOR UPDATE USING (public.current_user_role() IN ('admin', 'guru'));

-- Kebijakan NOTIFICATIONS
CREATE POLICY "notifications_own_select" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "notifications_own_update" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid());
