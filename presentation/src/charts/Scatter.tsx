import { useMemo } from "react";

interface Props {
  xs: number[];
  ys: number[];
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel: string;
  yLabel: string;
  width?: number;
  height?: number;
  color?: string;
  /** показать МНК-линию связи */
  fit?: boolean;
  ariaLabel: string;
  /** подсветка значения пары (например, при перестановке) */
  dim?: boolean;
  r?: number;
  ticks?: number;
  /** формат подписей осей */
  tickFmt?: (v: number) => string;
  className?: string;
}

function ols(xs: number[], ys: number[]) {
  const n = xs.length;
  if (!n) return { a: 0, b: 0 };
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const b = sxx ? sxy / sxx : 0;
  return { a: my - b * mx, b };
}

export function Scatter({ xs, ys, xDomain, yDomain, xLabel, yLabel, width = 420, height = 320, color = "#55D6C2", fit = true, ariaLabel, dim, r = 3.2, ticks = 4, tickFmt = (v) => String(Math.round(v * 10) / 10),
  className,
}: Props) {
  const pad = { l: 44, r: 12, t: 12, b: 38 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const sx = (v: number) => pad.l + ((v - xDomain[0]) / (xDomain[1] - xDomain[0])) * iw;
  const sy = (v: number) => pad.t + ih - ((v - yDomain[0]) / (yDomain[1] - yDomain[0])) * ih;
  const line = useMemo(() => (fit ? ols(xs, ys) : null), [xs, ys, fit]);
  const tx = Array.from({ length: ticks + 1 }, (_, i) => xDomain[0] + ((xDomain[1] - xDomain[0]) * i) / ticks);
  const ty = Array.from({ length: ticks + 1 }, (_, i) => yDomain[0] + ((yDomain[1] - yDomain[0]) * i) / ticks);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className={className ?? "block h-auto w-full"}>
      {tx.map((v, i) => (
        <g key={`x${i}`}>
          <line x1={sx(v)} x2={sx(v)} y1={pad.t} y2={pad.t + ih} stroke="#34434E" strokeWidth="1" opacity="0.5" />
          <text x={sx(v)} y={height - 20} textAnchor="middle" fill="#9BAAB5" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            {tickFmt(v)}
          </text>
        </g>
      ))}
      {ty.map((v, i) => (
        <g key={`y${i}`}>
          <line x1={pad.l} x2={pad.l + iw} y1={sy(v)} y2={sy(v)} stroke="#34434E" strokeWidth="1" opacity="0.5" />
          <text x={pad.l - 7} y={sy(v) + 4} textAnchor="end" fill="#9BAAB5" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            {tickFmt(v)}
          </text>
        </g>
      ))}
      <rect x={pad.l} y={pad.t} width={iw} height={ih} fill="none" stroke="#34434E" />
      {line && xs.length > 0 && (
        <line
          x1={sx(xDomain[0])}
          x2={sx(xDomain[1])}
          y1={sy(Math.max(yDomain[0], Math.min(yDomain[1], line.a + line.b * xDomain[0])))}
          y2={sy(Math.max(yDomain[0], Math.min(yDomain[1], line.a + line.b * xDomain[1])))}
          stroke="#F1F3F4"
          strokeWidth="1.5"
          strokeDasharray="5 4"
          opacity="0.85"
        />
      )}
      {xs.map((x, i) => (
        <circle
          key={i}
          className="pt"
          cx={0}
          cy={0}
          r={r}
          fill={color}
          fillOpacity={dim ? 0.35 : 0.62}
          stroke={color}
          strokeWidth="0.6"
          style={{ transform: `translate(${sx(Math.max(xDomain[0], Math.min(xDomain[1], x)))}px, ${sy(Math.max(yDomain[0], Math.min(yDomain[1], ys[i])))}px)` }}
        />
      ))}
      <text x={pad.l + iw / 2} y={height - 4} textAnchor="middle" fill="#F1F3F4" fontSize="12" fontFamily="IBM Plex Mono, monospace">
        {xLabel}
      </text>
      <text transform={`translate(12 ${pad.t + ih / 2}) rotate(-90)`} textAnchor="middle" fill="#F1F3F4" fontSize="12" fontFamily="IBM Plex Mono, monospace">
        {yLabel}
      </text>
    </svg>
  );
}
