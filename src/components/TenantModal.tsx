import React, { useState } from 'react';
import {
  Building2,
  Check,
  Plus,
  X,
  MapPin,
  Phone,
  Shield,
  Layers,
  ChevronRight,
  Droplet,
  Copy,
  ExternalLink,
  Sparkles,
  Link,
  Globe,
  Database,
  Search,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { Tenant, Pengaturan } from '../types';
import { api } from '../services/api';

interface TenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTenant: Tenant;
  onSelectTenant: (tenant: Tenant) => void;
}

export const TenantModal: React.FC<TenantModalProps> = ({
  isOpen,
  onClose,
  activeTenant,
  onSelectTenant
}) => {
  const [tenants, setTenants] = useState<Tenant[]>(() => api.listTenants());
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState('');
  const [copiedTenantKode, setCopiedTenantKode] = useState<string | null>(null);

  // Check Developer Mode
  const isDevMode = typeof window !== 'undefined' && sessionStorage.getItem('cpam_dev_mode') === 'true';

  // Quick Master Code Lookup State
  const [lookupKode, setLookupKode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupMsg, setLookupMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form State Tambah Desa / Unit Baru
  const [formData, setFormData] = useState({
    id: '',
    kode: '',
    nama: '',
    desa: '',
    kecamatan: '',
    alamat: '',
    no_kontak: '',
    admin_pin: '1234',
    tgl_kadaluarsa: '2027-12-31',
    tarif_g1: 2000,
    tarif_g2: 2500,
    tarif_g3: 3000,
    batas_g1: 10,
    batas_g2: 20,
    abonemen: 5000,
    denda: 0
  });

  const [savingNew, setSavingNew] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSelect = (t: Tenant) => {
    if (!isDevMode && t.id !== activeTenant.id) {
      alert(`Peralihan unit desa dibatasi. Anda terautentikasi untuk unit ${activeTenant.nama}. Silakan login sebagai Super Admin jika Anda pengembang.`);
      return;
    }
    api.setActiveTenant(t.id);
    onSelectTenant(t);
    onClose();
  };

  const handleCopyLink = async (t: Tenant, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const baseUrl = window.location.origin + window.location.pathname;
      const shareUrl = `${baseUrl}?tenant=${t.kode}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedTenantKode(t.kode);
      setTimeout(() => setCopiedTenantKode(null), 2500);
    } catch (err) {
      console.error('Gagal menyalin link:', err);
    }
  };

  const handleLookupMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupKode.trim()) return;

    setLookupLoading(true);
    setLookupMsg(null);

    try {
      const res = await api.verifikasiTenantMaster(lookupKode.trim());
      if (res && (res.data || res.kode)) {
        const item = res.data || res;
        // Daftarkan atau update di lokal
        let matched = api.listTenants().find(t => t.kode.toUpperCase() === item.kode.toUpperCase());
        if (!matched) {
          matched = api.createTenant({
            kode: item.kode,
            nama: item.nama,
            desa: item.desa,
            kecamatan: item.kecamatan || '',
            alamat: item.desa,
            no_kontak: item.no_hp || '',
            admin_pin: '1234',
            spreadsheet_id: item.spreadsheet_id,
            spreadsheet_url: item.spreadsheet_url,
            status: item.status || 'Aktif',
            tgl_kadaluarsa: item.tgl_kadaluarsa || '2027-12-31'
          });
        } else {
          matched.spreadsheet_id = item.spreadsheet_id || matched.spreadsheet_id;
          matched.spreadsheet_url = item.spreadsheet_url || matched.spreadsheet_url;
          matched.status = item.status || matched.status;
          api.updateTenant(matched);
        }

        setTenants(api.listTenants());
        setLookupMsg({
          type: 'success',
          text: `Ditemukan: ${item.nama} (${item.desa})! Mengalihkan...`
        });

        setTimeout(() => {
          handleSelect(matched!);
        }, 1000);
      } else {
        setLookupMsg({ type: 'error', text: 'Kode desa tidak ditemukan di Master Registry.' });
      }
    } catch (err: any) {
      setLookupMsg({ type: 'error', text: err.message || 'Gagal mencari kode desa.' });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim() || !formData.desa.trim()) {
      setErrorMsg('Nama Pamsimas dan Nama Desa wajib diisi');
      return;
    }

    setSavingNew(true);
    setErrorMsg('');

    try {
      const kode = (formData.kode || `PMS-${formData.desa.slice(0, 3).toUpperCase()}`).trim().toUpperCase();

      const res = await api.buatTenantBaruMaster({
        kode,
        nama: formData.nama.trim(),
        desa: formData.desa.trim(),
        kecamatan: formData.kecamatan.trim(),
        admin_pin: formData.admin_pin || '1234',
        no_hp: formData.no_kontak || '',
        tgl_kadaluarsa: formData.tgl_kadaluarsa || '2027-12-31'
      });

      const updatedList = api.listTenants();
      setTenants(updatedList);
      const newlyCreated = updatedList.find(t => t.kode.toUpperCase() === kode.toUpperCase());
      if (newlyCreated) {
        onSelectTenant(newlyCreated);
      }
      setShowAddForm(false);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal membuat unit desa baru');
    } finally {
      setSavingNew(false);
    }
  };

  const filteredTenants = tenants.filter(
    (t) =>
      t.nama.toLowerCase().includes(search.toLowerCase()) ||
      t.desa.toLowerCase().includes(search.toLowerCase()) ||
      t.kode.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-800 w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 backdrop-blur-md text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                Multi-Tenant: Unit Desa & Spreadsheet
              </h3>
              <p className="text-xs text-cyan-200/80">
                Database-per-Tenant (1 Desa, 1 Spreadsheet Khusus)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {!showAddForm ? (
            <>
              {/* Box Cari / Hubungkan Kode Unik Desa (Master SaaS) - Khusus Pengembang */}
              {isDevMode ? (
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-900 dark:to-amber-950/40 border border-amber-200/80 dark:border-amber-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                      <Database className="w-3.5 h-3.5 text-amber-600" />
                      <span>Registrasi Master Desa (Khusus Pengembang)</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold bg-amber-600 text-white px-1.5 py-0.5 rounded">
                      Super Admin
                    </span>
                  </div>

                  <form onSubmit={handleLookupMaster} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Masukkan Kode Desa (cth: PMS-MKM)..."
                      value={lookupKode}
                      onChange={(e) => setLookupKode(e.target.value.toUpperCase())}
                      className="flex-1 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={lookupLoading || !lookupKode.trim()}
                      className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-sm flex items-center gap-1 shrink-0"
                    >
                      <Search className="w-3.5 h-3.5" />
                      {lookupLoading ? 'Memeriksa...' : 'Hubungkan'}
                    </button>
                  </form>

                  {lookupMsg && (
                    <div className={`text-[11px] p-2 rounded-xl flex items-center gap-1.5 ${
                      lookupMsg.type === 'success'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}>
                      {lookupMsg.type === 'success' ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                      <span>{lookupMsg.text}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-cyan-600 shrink-0" />
                    <span>Pendaftaran unit baru & pembuatan spreadsheet dikelola resmi oleh Pengembang (Arunika Kreatif Media).</span>
                  </div>
                </div>
              )}

              {/* Search & Add New Tenant Action */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Cari desa atau nama Pamsimas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />

                {isDevMode && (
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="px-3.5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm shrink-0 active:scale-95 transition-transform"
                    title="Tambah klien desa baru"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Tambah Desa</span>
                  </button>
                )}
              </div>

              {/* Tenant Cards List */}
              <div className="space-y-2.5">
                {filteredTenants.map((t) => {
                  const isActive = t.id === activeTenant.id;
                  const isCopied = copiedTenantKode === t.kode;
                  const hasSpreadsheet = !!(t.spreadsheet_url || t.spreadsheet_id);

                  return (
                    <div
                      key={t.id}
                      onClick={() => handleSelect(t)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all space-y-2.5 ${
                        isActive
                          ? 'border-cyan-500 bg-cyan-50/60 dark:bg-cyan-950/40 shadow-sm ring-1 ring-cyan-400'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${
                              isActive
                                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Droplet className="w-4 h-4" />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                {t.nama}
                              </span>
                              <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-700 text-cyan-700 dark:text-cyan-300 px-1.5 py-0.5 rounded font-bold">
                                {t.kode}
                              </span>
                              {t.status && t.status !== 'Aktif' && (
                                <span className="text-[9px] bg-rose-100 text-rose-700 dark:bg-rose-950 px-1.5 py-0.5 rounded font-bold">
                                  {t.status}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              <span className="flex items-center gap-1 truncate">
                                <MapPin className="w-3 h-3 text-cyan-600 shrink-0" />
                                {t.desa}, {t.kecamatan}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-600 text-white text-[11px] font-bold shadow-sm">
                              <Check className="w-3.5 h-3.5" />
                              Dipilih
                            </span>
                          ) : (
                            <span className="text-slate-400 hover:text-cyan-600 text-xs font-semibold flex items-center">
                              Buka <ChevronRight className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Bar per Tenant: Salin Link Akses & Buka Google Sheet */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between text-[11px] gap-2">
                        {/* Copy Access Link */}
                        <button
                          type="button"
                          onClick={(e) => handleCopyLink(t, e)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-semibold transition-colors ${
                            isCopied
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                          }`}
                          title="Salin tautan login instan untuk dikirim ke pengurus desa"
                        >
                          <Copy className="w-3 h-3 text-cyan-600" />
                          <span>{isCopied ? 'Link Desa Tersalin!' : 'Salin Link Akses Warga'}</span>
                        </button>

                        {/* Open Google Sheet if exists */}
                        {t.spreadsheet_url ? (
                          <a
                            href={t.spreadsheet_url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 hover:text-emerald-700"
                            title="Buka Google Spreadsheet desa ini"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Buka Sheet Desa</span>
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            {api.isLiveConnected() ? 'Sheet Master Terhubung' : 'PWA Simulator'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Form Tambah Desa / Unit Baru */
            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-cyan-600" />
                  Tambah Unit Desa Baru (Auto-Provisioning)
                </h4>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Kembali
                </button>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Unit / Pamsimas: *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: PAMSIMAS SUMBER WARAS"
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Desa: *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Desa Karangtengah"
                    value={formData.desa}
                    onChange={(e) => setFormData({ ...formData, desa: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kecamatan:
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Kec. Sejahtera"
                    value={formData.kecamatan}
                    onChange={(e) => setFormData({ ...formData, kecamatan: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kode Unik Tenant:
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: PMS-KTG"
                    value={formData.kode}
                    onChange={(e) => setFormData({ ...formData, kode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    PIN Admin Desa:
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={formData.admin_pin}
                    onChange={(e) => setFormData({ ...formData, admin_pin: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    No. Telepon / WhatsApp Pengurus:
                  </label>
                  <input
                    type="tel"
                    placeholder="08123456789"
                    value={formData.no_kontak}
                    onChange={(e) => setFormData({ ...formData, no_kontak: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-[11px] text-cyan-800 dark:text-cyan-300 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                <span>
                  {api.isLiveConnected()
                    ? 'Master Web App akan otomatis membuat 1 file Google Spreadsheet terpisah di Google Drive pengembang lengkap dengan seluruh tabel dan 5 data contoh!'
                    : 'Aplikasi berjalan di mode simulator. Data baru akan disimpan di memori PWA offline.'}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={savingNew}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-cyan-600/20 flex items-center gap-1.5"
                >
                  {savingNew ? 'Membuat Spreadsheet...' : 'Buat & Daftarkan Desa'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
