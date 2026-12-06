import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createEmptyState, createSeedData } from '../data/seedData';
import type {
  AppSettings,
  ExpenseCategory,
  LedgerState,
  PaymentMethod,
  Product,
  SaleItem,
  TimeFilter,
  Transaction,
} from '../types/ledger';
import { generateId } from '../utils/format';

const STORAGE_KEY = 'kasniaga_ledger_v1';

interface AddSalePayload {
  date: string;
  items?: SaleItem[];
  manualAmount?: number;
  manualCogs?: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

interface AddStockInPayload {
  date: string;
  productId: string;
  quantity: number;
  totalCost: number;
  affectsCashflow: boolean;
  paymentMethod: PaymentMethod;
  note?: string;
}

interface AddExpensePayload {
  date: string;
  category: ExpenseCategory;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

interface AddIncomePayload {
  date: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

interface ProductPayload {
  name: string;
  category: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
}

interface LedgerContextValue {
  state: LedgerState;
  timeFilter: TimeFilter;
  setTimeFilter: (filter: TimeFilter) => void;
  addSale: (payload: AddSalePayload) => { ok: boolean; error?: string };
  addStockIn: (payload: AddStockInPayload) => { ok: boolean; error?: string };
  addExpense: (payload: AddExpensePayload) => void;
  addIncome: (payload: AddIncomePayload) => void;
  deleteTransaction: (id: string) => void;
  addProduct: (payload: ProductPayload) => Product;
  updateProduct: (id: string, payload: Partial<ProductPayload>) => void;
  deleteProduct: (id: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  clearToBlank: (shopName?: string) => void;
  loadDemoData: () => void;
  importStateJson: (raw: string) => { ok: boolean; error?: string };
  exportStateJson: () => string;
  exportTransactionsCsv: () => string;
}

const LedgerContext = createContext<LedgerContextValue | null>(null);

function loadInitialState(): LedgerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<LedgerState>;
    if (!Array.isArray(parsed.products) || !Array.isArray(parsed.transactions) || !parsed.settings) {
      return createSeedData();
    }
    return {
      products: parsed.products,
      transactions: parsed.transactions,
      settings: {
        shopName: parsed.settings.shopName || 'Usaha Harian Saya',
        ownerName: parsed.settings.ownerName || 'Pemilik Toko',
        isDemoData: Boolean(parsed.settings.isDemoData),
      },
    };
  } catch {
    return createSeedData();
  }
}

export const LedgerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<LedgerState>(loadInitialState);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('today');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  const addSale = useCallback((payload: AddSalePayload): { ok: boolean; error?: string } => {
    const nowIso = new Date().toISOString();

    if (payload.items && payload.items.length > 0) {
      const totalAmount = payload.items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
      if (totalAmount <= 0) {
        return { ok: false, error: 'Total penjualan harus lebih dari Rp 0.' };
      }

      const newTx: Transaction = {
        id: generateId('sale'),
        type: 'sale',
        date: payload.date,
        items: payload.items,
        totalAmount,
        paymentMethod: payload.paymentMethod,
        note: payload.note?.trim() || undefined,
        createdAt: nowIso,
      };

      setState((prev) => {
        const qtyMap = new Map<string, number>();
        for (const item of payload.items!) {
          qtyMap.set(item.productId, (qtyMap.get(item.productId) ?? 0) + item.quantity);
        }
        const nextProducts = prev.products.map((prod) => {
          const sold = qtyMap.get(prod.id);
          if (!sold) return prod;
          return {
            ...prod,
            stock: Math.max(0, prod.stock - sold),
            updatedAt: nowIso,
          };
        });
        return {
          ...prev,
          products: nextProducts,
          transactions: [newTx, ...prev.transactions].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          ),
        };
      });

      return { ok: true };
    }

    const manualAmount = payload.manualAmount ?? 0;
    if (manualAmount <= 0) {
      return { ok: false, error: 'Pilih minimal 1 produk atau isi nominal penjualan.' };
    }

    const newTx: Transaction = {
      id: generateId('sale'),
      type: 'sale',
      date: payload.date,
      totalAmount: manualAmount,
      manualCogs: payload.manualCogs ?? 0,
      paymentMethod: payload.paymentMethod,
      note: payload.note?.trim() || 'Penjualan langsung',
      createdAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    }));
    return { ok: true };
  }, []);

  const addStockIn = useCallback((payload: AddStockInPayload): { ok: boolean; error?: string } => {
    if (payload.quantity <= 0) {
      return { ok: false, error: 'Jumlah stok masuk harus lebih dari 0.' };
    }
    const nowIso = new Date().toISOString();
    let foundProduct: Product | undefined;

    setState((prev) => {
      foundProduct = prev.products.find((p) => p.id === payload.productId);
      if (!foundProduct) return prev;

      const unitCost = payload.quantity > 0 ? Math.round(payload.totalCost / payload.quantity) : foundProduct.buyPrice;
      // Weighted average buyPrice when restocking with positive cost
      const existingQty = Math.max(0, foundProduct.stock);
      const nextBuyPrice =
        payload.totalCost > 0
          ? Math.round(
              (existingQty * foundProduct.buyPrice + payload.totalCost) / (existingQty + payload.quantity)
            )
          : foundProduct.buyPrice;

      const nextProducts = prev.products.map((p) =>
        p.id === payload.productId
          ? {
              ...p,
              stock: p.stock + payload.quantity,
              buyPrice: nextBuyPrice,
              updatedAt: nowIso,
            }
          : p
      );

      const newTx: Transaction = {
        id: generateId('stin'),
        type: 'stock_in',
        date: payload.date,
        productId: foundProduct.id,
        productName: foundProduct.name,
        unit: foundProduct.unit,
        quantity: payload.quantity,
        unitPrice: unitCost,
        totalAmount: payload.totalCost,
        affectsCashflow: payload.affectsCashflow,
        paymentMethod: payload.paymentMethod,
        note: payload.note?.trim() || undefined,
        createdAt: nowIso,
      };

      return {
        ...prev,
        products: nextProducts,
        transactions: [newTx, ...prev.transactions].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        ),
      };
    });

    return { ok: true };
  }, []);

  const addExpense = useCallback((payload: AddExpensePayload) => {
    if (payload.totalAmount <= 0) return;
    const nowIso = new Date().toISOString();
    const newTx: Transaction = {
      id: generateId('exp'),
      type: 'expense',
      date: payload.date,
      expenseCategory: payload.category,
      totalAmount: payload.totalAmount,
      paymentMethod: payload.paymentMethod,
      note: payload.note?.trim() || payload.category,
      createdAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    }));
  }, []);

  const addIncome = useCallback((payload: AddIncomePayload) => {
    if (payload.totalAmount <= 0) return;
    const nowIso = new Date().toISOString();
    const newTx: Transaction = {
      id: generateId('inc'),
      type: 'income',
      date: payload.date,
      totalAmount: payload.totalAmount,
      paymentMethod: payload.paymentMethod,
      note: payload.note?.trim() || 'Pemasukan tambahan',
      createdAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    }));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === id);
      if (!target) return prev;

      let nextProducts = prev.products;

      // Roll back stock cleanly when deleting sale or stock_in
      if (target.type === 'sale') {
        const restoreMap = new Map<string, number>();
        if (target.items && target.items.length > 0) {
          for (const item of target.items) {
            restoreMap.set(item.productId, (restoreMap.get(item.productId) ?? 0) + item.quantity);
          }
        } else if (target.productId && target.quantity) {
          restoreMap.set(target.productId, target.quantity);
        }
        if (restoreMap.size > 0) {
          nextProducts = prev.products.map((p) => {
            const addBack = restoreMap.get(p.id);
            return addBack ? { ...p, stock: p.stock + addBack, updatedAt: nowIso } : p;
          });
        }
      } else if (target.type === 'stock_in' && target.productId && target.quantity) {
        nextProducts = prev.products.map((p) =>
          p.id === target.productId
            ? { ...p, stock: Math.max(0, p.stock - target.quantity!), updatedAt: nowIso }
            : p
        );
      }

      return {
        ...prev,
        products: nextProducts,
        transactions: prev.transactions.filter((t) => t.id !== id),
      };
    });
  }, []);

  const addProduct = useCallback((payload: ProductPayload): Product => {
    const nowIso = new Date().toISOString();
    const product: Product = {
      id: generateId('prod'),
      name: payload.name.trim(),
      category: payload.category.trim() || 'Umum',
      unit: payload.unit.trim() || 'pcs',
      buyPrice: Math.max(0, payload.buyPrice),
      sellPrice: Math.max(0, payload.sellPrice),
      stock: Math.max(0, payload.stock),
      minStock: Math.max(0, payload.minStock),
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      products: [product, ...prev.products],
    }));

    return product;
  }, []);

  const updateProduct = useCallback((id: string, payload: Partial<ProductPayload>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id
          ? {
              ...p,
              ...payload,
              name: payload.name !== undefined ? payload.name.trim() : p.name,
              category: payload.category !== undefined ? payload.category.trim() : p.category,
              unit: payload.unit !== undefined ? payload.unit.trim() : p.unit,
              updatedAt: nowIso,
            }
          : p
      ),
    }));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const clearToBlank = useCallback((shopName?: string) => {
    setState((prev) => createEmptyState(shopName ?? (prev.settings.isDemoData ? 'Usaha Harian Saya' : prev.settings.shopName)));
  }, []);

  const loadDemoData = useCallback(() => {
    setState(createSeedData());
  }, []);

  const exportStateJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importStateJson = useCallback((raw: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(raw) as Partial<LedgerState>;
      if (!Array.isArray(parsed.products) || !Array.isArray(parsed.transactions)) {
        return { ok: false, error: 'Format file backup tidak valid.' };
      }
      setState({
        products: parsed.products,
        transactions: parsed.transactions,
        settings: {
          shopName: parsed.settings?.shopName || 'Usaha Harian Saya',
          ownerName: parsed.settings?.ownerName || 'Pemilik Toko',
          isDemoData: Boolean(parsed.settings?.isDemoData),
        },
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'File JSON rusak atau tidak dapat dibaca.' };
    }
  }, []);

  const exportTransactionsCsv = useCallback(() => {
    const header = ['Tanggal', 'Jam', 'Jenis', 'Rincian', 'Jumlah Unit', 'Nominal (Rp)', 'Metode', 'Catatan'];
    const rows = state.transactions.map((tx) => {
      const dt = new Date(tx.date);
      const dateStr = dt.toLocaleDateString('id-ID');
      const timeStr = dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const typeLabel =
        tx.type === 'sale'
          ? 'Penjualan'
          : tx.type === 'stock_in'
          ? 'Stok Masuk'
          : tx.type === 'expense'
          ? 'Biaya Operasional'
          : 'Pemasukan Lain';
      const detail =
        tx.type === 'sale' && tx.items?.length
          ? tx.items.map((i) => `${i.productName} (${i.quantity} ${i.unit})`).join('; ')
          : tx.type === 'stock_in'
          ? `${tx.productName ?? 'Produk'} (+${tx.quantity ?? 0} ${tx.unit ?? 'pcs'})`
          : tx.expenseCategory || 'Umum';
      const qty =
        tx.type === 'sale'
          ? tx.items?.reduce((s, i) => s + i.quantity, 0) ?? tx.quantity ?? 0
          : tx.quantity ?? 0;
      const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
      return [
        escape(dateStr),
        escape(timeStr),
        escape(typeLabel),
        escape(detail),
        escape(qty),
        escape(tx.totalAmount),
        escape(tx.paymentMethod ?? '-'),
        escape(tx.note ?? ''),
      ].join(',');
    });
    return '\uFEFF' + [header.join(','), ...rows].join('\n');
  }, [state.transactions]);

  const value = useMemo(
    () => ({
      state,
      timeFilter,
      setTimeFilter,
      addSale,
      addStockIn,
      addExpense,
      addIncome,
      deleteTransaction,
      addProduct,
      updateProduct,
      deleteProduct,
      updateSettings,
      clearToBlank,
      loadDemoData,
      importStateJson,
      exportStateJson,
      exportTransactionsCsv,
    }),
    [
      state,
      timeFilter,
      addSale,
      addStockIn,
      addExpense,
      addIncome,
      deleteTransaction,
      addProduct,
      updateProduct,
      deleteProduct,
      updateSettings,
      clearToBlank,
      loadDemoData,
      importStateJson,
      exportStateJson,
      exportTransactionsCsv,
    ]
  );

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>;
};

export function useLedger(): LedgerContextValue {
  const ctx = useContext(LedgerContext);
  if (!ctx) {
    throw new Error('useLedger must be used within LedgerProvider');
  }
  return ctx;
}
