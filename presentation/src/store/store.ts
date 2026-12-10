// Минимальное глобальное хранилище состояния интерфейса (без внешних зависимостей).
import { useSyncExternalStore } from "react";

export type Mode = "explore" | "present";
export type LabData = "sim" | "real";
export type Method = "MDI" | "PI" | "MDI_OOB";
export type PiMode = "individual" | "joint";
export type Target = "diagnosis" | "simulated";
export type LabTab = "overview" | "beforeafter" | "methods" | "repeats";

export interface UiState {
  mode: Mode;
  index: number; // текущая глава (0..8) — в режиме презентации (устар., для совместимости)
  slide: number; // текущий слайд презентации (0..N-1)
  dir: 1 | -1;
  active: number; // активная глава в режиме исследования (по скроллу)
  menuOpen: boolean;
  notesOverlay: boolean;
  hideNav: boolean; // скрыть панель управления презентации
  animations: boolean; // глобальное вкл/выкл автосценариев
  replayToken: number; // инкремент = «повторить анимацию текущего слайда»
  labOverlay: boolean; // лаборатория открыта поверх презентации
  labOrigin: number | null; // слайд, из которого открыта лаборатория
  // состояние лаборатории
  labData: LabData;
  K: number;
  rho: number;
  method: Method;
  piMode: PiMode;
  repeat: number; // 1..30
  target: Target;
  labTab: LabTab;
  // выбранная ячейка матрицы эксперимента (1..9) в главе 04
  cell: number | null;
}

let state: UiState = {
  mode: "explore",
  index: 0,
  slide: 0,
  dir: 1,
  active: 0,
  menuOpen: false,
  notesOverlay: false,
  hideNav: false,
  animations: true,
  replayToken: 0,
  labOverlay: false,
  labOrigin: null,
  labData: "sim",
  K: 2,
  rho: 0,
  method: "MDI",
  piMode: "individual",
  repeat: 1,
  target: "diagnosis",
  labTab: "overview",
  cell: null,
};

const listeners = new Set<() => void>();

export function getState(): UiState {
  return state;
}

export function setState(patch: Partial<UiState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useUi<T>(selector: (s: UiState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

export const CARDINALITIES = [2, 8, 64] as const;
export const RHOS = [0, 0.5, 0.9] as const;

/** Ячейки основного Cleveland-протокола E01..E09 (строки — K, столбцы — ρ). */
export const CELLS = CARDINALITIES.flatMap((K, r) =>
  RHOS.map((rho, c) => ({ id: r * 3 + c + 1, code: `E0${r * 3 + c + 1}`, K, rho })),
);
