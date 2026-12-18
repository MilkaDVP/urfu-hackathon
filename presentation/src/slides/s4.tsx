import { motion } from "framer-motion";
import { C, Glow, Reveal, ease } from "../ui/ui";
import { useSteps } from "../lib/hooks";

const M = C.method;

/* 1. MDI — дерево и уменьшение impurity */
export function TreeViz({ on }: { on: boolean }) {
  const dot = (cx: number, cy: number, f: boolean, d: number) => (
    <motion.circle key={`${cx}${cy}`} r={6.5} fill={f ? C.text : "none"} stroke={C.text} strokeWidth={2} initial={{ cx: 200, cy: 40, opacity: 0 }} animate={on ? { cx, cy, opacity: 1 } : { cx: 200, cy: 40, opacity: 0 }} transition={{ duration: 0.8, delay: d, ease }} />
  );
  // корень: 5 заполненных + 5 пустых; слева 4 из 5 заполненных… схема, не данные
  const L = [[110, 150, true], [140, 150, true], [170, 150, true], [95, 180, true], [125, 180, false]] as const;
  const R = [[230, 150, false], [260, 150, false], [290, 150, false], [245, 180, false], [275, 180, true]] as const;
  return (
    <svg width={400} height={250}>
      <rect x={95} y={14} width={210} height={46} rx={8} fill="none" stroke={M} strokeWidth={2} opacity={on ? 1 : 0.25} />
      <motion.path d="M170 60 L120 120 M230 60 L280 120" stroke={M} strokeWidth={2} fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 0.7, delay: 0.5 }} />
      <text x={200} y={43} textAnchor="middle" fontSize={17} fill={C.text2}>Пульс выше 140?</text>
      {L.map(([x, y, f], i) => dot(x, y, f, 0.9 + i * 0.08))}
      {R.map(([x, y, f], i) => dot(x, y, f, 1.0 + i * 0.08))}
      <text x={200} y={225} textAnchor="middle" fontSize={17} fill={M}>Две группы</text>
      <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ delay: 1.8 }}>
        <rect x={70} y={198} width={90} height={7} rx={3} fill={M} opacity={0.35} />
        <rect x={240} y={198} width={90} height={7} rx={3} fill={M} opacity={0.35} />
      </motion.g>
    </svg>
  );
}

/* 2. PI — перестановка столбца */
export function PermViz({ on }: { on: boolean }) {
  const rows = [0, 1, 2, 3, 4];
  const perm = [3, 0, 4, 1, 2];
  return (
    <svg width={400} height={250}>
      {["Возраст", "Центр", "Пульс"].map((h, c) => (
        <text key={h} x={70 + c * 110} y={26} textAnchor="middle" fontSize={17} fill={c === 2 ? M : C.text2}>{h}</text>
      ))}
      {rows.map((r) =>
        [0, 1, 2].map((c) => {
          const shuffled = c === 2;
          const src = r;
          const ty = 40 + (shuffled && on ? perm.indexOf(r) : r) * 32;
          return (
            <motion.rect key={`${r}${c}`} x={30 + c * 110} width={80} height={28} rx={5} fill={shuffled ? M : C.text2} fillOpacity={shuffled ? 0.3 + 0.12 * src : 0.12 + 0.03 * r}
              initial={{ y:40+r*32 }} animate={{ y: ty }} transition={{ duration: 1, delay: 0.5 + r * 0.1, ease }} />
          );
        })
      )}
      <text x={180} y={226} fontSize={17} fill={C.text2} textAnchor="end">Ошибка до</text>
      <text x={180} y={247} fontSize={17} fill={M} textAnchor="end">После</text>
      <rect x={193} y={216} width={78} height={9} rx={2} fill={C.text2} opacity={0.65} />
      <motion.rect x={193} y={237} height={9} rx={2} fill={M} initial={{width:78}} animate={{ width: on ? 163 : 78 }} transition={{ duration: 0.8, delay: 1.65 }} />
    </svg>
  );
}

/* 3. MDI-OOB — путь по дереву и out-of-bag наблюдения */
export function OobViz({ on }: { on: boolean }) {
  const nodes = [[200, 34], [130, 100], [270, 100], [90, 168], [170, 168]];
  const path = [0, 1, 4];
  return (
    <svg width={400} height={250}>
      {[[0, 1], [0, 2], [1, 3], [1, 4]].map(([a, b], i) => (
        <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke={C.line} strokeWidth={2} />
      ))}
      {nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={14} fill={C.bg} stroke={M} strokeWidth={2} opacity={0.9} />)}
      <motion.path d={`M${nodes[0][0]} ${nodes[0][1]} L${nodes[1][0]} ${nodes[1][1]} L${nodes[4][0]} ${nodes[4][1]}`} stroke={C.stat} strokeWidth={4} fill="none" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 1.4, delay: 0.8 }} />
      {path.map((n, i) => (
        <motion.text key={n} x={nodes[n][0] + (n === 4 ? 20 : -20)} y={nodes[n][1] - 20} fontSize={17} fill={C.stat} textAnchor="middle" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ delay: 1.2 + i * 0.5 }}>
          p{i}
        </motion.text>
      ))}
      <motion.text x={250} y={176} fontSize={17} fill={C.stat} initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ delay: 2.4 }}>Вклад шага</motion.text>
      {/* bootstrap vs OOB */}
      {Array.from({ length: 10 }, (_, i) => (
        <motion.circle key={i} cx={40 + i * 24} cy={222} r={7} fill={i % 4 === 3 ? "none" : C.text2} fillOpacity={0.55} stroke={i % 4 === 3 ? C.stat : "none"} strokeWidth={2} initial={false} animate={{ opacity: on ? 1 : 0.2 }} transition={{ delay: 0.4 + i * 0.05 }} />
      ))}
      <text x={272} y={228} fontSize={16} fill={C.stat}>○ проверка</text>
    </svg>
  );
}

const CARDS = [
  {
    key: "MDI",
    name: "MDI",
    full: "Mean Decrease in Impurity",
    viz: TreeViz,
    principle: "Суммирует, насколько признак уменьшает неопределённость (impurity) в узлах деревьев.",
    what: "Вклад признака в структуру деревьев на обучающих данных.",
    limit: "Завышает признаки с многими значениями, в том числе шум.",
  },
  {
    key: "PI",
    name: "PI",
    full: "Permutation Importance",
    viz: PermViz,
    principle: "Перемешивает значения признака и смотрит, насколько падает качество модели.",
    what: "Вклад признака в качество (ROC-AUC) на отложенных данных.",
    limit: "Коррелированный признак сохраняет информацию — оценка занижается.",
  },
  {
    key: "MDI-OOB",
    name: "MDI-OOB",
    full: "Out-of-bag MDI",
    viz: OobViz,
    principle: "На OOB-строках дерева суммирует изменения вероятности истинного класса вдоль пути.",
    what: "Вклад по путям деревьев на наблюдениях вне бутстрэп-выборки.",
    limit: "Тоже чувствителен к корреляции: ранг сигнала хуже при ρ = 0,95 (4 центра).",
  },
];

const SOURCES = [
  ["Breiman 2001", "Random Forests"],
  ["Strobl et al. 2007", "BMC Bioinf. 8:25"],
  ["Strobl et al. 2008", "BMC Bioinf. 9:307"],
  ["Li et al. 2019", "NeurIPS 32"],
];

export function S4({ runKey }: { runKey: number }) {
  const step = useSteps([200, 700, 3600, 6500, 9500], runKey);
  const on = [step >= 2, step >= 3, step >= 4];
  return (
    <div className="slide" style={{ paddingTop: 66 }}>
      <Glow x={960} y={500} size={900} color={C.method} opacity={0.06} />
      <Reveal show={step >= 1} y={10}>
        <h2 className="h-display" style={{ margin: 0, fontSize: 56 }}>КАК МЫ ОЦЕНИВАЕМ ВАЖНОСТЬ?</h2>
        <div style={{ fontSize: 24, color: C.text2, marginTop: 10 }}>Три метода — три разных вопроса к одной и той же модели.</div>
      </Reveal>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22, marginTop: 24 }}>
        {CARDS.map((c, i) => (
          <Reveal key={c.key} show={step >= 2 + i} y={22} duration={0.7}>
            <div className="surface" style={{ borderRadius: 14, padding: "18px 24px", height: 700, position: "relative", borderTop: `3px solid ${M}` }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
                <span className="mono" style={{ fontSize: 17, color: C.text2 }}>0{i + 1}</span>
                <span className="h-display" style={{ fontSize: 44, color: M }}>{c.name}</span>
              </div>
              <div className="mono" style={{ fontSize: 17, color: C.text2, marginTop: 2 }}>{c.full}</div>
              <div style={{ margin: "6px 0 0 -4px" }}>{<c.viz on={on[i]} />}</div>
              {[
                ["Принцип", c.principle, C.text],
                ["Оценивает", c.what, C.text],
                ["Ограничение для нас", c.limit, C.noise],
              ].map(([k, t, col]) => (
                <div key={k} style={{ borderTop: `1px solid ${C.line}`, padding: "10px 0 8px" }}>
                  <div className="mono" style={{ fontSize: 16, letterSpacing: "0.08em", color: k === "Ограничение для нас" ? C.noise : C.text2, textTransform: "uppercase" }}>{k}</div>
                  <div style={{ fontSize: 21, lineHeight: 1.3, color: col, marginTop: 2 }}>{t}</div>
                </div>
              ))}
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal show={step >= 5} y={8} style={{ position: "absolute", left: 88, right: 88, bottom: 62 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28, borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>
          <span className="mono" style={{ fontSize: 16, letterSpacing: "0.12em", color: C.stat }}>ИСТОЧНИКИ</span>
          {SOURCES.map(([a, b]) => (
            <span key={a} style={{ fontSize: 19, color: C.text2 }}>
              <span style={{ color: C.text }}>{a}</span> · {b}
            </span>
          ))}
        </div>
      </Reveal>
    </div>
  );
}
