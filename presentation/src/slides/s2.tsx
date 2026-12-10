// Слайды 02-A/B/C — THE PROBLEM.
import { useState } from "react";
import { Term } from "../components/ui";
import { TERM_GLOSSARY } from "../data/real/facts";
import { CardinalityDemo, MaskingDemo } from "../sections/S02Problem";
import { goToSlideById, openLab } from "../store/nav";
import { cn } from "../utils/cn";
import { AutoHint, SlideFrame, Step, useAuto, useStage } from "./pres";

export function Slide02a({ active }: { active: boolean }) {
  const { phase, done } = useAuto([700, 800, 800, 1100], active);
  const st = useStage();
  return (
    <SlideFrame code="02-A" en="The Problem" title="Рейтинг — это ещё не истина.">
      <div className="grid h-full min-h-0 content-center gap-[3vw] lg:grid-cols-[1fr_1.05fr]">
        <div className="min-w-0 self-center">
          <Step at={1} phase={phase} className={cn("space-y-[1.8vh] text-[#cfd8de]", st.compact ? "text-[16px] leading-snug" : "text-[19px] leading-relaxed")}>
            <p>
              После обучения модели специалисты часто изучают <Term def="Feature Importance — числовая оценка того, насколько каждый признак вносит вклад в работу модели по выбранному способу подсчёта.">Feature Importance</Term> — оценку важности признаков. Она помогает понять, какие переменные модель использует при прогнозировании.
            </p>
            <p>Но у этой оценки есть важная особенность: результат зависит не только от данных, но и от способа вычисления важности.</p>
            <p className="font-medium text-fg">Мы исследуем два источника возможного искажения.</p>
          </Step>
          <Step at={4} phase={phase}>
            <p className={cn("mt-[3vh] border-l-2 border-fg pl-4 font-display font-bold uppercase leading-snug tracking-tight", st.compact ? "text-[17px]" : "text-[22px]")}>
              Feature Importance ≠ причинность и ≠ мера медицинской значимости.
            </p>
          </Step>
        </div>
        <div className="grid min-h-0 content-center gap-3">
          <Step at={2} phase={phase}>
            <button type="button" onClick={() => goToSlideById("02b")} className="group block w-full border hair bg-graph p-5 text-left transition-colors hover:border-coral">
              <span className="mono text-4xl font-medium text-coral">A</span>
              <span className="font-display mt-2 block text-xl font-bold uppercase tracking-tight">Cardinality bias</span>
              <span className="mt-1.5 block text-[15px] text-mute">Много значений → много порогов → завышенная оценка MDI у шума</span>
              <span className="mono mt-3 block text-[13px] text-teal">смотреть →</span>
            </button>
          </Step>
          <Step at={3} phase={phase}>
            <button type="button" onClick={() => goToSlideById("02c")} className="group block w-full border hair bg-graph p-5 text-left transition-colors hover:border-coral">
              <span className="mono text-4xl font-medium text-coral">B</span>
              <span className="font-display mt-2 block text-xl font-bold uppercase tracking-tight">Correlation masking</span>
              <span className="mt-1.5 block text-[15px] text-mute">Похожие признаки → индивидуальная перестановка недооценивает вклад</span>
              <span className="mono mt-3 block text-[13px] text-teal">смотреть →</span>
            </button>
          </Step>
          <AutoHint show={done}>Листайте дальше — оба механизма с анимацией</AutoHint>
        </div>
      </div>
    </SlideFrame>
  );
}

export function Slide02b({ active }: { active: boolean }) {
  const { phase, done } = useAuto([500, 1700, 1400], active);
  return (
    <SlideFrame
      code="02-B"
      en="The Problem · A"
      title="Чем больше значений, тем больше шансов «угадать» разбиение."
      hint={
        <div className="flex items-center justify-between gap-4">
          <AutoHint show={done}>Откройте лабораторию и сравните MDI с другими методами</AutoHint>
          <button type="button" onClick={() => openLab({ labData: "sim", method: "MDI", K: 64, rho: 0 })} className="mono border border-teal px-3 py-1.5 text-[12.5px] text-teal hover:bg-teal/10">
            Проверить в лаборатории →
          </button>
        </div>
      }
    >
      <div className="flex h-full min-h-0 flex-col">
        <Step at={1} phase={phase} className="min-h-0 flex-1">
          <CardinalityDemo stagger />
        </Step>
        <Step at={2} phase={phase} className="mt-3">
          <p className="max-w-[90ch] border-l-2 border-coral bg-surf px-4 py-2.5 text-[15.5px] leading-snug">
            Метка и шум не связаны, но чем больше порогов доступно, тем лучшее <em>случайное</em> разбиение находит дерево. Поэтому <Term def={TERM_GLOSSARY.mdi}>MDI</Term> может отдавать предпочтение признакам с высокой{" "}
            <Term def={TERM_GLOSSARY.cardinality}>кардинальностью</Term>, даже если они являются независимым шумом.
          </p>
        </Step>
      </div>
    </SlideFrame>
  );
}

export function Slide02c({ active }: { active: boolean }) {
  const [tookOver, setTookOver] = useState(false);
  const { phase, done, cancel } = useAuto([1300, 1200, 1200, 1500, 1400], active);
  const st = useStage();
  return (
    <SlideFrame
      code="02-C"
      en="The Problem · B"
      title="Один из двух похожих признаков прикрывает другой."
      hint={
        <AutoHint show={done || tookOver}>
          {tookOver ? "Сценарий остановлен — управление у вас" : "Подвигайте ползунок ρ или шаги — сценарий остановится"} · <button type="button" className="text-fg underline underline-offset-4" onClick={() => openLab({ labData: "sim", method: "PI", rho: 0.9 })}>проверить на модели →</button>
        </AutoHint>
      }
    >
      <div className={cn("grid h-full min-h-0 gap-4", st.compact ? "" : "lg:grid-cols-[1.6fr_1fr]")}>
        <Step at={0} phase={phase} className="min-h-0">
          <MaskingDemo
            dense={st.compact}
            autoPhase={tookOver ? null : phase}
            onUserInteract={() => {
              setTookOver(true);
              cancel();
            }}
          />
        </Step>
        <div className="flex min-h-0 flex-col justify-center gap-[1.8vh]">
          <Step at={1} phase={phase} className={cn("text-[#cfd8de] leading-snug", st.compact ? "text-[14.5px]" : "text-[16.5px]")}>
            <p>Когда два признака содержат похожую информацию, модель может использовать любой из них.</p>
          </Step>
          <Step at={3} phase={phase} className={cn("text-[#cfd8de] leading-snug", st.compact ? "text-[14.5px]" : "text-[16.5px]")}>
            <p>При перестановке только одного признака второй сохраняет часть полезной информации — индивидуальная оценка падает не до нуля.</p>
          </Step>
          <Step at={4} phase={phase}>
            <p className="border-l-2 border-coral bg-surf px-4 py-2.5 text-[15.5px] leading-snug">
              Поэтому индивидуальная <Term def={TERM_GLOSSARY.pi}>permutation importance</Term> может недооценивать вклад каждого из двух признаков. Совместная перестановка пары показывает вклад группы целиком.
            </p>
          </Step>
        </div>
      </div>
    </SlideFrame>
  );
}
