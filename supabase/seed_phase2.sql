-- ============================================================================
-- EvaluasiKu — Seed Tambahan Fase 2 (Kode Mapel, KKM, Topik Pembelajaran)
-- ============================================================================

UPDATE public.subjects SET kode = 'MAT', kkm = 75 WHERE nama = 'Matematika';
UPDATE public.subjects SET kode = 'BIN', kkm = 78 WHERE nama = 'Bahasa Indonesia';
UPDATE public.subjects SET kode = 'BIG', kkm = 75 WHERE nama = 'Bahasa Inggris';
UPDATE public.subjects SET kode = 'FIS', kkm = 75 WHERE nama = 'Fisika';
UPDATE public.subjects SET kode = 'KIM', kkm = 75 WHERE nama = 'Kimia';
UPDATE public.subjects SET kode = 'BIO', kkm = 76 WHERE nama = 'Biologi';
UPDATE public.subjects SET kode = 'INF', kkm = 80 WHERE nama = 'Informatika';
UPDATE public.subjects SET kode = 'EKO', kkm = 75 WHERE nama = 'Ekonomi';

INSERT INTO public.topics (subject_id, nama, deskripsi)
SELECT s.id, t.nama, t.deskripsi
FROM public.subjects s
JOIN (VALUES
  ('Matematika', 'Limit Fungsi Aljabar', 'Konsep limit, substitusi langsung, dan pemfaktoran.'),
  ('Matematika', 'Turunan & Integral', 'Turunan fungsi aljabar, nilai stasioner, dan integral tentu.'),
  ('Fisika', 'Kinematika Gerak Lurus', 'GLB, GLBB, dan analisis grafik kecepatan terhadap waktu.'),
  ('Informatika', 'Algoritma & Pemrograman', 'Struktur kontrol, fungsi, dan kompleksitas dasar.'),
  ('Bahasa Indonesia', 'Teks Argumentasi & Karya Ilmiah', 'Struktur argumen, kohesi, dan kaidah kebahasaan.')
) AS t(subject_nama, nama, deskripsi)
  ON s.nama = t.subject_nama
ON CONFLICT (subject_id, nama) DO NOTHING;
