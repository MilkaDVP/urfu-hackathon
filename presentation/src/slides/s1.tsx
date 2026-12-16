import { motion } from "framer-motion";
import { C, Glow, Reveal, ease } from "../ui/ui";
import { useSteps, Num } from "../lib/hooks";
import { cl, F } from "../lib/data";

const LABEL: Record<string, string> = { noise: "noise" };

export function S1({ runKey }: { runKey: number }) {
  // 1 заголовок · 2 рейтинг · 3 добавлен шум · 4 K: 2→64 · 5 вопрос
  const step = useSteps([200, 1300, 3300, 5500, 8200], runKey);
  const kIdx = step >= 4 ? 2 : 0;
  const scores = cl.scores[0][0][kIdx][0][0]; // диагноз, повтор 1, K, ρ=0, MDI
  const feats = cl.features.filter((f) => f !== "copy" && (step >= 3 || f !== "noise"));
  const sorted = [...feats].sort((a, b) => scores[F[b]] - scores[F[a]]);
  const maxS = 0.14;
  const noiseRank = sorted.indexOf("noise") + 1;
  const title = ["МОЖНО ЛИ ИЗМЕНИТЬ", "ОБЪЯСНЕНИЕ, НЕ", "ИЗМЕНИВ ДАННЫЕ?"];

  return (
    <div className="slide">
      <Glow x={420} y={430} size={820} color={C.real} opacity={0.1} />
      <Glow x={1500} y={640} size={700} color={C.noise} opacity={step >= 3 ? 0.12 : 0} />

      {/* ЛЕВАЯ КОЛОНКА */}
      <div style={{ position: "absolute", left: 88, top: 96, width: 940 }}>
        <Reveal show={step >= 1} y={10}>
          <div className="kicker" style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 56, height: 1, background: C.text2, display: "inline-block" }} />
            Итоговая защита · исследовательский вопрос
          </div>
        </Reveal>

        <h1 className="h-display" style={{ margin: "40px 0 0", fontSize: 82, lineHeight: 1.04, color: C.text }}>
          {title.map((line, i) => (
            <div key={i} style={{ overflow: "hidden", paddingBottom: 4 }}>
              <motion.div
                initial={false}
                animate={step >= 1 ? { y: 0, opacity: 1 } : { y: "105%", opacity: 0 }}
                transition={{ duration: 0.8, delay: step >= 1 ? i * 0.14 : 0, ease }}
              >
                {line}
              </motion.div>
            </div>
          ))}
        </h1>

        <Reveal show={step >= 1} delay={0.55} y={12}>
          <p style={{ margin: "36px 0 0", fontSize: 30, lineHeight: 1.35, color: C.text2, maxWidth: 780 }}>
            Влияние кардинальности и корреляции на оценку важности признаков
          </p>
        </Reveal>

        <Reveal show={step >= 5} y={18} duration={0.8}>
          <div style={{ marginTop: 64, display: "flex", gap: 28, alignItems: "stretch" }}>
            <div style={{ width: 4, background: C.stat, borderRadius: 2 }} />
            <div>
              <div className="kicker" style={{ color: C.stat }}>Вопрос</div>
              <div className="h-display" style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.015em", marginTop: 10, lineHeight: 1.15 }}>
                «Изменилась ли медицинская информация?»
              </div>
              <div style={{ marginTop: 14, fontSize: 24, color: C.text2 }}>
                Те же <span style={{ color: C.real }}>13 клинических признаков</span> — добавлен один случайный столбец.
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* ПРАВАЯ КОЛОНКА: рейтинг */}
      <div
        className="surface"
        style={{ position: "absolute", left: 1100, top: 96, width: 732, height: 796, borderRadius: 14, padding: "24px 28px 0" }}
      >
        <Reveal show={step >= 2} y={8}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div className="mono" style={{ fontSize: 17, letterSpacing: "0.1em", color: C.stat }}>
                ИЛЛЮСТРАЦИЯ · РЕАЛЬНЫЙ ПРОГОН
              </div>
              <div style={{ fontSize: 19, color: C.text2, marginTop: 6 }}>
                Cleveland · диагноз UCI · MDI · повтор 1 из 30 · ρ = 0
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="mono" style={{ fontSize: 16, color: C.text2, letterSpacing: "0.1em" }}>
                ЧИСЛО ЗНАЧЕНИЙ ШУМА
              </div>
              <div className="mono" style={{ fontSize: 34, color: step >= 3 ? C.noise : "#5d6366", fontWeight: 500 }}>
                K = {step >= 3 ? <Num value={kIdx === 2 ? 64 : 2} enabled duration={0.9} /> : "—"}
              </div>
            </div>
          </div>
        </Reveal>

        <div className="hair" style={{ margin: "16px 0 8px", opacity: step >= 2 ? 1 : 0, transition: "opacity .6s" }} />

        <div style={{ position: "relative" }}>
          {sorted.map((f, i) => {
            const isNoise = f === "noise";
            const col = isNoise ? C.noise : C.real;
            const rowDelay = step === 2 ? Math.min(F[f], 12) * 0.045 : 0;
            return (
              <motion.div
                key={f}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  layout: { duration: 1.1, ease },
                  opacity: { duration: 0.5, delay: rowDelay },
                  x: { duration: 0.6, delay: rowDelay, ease },
                }}
                style={{
                  display: "grid",
                  gridTemplateColumns: "42px 150px 1fr 80px",
                  alignItems: "center",
                  height: 45,
                  borderRadius: 8,
                  padding: "0 10px",
                  margin: "0 -10px",
                  background: isNoise ? "rgba(229,155,133,0.12)" : "transparent",
                  outline: isNoise ? "1px solid rgba(229,155,133,0.45)" : "none",
                }}
              >
                <span className="mono" style={{ fontSize: 19, color: isNoise ? C.noise : C.text2 }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="mono" style={{ fontSize: 21, color: isNoise ? C.noise : C.text, fontWeight: isNoise ? 500 : 400 }}>
                  {LABEL[f] ?? f}
                </span>
                <span style={{ height: 14, background: "rgba(241,238,232,0.05)", borderRadius: 3, position: "relative", overflow: "hidden" }}>
                  <motion.span
                    style={{ position: "absolute", left: 0, top: 0, bottom: 0, background: col, borderRadius: 3, opacity: isNoise ? 1 : 0.8 }}
                    initial={{ width: 0 }}
                    animate={{ width: `${(scores[F[f]] / maxS) * 100}%` }}
                    transition={{ duration: 0.9, delay: step === 2 ? rowDelay + 0.2 : 0, ease }}
                  />
                </span>
                <span className="mono" style={{ fontSize: 19, textAlign: "right", color: isNoise ? C.noise : C.text2 }}>
                  {scores[F[f]].toFixed(3).replace(".", ",")}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* подпись под карточкой: что произошло с шумом */}
      <Reveal show={step >= 4} y={10} style={{ position: "absolute", left: 1100, top: 912, width: 732 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontSize: 22, color: C.text2 }}>
            Случайный столбец <span style={{ color: C.noise }}>noise</span>: 13-е место → <span style={{ color: C.noise, fontWeight: 700 }}>{noiseRank}-е</span>
          </span>
          <span className="mono" style={{ fontSize: 16, color: C.text2 }}>копия ЧСС скрыта</span>
        </div>
      </Reveal>

      {/* низ */}
      <div
        className="mono"
        style={{
          position: "absolute",
          left: 88,
          bottom: 82,
          width: 940,
          display: "flex",
          justifyContent: "space-between",
          fontSize: 18,
          letterSpacing: "0.12em",
          color: C.text2,
          borderTop: `1px solid ${C.line}`,
          paddingTop: 18,
        }}
      >
        <span>УНЦ ИИ № 1</span>
        <span style={{ color: C.text }}>TRUST THE RANK?</span>
        <span>LARP-DISRUPT PDLC</span>
      </div>
    </div>
  );
}
