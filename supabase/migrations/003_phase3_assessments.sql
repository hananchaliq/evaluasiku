-- ============================================================================
-- EvaluasiKu — Fase 3: Pembuatan & Penjadwalan Asesmen + RLS
-- ============================================================================

-- 1. Perbarui tabel ASSESSMENTS untuk jenis & status lengkap
ALTER TABLE public.assessments
  DROP CONSTRAINT IF EXISTS assessments_tipe_check,
  DROP CONSTRAINT IF EXISTS assessments_status_check;

ALTER TABLE public.assessments
  ADD CONSTRAINT assessments_tipe_check CHECK (
    tipe IN ('kuis', 'tugas', 'uh', 'uts', 'uas', 'remedial')
  ),
  ADD CONSTRAINT assessments_status_check CHECK (
    status IN ('draf', 'terjadwal', 'berlangsung', 'selesai', 'diarsipkan')
  );

ALTER TABLE public.assessments
  ADD COLUMN IF NOT EXISTS instruksi TEXT,
  ADD COLUMN IF NOT EXISTS is_remedial BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS parent_assessment_id UUID REFERENCES public.assessments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 2. Tabel Pengaturan Asesmen (assessment_settings)
CREATE TABLE IF NOT EXISTS public.assessment_settings (
  assessment_id UUID PRIMARY KEY REFERENCES public.assessments(id) ON DELETE CASCADE,
  max_attempts INTEGER NOT NULL DEFAULT 1 CHECK (max_attempts >= 1),
  shuffle_questions BOOLEAN NOT NULL DEFAULT FALSE,
  shuffle_options BOOLEAN NOT NULL DEFAULT FALSE,
  kkm INTEGER NOT NULL DEFAULT 75 CHECK (kkm BETWEEN 0 AND 100),
  show_result_mode TEXT NOT NULL DEFAULT 'langsung' CHECK (
    show_result_mode IN ('langsung', 'setelah_ditutup', 'manual')
  ),
  show_explanation BOOLEAN NOT NULL DEFAULT TRUE,
  access_token TEXT,
  proctoring_mode TEXT NOT NULL DEFAULT 'nonaktif' CHECK (
    proctoring_mode IN ('nonaktif', 'standar', 'ketat')
  ),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Target Asesmen (kelas atau siswa tertentu untuk remedial)
CREATE TABLE IF NOT EXISTS public.assessment_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('kelas', 'siswa')),
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (target_type = 'kelas' AND class_id IS NOT NULL)
    OR (target_type = 'siswa' AND profile_id IS NOT NULL)
  )
);

-- 4. Tabel Perpanjangan Waktu Individual (assessment_extensions)
CREATE TABLE IF NOT EXISTS public.assessment_extensions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  siswa_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  extra_minutes INTEGER NOT NULL CHECK (extra_minutes > 0),
  extended_until TIMESTAMPTZ NOT NULL,
  reason TEXT,
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assessment_id, siswa_id)
);

-- ============================================================================
-- Fungsi Otomatis Pembaruan Status Berbasis Waktu Server (NOW())
-- ============================================================================
CREATE OR REPLACE FUNCTION public.sync_assessment_statuses()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.assessments
  SET status = 'berlangsung', updated_at = NOW()
  WHERE status = 'terjadwal'
    AND mulai <= NOW()
    AND selesai >= NOW()
    AND deleted_at IS NULL;

  UPDATE public.assessments
  SET status = 'selesai', updated_at = NOW()
  WHERE status IN ('terjadwal', 'berlangsung')
    AND selesai < NOW()
    AND deleted_at IS NULL;
END;
$$;

-- ============================================================================
-- Aktifkan RLS untuk Tabel Baru
-- ============================================================================
ALTER TABLE public.assessment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_extensions ENABLE ROW LEVEL SECURITY;

-- ASSESSMENT_SETTINGS
CREATE POLICY "assessment_settings_select" ON public.assessment_settings
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'guru')
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_settings.assessment_id
        AND a.status IN ('terjadwal', 'berlangsung', 'selesai')
    )
  );

CREATE POLICY "assessment_settings_manage" ON public.assessment_settings
  FOR ALL USING (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_settings.assessment_id AND a.guru_id = auth.uid()
    )
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_settings.assessment_id AND a.guru_id = auth.uid()
    )
  );

-- ASSESSMENT_TARGETS
CREATE POLICY "assessment_targets_select" ON public.assessment_targets
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'guru')
    OR profile_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.class_members cm
      WHERE cm.class_id = assessment_targets.class_id AND cm.profile_id = auth.uid()
    )
  );

CREATE POLICY "assessment_targets_manage" ON public.assessment_targets
  FOR ALL USING (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_targets.assessment_id AND a.guru_id = auth.uid()
    )
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_targets.assessment_id AND a.guru_id = auth.uid()
    )
  );

-- ASSESSMENT_EXTENSIONS
CREATE POLICY "assessment_extensions_select" ON public.assessment_extensions
  FOR SELECT USING (
    siswa_id = auth.uid()
    OR public.current_user_role() IN ('admin', 'guru')
  );

CREATE POLICY "assessment_extensions_manage" ON public.assessment_extensions
  FOR ALL USING (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_extensions.assessment_id AND a.guru_id = auth.uid()
    )
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_extensions.assessment_id AND a.guru_id = auth.uid()
    )
  );
