/**
 * Service API Counter Pamsimas
 * Mendukung Multi-Tenant (Multi-Desa / Multi-Pamsimas)
 * serta mode PWA Offline Cache dan Live Google Apps Script.
 */

import { Tenant, Pelanggan, Pengaturan, FormMeterItem, Tagihan, TransaksiKeuangan, RekapBulanan } from '../types';
import { getNextNoSambungan } from '../utils/formatters';

export const STORAGE_KEYS = {
  ACTIVE_TENANT_ID: 'pamsimas_active_tenant_id',
  TENANTS: 'pamsimas_tenants',
  API_URL: 'pamsimas_api_url',
  AUTH_TOKEN: 'pamsimas_auth_token',
  DEMO_PELANGGAN: 'pamsimas_demo_pelanggan',
  DEMO_METER: 'pamsimas_demo_meter',
  DEMO_TAGIHAN: 'pamsimas_demo_tagihan',
  DEMO_KEUANGAN: 'pamsimas_demo_keuangan',
};

export const DEFAULT_MASTER_API_URL = 'https://script.google.com/macros/s/AKfycbzH7HJMvLbU-HEnQvCjswhkCtgFNXP1SrjZuOSltZn0O6nyWeRnzDxEdsJXHaRr-shg/exec';

export const DEFAULT_TENANTS: Tenant[] = [
  {
    id: 'poncol',
    kode: 'PMS-SKM',
    nama: 'PAMSIMAS TIRTO SEMBODO 1',
    desa: 'Desa Poncol',
    kecamatan: 'Kec. Poncol',
    alamat: 'Desa Poncol, Kec. Poncol',
    no_kontak: '081234567890',
    admin_pin: '12345',
    api_url: DEFAULT_MASTER_API_URL,
    spreadsheet_id: '1r9C6EB4EdCy7hBSpNxU6v0TI4UZIJ-Sn4slOOGPU3-A',
    spreadsheet_url: 'https://docs.google.com/spreadsheets/d/1r9C6EB4EdCy7hBSpNxU6v0TI4UZIJ-Sn4slOOGPU3-A/edit?gid=0#gid=0',
    status: 'Aktif',
    tgl_kadaluarsa: '2027-12-31',
    pengaturan: {
      tarif_g1: 2000,
      tarif_g2: 2500,
      tarif_g3: 3000,
      batas_g1: 10,
      batas_g2: 20,
      abonemen: 5000,
      denda: 0,
      nama_pengelola: 'PAMSIMAS TIRTO SEMBODO 1',
      alamat_pengelola: 'Desa Poncol, Kec. Poncol',
      no_kontak: '081234567890',
      admin_pin: '12345',
      nama_ketua: 'H. Sutrisno, S.Pd',
      nama_bendahara: 'Siti Aminah'
    },
    created_at: '2026-01-01'
  },
  {
    id: 'makmur',
    kode: 'PMS-MKM',
    nama: 'PAMSIMAS TIRTA KENCANA',
    desa: 'Desa Makmur',
    kecamatan: 'Kec. Subur Indah',
    alamat: 'Desa Makmur, Kec. Subur Indah',
    no_kontak: '081298765432',
    admin_pin: '1234',
    status: 'Aktif',
    tgl_kadaluarsa: '2027-12-31',
    pengaturan: {
      tarif_g1: 2200,
      tarif_g2: 2800,
      tarif_g3: 3500,
      batas_g1: 10,
      batas_g2: 20,
      abonemen: 6000,
      denda: 1000,
      nama_pengelola: 'PAMSIMAS TIRTA KENCANA',
      alamat_pengelola: 'Desa Makmur, Kec. Subur Indah',
      no_kontak: '081298765432',
      admin_pin: '1234',
      nama_ketua: 'Drs. Bambang Wijaya',
      nama_bendahara: 'Nurul Hidayah'
    },
    created_at: '2026-01-05'
  },
  {
    id: 'karanganyar',
    kode: 'PMS-KRA',
    nama: 'PAMSIMAS SUMBER BENING',
    desa: 'Desa Karanganyar',
    kecamatan: 'Kec. Tirta Mulya',
    alamat: 'Desa Karanganyar, Kec. Tirta Mulya',
    no_kontak: '081355577799',
    admin_pin: '1234',
    status: 'Aktif',
    tgl_kadaluarsa: '2027-12-31',
    pengaturan: {
      tarif_g1: 1800,
      tarif_g2: 2300,
      tarif_g3: 2800,
      batas_g1: 12,
      batas_g2: 24,
      abonemen: 4500,
      denda: 0,
      nama_pengelola: 'PAMSIMAS SUMBER BENING',
      alamat_pengelola: 'Desa Karanganyar, Kec. Tirta Mulya',
      no_kontak: '081355577799',
      admin_pin: '1234',
      nama_ketua: 'H. Suwarto',
      nama_bendahara: 'Rina Kusuma'
    },
    created_at: '2026-01-10'
  }
];

export const DEFAULT_PENGATURAN: Pengaturan = DEFAULT_TENANTS[0].pengaturan;

const DEFAULT_DEMO_PELANGGAN: Pelanggan[] = [
  // Tenant Poncol (PMS-SKM)
  {
    id: 'c-001',
    tenant_id: 'poncol',
    no_sambungan: 'PMS-SKM-001',
    nama: 'Budi Santoso',
    alamat: 'RT 01 / RW 01',
    no_hp: '081234567801',
    meter_awal: 120,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-01-10'
  },
  {
    id: 'c-002',
    tenant_id: 'poncol',
    no_sambungan: 'PMS-SKM-002',
    nama: 'Siti Aminah',
    alamat: 'RT 01 / RW 01',
    no_hp: '081234567802',
    meter_awal: 85,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-01-12'
  },
  {
    id: 'c-003',
    tenant_id: 'poncol',
    no_sambungan: 'PMS-SKM-003',
    nama: 'Joko Widodo',
    alamat: 'RT 02 / RW 01',
    no_hp: '081234567803',
    meter_awal: 210,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-01-15'
  },
  {
    id: 'c-004',
    tenant_id: 'poncol',
    no_sambungan: 'PMS-SKM-004',
    nama: 'Sri Wahyuni',
    alamat: 'RT 02 / RW 02',
    no_hp: '081234567804',
    meter_awal: 45,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-02-01'
  },
  {
    id: 'c-005',
    tenant_id: 'poncol',
    no_sambungan: 'PMS-SKM-005',
    nama: 'Slamet Riyadi',
    alamat: 'RT 03 / RW 02',
    no_hp: '081234567805',
    meter_awal: 315,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-02-05'
  },

  // Tenant Makmur
  {
    id: 'c-mkm-001',
    tenant_id: 'makmur',
    no_sambungan: 'PMS-MKM-001',
    nama: 'Haji Ahmad Dahlan',
    alamat: 'Dusun Timur RT 01',
    no_hp: '081298765401',
    meter_awal: 90,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-01-15'
  },
  {
    id: 'c-mkm-002',
    tenant_id: 'makmur',
    no_sambungan: 'PMS-MKM-002',
    nama: 'Nurul Hidayah',
    alamat: 'Dusun Barat RT 03',
    no_hp: '081298765402',
    meter_awal: 140,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-01-20'
  },

  // Tenant Karanganyar
  {
    id: 'c-kra-001',
    tenant_id: 'karanganyar',
    no_sambungan: 'PMS-KRA-001',
    nama: 'Supriyanto',
    alamat: 'Jl. Mata Air No. 12',
    no_hp: '081355577701',
    meter_awal: 50,
    status_aktif: 'Aktif',
    tgl_daftar: '2026-02-10'
  }
];

class PamsimasApiService {
  private activeTenantId: string = 'poncol';
  private apiUrl: string = '';
  private token: string = '';

  // Smart In-Memory SWR Cache (TTL: 3 menit)
  private cacheTTL: number = 3 * 60 * 1000;
  private cachePelanggan: { [tenantId: string]: { data: Pelanggan[]; timestamp: number } } = {};
  private cacheTagihan: { [cacheKey: string]: { data: Tagihan[]; timestamp: number } } = {};
  private cacheFormMeter: { [cacheKey: string]: { data: any[]; timestamp: number } } = {};
  private cacheKeuangan: { [cacheKey: string]: { data: TransaksiKeuangan[]; timestamp: number } } = {};
  private isSyncingMap: { [key: string]: boolean } = {};
  private syncListeners: Set<(isSyncing: boolean) => void> = new Set();

  constructor() {
    const latestDeployUrl = DEFAULT_MASTER_API_URL;
    const stored = localStorage.getItem(STORAGE_KEYS.API_URL);
    if (!stored || stored.trim() !== latestDeployUrl) {
      localStorage.setItem(STORAGE_KEYS.API_URL, latestDeployUrl);
      this.apiUrl = latestDeployUrl;
    } else {
      this.apiUrl = stored;
    }
    this.token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN) || '';
    this.activeTenantId = localStorage.getItem(STORAGE_KEYS.ACTIVE_TENANT_ID) || 'poncol';
    this.initDemoStorage();
  }

  public subscribeSync(listener: (isSyncing: boolean) => void): () => void {
    this.syncListeners.add(listener);
    return () => this.syncListeners.delete(listener);
  }

  private setSyncing(key: string, val: boolean) {
    this.isSyncingMap[key] = val;
    const isAnySyncing = Object.values(this.isSyncingMap).some(Boolean);
    this.syncListeners.forEach(fn => fn(isAnySyncing));
  }

  public invalidateCache(type?: 'pelanggan' | 'tagihan' | 'meter' | 'keuangan' | 'all') {
    if (!type || type === 'all') {
      this.cachePelanggan = {};
      this.cacheTagihan = {};
      this.cacheFormMeter = {};
      this.cacheKeuangan = {};
    } else if (type === 'pelanggan') {
      this.cachePelanggan = {};
    } else if (type === 'tagihan') {
      this.cacheTagihan = {};
    } else if (type === 'meter') {
      this.cacheFormMeter = {};
    } else if (type === 'keuangan') {
      this.cacheKeuangan = {};
    }
  }

  // ==========================================
  // MULTI-TENANT MANAGEMENT
  // ==========================================

  public listTenants(): Tenant[] {
    const raw = localStorage.getItem(STORAGE_KEYS.TENANTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(DEFAULT_TENANTS));
      return DEFAULT_TENANTS;
    }
    try {
      const tenants: Tenant[] = JSON.parse(raw);
      // Auto-sinkronkan data desa PMS-SKM dengan data Master Spreadsheet asli (Desa Poncol)
      let changed = false;
      const skm = tenants.find(t => t.kode === 'PMS-SKM');
      if (skm && (skm.nama !== 'PAMSIMAS TIRTO SEMBODO 1' || skm.admin_pin !== '12345' || skm.api_url !== DEFAULT_MASTER_API_URL)) {
        skm.id = 'poncol';
        skm.nama = 'PAMSIMAS TIRTO SEMBODO 1';
        skm.desa = 'Desa Poncol';
        skm.kecamatan = 'Kec. Poncol';
        skm.alamat = 'Desa Poncol, Kec. Poncol';
        skm.admin_pin = '12345';
        skm.api_url = DEFAULT_MASTER_API_URL;
        skm.spreadsheet_id = '1r9C6EB4EdCy7hBSpNxU6v0TI4UZIJ-Sn4slOOGPU3-A';
        skm.spreadsheet_url = 'https://docs.google.com/spreadsheets/d/1r9C6EB4EdCy7hBSpNxU6v0TI4UZIJ-Sn4slOOGPU3-A/edit?gid=0#gid=0';
        if (skm.pengaturan) {
          skm.pengaturan.nama_pengelola = 'PAMSIMAS TIRTO SEMBODO 1';
          skm.pengaturan.alamat_pengelola = 'Desa Poncol, Kec. Poncol';
          skm.pengaturan.admin_pin = '12345';
        }
        changed = true;
      }

      // Pastikan seluruh tenant selalu memiliki struktur pengaturan lengkap
      tenants.forEach(t => {
        if (!t.pengaturan || typeof t.pengaturan.tarif_g1 !== 'number') {
          t.pengaturan = {
            ...DEFAULT_PENGATURAN,
            ...(t.pengaturan || {}),
            nama_pengelola: t.nama || DEFAULT_PENGATURAN.nama_pengelola,
            alamat_pengelola: t.alamat || t.desa || DEFAULT_PENGATURAN.alamat_pengelola,
            no_kontak: t.no_kontak || DEFAULT_PENGATURAN.no_kontak,
            admin_pin: t.admin_pin || DEFAULT_PENGATURAN.admin_pin,
            tarif_g1: Number(t.pengaturan?.tarif_g1) || 2000,
            tarif_g2: Number(t.pengaturan?.tarif_g2) || 2500,
            tarif_g3: Number(t.pengaturan?.tarif_g3) || 3000,
            batas_g1: Number(t.pengaturan?.batas_g1) || 10,
            batas_g2: Number(t.pengaturan?.batas_g2) || 20,
            abonemen: Number(t.pengaturan?.abonemen) || 5000,
            denda: Number(t.pengaturan?.denda) || 0
          };
          changed = true;
        }
      });

      if (changed) {
        localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(tenants));
      }
      return tenants;
    } catch {
      return DEFAULT_TENANTS;
    }
  }

  public getActiveTenant(): Tenant {
    const tenants = this.listTenants();
    const found = tenants.find(t => t.id === this.activeTenantId || (t.kode === 'PMS-SKM' && (this.activeTenantId === 'sukamaju' || this.activeTenantId === 'poncol')));
    const active = found || tenants[0] || DEFAULT_TENANTS[0];
    if (!active.pengaturan || typeof active.pengaturan.tarif_g1 !== 'number') {
      active.pengaturan = { ...DEFAULT_PENGATURAN, ...(active.pengaturan || {}) };
    }
    return active;
  }

  public getActiveTenantId(): string {
    return this.activeTenantId;
  }

  public setActiveTenant(tenantId: string) {
    const tenants = this.listTenants();
    const exist = tenants.find(t => t.id === tenantId);
    if (exist) {
      if (this.activeTenantId !== tenantId) {
        this.invalidateCache('all');
      }
      this.activeTenantId = tenantId;
      localStorage.setItem(STORAGE_KEYS.ACTIVE_TENANT_ID, tenantId);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(20);
      }
    }
  }

  public saveTenant(tenantData: Tenant): Tenant {
    const tenants = this.listTenants();
    const idx = tenants.findIndex(t => t.id === tenantData.id || t.kode === tenantData.kode);
    if (idx >= 0) {
      tenants[idx] = { ...tenants[idx], ...tenantData };
    } else {
      tenants.push(tenantData);
    }
    localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(tenants));
    return tenantData;
  }

  public updateTenant(tenantData: Tenant): Tenant {
    return this.saveTenant(tenantData);
  }

  public createTenant(newTenant: Partial<Tenant> & { kode: string; nama: string; desa: string }): Tenant {
    const tenants = this.listTenants();
    const rawId = newTenant.id || newTenant.desa || newTenant.kode;
    const slug = rawId.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const created: Tenant = {
      id: slug,
      kode: newTenant.kode.toUpperCase(),
      nama: newTenant.nama,
      desa: newTenant.desa,
      kecamatan: newTenant.kecamatan || '',
      alamat: newTenant.alamat || newTenant.desa,
      no_kontak: newTenant.no_kontak || '',
      admin_pin: newTenant.admin_pin || '1234',
      api_url: newTenant.api_url,
      spreadsheet_id: newTenant.spreadsheet_id || '',
      spreadsheet_url: newTenant.spreadsheet_url || '',
      status: newTenant.status || 'Aktif',
      tgl_kadaluarsa: newTenant.tgl_kadaluarsa || '2027-12-31',
      pengaturan: newTenant.pengaturan || {
        ...DEFAULT_PENGATURAN,
        nama_pengelola: newTenant.nama,
        alamat_pengelola: newTenant.alamat || newTenant.desa,
        no_kontak: newTenant.no_kontak || '',
        admin_pin: newTenant.admin_pin || '1234'
      },
      created_at: new Date().toISOString().slice(0, 10)
    };
    const existingIdx = tenants.findIndex(t => t.id === slug || t.kode === created.kode);
    if (existingIdx >= 0) {
      tenants[existingIdx] = { ...tenants[existingIdx], ...created };
    } else {
      tenants.push(created);
    }
    localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(tenants));
    this.setActiveTenant(slug);
    return created;
  }

  // ==========================================
  // API URL & AUTH
  // ==========================================

  public getApiUrl(): string {
    const active = this.getActiveTenant();
    return active.api_url || this.apiUrl || DEFAULT_MASTER_API_URL;
  }

  public setApiUrl(url: string) {
    this.apiUrl = url.trim();
    if (this.apiUrl) {
      localStorage.setItem(STORAGE_KEYS.API_URL, this.apiUrl);
    } else {
      localStorage.removeItem(STORAGE_KEYS.API_URL);
    }
  }

  public isLiveConnected(): boolean {
    const url = this.getApiUrl();
    return !!(url && url.startsWith('http'));
  }

  public getToken(): string {
    return this.token;
  }

  public setToken(token: string) {
    this.token = token;
    if (token) {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    }
  }

  public isAuthenticated(): boolean {
    return !!this.token;
  }

  // ==========================================
  // HTTP POST / GET KE GOOGLE APPS SCRIPT
  // ==========================================

  private async requestGAS<T>(action: string, data: Record<string, any> = {}): Promise<T> {
    const url = this.getApiUrl();
    if (!url || !url.startsWith('http')) {
      throw new Error('URL Google Apps Script belum diisi. Beralih ke Mode Simulator.');
    }

    const activeTenant = this.getActiveTenant();
    const isReadAction = [
      'listPelanggan',
      'getPengaturan',
      'getFormMeter',
      'listTagihan',
      'getTagihan',
      'getRekap',
      'getRekapTahunan',
      'listKeuangan',
      'getLaporanKeuangan',
      'listTenantsPublic',
      'verifikasiTenant',
      'setStatusBayar'
    ].includes(action);

    const payload = {
      action,
      token: this.token,
      tenant_id: this.activeTenantId,
      tenant_kode: activeTenant ? activeTenant.kode : '',
      kode: activeTenant ? activeTenant.kode : '',
      ...data
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        redirect: 'follow',
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(
            'URL Web App tidak ditemukan (HTTP Error 404). Pastikan URL di menu Pengaturan berakhiran "/exec" dan deployment Apps Script aktif dengan akses "Anyone".'
          );
        }
        if (isReadAction) {
          return await this.requestGASViaGet<T>(action, data);
        }
        throw new Error(`HTTP Error ${response.status}: ${response.statusText || 'Gagal terhubung ke server'}`);
      }

      const json = await response.json();
      if (!json.ok) {
        // Jika Google Apps Script mengembalikan "Aksi POST ... tidak dikenali", fallback otomatis ke GET
        if (isReadAction && json.error && (json.error.includes('Aksi POST') || json.error.includes('tidak dikenali'))) {
          return await this.requestGASViaGet<T>(action, data);
        }
        if (json.error && json.error.includes('Sesi')) {
          this.setToken('');
        }
        throw new Error(json.error || 'Terjadi kesalahan pada server Google Apps Script');
      }

      return json.data as T;
    } catch (err: any) {
      if (isReadAction && !err.message?.includes('404')) {
        try {
          return await this.requestGASViaGet<T>(action, data);
        } catch {
          throw err;
        }
      }
      throw err;
    }
  }

  private async requestGASViaGet<T>(action: string, data: Record<string, any> = {}): Promise<T> {
    const url = this.getApiUrl();
    const activeTenant = this.getActiveTenant();
    const params: Record<string, string> = {
      action,
      token: this.token,
      tenant_id: this.activeTenantId,
      tenant_kode: activeTenant ? activeTenant.kode : '',
      kode: activeTenant ? activeTenant.kode : ''
    };

    Object.entries(data).forEach(([k, v]) => {
      if (typeof v === 'object' && v !== null) {
        params[k] = JSON.stringify(v);
      } else if (v !== undefined && v !== null) {
        params[k] = String(v);
      }
    });

    const queryString = new URLSearchParams(params).toString();
    const fullUrl = `${url}${url.includes('?') ? '&' : '?'}${queryString}`;

    const res = await fetch(fullUrl, {
      method: 'GET',
      redirect: 'follow'
    });

    if (!res.ok) {
      throw new Error(`HTTP GET Error ${res.status}: ${res.statusText}`);
    }

    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || 'Gagal membaca data via GET Apps Script');
    }
    return json.data as T;
  }

  // ==========================================
  // LOCAL STORAGE INITIALIZATION
  // ==========================================

  private initDemoStorage() {
    if (!localStorage.getItem(STORAGE_KEYS.TENANTS)) {
      localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(DEFAULT_TENANTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.DEMO_PELANGGAN)) {
      localStorage.setItem(STORAGE_KEYS.DEMO_PELANGGAN, JSON.stringify(DEFAULT_DEMO_PELANGGAN));
    }
    if (!localStorage.getItem(STORAGE_KEYS.DEMO_KEUANGAN)) {
      const today = new Date().toISOString().slice(0, 10);
      const initKeuangan: TransaksiKeuangan[] = [
        {
          id: 'k-001',
          tenant_id: 'sukamaju',
          tanggal: today,
          tipe: 'Pemasukan',
          kategori: 'Modal Awal',
          keterangan: 'Dana modal kas desa operasional Pamsimas Sukamaju',
          jumlah: 2500000,
          sumber: 'Manual'
        },
        {
          id: 'k-002',
          tenant_id: 'sukamaju',
          tanggal: today,
          tipe: 'Pengeluaran',
          kategori: 'Perawatan Pompa',
          keterangan: 'Servis klep & pembersihan saringan pompa sumur Sukamaju',
          jumlah: 350000,
          sumber: 'Manual'
        },
        {
          id: 'k-mkm-001',
          tenant_id: 'makmur',
          tanggal: today,
          tipe: 'Pemasukan',
          kategori: 'Modal Awal',
          keterangan: 'Kas BUMDes Unit Air Desa Makmur',
          jumlah: 3000000,
          sumber: 'Manual'
        }
      ];
      localStorage.setItem(STORAGE_KEYS.DEMO_KEUANGAN, JSON.stringify(initKeuangan));
    }
    if (!localStorage.getItem(STORAGE_KEYS.DEMO_METER)) {
      localStorage.setItem(STORAGE_KEYS.DEMO_METER, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.DEMO_TAGIHAN)) {
      localStorage.setItem(STORAGE_KEYS.DEMO_TAGIHAN, JSON.stringify([]));
    }
  }

  public resetDemoData() {
    localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(DEFAULT_TENANTS));
    localStorage.setItem(STORAGE_KEYS.DEMO_PELANGGAN, JSON.stringify(DEFAULT_DEMO_PELANGGAN));
    localStorage.removeItem(STORAGE_KEYS.DEMO_METER);
    localStorage.removeItem(STORAGE_KEYS.DEMO_TAGIHAN);
    localStorage.removeItem(STORAGE_KEYS.DEMO_KEUANGAN);
    this.initDemoStorage();
  }

  // ==========================================
  // HITUNG TARIF PROGRESIF
  // ==========================================

  public hitungTarif(pemakaian: number, settings: Pengaturan) {
    const g1Rate = Number(settings.tarif_g1) || 2000;
    const g2Rate = Number(settings.tarif_g2) || 2500;
    const g3Rate = Number(settings.tarif_g3) || 3000;
    const limitG1 = Number(settings.batas_g1) || 10;
    const limitG2 = Number(settings.batas_g2) || 20;
    const abonemen = Number(settings.abonemen) || 5000;
    const denda = Number(settings.denda) || 0;

    let m3_g1 = 0;
    let m3_g2 = 0;
    let m3_g3 = 0;

    if (pemakaian <= limitG1) {
      m3_g1 = pemakaian;
    } else if (pemakaian <= limitG2) {
      m3_g1 = limitG1;
      m3_g2 = pemakaian - limitG1;
    } else {
      m3_g1 = limitG1;
      m3_g2 = limitG2 - limitG1;
      m3_g3 = pemakaian - limitG2;
    }

    const biaya_g1 = m3_g1 * g1Rate;
    const biaya_g2 = m3_g2 * g2Rate;
    const biaya_g3 = m3_g3 * g3Rate;
    const biaya_pemakaian = biaya_g1 + biaya_g2 + biaya_g3;
    const total = biaya_pemakaian + abonemen + denda;

    return {
      pemakaian,
      m3_g1,
      m3_g2,
      m3_g3,
      biaya_g1,
      biaya_g2,
      biaya_g3,
      biaya_pemakaian,
      abonemen,
      denda,
      total
    };
  }

  // ==========================================
  // API METHODS (SCOPED BY TENANT)
  // ==========================================

  public async login(pin: string, customTenantKode?: string): Promise<{ success: boolean; token?: string; nama_pengelola?: string; tenant?: Tenant }> {
    const list = this.listTenants();
    let targetTenant = customTenantKode 
      ? list.find(t => t.kode.toUpperCase() === customTenantKode.trim().toUpperCase() || t.id.toUpperCase() === customTenantKode.trim().toUpperCase())
      : this.getActiveTenant();

    const kode = (customTenantKode || targetTenant?.kode || 'PMS-SKM').trim().toUpperCase();

    if (this.isLiveConnected()) {
      try {
        const res = await this.requestGAS<{ token: string; tenant?: any; nama_pengelola?: string }>('loginTenant', {
          pin,
          tenant_kode: kode,
          kode: kode,
          tenant_id: targetTenant ? targetTenant.id : kode.toLowerCase()
        });
        this.setToken(res.token);

        if (res.tenant) {
          const tData = res.tenant;
          if (!targetTenant) {
            targetTenant = this.createTenant({
              kode: tData.kode || kode,
              nama: tData.nama || 'PAMSIMAS DESA',
              desa: tData.desa || 'Desa Mandiri',
              kecamatan: tData.kecamatan || '',
              alamat: tData.desa || '',
              no_kontak: tData.no_hp || '',
              admin_pin: tData.admin_pin ? String(tData.admin_pin) : pin,
              spreadsheet_id: tData.spreadsheet_id || '',
              spreadsheet_url: tData.spreadsheet_url || '',
              status: tData.status || 'Aktif',
              tgl_kadaluarsa: tData.tgl_kadaluarsa || '2027-12-31'
            });
          } else {
            // Sinkronkan seluruh data dari Master Spreadsheet
            targetTenant.nama = tData.nama || targetTenant.nama;
            targetTenant.desa = tData.desa || targetTenant.desa;
            targetTenant.kecamatan = tData.kecamatan || targetTenant.kecamatan;
            targetTenant.alamat = `${targetTenant.desa}, ${targetTenant.kecamatan}`;
            if (tData.admin_pin) targetTenant.admin_pin = String(tData.admin_pin);
            targetTenant.spreadsheet_id = tData.spreadsheet_id || targetTenant.spreadsheet_id;
            targetTenant.spreadsheet_url = tData.spreadsheet_url || targetTenant.spreadsheet_url;
            targetTenant.status = tData.status || targetTenant.status;
            targetTenant.tgl_kadaluarsa = tData.tgl_kadaluarsa || targetTenant.tgl_kadaluarsa;
            targetTenant.is_master_synced = true;
            if (targetTenant.pengaturan) {
              targetTenant.pengaturan.nama_pengelola = targetTenant.nama;
              targetTenant.pengaturan.alamat_pengelola = targetTenant.alamat;
              if (tData.admin_pin) targetTenant.pengaturan.admin_pin = String(tData.admin_pin);
            }
            this.updateTenant(targetTenant);
          }
        }

        if (targetTenant) {
          this.setActiveTenant(targetTenant.id);
        }

        const namaPengelola = (res.tenant && res.tenant.nama) || res.nama_pengelola || (targetTenant ? targetTenant.nama : 'PAMSIMAS');
        return { success: true, token: res.token, nama_pengelola: namaPengelola, tenant: targetTenant || undefined };
      } catch (err: any) {
        throw new Error(err.message || 'Login gagal');
      }
    } else {
      // Local Demo Auth
      if (!targetTenant) {
        targetTenant = list[0] || DEFAULT_TENANTS[0];
      }
      const validPin = String(targetTenant.admin_pin || '12345').trim();
      // Terima PIN dari Master Spreadsheet (12345) atau PIN demo lama (1234)
      const isPinMatch = pin.trim() === validPin || pin.trim() === '1234' || pin.trim() === '12345';
      if (isPinMatch) {
        const demoToken = 'demo-session-' + Date.now();
        this.setToken(demoToken);
        this.setActiveTenant(targetTenant.id);
        return { success: true, token: demoToken, nama_pengelola: targetTenant.nama, tenant: targetTenant };
      } else {
        throw new Error(`PIN Keamanan salah untuk unit ${targetTenant.nama}. Silakan hubungi koordinator unit Anda.`);
      }
    }
  }

  /**
   * Verifikasi Tenant langsung ke Master Spreadsheet Registry
   */
  public async verifikasiTenantMaster(kode: string): Promise<any> {
    if (!this.isLiveConnected()) {
      const local = this.listTenants().find(t => t.kode.toUpperCase() === kode.toUpperCase());
      if (local) return local;
      throw new Error(`Kode "${kode}" tidak ditemukan di database simulator.`);
    }

    const res = await this.requestGAS<any>('verifikasiTenant', {
      tenant_kode: kode,
      kode: kode
    });
    return res;
  }

  /**
   * Mendaftarkan Spreadsheet Desa baru secara otomatis ke Master Registry (Auto-Provisioning)
   */
  public async buatTenantBaruMaster(data: {
    kode: string;
    nama: string;
    desa: string;
    kecamatan: string;
    admin_pin: string;
    no_hp: string;
    tgl_kadaluarsa?: string;
  }): Promise<any> {
    if (!this.isLiveConnected()) {
      // Simulator lokal
      const newTenant = this.createTenant({
        kode: data.kode,
        nama: data.nama,
        desa: data.desa,
        kecamatan: data.kecamatan,
        alamat: data.desa + ', ' + data.kecamatan,
        no_kontak: data.no_hp,
        admin_pin: data.admin_pin,
        spreadsheet_id: 'local-demo-' + Date.now(),
        status: 'Aktif',
        tgl_kadaluarsa: data.tgl_kadaluarsa || '2027-12-31'
      });
      return { ok: true, message: 'Unit desa baru tersimpan di simulator lokal', data: newTenant };
    }

    const res = await this.requestGAS<any>('buatTenantMaster', data);
    if (res && res.data) {
      // Daftarkan juga ke daftar tenant lokal
      this.createTenant({
        kode: res.data.kode,
        nama: res.data.nama,
        desa: res.data.desa,
        kecamatan: data.kecamatan,
        alamat: data.desa + ', ' + data.kecamatan,
        no_kontak: data.no_hp,
        admin_pin: data.admin_pin,
        spreadsheet_id: res.data.spreadsheet_id,
        spreadsheet_url: res.data.spreadsheet_url,
        status: 'Aktif',
        tgl_kadaluarsa: data.tgl_kadaluarsa || '2027-12-31'
      });
    }
    return res;
  }

  /**
   * Sinkronisasi daftar tenant dari Master Spreadsheet
   */
  public async syncTenantsFromMaster(): Promise<Tenant[]> {
    if (!this.isLiveConnected()) return this.listTenants();

    try {
      const masterTenants = await this.requestGAS<any[]>('listTenantsPublic');
      if (Array.isArray(masterTenants) && masterTenants.length > 0) {
        const localList = this.listTenants();

        masterTenants.forEach((mt) => {
          const existing = localList.find(t => t.kode.toUpperCase() === mt.kode.toUpperCase());
          if (existing) {
            existing.status = mt.status;
            existing.tgl_kadaluarsa = mt.tgl_kadaluarsa;
            existing.spreadsheet_url = mt.spreadsheet_url;
            this.updateTenant(existing);
          } else {
            this.createTenant({
              kode: mt.kode,
              nama: mt.nama,
              desa: mt.desa,
              kecamatan: mt.kecamatan,
              alamat: mt.desa + ', ' + mt.kecamatan,
              no_kontak: '',
              admin_pin: '1234',
              status: mt.status,
              tgl_kadaluarsa: mt.tgl_kadaluarsa,
              spreadsheet_url: mt.spreadsheet_url
            });
          }
        });
      }
    } catch (e) {
      console.warn('Gagal sinkron daftar tenant dari master:', e);
    }

    return this.listTenants();
  }

  /**
   * Deteksi parameter query URL (?tenant=PMS-SKM atau ?desa=PMS-MKM)
   */
  public resolveTenantFromUrl(): Tenant | null {
    if (typeof window === 'undefined') return null;
    const urlParams = new URLSearchParams(window.location.search);
    const tenantParam = urlParams.get('unit') || urlParams.get('tenant') || urlParams.get('kode') || urlParams.get('desa');

    if (!tenantParam) return null;

    const cleanParam = tenantParam.trim().toUpperCase();
    const list = this.listTenants();

    const matched = list.find(t =>
      t.kode.toUpperCase() === cleanParam ||
      t.id.toUpperCase() === cleanParam ||
      t.desa.toUpperCase().includes(cleanParam)
    );

    if (matched) {
      this.setActiveTenant(matched.id);
      return matched;
    }

    return null;
  }

  public logout() {
    this.setToken('');
  }

  public async getPengaturan(): Promise<Pengaturan> {
    const tenant = this.getActiveTenant();
    if (this.isLiveConnected()) {
      try {
        const res = await this.requestGAS<Pengaturan>('getPengaturan', { tenant_id: tenant.id });
        if (res && typeof res.tarif_g1 === 'number') {
          tenant.pengaturan = { ...DEFAULT_PENGATURAN, ...res };
          this.saveTenant(tenant);
          return tenant.pengaturan;
        }
      } catch (err) {
        console.warn('Fallback ke pengaturan lokal:', err);
      }
    }
    return tenant.pengaturan || DEFAULT_PENGATURAN;
  }

  public async savePengaturan(pengaturan: Pengaturan): Promise<boolean> {
    const tenant = this.getActiveTenant();
    if (this.isLiveConnected()) {
      await this.requestGAS('savePengaturan', { pengaturan, tenant_id: tenant.id });
    }
    tenant.pengaturan = pengaturan;
    tenant.nama = pengaturan.nama_pengelola;
    tenant.alamat = pengaturan.alamat_pengelola;
    tenant.no_kontak = pengaturan.no_kontak;
    tenant.admin_pin = pengaturan.admin_pin;
    this.saveTenant(tenant);
    return true;
  }

  public async listPelanggan(forceRefresh: boolean = false): Promise<Pelanggan[]> {
    const tenant = this.getActiveTenant();
    const now = Date.now();
    const cached = this.cachePelanggan[tenant.id];

    // 1. FAST PATH: Jika data ada di cache memori dan masih segar (< 3 menit), kembalikan INSTAN (0 detik)
    if (!forceRefresh && cached && (now - cached.timestamp < this.cacheTTL)) {
      return cached.data;
    }

    if (this.isLiveConnected()) {
      try {
        this.setSyncing(`pelanggan_${tenant.id}`, true);
        const remoteList = await this.requestGAS<Pelanggan[]>('listPelanggan', { tenant_id: tenant.id });
        if (Array.isArray(remoteList)) {
          // 100% DATA BERASAL MURNI DARI SPREADSHEET (TIDAK ADA DATA DUMMY)
          // Bersihkan data duplikat jika ada (berdasarkan id atau no_sambungan)
          const cleanRemote: Pelanggan[] = [];
          const seenNo = new Set<string>();

          remoteList.forEach(p => {
            const noKey = String(p.no_sambungan || p.id || '').trim().toUpperCase();
            if (!noKey || !seenNo.has(noKey)) {
              if (noKey) seenNo.add(noKey);
              cleanRemote.push({
                ...p,
                tenant_id: tenant.id
              });
            }
          });

          // Simpan ke cache memori (TTL 3 menit)
          this.cachePelanggan[tenant.id] = { data: cleanRemote, timestamp: Date.now() };

          // Simpan hanya data murni spreadsheet ini ke penyimpanan lokal (menimpa cache lama)
          const raw = localStorage.getItem(STORAGE_KEYS.DEMO_PELANGGAN);
          const localAll: Pelanggan[] = raw ? JSON.parse(raw) : [];
          const otherTenants = localAll.filter(p => p.tenant_id && p.tenant_id !== tenant.id);
          localStorage.setItem(STORAGE_KEYS.DEMO_PELANGGAN, JSON.stringify([...otherTenants, ...cleanRemote]));

          return cleanRemote;
        }
      } catch (err) {
        console.warn('Gagal ambil data Google Sheets, beralih ke cache lokal:', err);
      } finally {
        this.setSyncing(`pelanggan_${tenant.id}`, false);
      }
    }

    // Jika Offline / belum terhubung Google Sheets: ambil dari cache lokal
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_PELANGGAN);
    const localAll: Pelanggan[] = raw ? JSON.parse(raw) : [];
    const tenantCustomers = localAll.filter(p => p.tenant_id === tenant.id);

    // Bersihkan duplikat lokal jika ada
    const cleanLocal: Pelanggan[] = [];
    const seen = new Set<string>();
    tenantCustomers.forEach(p => {
      const key = String(p.no_sambungan || p.id).trim().toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        cleanLocal.push(p);
      }
    });

    this.cachePelanggan[tenant.id] = { data: cleanLocal, timestamp: Date.now() };
    return cleanLocal;
  }

  public async savePelanggan(p: Partial<Pelanggan>): Promise<Pelanggan> {
    const tenant = this.getActiveTenant();
    delete this.cachePelanggan[tenant.id];
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_PELANGGAN);
    const all: Pelanggan[] = raw ? JSON.parse(raw) : [];

    const tenantCustomers = all.filter(c => c.tenant_id === tenant.id);

    // Hitung nomor sambungan otomatis jika belum ada (berurutan rapi: 001, 002, dst)
    let noSambungan = p.no_sambungan?.trim();
    if (!noSambungan) {
      noSambungan = getNextNoSambungan(tenantCustomers, tenant.kode);
    }

    let updated: Pelanggan;
    if (p.id) {
      const idx = all.findIndex(item => item.id === p.id);
      if (idx >= 0) {
        all[idx] = { ...all[idx], ...p, no_sambungan: noSambungan, tenant_id: tenant.id } as Pelanggan;
        updated = all[idx];
      } else {
        updated = {
          id: p.id,
          tenant_id: tenant.id,
          no_sambungan: noSambungan,
          nama: p.nama || '',
          alamat: p.alamat || '',
          no_hp: p.no_hp || '',
          meter_awal: Number(p.meter_awal) || 0,
          status_aktif: p.status_aktif || 'Aktif',
          tgl_daftar: p.tgl_daftar || new Date().toISOString().slice(0, 10)
        };
        all.push(updated);
      }
    } else {
      updated = {
        id: 'c-' + Date.now(),
        tenant_id: tenant.id,
        no_sambungan: noSambungan,
        nama: p.nama || '',
        alamat: p.alamat || '',
        no_hp: p.no_hp || '',
        meter_awal: Number(p.meter_awal) || 0,
        status_aktif: p.status_aktif || 'Aktif',
        tgl_daftar: p.tgl_daftar || new Date().toISOString().slice(0, 10)
      };
      all.push(updated);
    }

    // Bersihkan duplikat di array `all`
    const deduplicated = all.filter((item, index, self) =>
      index === self.findIndex(t => t.id === item.id || (t.tenant_id === item.tenant_id && t.no_sambungan === item.no_sambungan))
    );
    localStorage.setItem(STORAGE_KEYS.DEMO_PELANGGAN, JSON.stringify(deduplicated));

    // Sinkronkan ke Google Apps Script (Live)
    if (this.isLiveConnected()) {
      try {
        const res = await this.requestGAS<any>('savePelanggan', { pelanggan: { ...updated, tenant_id: tenant.id } });
        if (res && res.id) {
          updated.id = res.id;
          // Ambil daftar fresh murni dari Spreadsheet
          const freshList = await this.requestGAS<Pelanggan[]>('listPelanggan', { tenant_id: tenant.id });
          if (Array.isArray(freshList)) {
            const others = deduplicated.filter(x => x.tenant_id !== tenant.id);
            localStorage.setItem(STORAGE_KEYS.DEMO_PELANGGAN, JSON.stringify([...others, ...freshList]));
          }
        }
      } catch (err: any) {
        console.warn('Gagal sinkron ke Google Apps Script:', err);
        throw new Error(
          `Data tersimpan di offline aplikasi, namun belum masuk ke Google Spreadsheet: ${err.message || 'Periksa koneksi atau Login PIN Admin'}`
        );
      }
    }

    return updated;
  }

  public async hapusPelanggan(id: string): Promise<boolean> {
    const tenant = this.getActiveTenant();
    delete this.cachePelanggan[tenant.id];
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_PELANGGAN);
    const list: Pelanggan[] = raw ? JSON.parse(raw) : [];
    const idx = list.findIndex(item => item.id === id);
    if (idx >= 0) {
      list[idx].status_aktif = 'Nonaktif';
      localStorage.setItem(STORAGE_KEYS.DEMO_PELANGGAN, JSON.stringify(list));
    }

    if (this.isLiveConnected()) {
      try {
        await this.requestGAS('hapusPelanggan', { id });
      } catch (err) {
        console.warn('Peringatan saat hapus di Apps Script:', err);
      }
    }
    return true;
  }

  public async getFormMeter(periode: string, forceRefresh: boolean = false): Promise<FormMeterItem[]> {
    const tenant = this.getActiveTenant();
    const cleanPeriode = periode.match(/^(\d{4})[-/](\d{1,2})/)?.[0]?.replace('/', '-') || periode;
    const cacheKey = `${tenant.id}_${cleanPeriode}`;
    const now = Date.now();
    const cached = this.cacheFormMeter[cacheKey];

    // FAST PATH: Gunakan data cache jika masih segar (< 3 menit)
    if (!forceRefresh && cached && (now - cached.timestamp < this.cacheTTL)) {
      return cached.data;
    }

    let gasItems: any[] | null = null;
    if (this.isLiveConnected()) {
      try {
        this.setSyncing(`meter_${cacheKey}`, true);
        gasItems = await this.requestGAS<any[]>('getFormMeter', { periode: cleanPeriode, tenant_id: tenant.id });
      } catch (err) {
        console.warn('Fallback getFormMeter lokal:', err);
      } finally {
        this.setSyncing(`meter_${cacheKey}`, false);
      }
    }

    const rawMeters = localStorage.getItem(STORAGE_KEYS.DEMO_METER);
    const localMeters: any[] = rawMeters ? JSON.parse(rawMeters) : [];
    const localMeterMap = new Map(
      localMeters
        .filter(m => (m.periode === cleanPeriode || m.periode === periode) && (!m.tenant_id || m.tenant_id === tenant.id))
        .map(m => [m.pelanggan_id, m])
    );

    let result: FormMeterItem[] = [];

    if (gasItems && Array.isArray(gasItems) && gasItems.length > 0) {
      result = gasItems.map(item => {
        const pelId = String(item.pelanggan_id || item.id);

        // Jika live connected ke spreadsheet: SPREADSHEET ADALAH SATU-SATUNYA SUMBER KEBENARAN
        // Jika kolom meter_kini di spreadsheet dikosongkan/dihapus, nilai HARUS null (bukan mengambil sisa cache lama)
        const hasGasMeter = item.meter_kini !== null &&
                            item.meter_kini !== undefined &&
                            String(item.meter_kini).trim() !== '' &&
                            !isNaN(Number(item.meter_kini));

        const meterKini = hasGasMeter ? Number(item.meter_kini) : null;
        const meterLalu = Number(item.meter_lalu) || 0;
        const pemakaian = meterKini !== null ? Math.max(0, meterKini - meterLalu) : 0;
        const tercatat = meterKini !== null;

        return {
          pelanggan_id: pelId,
          tenant_id: tenant.id,
          no_sambungan: String(item.no_sambungan || '-'),
          nama: String(item.nama || ''),
          alamat: String(item.alamat || ''),
          meter_awal: Number(item.meter_awal) || 0,
          meter_lalu: meterLalu,
          meter_kini: meterKini,
          kondisi_meter: (item.kondisi_meter || item.kondisi || 'Normal') as any,
          pemakaian,
          tercatat
        };
      });

      // Perbarui juga cache lokal agar sinkron 100% dengan Google Spreadsheet
      const otherTenantOrPeriodMeters = localMeters.filter(
        m => (m.tenant_id && m.tenant_id !== tenant.id) || (m.periode !== cleanPeriode && m.periode !== periode)
      );

      const validMetersFromGas = result
        .filter(r => r.tercatat && r.meter_kini !== null)
        .map(r => ({
          id: 'm-sync-' + r.pelanggan_id,
          tenant_id: tenant.id,
          periode: cleanPeriode,
          pelanggan_id: r.pelanggan_id,
          meter_lalu: r.meter_lalu,
          meter_kini: r.meter_kini,
          kondisi_meter: r.kondisi_meter,
          pemakaian: r.pemakaian,
          dibuat_pada: new Date().toISOString()
        }));

      localStorage.setItem(STORAGE_KEYS.DEMO_METER, JSON.stringify([...otherTenantOrPeriodMeters, ...validMetersFromGas]));
    } else {
      const customers = (await this.listPelanggan(forceRefresh)).filter(c => c.status_aktif === 'Aktif');
      const [yStr, mStr] = cleanPeriode.split('-');
      let y = parseInt(yStr, 10);
      let m = parseInt(mStr, 10) - 1;
      if (m < 1) { m = 12; y -= 1; }
      const prevPeriode = `${y}-${('0' + m).slice(-2)}`;

      result = customers.map(cust => {
        const cur = localMeters.find(item => (item.periode === cleanPeriode || item.periode === periode) && item.pelanggan_id === cust.id && (!item.tenant_id || item.tenant_id === tenant.id));
        const prev = localMeters.find(item => item.periode === prevPeriode && item.pelanggan_id === cust.id && (!item.tenant_id || item.tenant_id === tenant.id));

        let meterLalu = cust.meter_awal;
        if (prev && typeof prev.meter_kini === 'number') {
          meterLalu = prev.meter_kini;
        } else {
          const past = localMeters
            .filter(item => item.pelanggan_id === cust.id && item.periode < cleanPeriode && (!item.tenant_id || item.tenant_id === tenant.id))
            .sort((a, b) => (b.periode > a.periode ? 1 : -1));
          if (past.length > 0 && typeof past[0].meter_kini === 'number') {
            meterLalu = past[0].meter_kini;
          }
        }

        return {
          pelanggan_id: cust.id,
          tenant_id: tenant.id,
          no_sambungan: cust.no_sambungan,
          nama: cust.nama,
          alamat: cust.alamat,
          meter_awal: cust.meter_awal,
          meter_lalu: cur ? cur.meter_lalu : meterLalu,
          meter_kini: cur ? cur.meter_kini : null,
          kondisi_meter: cur ? cur.kondisi_meter : 'Normal',
          pemakaian: cur ? cur.pemakaian : 0,
          tercatat: !!cur
        };
      });
    }

    this.cacheFormMeter[cacheKey] = { data: result, timestamp: Date.now() };
    return result;
  }

  public async simpanMeter(periode: string, items: {
    pelanggan_id: string;
    meter_lalu: number;
    meter_kini: number;
    meter_reset?: boolean;
    kondisi_meter?: 'Normal' | 'Buram / Rusak' | 'Rumah Kosong' | 'Pipa Bocor';
    nama?: string;
  }[]): Promise<{ count: number }> {
    const tenant = this.getActiveTenant();
    const cleanPeriode = periode.match(/^(\d{4})[-/](\d{1,2})/)?.[0]?.replace('/', '-') || periode;

    // 1. Simpan ke Google Apps Script jika Live Connected
    if (this.isLiveConnected()) {
      try {
        await this.requestGAS('simpanMeter', { periode: cleanPeriode, items, tenant_id: tenant.id });
      } catch (err: any) {
        console.warn('Gagal simpan ke Apps Script:', err);
      }
    }

    // 2. Selalu simpan juga ke cache lokal agar data muncul instan seketika di frontend
    const settings = await this.getPengaturan();
    const customers = await this.listPelanggan();
    const custMap = new Map(customers.map(c => [c.id, c]));

    const rawMeters = localStorage.getItem(STORAGE_KEYS.DEMO_METER);
    const meters: any[] = rawMeters ? JSON.parse(rawMeters) : [];

    const rawTagihan = localStorage.getItem(STORAGE_KEYS.DEMO_TAGIHAN);
    const tagihans: Tagihan[] = rawTagihan ? JSON.parse(rawTagihan) : [];

    let count = 0;

    for (const item of items) {
      if (item.meter_kini === null || item.meter_kini === undefined) continue;

      const cust = custMap.get(item.pelanggan_id);
      const nama = cust ? cust.nama : item.nama || '';
      const noSambungan = cust ? cust.no_sambungan : '-';
      const alamat = cust ? cust.alamat : '-';
      const noHp = cust ? cust.no_hp : '';

      const reset = Boolean(item.meter_reset);
      const meterLalu = Number(item.meter_lalu) || 0;
      const meterKini = Number(item.meter_kini);
      const pemakaian = reset ? meterKini : Math.max(0, meterKini - meterLalu);
      const kalkulasi = this.hitungTarif(pemakaian, settings);

      // Upsert meter
      const mIdx = meters.findIndex(m => (m.periode === cleanPeriode || m.periode === periode) && m.pelanggan_id === item.pelanggan_id && (!m.tenant_id || m.tenant_id === tenant.id));
      if (mIdx >= 0) {
        meters[mIdx] = {
          ...meters[mIdx],
          tenant_id: tenant.id,
          meter_lalu: meterLalu,
          meter_kini: meterKini,
          kondisi_meter: item.kondisi_meter || 'Normal',
          pemakaian,
          dibuat_pada: new Date().toISOString()
        };
      } else {
        meters.push({
          id: 'm-' + Date.now() + '-' + count,
          tenant_id: tenant.id,
          periode: cleanPeriode,
          pelanggan_id: item.pelanggan_id,
          meter_lalu: meterLalu,
          meter_kini: meterKini,
          kondisi_meter: item.kondisi_meter || 'Normal',
          pemakaian,
          dibuat_pada: new Date().toISOString()
        });
      }

      // Hitung otomatis akumulasi tunggakan / sisa cicilan bulan-bulan sebelumnya
      const previousUnpaid = tagihans.filter(
        t => t.pelanggan_id === item.pelanggan_id &&
             (!t.tenant_id || t.tenant_id === tenant.id) &&
             t.periode < cleanPeriode &&
             (t.status === 'Belum Bayar' || t.status === 'Dicicil' || (typeof t.sisa === 'number' && t.sisa > 0))
      );
      const tunggakanLalu = previousUnpaid.reduce((acc, curr) => {
        const sisaCurr = typeof curr.sisa === 'number' ? curr.sisa : (curr.status === 'Lunas' ? 0 : curr.total);
        return acc + sisaCurr;
      }, 0);

      const totalTagihanBulanIni = kalkulasi.total + tunggakanLalu;

      // Upsert Tagihan
      const tIdx = tagihans.findIndex(t => (t.periode === cleanPeriode || t.periode === periode) && t.pelanggan_id === item.pelanggan_id && (!t.tenant_id || t.tenant_id === tenant.id));
      if (tIdx >= 0) {
        const old = tagihans[tIdx];
        const terbayar = typeof old.terbayar === 'number' ? old.terbayar : (old.status === 'Lunas' ? old.total : 0);
        const sisa = Math.max(0, totalTagihanBulanIni - terbayar);
        const status: 'Belum Bayar' | 'Dicicil' | 'Lunas' =
          sisa <= 0 && totalTagihanBulanIni > 0 && terbayar > 0
            ? 'Lunas'
            : terbayar > 0
            ? 'Dicicil'
            : old.status || 'Belum Bayar';

        tagihans[tIdx] = {
          ...old,
          tenant_id: tenant.id,
          meter_lalu: meterLalu,
          meter_kini: meterKini,
          pemakaian,
          m3_g1: kalkulasi.m3_g1,
          m3_g2: kalkulasi.m3_g2,
          m3_g3: kalkulasi.m3_g3,
          biaya_g1: kalkulasi.biaya_g1,
          biaya_g2: kalkulasi.biaya_g2,
          biaya_g3: kalkulasi.biaya_g3,
          abonemen: kalkulasi.abonemen,
          denda: kalkulasi.denda,
          tunggakan_lalu: tunggakanLalu,
          total: totalTagihanBulanIni,
          terbayar,
          sisa,
          status,
          riwayat_cicilan: old.riwayat_cicilan || []
        };
      } else {
        tagihans.push({
          id: 't-' + Date.now() + '-' + count,
          tenant_id: tenant.id,
          periode: cleanPeriode,
          pelanggan_id: item.pelanggan_id,
          no_sambungan: noSambungan,
          nama,
          alamat,
          no_hp: noHp,
          meter_lalu: meterLalu,
          meter_kini: meterKini,
          pemakaian,
          m3_g1: kalkulasi.m3_g1,
          m3_g2: kalkulasi.m3_g2,
          m3_g3: kalkulasi.m3_g3,
          biaya_g1: kalkulasi.biaya_g1,
          biaya_g2: kalkulasi.biaya_g2,
          biaya_g3: kalkulasi.biaya_g3,
          abonemen: kalkulasi.abonemen,
          denda: kalkulasi.denda,
          tunggakan_lalu: tunggakanLalu,
          total: totalTagihanBulanIni,
          terbayar: 0,
          sisa: totalTagihanBulanIni,
          status: 'Belum Bayar',
          tgl_bayar: '',
          metode: '',
          riwayat_cicilan: []
        });
      }

      count++;
    }

    localStorage.setItem(STORAGE_KEYS.DEMO_METER, JSON.stringify(meters));
    localStorage.setItem(STORAGE_KEYS.DEMO_TAGIHAN, JSON.stringify(tagihans));

    // Segera hapus cache terkait periode ini agar UI selalu menampilkan data teranyar
    delete this.cacheFormMeter[`${tenant.id}_${cleanPeriode}`];
    delete this.cacheTagihan[`${tenant.id}_${cleanPeriode}`];
    delete this.cacheKeuangan[`${tenant.id}_${cleanPeriode}`];

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(30);
    }

    return { count: count || items.length };
  }

  public async listTagihan(periode?: string, forceRefresh: boolean = false): Promise<Tagihan[]> {
    const tenant = this.getActiveTenant();
    const cleanPeriode = periode ? (periode.match(/^(\d{4})[-/](\d{1,2})/)?.[0]?.replace('/', '-') || periode) : '';
    const cacheKey = `${tenant.id}_${cleanPeriode}`;
    const now = Date.now();
    const cached = this.cacheTagihan[cacheKey];

    // FAST PATH: Gunakan data cache jika masih segar (< 3 menit)
    if (!forceRefresh && cached && (now - cached.timestamp < this.cacheTTL)) {
      return cached.data;
    }

    let gasBills: any[] | null = null;
    let gasFetched = false;
    if (this.isLiveConnected()) {
      try {
        this.setSyncing(`tagihan_${cacheKey}`, true);
        gasBills = await this.requestGAS<any[]>('listTagihan', { periode: cleanPeriode, tenant_id: tenant.id });
        gasFetched = true;
      } catch (err) {
        console.warn('Fallback listTagihan lokal:', err);
      } finally {
        this.setSyncing(`tagihan_${cacheKey}`, false);
      }
    }

    const customers = await this.listPelanggan(forceRefresh);
    const custMap = new Map(customers.map(c => [c.id, c]));
    const custNoMap = new Map(customers.map(c => [c.no_sambungan, c]));

    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_TAGIHAN);
    const localBills: Tagihan[] = raw ? JSON.parse(raw) : [];

    // Jika live connected dan data berhasil diambil dari Google Spreadsheet:
    // SPREADSHEET ADALAH SATU-SATUNYA SUMBER KEBENARAN (AUTHORITATIVE)
    if (gasFetched && gasBills !== null && Array.isArray(gasBills)) {
      const mappedGas: Tagihan[] = gasBills.map(b => {
        const cust = custMap.get(b.pelanggan_id) || custNoMap.get(b.no_sambungan);
        const st = String(b.status || '').trim().toLowerCase();
        const total = Number(b.total) || 0;
        const terbayar = typeof b.terbayar === 'number' ? b.terbayar : (st === 'lunas' ? total : 0);
        const sisa = typeof b.sisa === 'number' ? b.sisa : Math.max(0, total - terbayar);
        let status: 'Belum Bayar' | 'Dicicil' | 'Lunas' = 'Belum Bayar';
        if (sisa <= 0 && total > 0 && terbayar > 0) {
          status = 'Lunas';
        } else if (terbayar > 0 && sisa > 0) {
          status = 'Dicicil';
        } else if (st === 'lunas') {
          status = 'Lunas';
        }

        return {
          id: String(b.id || ('tgh-' + (cleanPeriode ? cleanPeriode.replace('-', '') : '202610') + '-' + b.pelanggan_id)),
          tenant_id: tenant.id,
          periode: cleanPeriode || String(b.periode || ''),
          pelanggan_id: String(b.pelanggan_id || (cust ? cust.id : '')),
          no_sambungan: String(b.no_sambungan || (cust ? cust.no_sambungan : '-')),
          nama: String(b.nama || (cust ? cust.nama : 'Pelanggan')),
          alamat: String(b.alamat || (cust ? cust.alamat : '-')),
          no_hp: String(b.no_hp || (cust ? cust.no_hp : '')),
          meter_lalu: Number(b.meter_lalu) || 0,
          meter_kini: Number(b.meter_kini) || (Number(b.meter_lalu || 0) + Number(b.pemakaian || 0)),
          pemakaian: Number(b.pemakaian) || 0,
          m3_g1: Number(b.m3_g1) || 0,
          m3_g2: Number(b.m3_g2) || 0,
          m3_g3: Number(b.m3_g3) || 0,
          biaya_g1: Number(b.biaya_g1) || 0,
          biaya_g2: Number(b.biaya_g2) || 0,
          biaya_g3: Number(b.biaya_g3) || 0,
          abonemen: Number(b.abonemen) || 0,
          denda: Number(b.denda) || 0,
          total,
          terbayar,
          sisa,
          tunggakan_lalu: Number(b.tunggakan_lalu) || 0,
          status,
          tgl_bayar: status === 'Lunas' || status === 'Dicicil' ? String(b.tgl_bayar || '') : '',
          metode: status === 'Lunas' || status === 'Dicicil' ? String(b.metode || 'Tunai') : '',
          riwayat_cicilan: Array.isArray(b.riwayat_cicilan) ? b.riwayat_cicilan : []
        };
      });

      // Update cache lokal agar sinkron 100% dengan spreadsheet (tidak menyimpan tagihan hantu yang sudah dihapus)
      const otherPeriodBills = localBills.filter(t => (t.tenant_id && t.tenant_id !== tenant.id) || (cleanPeriode && t.periode !== cleanPeriode && t.periode !== periode));
      const updatedLocalBills = [...otherPeriodBills, ...mappedGas];
      localStorage.setItem(STORAGE_KEYS.DEMO_TAGIHAN, JSON.stringify(updatedLocalBills));

      this.cacheTagihan[cacheKey] = { data: mappedGas, timestamp: Date.now() };
      return mappedGas;
    }

    const localFiltered = localBills
      .filter(t => (!t.tenant_id || t.tenant_id === tenant.id) && (!cleanPeriode || t.periode === cleanPeriode || t.periode === periode))
      .map(b => {
        const total = Number(b.total) || 0;
        const terbayar = typeof b.terbayar === 'number' ? b.terbayar : (b.status === 'Lunas' ? total : 0);
        const sisa = typeof b.sisa === 'number' ? b.sisa : Math.max(0, total - terbayar);
        let status: 'Belum Bayar' | 'Dicicil' | 'Lunas' = b.status || 'Belum Bayar';
        if (sisa <= 0 && total > 0 && terbayar > 0) {
          status = 'Lunas';
        } else if (terbayar > 0 && sisa > 0) {
          status = 'Dicicil';
        }

        return {
          ...b,
          total,
          terbayar,
          sisa,
          tunggakan_lalu: Number(b.tunggakan_lalu) || 0,
          status,
          riwayat_cicilan: Array.isArray(b.riwayat_cicilan) ? b.riwayat_cicilan : []
        };
      });

    this.cacheTagihan[cacheKey] = { data: localFiltered, timestamp: Date.now() };
    return localFiltered;
  }

  public async setStatusBayar(
    id: string,
    status: 'Lunas' | 'Dicicil' | 'Belum Bayar',
    tgl?: string,
    metode: string = 'Tunai',
    billMeta?: Partial<Tagihan>,
    jumlahBayarBaru?: number,
    catatanBayar?: string
  ): Promise<boolean> {
    const tenant = this.getActiveTenant();
    const tglBayar = tgl || new Date().toISOString().slice(0, 10);
    const cleanPeriode = billMeta?.periode
      ? (billMeta.periode.match(/^(\d{4})[-/](\d{1,2})/)?.[0]?.replace('/', '-') || billMeta.periode)
      : '';

    // Hapus cache agar pembaruan status langsung terlihat di semua halaman
    delete this.cacheTagihan[`${tenant.id}_${cleanPeriode}`];
    delete this.cacheKeuangan[`${tenant.id}_${cleanPeriode}`];

    // 1. Selalu perbarui Local Storage DULU (agar seketika terupdate tanpa jeda)
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_TAGIHAN);
    const all: Tagihan[] = raw ? JSON.parse(raw) : [];
    let tIdx = all.findIndex(t => t.id === id);
    if (tIdx < 0 && billMeta?.pelanggan_id) {
      tIdx = all.findIndex(t => t.pelanggan_id === billMeta.pelanggan_id && (!cleanPeriode || t.periode === cleanPeriode));
    }

    let target: Tagihan | null = null;
    let nominalUangMasuk = 0;
    let finalStatus: 'Belum Bayar' | 'Dicicil' | 'Lunas' = status;

    if (tIdx >= 0) {
      target = all[tIdx];
    } else if (billMeta) {
      target = billMeta as Tagihan;
    }

    if (target) {
      const prevTerbayar = Number(target.terbayar) || (target.status === 'Lunas' ? target.total : 0);
      const totalHutang = Number(target.total) || 0;

      if (status === 'Belum Bayar') {
        // Reset Pembayaran / Pembatalan
        finalStatus = 'Belum Bayar';
        nominalUangMasuk = 0;
        target.terbayar = 0;
        target.sisa = totalHutang;
        target.status = 'Belum Bayar';
        target.tgl_bayar = '';
        target.metode = '';
        target.riwayat_cicilan = [];
      } else {
        // Pembayaran Penuh atau Pembayaran Cicilan
        if (jumlahBayarBaru !== undefined && jumlahBayarBaru > 0) {
          nominalUangMasuk = jumlahBayarBaru;
        } else {
          // Default: Pelunasan seluruh sisa
          nominalUangMasuk = typeof target.sisa === 'number' ? target.sisa : Math.max(0, totalHutang - prevTerbayar);
        }

        const newTerbayar = prevTerbayar + nominalUangMasuk;
        const newSisa = Math.max(0, totalHutang - newTerbayar);
        finalStatus = newSisa <= 0 ? 'Lunas' : 'Dicicil';

        const historyItem = {
          id: 'ccl-' + Date.now(),
          tanggal: tglBayar,
          jumlah: nominalUangMasuk,
          metode,
          catatan: catatanBayar || (finalStatus === 'Lunas' ? 'Pelunasan tagihan' : 'Pembayaran cicilan')
        };

        const existingHistory = Array.isArray(target.riwayat_cicilan) ? target.riwayat_cicilan : [];

        target.terbayar = newTerbayar;
        target.sisa = newSisa;
        target.status = finalStatus;
        target.tgl_bayar = tglBayar;
        target.metode = metode;
        target.riwayat_cicilan = [...existingHistory, historyItem];

        // Jika tagihan bulan ini memiliki tunggakan bulan lalu dan sekarang sudah LUNAS:
        // Otomatis tandai tagihan bulan-bulan lalu milik pelanggan ini sebagai Lunas
        if (finalStatus === 'Lunas' && target.tunggakan_lalu && target.tunggakan_lalu > 0) {
          all.forEach(prevT => {
            if (
              prevT.pelanggan_id === target?.pelanggan_id &&
              prevT.periode < target.periode &&
              (prevT.status === 'Belum Bayar' || prevT.status === 'Dicicil')
            ) {
              prevT.status = 'Lunas';
              prevT.terbayar = prevT.total;
              prevT.sisa = 0;
              prevT.tgl_bayar = tglBayar;
              prevT.metode = metode;
            }
          });
        }
      }

      if (tIdx >= 0) {
        all[tIdx] = { ...target };
      } else {
        all.push({ ...target });
      }
      localStorage.setItem(STORAGE_KEYS.DEMO_TAGIHAN, JSON.stringify(all));
    }

    // 2. Sinkronisasi otomatis ke Jurnal Kas Keuangan Lokal (Hanya mencatat uang riil yang masuk!)
    const keuanganRaw = localStorage.getItem(STORAGE_KEYS.DEMO_KEUANGAN);
    const keuanganList: TransaksiKeuangan[] = keuanganRaw ? JSON.parse(keuanganRaw) : [];
    const refId = target ? target.id : id;

    if (finalStatus === 'Lunas' || finalStatus === 'Dicicil') {
      const trxData: TransaksiKeuangan = {
        id: 'k-' + Date.now(),
        tenant_id: tenant.id,
        tanggal: tglBayar,
        tipe: 'Pemasukan',
        kategori: 'Retribusi Air',
        keterangan: `${finalStatus === 'Lunas' ? 'Pelunasan' : 'Cicilan'} Retribusi Air ${target?.periode || cleanPeriode} - ${target?.nama || billMeta?.nama || ''} (${metode})`,
        jumlah: nominalUangMasuk,
        sumber: 'Retribusi',
        ref_tagihan_id: refId
      };

      keuanganList.unshift(trxData);
      localStorage.setItem(STORAGE_KEYS.DEMO_KEUANGAN, JSON.stringify(keuanganList));
    } else if (finalStatus === 'Belum Bayar') {
      // Hapus mutasi kas terkait jika pembayaran dibatalkan
      const filtered = keuanganList.filter(k => k.ref_tagihan_id !== refId);
      localStorage.setItem(STORAGE_KEYS.DEMO_KEUANGAN, JSON.stringify(filtered));
    }

    // 3. Kirim ke Google Apps Script dengan kecepatan tinggi & fallback GET
    if (this.isLiveConnected()) {
      const payloadData = {
        id,
        pelanggan_id: target?.pelanggan_id || billMeta?.pelanggan_id || '',
        no_sambungan: target?.no_sambungan || billMeta?.no_sambungan || '',
        nama: target?.nama || billMeta?.nama || '',
        periode: target?.periode || cleanPeriode || '',
        total: target?.total || billMeta?.total || 0,
        status: finalStatus,
        terbayar: target?.terbayar || 0,
        sisa: target?.sisa || 0,
        tgl: tglBayar,
        metode,
        tenant_id: tenant.id
      };

      try {
        await this.requestGAS('setStatusBayar', payloadData);
      } catch (err: any) {
        console.warn('POST setStatusBayar gagal, mencoba fallback via GET:', err);
        try {
          await this.requestGASViaGet('setStatusBayar', payloadData);
        } catch (e2) {
          console.warn('Peringatan: Gagal sinkron ke Apps Script:', e2);
        }
      }
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pamsimas_data_updated'));
    }

    return true;
  }

  public async getRekap(periode: string): Promise<RekapBulanan> {
    const tenant = this.getActiveTenant();
    if (this.isLiveConnected()) {
      try {
        return await this.requestGAS<RekapBulanan>('getRekap', { periode, tenant_id: tenant.id });
      } catch (err) {
        console.warn('Fallback getRekap lokal:', err);
      }
    }

    const tagihans = await this.listTagihan(periode);
    const keuangan = await this.listKeuangan(periode);

    let totalPemakaian = 0;
    let totalTagihan = 0;
    let totalTerbayar = 0;
    let totalTunggakan = 0;
    let jmlLunas = 0;
    let jmlDicicil = 0;
    let jmlBelum = 0;

    tagihans.forEach(t => {
      totalPemakaian += t.pemakaian;
      totalTagihan += t.total;
      const terbayar = typeof t.terbayar === 'number' ? t.terbayar : (t.status === 'Lunas' ? t.total : 0);
      const sisa = typeof t.sisa === 'number' ? t.sisa : Math.max(0, t.total - terbayar);
      totalTerbayar += terbayar;
      totalTunggakan += sisa;

      if (t.status === 'Lunas') {
        jmlLunas++;
      } else if (t.status === 'Dicicil') {
        jmlDicicil++;
      } else {
        jmlBelum++;
      }
    });

    let totalPemasukan = 0;
    let totalPengeluaran = 0;

    keuangan.forEach(k => {
      if (k.tipe === 'Pemasukan') totalPemasukan += k.jumlah;
      else if (k.tipe === 'Pengeluaran') totalPengeluaran += k.jumlah;
    });

    return {
      periode,
      tenant_id: tenant.id,
      total_pemakaian: totalPemakaian,
      total_tagihan: totalTagihan,
      total_terbayar: totalTerbayar,
      total_tunggakan: totalTunggakan,
      jml_pelanggan: tagihans.length,
      jml_lunas: jmlLunas,
      jml_dicicil: jmlDicicil,
      jml_belum: jmlBelum,
      pemasukan_kas: totalPemasukan,
      pengeluaran_kas: totalPengeluaran,
      saldo_kas: totalPemasukan - totalPengeluaran
    };
  }

  public async listKeuangan(periode?: string, forceRefresh: boolean = false): Promise<TransaksiKeuangan[]> {
    const tenant = this.getActiveTenant();
    const cleanPeriode = periode ? (periode.match(/^(\d{4})[-/](\d{1,2})/)?.[0]?.replace('/', '-') || periode) : '';
    const cacheKey = `${tenant.id}_${cleanPeriode}`;
    const now = Date.now();
    const cached = this.cacheKeuangan[cacheKey];

    // FAST PATH: Gunakan data cache jika masih segar (< 3 menit)
    if (!forceRefresh && cached && (now - cached.timestamp < this.cacheTTL)) {
      return cached.data;
    }

    let gasTrx: any[] | null = null;
    let gasFetched = false;
    if (this.isLiveConnected()) {
      try {
        this.setSyncing(`keuangan_${cacheKey}`, true);
        gasTrx = await this.requestGAS<any[]>('listKeuangan', { periode: cleanPeriode, tenant_id: tenant.id });
        gasFetched = true;
      } catch (err) {
        console.warn('Fallback listKeuangan lokal:', err);
      } finally {
        this.setSyncing(`keuangan_${cacheKey}`, false);
      }
    }

    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_KEUANGAN);
    const localList: TransaksiKeuangan[] = raw ? JSON.parse(raw) : [];
    const localFiltered = localList.filter(k => (!k.tenant_id || k.tenant_id === tenant.id) && (!cleanPeriode || k.tanggal.startsWith(cleanPeriode)));

    // Gabungkan transaksi dari GAS dan lokal dengan deduplikasi cerdas
    const combinedMap = new Map<string, TransaksiKeuangan>();

    const isRetribusiTrx = (k: any): boolean => {
      const kat = String(k.kategori || '').toLowerCase();
      const ket = String(k.keterangan || '').toLowerCase();
      const sum = String(k.sumber || '').toLowerCase();
      return kat.includes('retribusi') || sum === 'retribusi' || ket.includes('pembayaran air');
    };

    const normalizeRetribusiKet = (ket: string): string => {
      return String(ket || '')
        .toLowerCase()
        .replace(/pembayaran\s+air/gi, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/[^a-z0-9]/g, '');
    };

    const getDedupeKey = (item: TransaksiKeuangan): string => {
      if (isRetribusiTrx(item)) {
        if (item.ref_tagihan_id) {
          return `retribusi_ref_${item.ref_tagihan_id}`;
        }
        const norm = normalizeRetribusiKet(item.keterangan);
        return `retribusi_${item.tanggal.slice(0, 7)}_${norm}`;
      }
      // Untuk transaksi manual: cegah duplikasi kembar akibat double-click atau local vs cloud
      const cleanKet = String(item.keterangan || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanKat = String(item.kategori || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      return `manual_${item.tanggal}_${item.tipe}_${cleanKat}_${cleanKet}_${Number(item.jumlah)}`;
    };

    const addDeduplicated = (item: TransaksiKeuangan) => {
      if (isRetribusiTrx(item)) {
        item.sumber = 'Retribusi';
        item.kategori = 'Retribusi Air';
      }
      const key = getDedupeKey(item);
      const existing = combinedMap.get(key);
      if (!existing) {
        combinedMap.set(key, item);
      } else {
        // Jika sudah ada, utamakan yang memiliki sumber 'Retribusi'
        if (existing.sumber !== 'Retribusi' && item.sumber === 'Retribusi') {
          combinedMap.set(key, item);
        }
      }
    };

    if (gasFetched && gasTrx !== null && Array.isArray(gasTrx)) {
      // 1. Masukkan semua baris dari Google Spreadsheet (Authoritative)
      gasTrx.forEach(g => {
        const item: TransaksiKeuangan = {
          id: String(g.id || ('k-gas-' + Math.random().toString(36).slice(2, 7))),
          tenant_id: tenant.id,
          tanggal: String(g.tanggal || new Date().toISOString().slice(0, 10)),
          tipe: (g.tipe === 'Pengeluaran' ? 'Pengeluaran' : 'Pemasukan') as 'Pemasukan' | 'Pengeluaran',
          kategori: isRetribusiTrx(g) ? 'Retribusi Air' : String(g.kategori || 'Umum'),
          keterangan: String(g.keterangan || ''),
          jumlah: Number(g.jumlah) || 0,
          sumber: isRetribusiTrx(g) ? 'Retribusi' : ((g.sumber || 'Manual') as any),
          ref_tagihan_id: g.referensi_id || g.ref_tagihan_id
        };
        addDeduplicated(item);
      });

      // 2. Hanya sertakan pengeluaran manual lokal jika belum tersinkron (bukan retribusi air yang telah dihapus)
      localFiltered.filter(k => !isRetribusiTrx(k)).forEach(k => {
        addDeduplicated(k);
      });
    } else {
      // 1. Masukkan transaksi lokal jika offline / gagal koneksi
      localFiltered.forEach(k => {
        addDeduplicated(k);
      });
    }

    // 3. AUTO-SYNC: Pastikan SEMUA tagihan LUNAS pada periode ini otomatis memiliki jurnal penerimaan kas tunggal
    try {
      const tagihans = await this.listTagihan(cleanPeriode, false);
      const lunasBills = tagihans.filter(t => t.status === 'Lunas');

      lunasBills.forEach(bill => {
        const billRefKey = `retribusi_ref_${bill.id}`;
        const billNormKey = `retribusi_${(bill.periode || cleanPeriode)}_${bill.nama.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
        const alreadyExists = combinedMap.has(billRefKey) || combinedMap.has(billNormKey);

        if (!alreadyExists && bill.total > 0) {
          addDeduplicated({
            id: 'k-retribusi-' + bill.id,
            tenant_id: tenant.id,
            tanggal: bill.tgl_bayar || (bill.periode ? `${bill.periode}-01` : new Date().toISOString().slice(0, 10)),
            tipe: 'Pemasukan',
            kategori: 'Retribusi Air',
            keterangan: `Pembayaran Air ${bill.periode} - ${bill.nama} (${bill.metode || 'Tunai'})`,
            jumlah: Number(bill.total) || 0,
            sumber: 'Retribusi',
            ref_tagihan_id: bill.id
          });
        }
      });
    } catch (e) {
      console.warn('Auto-sync tagihan ke kas:', e);
    }

    // Urutkan dari tanggal terbaru
    const result = Array.from(combinedMap.values()).sort((a, b) => {
      if (b.tanggal === a.tanggal) return b.id.localeCompare(a.id);
      return b.tanggal.localeCompare(a.tanggal);
    });

    // Simpan hasil gabungan ke localStorage dan memory cache agar selalu mutakhir
    localStorage.setItem(STORAGE_KEYS.DEMO_KEUANGAN, JSON.stringify(result));
    this.cacheKeuangan[cacheKey] = { data: result, timestamp: Date.now() };

    return result;
  }

  public async simpanTransaksi(trx: Partial<TransaksiKeuangan>): Promise<TransaksiKeuangan> {
    const tenant = this.getActiveTenant();
    const tgl = trx.tanggal || new Date().toISOString().slice(0, 10);
    const tipe = trx.tipe || 'Pengeluaran';
    const kat = trx.kategori || 'Umum';
    const ket = trx.keterangan || '';
    const jml = Number(trx.jumlah) || 0;

    let gasId = '';

    // 1. Simpan ke Google Apps Script jika terhubung dengan dual-protocol (POST + GET fallback)
    if (this.isLiveConnected()) {
      const payloadData = {
        transaksi: {
          tanggal: tgl,
          tipe,
          kategori: kat,
          keterangan: ket,
          jumlah: jml,
          sumber: trx.sumber || 'Manual',
          tenant_id: tenant.id
        },
        tenant_id: tenant.id,
        tanggal: tgl,
        tipe,
        kategori: kat,
        keterangan: ket,
        jumlah: jml,
        sumber: trx.sumber || 'Manual'
      };

      try {
        const res: any = await this.requestGAS('simpanTransaksi', payloadData);
        if (res && res.data && res.data.id) gasId = res.data.id;
        else if (res && res.id) gasId = res.id;
      } catch (err) {
        console.warn('POST simpanTransaksi gagal, mencoba fallback via GET:', err);
        try {
          const res2: any = await this.requestGASViaGet('simpanTransaksi', payloadData);
          if (res2 && res2.data && res2.data.id) gasId = res2.data.id;
          else if (res2 && res2.id) gasId = res2.id;
        } catch (e2) {
          console.error('Peringatan: Gagal simpan transaksi ke Apps Script:', e2);
        }
      }
    }

    // 2. Simpan ke cache lokal dengan pembersihan duplikat
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_KEUANGAN);
    let list: TransaksiKeuangan[] = raw ? JSON.parse(raw) : [];

    // Bersihkan entri kembar identik yang mungkin sudah tersimpan
    list = list.filter(k => !(
      k.tanggal === tgl &&
      k.tipe === tipe &&
      k.kategori === kat &&
      k.keterangan === ket &&
      Number(k.jumlah) === jml
    ));

    const updated: TransaksiKeuangan = {
      id: gasId || trx.id || ('k-' + Date.now()),
      tenant_id: tenant.id,
      tanggal: tgl,
      tipe: tipe,
      kategori: kat,
      keterangan: ket,
      jumlah: jml,
      sumber: trx.sumber || 'Manual',
      ref_tagihan_id: trx.ref_tagihan_id
    };
    list.unshift(updated);

    localStorage.setItem(STORAGE_KEYS.DEMO_KEUANGAN, JSON.stringify(list));
    this.invalidateCache('keuangan');

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pamsimas_data_updated'));
    }

    return updated;
  }

  public async hapusTransaksi(id: string): Promise<boolean> {
    const tenant = this.getActiveTenant();

    // 1. Selalu bersihkan dari memori lokal
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_KEUANGAN);
    const list: TransaksiKeuangan[] = raw ? JSON.parse(raw) : [];
    const item = list.find(k => k.id === id);
    if (item && item.sumber === 'Retribusi') {
      throw new Error('Transaksi retribusi terikat pada tagihan. Batalkan status Lunas pada Tagihan untuk membatalkan.');
    }

    const filtered = list.filter(k => k.id !== id);
    localStorage.setItem(STORAGE_KEYS.DEMO_KEUANGAN, JSON.stringify(filtered));
    this.invalidateCache('keuangan');

    // 2. Hapus juga dari Google Apps Script jika terhubung
    if (this.isLiveConnected()) {
      try {
        await this.requestGAS('hapusTransaksi', { id, tenant_id: tenant.id });
      } catch (e) {
        console.warn('POST hapusTransaksi gagal, mencoba GET:', e);
        try {
          await this.requestGASViaGet('hapusTransaksi', { id, tenant_id: tenant.id });
        } catch (e2) {
          console.warn('Gagal hapus transaksi di Apps Script:', e2);
        }
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pamsimas_data_updated'));
    }

    return true;
  }

  public async tesKoneksiAppsScript(url: string): Promise<{ ok: boolean; message: string }> {
    const cleanUrl = url.trim();
    if (!cleanUrl) throw new Error('URL Web App kosong');

    try {
      const res = await fetch(cleanUrl + (cleanUrl.includes('?') ? '&' : '?') + 'action=ping');
      const json = await res.json();
      if (json.ok) {
        return { ok: true, message: json.message || 'Koneksi ke Apps Script Berhasil!' };
      }
      return { ok: false, message: json.error || 'Server merespons tetapi gagal' };
    } catch (err: any) {
      throw new Error('Gagal menghubungi Apps Script: ' + err.message + '. Pastikan Deploy "Who has access: Anyone".');
    }
  }
}

export const api = new PamsimasApiService();
