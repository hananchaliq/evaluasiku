"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { usePhase7Store } from "@/lib/use-phase7-store";
import type { Profile, Role } from "@/types/database";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  siswa: [
    { href: "/dashboard/siswa", label: "Ringkasan", icon: LayoutDashboard },
    { href: "/asesmen", label: "Asesmen", icon: ClipboardList },
    { href: "/nilai", label: "Nilai & Progres", icon: Award },
    { href: "/progres", label: "Progres & Latihan", icon: BarChart3 },
    { href: "/kelas", label: "Kelas Saya", icon: BookOpen },
    { href: "/pengaturan", label: "Pengaturan", icon: Settings },
  ],
  guru: [
    { href: "/dashboard/guru", label: "Ringkasan", icon: LayoutDashboard },
    { href: "/bank-soal", label: "Bank Soal", icon: BookOpen },
    { href: "/asesmen", label: "Asesmen", icon: ClipboardList },
    { href: "/nilai", label: "Nilai & Koreksi", icon: Award },
    { href: "/kelas", label: "Kelas Diampu", icon: Users },
    { href: "/laporan", label: "Laporan", icon: BarChart3 },
    { href: "/pengaturan", label: "Pengaturan", icon: Settings },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Ringkasan", icon: LayoutDashboard },
    { href: "/pengguna", label: "Pengguna", icon: Users },
    { href: "/kelas", label: "Kelas & Rombel", icon: GraduationCap },
    { href: "/mapel", label: "Mata Pelajaran", icon: BookOpen },
    { href: "/asesmen", label: "Semua Asesmen", icon: ClipboardList },
    { href: "/laporan", label: "Laporan Sekolah", icon: BarChart3 },
    { href: "/pengaturan", label: "Pengaturan", icon: Settings },
  ],
};

interface DashboardShellProps {
  profile: Profile;
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}

export function DashboardShell({
  profile,
  title,
  breadcrumb = "Dashboard",
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [avatarOpen, setAvatarOpen] = React.useState(false);
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [cmdQuery, setCmdQuery] = React.useState("");
  const [loggingOut, setLoggingOut] = React.useState(false);

  const navItems = NAV_BY_ROLE[profile.role];
  const { notifications, markNotifRead, markAllRead } = usePhase7Store(profile.role);
  const unreadCount = notifications.filter((n) => !n.dibaca).length;

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
        setAvatarOpen(false);
        setMobileDrawerOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const filteredCmdItems = navItems.filter((item) =>
    item.label.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  const initials = profile.nama
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-bg text-text">
      {/* Sidebar Desktop */}
      <aside
        className={cn(
          "no-print hidden shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out lg:flex",
          collapsed ? "w-20" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link
            href={`/dashboard/${profile.role}`}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </span>
            {!collapsed && (
              <span className="font-heading text-base font-extrabold text-text truncate">
                EvaluasiKu
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          aria-label="Menu dashboard"
          className="flex-1 space-y-1 p-3"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "bg-primary-soft text-primary-soft-text font-semibold"
                    : "text-text-muted hover:bg-surface-muted hover:text-text"
                )}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-xl bg-surface-muted p-2.5",
              collapsed && "justify-center"
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-text">
                  {profile.nama}
                </p>
                <p className="truncate text-[11px] capitalize text-text-muted">
                  {profile.role}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className={cn(
              "mt-2 flex w-full items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-xs font-medium text-danger hover:bg-danger-soft cursor-pointer transition-colors",
              collapsed && "justify-center px-0"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Drawer Sidebar Mobile */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="fixed inset-y-0 left-0 flex w-72 flex-col border-r border-border bg-surface p-4 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <span className="font-heading text-base font-extrabold">
                    EvaluasiKu
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Tutup menu"
                  className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 flex-1 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                        isActive
                          ? "bg-primary-soft text-primary-soft-text font-semibold"
                          : "text-text-muted hover:bg-surface-muted hover:text-text"
                      )}
                    >
                      <Icon className="h-4.5 w-4.5" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-danger hover:bg-danger-soft cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar</span>
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-xl border border-border p-2 text-text-muted hover:bg-surface-muted lg:hidden cursor-pointer"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-text-muted truncate">
                {breadcrumb} / <span className="capitalize">{profile.role}</span>
              </p>
              <h1 className="font-heading text-base font-bold text-text sm:text-lg truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden items-center gap-2 rounded-[var(--radius-control)] border border-border bg-bg px-3 py-1.5 text-xs text-text-muted hover:border-border-strong hover:text-text sm:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Cari menu...</span>
              <kbd className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Cari cepat"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-text-muted hover:bg-surface-muted sm:hidden cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifikasi"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setAvatarOpen(false);
                }}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-text-muted hover:bg-surface-muted hover:text-text cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-danger" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-[var(--radius-card)] border border-border bg-surface p-3 shadow-[var(--shadow-elevated)]">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="font-heading text-sm font-bold">
                      Notifikasi
                    </span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Tandai dibaca
                        </button>
                      )}
                      <Badge variant="primary">{unreadCount} baru</Badge>
                    </div>
                  </div>
                  <div className="mt-2 space-y-2 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => {
                          markNotifRead(n.id);
                          setNotifOpen(false);
                        }}
                        className={cn(
                          "block rounded-xl p-2.5 text-xs transition-colors hover:opacity-90",
                          n.dibaca ? "bg-bg" : "bg-primary-soft/60"
                        )}
                      >
                        <p className="font-semibold text-text">{n.judul}</p>
                        <p className="mt-0.5 text-text-muted">{n.pesan}</p>
                        <p className="mt-1 text-[10px] text-text-subtle">
                          {n.waktu}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />

            {/* Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAvatarOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-label="Menu akun"
                aria-expanded={avatarOpen}
                className="flex items-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface p-1 pr-2.5 hover:bg-surface-muted cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-[11px] font-bold text-primary-foreground">
                  {initials}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-text md:inline">
                  {profile.nama}
                </span>
              </button>

              {avatarOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-[var(--radius-card)] border border-border bg-surface p-2 shadow-[var(--shadow-elevated)]">
                  <div className="border-b border-border px-2.5 py-2">
                    <p className="truncate text-xs font-bold text-text">
                      {profile.nama}
                    </p>
                    <p className="truncate text-[11px] text-text-muted">
                      {profile.email}
                    </p>
                    <Badge variant="primary" className="mt-1.5 capitalize">
                      {profile.role}
                    </Badge>
                  </div>
                  <Link
                    href="/pengaturan"
                    onClick={() => setAvatarOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-text-muted hover:bg-surface-muted hover:text-text"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Pengaturan Akun
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-danger hover:bg-danger-soft cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Konten Utama */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Bottom Navigation Mobile */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="no-print fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t border-border bg-surface/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium",
                isActive ? "text-primary font-semibold" : "text-text-muted"
              )}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="truncate max-w-[70px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Command Palette Modal (Ctrl+K) */}
      <AnimatePresence>
        {cmdOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setCmdOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Pencarian cepat menu"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-elevated)]"
            >
              <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
                <Search className="h-4 w-4 text-text-subtle" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Ketik nama halaman atau modul..."
                  className="w-full bg-transparent text-sm text-text placeholder:text-text-subtle focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] text-text-muted cursor-pointer"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto p-2">
                {filteredCmdItems.length === 0 ? (
                  <p className="p-4 text-center text-xs text-text-muted">
                    Menu tidak ditemukan.
                  </p>
                ) : (
                  filteredCmdItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          setCmdOpen(false);
                          setCmdQuery("");
                          router.push(item.href);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-text hover:bg-primary-soft hover:text-primary-soft-text cursor-pointer"
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
