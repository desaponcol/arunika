/**
 * Definisi Type Data Counter Pamsimas (Multi-Tenant & PWA Enabled)
 */

export type NavTab = 'beranda' | 'input_meter' | 'pembayaran' | 'pelanggan' | 'rekap' | 'cetak' | 'laporan_tagihan' | 'keuangan' | 'pengaturan';

export interface Tenant {
  id: string; // unique slug e.g. 'sukamaju', 'makmur', 'karanganyar'
  kode: string; // prefix kode sambungan e.g. 'PMS-SKM'
  nama: string; // e.g. 'PAMSIMAS TIRTA SARI'
  desa: string; // e.g. 'Desa Sukamaju'
  kecamatan: string; // e.g. 'Kec. Sejahtera'
  alamat: string;
  no_kontak: string;
  admin_pin: string;
  api_url?: string;
  spreadsheet_id?: string;
  spreadsheet_url?: string;
  status?: 'Aktif' | 'Nonaktif' | 'Suspended';
  tgl_kadaluarsa?: string;
  is_master_synced?: boolean;
  pengaturan: Pengaturan;
  created_at: string;
}

export interface Pelanggan {
  id: string;
  tenant_id: string;
  no_sambungan: string;
  nama: string;
  alamat: string;
  no_hp: string;
  meter_awal: number;
  status_aktif: 'Aktif' | 'Nonaktif';
  tgl_daftar: string;
}

export interface Pengaturan {
  tarif_g1: number;
  tarif_g2: number;
  tarif_g3: number;
  batas_g1: number;
  batas_g2: number;
  abonemen: number;
  denda: number;
  nama_pengelola: string;
  alamat_pengelola: string;
  no_kontak: string;
  admin_pin: string;
  nama_ketua?: string;
  nama_bendahara?: string;
}

export interface FormMeterItem {
  pelanggan_id: string;
  tenant_id: string;
  no_sambungan: string;
  nama: string;
  alamat: string;
  meter_awal: number;
  meter_lalu: number;
  meter_kini: number | null;
  meter_reset?: boolean;
  kondisi_meter?: 'Normal' | 'Buram / Rusak' | 'Rumah Kosong' | 'Pipa Bocor';
  pemakaian: number;
  tercatat: boolean;
}

export interface RiwayatCicilan {
  id: string;
  tanggal: string;
  jumlah: number;
  metode: string;
  catatan?: string;
}

export interface Tagihan {
  id: string;
  tenant_id: string;
  periode: string; // YYYY-MM
  pelanggan_id: string;
  no_sambungan: string;
  nama: string;
  alamat: string;
  no_hp: string;
  meter_lalu: number;
  meter_kini: number;
  pemakaian: number;
  m3_g1: number;
  m3_g2: number;
  m3_g3: number;
  biaya_g1: number;
  biaya_g2: number;
  biaya_g3: number;
  abonemen: number;
  denda: number;
  total: number;
  status: 'Belum Bayar' | 'Dicicil' | 'Lunas';
  tgl_bayar: string;
  metode: string; // 'Tunai' | 'Transfer Bank' | 'QRIS' | ''
  terbayar?: number; // Nominal yang sudah dibayar (akumulasi cicilan)
  sisa?: number; // Sisa yang belum dibayar (total - terbayar)
  tunggakan_lalu?: number; // Sisa tagihan / cicilan dari bulan sebelumnya
  riwayat_cicilan?: RiwayatCicilan[];
}

export interface TransaksiKeuangan {
  id: string;
  tenant_id: string;
  tanggal: string;
  tipe: 'Pemasukan' | 'Pengeluaran';
  kategori: string;
  keterangan: string;
  jumlah: number;
  sumber: 'Retribusi' | 'Manual';
  ref_tagihan_id?: string;
}

export interface RekapBulanan {
  periode: string;
  tenant_id: string;
  total_pemakaian: number;
  total_tagihan: number;
  total_terbayar: number;
  total_tunggakan: number;
  jml_pelanggan: number;
  jml_lunas: number;
  jml_dicicil?: number;
  jml_belum: number;
  pemasukan_kas: number;
  pengeluaran_kas: number;
  saldo_kas: number;
}
