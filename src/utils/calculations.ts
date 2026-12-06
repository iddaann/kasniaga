import type {
  DailyPoint,
  DeltaBadge,
  ExpenseBreakdownItem,
  ExpenseCategory,
  PeriodSummary,
  Product,
  TimeFilter,
  TopProductStat,
  Transaction,
} from '../types/ledger';
import { formatShortDate, toLocalDateKey } from './format';

export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Kemasan: '#3b5bff',
  'Listrik & Air': '#0ea5e9',
  'Ongkir & Transport': '#8b5cf6',
  'Sewa Tempat': '#f59e0b',
  'Gaji & Upah': '#10b981',
  Promosi: '#ec4899',
  Lainnya: '#64748b',
};

export interface PeriodBounds {
  start: Date | null;
  end: Date;
  prevStart: Date | null;
  prevEnd: Date | null;
  comparisonLabel: string;
  periodLabel: string;
}

export function getPeriodBounds(filter: TimeFilter, now = new Date()): PeriodBounds {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (filter === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - 1);
    const prevEnd = new Date(prevStart.getFullYear(), prevStart.getMonth(), prevStart.getDate(), 23, 59, 59, 999);
    return {
      start,
      end,
      prevStart,
      prevEnd,
      comparisonLabel: 'vs kemarin',
      periodLabel: 'Hari Ini',
    };
  }

  if (filter === '7d') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
    const prevStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13, 0, 0, 0, 0);
    const prevEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, 23, 59, 59, 999);
    return {
      start,
      end,
      prevStart,
      prevEnd,
      comparisonLabel: 'vs 7 hr lalu',
      periodLabel: '7 Hari Terakhir',
    };
  }

  if (filter === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const prevEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return {
      start,
      end,
      prevStart,
      prevEnd,
      comparisonLabel: 'vs bln lalu',
      periodLabel: 'Bulan Ini',
    };
  }

  return {
    start: null,
    end,
    prevStart: null,
    prevEnd: null,
    comparisonLabel: 'total semua waktu',
    periodLabel: 'Semua Waktu',
  };
}

export function filterTransactionsByRange(
  transactions: Transaction[],
  start: Date | null,
  end: Date | null
): Transaction[] {
  return transactions.filter((tx) => {
    const t = new Date(tx.date).getTime();
    if (start && t < start.getTime()) return false;
    if (end && t > end.getTime()) return false;
    return true;
  });
}

export function getTransactionSoldUnits(tx: Transaction): number {
  if (tx.type !== 'sale') return 0;
  if (tx.items && tx.items.length > 0) {
    return tx.items.reduce((sum, item) => sum + item.quantity, 0);
  }
  return tx.quantity ?? 0;
}

export function getTransactionCogs(tx: Transaction): number {
  if (tx.type !== 'sale') return 0;
  if (tx.items && tx.items.length > 0) {
    return tx.items.reduce((sum, item) => sum + item.quantity * item.costPerUnit, 0);
  }
  if (tx.manualCogs !== undefined) return tx.manualCogs;
  return (tx.quantity ?? 0) * (tx.costPerUnit ?? 0);
}

export function computeSummary(products: Product[], filteredTransactions: Transaction[]): PeriodSummary {
  const totalStockUnits = products.reduce((sum, p) => sum + Math.max(0, p.stock), 0);
  const totalStockValue = products.reduce((sum, p) => sum + Math.max(0, p.stock) * p.buyPrice, 0);
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;

  let stockSoldUnits = 0;
  let stockInUnits = 0;
  let salesIncome = 0;
  let otherIncome = 0;
  let stockPurchaseExpenses = 0;
  let operationalExpenses = 0;
  let cogs = 0;

  for (const tx of filteredTransactions) {
    if (tx.type === 'sale') {
      stockSoldUnits += getTransactionSoldUnits(tx);
      salesIncome += tx.totalAmount;
      cogs += getTransactionCogs(tx);
    } else if (tx.type === 'income') {
      otherIncome += tx.totalAmount;
    } else if (tx.type === 'stock_in') {
      stockInUnits += tx.quantity ?? 0;
      if (tx.affectsCashflow !== false) {
        stockPurchaseExpenses += tx.totalAmount;
      }
    } else if (tx.type === 'expense') {
      operationalExpenses += tx.totalAmount;
    }
  }

  const totalIncome = salesIncome + otherIncome;
  const totalExpenses = stockPurchaseExpenses + operationalExpenses;
  const grossProfit = salesIncome - cogs;
  const netProfit = totalIncome - cogs - operationalExpenses;
  const netCashflow = totalIncome - totalExpenses;
  const profitMarginPct = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

  return {
    totalStockUnits,
    totalStockValue,
    lowStockCount,
    outOfStockCount,
    stockSoldUnits,
    stockInUnits,
    salesIncome,
    otherIncome,
    totalIncome,
    stockPurchaseExpenses,
    operationalExpenses,
    totalExpenses,
    cogs,
    grossProfit,
    netProfit,
    netCashflow,
    profitMarginPct,
    transactionCount: filteredTransactions.length,
  };
}

export function computeDelta(
  current: number,
  previous: number,
  higherIsBetter = true,
  hasComparison = true
): DeltaBadge {
  if (!hasComparison) {
    return { label: 'Aktif', trend: 'flat', isPositiveGood: true };
  }
  if (previous === 0 && current === 0) {
    return { label: '0%', trend: 'flat', isPositiveGood: true };
  }
  if (previous === 0) {
    return {
      label: current > 0 ? 'Baru' : '0%',
      trend: current > 0 ? 'up' : 'flat',
      isPositiveGood: higherIsBetter,
    };
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  if (Math.abs(pct) < 0.5) {
    return { label: '0%', trend: 'flat', isPositiveGood: true };
  }
  const rounded = Math.round(Math.abs(pct));
  const trend = pct > 0 ? 'up' : 'down';
  const isPositiveGood = higherIsBetter ? pct > 0 : pct < 0;
  return {
    label: `${rounded}%`,
    trend,
    isPositiveGood,
  };
}

export function buildDailySeries(
  transactions: Transaction[],
  filter: TimeFilter,
  now = new Date()
): DailyPoint[] {
  const daysBack = filter === 'today' ? 7 : filter === '7d' ? 7 : filter === 'month' ? now.getDate() : 14;
  const count = Math.max(7, Math.min(daysBack, 31));

  // If filter is 'all' and transactions span fewer or more days, take the latest 14 active-window days up to today
  const dayMap = new Map<string, DailyPoint>();
  const orderedKeys: string[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = toLocalDateKey(d);
    orderedKeys.push(key);
    dayMap.set(key, {
      dateKey: key,
      label: formatShortDate(key),
      shortLabel: String(d.getDate()),
      income: 0,
      expenses: 0,
      operational: 0,
      profit: 0,
      soldUnits: 0,
      stockInUnits: 0,
    });
  }

  for (const tx of transactions) {
    const key = toLocalDateKey(tx.date);
    const bucket = dayMap.get(key);
    if (!bucket) continue;

    if (tx.type === 'sale') {
      const cogs = getTransactionCogs(tx);
      bucket.income += tx.totalAmount;
      bucket.profit += tx.totalAmount - cogs;
      bucket.soldUnits += getTransactionSoldUnits(tx);
    } else if (tx.type === 'income') {
      bucket.income += tx.totalAmount;
      bucket.profit += tx.totalAmount;
    } else if (tx.type === 'stock_in') {
      bucket.stockInUnits += tx.quantity ?? 0;
      if (tx.affectsCashflow !== false) {
        bucket.expenses += tx.totalAmount;
      }
    } else if (tx.type === 'expense') {
      bucket.expenses += tx.totalAmount;
      bucket.operational += tx.totalAmount;
      bucket.profit -= tx.totalAmount;
    }
  }

  return orderedKeys.map((k) => dayMap.get(k)!);
}

export function buildTopProducts(
  filteredTransactions: Transaction[],
  products: Product[],
  limit = 5
): TopProductStat[] {
  const map = new Map<string, TopProductStat>();
  const productLookup = new Map(products.map((p) => [p.id, p]));

  for (const tx of filteredTransactions) {
    if (tx.type !== 'sale') continue;
    if (tx.items && tx.items.length > 0) {
      for (const item of tx.items) {
        const prod = productLookup.get(item.productId);
        const existing = map.get(item.productId) ?? {
          productId: item.productId,
          name: prod?.name ?? item.productName,
          unit: prod?.unit ?? item.unit,
          soldQty: 0,
          revenue: 0,
          profit: 0,
          currentStock: prod?.stock ?? 0,
        };
        existing.soldQty += item.quantity;
        existing.revenue += item.quantity * item.unitPrice;
        existing.profit += item.quantity * (item.unitPrice - item.costPerUnit);
        map.set(item.productId, existing);
      }
    } else if (tx.productId) {
      const prod = productLookup.get(tx.productId);
      const qty = tx.quantity ?? 0;
      const existing = map.get(tx.productId) ?? {
        productId: tx.productId,
        name: prod?.name ?? tx.productName ?? 'Produk',
        unit: prod?.unit ?? tx.unit ?? 'pcs',
        soldQty: 0,
        revenue: 0,
        profit: 0,
        currentStock: prod?.stock ?? 0,
      };
      existing.soldQty += qty;
      existing.revenue += tx.totalAmount;
      existing.profit += tx.totalAmount - qty * (tx.costPerUnit ?? 0);
      map.set(tx.productId, existing);
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.revenue - a.revenue || b.soldQty - a.soldQty)
    .slice(0, limit);
}

export function buildExpenseBreakdown(filteredTransactions: Transaction[]): ExpenseBreakdownItem[] {
  const totals = new Map<ExpenseCategory, number>();
  let grandTotal = 0;

  for (const tx of filteredTransactions) {
    if (tx.type !== 'expense') continue;
    const cat = tx.expenseCategory ?? 'Lainnya';
    totals.set(cat, (totals.get(cat) ?? 0) + tx.totalAmount);
    grandTotal += tx.totalAmount;
  }

  return Array.from(totals.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
      color: EXPENSE_CATEGORY_COLORS[category],
    }))
    .sort((a, b) => b.amount - a.amount);
}
