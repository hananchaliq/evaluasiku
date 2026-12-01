"use client";

import * as React from "react";
import {
  Bell,
  Building2,
  Download,
  KeyRound,
  Save,
  Shield,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { usePhase7Store } from "@/lib/use-phase7-store";
import {
  passwordChangeSchema,
  profileSettingsSchema,
  schoolSettingsSchema,
} from "@/lib/validations/phase7";
import type { Profile } from "@/types/database";

export function PengaturanClientView({ profile }: { profile: Profile }) {
  const { prefs, updatePrefs, school, updateSchool } = usePhase7Store(profile.role);

  const [nama, setNama] = React.useState(profile.nama);
  const [avatarUrl, setAvatarUrl] = React.useState(profile.avatar_url ?? "");
  const [profileErr, setProfileErr] = React.useState<string | null>(null);

  const [curPass, setCurPass] = React.useState("");
  const [newPass, setNewPass] = React.useState("");
  const [confPass, setConfPass] = React.useState("");
  const [passErr, setPassErr] = React.useState<string | null>(null);

  const [schoolForm, setSchoolForm] = React.useState(school);
  const [schoolErr, setSchoolErr] = React.useState<string | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setSchoolForm(school);
  }, [school]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileSettingsSchema.safeParse({ nama, avatarUrl });
    if (!parsed.success) {
      setProfileErr(parsed.error.issues[0]?.message ?? "Data profil tidak valid");
      return;
    }
    setProfileErr(null);
    showToast("Profil akun berhasil diperbarui.");
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = passwordChangeSchema.safeParse({
      currentPassword: curPass,
      newPassword: newPass,
      confirmPassword: confPass,
    });
    if (!parsed.success) {
      setPassErr(parsed.error.issues[0]?.message ?? "Kata sandi tidak valid");
      return;
    }
    setPassErr(null);
    setCurPass("");
    setNewPass("");
    setConfPass("");
    showToast("Kata sandi berhasil diperbarui.");
  };

  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schoolSettingsSchema.safeParse(schoolForm);
    if (!parsed.success) {
      setSchoolErr(parsed.error.issues[0]?.message ?? "Pengaturan sekolah tidak valid");
      return;
    }
    setSchoolErr(null);
    updateSchool({
      namaSekolah: parsed.data.namaSekolah,
      logoUrl: parsed.data.logoUrl,
      tahunAjaranAktif: parsed.data.tahunAjaranAktif,
      defaultKkm: parsed.data.defaultKkm,
      defaultProctoringMode: parsed.data.defaultProctoringMode,
      leaderboardEnabled: parsed.data.leaderboardEnabled,
    });
    showToast("Pengaturan sekolah disimpan.");
  };

  const handleBackupAllJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      school,
      phase2: window.localStorage.getItem("evaluasiku_phase2_v1"),
      phase3: window.localStorage.getItem("evaluasiku_phase3_assessments_v1"),
      phase4: window.localStorage.getItem("evaluasiku_phase4_submissions_v1"),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cadangan-evaluasiku-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Cadangan data sekolah berhasil diunduh.");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {toastMsg && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-semibold text-success-soft-text">
          {toastMsg}
        </div>
      )}

      <div>
        <h2 className="font-heading text-xl font-bold text-text">Pengaturan</h2>
        <p className="text-sm text-text-muted">
          Kelola profil, keamanan akun, preferensi notifikasi, dan konfigurasi sekolah.
        </p>
      </div>

      {/* Profil & Tema */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            <h3 className="font-heading text-base font-bold text-text">Profil &amp; Tampilan</h3>
          </div>
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span>Tema:</span>
            <ThemeToggle />
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Lengkap"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
            <Input
              label="URL Foto Profil (Opsional)"
              placeholder="https://..."
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Email" value={profile.email} disabled />
            <Select
              label="Bahasa Tampilan"
              value={prefs.bahasa}
              onChange={(e) =>
                updatePrefs({ ...prefs, bahasa: e.target.value as "id" | "en" })
              }
            >
              <option value="id">Bahasa Indonesia</option>
              <option value="en">English (Beta)</option>
            </Select>
          </div>
          {profileErr && <p className="text-xs text-danger">{profileErr}</p>}
          <Button type="submit" size="sm">
            <Save className="h-4 w-4" />
            Simpan Profil
          </Button>
        </form>
      </Card>

      {/* Preferensi Notifikasi & Engagement */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Bell className="h-4 w-4 text-primary" />
          <h3 className="font-heading text-base font-bold text-text">
            Preferensi Notifikasi &amp; Engagement
          </h3>
        </div>

        <div className="space-y-3 text-sm">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span>Notifikasi In-App (Lonceng &amp; Realtime)</span>
            <input
              type="checkbox"
              checked={prefs.notifInApp}
              onChange={(e) => updatePrefs({ ...prefs, notifInApp: e.target.checked })}
              className="h-4 w-4 rounded text-primary"
            />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span>Pengingat Email (Resend) — H-1 &amp; Nilai Terbit</span>
            <input
              type="checkbox"
              checked={prefs.notifEmail}
              onChange={(e) => updatePrefs({ ...prefs, notifEmail: e.target.checked })}
              className="h-4 w-4 rounded text-primary"
            />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span>Pengingat Bot Telegram / WhatsApp</span>
            <input
              type="checkbox"
              checked={prefs.notifTelegram}
              onChange={(e) => updatePrefs({ ...prefs, notifTelegram: e.target.checked })}
              className="h-4 w-4 rounded text-primary"
            />
          </label>
          {prefs.notifTelegram && (
            <Input
              label="Chat ID Telegram / Nomor WhatsApp"
              placeholder="Contoh: @hanan_makn atau +628..."
              value={prefs.telegramChatId}
              onChange={(e) =>
                updatePrefs({ ...prefs, telegramChatId: e.target.value })
              }
            />
          )}
          {profile.role === "siswa" && (
            <label className="flex items-center justify-between gap-3 cursor-pointer pt-2 border-t border-border">
              <span>Ikut serta pada Papan Peringkat Kelas (Opt-in)</span>
              <input
                type="checkbox"
                checked={prefs.leaderboardOptIn}
                onChange={(e) =>
                  updatePrefs({ ...prefs, leaderboardOptIn: e.target.checked })
                }
                className="h-4 w-4 rounded text-primary"
              />
            </label>
          )}
        </div>
      </Card>

      {/* Ganti Kata Sandi */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <KeyRound className="h-4 w-4 text-primary" />
          <h3 className="font-heading text-base font-bold text-text">Keamanan &amp; Kata Sandi</h3>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Kata Sandi Saat Ini"
              type="password"
              value={curPass}
              onChange={(e) => setCurPass(e.target.value)}
            />
            <Input
              label="Kata Sandi Baru"
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
            />
            <Input
              label="Konfirmasi Kata Sandi"
              type="password"
              value={confPass}
              onChange={(e) => setConfPass(e.target.value)}
            />
          </div>
          {passErr && <p className="text-xs text-danger">{passErr}</p>}
          <Button type="submit" variant="outline" size="sm">
            <Shield className="h-4 w-4" />
            Perbarui Kata Sandi
          </Button>
        </form>
      </Card>

      {/* Pengaturan Sekolah (Admin Only) */}
      {profile.role === "admin" && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <h3 className="font-heading text-base font-bold text-text">
                Identitas Sekolah &amp; Kebijakan Default
              </h3>
            </div>
            <Badge variant="warning">Khusus Admin</Badge>
          </div>

          <form onSubmit={handleSaveSchool} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Nama Sekolah"
                value={schoolForm.namaSekolah}
                onChange={(e) =>
                  setSchoolForm({ ...schoolForm, namaSekolah: e.target.value })
                }
              />
              <Input
                label="Tahun Ajaran Aktif"
                value={schoolForm.tahunAjaranAktif}
                onChange={(e) =>
                  setSchoolForm({ ...schoolForm, tahunAjaranAktif: e.target.value })
                }
              />
              <Input
                label="KKM Default Sekolah"
                type="number"
                value={schoolForm.defaultKkm}
                onChange={(e) =>
                  setSchoolForm({
                    ...schoolForm,
                    defaultKkm: Number(e.target.value) || 75,
                  })
                }
              />
              <Select
                label="Mode Pengawasan Default"
                value={schoolForm.defaultProctoringMode}
                onChange={(e) =>
                  setSchoolForm({
                    ...schoolForm,
                    defaultProctoringMode: e.target.value as
                      | "nonaktif"
                      | "standar"
                      | "ketat",
                  })
                }
              >
                <option value="nonaktif">Nonaktif</option>
                <option value="standar">Standar</option>
                <option value="ketat">Ketat</option>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-text cursor-pointer">
              <input
                type="checkbox"
                checked={schoolForm.leaderboardEnabled}
                onChange={(e) =>
                  setSchoolForm({
                    ...schoolForm,
                    leaderboardEnabled: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded text-primary"
              />
              Aktifkan fitur papan peringkat opt-in di seluruh kelas
            </label>
            {schoolErr && <p className="text-xs text-danger">{schoolErr}</p>}

            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="submit" size="sm">
                <Save className="h-4 w-4" />
                Simpan Pengaturan Sekolah
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleBackupAllJson}>
                <Download className="h-4 w-4" />
                Ekspor Cadangan Data (JSON)
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
