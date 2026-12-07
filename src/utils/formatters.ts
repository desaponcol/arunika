/**
 * Utilitas format rupiah, tanggal, dan template teks
 */

export function formatRupiah(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(num)) return 'Rp 0';
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

export function formatAngka(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return num.toLocaleString('id-ID');
}

export function formatPeriode(periodeStr: string): string {
  if (!periodeStr || !periodeStr.includes('-')) return periodeStr;
  const [year, month] = periodeStr.split('-');
  const bulanNama = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const idx = parseInt(month, 10) - 1;
  return `${bulanNama[idx] || month} ${year}`;
}

/**
 * Menghitung nomor sambungan (ID SR) berikutnya secara otomatis dan berurutan
 * Berdasarkan angka terbesar yang sudah ada (bukan sekadar panjang data)
 * Contoh: jika sudah ada PMS-MKM-001 dan PMS-MKM-002, berikutnya otomatis PMS-MKM-003
 */
export function getNextNoSambungan(customers: { no_sambungan?: string }[], tenantKode: string): string {
  let maxNum = 0;
  if (Array.isArray(customers)) {
    customers.forEach(c => {
      if (!c.no_sambungan) return;
      const match = String(c.no_sambungan).match(/(\d+)$/);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    });
  }
  const nextNum = maxNum + 1;
  const prefix = tenantKode ? `${tenantKode}-` : 'SR-';
  return `${prefix}${('000' + nextNum).slice(-3)}`;
}

export function formatTanggal(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

export function getPeriodeBulanIni(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = ('0' + (d.getMonth() + 1)).slice(-2);
  return `${year}-${month}`;
}

export function getDaftarPeriodePilihan(): { value: string; label: string }[] {
  const options = [];
  const now = new Date();
  for (let i = -6; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const y = d.getFullYear();
    const m = ('0' + (d.getMonth() + 1)).slice(-2);
    const value = `${y}-${m}`;
    options.push({
      value,
      label: formatPeriode(value)
    });
  }
  return options;
}

/**
 * Generate pesan WhatsApp rincian tagihan
 */
export function generatePesanWhatsApp(
  namaPengelola: string,
  noSambungan: string,
  namaPelanggan: string,
  periode: string,
  meterLalu: number,
  meterKini: number,
  pemakaian: number,
  total: number,
  status: string,
  noKontak: string,
  terbayar?: number,
  sisa?: number,
  tunggakanLalu?: number
): string {
  let statusIcon = '⏳ *BELUM BAYAR*';
  if (status === 'Lunas') {
    statusIcon = '✅ *LUNAS*';
  } else if (status === 'Dicicil') {
    statusIcon = '🟡 *DICICIL (BELUM LUNAS)*';
  }

  let detailCicilan = '';
  if (tunggakanLalu && tunggakanLalu > 0) {
    detailCicilan += `\n• Tunggakan Bulan Lalu : ${formatRupiah(tunggakanLalu)}`;
  }
  if (status === 'Dicicil' && typeof sisa === 'number') {
    detailCicilan += `\n• Sudah Masuk (Cicilan) : ${formatRupiah(terbayar || 0)}`;
    detailCicilan += `\n• Sisa Kurang Bayar : *${formatRupiah(sisa)}*`;
  }

  const text = `*PEMBERITAHUAN RETRIBUSI AIR ${namaPengelola.toUpperCase()}*
----------------------------------------
Yth. Bapak/Ibu *${namaPelanggan}*
No. Sambungan: *${noSambungan}*
Periode: *${formatPeriode(periode)}*

📊 *Rincian Pemakaian:*
• Meter Lalu : ${meterLalu} m³
• Meter Kini : ${meterKini} m³
• Pemakaian  : *${pemakaian} m³*

💰 *Total Tagihan : ${formatRupiah(total)}*${detailCicilan}
Status : ${statusIcon}

----------------------------------------
Mohon melakukan pembayaran retribusi air bersih tepat waktu demi kelancaran operasional Pamsimas desa kita.

Terima kasih.
_Pengelola: ${namaPengelola}_
${noKontak ? `_Info/Konfirmasi: ${noKontak}_` : ''}`;

  return encodeURIComponent(text);
}
