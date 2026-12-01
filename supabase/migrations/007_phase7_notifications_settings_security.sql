-- ============================================================================
-- EvaluasiKu — Fase 7: Notifikasi, Engagement, Pengaturan, Index & Keamanan
-- ============================================================================

-- 1. Preferensi Pengguna
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  notif_in_app BOOLEAN NOT NULL DEFAULT TRUE,
  notif_email BOOLEAN NOT NULL DEFAULT FALSE,
  notif_telegram BOOLEAN NOT NULL DEFAULT FALSE,
  telegram_chat_id TEXT,
  bahasa TEXT NOT NULL DEFAULT 'id' CHECK (bahasa IN ('id', 'en')),
  leaderboard_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Pengaturan Sekolah (Singleton Admin)
CREATE TABLE IF NOT EXISTS public.school_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_sekolah TEXT NOT NULL DEFAULT 'SMA/SMK EvaluasiKu',
  logo_url TEXT,
  tahun_ajaran_aktif TEXT NOT NULL DEFAULT '2026/2027',
  default_kkm INTEGER NOT NULL DEFAULT 75 CHECK (default_kkm BETWEEN 0 AND 100),
  default_proctoring_mode TEXT NOT NULL DEFAULT 'standar' CHECK (
    default_proctoring_mode IN ('nonaktif', 'standar', 'ketat')
  ),
  leaderboard_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Pengumuman Kelas dari Guru
CREATE TABLE IF NOT EXISTS public.class_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  guru_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  judul TEXT NOT NULL,
  isi TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Lencana Engagement Siswa
CREATE TABLE IF NOT EXISTS public.student_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  siswa_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kode TEXT NOT NULL,
  nama TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (siswa_id, kode)
);

-- 5. Log Aktivitas Keamanan Penting
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aktor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  aksi TEXT NOT NULL,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Indeks Performa Query
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_assessments_status_window
  ON public.assessments (status, mulai, selesai)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_submissions_assessment_siswa
  ON public.submissions (assessment_id, siswa_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, dibaca, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_questions_filter
  ON public.questions (subject_id, tingkat, status)
  WHERE deleted_at IS NULL;

-- ============================================================================
-- RLS untuk Tabel Baru Fase 7
-- ============================================================================
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_preferences_own" ON public.user_preferences
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "school_settings_select_auth" ON public.school_settings
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "school_settings_admin_manage" ON public.school_settings
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "class_announcements_select_auth" ON public.class_announcements
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "class_announcements_guru_admin_manage" ON public.class_announcements
  FOR ALL USING (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() = 'admin' OR guru_id = auth.uid()
  );

CREATE POLICY "student_badges_select" ON public.student_badges
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "security_audit_logs_admin_select" ON public.security_audit_logs
  FOR SELECT USING (public.current_user_role() = 'admin');

CREATE POLICY "security_audit_logs_insert_auth" ON public.security_audit_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
