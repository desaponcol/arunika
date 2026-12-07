import React, { useState, useEffect } from 'react';
import {
  Lock,
  X,
  KeyRound,
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Crown,
  Sparkles,
  Key
} from 'lucide-react';
import { api } from '../services/api';
import { Tenant } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTenant: Tenant;
  onSuccess: (tenant?: Tenant, asSuperAdmin?: boolean) => void;
  initialMode?: 'tenant' | 'superadmin';
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  activeTenant,
  onSuccess,
  initialMode = 'tenant'
}) => {
  const [authRole, setAuthRole] = useState<'tenant' | 'superadmin'>(initialMode);
  
  // Tenant Mode Form State
  const [kodeTenant, setKodeTenant] = useState<string>(() => activeTenant?.kode || 'PMS-SKM');
  const [pin, setPin] = useState<string>('');
  const [showPin, setShowPin] = useState<boolean>(false);
  const [showChangeUnit, setShowChangeUnit] = useState<boolean>(false);
  const [isUrlLocked, setIsUrlLocked] = useState<boolean>(false);

  // Super Admin Mode Form State
  const [superAdminKey, setSuperAdminKey] = useState<string>('');
  const [showSuperAdminKey, setShowSuperAdminKey] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const registeredTenants = api.listTenants();

  useEffect(() => {
    if (isOpen) {
      setAuthRole(initialMode);
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const urlParamTenant = urlParams.get('tenant') || urlParams.get('kode') || urlParams.get('unit');
        if (urlParamTenant) {
          setKodeTenant(urlParamTenant.trim().toUpperCase());
          setIsUrlLocked(true);
          setShowChangeUnit(false);
        } else {
          setKodeTenant(activeTenant?.kode || 'PMS-SKM');
          setIsUrlLocked(false);
          setShowChangeUnit(false);
        }
      }
      setPin('');
      setSuperAdminKey('');
      setErrorMsg('');
    }
  }, [isOpen, activeTenant, initialMode]);

  const matchedTenant = registeredTenants.find(
    (t) => t.kode.toUpperCase() === kodeTenant.trim().toUpperCase()
  );

  if (!isOpen) return null;

  // Handler Login Petugas Unit Desa
  const handleTenantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kodeTenant.trim()) {
      setErrorMsg('Masukkan Kode Unit / Desa Anda');
      return;
    }
    if (!pin.trim()) {
      setErrorMsg('Masukkan PIN Keamanan Petugas');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await api.login(pin.trim(), kodeTenant.trim().toUpperCase());
      if (res.success) {
        onSuccess(res.tenant, false);
        onClose();
        setPin('');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Login gagal. Periksa kembali Kode Desa & PIN Keamanan Anda.');
    } finally {
      setLoading(false);
    }
  };

  // Handler Login Super Admin (Pengembang Arunika Kreatif Media)
  const handleSuperAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!superAdminKey.trim()) {
      setErrorMsg('Masukkan Kunci Master Super Admin');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    // Kunci Master Super Admin
    const validMasterKeys = ['12345', 'AKM2026', 'ADMIN2026', 'SUPERADMIN'];

    setTimeout(() => {
      if (validMasterKeys.includes(superAdminKey.trim())) {
        const adminToken = 'superadmin-session-' + Date.now();
        api.setToken(adminToken);
        onSuccess(undefined, true);
        onClose();
        setSuperAdminKey('');
      } else {
        setErrorMsg('Kunci Master Super Admin salah. Akses ditolak.');
      }
      setLoading(false);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        {/* Header Branding */}
        <div className={`p-4 sm:p-5 text-white relative transition-colors ${
          authRole === 'superadmin'
            ? 'bg-gradient-to-r from-slate-950 via-amber-950 to-orange-950'
            : 'bg-gradient-to-r from-slate-900 via-sky-950 to-blue-950'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white p-1 shadow-md flex items-center justify-center shrink-0 overflow-hidden border border-white/20">
                <img
                  src="https://res.cloudinary.com/maswardi/image/upload/v1790783333/Screenshot_2026-09-30_224730_ftzont.png"
                  alt="Logo C-PAM"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h4 className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                  <span>{authRole === 'superadmin' ? 'Super Admin Portal' : 'C-PAM Portal'}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                    authRole === 'superadmin'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                  }`}>
                    {authRole === 'superadmin' ? 'Master' : 'Secure'}
                  </span>
                </h4>
                <p className="text-xs text-slate-300">
                  {authRole === 'superadmin' ? 'Arunika Kreatif Media • Akses Pusat' : 'Smart Water Management'}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Role Segmented Tabs Switcher */}
          <div className="grid grid-cols-2 p-1 bg-black/30 rounded-2xl mt-4 text-xs font-bold gap-1 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setAuthRole('tenant');
                setErrorMsg('');
              }}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                authRole === 'tenant'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Petugas Unit</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthRole('superadmin');
                setErrorMsg('');
              }}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                authRole === 'superadmin'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Super Admin</span>
            </button>
          </div>
        </div>

        {/* Form Body: Role 1 - Petugas Unit Pamsimas */}
        {authRole === 'tenant' && (
          <form onSubmit={handleTenantSubmit} className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm animate-fadeIn">
            {/* Unit Identification Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-cyan-600" />
                  Unit Pamsimas
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                  Terisolasi Privat
                </span>
              </div>

              <div className="min-w-0">
                <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {matchedTenant ? matchedTenant.nama : activeTenant.nama}
                </h5>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {matchedTenant ? `${matchedTenant.desa}, ${matchedTenant.kecamatan}` : `${activeTenant.desa}, ${activeTenant.kecamatan}`}
                </p>
              </div>

              {!isUrlLocked && (
                <div className="pt-1 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-mono">
                    Kode: <strong className="text-slate-700 dark:text-slate-300">{kodeTenant}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowChangeUnit(!showChangeUnit)}
                    className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                  >
                    {showChangeUnit ? 'Tutup Pilihan Kode' : 'Ganti Kode Unit'}
                  </button>
                </div>
              )}
            </div>

            {/* Input Ganti Kode Unit (Manual) */}
            {showChangeUnit && !isUrlLocked && (
              <div className="space-y-1 animate-fadeIn">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Masukkan Kode Unit Desa Anda:
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Building2 className="w-4 h-4 text-cyan-600" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: PMS-SKM"
                    value={kodeTenant}
                    onChange={(e) => setKodeTenant(e.target.value.toUpperCase())}
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold text-xs uppercase focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* PIN Petugas */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                  PIN Keamanan Petugas:
                </label>
                <span className="text-[11px] text-slate-400">
                  4-6 Angka Rahasia
                </span>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4 text-cyan-600" />
                </div>
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  autoFocus
                  placeholder="Masukkan PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full min-h-[46px] pl-9 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-base font-semibold tracking-widest text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="min-h-[44px] min-w-[44px] absolute inset-y-0 right-0 pr-3 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  tabIndex={-1}
                  title={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs flex items-start gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="leading-snug">{errorMsg}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-cyan-600 hover:bg-cyan-700 active:bg-cyan-800 text-white font-bold text-sm shadow-lg shadow-cyan-600/25 transition-all flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Masuk ke Dashboard Unit</span>
                  <ArrowRight className="w-4 h-4 ml-0.5" />
                </>
              )}
            </button>

            <div className="pt-2 text-center">
              <p className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Akses privat khusus unit {matchedTenant ? matchedTenant.nama : activeTenant.nama}</span>
              </p>
            </div>
          </form>
        )}

        {/* Form Body: Role 2 - Super Admin / Pengembang (Arunika Kreatif Media) */}
        {authRole === 'superadmin' && (
          <form onSubmit={handleSuperAdminSubmit} className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm animate-fadeIn">
            {/* Super Admin Privileges Box */}
            <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-xs">
                <Crown className="w-4 h-4 text-amber-600" />
                <span>Hak Istimewa Super Admin (Pengembang)</span>
              </div>
              <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                Akses tanpa batas untuk mengelola seluruh desa mitra, menambah database desa baru, membuat spreadsheet, dan konfigurasi master server.
              </p>
            </div>

            {/* Input Kunci Super Admin */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Kunci / Password Master Super Admin:
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Key className="w-4 h-4 text-amber-500" />
                </div>
                <input
                  type={showSuperAdminKey ? 'text' : 'password'}
                  autoFocus
                  placeholder="Masukkan Kunci Master (cth: 12345 atau AKM2026)"
                  value={superAdminKey}
                  onChange={(e) => setSuperAdminKey(e.target.value)}
                  className="w-full min-h-[46px] pl-9 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowSuperAdminKey(!showSuperAdminKey)}
                  className="min-h-[44px] min-w-[44px] absolute inset-y-0 right-0 pr-3 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  tabIndex={-1}
                >
                  {showSuperAdminKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs flex items-start gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="leading-snug">{errorMsg}</span>
              </div>
            )}

            {/* Submit Button Super Admin */}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 active:from-amber-800 active:to-orange-800 text-white font-bold text-sm shadow-lg shadow-amber-600/25 transition-all flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Memverifikasi Master...</span>
                </>
              ) : (
                <>
                  <Crown className="w-4 h-4" />
                  <span>Masuk Sebagai Super Admin</span>
                  <ArrowRight className="w-4 h-4 ml-0.5" />
                </>
              )}
            </button>

            <div className="pt-2 text-center">
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Pusat Pengembang • Arunika Kreatif Media
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
