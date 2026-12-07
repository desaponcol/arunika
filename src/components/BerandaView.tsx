import React, { useState, useEffect } from 'react';
import {
  Gauge,
  ScanLine,
  Banknote,
  Users,
  Receipt,
  FileSpreadsheet,
  Printer,
  WalletCards,
  QrCode,
  Settings,
  Moon,
  Sun,
  Info,
  Droplets,
  ChevronRight,
  Building2
} from 'lucide-react';
import { NavTab, RekapBulanan, Tenant } from '../types';
import { api } from '../services/api';
import { formatAngka, formatPeriode, formatRupiah } from '../utils/formatters';

interface BerandaViewProps {
  periode: string;
  activeTenant: Tenant;
  refreshTick: number;
  onSelectTab: (tab: NavTab) => void;
  onOpenScanMeter: () => void;
  onOpenCetakBarcode: () => void;
  onOpenTentangModal: () => void;
  isSuperAdmin?: boolean;
  onOpenTenantModal?: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const EMPTY_REKAP = (periode: string, tenantId: string): RekapBulanan => ({
  periode,
  tenant_id: tenantId,
  total_pemakaian: 0,
  total_tagihan: 0,
  total_terbayar: 0,
  total_tunggakan: 0,
  jml_pelanggan: 0,
  jml_lunas: 0,
  jml_dicicil: 0,
  jml_belum: 0,
  pemasukan_kas: 0,
  pengeluaran_kas: 0,
  saldo_kas: 0
});

export const BerandaView: React.FC<BerandaViewProps> = ({
  periode,
  activeTenant,
  refreshTick,
  onSelectTab,
  onOpenScanMeter,
  onOpenCetakBarcode,
  onOpenTentangModal,
  isSuperAdmin = false,
  onOpenTenantModal,
  darkMode,
  onToggleDarkMode
}) => {
  const [rekap, setRekap] = useState<RekapBulanan>(() => EMPTY_REKAP(periode, activeTenant.id));

  useEffect(() => {
    let active = true;

    const loadSummary = async () => {
      try {
        const data = await api.getRekap(periode);
        if (active && data) {
          setRekap(data);
        } else if (active) {
          setRekap(EMPTY_REKAP(periode, activeTenant.id));
        }
      } catch {
        if (active) {
          setRekap(EMPTY_REKAP(periode, activeTenant.id));
        }
      }
    };

    loadSummary();

    const handleUpdated = () => {
      loadSummary();
    };
    window.addEventListener('pamsimas_data_updated', handleUpdated);
    return () => {
      active = false;
      window.removeEventListener('pamsimas_data_updated', handleUpdated);
    };
  }, [periode, activeTenant.id, refreshTick]);

  const menuTiles = [
    {
      id: 'input_meter',
      label: 'Input meter',
      icon: Gauge,
      onClick: () => onSelectTab('input_meter')
    },
    {
      id: 'scan_meter',
      label: 'Scan meter',
      icon: ScanLine,
      onClick: onOpenScanMeter
    },
    {
      id: 'pembayaran',
      label: 'Bayar',
      icon: Banknote,
      onClick: () => onSelectTab('pembayaran')
    },
    {
      id: 'pelanggan',
      label: 'Pelanggan',
      icon: Users,
      onClick: () => onSelectTab('pelanggan')
    },
    {
      id: 'rekap',
      label: 'Tagihan',
      icon: Receipt,
      onClick: () => onSelectTab('rekap')
    },
    {
      id: 'laporan_tagihan',
      label: 'Laporan',
      icon: FileSpreadsheet,
      onClick: () => onSelectTab('laporan_tagihan')
    },
    {
      id: 'cetak',
      label: 'Kwitansi',
      icon: Printer,
      onClick: () => onSelectTab('cetak')
    },
    {
      id: 'keuangan',
      label: 'Buku kas',
      icon: WalletCards,
      onClick: () => onSelectTab('keuangan')
    },
    {
      id: 'barcode',
      label: 'Barcode',
      icon: QrCode,
      onClick: onOpenCetakBarcode
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan',
      icon: Settings,
      onClick: () => onSelectTab('pengaturan')
    },
    {
      id: 'theme',
      label: darkMode ? 'Mode terang' : 'Mode gelap',
      icon: darkMode ? Sun : Moon,
      onClick: onToggleDarkMode
    },
    {
      id: 'tentang',
      label: 'Tentang',
      icon: Info,
      onClick: onOpenTentangModal
    },
    ...(isSuperAdmin && onOpenTenantModal
      ? [
          {
            id: 'ganti_unit',
            label: 'Ganti unit',
            icon: Building2,
            onClick: onOpenTenantModal
          }
        ]
      : [])
  ];

  const workflowSteps = [
    {
      step: 1,
      title: 'Catat meter warga',
      desc: 'Scan barcode atau ketik angka meter bulan ini',
      actionLabel: 'Buka input',
      onClick: () => onSelectTab('input_meter')
    },
    {
      step: 2,
      title: 'Terima pembayaran',
      desc: 'Layani pelunasan atau cicilan retribusi warga',
      actionLabel: 'Buka loket',
      onClick: () => onSelectTab('pembayaran')
    },
    {
      step: 3,
      title: 'Cek buku kas',
      desc: 'Pantau pemasukan retribusi dan pengeluaran unit',
      actionLabel: 'Lihat kas',
      onClick: () => onSelectTab('keuangan')
    }
  ];

  return (
    <div className="pb-6">
      {/* Blok Ringkasan Atas menyambung dengan header (solid cyan-700 / dark:slate-900) */}
      <section className="bg-cyan-700 dark:bg-slate-900 text-white rounded-b-3xl px-3 sm:px-4 pt-2 pb-5 shadow-md">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 text-xs text-cyan-100 font-medium">
              <Droplets className="w-4 h-4 text-cyan-200 shrink-0" />
              <span>Ringkasan periode {formatPeriode(periode)}</span>
            </div>
            <span className="text-xs text-cyan-100 tabular-nums">
              {formatAngka(rekap.jml_pelanggan || 0)} tagihan
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div className="bg-white/12 dark:bg-slate-800/90 border border-white/15 dark:border-slate-700 rounded-2xl p-3">
              <div className="text-xs text-cyan-100 dark:text-slate-300 font-medium">
                Pemakaian air
              </div>
              <div className="text-lg sm:text-xl font-bold text-white tabular-nums mt-0.5">
                {formatAngka(rekap.total_pemakaian || 0)}{' '}
                <span className="text-xs font-normal text-cyan-100 dark:text-slate-300">m³</span>
              </div>
            </div>

            <div className="bg-white/12 dark:bg-slate-800/90 border border-white/15 dark:border-slate-700 rounded-2xl p-3">
              <div className="text-xs text-cyan-100 dark:text-slate-300 font-medium">
                Total tagihan
              </div>
              <div className="text-lg sm:text-xl font-bold text-white tabular-nums mt-0.5 truncate">
                {formatRupiah(rekap.total_tagihan || 0)}
              </div>
            </div>

            <div className="bg-white/12 dark:bg-slate-800/90 border border-white/15 dark:border-slate-700 rounded-2xl p-3">
              <div className="text-xs text-cyan-100 dark:text-slate-300 font-medium">
                Sudah dibayar
              </div>
              <div className="text-lg sm:text-xl font-bold text-white tabular-nums mt-0.5 truncate">
                {formatRupiah(rekap.total_terbayar || 0)}
              </div>
            </div>

            <div className="bg-white/12 dark:bg-slate-800/90 border border-white/15 dark:border-slate-700 rounded-2xl p-3">
              <div className="text-xs text-cyan-100 dark:text-slate-300 font-medium">
                Belum dibayar
              </div>
              <div className="text-lg sm:text-xl font-bold text-amber-200 dark:text-amber-300 tabular-nums mt-0.5 truncate">
                {formatRupiah(rekap.total_tunggakan || 0)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 space-y-4">
        {/* Grid Menu Ikon 4 Kolom */}
        <section className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 sm:p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Menu layanan
          </h2>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {menuTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={tile.onClick}
                  className="min-h-[76px] p-2 rounded-2xl border border-cyan-100 dark:border-slate-700 bg-cyan-50 dark:bg-slate-800 hover:bg-cyan-100/80 dark:hover:bg-slate-700/80 flex flex-col items-center justify-center gap-1.5 text-center transition-all active:scale-95"
                >
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-cyan-700 dark:text-cyan-300">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight line-clamp-2">
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Kartu Alur Kerja Bulan Ini */}
        <section className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Alur kerja bulan ini
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {formatPeriode(periode)}
            </span>
          </div>

          <div className="space-y-2">
            {workflowSteps.map((item) => (
              <button
                key={item.step}
                type="button"
                onClick={item.onClick}
                className="w-full min-h-[56px] p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 hover:bg-cyan-50/60 dark:hover:bg-slate-700/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-cyan-600 text-white font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                      {item.desc}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-semibold text-cyan-700 dark:text-cyan-400 shrink-0">
                  <span>{item.actionLabel}</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
