import { Pengaturan, Tagihan } from '../types';
import { formatPeriode, formatRupiah } from '../utils/formatters';

interface BluetoothRemoteGATTCharacteristicLike {
  uuid: string;
  properties: {
    write?: boolean;
    writeWithoutResponse?: boolean;
  };
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  writeValueWithResponse?: (value: BufferSource) => Promise<void>;
  writeValue: (value: BufferSource) => Promise<void>;
}

interface BluetoothRemoteGATTServiceLike {
  uuid: string;
  getCharacteristics: () => Promise<BluetoothRemoteGATTCharacteristicLike[]>;
}

interface BluetoothRemoteGATTServerLike {
  connected: boolean;
  connect: () => Promise<BluetoothRemoteGATTServerLike>;
  disconnect: () => void;
  getPrimaryServices: () => Promise<BluetoothRemoteGATTServiceLike[]>;
}

interface BluetoothDeviceLike {
  id: string;
  name?: string;
  gatt?: BluetoothRemoteGATTServerLike;
  addEventListener: (type: string, listener: () => void) => void;
}

interface NavigatorBluetoothLike {
  requestDevice: (options: {
    acceptAllDevices?: boolean;
    optionalServices?: string[];
  }) => Promise<BluetoothDeviceLike>;
  getAvailability?: () => Promise<boolean>;
}

interface CachedPrinterConnection {
  device: BluetoothDeviceLike;
  characteristic: BluetoothRemoteGATTCharacteristicLike;
  chunkSize: number;
}

// Daftar UUID layanan BLE yang umum dipakai printer termal 58mm (Panda, Zjiang, Eppos, Iware, Blueprint, Star, Generic BLE)
const THERMAL_PRINTER_SERVICE_UUIDS: string[] = [
  '000018f0-0000-1000-8000-00805f9b34fb', // Standar printer termal BLE umum
  '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC / Transparent UART
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // Star / POS Thermal BLE
  '0000ff00-0000-1000-8000-00805f9b34fb', // Vendor printer BLE (FF00)
  '0000ffe0-0000-1000-8000-00805f9b34fb', // HM-10 / Serial UART BLE
  '0000fee7-0000-1000-8000-00805f9b34fb', // Thermal printer BLE (FEE7)
  '0000ae30-0000-1000-8000-00805f9b34fb', // Jieli BLE printer
  '0000af30-0000-1000-8000-00805f9b34fb', // Printer BLE seri AF30
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART Service
  '00001800-0000-1000-8000-00805f9b34fb',
  '00001801-0000-1000-8000-00805f9b34fb',
  '0000180a-0000-1000-8000-00805f9b34fb'
];

const PREFERRED_SERVICE_PRIORITY = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
  '0000af30-0000-1000-8000-00805f9b34fb',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e'
];

let cachedConnection: CachedPrinterConnection | null = null;

function getBluetoothApi(): NavigatorBluetoothLike | null {
  if (typeof navigator === 'undefined') return null;
  const bt = (navigator as unknown as { bluetooth?: NavigatorBluetoothLike }).bluetooth;
  return bt && typeof bt.requestDevice === 'function' ? bt : null;
}

export function isWebBluetoothSupported(): boolean {
  return getBluetoothApi() !== null;
}

export function getConnectedPrinterName(): string | null {
  if (!cachedConnection) return null;
  return cachedConnection.device.name || 'Printer Bluetooth';
}

export function disconnectThermalPrinter(): void {
  if (cachedConnection?.device.gatt?.connected) {
    try {
      cachedConnection.device.gatt.disconnect();
    } catch {
      // Abaikan error saat memutus koneksi
    }
  }
  cachedConnection = null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function discoverWritableCharacteristic(
  server: BluetoothRemoteGATTServerLike
): Promise<BluetoothRemoteGATTCharacteristicLike> {
  const services = await server.getPrimaryServices();
  if (!services || services.length === 0) {
    throw new Error('Printer tidak menyediakan layanan cetak BLE (GATT services kosong).');
  }

  const sortedServices = [...services].sort((a, b) => {
    const idxA = PREFERRED_SERVICE_PRIORITY.indexOf(a.uuid.toLowerCase());
    const idxB = PREFERRED_SERVICE_PRIORITY.indexOf(b.uuid.toLowerCase());
    const rankA = idxA === -1 ? 999 : idxA;
    const rankB = idxB === -1 ? 999 : idxB;
    return rankA - rankB;
  });

  let fallbackWriteChar: BluetoothRemoteGATTCharacteristicLike | null = null;

  for (const service of sortedServices) {
    try {
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        if (char.properties?.writeWithoutResponse) {
          return char;
        }
        if (char.properties?.write && !fallbackWriteChar) {
          fallbackWriteChar = char;
        }
      }
    } catch {
      // Sebagian service tidak mengizinkan enumerasi karakteristik, lanjut ke service berikutnya
    }
  }

  if (fallbackWriteChar) {
    return fallbackWriteChar;
  }

  throw new Error(
    'Printer terhubung, tetapi jalur tulis ESC/POS tidak ditemukan. Kemungkinan printer hanya mendukung Bluetooth Classic (SPP).'
  );
}

function formatBluetoothError(err: unknown): Error {
  const error = err as { name?: string; message?: string };
  const name = error?.name || '';
  const msg = error?.message || '';

  if (name === 'NotFoundError') {
    return new Error(
      'Pemilihan printer dibatalkan atau printer tidak ditemukan. Pastikan printer menyala, berjarak dekat, dan mendukung Bluetooth BLE (atau gunakan Share JPG ke RawBT untuk printer Bluetooth Classic).'
    );
  }
  if (name === 'SecurityError' || /permissions policy|disallowed|secure context/i.test(msg)) {
    return new Error(
      'Akses Bluetooth diblokir oleh jendela pratinjau atau browser non-HTTPS. Buka aplikasi langsung di Chrome/PWA (tab baru), atau gunakan "Share Gambar (JPG)" ke aplikasi RawBT.'
    );
  }
  if (name === 'NotSupportedError' || /GATT|not supported/i.test(msg)) {
    return new Error(
      'Perangkat ini tidak merespons protokol cetak BLE. Untuk printer Bluetooth Classic lama, klik "Share Gambar (JPG)" lalu cetak lewat aplikasi RawBT.'
    );
  }
  if (name === 'NetworkError') {
    return new Error(
      'Koneksi ke printer terputus. Dekatkan HP ke printer, nyalakan ulang printer, lalu coba lagi.'
    );
  }

  return new Error(msg || 'Gagal terhubung ke printer termal Bluetooth.');
}

export async function connectThermalPrinter(forceNewDevice = false): Promise<string> {
  const bluetooth = getBluetoothApi();
  if (!bluetooth) {
    throw new Error(
      'Browser ini belum mendukung Web Bluetooth (misalnya Safari iOS atau mode pratinjau). Gunakan Google Chrome di Android/Desktop atau cetak via "Share Gambar (JPG)" ke aplikasi RawBT.'
    );
  }

  if (forceNewDevice) {
    disconnectThermalPrinter();
  }

  if (cachedConnection && !forceNewDevice) {
    try {
      const gatt = cachedConnection.device.gatt;
      if (gatt) {
        if (!gatt.connected) {
          const server = await gatt.connect();
          cachedConnection.characteristic = await discoverWritableCharacteristic(server);
        }
        return cachedConnection.device.name || 'Printer Bluetooth';
      }
    } catch {
      cachedConnection = null;
    }
  }

  try {
    const device = await bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: THERMAL_PRINTER_SERVICE_UUIDS
    });

    if (!device.gatt) {
      throw new Error('Perangkat Bluetooth ini tidak mendukung koneksi cetak GATT.');
    }

    const server = await device.gatt.connect();
    const characteristic = await discoverWritableCharacteristic(server);

    device.addEventListener('gattserverdisconnected', () => {
      if (cachedConnection?.device.id === device.id) {
        // Biarkan device tetap diingat agar reconnect 1-klik bisa dilakukan, cukup biarkan gatt.connected = false
      }
    });

    cachedConnection = {
      device,
      characteristic,
      chunkSize: 80
    };

    return device.name || 'Printer Bluetooth';
  } catch (err) {
    throw formatBluetoothError(err);
  }
}

async function writeChunk(
  characteristic: BluetoothRemoteGATTCharacteristicLike,
  chunk: Uint8Array
): Promise<void> {
  const payload = chunk.slice();
  if (characteristic.properties.writeWithoutResponse && characteristic.writeValueWithoutResponse) {
    await characteristic.writeValueWithoutResponse(payload);
    return;
  }
  if (characteristic.properties.write && characteristic.writeValueWithResponse) {
    await characteristic.writeValueWithResponse(payload);
    return;
  }
  await characteristic.writeValue(payload);
}

async function sendEscPosBytes(bytes: Uint8Array): Promise<void> {
  if (!cachedConnection) {
    throw new Error('Printer Bluetooth belum terhubung.');
  }

  const gatt = cachedConnection.device.gatt;
  if (!gatt) {
    throw new Error('Koneksi GATT printer tidak tersedia.');
  }

  if (!gatt.connected) {
    const server = await gatt.connect();
    cachedConnection.characteristic = await discoverWritableCharacteristic(server);
  }

  let chunkSize = cachedConnection.chunkSize || 80;
  let offset = 0;

  while (offset < bytes.length) {
    const end = Math.min(offset + chunkSize, bytes.length);
    const slice = bytes.slice(offset, end);

    try {
      await writeChunk(cachedConnection.characteristic, slice);
      offset = end;
      await sleep(chunkSize <= 20 ? 28 : 20);
    } catch (err) {
      // Banyak printer termal murah memakai ATT MTU default 23 byte (maks 20 byte payload)
      if (chunkSize > 20) {
        chunkSize = 20;
        cachedConnection.chunkSize = 20;
        await sleep(40);
      } else {
        throw formatBluetoothError(err);
      }
    }
  }
}

const LINE_WIDTH = 32; // Standar kertas 58mm Font A

function sanitizeAscii(text: string): string {
  return String(text || '')
    .replace(/m³/g, 'm3')
    .replace(/[\u00A0\u202F]/g, ' ')
    .replace(/[–—]/g, '-')
    .replace(/×/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text: string, width = LINE_WIDTH): string[] {
  const clean = sanitizeAscii(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > width) {
      if (current) {
        lines.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += width) {
        lines.push(word.slice(i, i + width));
      }
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= width) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function formatKeyValueLine(left: string, right: string, width = LINE_WIDTH): string {
  const cleanLeft = sanitizeAscii(left);
  const cleanRight = sanitizeAscii(right);
  const maxLeft = Math.max(4, width - cleanRight.length - 1);
  const trimmedLeft =
    cleanLeft.length > maxLeft ? cleanLeft.slice(0, maxLeft) : cleanLeft;
  const spaces = Math.max(1, width - trimmedLeft.length - cleanRight.length);
  return `${trimmedLeft}${' '.repeat(spaces)}${cleanRight}`;
}

function pushAsciiLine(buffer: number[], line: string): void {
  const clean = sanitizeAscii(line);
  for (let i = 0; i < clean.length; i++) {
    buffer.push(clean.charCodeAt(i));
  }
  buffer.push(0x0a);
}

function pushDivider(buffer: number[]): void {
  pushAsciiLine(buffer, '-'.repeat(LINE_WIDTH));
}

export function buildReceiptEscPosBytes(bill: Tagihan, pengaturan: Pengaturan): Uint8Array {
  const bytes: number[] = [];

  const cmdInit = () => bytes.push(0x1b, 0x40, 0x1d, 0x21, 0x00); // ESC @ + reset ukuran huruf
  const cmdAlignLeft = () => bytes.push(0x1b, 0x61, 0x00);
  const cmdAlignCenter = () => bytes.push(0x1b, 0x61, 0x01);
  const cmdBoldOn = () => bytes.push(0x1b, 0x45, 0x01);
  const cmdBoldOff = () => bytes.push(0x1b, 0x45, 0x00);

  cmdInit();

  // Header pengelola
  cmdAlignCenter();
  cmdBoldOn();
  for (const line of wrapText((pengaturan.nama_pengelola || 'PAMSIMAS').toUpperCase())) {
    pushAsciiLine(bytes, line);
  }
  cmdBoldOff();
  for (const line of wrapText(pengaturan.alamat_pengelola || '')) {
    pushAsciiLine(bytes, line);
  }
  if (pengaturan.no_kontak) {
    pushAsciiLine(bytes, `WA: ${sanitizeAscii(pengaturan.no_kontak)}`);
  }
  pushDivider(bytes);

  // Identitas tagihan & pelanggan
  cmdAlignLeft();
  pushAsciiLine(bytes, `Periode : ${formatPeriode(bill.periode)}`);
  pushAsciiLine(bytes, `No. SR  : ${bill.no_sambungan}`);
  for (const line of wrapText(`Warga   : ${bill.nama}`)) {
    pushAsciiLine(bytes, line);
  }
  if (bill.alamat) {
    for (const line of wrapText(bill.alamat)) {
      pushAsciiLine(bytes, line);
    }
  }
  pushDivider(bytes);

  // Rincian meter
  pushAsciiLine(bytes, formatKeyValueLine('Meter Lalu:', `${bill.meter_lalu} m3`));
  pushAsciiLine(bytes, formatKeyValueLine('Meter Kini:', `${bill.meter_kini} m3`));
  cmdBoldOn();
  pushAsciiLine(bytes, formatKeyValueLine('Pemakaian :', `${bill.pemakaian} m3`));
  cmdBoldOff();
  pushDivider(bytes);

  // Rincian biaya
  if (bill.biaya_g1 > 0) {
    pushAsciiLine(
      bytes,
      formatKeyValueLine(`G1 (${bill.m3_g1}m3):`, formatRupiah(bill.biaya_g1))
    );
  }
  if (bill.biaya_g2 > 0) {
    pushAsciiLine(
      bytes,
      formatKeyValueLine(`G2 (${bill.m3_g2}m3):`, formatRupiah(bill.biaya_g2))
    );
  }
  if (bill.m3_g3 > 0) {
    pushAsciiLine(
      bytes,
      formatKeyValueLine(`G3 (${bill.m3_g3}m3):`, formatRupiah(bill.biaya_g3))
    );
  }
  pushAsciiLine(bytes, formatKeyValueLine('Abonemen:', formatRupiah(bill.abonemen)));
  if (bill.denda && bill.denda > 0) {
    pushAsciiLine(bytes, formatKeyValueLine('Denda:', formatRupiah(bill.denda)));
  }
  if (bill.tunggakan_lalu && bill.tunggakan_lalu > 0) {
    pushAsciiLine(
      bytes,
      formatKeyValueLine('Tunggakan:', formatRupiah(bill.tunggakan_lalu))
    );
  }
  pushDivider(bytes);

  cmdBoldOn();
  pushAsciiLine(bytes, formatKeyValueLine('TOTAL :', formatRupiah(bill.total)));
  cmdBoldOff();

  if (bill.status === 'Dicicil') {
    pushAsciiLine(bytes, formatKeyValueLine('TERBAYAR:', formatRupiah(bill.terbayar || 0)));
    cmdBoldOn();
    pushAsciiLine(bytes, formatKeyValueLine('SISA:', formatRupiah(bill.sisa || 0)));
    cmdBoldOff();
  }
  pushDivider(bytes);

  // Footer status
  cmdAlignCenter();
  cmdBoldOn();
  const statusLabel =
    bill.status === 'Lunas'
      ? 'LUNAS'
      : bill.status === 'Dicicil'
      ? 'DICICIL'
      : 'BELUM BAYAR';
  pushAsciiLine(bytes, `*** ${statusLabel} ***`);
  cmdBoldOff();

  if ((bill.status === 'Lunas' || bill.status === 'Dicicil') && bill.tgl_bayar) {
    pushAsciiLine(bytes, `${bill.tgl_bayar} - ${bill.metode || 'Tunai'}`);
  }
  if (pengaturan.nama_bendahara) {
    pushAsciiLine(bytes, `Kasir: ${pengaturan.nama_bendahara}`);
  }
  pushAsciiLine(bytes, 'Terima Kasih atas Pembayaran Anda');

  // Feed 4 baris agar kertas keluar melewati pisau sobek printer
  bytes.push(0x1b, 0x64, 0x04);

  return new Uint8Array(bytes);
}

export async function printThermalBills(
  bills: Tagihan[],
  pengaturan: Pengaturan,
  options?: { forceReconnect?: boolean }
): Promise<string> {
  if (!bills || bills.length === 0) {
    throw new Error('Tidak ada tagihan yang dipilih untuk dicetak.');
  }

  const printerName = await connectThermalPrinter(Boolean(options?.forceReconnect));

  for (let i = 0; i < bills.length; i++) {
    const payload = buildReceiptEscPosBytes(bills[i], pengaturan);
    await sendEscPosBytes(payload);
    if (i < bills.length - 1) {
      await sleep(300);
    }
  }

  return printerName;
}
