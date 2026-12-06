import React from 'react';
import { BarChart3, Clock, LayoutDashboard, Package, Plus } from 'lucide-react';
import type { ActiveTab } from '../types/ledger';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onOpenQuickAdd: () => void;
  lowStockAlertCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  onOpenQuickAdd,
  lowStockAlertCount,
}) => {
  const NavBtn = ({
    id,
    label,
    icon,
    badge,
  }: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }) => {
    const active = activeTab === id;
    return (
      <button
        type="button"
        onClick={() => onChangeTab(id)}
        className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 transition-all active:scale-95 ${
          active ? 'text-[#3b5bff]' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`relative flex h-8 w-11 items-center justify-center rounded-2xl transition-all ${
            active ? 'bg-blue-500/12' : ''
          }`}
        >
          {icon}
          {badge !== undefined && badge > 0 && (
            <span className="absolute -top-0.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9.5px] font-extrabold text-white shadow-sm">
              {badge}
            </span>
          )}
        </div>
        <span className={`text-[10.5px] ${active ? 'font-extrabold' : 'font-semibold'}`}>
          {label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Navigasi utama"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-safe"
    >
      <div className="glass-dock pointer-events-auto flex w-full max-w-[min(28rem,calc(100vw-24px))] items-center justify-between gap-0.5 rounded-[28px] px-1.5 py-1.5">
        <NavBtn
          id="beranda"
          label="Beranda"
          icon={<LayoutDashboard className="h-5 w-5" />}
        />
        <NavBtn
          id="stok"
          label="Stok"
          icon={<Package className="h-5 w-5" />}
          badge={lowStockAlertCount}
        />

        {/* Central Thumb-Zone Bubble FAB */}
        <div className="flex shrink-0 items-center justify-center px-1">
          <button
            type="button"
            onClick={onOpenQuickAdd}
            aria-label="Catat transaksi baru"
            className="bubble-orb flex h-13 w-13 -translate-y-2 items-center justify-center rounded-full text-white transition-transform duration-150 hover:scale-105 active:scale-95"
            style={
              {
                background: 'linear-gradient(135deg, #3b5bff 0%, #6366f1 100%)',
                '--orb-shadow': '59, 91, 255',
              } as React.CSSProperties
            }
          >
            <Plus className="h-6 w-6 stroke-[2.6]" />
          </button>
        </div>

        <NavBtn
          id="riwayat"
          label="Riwayat"
          icon={<Clock className="h-5 w-5" />}
        />
        <NavBtn
          id="laporan"
          label="Laporan"
          icon={<BarChart3 className="h-5 w-5" />}
        />
      </div>
    </nav>
  );
};
