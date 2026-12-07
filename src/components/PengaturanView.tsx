import React, { useState, useEffect } from 'react';
import {
  Settings,
  Sliders,
  Building,
  Key,
  Globe,
  Copy,
  Check,
  ExternalLink,
  Save,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  HelpCircle,
  Smartphone,
  Building2,
  CloudCheck,
  Plus,
  Info,
  Award,
  Heart,
  Droplets,
  Layers,
  Printer,
  Wallet,
  MessageSquare,
  Lock,
  Unlock,
  ShieldCheck,
  Eye,
  EyeOff,
  Shield,
  UserCheck,
  X
} from 'lucide-react';
import { Pengaturan, Tenant } from '../types';
import { formatRupiah } from '../utils/formatters';
import { api, DEFAULT_PENGATURAN } from '../services/api';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PengaturanViewProps {
  pengaturan: Pengaturan;
  activeTenant: Tenant;
  onUpdatePengaturan: (newSettings: Pengaturan) => void;
  onOpenTenantModal: () => void;
  onOpenTentangModal: () => void;
  onRefreshData?: () => void;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  pengaturan,
  activeTenant,
  onUpdatePengaturan,
  onOpenTenantModal,
  onOpenTentangModal,
  onRefreshData
}) => {
  const [activeTab, setActiveTab] = useState<'tarif' | 'pengelola' | 'multi_tenant' | 'pwa' | 'tentang' | 'api' | 'panduan'>('tarif');
  const [form, setForm] = useState<Pengaturan>(() => ({ ...DEFAULT_PENGATURAN, ...(pengaturan || {}) }));
  const [apiUrlInput, setApiUrlInput] = useState(api.getApiUrl());
  const [saving, setSaving] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [notif, setNotif] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (pengaturan) {
      setForm(prev => ({ ...prev, ...pengaturan }));
    }
  }, [pengaturan]);

  // Developer / Super Admin Mode State
  const [isDevMode, setIsDevMode] = useState<boolean>(() => {
    return typeof window !== 'undefined' && (sessionStorage.getItem('cpam_dev_mode') === 'true' || sessionStorage.getItem('cpam_super_admin') === 'true');
  });
  const [isDevAuthModalOpen, setIsDevAuthModalOpen] = useState(false);
  const [devPinInput, setDevPinInput] = useState('');
  const [devPinError, setDevPinError] = useState('');
  const [showDevPin, setShowDevPin] = useState(false);

  const { isInstalled, isInstallable, install } = usePWAInstall();
  const allTenants = api.listTenants();

  const handleDevLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const validMasterPins = ['12345', 'AKM2026', 'ADMIN2026'];
    if (validMasterPins.includes(devPinInput.trim())) {
      setIsDevMode(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('cpam_dev_mode', 'true');
      }
      setIsDevAuthModalOpen(false);
      setDevPinInput('');
      setDevPinError('');
      setNotif({ type: 'success', message: 'Mode Pengembang (Super Admin) Berhasil Diaktifkan!' });
      setTimeout(() => setNotif(null), 3500);
    } else {
      setDevPinError('Kunci Pengembang salah. Akses fitur pengembang ditolak.');
    }
  };

  const handleDevLogout = () => {
    setIsDevMode(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('cpam_dev_mode');
    }
    if (activeTab === 'multi_tenant' || activeTab === 'api' || activeTab === 'panduan') {
      setActiveTab('tarif');
    }
    setNotif({ type: 'success', message: 'Mode Pengembang dinonaktifkan. Kembali ke tampilan user desa.' });
    setTimeout(() => setNotif(null), 3000);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotif(null);
    try {
      await api.savePengaturan(form);
      onUpdatePengaturan(form);
      setNotif({ type: 'success', message: `Pengaturan ${activeTenant.nama} berhasil disimpan!` });
      setTimeout(() => setNotif(null), 3500);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal menyimpan pengaturan' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveApiUrl = () => {
    api.setApiUrl(apiUrlInput);
    setNotif({
      type: 'success',
      message: apiUrlInput
        ? 'URL Web App tersimpan! Menghubungkan ke Google Apps Script.'
        : 'URL dihapus. Aplikasi beralih ke Mode Simulator Lokal.'
    });
    if (onRefreshData) onRefreshData();
    setTimeout(() => setNotif(null), 3500);
  };

  const handleTestConnection = async () => {
    if (!apiUrlInput.trim()) {
      setNotif({ type: 'error', message: 'Masukkan URL Web App terlebih dahulu' });
      return;
    }
    setTestingApi(true);
    setNotif(null);
    try {
      const res = await api.tesKoneksiAppsScript(apiUrlInput);
      setNotif({ type: 'success', message: res.message });
      api.setApiUrl(apiUrlInput);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message });
    } finally {
      setTestingApi(false);
    }
  };

  const handleResetDemo = () => {
    if (window.confirm('Reset semua data simulator multi-tenant ke default awal?')) {
      api.resetDemoData();
      setForm(api.getPengaturan as any);
      setNotif({ type: 'success', message: 'Data simulator berhasil direset ke nilai awal!' });
      if (onRefreshData) onRefreshData();
      setTimeout(() => setNotif(null), 3000);
    }
  };

  const copyAppsScriptCode = async () => {
    try {
      const response = await fetch('/google-apps-script/Code.gs');
      let code = '';
      if (response.ok) {
        code = await response.text();
      } else {
        code = `// Kode Apps Script Counter Pamsimas lengkap ada di folder /google-apps-script/Code.gs`;
      }
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 3000);
    } catch (err) {
      console.error('Gagal menyalin:', err);
    }
  };

  return (
    <div className="pb-10 max-w-4xl mx-auto px-3 sm:px-4 py-3">
      {/* Top Banner */}
      <div className="mb-4">
        <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <Settings className="w-4 h-4" />
          <span>Pengaturan Unit: {activeTenant.nama}</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Pengaturan & Sistem
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ubah tarif bertingkat, kelola multi-desa, status PWA, profil pengembang, dan Google Apps Script
        </p>
      </div>

      {/* Notifications */}
      {notif && (
        <div
          className={`mb-4 p-3 rounded-2xl border text-xs flex items-center gap-2 animate-fadeIn ${
            notif.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
          }`}
        >
          {notif.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{notif.message}</span>
        </div>
      )}

      {/* Tabs Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-4 text-xs">
        {/* User Standard Tabs */}
        <button
          onClick={() => setActiveTab('tarif')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'tarif'
              ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          Tarif Air
        </button>

        <button
          onClick={() => setActiveTab('pengelola')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'pengelola'
              ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <Building className="w-3.5 h-3.5" />
          Profil & PIN Unit
        </button>

        <button
          onClick={() => setActiveTab('pwa')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'pwa'
              ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          Status PWA
        </button>

        <button
          onClick={() => setActiveTab('tentang')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'tentang'
              ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          Tentang & Bantuan
        </button>

        {/* Developer / Super Admin Only Tabs (Hidden from regular users) */}
        {isDevMode && (
          <>
            <div className="h-5 w-px bg-slate-300 dark:bg-slate-700 shrink-0 mx-1" />

            <button
              onClick={() => setActiveTab('multi_tenant')}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                activeTab === 'multi_tenant'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-100'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Multi-Tenant ({allTenants.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('api')}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                activeTab === 'api'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-100'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Google Apps Script</span>
            </button>

            <button
              onClick={() => setActiveTab('panduan')}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                activeTab === 'panduan'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-100'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Panduan Master</span>
            </button>
          </>
        )}

        {/* Developer Portal Toggle Button */}
        <div className="ml-auto pl-2 shrink-0">
          {isDevMode ? (
            <button
              type="button"
              onClick={handleDevLogout}
              className="px-3 py-1.5 rounded-xl font-bold text-xs bg-amber-100 hover:bg-amber-200 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 flex items-center gap-1.5 transition-all active:scale-95 shadow-xs"
              title="Kunci kembali dan keluar dari mode pengembang"
            >
              <Unlock className="w-3.5 h-3.5 text-amber-600" />
              <span>Super Admin (Keluar)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDevPinInput('');
                setDevPinError('');
                setIsDevAuthModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl font-semibold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-all active:scale-95"
              title="Khusus Pengembang (Arunika Kreatif Media)"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Akses Pengembang</span>
            </button>
          )}
        </div>
      </div>

      {/* Developer Mode Active Banner */}
      {isDevMode && (
        <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border border-amber-300 dark:border-amber-800/80 flex items-center justify-between gap-3 text-xs animate-fadeIn">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm font-bold">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-amber-950 dark:text-amber-200 block truncate">
                Mode Pengembang (Super Admin) Aktif
              </span>
              <span className="text-[11px] text-amber-800 dark:text-amber-300 block truncate">
                Anda memiliki wewenang master mengelola seluruh desa, registrasi spreadsheet baru, dan konfigurasi API Google Apps Script.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDevLogout}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-bold text-xs shrink-0 hover:bg-amber-50 active:scale-95 transition-all"
          >
            Kunci Akses
          </button>
        </div>
      )}

      {/* Tab: Tentang & Pengembang (Arunika Kreatif Media) */}
      {activeTab === 'tentang' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-5 text-xs sm:text-sm">
            {/* Developer Banner with Logo */}
            <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 text-white border border-slate-700/60 shadow-xl space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 bg-cyan-950/80 border border-cyan-800/80 px-2.5 py-0.5 rounded-full">
                  Profil Pengembang
                </span>
                <span className="text-[11px] text-slate-400">
                  Digitalisasi & Kemandirian Desa
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                {/* Logo Arunika Kreatif Media */}
                <div className="relative group shrink-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-white p-1 shadow-lg ring-2 ring-cyan-400/40">
                    <img
                      src="https://res.cloudinary.com/maswardi/image/upload/v1789812095/Gemini_Generated_Image_u5xoh7u5xoh7u5xo_ltbsgz.jpg"
                      alt="Logo Arunika Kreatif Media"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <h3 className="font-black text-xl text-white tracking-tight">
                    Arunika Kreatif Media
                  </h3>
                  <p className="text-xs text-cyan-300 font-semibold">
                    Creative Digital Studio & Smart Village Solutions
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    <strong>Arunika Kreatif Media</strong> adalah agensi kreatif dan studio transformasi digital yang berkomitmen menghadirkan solusi teknologi mutakhir yang ramah pengguna, inklusif, dan berdaya guna nyata untuk kemajuan desa mandiri, BUMDes, UMKM, dan komunitas masyarakat Indonesia.
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-700/70 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Teknologi Ramah Desa</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Desain Mobile-First</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Serverless & Efisien</span>
                </div>
              </div>
            </div>

            {/* Deskripsi Aplikasi */}
            <div className="space-y-2 pt-1">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-cyan-600" />
                Deskripsi Aplikasi Counter Pamsimas
              </h4>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-xs">
                <strong>Counter Pamsimas</strong> dirancang sebagai aplikasi web mobile-first berbasis <em>Progressive Web App (PWA)</em> untuk mendigitalkan seluruh siklus pengelolaan air bersih desa (Pamsimas / KP-SPAMS / BUMDes). Mulai dari pencatatan angka meter di lapangan tanpa kertas, penghitungan tarif bertingkat progresif otomatis, cetak bukti kwitansi resmi A5 dan struk thermal 58mm, kontrol status pembayaran retribusi, hingga pembukuan arus kas kas desa.
              </p>
            </div>

            {/* Fitur Unggulan Cards */}
            <div className="space-y-2 pt-2">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-500" />
                8 Fitur Unggulan Counter Pamsimas
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-600" />
                    PWA & Mode Offline Lapangan
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Bisa diinstal di HP dan tetap bisa mencatat meteran di pelosok tanpa sinyal internet.</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-600" />
                    Multi-Tenant (Multi-Desa / Unit)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Kelola banyak unit desa dalam 1 aplikasi dengan tarif dan kas mandiri.</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                    Input Meter Ergonomis & Cepat
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Pencatatan meter cepat dan responsif dengan penyimpanan instan per pelanggan.</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-cyan-600" />
                    Tarif Bertingkat Progresif
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Menghitung otomatis Grade 1, 2, 3, abonemen, dan denda secara real-time.</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Printer className="w-3.5 h-3.5 text-cyan-600" />
                    Cetak Kwitansi A5 & Struk 58mm
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Mendukung printer thermal Bluetooth kasir portabel dan kwitansi resmi A5 desa.</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-cyan-600" />
                    Kas Keuangan Otomatis
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Pelunasan tagihan otomatis masuk ke pembukuan kas desa tanpa input ganda.</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-600" />
                    Kirim Tagihan via WhatsApp
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Kirim rincian meter dan tagihan langsung ke WhatsApp pelanggan.</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-cyan-600" />
                    Database Google Sheets
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Serverless gratis dan aman di Google Drive milik desa sendiri.</p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-center">
              <button
                onClick={onOpenTentangModal}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-700 hover:to-sky-700 text-white rounded-2xl font-bold text-xs shadow-md shadow-cyan-600/20 flex items-center gap-2"
              >
                <Info className="w-4 h-4" />
                Buka Jendela Lengkap Tentang Aplikasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Tarif Bertingkat */}
      {activeTab === 'tarif' && (
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-sm space-y-4 text-xs sm:text-sm">
            <div className="border-b border-slate-100 dark:border-slate-700 pb-3 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Tarif Progresif: {activeTenant.nama}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tarif ini berlaku khusus untuk pelanggan {activeTenant.desa}
                </p>
              </div>
            </div>

            {/* Grade 1 */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>Grade 1 (Kebutuhan Dasar)</span>
                <span className="text-[11px] text-cyan-600 font-mono">1 s/d {form.batas_g1} m³</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    Batas Atas Grade 1 (m³):
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.batas_g1}
                    onChange={(e) => setForm({ ...form, batas_g1: parseInt(e.target.value) || 10 })}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    Tarif Grade 1 (Rp/m³):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={form.tarif_g1}
                    onChange={(e) => setForm({ ...form, tarif_g1: parseFloat(e.target.value) || 2000 })}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl font-mono font-bold text-cyan-600"
                  />
                </div>
              </div>
            </div>

            {/* Grade 2 */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>Grade 2 (Pemakaian Menengah)</span>
                <span className="text-[11px] text-cyan-600 font-mono">
                  {form.batas_g1 + 1} s/d {form.batas_g2} m³
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    Batas Atas Grade 2 (m³):
                  </label>
                  <input
                    type="number"
                    min={form.batas_g1 + 1}
                    value={form.batas_g2}
                    onChange={(e) => setForm({ ...form, batas_g2: parseInt(e.target.value) || 20 })}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    Tarif Grade 2 (Rp/m³):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={form.tarif_g2}
                    onChange={(e) => setForm({ ...form, tarif_g2: parseFloat(e.target.value) || 2500 })}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl font-mono font-bold text-cyan-600"
                  />
                </div>
              </div>
            </div>

            {/* Grade 3 */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>Grade 3 (Pemakaian Tinggi / Usaha)</span>
                <span className="text-[11px] text-cyan-600 font-mono">≥ {form.batas_g2 + 1} m³</span>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                  Tarif Grade 3 (Rp/m³):
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={form.tarif_g3}
                  onChange={(e) => setForm({ ...form, tarif_g3: parseFloat(e.target.value) || 3000 })}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl font-mono font-bold text-cyan-600"
                />
              </div>
            </div>

            {/* Abonemen & Denda */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="font-bold text-slate-800 dark:text-slate-200 block mb-1 text-xs">
                  Biaya Abonemen Bulanan (Rp):
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={form.abonemen}
                  onChange={(e) => setForm({ ...form, abonemen: parseFloat(e.target.value) || 5000 })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl font-mono font-bold text-emerald-600"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 dark:text-slate-200 block mb-1 text-xs">
                  Denda Keterlambatan (Rp):
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={form.denda}
                  onChange={(e) => setForm({ ...form, denda: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl font-mono font-bold"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-2xl font-bold bg-cyan-600 hover:bg-cyan-700 text-white shadow-md shadow-cyan-600/20 flex items-center gap-2 text-xs sm:text-sm disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan Perubahan Tarif'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tab: Multi-Tenant Desa */}
      {activeTab === 'multi_tenant' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-sm space-y-4 text-xs sm:text-sm">
          <div className="border-b border-slate-100 dark:border-slate-700 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Daftar Unit Pamsimas Terdaftar ({allTenants.length} Desa)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pindah unit atau tambahkan desa baru untuk mengelola pembukuan terpisah
              </p>
            </div>

            <button
              onClick={onOpenTenantModal}
              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Kelola / Ganti Unit
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allTenants.map((t) => {
              const isCurrent = t.id === activeTenant.id;
              return (
                <div
                  key={t.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/40 ring-1 ring-cyan-400'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="font-mono text-[10px] font-bold text-cyan-600 bg-cyan-100 dark:bg-cyan-950 px-1.5 py-0.5 rounded">
                        {t.kode}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1">
                        {t.nama}
                      </h4>
                      <p className="text-xs text-slate-500">{t.desa}, {t.kecamatan}</p>
                    </div>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-600 text-white">
                        Aktif
                      </span>
                    )}
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-0.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <div>Tarif G1: {formatRupiah(t.pengaturan?.tarif_g1 ?? 2000)}/m³ | G2: {formatRupiah(t.pengaturan?.tarif_g2 ?? 2500)}/m³</div>
                    <div>Abonemen: {formatRupiah(t.pengaturan?.abonemen ?? 5000)}/bln</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: PWA Installation Status */}
      {activeTab === 'pwa' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-sm space-y-4 text-xs sm:text-sm">
          <div className="border-b border-slate-100 dark:border-slate-700 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-2xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 flex items-center justify-center font-bold">
                📱
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Progressive Web App (PWA)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dapat dipasang ke layar utama HP Android & iPhone seperti aplikasi PlayStore/AppStore
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
              <span className="text-[11px] text-slate-500 block">Status Instalasi:</span>
              <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                {isInstalled ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Terpasang sebagai PWA Standalone
                  </>
                ) : isInstallable ? (
                  <>
                    <Sparkles className="w-4 h-4 text-cyan-500" />
                    Siap Dipasang ke Layar Utama
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4 text-slate-400" />
                    Berjalan di Browser Web
                  </>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
              <span className="text-[11px] text-slate-500 block">Offline Cache & Service Worker:</span>
              <div className="font-bold text-sm text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Aktif (Mendukung Input Offline)
              </div>
            </div>
          </div>

          {isInstallable && !isInstalled && (
            <div className="p-4 bg-gradient-to-r from-cyan-600 to-sky-600 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-sm">Pasang Sekarang ke Layar Utama</h4>
                <p className="text-xs text-cyan-100">Buka instan tanpa mengetik URL di peramban browser.</p>
              </div>
              <button
                onClick={install}
                className="px-4 py-2 bg-white text-cyan-700 rounded-xl font-bold text-xs shadow-md shrink-0 active:scale-95"
              >
                Install Aplikasi
              </button>
            </div>
          )}

          <div className="text-xs text-slate-500 space-y-1.5 pt-2">
            <div className="font-semibold text-slate-700 dark:text-slate-300">Keunggulan Fitur PWA:</div>
            <div>• <strong>Offline First</strong>: Petugas meter tetap bisa mencatat meteran di daerah pelosok tanpa sinyal internet.</div>
            <div>• <strong>Hemat Kuota</strong>: Aset visual dan ikon tersimpan di memori perangkat HP.</div>
            <div>• <strong>Tampilan Fullscreen</strong>: Menghilangkan bilah alamat browser sehingga navigasi terasa seperti aplikasi Android/iOS asli.</div>
          </div>
        </div>
      )}

      {/* Tab: Profil Pengelola & PIN */}
      {activeTab === 'pengelola' && (
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-sm space-y-4 text-xs sm:text-sm">
            <div className="border-b border-slate-100 dark:border-slate-700 pb-3">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Profil Unit: {activeTenant.nama}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Nama dan alamat ini akan tercetak pada kuitansi resmi dan pesan konfirmasi WhatsApp
              </p>
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nama Organisasi / Pamsimas / BUMDes:
              </label>
              <input
                type="text"
                required
                value={form.nama_pengelola}
                onChange={(e) => setForm({ ...form, nama_pengelola: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Alamat Kantor Pengelola:
              </label>
              <textarea
                rows={2}
                value={form.alamat_pengelola}
                onChange={(e) => setForm({ ...form, alamat_pengelola: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nomor Telepon / WhatsApp Pengelola:
                </label>
                <input
                  type="tel"
                  value={form.no_kontak}
                  onChange={(e) => setForm({ ...form, no_kontak: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  PIN Login Admin Unit:
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={form.admin_pin}
                  onChange={(e) => setForm({ ...form, admin_pin: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
            </div>

            {/* Pejabat Pengesahan Laporan & Kwitansi */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-cyan-600" />
                  <span>Pejabat Penandatangan Laporan & Bukti Kwitansi Resmi:</span>
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Nama Ketua dan Bendahara di bawah ini akan tercetak secara resmi pada kolom tanda tangan laporan tagihan bulanan dan kuitansi warga agar dokumen sah dan legal.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Nama Ketua PAMSIMAS / Pengelola:
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: H. Sutrisno, S.Pd"
                    value={form.nama_ketua || ''}
                    onChange={(e) => setForm({ ...form, nama_ketua: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Tercetak di kolom "Mengetahui: Ketua Pengelola"</span>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Nama Bendahara / Petugas Penagih:
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Siti Aminah"
                    value={form.nama_bendahara || ''}
                    onChange={(e) => setForm({ ...form, nama_bendahara: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Tercetak di kolom "Bendahara / Petugas Kasir"</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-2xl font-bold bg-cyan-600 hover:bg-cyan-700 text-white shadow-md shadow-cyan-600/20 flex items-center gap-2 text-xs sm:text-sm disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan Profil'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tab: Koneksi API Google Apps Script */}
      {activeTab === 'api' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-sm space-y-4 text-xs sm:text-sm">
            <div className="border-b border-slate-100 dark:border-slate-700 pb-3 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Integrasi Google Apps Script (Web App REST API)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Hubungkan database Google Sheet desa menggunakan Apps Script
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  api.isLiveConnected()
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                {api.isLiveConnected() ? 'Live Google Sheet' : 'Mode Simulator'}
              </span>
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                URL Google Apps Script Web App:
              </label>
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                value={apiUrlInput}
                onChange={(e) => setApiUrlInput(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSaveApiUrl}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-bold text-xs shadow-sm flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                Simpan URL API
              </button>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingApi}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl font-semibold text-xs border border-slate-200 dark:border-slate-600 flex items-center gap-1.5 disabled:opacity-50"
              >
                <CloudCheck className="w-4 h-4 text-cyan-600" />
                {testingApi ? 'Menguji...' : 'Tes Koneksi'}
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Mode Simulator Lokal (Offline Demo)
                </span>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Data Demo
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Aplikasi mendukung multi-tenant lengkap baik saat terhubung ke Google Apps Script maupun dalam mode lokal offline.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Panduan Deploy */}
      {activeTab === 'panduan' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-sm space-y-4 text-xs sm:text-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <div className="flex items-center gap-1.5 text-cyan-600 font-bold text-xs uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Arsitektur Opsi 1: Master SaaS (Database-per-Tenant)
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white mt-0.5">
                Panduan Setup Master Router Google Apps Script (Arunika Kreatif Media)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                1 Master Web App mengontrol semua spreadsheet desa terdaftar di MASTER_TENANTS
              </p>
            </div>

            <button
              type="button"
              onClick={copyAppsScriptCode}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 shrink-0 active:scale-95"
            >
              {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedCode ? 'Tersalin ke Clipboard!' : 'Salin Code.gs Master (v2.0)'}
            </button>
          </div>

          <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
            <div className="p-3.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 space-y-1">
              <span className="font-bold text-cyan-900 dark:text-cyan-200">Cara Kerja Konsep Opsi 1:</span>
              <p className="text-[11px] text-cyan-800 dark:text-cyan-300 leading-relaxed">
                Anda (Arunika Kreatif Media) memiliki <strong>1 Master Spreadsheet</strong> dengan sheet <code>MASTER_TENANTS</code> yang berisi: Kode Unik Desa, Nama Pamsimas, PIN Admin, ID Spreadsheet Desa, dan Status Aktif. Saat petugas membuka aplikasi dengan link <code>?tenant=PMS-MKM</code>, Master Web App otomatis membuka Spreadsheet Desa Makmur!
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
              <strong>1. Buat Script di script.google.com:</strong> Buat proyek baru di Google Apps Script akun pengembang.
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
              <strong>2. Tempel Kode Master v2.0:</strong> Klik tombol hijau di atas ("Salin Code.gs Master"), ganti seluruh isi script lalu Simpan (Ctrl+S).
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
              <strong>3. Jalankan setupMasterInfrastruktur():</strong> Pilih fungsi <code>setupMasterInfrastruktur</code> lalu klik <strong>Jalankan (Run)</strong> dan setujui izin akun Google. Master Spreadsheet otomatis dibuat lengkap dengan tabel <code>MASTER_TENANTS</code>.
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
              <strong>4. Deploy Web App Master (Cukup 1 Kali):</strong> Klik Deploy &gt; New deployment &gt; Type: Web app &gt; Execute as: <strong>Me</strong> &gt; Who has access: <strong>Anyone</strong>.
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
              <strong>5. Hubungkan ke Aplikasi Web:</strong> Tempel URL Web App berakhiran <code>/exec</code> ke kolom di tab "Google Apps Script" di aplikasi ini.
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
              <strong>6. Bagikan Link Khusus ke Setiap Desa:</strong> Di menu Multi-Tenant atau Pengaturan, klik tombol <strong>"Salin Link Akses Warga"</strong> (misal <code>https://aplikasi/?tenant=PMS-MKM</code>). Petugas desa bisa langsung membuka aplikasi yang terkoneksi khusus ke spreadsheet desa mereka!
            </div>
          </div>
        </div>
      )}

      {/* Modal Autentikasi Pengembang (Super Admin) */}
      {isDevAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-amber-950 to-orange-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm sm:text-base text-white">
                    Akses Pengembang
                  </h4>
                  <p className="text-xs text-amber-200/80">
                    Arunika Kreatif Media • Super Admin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDevAuthModalOpen(false)}
                className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDevLogin} className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-xs">
                Area ini khusus bagi pengembang untuk mendaftarkan unit desa baru, mengonfigurasi database spreadsheet, dan mengatur API Master.
              </p>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                  Kunci / PIN Master Pengembang:
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Key className="w-4 h-4 text-amber-500" />
                  </div>
                  <input
                    type={showDevPin ? 'text' : 'password'}
                    autoFocus
                    placeholder="Masukkan Kunci Pengembang"
                    value={devPinInput}
                    onChange={(e) => setDevPinInput(e.target.value)}
                    className="w-full min-h-[44px] pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDevPin(!showDevPin)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showDevPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {devPinError && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{devPinError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold text-xs shadow-md shadow-amber-600/20 flex items-center justify-center gap-2 transition-all active:scale-98"
              >
                <Unlock className="w-4 h-4" />
                <span>Buka Mode Super Admin</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
