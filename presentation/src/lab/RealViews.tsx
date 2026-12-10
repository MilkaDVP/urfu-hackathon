import { useMemo } from "react";
import { DBox, DSquares } from "../charts/DStats";
import { ImportControl, RealRanking } from "../components/RealPanels";
import { EmptyData, fmtRu } from "../components/ui";
import { D_SUMMARY, type DSummary } from "../data/real/facts";
import { aggregate, contrastStats, getRows, useImported, type RMethod } from "../data/real/importer";
import { setState, useUi } from "../store/store";
import { cn } from "../utils/cn";
import { METHOD_LABEL } from "./useSim";

function useRealMethod(): RMethod {
  const method = useUi((s) => s.method);
  const piMode = useUi((s) => s.piMode);
  return method === "PI" && piMode === "joint" ? "PI_JOINT" : method;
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

export function useDSummary(target: "diagnosis" | "simulated"): { s: DSummary; values?: number[]; conflict?: string } {
  const store = useImported();
  return useMemo(() => {
    const given = D_SUMMARY[target];
    const vals = store.contrasts.filter((c) => c.target === target).sort((a, b) => a.repeat - b.repeat).map((c) => c.D);
    if (vals.length === 0) return { s: given };
    const st = contrastStats(vals);
    const diff = Math.abs(st.median - given.median) > 1e-3 || Math.abs(st.q1 - given.q1) > 1e-3 || Math.abs(st.q3 - given.q3) > 1e-3 || st.pos !== given.pos || st.neg !== given.neg || st.zero !== given.zero;
    return {
      s: given,
      values: vals,
      conflict: diff
        ? `Расхождение: по загруженному файлу (n=${st.n}) медиана ${fmtRu(st.median, 6)}, Q1 ${fmtRu(st.q1, 6)}, Q3 ${fmtRu(st.q3, 6)}, + ${st.pos} / − ${st.neg} / 0 ${st.zero}; в описании проекта — медиана ${fmtRu(given.median, 6)}, Q1 ${fmtRu(given.q1, 6)}, Q3 ${fmtRu(given.q3, 6)}, + ${given.pos} / − ${given.neg} / 0 ${given.zero}. Показаны значения из описания; проверьте вычисления.`
        : undefined,
    };
  }, [store.contrasts, target]);
}

export function RealOverview() {
  const { K, rho, target, repeat } = useUi((s) => s);
  const method = useRealMethod();
  const { s, values, conflict } = useDSummary(target);
  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <Panel className="xl:col-span-7" title={`Feature ranking · ${METHOD_LABEL[method === "PI_JOINT" ? "PI" : method]}${method === "PI_JOINT" ? " · совместная" : ""}`} right={<span className="mono text-[12px] text-mute">{target} · K={K} · ρ={fmtRu(rho)} · повтор {repeat}</span>}>
        <RealRanking target={target} K={K} rho={rho} method={method} repeat={repeat} />
      </Panel>
      <div className="space-y-5 xl:col-span-5">
        <Panel title="Что подтверждено материалами" right={<span className="mono text-[12px] text-teal">{target}</span>}>
          <p className="mb-3 text-[14.5px] leading-snug text-[#cfd8de]">
            Итог по 30 повторам для постановки <span className="mono text-fg">{target}</span>: парный контраст D между двумя эффектами.
          </p>
          <DBox s={s} values={values} label={`D, ${target}`} />
          <div className="mono mt-1 grid grid-cols-3 gap-2 text-[13px]">
            <p><span className="text-mute">Q1 </span>{fmtRu(s.q1, 3)}</p>
            <p><span className="text-mute">медиана </span>{fmtRu(s.median, 3)}</p>
            <p><span className="text-mute">Q3 </span>{fmtRu(s.q3, 3)}</p>
          </div>
          <div className="mt-4">
            <DSquares s={s} values={values} />
          </div>
          {conflict && <p role="alert" className="mt-3 border-l-2 border-coral bg-coral/10 p-3 text-[13.5px] leading-snug text-[#f6c9b8]">{conflict}</p>}
        </Panel>
        <Panel title="Данные команды">
          <p className="mb-3 text-[14px] leading-snug text-mute">Таблицы важности по ячейкам, методам и повторам загружаются из CSV ноутбуков. Всё остаётся в браузере.</p>
          <ImportControl />
        </Panel>
      </div>
    </div>
  );
}

export function RealBeforeAfter() {
  const { K, rho, target, repeat } = useUi((s) => s);
  const method = useRealMethod();
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="BEFORE · K=2, ρ=0" right={<span className="mono text-[12px] text-mute">E01</span>}>
        <RealRanking target={target} K={2} rho={0} method={method} repeat={repeat} showBaseline={false} />
      </Panel>
      <Panel title={`AFTER · K=${K}, ρ=${fmtRu(rho)}`} right={<span className="mono text-[12px] text-fg">выбранная ячейка</span>}>
        {K === 2 && rho === 0 ? <EmptyData title="Те же условия" compact>Выбранная ячейка совпадает с BEFORE. Измените K или ρ.</EmptyData> : <RealRanking target={target} K={K} rho={rho} method={method} repeat={repeat} />}
      </Panel>
    </div>
  );
}

export function RealMethods() {
  const { K, rho, target, repeat } = useUi((s) => s);
  const methods: RMethod[] = ["MDI", "PI", "MDI_OOB"];
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {methods.map((m) => (
        <Panel key={m} title={METHOD_LABEL[m === "PI_JOINT" ? "PI" : m]}>
          <RealRanking target={target} K={K} rho={rho} method={m} repeat={repeat} />
        </Panel>
      ))}
    </div>
  );
}

export function RealRepeats() {
  const { K, rho, target, repeat } = useUi((s) => s);
  const method = useRealMethod();
  useImported();
  const { s, values } = useDSummary(target);
  const has = Array.from({ length: 30 }, (_, i) => getRows("cleveland", target, K, rho, method, i + 1).length > 0);
  const any = has.some(Boolean);
  const noise = aggregate("cleveland", target, K, rho, method, (r) => r.feature.toLowerCase().startsWith("noise"));
  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel className="lg:col-span-6" title="Repeat explorer · доступные повторы" right={<span className="mono text-[12px] text-mute">{has.filter(Boolean).length} / 30 загружено</span>}>
        <ul className="grid grid-cols-10 gap-1.5" aria-label="Повторы основного эксперимента">
          {has.map((h, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => setState({ repeat: i + 1 })}
                aria-pressed={repeat === i + 1}
                aria-label={`Повтор ${i + 1}${h ? "" : ": нет данных"}`}
                className={cn("mono grid aspect-square w-full place-items-center border text-[12.5px]", repeat === i + 1 ? "border-fg bg-surf text-fg" : h ? "border-teal/70 text-teal" : "border-dashed border-line text-mute hover:border-mute")}
              >
                {i + 1}
              </button>
            </li>
          ))}
        </ul>
        {!any ? (
          <div className="mt-4">
            <EmptyData title="Индивидуальные результаты повторов не загружены" compact>
              В материалах нет таблиц по отдельным повторам, поэтому отметки пусты. Загрузите CSV (панель «Данные команды» на вкладке «Обзор»).
            </EmptyData>
          </div>
        ) : noise ? (
          <p className="mono mt-4 text-[13.5px]">
            noise · повторов {noise.n}: средняя оценка {fmtRu(noise.meanImp, 4)}, средний ранг {fmtRu(noise.meanRank, 1)}
          </p>
        ) : null}
      </Panel>
      <Panel className="lg:col-span-6" title={`Общая статистика · ${target}`} right={<span className="mono text-[12px] text-teal">подтверждено</span>}>
        <DBox s={s} values={values} label={`D, ${target}`} />
        <div className="mt-4">
          <DSquares s={s} values={values} />
        </div>
      </Panel>
    </div>
  );
}
