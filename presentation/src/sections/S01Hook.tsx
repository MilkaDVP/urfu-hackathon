import { useEffect, useMemo, useRef, useState } from "react";
import { DemoBadge, Btn, Legend, Segmented } from "../components/ui";
import { RankingChart, type RankItem } from "../charts/RankingChart";
import { rank, simulate } from "../sim/simulator";
import { TEAM } from "../content/sections";
import { goTo } from "../store/nav";
import { useUi } from "../store/store";
import { cn } from "../utils/cn";

const SEED = 1;
const STEPS = [
  { title: "Исходные условия", cap: "Только исходные признаки. Случайного шума в данных нет." },
  { title: "Добавлен RANDOM NOISE · K = 2", cap: "Шум — случайный признак из двух значений. Информации о метке он не содержит." },
  { title: "RANDOM NOISE · K = 64", cap: "Тот же шум, но с 64 возможными значениями. Пациенты и их измерения — те же." },
];

/** Прибор с демонстрационным рейтингом: используется и на первом экране Explore, и на слайде 01. */
export function HookDemo({ dense = false, showQuestion = true, active = true }: { dense?: boolean; showQuestion?: boolean; active?: boolean }) {
  const [data, setData] = useState<RankItem[][] | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const started = useRef(false);
  const mode = useUi((s) => s.mode);

  // расчёт демонстрационных рейтингов (синтетика, MDI) — после первой отрисовки
  useEffect(() => {
    const t = window.setTimeout(() => {
      const a = rank(simulate(SEED, 2, 0, "none"), "MDI");
      const b = rank(simulate(SEED, 2, 0, "noise"), "MDI");
      const c = rank(simulate(SEED, 64, 0, "noise"), "MDI");
      setData([a, b, c]);
    }, 40);
    return () => window.clearTimeout(t);
  }, []);

  // автопроигрыш при первом показе (только когда слайд активен)
  useEffect(() => {
    if (!data || started.current || !active) return;
    started.current = true;
    const t = window.setTimeout(() => setPlaying(true), mode === "present" ? 900 : 1400);
    return () => window.clearTimeout(t);
  }, [data, mode, active]);

  // «Повторить анимацию» (R / кнопка ↻ в панели презентации)
  const replayToken = useUi((s) => s.replayToken);
  const seenToken = useRef(replayToken);
  useEffect(() => {
    if (seenToken.current !== replayToken && active) {
      seenToken.current = replayToken;
      setStep(0);
      setPlaying(true);
    }
  }, [replayToken, active]);

  useEffect(() => {
    if (!playing) return;
    if (step >= 2) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStep((s) => s + 1), 2300);
    return () => window.clearTimeout(t);
  }, [playing, step]);

  const domain = useMemo<[number, number]>(() => {
    if (!data) return [0, 1];
    return [0, Math.max(...data.flat().map((d) => d.value)) * 1.06];
  }, [data]);

  const items = data ? data[step] : null;
  const baseline = useMemo(() => {
    if (!data || step === 0) return null;
    return Object.fromEntries(data[step - 1].map((d) => [d.key, d.rank]));
  }, [data, step]);

  const noiseNow = items?.find((i) => i.key === "noise");
  const noisePrev = data && step > 0 ? data[step - 1].find((i) => i.key === "noise") : undefined;

  return (
    <div className={cn("min-w-0", dense && "text-[15px]")}>
            <div className={cn("border hair bg-graph", dense && "p-0")}>
              <div className="flex items-center justify-between gap-3 border-b hair px-4 py-2.5">
                <p className="label text-fg">Feature ranking · MDI</p>
                <p className="mono text-[12px] text-mute">иллюстрация · seed {SEED}</p>
              </div>
              <div className="px-3 pb-3 pt-4">
                <div className={cn("mb-3 flex flex-wrap items-center justify-between gap-2 px-1", dense && "mt-1 mb-2")}>
                  <Segmented
                    label="Шаг демонстрации"
                    size="sm"
                    value={step}
                    onChange={(v) => {
                      setPlaying(false);
                      setStep(v);
                    }}
                    options={[
                      { value: 0, label: "1 · база" },
                      { value: 1, label: "2 · +шум" },
                      { value: 2, label: "3 · K=64" },
                    ]}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setStep(0);
                      window.setTimeout(() => setPlaying(true), 250);
                    }}
                    className="mono border hair px-2.5 py-1.5 text-[12.5px] hover:border-teal hover:text-teal"
                  >
                    ↻ Повторить
                  </button>
                </div>
                <p className="mono mb-1 px-1 text-[13px] text-teal" aria-live="polite">
                  {STEPS[step].title}
                </p>
                <p className={cn("mb-3 px-1 text-[13.5px] leading-snug text-mute", dense ? "min-h-0" : "min-h-[2.8em]")}>{STEPS[step].cap}</p>
                {items ? (
                  <RankingChart items={items} baseline={baseline} domain={domain} rowH={dense ? 31 : 42} compact ariaLabel={`Демонстрационный рейтинг, шаг ${step + 1}`} />
                ) : (
                  <div className="grid h-[336px] place-items-center text-sm text-mute" role="status">
                    <span className="anim-blink mono">расчёт демонстрационной модели…</span>
                  </div>
                )}
                <div className={cn("flex items-center justify-between gap-3 px-1", dense ? "mt-2" : "mt-3")}>
                  <Legend
                    items={[
                      { kind: "orig", label: "исходный" },
                      { kind: "noise", label: "случайный шум" },
                    ]}
                  />
                  <p className="mono text-[12px] text-mute">▲▼ — смена места</p>
                </div>
                {step === 2 && noiseNow && noisePrev && (
                  <p className={cn("anim-fade-up mt-3 border-l-2 border-coral bg-surf px-3 py-2 text-[14px] leading-snug")}>
                    <span className="mono text-coral">noise</span>: место {noisePrev.rank} → {noiseNow.rank}, оценка MDI {noisePrev.value.toFixed(3)} → {noiseNow.value.toFixed(3)}. Метка и исходные признаки не менялись.
                  </p>
                )}
              </div>
              <DemoBadge className={cn("border-x-0 border-b-0", dense && "py-1.5")} />
            </div>

            {showQuestion && (
              <div className={cn("min-h-[7.5rem]", dense && "mt-3 min-h-0")}>
                {step === 2 && <HookQuestion dense={dense} />}
              </div>
            )}
    </div>
  );
}

/** Вопрос-голосование после демонстрации. На компактных экранах выносится в свободную колонку. */
export function HookQuestion({ dense = false }: { dense?: boolean }) {
  const [answer, setAnswer] = useState<null | "yes" | "no">(null);
  return (
    <div className="anim-fade-up border-l-2 border-teal pl-4">
      <p className={cn("font-display font-bold leading-snug", dense ? "text-[0.98rem]" : "text-[1.15rem]")}>Если рейтинг изменился, означает ли это, что изменились закономерности в медицинских данных?</p>
      <div className={cn("flex flex-wrap gap-2", dense ? "mt-2" : "mt-3")}>
        <Btn variant="ghost" className={dense ? "px-3 py-1.5 text-[12.5px]" : "py-2"} onClick={() => setAnswer("yes")}>
          Да, изменились
        </Btn>
        <Btn variant="ghost" className={dense ? "px-3 py-1.5 text-[12.5px]" : "py-2"} onClick={() => setAnswer("no")}>
          Нет, не изменились
        </Btn>
      </div>
      {answer && (
        <p className="anim-fade-in mt-3 text-[15px] leading-snug text-[#cfd8de]" role="status">
          {answer === "no" ? "Верно — но тогда что именно мы измеряем? " : "Не совсем: в этой иллюстрации исходные признаки и метка у всех 300 синтетических пациентов остались прежними. "}
          Меняется оценка, а не данные. Почему так происходит —{" "}
          <button type="button" onClick={() => goTo(1)} className="text-teal underline underline-offset-4">
            на следующем экране
          </button>
          .
        </p>
      )}
    </div>
  );
}

export function S01Hook() {
  return (
    <section id="s01" aria-labelledby="s01-h" className="relative flex min-h-[calc(100svh-0px)] flex-col">
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-5 pb-8 pt-20 sm:px-8 lg:px-12">
        <div className="grid flex-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <p className="label mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="mono text-sm text-teal">01</span>
              <span aria-hidden>/</span>
              <span>The Hook</span>
              <span aria-hidden className="text-line">
                ——
              </span>
              <span>Можно ли обмануть рейтинг?</span>
            </p>
            <h1 id="s01-h" className="font-display text-[clamp(1.9rem,0.9rem+3vw,3.7rem)] font-bold leading-[1.04] tracking-[-0.025em] text-balance">
              <span className="text-[#c9d3d9]">Мы не изменили ни одного медицинского показателя.</span>{" "}
              Но рейтинг важности признаков <span className="text-coral">изменился.</span>
            </h1>
            <p className="lead mt-7 max-w-[46ch]">Исследуем, как кардинальность и корреляция могут искажать интерпретацию машинного обучения.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Btn onClick={() => goTo(1)}>Войти в эксперимент →</Btn>
              <Btn variant="ghost" onClick={() => goTo(4, "s05-lab")}>
                Сразу в лабораторию
              </Btn>
            </div>
            <p className="mt-6 max-w-[52ch] text-[15px] text-mute">
              Мы добавили искусственные признаки в медицинские данные. Они не добавили новой информации о пациентах. Но оценки важности изменились. Почему?
            </p>
          </div>
          <div className="lg:col-span-5">
            <HookDemo />
          </div>
        </div>
        <div className="mt-10 grid gap-4 border-t hair pt-5 sm:grid-cols-3">
          <p className="mono text-sm font-medium tracking-wide">{TEAM.name}</p>
          <p className="mono text-sm text-mute">{TEAM.org}</p>
          <p className="mono text-sm text-mute sm:text-right">{TEAM.tag}</p>
        </div>
      </div>
    </section>
  );
}
