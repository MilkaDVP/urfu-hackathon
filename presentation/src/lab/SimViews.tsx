import { useEffect, useMemo, useRef, useState } from "react";
import { RankingChart, type RankItem } from "../charts/RankingChart";
import { NoiseHist } from "../charts/NoiseHist";
import { Scatter } from "../charts/Scatter";
import { Btn, KindMark, Legend, fmt, fmtRu } from "../components/ui";
import { rank, simulate, type PiMode, type RankRow, type SimMethod, type SimResult } from "../sim/simulator";
import { setState, useUi } from "../store/store";
import { cn } from "../utils/cn";
import { METHOD_LABEL, METHOD_SHORT, useSim } from "./useSim";
import { useStage } from "../slides/pres";

const toItems = (r: RankRow[]): RankItem[] => r;
const baseMap = (r: RankRow[]) => Object.fromEntries(r.map((x) => [x.key, x.rank]));
const digitsFor = (m: SimMethod) => (m === "MDI" ? 3 : 4);

function domainOf(...lists: RankRow[][]): [number, number] {
  const v = lists.flat().map((x) => x.value);
  return [Math.min(0, ...v), Math.max(1e-6, ...v) * 1.08];
}

function Panel({ title, right, children, className }: { title: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("border hair bg-graph", className)}>
      <div className="flex items-center justify-between gap-3 border-b hair px-4 py-2.5">
        <p className="label text-fg">{title}</p>
        {right}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function explain(res: SimResult, base: SimResult, m: SimMethod, mode: PiMode): string[] {
  const now = rank(res, m, mode);
  const was = rank(base, m, mode);
  const g = (a: RankRow[], k: string) => a.find((x) => x.key === k);
  const out: string[] = [];
  const nz = g(now, "noise");
  const nb = g(was, "noise");
  if (nz && nb) {
    if (res.K === 2 && res.rho === 0) out.push("Это исходные условия: бинарный шум и независимая копия.");
    else if (nz.rank < nb.rank) out.push(`Шум (K = ${res.K}) поднялся с ${nb.rank}-го на ${nz.rank}-е место; оценка ${fmt(nb.value, digitsFor(m))} → ${fmt(nz.value, digitsFor(m))}. Признак по-прежнему не связан с меткой.`);
    else if (nz.rank > nb.rank) out.push(`Шум опустился с ${nb.rank}-го на ${nz.rank}-е место; оценка ${fmt(nb.value, digitsFor(m))} → ${fmt(nz.value, digitsFor(m))}.`);
    else out.push(`Место шума не изменилось (${nz.rank}-е); оценка ${fmt(nb.value, digitsFor(m))} → ${fmt(nz.value, digitsFor(m))}.`);
  }
  if (m === "MDI" && res.K > 2 && nz && nb && nz.value > nb.value * 1.5) out.push("MDI считается по разбиениям на обучающих данных: больше порогов — больше шансов подобрать случайно удачное разбиение.");
  if (m !== "MDI" && nz && Math.abs(nz.value) < 0.01) out.push(`${METHOD_SHORT[m]} считается на out-of-bag наблюдениях, поэтому оценка шума остаётся около нуля (${fmt(nz.value, 4)}).`);
  const h = g(now, "hr_max");
  const hb = g(was, "hr_max");
  if (h && hb && res.rho >= 0.3) {
    if (m === "PI" && mode === "individual") out.push(`Индивидуальная перестановка: hr_max ${fmt(hb.value, 4)} → ${fmt(h.value, 4)} — копия hr_copy (ρ = ${fmtRu(res.rho)}) сохраняет часть информации. Включите «совместная», чтобы увидеть вклад группы.`);
    else if (m === "PI" && mode === "joint") out.push("Совместная перестановка группа hr_max + hr_copy показывает вклад пары целиком, без маскировки.");
    else out.push(`hr_max: место ${hb.rank} → ${h.rank}, оценка ${fmt(hb.value, digitsFor(m))} → ${fmt(h.value, digitsFor(m))}: важность делится между hr_max и копией.`);
  }
  if (res.obsRho !== null && Math.abs(res.obsRho - res.rho) > 0.02) out.push(`Заданная ρ = ${fmtRu(res.rho)}, фактически наблюдаемая на этой выборке ρ̂ = ${fmtRu(res.obsRho)}.`);
  return out;
}

export function SimOverview() {
  const st = useStage();
  const { K, rho, method, piMode, repeat } = useUi((s) => s);
  const { res, busy } = useSim(repeat, K, rho);
  const { res: base } = useSim(repeat, 2, 0);
  const view = useMemo(() => {
    if (!res || !base) return null;
    const now = rank(res, method, piMode);
    const was = rank(base, method, piMode);
    return { now, was, domain: domainOf(now, was), notes: explain(res, base, method, piMode) };
  }, [res, base, method, piMode]);

  if (!view || !res) return <Skeleton />;
  const focus = view.now.find((r) => r.key === "noise");

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <Panel
        className="xl:col-span-7"
        title={`Feature ranking · ${METHOD_LABEL[method]}${method === "PI" ? (piMode === "joint" ? " · совместная" : " · индивидуальная") : ""}`}
        right={<span className={cn("mono text-[12px]", busy ? "anim-blink text-coral" : "text-mute")}>{busy ? "расчёт…" : `K=${K} · ρ=${fmtRu(rho)} · seed ${repeat}`}</span>}
      >
        <RankingChart items={toItems(view.now)} baseline={baseMap(view.was)} domain={view.domain} digits={digitsFor(method)} rowH={st.compact ? 35 : 46} ariaLabel={`Рейтинг признаков, ${METHOD_LABEL[method]}, K ${K}, ρ ${rho}`} focusKey={focus?.key} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Legend
            items={[
              { kind: "orig", label: "исходный" },
              { kind: "copy", label: "копия hr_max" },
              { kind: "noise", label: "шум" },
              ...(method === "PI" && piMode === "joint" ? [{ kind: "group" as const, label: "группа" }] : []),
            ]}
          />
          <p className="mono text-[12px] text-mute">▲▼ — смена места относительно K=2, ρ=0 · подсвечены изменившиеся строки</p>
        </div>
      </Panel>

      <div className="space-y-5 xl:col-span-5">
        <Panel title="Correlation scatter · hr_max × hr_copy" right={<span className="mono text-[12px] text-mute">n = 300</span>}>
          <Scatter xs={res.hr} ys={res.copy} xDomain={[-3.5, 3.5]} yDomain={[-3.5, 3.5]} xLabel="hr_max (синт.)" yLabel="hr_copy" r={2.6} className={st.compact ? "mx-auto block h-[21vh] w-auto" : "block h-auto w-full"} ariaLabel={`Диаграмма рассеяния, ρ задано ${fmtRu(res.rho)}, наблюдается ${fmtRu(res.obsRho ?? 0)}`} />
          <dl className="mono mt-2 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="label">ρ задано</dt>
              <dd className="text-xl">{fmtRu(res.rho)}</dd>
            </div>
            <div>
              <dt className="label">ρ̂ фактически</dt>
              <dd className="text-xl text-teal">{fmtRu(res.obsRho ?? 0)}</dd>
            </div>
          </dl>
        </Panel>
        <Panel title="Noise cardinality" right={<span className="mono text-[12px] text-mute">K = {K}</span>}>
          <NoiseHist values={res.noise} K={K} height={st.compact ? 84 : 118} ariaLabel={`Распределение шума, K ${K}`} />
          <p className="mono mt-2 text-sm">
            <span className="text-mute">уникальных значений: </span>
            <span className="text-xl text-coral">{res.uniqueNoise}</span>
            <span className="text-mute"> · возможных порогов: {Math.max(0, res.uniqueNoise - 1)}</span>
          </p>
        </Panel>
      </div>

      {!st.compact && <Panel className="xl:col-span-12" title="Что изменилось">
        <ul className="grid gap-3 md:grid-cols-2">
          {view.notes.map((n, i) => (
            <li key={i} className="anim-fade-in flex gap-3 border-l-2 border-line pl-3 text-[15.5px] leading-snug">
              {n}
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t hair pt-3 text-[13px] leading-snug text-mute">
          Исходные признаки и метка в симуляторе зависят только от seed, но не от K и ρ — все различия в рейтинге вызваны добавленными искусственными признаками и методом оценки.
        </p>
      </Panel>}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid min-h-[22rem] place-items-center border border-dashed border-line" role="status">
      <p className="mono anim-blink text-sm text-mute">расчёт демонстрационной модели…</p>
    </div>
  );
}

export function SimBeforeAfter() {
  const st = useStage();
  const { K, rho, method, piMode, repeat } = useUi((s) => s);
  const [before, setBefore] = useState({ K: 2, rho: 0 });
  const { res: a } = useSim(repeat, before.K, before.rho);
  const { res: b, busy } = useSim(repeat, K, rho);
  if (!a || !b) return <Skeleton />;
  const was = rank(a, method, piMode);
  const now = rank(b, method, piMode);
  const domain = domainOf(was, now);
  const wasMap = baseMap(was);
  const changed = now.filter((r) => wasMap[r.key] === undefined || wasMap[r.key] !== r.rank);
  const same = before.K === K && before.rho === rho;

  return (
    <div>
      <div className={cn("flex flex-wrap items-center gap-3", st.compact ? "mb-2.5" : "mb-4")}>
        <Btn variant="line" className={st.compact ? "px-3 py-1.5 text-[12px]" : "py-2 text-[13px]"} onClick={() => setBefore({ K, rho })}>
          Зафиксировать текущие условия как BEFORE
        </Btn>
        <Btn variant="ghost" className={st.compact ? "px-3 py-1.5 text-[12px]" : "py-2 text-[13px]"} onClick={() => setBefore({ K: 2, rho: 0 })}>
          Сбросить BEFORE · K=2, ρ=0
        </Btn>
        <p className="text-[13.5px] text-mute">Измените параметры слева — справа появится AFTER.</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="BEFORE · исходные условия" right={<span className="mono text-[12px] text-mute">K={before.K} · ρ={fmtRu(before.rho)}</span>}>
          <RankingChart items={toItems(was)} domain={domain} digits={digitsFor(method)} rowH={st.compact ? 30 : 46} ariaLabel="Рейтинг BEFORE" compact />
        </Panel>
        <Panel title="AFTER · изменённые условия" right={<span className={cn("mono text-[12px]", busy ? "anim-blink text-coral" : "text-fg")}>K={K} · ρ={fmtRu(rho)}</span>}>
          <RankingChart items={toItems(now)} baseline={wasMap} domain={domain} digits={digitsFor(method)} rowH={st.compact ? 30 : 46} ariaLabel="Рейтинг AFTER" compact />
        </Panel>
      </div>
      <div className={cn("border hair bg-graph", st.compact ? "mt-3 p-3" : "mt-5 p-4")} aria-live="polite">
        {same ? (
          <p className="text-[15.5px]">Условия BEFORE и AFTER совпадают — ничего не изменилось. Переключите K, ρ или метод.</p>
        ) : (
          <>
            <p className="label mb-2">Реально изменившиеся элементы</p>
            {changed.length === 0 ? (
              <p className="text-[15.5px]">Места признаков не изменились; различаются только значения оценок.</p>
            ) : (
              <ul className="grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
                {changed.map((c) => (
                  <li key={c.key} className={cn("flex items-center gap-2", st.compact ? "text-[13px]" : "text-[15px]")}>
                    <KindMark kind={c.kind} />
                    <span className="mono">{c.label}</span>
                    <span className="mono text-mute">{wasMap[c.key] ?? "—"} → {c.rank}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function SimMethods() {
  const { K, rho, piMode, repeat } = useUi((s) => s);
  const { res } = useSim(repeat, K, rho);
  if (!res) return <Skeleton />;
  const methods: SimMethod[] = ["MDI", "PI", "MDI_OOB"];
  const lists = methods.map((m) => rank(res, m, m === "PI" ? piMode : "individual"));
  const keys = Array.from(new Set(lists.flat().map((r) => r.key)));
  const kinds = Object.fromEntries(lists.flat().map((r) => [r.key, r]));
  const rows = keys
    .map((k) => {
      const rs = lists.map((l) => l.find((x) => x.key === k)?.rank ?? null);
      const nums = rs.filter((x): x is number => x !== null);
      return { k, rs, spread: nums.length ? Math.max(...nums) - Math.min(...nums) : 0 };
    })
    .sort((a, b) => b.spread - a.spread);

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-3">
        {methods.map((m, i) => (
          <Panel key={m} title={METHOD_LABEL[m]} right={<span className="mono text-[12px] text-mute">{m === "PI" ? (piMode === "joint" ? "совместная" : "индивид.") : ""}</span>}>
            <RankingChart items={toItems(lists[i])} digits={digitsFor(m)} domain={domainOf(lists[i])} compact rowH={40} ariaLabel={`Рейтинг, ${METHOD_LABEL[m]}`} highlight={false} />
          </Panel>
        ))}
      </div>
      <div className="relative mt-5 overflow-x-auto border hair bg-graph">
        <table className="w-full min-w-[30rem] text-left text-[14.5px]">
          <caption className="label border-b hair px-4 py-2.5 text-left">Ранги одних и тех же признаков в трёх методах · K={K}, ρ={fmtRu(rho)}, seed {repeat}</caption>
          <thead>
            <tr className="label border-b hair">
              <th scope="col" className="px-4 py-2 font-normal">признак</th>
              {methods.map((m) => (
                <th key={m} scope="col" className="px-2 py-2 text-right font-normal">{METHOD_SHORT[m]}</th>
              ))}
              <th scope="col" className="px-4 py-2 text-right font-normal">разброс</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.k} className="border-b border-line/50">
                <td className="px-4 py-1.5">
                  <span className="flex items-center gap-2"><KindMark kind={kinds[r.k].kind} /><span className="mono">{kinds[r.k].label}</span></span>
                </td>
                {r.rs.map((x, i) => (
                  <td key={i} className="mono px-2 py-1.5 text-right">{x ?? "—"}</td>
                ))}
                <td className={cn("mono px-4 py-1.5 text-right", r.spread >= 2 ? "text-coral" : "text-mute")}>{r.spread}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Последовательный расчёт всех 30 повторов (с прогрессом), чтобы не блокировать интерфейс. */
function useAllSeeds(K: number, rho: number, active: boolean) {
  const [list, setList] = useState<SimResult[]>([]);
  const token = useRef(0);
  useEffect(() => {
    if (!active) return;
    const my = ++token.current;
    setList([]);
    const acc: SimResult[] = [];
    const step = (s: number) => {
      if (token.current !== my || s > 30) return;
      acc.push(simulate(s, K, rho));
      setList([...acc]);
      window.setTimeout(() => step(s + 1), 0);
    };
    window.setTimeout(() => step(1), 30);
    return () => {
      token.current++;
    };
  }, [K, rho, active]);
  return list;
}

export function SimRepeats() {
  const { K, rho, method, piMode, repeat } = useUi((s) => s);
  const list = useAllSeeds(K, rho, true);
  const done = list.length;
  const ranks = useMemo(() => list.map((r) => rank(r, method, piMode)), [list, method, piMode]);
  const keys = useMemo(() => Array.from(new Set(ranks.flat().map((r) => r.key))), [ranks]);
  const m = keys.length;

  const stats = useMemo(() => {
    return keys
      .map((k) => {
        const rs = ranks.map((l) => l.find((x) => x.key === k)?.rank).filter((x): x is number => x !== undefined);
        const vs = ranks.map((l) => l.find((x) => x.key === k)?.value).filter((x): x is number => x !== undefined);
        const sorted = [...rs].sort((a, b) => a - b);
        const med = sorted.length ? (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2 : NaN;
        const counts = Array.from({ length: m }, (_, i) => rs.filter((x) => x === i + 1).length);
        const meta = ranks[0]?.find((x) => x.key === k);
        return { k, label: meta?.label ?? k, kind: meta?.kind ?? "orig", med, counts, meanV: vs.reduce((a, b) => a + b, 0) / Math.max(1, vs.length), min: sorted[0], max: sorted[sorted.length - 1], cur: ranks[repeat - 1]?.find((x) => x.key === k)?.rank };
      })
      .sort((a, b) => a.med - b.med);
  }, [keys, ranks, m, repeat]);

  const noiseRanks = ranks.map((l) => l.find((x) => x.key === "noise")?.rank);
  const W = 640;
  const labelW = 150;
  const cw = (W - labelW - 10) / Math.max(1, m);
  const rh = 36;
  const H = 30 + stats.length * rh;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel className="lg:col-span-8" title={`Распределение рангов по 30 повторам · ${METHOD_SHORT[method]}`} right={<span className="mono text-[12px] text-mute">{done < 30 ? `расчёт ${done}/30…` : "30 / 30"}</span>}>
        <div className="mb-3 h-1 bg-line/60" aria-hidden>
          <div className="h-full bg-teal transition-[width]" style={{ width: `${(done / 30) * 100}%` }} />
        </div>
        {done === 0 ? (
          <Skeleton />
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Распределение рангов признаков по повторам: размер круга — число повторов с данным рангом" className="block h-auto w-full">
            {Array.from({ length: m }, (_, i) => (
              <text key={i} x={labelW + cw * i + cw / 2} y={16} textAnchor="middle" fill="#9BAAB5" fontSize="11" fontFamily="IBM Plex Mono, monospace">
                {i + 1}
              </text>
            ))}
            <text x={W - 4} y={16} textAnchor="end" fill="#9BAAB5" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
              ранг →
            </text>
            {stats.map((s, r) => (
              <g key={s.k} transform={`translate(0 ${30 + r * rh})`}>
                <line x1={0} x2={W} y1={rh} y2={rh} stroke="#34434E" opacity="0.5" />
                <text x={4} y={rh / 2 + 4} fill={s.kind === "noise" || s.kind === "copy" ? "#f6c9b8" : "#F1F3F4"} fontSize="12.5" fontFamily="IBM Plex Mono, monospace">
                  {s.label.length > 18 ? s.label.slice(0, 17) + "…" : s.label}
                </text>
                {s.counts.map((c, i) =>
                  c > 0 ? (
                    <g key={i}>
                      <circle cx={labelW + cw * i + cw / 2} cy={rh / 2} r={4 + Math.sqrt(c) * 2.4} fill={s.kind === "orig" ? "#55D6C2" : s.kind === "group" ? "#A99BEF" : "#F08B68"} fillOpacity={0.75} stroke={s.cur === i + 1 ? "#F1F3F4" : "none"} strokeWidth="2.2" />
                      <text x={labelW + cw * i + cw / 2} y={rh / 2 + 3.5} textAnchor="middle" fill="#101923" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                        {c}
                      </text>
                    </g>
                  ) : null,
                )}
              </g>
            ))}
          </svg>
        )}
        <p className="mt-2 text-[12.5px] leading-snug text-mute">Размер круга и число внутри — сколько повторов дали этому признаку данный ранг. Белое кольцо — выбранный повтор ({repeat}).</p>
      </Panel>

      <div className="space-y-5 lg:col-span-4">
        <Panel title="Шум: ранг в каждом повторе">
          <ul className="grid grid-cols-6 gap-1.5" aria-label="Ранг шума по повторам">
            {Array.from({ length: 30 }, (_, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => setState({ repeat: i + 1 })}
                  aria-label={`Повтор ${i + 1}: ранг шума ${noiseRanks[i] ?? "считается"}`}
                  aria-pressed={repeat === i + 1}
                  className={cn("mono grid aspect-square w-full place-items-center border text-[12.5px]", repeat === i + 1 ? "border-fg bg-surf text-fg" : "hair text-mute hover:border-mute")}
                >
                  {noiseRanks[i] ?? "·"}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12.5px] text-mute">Нажмите ячейку, чтобы открыть этот повтор.</p>
        </Panel>
        <Panel title="Статистика по повторам">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="label">
                <th className="py-1 text-left font-normal">признак</th>
                <th className="py-1 text-right font-normal">мед. ранг</th>
                <th className="py-1 text-right font-normal">min–max</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.k} className="border-t border-line/50">
                  <td className="mono py-1">{s.label.length > 16 ? s.label.slice(0, 15) + "…" : s.label}</td>
                  <td className="mono py-1 text-right">{fmtRu(s.med, 1)}</td>
                  <td className="mono py-1 text-right text-mute">{s.min}–{s.max}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}
