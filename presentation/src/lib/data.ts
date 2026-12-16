import clevelandRaw from "../data/cleveland.json";
import fourRaw from "../data/fourCenters.json";

export type Outcome = 0 | 1; // 0 = реальный диагноз UCI, 1 = моделируемая метка
export type KIdx = 0 | 1 | 2; // K = 2, 8, 64
export type RIdx = 0 | 1 | 2; // ρ = 0, 0.5, 0.9
export type MIdx = 0 | 1 | 2; // MDI, PI, MDI-OOB

interface Cleveland {
  features: string[];
  outcomes: string[];
  K: number[];
  rho: number[];
  methods: string[];
  repeats: number;
  scores: number[][][][][][]; // [o][rep][k][r][m][feature]
  ranks: number[][][][][][];
  piPair: number[][][][]; // [o][rep][k][r]
  auc: number[][][][];
  rhoTest: number[][][][];
  D: number[][];
  baselineAuc: Record<string, number>;
  nullAuc: Record<string, number>;
  thalach: number[];
  labels: number[];
  firstRow: Record<string, number | null>;
}
export const cl = clevelandRaw as unknown as Cleveland;

export interface Four {
  K: string[];
  rho: number[];
  methods: string[];
  seeds: number[];
  noiseShareMDI: Record<string, number[]>;
  noiseRank: Record<string, Record<string, number>>;
  noiseScoreMean: Record<string, Record<string, number>>;
  signalRank: Record<string, Record<string, number[]>>;
  pi: Record<string, { signal: number; proxy: number; group: number }>;
  clinicalAuc: number[];
  n: number;
  trees: number;
}
export const four = fourRaw as unknown as Four;

export const FEATURES = cl.features;
export const F = Object.fromEntries(FEATURES.map((f, i) => [f, i])) as Record<string, number>;
export const KS = cl.K;
export const RHOS = cl.rho;
export const METHODS = cl.methods; // MDI, PI, MDI-OOB
export const METHOD_LABEL = ["MDI", "PI", "MDI-OOB"];
export const REPEATS = cl.repeats;

export const fmtRho = (r: number) => String(r).replace(".", ",");
export const fmt = (v: number, d = 1) => v.toFixed(d).replace(".", ",").replace("-", "−");
export const pct = (v: number, d = 2) => fmt(v * 100, d) + "%";

/** значения признака f по всем 30 повторам для условия (o,k,r,m) */
export function series(o: Outcome, k: KIdx, r: RIdx, m: MIdx, f: number, what: "score" | "rank") {
  const src = what === "score" ? cl.scores : cl.ranks;
  return Array.from({ length: REPEATS }, (_, rep) => src[o][rep][k][r][m][f]);
}
export const pairSeries = (o: Outcome, k: KIdx, r: RIdx) =>
  Array.from({ length: REPEATS }, (_, rep) => cl.piPair[o][rep][k][r]);
export const rhoTestSeries = (o: Outcome, k: KIdx, r: RIdx) =>
  Array.from({ length: REPEATS }, (_, rep) => cl.rhoTest[o][rep][k][r]);

/** значения по всем уровням ρ (для долей шума по K) */
export function pooledOverRho(o: Outcome, k: KIdx, m: MIdx, f: number, what: "score" | "rank") {
  return ([0, 1, 2] as RIdx[]).flatMap((r) => series(o, k, r, m, f, what));
}
