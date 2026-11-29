/** Вероятность: кубики, суммы, симуляции, дерево. */

/** Детерминированный генератор (mulberry32) — для тестов и повторяемых опытов. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (r: () => number, n: number): number => 1 + Math.floor(r() * n);

/** Распределение суммы k кубиков с n гранями: точные вероятности (свёртка). */
export function diceSumDistribution(k: number, n: number): Map<number, number> {
  let dist = new Map<number, number>([[0, 1]]);
  for (let d = 0; d < k; d++) {
    const next = new Map<number, number>();
    for (const [s, p] of dist) {
      for (let f = 1; f <= n; f++) next.set(s + f, (next.get(s + f) ?? 0) + p / n);
    }
    dist = next;
  }
  return dist;
}

/** Взвешенный выбор: индекс сектора/цвета по весам. */
export function pickWeighted(r: () => number, weights: readonly number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = r() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i]!;
    if (x < 0) return i;
  }
  return weights.length - 1;
}

/** N опытов → частоты исходов. */
export function simulate(n: number, trial: () => number): Map<number, number> {
  const freq = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const v = trial();
    freq.set(v, (freq.get(v) ?? 0) + 1);
  }
  return freq;
}

export interface TreeNode {
  id: string;
  label: string;
  /** Вероятность ветки от родителя. */
  p: number;
  children: TreeNode[];
}

/** Вероятности листьев: произведение по пути. */
export function leafProbabilities(root: TreeNode): { path: string[]; p: number }[] {
  const out: { path: string[]; p: number }[] = [];
  const walk = (n: TreeNode, path: string[], p: number) => {
    if (!n.children.length) {
      out.push({ path, p });
      return;
    }
    for (const c of n.children) walk(c, [...path, c.label], p * c.p);
  };
  walk(root, [], 1);
  return out;
}

/** Проверка дерева: в каждом узле сумма вероятностей веток = 1. */
export function treeIsValid(n: TreeNode, eps = 1e-9): boolean {
  if (!n.children.length) return true;
  const s = n.children.reduce((a, c) => a + c.p, 0);
  return Math.abs(s - 1) < eps && n.children.every((c) => treeIsValid(c, eps));
}

/** Разложение на простые множители: 60 → [2, 2, 3, 5]. */
export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let m = Math.floor(Math.abs(n));
  for (let p = 2; p * p <= m; p++) {
    while (m % p === 0) {
      out.push(p);
      m /= p;
    }
  }
  if (m > 1) out.push(m);
  return out;
}

/** Дробь в несократимом виде. */
export function reduceFraction(a: number, b: number): [number, number] {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  const g = x || 1;
  const s = b < 0 ? -1 : 1;
  return [(s * a) / g, (s * b) / g];
}
