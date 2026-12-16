import { motion } from "framer-motion";
import { C, Glow, Reveal, ease } from "../ui/ui";
import { useSteps } from "../lib/hooks";
import { MENTOR, TEAM } from "../data/content";

export function S2({ runKey }: { runKey: number }) {
  // имена — по очереди каждые 0,9 с, роль — через 0,45 с после имени (цикл ≈ 6,5 с)
  const step = useSteps([200, 900, 1800, 2700, 3600, 4500, 5600], runKey);
  const rowH = 130;
  return (
    <div className="slide">
      <Glow x={380} y={760} size={760} color={C.real} opacity={0.08} />

      {/* левая колонка: заголовок */}
      <div style={{ position: "absolute", left: 88, top: 112, width: 660 }}>
        <Reveal show={step >= 1} y={10}>
          <div className="kicker" style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 56, height: 1, background: C.text2 }} /> The team
          </div>
        </Reveal>
        <h2 className="h-display" style={{ margin: "36px 0 0", fontSize: 66 }}>
          {["КОМАНДА", "ИССЛЕДОВАНИЯ"].map((l, i) => (
            <div key={i} style={{ overflow: "hidden", paddingBottom: 4 }}>
              <motion.div initial={false} animate={step >= 1 ? { y: 0, opacity: 1 } : { y: "100%", opacity: 0 }} transition={{ duration: 0.8, delay: i * 0.12, ease }}>
                {l}
              </motion.div>
            </div>
          ))}
        </h2>
        <Reveal show={step >= 1} delay={0.5}>
          <div style={{ marginTop: 44, fontSize: 26, color: C.text2, lineHeight: 1.4 }}>
            LARP-DISRUPT PDLC
            <br />
            УНЦ ИИ № 1
          </div>
          <div className="mono" style={{ marginTop: 40, display: "flex", gap: 40 }}>
            <div>
              <div style={{ fontSize: 54, color: C.stat, fontWeight: 500, lineHeight: 1 }}>5</div>
              <div style={{ fontSize: 17, color: C.text2, marginTop: 6 }}>участников</div>
            </div>
            <div>
              <div style={{ fontSize: 54, color: C.stat, fontWeight: 500, lineHeight: 1 }}>1</div>
              <div style={{ fontSize: 17, color: C.text2, marginTop: 6 }}>ментор</div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* правая колонка: состав */}
      <div style={{ position: "absolute", left: 780, top: 112, width: 1052 }}>
        <div className="hair" style={{ opacity: step >= 1 ? 1 : 0, transition: "opacity .8s" }} />
        {TEAM.map((t, i) => {
          const nOn = step >= Math.min(i + 2, 6);
          return (
            <div key={t.n} style={{ height: rowH, borderBottom: `1px solid ${C.line}`, display: "grid", gridTemplateColumns: "90px 1fr", alignItems: "center" }}>
              <Reveal show={nOn} y={0} duration={0.5}>
                <span className="mono" style={{ fontSize: 22, color: C.text2 }}>{t.n}</span>
              </Reveal>
              <div>
                <div style={{ overflow: "hidden", paddingBottom: 3 }}>
                  <motion.div
                    className="h-display"
                    style={{ fontSize: 50, fontWeight: 650, letterSpacing: "-0.02em" }}
                    initial={false}
                    animate={nOn ? { y: 0, opacity: 1 } : { y: "100%", opacity: 0 }}
                    transition={{ duration: 0.65, ease }}
                  >
                    {t.name}
                  </motion.div>
                </div>
                <Reveal show={nOn} delay={0.45} y={8} duration={0.6}>
                  <div style={{ fontSize: 26, color: C.real, marginTop: 2 }}>{t.role}</div>
                </Reveal>
              </div>
            </div>
          );
        })}
        {/* ментор — отдельная группа */}
        <div style={{ marginTop: 34, display: "grid", gridTemplateColumns: "90px 1fr", alignItems: "center", height: 100 }}>
          <Reveal show={step >= 7} y={0}>
            <span className="mono" style={{ fontSize: 22, color: C.stat }}>M</span>
          </Reveal>
          <Reveal show={step >= 7} y={14}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
              <span className="h-display" style={{ fontSize: 42, fontWeight: 600 }}>{MENTOR.name}</span>
              <span style={{ fontSize: 26, color: C.stat }}>{MENTOR.role}</span>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
