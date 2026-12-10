// Движок презентации: размеры сцены, автоматические таймлайны, каркас слайда.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../utils/cn";
import { replaySlide } from "../store/nav";
import { useUi } from "../store/store";

interface Stage {
  w: number;
  h: number;
  compact: boolean; // высота < 830 (например, 1366×768)
  tiny: boolean; // высота < 700
}
const StageCtx = createContext<Stage>({ w: 1920, h: 1080, compact: false, tiny: false });
export const useStage = () => useContext(StageCtx);

export function StageProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<Stage>(() => measure());
  useEffect(() => {
    const on = () => setSt(measure());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return <StageCtx.Provider value={st}>{children}</StageCtx.Provider>;
}
function measure(): Stage {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return { w, h, compact: h < 830, tiny: h < 700 };
}

/**
 * Автосценарий слайда. durations — паузы между фазами (мс).
 * Фаза 0 видна сразу; всего фаз = durations.length + 1.
 * - active=false → таймеры не идут (слайд скрыт);
 * - animations=false → сразу финальное состояние;
 * - cancel() → пользователь взял управление, сценарий останавливается;
 * - replayToken → перезапуск сценария («Повторить анимацию»).
 */
export function useAuto(durations: number[], active: boolean) {
  const animations = useUi((s) => s.animations);
  const replayToken = useUi((s) => s.replayToken);
  const final = durations.length;
  const [phase, setPhase] = useState(animations ? 0 : final);
  const [userTookOver, setUserTookOver] = useState(false);
  const tokenRef = useRef(replayToken);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    // «Повторить анимацию» — перезапуск только активного слайда
    if (tokenRef.current !== replayToken) {
      tokenRef.current = replayToken;
      if (active) {
        timers.current.forEach((t) => window.clearTimeout(t));
        timers.current = [];
        setUserTookOver(false);
        if (!animations) {
          setPhase(final);
          return;
        }
        setPhase(0);
        schedule();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayToken, active]);

  useEffect(() => {
    if (!active || userTookOver) return;
    if (!animations) {
      setPhase(final);
      return;
    }
    setPhase(0);
    schedule();
    return () => timers.current.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, animations]);

  function schedule() {
    let acc = 0;
    durations.forEach((d, i) => {
      acc += d;
      timers.current.push(
        window.setTimeout(() => setPhase(i + 1), acc),
      );
    });
  }

  const cancel = () => setUserTookOver(true);
  return { phase, final, done: phase >= final, cancel, replay: replaySlide };
}

/** Появление по фазе: до фазы k элемент отсутствует, затем — плавное появление. */
export function Step({ at, phase, children, className, as: Tag = "div" }: { at: number; phase: number; children: ReactNode; className?: string; as?: "div" | "span" | "li" | "p" }) {
  if (phase < at) return <Tag className="invisible" aria-hidden>{null}</Tag>;
  return (
    <Tag className={cn("anim-fade-up", className)}>
      {children}
    </Tag>
  );
}

/** Каркас слайда: кикер, заголовок, контент на весь остаток высоты. */
export function SlideFrame({
  code,
  en,
  title,
  children,
  right,
  hint,
  wide,
}: {
  code: string;
  en: string;
  title?: ReactNode;
  children: ReactNode;
  right?: ReactNode;
  hint?: ReactNode;
  wide?: boolean;
}) {
  const st = useStage();
  return (
    <div className={cn("flex h-full min-h-0 flex-col", wide ? "px-[2.2vw]" : "px-[3.4vw]", st.compact ? "pb-1 pt-3" : "pb-2 pt-4")}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <p className="label flex items-baseline gap-3">
          <span className="mono text-teal text-sm">{code}</span>
          <span aria-hidden>/</span>
          <span>{en}</span>
        </p>
        {right}
      </div>
      {title && (
        <h2
          className={cn("font-display font-bold uppercase leading-[1.06] tracking-[-0.015em] text-balance", st.compact ? "mb-2.5 text-[clamp(1.2rem,3.1vh,1.9rem)]" : "mb-5 text-[clamp(1.5rem,4.4vh,3rem)]")}
          style={{ wordSpacing: "0.1em" }}
        >
          {title}
        </h2>
      )}
      <div className="min-h-0 flex-1">{children}</div>
      {hint && <div className={st.compact ? "pt-1" : "pt-2"}>{hint}</div>}
    </div>
  );
}

/** Ненавязчивая подсказка после завершения автосценария. */
export function AutoHint({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <p className="anim-fade-in label flex items-center gap-2 !text-teal">
      <span className="anim-blink inline-block h-1.5 w-1.5 rounded-full bg-teal" aria-hidden />
      {children}
    </p>
  );
}
