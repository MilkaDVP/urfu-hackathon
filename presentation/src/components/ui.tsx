import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../utils/cn";
import type { FeatureKind } from "../sim/simulator";

/* ——— появление при скролле ——— */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("reveal", shown && "in", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/* ——— каркас главы ——— */
export function SectionFrame({
  id,
  num,
  en,
  title,
  children,
  className,
  eyebrowRight,
}: {
  id: string;
  num: string;
  en: string;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  eyebrowRight?: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={cn("relative border-t hair", className)}>
      <div className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <div className="mb-8 flex items-baseline justify-between gap-4 md:mb-12">
          <p className="label flex items-baseline gap-3">
            <span className="mono text-teal text-sm">{num}</span>
            <span aria-hidden>/</span>
            <span>{en}</span>
          </p>
          {eyebrowRight}
        </div>
        {title && (
          <h2 id={`${id}-h`} className="h-sec mb-10 max-w-[18ch] md:mb-14 md:max-w-[22ch]">
            {title}
          </h2>
        )}
        {children}
      </div>
    </section>
  );
}

/* ——— сегментированный переключатель (radiogroup) ——— */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  size = "md",
  accent = "teal",
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; hint?: string; disabled?: boolean }[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
  accent?: "teal" | "coral" | "violet";
  className?: string;
}) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const enabled = options.filter((o) => !o.disabled);
    const i = enabled.findIndex((o) => o.value === value);
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      e.stopPropagation();
      onChange(enabled[(i + 1) % enabled.length].value);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      onChange(enabled[(i - 1 + enabled.length) % enabled.length].value);
    }
  };
  const accentCls = accent === "teal" ? "bg-teal text-ink" : accent === "coral" ? "bg-coral text-ink" : "bg-violet text-ink";
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className={cn("inline-flex max-w-full flex-wrap border hair", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            disabled={o.disabled}
            title={o.hint}
            onClick={() => onChange(o.value)}
            className={cn(
              "mono min-w-[2.75rem] border-r hair px-3 transition-colors last:border-r-0",
              size === "sm" ? "py-1.5 text-[13px]" : "py-2.5 text-sm",
              on ? accentCls + " font-medium" : "text-fg hover:bg-surf",
              o.disabled && "opacity-40",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ——— раскрывающийся блок ——— */
export function Disclosure({
  title,
  children,
  defaultOpen = false,
  className,
  tag = "?",
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  tag?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={cn("border-y hair", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 py-3.5 text-left hover:text-teal"
      >
        <span className="flex items-center gap-3">
          <span className="mono grid h-6 w-6 place-items-center border hair text-xs text-teal" aria-hidden>
            {tag}
          </span>
          <span className="font-medium">{title}</span>
        </span>
        <span className="mono text-lg text-mute" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      <div id={id} hidden={!open} className="anim-fade-in pb-5 pl-9 text-[15.5px] leading-relaxed text-[#cfd8de]">
        {children}
      </div>
    </div>
  );
}

/* ——— термин с пояснением ——— */
export function Term({ children, def }: { children: ReactNode; def: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline">
      <button
        type="button"
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="border-b border-dotted border-teal text-inherit hover:text-teal"
      >
        {children}
      </button>
      {open && (
        <span
          id={id}
          role="note"
          className="anim-fade-in absolute left-0 top-full z-30 mt-2 block w-[min(20rem,80vw)] border border-teal bg-graph p-3 text-sm font-normal normal-case leading-snug text-fg shadow-lg"
        >
          {def}
        </span>
      )}
    </span>
  );
}

/* ——— метки режима данных ——— */
export function DemoBadge({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div
      role="note"
      className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border border-dashed border-coral bg-coral/[0.07] px-3 py-2", className)}
    >
      <span className="mono flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.12em] text-coral">
        <span className="inline-block h-2 w-2 rotate-45 bg-coral" aria-hidden />
        Demonstration data
      </span>
      {!compact && <span className="text-[13.5px] leading-snug text-[#f4cdbf]">Синтетические данные. Не являются результатами основного эксперимента.</span>}
    </div>
  );
}

export function RealBadge({ className, children, compact }: { className?: string; children?: ReactNode; compact?: boolean }) {
  return (
    <div role="note" className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border border-teal/70 bg-teal/[0.06] px-3 py-2", className)}>
      <span className="mono flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.12em] text-teal">
        <span className="inline-block h-2 w-2 rounded-full bg-teal" aria-hidden />
        Real experiment
      </span>
      {!compact && <span className="text-[13.5px] leading-snug text-[#c6efe8]">{children ?? "Только значения из сохранённых файлов исследования."}</span>}
    </div>
  );
}

export function EmptyData({
  title = "Нет данных в предоставленных материалах",
  children,
  action,
  className,
  compact,
}: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div role="status" className={cn("border border-dashed border-line bg-graph/60 p-5", compact ? "" : "md:p-7", className)}>
      <p className="label mb-2 flex items-center gap-2 text-mute">
        <span className="mono text-fg" aria-hidden>
          ∅
        </span>
        {title}
      </p>
      {children && <div className="max-w-[60ch] text-[15px] leading-relaxed text-[#c3ced6]">{children}</div>}
      {action && <div className="mt-4 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  variant = "solid",
  className,
  href,
  disabled,
  ariaLabel,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "solid" | "line" | "ghost" | "coral";
  className?: string;
  href?: string;
  disabled?: boolean;
  ariaLabel?: string;
  type?: "button" | "submit";
}) {
  const cls = cn(
    "mono inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium tracking-wide transition-colors",
    variant === "solid" && "bg-teal text-ink hover:bg-[#7ae6d5]",
    variant === "coral" && "bg-coral text-ink hover:bg-[#f5a182]",
    variant === "line" && "border border-teal text-teal hover:bg-teal/10",
    variant === "ghost" && "border hair text-fg hover:border-fg",
    disabled && "pointer-events-none opacity-40",
    className,
  );
  if (href)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} aria-label={ariaLabel}>
        {children}
      </a>
    );
  return (
    <button type={type} onClick={onClick} className={cls} disabled={disabled} aria-label={ariaLabel}>
      {children}
    </button>
  );
}

export function KindMark({ kind, size = 12 }: { kind: FeatureKind; size?: number }) {
  const s = size;
  return (
    <svg width={s} height={s} viewBox="0 0 12 12" aria-hidden className="shrink-0">
      {kind === "orig" && <circle cx="6" cy="6" r="5" fill="#55D6C2" />}
      {kind === "copy" && <rect x="1.5" y="1.5" width="9" height="9" fill="#F08B68" />}
      {kind === "noise" && <path d="M6 0.5 11.5 6 6 11.5 0.5 6z" fill="#F08B68" />}
      {kind === "group" && <rect x="0.5" y="3" width="11" height="6" fill="#A99BEF" />}
    </svg>
  );
}

export function Legend({ items }: { items: { kind: FeatureKind; label: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-mute">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <KindMark kind={i.kind} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export function BigStat({ value, label, note, accent }: { value: ReactNode; label: string; note?: string; accent?: "teal" | "coral" | "violet" }) {
  return (
    <div className="border-t hair pt-4">
      <p className={cn("mono text-4xl font-medium leading-none tracking-tight md:text-5xl", accent === "coral" ? "text-coral" : accent === "violet" ? "text-violet" : "text-fg")}>{value}</p>
      <p className="label mt-3 text-fg">{label}</p>
      {note && <p className="mt-1 text-[13.5px] text-mute">{note}</p>}
    </div>
  );
}

export function fmt(v: number, d = 3): string {
  if (!Number.isFinite(v)) return "—";
  return v.toFixed(d).replace("-", "−");
}
export function fmtRu(v: number, d = 2): string {
  return fmt(v, d).replace(".", ",");
}

/** Число с запятой, без хвостовых нулей: −0,666667; −2,25; 0 */
export function fmtTrim(v: number, d = 6): string {
  if (!Number.isFinite(v)) return "—";
  let t = v.toFixed(d);
  if (t.includes(".")) t = t.replace(/0+$/, "").replace(/\.$/, "");
  if (t === "-0") t = "0";
  return t.replace("-", "−").replace(".", ",");
}
