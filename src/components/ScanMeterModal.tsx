import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  QrCode,
  Camera,
  RotateCcw,
  Save,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Search,
  Image as ImageIcon,
  MessageSquare,
  Smartphone,
  FileText,
  ArrowLeft,
  RefreshCw,
  Flashlight,
  ZoomIn
} from 'lucide-react';
import jsQR from 'jsqr';
import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  GlobalHistogramBinarizer,
  HTMLCanvasElementLuminanceSource,
  HybridBinarizer,
  MultiFormatReader
} from '@zxing/library';
import { FormMeterItem, Pengaturan, Tagihan, Tenant } from '../types';
import { api, DEFAULT_PENGATURAN, STORAGE_KEYS } from '../services/api';
import { formatAngka, formatPeriode, formatRupiah } from '../utils/formatters';

interface ScanMeterModalProps {
  isOpen: boolean;
  onClose: () => void;
  periode: string;
  pengaturan: Pengaturan;
  activeTenant: Tenant;
  items: FormMeterItem[];
  onSaved: () => void;
  onOpenCetak?: (tagihan: Tagihan, format?: 'A5' | '58mm') => void;
}

type ModalStep = 'scan' | 'input' | 'done';

const SUPPORTED_ZXING_FORMATS = [
  BarcodeFormat.QR_CODE,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR
];

const NATIVE_DETECTOR_FORMATS = [
  'qr_code',
  'code_128',
  'code_39',
  'ean_13',
  'ean_8',
  'itf',
  'codabar'
];

const createZxingReader = () => {
  const hints = new Map<DecodeHintType, any>();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_ZXING_FORMATS);
  hints.set(DecodeHintType.TRY_HARDER, true);
  const reader = new MultiFormatReader();
  reader.setHints(hints);
  return reader;
};

export const ScanMeterModal: React.FC<ScanMeterModalProps> = ({
  isOpen,
  onClose,
  periode,
  pengaturan,
  activeTenant,
  items,
  onSaved,
  onOpenCetak
}) => {
  const safePengaturan = pengaturan || DEFAULT_PENGATURAN;

  const [step, setStep] = useState<ModalStep>('scan');
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraStatus, setCameraStatus] = useState<'starting' | 'active' | 'error'>('starting');
  const [cameraError, setCameraError] = useState<string>('');
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [zoomSupported, setZoomSupported] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [manualCode, setManualCode] = useState<string>('');
  const [scanError, setScanError] = useState<string>('');

  // Matched customer & meter input state
  const [selectedItem, setSelectedItem] = useState<FormMeterItem | null>(null);
  const [meterKini, setMeterKini] = useState<string>('');
  const [meterReset, setMeterReset] = useState<boolean>(false);
  const [kondisiMeter, setKondisiMeter] = useState<'Normal' | 'Buram / Rusak' | 'Rumah Kosong' | 'Pipa Bocor'>('Normal');
  const [saving, setSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  // Saved result
  const [savedTagihan, setSavedTagihan] = useState<Tagihan | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const zxingReaderRef = useRef<MultiFormatReader | null>(null);
  const nativeDetectorRef = useRef<any>(null);
  const zoomRangeRef = useRef<{ min: number; max: number }>({ min: 1, max: 1 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const meterInputRef = useRef<HTMLInputElement | null>(null);
  const scanLockRef = useRef<boolean>(false);
  const itemsRef = useRef<FormMeterItem[]>(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const stopScanner = () => {
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop error
        }
      });
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {
        // Ignore video cleanup error
      }
    }
    setTorchSupported(false);
    setTorchOn(false);
    setZoomSupported(false);
    setZoomLevel(1);
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (!track || !torchSupported) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next } as any] });
      setTorchOn(next);
    } catch {
      // Ignore torch errors on unsupported hardware
    }
  };

  const cycleZoom = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (!track || !zoomSupported) return;
    const { min, max } = zoomRangeRef.current;
    const candidates = [1, 1.5, 2].filter((v) => v >= min && v <= max);
    if (candidates.length < 2) {
      candidates.length = 0;
      candidates.push(min, Math.min(max, Math.max(min + 0.5, 2)));
    }
    const currentIdx = candidates.findIndex((v) => Math.abs(v - zoomLevel) < 0.15);
    const nextZoom = candidates[(currentIdx + 1) % candidates.length] ?? 1;
    try {
      await track.applyConstraints({ advanced: [{ zoom: nextZoom } as any] });
      setZoomLevel(nextZoom);
    } catch {
      // Ignore zoom errors on unsupported hardware
    }
  };

  const getZxingReader = () => {
    if (!zxingReaderRef.current) {
      zxingReaderRef.current = createZxingReader();
    }
    return zxingReaderRef.current;
  };

  const getNativeDetector = async () => {
    if (nativeDetectorRef.current !== null) {
      return nativeDetectorRef.current || null;
    }
    const DetectorCtor = (window as any).BarcodeDetector;
    if (!DetectorCtor) {
      nativeDetectorRef.current = false;
      return null;
    }
    try {
      let formats = NATIVE_DETECTOR_FORMATS;
      if (typeof DetectorCtor.getSupportedFormats === 'function') {
        const supported: string[] = await DetectorCtor.getSupportedFormats();
        const filtered = NATIVE_DETECTOR_FORMATS.filter((f) => supported.includes(f));
        if (filtered.length > 0) formats = filtered;
      }
      nativeDetectorRef.current = new DetectorCtor({ formats });
      return nativeDetectorRef.current;
    } catch {
      nativeDetectorRef.current = false;
      return null;
    }
  };

  const decodeCanvasWithEngines = (
    canvas: HTMLCanvasElement,
    options?: { useGlobalHistogram?: boolean; tryHarderRotate?: boolean }
  ): string | null => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    // 1. jsQR: sangat cepat & tahan bayangan/miring untuk QR Code
    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const qrResult = jsQR(imgData.data, canvas.width, canvas.height, {
        inversionAttempts: 'attemptBoth'
      });
      if (qrResult?.data) {
        return qrResult.data;
      }
    } catch {
      // Lanjut ke ZXing
    }

    // 2. ZXing MultiFormatReader dengan TRY_HARDER: mendukung Code 128 + QR
    const reader = getZxingReader();
    const tryZxing = (targetCanvas: HTMLCanvasElement, useGlobal: boolean): string | null => {
      try {
        const source = new HTMLCanvasElementLuminanceSource(targetCanvas);
        const binarizer = useGlobal
          ? new GlobalHistogramBinarizer(source)
          : new HybridBinarizer(source);
        const bitmap = new BinaryBitmap(binarizer);
        const result = reader.decodeWithState(bitmap);
        reader.reset();
        return result?.getText() || null;
      } catch {
        reader.reset();
        return null;
      }
    };

    const primary = tryZxing(canvas, Boolean(options?.useGlobalHistogram));
    if (primary) return primary;

    if (options?.tryHarderRotate) {
      const altBinarizer = tryZxing(canvas, !options?.useGlobalHistogram);
      if (altBinarizer) return altBinarizer;
    }

    return null;
  };

  useEffect(() => {
    if (!isOpen || step !== 'scan') {
      stopScanner();
      return;
    }

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let frameTick = 0;

    scanLockRef.current = false;
    setCameraStatus('starting');
    setCameraError('');
    setTorchSupported(false);
    setTorchOn(false);
    setZoomSupported(false);
    setZoomLevel(1);

    const startCameraAndScan = async () => {
      if (cancelled) return;
      stopScanner();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus('error');
        setCameraError('Browser tidak mendukung akses kamera langsung. Gunakan Foto Barcode atau ketik No. SR di bawah.');
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: { ideal: cameraFacing },
              width: { ideal: 1920 },
              height: { ideal: 1080 }
            }
          });
        } catch (firstErr: any) {
          const msg = String(firstErr?.name || firstErr?.message || '').toLowerCase();
          if (msg.includes('permission') || msg.includes('notallowed') || msg.includes('notfound')) {
            throw firstErr;
          }
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: cameraFacing }
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) {
          stopScanner();
          return;
        }

        video.srcObject = stream;
        await video.play();

        if (cancelled) {
          stopScanner();
          return;
        }

        setCameraStatus('active');

        const track = stream.getVideoTracks()?.[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities() as any;

          if (Array.isArray(caps?.focusMode) && caps.focusMode.includes('continuous')) {
            try {
              await track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as any] });
            } catch {
              // Ignore unsupported continuous focus
            }
          }

          if (caps?.torch) {
            setTorchSupported(true);
          }

          if (caps?.zoom && typeof caps.zoom.max === 'number' && caps.zoom.max >= 1.5) {
            zoomRangeRef.current = {
              min: typeof caps.zoom.min === 'number' ? caps.zoom.min : 1,
              max: caps.zoom.max
            };
            setZoomSupported(true);
          }
        }

        const nativeDetector = await getNativeDetector();
        if (!canvasRef.current) {
          canvasRef.current = document.createElement('canvas');
        }

        const scanLoop = async () => {
          if (cancelled || scanLockRef.current) return;

          const activeVideo = videoRef.current;
          if (
            activeVideo &&
            activeVideo.readyState >= 2 &&
            activeVideo.videoWidth > 0 &&
            activeVideo.videoHeight > 0
          ) {
            // 1. Native hardware BarcodeDetector langsung pada video full-HD
            if (nativeDetector) {
              try {
                const barcodes = await nativeDetector.detect(activeVideo);
                if (Array.isArray(barcodes) && barcodes.length > 0 && !cancelled && !scanLockRef.current) {
                  const matchedItem = barcodes.find((b: any) =>
                    b?.rawValue && findCustomerByScan(b.rawValue, itemsRef.current)
                  );
                  if (matchedItem?.rawValue) {
                    handleCodeMatched(matchedItem.rawValue);
                    return;
                  }
                  const firstVal = barcodes.find((b: any) => b?.rawValue)?.rawValue;
                  if (firstVal) {
                    handleCodeMatched(firstVal);
                  }
                }
              } catch {
                // Fallback ke jsQR + ZXing di bawah
              }
            }

            // 2. Full-Resolution Canvas (Center ROI di tick genap, Full Frame di tick ganjil)
            if (!cancelled && !scanLockRef.current) {
              const vw = activeVideo.videoWidth;
              const vh = activeVideo.videoHeight;
              const canvas = canvasRef.current!;
              const useFullFrame = frameTick % 2 === 1;

              let sx = 0;
              let sy = 0;
              let sw = vw;
              let sh = vh;

              if (!useFullFrame) {
                const cropSize = Math.floor(Math.min(vw, vh) * 0.8);
                sx = Math.floor((vw - cropSize) / 2);
                sy = Math.floor((vh - cropSize) / 2);
                sw = cropSize;
                sh = cropSize;
              }

              const maxDim = 960;
              const scale = Math.min(1, maxDim / Math.max(sw, sh));
              const dw = Math.max(1, Math.round(sw * scale));
              const dh = Math.max(1, Math.round(sh * scale));

              if (canvas.width !== dw) canvas.width = dw;
              if (canvas.height !== dh) canvas.height = dh;

              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(activeVideo, sx, sy, sw, sh, 0, 0, dw, dh);
                const decoded = decodeCanvasWithEngines(canvas, {
                  useGlobalHistogram: frameTick % 3 === 2
                });
                if (decoded && !cancelled && !scanLockRef.current) {
                  handleCodeMatched(decoded);
                  if (scanLockRef.current) return;
                }
              }
            }

            frameTick += 1;
          }

          if (!cancelled && !scanLockRef.current) {
            timerId = setTimeout(scanLoop, 110);
          }
        };

        timerId = setTimeout(scanLoop, 120);
      } catch (err: any) {
        if (!cancelled) {
          setCameraStatus('error');
          const msg = String(err?.name || err?.message || err || '').toLowerCase();
          if (msg.includes('permission') || msg.includes('notallowed')) {
            setCameraError('Izin kamera ditolak/diblokir browser. Anda tetap bisa scan lewat Foto Barcode atau ketik No. SR di bawah.');
          } else if (msg.includes('notfound') || msg.includes('device')) {
            setCameraError('Kamera tidak terdeteksi di perangkat ini. Gunakan Foto Barcode atau ketik / alat scanner USB di bawah.');
          } else {
            setCameraError('Kamera tidak tersedia di jendela ini. Gunakan Foto Barcode atau ketik / scanner USB di bawah.');
          }
        }
      }
    };

    const initTimer = setTimeout(startCameraAndScan, 120);

    return () => {
      cancelled = true;
      clearTimeout(initTimer);
      if (timerId) clearTimeout(timerId);
      stopScanner();
    };
  }, [isOpen, step, cameraFacing]);

  // Reset modal cleanly when opened
  useEffect(() => {
    if (isOpen) {
      setStep('scan');
      setManualCode('');
      setScanError('');
      setSelectedItem(null);
      setMeterKini('');
      setMeterReset(false);
      setKondisiMeter('Normal');
      setSaveError('');
      setSavedTagihan(null);
    }
  }, [isOpen]);

  // Auto-focus numeric meter input when entering step 'input'
  useEffect(() => {
    if (isOpen && step === 'input') {
      const t = setTimeout(() => {
        meterInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(t);
    }
  }, [isOpen, step]);

  if (!isOpen) return null;

  const findCustomerByScan = (
    rawText: string,
    sourceItems: FormMeterItem[] = items
  ): FormMeterItem | undefined => {
    const clean = rawText.replace(/[\r\n\t\0]/g, '').trim().toLowerCase();
    if (!clean) return undefined;

    // 1. Exact match no_sambungan or pelanggan_id
    const exact = sourceItems.find(
      (i) =>
        i.no_sambungan.trim().toLowerCase() === clean ||
        i.pelanggan_id.trim().toLowerCase() === clean
    );
    if (exact) return exact;

    // 2. Match if barcode contains JSON or URL param ?sr= / ?id=
    const matchedCode = sourceItems.find((i) => clean.includes(i.no_sambungan.trim().toLowerCase()));
    if (matchedCode) return matchedCode;

    // 3. Match numeric suffix (e.g. "001" -> "PMS-SKM-001") if unambiguous
    const suffixMatches = sourceItems.filter((i) =>
      i.no_sambungan.toLowerCase().endsWith(clean)
    );
    if (suffixMatches.length === 1) return suffixMatches[0];

    return undefined;
  };

  const handleCodeMatched = (rawCode: string) => {
    const matched = findCustomerByScan(rawCode, itemsRef.current);
    if (!matched) {
      setScanError(`Kode "${rawCode.trim()}" tidak ditemukan di daftar pelanggan aktif ${activeTenant.nama}.`);
      return;
    }

    scanLockRef.current = true;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }

    setScanError('');
    setSelectedItem(matched);
    setMeterKini(
      matched.meter_kini !== null && matched.meter_kini !== undefined
        ? String(matched.meter_kini)
        : ''
    );
    setMeterReset(Boolean(matched.meter_reset));
    setKondisiMeter(matched.kondisi_meter || 'Normal');
    setSaveError('');
    setStep('input');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleCodeMatched(manualCode);
  };

  const handleScanImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError('');

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Gagal memuat foto'));
        image.src = objectUrl;
      });

      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));

      const photoCanvas = document.createElement('canvas');
      photoCanvas.width = w;
      photoCanvas.height = h;
      const ctx = photoCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas tidak tersedia');
      ctx.drawImage(img, 0, 0, w, h);

      let decoded: string | null = null;
      const nativeDetector = await getNativeDetector();
      if (nativeDetector) {
        try {
          const barcodes = await nativeDetector.detect(photoCanvas);
          const matched = barcodes?.find((b: any) => b?.rawValue && findCustomerByScan(b.rawValue, itemsRef.current));
          decoded = matched?.rawValue || barcodes?.[0]?.rawValue || null;
        } catch {
          // Lanjut ke decoder JS
        }
      }

      if (!decoded) {
        decoded = decodeCanvasWithEngines(photoCanvas, {
          useGlobalHistogram: false,
          tryHarderRotate: true
        });
      }

      if (decoded) {
        handleCodeMatched(decoded);
      } else {
        setScanError('Barcode / QR tidak terbaca di foto tersebut. Pastikan gambar jelas & tidak buram.');
      }
    } catch {
      setScanError('Barcode / QR tidak terbaca di foto tersebut. Pastikan gambar jelas & tidak buram.');
    } finally {
      URL.revokeObjectURL(objectUrl);
      if (e.target) e.target.value = '';
    }
  };

  const quickSuggestions = manualCode.trim()
    ? items
        .filter((i) => {
          const q = manualCode.toLowerCase();
          return (
            i.no_sambungan.toLowerCase().includes(q) ||
            i.nama.toLowerCase().includes(q) ||
            i.alamat.toLowerCase().includes(q)
          );
        })
        .slice(0, 5)
    : [];

  // Live calculation for Step 2
  const numericMeterKini = meterKini.trim() !== '' ? parseFloat(meterKini) : NaN;
  const isValidInput = !isNaN(numericMeterKini) && numericMeterKini >= 0;
  const isSmallerThanLast =
    selectedItem && isValidInput && numericMeterKini < selectedItem.meter_lalu && !meterReset;
  const pemakaianPreview =
    selectedItem && isValidInput
      ? meterReset
        ? numericMeterKini
        : Math.max(0, Math.round((numericMeterKini - selectedItem.meter_lalu) * 10) / 10)
      : 0;
  const tarifPreview = isValidInput ? api.hitungTarif(pemakaianPreview, safePengaturan) : null;

  const resolveSavedTagihan = async (pelangganId: string, noSambungan: string, meterKiniVal: number): Promise<Tagihan> => {
    try {
      const bills = await api.listTagihan(periode, false);
      const found = bills.find(
        (b) => b.pelanggan_id === pelangganId || b.no_sambungan === noSambungan
      );
      if (found) return found;
    } catch {
      // Fallback below
    }

    // Fallback directly from localStorage written by simpanMeter
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_TAGIHAN);
    const localBills: Tagihan[] = raw ? JSON.parse(raw) : [];
    const cleanPeriode = periode.match(/^(\d{4})[-/](\d{1,2})/)?.[0]?.replace('/', '-') || periode;
    const localFound = localBills.find(
      (b) =>
        b.pelanggan_id === pelangganId &&
        (b.periode === cleanPeriode || b.periode === periode) &&
        (!b.tenant_id || b.tenant_id === activeTenant.id)
    );
    if (localFound) return localFound;

    // Last-resort synthetic bill from current calculation
    const calc = api.hitungTarif(pemakaianPreview, safePengaturan);
    return {
      id: `t-${Date.now()}`,
      tenant_id: activeTenant.id,
      periode: cleanPeriode,
      pelanggan_id: pelangganId,
      no_sambungan: noSambungan,
      nama: selectedItem?.nama || 'Pelanggan',
      alamat: selectedItem?.alamat || '-',
      no_hp: '',
      meter_lalu: selectedItem?.meter_lalu || 0,
      meter_kini: meterKiniVal,
      pemakaian: pemakaianPreview,
      m3_g1: calc.m3_g1,
      m3_g2: calc.m3_g2,
      m3_g3: calc.m3_g3,
      biaya_g1: calc.biaya_g1,
      biaya_g2: calc.biaya_g2,
      biaya_g3: calc.biaya_g3,
      abonemen: calc.abonemen,
      denda: calc.denda,
      total: calc.total,
      status: 'Belum Bayar',
      tgl_bayar: '',
      metode: ''
    };
  };

  const handleSaveMeter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !isValidInput) {
      setSaveError('Masukkan angka meter bulan ini yang valid.');
      return;
    }

    setSaving(true);
    setSaveError('');

    try {
      await api.simpanMeter(periode, [
        {
          pelanggan_id: selectedItem.pelanggan_id,
          meter_lalu: selectedItem.meter_lalu,
          meter_kini: numericMeterKini,
          meter_reset: meterReset,
          kondisi_meter: kondisiMeter,
          nama: selectedItem.nama
        }
      ]);

      const tagihan = await resolveSavedTagihan(
        selectedItem.pelanggan_id,
        selectedItem.no_sambungan,
        numericMeterKini
      );
      setSavedTagihan(tagihan);
      onSaved();
      setStep('done');
    } catch (err: any) {
      setSaveError(err?.message || 'Gagal menyimpan pencatatan meter.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToScan = () => {
    setManualCode('');
    setScanError('');
    setSelectedItem(null);
    setMeterKini('');
    setMeterReset(false);
    setKondisiMeter('Normal');
    setSaveError('');
    setSavedTagihan(null);
    setStep('scan');
  };

  const buildWaMessage = (b: Tagihan) => {
    return (
      `Halo Bapak/Ibu *${b.nama}* (${b.no_sambungan}),%0A` +
      `Berikut catatan pemakaian air PAMSIMAS *${activeTenant.nama}* periode *${formatPeriode(b.periode)}*:%0A%0A` +
      `• Meter Lalu: ${formatAngka(b.meter_lalu)} m³%0A` +
      `• Meter Kini: ${formatAngka(b.meter_kini)} m³%0A` +
      `• Pemakaian: *${b.pemakaian} m³*%0A` +
      (b.tunggakan_lalu && b.tunggakan_lalu > 0
        ? `• Tunggakan Lalu: ${formatRupiah(b.tunggakan_lalu)}%0A`
        : '') +
      `• Total Tagihan: *${formatRupiah(b.total)}*%0A%0A` +
      `Terima kasih atas kerja samanya.`
    );
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-slate-900/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[94vh] flex flex-col animate-fadeIn">
        {/* Header */}
        <div className="px-4 py-3.5 bg-cyan-700 dark:bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5 text-cyan-200" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base truncate">
                {step === 'scan'
                  ? 'Scan Barcode ID Pelanggan'
                  : step === 'input'
                  ? 'Input Meter Bulan Ini'
                  : 'Tercatat & Siap Cetak Struk'}
              </h3>
              <p className="text-xs text-cyan-100 truncate">
                Periode {formatPeriode(periode)} • {activeTenant.nama}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all active:scale-95 shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* STEP 1: SCAN BARCODE / QR */}
          {step === 'scan' && (
            <>
              {/* Camera Viewport */}
              <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-700 relative">
                <div className="relative w-full h-[270px] sm:h-[310px] bg-black overflow-hidden">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className={`w-full h-full object-cover ${cameraFacing === 'user' ? '-scale-x-100' : ''}`}
                  />

                  {/* Aiming Reticle Overlay */}
                  {cameraStatus === 'active' && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="relative w-52 h-52 sm:w-56 sm:h-56 rounded-2xl shadow-[0_0_0_9999px_rgba(2,6,23,0.42)]">
                        <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-cyan-400 rounded-tl-xl" />
                        <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-cyan-400 rounded-tr-xl" />
                        <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-cyan-400 rounded-bl-xl" />
                        <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-cyan-400 rounded-br-xl" />
                      </div>
                    </div>
                  )}

                  {cameraStatus === 'starting' && (
                    <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center text-slate-200 text-xs p-4 text-center">
                      <div className="w-7 h-7 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mb-2" />
                      Mengaktifkan kamera scanner...
                    </div>
                  )}

                  {cameraStatus === 'error' && (
                    <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center text-slate-200 text-xs p-5 text-center space-y-2.5">
                      <Camera className="w-9 h-9 text-amber-400" />
                      <p className="font-semibold text-amber-200 max-w-xs leading-relaxed">
                        {cameraError}
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[44px] px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
                      >
                        <ImageIcon className="w-4 h-4" />
                        <span>Pilih Foto Barcode / QR</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Camera Action Controls Overlay */}
                <div className="p-2.5 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))
                      }
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Ganti Kamera</span>
                    </button>

                    {zoomSupported && (
                      <button
                        type="button"
                        onClick={cycleZoom}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          zoomLevel > 1.1
                            ? 'bg-cyan-600 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                        aria-label="Perbesar Kamera"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>{zoomLevel}x</span>
                      </button>
                    )}

                    {torchSupported && (
                      <button
                        type="button"
                        onClick={toggleTorch}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          torchOn
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                        aria-label="Lampu Senter Kamera"
                      >
                        <Flashlight className="w-3.5 h-3.5" />
                        <span>{torchOn ? 'Senter Hidup' : 'Senter'}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Scan dari Foto</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleScanImageFile}
                    className="hidden"
                  />
                </div>
              </div>

              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                Arahkan kotak bidik ke QR Code pada kartu/stiker meter agar terbaca paling cepat dan presisi.
              </p>

              {scanError && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}

              {/* Manual / USB Barcode Gun Input */}
              <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Atau Scan Scanner USB / Ketik Nomor SR:
                </div>
                <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={manualCode}
                      onChange={(e) => {
                        setManualCode(e.target.value);
                        setScanError('');
                      }}
                      placeholder={`Contoh: ${activeTenant.kode}-001 atau nama warga...`}
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl text-xs sm:text-sm shrink-0 transition-all active:scale-95"
                  >
                    Buka
                  </button>
                </form>

                {quickSuggestions.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {quickSuggestions.map((item) => (
                      <button
                        key={item.pelanggan_id}
                        type="button"
                        onClick={() => handleCodeMatched(item.no_sambungan)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-cyan-500 text-left flex items-center justify-between gap-2 transition-all"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.nama}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.no_sambungan} • {item.alamat}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            item.tercatat
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {item.tercatat ? 'Tercatat' : 'Belum'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* STEP 2: INPUT METER MANUAL */}
          {step === 'input' && selectedItem && (
            <form onSubmit={handleSaveMeter} className="space-y-4">
              {/* Customer Banner */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs font-bold text-cyan-800 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-200 dark:border-cyan-800 px-2 py-0.5 rounded-lg tabular-nums">
                      {selectedItem.no_sambungan}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        selectedItem.tercatat
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {selectedItem.tercatat ? 'Sudah Tercatat (Ubah)' : 'Belum Tercatat'}
                    </span>
                  </div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {selectedItem.nama}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {selectedItem.alamat || 'Alamat belum diatur'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleResetToScan}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Scan Ulang</span>
                </button>
              </div>

              {/* Meter Lalu & Input Meter Kini */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                <div className="sm:col-span-4 bg-slate-100 dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 flex sm:flex-col justify-between items-center sm:items-start">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Meter Bulan Lalu
                  </span>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {formatAngka(selectedItem.meter_lalu)}{' '}
                    <span className="text-xs font-normal text-slate-500">m³</span>
                  </div>
                </div>

                <div className="sm:col-span-8">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Angka Meter Bulan Ini (m³):
                  </label>
                  <input
                    ref={meterInputRef}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    value={meterKini}
                    onChange={(e) => {
                      setMeterKini(e.target.value);
                      setSaveError('');
                    }}
                    placeholder="Ketik angka meter sekarang..."
                    className={`w-full min-h-[58px] px-4 py-2.5 text-2xl font-bold rounded-2xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 ${
                      isSmallerThanLast
                        ? 'border-amber-400 focus:ring-amber-500'
                        : 'border-cyan-500 focus:ring-cyan-500'
                    }`}
                  />
                </div>
              </div>

              {isSmallerThanLast && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Meter kini lebih kecil dari meter lalu ({selectedItem.meter_lalu} m³). Centang kotak reset di bawah jika meter diganti baru.
                  </span>
                </div>
              )}

              {/* Condition Selector */}
              <div>
                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Kondisi Meter:
                </span>
                <div className="flex flex-wrap gap-2">
                  {(['Normal', 'Buram / Rusak', 'Rumah Kosong', 'Pipa Bocor'] as const).map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => setKondisiMeter(cond)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                        kondisiMeter === cond
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {cond}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset Checkbox */}
              <label className="min-h-[44px] flex items-center gap-2.5 cursor-pointer py-1 text-slate-700 dark:text-slate-200 text-xs select-none border-t border-slate-100 dark:border-slate-800 pt-2.5">
                <input
                  type="checkbox"
                  checked={meterReset}
                  onChange={() => setMeterReset((v) => !v)}
                  className="w-6 h-6 rounded-lg border-2 border-slate-300 dark:border-slate-600 text-cyan-600 focus:ring-cyan-500 cursor-pointer shrink-0"
                />
                <RotateCcw className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-semibold">Meter diganti baru / reset ke 0</span>
              </label>

              {/* Live Calculation Preview */}
              {tarifPreview && (
                <div className="p-3.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">Pemakaian Air:</div>
                    <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {pemakaianPreview} m³
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      Estimasi Tagihan Bulan Ini:
                    </div>
                    <div className="text-lg font-extrabold text-cyan-800 dark:text-cyan-300 tabular-nums">
                      {formatRupiah(tarifPreview.total)}
                    </div>
                  </div>
                </div>
              )}

              {saveError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-800 dark:text-rose-200 text-xs font-medium">
                  {saveError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving || !isValidInput}
                className="w-full min-h-[50px] py-3 px-4 rounded-2xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-cyan-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menyimpan & Mencatat...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Simpan & Catat Meter</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 3: TERCATAT & CETAK STRUK TAGIHAN */}
          {step === 'done' && savedTagihan && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-center space-y-1.5">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                  Meter Berhasil Tercatat!
                </h4>
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  Tagihan periode {formatPeriode(savedTagihan.periode)} untuk{' '}
                  <strong>{savedTagihan.nama}</strong> ({savedTagihan.no_sambungan}) telah dibuat.
                </p>
              </div>

              {/* Ringkasan Tagihan */}
              <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Meter Lalu → Kini</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatAngka(savedTagihan.meter_lalu)} → {formatAngka(savedTagihan.meter_kini)} m³
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Pemakaian Bersih</span>
                  <span className="font-bold text-cyan-700 dark:text-cyan-400 tabular-nums">
                    {savedTagihan.pemakaian} m³
                  </span>
                </div>
                {Boolean(savedTagihan.tunggakan_lalu && savedTagihan.tunggakan_lalu > 0) && (
                  <div className="flex justify-between text-amber-700 dark:text-amber-300 font-semibold">
                    <span>Tunggakan Bulan Lalu</span>
                    <span className="tabular-nums">{formatRupiah(savedTagihan.tunggakan_lalu || 0)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 font-extrabold text-base text-slate-900 dark:text-white">
                  <span>Total Tagihan</span>
                  <span className="text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {formatRupiah(savedTagihan.total)}
                  </span>
                </div>
              </div>

              {/* Print Actions */}
              {onOpenCetak && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenCetak(savedTagihan, '58mm')}
                    className="min-h-[48px] py-3 px-4 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-cyan-600/25 flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Cetak Struk 58mm</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenCetak(savedTagihan, 'A5')}
                    className="min-h-[48px] py-3 px-4 rounded-2xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-xs sm:text-sm shadow-md shadow-cyan-700/25 flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Cetak Kwitansi A5</span>
                  </button>
                </div>
              )}

              {/* WhatsApp & Next Scan */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {savedTagihan.no_hp && (
                  <a
                    href={`https://wa.me/${savedTagihan.no_hp.replace(/\D/g, '').replace(/^0/, '62')}?text=${buildWaMessage(savedTagihan)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] flex-1 py-2.5 px-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-emerald-100 transition-all"
                  >
                    <MessageSquare className="w-4 h-4 text-emerald-600" />
                    <span>Kirim WA Warga</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleResetToScan}
                  className="min-h-[48px] flex-1 py-2.5 px-4 rounded-2xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <QrCode className="w-4 h-4 text-cyan-300" />
                  <span>Scan Pelanggan Berikutnya</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
