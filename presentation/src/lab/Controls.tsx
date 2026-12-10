import { Segmented, fmtRu } from "../components/ui";
import { CARDINALITIES, RHOS, setState, useUi, type Method } from "../store/store";
import { cn } from "../utils/cn";

function Param({ n, name, children, hint, dense }: { n: string; name: React.ReactNode; children: React.ReactNode; hint?: string; dense?: boolean }) {
  return (
    <div className={cn("border-t hair first:border-t-0 first:pt-0", dense ? "py-2.5" : "py-4")}>
      <p className="label mb-2 flex items-baseline gap-2">
        <span className="mono text-teal">{n}</span>
        {name}
      </p>
      {children}
      {hint && !dense && <p className="mt-2 text-[12.5px] leading-snug text-mute">{hint}</p>}
    </div>
  );
}

export function LabControls({ dense = false }: { dense?: boolean }) {
  const s = useUi((x) => x);
  const real = s.labData === "real";
  const snap = (v: number) => RHOS.reduce((b, r) => (Math.abs(r - v) < Math.abs(b - v) ? r : b), RHOS[0] as number);
  const rhoIdx = Math.max(0, RHOS.findIndex((r) => r === snap(s.rho)));

  return (
    <div className="border hair bg-graph p-4 sm:p-5" role="group" aria-label="Параметры эксперимента">
      <div className={dense ? "mb-3" : "mb-5"}>
        <p className="label mb-2 flex items-baseline gap-2">
          <span className="mono text-teal">04</span>Data mode
        </p>
        <Segmented
          label="Режим данных"
          value={s.labData}
          accent={real ? "teal" : "coral"}
          onChange={(v) => setState({ labData: v, rho: v === "real" ? snap(s.rho) : s.rho })}
          options={[
            { value: "sim", label: "Illustrative sim." },
            { value: "real", label: "Real experiment" },
          ]}
          className="w-full [&>button]:flex-1"
        />
      </div>

      <Param dense={dense} n="01" name="Cardinality · K">
        <Segmented label="Кардинальность шума K" value={s.K} onChange={(v) => setState({ K: v })} options={CARDINALITIES.map((k) => ({ value: k as number, label: String(k) }))} />
      </Param>

      <Param dense={dense} n="02" name={<>Correlation · <span className="normal-case">ρ</span></>} hint={real ? "В основном протоколе только три уровня: 0 · 0,5 · 0,9." : "В симуляторе ρ меняется плавно; точки основного протокола — 0, 0,5, 0,9."}>
        <div className="flex items-baseline justify-between">
          <span className="mono text-2xl">{fmtRu(real ? RHOS[rhoIdx] : s.rho)}</span>
          {!real && (
            <span className="flex gap-1">
              {RHOS.map((r) => (
                <button key={r} type="button" onClick={() => setState({ rho: r })} className={cn("mono border px-2 py-1 text-[12px]", s.rho === r ? "border-teal text-teal" : "hair text-mute hover:text-fg")} aria-label={`Установить ρ = ${fmtRu(r)}`}>
                  {fmtRu(r, r === 0 ? 0 : 1)}
                </button>
              ))}
            </span>
          )}
        </div>
        {real ? (
          <>
            <input type="range" className="rng" min={0} max={2} step={1} value={rhoIdx} onChange={(e) => setState({ rho: RHOS[Number(e.target.value)] })} aria-label="Корреляция ρ" aria-valuetext={`ρ = ${fmtRu(RHOS[rhoIdx])}`} />
            <div className="mono flex justify-between text-[11.5px] text-mute">
              <span>0</span>
              <span>0,5</span>
              <span>0,9</span>
            </div>
          </>
        ) : (
          <input type="range" className="rng coral" min={0} max={0.95} step={0.05} value={s.rho} onChange={(e) => setState({ rho: Number(e.target.value) })} aria-label="Корреляция ρ" aria-valuetext={`ρ = ${fmtRu(s.rho)}`} />
        )}
      </Param>

      <Param dense={dense} n="03" name="Importance method">
        <Segmented
          label="Метод оценки важности"
          value={s.method}
          onChange={(v: Method) => setState({ method: v })}
          options={[
            { value: "MDI", label: "MDI" },
            { value: "PI", label: "Permutation", hint: "Permutation Importance" },
            { value: "MDI_OOB", label: "MDI-OOB" },
          ]}
        />
        {s.method === "PI" && (
          <div className="mt-3">
            <p className="mb-1.5 text-[12.5px] text-mute">Перестановка</p>
            <Segmented
              label="Режим перестановки"
              size="sm"
              accent="violet"
              value={s.piMode}
              onChange={(v) => setState({ piMode: v })}
              options={[
                { value: "individual", label: "индивидуальная" },
                { value: "joint", label: "совместная (hr/thalach + копия)" },
              ]}
            />
          </div>
        )}
      </Param>

      {real && (
        <Param dense={dense} n="05a" name="Target">
          <Segmented label="Постановка" value={s.target} onChange={(v) => setState({ target: v })} options={[{ value: "diagnosis", label: "diagnosis" }, { value: "simulated", label: "simulated" }]} />
        </Param>
      )}

      <Param dense={dense} n="05" name={real ? "Repeat · 1–30" : "Repeat · seed 1–30"} hint={real ? "Один из 30 стратифицированных повторов основного эксперимента." : "Номер синтетической выборки: у разных seed — разные «пациенты»."}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setState({ repeat: s.repeat > 1 ? s.repeat - 1 : 30 })} className="mono border hair px-2.5 py-1 hover:border-fg" aria-label="Предыдущий повтор">
            ‹
          </button>
          <input type="range" className="rng" min={1} max={30} step={1} value={s.repeat} onChange={(e) => setState({ repeat: Number(e.target.value) })} aria-label="Номер повтора" aria-valuetext={`повтор ${s.repeat} из 30`} />
          <button type="button" onClick={() => setState({ repeat: s.repeat < 30 ? s.repeat + 1 : 1 })} className="mono border hair px-2.5 py-1 hover:border-fg" aria-label="Следующий повтор">
            ›
          </button>
          <span className="mono w-9 text-right text-lg">{s.repeat}</span>
        </div>
      </Param>
    </div>
  );
}
