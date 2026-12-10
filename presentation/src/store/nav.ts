import { CELLS, getState, setState, type Method } from "./store";
import { SECTIONS } from "../content/sections";
import { ANCHOR_TO_SLIDE, SLIDES, firstSlideOfSection } from "../content/slides";

const channel: BroadcastChannel | null = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("trust-the-rank") : null;

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/* ——— Слайды ——— */
export function goToSlide(i: number) {
  const n = Math.max(0, Math.min(SLIDES.length - 1, i));
  const s = getState();
  setState({ slide: n, dir: n >= s.slide ? 1 : -1, menuOpen: false });
  postState();
}

export function goToSlideById(id: string) {
  const i = SLIDES.findIndex((s) => s.id === id);
  if (i >= 0) goToSlide(i);
}

export function replaySlide() {
  setState({ replayToken: getState().replayToken + 1 });
  channel?.postMessage({ type: "replay" });
}

/* ——— Разделы (Explore + совместимость) ——— */
export function goTo(index: number, anchor?: string) {
  const i = Math.max(0, Math.min(SECTIONS.length - 1, index));
  const s = getState();
  if (s.mode === "present") {
    // в презентации якоря и разделы транслируются в слайды
    if (anchor && ANCHOR_TO_SLIDE[anchor]) {
      goToSlideById(ANCHOR_TO_SLIDE[anchor]);
    } else {
      goToSlide(firstSlideOfSection(i));
    }
    return;
  }
  setState({ menuOpen: false, active: i });
  window.setTimeout(() => scrollToId(anchor ?? SECTIONS[i].id), 30);
  postState();
}

/* ——— Лаборатория ——— */
type UiLike = ReturnType<typeof getState>;

/** В презентации лаба открывается оверлеем с точкой возврата; в Explore — скроллом к разделу. */
export function openLab(patch: Partial<UiLike> = {}, anchor = "s05-lab") {
  const s = getState();
  if (s.mode === "present") {
    setState({ labTab: "overview", ...patch, labOverlay: true, labOrigin: s.slide });
    postState();
    return;
  }
  setState({ labTab: "overview", ...patch });
  goTo(4, anchor);
}

export function closeLabOverlay() {
  setState({ labOverlay: false });
  postState();
}

export function openCellInLab(cellId: number, data: "sim" | "real" = "real") {
  const c = CELLS.find((x) => x.id === cellId);
  if (!c) return;
  openLab({ K: c.K, rho: c.rho, labData: data, cell: cellId });
}

export function setMethod(m: Method) {
  setState({ method: m });
}

/* ——— Синхронизация окна докладчика ——— */
export function postState() {
  const s = getState();
  const slide = s.mode === "present" ? s.slide : firstSlideOfSection(s.active);
  channel?.postMessage({ type: "state", slide, mode: s.mode });
}

export function listenRemote(onGoto: (slide: number) => void, onState: (slide: number, mode: string) => void, onReplay?: () => void) {
  if (!channel) return () => undefined;
  const h = (e: MessageEvent) => {
    const d = e.data;
    if (d?.type === "goto") onGoto(d.slide);
    if (d?.type === "state") onState(d.slide, d.mode);
    if (d?.type === "replay") onReplay?.();
    if (d?.type === "hello") postState();
  };
  channel.addEventListener("message", h);
  return () => channel.removeEventListener("message", h);
}

export function sendGoto(slide: number) {
  channel?.postMessage({ type: "goto", slide });
}
export function sendReplay() {
  channel?.postMessage({ type: "replay" });
}
export function sendHello() {
  channel?.postMessage({ type: "hello" });
}
