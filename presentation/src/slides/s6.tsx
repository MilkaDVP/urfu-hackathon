// Слайды 06-A..E — RESULTS.
import { useState } from "react";
import { Segmented, Term } from "../components/ui";
import { D_SUMMARY, verdict } from "../data/real/facts";
import { Result01, Result02, Result03Card } from "../sections/S06Results";
import { goToSlideById, openLab } from "../store/nav";
import type { Target } from "../store/store";
import { cn } from "../utils/cn";
import { AutoHint, SlideFrame, Step, useAuto, useStage } from "./pres";
import { fmtTrim } from "../components/ui";

export function Slide06a({ active }: { active: boolean }) {
  const { phase, done } = useAuto([700, 700, 700], active);
  const cards = [
    { id: "06b", k: "01", t: "Cardinality", d: "Случайный признак может получить незаслуженно высокую оценку MDI при увеличении количества возможных значений." },
    { id: "06c", k: "02", t: "Correlation", d: "Коррелированные признаки могут маскировать индивидуальную важность друг друга." },
    { id: "06d", k: "03", t: "Interaction", d: "Какой из двух эффектов сильнее меняет рейтинг? Распределения по 30 повторам и критерий команды." },
  ];
  return (
    <SlideFrame code="06-A" en="Results" title="Что мы обнаружили?">
      <div className="flex h-full min-h-0 flex-col justify-center">
        <p className="mb-[3vh] max-w-[70ch] text-[17px] leading-relaxed text-[#cfd8de]">
          Мы сравнили три метода оценки важности на одних и тех же разбиениях — и смотрели не только на оценки, но и на ранги. Вместо одного случайного результата — распределения по повторным разбиениям.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          {cards.map((c, i) => (
            <Step key={c.id} at={i + 1} phase={phase}>
              <button type="button" onClick={() => goToSlideById(c.id)} className="group block h-full w-full border hair bg-graph p-5 text-left transition-colors hover:border-coral">
                <span className="mono text-3xl font-medium text-coral">{c.k}</span>
                <span className="font-display mt-2 block text-xl font-bold uppercase tracking-tight">{c.t}</span>
                <span className="mt-2 block text-[14.5px] leading-snug text-mute">{c.d}</span>
                <span className="mono mt-3 block text-[13px] text-teal">к результату →</span>
              </button>
            </Step>
          ))}
        </div>
        <AutoHint show={done}>Третий результат — честный: универсального победителя нет</AutoHint>
      </div>
    </SlideFrame>
  );
}

function TargetSwitch({ target, setTarget }: { target: Target; setTarget: (t: Target) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="label">Постановка</span>
      <Segmented label="Постановка" size="sm" value={target} onChange={setTarget} options={[{ value: "diagnosis", label: "diagnosis" }, { value: "simulated", label: "simulated" }]} />
    </div>
  );
}

export function Slide06b({ active }: { active: boolean }) {
  const [target, setTarget] = useState<Target>("diagnosis");
  const { phase, done } = useAuto([700, 1500], active);
  return (
    <SlideFrame
      code="06-B"
      en="Results · 01"
      title="Cardinality: шум получает незаслуженную оценку MDI."
      right={<TargetSwitch target={target} setTarget={setTarget} />}
      hint={<AutoHint show={done}>Без CSV панель честная и пустая — механизм видно в симуляторе</AutoHint>}
    >
      <div className="flex h-full min-h-0 flex-col justify-center gap-[2vh]">
        <Step at={1} phase={phase} className="max-w-[85ch] text-[16.5px] leading-snug text-[#cfd8de]">
          <p>Средняя оценка шума, его ранг и изменение между уровнями кардинальности — на одних и тех же разбиениях, для трёх методов.</p>
        </Step>
        <Step at={2} phase={phase} className="min-h-0">
          <Result01 target={target} />
        </Step>
        <Step at={2} phase={phase}>
          <button type="button" onClick={() => openLab({ labData: "sim", method: "MDI", K: 64, rho: 0 })} className="mono border border-teal px-3 py-1.5 text-[12.5px] text-teal hover:bg-teal/10">
            Увидеть механизм в симуляторе →
          </button>
        </Step>
      </div>
    </SlideFrame>
  );
}

export function Slide06c({ active }: { active: boolean }) {
  const [target, setTarget] = useState<Target>("diagnosis");
  const { phase, done } = useAuto([700, 1500], active);
  return (
    <SlideFrame
      code="06-C"
      en="Results · 02"
      title="Correlation: признаки маскируют важность друг друга."
      right={<TargetSwitch target={target} setTarget={setTarget} />}
      hint={<AutoHint show={done}>Совместная перестановка пары показывает вклад группы целиком</AutoHint>}
    >
      <div className="flex h-full min-h-0 flex-col justify-center gap-[2vh]">
        <Step at={1} phase={phase} className="max-w-[85ch] text-[16.5px] leading-snug text-[#cfd8de]">
          <p>Оценка исходного признака, его копии, результат индивидуальной и совместной перестановки при ρ = 0 · 0,5 · 0,9.</p>
        </Step>
        <Step at={2} phase={phase} className="min-h-0">
          <Result02 target={target} />
        </Step>
        <Step at={2} phase={phase}>
          <button type="button" onClick={() => openLab({ labData: "sim", method: "PI", piMode: "joint", rho: 0.9 })} className="mono border border-teal px-3 py-1.5 text-[12.5px] text-teal hover:bg-teal/10">
            Сравнить перестановки в симуляторе →
          </button>
        </Step>
      </div>
    </SlideFrame>
  );
}

export function Slide06d({ active }: { active: boolean }) {
  const { phase, done } = useAuto([900, 1100, 1300], active);
  const vd = verdict(D_SUMMARY.diagnosis);
  const vs = verdict(D_SUMMARY.simulated);
  const st = useStage();
  return (
    <SlideFrame
      code="06-D"
      en="Results · 03"
      title="Interaction: какой эффект сильнее?"
      hint={
        <Step at={3} phase={phase} as="p" className="mt-1">
          <span className={cn("text-[15px] font-medium", vd.established || vs.established ? "text-teal" : "text-coral")}>
            Критерий команды (|медиана| ≥ 1 место и ≥ 75% повторов в одном направлении) не выполнен ни для diagnosis, ни для simulated. Преимущество одного эффекта над другим не установлено — показываем честно.
          </span>
        </Step>
      }
    >
      <div className="flex h-full min-h-0 flex-col">
        <p className={cn("mb-[1.6vh] max-w-[88ch] text-mute", st.compact ? "text-[13.5px] leading-snug" : "text-[15px] leading-snug")}>
          Парный контраст <Term def="D — парный контраст изменений ранга для двух эффектов (кардинальность и корреляция). Точное определение и знак — по протоколу команды; в материалах приведены только итоговые значения.">D</Term> между эффектами, по 30 повторам: медиана, Q1–Q3, число положительных, отрицательных и нулевых повторов.
        </p>
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
          <Step at={1} phase={phase} className="min-h-0">
            <Result03Card target="diagnosis" dense />
          </Step>
          <Step at={2} phase={phase} className="min-h-0">
            <Result03Card target="simulated" dense />
          </Step>
        </div>
      </div>
      {done && <span className="sr-only">медиана diagnosis {fmtTrim(D_SUMMARY.diagnosis.median)}, simulated {fmtTrim(D_SUMMARY.simulated.median)}</span>}
    </SlideFrame>
  );
}

export function Slide06e({ active }: { active: boolean }) {
  const { phase } = useAuto([500], active);
  const st = useStage();
  return (
    <SlideFrame code="06-E" en="Results" wide>
      <div className="flex h-full min-h-0 flex-col justify-center">
        <Step at={1} phase={phase}>
          <p className="label mb-[2.5vh] text-coral">Научная оговорка</p>
          <p className={cn("font-display max-w-[30ch] font-bold leading-[1.1] tracking-tight", st.compact ? "text-[clamp(1.6rem,5vh,2.6rem)]" : "text-[clamp(2rem,7vh,4rem)]")}>
            Мы не обнаружили универсального победителя. Мы показали, что структура признаков и метод оценки могут менять интерпретацию модели.
          </p>
          <p className={cn("mt-[3vh] max-w-[60ch] text-mute", st.compact ? "text-[14.5px]" : "text-[16px]")}>Это важный результат, а не недостаток: рейтинг важности — оценка, зависящая от метода и структуры данных.</p>
        </Step>
      </div>
    </SlideFrame>
  );
}
