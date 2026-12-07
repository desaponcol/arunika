import React, { useState, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  RotateCw,
  Save,
  Check,
  ChevronDown,
  ChevronUp,
  Droplet,
  AlertCircle,
  QrCode,
  Printer
} from 'lucide-react';
import { FormMeterItem, Pengaturan, Tagihan, Tenant } from '../types';
import { formatRupiah, formatAngka, formatPeriode } from '../utils/formatters';
import { api, DEFAULT_PENGATURAN, STORAGE_KEYS } from '../services/api';
import { ScanMeterModal } from './ScanMeterModal';

interface InputMeterProps {
  periode: string;
  pengaturan: Pengaturan;
  activeTenant: Tenant;
  onDataSaved: () => void;
  onOpenCetak?: (tagihan: Tagihan, format?: 'A5' | '58mm') => void;
  openScanSignal?: number;
}

export const InputMeter: React.FC<InputMeterProps> = ({
  periode,
  pengaturan,
  activeTenant,
  onDataSaved,
  onOpenCetak,
  openScanSignal = 0
}) => {
  const safePengaturan = pengaturan || DEFAULT_PENGATURAN;
  const [items, setItems] = useState<FormMeterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'Semua' | 'Belum' | 'Tercatat'>('Semua');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);

  // Local draft states
  const [meterKiniInputs, setMeterKiniInputs] = useState<Record<string, string>>({});
  const [meterResetFlags, setMeterResetFlags] = useState<Record<string, boolean>>({});
  const [meterConditions, setMeterConditions] = useState<Record<string, any>>({});

  useEffect(() => {
    if (openScanSignal > 0) {
      setIsScanModalOpen(true);
    }
  }, [openScanSignal]);

  useEffect(() => {
    loadData();
    const handleSync = () => loadData(true);
    window.addEventListener('storage', handleSync);
    window.addEventListener('pamsimas_data_updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('pamsimas_data_updated', handleSync);
    };
  }, [periode, activeTenant.id]);

  const loadData = async (forceRefresh: boolean = false) => {
    setLoading(true);
    setErrorMsg('');
    try {
      if (forceRefresh) {
        api.invalidateCache('meter');
      }
      const data = await api.getFormMeter(periode, forceRefresh);
      setItems(data);

      const initialInputs: Record<string, string> = {};
      const initialResets: Record<string, boolean> = {};
      const initialConditions: Record<string, any> = {};

      data.forEach((item) => {
        if (item.meter_kini !== null && item.meter_kini !== undefined) {
          initialInputs[item.pelanggan_id] = String(item.meter_kini);
        }
        initialResets[item.pelanggan_id] = false;
        initialConditions[item.pelanggan_id] = item.kondisi_meter || 'Normal';
      });

      setMeterKiniInputs(initialInputs);
      setMeterResetFlags(initialResets);
      setMeterConditions(initialConditions);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat data meter');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (pelangganId: string, val: string) => {
    setMeterKiniInputs((prev) => ({
      ...prev,
      [pelangganId]: val
    }));
  };

  const handleToggleReset = (pelangganId: string) => {
    setMeterResetFlags((prev) => ({
      ...prev,
      [pelangganId]: !prev[pelangganId]
    }));
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
  };

  const handleConditionChange = (pelangganId: string, cond: any) => {
    setMeterConditions((prev) => ({
      ...prev,
      [pelangganId]: cond
    }));
  };

  const calculateItemPreview = (item: FormMeterItem) => {
    const rawVal = meterKiniInputs[item.pelanggan_id];
    const isReset = !!meterResetFlags[item.pelanggan_id];
    const meterLalu = item.meter_lalu;

    if (rawVal === undefined || rawVal === '') {
      return {
        hasValue: false,
        pemakaian: 0,
        biaya: 0,
        total: 0,
        warning: null,
        error: null,
        breakdown: null
      };
    }

    const meterKini = parseFloat(rawVal);
    if (isNaN(meterKini)) {
      return {
        hasValue: false,
        pemakaian: 0,
        biaya: 0,
        total: 0,
        warning: null,
        error: 'Angka tidak valid',
        breakdown: null
      };
    }

    // Peringatan visual jika meter kini < meter lalu (tidak memblokir penyimpanan)
    const isSmaller = meterKini < meterLalu && !isReset;
    const warning = isSmaller
      ? `Perhatian: Meter kini (${meterKini}) lebih kecil dari meter lalu (${meterLalu}). Centang kotak reset jika meter baru/nol.`
      : null;

    const pemakaian = isReset ? meterKini : Math.max(0, meterKini - meterLalu);
    const breakdown = api.hitungTarif(pemakaian, pengaturan);

    return {
      hasValue: true,
      pemakaian,
      biaya: breakdown.biaya_pemakaian,
      total: breakdown.total,
      warning,
      error: null,
      breakdown
    };
  };

  // Simpan Satu Baris
  const handleSaveSingle = async (item: FormMeterItem) => {
    const calc = calculateItemPreview(item);
    if (!calc.hasValue || calc.error) {
      setErrorMsg(calc.error || 'Silakan masukkan angka meter kini yang valid');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.simpanMeter(periode, [
        {
          pelanggan_id: item.pelanggan_id,
          meter_lalu: item.meter_lalu,
          meter_kini: parseFloat(meterKiniInputs[item.pelanggan_id]),
          meter_reset: meterResetFlags[item.pelanggan_id],
          kondisi_meter: meterConditions[item.pelanggan_id] || 'Normal',
          nama: item.nama
        }
      ]);

      setSuccessMsg(`Meter untuk ${item.nama} berhasil dicatat!`);
      onDataSaved();
      loadData();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan meter');
    } finally {
      setSaving(false);
    }
  };

  // Buka struk tagihan untuk warga yang sudah tercatat
  const handlePrintItemStruk = async (item: FormMeterItem) => {
    if (!onOpenCetak) return;
    try {
      const bills = await api.listTagihan(periode);
      const found = bills.find(
        (b) => b.pelanggan_id === item.pelanggan_id || b.no_sambungan === item.no_sambungan
      );
      if (found) {
        onOpenCetak(found, '58mm');
        return;
      }

      const raw = localStorage.getItem(STORAGE_KEYS.DEMO_TAGIHAN);
      const localBills: Tagihan[] = raw ? JSON.parse(raw) : [];
      const cleanPeriode = periode.match(/^(\d{4})[-/](\d{1,2})/)?.[0]?.replace('/', '-') || periode;
      const localFound = localBills.find(
        (b) =>
          b.pelanggan_id === item.pelanggan_id &&
          (b.periode === cleanPeriode || b.periode === periode) &&
          (!b.tenant_id || b.tenant_id === activeTenant.id)
      );
      if (localFound) {
        onOpenCetak(localFound, '58mm');
        return;
      }

      setErrorMsg(`Tagihan untuk ${item.nama} belum tersedia. Klik Simpan terlebih dahulu.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal membuka struk tagihan');
    }
  };

  // Simpan Semua
  const handleSaveAll = async () => {
    const payloadItems: {
      pelanggan_id: string;
      meter_lalu: number;
      meter_kini: number;
      meter_reset?: boolean;
      kondisi_meter?: any;
      nama?: string;
    }[] = [];

    for (const item of items) {
      const calc = calculateItemPreview(item);
      if (calc.hasValue) {
        if (calc.error) {
          setErrorMsg(`Error pada ${item.nama}: ${calc.error}`);
          return;
        }
        payloadItems.push({
          pelanggan_id: item.pelanggan_id,
          meter_lalu: item.meter_lalu,
          meter_kini: parseFloat(meterKiniInputs[item.pelanggan_id]),
          meter_reset: meterResetFlags[item.pelanggan_id],
          kondisi_meter: meterConditions[item.pelanggan_id] || 'Normal',
          nama: item.nama
        });
      }
    }

    if (payloadItems.length === 0) {
      setErrorMsg('Belum ada meter pelanggan yang diisi');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await api.simpanMeter(periode, payloadItems);
      setSuccessMsg(`Sukses! ${res.count} data meter & tagihan berhasil disimpan.`);
      onDataSaved();
      loadData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan semua data');
    } finally {
      setSaving(false);
    }
  };

  // Filter items based on search and quick status filter
  const filteredItems = items.filter((i) => {
    const matchSearch =
      i.nama.toLowerCase().includes(search.toLowerCase()) ||
      i.no_sambungan.toLowerCase().includes(search.toLowerCase()) ||
      i.alamat.toLowerCase().includes(search.toLowerCase());

    if (!matchSearch) return false;

    const isRecorded = i.tercatat || (meterKiniInputs[i.pelanggan_id] !== undefined && meterKiniInputs[i.pelanggan_id] !== '');
    if (filterStatus === 'Belum') return !isRecorded;
    if (filterStatus === 'Tercatat') return isRecorded;
    return true;
  });

  const completedCount = items.filter(
    (i) => i.tercatat || (meterKiniInputs[i.pelanggan_id] !== undefined && meterKiniInputs[i.pelanggan_id] !== '')
  ).length;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="pb-28 max-w-4xl mx-auto px-3 sm:px-4 py-3">
      {/* Kartu ringkas progress pencatatan */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 text-slate-900 dark:text-white shadow-sm mb-3 border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                Sudah dicatat {completedCount} dari {items.length} warga
              </span>
              <span className="text-xs font-bold text-cyan-700 dark:text-cyan-400 tabular-nums shrink-0">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await loadData(true);
              setSuccessMsg('Sinkronisasi data meter berhasil!');
              setTimeout(() => setSuccessMsg(''), 3500);
            }}
            disabled={loading}
            className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
            title="Sinkronisasi data terbaru"
          >
            <RotateCw className={`w-4 h-4 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden xs:inline">Sinkron</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="mb-3 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-medium flex items-center gap-2 animate-fadeIn shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-3 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs font-medium flex items-center gap-2 animate-fadeIn shadow-sm">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Controls: Scan Barcode CTA + Search Bar + Quick Filter */}
      <div className="space-y-2 mb-3.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => setIsScanModalOpen(true)}
            disabled={loading || items.length === 0}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-md shadow-cyan-600/25 flex items-center justify-center gap-2 shrink-0 transition-all active:scale-95 cursor-pointer"
          >
            <QrCode className="w-5 h-5" />
            <span>Scan Barcode ID Pelanggan</span>
          </button>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama warga, nomor SR, atau RT..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 shadow-sm min-h-[48px]"
            />
          </div>
        </div>

        {/* 9. Quick Filter Pills with >= 44px touch target */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
          {(['Semua', 'Belum', 'Tercatat'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`min-h-[44px] flex-1 py-2 px-3 rounded-xl transition-all active:scale-95 text-center flex items-center justify-center gap-1 ${
                filterStatus === st
                  ? 'bg-cyan-600 text-white font-bold shadow-sm'
                  : 'text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{st}</span>
              <span className="opacity-80 text-xs tabular-nums">
                ({st === 'Semua' ? items.length : st === 'Tercatat' ? completedCount : items.length - completedCount})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Customer Meter Cards */}
      {loading ? (
        <div className="py-12 text-center text-slate-600 dark:text-slate-300 text-xs flex flex-col items-center">
          <div className="w-7 h-7 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin mb-2" />
          Memuat data meter warga {activeTenant.nama}...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <Droplet className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {search ? 'Tidak ada pelanggan yang cocok' : 'Belum ada pelanggan di filter ini'}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            {search ? 'Coba ubah kata kunci pencarian' : 'Ganti filter status di atas untuk melihat warga lain.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const preview = calculateItemPreview(item);
            const isExpanded = expandedId === item.pelanggan_id;
            const isRecorded = item.tercatat;
            const currentCond = meterConditions[item.pelanggan_id] || 'Normal';
            const rawInput = meterKiniInputs[item.pelanggan_id];
            const isReset = !!meterResetFlags[item.pelanggan_id];
            const hasInputVal = rawInput !== undefined && rawInput !== '';

            // Dynamic live pemakaian calculation
            let pemakaianDisplay: number | null = null;
            if (hasInputVal) {
              const valNum = parseFloat(rawInput);
              if (!isNaN(valNum)) {
                pemakaianDisplay = isReset ? valNum : Math.max(0, Math.round((valNum - item.meter_lalu) * 10) / 10);
              }
            }

            return (
              <div
                key={item.pelanggan_id}
                className={`bg-white dark:bg-slate-800 rounded-2xl border transition-all duration-200 overflow-hidden shadow-sm ${
                  preview.warning
                    ? 'border-amber-300 dark:border-amber-700/80 ring-2 ring-amber-200/50 dark:ring-amber-900/30'
                    : isRecorded
                    ? 'border-emerald-300 dark:border-emerald-700/70'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="p-3.5 sm:p-4">
                  {/* Top Customer Info & Badges */}
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-cyan-800 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-200 dark:border-cyan-800 px-2 py-0.5 rounded-lg tabular-nums">
                          {item.no_sambungan}
                        </span>
                        {/* 1. TIPOGRAFI: Nama warga 16-17px */}
                        <h3 className="font-bold text-base sm:text-[17px] text-slate-900 dark:text-white truncate">
                          {item.nama}
                        </h3>
                      </div>
                      {/* 1. TIPOGRAFI: Teks sekunder 13-14px */}
                      <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                        {item.alamat || 'Alamat belum diatur'}
                      </p>
                    </div>

                    {/* 6. STATUS: 'Belum' (oranye tebal) dan 'Tercatat' (hijau tebal) */}
                    <div className="shrink-0">
                      {isRecorded ? (
                        <span className="inline-flex items-center min-h-[36px] px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 rounded-full shadow-xs">
                          <Check className="w-3.5 h-3.5 mr-1 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
                          Tercatat
                        </span>
                      ) : (
                        <span className="inline-flex items-center min-h-[36px] px-3 py-1 text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 rounded-full shadow-xs">
                          Belum
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Meter Inputs & Stepper */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    {/* Meter Lalu Display */}
                    <div className="sm:col-span-4 bg-slate-50 dark:bg-slate-900/70 rounded-2xl p-2.5 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between sm:block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-0.5">
                        Meter Lalu:
                      </span>
                      <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatAngka(item.meter_lalu)} <span className="text-xs font-normal text-slate-500">m³</span>
                      </div>
                    </div>

                    {/* 2. KARTU INPUT METER KINI: Tinggi minimal 56px, font angka 22-24px, tebal */}
                    <div className="sm:col-span-8 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            placeholder="Angka meter"
                            value={meterKiniInputs[item.pelanggan_id] || ''}
                            onChange={(e) => handleInputChange(item.pelanggan_id, e.target.value)}
                            className={`w-full min-h-[56px] h-14 py-2 pl-3.5 pr-12 text-2xl font-semibold placeholder:text-base placeholder:font-normal placeholder:text-slate-400 rounded-2xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 transition-all ${
                              preview.warning
                                ? 'border-amber-400 dark:border-amber-600 focus:ring-amber-500'
                                : 'border-slate-300 dark:border-slate-600 focus:ring-cyan-500'
                            }`}
                          />
                          <span className="pointer-events-none select-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400 dark:text-slate-500">
                            m³
                          </span>
                        </div>

                        {/* Tombol Simpan & Cetak Struk Per Kartu */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSaveSingle(item)}
                            disabled={saving || !preview.hasValue}
                            className={`min-w-[48px] min-h-[48px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                              preview.hasValue && !saving
                                ? 'bg-cyan-600 hover:bg-cyan-700 text-white shadow-md shadow-cyan-600/25 cursor-pointer'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed border border-slate-200 dark:border-slate-700'
                            }`}
                            title="Simpan meter warga ini"
                          >
                            <Save className="w-4 h-4" />
                            <span className="font-bold">Simpan</span>
                          </button>

                          {isRecorded && onOpenCetak && (
                            <button
                              type="button"
                              onClick={() => handlePrintItemStruk(item)}
                              className="min-w-[48px] min-h-[48px] px-3.5 py-2.5 rounded-xl text-xs font-bold bg-cyan-700 hover:bg-cyan-800 text-white shadow-md shadow-cyan-700/20 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                              title={`Cetak struk tagihan ${item.nama}`}
                            >
                              <Printer className="w-4 h-4" />
                              <span className="hidden xs:inline">Struk</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 2. Teks Pemakaian: X m³ otomatis di bawah input saat angka diketik */}
                      {pemakaianDisplay !== null && (
                        <div className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5 pl-1">
                          <span className="text-slate-500">Pemakaian:</span>
                          <span className="font-bold text-cyan-700 dark:text-cyan-400 tabular-nums text-xs sm:text-sm">
                            {pemakaianDisplay} m³
                          </span>
                        </div>
                      )}

                      {/* 2. Peringatan visual jika meter kini < meter lalu (hanya visual warning, tidak blokir simpan) */}
                      {preview.warning && (
                        <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>{preview.warning}</span>
                        </div>
                      )}

                      {/* 3. TARGET SENTUH: Chip 'Kondisi' min 44x44px, padding lebih besar, wrap */}
                      <div className="pt-1">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                          Kondisi Meter:
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(['Normal', 'Buram / Rusak', 'Rumah Kosong', 'Pipa Bocor'] as const).map((cond) => {
                            const isSelected = currentCond === cond;
                            return (
                              <button
                                key={cond}
                                type="button"
                                onClick={() => handleConditionChange(item.pelanggan_id, cond)}
                                className={`min-h-[44px] px-3 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center ${
                                  isSelected
                                    ? 'bg-cyan-600 text-white shadow-sm border border-cyan-700'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {cond}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. Checkbox "Meter diganti baru / reset ke 0" - Perbesar 24px dan seluruh baris bisa diklik */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2 flex-wrap">
                    <label className="min-h-[44px] flex items-center gap-2.5 cursor-pointer py-1 text-slate-700 dark:text-slate-200 text-xs select-none">
                      <input
                        type="checkbox"
                        checked={!!meterResetFlags[item.pelanggan_id]}
                        onChange={() => handleToggleReset(item.pelanggan_id)}
                        className="w-6 h-6 rounded-lg border-2 border-slate-300 dark:border-slate-600 text-cyan-600 focus:ring-cyan-500 cursor-pointer shrink-0"
                      />
                      <RotateCcw className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="font-semibold">Meter diganti baru / reset ke 0</span>
                    </label>

                    {preview.breakdown && (
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : item.pelanggan_id)}
                        className="min-h-[44px] px-2 text-xs text-cyan-700 dark:text-cyan-400 font-bold flex items-center gap-1 hover:underline ml-auto"
                      >
                        {isExpanded ? 'Tutup Rincian' : 'Lihat Rincian'}
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Live Breakdown Preview */}
                  {preview.breakdown && (
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-600 dark:text-slate-300 text-xs">Pemakaian:</span>
                        <span className="font-bold text-slate-900 dark:text-white tabular-nums text-sm">
                          {preview.pemakaian} m³
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 px-3 py-1.5 rounded-xl">
                        <span className="text-slate-700 dark:text-slate-300 text-xs">Total Tagihan:</span>
                        <span className="font-extrabold text-cyan-800 dark:text-cyan-200 text-sm tabular-nums">
                          {formatRupiah(preview.total)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Expanded Breakdown */}
                  {isExpanded && preview.breakdown && (
                    <div className="mt-2.5 p-3 bg-slate-50 dark:bg-slate-900/80 rounded-2xl text-xs space-y-1.5 border border-slate-200 dark:border-slate-700 animate-fadeIn">
                      <div className="font-bold text-slate-800 dark:text-slate-100 text-xs mb-1">
                        Rincian Tarif Progresif Unit {activeTenant.nama}:
                      </div>
                      <div className="flex justify-between text-slate-700 dark:text-slate-300">
                        <span>Grade 1 (1–{safePengaturan.batas_g1} m³): {preview.breakdown.m3_g1} m³ × {formatRupiah(safePengaturan.tarif_g1)}</span>
                        <span className="tabular-nums font-semibold">{formatRupiah(preview.breakdown.biaya_g1)}</span>
                      </div>
                      <div className="flex justify-between text-slate-700 dark:text-slate-300">
                        <span>Grade 2 ({safePengaturan.batas_g1 + 1}–{safePengaturan.batas_g2} m³): {preview.breakdown.m3_g2} m³ × {formatRupiah(safePengaturan.tarif_g2)}</span>
                        <span className="tabular-nums font-semibold">{formatRupiah(preview.breakdown.biaya_g2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-700 dark:text-slate-300">
                        <span>Grade 3 (≥{safePengaturan.batas_g2 + 1} m³): {preview.breakdown.m3_g3} m³ × {formatRupiah(safePengaturan.tarif_g3)}</span>
                        <span className="tabular-nums font-semibold">{formatRupiah(preview.breakdown.biaya_g3)}</span>
                      </div>
                      <div className="flex justify-between text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-700">
                        <span>Abonemen Tetap</span>
                        <span className="tabular-nums font-semibold">{formatRupiah(preview.breakdown.abonemen)}</span>
                      </div>
                      {preview.breakdown.denda > 0 && (
                        <div className="flex justify-between text-rose-600 font-semibold">
                          <span>Denda</span>
                          <span className="tabular-nums">{formatRupiah(preview.breakdown.denda)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-300 dark:border-slate-600 text-sm">
                        <span>Total Tagihan Periode Ini</span>
                        <span className="tabular-nums text-cyan-700 dark:text-cyan-400">{formatRupiah(preview.breakdown.total)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 7. BAR "SIMPAN SEMUA" (Bawah): Di atas BottomNav, Tombol min 48px */}
      {items.length > 0 && (
        <div
          className="fixed left-0 right-0 z-30 px-3 sm:px-4 pb-2 pt-2 pointer-events-none no-print"
          style={{ bottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="max-w-xl mx-auto pointer-events-auto">
            <div className="bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md text-white p-3 rounded-2xl shadow-2xl flex items-center justify-between gap-3 border border-slate-700">
              <div className="min-w-0 flex-1">
                <span className="text-xs text-cyan-300 font-bold block tabular-nums">
                  {completedCount} / {items.length} Warga Selesai
                </span>
                <span className="text-xs sm:text-sm font-bold truncate block text-white">
                  Periode {formatPeriode(periode)}
                </span>
              </div>
              <button
                onClick={handleSaveAll}
                disabled={saving}
                className="min-h-[48px] h-12 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-cyan-600/30 flex items-center justify-center gap-2 shrink-0 transition-all active:scale-95 cursor-pointer"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Simpan Semua</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Scan Barcode ID -> Input Meter -> Cetak Struk Modal */}
      <ScanMeterModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        periode={periode}
        pengaturan={safePengaturan}
        activeTenant={activeTenant}
        items={items}
        onSaved={() => {
          onDataSaved();
          loadData();
        }}
        onOpenCetak={onOpenCetak}
      />
    </div>
  );
};
