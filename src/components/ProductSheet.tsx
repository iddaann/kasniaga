import React, { useEffect, useState } from 'react';
import { PackagePlus, X } from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import type { Product } from '../types/ledger';
import { formatInputThousands, formatRp, parseNumericInput } from '../utils/format';

interface ProductSheetProps {
  open: boolean;
  editingProduct?: Product | null;
  onClose: () => void;
  onSaved?: (product: Product) => void;
}

const SUGGESTED_UNITS = ['pcs', 'cup', 'porsi', 'box', 'botol', 'pack', 'kg'];
const SUGGESTED_CATEGORIES = ['Minuman', 'Makanan', 'Roti & Kue', 'Camilan', 'Sembako', 'Fashion', 'Lainnya'];

export const ProductSheet: React.FC<ProductSheetProps> = ({
  open,
  editingProduct,
  onClose,
  onSaved,
}) => {
  const { addProduct, updateProduct } = useLedger();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Minuman');
  const [unit, setUnit] = useState('pcs');
  const [buyPrice, setBuyPrice] = useState(0);
  const [sellPrice, setSellPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [minStock, setMinStock] = useState(5);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setBuyPrice(editingProduct.buyPrice);
      setSellPrice(editingProduct.sellPrice);
      setStock(editingProduct.stock);
      setMinStock(editingProduct.minStock);
    } else {
      setName('');
      setCategory('Minuman');
      setUnit('pcs');
      setBuyPrice(0);
      setSellPrice(0);
      setStock(0);
      setMinStock(5);
    }
    setError('');
  }, [open, editingProduct]);

  if (!open) return null;

  const profitPerUnit = sellPrice - buyPrice;
  const marginPct = sellPrice > 0 ? Math.round((profitPerUnit / sellPrice) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (sellPrice <= 0) {
      setError('Harga jual harus lebih dari Rp 0.');
      return;
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        name,
        category,
        unit,
        buyPrice,
        sellPrice,
        stock,
        minStock,
      });
      onClose();
    } else {
      const created = addProduct({
        name,
        category,
        unit,
        buyPrice,
        sellPrice,
        stock,
        minStock,
      });
      onSaved?.(created);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="glass-sheet animate-sheet-up max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] px-4 pb-6 pt-3 sm:max-w-lg sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-300/80 sm:hidden" />

        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/12 text-[#3b5bff]">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                Atur harga modal, harga jual & batas stok
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nama Produk</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Es Kopi Susu Aren"
              className="w-full rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/80 bg-white/85 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500"
              >
                {SUGGESTED_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Satuan</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/80 bg-white/85 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500"
              >
                {SUGGESTED_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Harga Modal / Unit</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatInputThousands(buyPrice)}
                  onChange={(e) => setBuyPrice(parseNumericInput(e.target.value))}
                  placeholder="0"
                  className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/85 py-2.5 pl-9 pr-3 text-sm font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Harga Jual / Unit</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatInputThousands(sellPrice)}
                  onChange={(e) => setSellPrice(parseNumericInput(e.target.value))}
                  placeholder="0"
                  className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/85 py-2.5 pl-9 pr-3 text-sm font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Live unit margin preview */}
          <div
            className={`flex items-center justify-between rounded-2xl px-3.5 py-2 text-xs font-semibold ${
              profitPerUnit >= 0
                ? 'bg-emerald-500/10 text-emerald-800'
                : 'bg-rose-500/10 text-rose-700'
            }`}
          >
            <span>Untung per {unit}:</span>
            <span className="tabular-nums font-extrabold">
              {formatRp(profitPerUnit)} ({marginPct}%)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {editingProduct ? 'Stok Saat Ini' : 'Stok Awal'}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={stock}
                onChange={(e) => setStock(Math.max(0, parseInt(e.target.value || '0', 10) || 0))}
                className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Peringatan Menipis (&le;)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(Math.max(0, parseInt(e.target.value || '0', 10) || 0))}
                className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/12 px-3 py-2 text-xs font-bold text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl bg-gradient-to-r from-[#3b5bff] to-[#5668ff] py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_-6px_rgba(59,91,255,0.52)] transition active:scale-[0.98]"
          >
            {editingProduct ? 'Simpan Perubahan Produk' : 'Simpan Produk'}
          </button>
        </form>
      </div>
    </div>
  );
};
