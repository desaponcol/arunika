import React from 'react';
import { Home, Users, Gauge, Banknote, Receipt } from 'lucide-react';
import { NavTab } from '../types';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab
}) => {
  return (
    <nav
      aria-label="Navigasi Utama Bawah"
      className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] transition-colors no-print"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="max-w-2xl mx-auto grid grid-cols-5 items-center h-16 px-1">
        {/* 1. Beranda */}
        <button
          type="button"
          onClick={() => onSelectTab('beranda')}
          aria-current={activeTab === 'beranda' ? 'page' : undefined}
          className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors active:scale-95 ${
            activeTab === 'beranda'
              ? 'text-cyan-700 dark:text-cyan-400 font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] leading-none">Beranda</span>
        </button>

        {/* 2. Pelanggan */}
        <button
          type="button"
          onClick={() => onSelectTab('pelanggan')}
          aria-current={activeTab === 'pelanggan' ? 'page' : undefined}
          className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors active:scale-95 ${
            activeTab === 'pelanggan'
              ? 'text-cyan-700 dark:text-cyan-400 font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[11px] leading-none">Pelanggan</span>
        </button>

        {/* 3. Input Meter (Tombol Bulat Menonjol di Tengah) */}
        <div className="flex flex-col items-center justify-center h-full relative">
          <button
            type="button"
            onClick={() => onSelectTab('input_meter')}
            aria-current={activeTab === 'input_meter' ? 'page' : undefined}
            aria-label="Input Meter"
            className="flex flex-col items-center justify-center -mt-4 group active:scale-95 transition-transform"
          >
            <span
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg ring-4 ring-white dark:ring-slate-900 transition-colors ${
                activeTab === 'input_meter'
                  ? 'bg-cyan-700 text-white'
                  : 'bg-cyan-600 hover:bg-cyan-700 text-white'
              }`}
            >
              <Gauge className="w-6 h-6" />
            </span>
            <span
              className={`text-[11px] leading-none mt-1 ${
                activeTab === 'input_meter'
                  ? 'text-cyan-700 dark:text-cyan-400 font-bold'
                  : 'text-slate-700 dark:text-slate-300 font-semibold'
              }`}
            >
              Input
            </span>
          </button>
        </div>

        {/* 4. Bayar */}
        <button
          type="button"
          onClick={() => onSelectTab('pembayaran')}
          aria-current={activeTab === 'pembayaran' ? 'page' : undefined}
          className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors active:scale-95 ${
            activeTab === 'pembayaran'
              ? 'text-cyan-700 dark:text-cyan-400 font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
          }`}
        >
          <Banknote className="w-5 h-5" />
          <span className="text-[11px] leading-none">Bayar</span>
        </button>

        {/* 5. Tagihan */}
        <button
          type="button"
          onClick={() => onSelectTab('rekap')}
          aria-current={activeTab === 'rekap' ? 'page' : undefined}
          className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors active:scale-95 ${
            activeTab === 'rekap'
              ? 'text-cyan-700 dark:text-cyan-400 font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
          }`}
        >
          <Receipt className="w-5 h-5" />
          <span className="text-[11px] leading-none">Tagihan</span>
        </button>
      </div>
    </nav>
  );
};
