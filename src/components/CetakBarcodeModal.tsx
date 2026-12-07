import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Printer,
  QrCode,
  Download,
  Share2,
  FileText,
  Smartphone,
  Layers,
  Check,
  Search,
  Droplets
} from 'lucide-react';
import { toBlob, toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Pelanggan, Tenant } from '../types';
import {
  CustomerBarcodeImage,
  CustomerQrImage,
  generateBarcodeDataUrl,
  generateQrDataUrl
} from './BarcodeVisuals';

interface CetakBarcodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTenant: Tenant;
  customers: Pelanggan[];
  initialCustomer?: Pelanggan | null;
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const CetakBarcodeModal: React.FC<CetakBarcodeModalProps> = ({
  isOpen,
  onClose,
  activeTenant,
  customers,
  initialCustomer = null
}) => {
  const activeCustomers = customers.filter((c) => c.status_aktif === 'Aktif');
  const [scope, setScope] = useState<'single' | 'all'>(initialCustomer ? 'single' : 'all');
  const [formatLayout, setFormatLayout] = useState<'A4' | '58mm'>('A4');
  const [selectedId, setSelectedId] = useState<string>(
    initialCustomer?.id || activeCustomers[0]?.id || customers[0]?.id || ''
  );
  const [searchFilter, setSearchFilter] = useState('');
  const [isPrinting, setIsPrinting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isSharingJpg, setIsSharingJpg] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [a4Scale, setA4Scale] = useState<number>(1);
  const [a4PageHeights, setA4PageHeights] = useState<Record<number, number>>({});

  const printAreaRef = useRef<HTMLDivElement>(null);
  const a4PageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (isOpen) {
      if (initialCustomer) {
        setScope('single');
        setSelectedId(initialCustomer.id);
      } else {
        setScope('all');
        if (!selectedId && activeCustomers.length > 0) {
          setSelectedId(activeCustomers[0].id);
        }
      }
      setSearchFilter('');
      setFeedback(null);
    }
  }, [isOpen, initialCustomer]);

  useEffect(() => {
    if (!isOpen || formatLayout !== 'A4') return;

    const updateLayoutMetrics = () => {
      const containerWidth = printAreaRef.current?.clientWidth || 0;
      if (containerWidth > 0) {
        const nextScale = Math.min(1, containerWidth / 794);
        setA4Scale(nextScale);
      }

      const nextHeights: Record<number, number> = {};
      Object.entries(a4PageRefs.current).forEach(([idxStr, el]) => {
        if (el) {
          nextHeights[Number(idxStr)] = el.offsetHeight || 1123;
        }
      });
      setA4PageHeights((prev) => {
        const prevKeys = Object.keys(prev);
        const nextKeys = Object.keys(nextHeights);
        if (
          prevKeys.length === nextKeys.length &&
          nextKeys.every((k) => prev[Number(k)] === nextHeights[Number(k)])
        ) {
          return prev;
        }
        return nextHeights;
      });
    };

    const rafId = requestAnimationFrame(updateLayoutMetrics);
    const timerId = setTimeout(updateLayoutMetrics, 250);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        updateLayoutMetrics();
      });
      if (printAreaRef.current) {
        observer.observe(printAreaRef.current);
      }
      Object.values(a4PageRefs.current).forEach((el) => {
        if (el) observer?.observe(el);
      });
    }

    window.addEventListener('resize', updateLayoutMetrics);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      observer?.disconnect();
      window.removeEventListener('resize', updateLayoutMetrics);
    };
  }, [isOpen, formatLayout, scope, selectedId, searchFilter, customers.length]);

  if (!isOpen) return null;

  const selectedCustomer =
    customers.find((c) => c.id === selectedId) || activeCustomers[0] || customers[0] || null;

  const filteredBulkCustomers = activeCustomers.filter((c) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      c.nama.toLowerCase().includes(q) ||
      c.no_sambungan.toLowerCase().includes(q) ||
      c.alamat.toLowerCase().includes(q)
    );
  });

  const targetCustomers: Pelanggan[] =
    scope === 'single' ? (selectedCustomer ? [selectedCustomer] : []) : filteredBulkCustomers;

  // Chunk into pages of 8 cards (2x4 grid) for crisp A4 layout
  const pages: Pelanggan[][] = [];
  if (formatLayout === 'A4') {
    for (let i = 0; i < targetCustomers.length; i += 8) {
      pages.push(targetCustomers.slice(i, i + 8));
    }
  } else {
    pages.push(targetCustomers);
  }

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const buildPrintableHtml = async (): Promise<string> => {
    const cardsWithVisuals = await Promise.all(
      targetCustomers.map(async (c) => {
        const qrUrl = await generateQrDataUrl(c.no_sambungan, 180);
        const barcodeUrl = generateBarcodeDataUrl(c.no_sambungan, {
          height: formatLayout === 'A4' ? 40 : 36,
          fontSize: 13
        });
        return { customer: c, qrUrl, barcodeUrl };
      })
    );

    if (formatLayout === 'A4') {
      const a4Pages: typeof cardsWithVisuals[] = [];
      for (let i = 0; i < cardsWithVisuals.length; i += 8) {
        a4Pages.push(cardsWithVisuals.slice(i, i + 8));
      }

      const pagesHtml = a4Pages
        .map(
          (pageItems, idx) => `
          <div class="a4-page">
            <div class="page-head">
              <span>KARTU ID BARCODE PELANGGAN — ${escapeHtml(activeTenant.nama)}</span>
              <span>Halaman ${idx + 1} / ${a4Pages.length} (${pageItems.length} Kartu)</span>
            </div>
            <div class="a4-grid">
              ${pageItems
                .map(
                  ({ customer: c, qrUrl, barcodeUrl }) => `
                  <div class="a4-card">
                    <div class="card-top">
                      <div class="unit-box">
                        <div class="unit-name">${escapeHtml(activeTenant.nama)}</div>
                        <div class="unit-sub">${escapeHtml(activeTenant.desa)}, ${escapeHtml(activeTenant.kecamatan)}</div>
                      </div>
                      <span class="sr-badge">${escapeHtml(c.no_sambungan)}</span>
                    </div>
                    <div class="card-mid">
                      <div class="cust-info">
                        <div class="cust-label">PELANGGAN / PEMILIK SR</div>
                        <div class="cust-name">${escapeHtml(c.nama)}</div>
                        <div class="cust-addr">${escapeHtml(c.alamat || 'Alamat belum diatur')}</div>
                        ${c.no_hp ? `<div class="cust-hp">HP: ${escapeHtml(c.no_hp)}</div>` : ''}
                      </div>
                      <div class="qr-wrap">
                        <img src="${qrUrl}" alt="QR ${escapeHtml(c.no_sambungan)}" class="qr-img" />
                      </div>
                    </div>
                    <div class="card-bot">
                      <img src="${barcodeUrl}" alt="Barcode ${escapeHtml(c.no_sambungan)}" class="bar-img" />
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `
        )
        .join('');

      return `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Kartu_Barcode_${escapeHtml(activeTenant.nama)}</title>
            <style>
              @page { size: A4 portrait; margin: 8mm; }
              * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; }
              .a4-page { width: 100%; page-break-after: always; break-after: page; }
              .a4-page:last-child { page-break-after: auto; break-after: auto; }
              .page-head { display: flex; justify-content: space-between; font-size: 9pt; font-weight: bold; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px; color: #334155; }
              .a4-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
              .a4-card { border: 1.5px solid #0f172a; border-radius: 8px; padding: 8px 10px; background: #fff; break-inside: avoid; page-break-inside: avoid; display: flex; flex-direction: column; justify-content: space-between; gap: 6px; }
              .card-top { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; gap: 6px; }
              .unit-box { min-width: 0; flex: 1; }
              .unit-name { font-size: 8.5pt; font-weight: bold; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
              .unit-sub { font-size: 7.5pt; color: #475569; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
              .sr-badge { font-size: 8.5pt; font-weight: bold; background: #ecfeff; border: 1px solid #67e8f9; color: #164e63; padding: 2px 6px; border-radius: 4px; white-space: nowrap; }
              .card-mid { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
              .cust-info { min-width: 0; flex: 1; }
              .cust-label { font-size: 7pt; color: #64748b; font-weight: bold; }
              .cust-name { font-size: 11pt; font-weight: bold; margin: 1px 0; }
              .cust-addr { font-size: 8.5pt; color: #334155; }
              .cust-hp { font-size: 8pt; color: #475569; margin-top: 2px; }
              .qr-wrap { border: 1px solid #e2e8f0; border-radius: 6px; padding: 3px; background: #fff; flex-shrink: 0; }
              .qr-img { width: 64px; height: 64px; display: block; }
              .card-bot { border-top: 1px dashed #cbd5e1; padding-top: 4px; text-align: center; }
              .bar-img { max-height: 44px; width: auto; display: inline-block; }
            </style>
          </head>
          <body>${pagesHtml}</body>
        </html>
      `;
    }

    // 58mm Thermal Sticker layout
    const stickersHtml = cardsWithVisuals
      .map(
        ({ customer: c, qrUrl, barcodeUrl }) => `
        <div class="sticker">
          <div class="st-head">
            <div class="st-unit">${escapeHtml(activeTenant.nama)}</div>
            <div class="st-desa">${escapeHtml(activeTenant.desa)}</div>
          </div>
          <div class="st-body">
            <div class="st-label">ID PELANGGAN</div>
            <div class="st-name">${escapeHtml(c.nama)}</div>
            <div class="st-addr">${escapeHtml(c.alamat || '-')}</div>
            <div class="st-sr">${escapeHtml(c.no_sambungan)}</div>
          </div>
          <div class="st-qr">
            <img src="${qrUrl}" alt="QR ${escapeHtml(c.no_sambungan)}" />
          </div>
          <div class="st-bar">
            <img src="${barcodeUrl}" alt="Barcode ${escapeHtml(c.no_sambungan)}" />
          </div>
        </div>
      `
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Stiker_Barcode_58mm</title>
          <style>
            @page { size: 58mm auto; margin: 2mm; }
            * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; }
            .sticker { width: 52mm; margin: 0 auto 6mm auto; padding: 3mm; border: 1px solid #000; text-align: center; page-break-after: always; break-after: page; }
            .sticker:last-child { page-break-after: auto; break-after: auto; }
            .st-head { border-bottom: 1px dashed #000; padding-bottom: 3px; margin-bottom: 4px; }
            .st-unit { font-size: 8.5pt; font-weight: bold; text-transform: uppercase; }
            .st-desa { font-size: 7.5pt; }
            .st-label { font-size: 7.5pt; font-weight: bold; letter-spacing: 0.5px; }
            .st-name { font-size: 10.5pt; font-weight: bold; margin-top: 1px; }
            .st-addr { font-size: 8pt; color: #1e293b; }
            .st-sr { font-size: 9.5pt; font-weight: bold; margin-top: 2px; }
            .st-qr { margin: 5px 0; }
            .st-qr img { width: 28mm; height: 28mm; display: inline-block; }
            .st-bar { border-top: 1px dashed #000; padding-top: 4px; }
            .st-bar img { max-width: 100%; height: auto; display: inline-block; }
          </style>
        </head>
        <body>${stickersHtml}</body>
      </html>
    `;
  };

  const handlePrintIframe = async () => {
    if (targetCustomers.length === 0) return;
    setIsPrinting(true);

    try {
      const html = await buildPrintableHtml();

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

      iframeDoc.open();
      iframeDoc.write(html);
      iframeDoc.close();

      // Tunggu semua gambar QR & Barcode selesai dimuat di iframe
      const images = Array.from(iframeDoc.images);
      await Promise.all(
        images.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
              })
        )
      );

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          const t0 = Date.now();
          iframe.contentWindow?.print();
          const elapsed = Date.now() - t0;

          // Jika berjalan di dalam iframe pratinjau yang memblokir dialog cetak native,
          // langsung bantu unduh PDF agar tombol Cetak Kartu tetap langsung menghasilkan output siap cetak.
          if (window.self !== window.top && elapsed < 60) {
            showToast('Dialog cetak diblokir jendela pratinjau — menyiapkan file PDF siap cetak...');
            handleDownloadPdf();
          }
        } catch (err) {
          console.warn('Iframe print error, fallback ke Unduh PDF:', err);
          showToast('Menyiapkan file PDF siap cetak...');
          handleDownloadPdf();
        } finally {
          setTimeout(() => {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          }, 3000);
          setIsPrinting(false);
        }
      }, 250);
    } catch (err) {
      console.error('Print error:', err);
      setIsPrinting(false);
      handleDownloadPdf();
    }
  };

  const handleDownloadPdf = async () => {
    const pageEls = Array.from(
      document.querySelectorAll<HTMLElement>('.barcode-export-page')
    );
    if (pageEls.length === 0) return;

    setIsExportingPdf(true);
    try {
      const isSticker = formatLayout === '58mm';
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: isSticker ? [58, 92] : 'a4'
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = isSticker ? 2 : 6;

      for (let i = 0; i < pageEls.length; i++) {
        const el = pageEls[i];
        const imgData = await toJpeg(el, {
          quality: 0.96,
          backgroundColor: '#ffffff',
          pixelRatio: 2.2,
          cacheBust: true,
          skipFonts: true,
          style: {
            transform: 'none',
            boxShadow: 'none',
            margin: '0'
          }
        });

        const imgProps = pdf.getImageProperties(imgData);
        const ratio = Math.min(
          (pageWidth - margin * 2) / imgProps.width,
          (pageHeight - margin * 2) / imgProps.height
        );
        const w = imgProps.width * ratio;
        const h = imgProps.height * ratio;
        const x = (pageWidth - w) / 2;
        const y = margin;

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', x, y, w, h);
      }

      const suffix =
        scope === 'single' && selectedCustomer
          ? selectedCustomer.no_sambungan.replace(/[^a-zA-Z0-9_-]/g, '_')
          : `${activeTenant.kode}_${formatLayout}`;
      pdf.save(`ID_Barcode_Pelanggan_${suffix}.pdf`);
      showToast(`File PDF ${formatLayout === '58mm' ? 'Stiker 58mm' : 'Kartu A4'} berhasil diunduh!`);
    } catch (err: any) {
      console.error('Gagal membuat PDF:', err);
      showToast('Gagal membuat file PDF: ' + (err?.message || 'Coba ulangi'));
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleShareJpg = async (targetEl: HTMLElement | null, fileNameBase: string) => {
    if (!targetEl) return;
    setIsSharingJpg(true);
    try {
      const blob = await toBlob(targetEl, {
        quality: 0.96,
        backgroundColor: '#ffffff',
        pixelRatio: 2.5,
        cacheBust: true,
        skipFonts: true,
        style: { boxShadow: 'none', margin: '0', transform: 'none' }
      });
      if (!blob) throw new Error('Gagal membuat gambar.');

      const fileName = `${fileNameBase}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Kartu Barcode Pelanggan ${activeTenant.nama}`,
          text: `Kartu ID Barcode Pelanggan ${activeTenant.nama}`
        });
        showToast('Gambar kartu barcode berhasil dibagikan!');
      } else {
        const dataUrl = await toJpeg(targetEl, {
          quality: 0.96,
          backgroundColor: '#ffffff',
          pixelRatio: 2.5,
          cacheBust: true,
          skipFonts: true,
          style: { boxShadow: 'none', margin: '0', transform: 'none' }
        });
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Gambar JPG kartu barcode berhasil diunduh!');
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.error('Share JPG error:', err);
        showToast('Gagal membuat gambar JPG');
      }
    } finally {
      setIsSharingJpg(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/85 backdrop-blur-sm">
      {/* 1. HEADER RINGKAS (Sticky) */}
      <div className="no-print sticky top-0 z-20 bg-slate-900 border-b border-slate-800 text-white px-3 py-2.5 sm:px-6 shadow-xl">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base leading-tight truncate">
                Cetak ID Barcode Pelanggan
              </h3>
              <p className="text-xs text-slate-400 truncate">
                Tempel di kotak meter warga atau kartu pelanggan ({targetCustomers.length} SR)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 2. PANEL PILIHAN (Tidak sticky, ikut menggulir) */}
      <div className="no-print px-3 pt-3">
        <div className="max-w-5xl mx-auto bg-slate-800 rounded-2xl p-3 space-y-3 border border-slate-700 text-white">
          {/* a. Cetak untuk */}
          <div>
            <span className="text-xs text-slate-400 block mb-1.5">Cetak untuk</span>
            <div className="grid grid-cols-2 gap-1 bg-slate-900 rounded-xl p-1 border border-slate-700">
              <button
                type="button"
                onClick={() => setScope('single')}
                className={`h-[44px] w-full px-2 rounded-lg text-xs font-semibold flex items-center justify-center text-center transition-colors ${
                  scope === 'single' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Satu Warga
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`h-[44px] w-full px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 text-center transition-colors ${
                  scope === 'all' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Semua Aktif ({activeCustomers.length})</span>
              </button>
            </div>
          </div>

          {/* b. Ukuran */}
          <div>
            <span className="text-xs text-slate-400 block mb-1.5">Ukuran</span>
            <div className="grid grid-cols-2 gap-1 bg-slate-900 rounded-xl p-1 border border-slate-700">
              <button
                type="button"
                onClick={() => setFormatLayout('A4')}
                className={`h-[44px] w-full px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 text-center transition-colors ${
                  formatLayout === 'A4' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Kartu A4</span>
              </button>
              <button
                type="button"
                onClick={() => setFormatLayout('58mm')}
                className={`h-[44px] w-full px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 text-center transition-colors ${
                  formatLayout === '58mm' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>Stiker 58mm</span>
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-1.5">A4: 8 kartu per halaman</p>
          </div>

          {/* c. Pilih Pelanggan / Pencarian */}
          <div>
            {scope === 'single' ? (
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Pilih Pelanggan"
                className="w-full min-h-[44px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500 font-medium"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.no_sambungan} — {c.nama} ({c.status_aktif})
                  </option>
                ))}
              </select>
            ) : (
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Cari nama, no. SR, atau dusun"
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preview / Printable Sheet Area */}
      <div
        className="p-4 sm:p-6 flex flex-col items-center"
        style={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom, 0px))' }}
      >
        {targetCustomers.length === 0 ? (
          <div className="py-16 text-center text-slate-300 text-sm">
            Tidak ada pelanggan aktif yang sesuai untuk dicetak barcodenya.
          </div>
        ) : (
          <div ref={printAreaRef} className="w-full flex flex-col items-center gap-6">
            {formatLayout === 'A4' ? (
              pages.map((pageCards, pageIdx) => (
                <div
                  key={pageIdx}
                  style={{
                    width: `${794 * a4Scale}px`,
                    height: `${(a4PageHeights[pageIdx] || 1123) * a4Scale}px`,
                    margin: '0 auto',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      transform: `scale(${a4Scale})`,
                      transformOrigin: 'top left',
                      width: '794px'
                    }}
                  >
                    <div
                      ref={(el) => {
                        a4PageRefs.current[pageIdx] = el;
                      }}
                      className="barcode-a4-page barcode-export-page bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200"
                      style={{
                        width: '794px',
                        minHeight: '1123px',
                        padding: '24px',
                        boxSizing: 'border-box',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-200 text-xs text-slate-500">
                        <span className="font-bold text-slate-800 uppercase tracking-wide">
                          KARTU ID BARCODE PELANGGAN — {activeTenant.nama}
                        </span>
                        <span className="tabular-nums">
                          Halaman {pageIdx + 1} / {pages.length} ({pageCards.length} Kartu)
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                          gap: '14px'
                        }}
                      >
                    {pageCards.map((c) => (
                      <div
                        key={c.id}
                        id={`barcode-card-${c.id}`}
                        className="border-2 border-slate-800 rounded-xl p-3 bg-white flex flex-col justify-between gap-2 break-inside-avoid"
                      >
                        {/* Card Header */}
                        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <div className="w-6 h-6 rounded-md bg-cyan-600 text-white flex items-center justify-center shrink-0">
                              <Droplets className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[10px] font-extrabold text-slate-900 uppercase truncate leading-tight">
                                {activeTenant.nama}
                              </div>
                              <div className="text-[9px] text-slate-500 truncate leading-tight">
                                {activeTenant.desa}, {activeTenant.kecamatan}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-extrabold text-cyan-900 bg-cyan-50 border border-cyan-300 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                            {c.no_sambungan}
                          </span>
                        </div>

                        {/* Middle: Customer Info + QR */}
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-[10px] text-slate-500 uppercase font-semibold">
                              Pelanggan / Pemilik SR
                            </div>
                            <div className="text-sm font-extrabold text-slate-900 truncate leading-snug">
                              {c.nama}
                            </div>
                            <div className="text-[11px] text-slate-600 truncate">
                              {c.alamat || 'Alamat belum diatur'}
                            </div>
                            {c.no_hp && (
                              <div className="text-[10px] text-slate-500 tabular-nums">
                                HP: {c.no_hp}
                              </div>
                            )}
                          </div>

                          <div className="shrink-0 p-1 bg-white border border-slate-200 rounded-lg">
                            <CustomerQrImage
                              value={c.no_sambungan}
                              qrWidth={136}
                              className="w-[74px] h-[74px]"
                            />
                          </div>
                        </div>

                        {/* Bottom: 1D Barcode */}
                        <div className="pt-1.5 border-t border-dashed border-slate-300 flex flex-col items-center">
                          <CustomerBarcodeImage
                            value={c.no_sambungan}
                            height={36}
                            className="max-h-[46px] w-auto object-contain"
                          />
                        </div>
                      </div>
                    ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              /* Thermal 58mm Label Stack */
              <div className="flex flex-col items-center gap-4">
                {targetCustomers.map((c) => (
                  <div
                    key={c.id}
                    id={`barcode-card-${c.id}`}
                    className="barcode-a4-page barcode-export-page bg-white text-black w-[220px] p-3 border border-slate-300 rounded-lg shadow-lg text-center space-y-2"
                  >
                    <div className="border-b border-dashed border-black pb-1.5">
                      <div className="font-extrabold text-[11px] uppercase leading-tight">
                        {activeTenant.nama}
                      </div>
                      <div className="text-[9px] text-slate-700">{activeTenant.desa}</div>
                    </div>

                    <div className="space-y-0.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider">
                        ID PELANGGAN
                      </div>
                      <div className="text-sm font-extrabold">{c.nama}</div>
                      <div className="text-[10px] text-slate-700">{c.alamat}</div>
                      <div className="text-xs font-extrabold tabular-nums pt-0.5">
                        {c.no_sambungan}
                      </div>
                    </div>

                    <div className="flex justify-center py-1">
                      <CustomerQrImage
                        value={c.no_sambungan}
                        qrWidth={150}
                        className="w-28 h-28"
                      />
                    </div>

                    <div className="pt-1 border-t border-dashed border-black flex justify-center">
                      <CustomerBarcodeImage
                        value={c.no_sambungan}
                        height={34}
                        className="max-w-full h-auto"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. BILAH AKSI BAWAH (Fixed Bottom) */}
      <div
        className="no-print fixed bottom-0 left-0 right-0 z-30 bg-slate-900 border-t border-slate-800 shadow-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {feedback && (
          <div className="max-w-5xl mx-auto px-3 pt-2">
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{feedback}</span>
            </div>
          </div>
        )}

        <div className="max-w-5xl mx-auto flex items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={handlePrintIframe}
            disabled={isPrinting || targetCustomers.length === 0}
            className="flex-1 h-12 px-3 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95"
          >
            {isPrinting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
            ) : (
              <Printer className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{isPrinting ? 'Menyiapkan...' : 'Cetak Kartu'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf || targetCustomers.length === 0}
            className="flex-1 h-12 px-3 bg-transparent border border-slate-600 text-white hover:bg-slate-800 disabled:opacity-50 font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95"
          >
            {isExportingPdf ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
            ) : (
              <Download className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{isExportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
          </button>

          {scope === 'single' && selectedCustomer && (
            <button
              type="button"
              onClick={() =>
                handleShareJpg(
                  document.getElementById(`barcode-card-${selectedCustomer.id}`),
                  `Barcode_${selectedCustomer.no_sambungan}_${selectedCustomer.nama.replace(/\s+/g, '_')}`
                )
              }
              disabled={isSharingJpg}
              aria-label="Bagikan JPG"
              title="Bagikan JPG"
              className="w-12 h-12 shrink-0 bg-transparent border border-slate-600 text-white hover:bg-slate-800 disabled:opacity-50 rounded-xl flex items-center justify-center transition-all active:scale-95"
            >
              {isSharingJpg ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Share2 className="w-5 h-5" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
