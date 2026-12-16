import { useMemo } from "react";
import { motion } from "framer-motion";
import { C, Glow, Reveal } from "../ui/ui";
import { useSteps } from "../lib/hooks";
import { cl, fmt, fmtRho, KS, RHOS } from "../lib/data";
import { gauss, rng } from "../lib/stats";

const T = [200, 1100, 2300, 3300, 4300, 5000, 8800, 9600, 10800, 12200, 13400];
// 1 заголовок · 2 датасет · 3 факторы · 4 K · 5 ρ · 6 матрица стартует (9 ячеек по 0,42 с) · 7 методы · 8 пример · 9 второй опыт · 10 ИИ · 11 pipeline

function Chip({ children, color, show, delay = 0 }: { children: React.ReactNode; color: string; show: boolean; delay?: number }) {
  return (
    <Reveal show={show} delay={delay} y={8} duration={0.45}>
      <span className="mono" style={{ display: "inline-block", fontSize: 22, padding: "5px 16px", border: `1px solid ${color}`, color, borderRadius: 8, background: "rgba(0,0,0,0.12)" }}>{children}</span>
    </Reveal>
  );
}

function Example({ step }: { step: number }) {
  const rows = useMemo(() => {
    const g = rng(5);
    const hr = cl.thalach;
    const mean = hr.reduce((a, b) => a + b, 0) / hr.length;
    const sd = Math.sqrt(hr.reduce((a, b) => a + (b - mean) ** 2, 0) / hr.length);
    return hr.slice(0, 6).map((v) => {
      const z = (v - mean) / sd;
      const copy = 0.9 * z + Math.sqrt(1 - 0.81) * gauss(g);
      return { v, copy, noise: Math.min(7, Math.floor(g() * 8)) + 1 };
    });
  }, []);
  const col = (show: boolean, c: string, head: string, sub: string, vals: string[]) => (
    <Reveal show={show} y={12}>
      <div style={{ textAlign: "center" }}>
        <div className="mono" style={{ fontSize: 19, color: c, fontWeight: 500 }}>{head}</div>
        <div className="mono" style={{ fontSize: 16, color: C.text2, height: 22 }}>{sub}</div>
        {vals.map((v, i) => (
          <div key={i} className="mono" style={{ fontSize: 22, height: 40, lineHeight: "40px", background: i % 2 ? "transparent" : "rgba(241,238,232,0.04)", color: c, borderRadius: 4 }}>{v}</div>
        ))}
      </div>
    </Reveal>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 1fr 1fr", gap: 12, marginTop: 6 }}>
      <div>
        <div style={{ height: 44 }} />
        {rows.map((_, i) => <div key={i} className="mono" style={{ fontSize: 17, height: 40, lineHeight: "40px", color: C.text2 }}>#{i + 1}</div>)}
      </div>
      {col(step >= 8, C.real, "thalach", "UCI · реальные", rows.map((r) => String(r.v)))}
      {col(step >= 8, C.noise, "copy", "ρ = 0,9 · искусств.", rows.map((r) => fmt(r.copy, 2)))}
      {col(step >= 8, C.noise, "noise", "K = 8 · искусств.", rows.map((r) => String(r.noise)))}
    </div>
  );
}

export function S5({ runKey }: { runKey: number }) {
  const step = useSteps(T, runKey);
  // активная ячейка матрицы: шаг 6 → ячейки подсвечиваются по очереди
  const cellTimes = Array.from({ length: 9 }, (_, i) => T[5] + i * 420);
  const matrixTick = useSteps(cellTimes, runKey);
  const active = step >= 6 ? matrixTick - 1 : -1;
  const done = matrixTick >= 9;

  const nodes = ["ДАННЫЕ", "+2 ПРИЗНАКА", "9 УСЛОВИЙ", "RANDOM FOREST", "3 МЕТОДА", "РЕЙТИНГ"];
  return (
    <div className="slide" style={{ paddingTop: 62 }}>
      <Glow x={500} y={400} size={800} color={C.real} opacity={0.07} />
      <Glow x={1300} y={420} size={700} color={C.noise} opacity={0.06} />
      <Reveal show={step >= 1} y={10}>
        <h2 className="h-display" style={{ margin: 0, fontSize: 48 }}>МЫ ИЗМЕНИЛИ СТРУКТУРУ ПРИЗНАКОВ, А НЕ ИСХОДНЫЕ ДАННЫЕ.</h2>
      </Reveal>

      {/* ряд 1 */}
      <div style={{ position: "absolute", left: 88, top: 140, width: 1744, display: "grid", gridTemplateColumns: "250px 650px 1fr", gap: 28 }}>
        {/* датасет */}
        <Reveal show={step >= 2} y={16}>
          <div className="surface" style={{ borderRadius: 14, padding: "18px 20px", height: 400, borderTop: `3px solid ${C.real}` }}>
            <div className="mono" style={{ fontSize: 16, letterSpacing: "0.1em", color: C.real }}>UCI HEART DISEASE</div>
            <div className="mono" style={{ fontSize: 17, color: C.text2, marginTop: 2 }}>Cleveland</div>
            <div className="mono" style={{ fontSize: 74, color: C.real, fontWeight: 500, lineHeight: 1, marginTop: 26 }}>303</div>
            <div style={{ fontSize: 22, color: C.text2 }}>записи</div>
            <div className="mono" style={{ fontSize: 74, color: C.real, fontWeight: 500, lineHeight: 1, marginTop: 22 }}>13</div>
            <div style={{ fontSize: 22, color: C.text2, lineHeight: 1.25 }}>исходных клинических признаков</div>
          </div>
        </Reveal>

        {/* факторы + матрица */}
        <div>
          <Reveal show={step >= 3} y={14}>
            <div style={{ display: "grid", gridTemplateColumns: "190px 1fr", alignItems: "center", rowGap: 10 }}>
              <div><div className="mono" style={{ fontSize: 16, color: C.noise, letterSpacing: "0.08em" }}>ФАКТОР A</div><div style={{ fontSize: 22 }}>Кардинальность</div></div>
              <div style={{ display: "flex", gap: 12 }}>{KS.map((k, i) => <Chip key={k} show={step >= 4} delay={i * 0.18} color={C.noise}>K = {k}</Chip>)}</div>
              <div><div className="mono" style={{ fontSize: 16, color: C.noise, letterSpacing: "0.08em" }}>ФАКТОР B</div><div style={{ fontSize: 22 }}>Корреляция</div></div>
              <div style={{ display: "flex", gap: 12 }}>{RHOS.map((r, i) => <Chip key={r} show={step >= 5} delay={i * 0.18} color={C.noise}>ρ = {fmtRho(r)}</Chip>)}</div>
            </div>
          </Reveal>
          <Reveal show={step >= 5} y={14} delay={0.3}>
            <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "60px repeat(3, 1fr)", gap: 6 }}>
              <div />
              {RHOS.map((r) => <div key={r} className="mono" style={{ fontSize: 17, color: C.text2, textAlign: "center" }}>ρ = {fmtRho(r)}</div>)}
              {KS.map((k, ki) => (
                <div key={k} style={{ display: "contents" }}>
                  <div className="mono" style={{ fontSize: 17, color: C.text2, display: "flex", alignItems: "center" }}>K={k}</div>
                  {RHOS.map((r, ri) => {
                    const idx = ki * 3 + ri;
                    const on = idx === active && !done;
                    const seen = step >= 6 && idx < matrixTick;
                    return (
                      <motion.div key={r} initial={false}
                        animate={{ backgroundColor: on ? "rgba(229,155,133,0.38)" : seen ? "rgba(229,155,133,0.14)" : "rgba(241,238,232,0.04)", scale: on ? 1.04 : 1 }}
                        transition={{ duration: 0.35 }}
                        style={{ height: 70, borderRadius: 8, border: `1px solid ${on ? C.noise : "rgba(241,238,232,0.1)"}`, padding: "8px 12px" }}>
                        <div className="mono" style={{ fontSize: 17, color: seen || on ? C.text : C.text2 }}>№ {idx + 1}</div>
                        <div className="mono" style={{ fontSize: 17, color: C.text2 }}>K={k} · ρ={fmtRho(r)}</div>
                      </motion.div>
                    );
                  })}
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* пример */}
        <Reveal show={step >= 8} y={16}>
          <div className="surface" style={{ borderRadius: 14, padding: "16px 24px", height: 400 }}>
            <div className="mono" style={{ fontSize: 16, letterSpacing: "0.1em", color: C.stat }}>РЕАЛЬНЫЙ ПРИЗНАК → ИСКУССТВЕННОЕ ПРЕОБРАЗОВАНИЕ</div>
            <Example step={step} />
            <div className="mono" style={{ fontSize: 16, color: C.text2, marginTop: 8 }}>первые 6 записей cleveland.csv · copy и noise пересчитаны по формуле протокола (иллюстрация)</div>
          </div>
        </Reveal>
      </div>

      {/* pipeline */}
      <div style={{ position: "absolute", left: 88, top: 566, width: 1744, display: "flex", alignItems: "center", gap: 0 }}>
        {nodes.map((n, i) => {
          const lit = step >= 11 ? true : false;
          return (
            <div key={n} style={{ display: "flex", alignItems: "center", flex: i < nodes.length - 1 ? 1 : "none" }}>
              <motion.span className="mono" initial={false} animate={{ opacity: lit ? 1 : 0.3, color: lit ? C.text : C.text2 }} transition={{ duration: 0.5, delay: lit ? i * 0.3 : 0 }}
                style={{ fontSize: 17, letterSpacing: "0.1em", padding: "6px 14px", border: `1px solid ${C.line}`, borderRadius: 8, whiteSpace: "nowrap" }}>{n}</motion.span>
              {i < nodes.length - 1 && (
                <div style={{ flex: 1, height: 2, background: C.line, margin: "0 8px", position: "relative", overflow: "hidden" }}>
                  <motion.div initial={false} animate={{ scaleX: lit ? 1 : 0 }} transition={{ duration: 0.4, delay: lit ? i * 0.3 + 0.2 : 0 }} style={{ position: "absolute", inset: 0, background: C.stat, transformOrigin: "0 50%" }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ряд 2 */}
      <div style={{ position: "absolute", left: 88, top: 626, width: 1744, display: "grid", gridTemplateColumns: "930px 1fr", gap: 28 }}>
        <Reveal show={step >= 7} y={14}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
            {[
              ["300", "деревьев, Random Forest", C.stat],
              ["30", "повторов (стратиф. 70/30)", C.stat],
              ["9", "комбинаций условий", C.stat],
              ["3", "метода: MDI · PI · MDI-OOB", C.method],
              ["2", "исхода: диагноз и моделируемая метка", C.stat],
              ["15", "признаков в рейтинге (13 + 2)", C.noise],
            ].map(([n, t, c], i) => (
              <Reveal key={i} show={step >= 7} delay={i * 0.1} y={10}>
                <div className="surface" style={{ borderRadius: 10, padding: "10px 16px", height: 88, display: "flex", alignItems: "center", gap: 16 }}>
                  <span className="mono" style={{ fontSize: 40, color: c, fontWeight: 500, minWidth: 54 }}>{n}</span>
                  <span style={{ fontSize: 19, lineHeight: 1.25, color: C.text2 }}>{t}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </Reveal>
        <Reveal show={step >= 9} y={14}>
          <div style={{ borderRadius: 14, padding: "14px 22px", height: 190, border: `1.5px dashed ${C.stat}`, background: "rgba(232,212,168,0.04)" }}>
            <div className="mono" style={{ fontSize: 16, letterSpacing: "0.1em", color: C.stat }}>ОТДЕЛЬНАЯ ПРОВЕРКА · другие уровни факторов</div>
            <div style={{ fontSize: 26, fontWeight: 650, marginTop: 4 }}>4 центра UCI — 920 записей</div>
            <div className="mono" style={{ fontSize: 17, color: C.real, marginTop: 2 }}>Cleveland · Hungarian · Switzerland · VA</div>
            <div style={{ fontSize: 20, color: C.text2, marginTop: 6, lineHeight: 1.3 }}>
              6 повторов · полусинтетический исход<br />
              <span className="mono" style={{ fontSize: 18, color: C.text }}>K = 2, 16, непрерывный · ρ = 0, 0,5, 0,95</span>
            </div>
          </div>
        </Reveal>
      </div>

      {/* ИИ */}
      <Reveal show={step >= 10} y={14} style={{ position: "absolute", left: 88, top: 834, width: 1744 }}>
        <div className="surface" style={{ borderRadius: 14, padding: "14px 24px", display: "grid", gridTemplateColumns: "190px 1fr 470px", gap: 26, alignItems: "center", height: 150 }}>
          <div>
            <div className="mono" style={{ fontSize: 16, letterSpacing: "0.1em", color: C.method }}>ИСПОЛЬЗОВАНИЕ ИИ</div>
            <div style={{ fontSize: 18, color: C.text2, marginTop: 4 }}>помощник, не автор выводов</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 28px", fontSize: 21 }}>
            {["Помощь в изучении научной литературы", "Поддержка разработки программного кода", "Проверка отдельных вычислений и тестов", "Анализ и визуализация результатов"].map((t, i) => (
              <div key={t} style={{ display: "flex", gap: 10 }}><span className="mono" style={{ color: C.method }}>0{i + 1}</span>{t}</div>
            ))}
          </div>
          <div style={{ borderLeft: `3px solid ${C.real}`, paddingLeft: 18 }}>
            <div className="mono" style={{ fontSize: 16, color: C.real, letterSpacing: "0.08em" }}>ПРОВЕРЕНО ЛЮДЬМИ</div>
            <div style={{ fontSize: 21, lineHeight: 1.3, marginTop: 4 }}>Корректность итоговых вычислений и интерпретации проверяли участники команды.</div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
