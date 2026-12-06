export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer';

export type ExpenseCategory =
  | 'Kemasan'
  | 'Listrik & Air'
  | 'Ongkir & Transport'
  | 'Sewa Tempat'
  | 'Gaji & Upah'
  | 'Promosi'
  | 'Lainnya';

export type TransactionType = 'sale' | 'stock_in' | 'expense' | 'income';

export type TimeFilter = 'today' | '7d' | 'month' | 'all';

export type ActiveTab = 'beranda' | 'stok' | 'riwayat' | 'laporan';

export interface Product {
  id: string;
  name: string;
  category: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  updatedAt: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  costPerUnit: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  date: string; // ISO string
  // For multi-item or single-item sales
  items?: SaleItem[];
  // For single-item stock_in (or legacy single-item)
  productId?: string;
  productName?: string;
  unit?: string;
  quantity?: number;
  unitPrice?: number;
  costPerUnit?: number;
  // Total cash amount for the transaction
  totalAmount: number;
  // Optional manual COGS for non-catalog quick sales
  manualCogs?: number;
  paymentMethod?: PaymentMethod;
  expenseCategory?: ExpenseCategory;
  // For stock_in: whether buying stock counted as cash outflow
  affectsCashflow?: boolean;
  note?: string;
  createdAt: string;
}

export interface AppSettings {
  shopName: string;
  ownerName: string;
  isDemoData: boolean;
}

export interface LedgerState {
  products: Product[];
  transactions: Transaction[];
  settings: AppSettings;
}

export interface PeriodSummary {
  totalStockUnits: number;
  totalStockValue: number;
  lowStockCount: number;
  outOfStockCount: number;

  stockSoldUnits: number;
  stockInUnits: number;

  salesIncome: number;
  otherIncome: number;
  totalIncome: number;

  stockPurchaseExpenses: number;
  operationalExpenses: number;
  totalExpenses: number;

  cogs: number; // Modal barang terjual (HPP)
  grossProfit: number; // Pemasukan penjualan - HPP
  netProfit: number; // Total pemasukan - HPP - Biaya Operasional
  netCashflow: number; // Total pemasukan - Total pengeluaran kas
  profitMarginPct: number;

  transactionCount: number;
}

export interface DeltaBadge {
  label: string;
  trend: 'up' | 'down' | 'flat';
  isPositiveGood: boolean;
}

export interface DailyPoint {
  dateKey: string;
  label: string;
  shortLabel: string;
  income: number;
  expenses: number;
  operational: number;
  profit: number;
  soldUnits: number;
  stockInUnits: number;
}

export interface TopProductStat {
  productId: string;
  name: string;
  unit: string;
  soldQty: number;
  revenue: number;
  profit: number;
  currentStock: number;
}

export interface ExpenseBreakdownItem {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
  color: string;
}
