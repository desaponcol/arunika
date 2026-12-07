import React, { useState, useEffect, useRef } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Share2,
  Search,
  Filter,
  Users,
  User,
  RotateCw,
  Building2,
  Calendar,
  Check,
  Download,
  AlertCircle,
  X,
  FileText,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { toBlob, toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Tagihan, Tenant, Pengaturan } from '../types';
import { api, DEFAULT_PENGATURAN } from '../services/api';
import {
  formatRupiah,
  formatAngka,
  formatPeriode
} from '../utils/formatters';

interface LaporanTagihanViewProps {
  periode: string;
  activeTenant: Tenant;
  pengaturan?: Pengaturan;
  onOpenCetakModal?: (tagihan: Tagihan) => void;
}

const BASE_A4_WIDTH = 850; // Lebar standar kanvas dokumen A4 Lanskap (px)

export const LaporanTagihanView: React.FC<LaporanTagihanViewProps> = ({
  periode,
  activeTenant,
  pengaturan
}) => {
  const safePengaturan = pengaturan || activeTenant.pengaturan || DEFAULT_PENGATURAN;
  const [bills, setBills] = useState<Tagihan[]>([]);
  const [loading, setLoading] = useState(false);
  const [scope, setScope] = useState<'all' | 'single'>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Lunas' | 'Dicicil' | 'Belum Bayar'>('Semua');
  const [isSharing, setIsSharing] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Mode Tampilan di Layar HP: 'fit' (Pas Layar tanpa scroll horizontal) vs 'original' (100% Asli)
  const [viewMode, setViewMode] = useState<'fit' | 'original'>('fit');
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [sheetHeight, setSheetHeight] = useState<number>(0);

  // Modal Pratinjau Cetak Kertas A4
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printOrientation, setPrintOrientation] = useState<'landscape' | 'portrait'>('landscape');

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const printAreaRef = useRef<HTMLDivElement>(null);
  const modalPrintAreaRef = useRef<HTMLDivElement>(null);

  // Deteksi Lebar Layar & Tinggi Dokumen Secara Responsif
  useEffect(() => {
    const updateDimensions = () => {
      if (previewContainerRef.current) {
        setContainerWidth(previewContainerRef.current.clientWidth);
      }
      if (sheetRef.current) {
        setSheetHeight(sheetRef.current.offsetHeight);
      }
    };

    updateDimensions();
    const timer = setTimeout(updateDimensions, 150);
    window.addEventListener('resize', updateDimensions);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateDimensions);
    };
  }, [bills, scope, selectedCustomerId, search, statusFilter]);

  // Hitung faktor skala otomatis agar pas 100% layar HP tanpa horizontal scroll
  const scale =
    containerWidth > 0 && containerWidth < BASE_A4_WIDTH
      ? Math.min(1, Math.max(0.3, (containerWidth - 12) / BASE_A4_WIDTH))
      : 1;

  useEffect(() => {
    loadBills();
  }, [periode, activeTenant.id]);

  const loadBills = async () => {
    setLoading(true);
    try {
      const data = await api.listTagihan(periode);
      setBills(data);
      if (data.length > 0 && !selectedCustomerId) {
        setSelectedCustomerId(data[0].pelanggan_id || data[0].id);
      }
    } catch (err) {
      console.error('Gagal memuat tagihan laporan:', err);
    } finally {
      setLoading(false);
    }
  };

  // Eksekusi Cetak Kertas A4 dengan Font Arial 10pt (Single-line per SR, Tanpa Bold)
  const executePrint = () => {
    const targetElement = modalPrintAreaRef.current || sheetRef.current;
    if (!targetElement) {
      window.print();
      return;
    }

    try {
      const iframe = document.createElement('iframe');
      iframe.setAttribute(
        'style',
        'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;'
      );
      iframe.id = 'pamsimas-print-iframe';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow?.document;
      if (iframeDoc) {
        iframeDoc.open();
        iframeDoc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>Laporan_Tagihan_${activeTenant.nama.replace(/\s+/g, '_')}_${periode}</title>
              <style>
                @page {
                  size: A4 ${printOrientation};
                  margin: 10mm 8mm;
                }
                * {
                  box-sizing: border-box;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                body {
                  margin: 0;
                  padding: 0;
                  color: #000000;
                  background: #ffffff;
                  font-family: Arial, Helvetica, sans-serif !important;
                  font-size: 10pt !important;
                  font-weight: normal !important;
                  line-height: 1.3 !important;
                }
                .pamsimas-a4-table {
                  width: 100%;
                  border-collapse: collapse;
                  font-family: Arial, Helvetica, sans-serif !important;
                  font-size: 10pt !important;
                  font-weight: normal !important;
                  margin-top: 8px;
                  margin-bottom: 8px;
                }
                .pamsimas-a4-table th,
                .pamsimas-a4-table td {
                  border: 1px solid #000000 !important;
                  padding: 4px 6px !important;
                  font-family: Arial, Helvetica, sans-serif !important;
                  font-size: 10pt !important;
                  font-weight: normal !important;
                  white-space: nowrap !important;
                  line-height: 1.25 !important;
                }
                .pamsimas-a4-table th {
                  background-color: #f2f2f2 !important;
                  text-align: center;
                  font-weight: normal !important;
                }
                .pamsimas-a4-table strong,
                .pamsimas-a4-table b,
                .pamsimas-a4-table .font-bold,
                .pamsimas-a4-table .font-extrabold,
                .pamsimas-a4-table .font-black {
                  font-weight: normal !important;
                }
                .text-center { text-align: center !important; }
                .text-right { text-align: right !important; }
                .text-left { text-align: left !important; }
                .no-print { display: none !important; }
              </style>
            </head>
            <body>
              ${targetElement.innerHTML}
            </body>
          </html>
        `);
        iframeDoc.close();

        // Hapus elemen berlabel no-print jika ada
        const noPrintElements = iframeDoc.querySelectorAll('.no-print');
        noPrintElements.forEach((el) => el.remove());

        iframe.contentWindow?.focus();
        setTimeout(() => {
          try {
            iframe.contentWindow?.print();
          } catch (e) {
            console.warn('Iframe print error, falling back to window.print():', e);
            window.print();
          } finally {
            setTimeout(() => {
              if (document.body.contains(iframe)) {
                document.body.removeChild(iframe);
              }
            }, 3000);
          }
        }, 300);
      } else {
        window.print();
      }
    } catch (err) {
      console.error('Print execution error:', err);
      window.print();
    }
  };

  // BAGIKAN / UNDUH FILE PDF RESMI (A4 LANSKAP)
  const handleSharePdf = async () => {
    const targetElement = modalPrintAreaRef.current || sheetRef.current;
    if (!targetElement) return;

    setIsGeneratingPdf(true);
    setToastMessage(null);

    try {
      // Capture dokumen kanvas A4 pada resolusi tinggi 2.5x
      const imgData = await toJpeg(targetElement, {
        quality: 0.98,
        backgroundColor: '#ffffff',
        pixelRatio: 2.5,
        skipFonts: true,
        style: {
          transform: 'none',
          position: 'static',
          margin: '0',
          boxShadow: 'none',
          borderRadius: '0'
        }
      });

      // Buat dokumen PDF ukuran A4 Lanskap
      const pdf = new jsPDF({
        orientation: printOrientation === 'portrait' ? 'portrait' : 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth(); // 297mm (Lanskap) atau 210mm (Potret)
      const pageHeight = pdf.internal.pageSize.getHeight(); // 210mm (Lanskap) atau 297mm (Potret)
      const margin = 8; // Margin aman cetak 8mm
      const printWidth = pageWidth - margin * 2;

      const imgProps = pdf.getImageProperties(imgData);
      const printHeight = (imgProps.height * printWidth) / imgProps.width;

      pdf.addImage(
        imgData,
        'JPEG',
        margin,
        margin,
        printWidth,
        Math.min(printHeight, pageHeight - margin * 2)
      );

      const fileName = `Laporan_Tagihan_${activeTenant.nama.replace(/\s+/g, '_')}_${periode}.pdf`;
      const pdfBlob = pdf.output('blob');
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

      // Jika peramban / HP mendukung Web Share API untuk file PDF (seperti WhatsApp, Telegram, Gmail)
      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: `Laporan Tagihan Air - ${activeTenant.nama}`,
          text: `Dokumen Rekapitulasi Tagihan Air PAMSIMAS ${activeTenant.nama} Periode ${formatPeriode(periode)}`
        });
        setToastMessage('Dokumen PDF berhasil dibagikan!');
        setTimeout(() => setToastMessage(null), 3500);
      } else {
        // Fallback: Unduh file PDF secara otomatis
        pdf.save(fileName);
        setToastMessage('File PDF laporan berhasil diunduh ke HP/Komputer Anda!');
        setTimeout(() => setToastMessage(null), 3500);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error generating PDF:', err);
        alert('Gagal membuat dokumen PDF: ' + (err.message || 'Terjadi kesalahan'));
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Unduh / Bagikan Gambar JPG
  const handleShareJpg = async () => {
    const targetElement = modalPrintAreaRef.current || sheetRef.current;
    if (!targetElement) return;
    setIsSharing(true);
    setToastMessage(null);

    try {
      const blob = await toBlob(targetElement, {
        quality: 0.95,
        backgroundColor: '#ffffff',
        pixelRatio: 2.2,
        cacheBust: true,
        skipFonts: true,
        style: {
          transform: 'none',
          position: 'static',
          boxShadow: 'none',
          margin: '0',
          borderRadius: '0'
        }
      });

      if (!blob) throw new Error('Gagal merender gambar tabel laporan.');

      const fileName = `Laporan_Tagihan_${activeTenant.nama.replace(/\s+/g, '_')}_${periode}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Laporan Tagihan Air - ${activeTenant.nama}`,
          text: `Laporan Tagihan Air PAMSIMAS ${activeTenant.nama} Periode ${formatPeriode(periode)}`
        });
        setToastMessage('Laporan gambar berhasil dibagikan!');
        setTimeout(() => setToastMessage(null), 3000);
      } else {
        const dataUrl = await toJpeg(targetElement, {
          quality: 0.95,
          backgroundColor: '#ffffff',
          pixelRatio: 2.2,
          cacheBust: true,
          skipFonts: true,
          style: {
            transform: 'none',
            position: 'static',
            boxShadow: 'none',
            margin: '0',
            borderRadius: '0'
          }
        });
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setToastMessage('Gambar JPG laporan berhasil diunduh!');
        setTimeout(() => setToastMessage(null), 3500);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error sharing report:', err);
        alert('Gagal membuat gambar laporan: ' + (err.message || 'Terjadi kesalahan'));
      }
    } finally {
      setIsSharing(false);
    }
  };

  // Filter Data Pelanggan
  const filteredBills = bills.filter((b) => {
    if (scope === 'single') {
      return (b.pelanggan_id || b.id) === selectedCustomerId;
    }
    const matchStatus = statusFilter === 'Semua' || b.status === statusFilter;
    const matchSearch =
      b.nama.toLowerCase().includes(search.toLowerCase()) ||
      b.no_sambungan.toLowerCase().includes(search.toLowerCase()) ||
      (b.alamat && b.alamat.toLowerCase().includes(search.toLowerCase()));
    return matchStatus && matchSearch;
  });

  const selectedSingleBill = bills.find((b) => (b.pelanggan_id || b.id) === selectedCustomerId);

  // Perhitungan Akumulasi / Statistik
  const totalPemakaian = filteredBills.reduce((acc, curr) => acc + curr.pemakaian, 0);
  const totalBiayaAir = filteredBills.reduce(
    (acc, curr) => acc + (curr.biaya_g1 + curr.biaya_g2 + curr.biaya_g3),
    0
  );
  const totalAbonemen = filteredBills.reduce((acc, curr) => acc + curr.abonemen, 0);
  const totalDenda = filteredBills.reduce((acc, curr) => acc + curr.denda, 0);
  const totalTagihan = filteredBills.reduce((acc, curr) => acc + curr.total, 0);
  const totalTerbayar = filteredBills.reduce((acc, curr) => {
    const terbayar = typeof curr.terbayar === 'number' ? curr.terbayar : (curr.status === 'Lunas' ? curr.total : 0);
    return acc + terbayar;
  }, 0);
  const totalTunggakan = filteredBills.reduce((acc, curr) => {
    const sisa = typeof curr.sisa === 'number' ? curr.sisa : (curr.status === 'Lunas' ? 0 : curr.total);
    return acc + sisa;
  }, 0);
  const lunasCount = filteredBills.filter((b) => b.status === 'Lunas').length;
  const dicicilCount = filteredBills.filter((b) => b.status === 'Dicicil').length;

  const todayStr = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  // Render Dokumen Tabel A4 Bersih (Font Arial 10pt, 1 Baris per SR, Tanpa Huruf Bold, Tanpa Kolom Aksi)
  const renderDocumentContent = () => {
    return (
      <div style={{ fontFamily: 'Arial, Helvetica, sans-serif', color: '#000000', fontSize: '10pt', fontWeight: 'normal' }}>
        {/* KOP RESMI SURAT LAPORAN PAMSIMAS */}
        <div className="border-b-2 border-black pb-3 mb-3 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 max-w-[560px]">
            <div className="w-12 h-12 border border-black p-1 flex items-center justify-center shrink-0">
              <img
                src="https://res.cloudinary.com/maswardi/image/upload/v1790783333/Screenshot_2026-09-30_224730_ftzont.png"
                alt="Logo PAMSIMAS"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div style={{ fontSize: '13pt', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                {activeTenant.nama}
              </div>
              <div style={{ fontSize: '9pt', lineHeight: 1.2, marginTop: '2px' }}>
                PENGELOLA SARANA PENYEDIAAN AIR MINUM DAN SANITASI (KP-SPAMS)
              </div>
              <div style={{ fontSize: '8.5pt', color: '#333333', lineHeight: 1.2, marginTop: '1px' }}>
                {activeTenant.desa}, {activeTenant.kecamatan || 'Kecamatan'} • Kontak/WA: {activeTenant.no_kontak || '-'}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              style={{
                border: '1px solid #000000',
                padding: '2px 8px',
                fontSize: '9.5pt',
                textTransform: 'uppercase',
                marginBottom: '2px',
                display: 'inline-block'
              }}
            >
              {scope === 'all' ? 'BUKU TABEL TAGIHAN AIR' : 'LEMBAR TAGIHAN INDIVIDU'}
            </div>
            <div style={{ fontSize: '9.5pt' }}>
              Periode: {formatPeriode(periode)}
            </div>
            <div style={{ fontSize: '8.5pt', color: '#444444' }}>
              Dicetak: {todayStr}
            </div>
          </div>
        </div>

        {/* TAMPILAN JIKA SCOPE === 'SINGLE' (INDIVIDU SR) */}
        {scope === 'single' && selectedSingleBill && (
          <div className="mb-4 p-3 border border-black space-y-2 text-[10pt]">
            <div className="grid grid-cols-2 gap-4 pb-2 border-b border-dashed border-black">
              <div>
                <div>Nama Pelanggan : {selectedSingleBill.nama}</div>
                <div>Alamat / Dusun  : {selectedSingleBill.alamat}</div>
                {selectedSingleBill.no_hp && <div>No. Telepon/WA   : {selectedSingleBill.no_hp}</div>}
              </div>
              <div className="text-right">
                <div>No. Sambungan (SR) : {selectedSingleBill.no_sambungan}</div>
                <div>Status Pembayaran  : {selectedSingleBill.status}</div>
                {selectedSingleBill.tgl_bayar && <div>Tgl Bayar : {selectedSingleBill.tgl_bayar}</div>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center py-1 border border-black">
              <div>Stand Lalu: {formatAngka(selectedSingleBill.meter_lalu)} m³</div>
              <div>Stand Kini: {formatAngka(selectedSingleBill.meter_kini)} m³</div>
              <div>Pemakaian: {selectedSingleBill.pemakaian} m³</div>
            </div>

            <div className="space-y-1 pt-1 text-[9.5pt]">
              <div className="flex justify-between">
                <span>Grade 1 (1–{safePengaturan.batas_g1} m³): {selectedSingleBill.m3_g1} m³ × {formatRupiah(safePengaturan.tarif_g1)}</span>
                <span>{formatRupiah(selectedSingleBill.biaya_g1)}</span>
              </div>
              {selectedSingleBill.m3_g2 > 0 && (
                <div className="flex justify-between">
                  <span>Grade 2 ({safePengaturan.batas_g1 + 1}–{safePengaturan.batas_g2} m³): {selectedSingleBill.m3_g2} m³ × {formatRupiah(safePengaturan.tarif_g2)}</span>
                  <span>{formatRupiah(selectedSingleBill.biaya_g2)}</span>
                </div>
              )}
              {selectedSingleBill.m3_g3 > 0 && (
                <div className="flex justify-between">
                  <span>Grade 3 (≥{safePengaturan.batas_g2 + 1} m³): {selectedSingleBill.m3_g3} m³ × {formatRupiah(safePengaturan.tarif_g3)}</span>
                  <span>{formatRupiah(selectedSingleBill.biaya_g3)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Abonemen (Beban Tetap)</span>
                <span>{formatRupiah(selectedSingleBill.abonemen)}</span>
              </div>
              {selectedSingleBill.denda > 0 && (
                <div className="flex justify-between">
                  <span>Denda Keterlambatan</span>
                  <span>{formatRupiah(selectedSingleBill.denda)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 border-t border-black text-[10.5pt]">
                <span>TOTAL RETRIBUSI AIR:</span>
                <span>{formatRupiah(selectedSingleBill.total)}</span>
              </div>
            </div>
          </div>
        )}

        {/* TABEL A4 STANDAR: FONT ARIAL 10PT, SETIAP SR 1 BARIS, TANPA BOLD, TANPA KOLOM AKSI */}
        <div className="w-full">
          <table className="pamsimas-a4-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '26px' }}>No</th>
                <th style={{ width: '80px' }}>No. SR</th>
                <th style={{ textAlign: 'left', width: '135px' }}>Nama Pelanggan</th>
                <th style={{ textAlign: 'left', width: '95px' }}>Alamat</th>
                <th style={{ textAlign: 'right', width: '48px' }}>Lalu</th>
                <th style={{ textAlign: 'right', width: '48px' }}>Kini</th>
                <th style={{ textAlign: 'right', width: '48px' }}>Pakai</th>
                <th style={{ textAlign: 'right', width: '82px' }}>Biaya Air</th>
                <th style={{ textAlign: 'right', width: '70px' }}>Abonemen</th>
                <th style={{ textAlign: 'right', width: '52px' }}>Denda</th>
                <th style={{ textAlign: 'right', width: '88px' }}>Total Tagihan</th>
                <th style={{ width: '55px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.length === 0 ? (
                <tr>
                  <td colSpan={12} style={{ textAlign: 'center', padding: '12px', color: '#666' }}>
                    Tidak ada data tagihan yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredBills.map((b, idx) => (
                  <tr key={b.id}>
                    <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                    <td style={{ textAlign: 'center' }}>{b.no_sambungan}</td>
                    <td style={{ textAlign: 'left' }}>{b.nama}</td>
                    <td style={{ textAlign: 'left' }}>{b.alamat || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{formatAngka(b.meter_lalu)}</td>
                    <td style={{ textAlign: 'right' }}>{formatAngka(b.meter_kini)}</td>
                    <td style={{ textAlign: 'right' }}>{b.pemakaian}</td>
                    <td style={{ textAlign: 'right' }}>{formatRupiah(b.biaya_g1 + b.biaya_g2 + b.biaya_g3)}</td>
                    <td style={{ textAlign: 'right' }}>{formatRupiah(b.abonemen)}</td>
                    <td style={{ textAlign: 'right' }}>{b.denda > 0 ? formatRupiah(b.denda) : '-'}</td>
                    <td style={{ textAlign: 'right' }}>{formatRupiah(b.total)}</td>
                    <td style={{ textAlign: 'center' }}>
                      {b.status === 'Lunas' ? 'Lunas' : b.status === 'Dicicil' ? 'Cicil' : 'Belum'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {/* TOTAL REKAPITULASI (TANPA BOLD, ARIAL 10PT) */}
            <tfoot>
              <tr>
                <td colSpan={4} style={{ textAlign: 'right', paddingRight: '8px' }}>
                  TOTAL REKAPITULASI ({filteredBills.length} SR):
                </td>
                <td colSpan={2} style={{ textAlign: 'center' }}>-</td>
                <td style={{ textAlign: 'right' }}>{formatAngka(totalPemakaian)} m³</td>
                <td style={{ textAlign: 'right' }}>{formatRupiah(totalBiayaAir)}</td>
                <td style={{ textAlign: 'right' }}>{formatRupiah(totalAbonemen)}</td>
                <td style={{ textAlign: 'right' }}>{totalDenda > 0 ? formatRupiah(totalDenda) : '-'}</td>
                <td style={{ textAlign: 'right' }}>{formatRupiah(totalTagihan)}</td>
                <td style={{ textAlign: 'center' }}>
                  {lunasCount} Lunas{dicicilCount > 0 ? ` • ${dicicilCount} Cicil` : ''}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* KOLOM PENGESAHAN TANDA TANGAN (KERTAS A4 RESMI, FONT ARIAL 10PT, TANPA BOLD) */}
        <div className="mt-8 pt-4 border-t border-black grid grid-cols-2 gap-8 text-center" style={{ fontSize: '10pt' }}>
          <div>
            <div>Mengetahui / Menyetujui,</div>
            <div>Ketua Pengelola PAMSIMAS</div>
            <div className="h-16 flex items-end justify-center">
              <div className="border-b border-black w-48 pb-0.5 uppercase">
                {safePengaturan.nama_ketua || safePengaturan.nama_pengelola || 'Ketua PAMSIMAS'}
              </div>
            </div>
          </div>

          <div>
            <div>
              {activeTenant.desa || 'Desa'}, {todayStr}
            </div>
            <div>Bendahara / Petugas Penagih</div>
            <div className="h-16 flex items-end justify-center">
              <div className="border-b border-black w-48 pb-0.5 uppercase">
                {safePengaturan.nama_bendahara || 'Bendahara PAMSIMAS'}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pb-16 max-w-7xl mx-auto px-3 sm:px-6 py-4">
      {/* Top Header Toolbar (Hidden saat print) */}
      <div className="no-print mb-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 text-xs font-bold uppercase tracking-wider">
              <FileSpreadsheet className="w-4 h-4" />
              Laporan Buku Rekening Tagihan Air
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              Tabel Tagihan Periode {formatPeriode(periode)}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Format A4 Lanskap • Huruf Arial 10 pt • 1 Baris per SR • Pas di Layar HP tanpa scroll
            </p>
          </div>

          {/* Action Buttons: Share PDF, Cetak A4, Unduh JPG, Refresh */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            {/* Tombol Utama: SHARE / UNDUH PDF */}
            <button
              onClick={handleSharePdf}
              disabled={isGeneratingPdf || loading || filteredBills.length === 0}
              className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-rose-600/30 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Bagikan atau Unduh Dokumen sebagai File PDF Resmi"
            >
              {isGeneratingPdf ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>{isGeneratingPdf ? 'Membuat PDF...' : 'Share PDF'}</span>
            </button>

            {/* Tombol Cetak Tabel */}
            <button
              onClick={() => setIsPrintModalOpen(true)}
              disabled={loading || filteredBills.length === 0}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Pratinjau & Cetak Dokumen ke Kertas A4"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak A4</span>
            </button>

            {/* Tombol Unduh JPG */}
            <button
              onClick={handleShareJpg}
              disabled={isSharing || loading || filteredBills.length === 0}
              className="px-3.5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Unduh Gambar JPG"
            >
              {isSharing ? (
                <div className="w-3.5 h-3.5 border-2 border-slate-700 dark:border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>JPG</span>
            </button>

            <button
              onClick={loadBills}
              disabled={loading}
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Refresh Data"
            >
              <RotateCw className={`w-4 h-4 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Toast Feedback */}
        {toastMessage && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Filter & Scope Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
          {/* Scope Selector: Seluruh Pelanggan vs Individu SR */}
          <div className="md:col-span-4 flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                scope === 'all'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Seluruh Pelanggan</span>
            </button>
            <button
              type="button"
              onClick={() => setScope('single')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                scope === 'single'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Individu SR</span>
            </button>
          </div>

          {/* Conditional Control: Jika Seluruh Pelanggan -> Cari & Filter Status. Jika Individu -> Dropdown SR */}
          {scope === 'all' ? (
            <>
              {/* Search Bar */}
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama warga, No. SR (cth: 001), atau alamat..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Status Filter */}
              <div className="md:col-span-3 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <Filter className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                <span className="text-[11px] font-semibold text-slate-500">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="bg-transparent border-none outline-none cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200 w-full"
                >
                  <option value="Semua" className="dark:bg-slate-800">Semua Tagihan</option>
                  <option value="Lunas" className="dark:bg-slate-800">Lunas Saja</option>
                  <option value="Dicicil" className="dark:bg-slate-800">Dicicil Saja</option>
                  <option value="Belum Bayar" className="dark:bg-slate-800">Belum Bayar (Tunggakan)</option>
                </select>
              </div>
            </>
          ) : (
            /* Dropdown Pemilihan Warga untuk Individu SR */
            <div className="md:col-span-8 flex items-center gap-2 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <User className="w-4 h-4 text-cyan-600 shrink-0" />
              <span className="text-xs font-semibold text-slate-500 shrink-0">Pilih SR:</span>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="bg-transparent border-none outline-none cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200 w-full"
              >
                {bills.map((b) => (
                  <option key={b.id} value={b.pelanggan_id || b.id} className="dark:bg-slate-800">
                    {b.no_sambungan} - {b.nama} ({formatRupiah(b.total)} • {b.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Ringkasan Statistik Singkat */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 block">Total Data SR</span>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {filteredBills.length} <span className="text-xs font-normal text-slate-400">SR</span>
            </div>
            <span className="text-[10px] text-slate-400">
              {lunasCount} Lunas • {dicicilCount} Cicil • {filteredBills.length - lunasCount - dicicilCount} Belum
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 block">Total Pemakaian Air</span>
            <div className="text-lg sm:text-xl font-extrabold text-cyan-700 dark:text-cyan-400 tabular-nums">
              {formatAngka(totalPemakaian)} <span className="text-xs font-normal">m³</span>
            </div>
            <span className="text-[10px] text-slate-400">Kubikasi terpakai</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 block">Total Nilai Tagihan</span>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {formatRupiah(totalTagihan)}
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
              Terbayar: {formatRupiah(totalTerbayar)}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 block">Sisa Tunggakan</span>
            <div className="text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
              {formatRupiah(totalTunggakan)}
            </div>
            <span className="text-[10px] text-slate-400">
              Kolektibilitas: {totalTagihan > 0 ? Math.round((totalTerbayar / totalTagihan) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      {/* TOOLBAR KONTROL TAMPILAN HP: PAS LAYAR (FIT) VS ASLI (100%) */}
      <div className="no-print mb-2 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">Pratinjau Kertas A4:</span>
          {scale < 1 && (
            <span className="px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 font-mono text-[10px]">
              Skala {Math.round(scale * 100)}% (Pas di HP)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px]">
          <button
            type="button"
            onClick={() => setViewMode('fit')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1 ${
              viewMode === 'fit'
                ? 'bg-cyan-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
            title="Tampilkan seluruh tabel pas di lebar layar HP tanpa scroll horizontal"
          >
            <Minimize2 className="w-3 h-3" />
            <span>Pas Layar (Fit)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('original')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1 ${
              viewMode === 'original'
                ? 'bg-cyan-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
            title="Tampilkan ukuran asli 100% dengan scroll horizontal"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Ukuran Asli (100%)</span>
          </button>
        </div>
      </div>

      {/* DOKUMEN LAPORAN DI LAYAR UTAMA (AUTO-FIT PADA LAYAR HP TANPA PERLU SCROLL HORIZONTAL) */}
      <div
        ref={previewContainerRef}
        className="w-full overflow-hidden flex flex-col items-center justify-start py-1"
        style={{
          height:
            viewMode === 'fit' && scale < 1 && sheetHeight > 0
              ? `${Math.round(sheetHeight * scale) + 8}px`
              : 'auto',
          position: 'relative'
        }}
      >
        <div
          style={{
            width: `${BASE_A4_WIDTH}px`,
            position: viewMode === 'fit' && scale < 1 ? 'absolute' : 'relative',
            left: viewMode === 'fit' && scale < 1 ? '50%' : 'auto',
            transform: viewMode === 'fit' && scale < 1 ? `translateX(-50%) scale(${scale})` : 'none',
            transformOrigin: 'top center',
            transition: 'transform 0.15s ease-out'
          }}
        >
          <div
            ref={sheetRef}
            className="bg-white text-black p-5 sm:p-7 rounded-2xl border border-slate-300 shadow-md print:border-none print:shadow-none print:p-0 print:m-0"
            style={{ width: `${BASE_A4_WIDTH}px` }}
          >
            {renderDocumentContent()}
          </div>
        </div>
      </div>

      {/* MODAL PRATINJAU CETAK KERTAS A4 LENGKAP DENGAN SHARE PDF */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/85 backdrop-blur-md flex flex-col">
          {/* Top Control Bar (Hidden when printing via .no-print) */}
          <div className="no-print sticky top-0 z-20 bg-slate-900 border-b border-slate-800 text-white p-3 sm:px-6 shadow-xl shrink-0">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-cyan-400 shrink-0" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base">Pratinjau Cetak Kertas A4 (Arial 10pt)</h3>
                  <p className="text-xs text-slate-400">
                    {activeTenant.nama} • Periode {formatPeriode(periode)} ({filteredBills.length} Pelanggan)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Orientation Selector */}
                <div className="bg-slate-800 rounded-xl p-1 flex border border-slate-700 text-xs">
                  <button
                    type="button"
                    onClick={() => setPrintOrientation('landscape')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                      printOrientation === 'landscape' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    A4 Lanskap (Lebar)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintOrientation('portrait')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                      printOrientation === 'portrait' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    A4 Potret
                  </button>
                </div>

                {/* Tombol SHARE PDF di Modal */}
                <button
                  type="button"
                  onClick={handleSharePdf}
                  disabled={isGeneratingPdf}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-rose-600/30 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                  title="Bagikan atau Unduh Dokumen sebagai PDF"
                >
                  {isGeneratingPdf ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>{isGeneratingPdf ? 'Membuat PDF...' : 'Share PDF'}</span>
                </button>

                {/* Print Now Button */}
                <button
                  type="button"
                  onClick={executePrint}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all active:scale-95 cursor-pointer"
                  title="Cetak Sekarang ke Printer atau Simpan PDF"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak A4</span>
                </button>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Tutup Pratinjau"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Paper View Container */}
          <div className="flex-1 p-3 sm:p-8 flex justify-center items-start overflow-x-auto">
            <div
              ref={modalPrintAreaRef}
              className="bg-white text-black border border-slate-400 p-6 sm:p-8 shadow-2xl rounded-lg print:border-none print:shadow-none print:p-0 my-auto"
              style={{ width: `${BASE_A4_WIDTH}px`, minWidth: `${BASE_A4_WIDTH}px` }}
            >
              {renderDocumentContent()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
