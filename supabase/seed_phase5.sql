-- ============================================================================
-- EvaluasiKu — Seed Tambahan Fase 5
-- ============================================================================
-- Pastikan kolom baru memiliki nilai default yang konsisten.

UPDATE public.assessment_settings
SET pg_kompleks_mode = COALESCE(pg_kompleks_mode, 'parsial'),
    nilai_dipublikasi = COALESCE(nilai_dipublikasi, TRUE);
