import { useRef, useState } from "react";
import { RankingChart, type RankItem } from "../charts/RankingChart";
import { Btn, EmptyData, Legend } from "./ui";
import { CSV_SCHEMA, clearImported, getRows, ingestCsv, repeatsAvailable, roleOf, templateCsv, useImported, type ImportReport, type ImpRow, type RMethod } from "../data/real/importer";
import type { Target } from "../store/store";
import { cn } from "../utils/cn";

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toItems(rows: ImpRow[]): RankItem[] {
  return rows.map((r) => {
    const role = roleOf(r.feature);
    return {
      key: r.feature,
      label: r.feature,
      kind: role === "noise" ? "noise" : role === "copy" ? "copy" : "orig",
      value: r.importance,
      rank: r.rank,
    };
  });
}

/** Загрузка CSV с реальными результатами (локально, без отправки в сеть). */
export function ImportControl({ compact }: { compact?: boolean }) {
  const store = useImported();
  const ref = useRef<HTMLInputElement>(null);
  const [reports, setReports] = useState<{ name: string; r: ImportReport }[]>([]);

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    const out: { name: string; r: ImportReport }[] = [];
    for (const f of Array.from(files)) {
      try {
        out.push({ name: f.name, r: ingestCsv(f.name, await f.text()) });
      } catch {
        out.push({ name: f.name, r: { ok: false, kind: "unknown", rows: 0, message: "Не удалось прочитать файл.", warnings: [] } });
      }
    }
    setReports(out);
    if (ref.current) ref.current.value = "";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input ref={ref} type="file" accept=".csv,text/csv" multiple className="sr-only-x" id={`imp-${compact ? "c" : "f"}`} onChange={(e) => onFiles(e.target.files)} />
        <label htmlFor={`imp-${compact ? "c" : "f"}`} className="mono inline-flex cursor-pointer items-center gap-2 bg-teal px-4 py-2.5 text-[13px] font-medium text-ink hover:bg-[#7ae6d5] focus-within:outline">
          Загрузить CSV с результатами
        </label>
        <Btn variant="ghost" className="py-2.5 text-[13px]" onClick={() => download("importance_template.csv", templateCsv("importance"))}>
          Шаблон: важность
        </Btn>
        <Btn variant="ghost" className="py-2.5 text-[13px]" onClick={() => download("contrast_template.csv", templateCsv("contrast"))}>
          Шаблон: контрасты D
        </Btn>
        {store.sources.length > 0 && (
          <Btn variant="ghost" className="py-2.5 text-[13px]" onClick={() => (clearImported(), setReports([]))}>
            Очистить загрузки
          </Btn>
        )}
      </div>
      {!compact && (
        <p className="mono break-all text-[12px] leading-relaxed text-mute">
          Формат важности: {CSV_SCHEMA.importance}
          <br />
          Формат контрастов: {CSV_SCHEMA.contrast}
        </p>
      )}
      {store.sources.length > 0 && (
        <ul className="mono text-[12.5px] text-teal">
          {store.sources.map((s) => (
            <li key={s.name}>
              ✓ {s.name} · {s.kind === "importance" ? "важность" : "контрасты"} · {s.rows} строк
            </li>
          ))}
        </ul>
      )}
      <div aria-live="polite">
        {reports.map((x) => (
          <p key={x.name} className={cn("text-[13.5px] leading-snug", x.r.ok ? "text-teal" : "text-coral")}>
            {x.name}: {x.r.message} {x.r.warnings.join(" ")}
          </p>
        ))}
      </div>
    </div>
  );
}

export function NoDataForCell({ K, rho, method, target, repeat }: { K: number | string; rho: number; method: RMethod; target: Target; repeat?: number }) {
  return (
    <EmptyData
      title="Нет данных для этой комбинации"
      action={<ImportControl compact />}
    >
      В материалах проекта нет сохранённых таблиц важности для: {target === "diagnosis" ? "diagnosis" : "simulated"}, K = {K}, ρ = {String(rho).replace(".", ",")}, метод {method.replace("_", "-")}
      {repeat ? `, повтор ${repeat}` : ""}. Мы не подставляем вымышленные значения. Загрузите CSV из ноутбуков команды — панель сразу построит рейтинг.
    </EmptyData>
  );
}

/** Рейтинг реального эксперимента для одной ячейки/метода/повтора. dense — компактный вариант для слайдов. */
export function RealRanking({ target, K, rho, method, repeat, baselineK = 2, baselineRho = 0, showBaseline = true, dense = false }: { target: Target; K: number; rho: number; method: RMethod; repeat: number; baselineK?: number; baselineRho?: number; showBaseline?: boolean; dense?: boolean }) {
  useImported();
  const rows = getRows("cleveland", target, K, rho, method, repeat);
  if (!rows.length) {
    const avail = repeatsAvailable("cleveland", target, K, rho, method);
    if (avail.length)
      return (
        <EmptyData title="Для этого повтора нет строк" compact>
          В загруженных файлах для этой ячейки доступны повторы: {avail.join(", ")}.
        </EmptyData>
      );
    return <NoDataForCell K={K} rho={rho} method={method} target={target} repeat={repeat} />;
  }
  const baseRows = getRows("cleveland", target, baselineK, baselineRho, method, repeat);
  const baseline = showBaseline && baseRows.length ? Object.fromEntries(baseRows.map((r) => [r.feature, r.rank])) : null;
  const items = toItems(rows);
  const max = Math.max(...items.map((i) => i.value));
  const min = Math.min(0, ...items.map((i) => i.value));
  return (
    <div>
      <RankingChart items={items} baseline={baseline} domain={[min, max * 1.05]} ariaLabel="Рейтинг признаков, реальные данные" digits={dense ? 3 : 4} rowH={dense ? 27 : items.length > 12 ? 34 : 42} compact={dense} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <Legend
          items={[
            { kind: "orig", label: "исходный" },
            { kind: "copy", label: "копия" },
            { kind: "noise", label: "шум" },
          ]}
        />
        {showBaseline && !baseline && <p className="mono text-[12px] text-mute">нет базовой ячейки K={baselineK}, ρ=0 для сравнения мест</p>}
      </div>
    </div>
  );
}
