import React, { useState } from 'react';
import { Check, Pencil, Sparkles, Store } from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import type { TimeFilter } from '../types/ledger';

const TIME_OPTIONS: Array<{ id: TimeFilter; label: string }> = [
  { id: 'today', label: 'Hari Ini' },
  { id: '7d', label: '7 Hari' },
  { id: 'month', label: 'Bulan Ini' },
  { id: 'all', label: 'Semua' },
];

interface HeaderBarProps {
  onOpenClearDemo?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({ onOpenClearDemo }) => {
  const { state, timeFilter, setTimeFilter, updateSettings } = useLedger();
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(state.settings.shopName);

  const saveShopName = () => {
    const clean = draftName.trim();
    if (clean) {
      updateSettings({ shopName: clean });
    } else {
      setDraftName(state.settings.shopName);
    }
    setEditingName(false);
  };

  return (
    <header className="glass-header sticky top-0 z-30 pt-safe">
      <div className="mx-auto max-w-5xl px-4 pb-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          {/* Shop Identity */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div
              className="bubble-orb flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white"
              style={{
                background: 'linear-gradient(135deg, #3b5bff 0%, #5b73ff 100%)',
                '--orb-shadow': '59, 91, 255',
              } as React.CSSProperties}
            >
              <Store className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              {editingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveShopName();
                      if (e.key === 'Escape') {
                        setDraftName(state.settings.shopName);
                        setEditingName(false);
                      }
                    }}
                    autoFocus
                    maxLength={32}
                    className="w-40 rounded-xl border border-blue-300 bg-white/90 px-2.5 py-1 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                  <button
                    type="button"
                    onClick={saveShopName}
                    aria-label="Simpan nama toko"
                    className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#3b5bff] text-white"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(state.settings.shopName);
                    setEditingName(true);
                  }}
                  className="group flex items-center gap-1.5 text-left"
                >
                  <h1 className="truncate text-[16px] font-extrabold tracking-tight text-slate-900">
                    {state.settings.shopName}
                  </h1>
                  <Pencil className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:text-blue-600" />
                </button>
              )}
              <p className="text-[11px] font-medium text-slate-500">
                Catatan Penjualan & Stok Harian
              </p>
            </div>
          </div>

          {/* Demo Data Badge if active */}
          {state.settings.isDemoData && onOpenClearDemo && (
            <button
              type="button"
              onClick={onOpenClearDemo}
              className="glass-pill flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-white active:scale-95"
            >
              <Sparkles className="h-3 w-3 text-indigo-600" />
              <span>Mode Contoh</span>
            </button>
          )}
        </div>

        {/* Period Filter Bubble Pills */}
        <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {TIME_OPTIONS.map((opt) => {
            const active = timeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimeFilter(opt.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-gradient-to-r from-[#3b5bff] to-[#5668ff] text-white shadow-[0_6px_16px_-4px_rgba(59,91,255,0.48)]'
                    : 'glass-pill text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
