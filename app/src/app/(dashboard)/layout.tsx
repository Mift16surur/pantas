'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  School,
  Users,
  Stethoscope,
  SlidersHorizontal,
  Pill,
  Bug,
  Download,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  UserCircle2,
  KeyRound,
  ChevronDown,
  ShieldCheck,
  UserCog,
  Building2,
} from 'lucide-react';
import { apiFetch, clearStoredAuth, getStoredToken, getStoredUser, setStoredAuth } from '@/lib/api';
import type { AuthUser, RolePermission } from '@/types';
import { cn, LEVEL_LABELS } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const ADMIN_NAV = [
  { href: '/admin', label: 'Kontrol Admin', icon: LayoutDashboard, moduleKey: 'admin' },
  { href: '/admin/users', label: 'Manajemen Akun', icon: UserCog, moduleKey: 'admin' },
  { href: '/admin/rbac', label: 'Pengaturan RBAC', icon: ShieldCheck, moduleKey: 'admin' },
  { href: '/admin/puskesmas', label: 'Profil Puskesmas', icon: Building2, moduleKey: 'admin' },
  { href: '/nakes/sekolah', label: 'Data Sekolah', icon: School, moduleKey: 'schools' },
  { href: '/nakes/siswa', label: 'Data Siswa', icon: Users, moduleKey: 'students' },
  { href: '/nakes/pemeriksaan', label: 'Pemeriksaan', icon: Stethoscope, moduleKey: 'screenings' },
  { href: '/nakes/master', label: 'Master Aturan', icon: SlidersHorizontal, moduleKey: 'masters' },
];

const NAKES_NAV = [
  { href: '/nakes', label: 'Ringkasan', icon: LayoutDashboard, moduleKey: 'dashboard' },
  { href: '/nakes/sekolah', label: 'Data Sekolah', icon: School, moduleKey: 'schools' },
  { href: '/nakes/siswa', label: 'Data Siswa', icon: Users, moduleKey: 'students' },
  { href: '/nakes/pemeriksaan', label: 'Pemeriksaan', icon: Stethoscope, moduleKey: 'screenings' },
  { href: '/nakes/master', label: 'Master Aturan', icon: SlidersHorizontal, moduleKey: 'masters' },
  { href: '/admin/puskesmas', label: 'Profil Puskesmas', icon: Building2, moduleKey: 'dashboard' },
];

const GURU_NAV = [
  { href: '/guru', label: 'Feedback Skrining', icon: LayoutDashboard, moduleKey: 'screenings' },
  { href: '/guru/ttd', label: 'Checklist TTD', icon: Pill, moduleKey: 'ttd' },
  { href: '/guru/obat-cacing', label: 'Obat Cacing TK/PAUD', icon: Bug, moduleKey: 'deworming' },
  { href: '/guru/ekspor', label: 'Ekspor Excel', icon: Download, moduleKey: 'export' },
];

const SIDEBAR_STORAGE_KEY = 'pantas_sidebar_expanded';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<RolePermission[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showEditAccountModal, setShowEditAccountModal] = useState(false);
  const [showDevModal, setShowDevModal] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const [accountForm, setAccountForm] = useState({
    name: '',
    email: '',
    currentPassword: '',
    newPassword: '',
  });
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');

  useEffect(() => {
    const token = getStoredToken();
    const storedUser = getStoredUser<AuthUser>();
    if (!token || !storedUser) {
      router.replace('/login');
      return;
    }
    setUser(storedUser);
    setExpanded(localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true');
    apiFetch<RolePermission[]>('/admin/my-permissions')
      .then(setPermissions)
      .catch(() => setPermissions([]));
  }, [router]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenEditAccount = () => {
    if (!user) return;
    setAccountForm({
      name: user.name,
      email: user.email,
      currentPassword: '',
      newPassword: '',
    });
    setAccountError('');
    setProfileMenuOpen(false);
    setShowEditAccountModal(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError('');
    setSavingAccount(true);
    try {
      const res = await apiFetch<{ message: string; token: string; user: AuthUser }>('/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          name: accountForm.name,
          email: accountForm.email,
          currentPassword: accountForm.currentPassword || undefined,
          newPassword: accountForm.newPassword || undefined,
        }),
      });
      setStoredAuth(res.token, res.user);
      setUser(res.user);
      setShowEditAccountModal(false);
      alert(res.message);
    } catch (err) {
      setAccountError((err as Error).message);
    } finally {
      setSavingAccount(false);
    }
  };

  const toggleSidebar = () => {
    setExpanded((prev) => {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(!prev));
      return !prev;
    });
  };

  const handleLogout = () => {
    clearStoredAuth();
    router.push('/login');
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6fbf9]">
        <p className="text-sm font-semibold text-teal-700">Memuat dashboard PANTAS...</p>
      </div>
    );
  }

  const rawNavItems =
    user.role === 'ADMIN' ? ADMIN_NAV : user.role === 'NAKES' ? NAKES_NAV : GURU_NAV;

  const navItems =
    user.role === 'ADMIN' || permissions.length === 0
      ? rawNavItems
      : rawNavItems.filter((item) => {
          if (item.moduleKey === 'dashboard') return true;
          const perm = permissions.find((p) => p.moduleKey === item.moduleKey);
          return perm ? perm.canView : true;
        });

  const homeItem = navItems[0] || rawNavItems[0];
  const otherItems = navItems.slice(1);
  const userInitial = user.name.trim().charAt(0).toUpperCase() || 'U';
  const cleanUserName = user.name.replace(/\s*\((Administrator|Guru UKS[^)]*|Nakes)\)\s*/gi, '').trim() || user.name;
  const userRoleLabel =
    user.role === 'ADMIN'
      ? 'Administrator'
      : user.role === 'NAKES'
      ? 'Tenaga Kesehatan'
      : 'Guru UKS';
  const isHomeActive = pathname === homeItem.href;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#dceae5] via-[#e2efea] to-[#d2e3dd]">
      {/* ===== Floating Pill Sidebar (Desktop) ===== */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 py-5 pl-5 transition-[width] duration-300 ease-out lg:block',
          expanded ? 'w-[268px]' : 'w-[104px]'
        )}
      >
        <div className="flex h-full flex-col items-stretch rounded-[2.5rem] border border-teal-200/70 bg-[#f2f8f6]/95 p-3 shadow-[0_14px_40px_-12px_rgba(15,41,36,0.22)] backdrop-blur-md">
          {/* Logo = Tombol Buka / Tutup Sidebar */}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={expanded ? 'Tutup menu' : 'Buka menu'}
            className={cn(
              'group relative flex items-center gap-3 rounded-full px-1 pt-1 text-left cursor-pointer',
              !expanded && 'justify-center'
            )}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-teal-100 bg-white p-1.5 shadow-sm transition group-hover:border-teal-300 group-hover:shadow-md group-hover:ring-4 group-hover:ring-teal-100">
              <img src="/logo-icon.png" alt="Logo PANTAS" className="h-full w-full object-contain" />
            </span>
            {expanded ? (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-extrabold tracking-tight text-teal-950">
                    PANTAS
                  </span>
                  <span className="block truncate text-[10px] font-semibold text-teal-600">
                    {user.role === 'ADMIN'
                      ? 'Panel Administrator'
                      : user.role === 'NAKES'
                      ? 'Panel Nakes Puskesmas'
                      : 'Panel Guru UKS'}
                  </span>
                </span>
                <PanelLeftClose className="h-4 w-4 shrink-0 text-teal-400 transition group-hover:text-teal-800" />
              </>
            ) : (
              <Tooltip label="Buka menu" />
            )}
          </button>

          {/* Home / Item Utama (lingkaran gelap saat aktif) */}
          <div className="mt-6">
            <SidebarLink
              href={homeItem.href}
              label={homeItem.label}
              icon={homeItem.icon}
              active={isHomeActive}
              expanded={expanded}
              primary
            />
          </div>

          {/* Grup Menu dalam Pill */}
          <div
            className={cn(
              'mt-3 flex flex-col gap-1.5 rounded-[2rem] bg-teal-900/[0.06] p-1.5',
              !expanded && 'items-center'
            )}
          >
            {otherItems.map((item) => (
              <SidebarLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                active={pathname === item.href}
                expanded={expanded}
              />
            ))}
          </div>

          <div className="flex-1" />

          {/* Info Pengembang (Klik untuk detail modal) */}
          <button
            type="button"
            onClick={() => setShowDevModal(true)}
            className={cn(
              'group relative flex items-center gap-3 rounded-full px-1 py-1 text-left transition hover:bg-emerald-500/10 cursor-pointer',
              !expanded && 'justify-center'
            )}
            title="Informasi Pengembang"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-teal-200/80 bg-white p-1.5 shadow-md ring-4 ring-white/70 transition group-hover:border-emerald-400 group-hover:shadow-[0_6px_18px_-6px_rgba(16,185,129,0.45)]">
              <img
                src="/logo-synergy.png"
                alt="Logo Synergy Dynamics"
                className="h-full w-full object-contain"
              />
            </span>
            {expanded ? (
              <span className="min-w-0 pr-2">
                <span className="block truncate text-xs font-extrabold tracking-tight text-teal-950">
                  pantas@2026
                </span>
                <span className="block truncate text-[10px] font-medium text-teal-600">
                  Info Pengembang
                </span>
              </span>
            ) : (
              <Tooltip label="pantas@2026 • Klik untuk info pengembang" />
            )}
          </button>

        </div>
      </aside>

      {/* ===== Mobile Drawer ===== */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 m-3 flex w-64 flex-col rounded-[2rem] bg-[#fbfdfc] p-4 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-teal-100 bg-white p-1">
                  <img src="/logo-icon.png" alt="Logo PANTAS" className="h-full w-full object-contain" />
                </div>
                <span className="text-lg font-extrabold text-teal-900">PANTAS</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1.5">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-full px-3 py-2 text-sm font-semibold transition-all duration-200',
                      active
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.55)]'
                        : 'text-slate-700 hover:bg-emerald-500/15 hover:text-emerald-900 hover:shadow-[0_6px_16px_-6px_rgba(16,185,129,0.35)]'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full',
                        active ? 'bg-white/15' : 'bg-teal-50'
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setShowDevModal(true);
              }}
              className="mt-4 flex w-full items-center gap-3 rounded-full border border-teal-100 bg-teal-50/70 p-2 text-left transition hover:bg-emerald-500/15 cursor-pointer"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal-100 bg-white p-1 shadow-xs">
                <img
                  src="/logo-synergy.png"
                  alt="Logo Synergy Dynamics"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-extrabold text-teal-950">
                  pantas@2026
                </span>
                <span className="block truncate text-[10px] text-teal-700">
                  Klik untuk info pengembang
                </span>
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ===== Main Content ===== */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-5 z-20 mx-4 mt-5 flex items-center justify-between gap-3 rounded-[2rem] border border-teal-200/70 bg-[#f2f8f6]/95 px-5 py-3 shadow-[0_14px_40px_-12px_rgba(15,41,36,0.20)] backdrop-blur-md lg:mx-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-full border border-teal-200 bg-white p-2 text-teal-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
                {user.role === 'ADMIN'
                  ? 'Dashboard Administrator'
                  : user.role === 'NAKES'
                  ? 'Dashboard Tenaga Kesehatan'
                  : `UKS ${user.school?.name || 'Sekolah'}`}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Pantau Anak Tumbuh Aktif Sehat
              </p>
            </div>
          </div>

          {/* Pojok Kanan Atas - Portal & Dropdown Profil */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/cek-rapor"
              className="hidden items-center justify-center rounded-full border border-teal-200/90 bg-white px-4.5 py-2.5 text-xs font-bold text-teal-900 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-gradient-to-r hover:from-emerald-600 hover:to-teal-500 hover:text-white hover:shadow-[0_10px_24px_-5px_rgba(16,185,129,0.6)] md:inline-flex"
            >
              Portal Orang Tua
            </Link>

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className={cn(
                  'group flex items-center gap-2.5 rounded-full border py-1 pl-1 pr-3.5 transition-all duration-200 cursor-pointer',
                  profileMenuOpen
                    ? 'border-emerald-500 bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-[0_10px_24px_-5px_rgba(16,185,129,0.6)]'
                    : 'border-teal-200/90 bg-white shadow-xs hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-gradient-to-r hover:from-emerald-600 hover:to-teal-500 hover:shadow-[0_10px_24px_-5px_rgba(16,185,129,0.6)]'
                )}
              >
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold shadow-sm transition-all duration-200',
                    profileMenuOpen
                      ? 'bg-white text-emerald-700'
                      : 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white group-hover:from-white group-hover:to-white group-hover:text-emerald-700'
                  )}
                >
                  {userInitial}
                </div>
                <div className="hidden max-w-[170px] text-left sm:block">
                  <p
                    className={cn(
                      'truncate text-xs font-bold transition-colors duration-200',
                      profileMenuOpen ? 'text-white' : 'text-teal-950 group-hover:text-white'
                    )}
                  >
                    {cleanUserName}
                  </p>
                  <p
                    className={cn(
                      'truncate text-[11px] font-medium transition-colors duration-200',
                      profileMenuOpen
                        ? 'text-emerald-50'
                        : 'text-teal-700 group-hover:text-emerald-50'
                    )}
                  >
                    {userRoleLabel}
                  </p>
                </div>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-all duration-200',
                    profileMenuOpen
                      ? 'rotate-180 text-white'
                      : 'text-teal-600 group-hover:text-white'
                  )}
                />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-60 overflow-hidden rounded-2xl border border-teal-200/80 bg-[#f8fbfa] p-1.5 shadow-[0_18px_40px_-10px_rgba(15,41,36,0.28)]">
                  <div className="border-b border-teal-100 px-3 py-2.5 sm:hidden">
                    <p className="truncate text-xs font-bold text-teal-950">{cleanUserName}</p>
                    <p className="truncate text-[11px] font-medium text-teal-700">
                      {userRoleLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setShowProfileModal(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-emerald-500/15 hover:text-emerald-950 cursor-pointer"
                  >
                    <UserCircle2 className="h-4 w-4 text-teal-600" />
                    Profil Saya
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenEditAccount}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-emerald-500/15 hover:text-emerald-950 cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4 text-teal-600" />
                    Edit Akun &amp; Password
                  </button>

                  <div className="my-1 border-t border-teal-100" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar (Logout)
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>

      {/* Modal Informasi Pengembang */}
      {showDevModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900">Informasi Pengembang</h3>
              <button
                type="button"
                onClick={() => setShowDevModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-teal-100 bg-teal-50/40 p-2.5 shadow-sm">
                <img
                  src="/logo-synergy.png"
                  alt="Logo Synergy Dynamics"
                  className="h-full w-full object-contain"
                />
              </div>
              <Badge tone="teal">Synergy Dynamics</Badge>
              <h4 className="mt-2.5 text-lg font-extrabold text-slate-900">Miftahus Surur</h4>
              <p className="text-xs font-semibold text-teal-700">Divisi: Integrated Solutions</p>
            </div>

            <div className="mt-5 rounded-xl border border-teal-100 bg-teal-50/50 p-3.5 text-center text-xs text-slate-600">
              <p className="font-bold text-teal-950">PANTAS — Pantau Anak Tumbuh Aktif Sehat</p>
              <p className="mt-0.5 text-[11px] text-slate-500">pantas@2026 • Synergy Dynamics</p>
            </div>

            <div className="mt-5 flex justify-end">
              <Button variant="outline" onClick={() => setShowDevModal(false)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Profil Saya */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900">Profil Akun</h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-500 text-xl font-extrabold text-white shadow-md">
                {userInitial}
              </div>
              <h4 className="text-base font-extrabold text-slate-900">{user.name}</h4>
              <p className="text-xs text-slate-500">{user.email}</p>
              <Badge tone="teal" className="mt-2">
                {user.role === 'ADMIN'
                  ? 'Administrator (Super Admin)'
                  : user.role === 'NAKES'
                  ? 'Tenaga Kesehatan (Puskesmas)'
                  : 'Guru UKS'}
              </Badge>
            </div>

            {user.school && (
              <div className="mt-5 rounded-xl border border-teal-100 bg-teal-50/50 p-3.5 text-xs">
                <p className="text-slate-500">Sekolah Binaan</p>
                <p className="mt-0.5 font-bold text-slate-900">
                  {user.school.name} ({LEVEL_LABELS[user.school.level] || user.school.level})
                </p>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowProfileModal(false)}>
                Tutup
              </Button>
              <Button
                onClick={() => {
                  setShowProfileModal(false);
                  handleOpenEditAccount();
                }}
              >
                Edit Akun &amp; Password
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Akun & Password */}
      {showEditAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900">Edit Akun &amp; Password</h3>
              <button
                type="button"
                onClick={() => setShowEditAccountModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="space-y-4">
              {accountError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {accountError}
                </div>
              )}

              <div>
                <Label>Nama Lengkap *</Label>
                <Input
                  required
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Alamat Email *</Label>
                <Input
                  type="email"
                  required
                  value={accountForm.email}
                  onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                />
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-bold text-teal-800">
                  Ganti Password (Opsional — kosongkan jika tidak ingin mengubah)
                </p>
                <div className="space-y-3">
                  <div>
                    <Label>Password Saat Ini</Label>
                    <Input
                      type="password"
                      value={accountForm.currentPassword}
                      onChange={(e) =>
                        setAccountForm({ ...accountForm, currentPassword: e.target.value })
                      }
                      placeholder="Masukkan password lama"
                    />
                  </div>
                  <div>
                    <Label>Password Baru</Label>
                    <Input
                      type="password"
                      value={accountForm.newPassword}
                      onChange={(e) =>
                        setAccountForm({ ...accountForm, newPassword: e.target.value })
                      }
                      placeholder="Minimal 6 karakter"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowEditAccountModal(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={savingAccount}>
                  {savingAccount ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Tooltip({ label }: { label: string }) {
  return (
    <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-4 -translate-y-1/2 whitespace-nowrap rounded-lg bg-teal-950 px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
      {label}
    </span>
  );
}

function SidebarLink({
  href,
  label,
  icon: Icon,
  active,
  expanded,
  primary = false,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  expanded: boolean;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group relative flex items-center gap-3 rounded-full transition-all duration-200',
        expanded ? 'w-full p-1 pr-4' : 'justify-center',
        expanded &&
          active &&
          'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-[0_10px_24px_-6px_rgba(16,185,129,0.55)]',
        expanded &&
          !active &&
          'text-slate-700 hover:bg-emerald-500/15 hover:text-emerald-950 hover:shadow-[0_8px_20px_-6px_rgba(16,185,129,0.35)]',
        !expanded && primary && 'mx-auto'
      )}
    >
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full transition-all duration-200',
          primary ? 'h-14 w-14' : 'h-11 w-11',
          active
            ? expanded
              ? 'bg-white/20 text-white shadow-inner'
              : 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-[0_10px_24px_-6px_rgba(16,185,129,0.6)]'
            : primary
            ? 'bg-emerald-100/80 text-emerald-800 group-hover:bg-gradient-to-br group-hover:from-emerald-500 group-hover:to-teal-500 group-hover:text-white group-hover:shadow-[0_8px_20px_-6px_rgba(16,185,129,0.5)]'
            : 'text-emerald-800 group-hover:bg-gradient-to-br group-hover:from-emerald-500 group-hover:to-teal-500 group-hover:text-white group-hover:shadow-[0_8px_18px_-5px_rgba(16,185,129,0.45)]'
        )}
      >
        <Icon className={primary ? 'h-5 w-5' : 'h-[18px] w-[18px]'} />
      </span>
      {expanded ? (
        <span className="truncate text-sm font-semibold">{label}</span>
      ) : (
        <Tooltip label={label} />
      )}
    </Link>
  );
}
