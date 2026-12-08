/**
 * Геометрия плана квартиры: какой клетке какое помещение, площади,
 * стены, окна помещения. Всё считается из данных плана (tipy.ts) —
 * и рисунок, и ответы берут числа отсюда.
 */

import type { Otrezok, Plan, Pomeshchenie } from './tipy';

/** Карта клеток: id помещения или null (вне квартиры). */
export function kartaKletok(plan: Plan): (string | null)[][] {
  const karta: (string | null)[][] = Array.from({ length: plan.h }, () =>
    Array.from({ length: plan.w }, () => null),
  );
  for (const p of plan.pomeshcheniya) {
    for (const [x, y, w, h] of p.ploshchadi) {
      for (let j = y; j < y + h; j += 1) {
        for (let i = x; i < x + w; i += 1) {
          const row = karta[j];
          if (row === undefined || i < 0 || i >= plan.w) {
            throw new Error(`План ${plan.id}: ${p.id} выходит за план (${i}, ${j})`);
          }
          if (row[i] !== null) {
            throw new Error(`План ${plan.id}: ${p.id} и ${row[i]} делят клетку (${i}, ${j})`);
          }
          row[i] = p.id;
        }
      }
    }
  }
  return karta;
}

/** Площадь помещения в клетках. */
export function kletok(p: Pomeshchenie): number {
  return p.ploshchadi.reduce((s, [, , w, h]) => s + w * h, 0);
}

export function pomeshchenie(plan: Plan, id: string): Pomeshchenie {
  const p = plan.pomeshcheniya.find((x) => x.id === id);
  if (p === undefined) throw new Error(`План ${plan.id}: нет помещения ${id}`);
  return p;
}

/** Помещение по одну и по другую сторону единичного отрезка сетки. */
export function storony(
  karta: (string | null)[][],
  os: 'h' | 'v',
  x: number,
  y: number,
): [string | null, string | null] {
  const v = (i: number, j: number) => karta[j]?.[i] ?? null;
  return os === 'h' ? [v(x, y - 1), v(x, y)] : [v(x - 1, y), v(x, y)];
}

/** Единичные отрезки, из которых состоит отрезок. */
export function edinichnye(o: Otrezok): { x: number; y: number }[] {
  return Array.from({ length: o.dl }, (_, k) =>
    o.os === 'h' ? { x: o.x + k, y: o.y } : { x: o.x, y: o.y + k },
  );
}

const klyuch = (os: 'h' | 'v', x: number, y: number) => `${os}:${x}:${y}`;

/**
 * Стены — отрезки сетки между разными помещениями (или помещением и
 * улицей), кроме проёмов дверей и окон. Соседние единичные отрезки
 * склеены, чтобы на рисунке углы были без щелей.
 */
export function steny(plan: Plan): Otrezok[] {
  const karta = kartaKletok(plan);
  const proyomy = new Set<string>();
  for (const o of [...plan.dveri, plan.vkhod, ...plan.okna]) {
    for (const e of edinichnye(o)) proyomy.add(klyuch(o.os, e.x, e.y));
  }
  const out: Otrezok[] = [];
  /* Горизонтальные: линии y = 0..h. */
  for (let y = 0; y <= plan.h; y += 1) {
    let start: number | null = null;
    for (let x = 0; x <= plan.w; x += 1) {
      const [a, b] = x < plan.w ? storony(karta, 'h', x, y) : [null, null];
      const stena = x < plan.w && a !== b && !proyomy.has(klyuch('h', x, y));
      if (stena && start === null) start = x;
      if (!stena && start !== null) {
        out.push({ os: 'h', x: start, y, dl: x - start });
        start = null;
      }
    }
  }
  for (let x = 0; x <= plan.w; x += 1) {
    let start: number | null = null;
    for (let y = 0; y <= plan.h; y += 1) {
      const [a, b] = y < plan.h ? storony(karta, 'v', x, y) : [null, null];
      const stena = y < plan.h && a !== b && !proyomy.has(klyuch('v', x, y));
      if (stena && start === null) start = y;
      if (!stena && start !== null) {
        out.push({ os: 'v', x, y: start, dl: y - start });
        start = null;
      }
    }
  }
  return out;
}

/** Окна, выходящие из помещения (на улицу или на лоджию). */
export function oknaPomeshcheniya(plan: Plan, id: string): Otrezok[] {
  const karta = kartaKletok(plan);
  return plan.okna.filter((o) => {
    const e = edinichnye(o)[0];
    return e !== undefined && storony(karta, o.os, e.x, e.y).includes(id);
  });
}

/** Центр самого большого прямоугольника помещения — место номера на плане. */
export function centr(p: Pomeshchenie): { x: number; y: number } {
  const [x, y, w, h] = [...p.ploshchadi].sort((a, b) => b[2] * b[3] - a[2] * a[3])[0]!;
  return { x: x + w / 2, y: y + h / 2 };
}
