/** Складывается ли фигура из 6 клеток в куб: «перекатываем» куб по клеткам. */

export type Cell = [number, number];

interface Orient {
  down: number;
  up: number;
  n: number;
  s: number;
  e: number;
  w: number;
}

function roll(o: Orient, dir: 'n' | 's' | 'e' | 'w'): Orient {
  switch (dir) {
    case 'e':
      return { ...o, down: o.e, e: o.up, up: o.w, w: o.down };
    case 'w':
      return { ...o, down: o.w, w: o.up, up: o.e, e: o.down };
    case 'n':
      return { ...o, down: o.n, n: o.up, up: o.s, s: o.down };
    case 's':
      return { ...o, down: o.s, s: o.up, up: o.n, n: o.down };
  }
}

export function foldsIntoCube(cells: readonly Cell[]): boolean {
  if (cells.length !== 6) return false;
  const key = (c: Cell) => `${c[0]},${c[1]}`;
  const set = new Set(cells.map(key));
  if (set.size !== 6) return false;
  const start = cells[0]!;
  const face = new Map<string, number>();
  const queue: [Cell, Orient][] = [[start, { down: 0, up: 1, n: 2, s: 3, e: 4, w: 5 }]];
  face.set(key(start), 0);
  const dirs: ['n' | 's' | 'e' | 'w', number, number][] = [
    ['e', 1, 0],
    ['w', -1, 0],
    ['n', 0, -1],
    ['s', 0, 1],
  ];
  while (queue.length) {
    const [c, o] = queue.shift()!;
    for (const [d, dx, dy] of dirs) {
      const nc: Cell = [c[0] + dx, c[1] + dy];
      const k = key(nc);
      if (!set.has(k) || face.has(k)) continue;
      const no = roll(o, d);
      face.set(k, no.down);
      queue.push([nc, no]);
    }
  }
  if (face.size !== 6) return false; // фигура несвязна
  return new Set(face.values()).size === 6;
}
