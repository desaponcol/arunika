import React, { useState, useEffect } from 'react';
import {
  Receipt,
  Search,
  Filter,
  Printer,
  CheckCircle2,
  Clock,
  MessageSquare,
  AlertCircle,
  CreditCard,
  X,
  Check,
  Droplet,
  RotateCw,
  FileSpreadsheet
} from 'lucide-react';
import { Tagihan, Pengaturan } from '../types';
import {
  formatRupiah,
  formatAngka,
  formatTanggal,
  formatPeriode,
  generatePesanWhatsApp
} from '../utils/formatters';
import { api } from '../services/api';

interface RekapTagihanProps {
  periode: string;
  pengaturan: Pengaturan;
  onOpenCetak: (tagihan: Tagihan) => void;
  onRefreshData?: () => void;
  onOpenLaporan?: () => void;
}

export const RekapTagihan: React.FC<RekapTagihanProps> = ({
  periode,
  pengaturan,
  onOpenCetak,
  onRefreshData,
  onOpenLaporan
}) => {
  const [bills, setBills] = useState<Tagihan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Lunas' | 'Belum Bayar'>('Semua');

  // Modal Pembayaran
  const [selectedBillForPay, setSelectedBillForPay] = useState<Tagihan | null>(null);
  const [metodeBayar, setMetodeBayar] = useState<'Tunai' | 'Transfer Bank' | 'QRIS'>('Tunai');
  const [tglBayar, setTglBayar] = useState(new Date().toISOString().slice(0, 10));
  const [processingPay, setProcessingPay] = useState(false);

  const [notif, setNotif] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    loadBills();
    const handleSync = () => loadBills();
    window.addEventListener('storage', handleSync);
    window.addEventListener('pamsimas_data_updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('pamsimas_data_updated', handleSync);
    };
  }, [periode]);

  const loadBills = async () => {
    setLoading(true);
    try {
      const data = await api.listTagihan(periode);
      setBills(data);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal memuat rekap tagihan' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatusBayar = async (
    bill: Tagihan,
    newStatus: 'Lunas' | 'Belum Bayar',
    metode: string = 'Tunai',
    tgl?: string
  ) => {
    setProcessingPay(true);
    try {
      await api.setStatusBayar(bill.id, newStatus, tgl, metode, bill);
      setNotif({
        type: 'success',
        message:
          newStatus === 'Lunas'
            ? `Tagihan ${bill.nama} berhasil ditandai Lunas & tercatat di Keuangan!`
            : `Status tagihan ${bill.nama} diubah ke Belum Bayar (retribusi keuangan dibatalkan).`
      });
      setSelectedBillForPay(null);
      loadBills();
      if (onRefreshData) onRefreshData();
      setTimeout(() => setNotif(null), 3500);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal mengubah status bayar' });
    } finally {
      setProcessingPay(false);
    }
  };

  const filteredBills = bills.filter((b) => {
    const matchStatus = statusFilter === 'Semua' || b.status === statusFilter;
    const matchSearch =
      b.nama.toLowerCase().includes(search.toLowerCase()) ||
      b.no_sambungan.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  // Statistik Ringkasan
  const totalPemakaian = bills.reduce((acc, curr) => acc + curr.pemakaian, 0);
  const totalTagihan = bills.reduce((acc, curr) => acc + curr.total, 0);
  const totalLunas = bills.filter((b) => b.status === 'Lunas').reduce((acc, curr) => acc + curr.total, 0);
  const totalTunggakan = bills.filter((b) => b.status === 'Belum Bayar').reduce((acc, curr) => acc + curr.total, 0);
  const lunasCount = bills.filter((b) => b.status === 'Lunas').length;

  return (
    <div className="pb-10 max-w-4xl mx-auto px-3 sm:px-4 py-3">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <Receipt className="w-4 h-4" />
            Rekap & Tagihan Retribusi
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Periode {formatPeriode(periode)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daftar tagihan pemakaian air, kontrol pembayaran, dan kirim bukti kwitansi warga
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              setLoading(true);
              try {
                await loadBills();
                setNotif({ type: 'success', message: 'Data berhasil disinkronkan langsung dari Google Spreadsheet!' });
                setTimeout(() => setNotif(null), 3000);
              } catch (e: any) {
                setNotif({ type: 'error', message: 'Gagal sinkron spreadsheet: ' + e.message });
              } finally {
                setLoading(false);
              }
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors shadow-sm active:scale-95 disabled:opacity-50"
            title="Tarik data terbaru dari Google Spreadsheet"
          >
            <RotateCw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
          {onOpenLaporan && (
            <button
              onClick={onOpenLaporan}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-sm"
              title="Buka & Cetak Tabel Laporan Tagihan Bulanan"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Tabel & Cetak Laporan</span>
            </button>
          )}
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
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{notif.message}</span>
        </div>
      )}

      {/* 4 Cards Summary Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-4">
        {/* Total Pemakaian */}
        <div className="bg-white dark:bg-slate-800 p-3 sm:p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-0.5">
            Total Air Terpakai
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-mono">
              {formatAngka(totalPemakaian)}
            </span>
            <span className="text-xs text-slate-500">m³</span>
          </div>
          <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-medium mt-1 block">
            {bills.length} sambungan aktif
          </span>
        </div>

        {/* Total Tagihan */}
        <div className="bg-white dark:bg-slate-800 p-3 sm:p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-0.5">
            Total Nilai Tagihan
          </span>
          <div className="text-base sm:text-lg font-extrabold text-cyan-700 dark:text-cyan-400 font-mono">
            {formatRupiah(totalTagihan)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            Pemakaian + Abonemen
          </span>
        </div>

        {/* Terbayar (Lunas) */}
        <div className="bg-white dark:bg-slate-800 p-3 sm:p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-950/50 shadow-sm">
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 block mb-0.5">
            Terbayar (Lunas)
          </span>
          <div className="text-base sm:text-lg font-extrabold text-emerald-700 dark:text-emerald-400 font-mono">
            {formatRupiah(totalLunas)}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">
            {lunasCount} dari {bills.length} warga ({bills.length > 0 ? Math.round((lunasCount / bills.length) * 100) : 0}%)
          </span>
        </div>

        {/* Tunggakan (Belum Bayar) */}
        <div className="bg-white dark:bg-slate-800 p-3 sm:p-3.5 rounded-2xl border border-rose-100 dark:border-rose-950/50 shadow-sm">
          <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400 block mb-0.5">
            Tunggakan Belum Bayar
          </span>
          <div className="text-base sm:text-lg font-extrabold text-rose-700 dark:text-rose-400 font-mono">
            {formatRupiah(totalTunggakan)}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">
            {bills.length - lunasCount} warga belum bayar
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 mb-4 shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari warga atau no. sambungan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          <span className="text-slate-400 text-[11px] mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          {(['Semua', 'Belum Bayar', 'Lunas'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === st
                  ? st === 'Lunas'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : st === 'Belum Bayar'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Bill List */}
      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center">
          <div className="w-6 h-6 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin mb-2" />
          Memuat data tagihan...
        </div>
      ) : filteredBills.length === 0 ? (
        <div className="py-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
          <Receipt className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Tidak ada data tagihan ditemukan
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Input meter pelanggan di tab "Input Meter" terlebih dahulu untuk periode ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBills.map((bill) => {
            const isLunas = bill.status === 'Lunas';
            const waLink = bill.no_hp
              ? `https://wa.me/${bill.no_hp.replace(/\D/g, '').replace(/^0/, '62')}?text=${generatePesanWhatsApp(
                  pengaturan.nama_pengelola,
                  bill.no_sambungan,
                  bill.nama,
                  bill.periode,
                  bill.meter_lalu,
                  bill.meter_kini,
                  bill.pemakaian,
                  bill.total,
                  bill.status,
                  pengaturan.no_kontak
                )}`
              : null;

            return (
              <div
                key={bill.id}
                className={`bg-white dark:bg-slate-800 rounded-2xl border p-4 shadow-sm transition-all ${
                  isLunas
                    ? 'border-emerald-200 dark:border-emerald-950/60'
                    : 'border-rose-200 dark:border-rose-950/60'
                }`}
              >
                {/* Header: Customer & Status */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60 px-2 py-0.5 rounded">
                        {bill.no_sambungan}
                      </span>
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                        {bill.nama}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {bill.alamat}
                    </p>
                  </div>

                  <div className="flex flex-col items-end">
                    <button
                      onClick={() => {
                        if (isLunas) {
                          handleUpdateStatusBayar(bill, 'Belum Bayar');
                        } else {
                          setSelectedBillForPay(bill);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all shadow-sm active:scale-95 ${
                        isLunas
                          ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                      }`}
                      title="Klik untuk mengubah status pembayaran"
                    >
                      {isLunas ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Lunas
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5 text-rose-600" />
                          Belum Bayar
                        </>
                      )}
                    </button>
                    {isLunas && bill.tgl_bayar && (
                      <span className="text-[10px] text-slate-400 mt-1">
                        {formatTanggal(bill.tgl_bayar)} ({bill.metode || 'Tunai'})
                      </span>
                    )}
                  </div>
                </div>

                {/* Meter Details Grid */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl text-xs mb-3 border border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Meter Lalu:</span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                      {formatAngka(bill.meter_lalu)} m³
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Meter Kini:</span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                      {formatAngka(bill.meter_kini)} m³
                    </span>
                  </div>
                  <div>
                    <span className="text-cyan-600 dark:text-cyan-400 text-[10px] font-semibold block">Pemakaian:</span>
                    <span className="font-mono font-extrabold text-cyan-700 dark:text-cyan-300">
                      {bill.pemakaian} m³
                    </span>
                  </div>
                </div>

                {/* Cost Breakdown Summary */}
                <div className="flex items-center justify-between text-xs mb-3">
                  <div className="text-slate-500 text-[11px]">
                    Tarif Bertingkat + Abonemen {formatRupiah(bill.abonemen)}
                    {bill.denda > 0 && ` + Denda ${formatRupiah(bill.denda)}`}
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[11px] mr-1">Total:</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white text-base">
                      {formatRupiah(bill.total)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons: Cetak & WhatsApp */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-end gap-2">
                  {waLink && (
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 text-xs font-semibold transition-colors"
                      title="Kirim pemberitahuan tagihan ke WhatsApp pelanggan"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                      Kirim WA
                    </a>
                  )}

                  <button
                    onClick={() => onOpenCetak(bill)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 text-xs font-semibold transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 text-cyan-600" />
                    Cetak Struk
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tandai Lunas & Pilih Metode Pembayaran */}
      {selectedBillForPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    Penerimaan Pembayaran
                  </h4>
                  <p className="text-[11px] text-slate-500">Tandai tagihan lunas</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBillForPay(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3 mb-4 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Pelanggan:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedBillForPay.nama}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">No. Sambungan:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{selectedBillForPay.no_sambungan}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pemakaian Air:</span>
                <span className="font-mono font-medium">{selectedBillForPay.pemakaian} m³</span>
              </div>
              <div className="flex justify-between text-base font-bold text-cyan-600 dark:text-cyan-400 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                <span>Total Retribusi:</span>
                <span>{formatRupiah(selectedBillForPay.total)}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Metode Pembayaran:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Tunai', 'Transfer Bank', 'QRIS'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMetodeBayar(m)}
                      className={`py-2 px-1 text-center rounded-xl font-medium border transition-all text-xs ${
                        metodeBayar === m
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Pembayaran:
                </label>
                <input
                  type="date"
                  value={tglBayar}
                  onChange={(e) => setTglBayar(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-100 dark:border-cyan-900 text-cyan-800 dark:text-cyan-300 text-[11px]">
                ℹ️ Saat ditandai <strong>Lunas</strong>, sistem otomatis mencatat pemasukan retribusi sebesar <strong>{formatRupiah(selectedBillForPay.total)}</strong> di buku Kas Keuangan desa.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedBillForPay(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatusBayar(selectedBillForPay, 'Lunas', metodeBayar, tglBayar)}
                disabled={processingPay}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 flex items-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                {processingPay ? 'Memproses...' : 'Simpan Lunas'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
