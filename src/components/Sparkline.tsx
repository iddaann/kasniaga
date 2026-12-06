import React, { useId } from 'react';

interface SparklineProps {
  values: number[];
  stroke?: string;
  fillFrom?: string;
  height?: number;
  width?: number;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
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

export const Sparkline: React.FC<SparklineProps> = ({
  values,
  stroke = '#3b5bff',
  fillFrom = '#3b5bff',
  height = 28,
  width = 72,
}) => {
  const gradId = useId();
  const safeValues = values.length >= 2 ? values : [0, values[0] ?? 0];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = max - min;

  const padX = 2;
  const padY = 4;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const pts = safeValues.map((v, idx) => {
    const x = padX + (idx / (safeValues.length - 1)) * usableW;
    const norm = range === 0 ? 0.5 : (v - min) / range;
    const y = padY + (1 - norm) * usableH;
    return { x, y };
  });

  const linePath = buildSmoothPath(pts);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillFrom} stopOpacity="0.24" />
          <stop offset="100%" stopColor={fillFrom} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={pts[pts.length - 1].x}
        cy={pts[pts.length - 1].y}
        r="2.4"
        fill={stroke}
      />
    </svg>
  );
};
