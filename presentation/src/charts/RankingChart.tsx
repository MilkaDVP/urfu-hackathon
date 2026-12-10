import { cn } from "../utils/cn";
import { KindMark, fmt } from "../components/ui";
import type { FeatureKind } from "../sim/simulator";

export interface RankItem {
  key: string;
  label: string;
  kind: FeatureKind;
  value: number;
  rank: number;
}

interface Props {
  items: RankItem[];
  /** ранги в исходных условиях: key → rank. Если задано, показывается смена места. */
  baseline?: Record<string, number> | null;
  rowH?: number;
  digits?: number;
  ariaLabel: string;
  domain?: [number, number];
  highlight?: boolean;
  /** подсветить строку (например, выбранную пользователем) */
  focusKey?: string | null;
  className?: string;
  compact?: boolean;
}

/**
 * Горизонтальный рейтинг. Строки НЕ пересоздаются при смене порядка:
 * DOM-порядок стабилен (по ключу), а позиция задаётся transform — поэтому CSS-переход плавно переставляет признаки.
 */
export function RankingChart({ items, baseline, rowH = 46, digits = 3, ariaLabel, domain, highlight = true, focusKey, className, compact }: Props) {
  const vals = items.map((i) => i.value);
  const dmin = domain ? domain[0] : Math.min(0, ...vals);
  const dmax = domain ? domain[1] : Math.max(1e-9, ...vals);
  const span = Math.max(1e-12, dmax - dmin);
  const zero = ((0 - dmin) / span) * 100;
  const stable = [...items].sort((a, b) => a.key.localeCompare(b.key));
  const sorted = [...items].sort((a, b) => a.rank - b.rank);

  return (
    <div className={className}>
      <ol className="sr-only-x" aria-label={ariaLabel}>
        {sorted.map((i) => (
          <li key={i.key}>
            {i.rank}. {i.label}, оценка {fmt(i.value, digits)}
            {baseline && baseline[i.key] !== undefined && baseline[i.key] !== i.rank ? `, ранг в исходных условиях ${baseline[i.key]}` : ""}
          </li>
        ))}
      </ol>
      <div className="relative" style={{ height: items.length * rowH }} aria-hidden>
        {stable.map((it) => {
          const base = baseline ? baseline[it.key] : undefined;
          const hasBase = baseline && base !== undefined;
          const delta = hasBase ? base - it.rank : 0;
          const isNew = baseline && base === undefined;
          const changed = highlight && baseline && (isNew || delta !== 0);
          const v = it.value;
          const left = ((Math.min(0, v) - dmin) / span) * 100;
          const width = Math.max(0.6, (Math.abs(v) / span) * 100);
          const art = it.kind === "noise" || it.kind === "copy";
          return (
            <div
              key={it.key}
              className={cn(
                "rank-row anim-fade-in absolute inset-x-0 top-0 flex items-center gap-2 border-b border-line/60 pl-2 sm:gap-3",
                changed ? "bg-surf" : "bg-transparent",
                focusKey === it.key && "outline outline-1 outline-offset-[-1px] outline-violet",
              )}
              style={{ height: rowH, transform: `translateY(${(it.rank - 1) * rowH}px)` }}
            >
              {changed && <span className="absolute inset-y-0 left-0 w-[3px] bg-fg" />}
              <span className="mono w-6 shrink-0 text-right text-sm text-mute">{it.rank}</span>
              <span className={cn("flex min-w-0 shrink-0 items-center gap-2", compact ? "w-[7.2rem] sm:w-[9rem]" : "w-[8.4rem] sm:w-[12.5rem]")} title={it.label}>
                <KindMark kind={it.kind} />
                <span className={cn("truncate text-[14.5px] sm:text-[15.5px]", art ? "text-[#f6c9b8]" : "text-fg")}>{it.label}</span>
              </span>
              <span className="relative h-3 min-w-0 flex-1">
                <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line" />
                {zero > 0.5 && zero < 99.5 && <span className="absolute inset-y-[-4px] w-px bg-mute/60" style={{ left: `${zero}%` }} />}
                <span
                  className={cn(
                    "bar-fill absolute top-0 h-3",
                    it.kind === "orig" && "bg-teal",
                    it.kind === "noise" && "bg-coral",
                    it.kind === "copy" && "hatch border border-coral bg-coral/30",
                    it.kind === "group" && "bg-violet",
                  )}
                  style={{ left: `${left}%`, width: `${width}%` }}
                />
              </span>
              <span className="mono w-[3.9rem] shrink-0 text-right text-[13px] text-fg sm:w-[4.6rem] sm:text-sm">{fmt(v, digits)}</span>
              {baseline && (
                <span
                  className={cn("mono w-[3.4rem] shrink-0 pr-2 text-right text-xs sm:w-[4.4rem]", delta === 0 && !isNew ? "text-mute" : "text-fg")}
                  title={isNew ? "признак отсутствовал в исходных условиях" : delta === 0 ? "место не изменилось" : `было ${base}-е место`}
                >
                  {isNew ? "NEW" : delta === 0 ? "=" : delta > 0 ? `▲${delta}` : `▼${-delta}`}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
