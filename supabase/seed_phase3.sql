-- ============================================================================
-- EvaluasiKu — Seed Tambahan Fase 3 (Contoh Asesmen Terjadwal & Berlangsung)
-- ============================================================================
-- Jalankan setelah 003_phase3_assessments.sql jika ingin mengisi contoh pengaturan.
-- Di Mode Demo Lokal, data awal otomatis dimuat dari services/phase3.service.ts.

SELECT public.sync_assessment_statuses();
