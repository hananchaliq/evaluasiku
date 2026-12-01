-- ============================================================================
-- EvaluasiKu — Seed Data Dummy Realistis (SMA/SMK Indonesia)
-- Catatan: Untuk tabel profiles, pastikan UUID sesuai dengan user di auth.users.
-- ============================================================================

INSERT INTO public.subjects (id, nama) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Matematika Wajib'),
  ('11111111-1111-1111-1111-111111111102', 'Fisika'),
  ('11111111-1111-1111-1111-111111111103', 'Kimia'),
  ('11111111-1111-1111-1111-111111111104', 'Bahasa Indonesia'),
  ('11111111-1111-1111-1111-111111111105', 'Bahasa Inggris'),
  ('11111111-1111-1111-1111-111111111106', 'Informatika')
ON CONFLICT (nama) DO NOTHING;

INSERT INTO public.classes (id, nama, tahun_ajaran) VALUES
  ('22222222-2222-2222-2222-222222222201', 'XI IPA 1', '2026/2027'),
  ('22222222-2222-2222-2222-222222222202', 'XI IPA 2', '2026/2027'),
  ('22222222-2222-2222-2222-222222222203', 'XI IPS 1', '2026/2027'),
  ('22222222-2222-2222-2222-222222222204', 'XI RPL 1', '2026/2027'),
  ('22222222-2222-2222-2222-222222222205', 'XI TKJ 1', '2026/2027')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (id, subject_id, tipe, isi, opsi, kunci, topik, tingkat) VALUES
  (
    '33333333-3333-3333-3333-333333333301',
    '11111111-1111-1111-1111-111111111101',
    'pilihan_ganda',
    'Turunan pertama dari f(x) = 3x^3 - 4x^2 + 5x - 2 adalah...',
    '["9x^2 - 8x + 5", "9x^2 - 4x + 5", "6x^2 - 8x + 5", "9x^2 - 8x - 2"]'::jsonb,
    '9x^2 - 8x + 5',
    'Turunan Fungsi Aljabar',
    'mudah'
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    '11111111-1111-1111-1111-111111111106',
    'pilihan_ganda',
    'Kompleksitas waktu rata-rata algoritma pencarian biner (Binary Search) pada array terurut berukuran n adalah...',
    '["O(1)", "O(log n)", "O(n)", "O(n log n)"]'::jsonb,
    'O(log n)',
    'Logika & Algoritma',
    'sedang'
  ),
  (
    '33333333-3333-3333-3333-333333333303',
    '11111111-1111-1111-1111-111111111102',
    'uraian',
    'Jelaskan perbedaan proses isotermal dan isobarik pada Hukum I Termodinamika beserta contoh penerapannya.',
    NULL,
    NULL,
    'Termodinamika',
    'sulit'
  )
ON CONFLICT (id) DO NOTHING;
