export function quantile(arr: number[], q: number) {
  const a = [...arr].sort((x, y) => x - y);
  const pos = (a.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return a[lo] + (a[hi] - a[lo]) * (pos - lo);
}
export const median = (arr: number[]) => quantile(arr, 0.5);

export function boxStats(arr: number[]) {
  const q1 = quantile(arr, 0.25);
  const q3 = quantile(arr, 0.75);
  const med = quantile(arr, 0.5);
  const iqr = q3 - q1;
  const lo = Math.min(...arr.filter((v) => v >= q1 - 1.5 * iqr));
  const hi = Math.max(...arr.filter((v) => v <= q3 + 1.5 * iqr));
  return { q1, q3, med, lo, hi, min: Math.min(...arr), max: Math.max(...arr) };
}

export const lin = (d0: number, d1: number, r0: number, r1: number) => (v: number) =>
  r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

/** детерминированный «джиттер» для точек повторов, чтобы картинка не прыгала */
export function jitter(i: number, amp: number) {
  const x = Math.sin((i + 1) * 12.9898) * 43758.5453;
  return ((x - Math.floor(x)) - 0.5) * 2 * amp;
}

/** маленький детерминированный генератор (mulberry32) — только для иллюстраций механизма */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function gauss(r: () => number) {
  const u = Math.max(r(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}
