import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

/** Масштабирует сцену 1920×1080 под любое окно (letterbox, 16:9). */
export function useStageScale() {
  const [s, setS] = useState(1);
  useEffect(() => {
    const f = () => setS(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return s;
}

/**
 * Таймлайн слайда: возвращает, сколько шагов уже наступило.
 * times — моменты (мс) от начала. Пересчитывается при runKey (повтор).
 * При prefers-reduced-motion сразу показывает финальное состояние.
 */
export function useSteps(times: number[], runKey: number) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(reduced ? times.length : 0);
  useEffect(() => {
    if (reduced) {
      setN(times.length);
      return;
    }
    setN(0);
    const ids = times.map((t, i) => window.setTimeout(() => setN(i + 1), t));
    return () => ids.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey, reduced]);
  return n;
}

/** Плавно меняющееся число */
export function useCount(target: number, duration = 0.9, enabled = true) {
  const [v, setV] = useState(enabled ? 0 : target);
  const prev = useRef(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!enabled) {
      setV(0);
      prev.current = 0;
      return;
    }
    if (reduced) {
      setV(target);
      prev.current = target;
      return;
    }
    const c = animate(prev.current, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (x) => {
        prev.current = x;
        setV(x);
      },
    });
    return () => c.stop();
  }, [target, enabled, duration, reduced]);
  return v;
}

export function Num({
  value,
  decimals = 0,
  enabled = true,
  suffix = "",
  duration,
}: {
  value: number;
  decimals?: number;
  enabled?: boolean;
  suffix?: string;
  duration?: number;
}) {
  const v = useCount(value, duration, enabled);
  return <>{v.toFixed(decimals).replace(".", ",").replace("-", "−")}{suffix}</>;
}
