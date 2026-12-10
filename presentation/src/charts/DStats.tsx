import type { DSummary } from "../data/real/facts";
import { fmtRu } from "../components/ui";
import { cn } from "../utils/cn";

const MONO = "IBM Plex Mono, monospace";

/**
 * Статистика парного контраста D по 30 повторам.
 * Если известны только итоги (Q1, медиана, Q3) — рисуем «ящик» без усов (min/max не приведены) и квадраты-счётчики.
 * Если загружены значения по повторам — добавляется dot plot.
 */
export function DBox({ s, values, label, compact = false }: { s: DSummary; values?: number[]; label: string; compact?: boolean }) {
  const lo = Math.floor(Math.min(s.q1, -1, ...(values ?? [])) - 1);
  const hi = Math.ceil(Math.max(s.q3, 1, ...(values ?? [])) + 1);
  const W = 560;
  const H = values?.length ? (compact ? 110 : 150) : compact ? 74 : 96;
  const pad = { l: 16, r: 16 };
  const x = (v: number) => pad.l + ((v - lo) / (hi - lo)) * (W - pad.l - pad.r);
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t++) ticks.push(t);
  const boxY = compact ? 16 : 24;
  const boxH = compact ? 24 : 30;
  const degenerate = s.q1 === s.q3;

  // dot plot: складываем одинаковые значения в столбик
  const dots: { v: number; k: number }[] = [];
  if (values) {
    const seen = new Map<number, number>();
    [...values].sort((a, b) => a - b).forEach((v) => {
      const key = Math.round(v * 1e4);
      const k = seen.get(key) ?? 0;
      seen.set(key, k + 1);
      dots.push({ v, k });
    });
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: Q1 ${fmtRu(s.q1, 3)}, медиана ${fmtRu(s.median, 3)}, Q3 ${fmtRu(s.q3, 3)}`} className="block h-auto w-full">
      <rect x={x(-1)} y={8} width={x(1) - x(-1)} height={H - 34} fill="#F08B68" opacity="0.07" />
      <line x1={x(-1)} x2={x(-1)} y1={8} y2={H - 26} stroke="#F08B68" strokeDasharray="4 4" opacity="0.7" />
      <line x1={x(1)} x2={x(1)} y1={8} y2={H - 26} stroke="#F08B68" strokeDasharray="4 4" opacity="0.7" />
      <line x1={x(0)} x2={x(0)} y1={8} y2={H - 26} stroke="#9BAAB5" opacity="0.8" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={H - 26} y2={H - 21} stroke="#9BAAB5" />
          <text x={x(t)} y={H - 7} textAnchor="middle" fill="#9BAAB5" fontSize="11" fontFamily={MONO}>
            {t.toString().replace("-", "−")}
          </text>
        </g>
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={H - 26} y2={H - 26} stroke="#9BAAB5" />
      {/* Q1–Q3 */}
      <rect x={x(s.q1)} y={boxY} width={Math.max(2, x(s.q3) - x(s.q1))} height={boxH} fill="#55D6C2" fillOpacity="0.2" stroke="#55D6C2" strokeWidth="1.8" />
      <line x1={x(s.median)} x2={x(s.median)} y1={boxY - 5} y2={boxY + boxH + 5} stroke="#F1F3F4" strokeWidth="3" />
      {degenerate && (
        <text x={x(s.median) + 8} y={boxY + boxH / 2 + 4} fill="#F1F3F4" fontSize="11" fontFamily={MONO}>
          Q1 = медиана = Q3 = {fmtRu(s.median, 0)}
        </text>
      )}
      {dots.map((d, i) => (
        <circle key={i} cx={x(d.v)} cy={H - 36 - d.k * 9} r={3.6} fill="#A99BEF" stroke="#101923" strokeWidth="1" />
      ))}
      <text x={x(-1) + 4} y={H - 30} fill="#F08B68" fontSize="10.5" fontFamily={MONO} dy="-0.3em" opacity={values?.length ? 0 : 1}>
        ±1
      </text>
    </svg>
  );
}

export function DSquares({ s, values, dense = false }: { s: DSummary; values?: number[]; dense?: boolean }) {
  const cells: { kind: "pos" | "neg" | "zero"; rep?: number }[] = values?.length
    ? values.map((v, i) => ({ kind: v > 0 ? "pos" : v < 0 ? "neg" : "zero", rep: i + 1 }))
    : [...Array(s.neg).fill("neg"), ...Array(s.zero).fill("zero"), ...Array(s.pos).fill("pos")].map((k) => ({ kind: k }));
  return (
    <div>
      <ul className={cn("grid gap-1.5", dense ? "grid-cols-15 !gap-[3px]" : "grid-cols-10")} aria-label={`Повторы: ${s.pos} положительных, ${s.neg} отрицательных, ${s.zero} нулевых`}>
        {cells.map((c, i) => (
          <li
            key={i}
            title={c.kind === "pos" ? "D > 0" : c.kind === "neg" ? "D < 0" : "D = 0"}
            className={cn(
              "mono grid aspect-square place-items-center font-medium",
              dense ? "text-[10.5px]" : "text-sm",
              c.kind === "pos" && "bg-teal text-ink",
              c.kind === "neg" && "bg-coral text-ink",
              c.kind === "zero" && "border-2 border-mute text-mute",
            )}
          >
            {c.kind === "pos" ? "+" : c.kind === "neg" ? "−" : "0"}
          </li>
        ))}
      </ul>
      <div className={cn("mono grid grid-cols-3 gap-2", dense ? "mt-1.5 text-[11.5px]" : "mt-3 text-[13px]")}>
        <p>
          <span className="inline-block h-3 w-3 bg-teal align-[-1px]" /> <span className="text-mute">D&gt;0 </span>
          <span className="text-lg">{s.pos}</span>
        </p>
        <p>
          <span className="inline-block h-3 w-3 bg-coral align-[-1px]" /> <span className="text-mute">D&lt;0 </span>
          <span className="text-lg">{s.neg}</span>
        </p>
        <p>
          <span className="inline-block h-3 w-3 border-2 border-mute align-[-1px]" /> <span className="text-mute">D=0 </span>
          <span className="text-lg">{s.zero}</span>
        </p>
      </div>
      {!dense && <p className="mt-2 text-[12.5px] leading-snug text-mute">{values?.length ? "Порядок — по номерам повторов." : "Порядок квадратов не соответствует номерам повторов: в материалах приведены только итоговые количества."}</p>}
    </div>
  );
}
