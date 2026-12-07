import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  CheckCircle2,
  Clock,
  Printer,
  MessageSquare,
  AlertCircle,
  X,
  Check,
  Building2,
  Calendar,
  Wallet,
  Receipt,
  Banknote,
  RotateCcw,
  RotateCw,
  Sparkles,
  ArrowRight,
  History,
  Coins
} from 'lucide-react';
import { Tagihan, Pengaturan, Tenant } from '../types';
import {
  formatRupiah,
  formatAngka,
  formatTanggal,
  formatPeriode,
  generatePesanWhatsApp
} from '../utils/formatters';
import { api } from '../services/api';

interface LoketPembayaranProps {
  periode: string;
  pengaturan: Pengaturan;
  activeTenant: Tenant;
  onOpenCetak: (tagihan: Tagihan) => void;
  onRefreshData?: () => void;
}

export const LoketPembayaran: React.FC<LoketPembayaranProps> = ({
  periode,
  pengaturan,
  activeTenant,
  onOpenCetak,
  onRefreshData
}) => {
  const [bills, setBills] = useState<Tagihan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Belum Bayar' | 'Dicicil' | 'Lunas'>('Semua');

  // Checkout Payment Modal State
  const [selectedBillForPay, setSelectedBillForPay] = useState<Tagihan | null>(null);
  const [lastPaidBill, setLastPaidBill] = useState<Tagihan | null>(null);
  const [paymentMode, setPaymentMode] = useState<'lunas' | 'cicil'>('lunas');
  const [metodeBayar, setMetodeBayar] = useState<'Tunai' | 'Transfer Bank' | 'QRIS'>('Tunai');
  const [tglBayar, setTglBayar] = useState<string>(new Date().toISOString().slice(0, 10));
  const [uangDiterima, setUangDiterima] = useState<string>('');
  const [catatanBayar, setCatatanBayar] = useState<string>('');
  const [processingPay, setProcessingPay] = useState<boolean>(false);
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
  }, [periode, activeTenant.id]);

  const loadBills = async () => {
    setLoading(true);
    try {
      const data = await api.listTagihan(periode);
      setBills(data);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal memuat daftar tagihan' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenBayarModal = (bill: Tagihan) => {
    setSelectedBillForPay(bill);
    setMetodeBayar('Tunai');
    setTglBayar(new Date().toISOString().slice(0, 10));
    setCatatanBayar('');

    const sisaHutang = typeof bill.sisa === 'number' ? bill.sisa : Math.max(0, bill.total - (bill.terbayar || 0));
    // Jika sudah pernah dicicil, default buka ke tab cicil agar jelas
    if (bill.status === 'Dicicil') {
      setPaymentMode('cicil');
      setUangDiterima(String(sisaHutang));
    } else {
      setPaymentMode('lunas');
      setUangDiterima(String(sisaHutang));
    }
  };

  const handleProsesPembayaran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBillForPay) return;

    const currentBill = selectedBillForPay;
    const nominalBayar = Number(uangDiterima) || 0;

    if (nominalBayar <= 0) {
      alert('Masukkan jumlah uang yang dibayarkan!');
      return;
    }

    const sisaSaatIni = typeof currentBill.sisa === 'number' ? currentBill.sisa : (currentBill.total - (currentBill.terbayar || 0));
    const newStatus: 'Lunas' | 'Dicicil' = nominalBayar >= sisaSaatIni ? 'Lunas' : 'Dicicil';

    setProcessingPay(true);
    try {
      await api.setStatusBayar(
        currentBill.id,
        newStatus,
        tglBayar,
        metodeBayar,
        currentBill,
        nominalBayar,
        catatanBayar
      );

      const newTerbayar = (currentBill.terbayar || 0) + nominalBayar;
      const newSisa = Math.max(0, currentBill.total - newTerbayar);

      const updatedBill: Tagihan = {
        ...currentBill,
        status: newStatus,
        tgl_bayar: tglBayar,
        metode: metodeBayar,
        terbayar: newTerbayar,
        sisa: newSisa
      };

      setSelectedBillForPay(null);
      setLastPaidBill(updatedBill);

      if (newStatus === 'Lunas') {
        setNotif({
          type: 'success',
          message: `Pembayaran ${currentBill.nama} (SR: ${currentBill.no_sambungan}) sebesar ${formatRupiah(nominalBayar)} BERHASIL & LUNAS!`
        });
      } else {
        setNotif({
          type: 'success',
          message: `Cicilan ${currentBill.nama} sebesar ${formatRupiah(nominalBayar)} berhasil dicatat. Sisa tunggakan: ${formatRupiah(newSisa)}.`
        });
      }

      await loadBills();
      if (onRefreshData) onRefreshData();

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([40, 60, 40]);
      }

      setTimeout(() => setNotif(null), 6000);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal memproses pembayaran' });
    } finally {
      setProcessingPay(false);
    }
  };

  const handleBatalkanPembayaran = async (bill: Tagihan) => {
    if (!window.confirm(`Batalkan status bayar untuk ${bill.nama}? Tagihan akan kembali menjadi "Belum Bayar" (saldo kas ditarik).`)) {
      return;
    }

    try {
      await api.setStatusBayar(bill.id, 'Belum Bayar', undefined, 'Tunai', bill);
      setNotif({
        type: 'success',
        message: `Status pembayaran ${bill.nama} telah direset menjadi Belum Bayar. Saldo kas diperbarui.`
      });
      await loadBills();
      if (onRefreshData) onRefreshData();
      setTimeout(() => setNotif(null), 4000);
    } catch (err: any) {
      setNotif({ type: 'error', message: err.message || 'Gagal membatalkan status bayar' });
    }
  };

  // Filter Data Tagihan
  const filteredBills = bills.filter((b) => {
    const matchSearch =
      b.nama.toLowerCase().includes(search.toLowerCase()) ||
      b.no_sambungan.toLowerCase().includes(search.toLowerCase()) ||
      b.alamat.toLowerCase().includes(search.toLowerCase());

    if (!matchSearch) return false;
    if (statusFilter === 'Semua') return true;
    return b.status === statusFilter;
  });

  // Summary Metrics Realistis
  const totalTagihanCount = bills.length;
  const lunasCount = bills.filter((b) => b.status === 'Lunas').length;
  const dicicilCount = bills.filter((b) => b.status === 'Dicicil').length;
  const belumCount = bills.filter((b) => b.status === 'Belum Bayar').length;

  const totalNilaiTagihan = bills.reduce((sum, b) => sum + (Number(b.total) || 0), 0);
  const totalNominalTerkumpul = bills.reduce((sum, b) => {
    const terbayar = typeof b.terbayar === 'number' ? b.terbayar : (b.status === 'Lunas' ? b.total : 0);
    return sum + terbayar;
  }, 0);
  const totalNominalTunggakan = bills.reduce((sum, b) => {
    const sisa = typeof b.sisa === 'number' ? b.sisa : (b.status === 'Lunas' ? 0 : b.total);
    return sum + sisa;
  }, 0);

  // Perhitungan modal kasir
  const nominalUang = Number(uangDiterima) || 0;
  const sisaWajibBayar = selectedBillForPay
    ? (typeof selectedBillForPay.sisa === 'number' ? selectedBillForPay.sisa : selectedBillForPay.total - (selectedBillForPay.terbayar || 0))
    : 0;
  const kembalian = Math.max(0, nominalUang - sisaWajibBayar);
  const sisaKurangBayar = Math.max(0, sisaWajibBayar - nominalUang);

  return (
    <div className="pb-16 max-w-7xl mx-auto px-3 sm:px-4 py-4 space-y-4">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
            <CreditCard className="w-4 h-4" />
            <span>Loket Kasir & Pembayaran Air SR</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Penerimaan Pembayaran Warga
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mendukung pembayaran lunas maupun sistem cicilan fleksibel dengan akumulasi tunggakan otomatis.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={async () => {
              setLoading(true);
              try {
                await loadBills();
                setNotif({ type: 'success', message: 'Data tagihan berhasil disinkronkan!' });
                setTimeout(() => setNotif(null), 3000);
              } catch (e: any) {
                setNotif({ type: 'error', message: 'Gagal refresh data: ' + e.message });
              } finally {
                setLoading(false);
              }
            }}
            disabled={loading}
            className="px-3 py-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 shadow-sm cursor-pointer"
            title="Tarik data terbaru"
          >
            <RotateCw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
          <div className="px-3.5 py-1.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 text-xs font-bold flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span className="truncate max-w-[180px]">{activeTenant.nama}</span>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {notif && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold animate-fadeIn ${
            notif.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notif.type === 'success' ? (
              <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{notif.message}</span>
          </div>
          <button
            onClick={() => setNotif(null)}
            className="p-1 rounded-lg hover:bg-black/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 block">Total Data Tagihan</span>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {totalTagihanCount} <span className="text-xs font-normal text-slate-400">SR</span>
          </div>
          <span className="text-[10px] text-slate-400">
            {lunasCount} Lunas • {dicicilCount} Cicil • {belumCount} Belum
          </span>
        </div>

        <div className="p-3.5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 block">Total Nilai Tagihan</span>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {formatRupiah(totalNilaiTagihan)}
          </div>
          <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-semibold">
            Termasuk akumulasi tunggakan
          </span>
        </div>

        <div className="p-3.5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 block">Kas Riil Terkumpul</span>
          <div className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatRupiah(totalNominalTerkumpul)}
          </div>
          <span className="text-[10px] text-slate-400">
            Kolektibilitas: {totalNilaiTagihan > 0 ? Math.round((totalNominalTerkumpul / totalNilaiTagihan) * 100) : 0}%
          </span>
        </div>

        <div className="p-3.5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 block">Sisa Piutang Warga</span>
          <div className="text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
            {formatRupiah(totalNominalTunggakan)}
          </div>
          <span className="text-[10px] text-slate-400">
            Belum lunas / kurang bayar
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3 sm:p-4 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
        {/* Search Input */}
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama warga, No. SR (cth: 001), atau alamat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>

        {/* Status Filter Tabs (Termasuk Opsi Dicicil) */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-700 self-stretch sm:self-auto overflow-x-auto">
          {(['Semua', 'Belum Bayar', 'Dicicil', 'Lunas'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st}
              {st === 'Dicicil' && dicicilCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px]">
                  {dicicilCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Tagihan */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <div className="w-5 h-5 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            <span>Memuat data tagihan...</span>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
            Tidak ada tagihan yang sesuai dengan filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredBills.map((bill) => {
              const isLunas = bill.status === 'Lunas';
              const isDicicil = bill.status === 'Dicicil';
              const terbayar = typeof bill.terbayar === 'number' ? bill.terbayar : (isLunas ? bill.total : 0);
              const sisa = typeof bill.sisa === 'number' ? bill.sisa : Math.max(0, bill.total - terbayar);

              return (
                <div
                  key={bill.id}
                  className={`p-4 rounded-3xl border transition-all flex flex-col justify-between gap-3 ${
                    isLunas
                      ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      : isDicicil
                      ? 'bg-white dark:bg-slate-800 border-amber-300 dark:border-amber-900/60 shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-rose-300 dark:border-rose-900/60 shadow-xs'
                  }`}
                >
                  {/* Top Bar: No Sambungan, Status & Nominal */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-extrabold bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 px-2 py-0.5 rounded-lg">
                          SR: {bill.no_sambungan}
                        </span>
                        {/* Status Badge */}
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            isLunas
                              ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300'
                              : isDicicil
                              ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300'
                              : 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300'
                          }`}
                        >
                          {isLunas ? (
                            <Check className="w-3 h-3" />
                          ) : isDicicil ? (
                            <Coins className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {isLunas
                            ? 'Lunas'
                            : isDicicil
                            ? `Dicicil (Sisa ${formatRupiah(sisa)})`
                            : 'Belum Bayar'}
                        </span>
                      </div>
                      <h4 className="font-bold text-base text-slate-900 dark:text-white mt-1">
                        {bill.nama}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {bill.alamat}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[11px] text-slate-400 block">Total Tagihan:</span>
                      <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white tabular-nums">
                        {formatRupiah(bill.total)}
                      </span>
                      {bill.tunggakan_lalu && bill.tunggakan_lalu > 0 && (
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-semibold">
                          + Tunggakan Lalu: {formatRupiah(bill.tunggakan_lalu)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Middle Info: Meter & Status Cicilan */}
                  <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs flex-wrap gap-2">
                    <div>
                      <span className="text-slate-400 text-[10px] block">Meter:</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {bill.meter_lalu} &rarr; {bill.meter_kini} ({bill.pemakaian} m³)
                      </span>
                    </div>

                    {isDicicil && (
                      <div>
                        <span className="text-slate-400 text-[10px] block">Uang Masuk:</span>
                        <span className="font-bold text-emerald-600">
                          {formatRupiah(terbayar)}
                        </span>
                      </div>
                    )}

                    {isDicicil && (
                      <div>
                        <span className="text-slate-400 text-[10px] block font-bold text-rose-500">Sisa Piutang:</span>
                        <span className="font-bold text-rose-600 font-mono">
                          {formatRupiah(sisa)}
                        </span>
                      </div>
                    )}

                    {isLunas && bill.metode && (
                      <div>
                        <span className="text-slate-400 text-[10px] block">Metode:</span>
                        <span className="font-bold text-emerald-600">
                          {bill.metode}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-700/60">
                    {!isLunas ? (
                      <button
                        type="button"
                        onClick={() => handleOpenBayarModal(bill)}
                        className={`flex-1 min-h-[44px] py-2 px-3 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md active:scale-98 transition-all cursor-pointer ${
                          isDicicil
                            ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/25'
                            : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                        }`}
                      >
                        <Banknote className="w-4 h-4" />
                        <span>{isDicicil ? 'Lanjut Cicil / Lunasi Sisa' : 'Terima Pembayaran'}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenCetak(bill)}
                          className="flex-1 min-h-[40px] py-1.5 px-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-all cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak Kwitansi</span>
                        </button>

                        {bill.no_hp && (
                          <a
                            href={`https://wa.me/${bill.no_hp.replace(/^0/, '62')}?text=${generatePesanWhatsApp(
                              pengaturan.nama_pengelola || activeTenant.nama,
                              bill.no_sambungan,
                              bill.nama,
                              bill.periode,
                              bill.meter_lalu,
                              bill.meter_kini,
                              bill.pemakaian,
                              bill.total,
                              bill.status,
                              pengaturan.no_kontak || activeTenant.no_kontak,
                              bill.terbayar,
                              bill.sisa,
                              bill.tunggakan_lalu
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-xl font-bold text-xs flex items-center gap-1 hover:bg-emerald-100 transition-colors"
                            title="Kirim Struk Lunas via WhatsApp"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WA</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => handleBatalkanPembayaran(bill)}
                          className="min-h-[40px] px-2.5 py-1.5 text-slate-400 hover:text-rose-600 rounded-xl text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Reset pembayaran (koreksi kasir)"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Checkout Modal Pembayaran Kasir (Mendukung Pelunasan & Cicilan) */}
      {selectedBillForPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header Modal */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-900 via-teal-950 to-slate-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-base text-white">
                    Kasir Pembayaran Air
                  </h4>
                  <p className="text-xs text-emerald-200/80">
                    Sambungan Rumah: {selectedBillForPay.no_sambungan}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBillForPay(null)}
                className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Kasir */}
            <form onSubmit={handleProsesPembayaran} className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm overflow-y-auto">
              {/* Rincian Pelanggan & Tagihan Box */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] text-emerald-800 dark:text-emerald-300 font-bold block uppercase">
                      Nama Pelanggan:
                    </span>
                    <h5 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
                      {selectedBillForPay.nama}
                    </h5>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {selectedBillForPay.alamat}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Total Tagihan:</span>
                    <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white tabular-nums">
                      {formatRupiah(selectedBillForPay.total)}
                    </span>
                    {selectedBillForPay.tunggakan_lalu && selectedBillForPay.tunggakan_lalu > 0 && (
                      <span className="text-[10px] text-amber-600 block">
                        (Termasuk Tunggakan: {formatRupiah(selectedBillForPay.tunggakan_lalu)})
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Sisa & Terbayar Sebelumnya */}
                {(selectedBillForPay.terbayar || 0) > 0 && (
                  <div className="pt-2 border-t border-dashed border-emerald-300 dark:border-emerald-800 flex items-center justify-between text-xs">
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      Sudah Masuk Sebelumnya:
                    </span>
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 font-mono">
                      {formatRupiah(selectedBillForPay.terbayar || 0)}
                    </span>
                  </div>
                )}

                <div className="pt-1.5 flex items-center justify-between font-black text-sm text-cyan-900 dark:text-cyan-300">
                  <span>SISA YANG WAJIB DILUNASI:</span>
                  <span className="text-base font-mono text-cyan-900 dark:text-cyan-200">
                    {formatRupiah(sisaWajibBayar)}
                  </span>
                </div>
              </div>

              {/* Pilihan Mode Pembayaran: Bayar Penuh vs Cicil */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Pilih Skema Pembayaran:
                </label>
                <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode('lunas');
                      setUangDiterima(String(sisaWajibBayar));
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      paymentMode === 'lunas'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Bayar Penuh / Lunas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode('cicil');
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      paymentMode === 'cicil'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Bayar Cicilan (Sebagian)</span>
                  </button>
                </div>
              </div>

              {/* Input Nominal Pembayaran Hari Ini */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {paymentMode === 'lunas' ? 'Uang Yang Diserahkan Warga:' : 'Nominal Cicilan Hari Ini:'}
                  </label>
                  <span className="text-[10px] text-slate-400">Rupiah (Rp)</span>
                </div>

                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-slate-400 text-xs">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={uangDiterima}
                    onChange={(e) => setUangDiterima(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-base font-black text-slate-900 dark:text-white tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    required
                  />
                </div>

                {/* Tombol Cepat Pecahan */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-[10px] text-slate-400">Pilihan Cepat:</span>
                  <button
                    type="button"
                    onClick={() => setUangDiterima(String(sisaWajibBayar))}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold hover:bg-slate-300 transition-colors cursor-pointer"
                  >
                    Pas ({formatRupiah(sisaWajibBayar)})
                  </button>
                  {[25000, 50000, 75000, 100000].map((nominal) => (
                    <button
                      key={nominal}
                      type="button"
                      onClick={() => setUangDiterima(String(nominal))}
                      className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold hover:bg-slate-300 transition-colors cursor-pointer"
                    >
                      {formatRupiah(nominal)}
                    </button>
                  ))}
                </div>

                {/* Live Result Box: Lunas vs Cicilan */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                  {nominalUang >= sisaWajibBayar ? (
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                      <span>Status Setelah Bayar: <strong>LUNAS</strong></span>
                      <span>Kembalian: {formatRupiah(kembalian)}</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-amber-700 dark:text-amber-400 font-bold text-xs">
                      <span>Status: <strong>DICICIL (BELUM LUNAS)</strong></span>
                      <span>Sisa Kurang: {formatRupiah(sisaKurangBayar)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Riwayat Cicilan Terdahulu (Jika Ada) */}
              {selectedBillForPay.riwayat_cicilan && selectedBillForPay.riwayat_cicilan.length > 0 && (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                    <History className="w-3.5 h-3.5" />
                    <span>Riwayat Setoran Cicilan Sebelumnya:</span>
                  </div>
                  <div className="divide-y divide-amber-200 dark:divide-amber-800/60 max-h-24 overflow-y-auto">
                    {selectedBillForPay.riwayat_cicilan.map((ccl, idx) => (
                      <div key={idx} className="py-1 flex items-center justify-between text-[11px] text-amber-900 dark:text-amber-200">
                        <span>{formatTanggal(ccl.tanggal)} ({ccl.metode})</span>
                        <span className="font-bold">{formatRupiah(ccl.jumlah)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tanggal & Metode Bayar */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tanggal Transaksi:
                  </label>
                  <input
                    type="date"
                    value={tglBayar}
                    onChange={(e) => setTglBayar(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-bold text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Metode Bayar:
                  </label>
                  <select
                    value={metodeBayar}
                    onChange={(e) => setMetodeBayar(e.target.value as any)}
                    className="w-full min-h-[40px] px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-bold text-xs"
                  >
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                </div>
              </div>

              {/* Catatan / Keterangan Pembayaran */}
              <div>
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Kasir (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Cth: Titip lewat Pak RT, cicilan pertama..."
                  value={catatanBayar}
                  onChange={(e) => setCatatanBayar(e.target.value)}
                  className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs placeholder-slate-400"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={processingPay}
                className={`w-full min-h-[48px] py-3 px-4 rounded-2xl text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-98 transition-all disabled:opacity-50 cursor-pointer ${
                  nominalUang >= sisaWajibBayar
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
                    : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/25'
                }`}
              >
                {processingPay ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menyimpan Transaksi...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>
                      {nominalUang >= sisaWajibBayar
                        ? 'Konfirmasi Pembayaran Lunas'
                        : `Simpan Cicilan (${formatRupiah(nominalUang)})`}
                    </span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
