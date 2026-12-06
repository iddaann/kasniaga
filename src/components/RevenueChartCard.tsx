import React, { useMemo, useState } from 'react';
import type { DailyPoint } from '../types/ledger';
import { formatCompactRp, formatRp } from '../utils/format';
import { BubbleCard } from './BubbleCard';

type ChartMetric = 'income' | 'expenses' | 'profit';

interface RevenueChartCardProps {
  series: DailyPoint[];
}

const METRIC_META: Record<
  ChartMetric,
  { label: string; stroke: string; gradStart: string; tone: 'blue' | 'rose' | 'emerald' }
> = {
  income: {
    label: 'Pemasukan',
    stroke: '#3b5bff',
    gradStart: '#4f6bff',
    tone: 'blue',
  },
  expenses: {
    label: 'Pengeluaran',
    stroke: '#f43f5e',
    gradStart: '#fb7185',
    tone: 'rose',
  },
  profit: {
    label: 'Laba Harian',
    stroke: '#10b981',
    gradStart: '#34d399',
    tone: 'emerald',
  },
};

function buildSmoothCurve(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export const RevenueChartCard: React.FC<RevenueChartCardProps> = ({ series }) => {
  const [metric, setMetric] = useState<ChartMetric>('income');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const meta = METRIC_META[metric];

  const chartData = useMemo(() => {
    const safeSeries = series.length > 0 ? series : [];
    const values = safeSeries.map((pt) => pt[metric]);
    const rawMin = Math.min(0, ...values);
    const rawMax = Math.max(0, ...values);
    const span = rawMax - rawMin || 100_000;

    const width = 340;
    const height = 160;
    const padLeft = 48;
    const padRight = 14;
    const padTop = 22;
    const padBottom = 26;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const points = safeSeries.map((pt, idx) => {
      const x =
        safeSeries.length <= 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (safeSeries.length - 1)) * plotW;
      const val = pt[metric];
      const norm = (val - rawMin) / span;
      const y = padTop + (1 - norm) * plotH;
      return { x, y, val, pt };
    });

    const zeroNorm = (0 - rawMin) / span;
    const zeroY = padTop + (1 - zeroNorm) * plotH;

    const yTicks = [0, 0.5, 1].map((ratio) => {
      const val = rawMin + ratio * span;
      const y = padTop + (1 - ratio) * plotH;
      return { val, y };
    });

    return { width, height, padLeft, padRight, padBottom, zeroY, points, yTicks };
  }, [series, metric]);

  const selectedIdx =
    activeIndex !== null && activeIndex < chartData.points.length
      ? activeIndex
      : Math.max(0, chartData.points.length - 1);
  const activePoint = chartData.points[selectedIdx];

  const linePath = buildSmoothCurve(chartData.points);
  const areaPath =
    chartData.points.length > 0
      ? `${linePath} L ${chartData.points[chartData.points.length - 1].x.toFixed(1)} ${chartData.zeroY.toFixed(1)} L ${chartData.points[0].x.toFixed(1)} ${chartData.zeroY.toFixed(1)} Z`
      : '';

  const totalMetricValue = series.reduce((s, p) => s + p[metric], 0);
  const avgDaily = series.length > 0 ? Math.round(totalMetricValue / series.length) : 0;

  return (
    <BubbleCard tone={meta.tone} className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-bold tracking-tight text-slate-900">Grafik Harian</h3>
          <p className="text-[11px] font-medium text-slate-500">
            Ketuk titik grafik untuk cek angka per hari
          </p>
        </div>

        <div className="glass-pill flex items-center gap-0.5 rounded-full p-1">
          {(['income', 'expenses', 'profit'] as ChartMetric[]).map((m) => {
            const selected = metric === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMetric(m);
                  setActiveIndex(null);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  selected
                    ? 'bg-[#3b5bff] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'income' ? 'Masuk' : m === 'expenses' ? 'Keluar' : 'Laba'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Point Floating Bubble Summary */}
      {activePoint && (
        <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/80 bg-white/65 px-3 py-2 shadow-sm">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: meta.stroke }}
            />
            <span className="text-xs font-semibold text-slate-600">
              {activePoint.pt.label}
            </span>
          </div>
          <div className="text-right">
            <span className="tabular-nums text-sm font-extrabold text-slate-900">
              {formatRp(activePoint.val)}
            </span>
            <span className="ml-2 text-[11px] font-medium text-slate-500">
              ({activePoint.pt.soldUnits} terjual)
            </span>
          </div>
        </div>
      )}

      {/* SVG Area Chart */}
      <div className="mt-2 select-none">
        <svg
          viewBox={`0 0 ${chartData.width} ${chartData.height}`}
          className="h-44 w-full touch-pan-y overflow-visible"
          role="img"
          aria-label={`Grafik ${meta.label} harian`}
        >
          <defs>
            <linearGradient id={`areaGrad_${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.gradStart} stopOpacity="0.28" />
              <stop offset="100%" stopColor={meta.gradStart} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines + Y Labels */}
          {chartData.yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={chartData.padLeft}
                y1={tick.y}
                x2={chartData.width - chartData.padRight}
                y2={tick.y}
                stroke="rgba(148, 163, 184, 0.22)"
                strokeDasharray="3 3"
              />
              <text
                x={chartData.padLeft - 6}
                y={tick.y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[9.5px] font-medium tabular-nums"
              >
                {formatCompactRp(tick.val).replace('Rp ', '')}
              </text>
            </g>
          ))}

          {/* Area & Smooth Curve */}
          {areaPath && <path d={areaPath} fill={`url(#areaGrad_${metric})`} />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={meta.stroke}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Active vertical guide & dot */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={14}
                x2={activePoint.x}
                y2={chartData.height - chartData.padBottom}
                stroke={meta.stroke}
                strokeOpacity="0.28"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="6"
                fill={meta.stroke}
                fillOpacity="0.2"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="3.8"
                fill="#ffffff"
                stroke={meta.stroke}
                strokeWidth="2.4"
              />
            </g>
          )}

          {/* Interactive hit targets + X-axis date ticks */}
          {chartData.points.map((pt, idx) => {
            const showLabel =
              chartData.points.length <= 8 ||
              idx === 0 ||
              idx === chartData.points.length - 1 ||
              idx % Math.ceil(chartData.points.length / 5) === 0;
            const colWidth =
              chartData.points.length > 1
                ? (chartData.width - chartData.padLeft - chartData.padRight) /
                  chartData.points.length
                : 40;
            return (
              <g key={pt.pt.dateKey}>
                {showLabel && (
                  <text
                    x={pt.x}
                    y={chartData.height - 6}
                    textAnchor="middle"
                    className={`text-[9.5px] font-medium ${
                      idx === selectedIdx ? 'fill-slate-800 font-bold' : 'fill-slate-400'
                    }`}
                  >
                    {pt.pt.label}
                  </text>
                )}
                <rect
                  x={pt.x - colWidth / 2}
                  y={0}
                  width={Math.max(colWidth, 20)}
                  height={chartData.height}
                  fill="transparent"
                  className="cursor-pointer"
                  onClick={() => setActiveIndex(idx)}
                  onMouseEnter={() => setActiveIndex(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer Micro-Stats like reference */}
      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200/60 pt-2.5">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Total ({series.length} hari)</p>
          <p className="tabular-nums text-sm font-bold text-slate-900">{formatRp(totalMetricValue)}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium text-slate-500">Rata-rata / Hari</p>
          <p className="tabular-nums text-sm font-bold text-slate-900">{formatRp(avgDaily)}</p>
        </div>
      </div>
    </BubbleCard>
  );
};
