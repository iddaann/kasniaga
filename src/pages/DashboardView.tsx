import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  PackageCheck,
  PackagePlus,
  Receipt,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { BubbleCard, BubbleOrb, type AmbientTone } from '../components/BubbleCard';
import { DonutOverviewCard } from '../components/DonutOverviewCard';
import type { QuickAddMode } from '../components/QuickAddSheet';
import { RevenueChartCard } from '../components/RevenueChartCard';
import { Sparkline } from '../components/Sparkline';
import { useLedger } from '../context/LedgerContext';
import type { ActiveTab, DeltaBadge, Transaction } from '../types/ledger';
import {
  buildDailySeries,
  buildTopProducts,
  computeDelta,
  computeSummary,
  filterTransactionsByRange,
  getPeriodBounds,
  getTransactionSoldUnits,
} from '../utils/calculations';
import { formatCompactRp, formatQty, formatRp, formatTimeOnly } from '../utils/format';

interface DashboardViewProps {
  onOpenQuickAdd: (mode: QuickAddMode, productId?: string | null) => void;
  onNavigate: (tab: ActiveTab) => void;
  onSelectTransaction: (tx: Transaction) => void;
  onClearDemo: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenQuickAdd,
  onNavigate,
  onSelectTransaction,
  onClearDemo,
}) => {
  const { state, timeFilter } = useLedger();

  const analytics = useMemo(() => {
    const bounds = getPeriodBounds(timeFilter);
    const currentTxs = filterTransactionsByRange(state.transactions, bounds.start, bounds.end);
    const prevTxs =
      bounds.prevStart && bounds.prevEnd
        ? filterTransactionsByRange(state.transactions, bounds.prevStart, bounds.prevEnd)
        : [];

    const summary = computeSummary(state.products, currentTxs);
    const prevSummary = computeSummary(state.products, prevTxs);
    const hasComp = Boolean(bounds.prevStart);

    const deltas = {
      income: computeDelta(summary.totalIncome, prevSummary.totalIncome, true, hasComp),
      expenses: computeDelta(summary.totalExpenses, prevSummary.totalExpenses, false, hasComp),
      sold: computeDelta(summary.stockSoldUnits, prevSummary.stockSoldUnits, true, hasComp),
      stockIn: computeDelta(summary.stockInUnits, prevSummary.stockInUnits, true, hasComp),
      operational: computeDelta(
        summary.operationalExpenses,
        prevSummary.operationalExpenses,
        false,
        hasComp
      ),
    };

    const series = buildDailySeries(state.transactions, timeFilter);
    const stockHistory = new Array<number>(series.length).fill(summary.totalStockUnits);
    for (let i = series.length - 1; i > 0; i--) {
      stockHistory[i - 1] = Math.max(
        0,
        stockHistory[i] - series[i].stockInUnits + series[i].soldUnits
      );
    }
    const topProducts = buildTopProducts(currentTxs, state.products, 4);
    const recentTxs = currentTxs.slice(0, 5);

    return {
      bounds,
      summary,
      deltas,
      series,
      stockHistory,
      topProducts,
      recentTxs,
    };
  }, [state.products, state.transactions, timeFilter]);

  const { bounds, summary, deltas, series, stockHistory, topProducts, recentTxs } = analytics;
  const isProfit = summary.netProfit >= 0;

  const renderDelta = (badge: DeltaBadge, suffix: string) => {
    const colorClass =
      badge.trend === 'flat'
        ? 'text-slate-500 bg-slate-100/80'
        : badge.isPositiveGood
        ? 'text-emerald-700 bg-emerald-500/12'
        : 'text-rose-700 bg-rose-500/12';
    return (
      <div className="flex items-center gap-1.5">
        <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold ${colorClass}`}>
          {badge.trend === 'up' && '↑'}
          {badge.trend === 'down' && '↓'}
          {badge.label}
        </span>
        <span className="truncate text-[10.5px] font-medium text-slate-400">{suffix}</span>
      </div>
    );
  };

  const kpiCards: Array<{
    id: string;
    title: string;
    value: string;
    subValue?: string;
    tone: AmbientTone;
    icon: React.ReactNode;
    sparkValues: number[];
    sparkColor: string;
    footer: React.ReactNode;
    onClick?: () => void;
  }> = [
    {
      id: 'income',
      title: 'Pemasukan',
      value: formatCompactRp(summary.totalIncome),
      subValue: formatRp(summary.totalIncome),
      tone: 'blue',
      icon: <Wallet className="h-4.5 w-4.5" />,
      sparkValues: series.map((d) => d.income),
      sparkColor: '#3b5bff',
      footer: renderDelta(deltas.income, bounds.comparisonLabel),
      onClick: () => onNavigate('laporan'),
    },
    {
      id: 'expenses',
      title: 'Pengeluaran',
      value: formatCompactRp(summary.totalExpenses),
      subValue: `Belanja ${formatCompactRp(summary.stockPurchaseExpenses)}`,
      tone: 'rose',
      icon: <ArrowDownLeft className="h-4.5 w-4.5" />,
      sparkValues: series.map((d) => d.expenses),
      sparkColor: '#f43f5e',
      footer: renderDelta(deltas.expenses, bounds.comparisonLabel),
      onClick: () => onNavigate('riwayat'),
    },
    {
      id: 'sold',
      title: 'Stok Terjual',
      value: `${formatQty(summary.stockSoldUnits)} unit`,
      subValue: `Modal ${formatCompactRp(summary.cogs)}`,
      tone: 'violet',
      icon: <PackageCheck className="h-4.5 w-4.5" />,
      sparkValues: series.map((d) => d.soldUnits),
      sparkColor: '#7c3aed',
      footer: renderDelta(deltas.sold, bounds.comparisonLabel),
      onClick: () => onNavigate('riwayat'),
    },
    {
      id: 'stock_in',
      title: 'Stok Masuk',
      value: `${formatQty(summary.stockInUnits)} unit`,
      subValue: `Restok ${formatCompactRp(summary.stockPurchaseExpenses)}`,
      tone: 'amber',
      icon: <PackagePlus className="h-4.5 w-4.5" />,
      sparkValues: series.map((d) => d.stockInUnits),
      sparkColor: '#f59e0b',
      footer: renderDelta(deltas.stockIn, bounds.comparisonLabel),
      onClick: () => onNavigate('stok'),
    },
    {
      id: 'stock_total',
      title: 'Jumlah Stok',
      value: `${formatQty(summary.totalStockUnits)} unit`,
      subValue: `Nilai ${formatCompactRp(summary.totalStockValue)}`,
      tone: 'sky',
      icon: <Boxes className="h-4.5 w-4.5" />,
      sparkValues: stockHistory,
      sparkColor: '#0ea5e9',
      footer:
        summary.lowStockCount + summary.outOfStockCount > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-bold text-amber-800">
            <AlertTriangle className="h-3 w-3" />
            {summary.lowStockCount + summary.outOfStockCount} perlu restok
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
            Semua stok aman
          </span>
        ),
      onClick: () => onNavigate('stok'),
    },
    {
      id: 'operational',
      title: 'Biaya Operasional',
      value: formatCompactRp(summary.operationalExpenses),
      subValue:
        summary.totalIncome > 0
          ? `${Math.round((summary.operationalExpenses / summary.totalIncome) * 100)}% dari omzet`
          : 'Listrik, kemasan, dll',
      tone: 'indigo',
      icon: <Receipt className="h-4.5 w-4.5" />,
      sparkValues: series.map((d) => d.operational),
      sparkColor: '#4f46e5',
      footer: renderDelta(deltas.operational, bounds.comparisonLabel),
      onClick: () => onNavigate('laporan'),
    },
  ];

  return (
    <div className="space-y-4 pb-4">
      {/* Demo Notice Pill */}
      {state.settings.isDemoData && (
        <BubbleCard tone="indigo" className="flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
            <p className="truncate text-xs font-semibold text-slate-700">
              Mode contoh aktif. Pakai data sendiri?
            </p>
          </div>
          <button
            type="button"
            onClick={onClearDemo}
            className="shrink-0 rounded-full bg-[#3b5bff] px-3 py-1 text-[11px] font-extrabold text-white shadow-sm active:scale-95"
          >
            Mulai Baru
          </button>
        </BubbleCard>
      )}

      {/* Hero Laba / Rugi Glass Bubble Banner */}
      <div
        className="glass-hero-bubble rounded-[26px] p-4.5 text-white"
        style={{
          background: isProfit
            ? 'linear-gradient(135deg, rgba(44, 78, 255, 0.94) 0%, rgba(86, 102, 255, 0.9) 55%, rgba(16, 185, 129, 0.88) 100%)'
            : 'linear-gradient(135deg, rgba(225, 29, 72, 0.94) 0%, rgba(244, 63, 94, 0.9) 60%, rgba(251, 146, 60, 0.88) 100%)',
        }}
      >
        {/* Decorative floating ambient gloss circles inside hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/15 blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 left-10 h-28 w-28 rounded-full bg-white/12 blur-lg"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                  {isProfit ? 'Laba Bersih' : 'Rugi Bersih'} • {bounds.periodLabel}
                </span>
              </div>
              <p className="tabular-nums mt-0.5 text-[24px] leading-tight font-extrabold tracking-tight sm:text-[28px]">
                {formatRp(Math.abs(summary.netProfit))}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/22 px-2.5 py-1 text-[11px] font-extrabold backdrop-blur-md">
                {isProfit ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {isProfit ? 'UNTUNG' : 'RUGI'}{' '}
                {summary.totalIncome > 0
                  ? `${Math.round(Math.abs(summary.profitMarginPct))}%`
                  : ''}
              </span>
              <span className="tabular-nums text-[10.5px] font-semibold text-white/85">
                Kas: {formatRp(summary.netCashflow, true)}
              </span>
            </div>
          </div>

          {/* Mini comparison pills */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="min-w-0 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 backdrop-blur-md">
              <p className="truncate text-[10.5px] font-semibold text-white/80">Laba Kotor</p>
              <p className="tabular-nums truncate text-sm font-extrabold">
                {formatRp(summary.grossProfit)}
              </p>
            </div>
            <div className="min-w-0 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 backdrop-blur-md">
              <p className="truncate text-[10.5px] font-semibold text-white/80">Biaya Operasional</p>
              <p className="tabular-nums truncate text-sm font-extrabold">
                -{formatRp(summary.operationalExpenses)}
              </p>
            </div>
          </div>

          {/* Instant 1-tap Daily Actions in Thumb Reach */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onOpenQuickAdd('sale')}
              className="flex items-center justify-center gap-1 rounded-full bg-white px-2 py-2 text-[11.5px] font-extrabold text-[#2b4eff] shadow-md transition active:scale-95 sm:text-xs"
            >
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Terjual</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('stock_in')}
              className="flex items-center justify-center gap-1 rounded-full border border-white/35 bg-white/18 px-2 py-2 text-[11.5px] font-bold text-white backdrop-blur-md transition active:scale-95 sm:text-xs"
            >
              <PackagePlus className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Stok Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('expense')}
              className="flex items-center justify-center gap-1 rounded-full border border-white/35 bg-white/18 px-2 py-2 text-[11.5px] font-bold text-white backdrop-blur-md transition active:scale-95 sm:text-xs"
            >
              <Receipt className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Biaya Ops</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6 Core Metric Bubble Cards (2 columns mobile, 3 columns tablet/desktop) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
        {kpiCards.map((card) => (
          <BubbleCard
            key={card.id}
            tone={card.tone}
            interactive={Boolean(card.onClick)}
            onClick={card.onClick}
            className="flex flex-col justify-between p-3 sm:p-3.5"
          >
            {/* Top row: glossy bubble orb + real sparkline */}
            <div className="flex items-center justify-between gap-2">
              <BubbleOrb tone={card.tone} size="sm">
                {card.icon}
              </BubbleOrb>
              <Sparkline
                values={card.sparkValues}
                stroke={card.sparkColor}
                fillFrom={card.sparkColor}
                width={52}
                height={22}
              />
            </div>

            {/* Middle: clean label + full-width number */}
            <div className="mt-2.5 min-w-0">
              <p className="truncate text-[11.5px] font-semibold text-slate-500">{card.title}</p>
              <p className="tabular-nums mt-0.5 truncate text-[17px] leading-tight font-extrabold text-slate-900 sm:text-[18px]">
                {card.value}
              </p>
              {card.subValue && (
                <p className="tabular-nums mt-0.5 truncate text-[11px] font-medium text-slate-500">
                  {card.subValue}
                </p>
              )}
            </div>

            {/* Footer delta */}
            <div className="mt-2 min-w-0 pt-0.5">{card.footer}</div>
          </BubbleCard>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RevenueChartCard series={series} />
        </div>
        <div className="lg:col-span-5">
          <DonutOverviewCard summary={summary} onSeeReport={() => onNavigate('laporan')} />
        </div>
      </div>

      {/* Bottom Cards: Best Selling Products & Recent Transactions */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        {/* Top Products */}
        <BubbleCard tone="violet" className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-bold tracking-tight text-slate-900">
                Produk Terlaris
              </h3>
              <p className="text-[11px] font-medium text-slate-500">{bounds.periodLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('stok')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#3b5bff]"
            >
              <span>Kelola Stok</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {topProducts.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-white/80 bg-white/60 p-4 text-center">
              <p className="text-xs font-semibold text-slate-500">
                Belum ada penjualan produk pada periode ini.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {topProducts.map((item, idx) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/85 bg-white/70 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-500/12 text-xs font-extrabold text-violet-700">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
                      <p className="tabular-nums text-[11px] font-medium text-slate-500">
                        Terjual {item.soldQty} {item.unit} • Sisa {item.currentStock}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="tabular-nums text-xs font-extrabold text-slate-900">
                      {formatRp(item.revenue)}
                    </p>
                    <p className="tabular-nums text-[10.5px] font-bold text-emerald-600">
                      +{formatCompactRp(item.profit)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </BubbleCard>

        {/* Recent Transactions */}
        <BubbleCard tone="slate" className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-bold tracking-tight text-slate-900">
                Catatan Terakhir
              </h3>
              <p className="text-[11px] font-medium text-slate-500">Ketuk baris untuk rincian</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('riwayat')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#3b5bff]"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentTxs.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-white/80 bg-white/60 p-4 text-center">
              <p className="text-xs font-semibold text-slate-500">
                Belum ada transaksi tercatat pada periode ini.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {recentTxs.map((tx) => {
                const isSale = tx.type === 'sale';
                const isStockIn = tx.type === 'stock_in';
                const isExpense = tx.type === 'expense';
                const soldUnits = getTransactionSoldUnits(tx);

                const label = isSale
                  ? tx.items && tx.items.length > 0
                    ? tx.items.map((i) => `${i.productName} (${i.quantity})`).join(', ')
                    : tx.note || 'Penjualan'
                  : isStockIn
                  ? `Stok Masuk: ${tx.productName} (+${tx.quantity})`
                  : isExpense
                  ? tx.expenseCategory || 'Biaya Operasional'
                  : tx.note || 'Pemasukan Lain';

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onSelectTransaction(tx)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-white/85 bg-white/70 px-3 py-2.5 text-left transition hover:bg-white active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          isSale
                            ? 'bg-blue-500/12 text-[#3b5bff]'
                            : isStockIn
                            ? 'bg-amber-500/15 text-amber-700'
                            : isExpense
                            ? 'bg-rose-500/12 text-rose-600'
                            : 'bg-emerald-500/12 text-emerald-600'
                        }`}
                      >
                        {isSale && <ArrowUpRight className="h-4 w-4" />}
                        {isStockIn && <PackagePlus className="h-4 w-4" />}
                        {isExpense && <ArrowDownLeft className="h-4 w-4" />}
                        {!isSale && !isStockIn && !isExpense && <Wallet className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">{label}</p>
                        <p className="text-[11px] font-medium text-slate-500">
                          {formatTimeOnly(tx.date)} • {tx.paymentMethod ?? 'Tunai'}
                          {isSale && soldUnits > 0 ? ` • ${soldUnits} unit` : ''}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`tabular-nums shrink-0 text-xs font-extrabold ${
                        isSale || tx.type === 'income'
                          ? 'text-emerald-600'
                          : isExpense || (isStockIn && tx.affectsCashflow !== false)
                          ? 'text-rose-600'
                          : 'text-slate-700'
                      }`}
                    >
                      {isSale || tx.type === 'income'
                        ? `+${formatRp(tx.totalAmount)}`
                        : isExpense || (isStockIn && tx.affectsCashflow !== false)
                        ? `-${formatRp(tx.totalAmount)}`
                        : formatRp(tx.totalAmount)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </BubbleCard>
      </div>
    </div>
  );
};
