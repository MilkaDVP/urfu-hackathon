import { useState } from "react";
import { Reveal, SectionFrame } from "../components/ui";
import { cn } from "../utils/cn";

type Ans = "done" | "todo" | null;

const STAGES = [
  {
    t: "Кардинальность признаков",
    q: "Вы проверили, сколько различных значений у каждого признака, и добавили шумовой контрольный признак?",
    what: "Сколько уникальных значений у каждого признака и находятся ли признаки с очень большим числом значений в верхней части рейтинга.",
    why: "У признака с большим числом значений больше возможных порогов разбиения, и дереву проще подогнаться под случайность.",
    risk: "MDI может завысить оценку признака, даже если он является независимым шумом.",
    next: "Не полагаться исключительно на MDI. Сравнивать результат с альтернативными оценками и шумовыми контрольными признаками.",
  },
  {
    t: "Корреляции признаков",
    q: "Вы проверили, есть ли в данных пары или группы признаков с похожей информацией?",
    what: "Какие признаки коррелируют или дублируют друг друга по смыслу.",
    why: "Когда два признака содержат похожую информацию, модель может использовать любой из них.",
    risk: "Вклад каждого из двух признаков в индивидуальной оценке выглядит меньше, чем вклад пары.",
    next: "Выделить группы связанных признаков и оценивать их вклад вместе, а не только поодиночке.",
  },
  {
    t: "Несколько методов оценки",
    q: "Вы сравнили рейтинг по нескольким методам (например, MDI, PI, MDI-OOB)?",
    what: "Как меняется рейтинг одних и тех же признаков в разных методах на одной модели и одних разбиениях.",
    why: "Методы отвечают на разные вопросы и по-разному реагируют на структуру признаков.",
    risk: "Вывод оказывается свойством метода, а не данных, и расхождения остаются незамеченными.",
    next: "Выделять выводы, совпадающие в разных методах, и отдельно объяснять расхождения, а не усреднять их.",
  },
  {
    t: "Устойчивость рангов",
    q: "Вы проверили, как меняются ранги на повторных разбиениях?",
    what: "Распределение ранга каждого признака по повторным разбиениям.",
    why: "Ранг на одном разбиении может оказаться случайным, особенно на небольших выборках.",
    risk: "Один случайный рейтинг принимается за устойчивую закономерность.",
    next: "Показывать распределение результатов по повторным разбиениям, а не только один рейтинг.",
  },
  {
    t: "Индивидуальная и совместная перестановка",
    q: "Для коррелированных признаков вы сравнили индивидуальную и совместную permutation importance?",
    what: "Разницу между перестановкой одного признака и перестановкой всей группы связанных признаков.",
    why: "При перестановке одного признака второй может сохранить часть информации.",
    risk: "Признак ошибочно считается незначимым, хотя группа в целом информативна.",
    next: "Не делать вывод о незначимости признака только по его индивидуальной permutation importance. Проверять вклад группы.",
  },
];

export function AuditTool({ dense = false }: { dense?: boolean }) {
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Ans[]>(Array(5).fill(null));
  const st = STAGES[i];
  const done = ans.filter((a) => a === "done").length;
  const todo = ans.map((a, k) => (a === "todo" ? k : -1)).filter((k) => k >= 0);
  const set = (a: Ans) => setAns((v) => v.map((x, k) => (k === i ? a : x)));
  return (
    <>
<div className="grid border hair lg:grid-cols-[18rem_1fr]">
          <ol className="border-b hair lg:border-b-0 lg:border-r" aria-label="Этапы аудита">
            {STAGES.map((s, k) => (
              <li key={s.t}>
                <button
                  type="button"
                  onClick={() => setI(k)}
                  aria-current={i === k ? "step" : undefined}
                  className={cn("flex w-full items-start gap-3 border-b border-line/60 text-left last:border-b-0 transition-colors", dense ? "px-3 py-1" : "px-4 py-3.5", i === k ? "bg-surf" : "hover:bg-graph")}
                >
                  <span className={cn("mono mt-0.5 grid h-6 w-6 shrink-0 place-items-center border text-xs", ans[k] === "done" ? "border-teal bg-teal text-ink" : ans[k] === "todo" ? "border-coral text-coral" : i === k ? "border-fg text-fg" : "hair text-mute")} aria-hidden>
                    {ans[k] === "done" ? "✓" : ans[k] === "todo" ? "!" : k + 1}
                  </span>
                  <span>
                    <span className="block text-[15px] font-medium leading-tight">{s.t}</span>
                    <span className="mono mt-1 block text-[11.5px] uppercase tracking-wider text-mute">{ans[k] === "done" ? "проверено" : ans[k] === "todo" ? "не проверено" : "этап " + (k + 1)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div key={i} className={cn("anim-fade-in", dense ? "p-4" : "p-5 sm:p-7")}>
            <p className="label mb-2">Этап {i + 1} из 5</p>
            <h3 className={cn("font-display font-bold uppercase leading-tight tracking-tight", dense ? "text-[1.25rem]" : "text-[clamp(1.4rem,1.1rem+1.2vw,2.1rem)]")}>{st.t}</h3>
            <dl className={cn("grid gap-x-8 sm:grid-cols-2", dense ? "mt-3 gap-y-2" : "mt-6 gap-y-5")}>
              {[
                ["Что проверяем?", st.what, "text-fg"],
                ["Почему это важно?", st.why, "text-fg"],
                ["Какой риск обнаруживаем?", st.risk, "text-coral"],
                ["Что делать дальше?", st.next, "text-teal"],
              ].map(([k, v, c]) => (
                <div key={k} className="border-t hair pt-3">
                  <dt className={cn("label mb-1", c)}>{k}</dt>
                  <dd className={cn("leading-snug text-[#d6dde2]", dense ? "text-[13.5px]" : "text-[15.5px]")}>{v}</dd>
                </div>
              ))}
            </dl>
            <div className={cn("border-t hair", dense ? "mt-4 pt-3" : "mt-7 pt-5")}>
              <p className="mb-3 text-[15.5px] font-medium">{st.q}</p>
              <div className={cn("flex flex-wrap gap-2", dense && "gap-1.5")} role="radiogroup" aria-label="Статус проверки">
                <button type="button" role="radio" aria-checked={ans[i] === "done"} onClick={() => set("done")} className={cn("mono border px-4 py-2.5 text-sm", ans[i] === "done" ? "border-teal bg-teal text-ink" : "hair hover:border-teal")}>
                  Да, проверено
                </button>
                <button type="button" role="radio" aria-checked={ans[i] === "todo"} onClick={() => set("todo")} className={cn("mono border px-4 py-2.5 text-sm", ans[i] === "todo" ? "border-coral bg-coral text-ink" : "hair hover:border-coral")}>
                  Нет / не уверен
                </button>
                <button type="button" onClick={() => setI((v) => Math.min(4, v + 1))} disabled={i === 4} className="mono ml-auto border hair px-4 py-2.5 text-sm hover:border-fg disabled:opacity-30">
                  Следующий этап →
                </button>
              </div>
            </div>
          </div>
        </div>
      <div className={cn("border hair bg-graph", dense ? "mt-2.5 px-3 py-2" : "mt-6 p-5 sm:p-6")} aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="label text-fg">Итог аудита</p>
            <p className="mono text-sm">
              проверено <span className="text-teal">{done}</span> из 5 · не проверено <span className="text-coral">{todo.length}</span> · без ответа {5 - done - todo.length}
            </p>
          </div>
          <div className="mt-3 flex gap-1.5" aria-hidden>
            {ans.map((a, k) => (
              <span key={k} className={cn("h-2 flex-1", a === "done" ? "bg-teal" : a === "todo" ? "bg-coral" : "bg-line")} />
            ))}
          </div>
          {todo.length > 0 ? (
            <ul className={cn("grid gap-4 md:grid-cols-2", dense ? "mt-3 gap-3" : "mt-5")}>
              {todo.map((k) => (
                <li key={k} className="anim-fade-in border-l-2 border-coral pl-3">
                  <p className="text-[15px] font-medium">{STAGES[k].t}</p>
                  <p className={cn("mt-1 leading-snug text-mute", dense ? "text-[12.5px]" : "text-[14px]")}>Риск: {STAGES[k].risk}</p>
                  <p className={cn("mt-1 leading-snug text-[#cfd8de]", dense ? "text-[12.5px]" : "text-[14px]")}>→ {STAGES[k].next}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[15px] leading-snug text-mute">{done === 5 ? "Все пять проверок отмечены как выполненные. Это не гарантирует правильность выводов, но снижает риск, что рейтинг — артефакт метода или структуры данных." : "Отметьте этапы, чтобы увидеть остающиеся риски и рекомендации."}</p>
          )}
        </div>
    </>
  );
}

export function S08Audit() {
  return (
    <SectionFrame id="s08" num="08" en="Practical Value" title="Что делать, прежде чем доверять рейтингу?">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-5">
          <div className="prose-ru lead">
            <p>Наш результат важен не только для сравнения статистических методов.</p>
            <p>Он показывает, почему интерпретация машинного обучения должна включать проверку устойчивости объяснений.</p>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-7" delay={100}>
          <p className="label mb-2 text-teal">Feature Importance Audit</p>
          <p className="text-[15px] leading-snug text-mute">Пять этапов проверки. Отметьте, что уже сделано в вашем проекте, — инструмент покажет, какие риски остались непроверенными.</p>
        </Reveal>
      </div>

      <Reveal>
        <div className="mt-12">
          <AuditTool />
        </div>
      </Reveal>

      <Reveal>
        <div className="mt-14 grid gap-px border hair bg-line md:grid-cols-3">
          {[
            ["При высокой кардинальности", "Не полагаться исключительно на MDI. Сравнивать результат с альтернативными оценками и шумовыми контрольными признаками."],
            ["При сильной корреляции", "Не делать вывод о незначимости признака только по его индивидуальной permutation importance. Проверять вклад группы."],
            ["При нестабильных рангах", "Показывать распределение результатов по повторным разбиениям, а не только один рейтинг."],
          ].map(([t, d]) => (
            <div key={t} className="bg-ink p-5">
              <p className="label mb-2 text-teal">{t}</p>
              <p className="text-[16px] leading-snug">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-[80ch] text-[15px] leading-snug text-mute">
          Важность признаков не следует интерпретировать как причинность. Эти рекомендации — практика проверки устойчивости объяснений ML-моделей, а не универсальный медицинский протокол.
        </p>
      </Reveal>
    </SectionFrame>
  );
}
