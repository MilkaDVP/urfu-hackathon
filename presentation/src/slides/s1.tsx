// Слайд 01 — THE HOOK.
import { Btn } from "../components/ui";
import { TEAM } from "../content/sections";
import { HookDemo, HookQuestion } from "../sections/S01Hook";
import { goToSlide, openLab } from "../store/nav";
import { SlideFrame, useStage } from "./pres";

export function Slide01({ active }: { active: boolean }) {
  const st = useStage();
  return (
    <SlideFrame code="01" en="The Hook · Можно ли обмануть рейтинг?" wide>
      <div className="grid h-full min-h-0 items-center gap-[3vw] lg:grid-cols-[1.08fr_0.92fr]">
        <div className="min-w-0">
          <h1
            className={`font-display font-bold leading-[1.05] tracking-[-0.02em] text-balance ${st.compact ? "text-[clamp(1.7rem,4.6vh,2.7rem)]" : "text-[clamp(2rem,6vh,3.9rem)]"}`}
            style={{ wordSpacing: "0.08em" }}
          >
            <span className="text-[#c9d3d9]">Мы не изменили ни одного медицинского показателя.</span>{" "}
            Но рейтинг важности признаков <span className="text-coral">изменился.</span>
          </h1>
          <p className={`mt-[2.2vh] max-w-[46ch] text-[#d3dbe0] ${st.compact ? "text-[15.5px] leading-snug" : "text-lg leading-relaxed"}`}>
            Исследуем, как кардинальность и корреляция могут искажать интерпретацию машинного обучения.
          </p>
          <p className={`mt-[1.6vh] max-w-[52ch] text-mute ${st.compact ? "text-[13.5px]" : "text-[15px]"}`}>
            Мы добавили искусственные признаки в медицинские данные. Они не добавили новой информации о пациентах. Но оценки важности изменились. Почему?
          </p>
          <div className={`flex flex-wrap items-center gap-3 ${st.compact ? "mt-[2.4vh]" : "mt-[3.4vh]"}`}>
            <Btn onClick={() => goToSlide(1)}>Войти в эксперимент →</Btn>
            <Btn variant="ghost" onClick={() => openLab({ labData: "sim" })}>
              Сразу в лабораторию
            </Btn>
          </div>
          <div className={`grid gap-1 border-t hair pt-3 sm:grid-cols-3 ${st.compact ? "mt-[2.2vh]" : "mt-[4vh]"}`}>
            <p className="mono text-[13px] font-medium tracking-wide">{TEAM.name}</p>
            <p className="mono text-[13px] text-mute">{TEAM.org}</p>
            <p className="mono text-[13px] text-mute sm:text-right">{TEAM.tag}</p>
          </div>
          {st.compact && (
            <div className="mt-[2.2vh]">
              <HookQuestion dense />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <HookDemo dense active={active} showQuestion={!st.compact} />
        </div>
      </div>
    </SlideFrame>
  );
}
