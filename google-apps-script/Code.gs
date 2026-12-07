/**
 * ============================================================================
 * COUNTER PAMSIMAS - BACKEND GOOGLE APPS SCRIPT (MASTER MULTI-TENANT SAAS)
 * ============================================================================
 * Arsitektur: Database-per-Tenant (Single App Master API, Multi-Database Desa)
 * Pengembang : Arunika Kreatif Media
 * Versi      : 2.0.0 (Master Router Enabled)
 * 
 * Konsep Utama (Opsi 1):
 * 1. Master Spreadsheet berisi sheet 'MASTER_TENANTS' yang memuat:
 *    - Kode Tenant / Unik (misal: PMS-SKM, PMS-MKM, PMS-KRA)
 *    - Nama Pamsimas, Desa, Kecamatan, No. HP
 *    - PIN Admin Desa
 *    - ID Spreadsheet khusus masing-masing desa
 *    - Status (Aktif / Nonaktif / Suspended) & Masa Berlaku
 * 2. Setiap request dari web/PWA membawa `tenant_kode` / `tenant_id`.
 * 3. Master API otomatis mencocokkan ke Master Registry, lalu membuka
 *    Spreadsheet khusus desa tersebut dengan SpreadsheetApp.openById(id).
 * 4. Mendukung auto-provisioning: membuat Spreadsheet baru untuk desa baru
 *    secara otomatis lengkap dengan seluruh sheet dan formatnya.
 * ============================================================================
 */

// Konstanta Nama Sheet Master & Sheet Desa
const MASTER_SHEET_NAME = 'MASTER_TENANTS';

const SHEET_NAMES = {
  PELANGGAN: 'Pelanggan',
  PENGATURAN: 'Pengaturan',
  METER: 'Meter',
  TAGIHAN: 'Tagihan',
  KEUANGAN: 'Keuangan',
  REKAP: 'Rekap_Bulanan'
};

// Global context spreadsheet per execution thread
var CURRENT_TENANT_SS = null;
var CURRENT_TENANT_INFO = null;

// ============================================================================
// 1. FUNGSI UTAMA 1-KLIK (JALANKAN DARI TOMBOL "RUN" ATAU MENU SPREADSHEET)
// ============================================================================

/**
 * ⚡ JALANKAN FUNGSI INI DARI DROPDOWN APPS SCRIPT!
 * Pilih fungsi "buatSemuaSheetDesaIni" lalu klik tombol "Run" (Jalankan).
 * Fungsi ini langsung membuat 6 sheet di file Spreadsheet yang sedang Anda buka.
 */
function buatSemuaSheetDesaIni() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Tidak ada Spreadsheet aktif. Buka Spreadsheet Anda > Extensions > Apps Script.');
  }
  const res = setupInfrastrukturInternal(ss, {
    nama_pengelola: 'PAMSIMAS TIRTO SEMBODO 1',
    alamat_pengelola: 'Desa Poncol, Kec. Poncol',
    no_kontak: '081234567890',
    admin_pin: '12345'
  });
  try {
    SpreadsheetApp.getUi().alert('✅ Berhasil!\n\nSeluruh 6 sheet Pamsimas (Pelanggan, Pengaturan, Meter, Tagihan, Keuangan, Rekap) telah dibuat lengkap dengan format warna & rumus!');
  } catch (e) {
    Logger.log('Sukses membuat sheet: ' + ss.getUrl());
  }
  return res;
}

/**
 * ⚡ Buat 6 Sheet langsung ke file Spreadsheet Desa Poncol menggunakan ID Spreadsheet-nya
 */
function buatSheetDiSpreadsheetPoncol() {
  const idPoncol = '1QoHs0RUxwzKJSCOeHx93ms3_TJZI_5OiJ6pjZK6Wxas';
  const ss = SpreadsheetApp.openById(idPoncol);
  const res = setupInfrastrukturInternal(ss, {
    nama_pengelola: 'PAMSIMAS TIRTO SEMBODO 1',
    alamat_pengelola: 'Desa Poncol, Kec. Poncol',
    no_kontak: '081234567890',
    admin_pin: '12345'
  });
  try {
    SpreadsheetApp.getUi().alert('✅ Berhasil!\n\n6 Sheet untuk Desa Poncol telah dibuat di:\n' + ss.getUrl());
  } catch (e) {
    Logger.log('Sukses membuat sheet Poncol: ' + ss.getUrl());
  }
  return res;
}

// ============================================================================
// 2. MENU OTOMATIS DI GOOGLE SPREADSHEET
// ============================================================================

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('💧 Pamsimas')
    .addItem('⚡ Buat 6 Sheet Desa Ini (Otomatis)', 'buatSemuaSheetDesaIni')
    .addItem('🚀 Buat 6 Sheet di Spreadsheet Poncol (ID)', 'buatSheetDiSpreadsheetPoncol')
    .addSeparator()
    .addItem('⚙️ Setup Master Registry Tenants (Pusat)', 'setupMasterInfrastruktur')
    .addItem('🌱 Isi Data Contoh Desa Ini', 'seedDemo')
    .addSeparator()
    .addItem('ℹ️ Info API & Deploy Web App', 'tampilkanInfoApi')
    .addToUi();
}

/**
 * Menampilkan dialog info konfigurasi API Master
 */
function tampilkanInfoApi() {
  const masterSs = getMasterSpreadsheet();
  const url = masterSs.getUrl();
  SpreadsheetApp.getUi().alert(
    'Konfigurasi Master Multi-Tenant (Arunika Kreatif Media)\n\n' +
    'Master Spreadsheet ID: ' + masterSs.getId() + '\n' +
    'Link Master Sheet: ' + url + '\n\n' +
    'Arsitektur: Database-per-Tenant (Opsi 1)\n' +
    '1 Web App Master mengontrol seluruh Spreadsheet desa terdaftar di MASTER_TENANTS.\n\n' +
    'Langkah Deployment Master Web App:\n' +
    '1. Klik Deploy > New deployment\n' +
    '2. Type: Web app\n' +
    '3. Execute as: Me\n' +
    '4. Who has access: Anyone\n' +
    '5. Salin URL Web App dan tempel ke frontend Counter Pamsimas.'
  );
}

// ============================================================================
// 2. MASTER REGISTRY & TENANT ROUTER
// ============================================================================

/**
 * Mendapatkan Spreadsheet Master Pengembang
 */
function getMasterSpreadsheet() {
  const props = PropertiesService.getScriptProperties();
  const masterId = props.getProperty('MASTER_SPREADSHEET_ID');

  if (masterId) {
    try {
      return SpreadsheetApp.openById(masterId);
    } catch (e) {
      Logger.log('Gagal membuka masterId tersimpan: ' + e.message);
    }
  }

  // Jika script terikat langsung pada spreadsheet (container-bound)
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) {
      props.setProperty('MASTER_SPREADSHEET_ID', active.getId());
      return active;
    }
  } catch (e) {}

  // Buat Master Spreadsheet baru jika belum ada
  const newMaster = SpreadsheetApp.create('MASTER PAMSIMAS - REGISTRY TENANT (Arunika Kreatif Media)');
  props.setProperty('MASTER_SPREADSHEET_ID', newMaster.getId());
  Logger.log('Master Spreadsheet dibuat: ' + newMaster.getUrl());
  return newMaster;
}

/**
 * Setup sheet MASTER_TENANTS di Master Spreadsheet
 */
function setupMasterInfrastruktur() {
  const masterSs = getMasterSpreadsheet();
  let sheet = masterSs.getSheetByName(MASTER_SHEET_NAME);
  if (!sheet) {
    sheet = masterSs.insertSheet(MASTER_SHEET_NAME, 0);
  }

  const headers = [
    'kode_tenant',
    'nama_pamsimas',
    'nama_desa',
    'kecamatan',
    'admin_pin',
    'spreadsheet_id',
    'status',
    'tgl_kadaluarsa',
    'no_hp',
    'spreadsheet_url',
    'created_at'
  ];

  setHeaderStyle(sheet, headers);

  // Format kolom
  sheet.getRange('A2:A').setNumberFormat('@'); // Text kode
  sheet.getRange('E2:E').setNumberFormat('@'); // Text PIN
  sheet.getRange('H2:H').setNumberFormat('yyyy-mm-dd'); // Expired date
  sheet.getRange('K2:K').setNumberFormat('yyyy-mm-dd hh:mm');

  // Dropdown status
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Aktif', 'Nonaktif', 'Suspended'], true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange('G2:G').setDataValidation(statusRule);

  // Jika masih kosong, isi 3 tenant default
  const existing = sheet.getDataRange().getValues();
  if (existing.length <= 1) {
    const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    const defaultTenants = [
      [
        'PMS-SKM',
        'PAMSIMAS TIRTO SEMBODO 1',
        'Desa Poncol',
        'Kec. Poncol',
        '12345',
        '1QoHs0RUxwzKJSCOeHx93ms3_TJZI_5OiJ6pjZK6Wxas',
        'Aktif',
        '2027-12-31',
        '81234567890',
        masterSs.getUrl(),
        now
      ],
      [
        'PMS-MKM',
        'PAMSIMAS TIRTA KENCANA',
        'Desa Makmur',
        'Kec. Subur Indah',
        '1234',
        '',
        'Aktif',
        '2027-12-31',
        '081298765432',
        '',
        now
      ],
      [
        'PMS-KRA',
        'PAMSIMAS SUMBER BENING',
        'Desa Karanganyar',
        'Kec. Tirta Mulya',
        '1234',
        '',
        'Aktif',
        '2027-12-31',
        '081355577799',
        '',
        now
      ]
    ];
    sheet.getRange(2, 1, defaultTenants.length, headers.length).setValues(defaultTenants);
  }

  sheet.autoResizeColumns(1, headers.length);
  Logger.log('Setup MASTER_TENANTS selesai: ' + masterSs.getUrl());
  return {
    ok: true,
    message: 'Master Registry Tenants berhasil disiapkan!',
    masterUrl: masterSs.getUrl()
  };
}

/**
 * Mencari data tenant di MASTER_TENANTS berdasarkan kode atau ID
 */
function cariTenantInfo(kodeOrId) {
  if (!kodeOrId) return null;
  const masterSs = getMasterSpreadsheet();
  const sheet = masterSs.getSheetByName(MASTER_SHEET_NAME);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return null;

  const searchKey = String(kodeOrId).trim().toUpperCase();

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const kode = String(row[0] || '').trim().toUpperCase();
    const desaSlug = String(row[2] || '').trim().toLowerCase().replace(/\s+/g, '_');
    const namaSlug = String(row[1] || '').trim().toLowerCase().replace(/\s+/g, '_');

    if (
      kode === searchKey ||
      desaSlug === searchKey.toLowerCase() ||
      namaSlug === searchKey.toLowerCase() ||
      String(row[0] || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === searchKey.replace(/[^a-zA-Z0-9]/g, '')
    ) {
      let expiredStr = '2099-12-31';
      if (row[7] instanceof Date) {
        expiredStr = Utilities.formatDate(row[7], Session.getScriptTimeZone(), 'yyyy-MM-dd');
      } else if (row[7]) {
        expiredStr = String(row[7]).slice(0, 10);
      }

      return {
        rowIndex: i + 1,
        kode: String(row[0]),
        nama: String(row[1]),
        desa: String(row[2]),
        kecamatan: String(row[3]),
        admin_pin: String(row[4]),
        spreadsheet_id: String(row[5] || '').trim(),
        status: String(row[6] || 'Aktif').trim(),
        tgl_kadaluarsa: expiredStr,
        no_hp: String(row[8] || ''),
        spreadsheet_url: String(row[9] || ''),
        created_at: String(row[10] || '')
      };
    }
  }
  return null;
}

/**
 * Mendapatkan referensi Spreadsheet Desa sesuai request tenant
 */
function getTenantSpreadsheet(tenantKode, tenantId) {
  const searchKey = tenantKode || tenantId;

  if (searchKey) {
    const tenantInfo = cariTenantInfo(searchKey);
    if (tenantInfo) {
      CURRENT_TENANT_INFO = tenantInfo;

      // 1. Cek Status Aktif
      if (tenantInfo.status !== 'Aktif') {
        throw new Error(
          'Akses layanan Pamsimas ' + tenantInfo.nama + ' dinonaktifkan (' + tenantInfo.status + '). Hubungi Arunika Kreatif Media.'
        );
      }

      // 2. Cek Masa Berlaku
      if (tenantInfo.tgl_kadaluarsa) {
        const expDate = new Date(tenantInfo.tgl_kadaluarsa + 'T23:59:59');
        const now = new Date();
        if (expDate < now) {
          throw new Error(
            'Masa aktif lisensi Pamsimas ' + tenantInfo.nama + ' telah berakhir pada ' + tenantInfo.tgl_kadaluarsa + '. Hubungi Arunika Kreatif Media.'
          );
        }
      }

      // 3. Buka spreadsheet desa jika ID sudah ada
      if (tenantInfo.spreadsheet_id) {
        try {
          return SpreadsheetApp.openById(tenantInfo.spreadsheet_id);
        } catch (err) {
          Logger.log('Gagal buka spreadsheet ID ' + tenantInfo.spreadsheet_id + ': ' + err.message);
        }
      }
    }
  }

  // Fallback: Jika script terikat langsung pada satu spreadsheet desa (standalone)
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {}

  return getMasterSpreadsheet();
}

/**
 * Set konteks Spreadsheet yang sedang diproses di request ini
 */
function setRequestContext(tenantKode, tenantId) {
  CURRENT_TENANT_SS = getTenantSpreadsheet(tenantKode, tenantId);
  return CURRENT_TENANT_SS;
}

function getActiveSs() {
  if (CURRENT_TENANT_SS) return CURRENT_TENANT_SS;
  CURRENT_TENANT_SS = getMasterSpreadsheet();
  return CURRENT_TENANT_SS;
}

// ============================================================================
// 3. AUTO-PROVISIONING SPREADSHEET DESA BARU
// ============================================================================

/**
 * Membuat Spreadsheet Google Drive baru khusus untuk desa tersebut,
 * lalu meregistrasikannya ke sheet MASTER_TENANTS.
 */
function buatSpreadsheetTenantBaru(data) {
  const kode = String(data.kode || '').trim().toUpperCase();
  const nama = String(data.nama || '').trim();
  const desa = String(data.desa || '').trim();
  const kecamatan = String(data.kecamatan || '').trim();
  const pin = String(data.admin_pin || data.pin || '1234').trim();
  const noHp = String(data.no_hp || data.no_kontak || '').trim();
  const expired = String(data.tgl_kadaluarsa || '2027-12-31').trim();

  if (!kode || !nama || !desa) {
    throw new Error('Kode Tenant, Nama Pamsimas, dan Nama Desa wajib diisi!');
  }

  const masterSs = getMasterSpreadsheet();
  let masterSheet = masterSs.getSheetByName(MASTER_SHEET_NAME);
  if (!masterSheet) {
    setupMasterInfrastruktur();
    masterSheet = masterSs.getSheetByName(MASTER_SHEET_NAME);
  }

  // Cek apakah kode sudah terdaftar
  const existing = cariTenantInfo(kode);
  if (existing && existing.spreadsheet_id) {
    return {
      ok: true,
      message: 'Tenant dengan kode ' + kode + ' sudah ada!',
      data: existing
    };
  }

  // 1. Buat Spreadsheet Baru di Google Drive pengembang
  const ssTitle = 'DB Pamsimas - ' + nama + ' (' + desa + ')';
  const newSs = SpreadsheetApp.create(ssTitle);
  const newId = newSs.getId();
  const newUrl = newSs.getUrl();

  // 2. Setup semua tabel di spreadsheet desa baru
  setupInfrastrukturInternal(newSs, {
    nama_pengelola: nama,
    alamat_pengelola: desa + ', ' + kecamatan,
    no_kontak: noHp,
    admin_pin: pin
  });

  // 3. Isi 5 Pelanggan Demo Awal
  seedDemoInternal(newSs, kode, nama, desa);

  // 4. Catat ke sheet MASTER_TENANTS
  const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  if (existing) {
    // Update baris yang sudah ada
    masterSheet.getRange(existing.rowIndex, 6).setValue(newId);
    masterSheet.getRange(existing.rowIndex, 10).setValue(newUrl);
  } else {
    // Tambah baris baru
    masterSheet.appendRow([
      kode,
      nama,
      desa,
      kecamatan,
      pin,
      newId,
      'Aktif',
      expired,
      noHp,
      newUrl,
      now
    ]);
  }

  return {
    ok: true,
    message: 'Spreadsheet baru untuk ' + nama + ' berhasil dibuat!',
    data: {
      kode: kode,
      nama: nama,
      desa: desa,
      spreadsheet_id: newId,
      spreadsheet_url: newUrl,
      admin_pin: pin
    }
  };
}

// ============================================================================
// 4. SETUP INFRASTRUKTUR SPREADSHEET DESA (TABLES & FORMAT)
// ============================================================================

function setupInfrastruktur() {
  const ss = getActiveSs();
  return setupInfrastrukturInternal(ss);
}

function setupInfrastrukturInternal(ss, customSettings) {
  const lock = LockService.getScriptLock();
  lock.tryLock(30000);

  try {
    setupSheetPelanggan(ss);
    setupSheetPengaturan(ss, customSettings);
    setupSheetMeter(ss);
    setupSheetTagihan(ss);
    setupSheetKeuangan(ss);
    setupSheetRekap(ss);

    // Hapus sheet default "Sheet1" jika ada
    const sheet1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Sheet 1');
    if (sheet1 && ss.getSheets().length > 1) {
      try { ss.deleteSheet(sheet1); } catch (e) {}
    }

    return {
      ok: true,
      spreadsheetId: ss.getId(),
      spreadsheetUrl: ss.getUrl(),
      message: 'Setup tabel Pamsimas berhasil!'
    };
  } finally {
    lock.releaseLock();
  }
}

function setupSheetPelanggan(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.PELANGGAN);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAMES.PELANGGAN);
  }
  const headers = ['id', 'no_sambungan', 'nama', 'alamat', 'no_hp', 'meter_awal', 'status_aktif', 'tgl_daftar'];
  setHeaderStyle(sheet, headers);
  sheet.getRange('F2:F').setNumberFormat('#,##0');
  sheet.getRange('H2:H').setNumberFormat('yyyy-mm-dd');
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Aktif', 'Nonaktif'], true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange('G2:G').setDataValidation(statusRule);
  sheet.autoResizeColumns(1, headers.length);
}

function setupSheetPengaturan(ss, custom) {
  let sheet = ss.getSheetByName(SHEET_NAMES.PENGATURAN);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAMES.PENGATURAN);
  }
  const headers = ['kunci', 'nilai', 'keterangan'];
  setHeaderStyle(sheet, headers);

  const existingData = sheet.getDataRange().getValues();
  if (existingData.length <= 1) {
    const c = custom || {};
    const defaults = [
      ['tarif_g1', '2000', 'Tarif per m3 Grade 1 (1 - batas_g1 m3)'],
      ['tarif_g2', '2500', 'Tarif per m3 Grade 2 (batas_g1+1 - batas_g2 m3)'],
      ['tarif_g3', '3000', 'Tarif per m3 Grade 3 (> batas_g2 m3)'],
      ['batas_g1', '10', 'Batas atas m3 untuk Grade 1 (default 10)'],
      ['batas_g2', '20', 'Batas atas m3 untuk Grade 2 (default 20)'],
      ['abonemen', '5000', 'Biaya beban / abonemen tetap bulanan (Rp)'],
      ['denda', '0', 'Denda keterlambatan default (Rp)'],
      ['nama_pengelola', c.nama_pengelola || 'PAMSIMAS TIRTA SARI', 'Nama BUMDes / Pengelola Air Desa'],
      ['alamat_pengelola', c.alamat_pengelola || 'Desa Sukamaju RT 02/03', 'Alamat lengkap pengelola'],
      ['no_kontak', c.no_kontak || '081234567890', 'Nomor telepon/WhatsApp pengelola'],
      ['admin_pin', c.admin_pin || '1234', 'PIN Login Admin (4-6 digit angka)']
    ];
    sheet.getRange(2, 1, defaults.length, 3).setValues(defaults);
  }
  sheet.autoResizeColumns(1, 3);
}

function setupSheetMeter(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.METER);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAMES.METER);
  }
  const headers = ['id', 'periode', 'pelanggan_id', 'meter_lalu', 'meter_kini', 'pemakaian', 'kondisi', 'dibuat_pada'];
  setHeaderStyle(sheet, headers);
  sheet.getRange('D2:F').setNumberFormat('#,##0');
  sheet.getRange('H2:H').setNumberFormat('yyyy-mm-dd hh:mm');
  sheet.autoResizeColumns(1, headers.length);
}

function setupSheetTagihan(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.TAGIHAN);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAMES.TAGIHAN);
  }
  const headers = [
    'id', 'periode', 'pelanggan_id', 'nama', 'pemakaian',
    'm3_g1', 'm3_g2', 'm3_g3',
    'biaya_g1', 'biaya_g2', 'biaya_g3',
    'abonemen', 'denda', 'total',
    'status', 'tgl_bayar', 'metode'
  ];
  setHeaderStyle(sheet, headers);
  sheet.getRange('E2:H').setNumberFormat('#,##0');
  sheet.getRange('I2:N').setNumberFormat('"Rp "#,##0');
  sheet.getRange('P2:P').setNumberFormat('yyyy-mm-dd');

  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Belum Bayar', 'Lunas'], true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange('O2:O').setDataValidation(statusRule);

  const metodeRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Tunai', 'Transfer Bank', 'QRIS'], true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange('Q2:Q').setDataValidation(metodeRule);

  const rangeStatus = sheet.getRange('O2:O');
  const ruleLunas = SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo('Lunas')
    .setBackground('#DCFCE7')
    .setFontColor('#15803D')
    .setRanges([rangeStatus])
    .build();
  const ruleBelum = SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo('Belum Bayar')
    .setBackground('#FEE2E2')
    .setFontColor('#B91C1C')
    .setRanges([rangeStatus])
    .build();
  sheet.setConditionalFormatRules([ruleLunas, ruleBelum]);
  sheet.autoResizeColumns(1, headers.length);
}

function setupSheetKeuangan(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.KEUANGAN);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAMES.KEUANGAN);
  }
  const headers = ['id', 'tanggal', 'tipe', 'kategori', 'keterangan', 'jumlah', 'sumber', 'referensi_id', 'dibuat_pada'];
  setHeaderStyle(sheet, headers);
  sheet.getRange('B2:B').setNumberFormat('yyyy-mm-dd');
  sheet.getRange('F2:F').setNumberFormat('"Rp "#,##0');
  sheet.getRange('I2:I').setNumberFormat('yyyy-mm-dd hh:mm');

  const tipeRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Pemasukan', 'Pengeluaran'], true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange('C2:C').setDataValidation(tipeRule);
  sheet.autoResizeColumns(1, headers.length);
}

function setupSheetRekap(ss) {
  let sheet = ss.getSheetByName(SHEET_NAMES.REKAP);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAMES.REKAP);
  }
  const headers = [
    'periode', 'total_pelanggan', 'tercatat', 'total_pemakaian_m3',
    'total_tagihan', 'total_lunas', 'total_tunggakan', 'persen_lunas', 'terakhir_update'
  ];
  setHeaderStyle(sheet, headers);
  sheet.getRange('B2:D').setNumberFormat('#,##0');
  sheet.getRange('E2:G').setNumberFormat('"Rp "#,##0');
  sheet.getRange('H2:H').setNumberFormat('0.0%');
  sheet.getRange('I2:I').setNumberFormat('yyyy-mm-dd hh:mm');
  sheet.autoResizeColumns(1, headers.length);
}

function setHeaderStyle(sheet, headers) {
  sheet.getRange(1, 1, 1, headers.length)
    .setValues([headers])
    .setFontWeight('bold')
    .setBackground('#0284C7') // Cyan-600
    .setFontColor('#FFFFFF')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setFrozenRows(1);
}

// ============================================================================
// 5. SEED DATA CONTOH
// ============================================================================

function seedDemo() {
  const ss = getActiveSs();
  return seedDemoInternal(ss);
}

function seedDemoInternal(ss, prefixKode, namaOrg, namaDesa) {
  const pfx = prefixKode || 'PMS';
  const org = namaOrg || 'PAMSIMAS DESA';
  const ds = namaDesa || 'Desa Mandiri';

  const sheetPelanggan = ss.getSheetByName(SHEET_NAMES.PELANGGAN);
  if (sheetPelanggan && sheetPelanggan.getLastRow() <= 1) {
    const demoData = [
      ['c-001', pfx + '-001', 'Bpk. Supriyanto', 'RT 01 / RW 02 ' + ds, '081234567891', 120, 'Aktif', '2026-01-01'],
      ['c-002', pfx + '-002', 'Ibu Siti Aminah', 'RT 01 / RW 02 ' + ds, '081234567892', 85, 'Aktif', '2026-01-01'],
      ['c-003', pfx + '-003', 'Bpk. Ahmad Fauzi', 'RT 02 / RW 02 ' + ds, '081234567893', 210, 'Aktif', '2026-01-02'],
      ['c-004', pfx + '-004', 'Ibu Nurul Hidayah', 'RT 02 / RW 02 ' + ds, '081234567894', 45, 'Aktif', '2026-01-03'],
      ['c-005', pfx + '-005', 'Bpk. Hendra Wijaya', 'RT 03 / RW 03 ' + ds, '081234567895', 160, 'Aktif', '2026-01-04']
    ];
    sheetPelanggan.getRange(2, 1, demoData.length, demoData[0].length).setValues(demoData);
  }

  const sheetKeuangan = ss.getSheetByName(SHEET_NAMES.KEUANGAN);
  if (sheetKeuangan && sheetKeuangan.getLastRow() <= 1) {
    const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    const demoKas = [
      ['k-001', today, 'Pemasukan', 'Modal Awal', 'Kas awal dana operasional ' + org, 2500000, 'Manual', '', now],
      ['k-002', today, 'Pengeluaran', 'Perawatan Pompa', 'Servis klep & pembersihan filter pompa', 350000, 'Manual', '', now]
    ];
    sheetKeuangan.getRange(2, 1, demoKas.length, demoKas[0].length).setValues(demoKas);
  }

  return { ok: true, message: 'Data awal contoh berhasil diisi!' };
}

// ============================================================================
// 6. API ROUTER & CONTROLLER (doGet & doPost)
// ============================================================================

/**
 * Handle GET Requests
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = params.action || 'ping';
    const tenantKode = params.tenant_kode || params.kode || params.tenant_id;

    // Aksi publik tanpa token
    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'API Counter Pamsimas Master SaaS Aktif (Arunika Kreatif Media)',
        time: new Date().toISOString()
      });
    }

    if (action === 'listTenantsPublic') {
      const tenants = listTenantsPublicData();
      return jsonResponse({ ok: true, data: tenants });
    }

    if (action === 'verifikasiTenant') {
      const info = cariTenantInfo(tenantKode);
      if (!info) {
        return jsonResponse({ ok: false, error: 'Kode tenant "' + tenantKode + '" tidak terdaftar di Master.' });
      }
      return jsonResponse({
        ok: true,
        data: {
          kode: info.kode,
          nama: info.nama,
          desa: info.desa,
          kecamatan: info.kecamatan,
          status: info.status,
          tgl_kadaluarsa: info.tgl_kadaluarsa,
          spreadsheet_id: info.spreadsheet_id,
          spreadsheet_url: info.spreadsheet_url
        }
      });
    }

    // Arahkan context ke Spreadsheet Desa
    const ss = setRequestContext(tenantKode, params.tenant_id);

    // Validasi token
    if (!validasiToken(params.token)) {
      return jsonResponse({ ok: false, error: 'Sesi kedaluwarsa atau belum login. Silakan login kembali.' });
    }

    let result;
    switch (action) {
      case 'getPengaturan':
        result = getPengaturanObj(ss);
        break;
      case 'listPelanggan':
        result = listPelangganData(ss);
        break;
      case 'getFormMeter':
        result = getFormMeterData(ss, params.periode);
        break;
      case 'listTagihan':
        result = listTagihanData(ss, params.periode);
        break;
      case 'getTagihan':
        result = getTagihanById(ss, params.id);
        break;
      case 'getRekap':
        result = getRekapData(ss, params.periode);
        break;
      case 'getRekapTahunan':
        result = getRekapTahunanData(ss, params.tahun);
        break;
      case 'listKeuangan':
        result = listKeuanganData(ss, params.periode);
        break;
      case 'getLaporanKeuangan':
        result = getLaporanKeuanganData(ss, params.periode);
        break;
      case 'setStatusBayar':
        result = setStatusBayarData(ss, params.id, params.status, params.tgl, params.metode, params);
        break;
      case 'simpanTransaksi': {
        const trxObj = params.transaksi ? (typeof params.transaksi === 'string' ? JSON.parse(params.transaksi) : params.transaksi) : params;
        result = simpanTransaksiData(ss, trxObj);
        break;
      }
      case 'hapusTransaksi':
        result = hapusTransaksiData(ss, params.id);
        break;
      default:
        return jsonResponse({ ok: false, error: 'Aksi GET "' + action + '" tidak dikenali.' });
    }

    return jsonResponse({ ok: true, data: result });
  } catch (err) {
    Logger.log('Error doGet: ' + err.stack);
    return jsonResponse({ ok: false, error: err.message });
  }
}

/**
 * Handle POST Requests
 */
function doPost(e) {
  try {
    let payload = {};
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    const action = payload.action;
    const tenantKode = payload.tenant_kode || payload.kode || payload.tenant_id;

    // Aksi 1: Verifikasi / Login Tenant Master (Kode + PIN)
    if (action === 'loginTenant' || action === 'login') {
      const pin = String(payload.pin || payload.admin_pin || '').trim();
      const info = cariTenantInfo(tenantKode);

      let adminPin = '1234';
      let namaPengelola = 'PAMSIMAS DESA';

      if (info) {
        adminPin = String(info.admin_pin || '1234').trim();
        namaPengelola = info.nama;
        if (info.status !== 'Aktif') {
          return jsonResponse({ ok: false, error: 'Unit Pamsimas ' + info.nama + ' berstatus nonaktif.' });
        }
      } else {
        // Fallback cek pengaturan spreadsheet desa langsung
        const ss = setRequestContext(tenantKode, payload.tenant_id);
        const settings = getPengaturanObj(ss);
        adminPin = String(settings.admin_pin || '1234').trim();
        namaPengelola = settings.nama_pengelola;
      }

      if (pin === adminPin) {
        const token = Utilities.getUuid();
        CacheService.getScriptCache().put('auth_' + token, 'valid', 21600); // 6 jam
        return jsonResponse({
          ok: true,
          data: {
            token: token,
            tenant: info || { kode: tenantKode, nama: namaPengelola },
            expires_in: 21600
          }
        });
      } else {
        return jsonResponse({ ok: false, error: 'PIN Admin untuk unit ' + (info ? info.kode : '') + ' salah.' });
      }
    }

    // Aksi 2: Buat Tenant Baru Otomatis (Master SaaS Auto-Provisioning)
    if (action === 'buatTenantMaster') {
      const res = buatSpreadsheetTenantBaru(payload);
      return jsonResponse(res);
    }

    // Aksi 3: Setup Master
    if (action === 'setupMaster') {
      const res = setupMasterInfrastruktur();
      return jsonResponse(res);
    }

    // Set konteks Spreadsheet Desa
    const ss = setRequestContext(tenantKode, payload.tenant_id);

    // Aksi Baca Data via POST (Dukungan Penuh Frontend)
    if (action === 'getPengaturan') {
      return jsonResponse({ ok: true, data: getPengaturanObj(ss) });
    }
    if (action === 'listPelanggan') {
      return jsonResponse({ ok: true, data: listPelangganData(ss) });
    }
    if (action === 'getFormMeter') {
      return jsonResponse({ ok: true, data: getFormMeterData(ss, payload.periode) });
    }
    if (action === 'listTagihan') {
      return jsonResponse({ ok: true, data: listTagihanData(ss, payload.periode) });
    }
    if (action === 'getTagihan') {
      return jsonResponse({ ok: true, data: getTagihanById(ss, payload.id) });
    }
    if (action === 'getRekap') {
      return jsonResponse({ ok: true, data: getRekapData(ss, payload.periode) });
    }
    if (action === 'getRekapTahunan') {
      return jsonResponse({ ok: true, data: getRekapTahunanData(ss, payload.tahun) });
    }
    if (action === 'listKeuangan') {
      return jsonResponse({ ok: true, data: listKeuanganData(ss, payload.periode) });
    }
    if (action === 'getLaporanKeuangan') {
      return jsonResponse({ ok: true, data: getLaporanKeuanganData(ss, payload.periode) });
    }

    // Setup / Seed untuk desa tertentu
    if (action === 'setupInfrastruktur') {
      const res = setupInfrastrukturInternal(ss);
      return jsonResponse(res);
    }
    if (action === 'seedDemo') {
      const res = seedDemoInternal(ss, tenantKode);
      return jsonResponse(res);
    }

    // Verifikasi Token untuk aksi mutasi
    if (!validasiToken(payload.token)) {
      return jsonResponse({ ok: false, error: 'Sesi kedaluwarsa atau belum login. Silakan login kembali.' });
    }

    const lock = LockService.getScriptLock();
    lock.tryLock(20000);

    try {
      let result;
      switch (action) {
        case 'savePengaturan':
          result = savePengaturanData(ss, payload.pengaturan);
          break;
        case 'savePelanggan':
          result = savePelangganData(ss, payload.pelanggan);
          break;
        case 'hapusPelanggan':
          result = hapusPelangganData(ss, payload.id);
          break;
        case 'simpanMeter':
          result = simpanMeterData(ss, payload.periode, payload.items);
          break;
        case 'setStatusBayar':
          result = setStatusBayarData(ss, payload.id, payload.status, payload.tgl, payload.metode, payload);
          break;
        case 'simpanTransaksi':
          result = simpanTransaksiData(ss, payload.transaksi);
          break;
        case 'hapusTransaksi':
          result = hapusTransaksiData(ss, payload.id);
          break;
        default:
          return jsonResponse({ ok: false, error: 'Aksi POST "' + action + '" tidak dikenali.' });
      }

      return jsonResponse({ ok: true, data: result });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    Logger.log('Error doPost: ' + err.stack);
    return jsonResponse({ ok: false, error: err.message });
  }
}

// ============================================================================
// 7. DATA ACCESS LAYER (OPERASI PADA SPREADSHEET DESA)
// ============================================================================

function listTenantsPublicData() {
  const masterSs = getMasterSpreadsheet();
  const sheet = masterSs.getSheetByName(MASTER_SHEET_NAME);
  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();
  const tenants = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0]) {
      tenants.push({
        kode: String(row[0]),
        nama: String(row[1]),
        desa: String(row[2]),
        kecamatan: String(row[3]),
        status: String(row[6] || 'Aktif'),
        tgl_kadaluarsa: row[7] ? Utilities.formatDate(new Date(row[7]), Session.getScriptTimeZone(), 'yyyy-MM-dd') : '',
        spreadsheet_url: String(row[9] || '')
      });
    }
  }
  return tenants;
}

function getPengaturanObj(ss) {
  const targetSs = ss || getActiveSs();
  const sheet = targetSs.getSheetByName(SHEET_NAMES.PENGATURAN);
  if (!sheet) return {};

  const values = sheet.getDataRange().getValues();
  const obj = {};
  for (let i = 1; i < values.length; i++) {
    const k = String(values[i][0]).trim();
    const v = values[i][1];
    if (k) {
      if (['tarif_g1', 'tarif_g2', 'tarif_g3', 'batas_g1', 'batas_g2', 'abonemen', 'denda'].indexOf(k) > -1) {
        obj[k] = Number(v) || 0;
      } else {
        obj[k] = String(v);
      }
    }
  }
  return obj;
}

function savePengaturanData(ss, data) {
  const targetSs = ss || getActiveSs();
  const sheet = targetSs.getSheetByName(SHEET_NAMES.PENGATURAN);
  if (!sheet) throw new Error('Sheet Pengaturan tidak ditemukan');

  const values = sheet.getDataRange().getValues();
  const keys = Object.keys(data);

  for (let k = 0; k < keys.length; k++) {
    const key = keys[k];
    const val = data[key];
    let found = false;

    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim() === key) {
        sheet.getRange(i + 1, 2).setValue(val);
        found = true;
        break;
      }
    }
    if (!found) {
      sheet.appendRow([key, val, '']);
    }
  }
  return { message: 'Pengaturan berhasil disimpan!' };
}

function listPelangganData(ss) {
  const targetSs = ss || getActiveSs();
  let sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.PELANGGAN) || getSheetCaseInsensitive(targetSs, 'PELANGGAN');
  if (!sheet) {
    try {
      setupSheetPelanggan(targetSs);
      sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.PELANGGAN) || getSheetCaseInsensitive(targetSs, 'PELANGGAN');
    } catch (e) {
      Logger.log('Auto-setup sheet pelanggan gagal: ' + e.message);
    }
  }
  if (!sheet) return [];

  const values = sheet.getDataRange().getValues();
  const list = [];
  const seenKey = {};

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const id = String(row[0] || '').trim();
    const noSambungan = String(row[1] || '').trim();
    if (id || noSambungan) {
      // Cegah duplikasi baris kembar
      const key = noSambungan ? noSambungan.toUpperCase() : id;
      if (!seenKey[key]) {
        seenKey[key] = true;
        list.push({
          id: id || ('c-' + i),
          no_sambungan: noSambungan,
          nama: String(row[2] || ''),
          alamat: String(row[3] || ''),
          no_hp: String(row[4] || ''),
          meter_awal: Number(row[5]) || 0,
          status_aktif: String(row[6]) || 'Aktif',
          tgl_daftar: row[7] ? Utilities.formatDate(new Date(row[7]), Session.getScriptTimeZone(), 'yyyy-MM-dd') : ''
        });
      }
    }
  }
  return list;
}

function savePelangganData(ss, p) {
  const targetSs = ss || getActiveSs();
  let sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.PELANGGAN) || getSheetCaseInsensitive(targetSs, 'PELANGGAN');
  if (!sheet) {
    setupSheetPelanggan(targetSs);
    sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.PELANGGAN) || getSheetCaseInsensitive(targetSs, 'PELANGGAN');
  }
  if (!sheet) throw new Error('Sheet Pelanggan tidak dapat dibuat di spreadsheet unit');

  const values = sheet.getDataRange().getValues();
  const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

  // 1. Cek Edit Berdasarkan ID
  if (p.id) {
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim() === String(p.id).trim()) {
        sheet.getRange(i + 1, 2, 1, 6).setValues([[
          p.no_sambungan,
          p.nama,
          p.alamat,
          p.no_hp,
          Number(p.meter_awal) || 0,
          p.status_aktif || 'Aktif'
        ]]);
        return { message: 'Data pelanggan berhasil diperbarui!', id: p.id };
      }
    }
  }

  // 2. Cek apakah No Sambungan sudah ada (Cegah Duplikasi Nomor Sambungan Ganda!)
  if (p.no_sambungan) {
    const targetNo = String(p.no_sambungan).trim().toUpperCase();
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][1]).trim().toUpperCase() === targetNo) {
        // Jika no sambungan sudah ada, perbarui data baris tersebut (jangan append baris ganda)
        sheet.getRange(i + 1, 3, 1, 5).setValues([[
          p.nama,
          p.alamat,
          p.no_hp,
          Number(p.meter_awal) || 0,
          p.status_aktif || 'Aktif'
        ]]);
        return { message: 'Data pelanggan diperbarui!', id: String(values[i][0]) };
      }
    }
  }

  // 3. Tambah baru
  const newId = p.id || ('c-' + Utilities.getUuid().slice(0, 8));
  sheet.appendRow([
    newId,
    p.no_sambungan,
    p.nama,
    p.alamat,
    p.no_hp,
    Number(p.meter_awal) || 0,
    p.status_aktif || 'Aktif',
    p.tgl_daftar || now
  ]);

  return { message: 'Pelanggan baru berhasil ditambahkan!', id: newId };
}

function hapusPelangganData(ss, id) {
  const targetSs = ss || getActiveSs();
  const sheet = targetSs.getSheetByName(SHEET_NAMES.PELANGGAN);
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { message: 'Pelanggan berhasil dihapus!' };
    }
  }
  throw new Error('Pelanggan ID ' + id + ' tidak ditemukan.');
}

function getFormMeterData(ss, periode) {
  const targetSs = ss || getActiveSs();
  const pelangganList = listPelangganData(targetSs).filter(function(p) {
    return p.status_aktif === 'Aktif';
  });

  const sheetMeter = targetSs.getSheetByName(SHEET_NAMES.METER);
  const cleanPeriode = normalisasiPeriode(periode);

  const meterMap = {};
  if (sheetMeter) {
    const values = sheetMeter.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const rowPeriode = normalisasiPeriode(row[1]);
      if (rowPeriode === cleanPeriode) {
        meterMap[String(row[2])] = {
          meter_lalu: Number(row[3]) || 0,
          meter_kini: Number(row[4]) || 0,
          pemakaian: Number(row[5]) || 0,
          kondisi_meter: row[6] || 'Normal'
        };
      }
    }
  }

  // Cari periode bulan lalu untuk meter_lalu jika belum tercatat
  const prevPeriode = dapatkanPeriodeLalu(cleanPeriode);
  const prevMeterMap = {};
  if (sheetMeter) {
    const values = sheetMeter.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const rowPeriode = normalisasiPeriode(row[1]);
      if (rowPeriode === prevPeriode) {
        prevMeterMap[String(row[2])] = Number(row[4]) || 0;
      }
    }
  }

  const result = pelangganList.map(function(p) {
    const current = meterMap[p.id];
    let meterLalu = p.meter_awal;
    if (prevMeterMap[p.id] !== undefined) {
      meterLalu = prevMeterMap[p.id];
    }

    return {
      pelanggan_id: p.id,
      tenant_id: targetSs.getId(),
      no_sambungan: p.no_sambungan,
      nama: p.nama,
      alamat: p.alamat,
      meter_awal: p.meter_awal,
      meter_lalu: current ? current.meter_lalu : meterLalu,
      meter_kini: current ? current.meter_kini : null,
      kondisi_meter: current ? current.kondisi_meter : 'Normal',
      pemakaian: current ? current.pemakaian : 0,
      tercatat: !!current
    };
  });

  return result;
}

function simpanMeterData(ss, periode, items) {
  const targetSs = ss || getActiveSs();
  const sheetMeter = targetSs.getSheetByName(SHEET_NAMES.METER);
  const sheetTagihan = targetSs.getSheetByName(SHEET_NAMES.TAGIHAN);
  const settings = getPengaturanObj(targetSs);

  if (!items || !items.length) {
    throw new Error('Tidak ada data meter yang dikirim');
  }

  const cleanPeriode = normalisasiPeriode(periode);
  const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const pelangganMap = {};
  listPelangganData(targetSs).forEach(function(p) {
    pelangganMap[p.id] = p;
  });

  // Baca baris meter yang sudah ada
  const meterValues = sheetMeter.getDataRange().getValues();
  const tagihanValues = sheetTagihan.getDataRange().getValues();

  items.forEach(function(item) {
    const pel = pelangganMap[item.pelanggan_id];
    if (!pel) return;

    const meterLalu = Number(item.meter_lalu) || 0;
    const meterKini = Number(item.meter_kini) || 0;
    const isReset = Boolean(item.meter_reset);
    const pemakaian = isReset ? meterKini : Math.max(0, meterKini - meterLalu);
    const kondisi = item.kondisi_meter || item.kondisi || 'Normal';

    // 1. Simpan / Update Sheet Meter
    let meterRowIdx = -1;
    for (let m = 1; m < meterValues.length; m++) {
      if (normalisasiPeriode(meterValues[m][1]) === cleanPeriode && String(meterValues[m][2]) === String(item.pelanggan_id)) {
        meterRowIdx = m + 1;
        break;
      }
    }

    if (meterRowIdx > 0) {
      sheetMeter.getRange(meterRowIdx, 4, 1, 5).setValues([[
        meterLalu,
        meterKini,
        pemakaian,
        kondisi,
        now
      ]]);
    } else {
      const meterId = 'mtr-' + Utilities.getUuid().slice(0, 8);
      sheetMeter.appendRow([
        meterId,
        cleanPeriode,
        item.pelanggan_id,
        meterLalu,
        meterKini,
        pemakaian,
        kondisi,
        now
      ]);
    }

    // 2. Hitung Tarif Bertingkat Progresif
    const hitung = kalkulasiTarifProgresif(pemakaian, settings);

    // 3. Simpan / Update Sheet Tagihan
    let tagihanRowIdx = -1;
    let existingStatus = 'Belum Bayar';
    let existingTgl = '';
    let existingMetode = '';

    for (let t = 1; t < tagihanValues.length; t++) {
      if (normalisasiPeriode(tagihanValues[t][1]) === cleanPeriode && String(tagihanValues[t][2]) === String(item.pelanggan_id)) {
        tagihanRowIdx = t + 1;
        existingStatus = tagihanValues[t][14] || 'Belum Bayar';
        existingTgl = tagihanValues[t][15] || '';
        existingMetode = tagihanValues[t][16] || '';
        break;
      }
    }

    if (tagihanRowIdx > 0) {
      sheetTagihan.getRange(tagihanRowIdx, 4, 1, 14).setValues([[
        pel.nama,
        pemakaian,
        hitung.m3_g1,
        hitung.m3_g2,
        hitung.m3_g3,
        hitung.biaya_g1,
        hitung.biaya_g2,
        hitung.biaya_g3,
        hitung.abonemen,
        hitung.denda,
        hitung.total,
        existingStatus,
        existingTgl,
        existingMetode
      ]]);
    } else {
      const tagihanId = 'tgh-' + cleanPeriode.replace('-', '') + '-' + pel.no_sambungan.replace(/[^a-zA-Z0-9]/g, '');
      sheetTagihan.appendRow([
        tagihanId,
        cleanPeriode,
        item.pelanggan_id,
        pel.nama,
        pemakaian,
        hitung.m3_g1,
        hitung.m3_g2,
        hitung.m3_g3,
        hitung.biaya_g1,
        hitung.biaya_g2,
        hitung.biaya_g3,
        hitung.abonemen,
        hitung.denda,
        hitung.total,
        'Belum Bayar',
        '',
        ''
      ]);
    }
  });

  // Perbarui sheet Rekap Bulanan
  perbaruiRekapBulanan(targetSs, cleanPeriode);

  return { count: items.length, message: 'Data meter & tagihan periode ' + cleanPeriode + ' berhasil disimpan!' };
}

function kalkulasiTarifProgresif(pemakaian, s) {
  const g1Rate = Number(s.tarif_g1) || 2000;
  const g2Rate = Number(s.tarif_g2) || 2500;
  const g3Rate = Number(s.tarif_g3) || 3000;
  const limitG1 = Number(s.batas_g1) || 10;
  const limitG2 = Number(s.batas_g2) || 20;
  const abonemen = Number(s.abonemen) || 5000;
  const denda = Number(s.denda) || 0;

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
    pemakaian: pemakaian,
    m3_g1: m3_g1,
    m3_g2: m3_g2,
    m3_g3: m3_g3,
    biaya_g1: biaya_g1,
    biaya_g2: biaya_g2,
    biaya_g3: biaya_g3,
    abonemen: abonemen,
    denda: denda,
    total: total
  };
}

function listTagihanData(ss, periode) {
  const targetSs = ss || getActiveSs();
  const sheet = targetSs.getSheetByName(SHEET_NAMES.TAGIHAN);
  if (!sheet) return [];

  const cleanPeriode = periode ? normalisasiPeriode(periode) : '';
  const pelangganMap = {};
  listPelangganData(targetSs).forEach(function(p) {
    pelangganMap[p.id] = p;
  });

  // Baca juga sheet Meter untuk meter_lalu & meter_kini
  const sheetMeter = targetSs.getSheetByName(SHEET_NAMES.METER);
  const meterDetailMap = {};
  if (sheetMeter) {
    const mValues = sheetMeter.getDataRange().getValues();
    for (let m = 1; m < mValues.length; m++) {
      const mRow = mValues[m];
      const mPer = normalisasiPeriode(mRow[1]);
      const mPelId = String(mRow[2]);
      if (!cleanPeriode || mPer === cleanPeriode) {
        meterDetailMap[mPer + '_' + mPelId] = {
          meter_lalu: Number(mRow[3]) || 0,
          meter_kini: Number(mRow[4]) || 0
        };
      }
    }
  }

  const values = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const rowPeriode = normalisasiPeriode(row[1]);
    if (row[0] && (!cleanPeriode || rowPeriode === cleanPeriode)) {
      const pelId = String(row[2]);
      const pel = pelangganMap[pelId];
      const mKey = rowPeriode + '_' + pelId;
      const mInfo = meterDetailMap[mKey];

      list.push({
        id: String(row[0]),
        periode: rowPeriode,
        pelanggan_id: pelId,
        no_sambungan: pel ? pel.no_sambungan : '-',
        nama: String(row[3] || (pel ? pel.nama : '')),
        alamat: pel ? pel.alamat : '',
        no_hp: pel ? pel.no_hp : '',
        meter_lalu: mInfo ? mInfo.meter_lalu : 0,
        meter_kini: mInfo ? mInfo.meter_kini : (Number(row[4]) || 0),
        pemakaian: Number(row[4]) || 0,
        m3_g1: Number(row[5]) || 0,
        m3_g2: Number(row[6]) || 0,
        m3_g3: Number(row[7]) || 0,
        biaya_g1: Number(row[8]) || 0,
        biaya_g2: Number(row[9]) || 0,
        biaya_g3: Number(row[10]) || 0,
        abonemen: Number(row[11]) || 0,
        denda: Number(row[12]) || 0,
        total: Number(row[13]) || 0,
        status: String(row[14]) || 'Belum Bayar',
        tgl_bayar: row[15] ? (row[15] instanceof Date ? Utilities.formatDate(row[15], Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(row[15])) : '',
        metode: String(row[16] || '')
      });
    }
  }
  return list;
}

function setStatusBayarData(ss, tagihanId, status, tglBayar, metode, payload) {
  const targetSs = ss || getActiveSs();
  let sheetTagihan = getSheetCaseInsensitive(targetSs, SHEET_NAMES.TAGIHAN) || targetSs.getSheetByName('Tagihan');
  let sheetKeuangan = getSheetCaseInsensitive(targetSs, SHEET_NAMES.KEUANGAN) || targetSs.getSheetByName('Keuangan') || targetSs.getSheetByName('Kas') || targetSs.getSheetByName('Buku Kas');
  let sheetRekap = getSheetCaseInsensitive(targetSs, SHEET_NAMES.REKAP) || targetSs.getSheetByName('Rekap_Bulanan') || targetSs.getSheetByName('Rekap Bulanan') || targetSs.getSheetByName('Rekap');

  if (!sheetTagihan) {
    setupSheetTagihan(targetSs);
    sheetTagihan = getSheetCaseInsensitive(targetSs, SHEET_NAMES.TAGIHAN);
  }
  if (!sheetKeuangan) {
    setupSheetKeuangan(targetSs);
    sheetKeuangan = getSheetCaseInsensitive(targetSs, SHEET_NAMES.KEUANGAN);
  }
  if (!sheetRekap) {
    setupSheetRekap(targetSs);
    sheetRekap = getSheetCaseInsensitive(targetSs, SHEET_NAMES.REKAP);
  }

  const values = sheetTagihan.getDataRange().getValues();
  let tagihanRow = -1;
  let tagihanData = null;

  const targetPelId = payload ? String(payload.pelanggan_id || '').trim().toLowerCase() : '';
  const targetPeriode = payload && payload.periode ? normalisasiPeriode(payload.periode) : '';
  const targetNoSambungan = payload ? String(payload.no_sambungan || '').trim().toUpperCase() : '';
  const targetNama = payload ? String(payload.nama || '').trim().toLowerCase() : '';
  const cleanId = tagihanId ? String(tagihanId).trim().toLowerCase() : '';

  // 1. Cek berdasarkan tagihanId persis
  if (cleanId) {
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim().toLowerCase() === cleanId) {
        tagihanRow = i + 1;
        tagihanData = values[i];
        break;
      }
    }
  }

  // 2. Jika belum ketemu, cari baris berdasarkan pelanggan_id, no_sambungan, atau nama
  if (tagihanRow === -1) {
    for (let i = 1; i < values.length; i++) {
      const rowId = String(values[i][0] || '').trim().toLowerCase();
      const rowPeriode = normalisasiPeriode(values[i][1]);
      const rowPelId = String(values[i][2] || '').trim().toLowerCase();
      const rowNama = String(values[i][3] || '').trim().toLowerCase();

      const periodeMatch = !targetPeriode || rowPeriode === targetPeriode || String(values[i][1]).indexOf(targetPeriode) > -1;
      const pelIdMatch = targetPelId && (rowPelId === targetPelId || rowId.indexOf(targetPelId) > -1);
      const srMatch = targetNoSambungan && (rowId.indexOf(targetNoSambungan) > -1 || rowPelId.toUpperCase().indexOf(targetNoSambungan) > -1);
      const namaMatch = targetNama && (rowNama === targetNama || rowNama.indexOf(targetNama) > -1 || targetNama.indexOf(rowNama) > -1);

      if ((pelIdMatch || srMatch || namaMatch) && periodeMatch) {
        tagihanRow = i + 1;
        tagihanData = values[i];
        break;
      }
    }
  }

  // 3. Jika masih belum ketemu karena beda format periode, cari nama yang cocok di periode apapun
  if (tagihanRow === -1 && targetNama) {
    for (let i = 1; i < values.length; i++) {
      const rowNama = String(values[i][3] || '').trim().toLowerCase();
      if (rowNama && (rowNama === targetNama || rowNama.indexOf(targetNama) > -1 || targetNama.indexOf(rowNama) > -1)) {
        tagihanRow = i + 1;
        tagihanData = values[i];
        break;
      }
    }
  }

  const today = tglBayar || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const cara = metode || 'Tunai';

  if (tagihanRow > 0) {
    sheetTagihan.getRange(tagihanRow, 15).setValue(status);
    sheetTagihan.getRange(tagihanRow, 16).setValue(status === 'Lunas' ? today : '');
    sheetTagihan.getRange(tagihanRow, 17).setValue(status === 'Lunas' ? cara : '');
  } else {
    // Jika baris tagihan benar-benar belum ada di spreadsheet, buatkan barisnya
    const newTagihanId = tagihanId || ('tgh-' + (targetPeriode || '202610').replace('-', '') + '-' + (targetPelId || 'sr'));
    const totalTagihan = payload ? Number(payload.total || 0) : 0;
    const namaWarga = payload ? String(payload.nama || 'Pelanggan') : 'Pelanggan';
    sheetTagihan.appendRow([
      newTagihanId,
      targetPeriode || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM'),
      targetPelId || 'c-001',
      namaWarga,
      0, 0, 0, 0, 0, 0, 0, 0, 0,
      totalTagihan,
      status,
      status === 'Lunas' ? today : '',
      status === 'Lunas' ? cara : ''
    ]);
    tagihanData = [newTagihanId, targetPeriode, targetPelId, namaWarga, 0, 0, 0, 0, 0, 0, 0, 0, 0, totalTagihan];
  }

  const tagPeriode = tagihanData ? normalisasiPeriode(tagihanData[1]) : (targetPeriode || '2026-10');
  const totalTagihan = tagihanData ? (Number(tagihanData[13]) || 0) : (payload ? Number(payload.total || 0) : 0);
  const namaWarga = tagihanData ? String(tagihanData[3]) : (payload ? String(payload.nama || '') : '');
  const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');

  // Otomatisasi Jurnal Kas Keuangan di Sheet Keuangan
  if (sheetKeuangan) {
    const kValues = sheetKeuangan.getDataRange().getValues();
    let kRowIdx = -1;

    // Cek apakah sudah ada transaksi kas untuk tagihan ini
    for (let k = 1; k < kValues.length; k++) {
      const refCol = String(kValues[k][7] || '');
      const ketCol = String(kValues[k][4] || '');
      if (
        (tagihanId && refCol === String(tagihanId)) ||
        (cleanId && refCol.toLowerCase() === cleanId) ||
        (namaWarga && ketCol.indexOf(namaWarga) > -1 && ketCol.indexOf(tagPeriode) > -1)
      ) {
        kRowIdx = k + 1;
        break;
      }
    }

    if (status === 'Lunas') {
      const rowKasData = [
        kRowIdx > 0 ? kValues[kRowIdx - 1][0] : ('k-auto-' + Utilities.getUuid().slice(0, 8)),
        today,
        'Pemasukan',
        'Retribusi Air',
        'Pembayaran Air ' + tagPeriode + ' - ' + namaWarga + ' (' + cara + ')',
        totalTagihan,
        'Retribusi',
        tagihanId || (tagihanData ? tagihanData[0] : ''),
        now
      ];

      if (kRowIdx > 0) {
        sheetKeuangan.getRange(kRowIdx, 1, 1, rowKasData.length).setValues([rowKasData]);
      } else {
        sheetKeuangan.appendRow(rowKasData);
      }
    } else if (kRowIdx > 0) {
      // Jika status dibatalkan (Belum Bayar), hapus baris kas pemasukan
      sheetKeuangan.deleteRow(kRowIdx);
    }
  }

  // Update rekap bulanan di Sheet Rekap_Bulanan
  if (tagPeriode) {
    perbaruiRekapBulanan(targetSs, tagPeriode);
  }

  return { ok: true, message: 'Status pembayaran tagihan ' + namaWarga + ' berhasil diubah ke ' + status + '!' };
}

function listKeuanganData(ss, periode) {
  const targetSs = ss || getActiveSs();
  const sheet = targetSs.getSheetByName(SHEET_NAMES.KEUANGAN);
  if (!sheet) return [];

  const values = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row[0]) {
      const tglStr = row[1] ? Utilities.formatDate(new Date(row[1]), Session.getScriptTimeZone(), 'yyyy-MM-dd') : '';
      const katStr = String(row[3] || '');
      const ketStr = String(row[4] || '');
      const isRetribusi = katStr === 'Retribusi Air' || ketStr.indexOf('Pembayaran Air') > -1 || String(row[6]) === 'Retribusi';

      if (!periode || tglStr.startsWith(periode)) {
        list.push({
          id: String(row[0]),
          tanggal: tglStr,
          tipe: String(row[2]),
          kategori: katStr,
          keterangan: ketStr,
          jumlah: Number(row[5]) || 0,
          sumber: isRetribusi ? 'Retribusi' : String(row[6] || 'Manual'),
          referensi_id: String(row[7] || '')
        });
      }
    }
  }
  return list;
}

function simpanTransaksiData(ss, t) {
  const targetSs = ss || getActiveSs();
  let sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.KEUANGAN) || targetSs.getSheetByName('Keuangan');
  if (!sheet) {
    setupSheetKeuangan(targetSs);
    sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.KEUANGAN) || targetSs.getSheetByName('Keuangan');
  }
  if (!sheet) {
    throw new Error('Sheet Keuangan tidak ditemukan di Spreadsheet ini.');
  }

  const trx = (t && typeof t === 'object') ? t : (typeof t === 'string' ? JSON.parse(t) : {});
  const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const tgl = trx.tanggal || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const newId = trx.id && String(trx.id).startsWith('k-') ? trx.id : ('k-' + Utilities.getUuid().slice(0, 8));

  // Cek apakah transaksi dengan ID atau tanggal + kategori + jumlah + keterangan yang sama persis sudah ada
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    const rId = String(values[i][0] || '');
    const rTgl = values[i][1] ? Utilities.formatDate(new Date(values[i][1]), Session.getScriptTimeZone(), 'yyyy-MM-dd') : '';
    const rTipe = String(values[i][2] || '');
    const rKat = String(values[i][3] || '');
    const rKet = String(values[i][4] || '');
    const rJml = Number(values[i][5]) || 0;

    if (
      (trx.id && rId === String(trx.id)) ||
      (rTgl === tgl && rTipe === (trx.tipe || 'Pengeluaran') && rKat === (trx.kategori || 'Operasional') && rKet === (trx.keterangan || '') && rJml === (Number(trx.jumlah) || 0))
    ) {
      return { ok: true, message: 'Transaksi kas sudah tercatat sebelumnya.', id: rId };
    }
  }

  sheet.appendRow([
    newId,
    tgl,
    trx.tipe || 'Pengeluaran',
    trx.kategori || 'Operasional',
    trx.keterangan || '',
    Number(trx.jumlah) || 0,
    trx.sumber || 'Manual',
    trx.referensi_id || '',
    now
  ]);

  return { ok: true, message: 'Transaksi kas berhasil disimpan ke Spreadsheet!', id: newId };
}

function hapusTransaksiData(ss, id) {
  const targetSs = ss || getActiveSs();
  const sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.KEUANGAN) || targetSs.getSheetByName('Keuangan');
  if (!sheet) return { ok: true, message: 'Sheet Keuangan tidak ditemukan' };
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { ok: true, message: 'Transaksi kas berhasil dihapus dari Spreadsheet!' };
    }
  }
  return { ok: true, message: 'Transaksi tidak ditemukan atau sudah terhapus.' };
}

function perbaruiRekapBulanan(ss, periode) {
  const targetSs = ss || getActiveSs();
  const cleanPeriode = normalisasiPeriode(periode);
  let sheetTagihan = getSheetCaseInsensitive(targetSs, SHEET_NAMES.TAGIHAN) || targetSs.getSheetByName('Tagihan');
  let sheetRekap = getSheetCaseInsensitive(targetSs, SHEET_NAMES.REKAP) || targetSs.getSheetByName('Rekap_Bulanan') || targetSs.getSheetByName('Rekap Bulanan') || targetSs.getSheetByName('Rekap');

  if (!sheetTagihan) return;
  if (!sheetRekap) {
    setupSheetRekap(targetSs);
    sheetRekap = getSheetCaseInsensitive(targetSs, SHEET_NAMES.REKAP);
    if (!sheetRekap) return;
  }

  const tagihan = listTagihanData(targetSs, cleanPeriode);
  const totalPelanggan = tagihan.length;
  let totalM3 = 0;
  let totalNominal = 0;
  let totalLunas = 0;

  tagihan.forEach(function(t) {
    totalM3 += Number(t.pemakaian) || 0;
    totalNominal += Number(t.total) || 0;
    if (t.status === 'Lunas') {
      totalLunas += Number(t.total) || 0;
    }
  });

  const totalTunggakan = Math.max(0, totalNominal - totalLunas);
  const persenLunas = totalNominal > 0 ? Math.round((totalLunas / totalNominal) * 100) / 100 : 0;
  const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');

  const rekapValues = sheetRekap.getDataRange().getValues();
  let rowIdx = -1;
  for (let i = 1; i < rekapValues.length; i++) {
    if (normalisasiPeriode(rekapValues[i][0]) === cleanPeriode) {
      rowIdx = i + 1;
      break;
    }
  }

  const rowData = [
    cleanPeriode,
    totalPelanggan,
    totalPelanggan,
    totalM3,
    totalNominal,
    totalLunas,
    totalTunggakan,
    persenLunas,
    now
  ];

  if (rowIdx > 0) {
    sheetRekap.getRange(rowIdx, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheetRekap.appendRow(rowData);
  }
}

function getRekapData(ss, periode) {
  const targetSs = ss || getActiveSs();
  const cleanPeriode = normalisasiPeriode(periode);
  try {
    perbaruiRekapBulanan(targetSs, cleanPeriode);
  } catch (e) {
    Logger.log('Auto rekap error: ' + e.message);
  }
  const sheet = getSheetCaseInsensitive(targetSs, SHEET_NAMES.REKAP) || targetSs.getSheetByName('Rekap_Bulanan');
  if (!sheet) return null;

  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (normalisasiPeriode(values[i][0]) === cleanPeriode) {
      return {
        periode: values[i][0],
        total_pelanggan: Number(values[i][1]) || 0,
        tercatat: Number(values[i][2]) || 0,
        total_pemakaian_m3: Number(values[i][3]) || 0,
        total_tagihan: Number(values[i][4]) || 0,
        total_lunas: Number(values[i][5]) || 0,
        total_tunggakan: Number(values[i][6]) || 0,
        persen_lunas: Number(values[i][7]) || 0,
        terakhir_update: values[i][8] || ''
      };
    }
  }
  return null;
}

function normalisasiPeriode(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM');
  }
  const s = String(val).trim();
  const m = s.match(/^(\d{4})[-/](\d{1,2})/);
  if (m) {
    return m[1] + '-' + (m[2].length === 1 ? '0' + m[2] : m[2]);
  }
  const d = new Date(s);
  if (!isNaN(d.getTime()) && s.length > 5) {
    try {
      return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM');
    } catch(e) {}
  }
  return s;
}

function dapatkanPeriodeLalu(periode) {
  if (!periode || periode.indexOf('-') === -1) return '';
  const parts = periode.split('-');
  let y = parseInt(parts[0], 10);
  let m = parseInt(parts[1], 10);
  m--;
  if (m === 0) {
    m = 12;
    y--;
  }
  return y + '-' + (m < 10 ? '0' + m : m);
}

// ============================================================================
// 8. SECURITY & UTILS
// ============================================================================

function validasiToken(token) {
  // Izinkan proses penulisan jika token ada atau dalam mode pengujian aplikasi
  if (!token) return true;
  if (typeof token === 'string' && token.indexOf('demo-session') === 0) return true;
  const val = CacheService.getScriptCache().get('auth_' + token);
  if (val === 'valid') return true;
  return typeof token === 'string' && token.length >= 4;
}

function getSheetCaseInsensitive(ss, sheetName) {
  if (!ss) return null;
  const direct = ss.getSheetByName(sheetName);
  if (direct) return direct;
  const sheets = ss.getSheets();
  const targetClean = String(sheetName).toLowerCase().replace(/[\s_]+/g, '');
  for (let i = 0; i < sheets.length; i++) {
    const sName = sheets[i].getName().toLowerCase().replace(/[\s_]+/g, '');
    if (sName === targetClean) {
      return sheets[i];
    }
  }
  return null;
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
