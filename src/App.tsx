import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { InputMeter } from './components/InputMeter';
import { PelangganList } from './components/PelangganList';
import { RekapTagihan } from './components/RekapTagihan';
import { LaporanTagihanView } from './components/LaporanTagihanView';
import { CetakKwitansiModal } from './components/CetakKwitansiModal';
import { KeuanganView } from './components/KeuanganView';
import { PengaturanView } from './components/PengaturanView';
import { LoketPembayaran } from './components/LoketPembayaran';
import { LoginModal } from './components/LoginModal';
import { TenantModal } from './components/TenantModal';
import { TentangModal } from './components/TentangModal';
import { BottomNav } from './components/BottomNav';
import { BerandaView } from './components/BerandaView';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { NavTab, Pengaturan, Tagihan, Tenant } from './types';
import { getPeriodeBulanIni } from './utils/formatters';
import { api, DEFAULT_PENGATURAN } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('beranda');
  const [periode, setPeriode] = useState<string>(getPeriodeBulanIni());
  const [activeTenant, setActiveTenant] = useState<Tenant>(() => api.getActiveTenant());
  const [pengaturan, setPengaturan] = useState<Pengaturan>(activeTenant.pengaturan || DEFAULT_PENGATURAN);
  
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('pamsimas_dark_mode') === 'true';
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return api.isAuthenticated() || (typeof window !== 'undefined' && sessionStorage.getItem('cpam_super_admin') === 'true');
  });
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => {
    return typeof window !== 'undefined' && sessionStorage.getItem('cpam_super_admin') === 'true';
  });
  const [loginInitialMode, setLoginInitialMode] = useState<'tenant' | 'superadmin'>('tenant');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isTenantModalOpen, setIsTenantModalOpen] = useState<boolean>(false);
  const [isTentangModalOpen, setIsTentangModalOpen] = useState<boolean>(false);

  // Cetak modal
  const [selectedTagihanForCetak, setSelectedTagihanForCetak] = useState<Tagihan | null>(null);
  const [cetakFormat, setCetakFormat] = useState<'A5' | '58mm'>('A5');
  const [isCetakModalOpen, setIsCetakModalOpen] = useState<boolean>(false);

  // Barcode scan & card signals
  const [openScanSignal, setOpenScanSignal] = useState<number>(0);
  const [openBarcodeSignal, setOpenBarcodeSignal] = useState<number>(0);

  // Trigger re-fetch counter when data updates
  const [refreshTick, setRefreshTick] = useState<number>(0);

  // Smart Cache & Sync State
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [visitedTabs, setVisitedTabs] = useState<Set<NavTab>>(() => new Set(['beranda']));

  useEffect(() => {
    setVisitedTabs(prev => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  useEffect(() => {
    return api.subscribeSync((syncing) => {
      setIsSyncing(syncing);
    });
  }, []);

  const handleOpenLogin = (mode: 'tenant' | 'superadmin' = 'tenant') => {
    setLoginInitialMode(mode);
    setIsLoginModalOpen(true);
  };

  const handleLoginSuccess = (loggedTenant?: Tenant, asSuperAdmin?: boolean) => {
    setIsLoggedIn(true);
    if (asSuperAdmin) {
      setIsSuperAdmin(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('cpam_super_admin', 'true');
        sessionStorage.setItem('cpam_dev_mode', 'true');
      }
    } else {
      setIsSuperAdmin(false);
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('cpam_super_admin');
        sessionStorage.removeItem('cpam_dev_mode');
      }
      if (loggedTenant) {
        handleSelectTenant(loggedTenant);
      }
    }
  };

  const handleLogout = () => {
    api.logout();
    setIsLoggedIn(false);
    setIsSuperAdmin(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('cpam_super_admin');
      sessionStorage.removeItem('cpam_dev_mode');
    }
  };

  useEffect(() => {
    // 1. Cek parameter URL (?tenant=PMS-MKM)
    const fromUrl = api.resolveTenantFromUrl();
    if (fromUrl) {
      setActiveTenant(fromUrl);
      setPengaturan(fromUrl.pengaturan || DEFAULT_PENGATURAN);
    }
    // 2. Sinkronkan daftar tenant dari Master Spreadsheet jika live connected
    if (api.isLiveConnected()) {
      api.syncTenantsFromMaster().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('pamsimas_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('pamsimas_dark_mode', 'false');
    }
  }, [darkMode]);

  useEffect(() => {
    loadSettings();
  }, [activeTenant.id, refreshTick]);

  const loadSettings = async () => {
    try {
      const data = await api.getPengaturan();
      if (data && typeof data.tarif_g1 === 'number') {
        setPengaturan(data);
      }
    } catch (err) {
      console.warn('Gagal memuat pengaturan:', err);
    }
  };

  const handleSelectTenant = (t: Tenant) => {
    setActiveTenant(t);
    setPengaturan(t.pengaturan || DEFAULT_PENGATURAN);
    // Reset visited tabs ke tab aktif sekarang agar data unit baru dimuat bersih
    setVisitedTabs(new Set([activeTab]));
    setRefreshTick((prev) => prev + 1);
  };

  const handleOpenCetak = (tagihan: Tagihan, format: 'A5' | '58mm' = 'A5') => {
    setSelectedTagihanForCetak(tagihan);
    setCetakFormat(format);
    setIsCetakModalOpen(true);
  };

  const handleTriggerRefresh = () => {
    setRefreshTick((prev) => prev + 1);
    window.dispatchEvent(new CustomEvent('pamsimas_data_updated'));
  };

  const handleManualRefresh = () => {
    api.invalidateCache('all');
    setRefreshTick((prev) => prev + 1);
    window.dispatchEvent(new CustomEvent('pamsimas_data_updated'));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 transition-colors flex flex-col font-sans select-none sm:select-auto">
      {/* Offline Connectivity Notification */}
      <OfflineIndicator />

      {/* PWA In-App Install Prompt Banner */}
      <PWAInstallBanner />

      {/* Top Header Navbar with Multi-Tenant Selector */}
      <Navbar
        periode={periode}
        onPeriodeChange={setPeriode}
        isLive={api.isLiveConnected()}
        isLoggedIn={isLoggedIn}
        isSuperAdmin={isSuperAdmin}
        onOpenLogin={handleOpenLogin}
        onLogout={handleLogout}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        activeTenant={activeTenant}
        onOpenTenantModal={() => setIsTenantModalOpen(true)}
        onOpenTentangModal={() => setIsTentangModalOpen(true)}
        isSyncing={isSyncing}
        onManualRefresh={handleManualRefresh}
      />

      {/* Main Content Area: Keep-Alive DOM Preservation for Instant 0-Second Tab Switching */}
      <main
        className="flex-1 w-full max-w-7xl mx-auto"
        style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' }}
      >
        {visitedTabs.has('beranda') && (
          <div className={activeTab === 'beranda' ? 'block' : 'hidden'}>
            <BerandaView
              periode={periode}
              activeTenant={activeTenant}
              refreshTick={refreshTick}
              onSelectTab={setActiveTab}
              onOpenScanMeter={() => {
                setActiveTab('input_meter');
                setOpenScanSignal((prev) => prev + 1);
              }}
              onOpenCetakBarcode={() => {
                setActiveTab('pelanggan');
                setOpenBarcodeSignal((prev) => prev + 1);
              }}
              onOpenTentangModal={() => setIsTentangModalOpen(true)}
              isSuperAdmin={isSuperAdmin}
              onOpenTenantModal={() => setIsTenantModalOpen(true)}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode(!darkMode)}
            />
          </div>
        )}

        {visitedTabs.has('input_meter') && (
          <div className={activeTab === 'input_meter' ? 'block' : 'hidden'}>
            <InputMeter
              periode={periode}
              pengaturan={pengaturan}
              activeTenant={activeTenant}
              onDataSaved={handleTriggerRefresh}
              onOpenCetak={handleOpenCetak}
              openScanSignal={openScanSignal}
            />
          </div>
        )}

        {visitedTabs.has('pembayaran') && (
          <div className={activeTab === 'pembayaran' ? 'block' : 'hidden'}>
            <LoketPembayaran
              periode={periode}
              pengaturan={pengaturan}
              activeTenant={activeTenant}
              onOpenCetak={handleOpenCetak}
              onRefreshData={handleTriggerRefresh}
            />
          </div>
        )}

        {visitedTabs.has('pelanggan') && (
          <div className={activeTab === 'pelanggan' ? 'block' : 'hidden'}>
            <PelangganList
              activeTenant={activeTenant}
              onSelectCetakPelanggan={(p) => {
                setActiveTab('rekap');
              }}
              openBarcodeSignal={openBarcodeSignal}
            />
          </div>
        )}

        {visitedTabs.has('rekap') && (
          <div className={activeTab === 'rekap' ? 'block' : 'hidden'}>
            <RekapTagihan
              periode={periode}
              pengaturan={pengaturan}
              onOpenCetak={handleOpenCetak}
              onRefreshData={handleTriggerRefresh}
              onOpenLaporan={() => setActiveTab('laporan_tagihan')}
            />
          </div>
        )}

        {visitedTabs.has('cetak') && (
          <div className={activeTab === 'cetak' ? 'block' : 'hidden'}>
            <div className="p-4 max-w-2xl mx-auto text-center py-8">
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="w-14 h-14 rounded-2xl bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🖨️</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-1">
                  Kwitansi & Struk {activeTenant.nama}
                </h2>
                <p className="text-xs text-slate-400 mb-2">{activeTenant.desa}, {activeTenant.kecamatan}</p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
                  Cetak bukti retribusi air resmi ukuran kertas A5 atau struk kasir thermal 58mm untuk printer bluetooth portabel.
                </p>
                <button
                  onClick={() => {
                    setSelectedTagihanForCetak(null);
                    setIsCetakModalOpen(true);
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-700 hover:to-sky-700 text-white rounded-2xl font-bold text-sm shadow-lg shadow-cyan-600/25 transition-all active:scale-95"
                >
                  Buka Pratinjau & Cetak Kwitansi
                </button>
              </div>
            </div>
          </div>
        )}

        {visitedTabs.has('laporan_tagihan') && (
          <div className={activeTab === 'laporan_tagihan' ? 'block' : 'hidden'}>
            <LaporanTagihanView
              periode={periode}
              activeTenant={activeTenant}
              pengaturan={pengaturan}
              onOpenCetakModal={(tagihan) => {
                setSelectedTagihanForCetak(tagihan);
                setIsCetakModalOpen(true);
              }}
            />
          </div>
        )}

        {visitedTabs.has('keuangan') && (
          <div className={activeTab === 'keuangan' ? 'block' : 'hidden'}>
            <KeuanganView periode={periode} />
          </div>
        )}

        {visitedTabs.has('pengaturan') && (
          <div className={activeTab === 'pengaturan' ? 'block' : 'hidden'}>
            <PengaturanView
              pengaturan={pengaturan}
              activeTenant={activeTenant}
              onUpdatePengaturan={setPengaturan}
              onOpenTenantModal={() => setIsTenantModalOpen(true)}
              onOpenTentangModal={() => setIsTentangModalOpen(true)}
              onRefreshData={handleTriggerRefresh}
            />
          </div>
        )}
      </main>

      {/* Background Syncing Floating Indicator */}
      {isSyncing && (
        <div className="fixed bottom-24 right-4 z-40 bg-slate-900/90 dark:bg-slate-800/90 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-2 backdrop-blur-sm border border-cyan-500/30">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
          <span>Sinkronisasi Data...</span>
        </div>
      )}

      {/* Cetak Kwitansi Modal */}
      <CetakKwitansiModal
        isOpen={isCetakModalOpen}
        onClose={() => setIsCetakModalOpen(false)}
        initialTagihan={selectedTagihanForCetak}
        initialFormat={cetakFormat}
        periode={periode}
        pengaturan={pengaturan}
      />

      {/* Login Admin Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        activeTenant={activeTenant}
        initialMode={loginInitialMode}
        onSuccess={handleLoginSuccess}
      />

      {/* Multi-Tenant Switcher & Add Modal */}
      <TenantModal
        isOpen={isTenantModalOpen}
        onClose={() => setIsTenantModalOpen(false)}
        activeTenant={activeTenant}
        onSelectTenant={handleSelectTenant}
      />

      {/* Mobile-first Bottom Tab Bar */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Tentang Aplikasi & Profil Pengembang Arunika Kreatif Media Modal */}
      <TentangModal
        isOpen={isTentangModalOpen}
        onClose={() => setIsTentangModalOpen(false)}
      />
    </div>
  );
}
