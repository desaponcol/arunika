import React from 'react';
import { WifiOff, CloudOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-32 left-0 right-0 z-40 px-3 pointer-events-none no-print animate-fadeIn">
      <div className="max-w-md mx-auto pointer-events-auto bg-amber-600 text-white px-3.5 py-1.5 rounded-xl shadow-lg flex items-center justify-between text-xs font-semibold gap-2 border border-amber-400/40">
        <div className="flex items-center gap-2">
          <WifiOff className="w-4 h-4 animate-pulse shrink-0" />
          <span>Mode Offline Lapangan</span>
        </div>
        <span className="text-[10px] bg-amber-700/80 px-2 py-0.5 rounded-full font-normal">
          Data tersimpan lokal di HP
        </span>
      </div>
    </div>
  );
};
