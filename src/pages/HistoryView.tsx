import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  PackagePlus,
  Search,
  Wallet,
} from 'lucide-react';
import { BubbleCard } from '../components/BubbleCard';
import { useLedger } from '../context/LedgerContext';
import type { Transaction, TransactionType } from '../types/ledger';
import {
  filterTransactionsByRange,
  getPeriodBounds,
  getTransactionSoldUnits,
} from '../utils/calculations';
import { formatDayHeading, formatRp, formatTimeOnly, toLocalDateKey } from '../utils/format';

interface HistoryViewProps {
  onSelectTransaction: (tx: Transaction) => void;
}

type TypeFilter = 'all' | TransactionType;

export const HistoryView: React.FC<HistoryViewProps> = ({ onSelectTransaction }) => {
  const { state, timeFilter } = useLedger();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [query, setQuery] = useState('');

  const groupedDays = useMemo(() => {
    const bounds = getPeriodBounds(timeFilter);
    const inPeriod = filterTransactionsByRange(state.transactions, bounds.start, bounds.end);
    const q = query.trim().toLowerCase();

    const filtered = inPeriod.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (q) {
        const hay = [
          tx.note ?? '',
          tx.productName ?? '',
          tx.expenseCategory ?? '',
          tx.paymentMethod ?? '',
          ...(tx.items?.map((i) => i.productName) ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const groups = new Map<
      string,
      { dateKey: string; items: Transaction[]; cashIn: number; cashOut: number }
    >();

    for (const tx of filtered) {
      const key = toLocalDateKey(tx.date);
      const bucket = groups.get(key) ?? { dateKey: key, items: [], cashIn: 0, cashOut: 0 };
      bucket.items.push(tx);
      if (tx.type === 'sale' || tx.type === 'income') {
        bucket.cashIn += tx.totalAmount;
      } else if (tx.type === 'expense' || (tx.type === 'stock_in' && tx.affectsCashflow !== false)) {
        bucket.cashOut += tx.totalAmount;
      }
      groups.set(key, bucket);
    }

    return Array.from(groups.values());
  }, [state.transactions, timeFilter, typeFilter, query]);

  return (
    <div className="space-y-4 pb-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari produk, catatan, atau metode bayar..."
          className="glass-pill w-full rounded-2xl py-2.5 pl-10 pr-3 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </div>

      {/* Type Filter Chips */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {[
          { id: 'all' as TypeFilter, label: 'Semua' },
          { id: 'sale' as TypeFilter, label: 'Penjualan' },
          { id: 'stock_in' as TypeFilter, label: 'Stok Masuk' },
          { id: 'expense' as TypeFilter, label: 'Biaya Ops' },
          { id: 'income' as TypeFilter, label: 'Masuk Lain' },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setTypeFilter(chip.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              typeFilter === chip.id
                ? 'bg-[#3b5bff] text-white shadow-sm'
                : 'glass-pill text-slate-600'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {groupedDays.length === 0 ? (
        <BubbleCard tone="slate" className="p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-500/10 text-slate-500">
            <Clock className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-slate-900">Belum Ada Riwayat</h3>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Ketuk tombol + di bawah untuk mencatat penjualan, stok masuk, atau biaya operasional.
          </p>
        </BubbleCard>
      ) : (
        <div className="space-y-3.5">
          {groupedDays.map((group) => (
            <BubbleCard key={group.dateKey} tone="blue" className="p-3.5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                  {formatDayHeading(group.dateKey)}
                </h3>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  {group.cashIn > 0 && (
                    <span className="tabular-nums rounded-full bg-emerald-500/12 px-2 py-0.5 text-emerald-700">
                      +{formatRp(group.cashIn)}
                    </span>
                  )}
                  {group.cashOut > 0 && (
                    <span className="tabular-nums rounded-full bg-rose-500/12 px-2 py-0.5 text-rose-700">
                      -{formatRp(group.cashOut)}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {group.items.map((tx) => {
                  const isSale = tx.type === 'sale';
                  const isStockIn = tx.type === 'stock_in';
                  const isExpense = tx.type === 'expense';
                  const soldUnits = getTransactionSoldUnits(tx);

                  const headline = isSale
                    ? tx.items && tx.items.length > 0
                      ? tx.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')
                      : tx.note || 'Penjualan'
                    : isStockIn
                    ? `Stok Masuk: ${tx.productName} (+${tx.quantity} ${tx.unit ?? 'pcs'})`
                    : isExpense
                    ? `Operasional: ${tx.expenseCategory}`
                    : tx.note || 'Pemasukan Lain';

                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onSelectTransaction(tx)}
                      className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-white/85 bg-white/75 px-3 py-2.5 text-left transition hover:bg-white active:scale-[0.99]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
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
                          <p className="truncate text-xs font-bold text-slate-900">{headline}</p>
                          <p className="truncate text-[11px] font-medium text-slate-500">
                            {formatTimeOnly(tx.date)} • {tx.paymentMethod ?? 'Tunai'}
                            {isSale && soldUnits > 0 ? ` • ${soldUnits} unit` : ''}
                            {tx.note && isSale ? ` • ${tx.note}` : ''}
                            {tx.note && !isSale && tx.type !== 'income' ? ` • ${tx.note}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`tabular-nums text-xs font-extrabold ${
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
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </BubbleCard>
          ))}
        </div>
      )}
    </div>
  );
};
