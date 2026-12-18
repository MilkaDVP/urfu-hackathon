import speech from "./speech.json";
export const REPO_URL = "https://github.com/MilkaDVP/urfu-hackathon";
export const PAGES_URL = "https://milkadvp.github.io/urfu-hackathon/";

export interface SlideMeta {
  n: number;
  speaker: string;
  section: string; // название раздела
  short: string;
  budget: number; // секунд
  message: string; // главное сообщение
  speech: string[]; // 2–4 абзаца для устного объяснения
  hint: string; // на что обратить внимание на экране
  transition: string; // переход к следующему слайду
  notes?: string[]; // «для специалистов»
}

export const SLIDES_META: SlideMeta[] = speech;

export const TEAM = [
  { n: "01", name: "Дарья Челпанова", role: "Тимлид и координация" },
  { n: "02", name: "Герберт Шмидт", role: "Случайный лес, MDI и GitHub Pages" },
  { n: "03", name: "Александр Агафонцев", role: "Данные четырёх центров и эксперименты" },
  { n: "04", name: "Валерия Толстикова", role: "Карты рангов, графики и оформление" },
  { n: "05", name: "Ксения Чеботарёва", role: "Сайт, проверка формул и тесты MVP" },
];
export const MENTOR = { name: "Дмитрий Ефимов", role: "Ментор" };

export const wordCount = (m: SlideMeta) => [...m.speech, m.transition].join(" ").split(/\s+/).filter(Boolean).length;
export const WPM = 120;
export const estSeconds = (m: SlideMeta) => Math.round((wordCount(m) / WPM) * 60);
export const TOTAL_BUDGET = SLIDES_META.reduce((a, s) => a + s.budget, 0); // 420 с = 7:00
