import { useState } from "react";
import { ImportControl } from "../components/RealPanels";
import { BigStat, Btn, EmptyData, Reveal, SectionFrame, Segmented, fmtRu } from "../components/ui";
import { VALIDATION } from "../data/real/facts";
import { VAL_TARGET, focusFeature, getRows, roleOf, useImported, type RMethod } from "../data/real/importer";
import { openLab } from "./helpers";
import { cn } from "../utils/cn";

const KS = VALIDATION.K as readonly string[];
const RHOS = VALIDATION.rho as readonly number[];
const kLabel = (k: string) => (k === "continuous" ? "непрерывный" : k);

export function Composition() {
  const total = VALIDATION.records;
  return (
    <div>
      <div className="flex h-16 w-full gap-px border hair bg-line" role="img" aria-label={`920 записей: ${VALIDATION.centers.map((c) => `${c.name} ${c.n}`).join(", ")}`}>
        {VALIDATION.centers.map((c, i) => (
          <div key={c.name} className={cn("relative flex min-w-0 flex-col justify-between p-2", i === 0 ? "bg-teal/15" : "bg-surf")} style={{ flexGrow: c.n, flexBasis: 0 }}>
            <span className="mono text-lg leading-none sm:text-2xl">{c.n}</span>
            <span className={cn("absolute inset-x-0 bottom-0 h-[3px]", i === 0 ? "bg-teal" : "bg-mute/60")} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex w-full gap-px">
        {VALIDATION.centers.map((c) => (
          <p key={c.name} className="mono min-w-0 truncate text-[11.5px] text-mute sm:text-[13px]" style={{ flexGrow: c.n, flexBasis: 0 }} title={c.name}>
            {c.name}
          </p>
        ))}
      </div>
      <p className="mt-3 text-[13px] leading-snug text-mute">
        Σ = {total} записей. Число записей по центрам проверено по файлам UCI (processed.*.data). Cleveland — тот же набор, что в основном эксперименте.
      </p>
    </div>
  );
}

const ROWS: { p: string; a: string; b: string; diff: boolean }[] = [
  { p: "Данные", a: "UCI Cleveland: 303 пациента", b: "Четыре центра UCI: 920 записей", diff: true },
  { p: "Исход", a: "Реальный диагноз и моделируемая метка", b: "Полусинтетический исход с известным механизмом на реальных ковариатах", diff: true },
  { p: "Кардинальность K", a: "2 · 8 · 64", b: "2 · 16 · непрерывный шум", diff: true },
  { p: "Корреляция ρ", a: "0 · 0,5 · 0,9", b: "0 · 0,50 · 0,95", diff: true },
  { p: "Повторы", a: "30 стратифицированных разбиений", b: "6", diff: true },
  { p: "Комбинации условий", a: "9", b: "9", diff: false },
  { p: "Методы", a: "MDI · PI · MDI-OOB", b: "MDI · PI · MDI-OOB", diff: false },
];

export function ValidationCompare({ dense = false }: { dense?: boolean }) {
  return (
    <div>
      <div className="overflow-x-auto border hair">
        <table className={cn("w-full text-left", dense ? "min-w-0 text-[13.5px]" : "min-w-[34rem] text-[15px]")}>
          <caption className="sr-only">Сравнение основного Cleveland-протокола и дополнительного эксперимента</caption>
          <thead>
            <tr className="label border-b hair bg-graph">
              <th scope="col" className={cn("font-normal", dense ? "px-3 py-2" : "px-4 py-3")}>Параметр</th>
              <th scope="col" className={cn("font-normal", dense ? "px-3 py-2" : "px-4 py-3")}>Основной Cleveland-протокол</th>
              <th scope="col" className={cn("px-3 py-2 font-normal text-violet", !dense && "px-4 py-3")}>Дополнительный эксперимент</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.p} className="border-b border-line/60">
                <th scope="row" className={cn("text-left font-normal text-mute", dense ? "px-3 py-1.5" : "px-4 py-3")}>{r.p}</th>
                <td className={cn("mono", dense ? "px-3 py-1.5 text-[12.5px]" : "px-4 py-3 text-[14px]")}>{r.a}</td>
                <td className={cn("mono", dense ? "px-3 py-1.5 text-[12.5px]" : "px-4 py-3 text-[14px]", r.diff && "bg-violet/[0.08]")}>{r.b}{r.diff && <span className="sr-only"> (отличается от основного протокола)</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[13px] text-mute">Выделены отличия. Параметры основного Cleveland-протокола для этой главы не используются.</p>
    </div>
  );
}

function CellTable({ title, fn, unit }: { title: string; fn: (k: string, rho: number) => number | null; unit?: string }) {
  return (
    <div className="border hair bg-graph">
      <p className="label border-b hair px-3 py-2 text-fg">{title}</p>
      <table className="w-full text-[13.5px]">
        <thead>
          <tr className="label">
            <th className="px-3 py-1.5 text-left font-normal">K \ ρ</th>
            {RHOS.map((r) => (
              <th key={r} scope="col" className="px-2 py-1.5 text-right font-normal">
                {fmtRu(r, r === 0.95 ? 2 : r === 0 ? 0 : 2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {KS.map((k) => (
            <tr key={k} className="border-t border-line/50">
              <th scope="row" className="mono px-3 py-1.5 text-left font-normal text-mute">
                {kLabel(k)}
              </th>
              {RHOS.map((r) => {
                const v = fn(k, r);
                return (
                  <td key={r} className="mono px-2 py-1.5 text-right">
                    {v === null ? <span className="text-mute">нет</span> : fmtRu(v, 3) + (unit ?? "")}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function meanOver(k: string, rho: number, method: RMethod, f: (rows: ReturnType<typeof getRows>) => number | null): number | null {
  const vals: number[] = [];
  for (let rep = 1; rep <= 40; rep++) {
    const rows = getRows("validation", VAL_TARGET, k, rho, method, rep);
    if (!rows.length) continue;
    const v = f(rows);
    if (v !== null && Number.isFinite(v)) vals.push(v);
  }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export function Metrics({ dense = false }: { dense?: boolean }) {
  useImported();
  const [m, setM] = useState<RMethod>("MDI");
  const sample = KS.flatMap((k) => RHOS.map((r) => getRows("validation", VAL_TARGET, k, r, "PI", 1))).find((x) => x.length) ?? [];
  const anyData = KS.some((k) => RHOS.some((r) => [1, 2, 3, 4, 5, 6].some((rep) => getRows("validation", VAL_TARGET, k, r, "MDI", rep).length || getRows("validation", VAL_TARGET, k, r, "PI", rep).length)));
  const focus = focusFeature(sample.length ? sample : KS.flatMap((k) => RHOS.map((r) => getRows("validation", VAL_TARGET, k, r, "MDI", 1))).find((x) => x.length) ?? []) ?? "thalach";

  if (!anyData)
    return (
      <EmptyData
        title="Числовые результаты дополнительного эксперимента не приложены"
        action={
          <Btn variant="coral" className="py-2.5 text-[13px]" onClick={() => openLab({ labData: "sim", method: "PI", piMode: "joint", rho: 0.9 })}>
            Увидеть механизм в симуляторе
          </Btn>
        }
      >
        <p>В материалах проекта нет CSV и ноутбука этого эксперимента, поэтому мы не показываем значения и не выбираем «удобные» числа. Эти графики строятся из загруженной таблицы (experiment = validation):</p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>изменение среднего ранга активного сигнала;</li>
          <li>доля важности независимого шума;</li>
          <li>результаты MDI, PI и MDI-OOB;</li>
          <li>индивидуальная и совместная перестановка (метод PI_JOINT);</li>
          <li>изменение метрик при усилении корреляции (0 → 0,50 → 0,95).</li>
        </ul>
        <span className="mt-4 block">
          <ImportControl />
        </span>
      </EmptyData>
    );

  const rankOf = (k: string, r: number) => meanOver(k, r, m, (rows) => rows.find((x) => x.feature.toLowerCase() === focus.toLowerCase())?.rank ?? null);
  const share = (k: string, r: number) =>
    meanOver(k, r, m, (rows) => {
      const pos = rows.reduce((s, x) => s + Math.max(0, x.importance), 0);
      const noise = rows.filter((x) => roleOf(x.feature) === "noise").reduce((s, x) => s + Math.max(0, x.importance), 0);
      return pos > 0 ? noise / pos : null;
    });
  const indiv = (k: string, r: number) => meanOver(k, r, "PI", (rows) => rows.find((x) => x.feature.toLowerCase() === focus.toLowerCase())?.importance ?? null);
  const joint = (k: string, r: number) => meanOver(k, r, "PI_JOINT", (rows) => rows.find((x) => x.feature.toLowerCase().includes(focus.toLowerCase()))?.importance ?? null);

  return (
    <div className={dense ? "space-y-3" : "space-y-5"}>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Метод" size={dense ? "sm" : "md"} value={m} onChange={setM} options={[{ value: "MDI", label: "MDI" }, { value: "PI", label: "PI" }, { value: "MDI_OOB", label: "MDI-OOB" }]} />
        <p className="mono text-[12.5px] text-mute">активный сигнал: {focus} · средние по загруженным повторам</p>
      </div>
      <div className={cn("grid", dense ? "gap-3 sm:grid-cols-2" : "gap-4 lg:grid-cols-2")}>
        <CellTable title={`Средний ранг активного сигнала · ${m.replace("_", "-")}`} fn={rankOf} />
        <CellTable title={`Доля важности независимого шума · ${m.replace("_", "-")}`} fn={share} />
        <CellTable title="Индивидуальная перестановка · активный сигнал" fn={indiv} />
        <CellTable title="Совместная перестановка · пара" fn={joint} />
      </div>
    </div>
  );
}

export function S07Validation() {
  return (
    <SectionFrame id="s07" num="07" en="Validation" title="Проверка на другой структуре данных.">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-6">
          <div className="prose-ru lead">
            <p>Чтобы дополнительно проверить исследуемые механизмы, мы использовали отдельный эксперимент на объединённых данных четырёх центров UCI.</p>
            <p>В этой постановке на реальных клинических ковариатах формировался полусинтетический исход с заранее известным механизмом.</p>
            <p>Это позволило отделить признаки, которые действительно участвуют в формировании сигнала, от искусственных признаков без самостоятельного эффекта.</p>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-6" delay={100}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            <BigStat value={VALIDATION.records} label="Записей" />
            <BigStat value={VALIDATION.centers.length} label="Центра" />
            <BigStat value={VALIDATION.repeats} label="Повторов" accent="coral" />
            <BigStat value={VALIDATION.conditions} label="Комбинаций" accent="violet" />
          </div>
          <div className="mt-8">
            <Composition />
          </div>
        </Reveal>
      </div>

      <Reveal>
        <div className="mt-16">
          <p className="label mb-3 text-coral">Не путать с основным экспериментом</p>
          <ValidationCompare />
        </div>
      </Reveal>

      <Reveal>
        <div className="mt-16 border-t hair pt-10">
          <h3 className="h-sub mb-2">Метрики дополнительного эксперимента</h3>
          <p className="mb-6 max-w-[70ch] text-[15px] text-mute">При росте корреляции индивидуальная перестановка активного сигнала может недооценивать информацию группы, тогда как совместная перестановка показывает более полный вклад пары.</p>
          <Metrics />
        </div>
      </Reveal>

      <Reveal>
        <blockquote className="mt-20 border-l-4 border-teal pl-6 md:pl-10">
          <p className="font-display max-w-[40ch] text-[clamp(1.25rem,1rem+1.4vw,2rem)] font-bold leading-snug tracking-tight">
            Контролируемый эксперимент помогает увидеть механизм, а основной эксперимент показывает, как эффекты проявляются при использовании реальной диагностической метки.
          </p>
        </blockquote>
      </Reveal>
    </SectionFrame>
  );
}
