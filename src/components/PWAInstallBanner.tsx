import React, { useState } from 'react';
import { Download, Smartphone, X, Share2, PlusSquare, Sparkles, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Jika sudah terpasang sebagai aplikasi standalone atau ditutup pengguna
  if (isInstalled || dismissed) {
    return null;
  }

  // Jika tidak installable dan bukan iOS, jangan tampilkan
  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      <div className="bg-gradient-to-r from-cyan-600 via-sky-600 to-blue-600 text-white px-3 py-2 text-xs no-print shadow-md border-b border-cyan-500/30">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-white p-0.5 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="https://res.cloudinary.com/maswardi/image/upload/v1790783333/Screenshot_2026-09-30_224730_ftzont.png"
                alt="Logo C-PAM"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="font-bold tracking-tight block truncate sm:inline">
                Pasang Aplikasi C-PAM di Layar Utama HP
              </span>
              <span className="hidden sm:inline text-cyan-100 text-[11px] ml-1.5">
                • Buka lebih cepat tanpa browser & bisa input offline
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isInstallable && (
              <button
                onClick={install}
                className="flex items-center gap-1.5 bg-white text-cyan-700 hover:bg-cyan-50 px-3 py-1 rounded-lg font-bold text-xs shadow-sm transition-all active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install App</span>
              </button>
            )}

            {isIOS && (
              <button
                onClick={() => setShowIOSGuide(true)}
                className="flex items-center gap-1.5 bg-white text-cyan-700 hover:bg-cyan-50 px-3 py-1 rounded-lg font-bold text-xs shadow-sm transition-all active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Pasang di iOS</span>
              </button>
            )}

            <button
              onClick={() => setDismissed(true)}
              className="p-1 rounded-lg text-cyan-200 hover:text-white hover:bg-white/10"
              title="Tutup pemberitahuan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* iOS Safari Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Pasang di iPhone / iPad
                </h3>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white block">
                    Buka Menu Berbagi (Share)
                  </span>
                  <span>
                    Ketuk ikon <strong>Share</strong> (<Share2 className="w-3.5 h-3.5 inline mx-0.5" />) di baris bawah Safari.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white block">
                    Tambah ke Layar Utama
                  </span>
                  <span>
                    Gulir ke bawah dan pilih <strong>"Tambah ke Layar Utama"</strong> (<PlusSquare className="w-3.5 h-3.5 inline mx-0.5" />).
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white block">
                    Siap Digunakan
                  </span>
                  <span>
                    Ikon Pamsimas akan muncul di layar ponsel Anda seperti aplikasi asli!
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-xl text-xs hover:opacity-90 transition-opacity"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
