-- ============================================================================
-- EvaluasiKu — Seed Tambahan Fase 4
-- ============================================================================
-- Menormalkan status submission lama 'proses' menjadi 'berlangsung' jika ada.

UPDATE public.submissions
SET status = 'berlangsung'
WHERE status = 'proses';
