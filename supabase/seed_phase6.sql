-- ============================================================================
-- EvaluasiKu — Seed Tambahan Fase 6 (Soal Latihan Mandiri)
-- ============================================================================

UPDATE public.questions
SET allow_practice = TRUE
WHERE tingkat IN ('mudah', 'sedang')
  AND status = 'aktif';
