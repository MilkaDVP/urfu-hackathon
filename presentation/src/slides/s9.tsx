// Слайды 09-A/B — OPEN SCIENCE + ФИНАЛ.
import { TEAM } from "../content/sections";
import { LimitsList, OpenTiles } from "../sections/S09Open";
import { goToSlide, openLab } from "../store/nav";
import { cn } from "../utils/cn";
import { SlideFrame, Step, useAuto, useStage } from "./pres";

export function Slide09a({ active }: { active: boolean }) {
  const { phase, done } = useAuto([800, 1400], active);
  return (
    <SlideFrame
      code="09-A"
      en="Open Science"
      title="Результат должен быть воспроизводимым."
      hint={<p className={cn("label", done ? "anim-fade-in text-teal" : "text-transparent")}>Ссылки, не переданные в материалах, не выдуманы — их можно вставить в поля и они сохранятся в браузере</p>}
    >
      <div className="grid h-full min-h-0 content-center gap-[2.5vw] lg:grid-cols-[1.25fr_1fr]">
        <Step at={1} phase={phase} className="min-w-0 self-center">
          <OpenTiles />
        </Step>
        <Step at={2} phase={phase} className="min-w-0 self-center">
          <div className="[&>div]:border-t-0 [&>div]:pt-0">
            <LimitsList />
          </div>
        </Step>
      </div>
    </SlideFrame>
  );
}

export function Slide09b({ active }: { active: boolean }) {
  const { phase } = useAuto([1100, 1400], active);
  const st = useStage();
  return (
    <SlideFrame code="09-B" en="Финал" wide>
      <div className="flex h-full min-h-0 flex-col justify-center">
        <Step at={1} phase={phase}>
          <h3
            className={cn("font-display font-extrabold uppercase leading-[0.97] tracking-[-0.03em]", st.compact ? "text-[clamp(2.2rem,9vh,4.5rem)]" : "text-[clamp(2.6rem,12vh,7rem)]")}
            style={{ wordSpacing: "0.06em" }}
          >
            Don't trust the rank. <span className="text-teal">Test it.</span>
          </h3>
        </Step>
        <Step at={2} phase={phase} className="mt-[3.5vh] grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className={cn("leading-snug text-[#d6dde2]", st.compact ? "text-[16px]" : "text-[19px]")}>
              Не принимайте рейтинг важности на веру. Проверяйте, насколько он устойчив к структуре данных и выбранному методу оценки.
            </p>
            <div className="mt-[2.6vh] flex flex-wrap gap-3">
              <button type="button" onClick={() => openLab({ labData: "sim" })} className="mono bg-teal px-5 py-3 text-sm font-medium text-ink hover:bg-[#7ae6d5]">
                Вернуться в лабораторию
              </button>
              <button type="button" onClick={() => goToSlide(0)} className="mono border hair px-5 py-3 text-sm hover:border-fg">
                ↑ В начало
              </button>
            </div>
          </div>
          <p className={cn("font-display border-l-2 border-coral pl-5 leading-snug text-[#d6dde2]", st.compact ? "text-[15.5px]" : "text-[18px]")}>
            Вы только что изменили один искусственный признак. Медицинские данные остались прежними. Но объяснение модели изменилось. Теперь вопрос не в том, насколько красивый рейтинг нам показала модель. Вопрос в том, можем ли мы ему доверять.
          </p>
        </Step>
        <div className={cn("grid gap-2 border-t hair pt-3 sm:grid-cols-3", st.compact ? "mt-[3vh]" : "mt-[4.5vh]")}>
          <p className="mono text-[13px] font-medium tracking-wide">{TEAM.name}</p>
          <p className="mono text-[13px] text-mute">{TEAM.org}</p>
          <p className="mono text-[13px] text-mute sm:text-right">{TEAM.tag}</p>
        </div>
      </div>
    </SlideFrame>
  );
}
