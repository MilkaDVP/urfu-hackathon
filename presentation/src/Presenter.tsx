import { useEffect, useState } from "react";
import { SLIDES_META, TOTAL_BUDGET, estSeconds, wordCount } from "./data/content";
import { TOTAL, useSyncedDeck } from "./lib/sync";

const LIMIT = 600; // жёсткий лимит 10:00
const mmss = (s: number) => {
  const a = Math.abs(Math.round(s));
  return `${s < 0 ? "−" : ""}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
};
const KEY = "ttr18.7min.timer";
interface T { running: boolean; acc: number; since: number; slideAcc: number[]; slideSince: number; slide: number }
const load = (): T => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "");
    if (v && Array.isArray(v.slideAcc)) return v;
  } catch { /* пусто */ }
  return { running: false, acc: 0, since: 0, slideAcc: Array(TOTAL).fill(0), slideSince: 0, slide: 0 };
};

export default function Presenter() {
  const { index, go, doReplay } = useSyncedDeck();
  const [t, setT] = useState<T>(load);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const save = (n: T) => {
    setT(n);
    localStorage.setItem(KEY, JSON.stringify(n));
  };

  // при смене слайда — фиксируем время, потраченное на предыдущий
  useEffect(() => {
    if (t.slide === index) return;
    const n = { ...t, slideAcc: [...t.slideAcc] };
    if (t.running) n.slideAcc[t.slide] += (Date.now() - t.slideSince) / 1000;
    n.slide = index;
    n.slideSince = Date.now();
    save(n);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  const elapsed = t.acc + (t.running ? (now - t.since) / 1000 : 0);
  const slideElapsed = t.slideAcc[index] + (t.running ? (now - t.slideSince) / 1000 : 0);
  useEffect(()=>{document.querySelector(".speaker")?.scrollTo(0,0)},[index]);
  const m = SLIDES_META[index];
  const next = SLIDES_META[index + 1];
  const cum = SLIDES_META.slice(0, index + 1).reduce((a, s) => a + s.budget, 0);
  const cumPrev = cum - m.budget;
  const behind = elapsed - Math.min(Math.max(elapsed, cumPrev), cum); // сколько вышли за график к концу текущего слайда
  const slideOver = slideElapsed > m.budget;
  const totalOver = elapsed > TOTAL_BUDGET;
  const hardOver = elapsed > LIMIT;
  const warn = hardOver ? "ЛИМИТ 10:00 ПРЕВЫШЕН" : totalOver ? "Превышено целевое время 7:00" : elapsed > cum ? `Отставание от плана: ${mmss(elapsed - cum)}` : slideOver ? "Слайд дольше плана — переходите дальше" : "";

  const startStop = () => {
    const n = { ...t };
    const ts = Date.now();
    if (t.running) {
      n.acc += (ts - t.since) / 1000;
      n.slideAcc = [...t.slideAcc];
      n.slideAcc[index] += (ts - t.slideSince) / 1000;
      n.running = false;
    } else {
      n.since = ts;
      n.slideSince = ts;
      n.running = true;
    }
    save(n);
  };
  const reset = () => save({ running: false, acc: 0, since: 0, slideAcc: Array(TOTAL).fill(0), slideSince: 0, slide: index });
  void behind;

  const box: React.CSSProperties = { background: "#202428", border: "1px solid #41474A", borderRadius: 10, padding: "14px 18px" };
  const lbl: React.CSSProperties = { fontFamily: "var(--font-mono)", fontSize: 13, letterSpacing: "0.08em", textTransform: "uppercase", color: "#B5B2AC" };

  return (
    <div className="speaker" style={{ position: "fixed", inset: 0, overflow: "auto", background: "#171A1D", color: "#F1EEE8", padding: 20, fontFamily: "var(--font-body)" }}>
      <div className="speakerLayout">
        <div style={{ display: "grid", gap: 14, alignContent: "start" }} key={index}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 46, color: "#E8D4A8", lineHeight: 1 }}>{String(m.n).padStart(2, "0")}<span style={{ fontSize: 20, color: "#8d8b86" }}> / {TOTAL}</span></span>
            <div>
              <div style={lbl}>{m.speaker} · {m.section}</div>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 30, fontWeight: 650 }}>{m.short}</div>
            </div>
            <span style={{ marginLeft: "auto", ...lbl }}>План {mmss(m.budget)} · речь ≈ {mmss(estSeconds(m))} <br/>{wordCount(m)} слов</span>
          </div>
          <div style={{ ...box, borderColor: "#3d5d51", color: "#b5ddce", fontSize: 18, lineHeight: 1.32 }}>{m.hint}</div>
          <div className="speechText" style={box}>
            {m.speech.map((p,i)=><p key={i}>{p}</p>)}
            <p style={{color:"#d5c6fd"}}>{m.transition}</p>
          </div>
          <details style={box}>
            <summary style={{...lbl,cursor:"pointer"}}>Главная мысль, источники и ответы жюри</summary>
            <p style={{fontWeight:650,marginTop:12}}>{m.message}</p>
            {m.notes?.map((n,i)=><p key={i} style={{fontSize:17,lineHeight:1.45,color:"#c4cecc",margin:"8px 0 0",overflowWrap:"anywhere"}}>{n}</p>)}
          </details>
        </div>

        {/* правая: таймеры, навигация */}
        <div style={{ display: "grid", gap: 18, alignContent: "start", position: "sticky", top: 0 }}>
          <div style={{ ...box, borderColor: hardOver ? "#E59B85" : "#41474A", background: hardOver ? "rgba(229,155,133,0.14)" : "#202428" }}>
            <div style={lbl}>Общий таймер</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 64, lineHeight: 1.1, color: totalOver ? "#E59B85" : "#F1EEE8" }}>{mmss(elapsed)}</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, color: "#B5B2AC" }}>
              до цели 7:00 <span style={{ color: totalOver ? "#E59B85" : "#A8C6B0" }}>{mmss(TOTAL_BUDGET - elapsed)}</span>
            </div>
            <div style={{ height: 6, background: "#33393d", borderRadius: 3, marginTop: 12, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.min(100, (elapsed / TOTAL_BUDGET) * 100)}%`, background: totalOver ? "#E59B85" : "#E8D4A8" }} />
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button onClick={startStop} className="hudbtn" style={{ fontSize: 18, padding: "8px 18px" }}>{t.running ? "Пауза" : elapsed ? "Продолжить" : "Старт"}</button>
              <button onClick={reset} className="hudbtn" style={{ fontSize: 18, padding: "8px 18px" }}>Сброс</button>
            </div>
          </div>

          <div style={{ ...box, borderColor: slideOver ? "#E59B85" : "#41474A" }}>
            <div style={lbl}>Остаток на слайде</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 44, color: slideOver ? "#E59B85" : "#F1EEE8" }}>{mmss(m.budget - slideElapsed)}</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, color: "#B5B2AC" }}>
              на слайде {mmss(slideElapsed)} из {mmss(m.budget)} · по плану к концу: {mmss(cum)}
            </div>
          </div>

          {warn && (
            <div style={{ background: "#E59B85", color: "#171A1D", borderRadius: 12, padding: "14px 18px", fontSize: 20, fontWeight: 700 }}>⚠ {warn}</div>
          )}

          <div style={box}>
            <div style={lbl}>Следующий экран</div>
            {next ? (
              <>
                <div style={{ fontFamily: "var(--font-head)", fontSize: 24, fontWeight: 650, marginTop: 6 }}>{String(next.n).padStart(2, "0")} · {next.speaker} · {next.short}</div>
                <div style={{ fontSize: 17, color: "#B5B2AC", marginTop: 4 }}>{next.message}</div>
              </>
            ) : (
              <div style={{ fontSize: 20, marginTop: 6 }}>Это последний слайд. Экран статичен.</div>
            )}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button className="hudbtn" style={{ flex: 1, fontSize: 20, padding: "12px 0" }} onClick={() => go(index - 1)}>← Назад</button>
            <button className="hudbtn" style={{ flex: 1, fontSize: 20, padding: "12px 0" }} onClick={() => go(index + 1)}>Вперёд →</button>
            <button className="hudbtn" style={{ fontSize: 20, padding: "12px 14px" }} onClick={doReplay} title="Повторить анимацию на основном экране">↻</button>
          </div>

          <div style={box}>
            <div style={lbl}>План · 7:00</div>
            {SLIDES_META.map((s, i) => (
              <div key={s.n} onClick={() => go(i)} style={{ display: "grid", gridTemplateColumns: "28px 1fr 60px 60px", gap: 6, padding: "5px 0", cursor: "pointer", fontSize: 16, color: i === index ? "#E8D4A8" : "#B5B2AC", borderTop: i ? "1px solid #33393d" : "none", fontFamily: "var(--font-mono)" }}>
                <span>{s.n}</span>
                <span style={{ fontFamily: "var(--font-body)", color: i === index ? "#F1EEE8" : "#B5B2AC" }}>{s.short}</span>
                <span>{mmss(s.budget)}</span>
                <span style={{ color: t.slideAcc[i] > s.budget ? "#E59B85" : "#8d8b86" }}>{t.slideAcc[i] ? mmss(t.slideAcc[i]) : "—"}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontFamily: "var(--font-mono)", fontSize: 16, color: "#E8D4A8" }}>
              <span>Итого</span><span>{mmss(TOTAL_BUDGET)}</span>
            </div>
          </div>
          <div style={{ fontSize: 14, color: "#8d8b86", lineHeight: 1.4 }}>
            Стрелки ← → переключают слайды в обеих вкладках. Основной экран: открыть без #/presenter. Скорость речи для оценки: 120 слов/мин.
          </div>
        </div>
      </div>
    </div>
  );
}
