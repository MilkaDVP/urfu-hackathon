import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Синхронизация основной презентации и режима докладчика.
 * BroadcastChannel (одна машина, разные вкладки/окна) + событие storage как запасной канал.
 */
const CHANNEL = "trust-the-rank-v1";
const KEY = "ttr.slide";
export const TOTAL = 8;

type Msg = { type: "state"; index: number; replay: number } | { type: "hello" };

export function useSyncedDeck() {
  const [index, setIndex] = useState(() => {
    const v = Number(localStorage.getItem(KEY));
    return Number.isFinite(v) && v >= 0 && v < TOTAL ? v : 0;
  });
  const [replay, setReplay] = useState(0);
  const [dir, setDir] = useState(1);
  const bc = useRef<BroadcastChannel | null>(null);
  const idx = useRef(index);
  const rep = useRef(0);
  idx.current = index;

  useEffect(() => {
    const ch = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL) : null;
    bc.current = ch;
    const apply = (m: Msg) => {
      if (m.type === "hello") {
        ch?.postMessage({ type: "state", index: idx.current, replay: rep.current } satisfies Msg);
      } else if (m.type === "state") {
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
      if (e.key === KEY && e.newValue != null) apply({ type: "state", index: Number(e.newValue), replay: rep.current });
    };
    window.addEventListener("storage", onStorage);
    ch?.postMessage({ type: "hello" } satisfies Msg);
    return () => {
      ch?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const go = useCallback((next: number) => {
    const n = Math.max(0, Math.min(TOTAL - 1, next));
    if (n === idx.current) return;
    setDir(n > idx.current ? 1 : -1);
    setIndex(n);
    idx.current = n;
    localStorage.setItem(KEY, String(n));
    bc.current?.postMessage({ type: "state", index: n, replay: rep.current } satisfies Msg);
  }, []);

  const doReplay = useCallback(() => {
    rep.current += 1;
    setReplay(rep.current);
    bc.current?.postMessage({ type: "state", index: idx.current, replay: rep.current } satisfies Msg);
  }, []);

  return { index, dir, replay, go, doReplay };
}
