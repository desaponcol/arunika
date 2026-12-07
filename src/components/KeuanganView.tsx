import React, { useState, useEffect } from 'react';
import {
  WalletCards,
  TrendingUp,
  TrendingDown,
  Scale,
  PlusCircle,
  Trash2,
  Calendar,
  Tag,
  AlertTriangle,
  CheckCircle2,
  X,
  Droplet,
  Save,
  BarChart3,
  RotateCw
} from 'lucide-react';
import { TransaksiKeuangan } from '../types';
import { formatRupiah, formatTanggal, formatPeriode } from '../utils/formatters';
import { api } from '../services/api';

interface KeuanganViewProps {
  periode: string;
}

export const KeuanganView: React.FC<KeuanganViewProps> = ({ periode }) => {
  const [transactions, setTransactions] = useState<TransaksiKeuangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'Semua' | 'Pemasukan' | 'Pengeluaran'>('Semua');

  // Modal Input Transaksi Manual
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    tanggal: new Date().toISOString().slice(0, 10),
    tipe: 'Pengeluaran' as 'Pemasukan' | 'Pengeluaran',
    kategori: 'Perawatan Pompa',
    keterangan: '',
    jumlah: ''
  });

  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TransaksiKeuangan | null>(null);
  const [notif, setNotif] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    loadTransactions();
    const handleSync = () => loadTransactions();
    window.addEventListener('storage', handleSync);
    window.addEventListener('pamsimas_data_updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('pamsimas_data_updated', handleSync);
    };
  }, [periode]);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const data = await api.listKeuangan(periode);
      setTransactions(data);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal memuat transaksi keuangan' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const jml = parseFloat(formData.jumlah);
    if (isNaN(jml) || jml <= 0) {
      setNotif({ type: 'error', message: 'Jumlah nominal harus lebih dari Rp 0' });
      return;
    }

    setSaving(true);
    try {
      await api.simpanTransaksi({
        tanggal: formData.tanggal,
        tipe: formData.tipe,
        kategori: formData.kategori,
        keterangan: formData.keterangan,
        jumlah: jml,
        sumber: 'Manual'
      });

      setNotif({ type: 'success', message: `Transaksi ${formData.tipe.toLowerCase()} berhasil dicatat!` });
      setIsModalOpen(false);
      setFormData({
        tanggal: new Date().toISOString().slice(0, 10),
        tipe: 'Pengeluaran',
        kategori: 'Perawatan Pompa',
        keterangan: '',
        jumlah: ''
      });
      loadTransactions();
      setTimeout(() => setNotif(null), 3500);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal menyimpan transaksi' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.hapusTransaksi(deleteTarget.id);
      setNotif({ type: 'success', message: 'Transaksi berhasil dihapus' });
      setDeleteTarget(null);
      loadTransactions();
      setTimeout(() => setNotif(null), 3000);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal menghapus transaksi' });
    } finally {
      setSaving(false);
    }
  };

  // Ringkasan Finansial Periode Ini
  const totalPemasukan = transactions
    .filter((t) => t.tipe === 'Pemasukan')
    .reduce((sum, t) => sum + t.jumlah, 0);

  const totalPengeluaran = transactions
    .filter((t) => t.tipe === 'Pengeluaran')
    .reduce((sum, t) => sum + t.jumlah, 0);

  const saldoBersih = totalPemasukan - totalPengeluaran;

  const filteredTransactions = transactions.filter((t) => {
    if (filterType === 'Semua') return true;
    return t.tipe === filterType;
  });

  // Data perbandingan visual batang
  const maxVal = Math.max(totalPemasukan, totalPengeluaran, 1);
  const pemasukanBarPct = Math.round((totalPemasukan / maxVal) * 100);
  const pengeluaranBarPct = Math.round((totalPengeluaran / maxVal) * 100);

  const defaultKategoriPengeluaran = [
    'Listrik PLN Pompa',
    'Perawatan Pompa',
    'Bahan Kimia / Kaporit',
    'Perbaikan Pipa Bocor',
    'Honor Petugas / Bendahara',
    'Pembelian Meteran Baru',
    'ATK & Operasional Kantor',
    'Kas Desa / BUMDes',
    'Lainnya'
  ];

  const defaultKategoriPemasukan = [
    'Retribusi Air',
    'Biaya Sambungan Baru (Pasang)',
    'Modal Awal Desa / Hibah',
    'Denda Keterlambatan',
    'Bunga Bank',
    'Pemasukan Lainnya'
  ];

  return (
    <div className="pb-10 max-w-4xl mx-auto px-3 sm:px-4 py-3">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <WalletCards className="w-4 h-4" />
            Laporan Kas & Keuangan
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Buku Kas {formatPeriode(periode)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pencatatan retribusi air otomatis & pembukuan operasional Pamsimas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadTransactions()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-700/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 active:scale-95 disabled:opacity-50"
            title="Segarkan Buku Kas"
          >
            <RotateCw className={`w-4 h-4 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Segarkan Kas</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-cyan-600/20 transition-all shrink-0 active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            Catat Transaksi Manual
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notif && (
        <div
          className={`mb-4 p-3 rounded-xl border text-xs flex items-center gap-2 animate-fadeIn ${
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

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {/* Pemasukan */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-emerald-100 dark:border-emerald-950/60 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Total Pemasukan
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono">
            {formatRupiah(totalPemasukan)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            Retribusi lunas + pemasukan lain
          </span>
        </div>

        {/* Pengeluaran */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-rose-100 dark:border-rose-950/60 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
              Total Pengeluaran
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-600">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-rose-700 dark:text-rose-400 font-mono">
            {formatRupiah(totalPengeluaran)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            Listrik, pipa, honor & operasional
          </span>
        </div>

        {/* Saldo Kas */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-cyan-100 dark:border-cyan-950/60 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
              Saldo Bersih Kas
            </span>
            <div className="w-7 h-7 rounded-lg bg-cyan-100 dark:bg-cyan-950/60 flex items-center justify-center text-cyan-600">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-xl font-extrabold font-mono ${
              saldoBersih >= 0
                ? 'text-cyan-800 dark:text-cyan-300'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatRupiah(saldoBersih)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            {saldoBersih >= 0 ? 'Surplus operasional' : 'Defisit operasional'}
          </span>
        </div>
      </div>

      {/* Monthly Bar Comparison Visual */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 mb-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4 text-cyan-600" />
          <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
            Perbandingan Kas Masuk vs Kas Keluar ({formatPeriode(periode)})
          </h3>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-medium text-slate-700 dark:text-slate-300 mb-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                Pemasukan
              </span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {formatRupiah(totalPemasukan)}
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-700"
                style={{ width: `${pemasukanBarPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-medium text-slate-700 dark:text-slate-300 mb-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                Pengeluaran
              </span>
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                {formatRupiah(totalPengeluaran)}
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
              <div
                className="bg-rose-500 h-full rounded-full transition-all duration-700"
                style={{ width: `${pengeluaranBarPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between mb-3 text-xs">
        <div className="flex items-center gap-1">
          {(['Semua', 'Pemasukan', 'Pengeluaran'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-xl font-medium transition-colors ${
                filterType === t
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="text-slate-400 text-[11px]">
          {filteredTransactions.length} transaksi
        </span>
      </div>

      {/* Transactions List */}
      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center">
          <div className="w-6 h-6 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin mb-2" />
          Memuat riwayat transaksi kas...
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="py-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
          <WalletCards className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Belum ada transaksi pada periode ini
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Transaksi otomatis dari pelunasan tagihan air atau input pengeluaran manual akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTransactions.map((trx) => {
            const isPemasukan = trx.tipe === 'Pemasukan';
            const isRetribusi = trx.sumber === 'Retribusi' ||
              trx.kategori === 'Retribusi Air' ||
              (trx.keterangan && trx.keterangan.toLowerCase().includes('pembayaran air'));

            return (
              <div
                key={trx.id}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-sm flex items-center justify-between gap-3 hover:border-cyan-300 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isPemasukan
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600'
                        : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600'
                    }`}
                  >
                    {isPemasukan ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                        {trx.kategori}
                      </span>
                      {isRetribusi ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-400">
                          <Droplet className="w-2.5 h-2.5 mr-0.5" />
                          Retribusi Air (Loket Kasir)
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          Manual
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {trx.keterangan || 'Tanpa keterangan'}
                    </p>

                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                      <Calendar className="w-3 h-3" />
                      <span>{formatTanggal(trx.tanggal)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div
                      className={`font-mono font-bold text-xs sm:text-sm ${
                        isPemasukan
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isPemasukan ? '+' : '-'} {formatRupiah(trx.jumlah)}
                    </div>
                  </div>

                  {!isRetribusi && (
                    <button
                      onClick={() => setDeleteTarget(trx)}
                      className="p-1.5 text-slate-300 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title="Hapus transaksi manual"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Catat Transaksi Manual */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Catat Transaksi Kas
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} className="p-4 space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Jenis Transaksi:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        tipe: 'Pengeluaran',
                        kategori: 'Perawatan Pompa'
                      })
                    }
                    className={`py-2 px-3 rounded-xl font-bold border transition-all text-xs flex items-center justify-center gap-1.5 ${
                      formData.tipe === 'Pengeluaran'
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600'
                    }`}
                  >
                    <TrendingDown className="w-4 h-4" />
                    Pengeluaran
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        tipe: 'Pemasukan',
                        kategori: 'Biaya Sambungan Baru (Pasang)'
                      })
                    }
                    className={`py-2 px-3 rounded-xl font-bold border transition-all text-xs flex items-center justify-center gap-1.5 ${
                      formData.tipe === 'Pemasukan'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600'
                    }`}
                  >
                    <TrendingUp className="w-4 h-4" />
                    Pemasukan Lain
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Kategori:
                </label>
                <select
                  value={formData.kategori}
                  onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                >
                  {(formData.tipe === 'Pengeluaran'
                    ? defaultKategoriPengeluaran
                    : defaultKategoriPemasukan
                  ).map((kat) => (
                    <option key={kat} value={kat}>
                      {kat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-medium text-slate-700 dark:text-slate-300">
                    Jumlah Nominal (Rp):
                  </label>
                  {Number(formData.jumlah) > 0 && (
                    <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400">
                      {formatRupiah(Number(formData.jumlah))}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  placeholder="Contoh: 150000"
                  value={formData.jumlah}
                  onChange={(e) => setFormData({ ...formData, jumlah: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none text-base font-bold"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Transaksi:
                </label>
                <input
                  type="date"
                  required
                  value={formData.tanggal}
                  onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan / Keperluan:
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Beli pipa PVC 2 inch 4 batang & lem pipa"
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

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
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 mx-auto flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-base text-slate-900 dark:text-white">
              Hapus Transaksi?
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Yakin ingin menghapus transaksi <strong>{deleteTarget.kategori}</strong> sebesar{' '}
              <strong>{formatRupiah(deleteTarget.jumlah)}</strong>?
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
                {saving ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
