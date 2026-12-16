import { motion } from "framer-motion";
import { C, Glow, Reveal, ease } from "../ui/ui";
import { useSteps } from "../lib/hooks";
import { F, KS, RHOS, cl, fmt, fmtRho, four, pooledOverRho, series, type KIdx, type RIdx } from "../lib/data";
import { lin, median } from "../lib/stats";

// 4 вывода (с подсветкой графика) → 3 рекомендации → схема аудита → ограничения
const T = [300, 1000, 3200, 5400, 7600, 9200, 10000, 11000, 12600];

/* ---- мини-графики на реальных данных Cleveland (диагноз UCI) ---- */
function Mini1() {
  const vals = ([0, 1, 2] as KIdx[]).map((k) => median(pooledOverRho(0, k, 0, F.noise, "score")) * 100);
  return (
    <div style={{ display: "flex", gap: 22, alignItems: "flex-end", height: 118 }}>
      {vals.map((v, i) => (
        <div key={i} style={{ width: 96 }}>
          <div className="mono" style={{ fontSize: 22, color: C.noise }}>{fmt(v, 2)}%</div>
          <div style={{ height: 70, display: "flex", alignItems: "flex-end" }}>
            <motion.div initial={{ height: 0 }} animate={{ height: (v / 6) * 70 }} transition={{ duration: 0.9, delay: i * 0.12, ease }} style={{ width: "100%", background: C.noise, borderRadius: 3 }} />
          </div>
          <div className="mono" style={{ fontSize: 16, color: C.text2, marginTop: 2 }}>K = {KS[i]}</div>
        </div>
      ))}
    </div>
  );
}
function Mini2() {
  const meds = ([0, 1, 2] as RIdx[]).map((r) => median(series(0, 0, r, 1, F.thalach, "rank")));
  const x = lin(0, 2, 40, 300), y = lin(9, 13, 20, 84);
  return (
    <svg width={340} height={118} style={{ overflow: "visible" }}>
      <polyline points={meds.map((m, i) => `${x(i)},${y(m)}`).join(" ")} fill="none" stroke={C.real} strokeWidth={3} />
      {meds.map((m, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(m)} r={7} fill={C.real} />
          <text x={x(i)} y={y(m) - 14} fontSize={20} fill={C.real} textAnchor="middle">{fmt(m, m % 1 ? 1 : 0)}</text>
          <text x={x(i)} y={112} fontSize={16} fill={C.text2} textAnchor="middle">ρ = {fmtRho(RHOS[i])}</text>
        </g>
      ))}
    </svg>
  );
}
function Mini3() {
  const meds = [0, 1, 2].map((m) => median(series(0, 2, 2, m as 0 | 1 | 2, F.thalach, "rank")));
  const names = ["MDI", "PI", "MDI-OOB"];
  const x = lin(1, 15, 20, 320);
  return (
    <svg width={340} height={118} style={{ overflow: "visible" }}>
      <line x1={20} x2={320} y1={48} y2={48} stroke={C.line} strokeWidth={2} />
      {[1, 5, 10, 15].map((t) => <text key={t} x={x(t)} y={112} fontSize={16} fill={C.text2} textAnchor="middle">{t}</text>)}
      {meds.map((m, i) => (
        <g key={i}>
          <motion.circle initial={{ cx: x(8), opacity: 0 }} animate={{ cx: x(m), opacity: 1 }} transition={{ duration: 0.9, delay: i * 0.15, ease }} cy={48} r={9} fill={C.method} />
          <text x={i === 0 ? x(m) + 6 : i === 1 ? x(m) - 6 : x(m)} y={i === 2 ? 82 : 26} fontSize={17} fill={C.method} textAnchor={i === 0 ? "end" : i === 1 ? "start" : "middle"}>{names[i]} {fmt(m, m % 1 ? 1 : 0)}</text>
        </g>
      ))}
    </svg>
  );
}
function Mini4() {
  const D = cl.D[0];
  const x = lin(-5, 5, 20, 320);
  const counts = new Map<number, number>();
  return (
    <svg width={340} height={118} style={{ overflow: "visible" }}>
      {[-1, 1].map((t) => <line key={t} x1={x(t)} x2={x(t)} y1={6} y2={80} stroke={C.stat} strokeOpacity={0.5} strokeDasharray="4 4" />)}
      <line x1={x(0)} x2={x(0)} y1={6} y2={80} stroke={C.line} />
      {D.map((v, i) => {
        const k = Math.round(v * 100);
        const lvl = counts.get(k) ?? 0;
        counts.set(k, lvl + 1);
        return <circle key={i} cx={x(v)} cy={72 - (lvl % 6) * 9} r={4} fill={C.stat} fillOpacity={0.8} style={{ animation: `dotin .4s ${i * 0.03}s both` }} />;
      })}
      <text x={20} y={108} fontSize={16} fill={C.text2}>← ρ сильнее</text>
      <text x={320} y={108} fontSize={16} fill={C.text2} textAnchor="end">K сильнее →</text>
    </svg>
  );
}

const CONCL = [
  { t: "Кардинальность завышает MDI шума.", d: `Cleveland: 1,29 → 5,39%; 4 центра: ${fmt(four.noiseShareMDI["2"].reduce((a, b) => a + b, 0) / 18 * 100, 2)} → ${fmt(four.noiseShareMDI["continuous"].reduce((a, b) => a + b, 0) / 18 * 100, 2)}%. У MDI-OOB и PI рост не виден.`, c: C.noise },
  { t: "Корреляция маскирует индивидуальную важность.", d: "Место thalach по PI: 10 → 12; совместная перестановка пары даёт больший вклад.", c: C.real },
  { t: "Методы дают разные ранги одного признака.", d: "K = 64, ρ = 0,9: MDI — 5, MDI-OOB — 7,5, PI — 11 из 15.", c: C.method },
  { t: "Универсального победителя нет.", d: "ρ сильнее в 17 повторах из 30, K — в 10; порог (23 и 1 место) не достигнут.", c: C.stat },
];
const MINIS = [Mini1, Mini2, Mini3, Mini4];
const MINI_T = ["Доля шума в MDI, медиана", "Место thalach по PI (K=2)", "Место thalach, K=64, ρ=0,9", "Контраст D, 30 повторов"];

const RECS = [
  { k: "HIGH CARDINALITY", t: "Не полагаться исключительно на MDI. Проверять результат альтернативными методами и шумовыми контрольными признаками.", c: C.noise },
  { k: "HIGH CORRELATION", t: "Не интерпретировать индивидуальную permutation importance изолированно. При необходимости проверять совместный вклад группы.", c: C.real },
  { k: "UNSTABLE RANKING", t: "Оценивать устойчивость рангов на повторных разбиениях, а не доверять единственному результату.", c: C.stat },
];
const LIMITS = [
  "Небольшой основной набор Cleveland (303 записи)",
  "Зависимость от выбранной модели и постановки",
  "Ограниченное обобщение на другие данные и алгоритмы",
  "Важность ≠ причинный эффект и не медицинская значимость",
];

export function S7({ runKey }: { runKey: number }) {
  const step = useSteps(T, runKey);
  const concl = [step >= 2, step >= 3, step >= 4, step >= 5];
  const hi = (i: number) => step === i + 2;
  return (
    <div className="slide" style={{ paddingTop: 62 }}>
      <Glow x={1300} y={300} size={700} color={C.stat} opacity={0.05} />
      <Reveal show={step >= 1} y={10}>
        <h2 className="h-display" style={{ margin: 0, fontSize: 50 }}>ЧТО ЭТО МЕНЯЕТ В ИНТЕРПРЕТАЦИИ МОДЕЛЕЙ?</h2>
      </Reveal>

      <div style={{ display: "grid", gridTemplateColumns: "820px 1fr", gap: 40, marginTop: 20 }}>
        <div>
          <div className="kicker" style={{ marginBottom: 8 }}>Научные выводы</div>
          {CONCL.map((c, i) => (
            <Reveal key={i} show={concl[i]} y={14}>
              <div style={{ display: "grid", gridTemplateColumns: "50px 1fr", gap: 8, height: 100, borderTop: `1px solid ${C.line}`, paddingTop: 10 }}>
                <span className="mono" style={{ fontSize: 24, color: c.c }}>{i + 1}</span>
                <div>
                  <div style={{ fontSize: 26, fontWeight: 650, lineHeight: 1.15 }}>{c.t}</div>
                  <div style={{ fontSize: 19, lineHeight: 1.28, color: C.text2, marginTop: 3 }}>{c.d}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, alignContent: "start", marginTop: 30 }}>
          {MINIS.map((M, i) => (
            <Reveal key={i} show={concl[i]} y={10}>
              <motion.div className="surface" initial={false}
                animate={{ borderColor: hi(i) ? CONCL[i].c : "rgba(241,238,232,0.07)", boxShadow: hi(i) ? `0 0 0 1px ${CONCL[i].c}, 0 0 32px -6px ${CONCL[i].c}` : "0 0 0 0 transparent", scale: hi(i) ? 1.015 : 1 }}
                transition={{ duration: 0.5 }} style={{ borderRadius: 12, padding: "10px 18px", height: 184 }}>
                <div style={{ fontSize: 17, color: C.text2, marginBottom: 6 }}>{i + 1} · {MINI_T[i]}</div>
                {concl[i] && <M />}
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* рекомендации → схема аудита */}
      <div style={{ position: "absolute", left: 88, top: 570, width: 1744 }}>
        <Reveal show={step >= 7} y={6}><div className="kicker" style={{ marginBottom: 8 }}>Практические рекомендации</div></Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22, position: "relative" }}>
          {RECS.map((r, i) => (
            <Reveal key={r.k} show={step >= 7} delay={i * 0.9} y={16}>
              <div className="surface" style={{ borderRadius: 12, padding: "14px 22px", height: 178, borderLeft: `4px solid ${r.c}` }}>
                <div className="mono" style={{ fontSize: 18, letterSpacing: "0.1em", color: r.c }}>{`0${i + 1} · ${r.k}`}</div>
                <div style={{ fontSize: 21, lineHeight: 1.32, marginTop: 8 }}>{r.t}</div>
              </div>
            </Reveal>
          ))}
        </div>
        {/* единая схема аудита */}
        <Reveal show={step >= 9} y={10} style={{ marginTop: 14 }}>
          <div style={{ position: "relative", height: 54 }}>
            <svg width={1744} height={54} style={{ position: "absolute", left: 0, top: 0 }}>
              {[0, 1, 2].map((i) => (
                <motion.path key={i} d={`M${290 + i * 582} 0 L${290 + i * 582} 20 L872 20 L872 30`} fill="none" stroke={RECS[i].c} strokeWidth={2} initial={{ pathLength: 0 }} animate={{ pathLength: step >= 9 ? 1 : 0 }} transition={{ duration: 0.8, delay: i * 0.2 }} />
              ))}
            </svg>
            <div className="mono" style={{ position: "absolute", left: 372, width: 1000, top: 28, textAlign: "center", fontSize: 19, letterSpacing: "0.12em", color: C.text, border: `1px solid ${C.stat}`, borderRadius: 8, padding: "2px 0", background: "rgba(232,212,168,0.07)" }}>
              АУДИТ ВАЖНОСТИ ПРИЗНАКОВ: шум-контроль → группа → устойчивость
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal show={step >= 6} y={10} style={{ position: "absolute", left: 88, right: 88, bottom: 60 }}>
        <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 10, display: "flex", gap: 28, alignItems: "flex-start" }}>
          <span className="mono" style={{ fontSize: 16, letterSpacing: "0.12em", color: C.noise, paddingTop: 4, whiteSpace: "nowrap" }}>ОГРАНИЧЕНИЯ</span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22, fontSize: 18, color: C.text2, lineHeight: 1.28 }}>
            {LIMITS.map((l) => <div key={l}>{l}</div>)}
          </div>
        </div>
      </Reveal>
    </div>
  );
}
