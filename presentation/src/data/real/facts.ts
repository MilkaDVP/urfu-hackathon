// ПОДТВЕРЖДЁННЫЕ факты исследования — только то, что передано в описании проекта.
// Ничего здесь не вычислено и не придумано: любое изменение должно ссылаться на файл результатов.

export const CLEVELAND_PROTOCOL = {
  patients: 303,
  features: 13,
  repeats: 30,
  trees: 300,
  conditions: 9,
  methods: 3,
  K: [2, 8, 64],
  rho: [0, 0.5, 0.9],
  targets: ["diagnosis", "simulated"],
} as const;

export interface DSummary {
  median: number;
  q1: number;
  q3: number;
  pos: number;
  neg: number;
  zero: number;
}

/**
 * D = ΔK(MDI) − Δρ(PI).
 * ΔK — средний сдвиг ранга thalach по MDI при росте K с 2 до 64, усреднённый по ρ = 0, 0,5, 0,9.
 * Δρ — средний сдвиг ранга thalach по PI при росте ρ с 0 до 0,9, усреднённый по K = 2, 8, 64.
 * Положительный D — больший сдвиг от кардинальности, отрицательный — от корреляции.
 * Источник: cleveland_protocol.ipynb и results/cleveland/paired.csv.
 */
export const D_TERM =
  "D = ΔK(MDI) − Δρ(PI). ΔK — средний сдвиг ранга thalach по MDI при росте K с 2 до 64 (по трём ρ). Δρ — средний сдвиг ранга thalach по PI при росте ρ с 0 до 0,9 (по трём K). Положительный D — больший сдвиг от кардинальности, отрицательный — от корреляции.";

/** Основной Cleveland-результат: парный контраст D по рангам, 30 повторов. Сверено с results/cleveland/paired.csv (линейная квартиль). */
export const D_SUMMARY: Record<"diagnosis" | "simulated", DSummary> = {
  diagnosis: { median: -0.666667, q1: -2.25, q3: 0.333333, pos: 10, neg: 17, zero: 3 },
  simulated: { median: 0, q1: 0, q3: 0, pos: 0, neg: 3, zero: 27 },
};

export const TARGET_LABEL = {
  diagnosis: "Реальный диагноз (diagnosis)",
  simulated: "Моделируемая метка (simulated)",
} as const;

/** Критерий команды: устойчивое преимущество одного эффекта. */
export const CRITERION = { minAbsMedian: 1, minShare: 0.75 };

export interface Verdict {
  absMedian: number;
  medianOk: boolean;
  dirCount: number;
  shareAll: number;
  shareNonZero: number | null;
  shareOk: boolean;
  established: boolean;
}

export function verdict(s: DSummary): Verdict {
  const n = s.pos + s.neg + s.zero;
  const dirCount = Math.max(s.pos, s.neg);
  const shareAll = dirCount / n;
  const nz = s.pos + s.neg;
  const absMedian = Math.abs(s.median);
  const medianOk = absMedian >= CRITERION.minAbsMedian;
  const shareOk = shareAll >= CRITERION.minShare;
  return {
    absMedian,
    medianOk,
    dirCount,
    shareAll,
    shareNonZero: nz > 0 ? dirCount / nz : null,
    shareOk,
    established: medianOk && shareOk,
  };
}

/** Дополнительный эксперимент на четырёх центрах — ТОЛЬКО параметры дизайна. */
export const VALIDATION = {
  records: 920,
  centers: [
    { name: "Cleveland", n: 303 },
    { name: "Hungarian", n: 294 },
    { name: "Switzerland", n: 123 },
    { name: "VA", n: 200 },
  ],
  repeats: 6,
  conditions: 9,
  methods: 3,
  K: ["2", "16", "continuous"],
  rho: [0, 0.5, 0.95],
} as const;

export const TERM_GLOSSARY = {
  mdi: "MDI (Mean Decrease in Impurity) — суммарное снижение «неоднородности» узлов деревьев при разбиениях по признаку, посчитанное на обучающих данных.",
  pi: "Permutation Importance — насколько ухудшается качество модели, если случайно перемешать значения одного признака.",
  oob: "MDI-OOB — оценка вклада признака по путям, которые out-of-bag наблюдения проходят в деревьях.",
  oobTerm: "Out-of-bag (OOB) — наблюдения, не попавшие в бутстрэп-выборку конкретного дерева.",
  cardinality: "Кардинальность — число различных значений признака.",
  rho: "ρ — коэффициент корреляции Пирсона между исходным признаком и его копией.",
  brier: "Brier loss — средний квадрат расхождения предсказанной вероятности и фактического класса (0 — идеально). Не то же самое, что ROC-AUC.",
};

/** Ссылка на открытый датасет (единственная внешняя ссылка, подтверждённая нами; остальные ссылки не переданы в материалах). */
export const UCI_LINK = "https://archive.ics.uci.edu/dataset/45/heart+disease";
