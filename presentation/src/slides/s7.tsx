// Слайды 07-A/B — VALIDATION.
import { BigStat } from "../components/ui";
import { VALIDATION } from "../data/real/facts";
import { Composition, Metrics, ValidationCompare } from "../sections/S07Validation";
import { openLab } from "../store/nav";
import { AutoHint, SlideFrame, Step, useAuto, useStage } from "./pres";

export function Slide07a({ active }: { active: boolean }) {
  const { phase, done } = useAuto([600, 1100, 1300], active);
  const st = useStage();
  return (
    <SlideFrame
      code="07-A"
      en="Validation"
      title="Проверка на другой структуре данных."
      hint={<AutoHint show={done}>Полусинтетический исход с заранее известным механизмом — сигнал отделён от шума</AutoHint>}
    >
      <div className="grid h-full min-h-0 content-center gap-[2.5vw] lg:grid-cols-[1fr_1.1fr]">
        <div className="self-center">
          <Step at={1} phase={phase} className={st.compact ? "space-y-2 text-[15px] leading-snug text-[#cfd8de]" : "space-y-3 text-[17px] leading-relaxed text-[#cfd8de]"}>
            <p>Отдельный эксперимент на объединённых данных четырёх центров UCI: на реальных клинических ковариатах формировался полусинтетический исход с заранее известным механизмом.</p>
            <p>Это позволило отделить признаки, которые действительно участвуют в формировании сигнала, от искусственных признаков без самостоятельного эффекта.</p>
          </Step>
          <Step at={1} phase={phase} className="mt-[3vh] grid grid-cols-4 gap-x-5 gap-y-5">
            <BigStat value={VALIDATION.records} label="Записей" />
            <BigStat value={VALIDATION.centers.length} label="Центра" />
            <BigStat value={VALIDATION.repeats} label="Повторов" accent="coral" />
            <BigStat value={VALIDATION.conditions} label="Комбинаций" accent="violet" />
          </Step>
        </div>
        <div className="flex min-h-0 flex-col justify-center gap-[2vh]">
          <Step at={2} phase={phase} className="border hair bg-graph p-4">
            <Composition />
          </Step>
          <Step at={3} phase={phase} className="border hair bg-graph p-4">
            <p className="label mb-2 text-violet">Другие уровни факторов — не путать с основным протоколом</p>
            <dl className="mono grid grid-cols-2 gap-x-6 gap-y-2 text-[14px]">
              <div>
                <dt className="label">Кардинальность K</dt>
                <dd>2 · 16 · непрерывный</dd>
              </div>
              <div>
                <dt className="label">Корреляция ρ</dt>
                <dd>0 · 0,50 · 0,95</dd>
              </div>
            </dl>
          </Step>
        </div>
      </div>
    </SlideFrame>
  );
}

export function Slide07b({ active }: { active: boolean }) {
  const { phase, done } = useAuto([900, 1300], active);
  return (
    <SlideFrame
      code="07-B"
      en="Validation"
      title="Отличия постановки и метрики."
      hint={
        <div className="flex items-center justify-between gap-4">
          <AutoHint show={done}>Метрики строятся из CSV ноутбука; без файла панель пустая — числа не выдуманы</AutoHint>
          <button type="button" onClick={() => openLab({ labData: "sim", method: "PI", piMode: "joint", rho: 0.9 })} className="mono border border-teal px-3 py-1.5 text-[12.5px] text-teal hover:bg-teal/10">
            Механизм в симуляторе →
          </button>
        </div>
      }
    >
      <div className="grid h-full min-h-0 content-center items-start gap-[2vw] lg:grid-cols-[0.9fr_1.1fr]">
        <Step at={1} phase={phase} className="min-w-0">
          <ValidationCompare dense />
        </Step>
        <Step at={2} phase={phase} className="min-w-0">
          <Metrics dense />
        </Step>
      </div>
    </SlideFrame>
  );
}
