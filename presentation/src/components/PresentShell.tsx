import { useEffect, useRef } from "react";
import { SECTIONS } from "../content/sections";
import { SLIDES } from "../content/slides";
import { SLIDE_COMPONENTS } from "../slides";
import { StageProvider } from "../slides/pres";
import { closeLabOverlay, goToSlide, postState, replaySlide } from "../store/nav";
import { getState, setState, useUi } from "../store/store";
import { cn } from "../utils/cn";
import { openPresenterWindow } from "./Presenter";

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable || (tag === "INPUT" && (el as HTMLInputElement).type !== "range" && (el as HTMLInputElement).type !== "checkbox");
}
const isControl = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA" || el.isContentEditable);
};

/** Презентация: фиксированный экран без прокрутки, один слайд = один законченный экран. */
export function PresentShell() {
  const slide = useUi((s) => s.slide);
  const hideNav = useUi((s) => s.hideNav);
  const animations = useUi((s) => s.animations);
  const backRef = useRef<HTMLButtonElement>(null);
  const cur = SLIDES[slide];
  const section = SECTIONS[cur.section];

  useEffect(() => {
    postState();
  }, [slide]);

  // при открытии лаборатории фокус — на кнопку возврата
  const labOverlay = useUi((s) => s.labOverlay);
  useEffect(() => {
    if (labOverlay) backRef.current?.focus();
  }, [labOverlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = getState();
      if (e.key === "Escape") {
        if (s.labOverlay) return closeLabOverlay();
        if (s.notesOverlay) return setState({ notesOverlay: false });
        if (s.menuOpen) return;
        setState({ mode: "explore", active: SLIDES[s.slide].section });
        window.setTimeout(() => document.getElementById(SECTIONS[SLIDES[s.slide].section].id)?.scrollIntoView(), 30);
        return;
      }
      if (s.menuOpen || s.notesOverlay) return;
      if (s.labOverlay) return; // в лаборатории стрелки принадлежат её элементам
      if (isTyping(e.target)) return;
      const k = e.key;
      const onCtrl = isControl(e.target);
      if (!onCtrl && (k === "ArrowRight" || k === "PageDown")) {
        e.preventDefault();
        goToSlide(s.slide + 1);
      } else if (!onCtrl && (k === "ArrowLeft" || k === "PageUp")) {
        e.preventDefault();
        goToSlide(s.slide - 1);
      } else if (!onCtrl && k === " " && (e.target as HTMLElement).tagName !== "BUTTON") {
        e.preventDefault();
        goToSlide(e.shiftKey ? s.slide - 1 : s.slide + 1);
      } else if (k === "Home") {
        e.preventDefault();
        goToSlide(0);
      } else if (k === "End") {
        e.preventDefault();
        goToSlide(SLIDES.length - 1);
      } else if (/^[1-9]$/.test(k)) {
        const i = Number(k) - 1;
        const first = SLIDES.findIndex((x) => x.section === i);
        if (first >= 0) goToSlide(first);
      } else if (k === "m" || k === "M" || k === "ь" || k === "Ь") {
        setState({ menuOpen: true });
      } else if (k === "n" || k === "N" || k === "т" || k === "Т") {
        openPresenterWindow();
      } else if (k === "f" || k === "F" || k === "а" || k === "А") {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else document.documentElement.requestFullscreen?.().catch(() => undefined);
      } else if (k === "r" || k === "R" || k === "к" || k === "К") {
        replaySlide();
      } else if (k === "h" || k === "H" || k === "р" || k === "Р") {
        setState({ hideNav: !s.hideNav });
      } else if (k === "a" || k === "A" || k === "ф" || k === "Ф") {
        setState({ animations: !s.animations });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const exit = () => {
    setState({ mode: "explore", active: cur.section, labOverlay: false });
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
    window.setTimeout(() => document.getElementById(section.id)?.scrollIntoView(), 30);
  };

  return (
    <StageProvider>
      <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-ink" role="region" aria-label="Режим презентации">
        <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b hair px-4 sm:px-6">
          <p className="mono flex min-w-0 items-center gap-3 text-[12.5px] text-mute">
            <span className="font-display shrink-0 font-extrabold tracking-tight text-fg">
              TRUST THE RANK<span className="text-coral">?</span>
            </span>
            <span className="hidden truncate sm:inline" aria-live="polite">
              <span className="text-teal">{cur.code}</span> · {cur.title}
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setState({ animations: !animations })}
              aria-pressed={animations}
              title="Автоматические сценарии слайдов (A)"
              className={cn("mono border px-2.5 py-1 text-[12px]", animations ? "border-teal/70 text-teal" : "hair text-mute")}
            >
              Анимации {animations ? "вкл" : "выкл"}
            </button>
            <button type="button" onClick={() => openPresenterWindow()} className="mono hidden border hair px-2.5 py-1 text-[12px] hover:border-fg sm:block" title="Окно докладчика (N)">
              Заметки
            </button>
            <button type="button" onClick={() => setState({ menuOpen: true })} className="mono border hair px-2.5 py-1 text-[12px] hover:border-fg" title="Меню (M)">
              Меню
            </button>
            <button
              type="button"
              onClick={() => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.().catch(() => undefined))}
              className="mono hidden border hair px-2.5 py-1 text-[12px] hover:border-fg sm:block"
              title="Полный экран (F)"
            >
              Экран
            </button>
            <button type="button" onClick={exit} className="mono border border-teal px-2.5 py-1 text-[12px] text-teal hover:bg-teal/10" title="Вернуться к сайту (Esc)">
              Выйти
            </button>
          </div>
        </header>

        {/* сцена: все слайды смонтированы, виден один — состояние слайдов не теряется */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {SLIDE_COMPONENTS.map((C, i) => (
            <div
              key={SLIDES[i].id}
              aria-hidden={i !== slide}
              className={cn(
                "absolute inset-0 transition-[opacity,visibility] duration-300",
                i === slide ? "visible opacity-100" : "pointer-events-none invisible opacity-0",
              )}
            >
              <C active={i === slide} />
            </div>
          ))}
        </div>

        {/* панель навигации */}
        <footer className={cn("shrink-0 border-t hair transition-all", hideNav ? "h-0 overflow-hidden border-t-0" : "h-12")}>
          <div className="flex h-12 items-center gap-3 px-4 sm:px-6">
            <button type="button" onClick={() => goToSlide(slide - 1)} disabled={slide === 0} aria-label="Предыдущий слайд (←)" className="mono border hair px-3 py-1 text-sm hover:border-fg disabled:opacity-30">
              ←
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-[0.45rem]" role="group" aria-label="Слайды">
              {SECTIONS.map((sec, si) => {
                const idx = SLIDES.map((s, i) => ({ s, i })).filter((x) => x.s.section === si);
                return (
                  <div key={sec.id} className="flex flex-1 items-center gap-[3px]" title={`${sec.num} · ${sec.ru}`}>
                    {idx.map(({ s, i }) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goToSlide(i)}
                        aria-label={`Слайд ${s.code}: ${s.title}`}
                        aria-current={i === slide ? "step" : undefined}
                        className="group flex h-8 flex-1 items-center"
                      >
                        <span className={cn("block h-[3px] w-full transition-colors", i < slide ? "bg-teal/50" : i === slide ? "bg-teal" : "bg-line group-hover:bg-mute")} />
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
            <span className="mono shrink-0 text-[12.5px] text-mute">
              <span className="text-fg">{String(slide + 1).padStart(2, "0")}</span> / {SLIDES.length}
            </span>
            <button type="button" onClick={() => replaySlide()} title="Повторить анимацию слайда (R)" className="mono border hair px-2.5 py-1 text-sm hover:border-teal hover:text-teal" aria-label="Повторить анимацию слайда">
              ↻
            </button>
            <button type="button" onClick={() => goToSlide(slide + 1)} disabled={slide === SLIDES.length - 1} aria-label="Следующий слайд (→)" className="mono bg-teal px-3 py-1 text-sm font-medium text-ink hover:bg-[#7ae6d5] disabled:opacity-30">
              →
            </button>
            <button type="button" onClick={() => setState({ hideNav: true })} title="Скрыть панель (H)" aria-label="Скрыть панель навигации" className="mono border hair px-2 py-1 text-[12px] text-mute hover:border-fg hover:text-fg">
              ▾
            </button>
          </div>
        </footer>
        {hideNav && (
          <button
            type="button"
            onClick={() => setState({ hideNav: false })}
            title="Показать панель навигации (H)"
            aria-label="Показать панель навигации"
            className="mono fixed bottom-2 right-3 z-40 border hair bg-graph px-2 py-0.5 text-[11px] text-mute hover:border-fg hover:text-fg"
          >
            ▴ {String(slide + 1).padStart(2, "0")}/{SLIDES.length}
          </button>
        )}
        <button ref={backRef} className="sr-only">
          Вернуться к презентации
        </button>
      </div>
    </StageProvider>
  );
}
