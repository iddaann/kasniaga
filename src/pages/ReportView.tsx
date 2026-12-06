import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { BubbleCard, BubbleOrb } from '../components/BubbleCard';
import { useLedger } from '../context/LedgerContext';
import {
  buildExpenseBreakdown,
  buildTopProducts,
  computeSummary,
  filterTransactionsByRange,
  getPeriodBounds,
} from '../utils/calculations';
import { formatQty, formatRp } from '../utils/format';

interface ReportViewProps {
  onNotify: (msg: string) => void;
}

export const ReportView: React.FC<ReportViewProps> = ({ onNotify }) => {
  const {
    state,
    timeFilter,
    exportTransactionsCsv,
    exportStateJson,
    importStateJson,
    clearToBlank,
    loadDemoData,
  } = useLedger();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState<'blank' | 'demo' | null>(null);

  const report = useMemo(() => {
    const bounds = getPeriodBounds(timeFilter);
    const currentTxs = filterTransactionsByRange(state.transactions, bounds.start, bounds.end);
    const summary = computeSummary(state.products, currentTxs);
    const expenseBreakdown = buildExpenseBreakdown(currentTxs);
    const topProducts = buildTopProducts(currentTxs, state.products, 6);
    return { bounds, summary, expenseBreakdown, topProducts };
  }, [state.products, state.transactions, timeFilter]);

  const { bounds, summary, expenseBreakdown, topProducts } = report;
  const isProfit = summary.netProfit >= 0;

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = exportTransactionsCsv();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(csv, `laporan-kasniaga-${stamp}.csv`, 'text/csv;charset=utf-8;');
    onNotify('Laporan CSV berhasil diunduh');
  };

  const handleExportJson = () => {
    const json = exportStateJson();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(json, `backup-kasniaga-${stamp}.json`, 'application/json');
    onNotify('File backup JSON berhasil diunduh');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importStateJson(text);
    if (res.ok) {
      onNotify('Data backup berhasil dipulihkan');
    } else {
      onNotify(res.error || 'Gagal membaca file backup');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4 pb-4">
      {/* Formal & Clear Profit / Loss Card */}
      <BubbleCard tone={isProfit ? 'emerald' : 'rose'} className="p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BubbleOrb tone={isProfit ? 'emerald' : 'rose'} size="sm">
              {isProfit ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            </BubbleOrb>
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-900">Laporan Laba & Rugi</h2>
              <p className="text-[11px] font-medium text-slate-500">{bounds.periodLabel}</p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              isProfit ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-700'
            }`}
          >
            {isProfit ? 'LABA' : 'RUGI'}
          </span>
        </div>

        <div className="mt-4 space-y-2.5 rounded-2xl border border-white/85 bg-white/75 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-600">
              Pemasukan Penjualan ({formatQty(summary.stockSoldUnits)} unit)
            </span>
            <span className="tabular-nums font-bold text-slate-900">
              {formatRp(summary.salesIncome)}
            </span>
          </div>

          {summary.otherIncome > 0 && (
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600">Pemasukan Lainnya</span>
              <span className="tabular-nums font-bold text-slate-900">
                {formatRp(summary.otherIncome)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-rose-700">
            <span className="font-semibold">− Modal Produk Terjual (HPP)</span>
            <span className="tabular-nums font-bold">-{formatRp(summary.cogs)}</span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200/70 pt-2">
            <span className="font-bold text-slate-800">Laba Kotor</span>
            <span className="tabular-nums font-extrabold text-slate-900">
              {formatRp(summary.grossProfit)}
            </span>
          </div>

          <div className="flex items-center justify-between text-rose-700">
            <span className="font-semibold">− Biaya Operasional</span>
            <span className="tabular-nums font-bold">-{formatRp(summary.operationalExpenses)}</span>
          </div>

          <div className="flex items-center justify-between border-t-2 border-slate-200/80 pt-2.5">
            <span className="text-sm font-extrabold text-slate-900">
              {isProfit ? 'Laba Bersih' : 'Rugi Bersih'}
            </span>
            <span
              className={`tabular-nums text-base font-extrabold ${
                isProfit ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {formatRp(summary.netProfit, true)}
            </span>
          </div>
        </div>

        {/* Arus Kas Box */}
        <div className="mt-3 rounded-2xl border border-white/80 bg-white/60 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-700">Arus Kas (Masuk − Keluar)</span>
            <span
              className={`tabular-nums shrink-0 whitespace-nowrap font-extrabold ${
                summary.netCashflow >= 0 ? 'text-[#3b5bff]' : 'text-rose-600'
              }`}
            >
              {formatRp(summary.netCashflow, true)}
            </span>
          </div>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            Masuk {formatRp(summary.totalIncome)} − Keluar {formatRp(summary.totalExpenses)} (Belanja Stok{' '}
            {formatRp(summary.stockPurchaseExpenses)} + Operasional {formatRp(summary.operationalExpenses)})
          </p>
        </div>
      </BubbleCard>

      {/* Operational Expense Breakdown (like Reference Traffic Sources) */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <BubbleCard tone="amber" className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900">Rincian Biaya Operasional</h3>
              <p className="text-[11px] font-medium text-slate-500">
                Total: {formatRp(summary.operationalExpenses)}
              </p>
            </div>
          </div>

          {expenseBreakdown.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white/60 p-4 text-center text-xs font-semibold text-slate-500">
              Tidak ada biaya operasional pada periode ini.
            </p>
          ) : (
            <div className="mt-3.5 space-y-3">
              {expenseBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">{item.category}</span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-bold text-slate-900">
                        {formatRp(item.amount)}
                      </span>
                      <span className="tabular-nums w-8 text-right text-[11px] font-bold text-slate-400">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, item.percentage)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </BubbleCard>

        {/* Best Selling Products */}
        <BubbleCard tone="violet" className="p-4">
          <h3 className="text-[15px] font-bold text-slate-900">Performa Produk Terlaris</h3>
          <p className="text-[11px] font-medium text-slate-500">Kontribusi omzet & laba kotor</p>

          {topProducts.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white/60 p-4 text-center text-xs font-semibold text-slate-500">
              Belum ada data penjualan produk.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {topProducts.map((p, idx) => (
                <div
                  key={p.productId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-white/85 bg-white/70 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/12 text-[11px] font-extrabold text-[#3b5bff]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{p.name}</p>
                      <p className="tabular-nums text-[10.5px] font-medium text-slate-500">
                        {p.soldQty} {p.unit} terjual
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="tabular-nums text-xs font-extrabold text-slate-900">
                      {formatRp(p.revenue)}
                    </p>
                    <p className="tabular-nums text-[10.5px] font-bold text-emerald-600">
                      Laba {formatRp(p.profit)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </BubbleCard>
      </div>

      {/* Backup & Data Management */}
      <BubbleCard tone="blue" className="p-4">
        <h3 className="text-[15px] font-bold text-slate-900">Ekspor & Keamanan Data</h3>
        <p className="text-[11px] font-medium text-slate-500">
          Semua data tersimpan otomatis di perangkat Anda. Unduh berkala untuk cadangan.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="glass-pill flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold text-emerald-700 transition active:scale-95"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Unduh Excel (CSV)</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="glass-pill flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold text-[#3b5bff] transition active:scale-95"
          >
            <Download className="h-4 w-4" />
            <span>Backup JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="glass-pill flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold text-slate-700 transition active:scale-95"
          >
            <Upload className="h-4 w-4" />
            <span>Pulihkan JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>

        {/* Reset / Demo Controls */}
        <div className="mt-3 border-t border-slate-200/70 pt-3">
          {!confirmReset ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset('blank')}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-500/10 py-2.5 text-xs font-extrabold text-rose-700 active:scale-95"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Kosongkan Semua Data</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset('demo')}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-500/10 py-2.5 text-xs font-extrabold text-indigo-700 active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Muat Ulang Data Contoh</span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3">
              <p className="text-center text-xs font-bold text-slate-800">
                {confirmReset === 'blank'
                  ? 'Hapus semua produk & transaksi agar mulai dari nol?'
                  : 'Ganti data saat ini dengan data simulasi contoh?'}
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(null)}
                  className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmReset === 'blank') {
                      clearToBlank();
                      onNotify('Data dikosongkan. Siap mencatat usaha Anda!');
                    } else {
                      loadDemoData();
                      onNotify('Data contoh berhasil dimuat');
                    }
                    setConfirmReset(null);
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-900 py-2 text-xs font-extrabold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Ya, Lanjutkan</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </BubbleCard>
    </div>
  );
};
