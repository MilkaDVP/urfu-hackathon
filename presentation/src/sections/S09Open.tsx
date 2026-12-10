export function OpenTiles() {
  const L = useLinks();
  const [hint, setHint] = useState(false);
  const codeRef = useRef<HTMLDivElement>(null);
  const viewCode = () => {
    if (L.code) {
      window.open(L.code, "_blank", "noopener,noreferrer");
      return;
    }
    setHint(true);
    codeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => codeRef.current?.querySelector<HTMLInputElement>("input")?.focus(), 450);
  };
  return (
    <div>
      <ul className="border-t hair">
            {TILES.map((t, i) => (
              <li key={t.k} ref={t.k === "CODE" ? (codeRef as never) : undefined} className="grid gap-x-6 gap-y-2 border-b hair py-4 sm:grid-cols-[11rem_1fr]">
                <p className="mono flex items-baseline gap-3 text-[13px]">
                  <span className="text-mute">0{i + 1}</span>
                  <span className="font-medium tracking-wider text-fg">{t.k}</span>
                </p>
                <div>
                  <p className="text-[15.5px] leading-snug text-[#d6dde2]">{t.d}</p>
                  <div className="mt-2">
                    {t.k === "DATA" ? (
                      <a href={UCI_LINK} target="_blank" rel="noopener noreferrer" className="mono break-all text-[13px] text-teal underline underline-offset-4">
                        {UCI_LINK}
                      </a>
                    ) : t.link ? (
                      <LinkSlot k={t.link} />
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {hint && !L.code && (
            <p role="status" className="anim-fade-in mt-3 border-l-2 border-coral bg-coral/10 p-3 text-[14px] leading-snug">
              Ссылка на репозиторий не передана вместе с материалами, поэтому мы её не придумываем. Вставьте адрес в поле CODE — кнопка заработает.
            </p>
          )}
        
      <div className="mt-4">
        <Btn variant="ghost" onClick={viewCode}>Посмотреть исходный код</Btn>
      </div>
    </div>
  );
}

import { useRef, useState, useSyncExternalStore } from "react";
import { Btn, Reveal, SectionFrame } from "../components/ui";
import { UCI_LINK } from "../data/real/facts";
import { TEAM } from "../content/sections";
import { goTo, openLab } from "../store/nav";
import { cn } from "../utils/cn";

// Ссылки на репозиторий и материалы НЕ были переданы вместе с заданием — мы их не выдумываем.
// Докладчик может вставить свои ссылки: они сохраняются только в этом браузере.
type LinkKey = "code" | "notebooks" | "results" | "repro";
const LS = "ttr-links-v1";
let links: Partial<Record<LinkKey, string>> = {};
try {
  links = JSON.parse(localStorage.getItem(LS) ?? "{}");
} catch {
  links = {};
}
const subs = new Set<() => void>();
const getLinks = () => links;
function setLink(k: LinkKey, v: string) {
  links = { ...links, [k]: v || undefined };
  try {
    localStorage.setItem(LS, JSON.stringify(links));
  } catch {
    /* ignore */
  }
  subs.forEach((s) => s());
}
const useLinks = () =>
  useSyncExternalStore(
    (l) => (subs.add(l), () => subs.delete(l)),
    getLinks,
    getLinks,
  );

function validUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function LinkSlot({ k }: { k: LinkKey }) {
  const L = useLinks();
  const [val, setVal] = useState(L[k] ?? "");
  const [err, setErr] = useState("");
  const id = `link-${k}`;
  const url = L[k];
  return (
    <div>
      {url ? (
        <div className="flex flex-wrap items-center gap-2">
          <a href={url} target="_blank" rel="noopener noreferrer" className="mono break-all text-[13px] text-teal underline underline-offset-4">
            {url}
          </a>
          <button type="button" onClick={() => (setLink(k, ""), setVal(""))} className="mono border hair px-2 py-0.5 text-[11.5px] text-mute hover:border-fg">
            изменить
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!validUrl(val)) return setErr("Введите полный адрес, начинающийся с https://");
            setErr("");
            setLink(k, val);
          }}
          className="flex flex-wrap gap-2"
        >
          <label htmlFor={id} className="sr-only-x">
            Ссылка: {k}
          </label>
          <input id={id} data-link={k} value={val} onChange={(e) => setVal(e.target.value)} placeholder="https://…" className="mono min-w-0 flex-1 border hair bg-ink px-2.5 py-1.5 text-[13px] placeholder:text-mute/70" />
          <button type="submit" className="mono border border-teal px-3 py-1.5 text-[12.5px] text-teal hover:bg-teal/10">
            Добавить
          </button>
          {err && (
            <p role="alert" className="w-full text-[12.5px] text-coral">
              {err}
            </p>
          )}
        </form>
      )}
    </div>
  );
}

const TILES: { k: string; link?: LinkKey; t: string; d: string }[] = [
  { k: "CODE", link: "code", t: "Исходный код", d: "Код симулятора и интерфейса этого сайта — в проекте. Ссылка на репозиторий исследования в материалах не передана." },
  { k: "DATA", t: "Данные", d: "UCI Heart Disease — Cleveland (открытый набор, 303 записи): копия значений входит в этот проект. Центры дополнительного эксперимента — на странице набора." },
  { k: "NOTEBOOKS", link: "notebooks", t: "Ноутбуки", d: "Ноутбуки основного и дополнительного экспериментов. Ссылка не передана." },
  { k: "RESULTS", link: "results", t: "Результаты", d: "Сохранённые таблицы результатов (CSV). Их можно загрузить в лабораторию, режим Real." },
  { k: "REPRODUCIBILITY", link: "repro", t: "Воспроизводимость", d: "Описание экспериментального протокола: факторы, повторы, критерий устойчивости. Ссылка не передана." },
];

const LIMITS = [
  "Небольшой размер основного Cleveland-набора: 303 пациента.",
  "Особенности выбранной модели: результаты получены для Random Forest.",
  "Зависимость результатов от постановки эксперимента и уровней факторов.",
  "Ограниченность обобщения на другие модели и датасеты.",
  "Отсутствие оснований трактовать Feature Importance как причинный эффект.",
];

export function S09Open() {
  const L = useLinks();
  const codeRef = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState(false);

  const viewCode = () => {
    if (L.code) {
      window.open(L.code, "_blank", "noopener,noreferrer");
      return;
    }
    setHint(true);
    codeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => codeRef.current?.querySelector<HTMLInputElement>("input")?.focus(), 450);
  };

  return (
    <SectionFrame id="s09" num="09" en="Open Science" title="Результат должен быть воспроизводимым.">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-5">
          <div className="prose-ru lead">
            <p>Мы стремились не только получить результаты, но и сохранить возможность проверить каждый этап исследования.</p>
            <p>В проект входят исходный код, ноутбуки, сохранённые таблицы результатов и описание экспериментального протокола.</p>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-7" delay={100}>
          <ul className="border-t hair">
            {TILES.map((t, i) => (
              <li key={t.k} ref={t.k === "CODE" ? (codeRef as never) : undefined} className="grid gap-x-6 gap-y-2 border-b hair py-4 sm:grid-cols-[11rem_1fr]">
                <p className="mono flex items-baseline gap-3 text-[13px]">
                  <span className="text-mute">0{i + 1}</span>
                  <span className="font-medium tracking-wider text-fg">{t.k}</span>
                </p>
                <div>
                  <p className="text-[15.5px] leading-snug text-[#d6dde2]">{t.d}</p>
                  <div className="mt-2">
                    {t.k === "DATA" ? (
                      <a href={UCI_LINK} target="_blank" rel="noopener noreferrer" className="mono break-all text-[13px] text-teal underline underline-offset-4">
                        {UCI_LINK}
                      </a>
                    ) : t.link ? (
                      <LinkSlot k={t.link} />
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {hint && !L.code && (
            <p role="status" className="anim-fade-in mt-3 border-l-2 border-coral bg-coral/10 p-3 text-[14px] leading-snug">
              Ссылка на репозиторий не передана вместе с материалами, поэтому мы её не придумываем. Вставьте адрес в поле CODE — кнопка заработает.
            </p>
          )}
        </Reveal>
      </div>

      <Reveal>
        <div className="mt-16">
          <LimitsList />
        </div>
      </Reveal>

      {/* финал */}
      <Reveal>
        <div className="mt-24 border-t-2 border-fg pt-12 md:pt-16">
          <h3 className="font-display text-[clamp(2.2rem,1rem+6vw,6.5rem)] font-extrabold uppercase leading-[0.96] tracking-[-0.03em]">
            Don't trust the rank. <span className={cn("text-teal")}>Test it.</span>
          </h3>
          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="lead">Не принимайте рейтинг важности на веру. Проверяйте, насколько он устойчив к структуре данных и выбранному методу оценки.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Btn onClick={() => openLab({ labData: "sim" })}>Вернуться в лабораторию</Btn>
                <Btn variant="ghost" onClick={viewCode}>
                  Посмотреть исходный код
                </Btn>
                <Btn variant="ghost" onClick={() => goTo(0)}>
                  ↑ В начало
                </Btn>
              </div>
            </div>
            <div className="lg:col-span-6">
              <p className="font-display border-l-2 border-coral pl-5 text-[clamp(1.05rem,0.95rem+0.5vw,1.3rem)] leading-snug text-[#d6dde2]">
                Вы только что изменили один искусственный признак. Медицинские данные остались прежними. Но объяснение модели изменилось. Теперь вопрос не в том, насколько красивый рейтинг нам показала модель. Вопрос в том, можем ли мы ему доверять.
              </p>
            </div>
          </div>
          <div className="mt-14 grid gap-3 border-t hair pt-5 sm:grid-cols-3">
            <p className="mono text-sm font-medium tracking-wide">{TEAM.name}</p>
            <p className="mono text-sm text-mute">{TEAM.org}</p>
            <p className="mono text-sm text-mute sm:text-right">{TEAM.tag}</p>
          </div>
        </div>
      </Reveal>
    </SectionFrame>
  );
}

export function LimitsList() {
  return (
    <div className="border-t hair pt-10">
      <p className="label mb-4 text-coral">Ограничения</p>
      <ol className="grid gap-px border hair bg-line md:grid-cols-2 lg:grid-cols-5">
        {LIMITS.map((l, i) => (
          <li key={l} className="bg-ink p-4">
            <span className="mono text-sm text-mute">L{i + 1}</span>
            <p className="mt-2 text-[15px] leading-snug">{l}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
