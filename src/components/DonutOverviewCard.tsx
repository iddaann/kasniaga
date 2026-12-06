import React from 'react';
import type { PeriodSummary } from '../types/ledger';
import { formatCompactRp, formatRp } from '../utils/format';
import { BubbleCard } from './BubbleCard';

interface DonutOverviewCardProps {
  summary: PeriodSummary;
  onSeeReport: () => void;
}

interface Slice {
  label: string;
  amount: number;
  color: string;
}

export const DonutOverviewCard: React.FC<DonutOverviewCardProps> = ({ summary, onSeeReport }) => {
  const rawSlices: Slice[] = [
    {
      label: 'Laba Bersih',
      amount: Math.max(0, summary.netProfit),
      color: '#10b981',
    },
    {
      label: 'Modal Terjual',
      amount: Math.max(0, summary.cogs),
      color: '#3b5bff',
    },
    {
      label: 'Biaya Ops',
      amount: Math.max(0, summary.operationalExpenses),
      color: '#f59e0b',
    },
  ];

  const totalSliceAmount = rawSlices.reduce((s, sl) => s + sl.amount, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = rawSlices.map((slice) => {
    const fraction = totalSliceAmount > 0 ? slice.amount / totalSliceAmount : 0;
    const dash = fraction * circumference;
    const gap = Math.max(0, circumference - dash);
    const offset = -cumulativeOffset;
    cumulativeOffset += dash;
    const pct = totalSliceAmount > 0 ? Math.round(fraction * 100) : 0;
    return { ...slice, dash, gap, offset, pct };
  });

  return (
    <BubbleCard tone="indigo" className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[15px] font-bold tracking-tight text-slate-900">
            Struktur Hasil Usaha
          </h3>
          <p className="text-[11px] font-medium text-slate-500">
            Pembagian modal, operasional & laba
          </p>
        </div>
        <button
          type="button"
          onClick={onSeeReport}
          className="text-xs font-bold text-[#3b5bff] transition hover:opacity-80"
        >
          Detail →
        </button>
      </div>

      <div className="mt-4 flex items-center gap-3.5 sm:gap-4">
        {/* Donut SVG */}
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="rgba(226, 232, 240, 0.7)"
              strokeWidth="12"
            />
            {totalSliceAmount > 0 &&
              segments.map((seg) =>
                seg.dash > 0 ? (
                  <circle
                    key={seg.label}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${Math.max(0, seg.dash - 3)} ${seg.gap + 3}`}
                    strokeDashoffset={seg.offset}
                  />
                ) : null
              )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold text-slate-500">Omzet</span>
            <span className="tabular-nums text-[12px] font-extrabold text-slate-900">
              {formatCompactRp(summary.totalIncome)}
            </span>
          </div>
        </div>

        {/* Right-side clean legend */}
        <div className="min-w-0 flex-1 space-y-2.5">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate text-xs font-semibold text-slate-700">{seg.label}</span>
              </div>
              <div className="flex items-baseline gap-1.5 shrink-0">
                <span className="tabular-nums text-xs font-bold text-slate-900">
                  {formatCompactRp(seg.amount)}
                </span>
                <span className="tabular-nums w-8 text-right text-[11px] font-semibold text-slate-400">
                  {seg.pct}%
                </span>
              </div>
            </div>
          ))}
          {summary.netProfit < 0 && (
            <p className="rounded-xl bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
              Rugi bersih: {formatRp(Math.abs(summary.netProfit))}
            </p>
          )}
        </div>
      </div>
    </BubbleCard>
  );
};
