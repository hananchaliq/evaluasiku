import type {
  AdminDashboardData,
  GuruDashboardData,
  NotificationItem,
  Profile,
  Role,
  SiswaDashboardData,
} from "@/types/database";

export const DEMO_PROFILES: Record<Role, Profile> = {
  siswa: {
    id: "00000000-0000-0000-0000-000000000003",
    nama: "Nadia Putri Pratama",
    email: "nadia.putri@siswa.evaluasiku.sch.id",
    role: "siswa",
    kelas: "XI IPA 2",
  },
  guru: {
    id: "00000000-0000-0000-0000-000000000002",
    nama: "Budi Santoso, S.Pd.",
    email: "budi.santoso@guru.evaluasiku.sch.id",
    role: "guru",
    kelas: "Pengampu Matematika & Informatika",
  },
  admin: {
    id: "00000000-0000-0000-0000-000000000001",
    nama: "Ratna Dewi Kartika",
    email: "admin@evaluasiku.sch.id",
    role: "admin",
    kelas: "Administrator Sekolah",
  },
};

export function getNotificationsForRole(role: Role): NotificationItem[] {
  if (role === "siswa") {
    return [
      {
        id: "n-1",
        judul: "Asesmen Baru Dijadwalkan",
        pesan: "Kuis Turunan Fungsi (Matematika) dibuka hingga besok pukul 20.00 WIB.",
        waktu: "15 menit lalu",
        dibaca: false,
        tipe: "info",
      },
      {
        id: "n-2",
        judul: "Nilai Sudah Keluar",
        pesan: "Nilai Ulangan Harian Basis Data telah dipublikasikan: 88 (Tuntas).",
        waktu: "2 jam lalu",
        dibaca: false,
        tipe: "sukses",
      },
      {
        id: "n-3",
        judul: "Pengingat Tenggat",
        pesan: "Tugas Esai Teks Argumentasi berakhir dalam 2 hari.",
        waktu: "Kemarin",
        dibaca: true,
        tipe: "peringatan",
      },
    ];
  }

  if (role === "guru") {
    return [
      {
        id: "n-g1",
        judul: "12 Jawaban Esai Menunggu Koreksi",
        pesan: "Asesmen Tengah Semester Pemrograman Web kelas XI RPL 1.",
        waktu: "20 menit lalu",
        dibaca: false,
        tipe: "peringatan",
      },
      {
        id: "n-g2",
        judul: "Asesmen Selesai",
        pesan: "34 dari 34 siswa kelas XI IPA 2 telah mengumpulkan Kuis Logaritma.",
        waktu: "3 jam lalu",
        dibaca: true,
        tipe: "sukses",
      },
    ];
  }

  return [
    {
      id: "n-a1",
      judul: "3 Akun Baru Perlu Penempatan Kelas",
      pesan: "Siswa pindahan semester genap belum terhubung ke rombongan belajar.",
      waktu: "10 menit lalu",
      dibaca: false,
      tipe: "peringatan",
    },
    {
      id: "n-a2",
      judul: "Sinkronisasi Tahun Ajaran",
      pesan: "Tahun Ajaran 2026/2027 Semester Ganjil berstatus aktif.",
      waktu: "1 hari lalu",
      dibaca: true,
      tipe: "info",
    },
  ];
}

export async function getSiswaDashboardData(
  overrideProfile?: Partial<Profile>
): Promise<SiswaDashboardData> {
  return {
    profile: { ...DEMO_PROFILES.siswa, ...overrideProfile },
    motivasi:
      "Konsistensi kecil setiap hari jauh lebih berdampak daripada belajar terburu-buru menjelang ujian.",
    summary: {
      rataRataNilai: 86.4,
      asesmenSelesai: 18,
      asesmenAkanDatang: 4,
      streakBelajarHari: 9,
    },
    asesmenMendatang: [
      {
        id: "as-1",
        judul: "Kuis Turunan Fungsi Aljabar",
        mapel: "Matematika Wajib",
        tipe: "Kuis",
        tenggat: "Besok, 20:00 WIB",
        durasiMenit: 45,
        status: "Tersedia",
      },
      {
        id: "as-2",
        judul: "Ulangan Harian Hukum Newton & Usaha",
        mapel: "Fisika",
        tipe: "Ujian",
        tenggat: "Kam, 4 Des • 10:00 WIB",
        durasiMenit: 60,
        status: "Segera",
      },
      {
        id: "as-3",
        judul: "Analisis Teks Editorial",
        mapel: "Bahasa Indonesia",
        tipe: "Tugas",
        tenggat: "Sab, 6 Des • 23:59 WIB",
        durasiMenit: 40,
        status: "Tersedia",
      },
      {
        id: "as-4",
        judul: "Evaluasi Algoritma & Struktur Data",
        mapel: "Informatika",
        tipe: "Kuis",
        tenggat: "Sen, 8 Des • 09:00 WIB",
        durasiMenit: 50,
        status: "Segera",
      },
    ],
    progresNilai: [
      { bulan: "Jul", nilai: 78, mapel: "Semua" },
      { bulan: "Agu", nilai: 81, mapel: "Semua" },
      { bulan: "Sep", nilai: 83, mapel: "Semua" },
      { bulan: "Okt", nilai: 85, mapel: "Semua" },
      { bulan: "Nov", nilai: 87, mapel: "Semua" },
      { bulan: "Des", nilai: 89, mapel: "Semua" },
      { bulan: "Jul", nilai: 76, mapel: "Matematika Wajib" },
      { bulan: "Agu", nilai: 79, mapel: "Matematika Wajib" },
      { bulan: "Sep", nilai: 82, mapel: "Matematika Wajib" },
      { bulan: "Okt", nilai: 80, mapel: "Matematika Wajib" },
      { bulan: "Nov", nilai: 86, mapel: "Matematika Wajib" },
      { bulan: "Des", nilai: 88, mapel: "Matematika Wajib" },
      { bulan: "Jul", nilai: 80, mapel: "Fisika" },
      { bulan: "Agu", nilai: 77, mapel: "Fisika" },
      { bulan: "Sep", nilai: 79, mapel: "Fisika" },
      { bulan: "Okt", nilai: 84, mapel: "Fisika" },
      { bulan: "Nov", nilai: 83, mapel: "Fisika" },
      { bulan: "Des", nilai: 85, mapel: "Fisika" },
      { bulan: "Jul", nilai: 82, mapel: "Informatika" },
      { bulan: "Agu", nilai: 85, mapel: "Informatika" },
      { bulan: "Sep", nilai: 88, mapel: "Informatika" },
      { bulan: "Okt", nilai: 90, mapel: "Informatika" },
      { bulan: "Nov", nilai: 91, mapel: "Informatika" },
      { bulan: "Des", nilai: 93, mapel: "Informatika" },
    ],
    penguasaanTopik: [
      { topik: "Logika & Algoritma", skor: 92, kategori: "Kuat" },
      { topik: "Matriks & Vektor", skor: 88, kategori: "Kuat" },
      { topik: "Teks Argumentasi", skor: 85, kategori: "Kuat" },
      { topik: "Termodinamika", skor: 72, kategori: "Perlu Ditingkatkan" },
      { topik: "Stoikiometri", skor: 68, kategori: "Perlu Ditingkatkan" },
    ],
    hasilTerbaru: [
      {
        id: "res-1",
        judul: "Ulangan Harian Basis Data Relasional",
        mapel: "Informatika",
        tanggal: "29 Nov 2026",
        skor: 92,
        kkm: 75,
        status: "Tuntas",
      },
      {
        id: "res-2",
        judul: "Kuis Trigonometri Lanjutan",
        mapel: "Matematika Wajib",
        tanggal: "26 Nov 2026",
        skor: 86,
        kkm: 75,
        status: "Tuntas",
      },
      {
        id: "res-3",
        judul: "Evaluasi Reaksi Redoks",
        mapel: "Kimia",
        tanggal: "22 Nov 2026",
        skor: 71,
        kkm: 75,
        status: "Remedial",
      },
      {
        id: "res-4",
        judul: "Reading Comprehension: Analytical",
        mapel: "Bahasa Inggris",
        tanggal: "18 Nov 2026",
        skor: 89,
        kkm: 75,
        status: "Tuntas",
      },
    ],
    rekomendasiBelajar: [
      {
        id: "rec-1",
        topik: "Stoikiometri & Konsep Mol",
        mapel: "Kimia",
        skorSaatIni: 68,
        saran: "Ulangi latihan penyetaraan reaksi dan konversi massa ke mol (10 soal terpandu).",
        estimasiMenit: 25,
      },
      {
        id: "rec-2",
        topik: "Hukum I & II Termodinamika",
        mapel: "Fisika",
        skorSaatIni: 72,
        saran: "Pelajari diagram P-V dan tanda usaha (W) pada proses isotermal serta isobarik.",
        estimasiMenit: 20,
      },
      {
        id: "rec-3",
        topik: "Aplikasi Turunan Nilai Maksimum",
        mapel: "Matematika Wajib",
        skorSaatIni: 76,
        saran: "Latihan soal cerita optimasi luas dan volume sebelum kuis besok.",
        estimasiMenit: 15,
      },
    ],
    tenggatKalender: [
      { tanggal: 2, judul: "Kuis Turunan Fungsi", mapel: "Matematika" },
      { tanggal: 4, judul: "UH Hukum Newton", mapel: "Fisika" },
      { tanggal: 6, judul: "Tugas Teks Editorial", mapel: "B. Indonesia" },
      { tanggal: 8, judul: "Evaluasi Algoritma", mapel: "Informatika" },
    ],
  };
}

export async function getGuruDashboardData(
  overrideProfile?: Partial<Profile>
): Promise<GuruDashboardData> {
  return {
    profile: { ...DEMO_PROFILES.guru, ...overrideProfile },
    summary: {
      kelasDiampu: 5,
      asesmenAktif: 4,
      perluDikoreksi: 12,
      rataRataKelas: 82.6,
    },
    asesmenBerjalan: [
      {
        id: "g-as-1",
        judul: "Kuis Turunan Fungsi Aljabar",
        kelas: "XI IPA 2",
        mapel: "Matematika Wajib",
        status: "Aktif",
        pengumpul: 29,
        totalSiswa: 34,
        tenggat: "2 Des 2026",
      },
      {
        id: "g-as-2",
        judul: "ATS Pemrograman Web Dasar",
        kelas: "XI RPL 1",
        mapel: "Informatika",
        status: "Aktif",
        pengumpul: 31,
        totalSiswa: 32,
        tenggat: "3 Des 2026",
      },
      {
        id: "g-as-3",
        judul: "Ulangan Harian Matriks",
        kelas: "XI IPA 1",
        mapel: "Matematika Wajib",
        status: "Selesai",
        pengumpul: 35,
        totalSiswa: 35,
        tenggat: "28 Nov 2026",
      },
      {
        id: "g-as-4",
        judul: "Evaluasi Akhir Semester Ganjil",
        kelas: "XI IPA 2",
        mapel: "Matematika Wajib",
        status: "Draft",
        pengumpul: 0,
        totalSiswa: 34,
        tenggat: "12 Des 2026",
      },
    ],
    distribusiNilai: [
      { rentang: "0–59", jumlah: 8 },
      { rentang: "60–69", jumlah: 14 },
      { rentang: "70–79", jumlah: 32 },
      { rentang: "80–89", jumlah: 48 },
      { rentang: "90–100", jumlah: 26 },
    ],
    perbandinganKelas: [
      { kelas: "XI IPA 1", rataRata: 84.5 },
      { kelas: "XI IPA 2", rataRata: 82.1 },
      { kelas: "XI IPS 1", rataRata: 78.4 },
      { kelas: "XI RPL 1", rataRata: 86.2 },
      { kelas: "XI TKJ 1", rataRata: 81.8 },
    ],
    butirSoalTersulit: [
      {
        id: "q-1",
        kode: "MTK-11-042",
        ringkasan: "Menentukan titik stasioner fungsi kubik dengan parameter k",
        mapel: "Matematika Wajib",
        persenBenar: 34,
      },
      {
        id: "q-2",
        kode: "INF-11-019",
        ringkasan: "Kompleksitas waktu algoritma pencarian biner bersarang",
        mapel: "Informatika",
        persenBenar: 41,
      },
      {
        id: "q-3",
        kode: "MTK-11-038",
        ringkasan: "Aplikasi turunan untuk optimasi biaya produksi minimum",
        mapel: "Matematika Wajib",
        persenBenar: 47,
      },
    ],
    siswaPerluPerhatian: [
      {
        id: "st-1",
        nama: "Rizky Ramadhan",
        kelas: "XI IPA 2",
        alasan: "Nilai turun 14 poin & belum kumpul kuis",
        rataRata: 64,
      },
      {
        id: "st-2",
        nama: "Siti Nurhaliza",
        kelas: "XI IPS 1",
        alasan: "2 asesmen berturut-turut di bawah KKM",
        rataRata: 68,
      },
      {
        id: "st-3",
        nama: "Dimas Pratama",
        kelas: "XI TKJ 1",
        alasan: "Belum mengumpulkan tugas praktik",
        rataRata: 70,
      },
    ],
    antreanKoreksi: [
      {
        id: "gr-1",
        siswa: "Aulia Rahmawati",
        kelas: "XI RPL 1",
        asesmen: "ATS Pemrograman Web Dasar",
        jumlahEsai: 4,
        dikumpulkan: "18 menit lalu",
      },
      {
        id: "gr-2",
        siswa: "Bagas Mahendra",
        kelas: "XI RPL 1",
        asesmen: "ATS Pemrograman Web Dasar",
        jumlahEsai: 4,
        dikumpulkan: "35 menit lalu",
      },
      {
        id: "gr-3",
        siswa: "Clara Wijaya",
        kelas: "XI IPA 2",
        asesmen: "Kuis Turunan Fungsi Aljabar",
        jumlahEsai: 2,
        dikumpulkan: "1 jam lalu",
      },
    ],
  };
}

export async function getAdminDashboardData(
  overrideProfile?: Partial<Profile>
): Promise<AdminDashboardData> {
  return {
    profile: { ...DEMO_PROFILES.admin, ...overrideProfile },
    summary: {
      totalSiswa: 648,
      totalGuru: 42,
      totalKelas: 21,
      asesmenBulanIni: 58,
    },
    aktivitasHarian: [
      { hari: "Sen", pengerjaan: 184, login: 410 },
      { hari: "Sel", pengerjaan: 235, login: 468 },
      { hari: "Rab", pengerjaan: 210, login: 442 },
      { hari: "Kam", pengerjaan: 290, login: 515 },
      { hari: "Jum", pengerjaan: 262, login: 489 },
      { hari: "Sab", pengerjaan: 140, login: 302 },
      { hari: "Min", pengerjaan: 95, login: 215 },
    ],
    rataRataPerKelas: [
      { kelas: "X-A", rataRata: 80.5 },
      { kelas: "X-B", rataRata: 82.1 },
      { kelas: "XI IPA 1", rataRata: 85.4 },
      { kelas: "XI IPA 2", rataRata: 83.2 },
      { kelas: "XI RPL 1", rataRata: 86.7 },
      { kelas: "XII IPA 1", rataRata: 87.9 },
    ],
    penggunaTerbaru: [
      {
        id: "u-1",
        nama: "Drs. Hendra Wijaya",
        email: "hendra.wijaya@guru.evaluasiku.sch.id",
        role: "guru",
        kelasAtauMapel: "Fisika",
        status: "Aktif",
        dibuat: "Hari ini",
      },
      {
        id: "u-2",
        nama: "Farhan Hakim",
        email: "farhan.hakim@siswa.evaluasiku.sch.id",
        role: "siswa",
        kelasAtauMapel: "XI IPA 2",
        status: "Aktif",
        dibuat: "Kemarin",
      },
      {
        id: "u-3",
        nama: "Meilani Putri",
        email: "meilani.putri@siswa.evaluasiku.sch.id",
        role: "siswa",
        kelasAtauMapel: "Belum ditetapkan",
        status: "Menunggu",
        dibuat: "2 hari lalu",
      },
      {
        id: "u-4",
        nama: "Anisa Fitriani, M.Pd.",
        email: "anisa.fitriani@guru.evaluasiku.sch.id",
        role: "guru",
        kelasAtauMapel: "Bahasa Indonesia",
        status: "Aktif",
        dibuat: "3 hari lalu",
      },
    ],
    logAktivitas: [
      {
        id: "log-1",
        aktor: "Ratna Dewi Kartika",
        aksi: "menambahkan akun guru",
        target: "Drs. Hendra Wijaya",
        waktu: "12 menit lalu",
      },
      {
        id: "log-2",
        aktor: "Budi Santoso, S.Pd.",
        aksi: "mempublikasikan asesmen",
        target: "Kuis Turunan Fungsi Aljabar",
        waktu: "1 jam lalu",
      },
      {
        id: "log-3",
        aktor: "Sistem",
        aksi: "menyelesaikan pencadangan otomatis",
        target: "Basis Data Nilai Semester Ganjil",
        waktu: "4 jam lalu",
      },
      {
        id: "log-4",
        aktor: "Anisa Fitriani, M.Pd.",
        aksi: "mengimpor 25 soal ke bank soal",
        target: "Bahasa Indonesia Kelas XI",
        waktu: "Kemarin",
      },
    ],
    kesehatanData: [
      {
        id: "hk-1",
        label: "Siswa belum masuk kelas",
        jumlah: 3,
        tingkat: "peringatan",
      },
      {
        id: "hk-2",
        label: "Guru tanpa penugasan mapel",
        jumlah: 0,
        tingkat: "aman",
      },
      {
        id: "hk-3",
        label: "Asesmen tanpa butir soal",
        jumlah: 1,
        tingkat: "peringatan",
      },
      {
        id: "hk-4",
        label: "Integritas RLS & akun aktif",
        jumlah: 100,
        tingkat: "aman",
      },
    ],
  };
}
