-- ============================================================================
-- EvaluasiKu — Seed Produksi Minimal Fase 7
-- ============================================================================

INSERT INTO public.school_settings (
  id,
  nama_sekolah,
  tahun_ajaran_aktif,
  default_kkm,
  default_proctoring_mode,
  leaderboard_enabled
)
VALUES (
  1,
  'SMA/SMK EvaluasiKu Nusantara',
  '2026/2027',
  75,
  'standar',
  TRUE
)
ON CONFLICT (id) DO NOTHING;
