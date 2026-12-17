import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useStageScale } from "./lib/hooks";
import { TOTAL, useSyncedDeck } from "./lib/sync";
import { SLIDES_META } from "./data/content";
import { S1 } from "./slides/s1";
import { S2 } from "./slides/s2";
import { S3 } from "./slides/s3";
import { S4 } from "./slides/s4";
import { S5 } from "./slides/s5";
import { S6 } from "./slides/s6";
import { S7 } from "./slides/s7";
import { S8 } from "./slides/s8";
import fullLogoUrl from "../logo/Лого УрФУ_полное написание_белый.svg";
import shortLogoUrl from "../logo/Лого УрФУ_сокращенное_белый.svg";

const SLIDES = [S1, S2, S3, S4, S5, S6, S7, S8];

export default function Deck() {
  const scale = useStageScale();
  const { index, dir, replay, go, doReplay } = useSyncedDeck();
  const [isFs, setIsFs] = useState(false);

  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // Слайдер/поля ввода забирают стрелки себе — слайд не переключается
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") {
        toggleFs();
      } else if (e.key === "r" || e.key === "R" || e.key === "к" || e.key === "К") {
        doReplay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go, toggleFs, doReplay]);

  const Slide = SLIDES[index];
  const meta = SLIDES_META[index];

  return (
    <MotionConfig reducedMotion="user">
      <div className="viewport">
        <div
          className="stage"
          style={{ transform: `translate(${-960 * scale}px, ${-540 * scale}px) scale(${scale})` }}
        >
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={index}
              custom={dir}
              style={{ position: "absolute", inset: 0 }}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: 70 * d, filter: "blur(6px)" }),
                center: { opacity: 1, x: 0, filter: "blur(0px)" },
                exit: (d: number) => ({ opacity: 0, x: -70 * d, filter: "blur(6px)" }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            >
              <Slide runKey={replay} />
            </motion.div>
          </AnimatePresence>

          {index === 0 || index === 7 ? (
            <img
              src={fullLogoUrl}
              alt="Уральский федеральный университет"
              style={{
                position: "absolute",
                left: 88,
                bottom: 104,
                width: 240,
                height: "auto",
                objectFit: "contain",
                pointerEvents: "none",
                zIndex: 21,
              }}
            />
          ) : (
            <img
              src={shortLogoUrl}
              alt="УрФУ"
              style={{
                position: "absolute",
                left: 260,
                top: 10,
                width: 100,
                height: "auto",
                objectFit: "contain",
                pointerEvents: "none",
                zIndex: 21,
              }}
            />
          )}

          {/* HUD — верхняя линия */}
          <div
            className="mono"
            style={{
              position: "absolute",
              left: 88,
              right: 88,
              top: 26,
              display: "flex",
              justifyContent: "space-between",
              fontSize: 16,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#8d8b86",
              pointerEvents: "none",
              zIndex: 20,
            }}
          >
            <span>TRUST THE RANK?</span>
            <span>
              {String(meta.n).padStart(2, "0")} · {meta.section}
            </span>
          </div>

          {/* HUD — нижняя линия: прогресс и малые кнопки */}
          <div
            style={{
              position: "absolute",
              left: 88,
              right: 88,
              bottom: 22,
              display: "flex",
              alignItems: "center",
              gap: 24,
              zIndex: 20,
            }}
          >
            <span className="mono" style={{ fontSize: 16, color: "#8d8b86", width: 70 }}>
              {String(index + 1).padStart(2, "0")} / {String(TOTAL).padStart(2, "0")}
            </span>
            <div style={{ flex: 1, display: "flex", gap: 6 }}>
              {SLIDES.map((_, i) => (
                <div key={i} style={{ flex: 1, height: 3, background: "#33393d", borderRadius: 2, overflow: "hidden" }}>
                  <motion.div
                    style={{ height: "100%", background: i <= index ? "#F1EEE8" : "transparent", originX: 0 }}
                    initial={false}
                    animate={{ scaleX: i <= index ? 1 : 0, opacity: i === index ? 1 : 0.35 }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              ))}
            </div>
            <button className="hudbtn" onClick={doReplay} title="Повторить анимацию (R)" aria-label="Повторить анимацию">
              ↻ R
            </button>
            <button className="hudbtn" onClick={toggleFs} title="Полный экран (F)" aria-label="Полный экран">
              {isFs ? "⤡ F" : "⤢ F"}
            </button>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
