import { useEffect, useRef } from "react";
import { SECTIONS } from "../content/sections";
import { SLIDES, firstSlideOfSection } from "../content/slides";
import { goTo, goToSlide, openCellInLab } from "../store/nav";
import { CELLS, setState, useUi } from "../store/store";
import { cn } from "../utils/cn";

export function Menu() {
  const open = useUi((s) => s.menuOpen);
  const mode = useUi((s) => s.mode);
  const activeSection = useUi((s) => (s.mode === "present" ? SLIDES[s.slide].section : s.active));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setState({ menuOpen: false });
      if (e.key === "Tab" && ref.current) {
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled])"));
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const present = mode === "present";
  const goSection = (i: number) => (present ? goToSlide(firstSlideOfSection(i)) : goTo(i));

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Меню разделов" className="anim-fade-in fixed inset-0 z-[80] overflow-y-auto bg-ink">
      <div className="mx-auto grid min-h-full max-w-[1440px] gap-10 px-5 py-6 sm:px-8 lg:grid-cols-[1.5fr_1fr] lg:px-12 lg:py-10">
        <div>
          <div className="mb-8 flex items-center justify-between">
            <p className="label">
              Разделы · {SECTIONS.length} {present && "· слайды " + SLIDES.length}
            </p>
            <button type="button" onClick={() => setState({ menuOpen: false })} className="mono border hair px-3 py-1.5 text-[13px] hover:border-fg">
              Закрыть · Esc
            </button>
          </div>
          <ol className="border-t hair">
            {SECTIONS.map((s, i) => {
              const slides = SLIDES.filter((x) => x.section === i);
              return (
                <li key={s.id} className="border-b hair">
                  <button
                    type="button"
                    onClick={() => goSection(i)}
                    aria-current={activeSection === i ? "true" : undefined}
                    className={cn("group grid w-full grid-cols-[3.2rem_1fr] items-baseline gap-3 py-4 text-left transition-colors hover:bg-graph sm:grid-cols-[4rem_1fr_auto]")}
                  >
                    <span className={cn("mono text-lg", activeSection === i ? "text-teal" : "text-mute")}>{s.num}</span>
                    <span>
                      <span className="font-display block text-lg font-bold uppercase leading-tight tracking-tight sm:text-xl">{s.ru}</span>
                      <span className="mono mt-1 block text-[12px] text-mute">{slides.map((x) => x.code).join(" · ")}</span>
                    </span>
                    <span className="label hidden pr-2 sm:block">{s.en}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <aside className="space-y-10 lg:pt-14">
          <div>
            <p className="label mb-1">Быстрый переход к ячейке эксперимента</p>
            <p className="mb-4 text-[13.5px] text-mute">
              Открывает лабораторию {present ? "поверх презентации — возврат ровно на текущий слайд" : "в режиме Real"} с выбранными K и ρ.
            </p>
            <div className="grid grid-cols-3 gap-px border hair bg-line">
              {CELLS.map((c) => (
                <button key={c.id} type="button" onClick={() => openCellInLab(c.id)} className="bg-ink p-3 text-left hover:bg-surf" aria-label={`${c.code}: K = ${c.K}, ρ = ${String(c.rho).replace(".", ",")}`}>
                  <span className="mono block text-sm text-teal">{c.code}</span>
                  <span className="mono block text-[12px] text-mute">
                    K={c.K} · ρ={String(c.rho).replace(".", ",")}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label mb-3">Графики и инструменты</p>
            <ul className="space-y-1">
              {SECTIONS.flatMap((s, i) =>
                (s.jump ?? []).map((j) => (
                  <li key={j.target}>
                    <button type="button" onClick={() => goTo(i, j.target)} className="flex w-full items-baseline justify-between gap-4 border-b hair py-2.5 text-left hover:text-teal">
                      <span>{j.label}</span>
                      <span className="mono text-xs text-mute">{s.num}</span>
                    </button>
                  </li>
                )),
              )}
            </ul>
          </div>
          <div>
            <p className="label mb-3">Клавиши</p>
            <dl className="mono grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px] text-mute">
              <dt className="text-fg">← → · Space</dt>
              <dd>слайд назад/вперёд</dd>
              <dt className="text-fg">Home · End</dt>
              <dd>первый · последний слайд</dd>
              <dt className="text-fg">1–9</dt>
              <dd>первый слайд раздела</dd>
              <dt className="text-fg">R</dt>
              <dd>повторить анимацию слайда</dd>
              <dt className="text-fg">A</dt>
              <dd>анимации вкл/выкл</dd>
              <dt className="text-fg">H</dt>
              <dd>скрыть/показать панель</dd>
              <dt className="text-fg">P / R (сайт)</dt>
              <dd>презентация / репетиция</dd>
              <dt className="text-fg">N</dt>
              <dd>окно докладчика</dd>
              <dt className="text-fg">F</dt>
              <dd>полный экран</dd>
              <dt className="text-fg">M · Esc</dt>
              <dd>меню · выход/назад</dd>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
