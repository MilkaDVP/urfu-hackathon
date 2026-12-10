// Демонстрационный симулятор: СИНТЕТИЧЕСКИЕ данные, генерируются в браузере.
// Результаты симулятора никогда не являются результатами основного эксперимента.
import { runForest } from "./forest";
import { gaussian, makeRng, pearson } from "./rng";

export type SimMethod = "MDI" | "PI" | "MDI_OOB";
export type PiMode = "individual" | "joint";
export type FeatureKind = "orig" | "copy" | "noise" | "group";

export interface SimFeature {
  key: string;
  label: string;
  kind: FeatureKind;
  mdi: number;
  pi: number;
  oob: number;
}

export interface SimResult {
  seed: number;
  K: number;
  rho: number;
  obsRho: number | null;
  features: SimFeature[];
  piJoint: number | null;
  hr: number[];
  copy: number[];
  noise: number[];
  uniqueNoise: number;
}

export const SIM_N = 300;
export const SIM_TREES = 60;
const MAX_DEPTH = 14;

// bin — порог для бинаризации (бинарные признаки имеют низкую кардинальность, как sex, exang, fbs в клинических данных)
const ORIG: { key: string; w: number; bin?: number }[] = [
  { key: "hr_max", w: -1.2 },
  { key: "age", w: 0.8 },
  { key: "exang", w: 0.9, bin: 0.3 },
  { key: "st_depr", w: 0.4 },
  { key: "sex", w: 0.45, bin: 0 },
  { key: "chol", w: 0.12 },
  { key: "fbs", w: 0.1, bin: 1.0 },
];

interface Base {
  cols: number[][]; // оригинальные признаки
  e: number[]; // шум копии
  u: number[]; // равномерная основа для шума кардинальности
  y: Uint8Array;
}

const baseCache = new Map<number, Base>();
function getBase(seed: number): Base {
  const hit = baseCache.get(seed);
  if (hit) return hit;
  const rng = makeRng(seed * 7919 + 13);
  const latent = ORIG.map(() => Array.from({ length: SIM_N }, () => gaussian(rng)));
  const cols = latent.map((col, j) => {
    const th = ORIG[j].bin;
    return th === undefined ? col : col.map((v) => (v > th ? 1 : 0));
  });
  const e = Array.from({ length: SIM_N }, () => gaussian(rng));
  const u = Array.from({ length: SIM_N }, () => rng());
  const y = new Uint8Array(SIM_N);
  for (let i = 0; i < SIM_N; i++) {
    let z = -0.1;
    ORIG.forEach((o, j) => (z += o.w * cols[j][i]));
    y[i] = rng() < 1 / (1 + Math.exp(-z)) ? 1 : 0;
  }
  const b = { cols, e, u, y };
  baseCache.set(seed, b);
  return b;
}

const cache = new Map<string, SimResult>();

/**
 * Один «эксперимент» симулятора.
 * Оригинальные признаки и метка y зависят ТОЛЬКО от seed — не от K и ρ.
 */
export type ArtMode = "none" | "noise" | "both";

export function simulate(seed: number, K: number, rho: number, art: ArtMode = "both"): SimResult {
  const ck = `${seed}|${K}|${rho.toFixed(3)}|${art}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const base = getBase(seed);
  const hr = base.cols[0];
  const s = Math.sqrt(1 - rho * rho);
  const copy = hr.map((v, i) => rho * v + s * base.e[i]);
  const noise = base.u.map((v) => Math.min(K - 1, Math.floor(v * K)));

  const X = [...base.cols];
  const meta: SimFeature[] = ORIG.map((o) => ({
    key: o.key,
    label: o.key,
    kind: "orig" as const,
    mdi: 0,
    pi: 0,
    oob: 0,
  }));
  if (art === "both") {
    X.push(copy);
    meta.push({ key: "hr_copy", label: "hr_copy", kind: "copy", mdi: 0, pi: 0, oob: 0 });
  }
  if (art !== "none") {
    X.push(noise);
    meta.push({ key: "noise", label: `noise (K=${K})`, kind: "noise", mdi: 0, pi: 0, oob: 0 });
  }
  const rng = makeRng(seed * 104729 + 7);
  const res = runForest(X, base.y, rng, {
    trees: SIM_TREES,
    maxDepth: MAX_DEPTH,
    jointPair: art === "both" ? [0, ORIG.length] : null,
  });
  meta.forEach((m, i) => {
    m.mdi = res.mdi[i];
    m.pi = res.pi[i];
    m.oob = res.oob[i];
  });
  const out: SimResult = {
    seed,
    K,
    rho,
    obsRho: art === "both" ? pearson(hr, copy) : null,
    features: meta,
    piJoint: res.piJoint,
    hr,
    copy: art === "both" ? copy : [],
    noise: art !== "none" ? noise : [],
    uniqueNoise: art !== "none" ? new Set(noise).size : 0,
  };
  if (cache.size > 400) cache.clear();
  cache.set(ck, out);
  return out;
}

export interface RankRow {
  key: string;
  label: string;
  kind: FeatureKind;
  value: number;
  rank: number;
}

export function methodValue(f: SimFeature, m: SimMethod): number {
  return m === "MDI" ? f.mdi : m === "PI" ? f.pi : f.oob;
}

/** Список признаков, отсортированный по оценке важности, с рангами. */
export function rank(res: SimResult, method: SimMethod, piMode: PiMode = "individual"): RankRow[] {
  let rows: Omit<RankRow, "rank">[] = res.features.map((f) => ({
    key: f.key,
    label: f.label,
    kind: f.kind,
    value: methodValue(f, method),
  }));
  if (method === "PI" && piMode === "joint" && res.piJoint !== null) {
    rows = rows.filter((r) => r.key !== "hr_max" && r.key !== "hr_copy");
    rows.push({ key: "group", label: "hr_max + hr_copy (группа)", kind: "group", value: res.piJoint });
  }
  rows.sort((a, b) => b.value - a.value);
  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

export const SIM_FEATURE_KEYS = ["hr_max", "age", "st_depr", "chol", "bp_rest", "hr_copy", "noise"];

export const KIND_LABEL: Record<FeatureKind, string> = {
  orig: "ORIG",
  copy: "COPY",
  noise: "NOISE",
  group: "GROUP",
};

/** Пара (hr_max, hr_copy) без обучения леса — быстро, для интерактивного слайдера ρ. */
export function getPair(seed: number, rho: number): { hr: number[]; copy: number[]; perm: number[]; perm2: number[] } {
  const base = getBase(seed);
  const hr = base.cols[0];
  const s = Math.sqrt(1 - rho * rho);
  const copy = hr.map((v, i) => rho * v + s * base.e[i]);
  const r = makeRng(seed * 31 + 5);
  const mk = () => {
    const a = Array.from({ length: hr.length }, (_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return { hr, copy, perm: mk(), perm2: mk() };
}
