import type { CSSProperties, ReactNode } from "react";
import { motion } from "framer-motion";

export const C = {
  bg: "#171A1D",
  bg2: "#202428",
  surface: "#252B30",
  text: "#F1EEE8",
  text2: "#B5B2AC",
  line: "#41474A",
  real: "#A8C6B0",
  noise: "#E59B85",
  method: "#B6A9D6",
  stat: "#E8D4A8",
};

export const ease = [0.22, 1, 0.36, 1] as const;

export function Seg<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { v: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <span className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          aria-pressed={o.v === value}
          onClick={(e) => {
            onChange(o.v);
            (e.currentTarget as HTMLButtonElement).blur();
          }}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}

export function Kicker({ children, color, style }: { children: ReactNode; color?: string; style?: CSSProperties }) {
  return (
    <div className="kicker" style={{ color, ...style }}>
      {children}
    </div>
  );
}

export function Glow({ x, y, size = 700, color = C.real, opacity = 0.14 }: { x: number; y: number; size?: number; color?: string; opacity?: number }) {
  return <div className="glow" style={{ left: x - size / 2, top: y - size / 2, width: size, height: size, background: color, opacity }} />;
}

/** Появление блока: fade + сдвиг; show управляет запуском по таймлайну */
export function Reveal({
  show = true,
  children,
  delay = 0,
  y = 16,
  x = 0,
  duration = 0.6,
  style,
  className,
}: {
  show?: boolean;
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  duration?: number;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={false}
      animate={show ? { opacity: 1, y: 0, x: 0 } : { opacity: 0, y, x }}
      transition={{ duration, delay: show ? delay : 0, ease }}
    >
      {children}
    </motion.div>
  );
}

export function Tag({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span
      className="mono"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        fontSize: 16,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color,
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: 8, background: color, display: "inline-block" }} />
      {children}
    </span>
  );
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
      {items.map((i) => (
        <Tag key={i.label} color={i.color}>
          <span style={{ color: C.text2, textTransform: "none", letterSpacing: 0, fontFamily: "var(--font-body)", fontSize: 18 }}>
            {i.label}
          </span>
        </Tag>
      ))}
    </div>
  );
}
