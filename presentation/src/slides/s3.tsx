// Слайды 03-A/B — THE DATA.
import { BigStat, Term } from "../components/ui";
import { diagnosisCounts, missingCounts, thalachStats } from "../data/real/cleveland";
import { CLEVELAND_PROTOCOL as P, TERM_GLOSSARY, UCI_LINK } from "../data/real/facts";
import { PatientRecord, ThalachHist } from "../sections/S03Data";
import { cn } from "../utils/cn";
import { SlideFrame, Step, useAuto, useStage } from "./pres";
import { fmtRu } from "../components/ui";

const FLOW = [
  { t: "UCI Cleveland data", s: "303 пациента · 13 признаков", c: "border-teal text-teal" },
  { t: "Random Forest", s: "300 деревьев", c: "border-fg text-fg" },
  { t: "Feature Importance", s: "MDI · PI · MDI-OOB", c: "border-violet text-violet" },
  { t: "Ranking comparison", s: "ранг thalach между условиями", c: "border-coral text-coral" },
];

export function Slide03a({ active }: { active: boolean }) {
  const { phase, done } = useAuto([600, 900, 1300], active);
  const st = useStage();
  return (
    <SlideFrame
      code="03-A"
      en="The Data"
      title="Мы проверяли гипотезу на медицинских данных."
      hint={<p className={cn("label", done ? "anim-fade-in text-teal" : "text-transparent")}>Открытый набор UCI Heart Disease — Cleveland · {diagnosisCounts.none} без заболевания / {diagnosisCounts.disease} с заболеванием</p>}
    >
      <div className="grid h-full min-h-0 gap-[2.5vw] lg:grid-cols-[0.95fr_1.05fr]">
        <div className="flex min-h-0 flex-col justify-center">
          <Step at={1} phase={phase} className={cn("text-[#cfd8de]", st.compact ? "space-y-2 text-[15px] leading-snug" : "space-y-3 text-[17px] leading-relaxed")}>
            <p>
              Для основного эксперимента мы использовали открытый набор{" "}
              <a className="text-teal underline underline-offset-4" href={UCI_LINK} target="_blank" rel="noopener noreferrer">
                UCI Heart Disease — Cleveland
              </a>
              : {P.patients} пациента, {P.features} исходных клинических признаков и информация о наличии заболевания.
            </p>
            <p>
              Мы обучали Random Forest и изучали, как меняется место максимальной ЧСС при нагрузке — <span className="mono text-teal">thalach</span> — в рейтинге важности.
            </p>
          </Step>
          <Step at={1} phase={phase} className={cn("grid grid-cols-3 gap-x-5", st.compact ? "mt-[2.5vh] gap-y-5" : "mt-[3.5vh] gap-y-7")}>
            <BigStat value={P.patients} label="Patients" />
            <BigStat value={P.features} label="Original features" />
            <BigStat value={P.trees} label="Trees" />
            <BigStat value={P.repeats} label="Repeats" note="стратифицированные разбиения" />
            <BigStat value={P.conditions} label="Conditions" accent="coral" note="3 × 3" />
            <BigStat value={P.methods} label="Methods" accent="violet" />
          </Step>
        </div>
        <div className="flex min-h-0 flex-col justify-center gap-[2vh]">
          <Step at={2} phase={phase} className="border hair bg-graph p-4">
            <p className="label mb-2">Реальные данные файла · thalach, уд/мин</p>
            <ThalachHist />
            <p className="mt-2 text-[12.5px] leading-snug text-mute">
              {thalachStats.min}–{thalachStats.max} уд/мин, среднее {fmtRu(thalachStats.mean, 1)}. Пропуски в файле: {missingCounts.map((m) => `${m.f} — ${m.n}`).join(", ")}.
            </p>
          </Step>
          <Step at={3} phase={phase}>
            <ol className="grid grid-cols-4 gap-px border hair bg-line" aria-label="Схема эксперимента">
              {FLOW.map((f, i) => (
                <li key={f.t} className="bg-ink p-3">
                  <p className="mono mb-1.5 text-[11px] text-mute">0{i + 1}</p>
                  <p className={cn("font-display border-l-2 pl-2 text-[14.5px] font-bold uppercase leading-tight tracking-tight", f.c)}>{f.t}</p>
                  <p className="mt-1 pl-2.5 text-[12.5px] leading-tight text-mute">{f.s}</p>
                </li>
              ))}
            </ol>
          </Step>
        </div>
      </div>
    </SlideFrame>
  );
}

export function Slide03b({ active }: { active: boolean }) {
  const { phase, done } = useAuto([800, 1400], active);
  const st = useStage();
  return (
    <SlideFrame
      code="03-B"
      en="The Data"
      title="Одна запись — вся структура эксперимента."
      hint={<p className={cn("label", done ? "anim-fade-in text-teal" : "text-transparent")}>Переключайте записи стрелками в карточке — роли полей сохраняются</p>}
    >
      <div className="grid h-full min-h-0 gap-[2.5vw] lg:grid-cols-[1.35fr_1fr]">
        <Step at={1} phase={phase} className="min-h-0">
          <PatientRecord dense={st.compact} />
        </Step>
        <div className="flex min-h-0 flex-col justify-center gap-[1.8vh]">
          <Step at={2} phase={phase} className="space-y-[1.6vh]">
            <div className="border hair bg-graph p-4">
              <p className="label mb-2 text-violet">Почему thalach?</p>
              <p className="text-[15px] leading-snug text-[#cfd8de]">
                <span className="mono text-teal">thalach</span> — точка отсчёта для анализа изменения ранга: именно его искусственная копия создаётся в эксперименте B, и именно его место в рейтинге сравнивается между условиями. Это методологический выбор, а не утверждение о «главном биомаркере».
              </p>
            </div>
            <div className="border hair bg-graph p-4">
              <p className="label mb-2">Термины</p>
              <p className="text-[15px] leading-snug text-[#cfd8de]">
                <Term def={TERM_GLOSSARY.cardinality}>Кардинальность</Term> — число различных значений признака. <Term def={TERM_GLOSSARY.oobTerm}>Out-of-bag</Term> — наблюдения, не попавшие в выборку конкретного дерева.
              </p>
            </div>
          </Step>
        </div>
      </div>
    </SlideFrame>
  );
}
