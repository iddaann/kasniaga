import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  PackagePlus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import type { Transaction } from '../types/ledger';
import { getTransactionCogs, getTransactionSoldUnits } from '../utils/calculations';
import { formatDayHeading, formatRp, formatTimeOnly, toLocalDateKey } from '../utils/format';
import { BubbleOrb } from './BubbleCard';

interface TransactionDetailSheetProps {
  transaction: Transaction | null;
  onClose: () => void;
  onDeleted: (msg: string) => void;
}

export const TransactionDetailSheet: React.FC<TransactionDetailSheetProps> = ({
  transaction,
  onClose,
  onDeleted,
}) => {
  const { deleteTransaction } = useLedger();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!transaction) return null;

  const isSale = transaction.type === 'sale';
  const isStockIn = transaction.type === 'stock_in';
  const isExpense = transaction.type === 'expense';
  const cogs = getTransactionCogs(transaction);
  const soldUnits = getTransactionSoldUnits(transaction);
  const txProfit = isSale ? transaction.totalAmount - cogs : 0;

  const title = isSale
    ? 'Detail Penjualan'
    : isStockIn
    ? 'Detail Stok Masuk'
    : isExpense
    ? 'Detail Biaya Operasional'
    : 'Detail Pemasukan Lain';

  const tone = isSale ? 'blue' : isStockIn ? 'amber' : isExpense ? 'rose' : 'emerald';

  const handleDelete = () => {
    deleteTransaction(transaction.id);
    setConfirmDelete(false);
    onDeleted(
      isSale || isStockIn
        ? 'Transaksi dihapus & stok otomatis disesuaikan'
        : 'Catatan transaksi dihapus'
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={() => {
        setConfirmDelete(false);
        onClose();
      }}
    >
      <div
        className="glass-sheet animate-sheet-up max-h-[88dvh] w-full overflow-y-auto rounded-t-[28px] px-4 pb-6 pt-3 sm:max-w-md sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-300/80 sm:hidden" />

        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2.5">
            <BubbleOrb tone={tone} size="sm">
              {isSale && <ArrowUpRight className="h-4 w-4" />}
              {isStockIn && <PackagePlus className="h-4 w-4" />}
              {isExpense && <ArrowDownLeft className="h-4 w-4" />}
              {!isSale && !isStockIn && !isExpense && <Wallet className="h-4 w-4" />}
            </BubbleOrb>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
              <p className="text-[11px] font-medium text-slate-500">
                {formatDayHeading(toLocalDateKey(transaction.date))} • {formatTimeOnly(transaction.date)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmDelete(false);
              onClose();
            }}
            aria-label="Tutup"
            className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-white/90 bg-white/80 p-3.5 text-center shadow-sm">
            <p className="text-xs font-semibold text-slate-500">Total Nominal</p>
            <p
              className={`tabular-nums mt-0.5 text-2xl font-extrabold ${
                isSale || transaction.type === 'income'
                  ? 'text-emerald-600'
                  : isExpense || (isStockIn && transaction.affectsCashflow !== false)
                  ? 'text-rose-600'
                  : 'text-slate-900'
              }`}
            >
              {isSale || transaction.type === 'income'
                ? `+${formatRp(transaction.totalAmount)}`
                : isExpense || (isStockIn && transaction.affectsCashflow !== false)
                ? `-${formatRp(transaction.totalAmount)}`
                : formatRp(transaction.totalAmount)}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {transaction.paymentMethod && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  {transaction.paymentMethod}
                </span>
              )}
              {isSale && soldUnits > 0 && (
                <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">
                  {soldUnits} unit terjual
                </span>
              )}
              {isExpense && transaction.expenseCategory && (
                <span className="rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                  {transaction.expenseCategory}
                </span>
              )}
            </div>
          </div>

          {isSale && transaction.items && transaction.items.length > 0 && (
            <div className="rounded-2xl border border-white/90 bg-white/75 p-3">
              <p className="mb-2 text-xs font-bold text-slate-700">Rincian Item Terjual</p>
              <div className="space-y-2">
                {transaction.items.map((item, idx) => (
                  <div
                    key={`${item.productId}_${idx}`}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-800">{item.productName}</p>
                      <p className="tabular-nums text-[11px] text-slate-500">
                        {item.quantity} {item.unit} × {formatRp(item.unitPrice)}
                      </p>
                    </div>
                    <span className="tabular-nums shrink-0 font-extrabold text-slate-900">
                      {formatRp(item.quantity * item.unitPrice)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2 text-xs">
                <span className="font-semibold text-slate-500">Modal Produk (HPP)</span>
                <span className="tabular-nums font-bold text-slate-700">{formatRp(cogs)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500">Laba Kotor Transaksi</span>
                <span
                  className={`tabular-nums font-extrabold ${
                    txProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {formatRp(txProfit, true)}
                </span>
              </div>
            </div>
          )}

          {isStockIn && (
            <div className="rounded-2xl border border-white/90 bg-white/75 p-3 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Produk</span>
                <span className="font-bold text-slate-900">{transaction.productName}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Jumlah Masuk</span>
                <span className="tabular-nums font-bold text-amber-700">
                  +{transaction.quantity} {transaction.unit ?? 'pcs'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Harga Beli / Unit</span>
                <span className="tabular-nums font-bold text-slate-800">
                  {formatRp(transaction.unitPrice ?? 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Pengaruh Pengeluaran Kas</span>
                <span className="font-bold text-slate-800">
                  {transaction.affectsCashflow !== false ? 'Ya, dicatat' : 'Tidak dicatat'}
                </span>
              </div>
            </div>
          )}

          {transaction.note && (
            <div className="rounded-2xl border border-white/90 bg-white/70 px-3.5 py-2.5 text-xs">
              <p className="font-bold text-slate-500">Catatan</p>
              <p className="mt-0.5 font-medium text-slate-800">{transaction.note}</p>
            </div>
          )}

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-500/10 py-3 text-xs font-extrabold text-rose-700 transition active:scale-[0.98]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Hapus Transaksi</span>
            </button>
          ) : (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-3">
              <p className="text-center text-xs font-bold text-rose-800">
                {isSale || isStockIn
                  ? 'Yakin hapus? Jumlah stok produk akan dikembalikan otomatis.'
                  : 'Yakin ingin menghapus catatan ini?'}
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl bg-white py-2 text-xs font-bold text-slate-700 shadow-sm"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="rounded-xl bg-rose-600 py-2 text-xs font-extrabold text-white shadow-sm"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
