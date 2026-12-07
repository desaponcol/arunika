import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Phone,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Gauge,
  Calendar,
  X,
  Save,
  MessageSquare,
  RotateCcw,
  QrCode
} from 'lucide-react';
import { Pelanggan, Tenant } from '../types';
import { formatAngka, formatTanggal, getNextNoSambungan } from '../utils/formatters';
import { api } from '../services/api';
import { CetakBarcodeModal } from './CetakBarcodeModal';

interface PelangganListProps {
  activeTenant: Tenant;
  onSelectCetakPelanggan?: (pelanggan: Pelanggan) => void;
  openBarcodeSignal?: number;
}

export const PelangganList: React.FC<PelangganListProps> = ({
  activeTenant,
  onSelectCetakPelanggan,
  openBarcodeSignal = 0
}) => {
  const [customers, setCustomers] = useState<Pelanggan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'Semua' | 'Aktif' | 'Nonaktif'>('Aktif');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Pelanggan | null>(null);
  const [formData, setFormData] = useState({
    no_sambungan: '',
    nama: '',
    alamat: '',
    no_hp: '',
    meter_awal: 0,
    status_aktif: 'Aktif' as 'Aktif' | 'Nonaktif'
  });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Delete Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<Pelanggan | null>(null);

  // Barcode Print Modal State
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [barcodeTargetCustomer, setBarcodeTargetCustomer] = useState<Pelanggan | null>(null);

  useEffect(() => {
    loadCustomers();
  }, [activeTenant.id]);

  useEffect(() => {
    if (openBarcodeSignal > 0) {
      setBarcodeTargetCustomer(null);
      setIsBarcodeModalOpen(true);
    }
  }, [openBarcodeSignal]);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await api.listPelanggan();
      setCustomers(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat data pelanggan');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingCustomer(null);
    const autoNo = getNextNoSambungan(customers, activeTenant.kode);
    setFormData({
      no_sambungan: autoNo,
      nama: '',
      alamat: '',
      no_hp: '',
      meter_awal: 0,
      status_aktif: 'Aktif'
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: Pelanggan) => {
    setEditingCustomer(c);
    setFormData({
      no_sambungan: c.no_sambungan,
      nama: c.nama,
      alamat: c.alamat,
      no_hp: c.no_hp,
      meter_awal: c.meter_awal,
      status_aktif: c.status_aktif
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim()) {
      setErrorMsg('Nama pelanggan wajib diisi');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      if (editingCustomer) {
        await api.savePelanggan({
          ...editingCustomer,
          ...formData
        });
        setSuccessMsg(`Pelanggan ${formData.nama} berhasil diperbarui!`);
      } else {
        await api.savePelanggan({
          ...formData,
          tenant_id: activeTenant.id,
          tgl_daftar: new Date().toISOString().slice(0, 10)
        });
        setSuccessMsg(`Pelanggan baru ${formData.nama} berhasil ditambahkan!`);
      }
      setIsModalOpen(false);
      loadCustomers();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan pelanggan');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.hapusPelanggan(deleteTarget.id);
      setSuccessMsg(`Pelanggan ${deleteTarget.nama} dinonaktifkan`);
      setDeleteTarget(null);
      loadCustomers();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menghapus pelanggan');
    } finally {
      setSaving(false);
    }
  };

  const filtered = customers.filter((c) => {
    const matchStatus = filterStatus === 'Semua' || c.status_aktif === filterStatus;
    const matchSearch =
      c.nama.toLowerCase().includes(search.toLowerCase()) ||
      c.no_sambungan.toLowerCase().includes(search.toLowerCase()) ||
      c.alamat.toLowerCase().includes(search.toLowerCase()) ||
      c.no_hp.includes(search);
    return matchStatus && matchSearch;
  });

  return (
    <div className="pb-10 max-w-4xl mx-auto px-3 sm:px-4 py-3">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <Users className="w-4 h-4" />
            <span>Unit: {activeTenant.nama} ({activeTenant.desa})</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Data Sambungan Rumah (SR)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total {customers.filter((c) => c.status_aktif === 'Aktif').length} pelanggan aktif terdaftar di {activeTenant.desa}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setBarcodeTargetCustomer(null);
              setIsBarcodeModalOpen(true);
            }}
            disabled={loading || customers.length === 0}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200 rounded-2xl text-xs sm:text-sm font-bold border border-indigo-200 dark:border-indigo-800 transition-all active:scale-95 shadow-xs disabled:opacity-50"
            title="Cetak kartu ID barcode pelanggan (A4 & Stiker Thermal)"
          >
            <QrCode className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />
            <span>Cetak ID Barcode</span>
          </button>

          <button
            type="button"
            onClick={() => loadCustomers()}
            disabled={loading}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl text-xs sm:text-sm font-bold border border-slate-200 dark:border-slate-700 transition-all active:scale-95 shadow-xs"
            title="Muat ulang 100% data langsung dari Google Spreadsheet"
          >
            <RotateCcw className={`w-4 h-4 text-cyan-600 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden xs:inline">Sinkronkan Data</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-2xl text-xs sm:text-sm font-bold shadow-md shadow-cyan-600/20 transition-all active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah SR Baru</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 mb-4 shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama, no sambungan, atau nomor HP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-slate-400 text-[11px] mr-1">Status:</span>
          {(['Aktif', 'Nonaktif', 'Semua'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors ${
                filterStatus === st
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards List */}
      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center">
          <div className="w-6 h-6 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin mb-2" />
          Memuat daftar pelanggan {activeTenant.nama}...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6">
          <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Tidak ada pelanggan ditemukan
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Silakan sesuaikan kata kunci pencarian atau tambah pelanggan baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((c) => (
            <div
              key={c.id}
              className={`bg-white dark:bg-slate-800 rounded-2xl border p-4 shadow-sm hover:shadow-md transition-all ${
                c.status_aktif === 'Aktif'
                  ? 'border-slate-200 dark:border-slate-700'
                  : 'border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50 dark:bg-slate-900/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-semibold text-cyan-800 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-200 dark:border-cyan-800 px-2 py-0.5 rounded-lg tabular-nums">
                      {c.no_sambungan}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        c.status_aktif === 'Aktif'
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {c.status_aktif}
                    </span>
                  </div>
                  <h3 className="font-bold text-base sm:text-[17px] text-slate-900 dark:text-white mt-1">
                    {c.nama}
                  </h3>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(c)}
                    className="min-h-[44px] min-w-[44px] p-2 text-slate-600 dark:text-slate-300 hover:text-cyan-600 hover:bg-cyan-50 dark:hover:bg-cyan-950/50 rounded-xl transition-all active:scale-95 flex items-center justify-center"
                    title="Ubah data"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {c.status_aktif === 'Aktif' && (
                    <button
                      onClick={() => setDeleteTarget(c)}
                      className="min-h-[44px] min-w-[44px] p-2 text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-all active:scale-95 flex items-center justify-center"
                      title="Nonaktifkan pelanggan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Detail Info */}
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{c.alamat || 'Alamat belum diatur'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Gauge className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Meter Awal: <strong className="text-slate-900 dark:text-slate-100 tabular-nums font-bold">{formatAngka(c.meter_awal)} m³</strong>
                  </span>
                </div>
                {c.tgl_daftar && (
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>Terdaftar sejak {formatTanggal(c.tgl_daftar)}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons: Barcode ID & WhatsApp */}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs text-slate-500 truncate">
                  {c.no_hp ? c.no_hp : 'Tanpa No. HP'}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBarcodeTargetCustomer(c);
                      setIsBarcodeModalOpen(true);
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold transition-all active:scale-95"
                    title={`Cetak kartu barcode ${c.nama}`}
                  >
                    <QrCode className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Kartu Barcode</span>
                  </button>

                  {c.no_hp && (
                    <a
                      href={`https://wa.me/${c.no_hp.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(`Halo Bapak/Ibu ${c.nama} (${c.no_sambungan}), kami dari pengelola ${activeTenant.nama}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 text-xs font-semibold transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Customer Modal (Mobile-First Bottom Sheet on Phone) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {editingCustomer ? 'Edit Data Pelanggan' : `Tambah Pelanggan (${activeTenant.desa})`}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-4 space-y-3.5 text-xs sm:text-sm overflow-y-auto">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nomor Sambungan Rumah (No. SR):
                </label>
                <input
                  type="text"
                  required
                  value={formData.no_sambungan}
                  onChange={(e) => setFormData({ ...formData, no_sambungan: e.target.value })}
                  placeholder={`${activeTenant.kode}-001`}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap Pelanggan:
                </label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Contoh: Pak Budi Santoso"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Alamat / Dusun / RT-RW:
                </label>
                <input
                  type="text"
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  placeholder="Contoh: Dusun Krajan RT 02 / RW 01"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    No. HP / WA:
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={formData.no_hp}
                    onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                    placeholder="08123456789"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Meter Awal (m³):
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={formData.meter_awal}
                    onChange={(e) => setFormData({ ...formData, meter_awal: parseFloat(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Status Sambungan:
                </label>
                <select
                  value={formData.status_aktif}
                  onChange={(e) => setFormData({ ...formData, status_aktif: e.target.value as any })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                >
                  <option value="Aktif">Aktif (Dialiri Air)</option>
                  <option value="Nonaktif">Nonaktif (Diputus / Segel Sementara)</option>
                </select>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white shadow-md shadow-cyan-600/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 mx-auto flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-base text-slate-900 dark:text-white">
              Nonaktifkan Pelanggan?
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Pelanggan <strong>{deleteTarget.nama}</strong> ({deleteTarget.no_sambungan}) akan dinonaktifkan di {activeTenant.desa}.
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm disabled:opacity-50"
              >
                {saving ? 'Memproses...' : 'Ya, Nonaktifkan'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Printable Customer Barcode Cards Modal */}
      <CetakBarcodeModal
        isOpen={isBarcodeModalOpen}
        onClose={() => setIsBarcodeModalOpen(false)}
        activeTenant={activeTenant}
        customers={customers}
        initialCustomer={barcodeTargetCustomer}
      />
    </div>
  );
};
