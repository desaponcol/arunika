import React, { useEffect, useState } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';

export function generateBarcodeDataUrl(value: string, options?: { height?: number; fontSize?: number; displayValue?: boolean }): string {
  if (!value || typeof document === 'undefined') return '';
  try {
    const canvas = document.createElement('canvas');
    JsBarcode(canvas, value, {
      format: 'CODE128',
      width: 2.4,
      height: options?.height ?? 48,
      displayValue: options?.displayValue ?? true,
      fontSize: options?.fontSize ?? 13,
      font: 'Arial',
      fontOptions: 'bold',
      textMargin: 3,
      margin: 10,
      background: '#ffffff',
      lineColor: '#000000'
    });
    return canvas.toDataURL('image/png');
  } catch (err) {
    console.warn('Gagal membuat barcode:', err);
    return '';
  }
}

export async function generateQrDataUrl(value: string, width: number = 240): Promise<string> {
  if (!value) return '';
  try {
    return await QRCode.toDataURL(value, {
      width,
      margin: 2,
      errorCorrectionLevel: 'Q',
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.warn('Gagal membuat QR Code:', err);
    return '';
  }
}

interface VisualProps {
  value: string;
  className?: string;
  alt?: string;
  height?: number;
  qrWidth?: number;
  displayValue?: boolean;
}

export const CustomerBarcodeImage: React.FC<VisualProps> = ({
  value,
  className = '',
  alt,
  height = 46,
  displayValue = true
}) => {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    setSrc(generateBarcodeDataUrl(value, { height, displayValue }));
  }, [value, height, displayValue]);

  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-400 text-[10px] rounded ${className}`}>
        Memuat barcode...
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || `Barcode ${value}`}
      className={`select-none ${className}`}
    />
  );
};

export const CustomerQrImage: React.FC<VisualProps> = ({
  value,
  className = '',
  alt,
  qrWidth = 180
}) => {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    generateQrDataUrl(value, qrWidth).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [value, qrWidth]);

  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-400 text-[10px] rounded ${className}`}>
        QR
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || `QR ${value}`}
      className={`select-none ${className}`}
    />
  );
};
