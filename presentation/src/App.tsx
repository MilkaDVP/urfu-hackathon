import { useEffect, useState } from "react";
import { LabOverlay } from "./components/LabOverlay";
import { Menu } from "./components/Menu";
import { NotesOverlay, PresenterWindow, openPresenterWindow, startRehearsal } from "./components/Presenter";
import { PresentShell } from "./components/PresentShell";
import { TopNav, startPresentation } from "./components/TopNav";
import { SECTIONS } from "./content/sections";
import { firstSlideOfSection } from "./content/slides";
import { restoreImported } from "./data/real/importer";
import { SECTION_NODES } from "./sections";
import { goTo, listenRemote, postState } from "./store/nav";
import { getState, setState, useUi } from "./store/store";

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable || (tag === "INPUT" && (el as HTMLInputElement).type !== "range" && (el as HTMLInputElement).type !== "checkbox");
}

function Main() {
  const mode = useUi((s) => s.mode);

  useEffect(() => {
    restoreImported();
    const off = listenRemote(
      (slide) => {
        // окно докладчика управляет основным: в презентации — слайд, в explore — раздел
        if (getState().mode === "present") import("./store/nav").then((m) => m.goToSlide(slide));
        else goTo(SECTIONS.findIndex((_, i) => firstSlideOfSection(i) <= slide && (i === SECTIONS.length - 1 || firstSlideOfSection(i + 1) > slide)));
      },
      () => undefined,
      () => import("./store/nav").then((m) => m.replaySlide()),
    );
    postState();
    return off;
  }, []);

  // клавиатура режима Explore (в презентации обработчики — у PresentShell)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (getState().mode === "present") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = getState();
      if (e.key === "Escape") {
        if (s.labOverlay) return setState({ labOverlay: false });
        if (s.notesOverlay) return setState({ notesOverlay: false });
        return;
      }
      if (isTyping(e.target) || s.menuOpen) return;
      const k = e.key;
      if (/^[1-9]$/.test(k)) {
        goTo(Number(k) - 1);
      } else if (k === "m" || k === "M" || k === "ь" || k === "Ь") {
        setState({ menuOpen: true });
      } else if (k === "p" || k === "P" || k === "з" || k === "З") {
        startPresentation(s.active);
      } else if (k === "r" || k === "R" || k === "к" || k === "К") {
        startRehearsal();
      } else if (k === "n" || k === "N" || k === "т" || k === "Т") {
        openPresenterWindow();
      } else if (k === "f" || k === "F" || k === "а" || k === "А") {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else document.documentElement.requestFullscreen?.().catch(() => undefined);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <a
        href="#s01"
        className="sr-only-x focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:bg-teal focus:px-3 focus:py-2 focus:text-ink"
        onClick={(e) => (e.preventDefault(), goTo(0))}
      >
        К содержимому
      </a>
      {mode === "explore" ? (
        <>
          <TopNav />
          <main className="pt-[58px]">{SECTION_NODES}</main>
          <footer className="border-t hair px-5 py-8 sm:px-8 lg:px-12">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-baseline justify-between gap-3">
              <p className="mono text-[13px]">LARP-DISRUPT PDLC · УНЦ ИИ № 1 · Research project · 2026</p>
              <p className="mono text-[12px] text-mute">Сайт работает офлайн · P — презентация · R — репетиция · демонстрационные данные помечены DEMONSTRATION DATA</p>
            </div>
          </footer>
        </>
      ) : (
        <PresentShell />
      )}
      <LabOverlay />
      <Menu />
      <NotesOverlay />
    </>
  );
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const h = () => setHash(window.location.hash);
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  if (hash === "#notes") return <PresenterWindow />;
  return <Main />;
}
