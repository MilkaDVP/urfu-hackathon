// Слайды 04-A/B/C/D — EXPERIMENT DESIGN.
import { Term } from "../components/ui";
import { TERM_GLOSSARY } from "../data/real/facts";
import { ExperimentA, ExperimentB, Matrix, Methods } from "../sections/S04Design";
import { openCellInLab } from "../store/nav";
import { cn } from "../utils/cn";
import { AutoHint, SlideFrame, Step, useAuto, useStage } from "./pres";

export function Slide04a({ active }: { active: boolean }) {
  const { phase, done } = useAuto([500, 1500, 1200], active);
  return (
    <SlideFrame
      code="04-A"
      en="Experiment Design"
      title="Мы изменили структуру признаков, а не исходные измерения."
      hint={
        <div className="flex items-center justify-between gap-4">
          <AutoHint show={done}>Исходные данные пациентов одинаковы во всех вариантах — меняется только шум</AutoHint>
        </div>
      }
    >
      <div className="flex h-full min-h-0 flex-col">
        <Step at={1} phase={phase} className="min-h-0 flex-1">
          <ExperimentA split={1} stagger />
        </Step>
        <Step at={2} phase={phase} className="mt-3">
          <p className="max-w-[90ch] border-l-2 border-teal bg-surf px-4 py-2.5 text-[15.5px] leading-snug">
            Первое воздействие — <Term def={TERM_GLOSSARY.cardinality}>кардинальность</Term> независимого случайного шума: K = 2, 8, 64. Сумма и значения thalach у 303 пациентов при этом не меняются — добавляется только новый столбец.
          </p>
        </Step>
      </div>
    </SlideFrame>
  );
}

export function Slide04b({ active }: { active: boolean }) {
  const { done } = useAuto([6200], active);
  const st = useStage();
  return (
    <SlideFrame
      code="04-B"
      en="Experiment Design"
      title="Копия thalach с управляемой корреляцией."
      hint={<AutoHint show={done}>Второе воздействие — ρ между thalach и копией: 0 · 0,5 · 0,9. Ползунок уже ваш</AutoHint>}
    >
      <div className={cn("h-full min-h-0", st.compact ? "" : "")}>
        <ExperimentB split={1} auto active dense />
      </div>
    </SlideFrame>
  );
}

export function Slide04c({ active }: { active: boolean }) {
  const { phase, done } = useAuto([700, 1100], active);
  return (
    <SlideFrame
      code="04-C"
      en="Experiment Design"
      title="Матрица 3 × 3 · девять условий."
      hint={
        <div className="flex items-center justify-between gap-4">
          <AutoHint show={done}>Нажмите ячейку — откроются данные; «Открыть в лаборатории» вернёт вас на этот слайд</AutoHint>
          <button type="button" onClick={() => openCellInLab(5)} className="mono border border-teal px-3 py-1.5 text-[12.5px] text-teal hover:bg-teal/10">
            Пример: E05 в лаборатории →
          </button>
        </div>
      }
    >
      <Step at={1} phase={phase} className="h-full min-h-0">
        <Matrix dense />
      </Step>
    </SlideFrame>
  );
}

export function Slide04d({ active }: { active: boolean }) {
  const { done } = useAuto([1600], active);
  return (
    <SlideFrame
      code="04-D"
      en="Experiment Design"
      title="Три метода оценки важности."
      hint={<AutoHint show={done}>Мы не объявляем один метод универсально правильным — они отвечают на разные вопросы</AutoHint>}
    >
      <div className="flex h-full min-h-0 flex-col justify-center">
        <Methods dense stagger />
      </div>
    </SlideFrame>
  );
}
