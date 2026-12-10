import { useState } from "react";
import { KindMark } from "../components/ui";
import { rank, simulate, SIM_FEATURE_KEYS, type RankRow } from "../sim/simulator";
import { getState, setState, useUi } from "../store/store";
import { cn } from "../utils/cn";
import { METHOD_SHORT } from "./useSim";

interface Outcome {
  chosen: string;
  top: { key: string; delta: number; from: number; to: number };
  chosenDelta: number;
  match: boolean;
  why: string;
  method: string;
  seed: number;
}

const KIND_OF: Record<string, "orig" | "copy" | "noise"> = { hr_copy: "copy", noise: "noise" };

function analyse(chosen: string): Outcome {
  const { method, piMode, repeat } = getState();
  const a = rank(simulate(repeat, 2, 0), method, piMode);
  const b = rank(simulate(repeat, 64, 0.9), method, piMode);
  const pos = (l: RankRow[], k: string) => l.find((x) => x.key === k)?.rank ?? null;
  const deltas = b
    .map((r) => {
      const from = pos(a, r.key);
      return { key: r.key, from: from ?? r.rank, to: r.rank, delta: (from ?? r.rank) - r.rank };
    })
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
  const top = deltas[0];
  const cd = deltas.find((d) => d.key === chosen)?.delta ?? 0;
  const kindTop = top.key === "noise" ? "noise" : top.key === "hr_copy" ? "copy" : top.key === "hr_max" ? "hr" : "other";
  const why =
    kindTop === "noise"
      ? "Шум не содержит информации о метке, но при K = 64 у него много порогов разбиения — MDI получает случайные «удачные» разбиения. Интуиция подсказывает, что менять место должны информативные признаки, а двигается шум."
      : kindTop === "copy"
        ? "Копия при ρ = 0 — это независимый непрерывный шум, при ρ = 0,9 она становится почти дубликатом hr_max. Поэтому её оценка и место меняются сильнее, чем у признаков, которые мы «не трогали»."
        : kindTop === "hr"
          ? "hr_max — сильный признак, но при ρ = 0,9 его информацию делит с ним копия: важность перераспределяется между двумя столбцами, и место hr_max меняется."
          : "Признак мог сдвинуться косвенно: когда меняются оценки соседей по рейтингу (шум, копия), остальные признаки пересортировываются, хотя сами они не менялись.";
  return {
    chosen,
    top: { key: top.key, delta: top.delta, from: top.from, to: top.to },
    chosenDelta: cd,
    match: top.key === chosen || Math.abs(cd) === Math.abs(top.delta),
    why,
    method: METHOD_SHORT[method],
    seed: repeat,
  };
}

export function PredictStrip() {
  const [choice, setChoice] = useState<string | null>(null);
  const [out, setOut] = useState<Outcome | null>(null);
  const [phase, setPhase] = useState<"ask" | "run" | "done">("ask");
  const { method, repeat } = useUi((s) => s);

  const pick = (k: string) => {
    setChoice(k);
    setPhase("run");
    setOut(null);
    // 1) исходные условия, 2) пауза, 3) изменение условий — рейтинг плавно перестраивается
    setState({ K: 2, rho: 0, labData: "sim", labTab: "overview" });
    window.setTimeout(() => {
      setState({ K: 64, rho: 0.9 });
      window.setTimeout(() => {
        setOut(analyse(k));
        setPhase("done");
      }, 1300);
    }, 900);
  };
  const reset = () => {
    setChoice(null);
    setOut(null);
    setPhase("ask");
    setState({ K: 2, rho: 0 });
  };

  return (
    <div id="s05-predict" className="scroll-mt-20 border-2 border-violet bg-graph p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="label mb-2 text-violet">Predict the outcome</p>
          <h3 className="font-display text-[clamp(1.2rem,1rem+1vw,1.7rem)] font-bold leading-snug">Как вы думаете, какой признак изменит своё положение в рейтинге сильнее всего?</h3>
          <p className="mt-3 text-[14.5px] leading-snug text-mute">
            Сейчас: K = 2, ρ = 0. Мы увеличим кардинальность шума до 64 и корреляцию копии до 0,9. Метод: {METHOD_SHORT[method]}, seed {repeat}. Сначала выберите ответ — потом смотрите на рейтинг.
          </p>
        </div>
        <div>
          <div role="radiogroup" aria-label="Ваш прогноз" className="flex flex-wrap gap-2">
            {SIM_FEATURE_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={choice === k}
                disabled={phase === "run"}
                onClick={() => pick(k)}
                className={cn("mono flex items-center gap-2 border px-3 py-2 text-[13.5px] transition-colors", choice === k ? "border-violet bg-violet text-ink" : "hair hover:border-violet", phase === "run" && choice !== k && "opacity-50")}
              >
                <KindMark kind={KIND_OF[k] ?? "orig"} size={10} />
                {k}
              </button>
            ))}
          </div>
          <div className="mt-4 min-h-[8.5rem]" aria-live="polite">
            {phase === "run" && <p className="mono anim-blink text-sm text-violet">меняем условия: K 2 → 64, ρ 0 → 0,9…</p>}
            {out && (
              <div className="anim-fade-up space-y-3">
                <p className="text-[16px] leading-snug">
                  Вы выбрали <span className="mono text-violet">{out.chosen}</span> ({out.chosenDelta === 0 ? "место не изменилось" : `${out.chosenDelta > 0 ? "▲" : "▼"}${Math.abs(out.chosenDelta)}`}). Сильнее всего изменился <span className="mono text-fg">{out.top.key}</span> ({out.top.delta > 0 ? "▲" : "▼"}
                  {Math.abs(out.top.delta)}: {out.top.from} → {out.top.to}) — {out.match ? "ваш прогноз совпал." : "ваш прогноз не совпал."}
                </p>
                <p className="border-l-2 border-violet pl-3 text-[14.5px] leading-snug text-[#cfd8de]">{out.why}</p>
                <p className="text-[12.5px] leading-snug text-mute">Результат относится к одному синтетическому набору (seed {out.seed}, метод {out.method}); у других seed картина может отличаться — проверьте вкладку «Повторы».</p>
                <button type="button" onClick={reset} className="mono border hair px-3 py-1.5 text-[12.5px] hover:border-violet hover:text-violet">
                  ↻ Попробовать ещё раз
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
