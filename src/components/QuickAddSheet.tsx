import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Minus,
  PackagePlus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Wallet,
  X,
} from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import type { ExpenseCategory, PaymentMethod, Product, SaleItem } from '../types/ledger';
import {
  formatInputThousands,
  formatRp,
  parseNumericInput,
  toLocalDateTimeInputValue,
} from '../utils/format';

export type QuickAddMode = 'sale' | 'stock_in' | 'expense' | 'income';

interface QuickAddSheetProps {
  open: boolean;
  initialMode?: QuickAddMode;
  preselectedProductId?: string | null;
  onClose: () => void;
  onRequestNewProduct: (currentMode: QuickAddMode) => void;
  onNotify: (msg: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Kemasan',
  'Listrik & Air',
  'Ongkir & Transport',
  'Sewa Tempat',
  'Gaji & Upah',
  'Promosi',
  'Lainnya',
];

const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer'];

export const QuickAddSheet: React.FC<QuickAddSheetProps> = ({
  open,
  initialMode = 'sale',
  preselectedProductId = null,
  onClose,
  onRequestNewProduct,
  onNotify,
}) => {
  const { state, addSale, addStockIn, addExpense, addIncome } = useLedger();

  const [mode, setMode] = useState<QuickAddMode>(initialMode);
  const [dateInput, setDateInput] = useState(toLocalDateTimeInputValue());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  // Sale state
  const [saleManualMode, setSaleManualMode] = useState(false);
  const [productQuery, setProductQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [manualSaleAmount, setManualSaleAmount] = useState(0);
  const [manualSaleCogs, setManualSaleCogs] = useState(0);

  // Stock In state
  const [stockInProductId, setStockInProductId] = useState('');
  const [stockInQty, setStockInQty] = useState(10);
  const [stockInTotalCost, setStockInTotalCost] = useState(0);
  const [affectsCashflow, setAffectsCashflow] = useState(true);

  // Expense state
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('Kemasan');
  const [expenseAmount, setExpenseAmount] = useState(0);

  // Other Income state
  const [incomeAmount, setIncomeAmount] = useState(0);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setDateInput(toLocalDateTimeInputValue());
    setPaymentMethod('Tunai');
    setNote('');
    setError('');
    setProductQuery('');
    setManualSaleAmount(0);
    setManualSaleCogs(0);
    setExpenseAmount(0);
    setIncomeAmount(0);
    setAffectsCashflow(true);

    if (preselectedProductId) {
      if (initialMode === 'sale') {
        setSaleManualMode(false);
        setCart({ [preselectedProductId]: 1 });
      } else {
        setCart({});
      }
      if (initialMode === 'stock_in') {
        setStockInProductId(preselectedProductId);
        const prod = state.products.find((p) => p.id === preselectedProductId);
        setStockInQty(10);
        setStockInTotalCost((prod?.buyPrice ?? 0) * 10);
      }
    } else {
      setCart({});
      setSaleManualMode(state.products.length === 0);
      const firstProd = state.products[0];
      setStockInProductId(firstProd?.id ?? '');
      setStockInQty(10);
      setStockInTotalCost((firstProd?.buyPrice ?? 0) * 10);
    }
  }, [open, initialMode, preselectedProductId, state.products]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return state.products;
    return state.products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [state.products, productQuery]);

  const selectedStockInProduct: Product | undefined = useMemo(
    () => state.products.find((p) => p.id === stockInProductId),
    [state.products, stockInProductId]
  );

  const cartItems: SaleItem[] = useMemo(() => {
    const list: SaleItem[] = [];
    for (const prod of state.products) {
      const qty = cart[prod.id] ?? 0;
      if (qty > 0) {
        list.push({
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          quantity: qty,
          unitPrice: prod.sellPrice,
          costPerUnit: prod.buyPrice,
        });
      }
    }
    return list;
  }, [cart, state.products]);

  const cartTotalRevenue = cartItems.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const cartTotalUnits = cartItems.reduce((s, it) => s + it.quantity, 0);
  const cartEstimatedProfit = cartItems.reduce(
    (s, it) => s + it.quantity * (it.unitPrice - it.costPerUnit),
    0
  );

  if (!open) return null;

  const updateCartQty = (prod: Product, delta: number) => {
    setCart((prev) => {
      const current = prev[prod.id] ?? 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[prod.id];
        return copy;
      }
      return { ...prev, [prod.id]: next };
    });
    setError('');
  };

  const handleSelectStockInProduct = (id: string) => {
    setStockInProductId(id);
    const prod = state.products.find((p) => p.id === id);
    if (prod) {
      setStockInTotalCost(prod.buyPrice * stockInQty);
    }
  };

  const handleStockInQtyChange = (newQty: number) => {
    const safeQty = Math.max(0, newQty);
    setStockInQty(safeQty);
    if (selectedStockInProduct) {
      setStockInTotalCost(selectedStockInProduct.buyPrice * safeQty);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const isoDate = dateInput ? new Date(dateInput).toISOString() : new Date().toISOString();

    if (mode === 'sale') {
      if (saleManualMode) {
        const res = addSale({
          date: isoDate,
          manualAmount: manualSaleAmount,
          manualCogs: manualSaleCogs,
          paymentMethod,
          note,
        });
        if (!res.ok) {
          setError(res.error || 'Gagal menyimpan penjualan.');
          return;
        }
        onNotify(`Penjualan ${formatRp(manualSaleAmount)} tersimpan`);
        onClose();
        return;
      }

      const res = addSale({
        date: isoDate,
        items: cartItems,
        paymentMethod,
        note,
      });
      if (!res.ok) {
        setError(res.error || 'Pilih minimal 1 produk terjual.');
        return;
      }
      onNotify(`${cartTotalUnits} item terjual (${formatRp(cartTotalRevenue)}) tersimpan`);
      onClose();
      return;
    }

    if (mode === 'stock_in') {
      if (!stockInProductId) {
        setError('Pilih produk yang ingin ditambah stoknya.');
        return;
      }
      const res = addStockIn({
        date: isoDate,
        productId: stockInProductId,
        quantity: stockInQty,
        totalCost: stockInTotalCost,
        affectsCashflow,
        paymentMethod,
        note,
      });
      if (!res.ok) {
        setError(res.error || 'Gagal mencatat stok masuk.');
        return;
      }
      onNotify(`+${stockInQty} ${selectedStockInProduct?.unit ?? 'pcs'} stok masuk dicatat`);
      onClose();
      return;
    }

    if (mode === 'expense') {
      if (expenseAmount <= 0) {
        setError('Masukkan nominal biaya operasional.');
        return;
      }
      addExpense({
        date: isoDate,
        category: expenseCategory,
        totalAmount: expenseAmount,
        paymentMethod,
        note,
      });
      onNotify(`Biaya ${expenseCategory} (${formatRp(expenseAmount)}) dicatat`);
      onClose();
      return;
    }

    if (mode === 'income') {
      if (incomeAmount <= 0) {
        setError('Masukkan nominal pemasukan.');
        return;
      }
      addIncome({
        date: isoDate,
        totalAmount: incomeAmount,
        paymentMethod,
        note,
      });
      onNotify(`Pemasukan ${formatRp(incomeAmount)} dicatat`);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="glass-sheet animate-sheet-up flex max-h-[93dvh] w-full flex-col rounded-t-[28px] sm:max-w-lg sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle & Header */}
        <div className="px-4 pt-3">
          <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-slate-300/80 sm:hidden" />
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Catat Transaksi Harian</h2>
              <p className="text-[11px] font-medium text-slate-500">
                Otomatis memperbarui stok & laporan laba rugi
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup form"
              className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 4-Mode Segmented Bubble Switch */}
          <div className="glass-pill grid grid-cols-4 gap-1 rounded-2xl p-1">
            {[
              { id: 'sale' as QuickAddMode, label: 'Terjual', icon: <ShoppingBag className="h-3.5 w-3.5" />, activeBg: 'bg-[#3b5bff] text-white' },
              { id: 'stock_in' as QuickAddMode, label: 'Stok Masuk', icon: <PackagePlus className="h-3.5 w-3.5" />, activeBg: 'bg-amber-500 text-white' },
              { id: 'expense' as QuickAddMode, label: 'Biaya Ops', icon: <Receipt className="h-3.5 w-3.5" />, activeBg: 'bg-rose-500 text-white' },
              { id: 'income' as QuickAddMode, label: 'Masuk Lain', icon: <Wallet className="h-3.5 w-3.5" />, activeBg: 'bg-emerald-600 text-white' },
            ].map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setError('');
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-bold transition-all ${
                    active ? `${tab.activeBg} shadow-sm` : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSave} className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain touch-pan-y px-4 pb-6 pt-3">
          {/* MODE 1: PENJUALAN */}
          {mode === 'sale' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSaleManualMode(false)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      !saleManualMode
                        ? 'bg-blue-500/15 text-[#3b5bff]'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Dari Daftar Produk
                  </button>
                  <button
                    type="button"
                    onClick={() => setSaleManualMode(true)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      saleManualMode
                        ? 'bg-blue-500/15 text-[#3b5bff]'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Nominal Cepat
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onRequestNewProduct(mode)}
                  className="text-xs font-bold text-[#3b5bff] hover:underline"
                >
                  + Produk Baru
                </button>
              </div>

              {!saleManualMode ? (
                <>
                  {state.products.length === 0 ? (
                    <div className="glass-pill rounded-2xl p-4 text-center">
                      <p className="text-xs font-semibold text-slate-600">
                        Belum ada produk terdaftar. Tambah produk dulu atau gunakan{' '}
                        <button
                          type="button"
                          onClick={() => setSaleManualMode(true)}
                          className="font-bold text-[#3b5bff] underline"
                        >
                          Nominal Cepat
                        </button>
                        .
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={productQuery}
                          onChange={(e) => setProductQuery(e.target.value)}
                          placeholder="Cari nama produk..."
                          className="w-full rounded-2xl border border-slate-200/80 bg-white/85 py-2 pl-9 pr-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
                        {filteredProducts.map((prod) => {
                          const qty = cart[prod.id] ?? 0;
                          const isOut = prod.stock <= 0;
                          const exceeds = qty > prod.stock;
                          return (
                            <div
                              key={prod.id}
                              className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition ${
                                qty > 0
                                  ? 'border-blue-400/70 bg-blue-50/75 shadow-sm'
                                  : 'border-white/90 bg-white/75'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-slate-900">
                                  {prod.name}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                                  <span className="tabular-nums text-[#3b5bff]">
                                    {formatRp(prod.sellPrice)}
                                  </span>
                                  <span
                                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                      isOut
                                        ? 'bg-rose-500/12 text-rose-600'
                                        : prod.stock <= prod.minStock
                                        ? 'bg-amber-500/15 text-amber-700'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    Stok: {prod.stock} {prod.unit}
                                  </span>
                                  {exceeds && (
                                    <span className="text-[10px] font-bold text-amber-700">
                                      (Melebihi stok tercatat)
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                {qty > 0 && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => updateCartQty(prod, -1)}
                                      aria-label={`Kurangi ${prod.name}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm active:scale-90"
                                    >
                                      <Minus className="h-4 w-4" />
                                    </button>
                                    <span className="tabular-nums w-6 text-center text-sm font-extrabold text-slate-900">
                                      {qty}
                                    </span>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(prod, 1)}
                                  aria-label={`Tambah ${prod.name}`}
                                  className={`flex h-8 w-8 items-center justify-center rounded-full shadow-sm active:scale-90 ${
                                    qty > 0
                                      ? 'bg-[#3b5bff] text-white'
                                      : 'bg-blue-500/12 text-[#3b5bff]'
                                  }`}
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {cartItems.length > 0 && (
                    <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-500/10 to-indigo-500/10 px-3.5 py-2.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>Total Terjual: {cartTotalUnits} unit</span>
                        <span className="text-emerald-700">
                          Est. Laba: {formatRp(cartEstimatedProfit)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Total Pemasukan</span>
                        <span className="tabular-nums text-lg font-extrabold text-slate-900">
                          {formatRp(cartTotalRevenue)}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Total Pemasukan Penjualan
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatInputThousands(manualSaleAmount)}
                        onChange={(e) => setManualSaleAmount(parseNumericInput(e.target.value))}
                        placeholder="0"
                        className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/90 py-3 pl-10 pr-3.5 text-base font-extrabold text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Perkiraan Modal Barang (Opsional)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatInputThousands(manualSaleCogs)}
                        onChange={(e) => setManualSaleCogs(parseNumericInput(e.target.value))}
                        placeholder="0"
                        className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* MODE 2: STOK MASUK */}
          {mode === 'stock_in' && (
            <>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Pilih Produk</label>
                <button
                  type="button"
                  onClick={() => onRequestNewProduct(mode)}
                  className="text-xs font-bold text-[#3b5bff] hover:underline"
                >
                  + Buat Produk Baru
                </button>
              </div>

              {state.products.length === 0 ? (
                <div className="glass-pill rounded-2xl p-4 text-center">
                  <p className="text-xs font-semibold text-slate-600">
                    Belum ada produk. Tambahkan produk pertama Anda terlebih dahulu.
                  </p>
                  <button
                    type="button"
                    onClick={() => onRequestNewProduct(mode)}
                    className="mt-2 rounded-full bg-[#3b5bff] px-4 py-1.5 text-xs font-bold text-white"
                  >
                    + Tambah Produk
                  </button>
                </div>
              ) : (
                <>
                  <select
                    value={stockInProductId}
                    onChange={(e) => handleSelectStockInProduct(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-amber-500"
                  >
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Sisa: {p.stock} {p.unit})
                      </option>
                    ))}
                  </select>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">
                        Jumlah Stok Masuk ({selectedStockInProduct?.unit ?? 'pcs'})
                      </label>
                      <div className="flex gap-1">
                        {[5, 10, 20, 50].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleStockInQtyChange(stockInQty + preset)}
                            className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-800 active:scale-95"
                          >
                            +{preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStockInQtyChange(Math.max(1, stockInQty - 1))}
                        className="glass-pill flex h-11 w-11 items-center justify-center rounded-2xl text-slate-700 active:scale-90"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={stockInQty}
                        onChange={(e) =>
                          handleStockInQtyChange(parseInt(e.target.value || '0', 10) || 0)
                        }
                        className="tabular-nums h-11 flex-1 rounded-2xl border border-slate-200/80 bg-white/90 text-center text-base font-extrabold text-slate-900 outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleStockInQtyChange(stockInQty + 1)}
                        className="glass-pill flex h-11 w-11 items-center justify-center rounded-2xl text-slate-700 active:scale-90"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Total Biaya Belanja Stok
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatInputThousands(stockInTotalCost)}
                        onChange={(e) => setStockInTotalCost(parseNumericInput(e.target.value))}
                        placeholder="0"
                        className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm font-extrabold text-slate-900 outline-none focus:border-amber-500"
                      />
                    </div>
                    {stockInQty > 0 && stockInTotalCost > 0 && (
                      <p className="mt-1 text-[11px] font-medium text-slate-500">
                        Modal per {selectedStockInProduct?.unit ?? 'pcs'}:{' '}
                        <span className="font-bold text-slate-700">
                          {formatRp(Math.round(stockInTotalCost / stockInQty))}
                        </span>
                      </p>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/80 bg-white/70 px-3.5 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Catat sebagai Pengeluaran Kas</p>
                      <p className="text-[11px] text-slate-500">
                        Uang keluar tercatat di total pengeluaran hari ini
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={affectsCashflow}
                      onChange={(e) => setAffectsCashflow(e.target.checked)}
                      className="h-5 w-5 accent-[#3b5bff]"
                    />
                  </label>
                </>
              )}
            </>
          )}

          {/* MODE 3: BIAYA OPERASIONAL */}
          {mode === 'expense' && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Kategori Biaya Operasional
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const active = expenseCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setExpenseCategory(cat)}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                          active
                            ? 'bg-rose-500 text-white shadow-sm'
                            : 'glass-pill text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nominal Pengeluaran
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputThousands(expenseAmount)}
                    onChange={(e) => setExpenseAmount(parseNumericInput(e.target.value))}
                    placeholder="0"
                    className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/90 py-3 pl-10 pr-3.5 text-base font-extrabold text-slate-900 outline-none focus:border-rose-500"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[10000, 25000, 50000, 100000].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setExpenseAmount((prev) => prev + chip)}
                      className="rounded-full bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-700 active:scale-95"
                    >
                      +{chip / 1000}rb
                    </button>
                  ))}
                  {expenseAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpenseAmount(0)}
                      className="rounded-full bg-slate-200/70 px-2.5 py-1 text-[11px] font-bold text-slate-600"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {/* MODE 4: PEMASUKAN LAIN */}
          {mode === 'income' && (
            <>
              <div className="rounded-2xl bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                Catat uang masuk di luar penjualan produk (misalnya komisi, ongkos jasa, atau titip jual).
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nominal Pemasukan
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputThousands(incomeAmount)}
                    onChange={(e) => setIncomeAmount(parseNumericInput(e.target.value))}
                    placeholder="0"
                    className="tabular-nums w-full rounded-2xl border border-slate-200/80 bg-white/90 py-3 pl-10 pr-3.5 text-base font-extrabold text-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[10000, 25000, 50000, 100000].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setIncomeAmount((prev) => prev + chip)}
                      className="rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-bold text-emerald-700 active:scale-95"
                    >
                      +{chip / 1000}rb
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Common fields: Payment Method, Date/Time, Note */}
          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Metode Bayar</label>
              <div className="grid grid-cols-3 gap-1.5">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`rounded-xl py-2 text-xs font-bold transition ${
                      paymentMethod === pm
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'glass-pill text-slate-600'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Tanggal & Jam</label>
              <input
                type="datetime-local"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200/80 bg-white/85 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === 'sale'
                  ? 'Contoh: Pembeli meja 2 / GoFood'
                  : mode === 'stock_in'
                  ? 'Contoh: Belanja di supplier pagi'
                  : 'Contoh: Beli plastik cup & es batu'
              }
              className="w-full rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <p className="rounded-2xl bg-rose-500/12 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-lg transition active:scale-[0.98] ${
              mode === 'sale'
                ? 'bg-gradient-to-r from-[#3b5bff] to-[#5b6eff] shadow-blue-500/30'
                : mode === 'stock_in'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-500/30'
                : mode === 'expense'
                ? 'bg-gradient-to-r from-rose-500 to-pink-600 shadow-rose-500/30'
                : 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/30'
            }`}
          >
            {mode === 'sale' && <ArrowUpRight className="h-4 w-4" />}
            {mode === 'stock_in' && <PackagePlus className="h-4 w-4" />}
            {mode === 'expense' && <ArrowDownLeft className="h-4 w-4" />}
            {mode === 'income' && <Wallet className="h-4 w-4" />}
            <span>
              {mode === 'sale'
                ? 'Simpan Penjualan'
                : mode === 'stock_in'
                ? 'Simpan Stok Masuk'
                : mode === 'expense'
                ? 'Simpan Biaya Operasional'
                : 'Simpan Pemasukan'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
