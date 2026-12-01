# EvaluasiKu — Platform Evaluasi Pembelajaran

Platform evaluasi pembelajaran sekolah berbasis web (Next.js App Router, TypeScript, Tailwind CSS, Supabase, Motion, dan Recharts).

<!--
DIAGRAM ALUR PENGGUNA (USER FLOW):

1. Pengunjung membuka Home (/) -> membaca fitur & cara kerja -> klik "Masuk"
2. Login (/login) -> sistem membaca role pengguna -> redirect otomatis:
   ├── admin -> /dashboard/admin
   ├── guru  -> /dashboard/guru
   └── siswa -> /dashboard/siswa
3. Dari dashboard, pengguna mengakses modul (Fase 2):
   ├── Guru : Bank Soal -> Buat Asesmen -> Jadwalkan -> Pantau -> Koreksi -> Analisis
   ├── Siswa: Asesmen Tersedia -> Kerjakan -> Hasil -> Pembahasan -> Rekomendasi Belajar
   └── Admin: Pengguna -> Kelas -> Mapel -> Laporan
4. Logout -> menghapus sesi -> kembali ke Home (/)
-->

## Fitur Fase 1

- **Landing / Home (`/`)**: Navbar sticky, Hero dengan mockup interaktif, Strip statistik count-up, Grid 6 fitur utama, Alur 4 langkah, Tab Untuk Siapa (Guru/Siswa/Admin), Browser Preview Dashboard, FAQ accordion, CTA, dan Footer.
- **Autentikasi & Role Guard (`/login` & `middleware.ts`)**: Validasi Zod + React Hook Form, mendukung Supabase Auth + RLS, serta fallback Mode Demo Lokal jika `.env.local` belum diisi.
- **Dashboard 3 Peran (`/dashboard/siswa`, `/dashboard/guru`, `/dashboard/admin`)**: Sidebar collapsible + mobile drawer & bottom-nav, Command Palette (`Ctrl+K`), Notifikasi, Mode Terang/Gelap, serta grafik Recharts yang di-lazy-load.

## Fitur Fase 2 — Master Data & Bank Soal

- **Admin Master Data**:
  - `/pengguna`: Tabel pengguna (cari, filter peran & kelas, sort, paginasi), tambah/edit/nonaktifkan/reset kata sandi, soft delete dengan dialog konfirmasi, serta impor massal CSV/Excel dengan pratinjau & validasi per baris.
  - `/kelas`: CRUD kelas + tahun ajaran, atur anggota siswa (multi-select), tetapkan wali kelas & guru pengampu per mapel.
  - `/mapel`: CRUD mata pelajaran, kode mapel, dan KKM default + soft delete.
- **Guru Bank Soal (`/bank-soal`)**:
  - Filter lengkap (mapel, topik, tingkat kesulitan, 6 tipe soal, tag, pembuat/dibagikan, status) dengan tampilan Kartu & Tabel.
  - Editor soal mendukung rich text, rumus LaTeX (`$...$` / `$$...$$`) via KaTeX, upload gambar (`/api/upload/question-image` -> Supabase Storage `question-media`, maks 2MB), opsi dinamis 6 tipe soal, pratinjau live tampilan siswa, riwayat revisi, duplikasi, arsip, impor CSV/Excel, ekspor Excel, serta tombol **Buat Draf AI (Gemini)** (`/api/ai/generate-question`) yang selalu menghasilkan status `draf`.
- **Database Fase 2**:
  - Migration baru: `supabase/migrations/002_phase2_master_bank_soal.sql` (tabel `topics`, `question_tags`, `question_options`, `question_versions`, `class_subject_teachers`, kolom `deleted_at`, RLS soal milik guru & berbagi sekolah, serta bucket `question-media`).
  - Seed tambahan: `supabase/seed_phase2.sql`.

## Fitur Fase 3 — Pembuatan & Penjadwalan Asesmen

- **Wizard 4 Langkah (`/asesmen` Guru)** dengan auto-save draf:
  1. **Info Dasar**: Judul, mapel, jenis (`kuis`, `tugas`, `uh`, `uts`, `uas`, `remedial`), kelas/siswa target, instruksi.
  2. **Pilih Soal**: Pilih manual dari Bank Soal atau **Susun Otomatis** berdasar komposisi Mudah/Sedang/Sulit, drag-and-drop urutan soal (`Reorder`), bobot per soal, dan total skor otomatis.
  3. **Pengaturan**: Jadwal mulai–selesai, durasi, maksimal percobaan, acak soal/opsi, KKM, mode tampilkan hasil, token akses opsional, dan mode pengawasan.
  4. **Tinjau & Terbitkan**: Ringkasan lengkap, **Pratinjau sebagai Siswa**, dan opsi Simpan Draf / Jadwalkan / Terbitkan Sekarang.
- **Tampilan Kalender & Detail (`/asesmen` & `/asesmen/[id]`)**:
  - Guru dapat beralih antara tampilan **Daftar** dan **Kalender**, menduplikasi/mengarsipkan asesmen, memantau daftar peserta, mengedit asesmen (terkunci sebagian bila sudah ada pengumpul), membuat **Asesmen Remedial** untuk siswa tertentu, dan memberikan **Perpanjangan Waktu Individual**.
- **Siswa `/asesmen` & Waktu Server (`/api/server-time`)**:
  - Tab **Berlangsung / Akan Datang / Selesai**, hitung mundur live tersinkronisasi waktu server, tombol **Mulai** aktif hanya dalam jendela waktu, serta integrasi data nyata ke Dashboard Guru & Siswa.
- **Database Fase 3**:
  - Migration baru: `supabase/migrations/003_phase3_assessments.sql` (`assessment_settings`, `assessment_targets`, `assessment_extensions`, fungsi `sync_assessment_statuses()`, dan RLS).
  - Seed tambahan: `supabase/seed_phase3.sql`.

## Fitur Fase 4 — Pengerjaan Asesmen (Sisi Siswa)

- **Layar Pra-Mulai & Antarmuka Fokus (`/asesmen/[id]/kerjakan`)**:
  - Pra-mulai menampilkan aturan, durasi, jumlah soal, cek status koneksi, penjelasan transparan log integritas, dan input token opsional.
  - Antarmuka fokus dengan timer besar tersinkronisasi waktu server (otomatis kumpulkan saat habis), indikator simpan (`Tersimpan` / `Menyimpan` / `Offline`), navigasi nomor soal (grid warna belum/terjawab/ragu-ragu + bottom sheet di mobile), dan dialog konfirmasi pengumpulan.
  - Mendukung 6 tipe soal lengkap dengan rumus LaTeX (KaTeX), gambar, menjodohkan interaktif, serta penghitung kata pada soal uraian/esai.
- **Ketahanan & Integritas Ringan**:
  - Autosave debounced ke `/api/submissions/autosave` + antrean offline (`localStorage`) yang otomatis dikirim ulang saat kembali online, serta pemulihan penuh setelah refresh/tutup tab.
  - Pengumpulan idempoten ke `/api/submissions/submit` dan penguncian sesi.
  - Acak soal & opsi per siswa (seed deterministik), satu sesi aktif per siswa, serta pencatatan peristiwa (`pindah_tab`, `keluar_layar_penuh`, `offline`/`online`, `mulai`, `kumpulkan`, `waktu_habis`) yang ditampilkan ke guru di `/asesmen/[id]`.
- **Database Fase 4**:
  - Migration baru: `supabase/migrations/004_phase4_submissions_proctoring.sql` (`submissions`, `answers`, `submission_events` + RLS).
  - Seed tambahan: `supabase/seed_phase4.sql`.

## Fitur Fase 5 — Penilaian & Koreksi

- **Penilaian Otomatis (`lib/grading-engine.ts`)**:
  - Menilai otomatis Pilihan Ganda, PG Kompleks (aturan `parsial` atau `semua_benar`), Benar/Salah, Isian Singkat (daftar kunci alternatif dipisah `|` / `;`, abaikan huruf besar/kecil & spasi), dan Menjodohkan.
- **Antrean Koreksi Manual Esai (`/nilai/koreksi`)**:
  - Tampilan 2 panel (jawaban siswa & penghitung kata | rubrik berkriteria + kunci + input skor + komentar), simpan otomatis, navigasi cepat antar siswa/soal, progres koreksi, serta tombol **Saran AI (Gemini)** (`/api/ai/grade-essay`) yang selalu berstatus `saran` dan wajib disetujui guru.
- **Buku Nilai, Re-grade & Audit Log (`/nilai`)**:
  - Tabel rekap mirip spreadsheet (sortir, filter kelas/tuntas, rata-rata/tertinggi/terendah), ekspor Excel (`.xlsx`) & Cetak PDF, publikasi nilai ke siswa, ubah kunci & re-grade otomatis, nilai tambahan, anulir soal, remedial otomatis di bawah KKM, serta **Audit Log Perubahan Nilai**.
- **Database Fase 5**:
  - Migration baru: `supabase/migrations/005_phase5_grading_rubrics.sql` (`grading_rubrics`, `grade_audit_logs`, kolom `pg_kompleks_mode`, `nilai_dipublikasi`, `annulled_question_ids`, `bonus_points` + RLS).
  - Seed tambahan: `supabase/seed_phase5.sql`.

## Fitur Fase 6 — Analisis, Rapor, & Rekomendasi Belajar

- **Guru (`/laporan`)**:
  - Analisis per asesmen (distribusi nilai Recharts, rata-rata, median, simpangan baku, persentase tuntas, waktu pengerjaan rata-rata).
  - Analisis butir soal (tingkat kesukaran $p$, daya pembeda $D$, efektivitas pengecoh, penanda soal bermasalah + saran revisi + tombol edit di Bank Soal).
  - Peta penguasaan topik (heatmap siswa × topik), tren antar asesmen, daftar siswa berisiko, serta **Rapor Perkembangan Siswa (PDF)** tunggal atau massal + ekspor Excel.
- **Siswa (`/progres`)**:
  - Tren nilai per mapel, radar penguasaan topik, perbandingan rata-rata kelas (anonim), target pribadi, dan **Latihan Soal Mandiri** dari Bank Soal tanpa mempengaruhi nilai resmi.
- **Admin (`/laporan`)**:
  - Rekap sekolah per kelas & mata pelajaran, tingkat partisipasi, grafik perbandingan, dan ekspor Excel/PDF.
- **Database Fase 6**:
  - Migration baru: `supabase/migrations/006_phase6_analytics_rapor.sql` (`allow_practice`, `student_targets`, `teacher_report_notes`, SQL Views `v_assessment_summary`, `v_school_class_summary`, RPC `rpc_question_item_analysis` + RLS).
  - Seed tambahan: `supabase/seed_phase6.sql`.

## Fitur Fase 7 — Notifikasi, Pengaturan, PWA, Keamanan & Deploy

- **Notifikasi & Engagement**: Lonceng notifikasi interaktif (tandai dibaca, tautan langsung, siap Supabase Realtime), preferensi pengingat (In-App, Email Resend, Telegram/WhatsApp), serta opt-in papan peringkat kelas.
- **Pengaturan (`/pengaturan`)**: Edit profil, ganti kata sandi, tema terang/gelap, bahasa, preferensi notifikasi, serta pengaturan sekolah & ekspor cadangan JSON untuk Admin.
- **PWA & Keamanan**: `app/manifest.ts`, service worker `public/sw.js` untuk shell statis, HTTP security headers di `next.config.ts`, rate limiter & sanitasi (`lib/security.ts`), serta indeks database.
- **Pengujian**: Unit test logika penilaian (`lib/__tests__/grading-engine.test.ts`) dan skrip Playwright E2E (`tests/e2e/evaluasiku.spec.ts`).
- **Database Fase 7**:
  - Migration baru: `supabase/migrations/007_phase7_notifications_settings_security.sql` (`user_preferences`, `school_settings`, `class_announcements`, `student_badges`, `security_audit_logs`, indeks performa + RLS).
  - Seed produksi minimal: `supabase/seed_phase7.sql`.

## Panduan Deploy (Vercel + Supabase Production)

1. **Siapkan Proyek Supabase**:
   - Jalankan migrasi secara berurutan di SQL Editor Supabase: `001` s.d. `007` di folder `supabase/migrations/`.
   - Jalankan `supabase/seed_phase7.sql` (dan `seed.sql` jika butuh data contoh awal).
   - Aktifkan Realtime pada tabel `notifications`.
2. **Variabel Lingkungan (Vercel Project Settings -> Environment Variables)**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY` *(opsional, untuk draf soal & saran koreksi esai AI)*
   - `RESEND_API_KEY` *(opsional, untuk notifikasi email)*
3. **Deploy ke Vercel**:
   - Hubungkan repositori ke Vercel, pastikan framework preset **Next.js**, install command `pnpm install`, build command `pnpm run build`, lalu klik **Deploy**.

## Panduan Singkat per Peran

- **Admin**: Kelola pengguna & impor CSV (`/pengguna`), kelas & guru pengampu (`/kelas`), mapel (`/mapel`), pantau rekap sekolah (`/laporan`), serta atur identitas & cadangan data (`/pengaturan`).
- **Guru**: Kelola Bank Soal 6 tipe + LaTeX (`/bank-soal`), buat & jadwalkan asesmen lewat wizard 4 langkah (`/asesmen`), koreksi esai 2 panel (`/nilai/koreksi`), kelola buku nilai & re-grade (`/nilai`), serta cetak rapor (`/laporan`).
- **Siswa**: Pantau jadwal dengan hitung mundur (`/asesmen`), kerjakan ujian dengan autosave & pemulihan sesi (`/asesmen/[id]/kerjakan`), lihat nilai & pembahasan (`/nilai`), serta pantau radar topik & latihan mandiri (`/progres`).

## Struktur Proyek

```text
├── app/
│   ├── api/auth/           # Endpoint demo session & logout
│   ├── dashboard/          # Redirect role + admin, guru, siswa, loading, error
│   ├── login/              # Halaman masuk 2 kolom
│   ├── asesmen/ ...        # Rute placeholder Fase 2
│   ├── globals.css         # Token desain light & dark
│   └── page.tsx            # Halaman Home
├── components/
│   ├── dashboard/          # Shell, StatCard, Views & lazy charts
│   ├── home/               # Navbar, Hero, Features, Audience, FAQ, Footer
│   ├── providers/          # ThemeProvider & MotionConfig (reducedMotion="user")
│   └── ui/                 # Button, Card, Badge, Input, Skeleton, StateViews
├── lib/
│   ├── supabase/           # Client, Server, Middleware helper
│   ├── auth-session.ts     # Pembaca sesi server-side
│   └── utils.ts            # Utilitas format tanggal & className
├── services/
│   └── dashboard.service.ts # Lapisan data seed (siap diganti query Supabase)
├── supabase/
│   ├── migrations/         # 001_initial_schema.sql (tabel + RLS)
│   └── seed.sql            # Data awal SMA/SMK Indonesia
└── types/
    └── database.ts         # Tipe TypeScript domain EvaluasiKu
```

## Cara Menjalankan Secara Lokal

1. Instal dependensi menggunakan `pnpm`:
   ```bash
   pnpm install
   ```
2. Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase Anda (opsional untuk pratinjau Mode Demo Lokal):
   ```bash
   cp .env.example .env.local
   ```
3. Jalankan migration & seed pada proyek Supabase Anda:
   - Jalankan `supabase/migrations/001_initial_schema.sql` di SQL Editor Supabase.
   - Jalankan `supabase/seed.sql` untuk mengisi mata pelajaran, kelas, dan contoh soal.
4. Jalankan server pengembangan:
   ```bash
   pnpm dev
   ```
5. Buka `http://localhost:3000`.
