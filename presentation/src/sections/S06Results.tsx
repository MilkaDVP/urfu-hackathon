import { useState } from "react";
import { DBox, DSquares } from "../charts/DStats";
import { ImportControl } from "../components/RealPanels";
import { Btn, EmptyData, Reveal, SectionFrame, Segmented, Term, fmtRu, fmtTrim } from "../components/ui";
import { CRITERION, TARGET_LABEL, verdict } from "../data/real/facts";
import { aggregate, focusFeature, getRows, roleOf, useImported, type Agg, type RMethod } from "../data/real/importer";
import { useDSummary } from "../lab/RealViews";
import { openLab } from "./helpers";
import type { Target } from "../store/store";
import { cn } from "../utils/cn";

const METHODS: { m: RMethod; label: string }[] = [
  { m: "MDI", label: "MDI" },
  { m: "PI", label: "PI" },
  { m: "MDI_OOB", label: "MDI-OOB" },
];

export function Bars({ title, items, unit }: { title: string; items: { label: string; v: number | null; sub?: string; tone?: "teal" | "coral" | "violet" }[]; unit?: string }) {
  const max = Math.max(1e-9, ...items.map((i) => Math.abs(i.v ?? 0)));
  return (
    <div className="border hair bg-graph p-4">
      <p className="label mb-3 text-fg">{title}</p>
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.label}>
            <div className="mono flex items-baseline justify-between text-[13px]">
              <span className="text-mute">{i.label}</span>
              <span>{i.v === null ? "нет данных" : `${i.v.toFixed(4).replace(".", ",").replace("-", "−")}${unit ?? ""}`}</span>
            </div>
            <div className="mt-1 h-3 bg-line/50">
              {i.v !== null && <div className={cn("bar-fill h-full", i.tone === "coral" ? "bg-coral" : i.tone === "violet" ? "bg-violet" : "bg-teal")} style={{ width: `${(Math.abs(i.v) / max) * 100}%` }} />}
            </div>
            {i.sub && <p className="mono mt-0.5 text-[12px] text-mute">{i.sub}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NoDataBlock({ what }: { what: string }) {
  return (
    <EmptyData
      action={
        <>
          <Btn variant="coral" className="py-2.5 text-[13px]" onClick={() => openLab({ labData: "sim" })}>
            Посмотреть механизм в симуляторе
          </Btn>
        </>
      }
    >
      {what} В переданных материалах нет таблиц результатов, и мы не подставляем вымышленные значения. Если загрузить CSV из ноутбука, график появится здесь.
      <span className="mt-4 block">
        <ImportControl compact />
      </span>
    </EmptyData>
  );
}

export function Result01({ target }: { target: Target }) {
  useImported();
  const cols = METHODS.map(({ m, label }) => ({
    label,
    m,
    aggs: [2, 8, 64].map((K) => aggregate("cleveland", target, K, 0, m, (r) => roleOf(r.feature) === "noise")),
  }));
  const any = cols.some((c) => c.aggs.some(Boolean));
  if (!any) return <NoDataBlock what="Средняя оценка шума, его ранг и изменение между K = 2, 8, 64 для трёх методов." />;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cols.map((c) => (
        <Bars
          key={c.label}
          title={`${c.label} · оценка noise при ρ = 0`}
          items={[2, 8, 64].map((K, i) => {
            const a: Agg | null = c.aggs[i];
            return { label: `K = ${K}`, v: a ? a.meanImp : null, sub: a ? `ср. ранг ${fmtRu(a.meanRank, 1)} · повторов ${a.n}` : undefined, tone: "coral" as const };
          })}
        />
      ))}
    </div>
  );
}

export function Result02({ target }: { target: Target }) {
  useImported();
  const [K, setK] = useState(2);
  const rhos = [0, 0.5, 0.9];
  const sample = getRows("cleveland", target, K, 0, "PI", 1).length ? getRows("cleveland", target, K, 0, "PI", 1) : getRows("cleveland", target, K, 0.9, "PI", 1);
  const focus = focusFeature(sample) ?? "thalach";
  const data = rhos.map((rho) => ({
    rho,
    orig: aggregate("cleveland", target, K, rho, "PI", (r) => r.feature.toLowerCase() === focus.toLowerCase()),
    copy: aggregate("cleveland", target, K, rho, "PI", (r) => roleOf(r.feature) === "copy"),
    joint: aggregate("cleveland", target, K, rho, "PI_JOINT", (r) => r.feature.toLowerCase().includes(focus.toLowerCase())),
  }));
  const any = data.some((d) => d.orig || d.copy || d.joint);
  if (!any) return <NoDataBlock what="Оценка исходного признака, его копии, результат индивидуальной и совместной перестановки при ρ = 0, 0,5, 0,9." />;
  return (
    <div>
      <div className="mb-4">
        <Segmented label="Кардинальность для Result 02" size="sm" value={K} onChange={setK} options={[2, 8, 64].map((k) => ({ value: k, label: `K=${k}` }))} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {data.map((d) => (
          <Bars
            key={d.rho}
            title={`ρ = ${fmtRu(d.rho, d.rho === 0 ? 0 : 1)} · PI`}
            items={[
              { label: `${focus} · индивидуальная`, v: d.orig?.meanImp ?? null, tone: "teal" },
              { label: `${focus}_copy · индивидуальная`, v: d.copy?.meanImp ?? null, tone: "coral" },
              { label: "пара · совместная", v: d.joint?.meanImp ?? null, tone: "violet" },
            ]}
          />
        ))}
      </div>
    </div>
  );
}

export function Criterion({ ok, label, value, dense = false }: { ok: boolean; label: string; value: string; dense?: boolean }) {
  return (
    <li className={cn("flex items-start gap-3 border-t hair", dense ? "py-1.5" : "py-3")}>
      <span className={cn("mono mt-0.5 grid h-6 w-6 shrink-0 place-items-center border text-sm", ok ? "border-teal text-teal" : "border-coral text-coral")} aria-hidden>
        {ok ? "✓" : "✕"}
      </span>
      <span className="text-[15px] leading-snug">
        {label}
        <span className="mono mt-1 block text-[13.5px] text-mute">
          {value} — <span className={ok ? "text-teal" : "text-coral"}>{ok ? "выполнено" : "не выполнено"}</span>
        </span>
      </span>
    </li>
  );
}

export function Result03Card({ target, dense = false }: { target: "diagnosis" | "simulated"; dense?: boolean }) {
  const { s, values, conflict } = useDSummary(target);
  const v = verdict(s);
  const n = s.pos + s.neg + s.zero;
  const pct = (x: number) => fmtRu(x * 100, 1) + "%";
  return (
    <div className="flex min-h-0 flex-col border hair bg-graph">
      <div className="flex items-baseline justify-between gap-3 border-b hair px-4 py-2.5">
        <p className="label text-fg">{TARGET_LABEL[target]}</p>
        <p className="mono text-[12px] text-teal">{values ? "из загруженного файла" : "из материалов проекта"}</p>
      </div>
      <div className={cn("min-h-0", dense ? "space-y-2 p-2.5" : "space-y-5 p-4 sm:p-5")}>
        <div className={cn("grid grid-cols-3 gap-px border hair bg-line text-center", dense && "gap-px")}>
          {[
            ["Q1", s.q1],
            ["медиана D", s.median],
            ["Q3", s.q3],
          ].map(([l, x]) => (
            <div key={l as string} className={cn("bg-graph", dense ? "p-2" : "p-3")}>
              <p className="label">{l}</p>
              <p className={cn("mono mt-1", dense ? "text-lg" : "text-xl sm:text-2xl", l === "медиана D" && "text-fg")}>{fmtTrim(x as number)}</p>
            </div>
          ))}
        </div>
        <DBox s={s} values={values} compact={dense} label={`D, ${target}`} />
        {!dense && <p className="-mt-3 text-[12.5px] leading-snug text-mute">Бирюзовый ящик — Q1–Q3, белая линия — медиана. Оранжевая зона — |D| &lt; 1. {values ? "" : "Усы не показаны: минимум и максимум в материалах не приведены."}</p>}
        <DSquares s={s} values={values} dense={dense} />
        <div>
          <p className="label mb-1">Критерий команды</p>
          <ul>
            <Criterion dense={dense} ok={v.medianOk} label={`Абсолютная медиана не менее ${CRITERION.minAbsMedian} места`} value={`|${fmtRu(s.median, 3)}| = ${fmtRu(v.absMedian, 3)}`} />
            <Criterion dense={dense} ok={v.shareOk} label={`Одинаковое направление минимум в ${CRITERION.minShare * 100}% повторов`} value={`${v.dirCount} из ${n} = ${pct(v.shareAll)}${v.shareNonZero !== null && s.zero > 0 ? ` (от ненулевых: ${pct(v.shareNonZero)})` : ""}`} />
          </ul>
        </div>
        <p className={cn("border-l-2 px-3 font-medium leading-snug", dense ? "py-1.5 text-[13px]" : "py-2 text-[15px]", v.established ? "border-teal bg-teal/10" : "border-coral bg-coral/10")}>
          {v.established ? "Критерий выполнен: устойчивое преимущество одного эффекта." : "Устойчивое преимущество одного эффекта не установлено."}
        </p>
        {conflict && (
          <p role="alert" className="border-l-2 border-coral bg-coral/10 p-3 text-[13.5px] leading-snug text-[#f6c9b8]">
            {conflict}
          </p>
        )}
      </div>
    </div>
  );
}

export function S06Results() {
  const [target, setTarget] = useState<Target>("diagnosis");
  return (
    <SectionFrame id="s06" num="06" en="Results" title="Что мы обнаружили?">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-6">
          <div className="prose-ru lead">
            <p>Мы сравнили три метода оценки важности признаков на одних и тех же разбиениях.</p>
            <p>Это позволило увидеть не только изменение самих оценок, но и изменение рангов.</p>
            <p>Вместо одного случайного результата мы анализировали распределения по повторным разбиениям.</p>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-6" delay={100}>
          <div className="border hair bg-graph p-5">
            <p className="label mb-3">Постановка для Result 01–02</p>
            <Segmented label="Постановка" value={target} onChange={setTarget} options={[{ value: "diagnosis", label: "diagnosis" }, { value: "simulated", label: "simulated" }]} />
            <p className="mt-3 text-[13.5px] leading-snug text-mute">Основной Cleveland-протокол: {TARGET_LABEL[target]}. Результаты дополнительного эксперимента на четырёх центрах — в главе 07 и не смешиваются с этой.</p>
          </div>
        </Reveal>
      </div>

      <div id="s06-r1" className="mt-16 scroll-mt-20 border-t hair pt-10">
        <Reveal>
          <p className="label mb-2 text-coral">Result 01 · Cardinality</p>
          <h3 className="h-sub mb-6 max-w-[40ch]">Случайный признак может получить незаслуженно высокую оценку MDI при увеличении количества возможных значений.</h3>
          <Result01 target={target} />
        </Reveal>
      </div>

      <div id="s06-r2" className="mt-16 scroll-mt-20 border-t hair pt-10">
        <Reveal>
          <p className="label mb-2 text-coral">Result 02 · Correlation</p>
          <h3 className="h-sub mb-6 max-w-[40ch]">Коррелированные признаки могут маскировать индивидуальную важность друг друга.</h3>
          <Result02 target={target} />
        </Reveal>
      </div>

      <div id="s06-r3" className="mt-16 scroll-mt-20 border-t hair pt-10">
        <Reveal>
          <p className="label mb-2 text-coral">Result 03 · Interaction</p>
          <h3 className="h-sub mb-3 max-w-[40ch]">Какой из двух эффектов сильнее меняет рейтинг?</h3>
          <p className="mb-6 max-w-[70ch] text-[15px] leading-snug text-mute">
            Для каждого из 30 повторов считается парный контраст <Term def="D — парный контраст изменений ранга для двух эффектов (кардинальность и корреляция). Точное определение и знак — по протоколу команды; в материалах приведены только итоговые значения.">D</Term> между эффектами. Показаны распределение, медиана, квартили и число положительных, отрицательных и нулевых повторов — не только средние.
          </p>
          <div className="grid gap-5 lg:grid-cols-2">
            <Result03Card target="diagnosis" />
            <Result03Card target="simulated" />
          </div>
          <details className="mt-5 border hair bg-graph px-4 py-3 text-[14px] leading-snug text-mute">
            <summary className="cursor-pointer text-fg hover:text-teal">Как посчитан критерий и загрузить значения D по повторам</summary>
            <p className="mt-3">Доля одинакового направления считается от всех 30 повторов (нулевые повторы не имеют направления). В скобках дана доля от ненулевых — вывод от выбора знаменателя не меняется. Если загрузить таблицу D по повторам (target, repeat, D), ящик, квартили и точки будут пересчитаны и сверены с итогами проекта.</p>
            <div className="mt-3">
              <ImportControl compact />
            </div>
          </details>
        </Reveal>
      </div>

      <Reveal>
        <div className="mt-20 border-y-2 border-fg py-10 md:py-14">
          <p className="label mb-4 text-coral">Научная оговорка</p>
          <p className="font-display max-w-[30ch] text-[clamp(1.6rem,1rem+2.6vw,3.4rem)] font-bold leading-[1.12] tracking-tight">
            Мы не обнаружили универсального победителя. Мы показали, что структура признаков и метод оценки могут менять интерпретацию модели.
          </p>
          <p className="mt-6 max-w-[60ch] text-[15px] text-mute">Это важный результат, а не недостаток: он напоминает, что рейтинг важности — оценка, зависящая от метода и структуры данных.</p>
        </div>
      </Reveal>
    </SectionFrame>
  );
}
