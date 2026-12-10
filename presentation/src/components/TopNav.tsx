import { useEffect, useState } from "react";
import { SECTIONS, TEAM } from "../content/sections";
import { firstSlideOfSection } from "../content/slides";
import { goTo } from "../store/nav";
import { getState, setState, useUi } from "../store/store";
import { cn } from "../utils/cn";

export function startPresentation(section = 0) {
  setState({ mode: "present", slide: firstSlideOfSection(section), dir: 1, menuOpen: false, labOverlay: false });
  document.documentElement.requestFullscreen?.().catch(() => undefined);
}

export function TopNav() {
  const active = useUi((s) => s.active);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(1, window.scrollY / h) : 0);
      // активная глава: та, что пересекает линию на 35% высоты окна
      const line = window.innerHeight * 0.35;
      let cur = 0;
      SECTIONS.forEach((s, i) => {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) cur = i;
      });
      if (cur !== getState().active) setState({ active: cur });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <nav aria-label="Главы исследования" className="fixed inset-x-0 top-0 z-40 border-b hair bg-ink">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
        <button type="button" onClick={() => goTo(0)} className="group flex items-baseline gap-3 text-left" aria-label="В начало: TRUST THE RANK?">
          <span className="font-display text-[15px] font-extrabold tracking-tight">
            TRUST THE RANK<span className="text-coral">?</span>
          </span>
          <span className="label hidden xl:inline">{TEAM.name}</span>
        </button>

        <ol className="hidden items-center gap-0.5 lg:flex">
          {SECTIONS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-current={active === i ? "true" : undefined}
                aria-label={`Глава ${s.num}: ${s.ru}`}
                title={`${s.num} · ${s.ru}`}
                className={cn(
                  "mono relative px-2.5 py-4 text-[13px] transition-colors hover:text-fg",
                  active === i ? "text-teal" : "text-mute",
                )}
              >
                {s.num}
                <span className={cn("absolute inset-x-2 bottom-2 h-[2px] transition-all", active === i ? "bg-teal" : "bg-transparent")} />
              </button>
            </li>
          ))}
        </ol>

        <div className="flex items-center gap-2">
          <span className="mono hidden text-xs text-mute md:inline" aria-live="polite">
            {SECTIONS[active].num}/09 · {SECTIONS[active].en}
          </span>
          <button
            type="button"
            onClick={() => setState({ menuOpen: true })}
            className="mono border hair px-3 py-1.5 text-[13px] hover:border-fg"
            aria-haspopup="dialog"
            aria-keyshortcuts="M"
          >
            Меню
          </button>
          <button
            type="button"
            onClick={() => import("./Presenter").then((m) => m.startRehearsal())}
            className="mono hidden border border-violet px-3 py-1.5 text-[13px] text-violet hover:bg-violet/10 sm:block"
            aria-keyshortcuts="R"
            title="Режим репетиции: презентация + заметки + повтор анимаций (R)"
          >
            Репетиция
          </button>
          <button
            type="button"
            onClick={() => startPresentation(active)}
            className="mono bg-teal px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-[#7ae6d5]"
            aria-keyshortcuts="P"
          >
            Презентация
          </button>
        </div>
      </div>
      <div className="h-[2px] w-full bg-line/50" role="progressbar" aria-label="Прогресс прохождения" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
        <div className="h-full bg-teal transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
      </div>
    </nav>
  );
}
