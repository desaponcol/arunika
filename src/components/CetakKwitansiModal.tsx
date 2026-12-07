import React, { useState, useEffect } from 'react';
import {
  Printer,
  X,
  Droplets,
  CheckCircle,
  Clock,
  FileText,
  Smartphone,
  Layers,
  Share2,
  Check,
  Bluetooth,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { toJpeg, toBlob } from 'html-to-image';
import { Tagihan, Pengaturan } from '../types';
import { formatRupiah, formatAngka, formatPeriode, formatTanggal } from '../utils/formatters';
import { api, DEFAULT_PENGATURAN } from '../services/api';
import {
  getConnectedPrinterName,
  isWebBluetoothSupported,
  printThermalBills
} from '../services/thermalPrinter';

interface CetakKwitansiModalProps {
  initialTagihan?: Tagihan | null;
  initialFormat?: 'A5' | '58mm';
  periode: string;
  pengaturan: Pengaturan;
  isOpen: boolean;
  onClose: () => void;
}

export const CetakKwitansiModal: React.FC<CetakKwitansiModalProps> = ({
  initialTagihan,
  initialFormat,
  periode,
  pengaturan,
  isOpen,
  onClose
}) => {
  const safePengaturan = pengaturan || DEFAULT_PENGATURAN;
  const [formatLayout, setFormatLayout] = useState<'A5' | '58mm'>(initialFormat || 'A5');
  const [printScope, setPrintScope] = useState<'single' | 'all'>('single');
  const [allBills, setAllBills] = useState<Tagihan[]>([]);
  const [selectedBill, setSelectedBill] = useState<Tagihan | null>(initialTagihan || null);
  const [loading, setLoading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [isBluetoothPrinting, setIsBluetoothPrinting] = useState(false);
  const [connectedPrinterName, setConnectedPrinterName] = useState<string | null>(() =>
    getConnectedPrinterName()
  );
  const [bluetoothError, setBluetoothError] = useState<string | null>(null);

  useEffect(() => {
    if (initialTagihan) {
      setSelectedBill(initialTagihan);
      setPrintScope('single');
    }
  }, [initialTagihan]);

  useEffect(() => {
    if (isOpen && initialFormat) {
      setFormatLayout(initialFormat);
    }
  }, [isOpen, initialFormat]);

  useEffect(() => {
    if (isOpen) {
      loadAllBills();
      setConnectedPrinterName(getConnectedPrinterName());
      setBluetoothError(null);
    }
  }, [isOpen, periode]);

  const loadAllBills = async () => {
    setLoading(true);
    try {
      const data = await api.listTagihan(periode);
      setAllBills(data);
      if (!selectedBill && data.length > 0) {
        setSelectedBill(data[0]);
      }
    } catch (err) {
      console.error('Error load bills:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handlePrint = () => {
    const printableEl = document.getElementById('kwitansi-printable-area');
    if (!printableEl) {
      window.print();
      return;
    }

    try {
      const iframe = document.createElement('iframe');
      iframe.setAttribute(
        'style',
        'position:fixed;left:-9999px;top:0;width:800px;height:600px;border:0;opacity:0;pointer-events:none;'
      );
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow?.document;
      if (!iframeDoc) {
        document.body.removeChild(iframe);
        window.print();
        return;
      }

      const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map((node) => node.outerHTML)
        .join('\n');

      iframeDoc.open();
      iframeDoc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Kwitansi_${periode}</title>
            ${styles}
            <style>
              @page {
                size: ${formatLayout === 'A5' ? 'A5 landscape' : '58mm auto'};
                margin: ${formatLayout === 'A5' ? '8mm' : '2mm'};
              }
              body {
                background: #ffffff !important;
                color: #000000 !important;
                margin: 0;
                padding: 0;
              }
              .no-print { display: none !important; }
            </style>
          </head>
          <body>
            ${printableEl.innerHTML}
          </body>
        </html>
      `);
      iframeDoc.close();

      iframeDoc.querySelectorAll('.no-print').forEach((el) => el.remove());
      iframe.contentWindow?.focus();
      setTimeout(() => {
        try {
          const t0 = Date.now();
          iframe.contentWindow?.print();
          const elapsed = Date.now() - t0;
          if (window.self !== window.top && elapsed < 60) {
            setShareFeedback('Dialog cetak diblokir oleh jendela pratinjau. Gunakan "Share Gambar (JPG)" atau buka di tab baru.');
            setTimeout(() => setShareFeedback(null), 5000);
          }
        } catch {
          window.print();
        } finally {
          setTimeout(() => {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          }, 3000);
        }
      }, 350);
    } catch {
      window.print();
    }
  };

  const handleShareCard = async (targetBill: Tagihan) => {
    const cardElement = document.getElementById(`kwitansi-card-${targetBill.id}`);
    if (!cardElement) {
      alert('Elemen kwitansi tidak ditemukan di layar.');
      return;
    }

    setIsSharing(true);
    setShareFeedback(null);

    try {
      // Render JPG dengan pixelRatio 2.5 agar teks tajam dan jelas di HP / WhatsApp
      const blob = await toBlob(cardElement, {
        quality: 0.95,
        backgroundColor: '#ffffff',
        pixelRatio: 2.5,
        cacheBust: true,
        skipFonts: true,
        style: {
          boxShadow: 'none',
          margin: '0',
          transform: 'none'
        }
      });

      if (!blob) {
        throw new Error('Gagal merender gambar kwitansi.');
      }

      const cleanNo = (targetBill.no_sambungan || 'SR').replace(/[^a-zA-Z0-9_-]/g, '_');
      const cleanName = (targetBill.nama || 'Warga').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Kwitansi_${cleanNo}_${cleanName}_${targetBill.periode}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      // Cek apakah Web Share API mendukung share file langsung (misal kirim ke WhatsApp di Android/iOS)
      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `Kwitansi Retribusi Air - ${targetBill.nama}`,
          text: `Bukti Kwitansi Retribusi Air ${targetBill.nama} (${formatPeriode(targetBill.periode)}) - No. SR: ${targetBill.no_sambungan}`
        });
        setShareFeedback(`Kwitansi ${targetBill.nama} berhasil dibagikan!`);
        setTimeout(() => setShareFeedback(null), 3500);
      } else {
        // Fallback untuk browser yang tidak mendukung file sharing: unduh langsung gambar JPG
        const dataUrl = await toJpeg(cardElement, {
          quality: 0.95,
          backgroundColor: '#ffffff',
          pixelRatio: 2.5,
          cacheBust: true,
          skipFonts: true,
          style: {
            boxShadow: 'none',
            margin: '0',
            transform: 'none'
          }
        });
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setShareFeedback(`Gambar JPG kwitansi ${targetBill.nama} berhasil diunduh!`);
        setTimeout(() => setShareFeedback(null), 3500);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error share receipt image:', err);
        alert('Gagal memproses gambar kwitansi: ' + (err.message || 'Terjadi kesalahan sistem'));
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleShareCurrentJpg = () => {
    const target = selectedBill || (billsToPrint.length > 0 ? billsToPrint[0] : null);
    if (target) {
      handleShareCard(target);
    } else {
      alert('Pilih tagihan warga yang ingin dibagikan.');
    }
  };

  const billsToPrint = printScope === 'all' ? allBills : selectedBill ? [selectedBill] : [];

  const handleBluetoothPrint = async (forceReconnect = false) => {
    if (billsToPrint.length === 0) {
      setBluetoothError('Pilih minimal satu tagihan warga terlebih dahulu.');
      return;
    }

    setIsBluetoothPrinting(true);
    setBluetoothError(null);
    setShareFeedback(null);

    try {
      const printerName = await printThermalBills(billsToPrint, safePengaturan, {
        forceReconnect
      });
      setConnectedPrinterName(printerName);
      setShareFeedback(
        `Berhasil mencetak ${billsToPrint.length} struk ke printer Bluetooth "${printerName}".`
      );
      setTimeout(() => setShareFeedback(null), 4500);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal terhubung ke printer Bluetooth.';
      setBluetoothError(message);
    } finally {
      setIsBluetoothPrinting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm">
      {/* Control Bar (Hidden when printing via .no-print) */}
      <div className="no-print sticky top-0 z-20 bg-slate-900 border-b border-slate-800 text-white p-3 sm:px-6 shadow-xl">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="font-bold text-sm sm:text-base">Pratinjau Cetak Kwitansi</h3>
              <p className="text-xs text-slate-400">
                Pilih format kwitansi kertas A5 atau struk printer thermal 58mm
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Format Layout Selector */}
            <div className="bg-slate-800 rounded-xl p-1 flex border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setFormatLayout('A5')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium transition-all ${
                  formatLayout === 'A5' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Format A5
              </button>
              <button
                type="button"
                onClick={() => setFormatLayout('58mm')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium transition-all ${
                  formatLayout === '58mm' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Thermal 58mm
              </button>
            </div>

            {/* Scope: Single vs All */}
            <div className="bg-slate-800 rounded-xl p-1 flex border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setPrintScope('single')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  printScope === 'single' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Satu Warga
              </button>
              <button
                type="button"
                onClick={() => setPrintScope('all')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium transition-all ${
                  printScope === 'all' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Semua ({allBills.length})
              </button>
            </div>

            {/* Tombol Cetak Bluetooth Langsung (ESC/POS 58mm) */}
            <button
              type="button"
              onClick={() => handleBluetoothPrint(false)}
              disabled={isBluetoothPrinting || billsToPrint.length === 0}
              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-cyan-600/30 transition-all active:scale-95 disabled:opacity-50"
              title="Hubungkan dan cetak langsung ke printer termal Bluetooth BLE 58mm"
            >
              {isBluetoothPrinting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Bluetooth className="w-4 h-4" />
              )}
              <span>
                {isBluetoothPrinting
                  ? 'Mencetak...'
                  : connectedPrinterName
                  ? 'Cetak Bluetooth'
                  : 'Hubungkan & Cetak BT'}
              </span>
            </button>

            {connectedPrinterName && (
              <button
                type="button"
                onClick={() => handleBluetoothPrint(true)}
                disabled={isBluetoothPrinting || billsToPrint.length === 0}
                className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium rounded-xl text-xs flex items-center gap-1 transition-all disabled:opacity-50"
                title={`Terhubung ke ${connectedPrinterName}. Klik untuk ganti printer.`}
              >
                <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                <span className="max-w-[90px] truncate">{connectedPrinterName}</span>
              </button>
            )}

            {/* Tombol Cetak Sekarang */}
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              Cetak Sekarang
            </button>

            {/* Tombol Share Gambar (JPG) */}
            <button
              type="button"
              onClick={handleShareCurrentJpg}
              disabled={isSharing || billsToPrint.length === 0}
              className="px-3.5 py-2 bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-sky-600/30 transition-all active:scale-95 disabled:opacity-50"
              title="Bagikan kwitansi dalam format gambar JPG ke WhatsApp atau simpan ke galeri"
            >
              {isSharing ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>{isSharing ? 'Membuat JPG...' : 'Share Gambar (JPG)'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Share / Bluetooth Success Toast */}
        {shareFeedback && (
          <div className="max-w-4xl mx-auto mt-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{shareFeedback}</span>
          </div>
        )}

        {/* Bluetooth Error / Guidance Banner */}
        {bluetoothError && (
          <div className="max-w-4xl mx-auto mt-2 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>{bluetoothError}</p>
                {!isWebBluetoothSupported() && (
                  <p className="text-rose-300/90">
                    Tips: Buka aplikasi langsung di Google Chrome (bukan jendela pratinjau), atau pilih format Thermal 58mm lalu klik &quot;Share Gambar (JPG)&quot; ke aplikasi RawBT.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBluetoothError(null)}
              className="text-rose-300 hover:text-white p-0.5"
              aria-label="Tutup pesan Bluetooth"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Customer Selector if Single */}
        {printScope === 'single' && allBills.length > 0 && (
          <div className="max-w-4xl mx-auto mt-2.5 pt-2 border-t border-slate-800 flex items-center gap-2 text-xs">
            <span className="text-slate-400">Pilih Warga:</span>
            <select
              value={selectedBill?.id || ''}
              onChange={(e) => {
                const b = allBills.find((x) => x.id === e.target.value);
                if (b) setSelectedBill(b);
              }}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-medium"
            >
              {allBills.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.no_sambungan} - {b.nama} ({formatRupiah(b.total)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Printable Area */}
      <div id="kwitansi-printable-area" className="p-4 sm:p-8 flex justify-center">
        {loading ? (
          <div className="text-white text-xs py-12 flex items-center gap-2">
            <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            Menyiapkan kwitansi...
          </div>
        ) : billsToPrint.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            Tidak ada tagihan yang dapat dicetak pada periode ini.
          </div>
        ) : (
          <div className="space-y-6 w-full max-w-2xl flex flex-col items-center">
            {billsToPrint.map((b, idx) => (
              <div
                key={b.id}
                className={`page-break ${
                  formatLayout === 'A5' ? 'w-full max-w-[650px]' : 'w-[280px]'
                }`}
              >
                {/* On-screen quick share bar for each receipt */}
                <div className="no-print flex items-center justify-between mb-1.5 px-1 text-slate-300 text-xs">
                  <span className="font-semibold text-slate-400">
                    {idx + 1}. {b.nama} ({b.no_sambungan})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleShareCard(b)}
                    disabled={isSharing}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-cyan-200 text-[11px] font-semibold transition-all active:scale-95 border border-slate-700 shadow-sm"
                    title={`Bagikan gambar JPG kwitansi ${b.nama}`}
                  >
                    <Share2 className="w-3 h-3" />
                    <span>Share JPG</span>
                  </button>
                </div>

                {formatLayout === 'A5' ? (
                  /* ======================================================== */
                  /* LAYOUT FORMAT A5 RESMI                                    */
                  /* ======================================================== */
                  <div
                    id={`kwitansi-card-${b.id}`}
                    className="bg-white text-slate-900 border-2 border-slate-900 rounded-lg p-5 shadow-2xl print:shadow-none print:border-slate-800 text-xs"
                  >
                    {/* Header Kop */}
                    <div className="border-b-2 border-slate-900 pb-3 flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 border border-slate-900 rounded-lg flex items-center justify-center font-bold text-slate-900 text-lg">
                          💧
                        </div>
                        <div>
                          <h2 className="font-extrabold text-sm sm:text-base tracking-wide uppercase">
                            {pengaturan.nama_pengelola}
                          </h2>
                          <p className="text-[11px] text-slate-700 leading-tight">
                            {pengaturan.alamat_pengelola}
                          </p>
                          {pengaturan.no_kontak && (
                            <p className="text-[10px] text-slate-600 font-mono">
                              Kontak/WA: {pengaturan.no_kontak}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="inline-block border border-slate-900 px-2 py-0.5 font-bold uppercase text-[10px] tracking-wider mb-1">
                          BUKTI RETRIBUSI AIR
                        </div>
                        <div className="text-[11px] font-mono">
                          No: <strong>{b.id.slice(-8).toUpperCase()}</strong>
                        </div>
                        <div className="text-[11px] font-bold text-cyan-800">
                          Periode: {formatPeriode(b.periode)}
                        </div>
                      </div>
                    </div>

                    {/* Customer Info */}
                    <div className="grid grid-cols-2 gap-3 py-3 border-b border-dashed border-slate-400 text-xs">
                      <div>
                        <span className="text-slate-500 text-[10px] block">Nama Pelanggan:</span>
                        <div className="font-bold text-sm">{b.nama}</div>
                        <div className="text-slate-600 text-[11px]">{b.alamat}</div>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 text-[10px] block">No. Sambungan Rumah:</span>
                        <div className="font-mono font-bold text-sm">{b.no_sambungan}</div>
                        {b.no_hp && <div className="text-slate-500 text-[10px]">HP: {b.no_hp}</div>}
                      </div>
                    </div>

                    {/* Meter Readings Table */}
                    <div className="py-2.5 border-b border-slate-900">
                      <table className="w-full text-center text-xs">
                        <thead>
                          <tr className="border-b border-slate-300 text-[11px] font-bold text-slate-700 bg-slate-100">
                            <th className="py-1 px-2 text-left">Meter Bulan Lalu</th>
                            <th className="py-1 px-2">Meter Bulan Ini</th>
                            <th className="py-1 px-2 text-right">Pemakaian Bersih</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="font-mono font-bold text-sm">
                            <td className="py-1.5 px-2 text-left">{formatAngka(b.meter_lalu)} m³</td>
                            <td className="py-1.5 px-2">{formatAngka(b.meter_kini)} m³</td>
                            <td className="py-1.5 px-2 text-right text-cyan-800">{b.pemakaian} m³</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Cost Breakdown Details */}
                    <div className="py-2.5 border-b border-slate-900 space-y-1 text-xs">
                      <div className="flex justify-between text-slate-700">
                        <span>Grade 1 (1–{safePengaturan.batas_g1} m³): {b.m3_g1} m³ × {formatRupiah(safePengaturan.tarif_g1)}</span>
                        <span className="font-mono">{formatRupiah(b.biaya_g1)}</span>
                      </div>
                      {b.m3_g2 > 0 && (
                        <div className="flex justify-between text-slate-700">
                          <span>Grade 2 ({safePengaturan.batas_g1 + 1}–{safePengaturan.batas_g2} m³): {b.m3_g2} m³ × {formatRupiah(safePengaturan.tarif_g2)}</span>
                          <span className="font-mono">{formatRupiah(b.biaya_g2)}</span>
                        </div>
                      )}
                      {b.m3_g3 > 0 && (
                        <div className="flex justify-between text-slate-700">
                          <span>Grade 3 (≥{safePengaturan.batas_g2 + 1} m³): {b.m3_g3} m³ × {formatRupiah(safePengaturan.tarif_g3)}</span>
                          <span className="font-mono">{formatRupiah(b.biaya_g3)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-700">
                        <span>Biaya Beban / Abonemen Tetap</span>
                        <span className="font-mono">{formatRupiah(safePengaturan.abonemen)}</span>
                      </div>
                      {Boolean(b.denda && b.denda > 0) && (
                        <div className="flex justify-between text-rose-700">
                          <span>Denda Keterlambatan</span>
                          <span className="font-mono">{formatRupiah(b.denda)}</span>
                        </div>
                      )}
                      {Boolean(b.tunggakan_lalu && b.tunggakan_lalu > 0) && (
                        <div className="flex justify-between text-amber-800 font-semibold">
                          <span>Tunggakan / Kurang Bayar Bulan Lalu</span>
                          <span className="font-mono">{formatRupiah(b.tunggakan_lalu || 0)}</span>
                        </div>
                      )}

                      <div className="flex justify-between items-center pt-2 mt-1 border-t-2 border-slate-900 text-sm font-extrabold">
                        <span className="uppercase tracking-wider">TOTAL RETRIBUSI AIR:</span>
                        <span className="font-mono text-base">{formatRupiah(b.total)}</span>
                      </div>

                      {b.status === 'Dicicil' && (
                        <div className="pt-1.5 border-t border-dashed border-slate-300 space-y-1">
                          <div className="flex justify-between text-emerald-700 font-medium">
                            <span>Sudah Dibayar (Cicilan Masuk):</span>
                            <span className="font-mono font-bold">{formatRupiah(b.terbayar || 0)}</span>
                          </div>
                          <div className="flex justify-between text-rose-700 font-black">
                            <span>SISA KURANG BAYAR (PIUTANG):</span>
                            <span className="font-mono text-sm">{formatRupiah(b.sisa || 0)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Status & Signature Footer */}
                    <div className="pt-3 grid grid-cols-2 gap-4 items-end">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] text-slate-500 font-semibold uppercase">Status Pembayaran:</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              b.status === 'Lunas'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : b.status === 'Dicicil'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                            }`}
                          >
                            {b.status === 'Dicicil' ? 'DICICIL / BELUM LUNAS' : b.status}
                          </span>
                        </div>
                        {(b.status === 'Lunas' || b.status === 'Dicicil') && b.tgl_bayar && (
                          <div className="text-[10px] text-slate-600">
                            Tgl Bayar: {formatTanggal(b.tgl_bayar)} ({b.metode || 'Tunai'})
                          </div>
                        )}
                        <p className="text-[9px] text-slate-400 italic mt-2">
                          * Harap simpan bukti kwitansi ini sebagai tanda transaksi resmi Pamsimas.
                        </p>
                      </div>

                      <div className="text-center flex flex-col items-center">
                        <div className="text-[10px] text-slate-600 mb-11">
                          Petugas / Bendahara Pamsimas,
                        </div>
                        <div className="border-b border-slate-800 pb-0.5 min-w-[140px] text-[10px] font-bold uppercase tracking-wide">
                          {safePengaturan.nama_bendahara || safePengaturan.nama_ketua || 'Pengelola Desa'}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* ======================================================== */
                  /* LAYOUT STRUK TERMAL 58mm (MOBILE BLUETOOTH PRINTER)       */
                  /* ======================================================== */
                  <div
                    id={`kwitansi-card-${b.id}`}
                    className="bg-white text-black font-mono text-[10px] leading-tight border border-slate-300 p-3 shadow-lg print:border-none print:shadow-none w-[220px]"
                  >
                    <div className="text-center pb-2 border-b border-dashed border-black">
                      <div className="font-bold text-xs uppercase">{pengaturan.nama_pengelola}</div>
                      <div className="text-[9px]">{pengaturan.alamat_pengelola}</div>
                      {pengaturan.no_kontak && <div className="text-[8px]">WA: {pengaturan.no_kontak}</div>}
                    </div>

                    <div className="py-2 border-b border-dashed border-black space-y-0.5">
                      <div>Periode : {b.periode}</div>
                      <div>No. SR  : {b.no_sambungan}</div>
                      <div>Warga   : {b.nama}</div>
                      <div className="truncate text-[9px]">{b.alamat}</div>
                    </div>

                    <div className="py-2 border-b border-dashed border-black space-y-0.5">
                      <div className="flex justify-between">
                        <span>Meter Lalu:</span>
                        <span>{b.meter_lalu} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Meter Kini:</span>
                        <span>{b.meter_kini} m³</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span>Pemakaian :</span>
                        <span>{b.pemakaian} m³</span>
                      </div>
                    </div>

                    <div className="py-2 border-b border-dashed border-black space-y-0.5">
                      {b.biaya_g1 > 0 && (
                        <div className="flex justify-between">
                          <span>G1 ({b.m3_g1}m³):</span>
                          <span>{formatRupiah(b.biaya_g1)}</span>
                        </div>
                      )}
                      {b.biaya_g2 > 0 && (
                        <div className="flex justify-between">
                          <span>G2 ({b.m3_g2}m³):</span>
                          <span>{formatRupiah(b.biaya_g2)}</span>
                        </div>
                      )}
                      {b.m3_g3 > 0 && (
                        <div className="flex justify-between">
                          <span>G3 ({b.m3_g3}m³):</span>
                          <span>{formatRupiah(b.biaya_g3)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Abonemen:</span>
                        <span>{formatRupiah(b.abonemen)}</span>
                      </div>
                      {Boolean(b.denda && b.denda > 0) && (
                        <div className="flex justify-between">
                          <span>Denda:</span>
                          <span>{formatRupiah(b.denda)}</span>
                        </div>
                      )}
                      {Boolean(b.tunggakan_lalu && b.tunggakan_lalu > 0) && (
                        <div className="flex justify-between">
                          <span>Tunggakan:</span>
                          <span>{formatRupiah(b.tunggakan_lalu || 0)}</span>
                        </div>
                      )}

                      <div className="flex justify-between font-bold text-xs pt-1 border-t border-black">
                        <span>TOTAL :</span>
                        <span>{formatRupiah(b.total)}</span>
                      </div>
                      {b.status === 'Dicicil' && (
                        <>
                          <div className="flex justify-between pt-0.5">
                            <span>TERBAYAR:</span>
                            <span>{formatRupiah(b.terbayar || 0)}</span>
                          </div>
                          <div className="flex justify-between font-bold">
                            <span>SISA:</span>
                            <span>{formatRupiah(b.sisa || 0)}</span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="pt-2 text-center space-y-1">
                      <div className="font-bold uppercase text-xs">
                        *** {b.status === 'Lunas' ? 'LUNAS' : b.status === 'Dicicil' ? 'DICICIL' : 'BELUM BAYAR'} ***
                      </div>
                      {(b.status === 'Lunas' || b.status === 'Dicicil') && b.tgl_bayar && (
                        <div className="text-[8px]">
                          {b.tgl_bayar} - {b.metode || 'Tunai'}
                        </div>
                      )}
                      {safePengaturan.nama_bendahara && (
                        <div className="text-[8px] font-bold">
                          Kasir: {safePengaturan.nama_bendahara}
                        </div>
                      )}
                      <div className="text-[8px] italic pt-0.5">
                        Terima Kasih atas Pembayaran Anda
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
