import { useEffect, useMemo, useState } from "react";
import { Btn, Disclosure, Reveal, SectionFrame, Segmented, Term, fmtRu } from "../components/ui";
import { NoiseHist } from "../charts/NoiseHist";
import { Scatter } from "../charts/Scatter";
import { RealRanking } from "../components/RealPanels";
import { patients, thalachStats } from "../data/real/cleveland";
import { CLEVELAND_PROTOCOL as P, TERM_GLOSSARY } from "../data/real/facts";
import { gaussian, makeRng, pearson, shuffleInPlace } from "../sim/rng";
import { CARDINALITIES, CELLS, RHOS, setState, useUi, type Method, type Target } from "../store/store";
import { openCellInLab } from "../store/nav";
import { cn } from "../utils/cn";

const N = patients.length;
const TH = thalachStats.values;
const Z = TH.map((v) => (v - thalachStats.mean) / thalachStats.sd);

/** Стратифицированное разбиение 70/30 для повтора r (по диагнозу). */
function trainIndex(r: number): number[] {
  const rng = makeRng(r * 977 + 3);
  const out: number[] = [];
  [0, 1].forEach((g) => {
    const idx = patients.map((p, i) => ((p.num > 0 ? 1 : 0) === g ? i : -1)).filter((i) => i >= 0);
    shuffleInPlace(idx, rng);
    out.push(...idx.slice(0, Math.round(idx.length * 0.7)));
  });
  return out;
}

function copyFor(rho: number, r: number): number[] {
  const rng = makeRng(r * 131 + 17);
  const e = Array.from({ length: N }, () => gaussian(rng));
  const s = Math.sqrt(1 - rho * rho);
  return Z.map((z, i) => thalachStats.mean + thalachStats.sd * (rho * z + s * e[i]));
}

export function ExperimentA({ split, stagger = false }: { split: number; stagger?: boolean }) {
  const noises = useMemo(
    () =>
      CARDINALITIES.map((K) => {
        const rng = makeRng(split * 53 + K);
        return Array.from({ length: N }, () => Math.min(K - 1, Math.floor(rng() * K)));
      }),
    [split],
  );
  return (
    <div className="border hair bg-graph">
      <div className="grid divide-y hair md:grid-cols-3 md:divide-x md:divide-y-0">
        {CARDINALITIES.map((K, i) => {
          const uniq = new Set(noises[i]).size;
          return (
            <div key={K} className={cn("p-4 sm:p-5", stagger && "anim-fade-up")} style={stagger ? { animationDelay: `${i * 420}ms` } : undefined}>
              <div className="flex items-baseline justify-between">
                <p className="mono text-3xl font-medium text-coral">K = {K}</p>
                <p className="label">{K === 2 ? "бинарный шум" : K === 8 ? "8 значений" : "64 значения"}</p>
              </div>
              <div className="mt-4">
                <NoiseHist values={noises[i]} K={K} height={130} ariaLabel={`Шум K = ${K} на ${N} пациентах`} />
              </div>
              <p className="mono mt-3 text-[13px] text-mute">
                уникальных значений на 303 пациентах: <span className="text-fg">{uniq}</span>
              </p>
              <div className="mt-3 border-t hair pt-3">
                <p className="label mb-1">Исходные данные пациентов</p>
                <p className="mono text-[13.5px]">
                  thalach: Σ = {thalachStats.sum.toLocaleString("ru-RU")} <span className="text-teal">· не изменён</span>
                </p>
                <p className="mono text-[12px] text-mute">
                  {N} значений · среднее {fmtRu(thalachStats.mean, 1)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <p className="border-t hair px-4 py-3 text-[13px] leading-snug text-mute sm:px-5">
        Шум сгенерирован в браузере для иллюстрации по описанию протокола (равномерный, независимый от пациентов). Это не данные из файлов команды; реальные значения thalach — из набора UCI.
      </p>
    </div>
  );
}

export function ExperimentB({ split, auto = false, dense = false, active = true }: { split: number; auto?: boolean; dense?: boolean; active?: boolean }) {
  const [rho, setRho] = useState(auto ? 0 : 0.5);
  const [playing, setPlaying] = useState(auto);
  const [touched, setTouched] = useState(false);
  const train = useMemo(() => trainIndex(split), [split]);

  // автосценарий на слайде: плавное усиление ρ 0 → 0,9; действие пользователя останавливает сценарий
  useEffect(() => {
    if (!auto || touched || !active) return;
    setRho(0);
    setPlaying(true);
  }, [auto, touched, active]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setRho((v) => {
        const n = Math.round((v + 0.05) * 100) / 100;
        if (n >= 0.9) {
          setPlaying(false);
          return 0.9;
        }
        return n;
      });
    }, 260);
    return () => window.clearInterval(t);
  }, [playing]);

  const info = (r: number) => {
    const c = copyFor(r, split);
    return { c, all: pearson(TH, c), tr: pearson(train.map((i) => TH[i]), train.map((i) => c[i])) };
  };
  const main = useMemo(() => info(rho), [rho, split, train]); // eslint-disable-line react-hooks/exhaustive-deps
  const snaps = useMemo(() => RHOS.map((r) => ({ r, ...info(r) })), [split, train]); // eslint-disable-line react-hooks/exhaustive-deps
  const dom: [number, number] = [50, 250];

  return (
    <div className="border hair bg-graph">
      <div className="grid md:grid-cols-[1.25fr_1fr]">
        <div className="border-b hair p-4 sm:p-5 md:border-b-0 md:border-r">
          <Scatter
            xs={TH}
            ys={main.c}
            xDomain={dom}
            yDomain={dom}
            xLabel="thalach, уд/мин (реальные данные)"
            yLabel="thalach_copy (сгенерирована)"
            ticks={4}
            tickFmt={(v) => String(Math.round(v))}
            ariaLabel={`Диаграмма рассеяния thalach и его копии, ρ задано ${fmtRu(rho)}, наблюдается ${fmtRu(main.all)}`}
            r={2.6}
          />
        </div>
        <div className="flex flex-col gap-5 p-4 sm:p-5">
          <div>
            <label htmlFor="expb-rho" className="label flex items-baseline justify-between">
              <span>Заданная корреляция ρ</span>
              <span className="mono text-base text-fg">{fmtRu(rho)}</span>
            </label>
            <input id="expb-rho" type="range" className="rng mt-1" min={0} max={0.9} step={0.05} value={rho} onChange={(e) => (setTouched(true), setPlaying(false), setRho(Number(e.target.value)))} aria-valuetext={`ρ = ${fmtRu(rho)}`} />
            <div className="mono flex justify-between text-[11.5px] text-mute">
              <span>0</span>
              <span>0,5</span>
              <span>0,9</span>
            </div>
            {!auto && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTouched(true);
                    setRho(0);
                    setPlaying(true);
                  }}
                  className="mono border border-teal px-3 py-2 text-[13px] text-teal hover:bg-teal/10"
                >
                  ▶ Усилить корреляцию 0 → 0,9
                </button>
              </div>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-px border hair bg-line">
            <div className="bg-graph p-3">
              <dt className="label">ρ задано</dt>
              <dd className="mono mt-1 text-2xl">{fmtRu(rho)}</dd>
            </div>
            <div className="bg-graph p-3">
              <dt className="label">ρ̂ на повторе {split}</dt>
              <dd className="mono mt-1 text-2xl text-teal">{fmtRu(main.tr)}</dd>
              <dd className="mono text-[11.5px] text-mute">обучающая часть, n = {train.length}</dd>
            </div>
          </dl>
          <p className="text-[13.5px] leading-snug text-mute">
            Заданная ρ — параметр генерации копии. Фактически наблюдаемая корреляция на конкретном разбиении немного отличается: на всех 303 пациентах ρ̂ = <span className="mono text-fg">{fmtRu(main.all)}</span>. Копия сгенерирована в браузере по описанию протокола.
          </p>
        </div>
      </div>
      {!dense && (
        <div className="grid gap-px border-t hair bg-line sm:grid-cols-3">
          {snaps.map((s) => (
            <div key={s.r} className="bg-graph p-3 sm:p-4">
              <div className="mb-1 flex items-baseline justify-between">
                <p className="mono text-lg">ρ = {fmtRu(s.r, s.r === 0 ? 0 : 1)}</p>
                <p className="mono text-[12.5px] text-mute">ρ̂ = {fmtRu(s.tr)}</p>
              </div>
              <Scatter xs={TH} ys={s.c} xDomain={dom} yDomain={dom} width={300} height={220} ticks={2} r={1.9} fit={s.r > 0} tickFmt={(v) => String(Math.round(v))} xLabel="thalach" yLabel="копия" ariaLabel={`Снимок: ρ задано ${fmtRu(s.r)}, наблюдается ${fmtRu(s.tr)}`} />
              <p className="mt-1 text-[12.5px] text-mute">{s.r === 0 ? "нет выраженной линейной связи" : s.r === 0.5 ? "умеренная связь" : "сильная связь"}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Matrix({ dense = false }: { dense?: boolean }) {
  const cell = useUi((s) => s.cell);
  const [hover, setHover] = useState<number | null>(null);
  const [method, setMethodLocal] = useState<Method>("MDI");
  const [target, setTarget] = useState<Target>("diagnosis");
  const [repeat, setRepeat] = useState(1);
  const shown = hover ?? cell;
  const sel = CELLS.find((c) => c.id === cell);
  const desc = (c: (typeof CELLS)[number]) => `${c.code}: шум с ${c.K} значениями; корреляция thalach и копии задана ${String(c.rho).replace(".", ",")}.`;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-5">
        <div className="grid grid-cols-[2.8rem_repeat(3,minmax(0,1fr))] sm:grid-cols-[3.6rem_repeat(3,minmax(0,1fr))] gap-px border hair bg-line" role="grid" aria-label="Матрица эксперимента 3 на 3: строки — кардинальность K, столбцы — корреляция ρ">
          <div className="bg-ink p-2 sm:p-3">
            <p className="mono text-[11.5px] leading-tight text-mute">
              K ↓<br />ρ →
            </p>
          </div>
          {RHOS.map((r) => (
            <div key={r} className="mono bg-ink p-2 text-center text-sm text-mute sm:p-3">
              ρ={String(r).replace(".", ",")}
            </div>
          ))}
          {CARDINALITIES.map((K, ri) => (
            <div key={K} className="contents" role="row">
              <div className="mono grid place-items-center bg-ink px-2 text-sm text-mute sm:px-3">K={K}</div>
              {CELLS.slice(ri * 3, ri * 3 + 3).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="gridcell"
                  aria-pressed={cell === c.id}
                  aria-label={`${c.code}: K = ${c.K}, ρ = ${String(c.rho).replace(".", ",")}`}
                  onMouseEnter={() => setHover(c.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(c.id)}
                  onBlur={() => setHover(null)}
                  onClick={() => setState({ cell: c.id })}
                  className={cn("relative aspect-[1.15] p-2 text-left transition-colors sm:p-3", cell === c.id ? "bg-teal text-ink" : "bg-ink hover:bg-surf")}
                >
                  <span className="mono text-base font-medium sm:text-lg">{c.code}</span>
                  <span className={cn("mono absolute bottom-2 left-2 text-[10.5px] sm:bottom-3 sm:left-3 sm:text-[11.5px]", cell === c.id ? "text-ink/80" : "text-mute")}>
                    {c.K}/{String(c.rho).replace(".", ",")}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="mt-4 min-h-[3.2em] text-[14.5px] leading-snug text-[#cfd8de]" aria-live="polite">
          {shown ? desc(CELLS[shown - 1]) : "Наведите на ячейку — появится описание условий. Нажмите — откроются данные ячейки."}
        </p>
      </div>

      <div className="lg:col-span-7">
        {!sel ? (
          <div className="grid h-full min-h-[16rem] place-items-center border border-dashed border-line p-6 text-center">
            <p className="max-w-[34ch] text-mute">Выберите ячейку матрицы: здесь откроются сохранённые результаты соответствующего эксперимента.</p>
          </div>
        ) : (
          <div key={sel.id} className="anim-fade-up border hair bg-graph p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <p className="mono text-2xl text-teal">
                {sel.code} <span className="text-sm text-mute">K = {sel.K} · ρ = {String(sel.rho).replace(".", ",")}</span>
              </p>
              <span className="mono border border-teal/70 px-2 py-1 text-[11.5px] uppercase tracking-wider text-teal">real data</span>
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Segmented label="Метод" size="sm" value={method} onChange={setMethodLocal} options={[{ value: "MDI", label: "MDI" }, { value: "PI", label: "PI" }, { value: "MDI_OOB", label: "MDI-OOB" }]} />
              <Segmented label="Постановка" size="sm" value={target} onChange={setTarget} options={[{ value: "diagnosis", label: "diagnosis" }, { value: "simulated", label: "simulated" }]} />
              <label className="mono flex items-center gap-2 text-[12.5px] text-mute">
                повтор
                <input type="number" min={1} max={30} value={repeat} onChange={(e) => setRepeat(Math.max(1, Math.min(30, Number(e.target.value) || 1)))} className="mono w-16 border hair bg-ink px-2 py-1 text-fg" />
              </label>
            </div>
            <RealRanking target={target} K={sel.K} rho={sel.rho} method={method as "MDI" | "PI" | "MDI_OOB"} repeat={repeat} dense={dense} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn variant="line" className="py-2 text-[13px]" onClick={() => openCellInLab(sel.id)}>
                Открыть в лаборатории →
              </Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MethodCard({ k, title, what, children, delay = 0 }: { k: string; title: string; what: string; children: React.ReactNode; delay?: number }) {
  return (
    <div className={cn("border hair bg-graph p-4 sm:p-5", delay >= 0 && "anim-fade-up")} style={delay >= 0 ? { animationDelay: `${delay}ms` } : undefined}>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="mono text-lg font-medium text-violet">{k}</p>
        <p className="label">что оценивается</p>
      </div>
      <p className="font-display mb-3 text-lg font-bold leading-tight">{title}</p>
      <div className="mb-3 border-y hair py-2">{children}</div>
      <p className="text-[14.5px] leading-snug text-[#cfd8de]">{what}</p>
    </div>
  );
}

export function Methods({ dense = false, stagger = false }: { dense?: boolean; stagger?: boolean }) {
  const T = "IBM Plex Mono, monospace";
  return (
    <div id="s04-methods" className="scroll-mt-20">
      <div className="grid gap-4 md:grid-cols-3">
        <MethodCard delay={stagger ? 0 : -1} k="MDI" title="Mean Decrease in Impurity" what="Суммарное снижение неоднородности узлов при разбиениях по признаку. Считается на обучающих данных, внутри построенных деревьев.">
          <svg viewBox="0 0 260 140" role="img" aria-label="Схема MDI: дерево, в узлах которого суммируется снижение неоднородности" className="block h-auto w-full">
            <g stroke="#34434E" strokeWidth="1.5" fill="none">
              <path d="M130 22 L70 62 M130 22 L190 62 M70 62 L40 104 M70 62 L100 104 M190 62 L160 104 M190 62 L220 104" />
            </g>
            {[
              [130, 22, true],
              [70, 62, true],
              [190, 62, false],
            ].map(([x, y, on], i) => (
              <circle key={i} cx={x as number} cy={y as number} r="10" fill={on ? "#A99BEF" : "#182431"} stroke="#A99BEF" strokeWidth="2" />
            ))}
            {[40, 100, 160, 220].map((x) => (
              <rect key={x} x={x - 8} y="98" width="16" height="16" fill="#182431" stroke="#9BAAB5" />
            ))}
            <text x="146" y="20" fill="#A99BEF" fontSize="11" fontFamily={T}>
              ΔI
            </text>
            <text x="86" y="60" fill="#A99BEF" fontSize="11" fontFamily={T}>
              ΔI
            </text>
            <text x="130" y="134" textAnchor="middle" fill="#9BAAB5" fontSize="11" fontFamily={T}>
              Σ ΔI по узлам признака
            </text>
          </svg>
        </MethodCard>
        <MethodCard delay={stagger ? 380 : -1} k="PI" title="Permutation Importance" what="Насколько ухудшается качество модели, если случайно перемешать значения одного признака. Бывает индивидуальной и совместной (для группы признаков).">
          <svg viewBox="0 0 260 140" role="img" aria-label="Схема PI: столбец признака перемешивается, качество модели ухудшается" className="block h-auto w-full">
            {[0, 1, 2].map((c) => (
              <g key={c}>
                {[0, 1, 2, 3, 4].map((r) => (
                  <rect key={r} x={20 + c * 34} y={14 + r * 18} width="28" height="14" fill={c === 1 ? "#A99BEF" : "#202D39"} fillOpacity={c === 1 ? 0.25 + ((r * 37) % 5) * 0.14 : 1} stroke="#34434E" />
                ))}
              </g>
            ))}
            <path d="M54 22 L54 22" />
            <text x="54" y="118" textAnchor="middle" fill="#A99BEF" fontSize="11" fontFamily={T}>
              ⤮ перемешали
            </text>
            <path d="M130 56 L158 56" stroke="#F1F3F4" strokeWidth="1.5" markerEnd="url(#a)" />
            <defs>
              <marker id="a" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0 0 L6 3 L0 6z" fill="#F1F3F4" />
              </marker>
            </defs>
            <text x="166" y="38" fill="#9BAAB5" fontSize="11" fontFamily={T}>
              качество
            </text>
            <rect x="166" y="46" width="80" height="8" fill="#34434E" />
            <rect x="166" y="46" width="76" height="8" fill="#55D6C2" />
            <rect x="166" y="64" width="80" height="8" fill="#34434E" />
            <rect x="166" y="64" width="44" height="8" fill="#A99BEF" />
            <text x="166" y="92" fill="#F1F3F4" fontSize="11" fontFamily={T}>
              PI = потеря
            </text>
          </svg>
        </MethodCard>
        <MethodCard delay={stagger ? 760 : -1} k="MDI-OOB" title="MDI по out-of-bag" what="Оценка вклада по путям деревьев на out-of-bag наблюдениях — тех, что не участвовали в обучении данного дерева.">
          <svg viewBox="0 0 260 140" role="img" aria-label="Схема MDI-OOB: out-of-bag наблюдение проходит по пути в дереве" className="block h-auto w-full">
            <g stroke="#34434E" strokeWidth="1.5" fill="none">
              <path d="M130 22 L70 62 M130 22 L190 62 M70 62 L40 104 M70 62 L100 104 M190 62 L160 104 M190 62 L220 104" />
            </g>
            <path d="M130 22 L190 62 L160 104" stroke="#A99BEF" strokeWidth="3" fill="none" strokeDasharray="6 5" />
            {[
              [130, 22],
              [70, 62],
              [190, 62],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="9" fill="#182431" stroke="#9BAAB5" strokeWidth="1.5" />
            ))}
            {[40, 100, 160, 220].map((x) => (
              <rect key={x} x={x - 8} y="98" width="16" height="16" fill="#182431" stroke="#9BAAB5" />
            ))}
            <circle r="5" fill="#A99BEF">
              <animateMotion dur="3s" repeatCount="indefinite" path="M130 22 L190 62 L160 104" />
            </circle>
            <text x="20" y="30" fill="#A99BEF" fontSize="11" fontFamily={T}>
              OOB-
            </text>
            <text x="20" y="43" fill="#A99BEF" fontSize="11" fontFamily={T}>
              объект
            </text>
            <text x="130" y="134" textAnchor="middle" fill="#9BAAB5" fontSize="11" fontFamily={T}>
              вклад по пути на OOB
            </text>
          </svg>
        </MethodCard>
      </div>
      <p className="mt-4 max-w-[70ch] text-[15px] text-mute">Мы не объявляем один метод универсально правильным: они отвечают на разные вопросы и по-разному реагируют на структуру признаков.</p>
      {!dense && <div className="mt-6 max-w-3xl">
        <Disclosure title="Научная справка: определения и формулы" tag="∑">
          <ul className="space-y-3">
            <li>
              <Term def={TERM_GLOSSARY.mdi}>MDI</Term>: <span className="mono text-fg">MDI_j = (1/T) Σ_t Σ_{"{узлы t, делящие по j}"} (n_узла / N) · ΔI</span>, где ΔI — снижение неоднородности (например, Джини).
            </li>
            <li>
              <Term def={TERM_GLOSSARY.pi}>PI</Term>: <span className="mono text-fg">PI_j = L(X с перемешанным j) − L(X)</span>, L — функция потерь; совместная PI перемешивает группу признаков одной перестановкой.
            </li>
            <li>
              <Term def={TERM_GLOSSARY.oob}>MDI-OOB</Term>: вклад признака накапливается вдоль путей out-of-bag наблюдений по узлам деревьев и усредняется по деревьям.
            </li>
            <li className="text-mute">
              Конкретные реализации и метрики качества — по протоколу команды. <Term def={TERM_GLOSSARY.brier}>Brier loss</Term> и ROC-AUC — разные метрики и не взаимозаменяемы.
            </li>
          </ul>
        </Disclosure>
      </div>}
    </div>
  );
}

export function S04Design() {
  const [split, setSplit] = useState(1);
  return (
    <SectionFrame id="s04" num="04" en="Experiment Design" title="Мы изменили структуру признаков, а не исходные измерения.">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-6">
          <div className="prose-ru lead">
            <p>Мы построили факторный эксперимент из двух независимых воздействий.</p>
            <p>
              Первое — изменение <Term def={TERM_GLOSSARY.cardinality}>кардинальности</Term> независимого случайного шума.
            </p>
            <p>
              Второе — изменение корреляции между исходной максимальной ЧСС и её искусственной копией.
            </p>
            <p>Каждое сочетание факторов проверялось на одинаковых разбиениях внутри соответствующего повтора.</p>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-6" delay={100}>
          <div className="border hair bg-graph p-5">
            <label htmlFor="split" className="label flex items-baseline justify-between">
              <span>Повтор (разбиение) для иллюстраций ниже</span>
              <span className="mono text-base text-fg">{split} / {P.repeats}</span>
            </label>
            <input id="split" type="range" className="rng mt-1" min={1} max={P.repeats} value={split} onChange={(e) => setSplit(Number(e.target.value))} aria-valuetext={`повтор ${split} из ${P.repeats}`} />
            <p className="mt-2 text-[13.5px] leading-snug text-mute">Меняет случайность иллюстрации: шум, копию и стратифицированное разбиение 70/30. Реальные значения thalach остаются теми же.</p>
          </div>
        </Reveal>
      </div>

      <div className="mt-16">
        <Reveal>
          <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="mono text-2xl text-coral">A</p>
            <h3 className="h-sub">Эксперимент A · кардинальность</h3>
            <p className="label">K = 2 · 8 · 64</p>
          </div>
          <ExperimentA split={split} />
        </Reveal>
      </div>

      <div className="mt-16">
        <Reveal>
          <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="mono text-2xl text-coral">B</p>
            <h3 className="h-sub">Эксперимент B · корреляция</h3>
            <p className="label">ρ = 0 · 0,5 · 0,9</p>
          </div>
          <ExperimentB split={split} />
        </Reveal>
      </div>

      <div id="s04-matrix" className="mt-20 scroll-mt-20 border-t hair pt-10">
        <Reveal>
          <div className="mb-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h3 className="h-sub">Матрица 3 × 3 · девять условий</h3>
            <p className="label">строки — K, столбцы — ρ</p>
          </div>
          <Matrix />
        </Reveal>
      </div>

      <div className="mt-20 border-t hair pt-10">
        <Reveal>
          <div className="mb-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h3 className="h-sub">Три метода оценки важности</h3>
            <p className="label">MDI · PI · MDI-OOB</p>
          </div>
          <Methods />
        </Reveal>
      </div>
    </SectionFrame>
  );
}
