"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import type { Role } from "@/types/database";

const PREFS_KEY = "evaluasiku_phase7_prefs_v1";
const SCHOOL_KEY = "evaluasiku_phase7_school_v1";
const NOTIFS_KEY = "evaluasiku_phase7_notifs_v1";
const ANNOUNCEMENTS_KEY = "evaluasiku_phase7_announcements_v1";

export interface LiveNotification {
  id: string;
  judul: string;
  pesan: string;
  waktu: string;
  dibaca: boolean;
  tipe: "info" | "peringatan" | "sukses";
  href: string;
}

export interface UserPreferences {
  notifInApp: boolean;
  notifEmail: boolean;
  notifTelegram: boolean;
  telegramChatId: string;
  bahasa: "id" | "en";
  leaderboardOptIn: boolean;
}

export interface SchoolSettings {
  namaSekolah: string;
  logoUrl: string;
  tahunAjaranAktif: string;
  defaultKkm: number;
  defaultProctoringMode: "nonaktif" | "standar" | "ketat";
  leaderboardEnabled: boolean;
}

export interface ClassAnnouncement {
  id: string;
  judul: string;
  isi: string;
  guruNama: string;
  createdAt: string;
}

const DEFAULT_PREFS: UserPreferences = {
  notifInApp: true,
  notifEmail: false,
  notifTelegram: false,
  telegramChatId: "",
  bahasa: "id",
  leaderboardOptIn: true,
};

const DEFAULT_SCHOOL: SchoolSettings = {
  namaSekolah: "SMA/SMK EvaluasiKu Nusantara",
  logoUrl: "",
  tahunAjaranAktif: "2026/2027",
  defaultKkm: 75,
  defaultProctoringMode: "standar",
  leaderboardEnabled: true,
};

const DEFAULT_ANNOUNCEMENTS: ClassAnnouncement[] = [
  {
    id: "ann-1",
    judul: "Persiapan Ulangan Harian Limit Fungsi",
    isi: "Silakan pelajari latihan mandiri topik Limit Fungsi Aljabar di menu Progres & Latihan sebelum ujian dimulai.",
    guruNama: "Ibu Ratna Sari, M.Pd.",
    createdAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
  },
];

function getDefaultNotifs(role: Role): LiveNotification[] {
  if (role === "siswa") {
    return [
      {
        id: "n-s1",
        judul: "Asesmen Sedang Berlangsung",
        pesan: "Ulangan Harian 1: Limit Fungsi Aljabar sudah dibuka.",
        waktu: "10 menit lalu",
        dibaca: false,
        tipe: "peringatan",
        href: "/asesmen",
      },
      {
        id: "n-s2",
        judul: "Nilai Tugas Telah Terbit",
        pesan: "Skor Tugas Algoritma & Pemrograman sudah tersedia di Buku Nilai.",
        waktu: "2 jam lalu",
        dibaca: false,
        tipe: "sukses",
        href: "/nilai",
      },
    ];
  }
  if (role === "guru") {
    return [
      {
        id: "n-g1",
        judul: "Antrean Koreksi Esai",
        pesan: "Periksa jawaban uraian siswa yang baru dikumpulkan.",
        waktu: "15 menit lalu",
        dibaca: false,
        tipe: "info",
        href: "/nilai/koreksi",
      },
      {
        id: "n-g2",
        judul: "Deteksi Siswa Berisiko",
        pesan: "Ada siswa yang perlu perhatian pada analisis topik Turunan.",
        waktu: "1 jam lalu",
        dibaca: false,
        tipe: "peringatan",
        href: "/laporan",
      },
    ];
  }
  return [
    {
      id: "n-a1",
      judul: "Laporan Sekolah Siap",
      pesan: "Rekap partisipasi dan nilai per kelas telah diperbarui.",
      waktu: "30 menit lalu",
      dibaca: false,
      tipe: "info",
      href: "/laporan",
    },
  ];
}

export function usePhase7Store(role: Role = "siswa") {
  const [prefs, setPrefs] = React.useState<UserPreferences>(DEFAULT_PREFS);
  const [school, setSchool] = React.useState<SchoolSettings>(DEFAULT_SCHOOL);
  const [notifications, setNotifications] = React.useState<LiveNotification[]>(() =>
    getDefaultNotifs(role)
  );
  const [announcements, setAnnouncements] =
    React.useState<ClassAnnouncement[]>(DEFAULT_ANNOUNCEMENTS);

  React.useEffect(() => {
    try {
      const p = window.localStorage.getItem(PREFS_KEY);
      if (p) setPrefs(JSON.parse(p) as UserPreferences);
      const s = window.localStorage.getItem(SCHOOL_KEY);
      if (s) setSchool(JSON.parse(s) as SchoolSettings);
      const n = window.localStorage.getItem(`${NOTIFS_KEY}_${role}`);
      if (n) setNotifications(JSON.parse(n) as LiveNotification[]);
      const a = window.localStorage.getItem(ANNOUNCEMENTS_KEY);
      if (a) setAnnouncements(JSON.parse(a) as ClassAnnouncement[]);
    } catch {
      // Ignore
    }
  }, [role]);

  // Optional Supabase Realtime subscription for notifications
  React.useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel("notifications-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload: { new: Record<string, unknown> }) => {
          const row = payload.new as {
            id?: string;
            judul?: string;
            pesan?: string;
            tipe?: "info" | "peringatan" | "sukses";
          };
          if (!row.id) return;
          setNotifications((prev) => [
            {
              id: row.id!,
              judul: row.judul ?? "Notifikasi Baru",
              pesan: row.pesan ?? "",
              waktu: "Baru saja",
              dibaca: false,
              tipe: row.tipe ?? "info",
              href: "/asesmen",
            },
            ...prev,
          ]);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const updatePrefs = (next: UserPreferences) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const updateSchool = (next: SchoolSettings) => {
    setSchool(next);
    try {
      window.localStorage.setItem(SCHOOL_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const markNotifRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, dibaca: true } : n));
      try {
        window.localStorage.setItem(`${NOTIFS_KEY}_${role}`, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const markAllRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, dibaca: true }));
      try {
        window.localStorage.setItem(`${NOTIFS_KEY}_${role}`, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const addAnnouncement = (item: Omit<ClassAnnouncement, "id" | "createdAt">) => {
    const created: ClassAnnouncement = {
      ...item,
      id: `ann-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setAnnouncements((prev) => {
      const next = [created, ...prev];
      try {
        window.localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  return {
    prefs,
    updatePrefs,
    school,
    updateSchool,
    notifications,
    markNotifRead,
    markAllRead,
    announcements,
    addAnnouncement,
  };
}
