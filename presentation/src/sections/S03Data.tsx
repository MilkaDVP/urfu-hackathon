import { useMemo, useState } from "react";
import { BigStat, Disclosure, Reveal, SectionFrame, Term, fmtRu } from "../components/ui";
import { FEATURES, FEATURE_INFO, diagnosisCounts, missingCounts, patients, thalachByGroup, thalachStats } from "../data/real/cleveland";
import { CLEVELAND_PROTOCOL as P, TERM_GLOSSARY, UCI_LINK } from "../data/real/facts";
import { cn } from "../utils/cn";

export function ThalachHist() {
  const lo = 70;
  const hi = 210;
  const step = 10;
  const bins = Array.from({ length: (hi - lo) / step }, (_, i) => lo + i * step);
  const count = (arr: number[], b: number) => arr.filter((v) => v >= b && v < b + step).length;
  const a = bins.map((b) => count(thalachByGroup.none, b));
  const d = bins.map((b) => count(thalachByGroup.disease, b));
  const max = Math.max(...a, ...d);
  const W = 520;
  const H = 210;
  const pad = { l: 34, r: 8, t: 10, b: 36 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (v: number) => pad.l + ((v - lo) / (hi - lo)) * iw;
  const y = (c: number) => pad.t + ih - (c / max) * ih;
  const path = (arr: number[]) => arr.map((c, i) => `${i === 0 ? "M" : "L"}${x(bins[i])},${y(c)} L${x(bins[i] + step)},${y(c)}`).join(" ");
  const mean = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const mA = mean(thalachByGroup.none);
  const mD = mean(thalachByGroup.disease);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Распределение thalach: без заболевания среднее ${mA.toFixed(1)}, с заболеванием ${mD.toFixed(1)} уд/мин`} className="block h-auto w-full">
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={pad.l + iw} y1={pad.t + ih * (1 - t)} y2={pad.t + ih * (1 - t)} stroke="#34434E" opacity="0.6" />
            <text x={pad.l - 6} y={pad.t + ih * (1 - t) + 4} textAnchor="end" fill="#9BAAB5" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              {Math.round(max * t)}
            </text>
          </g>
        ))}
        {[80, 120, 160, 200].map((v) => (
          <text key={v} x={x(v)} y={H - 18} textAnchor="middle" fill="#9BAAB5" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            {v}
          </text>
        ))}
        <text x={pad.l + iw / 2} y={H - 3} textAnchor="middle" fill="#F1F3F4" fontSize="12" fontFamily="IBM Plex Mono, monospace">
          thalach, уд/мин
        </text>
        <path d={path(a)} fill="none" stroke="#55D6C2" strokeWidth="2.2" />
        <path d={path(d)} fill="none" stroke="#A99BEF" strokeWidth="2.2" strokeDasharray="6 4" />
        <line x1={x(mA)} x2={x(mA)} y1={pad.t} y2={pad.t + ih} stroke="#55D6C2" strokeWidth="1" opacity="0.7" />
        <line x1={x(mD)} x2={x(mD)} y1={pad.t} y2={pad.t + ih} stroke="#A99BEF" strokeWidth="1" strokeDasharray="3 3" opacity="0.9" />
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[13.5px]">
        <span className="flex items-center gap-2">
          <svg width="26" height="8" aria-hidden>
            <line x1="0" x2="26" y1="4" y2="4" stroke="#55D6C2" strokeWidth="2.2" />
          </svg>
          без заболевания · n = {diagnosisCounts.none} · среднее <span className="mono">{fmtRu(mA, 1)}</span>
        </span>
        <span className="flex items-center gap-2">
          <svg width="26" height="8" aria-hidden>
            <line x1="0" x2="26" y1="4" y2="4" stroke="#A99BEF" strokeWidth="2.2" strokeDasharray="6 4" />
          </svg>
          с заболеванием · n = {diagnosisCounts.disease} · среднее <span className="mono">{fmtRu(mD, 1)}</span>
        </span>
      </figcaption>
    </figure>
  );
}

export function PatientRecord({ dense = false }: { dense?: boolean }) {
  const [i, setI] = useState(0);
  const p = patients[i];
  const diag = p.num === 0 ? "без заболевания" : "заболевание";
  const roleTag = (cls: string, t: string) => <span className={cn("mono inline-block border px-1.5 text-center uppercase tracking-wider", dense ? "min-w-[4.4rem] py-0 text-[9.5px] leading-4" : "min-w-[5.2rem] py-0.5 text-[11px]", cls)}>{t}</span>;
  return (
    <div className="border hair bg-graph">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hair px-4 py-3">
        <p className="label text-fg">Пример записи · {String(i + 1).padStart(3, "0")} / {patients.length}</p>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setI((v) => (v - 1 + patients.length) % patients.length)} aria-label="Предыдущая запись" className="mono border hair px-3 py-1 text-sm hover:border-fg">
            ←
          </button>
          <button type="button" onClick={() => setI((v) => (v + 1) % patients.length)} aria-label="Следующая запись" className="mono border hair px-3 py-1 text-sm hover:border-fg">
            →
          </button>
          <button type="button" onClick={() => setI(0)} className="mono border hair px-2.5 py-1 text-[12.5px] text-mute hover:border-fg">
            запись 1
          </button>
        </div>
      </div>
      <table className="w-full text-left text-[14.5px]">
        <caption className="sr-only">Поля записи пациента: исходные, искусственные и целевое</caption>
        <thead>
          <tr className="label border-b hair">
            <th scope="col" className={cn("px-4 font-normal", dense ? "py-1" : "py-2")}>
              Поле
            </th>
            <th scope="col" className={cn("px-2 font-normal", dense ? "hidden 2xl:table-cell py-1" : "hidden sm:table-cell py-2")}>
              Описание
            </th>
            <th scope="col" className={cn("px-2 text-right font-normal", dense ? "py-1" : "py-2")}>
              Значение
            </th>
            <th scope="col" className={cn("pr-4 text-right font-normal", dense ? "py-1" : "py-2")}>
              Роль
            </th>
          </tr>
        </thead>
        <tbody>
          {FEATURES.map((f) => {
            const v = p[f];
            const isTh = f === "thalach";
            return (
              <tr key={f} className={cn("border-b border-line/50", isTh && "bg-teal/[0.08]")}>
                <td className={cn("mono px-4 text-fg", dense ? "py-0.5 text-[12.5px]" : "py-1.5")}>{f}</td>
                <td className={cn("px-2 text-mute", dense ? "hidden 2xl:table-cell py-0.5 text-[12px]" : "hidden sm:table-cell py-1.5")}>{FEATURE_INFO[f].ru}</td>
                <td className={cn("mono px-2 text-right", dense ? "py-0.5 text-[12.5px]" : "py-1.5")}>
                  {v === null ? <span className="text-mute">нет данных</span> : v}
                  {v !== null && FEATURE_INFO[f].unit ? <span className="ml-1 text-xs text-mute">{FEATURE_INFO[f].unit}</span> : null}
                </td>
                <td className={cn("pr-4 text-right", dense ? "py-0.5" : "py-1.5")}>{isTh ? roleTag("border-teal text-teal", "reference") : roleTag("border-teal/50 text-teal/90", "original")}</td>
              </tr>
            );
          })}
          {["noise_K", "thalach_copy"].map((f) => (
            <tr key={f} className="border-b border-line/50 hatch">
              <td className={cn("mono px-4 text-coral", dense ? "py-0.5 text-[12.5px]" : "py-1.5")}>{f}</td>
              <td className={cn("px-2 text-mute", dense ? "hidden 2xl:table-cell py-0.5 text-[12px]" : "hidden sm:table-cell py-1.5")}>{f === "noise_K" ? "случайный шум, K = 2 / 8 / 64" : "копия thalach, ρ = 0 / 0,5 / 0,9"}</td>
              <td className={cn("mono px-2 text-right text-xs text-mute", dense ? "py-0.5" : "py-1.5")}>генерируется в эксперименте</td>
              <td className={cn("pr-4 text-right", dense ? "py-0.5" : "py-1.5")}>{roleTag("border-coral text-coral", "artificial")}</td>
            </tr>
          ))}
          <tr className="bg-surf">
            <td className={cn("mono px-4 text-violet", dense ? "py-1 text-[12.5px]" : "py-2")}>diagnosis</td>
            <td className={cn("px-2 text-mute", dense ? "hidden 2xl:table-cell py-1 text-[12px]" : "hidden sm:table-cell py-2")}>целевое поле (num: 0 → нет, &gt; 0 → есть)</td>
            <td className={cn("mono px-2 text-right", dense ? "py-1 text-[12.5px]" : "py-2")}>
              {diag} <span className="text-xs text-mute">(num = {p.num})</span>
            </td>
            <td className={cn("pr-4 text-right", dense ? "py-1" : "py-2")}>{roleTag("border-violet text-violet", "target")}</td>
          </tr>
        </tbody>
      </table>
      <p className={cn("border-t hair px-4 text-[12.5px] leading-snug text-mute", dense ? "py-1.5" : "py-3")}>
        Запись обезличена (в наборе UCI нет имён и идентификаторов) и используется только как демонстрация структуры датасета. Запись 1: возраст {patients[0].age} года, максимальная ЧСС {patients[0].thalach} уд/мин, без заболевания.
      </p>
    </div>
  );
}

export function S03Data() {
  const flow = useMemo(
    () => [
      { t: "UCI Cleveland data", s: `${P.patients} пациента · ${P.features} признаков`, c: "border-teal text-teal" },
      { t: "Random Forest", s: `${P.trees} деревьев`, c: "border-fg text-fg" },
      { t: "Feature Importance", s: "MDI · PI · MDI-OOB", c: "border-violet text-violet" },
      { t: "Ranking comparison", s: "ранг thalach между условиями", c: "border-coral text-coral" },
    ],
    [],
  );
  return (
    <SectionFrame id="s03" num="03" en="The Data" title="Мы проверяли гипотезу на медицинских данных.">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-5">
          <div className="prose-ru lead">
            <p>
              Для основного эксперимента мы использовали открытый набор <a className="text-teal underline underline-offset-4" href={UCI_LINK} target="_blank" rel="noopener noreferrer">UCI Heart Disease — Cleveland</a>.
            </p>
            <p>
              В нём представлены данные {P.patients} пациентов, {P.features} исходных клинических признаков и информация о наличии заболевания.
            </p>
            <p>
              Мы обучали Random Forest и изучали, как изменяется место максимальной частоты сердечных сокращений при нагрузке — <span className="mono text-teal">thalach</span> — в рейтинге важности.
            </p>
          </div>
          <div className="mt-8">
            <Disclosure title="Почему мы выбрали thalach?" tag="?">
              <p>
                Признак <span className="mono text-teal">thalach</span> используется как точка отсчёта для анализа изменения ранга: именно его искусственная копия создаётся в эксперименте B, и именно его место в рейтинге мы сравниваем между условиями.
              </p>
              <p className="mt-3 text-mute">
                Это методологический выбор, а не утверждение о том, что thalach — самый важный биомаркер. Других обоснований в материалах проекта не приведено, мы их не добавляем.
              </p>
            </Disclosure>
          </div>
        </Reveal>

        <Reveal className="lg:col-span-7" delay={100}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
            <BigStat value={P.patients} label="Patients" />
            <BigStat value={P.features} label="Original features" />
            <BigStat value={P.trees} label="Trees" />
            <BigStat value={P.repeats} label="Repeats" note="стратифицированные разбиения" />
            <BigStat value={P.conditions} label="Experimental conditions" accent="coral" note="3 × 3" />
            <BigStat value={P.methods} label="Importance methods" accent="violet" />
          </div>
        </Reveal>
      </div>

      <div className="mt-16 grid gap-8 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-7">
          <PatientRecord />
        </Reveal>
        <Reveal className="lg:col-span-5" delay={100}>
          <p className="label mb-3">Реальные данные файла · thalach</p>
          <ThalachHist />
          <p className="mt-4 text-[14px] leading-snug text-mute">
            Распределение посчитано из загруженного файла ({thalachStats.min}–{thalachStats.max} уд/мин, среднее {fmtRu(thalachStats.mean, 1)}). Диагноз бинаризован как в стандартной практике для Cleveland: num &gt; 0 — заболевание. Пропуски в файле:{" "}
            {missingCounts.map((m) => `${m.f} — ${m.n}`).join(", ")}.
          </p>
          <p className="mt-3 text-[13px] text-mute">
            <Term def={TERM_GLOSSARY.oobTerm}>Out-of-bag</Term>, <Term def={TERM_GLOSSARY.cardinality}>кардинальность</Term> и другие термины раскрываются по нажатию.
          </p>
        </Reveal>
      </div>

      <Reveal>
        <ol className="mt-16 grid gap-px border hair bg-line sm:grid-cols-2 lg:grid-cols-4" aria-label="Схема эксперимента">
          {flow.map((f, i) => (
            <li key={f.t} className="relative bg-ink p-5">
              <p className="mono mb-3 text-xs text-mute">0{i + 1}</p>
              <p className={cn("font-display border-l-2 pl-3 text-lg font-bold uppercase leading-tight tracking-tight", f.c)}>{f.t}</p>
              <p className="mt-2 pl-3.5 text-[14px] text-mute">{f.s}</p>
              {i < flow.length - 1 && (
                <span className="mono absolute -bottom-3 left-6 z-10 bg-ink px-1 text-teal sm:hidden" aria-hidden>
                  ↓
                </span>
              )}
              {i < flow.length - 1 && (
                <span className="mono absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 bg-ink py-1 text-teal lg:block" aria-hidden>
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
      </Reveal>
    </SectionFrame>
  );
}
