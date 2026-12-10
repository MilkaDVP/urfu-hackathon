import { useEffect, useState } from "react";
import { simulate, type ArtMode, type SimResult } from "../sim/simulator";

/**
 * Расчёт демонстрационной модели с небольшой задержкой: при быстром движении ползунка
 * не пересчитываем лес на каждом шаге. Пока идёт расчёт, остаётся предыдущий результат —
 * поэтому анимации не «мигают».
 */
export function useSim(seed: number, K: number, rho: number, art: ArtMode = "both", delay = 60): { res: SimResult | null; busy: boolean } {
  const [res, setRes] = useState<SimResult | null>(null);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    setBusy(true);
    const t = window.setTimeout(() => {
      setRes(simulate(seed, K, rho, art));
      setBusy(false);
    }, delay);
    return () => window.clearTimeout(t);
  }, [seed, K, rho, art, delay]);
  return { res, busy };
}

export const METHOD_LABEL = { MDI: "MDI", PI: "Permutation Importance", MDI_OOB: "MDI-OOB" } as const;
export const METHOD_SHORT = { MDI: "MDI", PI: "PI", MDI_OOB: "MDI-OOB" } as const;
