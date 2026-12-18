import { motion } from "framer-motion";
import { boxStats, jitter } from "../lib/stats";
import { C, ease } from "./ui";

export function niceTicks(min: number, max: number, n = 4) {
  const span = max - min || 1;
  const raw = span / n;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const start = Math.ceil(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { ticks: out, step };
}

export const fmtTick = (v: number, step: number) => {
  const d = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step)));
  return v.toFixed(d).replace(".", ",").replace("-", "−");
};

/** box plot + точки повторов (strip). Дорогие анимации — только у коробки, точки двигаются через CSS. */
export function BoxDots({
  cx,
  bw = 18,
  vals,
  y,
  color,
  hi,
  dim = 1,
  delay = 0,
  r = 2.5,
  spread,
  hiColor = C.stat,
  instant = false,
}: {
  cx: number;
  bw?: number;
  vals: number[];
  y: (v: number) => number;
  color: string;
  hi?: (i: number) => boolean;
  dim?: number;
  delay?: number;
  r?: number;
  spread?: number;
  hiColor?: string;
  instant?: boolean;
}) {
  const b = boxStats(vals);
  const top = Math.min(y(b.q1), y(b.q3));
  const h = Math.max(1.5, Math.abs(y(b.q1) - y(b.q3)));
  const sp = spread ?? bw * 0.5;
  const tr = "cy 0.9s cubic-bezier(.22,1,.36,1), opacity .5s, r .4s";
  return (
    <motion.g initial={instant?false:{ opacity: 0 }} animate={{ opacity: dim }} transition={{ duration: 0.6, delay }}>
      <motion.line
        x1={cx}
        x2={cx}
        stroke={color}
        strokeOpacity={0.55}
        strokeWidth={1.5}
        initial={false}
        animate={{ y1: y(b.lo), y2: y(b.hi) }}
        transition={{ duration: 0.9, ease }}
      />
      <motion.rect
        x={cx - bw / 2}
        width={bw}
        fill={color}
        fillOpacity={0.14}
        stroke={color}
        strokeWidth={1.5}
        rx={2}
        initial={instant?false:{ y: y(b.med), height: 0 }}
        animate={{ y: top, height: h }}
        transition={{ duration: 0.9, delay, ease }}
      />
      <motion.line
        x1={cx - bw / 2 - 3}
        x2={cx + bw / 2 + 3}
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        initial={false}
        animate={{ y1: y(b.med), y2: y(b.med) }}
        transition={{ duration: 0.9, ease }}
      />
      {vals.map((v, i) => {
        const on = hi?.(i);
        const yy = y(v);
        const xx = cx + jitter(i + Math.round(cx), sp);
        return (
          <circle
            key={i}
            cx={xx}
            cy={yy}
            r={on ? r + 2.2 : r}
            fill={on ? hiColor : color}
            fillOpacity={on ? 1 : 0.5}
            stroke={on ? C.bg : "none"}
            strokeWidth={1.5}
            style={{ cy: `${yy}px`, transition: tr, animation: `dotin .5s ${delay + 0.3 + (i % 30) * 0.012}s both` } as React.CSSProperties}
          />
        );
      })}
    </motion.g>
  );
}

export function YAxis({
  x,
  y,
  ticks,
  step,
  x2,
  label,
  fs = 16,
}: {
  x: number;
  y: (v: number) => number;
  ticks: number[];
  step: number;
  x2: number;
  label?: string;
  fs?: number;
}) {
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x} x2={x2} y1={y(t)} y2={y(t)} stroke={C.line} strokeOpacity={0.55} strokeDasharray="2 5" />
          <text x={x - 8} y={y(t) + 5} textAnchor="end" fontSize={fs} fill={C.text2}>
            {fmtTick(t, step)}
          </text>
        </g>
      ))}
      {label && (
        <text x={x - 8} y={y(ticks[ticks.length - 1]) - 14} textAnchor="start" fontSize={fs} fill={C.text2} transform={`translate(${-x + 6},0)`}>
          {label}
        </text>
      )}
    </g>
  );
}
