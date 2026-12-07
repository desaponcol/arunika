import React from 'react';
import {
  X,
  Droplets,
  Smartphone,
  Layers,
  Sparkles,
  Printer,
  Wallet,
  MessageSquare,
  Cloud,
  CheckCircle2,
  ExternalLink,
  Heart,
  Globe,
  Mail,
  ShieldCheck,
  Award
} from 'lucide-react';

interface TentangModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TentangModal: React.FC<TentangModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const fiturUnggulan = [
    {
      icon: Smartphone,
      title: 'PWA & Mode Offline Lapangan',
      desc: 'Dapat diinstal langsung ke layar utama ponsel (Android & iOS). Petugas tetap bisa mencatat meteran air di daerah pelosok desa tanpa koneksi internet.'
    },
    {
      icon: Layers,
      title: 'Multi-Tenant (Multi-Desa / Unit)',
      desc: 'Mampu mengelola beberapa unit Pamsimas atau desa berbeda dalam satu aplikasi dengan struktur tarif, pelanggan, dan kas yang terpisah aman.'
    },
    {
      icon: Sparkles,
      title: 'Input Meter Ergonomis & Cepat',
      desc: 'Dilengkapi keyboard numerik otomatis, penyimpanan langsung per kartu, serta catatan kondisi meter (buram, bocor, kosong).'
    },
    {
      icon: Droplets,
      title: 'Kalkulasi Tarif Bertingkat Progresif',
      desc: 'Otomatis menghitung pemakaian ke Grade 1, Grade 2, Grade 3 ditambah abonemen tetap dan denda sesuai aturan baku Pamsimas desa.'
    },
    {
      icon: Printer,
      title: 'Cetak Kwitansi Ganda (A5 & 58mm Thermal)',
      desc: 'Mendukung format kwitansi resmi desa ukuran A5/HVS dan cetak struk mini thermal 58mm untuk printer Bluetooth portabel petugas di lapangan.'
    },
    {
      icon: Wallet,
      title: 'Buku Kas Keuangan Terintegrasi',
      desc: 'Setiap tagihan yang ditandai Lunas otomatis tercatat di kas desa sebagai pemasukan retribusi air, lengkap dengan grafik visual perbandingan kas.'
    },
    {
      icon: MessageSquare,
      title: 'Kirim Pemberitahuan WhatsApp 1-Klik',
      desc: 'Kirim rincian pemakaian air dan bukti tagihan langsung ke nomor WhatsApp pelanggan dengan templat pesan siap kirim.'
    },
    {
      icon: Cloud,
      title: 'Database Google Sheets & Apps Script',
      desc: 'Data tersimpan rapi dan aman di Google Drive pengelola desa menggunakan Google Spreadsheet tanpa biaya lisensi server bulanan.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-gradient-to-r from-cyan-600 via-sky-600 to-blue-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white p-1 shadow-md flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="https://res.cloudinary.com/maswardi/image/upload/v1790783333/Screenshot_2026-09-30_224730_ftzont.png"
                alt="Logo C-PAM"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg tracking-tight">
                Tentang C-PAM
              </h3>
              <p className="text-xs text-cyan-100 font-medium">
                Smart Water Management (PWA Mobile-First)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Scrollable */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6 text-xs sm:text-sm">
          {/* Section 1: Deskripsi Aplikasi */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-bold uppercase tracking-wider text-[11px]">
              <ShieldCheck className="w-4 h-4" />
              Deskripsi Aplikasi
            </div>
            <h4 className="font-bold text-base text-slate-900 dark:text-white">
              Solusi Cerdas Pengelolaan Air Bersih Desa
            </h4>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-xs sm:text-sm">
              <strong>C-PAM (Smart Water Management)</strong> dirancang khusus sebagai aplikasi web mobile-first berbasis <em>Progressive Web App (PWA)</em> untuk memudahkan para pengelola Pamsimas, BUMDes, KP-SPAMS, dan unit pengairan desa. Aplikasi ini menjawab tantangan pencatatan meter manual kertas yang rentan hilang, mempermudah hitungan tarif progresif, mempercepat cetak bukti kwitansi bagi warga, serta menghadirkan transparansi pembukuan kas retribusi desa.
            </p>
          </div>

          {/* Section 2: Fitur-Fitur Unggulan */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-bold uppercase tracking-wider text-[11px]">
              <Award className="w-4 h-4" />
              Fitur-Fitur Unggulan
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {fiturUnggulan.map((f, i) => {
                const Icon = f.icon;
                return (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 space-y-1.5 hover:border-cyan-400 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-600 flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                        {f.title}
                      </h5>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {f.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Profil Pengembang - Arunika Kreatif Media */}
          <div className="pt-2">
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 text-white border border-slate-700/60 shadow-xl space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 bg-cyan-950/80 border border-cyan-800/80 px-2.5 py-0.5 rounded-full">
                  Profil Pengembang
                </span>
                <span className="text-[11px] text-slate-400">
                  Kreativitas & Teknologi Desa
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                {/* Logo Arunika Kreatif Media (Utuh dan Tidak Terpotong) */}
                <div className="relative group shrink-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-white p-2 shadow-lg ring-2 ring-cyan-400/40 flex items-center justify-center">
                    <img
                      src="https://res.cloudinary.com/maswardi/image/upload/v1775745397/akm_yq9a7m.png"
                      alt="Logo Arunika Kreatif Media"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <h4 className="font-black text-lg sm:text-xl text-white tracking-tight">
                    Arunika Kreatif Media
                  </h4>
                  <p className="text-xs text-cyan-300 font-medium">
                    Creative Digital Studio & Smart Village Solutions
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    <strong>Arunika Kreatif Media</strong> adalah agensi kreatif dan studio transformasi digital yang berkomitmen menghadirkan solusi teknologi mutakhir yang ramah pengguna, inklusif, dan berdaya guna nyata untuk kemajuan desa mandiri, BUMDes, UMKM, dan komunitas masyarakat Indonesia.
                  </p>

                  {/* Kontak Person Pengembang WhatsApp */}
                  <div className="pt-2">
                    <a
                      href="https://wa.me/6285150617732?text=Halo%20Pengembang%20Arunika%20Kreatif%20Media,%20saya%20ingin%20konsultasi%20aplikasi%20Counter%20Pamsimas"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all active:scale-95 group"
                    >
                      <MessageSquare className="w-3.5 h-3.5 fill-white" />
                      <span>WhatsApp Pengembang: <strong>085150617732</strong></span>
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Developer Badges & Values */}
              <div className="pt-2 border-t border-slate-700/70 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Teknologi Ramah Desa</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Desain Mobile-First</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Serverless & Efisien</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between text-xs">
          <div className="text-slate-500 text-[11px] flex items-center gap-1">
            <span>Dibuat dengan dedikasi untuk kemandirian desa</span>
            <Heart className="w-3 h-3 text-rose-500 inline fill-rose-500" />
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-xl text-xs hover:opacity-90 transition-opacity"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
