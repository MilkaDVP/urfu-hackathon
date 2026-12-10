// Слайды 08-A/B — PRACTICAL VALUE.
import { AuditTool } from "../sections/S08Audit";
import { cn } from "../utils/cn";
import { AutoHint, SlideFrame, Step, useAuto, useStage } from "./pres";

export function Slide08a({ active }: { active: boolean }) {
  const { phase, done } = useAuto([700, 1200], active);
  return (
    <SlideFrame
      code="08-A"
      en="Practical Value"
      title="Что делать, прежде чем доверять рейтингу?"
      wide
      hint={<AutoHint show={done}>Отметьте этапы — инструмент соберёт оставшиеся риски и рекомендации</AutoHint>}
    >
      <div className="grid h-full min-h-0 gap-[2.5vw] lg:grid-cols-[0.62fr_1.38fr]">
        <div className="flex min-h-0 flex-col justify-center">
          <Step at={1} phase={phase} className="space-y-[1.6vh] text-[15.5px] leading-snug text-[#cfd8de]">
            <p>Результат показывает, почему интерпретация машинного обучения должна включать проверку устойчивости объяснений.</p>
            <p className="text-mute">Пройдите пять этапов на примере любого модельного проекта. Это практика аудита, а не медицинский протокол.</p>
          </Step>
        </div>
        <Step at={2} phase={phase} className="min-h-0 self-center">
          <AuditTool dense />
        </Step>
      </div>
    </SlideFrame>
  );
}

export function Slide08b({ active }: { active: boolean }) {
  const { phase } = useAuto([700, 700, 700, 1100], active);
  const st = useStage();
  const cards = [
    ["При высокой кардинальности", "Не полагаться исключительно на MDI. Сравнивать результат с альтернативными оценками и шумовыми контрольными признаками."],
    ["При сильной корреляции", "Не делать вывод о незначимости признака только по его индивидуальной permutation importance. Проверять вклад группы."],
    ["При нестабильных рангах", "Показывать распределение результатов по повторным разбиениям, а не только один рейтинг."],
  ];
  return (
    <SlideFrame code="08-B" en="Practical Value" title="Три практики — до того, как доверять рейтингу.">
      <div className="flex h-full min-h-0 flex-col justify-center">
        <div className="grid gap-3 md:grid-cols-3">
          {cards.map(([t, d], i) => (
            <Step key={t} at={i + 1} phase={phase}>
              <div className={cn("h-full border hair bg-graph", st.compact ? "p-4" : "p-5")}>
                <p className="label mb-2 text-teal">{t}</p>
                <p className={st.compact ? "text-[14px] leading-snug" : "text-[16.5px] leading-snug"}>{d}</p>
              </div>
            </Step>
          ))}
        </div>
        <Step at={4} phase={phase} className={st.compact ? "mt-[1.8vh]" : "mt-[3vh]"}>
          <p className={cn("max-w-[80ch] border-l-2 border-fg pl-4 leading-snug text-[#cfd8de]", st.compact ? "text-[14px]" : "text-[16px]")}>
            Важность признаков не следует интерпретировать как причинность. Эти рекомендации — практика проверки устойчивости объяснений ML-моделей, а не универсальный медицинский протокол.
          </p>
        </Step>
      </div>
    </SlideFrame>
  );
}
