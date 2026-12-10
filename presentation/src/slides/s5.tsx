// Слайды 05-A/B/C — THE LAB.
import { useEffect, useMemo, useState } from "react";
import { KindMark } from "../components/ui";
import { LabWorkspace } from "../lab/LabWorkspace";
import { SimBeforeAfter } from "../lab/SimViews";
import { rank, simulate, SIM_FEATURE_KEYS } from "../sim/simulator";
import { getState, setState, useUi } from "../store/store";
import { cn } from "../utils/cn";
import { AutoHint, SlideFrame, Step, useAuto } from "./pres";
import { METHOD_SHORT } from "../lab/useSim";

const KIND_OF: Record<string, "orig" | "copy" | "noise"> = { hr_copy: "copy", noise: "noise" };

function PredictSlide() {
  const [choice, setChoice] = useState<string | null>(null);
  const [out, setOut] = useState<null | { chosen: string; top: { key: string; delta: number; from: number; to: number }; chosenDelta: number; match: boolean; why: string }>(null);
  const [running, setRunning] = useState(false);
  const method = useUi((s) => s.method);
  const repeat = useUi((s) => s.repeat);

  const base = useMemo(() => rank(simulate(repeat, 2, 0), method, "individual"), [repeat, method]);

  const pick = (k: string) => {
    if (running) return;
    setChoice(k);
    setRunning(true);
    setOut(null);
    // условия меняются на глазах: K 2 → 64, ρ 0 → 0,9
    setState({ K: 2, rho: 0, labData: "sim" });
    window.setTimeout(() => {
      setState({ K: 64 });
      window.setTimeout(() => {
        setState({ rho: 0.9 });
        const a = base;
        const b = rank(simulate(repeat, 64, 0.9), method, "individual");
        const pos = (l: typeof a, key: string) => l.find((x) => x.key === key)?.rank ?? null;
        const deltas = b
          .map((r) => {
            const from = pos(a, r.key);
            return { key: r.key, from: from ?? r.rank, to: r.rank, delta: (from ?? r.rank) - r.rank };
          })
          .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
        const top = deltas[0];
        const cd = deltas.find((d) => d.key === k)?.delta ?? 0;
        const kindTop = top.key === "noise" ? "noise" : top.key === "hr_copy" ? "copy" : top.key === "hr_max" ? "hr" : "other";
        const why =
          kindTop === "noise"
            ? "Шум не содержит информации о метке, но при K = 64 у него много порогов разбиения — MDI получает случайные «удачные» разбиения. Интуиция подсказывает, что двигаться должны информативные признаки, а двигается шум."
            : kindTop === "copy"
              ? "Копия при ρ = 0 — независимый шум, при ρ = 0,9 — почти дубликат hr_max. Её оценка и место меняются сильнее, чем у признаков, которые мы «не трогали»."
              : kindTop === "hr"
                ? "hr_max — сильный признак, но при ρ = 0,9 информацию делит с ним копия: важность перераспределяется между двумя столбцами."
                : "Признак сдвинулся косвенно: когда меняются оценки соседей по рейтингу, остальные признаки пересортировываются, хотя сами не менялись.";
        window.setTimeout(() => {
          setOut({ chosen: k, top: { key: top.key, delta: top.delta, from: top.from, to: top.to }, chosenDelta: cd, match: top.key === k || Math.abs(cd) === Math.abs(top.delta), why });
          setRunning(false);
        }, 700);
      }, 900);
    }, 900);
  };

  return (
    <div className="grid h-full min-h-0 content-center gap-[2.5vw] lg:grid-cols-[1fr_1.15fr]">
      <div className="self-center">
        <p className="label mb-2 text-violet">Predict the outcome</p>
        <h3 className="font-display text-[clamp(1.3rem,3.6vh,2.3rem)] font-bold uppercase leading-tight tracking-tight">
          Какой признак изменит своё положение в рейтинге сильнее всего?
        </h3>
        <p className="mt-[1.8vh] max-w-[44ch] text-[15.5px] leading-snug text-mute">
          Сейчас K = 2, ρ = 0. Мы увеличим кардинальность шума до 64 и корреляцию копии до 0,9. Метод: {METHOD_SHORT[method]}, повтор {repeat}. Сначала выберите ответ — потом смотрите.
        </p>
        <div className="mt-[2.4vh] flex flex-wrap gap-2" role="radiogroup" aria-label="Ваш прогноз">
          {SIM_FEATURE_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={choice === k}
              disabled={running}
              onClick={() => pick(k)}
              className={cn("mono flex items-center gap-2 border px-3 py-2 text-[13.5px] transition-colors", choice === k ? "border-violet bg-violet text-ink" : "hair hover:border-violet", running && choice !== k && "opacity-50")}
            >
              <KindMark kind={KIND_OF[k] ?? "orig"} size={10} />
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-col justify-center">
        <div className="min-h-[11rem] border hair bg-graph p-5" aria-live="polite">
          {!choice && <p className="text-[15.5px] text-mute">Выберите признак слева — условия эксперимента изменятся автоматически, рейтинг перестроится, и мы сравним результат с вашим прогнозом.</p>}
          {running && <p className="mono anim-blink text-sm text-violet">меняем условия: K 2 → 64, ρ 0 → 0,9…</p>}
          {out && (
            <div className="anim-fade-up space-y-3">
              <p className="text-[16.5px] leading-snug">
                Вы выбрали <span className="mono text-violet">{out.chosen}</span> ({out.chosenDelta === 0 ? "место не изменилось" : `${out.chosenDelta > 0 ? "▲" : "▼"}${Math.abs(out.chosenDelta)}`}). Сильнее всего изменился <span className="mono text-fg">{out.top.key}</span> ({out.top.delta > 0 ? "▲" : "▼"}
                {Math.abs(out.top.delta)}: {out.top.from} → {out.top.to}) — {out.match ? "ваш прогноз совпал." : "ваш прогноз не совпал."}
              </p>
              <p className="border-l-2 border-violet pl-3 text-[14.5px] leading-snug text-[#cfd8de]">{out.why}</p>
              <p className="text-[12.5px] text-mute">Это один синтетический набор (повтор {repeat}). Другие повторы — в лаборатории, вкладка «Повторы».</p>
              <button type="button" onClick={() => (setChoice(null), setOut(null), setState({ K: 2, rho: 0 }))} className="mono border hair px-3 py-1.5 text-[12.5px] hover:border-violet hover:text-violet">
                ↻ Попробовать ещё раз
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Slide05a({ active }: { active: boolean }) {
  const { phase } = useAuto([600], active);
  return (
    <SlideFrame code="05-A" en="The Lab" title="Вы управляете экспериментом.">
      <Step at={1} phase={phase} className="h-full min-h-0">
        <PredictSlide />
      </Step>
    </SlideFrame>
  );
}

export function Slide05b({ active }: { active: boolean }) {
  const { done, cancel } = useAuto([3200], active);
  return (
    <SlideFrame
      code="05-B"
      en="The Lab"
      title="Лаборатория."
      wide
      hint={<AutoHint show={done}>Попробуйте изменить условия эксперимента: K, ρ, метод, повтор — графики реагируют сразу</AutoHint>}
    >
      <div className="h-full min-h-0 overflow-hidden" onPointerDown={() => cancel()}>
        <LabWorkspace variant="overlay" />
      </div>
    </SlideFrame>
  );
}

export function Slide05c({ active }: { active: boolean }) {
  const [tookOver, setTookOver] = useState(false);
  const { phase, done, cancel } = useAuto([2400, 2000, 1600], active);
  const s = useUi((x) => x);

  // автосценарий: фиксируем BEFORE (K=2, ρ=0), затем меняем условия
  useEffect(() => {
    if (!active || tookOver) return;
    if (phase === 0) setState({ K: 2, rho: 0, labData: "sim" });
    if (phase === 1) setState({ K: 64 });
    if (phase === 2) setState({ rho: 0.9 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, active, tookOver]);

  return (
    <SlideFrame
      code="05-C"
      en="The Lab"
      title="До и после: что реально изменилось."
      wide
      hint={<AutoHint show={done || tookOver}>Подсвечены только изменившиеся строки · медицинские признаки не менялись — только добавленные</AutoHint>}
    >
      <div className="flex h-full min-h-0 flex-col" onPointerDown={() => (setTookOver(true), cancel())}>
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1">
          <p className="mono text-[13px] text-mute">
            BEFORE <span className="text-fg">K=2 · ρ=0</span> → AFTER <span className="text-coral">K={s.K} · ρ={String(s.rho).replace(".", ",")}</span>
          </p>
          <p className="mono text-[12px] text-mute">{getState().labData === "sim" ? "DEMONSTRATION DATA" : "REAL EXPERIMENT"}</p>
        </div>
        <div className="min-h-0 flex-1">
          <SimBeforeAfter />
        </div>
      </div>
    </SlideFrame>
  );
}
