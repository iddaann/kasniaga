import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { BubbleCard, BubbleOrb } from '../components/BubbleCard';
import type { QuickAddMode } from '../components/QuickAddSheet';
import { useLedger } from '../context/LedgerContext';
import type { Product } from '../types/ledger';
import { formatCompactRp, formatQty, formatRp } from '../utils/format';

interface StockViewProps {
  onOpenProductModal: (product?: Product | null) => void;
  onOpenQuickAdd: (mode: QuickAddMode, productId?: string | null) => void;
}

type StockStatusFilter = 'all' | 'low' | 'out';

export const StockView: React.FC<StockViewProps> = ({ onOpenProductModal, onOpenQuickAdd }) => {
  const { state, deleteProduct } = useLedger();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalUnits = state.products.reduce((s, p) => s + Math.max(0, p.stock), 0);
    const totalValue = state.products.reduce((s, p) => s + Math.max(0, p.stock) * p.buyPrice, 0);
    const lowCount = state.products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const outCount = state.products.filter((p) => p.stock <= 0).length;
    const categories = ['Semua', ...Array.from(new Set(state.products.map((p) => p.category)))];
    return { totalUnits, totalValue, lowCount, outCount, categories };
  }, [state.products]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.products.filter((p) => {
      if (statusFilter === 'low' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
      if (statusFilter === 'out' && p.stock > 0) return false;
      if (categoryFilter !== 'Semua' && p.category !== categoryFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.products, query, statusFilter, categoryFilter]);

  return (
    <div className="space-y-4 pb-4">
      {/* Stock Summary Strip */}
      <div className="grid grid-cols-3 gap-2">
        <BubbleCard tone="sky" className="p-2.5 sm:p-3">
          <p className="truncate text-[10.5px] font-semibold text-slate-500 sm:text-[11px]">Total Stok</p>
          <p className="tabular-nums mt-0.5 truncate text-sm font-extrabold text-slate-900 sm:text-base">
            {formatQty(stats.totalUnits)} <span className="text-[11px] font-bold text-slate-500">unit</span>
          </p>
        </BubbleCard>
        <BubbleCard tone="blue" className="p-2.5 sm:p-3">
          <p className="truncate text-[10.5px] font-semibold text-slate-500 sm:text-[11px]">Nilai Modal</p>
          <p className="tabular-nums mt-0.5 truncate text-sm font-extrabold text-slate-900 sm:text-base">
            {formatCompactRp(stats.totalValue)}
          </p>
        </BubbleCard>
        <BubbleCard
          tone={stats.lowCount + stats.outCount > 0 ? 'amber' : 'emerald'}
          className="p-2.5 sm:p-3"
        >
          <p className="truncate text-[10.5px] font-semibold text-slate-500 sm:text-[11px]">Perlu Restok</p>
          <p className="tabular-nums mt-0.5 truncate text-sm font-extrabold text-slate-900 sm:text-base">
            {stats.lowCount + stats.outCount}{' '}
            <span className="text-[11px] font-bold text-slate-500">item</span>
          </p>
        </BubbleCard>
      </div>

      {/* Search + Add Product Bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari barang atau kategori..."
            className="glass-pill w-full rounded-2xl py-2.5 pl-10 pr-3 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
        <button
          type="button"
          onClick={() => onOpenProductModal(null)}
          className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#3b5bff] to-[#5668ff] px-4 py-2.5 text-xs font-extrabold text-white shadow-[0_8px_18px_-5px_rgba(59,91,255,0.48)] transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>Produk</span>
        </button>
      </div>

      {/* Status & Category Filter Pills */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {[
          { id: 'all' as StockStatusFilter, label: `Semua (${state.products.length})` },
          { id: 'low' as StockStatusFilter, label: `Menipis (${stats.lowCount})` },
          { id: 'out' as StockStatusFilter, label: `Habis (${stats.outCount})` },
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStatusFilter(st.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              statusFilter === st.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'glass-pill text-slate-600'
            }`}
          >
            {st.label}
          </button>
        ))}

        {stats.categories.length > 2 &&
          stats.categories
            .filter((c) => c !== 'Semua')
            .map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(categoryFilter === cat ? 'Semua' : cat)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  categoryFilter === cat
                    ? 'bg-[#3b5bff] text-white shadow-sm'
                    : 'glass-pill text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
      </div>

      {/* Product Cards List */}
      {filteredProducts.length === 0 ? (
        <BubbleCard tone="sky" className="p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/12 text-sky-600">
            <Boxes className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-slate-900">
            {state.products.length === 0 ? 'Belum Ada Daftar Produk' : 'Produk Tidak Ditemukan'}
          </h3>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {state.products.length === 0
              ? 'Tambahkan barang dagangan Anda untuk memantau stok masuk, terjual, dan laba otomatis.'
              : 'Coba ubah kata kunci pencarian atau filter status stok.'}
          </p>
          {state.products.length === 0 && (
            <button
              type="button"
              onClick={() => onOpenProductModal(null)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#3b5bff] px-4 py-2 text-xs font-extrabold text-white shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Produk Pertama</span>
            </button>
          )}
        </BubbleCard>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredProducts.map((prod) => {
            const isOut = prod.stock <= 0;
            const isLow = prod.stock > 0 && prod.stock <= prod.minStock;
            const tone = isOut ? 'rose' : isLow ? 'amber' : 'sky';
            const unitProfit = prod.sellPrice - prod.buyPrice;

            return (
              <BubbleCard key={prod.id} tone={tone} className="p-3.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <BubbleOrb tone={tone} size="sm">
                      {isOut || isLow ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <Boxes className="h-4 w-4" />
                      )}
                    </BubbleOrb>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-slate-900">{prod.name}</h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10.5px] font-bold text-slate-600">
                          {prod.category}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                            isOut
                              ? 'bg-rose-500/15 text-rose-700'
                              : isLow
                              ? 'bg-amber-500/15 text-amber-800'
                              : 'bg-emerald-500/12 text-emerald-700'
                          }`}
                        >
                          {isOut ? 'Habis' : isLow ? 'Stok Menipis' : 'Aman'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Big Readable Stock Bubble Counter */}
                  <div className="rounded-2xl border border-white/90 bg-white/80 px-2.5 py-1.5 text-right shadow-sm shrink-0">
                    <p className="tabular-nums text-base leading-none font-extrabold text-slate-900">
                      {formatQty(prod.stock)}
                    </p>
                    <p className="mt-0.5 text-[10px] font-bold text-slate-500">{prod.unit}</p>
                  </div>
                </div>

                {/* Price & Profit Strip */}
                <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/80 bg-white/60 px-2.5 py-2 text-[11px]">
                  <div>
                    <p className="font-medium text-slate-500">Modal</p>
                    <p className="tabular-nums font-bold text-slate-800">
                      {formatRp(prod.buyPrice)}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-slate-500">Harga Jual</p>
                    <p className="tabular-nums font-bold text-[#3b5bff]">
                      {formatRp(prod.sellPrice)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-slate-500">Untung/{prod.unit}</p>
                    <p
                      className={`tabular-nums font-extrabold ${
                        unitProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatRp(unitProfit, true)}
                    </p>
                  </div>
                </div>

                {/* Quick Actions: + Stok Masuk, - Terjual, Edit/Delete */}
                {confirmDeleteId === prod.id ? (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl bg-rose-500/12 px-3 py-2">
                    <span className="text-xs font-bold text-rose-800">Hapus produk ini?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-slate-700"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteProduct(prod.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-xl bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd('stock_in', prod.id)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-500/14 py-2 text-xs font-extrabold text-amber-800 transition active:scale-95"
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      <span>+ Stok</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd('sale', prod.id)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-blue-500/12 py-2 text-xs font-extrabold text-[#3b5bff] transition active:scale-95"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>- Terjual</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenProductModal(prod)}
                      aria-label={`Edit ${prod.name}`}
                      className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 active:scale-90"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(prod.id)}
                      aria-label={`Hapus ${prod.name}`}
                      className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-rose-500 active:scale-90"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </BubbleCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
