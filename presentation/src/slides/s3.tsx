import { useMemo } from "react";
import { motion } from "framer-motion";
import { C, Glow, Reveal, ease } from "../ui/ui";
import { useSteps } from "../lib/hooks";
import { fmt } from "../lib/data";
import { rng } from "../lib/stats";

/** Иллюстрация: 60 точек шума со случайными метками; лучший порог при K уровнях. Значения считаются здесь же (не результат исследования). */
function useNoiseDemo() {
  return useMemo(() => {
    const g = rng(11);
    const pts = Array.from({ length: 60 }, () => ({ u: g(), y: g() < 0.5 ? 1 : 0, j: g() }));
    const sorted = [...pts].sort((a, b) => a.u - b.u);
    const gini = (a: number, n: number) => (n ? 2 * (a / n) * (1 - a / n) : 0);
    const total = sorted.reduce((s, p) => s + p.y, 0);
    const best = (k: number) => {
      let bestGain = 0, bestAt = 0.5;
      for (let t = 1; t < k; t++) {
        const idx = Math.round((t / k) * sorted.length);
        const left = sorted.slice(0, idx), right = sorted.slice(idx);
        const l = left.reduce((s, p) => s + p.y, 0), r = total - l;
        const gain = gini(total, sorted.length) - (left.length / sorted.length) * gini(l, left.length) - (right.length / sorted.length) * gini(r, right.length);
        if (gain > bestGain) { bestGain = gain; bestAt = sorted[Math.min(idx, sorted.length - 1)].u; }
      }
      return { gain: bestGain, at: bestAt };
    };
    return { pts, best };
  }, []);
}

function CardinalityViz({ phase }: { phase: number }) {
  const { pts, best } = useNoiseDemo();
  const k = phase >= 3 ? 64 : phase === 2 ? 8 : 2;
  const W = 780, x0 = 20, x1 = W - 20;
  const X = (u: number) => x0 + u * (x1 - x0);
  const b = best(k);
  const ticks = Array.from({ length: k - 1 }, (_, i) => (i + 1) / k);
  return (
    <div>
      <svg width={W} height={150} style={{ overflow: "visible" }}>
        <line x1={x0} x2={x1} y1={86} y2={86} stroke={C.line} strokeWidth={2} />
        {phase >= 1 &&
          ticks.map((t, i) => (
            <motion.line key={`${k}-${i}`} x1={X(t)} x2={X(t)} y1={70} y2={102} stroke={C.noise} strokeOpacity={k === 64 ? 0.5 : 0.85} strokeWidth={k === 64 ? 1 : 2}
              initial={{ opacity: 0, scaleY: 0 }} animate={{ opacity: 1, scaleY: 1 }} transition={{ duration: 0.4, delay: Math.min(i * 0.015, 0.7) }} style={{ transformOrigin: `${X(t)}px 86px` }} />
          ))}
        {pts.map((p, i) => (
          <circle key={i} cx={X(p.u)} cy={86 + (p.j - 0.5) * 36 + (p.y ? -18 : 18)} r={5.5} fill={p.y ? C.noise : "none"} stroke={C.noise} strokeWidth={2} opacity={0.9} />
        ))}
        {phase >= 1 && (
          <motion.g initial={false} animate={{ x: X(b.at) }} transition={{ duration: 0.8, ease }}>
            <line x1={0} x2={0} y1={20} y2={140} stroke={C.stat} strokeWidth={3} />
            <text x={8} y={20} fontSize={17} fill={C.stat}>лучший порог</text>
          </motion.g>
        )}
        <text x={x0} y={142} fontSize={16} fill={C.text2}>значения шума →</text>
      </svg>
      <div style={{ display: "flex", gap: 40, marginTop: 8 }}>
        <div>
          <div className="mono" style={{ fontSize: 16, color: C.text2 }}>ЧИСЛО ЗНАЧЕНИЙ K</div>
          <div className="mono" style={{ fontSize: 38, color: C.noise, fontWeight: 500 }}>{phase >= 1 ? k : "—"}</div>
        </div>
        <div>
          <div className="mono" style={{ fontSize: 16, color: C.text2 }}>ВОЗМОЖНЫХ ПОРОГОВ</div>
          <div className="mono" style={{ fontSize: 38, color: C.noise, fontWeight: 500 }}>{phase >= 1 ? k - 1 : "—"}</div>
        </div>
        <div>
          <div className="mono" style={{ fontSize: 16, color: C.text2 }}>ЛУЧШЕЕ СНИЖЕНИЕ GINI</div>
          <div className="mono" style={{ fontSize: 38, color: C.stat, fontWeight: 500 }}>{phase >= 1 ? fmt(b.gain, 3) : "—"}</div>
        </div>
      </div>
      <div className="mono" style={{ fontSize: 16, color: C.text2, marginTop: 6 }}>схема: 60 случайных точек, метки случайны — не результат исследования</div>
    </div>
  );
}

function CorrelationViz({ phase }: { phase: number }) {
  const shuffled = phase >= 2;
  return (
    <div style={{ display: "flex", gap: 36, alignItems: "center" }}>
      <svg width={420} height={250} style={{ overflow: "visible" }}>
        <defs>
          <clipPath id="clipA"><circle cx={150} cy={115} r={90} /></clipPath>
        </defs>
        <motion.circle cx={150} cy={115} r={90} fill={C.real} initial={false} animate={{ fillOpacity: shuffled ? 0.06 : 0.22, strokeDasharray: shuffled ? "6 8" : "0 0" }} stroke={C.real} strokeWidth={2.5} transition={{ duration: 0.8 }} />
        <circle cx={270} cy={115} r={90} fill={C.noise} fillOpacity={0.2} stroke={C.noise} strokeWidth={2.5} />
        <motion.circle cx={270} cy={115} r={90} fill={C.stat} clipPath="url(#clipA)" initial={false} animate={{ fillOpacity: phase >= 1 ? 0.42 : 0 }} transition={{ duration: 0.8 }} />
        <text x={96} y={120} fontSize={20} fill={C.real} textAnchor="middle">признак A</text>
        <text x={326} y={120} fontSize={20} fill={C.noise} textAnchor="middle">признак B</text>
        {phase >= 1 && <motion.text initial={{ opacity: 0 }} animate={{ opacity: 1 }} x={210} y={30} fontSize={17} fill={C.stat} textAnchor="middle">общая информация</motion.text>}
        {shuffled && <motion.text initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} x={150} y={225} fontSize={18} fill={C.real} textAnchor="middle">A перемешан ↯</motion.text>}
      </svg>
      <div style={{ width: 300 }}>
        <div className="mono" style={{ fontSize: 16, color: C.text2, marginBottom: 14 }}>ПАДЕНИЕ КАЧЕСТВА ПРИ ПЕРЕСТАНОВКЕ A</div>
        {[{ l: "если B нет", v: 0.9, c: C.real }, { l: "если B несёт то же", v: 0.28, c: C.stat }].map((b, i) => (
          <div key={i} style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 19, color: C.text2, marginBottom: 6 }}>{b.l}</div>
            <div style={{ height: 14, background: "rgba(241,238,232,0.06)", borderRadius: 3, overflow: "hidden" }}>
              <motion.div initial={false} animate={{ width: shuffled ? `${b.v * 100}%` : 0 }} transition={{ duration: 1, delay: 0.3 + i * 0.5, ease }} style={{ height: "100%", background: b.c }} />
            </div>
          </div>
        ))}
        <div className="mono" style={{ fontSize: 16, color: C.text2 }}>качественная схема, без чисел</div>
      </div>
    </div>
  );
}

export function S3({ runKey }: { runKey: number }) {
  // 1 заголовок+текст · 2 карточка 01 · 3 K=2→8→64 · 4 карточка 02 · 5 пересечение · 6 перестановка · 7 цель+гипотезы · 8 практика
  const step = useSteps([200, 1500, 2300, 4000, 5200, 6700, 8000, 10000], runKey);
  const kPhase = step < 3 ? 0 : 0;
  void kPhase;
  // K-анимация внутри карточки 01: появление порогов, затем рост K
  const phaseA = step < 2 ? 0 : step === 2 ? 1 : step >= 4 ? 3 : 2;
  const phaseB = step < 4 ? 0 : step === 4 ? 0 : step === 5 ? 1 : 2;
  return (
    <div className="slide" style={{ paddingTop: 66 }}>
      <Glow x={500} y={500} size={700} color={C.noise} opacity={0.07} />
      <Glow x={1400} y={500} size={700} color={C.real} opacity={0.06} />
      <Reveal show={step >= 1} y={10}>
        <h2 className="h-display" style={{ margin: 0, fontSize: 60 }}>РЕЙТИНГ ВАЖНОСТИ МОЖЕТ ИСКАЖАТЬСЯ.</h2>
      </Reveal>

      <Reveal show={step >= 1} delay={0.3} style={{ marginTop: 20, display: "grid", gridTemplateColumns: "1fr 700px", gap: 56 }}>
        <p style={{ margin: 0, fontSize: 24, lineHeight: 1.4, color: C.text2 }}>
          Методы Feature Importance используются для интерпретации поведения моделей машинного обучения. Однако <span style={{ color: C.text }}>структура признаков может влиять на получаемые оценки</span>. Мы исследуем два источника систематического искажения.
        </p>
        <div style={{ borderLeft: `3px solid ${C.stat}`, paddingLeft: 24 }}>
          <div className="kicker" style={{ color: C.stat }}>Цель исследования</div>
          <div style={{ fontSize: 22, lineHeight: 1.35, marginTop: 6 }}>
            Эмпирически оценить влияние кардинальности и корреляции на ранжирование признаков и определить условия, при которых смещения проявляются сильнее.
          </div>
        </div>
      </Reveal>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 26 }}>
        <Reveal show={step >= 2} y={20}>
          <div className="surface" style={{ borderRadius: 14, padding: "20px 26px", height: 446, borderTop: `3px solid ${C.noise}` }}>
            <div className="mono" style={{ fontSize: 17, letterSpacing: "0.12em", color: C.noise }}>01 — CARDINALITY BIAS</div>
            <div style={{ fontSize: 22, lineHeight: 1.3, margin: "8px 0 8px", minHeight: 58 }}>
              MDI может завышать важность признаков с высокой кардинальностью, даже если они содержат только случайный шум.
            </div>
            <CardinalityViz phase={phaseA} />
          </div>
        </Reveal>
        <Reveal show={step >= 4} y={20}>
          <div className="surface" style={{ borderRadius: 14, padding: "20px 26px", height: 446, borderTop: `3px solid ${C.real}` }}>
            <div className="mono" style={{ fontSize: 17, letterSpacing: "0.12em", color: C.real }}>02 — CORRELATION MASKING</div>
            <div style={{ fontSize: 22, lineHeight: 1.3, margin: "8px 0 4px", minHeight: 58 }}>
              Индивидуальная permutation importance может занижать важность коррелированных признаков: информация одного частично сохраняется в другом.
            </div>
            <CorrelationViz phase={phaseB === 0 ? 0 : phaseB} />
          </div>
        </Reveal>
      </div>

      <Reveal show={step >= 7} y={14} style={{ marginTop: 22 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
          {[
            ["H1", "Увеличение кардинальности независимого шумового признака способно повысить его оценку MDI."],
            ["H2", "Усиление корреляции между признаками способно снижать индивидуальную permutation importance каждого из них."],
            ["H3", "Величина и направление изменения рангов зависят от структуры данных и метода оценки."],
          ].map(([h, t], i) => (
            <Reveal key={h} show={step >= 7} delay={i * 0.2} y={10}>
              <div style={{ display: "grid", gridTemplateColumns: "58px 1fr", gap: 10, borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>
                <span className="mono" style={{ fontSize: 28, color: C.stat, fontWeight: 500 }}>{h}</span>
                <span style={{ fontSize: 23, lineHeight: 1.32 }}>{t}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <Reveal show={step >= 8} y={10} style={{ position: "absolute", left: 88, right: 88, bottom: 62 }}>
        <div style={{ fontSize: 20, color: C.text2, display: "flex", gap: 16, alignItems: "baseline" }}>
          <span className="mono" style={{ fontSize: 16, letterSpacing: "0.12em", color: C.stat, whiteSpace: "nowrap" }}>ПРАКТИЧЕСКАЯ АКТУАЛЬНОСТЬ</span>
          Ошибочная интерпретация рейтинга может привести к неправильным выводам о роли отдельных переменных и к некорректному отбору признаков.
        </div>
      </Reveal>
    </div>
  );
}
