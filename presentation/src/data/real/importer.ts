// Единый слой загрузки и нормализации таблиц РЕАЛЬНЫХ результатов команды.
// Актуальные CSV из notebooks/heart-disease/results/ встроены в ./embedded.ts и подключаются
// автоматически при старте (installEmbeddedData). Ручной импорт пользователя через ImportControl
// дополняет или перезаписывает эти данные, но не требуется для отображения актуальных результатов.
import { useSyncExternalStore } from "react";
import { quantile } from "../../sim/rng";
import { EMBEDDED_SOURCES } from "./embedded";

export type Experiment = "cleveland" | "validation";
export type RMethod = "MDI" | "PI" | "MDI_OOB" | "PI_JOINT";

export interface ImpRow {
  experiment: Experiment;
  target: "diagnosis" | "simulated";
  repeat: number;
  K: string; // "2", "8", "64", "16", "continuous"
  rho: number;
  method: RMethod;
  feature: string;
  importance: number;
  rank: number;
  rankComputed: boolean;
}

export interface ContrastRow {
  target: "diagnosis" | "simulated";
  repeat: number;
  D: number;
}

export interface ImportReport {
  ok: boolean;
  kind: "importance" | "contrast" | "unknown";
  rows: number;
  message: string;
  warnings: string[];
}

export const VAL_TARGET = "simulated" as const;

export const CSV_SCHEMA = {
  importance: "experiment,target,repeat,K,rho,method,feature,importance,rank",
  contrast: "target,repeat,D",
};

// ——— CSV ———
function splitLine(line: string, d: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === d) {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function parseCsv(text: string): { header: string[]; rows: string[][]; delim: string } {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "" && !l.startsWith("#"));
  if (lines.length === 0) return { header: [], rows: [], delim: "," };
  const delim = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const header = splitLine(lines[0], delim).map((h) => h.toLowerCase());
  return { header, rows: lines.slice(1).map((l) => splitLine(l, delim)), delim };
}

const ALIAS: Record<string, string[]> = {
  experiment: ["experiment", "exp"],
  target: ["target", "label", "outcome"],
  repeat: ["repeat", "rep", "split", "seed"],
  K: ["k", "cardinality"],
  rho: ["rho", "corr", "correlation", "ρ"],
  method: ["method"],
  feature: ["feature", "name"],
  importance: ["importance", "value", "score"],
  rank: ["rank"],
  D: ["d", "contrast"],
};

function col(header: string[], key: string): number {
  return header.findIndex((h) => ALIAS[key].includes(h));
}

function num(v: string, delim: string): number {
  return Number(delim === ";" ? v.replace(",", ".") : v);
}

function normMethod(v: string): RMethod | null {
  const s = v.toLowerCase().replace(/[\s-]/g, "_");
  if (s === "mdi") return "MDI";
  if (s === "pi" || s === "permutation" || s === "pi_individual" || s === "permutation_importance") return "PI";
  if (s === "mdi_oob" || s === "oob" || s === "mdioob") return "MDI_OOB";
  if (s === "pi_joint" || s === "joint" || s === "joint_pi" || s === "pi_group") return "PI_JOINT";
  return null;
}

function normK(v: string): string | null {
  const s = v.toLowerCase();
  if (s.startsWith("cont")) return "continuous";
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? String(n) : null;
}

function normTarget(v: string | undefined): "diagnosis" | "simulated" | null {
  if (!v) return "diagnosis";
  const s = v.toLowerCase();
  if (s.startsWith("diag")) return "diagnosis";
  if (s.startsWith("sim")) return "simulated";
  return null;
}

// ——— Хранилище ———
interface Store {
  imp: ImpRow[];
  contrasts: ContrastRow[];
  sources: { name: string; kind: string; rows: number }[];
}
let store: Store = { imp: [], contrasts: [], sources: [] };
let embeddedInstalled = false;

/** Подключить встроенные актуальные CSV результатов один раз при старте приложения. */
export function installEmbeddedData(): void {
  if (embeddedInstalled) return;
  embeddedInstalled = true;
  for (const src of EMBEDDED_SOURCES) {
    ingestCsv(src.name, src.text, false);
  }
}

let version = 0;
const listeners = new Set<() => void>();
let index = new Map<string, ImpRow[]>();

const LS_KEY = "ttr-import-v1";

function emit() {
  version++;
  listeners.forEach((l) => l());
}

const gkey = (e: string, t: string, K: string, rho: number, m: string, rep: number) => `${e}|${t}|${K}|${rho}|${m}|${rep}`;

function reindex() {
  index = new Map();
  for (const r of store.imp) {
    const k = gkey(r.experiment, r.target, r.K, r.rho, r.method, r.repeat);
    const arr = index.get(k);
    if (arr) arr.push(r);
    else index.set(k, [r]);
  }
}

export function ingestCsv(name: string, text: string, persist = true): ImportReport {
  const warnings: string[] = [];
  const { header, rows, delim } = parseCsv(text);
  if (header.length === 0 || rows.length === 0) return { ok: false, kind: "unknown", rows: 0, message: "Файл пуст или содержит только заголовок.", warnings };

  const isImp = col(header, "feature") >= 0 && col(header, "importance") >= 0;
  const isContrast = !isImp && col(header, "D") >= 0 && col(header, "repeat") >= 0;

  if (isContrast) {
    const cT = col(header, "target");
    const cR = col(header, "repeat");
    const cD = col(header, "D");
    const out: ContrastRow[] = [];
    let bad = 0;
    for (const r of rows) {
      const t = normTarget(cT >= 0 ? r[cT] : undefined);
      const rep = Number(r[cR]);
      const D = num(r[cD], delim);
      if (!t || !Number.isFinite(rep) || !Number.isFinite(D)) {
        bad++;
        continue;
      }
      out.push({ target: t, repeat: rep, D });
    }
    if (out.length === 0) return { ok: false, kind: "contrast", rows: 0, message: "Не удалось прочитать ни одной строки (ожидаются столбцы target, repeat, D).", warnings };
    if (bad) warnings.push(`Пропущено строк с ошибками: ${bad}.`);
    store = {
      ...store,
      contrasts: [...store.contrasts.filter((c) => !out.some((o) => o.target === c.target)), ...out],
      sources: [...store.sources.filter((s) => s.name !== name), { name, kind: "contrast", rows: out.length }],
    };
    finish(persist, name, text);
    return { ok: true, kind: "contrast", rows: out.length, message: `Загружено значений D: ${out.length}.`, warnings };
  }

  if (!isImp) {
    return {
      ok: false,
      kind: "unknown",
      rows: 0,
      message: `Не распознан формат. Ожидаются столбцы «${CSV_SCHEMA.importance}» или «${CSV_SCHEMA.contrast}».`,
      warnings,
    };
  }

  const c = Object.fromEntries(["experiment", "target", "repeat", "K", "rho", "method", "feature", "importance", "rank"].map((k) => [k, col(header, k)]));
  const missing = ["repeat", "K", "rho", "method"].filter((k) => c[k] < 0);
  if (missing.length) return { ok: false, kind: "importance", rows: 0, message: `Нет обязательных столбцов: ${missing.join(", ")}.`, warnings };

  const out: ImpRow[] = [];
  let bad = 0;
  for (const r of rows) {
    const exp = (c.experiment >= 0 ? r[c.experiment] : "cleveland").toLowerCase().startsWith("val") ? "validation" : "cleveland";
    const t0 = normTarget(c.target >= 0 ? r[c.target] : undefined);
    // в дополнительном эксперименте исход полусинтетический — используем единый ключ VAL_TARGET
    const t = exp === "validation" ? VAL_TARGET : t0;
    const m = normMethod(r[c.method] ?? "");
    const K = normK(r[c.K] ?? "");
    const rho = num(r[c.rho] ?? "", delim);
    const rep = Number(r[c.repeat]);
    const imp = num(r[c.importance] ?? "", delim);
    const feat = r[c.feature];
    if (!t || !m || !K || !Number.isFinite(rho) || !Number.isFinite(rep) || !Number.isFinite(imp) || !feat) {
      bad++;
      continue;
    }
    const rk = c.rank >= 0 ? Number(r[c.rank]) : NaN;
    out.push({ experiment: exp, target: t, repeat: rep, K, rho, method: m, feature: feat, importance: imp, rank: Number.isFinite(rk) ? rk : 0, rankComputed: !Number.isFinite(rk) });
  }
  if (out.length === 0) return { ok: false, kind: "importance", rows: 0, message: "Не удалось прочитать ни одной строки таблицы важности.", warnings };
  if (bad) warnings.push(`Пропущено строк с ошибками: ${bad}.`);

  // ранг вычисляется только если не задан в файле (при равенстве — минимальный ранг)
  const groups = new Map<string, ImpRow[]>();
  for (const r of out) {
    const k = gkey(r.experiment, r.target, r.K, r.rho, r.method, r.repeat);
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(r);
  }
  let computed = 0;
  groups.forEach((g) => {
    if (!g.some((x) => x.rankComputed)) return;
    g.forEach((x) => {
      if (x.rankComputed) {
        x.rank = 1 + g.filter((y) => y.importance > x.importance).length;
        computed++;
      }
    });
  });
  if (computed) warnings.push(`Ранг не был задан в файле и вычислен при импорте по убыванию оценки (${computed} строк).`);

  const keys = new Set(out.map((o) => `${o.experiment}|${o.target}`));
  store = {
    ...store,
    imp: [...store.imp.filter((o) => !keys.has(`${o.experiment}|${o.target}`)), ...out],
    sources: [...store.sources.filter((s) => s.name !== name), { name, kind: "importance", rows: out.length }],
  };
  finish(persist, name, text);
  return { ok: true, kind: "importance", rows: out.length, message: `Загружено строк важности: ${out.length}.`, warnings };
}

function finish(persist: boolean, name: string, text: string) {
  reindex();
  if (persist) {
    try {
      const saved: Record<string, string> = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}");
      saved[name] = text;
      localStorage.setItem(LS_KEY, JSON.stringify(saved));
    } catch {
      /* квота localStorage — данные останутся только в этой сессии */
    }
  }
  emit();
}

export function clearImported() {
  store = { imp: [], contrasts: [], sources: [] };
  reindex();
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    /* ignore */
  }
  emit();
}

export function restoreImported() {
  try {
    const saved: Record<string, string> = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}");
    Object.entries(saved).forEach(([n, t]) => ingestCsv(n, t, false));
  } catch {
    /* повреждённые данные игнорируются */
  }
}

export function useImported() {
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => version,
  );
  return store;
}

// ——— Запросы ———
export function getRows(experiment: Experiment, target: string, K: string | number, rho: number, method: RMethod, repeat: number): ImpRow[] {
  return index.get(gkey(experiment, target, String(K), rho, method, repeat)) ?? [];
}

export function repeatsAvailable(experiment: Experiment, target: string, K: string | number, rho: number, method: RMethod): number[] {
  const out: number[] = [];
  for (let r = 1; r <= 40; r++) if (getRows(experiment, target, K, rho, method, r).length) out.push(r);
  return out;
}

export type Role = "noise" | "copy" | "orig";
export function roleOf(feature: string): Role {
  const f = feature.toLowerCase();
  if (f.startsWith("noise")) return "noise";
  if (f.endsWith("_copy") || f.includes("copy")) return "copy";
  return "orig";
}

export function focusFeature(rows: ImpRow[]): string | null {
  const copy = rows.find((r) => roleOf(r.feature) === "copy");
  if (copy) return copy.feature.toLowerCase().replace(/_?copy.*$/, "") || null;
  return rows.find((r) => r.feature.toLowerCase() === "thalach")?.feature ?? null;
}

export interface Agg {
  n: number;
  meanImp: number;
  meanRank: number;
  imps: number[];
  ranks: number[];
}

export function aggregate(experiment: Experiment, target: string, K: string | number, rho: number, method: RMethod, pick: (r: ImpRow) => boolean): Agg | null {
  const imps: number[] = [];
  const ranks: number[] = [];
  for (let rep = 1; rep <= 40; rep++) {
    const r = getRows(experiment, target, K, rho, method, rep).find(pick);
    if (r) {
      imps.push(r.importance);
      ranks.push(r.rank);
    }
  }
  if (!imps.length) return null;
  const m = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return { n: imps.length, meanImp: m(imps), meanRank: m(ranks), imps, ranks };
}

export function contrastStats(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  return {
    n: s.length,
    median: quantile(s, 0.5),
    q1: quantile(s, 0.25),
    q3: quantile(s, 0.75),
    pos: values.filter((v) => v > 0).length,
    neg: values.filter((v) => v < 0).length,
    zero: values.filter((v) => v === 0).length,
    min: s[0],
    max: s[s.length - 1],
  };
}

export function templateCsv(kind: "importance" | "contrast"): string {
  return kind === "importance"
    ? `# Шаблон таблицы важности признаков. Заполняется ИЗ РЕАЛЬНЫХ результатов ноутбуков. Строки с # игнорируются.\n# experiment: cleveland | validation; target: diagnosis | simulated; K: 2/8/64 (cleveland), 2/16/continuous (validation)\n# method: MDI | PI | MDI_OOB | PI_JOINT (совместная перестановка). Имена шума начинаются с noise, копии — оканчиваются на _copy.\n# rank — необязателен: если пуст, вычисляется при импорте.\n${CSV_SCHEMA.importance}\n`
    : `# Шаблон парных контрастов D по повторам (target: diagnosis | simulated)\n${CSV_SCHEMA.contrast}\n`;
}
