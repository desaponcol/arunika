import React from 'react';
import {
  X,
  Gauge,
  Users,
  Receipt,
  Printer,
  WalletCards,
  Building2,
  Settings,
  Info,
  Moon,
  Sun,
  Lock,
  Unlock,
  Droplets,
  Cloud,
  HardDriveDownload,
  ChevronRight,
  Calendar,
  Crown,
  Banknote,
  FileSpreadsheet,
  QrCode,
  ScanLine
} from 'lucide-react';
import { NavTab, Tenant } from '../types';
import { formatPeriode } from '../utils/formatters';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeTenant: Tenant;
  onOpenTenantModal: () => void;
  onOpenTentangModal: () => void;
  onOpenScanMeter?: () => void;
  onOpenCetakBarcode?: () => void;
  periode: string;
  isLive: boolean;
  isLoggedIn: boolean;
  isSuperAdmin?: boolean;
  onOpenLogin: (initialMode?: 'tenant' | 'superadmin') => void;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  pendingCount?: number;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  onClose,
  currentTab,
  onSelectTab,
  activeTenant,
  onOpenTenantModal,
  onOpenTentangModal,
  onOpenScanMeter,
  onOpenCetakBarcode,
  periode,
  isLive,
  isLoggedIn,
  isSuperAdmin = false,
  onOpenLogin,
  onLogout,
  darkMode,
  onToggleDarkMode,
  pendingCount = 0
}) => {
  if (!isOpen) return null;

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    onClose();
  };

  // Sub-teks menu dipersingkat rapi agar nyaman dibaca di mobile
  const navMenuItems = [
    {
      id: 'input_meter' as NavTab,
      label: 'Input Meter Bulanan',
      desc: 'Pencatatan meter air warga',
      icon: Gauge,
      badge: pendingCount > 0 ? `${pendingCount} Menunggu` : null
    },
    {
      id: 'pembayaran' as NavTab,
      label: 'Loket Bayar SR (Kasir)',
      desc: 'Terima pembayaran & tandai lunas',
      icon: Banknote
    },
    {
      id: 'pelanggan' as NavTab,
      label: 'Data Pelanggan (SR)',
      desc: 'Kelola sambungan rumah warga',
      icon: Users
    },
    {
      id: 'rekap' as NavTab,
      label: 'Tagihan & Retribusi',
      desc: 'Status lunas & tunggakan',
      icon: Receipt
    },
    {
      id: 'laporan_tagihan' as NavTab,
      label: 'Tabel & Laporan Tagihan',
      desc: 'Tabel tagihan bulanan & cetak per SR',
      icon: FileSpreadsheet
    },
    {
      id: 'cetak' as NavTab,
      label: 'Cetak Kwitansi & Struk',
      desc: 'Format A5 & thermal 58mm',
      icon: Printer
    },
    {
      id: 'keuangan' as NavTab,
      label: 'Buku Kas Keuangan',
      desc: 'Kas retribusi & pengeluaran',
      icon: WalletCards
    },
    {
      id: 'pengaturan' as NavTab,
      label: 'Pengaturan & Integrasi',
      desc: 'Tarif progresif & spreadsheet',
      icon: Settings
    }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden no-print">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity animate-fadeIn"
      />

      {/* Drawer Panel (Slide from Left) */}
      <div className="fixed inset-y-0 left-0 max-w-full flex">
        <div className="w-80 sm:w-88 bg-white dark:bg-slate-900 shadow-2xl flex flex-col justify-between border-r border-slate-200 dark:border-slate-800 transition-transform transform translate-x-0 animate-slideRight">
          {/* Top Section */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Header Drawer */}
            <div className="p-4 sm:p-5 bg-cyan-700 dark:bg-slate-900 text-white relative shrink-0">
              {/* Close Button min 44x44px */}
              <button
                onClick={onClose}
                className="min-h-[44px] min-w-[44px] absolute top-2.5 right-2.5 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 flex items-center justify-center"
                title="Tutup Menu"
              >
                <X className="w-5 h-5" />
              </button>

              {/* App Brand */}
              <div className="flex items-center gap-3 mb-3 pr-10">
                <div className="w-11 h-11 rounded-2xl bg-white p-1 shadow-md shrink-0 flex items-center justify-center overflow-hidden border border-white/30">
                  <img
                    src="/pwa-192x192.png"
                    alt="Logo C-PAM"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h2 className="font-extrabold text-lg tracking-tight leading-tight text-white">
                    C-PAM
                  </h2>
                  <p className="text-xs text-cyan-200 font-medium">
                    Smart Water Management
                  </p>
                </div>
              </div>

              {/* Active Tenant Card inside Drawer */}
              {isSuperAdmin ? (
                <div
                  onClick={() => {
                    onClose();
                    onOpenTenantModal();
                  }}
                  className="min-h-[44px] p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 cursor-pointer transition-all active:scale-[0.98] flex items-center justify-between gap-2"
                  title="Klik untuk mengganti unit desa (Khusus Super Admin)"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs uppercase font-bold tracking-wider">
                      <span className="text-amber-300 flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5" />
                        Super Admin Aktif
                      </span>
                    </div>
                    <div className="font-extrabold text-xs sm:text-sm truncate text-white">
                      {activeTenant.nama}
                    </div>
                    <div className="text-xs text-cyan-100 truncate">
                      {activeTenant.desa}, {activeTenant.kecamatan}
                    </div>
                  </div>

                  <div className="p-1 rounded-lg bg-white/10 text-white shrink-0">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              ) : (
                <div
                  className="min-h-[44px] p-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between gap-2 select-none"
                  title="Unit PAMSIMAS Resmi Terikat"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs uppercase font-bold tracking-wider">
                      <span className="text-cyan-200 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />
                        Unit Terikat Resmi
                      </span>
                    </div>
                    <div className="font-extrabold text-xs sm:text-sm truncate text-white">
                      {activeTenant.nama}
                    </div>
                    <div className="text-xs text-cyan-100 truncate">
                      {activeTenant.desa}, {activeTenant.kecamatan}
                    </div>
                  </div>
                </div>
              )}

              {/* Status Pills */}
              <div className="flex items-center gap-2 mt-2.5 text-xs">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full font-bold ${
                  isLive ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
                }`}>
                  {isLive ? <Cloud className="w-3.5 h-3.5 mr-1" /> : <HardDriveDownload className="w-3.5 h-3.5 mr-1" />}
                  {isLive ? 'Online Google Sheets' : 'PWA Offline'}
                </span>
                <span className="bg-white/20 px-2.5 py-1 rounded-full text-white font-medium flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatPeriode(periode)}
                </span>
              </div>
            </div>

            {/* 8. Menu List with subtle bottom gradient fade indicator */}
            <div className="relative flex-1 min-h-0 flex flex-col">
              <div className="p-3 space-y-1 overflow-y-auto flex-1 overscroll-contain pb-6">
                {(onOpenScanMeter || onOpenCetakBarcode) && (
                  <div className="pb-2 mb-1 border-b border-slate-100 dark:border-slate-800 space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400 px-3 py-1">
                      Alur Cepat Barcode
                    </div>

                    {onOpenScanMeter && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenScanMeter();
                        }}
                        className="min-h-[48px] w-full flex items-center justify-between p-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm transition-all text-left active:scale-[0.98]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                            <ScanLine className="w-4 h-4 text-white" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold truncate">
                              Scan Barcode Meter
                            </div>
                            <div className="text-xs text-cyan-100 truncate">
                              Scan ID → Input meter → Struk
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
                      </button>
                    )}

                    {onOpenCetakBarcode && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCetakBarcode();
                        }}
                        className="min-h-[48px] w-full flex items-center justify-between p-2.5 rounded-2xl bg-cyan-50 dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 border border-cyan-100 dark:border-slate-700 hover:bg-cyan-100/80 dark:hover:bg-slate-700 transition-all text-left active:scale-[0.98]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-cyan-600 text-white flex items-center justify-center shrink-0">
                            <QrCode className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold truncate">
                              Cetak ID Barcode Warga
                            </div>
                            <div className="text-xs text-cyan-700/80 dark:text-cyan-300/80 truncate">
                              Kartu QR & Barcode tiap SR
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                      </button>
                    )}
                  </div>
                )}

                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-3 py-1">
                  Navigasi Utama
                </div>

                {navMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`min-h-[48px] w-full flex items-center justify-between p-2.5 rounded-2xl transition-all text-left group active:scale-[0.98] ${
                        isActive
                          ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 font-bold border border-cyan-300 dark:border-cyan-800 shadow-xs'
                          : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-cyan-100 dark:group-hover:bg-cyan-950 group-hover:text-cyan-700'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold truncate">
                            {item.label}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {item.desc}
                          </div>
                        </div>
                      </div>

                      {item.badge && (
                        <span className="bg-rose-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* Multi-Tenant Quick Switcher Item (Khusus Super Admin / Pengembang) */}
                {isSuperAdmin && (
                  <div className="pt-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 px-3 py-1 flex items-center gap-1">
                      <Crown className="w-3 h-3" />
                      <span>Wilayah Pengembang</span>
                    </div>
                    <button
                      onClick={() => {
                        onClose();
                        onOpenTenantModal();
                      }}
                      className="min-h-[48px] w-full flex items-center justify-between p-2.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 border border-amber-200 dark:border-amber-800/80 hover:bg-amber-100 transition-all text-left active:scale-[0.98]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-bold">Ganti / Tambah Desa</div>
                          <div className="text-xs text-amber-800 dark:text-amber-300">Master database multi-tenant</div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-amber-600" />
                    </button>
                  </div>
                )}

                {/* Tentang Aplikasi Item */}
                <button
                  onClick={() => {
                    onClose();
                    onOpenTentangModal();
                  }}
                  className="min-h-[48px] w-full flex items-center justify-between p-2.5 rounded-2xl text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-left active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
                      <Info className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold">Tentang & Pengembang</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">Arunika Kreatif Media</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              {/* 8. Gradient Fade Tipis di bawah daftar menu sebagai penanda scroll */}
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white dark:from-slate-900 to-transparent" />
            </div>
          </div>

          {/* Bottom Actions Drawer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 space-y-3 shrink-0">
            {/* Quick Actions (Dark Mode Sekunder & Login Utama Menonjol) */}
            <div className="flex items-center justify-between gap-2.5">
              {/* Tombol Sekunder: Mode Terang / Gelap */}
              <button
                onClick={onToggleDarkMode}
                className="min-h-[44px] flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm transition-all active:scale-95"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-600 dark:text-slate-300" />}
                <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
              </button>

              {/* Tombol Utama: Login PIN / Super Admin / Keluar */}
              {isSuperAdmin ? (
                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 transition-all active:scale-95 shadow-xs"
                >
                  <Crown className="w-4 h-4 text-amber-600" />
                  <span>Keluar Super Admin</span>
                </button>
              ) : isLoggedIn ? (
                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-all active:scale-95"
                >
                  <Unlock className="w-4 h-4 text-rose-600" />
                  <span>Keluar</span>
                </button>
              ) : (
                <div className="flex-1 flex gap-1.5">
                  <button
                    onClick={() => {
                      onClose();
                      onOpenLogin('tenant');
                    }}
                    className="min-h-[44px] flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-xs font-bold text-white shadow-md shadow-cyan-600/30 transition-all active:scale-95"
                    title="Masuk sebagai Petugas Unit Desa"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Login Petugas</span>
                  </button>

                  <button
                    onClick={() => {
                      onClose();
                      onOpenLogin('superadmin');
                    }}
                    className="min-h-[44px] flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-xs font-bold text-white shadow-md shadow-amber-500/20 transition-all active:scale-95 shrink-0"
                    title="Masuk sebagai Super Admin (Pengembang)"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">Super Admin</span>
                  </button>
                </div>
              )}
            </div>

            {/* Developer Credit & Logo */}
            <div
              onClick={() => {
                onClose();
                onOpenTentangModal();
              }}
              className="min-h-[44px] flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-cyan-400 transition-all active:scale-[0.98]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-white shrink-0 p-1 border border-slate-200 flex items-center justify-center">
                  <img
                    src="https://res.cloudinary.com/maswardi/image/upload/v1775745397/akm_yq9a7m.png"
                    alt="Arunika Kreatif Media"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Pengembang:</div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">Arunika Kreatif Media</div>
                </div>
              </div>
              <span className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-md font-bold shrink-0">
                WA: 085150617732
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
