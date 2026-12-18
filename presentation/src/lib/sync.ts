import { SLIDES_META } from "../data/content";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Синхронизация основной презентации и режима докладчика.
 * BroadcastChannel (одна машина, разные вкладки/окна) + событие storage как запасной канал.
 */
const CHANNEL = "trust-the-rank-final18-7min";
const KEY = "ttr18.7min.slide";
export const TOTAL = SLIDES_META.length;

type Msg = { type: "state" | "initial"; index: number; replay: number } | { type: "hello" };

export function useSyncedDeck() {
  const [index, setIndex] = useState(() => {
    const v = location.hash.startsWith("#/presenter")
      ? Number(localStorage.getItem(KEY)) : Number(location.hash.slice(1)) - 1;
    return Number.isInteger(v) && v >= 0 && v < TOTAL ? v : 0;
  });
  const [replay, setReplay] = useState(0);
  const [dir, setDir] = useState(1);
  const bc = useRef<BroadcastChannel | null>(null);
  const idx = useRef(index);
  const rep = useRef(0);
  // Once this window has moved, a late reply to its opening handshake is stale.
  const navigated = useRef(false);
  idx.current = index;

  useEffect(() => {
    const ch = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL) : null;
    bc.current = ch;
    const apply = (m: Msg) => {
      if (m.type === "hello") {
        if (!location.hash.startsWith("#/presenter")) {
          ch?.postMessage({ type: "initial", index: idx.current, replay: rep.current } satisfies Msg);
        }
      } else {
        if (m.type === "initial" && (navigated.current || !location.hash.startsWith("#/presenter"))) return;
        if (m.type === "state") navigated.current = true;
        if (m.index !== idx.current) {
          setDir(m.index > idx.current ? 1 : -1);
          setIndex(m.index);
        }
        if (m.replay !== rep.current) {
          rep.current = m.replay;
          setReplay(m.replay);
        }
      }
    };
    if (ch) ch.onmessage = (e) => apply(e.data as Msg);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue != null && e.newValue === localStorage.getItem(KEY)) apply({ type: "state", index: Number(e.newValue), replay: rep.current });
    };
    window.addEventListener("storage", onStorage);
    if (location.hash.startsWith("#/presenter")) ch?.postMessage({ type: "hello" } satisfies Msg);
    else ch?.postMessage({type:"state", index:idx.current, replay:rep.current} satisfies Msg);
    return () => {
      ch?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(()=>{
    if (location.hash.startsWith("#/presenter")) return;
    if (location.hash !== "#"+(index+1)) history.replaceState(null,"","#"+(index+1));
    localStorage.setItem(KEY,String(index));
  },[index]);
  useEffect(()=>{
    const jump=()=>{
      const i=Number(location.hash.slice(1))-1;
      if (Number.isInteger(i)&&i>=0&&i<TOTAL) setIndex(i);
    };
    window.addEventListener("hashchange",jump);
    return ()=>window.removeEventListener("hashchange",jump);
  },[]);
  const go = useCallback((next: number) => {
    const n = Math.max(0, Math.min(TOTAL - 1, next));
    if (n === idx.current) return;
    navigated.current = true;
    setDir(n > idx.current ? 1 : -1);
    setIndex(n);
    idx.current = n;
    localStorage.setItem(KEY, String(n));
    bc.current?.postMessage({ type: "state", index: n, replay: rep.current } satisfies Msg);
  }, []);

  const doReplay = useCallback(() => {
    navigated.current = true;
    rep.current += 1;
    setReplay(rep.current);
    bc.current?.postMessage({ type: "state", index: idx.current, replay: rep.current } satisfies Msg);
  }, []);

  return { index, dir, replay, go, doReplay };
}
