// Мини-Random Forest для ДЕМОНСТРАЦИОННОГО симулятора.
// Это не реализация эксперимента команды: деревья небольшие, данные синтетические.
// Задача — показать механизм (кардинальность → MDI, корреляция → индивидуальная PI).
import { type Rng, shuffleInPlace } from "./rng";

interface Node {
  f: number; // индекс признака, -1 для листа
  thr: number;
  l: number;
  r: number;
  p: number; // доля положительного класса в узле
}

export interface ForestResult {
  mdi: number[];
  pi: number[]; // индивидуальная permutation importance (прирост Brier loss на OOB)
  piJoint: number | null; // совместная перестановка пары признаков
  oob: number[]; // упрощённая MDI-OOB
}

function gini(pos: number, n: number): number {
  if (n === 0) return 0;
  const p = pos / n;
  return 2 * p * (1 - p);
}

function buildTree(
  X: number[][],
  y: Uint8Array,
  sample: number[],
  rng: Rng,
  mtry: number,
  maxDepth: number,
  mdiAcc: number[],
): Node[] {
  const p = X.length;
  const N = sample.length;
  const nodes: Node[] = [];
  const featOrder = Array.from({ length: p }, (_, i) => i);

  const grow = (idx: number[], depth: number): number => {
    const n = idx.length;
    let pos = 0;
    for (let k = 0; k < n; k++) pos += y[idx[k]];
    const id = nodes.length;
    const node: Node = { f: -1, thr: 0, l: -1, r: -1, p: pos / n };
    nodes.push(node);
    if (n < 2 || pos === 0 || pos === n || depth >= maxDepth) return id;

    const impParent = gini(pos, n);
    shuffleInPlace(featOrder, rng);
    let bestGain = 0;
    let bestF = -1;
    let bestThr = 0;
    let evaluated = 0;
    for (let q = 0; q < p; q++) {
      if (evaluated >= mtry && bestF >= 0) break;
      const f = featOrder[q];
      const col = X[f];
      const sorted = idx.slice().sort((a, b) => col[a] - col[b]);
      let lp = 0;
      let valid = false;
      for (let k = 0; k < n - 1; k++) {
        lp += y[sorted[k]];
        const v = col[sorted[k]];
        const w = col[sorted[k + 1]];
        if (v === w) continue;
        valid = true;
        const nl = k + 1;
        const nr = n - nl;
        const gain = impParent - (nl / n) * gini(lp, nl) - (nr / n) * gini(pos - lp, nr);
        if (gain > bestGain + 1e-12) {
          bestGain = gain;
          bestF = f;
          bestThr = (v + w) / 2;
        }
      }
      if (valid) evaluated++;
    }
    if (bestF < 0) return id;

    const left: number[] = [];
    const right: number[] = [];
    const col = X[bestF];
    for (let k = 0; k < n; k++) (col[idx[k]] <= bestThr ? left : right).push(idx[k]);
    node.f = bestF;
    node.thr = bestThr;
    mdiAcc[bestF] += (n / N) * bestGain;
    node.l = grow(left, depth + 1);
    node.r = grow(right, depth + 1);
    return id;
  };

  grow(sample, 0);
  return nodes;
}

export interface ForestOptions {
  trees: number;
  maxDepth: number;
  /** пара индексов признаков для совместной перестановки (оригинал + копия) */
  jointPair?: [number, number] | null;
}

export function runForest(X: number[][], y: Uint8Array, rng: Rng, opt: ForestOptions): ForestResult {
  const p = X.length;
  const n = y.length;
  const mtry = Math.max(1, Math.floor(Math.sqrt(p)));
  const mdi = new Array(p).fill(0);
  const pi = new Array(p).fill(0);
  const oob = new Array(p).fill(0);
  let piJoint = 0;
  const hasJoint = !!opt.jointPair;

  for (let t = 0; t < opt.trees; t++) {
    const inBag = new Uint8Array(n);
    const sample: number[] = [];
    for (let i = 0; i < n; i++) {
      const j = Math.floor(rng() * n);
      sample.push(j);
      inBag[j] = 1;
    }
    const treeMdi = new Array(p).fill(0);
    const nodes = buildTree(X, y, sample, rng, mtry, opt.maxDepth, treeMdi);
    const s = treeMdi.reduce((a, b) => a + b, 0);
    if (s > 0) for (let f = 0; f < p; f++) mdi[f] += treeMdi[f] / s;

    const oobIdx: number[] = [];
    for (let i = 0; i < n; i++) if (!inBag[i]) oobIdx.push(i);
    const m = oobIdx.length;
    if (m < 5) continue;

    // --- PI: прирост Brier loss при перестановке признака на OOB ---
    const predict = (get: (f: number, k: number) => number, k: number): number => {
      let id = 0;
      while (nodes[id].f >= 0) id = get(nodes[id].f, k) <= nodes[id].thr ? nodes[id].l : nodes[id].r;
      return nodes[id].p;
    };
    const brier = (get: (f: number, k: number) => number): number => {
      let sum = 0;
      for (let k = 0; k < m; k++) {
        const d = predict(get, k) - y[oobIdx[k]];
        sum += d * d;
      }
      return sum / m;
    };
    const base = brier((f, k) => X[f][oobIdx[k]]);
    const perm = Array.from({ length: m }, (_, i) => i);
    for (let f = 0; f < p; f++) {
      shuffleInPlace(perm, rng);
      pi[f] += brier((g, k) => (g === f ? X[g][oobIdx[perm[k]]] : X[g][oobIdx[k]])) - base;
    }
    if (hasJoint) {
      const [a, b] = opt.jointPair as [number, number];
      shuffleInPlace(perm, rng);
      piJoint += brier((g, k) => (g === a || g === b ? X[g][oobIdx[perm[k]]] : X[g][oobIdx[k]])) - base;
    }

    // --- MDI-OOB (упрощённая демонстрационная версия) ---
    // вклад признака в предсказание объекта = сумма приращений p вдоль пути по узлам этого признака;
    // оценка = ковариация (y − p_root) с этим вкладом на OOB-объектах.
    const root = nodes[0].p;
    const acc = new Array(p).fill(0);
    for (let k = 0; k < m; k++) {
      const i = oobIdx[k];
      const yy = y[i] - root;
      let id = 0;
      while (nodes[id].f >= 0) {
        const nd = nodes[id];
        const next = X[nd.f][i] <= nd.thr ? nd.l : nd.r;
        acc[nd.f] += yy * (nodes[next].p - nd.p);
        id = next;
      }
    }
    for (let f = 0; f < p; f++) oob[f] += acc[f] / m;
  }

  const T = opt.trees;
  return {
    mdi: mdi.map((v) => v / T),
    pi: pi.map((v) => v / T),
    piJoint: hasJoint ? piJoint / T : null,
    oob: oob.map((v) => v / T),
  };
}
