import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { C, Reveal, Seg, ease } from "../ui/ui";
import { BoxDots, YAxis, niceTicks } from "../ui/charts";
import { Num, useSteps } from "../lib/hooks";
import {
  F,
  FEATURES,
  KS,
  REPEATS,
  RHOS,
  cl,
  fmt,
  fmtRho,
  four,
  pairSeries,
  pooledOverRho,
  rhoTestSeries,
  series,
  type KIdx,
  type MIdx,
  type Outcome,
  type RIdx,
} from "../lib/data";
import { gauss, lin, median, quantile, rng } from "../lib/stats";

const METHOD_NAMES = ["MDI", "PI", "MDI-OOB"];
const SHORT = ["MDI", "PI", "OOB"];
const TIMES = [300, 2400, 4300, 5800, 9200, 11200, 12800, 14800, 17000, 19200];

/* ---------- вспомогательные вычисления ---------- */
const scaleCache = new Map<string, number>();
function scaleMax(o: Outcome, m: MIdx) {
  const key = `${o}-${m}`;
  if (!scaleCache.has(key)) {
    let mx = 0;
    for (let k = 0; k < 3; k++)
      for (let r = 0; r < 3; r++)
        for (let f = 0; f < 15; f++) mx = Math.max(mx, median(series(o, k as KIdx, r as RIdx, m, f, "score")));
    scaleCache.set(key, mx);
  }
  return scaleCache.get(key)!;
}

function Panel({
  letter,
  title,
  q,
  color,
  x,
  w,
  show,
  children,
  delay = 0,
}: {
  letter: string;
  title: string;
  q: string;
  color: string;
  x: number;
  w: number;
  show: boolean;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <Reveal show={show} delay={delay} y={18} style={{ position: "absolute", left: x, top: 214, width: w, height: 596 }}>
      <div className="surface" style={{ width: w, height: 596, borderRadius: 14, padding: "16px 20px 0", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 3, background: color, opacity: 0.85 }} />
        <div className="mono" style={{ fontSize: 16, letterSpacing: "0.14em", color }}>
          {letter} · {title}
        </div>
        <div className="h-display" style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.22, letterSpacing: "-0.005em", marginTop: 6, height: 54 }}>
          {q}
        </div>
        <div style={{ position: "relative", marginTop: 12 }}>{children}</div>
      </div>
    </Reveal>
  );
}

/* ---------- A1: рейтинг (ladder) ---------- */
function Ladder({ o, k, r, m, rep, visible }: { o: Outcome; k: KIdx; r: RIdx; m: MIdx; rep: number | null; visible: Set<string> }) {
  const mx = scaleMax(o, m);
  const rows = FEATURES.filter((f) => visible.has(f))
    .map((f) => {
      if (rep !== null) return { f, score: cl.scores[o][rep][k][r][m][F[f]], rank: cl.ranks[o][rep][k][r][m][F[f]] };
      return { f, score: median(series(o, k, r, m, F[f], "score")), rank: median(series(o, k, r, m, F[f], "rank")) };
    })
    .sort((a, b) => a.rank - b.rank || b.score - a.score);
  return (
    <div style={{ width: 290 }}>
      <div className="mono" style={{ fontSize: 16, color: C.text2, height: 40, lineHeight: 1.25 }}>
        РЕЙТИНГ · {METHOD_NAMES[m]}
        <br />
        {rep === null ? "медиана 30 повторов" : `повтор ${rep + 1}`}
      </div>
      <div style={{ position: "relative", height: 15 * 29 }}>
        {rows.map((row, i) => {
          const isNoise = row.f === "noise";
          const isCopy = row.f === "copy";
          const isHR = row.f === "thalach";
          const col = isNoise || isCopy ? C.noise : C.real;
          return (
            <motion.div
              key={row.f}
              layout
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ layout: { duration: 0.95, ease }, opacity: { duration: 0.45 }, x: { duration: 0.5, ease } }}
              style={{
                display: "grid",
                gridTemplateColumns: "26px 88px 1fr 54px",
                alignItems: "center",
                height: 29,
                padding: "0 6px",
                margin: "0 -6px",
                borderRadius: 6,
                background: isNoise || isCopy ? "rgba(229,155,133,0.12)" : isHR ? "rgba(168,198,176,0.13)" : "transparent",
              }}
            >
              <span className="mono" style={{ fontSize: 16, color: C.text2 }}>
                {i + 1}
              </span>
              <span className="mono" style={{ fontSize: 17, color: isNoise || isCopy ? C.noise : isHR ? C.real : C.text, fontWeight: isHR || isNoise || isCopy ? 500 : 400 }}>
                {row.f}
              </span>
              <span style={{ height: 8, background: "rgba(241,238,232,0.06)", borderRadius: 2, position: "relative", overflow: "hidden", marginRight: 8 }}>
                <motion.span
                  style={{ position: "absolute", left: 0, top: 0, bottom: 0, background: col, borderRadius: 2, opacity: 0.9 }}
                  initial={false}
                  animate={{ width: `${Math.max(0, Math.min(1, row.score / mx)) * 100}%` }}
                  transition={{ duration: 0.8, ease }}
                />
              </span>
              <span className="mono" style={{ fontSize: 16, textAlign: "right", color: C.text2 }}>
                {fmt(row.score, 3)}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- A2: доля шума по MDI ---------- */
function NoiseShare({ o, k, rep, rho }: { o: Outcome; k: KIdx; rep: number | null; rho: RIdx }) {
  void rho;
  const W = 326, H = 188, pl = 40, pr = 4, pt = 12, pb = 50;
  const data = ([0, 1, 2] as KIdx[]).map((ki) => pooledOverRho(o, ki, 0, F.noise, "score").map((v) => v * 100));
  const mx = Math.max(...data.flat());
  const { ticks, step } = niceTicks(0, mx * 1.08, 4);
  const y = lin(0, ticks[ticks.length - 1], H - pb, pt);
  const gw = (W - pl - pr) / 3;
  return (
    <svg width={W} height={H} style={{ overflow: "visible" }}>
      <YAxis x={pl} x2={W - pr} y={y} ticks={ticks} step={step} />
      {data.map((vals, i) => {
        const cx = pl + gw * (i + 0.5);
        const sel = i === k;
        return (
          <g key={i}>
            {sel && <rect x={pl + gw * i + 4} y={pt - 4} width={gw - 8} height={H - pb - pt + 8} rx={6} fill={C.noise} fillOpacity={0.07} />}
            <BoxDots cx={cx} bw={34} vals={vals} y={y} color={C.noise} hi={rep === null ? undefined : (j) => j % REPEATS === rep} dim={sel ? 1 : 0.62} delay={i * 0.12} r={2.3} spread={20} />
            <text x={cx} y={H - pb + 22} textAnchor="middle" fontSize={17} fill={sel ? C.text : C.text2}>
              K = {KS[i]}
            </text>
            <text x={cx} y={H - pb + 43} textAnchor="middle" fontSize={17} fill={C.noise} fontWeight={500}>
              {fmt(median(vals), 2)}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- A3: ранг шума по методам ---------- */
function NoiseRank({ o, k, m, rep }: { o: Outcome; k: KIdx; m: MIdx; rep: number | null }) {
  const W = 326, H = 196, pl = 30, pr = 4, pt = 10, pb = 50;
  const y = lin(1, 15, pt, H - pb);
  const gw = (W - pl - pr) / 3;
  const { ticks, step } = { ticks: [1, 5, 10, 15], step: 1 };
  return (
    <svg width={W} height={H} style={{ overflow: "visible" }}>
      <YAxis x={pl} x2={W - pr} y={y} ticks={ticks} step={step} />
      {([0, 1, 2] as KIdx[]).map((ki) => {
        const sel = ki === k;
        return (
          <g key={ki}>
            {sel && <rect x={pl + gw * ki + 3} y={pt - 6} width={gw - 6} height={H - pb - pt + 10} rx={6} fill={C.noise} fillOpacity={0.07} />}
            {([0, 1, 2] as MIdx[]).map((mi) => {
              const vals = pooledOverRho(o, ki, mi, F.noise, "rank");
              const cx = pl + gw * ki + (gw / 3) * (mi + 0.5);
              return (
                <g key={mi}>
                  <BoxDots cx={cx} bw={13} vals={vals} y={y} color={C.noise} hi={rep === null ? undefined : (j) => j % REPEATS === rep} dim={mi === m ? 1 : 0.5} delay={ki * 0.1 + mi * 0.05} r={1.9} spread={8} />
                  <text x={cx} y={H - pb + 20} textAnchor="middle" fontSize={16} fill={mi === m ? C.method : C.text2} fontWeight={mi === m ? 600 : 400}>
                    {SHORT[mi]}
                  </text>
                </g>
              );
            })}
            <text x={pl + gw * (ki + 0.5)} y={H - pb + 42} textAnchor="middle" fontSize={17} fill={sel ? C.text : C.text2}>
              K = {KS[ki]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- B1: механизм (scatter) ---------- */
function Mechanism({ r, o, k }: { r: RIdx; o: Outcome; k: KIdx }) {
  const W = 500, H = 150, pl = 40, pt = 8, pb = 28;
  const pts = useMemo(() => {
    const g = rng(20261205);
    const hr = cl.thalach;
    const mean = hr.reduce((a, b) => a + b, 0) / hr.length;
    const sd = Math.sqrt(hr.reduce((a, b) => a + (b - mean) ** 2, 0) / hr.length);
    return hr.filter((_, i) => i % 2 === 0).map((v) => ({ v, z: (v - mean) / sd, e: gauss(g) }));
  }, []);
  const x = lin(70, 205, pl, W - 6);
  const rho = RHOS[r];
  const y = lin(-3.2, 3.2, H - pb, pt);
  const obs = median(rhoTestSeries(o, k, r));
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", height: 26 }}>
        <span style={{ fontSize: 18, color: C.text2 }}>
          <span style={{ color: C.real }}>thalach</span> и его <span style={{ color: C.noise }}>копия</span>
        </span>
        <span className="mono" style={{ fontSize: 17, color: C.stat }}>
          ρ = {fmtRho(rho)} · ρ² = {fmt(rho * rho, 2)}
        </span>
      </div>
      <svg width={W} height={H} style={{ overflow: "visible" }}>
        <line x1={pl} x2={W - 6} y1={y(0)} y2={y(0)} stroke={C.line} strokeDasharray="2 5" />
        {pts.map((p, i) => {
          const cy = y(Math.max(-3.2, Math.min(3.2, rho * p.z + Math.sqrt(1 - rho * rho) * p.e)));
          return (
            <circle
              key={i}
              cx={x(p.v)}
              cy={cy}
              r={3}
              fill={C.noise}
              fillOpacity={0.62}
              style={{ cy: `${cy}px`, transition: "cy 1.1s cubic-bezier(.22,1,.36,1)", animation: `dotin .5s ${i * 0.006}s both` } as React.CSSProperties}
            />
          );
        })}
        {[80, 120, 160, 200].map((t) => (
          <text key={t} x={x(t)} y={H - 8} textAnchor="middle" fontSize={16} fill={C.real}>
            {t}
          </text>
        ))}
        <text x={pl - 6} y={pt + 12} textAnchor="end" fontSize={16} fill={C.noise}>
          копия
        </text>
        <text x={W - 6} y={H - 8 - 20} textAnchor="end" fontSize={16} fill={C.text2} opacity={0}>
          .
        </text>
      </svg>
      <div className="mono" style={{ fontSize: 16, color: C.text2, marginTop: 2, lineHeight: 1.3 }}>
        иллюстрация: реальные ЧСС + копия по формуле
        <br />
        ρ на тесте (медиана 30 повторов): <span style={{ color: C.stat }}>{fmt(obs, 2)}</span>
      </div>
    </div>
  );
}

/* ---------- B2: PI thalach / copy / пара ---------- */
function PiChart({ o, k, r, rep }: { o: Outcome; k: KIdx; r: RIdx; rep: number | null }) {
  const W = 500, H = 170, pl = 52, pr = 4, pt: number = 10, pb = 32;
  const groups = ([0, 1, 2] as RIdx[]).map((ri) => ({
    thalach: series(o, k, ri, 1, F.thalach, "score"),
    copy: series(o, k, ri, 1, F.copy, "score"),
    pair: pairSeries(o, k, ri),
  }));
  const all = groups.flatMap((g) => [...g.thalach, ...g.copy, ...g.pair]);
  const lo = Math.min(0, Math.min(...all) * 1.1), hi = Math.max(...all) * 1.12;
  const { ticks, step } = niceTicks(lo, hi, 4);
  const y = lin(ticks[0] < lo ? ticks[0] : lo, ticks[ticks.length - 1] > hi ? ticks[ticks.length - 1] : hi, H - pb, pt);
  const gw = (W - pl - pr) / 3;
  const hiF = rep === null ? undefined : (j: number) => j === rep;
  return (
    <svg width={W} height={H} style={{ overflow: "visible" }}>
      <YAxis x={pl} x2={W - pr} y={y} ticks={ticks} step={step} />
      {groups.map((g, ri) => {
        const sel = ri === r;
        const base = pl + gw * ri;
        const series3 = [
          { v: g.thalach, c: C.real },
          { v: g.copy, c: C.noise },
          { v: g.pair, c: C.stat },
        ];
        return (
          <g key={ri}>
            {sel && <rect x={base + 3} y={pt - 4} width={gw - 6} height={H - pb - pt + 8} rx={6} fill={C.stat} fillOpacity={0.06} />}
            {series3.map((s, si) => (
              <BoxDots key={si} cx={base + gw * (0.2 + 0.3 * si)} bw={22} vals={s.v} y={y} color={s.c} hi={hiF} hiColor={C.text} dim={sel ? 1 : 0.6} delay={ri * 0.1 + si * 0.06} r={2.2} spread={11} />
            ))}
            <text x={base + gw / 2} y={H - 8} textAnchor="middle" fontSize={17} fill={sel ? C.text : C.text2}>
              ρ = {fmtRho(RHOS[ri])}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- C1: тепловая карта ---------- */
function Heatmap({ o, m, k, r, rep, onPick }: { o: Outcome; m: MIdx; k: KIdx; r: RIdx; rep: number | null; onPick: (k: KIdx, r: RIdx) => void }) {
  const cw = 130, ch = 80, gap = 3, lx = 56;
  const med0 = median(series(o, 0, 0, m, F.thalach, "rank"));
  return (
    <div style={{ position: "relative", width: 460, height: 30 + 3 * (ch + gap) }}>
      {RHOS.map((rho, ri) => (
        <div key={ri} className="mono" style={{ position: "absolute", left: lx + ri * (cw + gap), top: 0, width: cw, textAlign: "center", fontSize: 17, color: ri === r ? C.text : C.text2 }}>
          ρ = {fmtRho(rho)}
        </div>
      ))}
      {KS.map((kk, ki) => (
        <div key={ki} className="mono" style={{ position: "absolute", left: 0, top: 30 + ki * (ch + gap), width: lx - 6, height: ch, display: "flex", alignItems: "center", fontSize: 17, color: ki === k ? C.text : C.text2 }}>
          K={kk}
        </div>
      ))}
      {KS.map((_, ki) =>
        RHOS.map((_, ri) => {
          const vals = series(o, ki as KIdx, ri as RIdx, m, F.thalach, "rank");
          const md = median(vals);
          const q1 = quantile(vals, 0.25), q3 = quantile(vals, 0.75);
          const d = md - med0;
          const sel = ki === k && ri === r;
          const a = 0.08 + 0.58 * (1 - (md - 1) / 14);
          const repV = rep === null ? null : vals[rep];
          return (
            <motion.button
              key={`${ki}${ri}`}
              type="button"
              onClick={(e) => {
                onPick(ki as KIdx, ri as RIdx);
                e.currentTarget.blur();
              }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1, backgroundColor: `rgba(168,198,176,${a})` }}
              transition={{ duration: 0.7, delay: (ki * 3 + ri) * 0.05, ease }}
              style={{
                position: "absolute",
                left: lx + ri * (cw + gap),
                top: 30 + ki * (ch + gap),
                width: cw,
                height: ch,
                borderRadius: 8,
                border: sel ? `2px solid ${C.stat}` : "1px solid rgba(241,238,232,0.08)",
                padding: "6px 8px",
                textAlign: "left",
                color: C.text,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span className="mono" style={{ fontSize: 28, fontWeight: 500, lineHeight: 1 }}>
                  {fmt(md, md % 1 ? 1 : 0)}
                </span>
                <span className="mono" style={{ fontSize: 16, color: d === 0 ? C.text2 : C.stat }}>
                  {d === 0 ? "·" : `${d > 0 ? "▼" : "▲"}${fmt(Math.abs(d), Math.abs(d) % 1 ? 1 : 0)}`}
                </span>
              </div>
              <div className="mono" style={{ fontSize: 16, color: "#d6d3cc", marginTop: 4 }}>
                IQR {fmt(q1, q1 % 1 ? 1 : 0)}–{fmt(q3, q3 % 1 ? 1 : 0)}
              </div>
              <svg width={cw - 16} height={16} style={{ marginTop: 3, overflow: "visible" }}>
                {vals.map((v, i) => (
                  <circle key={i} cx={((v - 1) / 14) * (cw - 20) + 2} cy={5 + (i % 3) * 3.5} r={1.9} fill={C.text} fillOpacity={0.55} />
                ))}
                {repV !== null && <circle cx={((repV - 1) / 14) * (cw - 20) + 2} cy={8} r={4.5} fill={C.stat} stroke={C.bg} />}
              </svg>
            </motion.button>
          );
        })
      )}
    </div>
  );
}

/* ---------- C2: распределение D ---------- */
function DPlot({ o, rep, show2 }: { o: Outcome; rep: number | null; show2: boolean }) {
  const W = 460, H = 150, pl = 108, pr = 14;
  const lim = Math.max(2, Math.ceil(Math.max(...cl.D.flat().map(Math.abs))));
  const x = lin(-lim, lim, pl, W - pr);
  const names = ["Диагноз", "Моделир."];
  return (
    <svg width={W} height={H} style={{ overflow: "visible" }}>
      {[-1, 1].map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={4} y2={H - 30} stroke={C.stat} strokeOpacity={0.55} strokeDasharray="4 4" />
      ))}
      <line x1={x(0)} x2={x(0)} y1={4} y2={H - 30} stroke={C.line} />
      {[0, 1].map((oi) => {
        const vals = cl.D[oi];
        const cy0 = 32 + oi * 48;
        const counts = new Map<number, number>();
        const neg = vals.filter((v) => v < 0).length, pos = vals.filter((v) => v > 0).length, tie = vals.length - neg - pos;
        return (
          <motion.g key={oi} initial={{ opacity: 0 }} animate={{ opacity: show2 ? (oi === o ? 1 : 0.55) : 0 }} transition={{ duration: 0.6, delay: oi * 0.25 }}>
            <text x={0} y={cy0 - 6} fontSize={17} fill={oi === o ? C.text : C.text2}>
              {names[oi]}
            </text>
            <text x={0} y={cy0 + 15} fontSize={16} fill={C.text2}>
              ρ{neg} K{pos} ={tie}
            </text>
            {vals.map((v, i) => {
              const key = Math.round(v * 1000);
              const lvl = counts.get(key) ?? 0;
              counts.set(key, lvl + 1);
              const on = rep === i;
              const col = Math.floor(lvl / 4);
              const dx = Math.ceil(col / 2) * 7 * (col % 2 ? 1 : -1);
              return (
                <circle key={i} cx={x(v) + dx} cy={cy0 + 6 - (lvl % 4) * 6.5} r={on ? 6 : 3.4} fill={on ? C.stat : oi === 0 ? C.real : C.real} fillOpacity={on ? 1 : 0.75} stroke={on ? C.bg : "none"} strokeWidth={1.5}
                  style={{ animation: `dotin .4s ${0.3 + i * 0.02}s both` }} />
              );
            })}
            <path d={`M${x(median(vals))},${cy0 + 14} l7,7 l-7,7 l-7,-7 z`} fill={C.stat} />
          </motion.g>
        );
      })}
      <text x={pl} y={H - 8} fontSize={16} fill={C.text2}>
        ← сильнее ρ
      </text>
      <text x={W - pr} y={H - 8} fontSize={16} fill={C.text2} textAnchor="end">
        сильнее K →
      </text>
      
    </svg>
  );
}

/* ---------- основной слайд ---------- */
export function S6({ runKey }: { runKey: number }) {
  const stepRaw = useSteps(TIMES, runKey);
  const [manual, setManual] = useState(false);
  const [o, setO] = useState<Outcome>(0);
  const [k, setK] = useState<KIdx>(2);
  const [r, setR] = useState<RIdx>(2);
  const [m, setM] = useState<MIdx>(1);
  const [rep, setRep] = useState<number | null>(null);

  useEffect(() => {
    setManual(false);
    setO(0);
    setRep(null);
  }, [runKey]);

  const step = manual ? TIMES.length : stepRaw;
  const autoK: KIdx = stepRaw <= 2 ? 0 : stepRaw === 3 ? 1 : 2;
  const autoR: RIdx = stepRaw <= 5 ? 0 : stepRaw === 6 ? 1 : 2;
  const autoM: MIdx = stepRaw < 5 ? 0 : 1;
  const K = manual ? k : autoK;
  const R = manual ? r : autoR;
  const M = manual ? m : autoM;

  const touch = () => {
    if (!manual) {
      setK(autoK);
      setR(autoR);
      setM(autoM);
      setManual(true);
    }
  };
  const visible = useMemo(() => {
    const s = new Set(FEATURES);
    if (!manual && step < 5) s.delete("copy");
    if (!manual && step < 2) s.delete("noise");
    return s;
  }, [manual, step]);

  const fc = four.noiseShareMDI;
  const fcMean = (key: string) => (fc[key].reduce((a, b) => a + b, 0) / fc[key].length) * 100;
  const f2 = fcMean("2"), f16 = fcMean("16"), fcont = fcMean("continuous");
  const otherMin = Math.min(...(["MDI-OOB", "Permutation"] as const).flatMap((mm) => four.K.map((kk) => four.noiseScoreMean[mm][kk]))) * 100;
  const otherMax = Math.max(...(["MDI-OOB", "Permutation"] as const).flatMap((mm) => four.K.map((kk) => four.noiseScoreMean[mm][kk]))) * 100;

  return (
    <div className="slide" style={{ padding: 0 }}>
      {/* заголовок */}
      <div style={{ position: "absolute", left: 88, top: 62, right: 88, display: "flex", alignItems: "baseline", gap: 36 }}>
        <Reveal show={step >= 1} y={10}>
          <h2 className="h-display" style={{ margin: 0, fontSize: 52 }}>ЧТО ПОКАЗАЛ ЭКСПЕРИМЕНТ?</h2>
        </Reveal>
        <Reveal show={step >= 1} delay={0.3} y={6}>
          <span className="mono" style={{ fontSize: 17, color: C.text2, letterSpacing: "0.04em" }}>
            Cleveland · 303 записи · RF 300 деревьев · 30 повторов · 15 признаков в рейтинге
          </span>
        </Reveal>
      </div>

      {/* панель управления */}
      <Reveal show={step >= 1} delay={0.2} y={8} style={{ position: "absolute", left: 88, top: 140, right: 88 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, height: 52 }}>
          <Seg<number> label="Исход" value={o} onChange={(v) => { touch(); setO(v as Outcome); }}
            options={[{ v: 0, label: "Диагноз UCI" }, { v: 1, label: "Моделируемая метка" }]} />
          <span className="mono" style={{ fontSize: 17, color: C.text2 }}>K</span>
          <Seg<number> label="Кардинальность" value={K} onChange={(v) => { touch(); setK(v as KIdx); }}
            options={KS.map((v, i) => ({ v: i, label: v }))} />
          <span className="mono" style={{ fontSize: 17, color: C.text2 }}>ρ</span>
          <Seg<number> label="Корреляция" value={R} onChange={(v) => { touch(); setR(v as RIdx); }}
            options={RHOS.map((v, i) => ({ v: i, label: fmtRho(v) }))} />
          <Seg<number> label="Метод" value={M} onChange={(v) => { touch(); setM(v as MIdx); }}
            options={METHOD_NAMES.map((v, i) => ({ v: i, label: v }))} />
          <span className="mono" style={{ fontSize: 17, color: C.text2 }}>Повтор</span>
          <Seg<string> label="Повтор" value={rep === null ? "all" : "one"} onChange={(v) => { touch(); setRep(v === "all" ? null : rep ?? 0); }}
            options={[{ v: "all", label: "все 30" }, { v: "one", label: rep === null ? "один" : `№ ${rep + 1}` }]} />
          <input
            type="range"
            min={1}
            max={REPEATS}
            value={(rep ?? 0) + 1}
            disabled={rep === null}
            aria-label="Номер повтора"
            style={{ width: 150, opacity: rep === null ? 0.3 : 1 }}
            onChange={(e) => { touch(); setRep(Number(e.target.value) - 1); }}
            onPointerUp={(e) => (e.currentTarget as HTMLInputElement).blur()}
          />
        </div>
      </Reveal>

      {/* A */}
      <Panel letter="A" title="CARDINALITY EFFECT" q="Что происходит с MDI при увеличении кардинальности шума?" color={C.noise} x={88} w={680} show={step >= 1}>
        <div style={{ display: "flex", gap: 22 }}>
          <Ladder o={o} k={K} r={R} m={M} rep={rep} visible={visible} />
          <div style={{ width: 326 }}>
            <Reveal show={step >= 4} y={10}>
              <div style={{ fontSize: 17, color: C.text2, height: 24 }}>Доля шума в MDI, % <span style={{ color: C.noise }}>(по повторам)</span></div>
              {step >= 4 && <NoiseShare o={o} k={K} rep={rep} rho={R} />}
            </Reveal>
            <Reveal show={step >= 4} delay={0.25} y={10} style={{ marginTop: 6 }}>
              <div style={{ fontSize: 17, color: C.text2, height: 24 }}>Место шума: 1 — выше всех, 15 — ниже</div>
              {step >= 4 && <NoiseRank o={o} k={K} m={M} rep={rep} />}
            </Reveal>
          </div>
        </div>
      </Panel>

      {/* B */}
      <Panel letter="B" title="CORRELATION EFFECT" q="Как корреляция меняет индивидуальную оценку важности?" color={C.real} x={788} w={540} show={step >= 5}>
        <Mechanism r={R} o={o} k={K} />
        <div style={{ marginTop: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", height: 26 }}>
            <span style={{ fontSize: 17, color: C.text2 }}>Падение ROC-AUC при перестановке (PI)</span>
          </div>
          <div style={{ display: "flex", gap: 18, fontSize: 17, height: 24, color: C.text2 }}>
            <span><span style={{ color: C.real }}>●</span> thalach</span>
            <span><span style={{ color: C.noise }}>●</span> копия</span>
            <span><span style={{ color: C.stat }}>●</span> пара вместе</span>
          </div>
          {step >= 5 && <PiChart o={o} k={K} r={R} rep={rep} />}
        </div>
      </Panel>

      {/* C */}
      <Panel letter="C" title="COMPARISON" q="Какой эффект сильнее влияет на ранжирование?" color={C.method} x={1348} w={500} show={step >= 8}>
        <div style={{ fontSize: 17, color: C.text2, height: 24 }}>
          Место <span style={{ color: C.real }}>thalach</span>, медиана · ▼ хуже, чем в K=2, ρ=0
        </div>
        {step >= 8 && <Heatmap o={o} m={M} k={K} r={R} rep={rep} onPick={(kk, rr) => { touch(); setK(kk); setR(rr); }} />}
        <Reveal show={step >= 9} y={12} style={{ marginTop: 6 }}>
          <div style={{ fontSize: 17, color: C.text2, height: 24 }}>
            Контраст D по 30 повторам
          </div>
          <DPlot o={o} rep={rep} show2={step >= 9} />
        </Reveal>
      </Panel>

      {/* нижняя строка */}
      <Reveal show={step >= 10} y={16} style={{ position: "absolute", left: 88, top: 826, width: 1760, height: 186 }}>
        <div style={{ display: "grid", gridTemplateColumns: "600px 640px 1fr", gap: 20, height: 186 }}>
          {/* 4 центра */}
          <div className="surface" style={{ borderRadius: 14, padding: "14px 20px", position: "relative" }}>
            <div className="mono" style={{ fontSize: 16, letterSpacing: "0.12em", color: C.stat }}>
              ОТДЕЛЬНАЯ ПРОВЕРКА · 4 ЦЕНТРА · 920 ЗАПИСЕЙ
            </div>
            <div style={{ fontSize: 19, color: C.text2, marginTop: 4 }}>Доля шума по MDI · K = 2 → 16 → непрерывный</div>
            <div style={{ display: "flex", gap: 14, alignItems: "flex-end", marginTop: 10, height: 86 }}>
              {[{ l: "K = 2", v: f2 }, { l: "K = 16", v: f16 }, { l: "непр.", v: fcont }].map((b, i) => (
                <div key={i} style={{ width: 96 }}>
                  <div className="mono" style={{ fontSize: 22, color: C.noise, fontWeight: 500 }}>
                    <Num value={b.v} decimals={2} suffix="%" enabled={step >= 10} duration={1.1} />
                  </div>
                  <motion.div initial={{ width: 0 }} animate={{ width: step >= 10 ? `${(b.v / 10) * 100}%` : 0 }} transition={{ duration: 1, delay: 0.2 + i * 0.15, ease }} style={{ height: 12, background: C.noise, borderRadius: 3, margin: "4px 0" }} />
                  <div className="mono" style={{ fontSize: 16, color: C.text2 }}>{b.l}</div>
                </div>
              ))}
              <div style={{ fontSize: 16, color: C.text2, lineHeight: 1.3, marginLeft: 6, flex: 1 }}>
                MDI-OOB и PI: {fmt(otherMin, 2)}…{fmt(otherMax, 2)}% — рост не виден. 6 повторов, полусинтетический исход, ρ до 0,95.
              </div>
            </div>
          </div>

          {/* вердикт */}
          <div className="surface" style={{ borderRadius: 14, padding: "14px 24px", borderColor: "rgba(232,212,168,0.35)" }}>
            <div className="mono" style={{ fontSize: 16, letterSpacing: "0.12em", color: C.stat }}>ВЫВОД ПО ДАННЫМ</div>
            <div className="h-display" style={{ fontSize: 33, fontWeight: 650, marginTop: 6, lineHeight: 1.1 }}>
              Универсального победителя нет
            </div>
            <div style={{ display: "flex", gap: 26, marginTop: 14 }}>
              {[
                { a: "17 из 30", b: "ρ сильнее K\n(диагноз)" },
                { a: "−0,67", b: "медиана D,\nместа" },
                { a: "≥ 23 и ≥ 1", b: "порог команды:\nне достигнут" },
              ].map((s, i) => (
                <div key={i}>
                  <div className="mono" style={{ fontSize: 26, color: C.stat, fontWeight: 500 }}>{s.a}</div>
                  <div style={{ fontSize: 17, color: C.text2, whiteSpace: "pre-line", lineHeight: 1.25, marginTop: 2 }}>{s.b}</div>
                </div>
              ))}
            </div>
          </div>

          {/* происхождение чисел */}
          <div className="surface" style={{ borderRadius: 14, padding: "14px 20px" }}>
            <div className="mono" style={{ fontSize: 16, letterSpacing: "0.12em", color: C.method }}>ОТКУДА ЭТИ ЧИСЛА</div>
            <div className="mono" style={{ fontSize: 17, lineHeight: 1.5, marginTop: 8, color: C.text }}>
              cleveland_study.py
              <br />
              <span style={{ color: C.text2 }}>→</span> results/cleveland/
              <br />
              &nbsp;&nbsp;scores.csv.gz <span style={{ color: C.text2 }}>24 300 строк</span>
              <br />
              &nbsp;&nbsp;paired.csv <span style={{ color: C.text2 }}>D, 60 строк</span>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
