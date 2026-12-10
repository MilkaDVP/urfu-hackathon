import { useEffect, useMemo, useState } from "react";
import { Btn, DemoBadge, Reveal, SectionFrame, Segmented, Term, fmtRu } from "../components/ui";
import { NoiseHist } from "../charts/NoiseHist";
import { Scatter } from "../charts/Scatter";
import { bestSplitGain } from "../sim/biasDemo";
import { getPair } from "../sim/simulator";
import { makeRng, pearson } from "../sim/rng";
import { TERM_GLOSSARY } from "../data/real/facts";
import { openLab, scrollInside } from "./helpers";
import { cn } from "../utils/cn";

const KS = [2, 8, 64];

export function CardinalityDemo({ stagger = false }: { stagger?: boolean }) {
  const gains = useMemo(() => KS.map((K) => bestSplitGain(K)), []);
  const draws = useMemo(
    () =>
      KS.map((K) => {
        const r = makeRng(5);
        return Array.from({ length: 300 }, () => Math.min(K - 1, Math.floor(r() * K)));
      }),
    [],
  );
  const max = Math.max(...gains);
  return (
    <div className="border hair bg-graph">
      <div className="grid divide-y hair md:grid-cols-3 md:divide-x md:divide-y-0">
        {KS.map((K, i) => (
          <div key={K} className={cn("p-4 sm:p-5", stagger && "anim-fade-up")} style={stagger ? { animationDelay: `${i * 420}ms` } : undefined}>
            <div className="flex items-baseline justify-between">
              <p className="mono text-3xl font-medium">K = {K}</p>
              <p className="label">{K === 2 ? "бинарный" : `${K} значений`}</p>
            </div>
            <div className="mt-4">
              <NoiseHist values={draws[i]} K={K} height={120} ariaLabel={`Шум с ${K} значениями, 300 наблюдений`} />
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-baseline justify-between gap-3 border-t hair pt-3">
                <dt className="text-mute">Возможных порогов разбиения</dt>
                <dd className="mono text-2xl text-coral">{K - 1}</dd>
              </div>
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-mute">Лучшее случайное разбиение*</dt>
                  <dd className="mono text-fg">{gains[i].toFixed(4).replace(".", ",")}</dd>
                </div>
                <div className="mt-2 h-2 bg-line/60" role="img" aria-label={`Относительная величина: ${Math.round((gains[i] / max) * 100)}% от максимума`}>
                  <div className="bar-fill h-full bg-coral" style={{ width: `${(gains[i] / max) * 100}%` }} />
                </div>
              </div>
            </dl>
          </div>
        ))}
      </div>
      <div className="border-t hair px-4 py-3 sm:px-5">
        <p className="text-[13.5px] leading-snug text-mute">
          * Среднее по 400 синтетическим запускам: 300 наблюдений, независимый шум и случайная метка. Величина — наибольшее снижение неоднородности Джини, которое удаётся «найти» среди всех порогов. Метка и шум не связаны,
          а «находка» растёт вместе с числом порогов.
        </p>
      </div>
      <DemoBadge className="border-x-0 border-b-0" />
    </div>
  );
}

export function MaskingDemo({ autoPhase = null, onUserInteract, dense = false }: { autoPhase?: number | null; onUserInteract?: () => void; dense?: boolean }) {
  const [rho, setRho] = useState(0.9);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [playing, setPlaying] = useState(false);
  const manual = autoPhase === null;
  // автосценарий слайда: 0→ρ=0, 1→ρ=0,5, 2→ρ=0,9, 3→перестановка hr_max, 4→перестановка обоих
  const effRho = manual ? rho : [0, 0.5, 0.9, 0.9, 0.9][Math.min(autoPhase, 4)];
  const effStep: 1 | 2 | 3 = manual ? step : autoPhase >= 4 ? 3 : autoPhase >= 3 ? 2 : 1;
  const pair = useMemo(() => getPair(3, effRho), [effRho]);
  const { hr, copy, perm, perm2 } = pair;

  const xs = useMemo(() => (effStep === 1 ? hr : perm.map((i) => hr[i])), [effStep, hr, perm]);
  const ys = useMemo(() => (effStep === 3 ? perm2.map((i) => copy[i]) : copy), [effStep, copy, perm2]);
  const obs = useMemo(() => pearson(xs, ys), [xs, ys]);

  useEffect(() => {
    if (!playing) return;
    if (step === 3) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStep((s) => (s === 1 ? 2 : 3)), 2000);
    return () => window.clearTimeout(t);
  }, [playing, step]);

  const info = effStep === 1 ? 1 : effStep === 2 ? effRho * effRho : 0;
  const captions = {
    1: "Модель получает оба столбца. Они несут похожую информацию.",
    2: "Перемешали только hr_max. Связь с его значениями разорвана, но hr_copy остаётся нетронутым.",
    3: "Перемешали оба столбца вместе (совместная перестановка). Информации о hr_max не остаётся.",
  } as const;

  return (
    <div className="border hair bg-graph">
      <div className="grid gap-0 md:grid-cols-[1.1fr_1fr]">
        <div className={cn("border-b hair md:border-b-0 md:border-r", dense ? "p-3" : "p-4 sm:p-5")}>
          <Scatter
            xs={xs}
            ys={ys}
            width={420}
            height={dense ? 268 : 320}
            xDomain={[-3.5, 3.5]}
            yDomain={[-3.5, 3.5]}
            xLabel={effStep === 1 ? "hr_max (значения)" : "hr_max (после перестановки)"}
            yLabel={effStep === 3 ? "hr_copy (после перестановки)" : "hr_copy"}
            color={effStep === 3 ? "#F08B68" : "#55D6C2"}
            fit={effStep !== 3}
            ariaLabel={`Диаграмма рассеяния hr_max и hr_copy при ρ = ${fmtRu(effRho)}; шаг ${effStep}; наблюдаемая корреляция ${fmtRu(obs)}`}
            r={3}
          />
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <p className="mono text-sm">
              <span className="text-mute">ρ задано </span>
              {fmtRu(rho)}
            </p>
            <p className="mono text-sm">
              <span className="text-mute">ρ̂ на этой паре </span>
              {fmtRu(obs)}
            </p>
          </div>
        </div>
        <div className={cn("flex flex-col gap-5", dense ? "gap-3 p-3" : "p-4 sm:p-5")}>
          <div>
            <label htmlFor="mask-rho" className="label flex items-baseline justify-between">
              <span>Корреляция ρ между hr_max и копией</span>
              <span className="mono text-sm text-fg">{fmtRu(rho)}</span>
            </label>
            <input id="mask-rho" type="range" min={0} max={0.95} step={0.05} value={manual ? rho : effRho} onChange={(e) => (onUserInteract?.(), setRho(Number(e.target.value)))} className="rng mt-1" aria-valuetext={`ρ = ${fmtRu(effRho)}`} />
          </div>
          {manual && <div>
            <p className="label mb-2">Шаг маскировки</p>
            <Segmented
              label="Шаг маскировки"
              value={step}
              onChange={(v) => {
                setPlaying(false);
                setStep(v);
              }}
              options={[
                { value: 1, label: "1 · пара" },
                { value: 2, label: "2 · hr_max" },
                { value: 3, label: "3 · оба" },
              ]}
            />
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setPlaying(true);
              }}
              className="mono ml-2 mt-2 border hair px-3 py-2.5 text-[13px] hover:border-teal hover:text-teal"
            >
              ▶ Показать по шагам
            </button>
          </div>}
          <p className={cn("text-[14.5px] leading-snug", dense ? "min-h-0" : "min-h-[3.4em]")} aria-live="polite">
            {captions[effStep]}
          </p>
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <p className="label">Информация о hr_max, доступная модели</p>
              <p className="mono text-lg">{Math.round(info * 100)}%</p>
            </div>
            <div className="mt-2 h-3 bg-line/60" role="img" aria-label={`Доступно ${Math.round(info * 100)}%`}>
              <div className={cn("bar-fill h-full", effStep === 3 ? "bg-coral" : "bg-teal")} style={{ width: `${info * 100}%` }} />
            </div>
            {!dense && (
              <p className="mt-2 text-[13px] leading-snug text-mute">
                На шаге 2 через копию восстановимо <Term def="R² линейной связи двух стандартизованных величин равен квадрату коэффициента корреляции: ρ² = доля дисперсии одной величины, объяснимая другой.">ρ² = {fmtRu(effRho * effRho)}</Term> дисперсии hr_max. Поэтому индивидуальная перестановка одного из пары
                может занижать вклад группы.
              </p>
            )}
          </div>
          {manual && (
            <Btn variant="line" className="mt-auto self-start" onClick={() => openLab({ labData: "sim", rho, method: "PI", K: 2 })}>
              Проверить на модели в лаборатории →
            </Btn>
          )}
        </div>
      </div>
      <DemoBadge className={cn("border-x-0 border-b-0", dense && "py-1")} />
    </div>
  );
}

export function S02Problem() {
  return (
    <SectionFrame id="s02" num="02" en="The Problem" title="Рейтинг — это ещё не истина.">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-5">
          <div className="prose-ru lead">
            <p>
              После обучения модели специалисты часто изучают <Term def="Feature Importance — числовая оценка того, насколько каждый признак вносит вклад в работу модели по выбранному способу подсчёта.">Feature Importance</Term> — оценку важности признаков.
            </p>
            <p>Она помогает понять, какие переменные модель использует при прогнозировании.</p>
            <p>Но у этой оценки есть важная особенность: результат зависит не только от данных, но и от способа вычисления важности.</p>
            <p className="font-medium text-fg">Мы исследуем два источника возможного искажения.</p>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-7" delay={120}>
          <div className="grid gap-px border hair bg-line sm:grid-cols-2">
            {[
              { k: "A", t: "Cardinality bias", d: "Много значений → много порогов → завышенная оценка MDI", id: "s02-card" },
              { k: "B", t: "Correlation masking", d: "Похожие признаки → индивидуальная перестановка недооценивает вклад", id: "s02-corr" },
            ].map((c) => (
              <button key={c.k} type="button" onClick={() => scrollInside(c.id)} className="group bg-ink p-5 text-left transition-colors hover:bg-graph">
                <span className="mono text-4xl font-medium text-coral">{c.k}</span>
                <span className="font-display mt-4 block text-xl font-bold uppercase tracking-tight">{c.t}</span>
                <span className="mt-2 block text-[15px] text-mute">{c.d}</span>
                <span className="mono mt-4 block text-[13px] text-teal">смотреть ↓</span>
              </button>
            ))}
          </div>
        </Reveal>
      </div>

      {/* A */}
      <div id="s02-card" className="mt-20 scroll-mt-20 border-t hair pt-10 md:mt-28">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-4">
            <p className="label mb-3 text-coral">A · Cardinality bias</p>
            <h3 className="h-sub mb-5">Чем больше значений, тем больше шансов «угадать» разбиение.</h3>
            <div className="prose-ru text-[16.5px] text-[#cfd8de]">
              <p>
                Чем больше возможных значений имеет признак, тем больше потенциальных вариантов разделения данных доступно дереву решений.
              </p>
              <p>
                Из-за этого <Term def={TERM_GLOSSARY.mdi}>MDI</Term> может отдавать предпочтение признакам с высокой <Term def={TERM_GLOSSARY.cardinality}>кардинальностью</Term>, даже если они являются независимым шумом.
              </p>
            </div>
          </Reveal>
          <Reveal className="lg:col-span-8" delay={100}>
            <CardinalityDemo />
          </Reveal>
        </div>
      </div>

      {/* B */}
      <div id="s02-corr" className="mt-20 scroll-mt-20 border-t hair pt-10 md:mt-28">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
          <Reveal className="order-1 lg:order-2 lg:col-span-4">
            <p className="label mb-3 text-coral">B · Correlation masking</p>
            <h3 className="h-sub mb-5">Один из двух похожих признаков прикрывает другой.</h3>
            <div className="prose-ru text-[16.5px] text-[#cfd8de]">
              <p>Когда два признака содержат похожую информацию, модель может использовать любой из них.</p>
              <p>При перестановке только одного признака второй способен сохранить часть полезной информации.</p>
              <p>
                Поэтому индивидуальная <Term def={TERM_GLOSSARY.pi}>permutation importance</Term> может недооценивать вклад каждого из двух признаков.
              </p>
            </div>
          </Reveal>
          <Reveal className="order-2 lg:order-1 lg:col-span-8" delay={100}>
            <MaskingDemo />
          </Reveal>
        </div>
      </div>

      <Reveal>
        <blockquote className="mt-20 grid gap-6 border-y-2 border-fg py-10 md:mt-28 md:grid-cols-[auto_1fr] md:gap-12">
          <span className="mono text-6xl font-medium leading-none text-coral md:text-7xl" aria-hidden>
            ≠
          </span>
          <p className="font-display max-w-[36ch] text-[clamp(1.3rem,1rem+1.5vw,2.2rem)] font-bold leading-[1.25] tracking-tight">
            Feature Importance не равна причинности и не является прямой мерой медицинской значимости. Это оценка, которую необходимо интерпретировать с учётом метода и структуры данных.
          </p>
        </blockquote>
      </Reveal>
    </SectionFrame>
  );
}
