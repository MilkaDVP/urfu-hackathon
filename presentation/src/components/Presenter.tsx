import { useEffect, useRef, useState } from "react";
import { SECTIONS } from "../content/sections";
import { SLIDES, TOTAL_MINUTES } from "../content/slides";
import { goToSlide, listenRemote, replaySlide, sendGoto, sendHello, sendReplay } from "../store/nav";
import { firstSlideOfSection } from "../content/slides";
import { getState, setState, useUi } from "../store/store";
import { cn } from "../utils/cn";

/** Открывает отдельное окно докладчика. Если браузер заблокировал popup — панель поверх сцены. */
export function openPresenterWindow() {
  const url = `${window.location.pathname}${window.location.search}#notes`;
  const w = window.open(url, "ttr-notes", "width=580,height=860,noopener=no");
  if (!w) setState({ notesOverlay: true });
}

function mmss(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Заметки докладчика: текущий слайд, мысль, подсказка, тайминги, повтор анимации. В презентации не видны. */
export function NotesPanel({ slide, onGoto, onReplay, onClose, standalone }: { slide: number; onGoto: (i: number) => void; onReplay: () => void; onClose?: () => void; standalone?: boolean }) {
  const cur = SLIDES[slide];
  const next = SLIDES[slide + 1];
  const section = SECTIONS[cur.section];
  const [running, setRunning] = useState(false);
  const [sec, setSec] = useState(0);
  const plan = SLIDES.slice(0, slide + 1).reduce((a, s) => a + s.minutes, 0) * 60;

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const delta = sec - plan;
  const siblings = SLIDES.map((s, i) => ({ s, i })).filter((x) => x.s.section === cur.section);

  return (
    <div className={cn("bg-graph text-fg", standalone ? "min-h-screen p-5 sm:p-7" : "p-5")}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="label text-coral">Presenter notes · только для докладчика</p>
        {onClose && (
          <button type="button" onClick={onClose} className="mono border hair px-2.5 py-1 text-[12px] hover:border-fg">
            Скрыть
          </button>
        )}
      </div>

      <p className="label">
        Раздел {section.num} · {section.ru}
      </p>
      <h1 className="font-display mt-1 text-[1.45rem] font-extrabold uppercase leading-tight tracking-tight">
        <span className="mono text-teal">{cur.code}</span> {cur.title}
      </h1>

      <div className="mt-4 border-t hair pt-3">
        <p className="label mb-1">Главная мысль</p>
        <p className="text-[16px] leading-snug">{cur.thesis}</p>
      </div>
      <div className="mt-4 border-t hair pt-3">
        <p className="label mb-1">Что сказать</p>
        <p className="text-[15px] leading-relaxed text-[#d6dde2]">{cur.say}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t hair pt-3">
        <div>
          <p className="label mb-1">Время слайда</p>
          <p className="mono text-lg">≈ {cur.minutes.toLocaleString("ru-RU")} мин</p>
          <p className="mt-0.5 text-xs text-mute">Вся презентация ≈ {TOTAL_MINUTES.toLocaleString("ru-RU")} мин (оценка)</p>
        </div>
        <div>
          <p className="label mb-1">Таймер</p>
          <p className="mono text-lg">{mmss(sec)}</p>
          <p className={cn("mt-0.5 text-xs", delta > 30 ? "text-coral" : "text-mute")}>
            план к этому слайду {mmss(plan)} · {delta > 0 ? "+" : "−"}
            {mmss(Math.abs(delta))}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => setRunning((r) => !r)} className="mono border border-teal px-3 py-1.5 text-[12.5px] text-teal hover:bg-teal/10">
          {running ? "Пауза" : "Старт"}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSec(0);
          }}
          className="mono border hair px-3 py-1.5 text-[12.5px] hover:border-fg"
        >
          Сброс
        </button>
        {cur.auto && (
          <button type="button" onClick={onReplay} className="mono border border-violet px-3 py-1.5 text-[12.5px] text-violet hover:bg-violet/10">
            ↻ Повторить анимацию
          </button>
        )}
      </div>

      <div className="mt-4 border-t hair pt-3">
        <p className="label mb-1">Следующий слайд</p>
        {next ? (
          <p className="text-[15px]">
            <span className="mono text-mute">{next.code}</span> {next.title}
          </p>
        ) : (
          <p className="text-[15px] text-mute">Это финал — вопросы жюри.</p>
        )}
      </div>

      <div className="mt-4 border-t hair pt-3">
        <p className="label mb-2">Слайды раздела {section.num}</p>
        <div className="flex flex-wrap gap-1.5">
          {siblings.map(({ s, i }) => (
            <button key={s.id} type="button" onClick={() => onGoto(i)} className={cn("mono border px-2 py-1 text-[12px]", i === slide ? "border-teal text-teal" : "hair text-mute hover:border-fg")}>
              {s.code}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <button type="button" onClick={() => onGoto(slide - 1)} disabled={slide === 0} className="mono border hair px-4 py-2 text-sm hover:border-fg disabled:opacity-30">
          ← Назад
        </button>
        <button type="button" onClick={() => onGoto(slide + 1)} disabled={!next} className="mono bg-teal px-4 py-2 text-sm font-medium text-ink hover:bg-[#7ae6d5] disabled:opacity-30">
          Вперёд →
        </button>
        <div className="ml-auto flex flex-wrap justify-end gap-1">
          {SECTIONS.map((s, i) => (
            <button key={s.id} type="button" onClick={() => onGoto(firstSlideOfSection(i))} aria-label={`Раздел ${s.num}: ${s.ru}`} className={cn("mono h-8 w-8 border text-[12px]", cur.section === i ? "border-teal text-teal" : "hair text-mute hover:border-fg")}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Отдельное окно докладчика (#notes): синхронизация с основным окном через BroadcastChannel. */
export function PresenterWindow() {
  const [slide, setSlide] = useState(0);
  const [linked, setLinked] = useState(false);
  const t = useRef<number | null>(null);

  useEffect(() => {
    document.title = "Заметки докладчика — TRUST THE RANK?";
    const off = listenRemote(
      (i) => setSlide(Math.max(0, Math.min(SLIDES.length - 1, i))),
      (i) => {
        setSlide(Math.max(0, Math.min(SLIDES.length - 1, i)));
        setLinked(true);
      },
      () => undefined,
    );
    sendHello();
    t.current = window.setTimeout(() => sendHello(), 800);
    return () => {
      off();
      if (t.current) window.clearTimeout(t.current);
    };
  }, []);

  const go = (i: number) => {
    const j = Math.max(0, Math.min(SLIDES.length - 1, i));
    setSlide(j);
    sendGoto(j);
  };

  return (
    <div>
      {!linked && (
        <p role="status" className="mono bg-coral/15 px-5 py-2 text-[12.5px] text-coral">
          Основное окно не найдено. Откройте сайт в другой вкладке того же браузера и запустите презентацию.
        </p>
      )}
      <NotesPanel slide={slide} onGoto={go} onReplay={() => sendReplay()} standalone />
    </div>
  );
}

export function NotesOverlay() {
  const open = useUi((s) => s.notesOverlay);
  const slide = useUi((s) => (s.mode === "present" ? s.slide : firstSlideOfSection(s.active)));
  if (!open) return null;
  return (
    <div className="fixed bottom-14 left-3 z-[75] max-h-[80vh] w-[min(26rem,94vw)] overflow-y-auto border border-coral shadow-2xl">
      <NotesPanel slide={slide} onGoto={(i) => goToSlide(i)} onReplay={() => replaySlide()} onClose={() => setState({ notesOverlay: false })} />
    </div>
  );
}

/** Режим репетиции: презентация + заметки + повтор анимаций — отдельное окно не требуется. */
export function startRehearsal() {
  const s = getState();
  setState({ mode: "present", slide: s.mode === "present" ? s.slide : firstSlideOfSection(s.active), dir: 1, menuOpen: false, notesOverlay: true });
}
