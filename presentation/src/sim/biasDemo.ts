// Наглядный расчёт механизма «кардинальность → больше порогов → лучшее СЛУЧАЙНОЕ разбиение».
// Синтетика: n наблюдений, независимый шум с K значениями, случайная бинарная метка.
import { makeRng } from "./rng";

export function bestSplitGain(K: number, n = 300, trials = 400, seed = 11): number {
  const rng = makeRng(seed + K);
  let total = 0;
  for (let t = 0; t < trials; t++) {
    const cnt = new Array(K).fill(0);
    const pos = new Array(K).fill(0);
    let P = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.min(K - 1, Math.floor(rng() * K));
      const y = rng() < 0.5 ? 1 : 0;
      cnt[v]++;
      pos[v] += y;
      P += y;
    }
    const g = (p: number, m: number) => (m === 0 ? 0 : 2 * (p / m) * (1 - p / m));
    const parent = g(P, n);
    let best = 0;
    let lc = 0;
    let lp = 0;
    for (let k = 0; k < K - 1; k++) {
      lc += cnt[k];
      lp += pos[k];
      if (lc === 0 || lc === n) continue;
      const gain = parent - (lc / n) * g(lp, lc) - ((n - lc) / n) * g(P - lp, n - lc);
      if (gain > best) best = gain;
    }
    total += best;
  }
  return total / trials;
}
