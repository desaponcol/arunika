import React from 'react';
import {
  Menu,
  Droplets,
  Calendar,
  Lock,
  Unlock,
  Moon,
  Sun,
  Cloud,
  HardDriveDownload,
  Building2,
  ChevronDown,
  Info,
  Crown,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Tenant } from '../types';
import { formatPeriode, getDaftarPeriodePilihan } from '../utils/formatters';

interface NavbarProps {
  periode: string;
  onPeriodeChange: (p: string) => void;
  isLive: boolean;
  isLoggedIn: boolean;
  isSuperAdmin?: boolean;
  onOpenLogin: (initialMode?: 'tenant' | 'superadmin') => void;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  activeTenant: Tenant;
  onOpenTenantModal: () => void;
  onOpenTentangModal: () => void;
  onToggleDrawer?: () => void;
  isSyncing?: boolean;
  onManualRefresh?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  periode,
  onPeriodeChange,
  isLive,
  isLoggedIn,
  isSuperAdmin = false,
  onOpenLogin,
  onLogout,
  darkMode,
  onToggleDarkMode,
  activeTenant,
  onOpenTenantModal,
  onOpenTentangModal,
  isSyncing = false,
  onManualRefresh
}) => {
  const periodeOptions = getDaftarPeriodePilihan();

  const handlePrevMonth = () => {
    const parts = periode.split('-');
    if (parts.length === 2) {
      let y = parseInt(parts[0], 10);
      let m = parseInt(parts[1], 10) - 1;
      if (m < 1) {
        m = 12;
        y -= 1;
      }
      onPeriodeChange(`${y}-${('0' + m).slice(-2)}`);
    }
  };

  const handleNextMonth = () => {
    const parts = periode.split('-');
    if (parts.length === 2) {
      let y = parseInt(parts[0], 10);
      let m = parseInt(parts[1], 10) + 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      onPeriodeChange(`${y}-${('0' + m).slice(-2)}`);
    }
  };

  return (
    <header
      className="sticky top-0 z-40 bg-cyan-700 dark:bg-slate-900 text-white border-b border-cyan-600/40 dark:border-slate-800 transition-colors shadow-sm no-print"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.625rem)' }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-4 pb-2.5">
        {/* Row 1: Logo, Unit Name (up to 2 lines), Status, Refresh, Dark Mode (sm+), Login/Logout */}
        <div className="flex items-center justify-between gap-2">
          {/* Left: Logo & Tenant Identity (Clickable ONLY for Super Admin) */}
          <div
            onClick={isSuperAdmin ? onOpenTenantModal : undefined}
            className={`min-h-[44px] flex items-center gap-2.5 text-left py-0.5 px-1 rounded-2xl min-w-0 flex-1 border border-transparent ${
              isSuperAdmin
                ? 'cursor-pointer hover:bg-white/10 hover:border-amber-300/60 transition-all active:scale-[0.98]'
                : 'cursor-default select-none'
            }`}
            title={
              isSuperAdmin
                ? 'Ganti Unit Desa (Akses Super Admin)'
                : `Unit PAMSIMAS: ${activeTenant.nama} (${activeTenant.desa})`
            }
          >
            {/* Logo Brand */}
            <div className="w-9 h-9 rounded-2xl bg-white p-0.5 border border-white/30 shadow-sm shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src="/pwa-192x192.png"
                alt="Logo C-PAM"
                className="w-full h-full object-contain"
              />
            </div>

            {/* Unit Name (bisa 2 baris, tidak dipotong 1 baris) & Status */}
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-1.5">
                <h1 className="font-bold text-xs sm:text-sm text-white leading-snug line-clamp-2 tracking-tight">
                  {activeTenant.nama}
                </h1>
                {isSuperAdmin ? (
                  <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-bold text-[9px] bg-amber-400 text-slate-950">
                    <Crown className="w-2.5 h-2.5" />
                    Super Admin
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-cyan-100 mt-0.5">
                <span className="font-medium truncate">{activeTenant.desa}</span>
                <span className="text-cyan-200/70 shrink-0">•</span>
                <span className="inline-flex items-center gap-1 font-semibold shrink-0">
                  <span className="relative flex h-1.5 w-1.5">
                    {isLive && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                        isLive ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    ></span>
                  </span>
                  <span className={isLive ? 'text-emerald-200' : 'text-amber-200'}>
                    {isLive ? 'Live' : 'Offline'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Right Controls: Refresh, Tentang (sm+), Dark Mode (sm+), Masuk/Keluar */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onManualRefresh && (
              <button
                type="button"
                onClick={onManualRefresh}
                disabled={isSyncing}
                className="min-h-[40px] min-w-[40px] p-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 flex items-center justify-center border border-white/15 disabled:opacity-60 shrink-0"
                title={
                  isSyncing
                    ? 'Sedang menyinkronkan data dengan Google Spreadsheet...'
                    : 'Segarkan Data'
                }
                aria-label="Segarkan Data"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenTentangModal}
              className="min-h-[40px] min-w-[40px] p-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 hidden sm:flex items-center justify-center border border-white/15 shrink-0"
              title="Tentang Aplikasi & Pengembang"
              aria-label="Tentang Aplikasi"
            >
              <Info className="w-4 h-4" />
            </button>

            {/* Tombol mode gelap disembunyikan di HP (hidden sm:flex) */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="min-h-[40px] min-w-[40px] p-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 hidden sm:flex items-center justify-center border border-white/15 shrink-0"
              title={darkMode ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
              aria-label={darkMode ? 'Mode terang' : 'Mode gelap'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </button>

            {isSuperAdmin ? (
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-all active:scale-95 shrink-0"
                title="Sesi Super Admin Aktif. Klik untuk keluar."
              >
                <Crown className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            ) : isLoggedIn ? (
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all active:scale-95 border border-white/20 shrink-0"
                title="Keluar Sesi Petugas"
              >
                <Unlock className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenLogin('tenant')}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white text-cyan-800 hover:bg-cyan-50 text-xs font-bold shadow-sm transition-all active:scale-95 shrink-0"
                title="Masuk sebagai Petugas Desa atau Super Admin"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Masuk</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Pemilih Periode dengan tombol sebelumnya / berikutnya */}
        <div className="mt-2 pt-2 border-t border-white/15 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-cyan-100">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Periode</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="min-h-[36px] min-w-[36px] w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all active:scale-95 border border-white/15"
              title="Bulan Sebelumnya"
              aria-label="Bulan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="bg-white/15 hover:bg-white/20 rounded-xl px-2.5 py-1.5 border border-white/20">
              <select
                value={periode}
                onChange={(e) => onPeriodeChange(e.target.value)}
                aria-label="Pilih Periode"
                className="bg-transparent border-none outline-none cursor-pointer text-xs font-bold text-white pr-1 text-center"
              >
                {periodeOptions.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="min-h-[36px] min-w-[36px] w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all active:scale-95 border border-white/15"
              title="Bulan Berikutnya"
              aria-label="Bulan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
