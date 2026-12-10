import { getState } from "../store/store";
import { openLab as _openLab, scrollToId } from "../store/nav";

/** Прокрутка к якорю внутри текущей главы (работает и в режиме презентации — там скроллится внутренний контейнер). */
export function scrollInside(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const container = getState().mode === "present" ? document.getElementById("present-scroll") : null;
  if (container) {
    const top = el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 8;
    container.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  } else {
    scrollToId(id);
  }
}

export const openLab = _openLab;
