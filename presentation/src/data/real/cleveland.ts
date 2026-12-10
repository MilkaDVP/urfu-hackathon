// РЕАЛЬНЫЕ данные: UCI Heart Disease — Cleveland (processed.cleveland.data), 303 записи.
// Источник: https://archive.ics.uci.edu/dataset/45/heart+disease. Файл сохранён в src/data/real/cleveland.json без изменений значений.
import raw from "./cleveland.json";

export const FEATURES = ["age", "sex", "cp", "trestbps", "chol", "fbs", "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal"] as const;
export type FeatureName = (typeof FEATURES)[number];

export type Patient = Record<FeatureName, number | null> & { num: number };

export const patients: Patient[] = (raw.rows as (number | null)[][]).map((r) => {
  const o = {} as Record<string, number | null>;
  raw.columns.forEach((c, i) => (o[c] = r[i]));
  return o as unknown as Patient;
});

export const FEATURE_INFO: Record<FeatureName, { ru: string; unit?: string }> = {
  age: { ru: "возраст", unit: "лет" },
  sex: { ru: "пол (1 — муж., 0 — жен.)" },
  cp: { ru: "тип боли в груди (1–4)" },
  trestbps: { ru: "АД в покое", unit: "мм рт. ст." },
  chol: { ru: "холестерин сыворотки", unit: "мг/дл" },
  fbs: { ru: "глюкоза натощак > 120 мг/дл" },
  restecg: { ru: "ЭКГ в покое (0–2)" },
  thalach: { ru: "максимальная ЧСС при нагрузке", unit: "уд/мин" },
  exang: { ru: "стенокардия при нагрузке" },
  oldpeak: { ru: "депрессия ST при нагрузке" },
  slope: { ru: "наклон сегмента ST (1–3)" },
  ca: { ru: "число сосудов при флюороскопии (0–3)" },
  thal: { ru: "результат thal-теста (3, 6, 7)" },
};

const th = patients.map((p) => p.thalach as number);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length);
};

export const thalachStats = {
  values: th,
  sum: th.reduce((a, b) => a + b, 0),
  mean: mean(th),
  sd: sd(th),
  min: Math.min(...th),
  max: Math.max(...th),
};

/** бинаризация: num = 0 → без заболевания, num > 0 → есть заболевание (стандартная практика для Cleveland) */
export const diagnosisCounts = {
  none: patients.filter((p) => p.num === 0).length,
  disease: patients.filter((p) => p.num > 0).length,
};

export const thalachByGroup = {
  none: th.filter((_, i) => patients[i].num === 0),
  disease: th.filter((_, i) => patients[i].num > 0),
};

export const missingCounts = FEATURES.map((f) => ({ f, n: patients.filter((p) => p[f] === null).length })).filter((x) => x.n > 0);
