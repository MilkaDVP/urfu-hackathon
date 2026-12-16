import { useMemo } from "react";
import qrcode from "qrcode-generator";
import { motion } from "framer-motion";
import { C, Glow, Reveal, ease } from "../ui/ui";
import { useSteps } from "../lib/hooks";
import { REPO_URL } from "../data/content";

export function QR({ size, url }: { size: number; url: string }) {
  const { n, path } = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    const n = q.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return { n, path: d };
  }, [url]);
  const tot = n + 8; // тихая зона 4 модуля
  return (
    <svg width={size} height={size} viewBox={`0 0 ${tot} ${tot}`} shapeRendering="crispEdges" role="img" aria-label={`QR-код: ${url}`}>
      <rect width={tot} height={tot} fill="#F1EEE8" rx={0.8} />
      <path d={path} fill="#101214" />
    </svg>
  );
}

const STRUCTURE = [
  ["cleveland_study.py", "исходный код эксперимента", C.stat],
  ["cleveland_protocol.ipynb · heart_disease_…baseline.ipynb", "экспериментальные ноутбуки", C.stat],
  ["datasets/original_by_center/", "исходные данные UCI (4 центра)", C.real],
  ["results/cleveland/ · results/*.csv", "сохранённые результаты", C.stat],
  ["ячейки ноутбуков (карты, график D)", "код визуализации", C.method],
  ["README.md · DEFENSE.md · requirements.txt", "инструкции воспроизведения", C.text2],
] as const;

const CHAIN = [
  ["DATA", "cleveland.csv (UCI)", C.real],
  ["EXPERIMENT", "cleveland_study.py", C.stat],
  ["RESULTS", "scores.csv.gz · effects.csv · paired.csv", C.stat],
  ["VISUALIZATION", "cleveland_protocol.ipynb", C.method],
] as const;

const TIMELINE = [
  ["1 дек", "задачи и вехи в Issues"],
  ["3 дек", "закрыто 6 задач"],
  ["5 дек", "защита прототипа"],
  ["6–13 дек", "интерфейс, тесты"],
  ["14–18 дек", "MVP, репетиция"],
  ["19 дек", "финальная защита"],
];

export function S8({ runKey }: { runKey: number }) {
  // 1 заголовок · 2 структура · 3 цепочка · 4 таймлайн+бэклог · 5 фраза · 6 QR · 7 подпись
  const step = useSteps([200, 800, 3200, 4600, 6200, 8000, 9800], runKey);
  return (
    <div className="slide" style={{ paddingTop: 62 }}>
      <Glow x={1500} y={560} size={800} color={C.stat} opacity={0.06} />
      <Reveal show={step >= 1} y={10}>
        <h2 className="h-display" style={{ margin: 0, fontSize: 54 }}>КАЖДЫЙ РЕЗУЛЬТАТ МОЖНО ПРОВЕРИТЬ.</h2>
      </Reveal>

      {/* левая колонка */}
      <div style={{ position: "absolute", left: 88, top: 150, width: 1000 }}>
        <div className="kicker" style={{ marginBottom: 6 }}>Структура проекта</div>
        {STRUCTURE.map(([p, d, c], i) => (
          <Reveal key={p} show={step >= 2} delay={i * 0.1} y={10} duration={0.5}>
            <div style={{ display: "grid", gridTemplateColumns: "560px 1fr", borderTop: `1px solid ${C.line}`, height: 46, alignItems: "center", gap: 16 }}>
              <span className="mono" style={{ fontSize: 17.5, color: c, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p}</span>
              <span style={{ fontSize: 21, color: C.text2 }}>{d}</span>
            </div>
          </Reveal>
        ))}

        {/* цепочка */}
        <div style={{ marginTop: 26, display: "grid", gridTemplateColumns: "0.8fr 0.9fr 1.2fr 1.3fr", gap: 0, position: "relative" }}>
          {CHAIN.map(([k, f, c], i) => (
            <Reveal key={k} show={step >= 3} delay={i * 0.35} y={12}>
              <div style={{ position: "relative", paddingRight: 14 }}>
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span className="mono" style={{ fontSize: 19, fontWeight: 500, color: c, letterSpacing: "0.06em", border: `1.5px solid ${c}`, borderRadius: 8, padding: "5px 12px" }}>{k}</span>
                  {i < 3 && <motion.span initial={false} animate={{ scaleX: step >= 3 ? 1 : 0 }} transition={{ duration: 0.5, delay: 0.35 * i + 0.3 }} style={{ flex: 1, height: 2, background: C.line, margin: "0 8px", transformOrigin: "0 50%" }} />}
                </div>
                <div className="mono" style={{ fontSize: 16, color: C.text2, marginTop: 8, lineHeight: 1.3, }}>{f}</div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* таймлайн + бэклог */}
        <Reveal show={step >= 4} y={14} style={{ marginTop: 30 }}>
          <div className="kicker" style={{ marginBottom: 10 }}>Таймлайн проекта · GitHub Issues</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", position: "relative", paddingTop: 16 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 22, height: 2, background: C.line }} />
            <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: step >= 4 ? 0.5 : 0 }} transition={{ duration: 1.4, ease }} style={{ position: "absolute", left: 0, width: "100%", top: 22, height: 2, background: C.stat, transformOrigin: "0 50%" }} />
            {TIMELINE.map(([d, t], i) => (
              <div key={d} style={{ position: "relative", paddingTop: 16 }}>
                <span style={{ position: "absolute", left: 0, top: -2, width: 12, height: 12, borderRadius: 12, background: i <= 2 ? C.stat : C.bg, border: `2px solid ${i <= 2 ? C.stat : C.text2}` }} />
                <div className="mono" style={{ fontSize: 18, color: i === 5 ? C.stat : C.text }}>{d}</div>
                <div style={{ fontSize: 17, color: C.text2, lineHeight: 1.25, paddingRight: 8 }}>{t}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "220px 1fr", gap: 20, alignItems: "center" }}>
            <div>
              <div className="mono" style={{ fontSize: 36, color: C.stat, fontWeight: 500 }}>6 / 15</div>
              <div style={{ fontSize: 18, color: C.text2 }}>задач закрыто</div>
              <div style={{ display: "flex", gap: 3, marginTop: 6 }}>
                {Array.from({ length: 15 }, (_, i) => <motion.span key={i} initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + i * 0.05 }} style={{ flex: 1, height: 8, borderRadius: 2, background: i < 6 ? C.stat : C.line }} />)}
              </div>
            </div>
            <div style={{ fontSize: 19, lineHeight: 1.4, color: C.text2 }}>
              <span className="mono" style={{ fontSize: 16, color: C.text }}>БЭКЛОГ (открыто)</span>
              <br />Запустить Cleveland на втором компьютере · Проверить понятность графиков с двумя зрителями · Упростить выбор условия, повтора и выгрузку CSV · Настроить автоматическую проверку при изменении кода
            </div>
          </div>
        </Reveal>
      </div>

      {/* правая колонка */}
      <div style={{ position: "absolute", left: 1150, top: 150, width: 682 }}>
        <Reveal show={step >= 5} y={20} duration={0.9}>
          <div className="mono" style={{ fontSize: 16, letterSpacing: "0.14em", color: C.stat }}>ФИНАЛ</div>
          <div className="h-display" style={{ fontSize: 56, lineHeight: 1.05, marginTop: 8 }}>
            DON'T TRUST<br />THE RANK.<br /><span style={{ color: C.stat }}>TEST IT.</span>
          </div>
          <div style={{ fontSize: 22, lineHeight: 1.4, color: C.text2, marginTop: 14 }}>
            Не принимайте рейтинг важности на веру. Проверяйте, насколько он устойчив к структуре данных и выбранному методу оценки.
          </div>
        </Reveal>

        <motion.div initial={false} animate={{ opacity: step >= 6 ? 1 : 0, scale: step >= 6 ? 1 : 0.94 }} transition={{ duration: 1, ease }} style={{ marginTop: 24, display: "flex", gap: 24, alignItems: "center" }}>
          <div style={{ borderRadius: 14, overflow: "hidden", boxShadow: "0 0 0 1px rgba(241,238,232,0.2), 0 20px 60px -20px rgba(0,0,0,0.6)" }}>
            <QR size={400} url={REPO_URL} />
          </div>
          <div>
            <div className="mono" style={{ fontSize: 20, letterSpacing: "0.12em", color: C.text, fontWeight: 500 }}>GITHUB<br />REPOSITORY</div>
            <div className="mono" style={{ fontSize: 16, color: C.text2, marginTop: 12, lineHeight: 1.4, wordBreak: "break-all" }}>github.com/<br />MilkaDVP/<br />urfu-hackathon</div>
          </div>
        </motion.div>
      </div>

      <Reveal show={step >= 7} y={8} duration={0.9} style={{ position: "absolute", left: 88, right: 88, bottom: 66 }}>
        <div className="mono" style={{ display: "flex", justifyContent: "space-between", fontSize: 18, letterSpacing: "0.14em", color: C.text2, borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>
          <span style={{ color: C.text }}>LARP-DISRUPT PDLC</span>
          <span>TRUST THE RANK?</span>
          <span>УНЦ ИИ № 1</span>
        </div>
      </Reveal>
    </div>
  );
}
