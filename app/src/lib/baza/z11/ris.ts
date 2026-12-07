/**
 * База, №11 «Прикладная стереометрия»: схемы тел условий в
 * косоугольной (кабинетной) проекции — глубина уходит вправо-вверх под
 * углом 40° с сокращением вдвое. Невидимые рёбра — штрихом, вода —
 * голубой заливкой, искомое — оранжевым «?». Каждая функция — числа
 * задачи → SVG (lib/baza/skhema.ts).
 */

import {
  bukva,
  chS,
  dugaEllipsa,
  ellips,
  krug,
  lomanaya,
  mezhdu,
  otrezok,
  podpis,
  skhema,
  tochka,
} from '../skhema';

export type Metka = number | '?' | null;
const m = (x: Metka): string => (x === '?' ? '?' : x === null ? '' : chS(x));
type T2 = [number, number];
const lab = ([x, y]: T2, dx: number, dy: number): T2 => [x + dx, y + dy];

const UGOL = (40 * Math.PI) / 180;
const KX = 0.5 * Math.cos(UGOL);
const KY = 0.5 * Math.sin(UGOL);

/** Точка пространства (x вправо, y вверх, z вглубь) → экран. */
const pr = (o: T2, x: number, y: number, z: number): T2 => [o[0] + x + z * KX, o[1] - y - z * KY];

/* ── Параллелепипед ────────────────────────────────────────────── */

export interface OpciiKorobki {
  /** Уровень воды (доля высоты) и новый уровень после погружения. */
  voda?: number;
  novyy?: number;
  /** Подписи рёбер: ширина (спереди), глубина, высота. */
  a?: Metka;
  b?: Metka;
  c?: Metka;
  /** Подпись уровня воды слева. */
  h?: Metka;
}

/** Прямоугольный параллелепипед w × d × h (в пикселях схемы). */
function korobkaPx(o: T2, w: number, d: number, h: number, op: OpciiKorobki): string {
  const P = (x: number, y: number, z: number): T2 => pr(o, x, y, z);
  const ch: string[] = [];
  /* Вода: передняя грань, правая грань и поверхность. */
  const urovni: [number, boolean][] = [];
  if (op.voda !== undefined) urovni.push([op.voda, false]);
  if (op.novyy !== undefined) urovni.push([op.novyy, true]);
  if (op.voda !== undefined) {
    const y = h * op.voda;
    ch.push(
      lomanaya([P(0, 0, 0), P(w, 0, 0), P(w, 0, d), P(w, y, d), P(0, y, d), P(0, y, 0)], {
        zalivka: 'voda',
        tolshchina: 0,
      }),
    );
  }
  /* Невидимые рёбра: из заднего нижнего левого угла. */
  ch.push(
    otrezok(...P(0, 0, d), ...P(w, 0, d), { shtrih: true, tolshchina: 1 }),
    otrezok(...P(0, 0, d), ...P(0, h, d), { shtrih: true, tolshchina: 1 }),
    otrezok(...P(0, 0, d), ...P(0, 0, 0), { shtrih: true, tolshchina: 1 }),
  );
  for (const [u, nov] of urovni) {
    const y = h * u;
    ch.push(
      lomanaya([P(0, y, 0), P(w, y, 0), P(w, y, d), P(0, y, d)], {
        shtrih: true,
        tolshchina: 1.2,
        akcent: nov,
      }),
    );
  }
  /* Видимые рёбра. */
  ch.push(
    lomanaya([P(0, 0, 0), P(w, 0, 0), P(w, h, 0), P(0, h, 0)]),
    lomanaya([P(w, 0, 0), P(w, 0, d), P(w, h, d), P(w, h, 0)], {}, false),
    lomanaya([P(0, h, 0), P(0, h, d), P(w, h, d)], {}, false),
  );
  const [ax, ay] = P(w / 2, 0, 0);
  const [bx, by] = P(w, 0, d / 2);
  const [cx, cy] = P(0, h / 2, 0);
  if (op.a !== undefined) ch.push(podpis(ax, ay + 18, m(op.a)));
  if (op.b !== undefined) ch.push(podpis(bx + 8, by + 10, m(op.b), { anchor: 'start' }));
  if (op.c !== undefined) ch.push(podpis(cx - 8, cy + 5, m(op.c), { anchor: 'end' }));
  if (op.h !== undefined && op.voda !== undefined) {
    const [hx, hy] = P(w, (h * op.voda) / 2, d);
    ch.push(podpis(hx + 8, hy + 5, m(op.h), { anchor: 'start' }));
  }
  return ch.join('');
}

/** Параллелепипед по настоящим размерам (вписан в рамку схемы). */
export function risKorobka(
  a: number,
  b: number,
  c: number,
  op: OpciiKorobki = {},
  alt = 'Схема: прямоугольный параллелепипед',
): string {
  const s = Math.min(170 / a, 150 / c, 200 / b);
  const w = a * s;
  const d = b * s;
  const h = c * s;
  const o: T2 = [46, 30 + h + d * KY];
  return skhema(46 + w + d * KX + 50, 30 + h + d * KY + 32, alt, korobkaPx(o, w, d, h, op));
}

/** Две коробки: hr = H1 / H2, wr = W1 / W2. */
export function risDveKorobki(hr: number, wr: number): string {
  const W = 100;
  const H = 120;
  const w1 = mezhdu(wr >= 1 ? W : W * wr, 24, W);
  const w2 = mezhdu(wr >= 1 ? W / wr : W, 24, W);
  const h1 = mezhdu(hr >= 1 ? H : H * hr, 20, H);
  const h2 = mezhdu(hr >= 1 ? H / hr : H, 20, H);
  const yn = 30 + H + W * KY;
  const x2 = 30 + w1 + w1 * KX + 40;
  return skhema(
    x2 + w2 + w2 * KX + 30,
    yn + 30,
    'Схема: две коробки — правильные четырёхугольные призмы',
    korobkaPx([30, yn], w1, w1, h1, {}) +
      korobkaPx([x2, yn], w2, w2, h2, {}) +
      podpis(30 + w1 / 2, yn + 22, '1') +
      podpis(x2 + w2 / 2, yn + 22, '2'),
  );
}

/**
 * Лестница из n ступеней, поднимается влево; ширина ступеней уходит
 * вглубь. Окрашены верх (проступь) и передняя стенка (подступёнок).
 */
export function risStupeni(n: number, g: number, hh: number, w: number): string {
  const s = Math.min(160 / (n * g), 130 / (n * hh));
  const G = g * s;
  const H = hh * s;
  const D = 90;
  const o: T2 = [36, 30 + n * H + D * KY];
  const P = (x: number, y: number, z: number): T2 => pr(o, x, y, z);
  const ch: string[] = [];
  /* Боковая стенка лестницы (спереди): ступенчатый профиль. */
  const profil: T2[] = [P(0, 0, 0), P(n * G, 0, 0)];
  for (let k = 0; k < n; k += 1) {
    profil.push(P((n - k) * G, (k + 1) * H, 0), P((n - k - 1) * G, (k + 1) * H, 0));
  }
  ch.push(lomanaya(profil, { zalivka: 'fon' }));
  const kraska = { zalivka: 'siniy' as const, akcent: true, tolshchina: 1.2 };
  for (let k = 0; k < n; k += 1) {
    const xl = (n - k - 1) * G;
    const xr = (n - k) * G;
    const y = (k + 1) * H;
    ch.push(
      lomanaya([P(xr, k * H, 0), P(xr, y, 0), P(xr, y, D), P(xr, k * H, D)], kraska),
      lomanaya([P(xl, y, 0), P(xr, y, 0), P(xr, y, D), P(xl, y, D)], kraska),
    );
  }
  ch.push(
    podpis(...lab(P((n - 0.5) * G, 0, 0), 0, 18), chS(g)),
    podpis(...lab(P(0, (n - 0.5) * H, 0), -6, 5), chS(hh), { anchor: 'end' }),
    podpis(...lab(P(n * G, 0, D / 2), 8, 8), chS(w), { anchor: 'start' }),
  );
  return skhema(
    o[0] + n * G + D * KX + 50,
    o[1] + 26,
    'Схема: лестница, окрашенные части ступеней выделены',
    ch.join(''),
  );
}

/**
 * Деталь — призма с Г-образным торцом: прямоугольник A × C, из правого
 * верхнего угла вырезан прямоугольник p × r; глубина B.
 */
export function risDetal(A: number, B: number, C: number, p: number, r: number): string {
  const s = Math.min(170 / A, 130 / C, 160 / B);
  const [a, b, c, pp, rr] = [A * s, B * s, C * s, p * s, r * s];
  const o: T2 = [40, 30 + c + b * KY];
  const P = (x: number, y: number, z: number): T2 => pr(o, x, y, z);
  /* Торец: обход против часовой. */
  const tor: T2[] = [
    [0, 0],
    [a, 0],
    [a, c - rr],
    [a - pp, c - rr],
    [a - pp, c],
    [0, c],
  ];
  const ch: string[] = [];
  ch.push(
    otrezok(...P(0, 0, b), ...P(a, 0, b), { shtrih: true, tolshchina: 1 }),
    otrezok(...P(0, 0, b), ...P(0, c, b), { shtrih: true, tolshchina: 1 }),
    otrezok(...P(0, 0, b), ...P(0, 0, 0), { shtrih: true, tolshchina: 1 }),
  );
  /* Видимые боковые грани: нормаль вверх или вправо. */
  for (let i = 0; i < tor.length; i += 1) {
    const [x1, y1] = tor[i] as T2;
    const [x2, y2] = tor[(i + 1) % tor.length] as T2;
    const vverh = y1 === y2 && x2 < x1;
    const vpravo = x1 === x2 && y2 > y1;
    if (vverh || vpravo) {
      ch.push(
        lomanaya([P(x1, y1, 0), P(x2, y2, 0), P(x2, y2, b), P(x1, y1, b)], {
          zalivka: 'siniy',
          tolshchina: 1.4,
        }),
      );
    }
  }
  ch.push(
    lomanaya(
      tor.map(([x, y]) => P(x, y, 0)),
      { zalivka: 'fon', tolshchina: 1.6 },
    ),
  );
  const metka = (
    x: number,
    y: number,
    z: number,
    t: number,
    dx: number,
    dy: number,
    an: 'start' | 'middle' | 'end' = 'middle',
  ) => {
    const [X, Y] = P(x, y, z);
    return podpis(X + dx, Y + dy, chS(t), { anchor: an });
  };
  ch.push(
    metka(a / 2, 0, 0, A, 0, 18),
    metka(0, c / 2, 0, C, -8, 5, 'end'),
    metka(a, 0, b / 2, B, 8, 10, 'start'),
    metka(a - pp / 2, c - rr, 0, p, 0, 16),
    metka(a - pp, c - rr / 2, 0, r, -6, 5, 'end'),
  );
  return skhema(
    40 + a + b * KX + 50,
    30 + c + b * KY + 32,
    'Схема: деталь — многогранник, все двугранные углы прямые',
    ch.join(''),
  );
}

/** Правильная четырёхугольная пирамида. */
export function risPiramida(): string {
  const o: T2 = [40, 170];
  const a = 160;
  const d = 160;
  const P = (x: number, y: number, z: number): T2 => pr(o, x, y, z);
  const ver = P(a / 2, 130, d / 2);
  const tel =
    otrezok(...P(0, 0, d), ...P(a, 0, d), { shtrih: true, tolshchina: 1 }) +
    otrezok(...P(0, 0, d), ...P(0, 0, 0), { shtrih: true, tolshchina: 1 }) +
    otrezok(...P(0, 0, d), ...ver, { shtrih: true, tolshchina: 1 }) +
    lomanaya([P(0, 0, 0), P(a, 0, 0), P(a, 0, d)], {}, false) +
    otrezok(...P(0, 0, 0), ...ver) +
    otrezok(...P(a, 0, 0), ...ver) +
    otrezok(...P(a, 0, d), ...ver);
  return skhema(320, 190, 'Схема: правильная четырёхугольная пирамида', tel);
}

/* ── Тела вращения ─────────────────────────────────────────────── */

const RY = 0.3;

/** Цилиндр: радиус R, высота H (пиксели), низ в точке (cx, yn). */
function cilindrPx(
  cx: number,
  yn: number,
  R: number,
  H: number,
  op: { voda?: number; novyy?: number; ruchka?: boolean },
): string {
  const ry = R * RY;
  const ch: string[] = [];
  if (op.voda !== undefined) {
    const yv = yn - H * op.voda;
    ch.push(
      `<path d="M ${cx - R} ${yn} A ${R} ${ry} 0 0 0 ${cx + R} ${yn} L ${cx + R} ${yv} A ${R} ${ry} 0 0 1 ${cx - R} ${yv} Z" fill="var(--chertezh-goluboy-svet)" stroke="none"/>`,
      ellips(cx, yv, R, ry, { tolshchina: 1.2 }),
    );
  }
  if (op.novyy !== undefined) {
    const yv = yn - H * op.novyy;
    ch.push(
      dugaEllipsa(cx, yv, R, ry, false, { akcent: true, tolshchina: 1.2 }),
      dugaEllipsa(cx, yv, R, ry, true, { akcent: true, shtrih: true, tolshchina: 1.2 }),
    );
  }
  ch.push(
    dugaEllipsa(cx, yn, R, ry, true, { shtrih: true, tolshchina: 1 }),
    dugaEllipsa(cx, yn, R, ry, false),
    otrezok(cx - R, yn, cx - R, yn - H),
    otrezok(cx + R, yn, cx + R, yn - H),
    ellips(cx, yn - H, R, ry),
  );
  if (op.ruchka === true) {
    ch.push(
      `<path d="M ${cx + R} ${yn - H * 0.75} C ${cx + R + 26} ${yn - H * 0.75} ${cx + R + 26} ${yn - H * 0.3} ${cx + R} ${yn - H * 0.3}" fill="none" stroke="var(--chertezh-liniya)" stroke-width="3"/>`,
    );
  }
  return ch.join('');
}

/** Цилиндрический бак: вода и новый уровень. */
export function risCilindr(
  op: { voda?: number; novyy?: number; h?: Metka; S?: Metka; vysota?: Metka } = {},
): string {
  const cx = 110;
  const yn = 200;
  const R = 70;
  const H = 160;
  const ch = [cilindrPx(cx, yn, R, H, op)];
  if (op.h !== undefined && op.voda !== undefined)
    ch.push(podpis(cx + R + 10, yn - (H * op.voda) / 2 + 5, m(op.h), { anchor: 'start' }));
  if (op.vysota !== undefined)
    ch.push(podpis(cx + R + 10, yn - H / 2 + 5, m(op.vysota), { anchor: 'start' }));
  if (op.S !== undefined) ch.push(podpis(cx, yn + 5, `S = ${m(op.S)}`));
  return skhema(240, yn + RY * R + 16, 'Схема: бак цилиндрической формы', ch.join(''));
}

/** Два цилиндрических сосуда: вода переливается в другой. */
export function risPerelit(k: number, bolshe: boolean, h: number, prizma: boolean): string {
  const R1 = bolshe ? 34 : 70;
  const R2 = bolshe ? 70 : 34;
  const yn = 200;
  const H = 150;
  const v1 = 0.45;
  const v2 = mezhdu(bolshe ? v1 / (k * k) : Math.min(0.92, v1 * k * k), 0.08, 0.92);
  const ch: string[] = [];
  if (prizma) {
    ch.push(
      korobkaPx([20, yn], R1 * 1.6, R1 * 1.6, H, { voda: v1, h }),
      korobkaPx([R1 * 1.6 + R1 * 1.6 * KX + 60, yn], R2 * 1.6, R2 * 1.6, H, { voda: v2, h: '?' }),
    );
    const w = R1 * 1.6 + R1 * 1.6 * KX + 60 + R2 * 1.6 + R2 * 1.6 * KX + 40;
    return skhema(w, yn + 16, 'Схема: вода переливается в другой сосуд-призму', ch.join(''));
  }
  const c1 = 20 + R1;
  const c2 = c1 + R1 + 40 + R2;
  ch.push(
    cilindrPx(c1, yn, R1, H, { voda: v1 }),
    cilindrPx(c2, yn, R2, H, { voda: v2 }),
    podpis(c1 + R1 + 8, yn - (H * v1) / 2 + 5, chS(h), { anchor: 'start' }),
    podpis(c2 + R2 + 8, yn - (H * v2) / 2 + 5, '?', { anchor: 'start' }),
  );
  return skhema(
    c2 + R2 + 34,
    yn + RY * 70 + 10,
    'Схема: вода переливается в другой цилиндрический сосуд',
    ch.join(''),
  );
}

/** Две кружки: hr = H1 / H2, wr = W1 / W2. */
export function risKruzhki(hr: number, wr: number): string {
  const R = 56;
  const H = 120;
  const R1 = mezhdu(wr >= 1 ? R : R * wr, 14, R);
  const R2 = mezhdu(wr >= 1 ? R / wr : R, 14, R);
  const H1 = mezhdu(hr >= 1 ? H : H * hr, 22, H);
  const H2 = mezhdu(hr >= 1 ? H / hr : H, 22, H);
  const yn = 30 + H;
  const c1 = 20 + R1;
  const c2 = c1 + R1 + 50 + R2;
  return skhema(
    c2 + R2 + 40,
    yn + 40,
    'Схема: две кружки цилиндрической формы',
    cilindrPx(c1, yn, R1, H1, { ruchka: true }) +
      cilindrPx(c2, yn, R2, H2, { ruchka: true }) +
      podpis(c1, yn + R1 * RY + 22, '1') +
      podpis(c2, yn + R2 * RY + 22, '2'),
  );
}

/** Сосуд-конус вершиной вниз, жидкость до доли высоты. */
export function risKonusSosud(dolya: number, dm: string): string {
  const cx = 120;
  const yv = 30;
  const yn = 210;
  const R = 90;
  const ry = R * 0.22;
  const yl = yn - (yn - yv) * dolya;
  const r = R * dolya;
  const tel =
    `<path d="M ${cx} ${yn} L ${cx - r} ${yl} A ${r} ${r * 0.22} 0 0 0 ${cx + r} ${yl} Z" fill="var(--chertezh-goluboy-svet)" stroke="none"/>` +
    ellips(cx, yl, r, r * 0.22, { tolshchina: 1.2, akcent: true }) +
    otrezok(cx - R, yv, cx, yn) +
    otrezok(cx + R, yv, cx, yn) +
    ellips(cx, yv, R, ry) +
    otrezok(cx, yv, cx, yn, { shtrih: true, tolshchina: 1 }) +
    podpis(cx + r + 10, yl + 5, dm, { anchor: 'start' });
  return skhema(260, 226, 'Схема: сосуд в форме конуса, жидкость налита до части высоты', tel);
}

/** Конус вершиной вверх: точка на образующей (3D-печать). */
export function risKonusPechat(r: number, dolya: number): string {
  const cx = 130;
  const yn = 200;
  const R = 90;
  const H = R * Math.sqrt(3);
  const yv = yn - mezhdu(H, 120, 160);
  const Hp = yn - yv;
  const ry = R * RY;
  const tx = cx + R * dolya;
  const ty = yv + Hp * dolya;
  const tel =
    dugaEllipsa(cx, yn, R, ry, true, { shtrih: true, tolshchina: 1 }) +
    dugaEllipsa(cx, yn, R, ry, false) +
    otrezok(cx - R, yn, cx, yv) +
    otrezok(cx + R, yn, cx, yv, { akcent: true, tolshchina: 2 }) +
    otrezok(cx, yv, cx, yn, { shtrih: true, tolshchina: 1 }) +
    otrezok(cx, yn, cx + R, yn, { tolshchina: 1.2 }) +
    tochka(tx, ty, true) +
    podpis(cx + R / 2, yn + 18, chS(r)) +
    podpis(cx + R - 26, yn - 8, '60°') +
    podpis(tx + 10, ty + 2, 'M', { anchor: 'start' });
  return skhema(270, yn + ry + 26, 'Схема: конус и точка смены цвета на образующей', tel);
}

/** Два шара: диаметры d1 и d2. */
export function risShary(d1: number, d2: number): string {
  const s = 150 / Math.max(d1, d2);
  const R1 = (d1 * s) / 2;
  const R2 = (d2 * s) / 2;
  const c1 = 20 + R1;
  const c2 = c1 + R1 + 30 + R2;
  const y = 20 + Math.max(R1, R2);
  const shar = (c: number, R: number, d: number): string =>
    krug(c, y, R) +
    dugaEllipsa(c, y, R, R * 0.25, false, { tolshchina: 1 }) +
    dugaEllipsa(c, y, R, R * 0.25, true, { shtrih: true, tolshchina: 1 }) +
    otrezok(c - R, y, c + R, y, { shtrih: true, tolshchina: 1 }) +
    podpis(c, R < 26 ? y - R - 8 : y - 6, chS(d));
  return skhema(
    c2 + R2 + 20,
    2 * y,
    'Схема: два шара из одного материала',
    shar(c1, R1, d1) + shar(c2, R2, d2),
  );
}

/* ── Многогранники ─────────────────────────────────────────────── */

export type Telo = 'kub' | 'prizma3' | 'prizma5' | 'prizma6' | 'tetraedr' | 'piramida4';

/**
 * Тело и плоскость через точки A, B, C на трёх рёбрах одной вершины:
 * плоскость отсекает от тела угол-тетраэдр.
 */
export function risSechenie(telo: Telo): string {
  const cx = 150;
  const R = 95;
  const r = R * 0.38;
  const piramida = telo === 'tetraedr' || telo === 'piramida4';
  const n =
    telo === 'kub' || telo === 'piramida4'
      ? 4
      : telo === 'prizma5'
        ? 5
        : telo === 'prizma6'
          ? 6
          : 3;
  const H = telo === 'kub' ? 2 * R * Math.sin(Math.PI / 4) * 0.95 : piramida ? 150 : 120;
  const yb = 210;
  const yt = yb - H;
  const nachalo =
    telo === 'kub'
      ? Math.PI / 4 + 0.25
      : n === 3
        ? Math.PI / 2 + 0.35
        : n === 5
          ? Math.PI / 2
          : Math.PI / 2 + 0.3;
  const osn: T2[] = [];
  for (let k = 0; k < n; k += 1) {
    const u = nachalo + (2 * Math.PI * k) / n;
    osn.push([cx + R * Math.cos(u), r * Math.sin(u)]);
  }
  const niz = osn.map(([x, y]): T2 => [x, yb + y]);
  const verh = osn.map(([x, y]): T2 => [x, yt + y]);
  const apex: T2 = [cx, yt];
  const vidna = (k: number): boolean => (osn[k]?.[1] ?? 0) > -1e-6;
  const xs = osn.map(([x]) => x);
  const kraynyaya = (k: number): boolean =>
    osn[k]?.[0] === Math.min(...xs) || osn[k]?.[0] === Math.max(...xs);
  const ch: string[] = [];
  const vv = (a: T2, b: T2, vid: boolean) =>
    ch.push(otrezok(a[0], a[1], b[0], b[1], vid ? {} : { shtrih: true, tolshchina: 1 }));
  for (let k = 0; k < n; k += 1) {
    const k2 = (k + 1) % n;
    const vidRebro = (vidna(k) || kraynyaya(k)) && (vidna(k2) || kraynyaya(k2));
    vv(niz[k] as T2, niz[k2] as T2, vidRebro);
    if (piramida) vv(niz[k] as T2, apex, vidna(k) || kraynyaya(k));
    else {
      vv(verh[k] as T2, verh[k2] as T2, true);
      vv(niz[k] as T2, verh[k] as T2, vidna(k) || kraynyaya(k));
    }
  }
  /* Вершина, у которой отсекают угол: передняя. */
  let fk = 0;
  for (let k = 1; k < n; k += 1) if ((osn[k]?.[1] ?? 0) > (osn[fk]?.[1] ?? 0)) fk = k;
  const V = (piramida ? niz[fk] : verh[fk]) as T2;
  const sos1 = (piramida ? niz[(fk + 1) % n] : verh[(fk + 1) % n]) as T2;
  const sos2 = (piramida ? niz[(fk + n - 1) % n] : verh[(fk + n - 1) % n]) as T2;
  const tretiy = (piramida ? apex : niz[fk]) as T2;
  const na = (a: T2, b: T2, t: number): T2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const A = na(V, sos2, 0.45);
  const B = na(V, sos1, 0.45);
  const C = na(V, tretiy, 0.4);
  ch.push(
    lomanaya([A, B, C], { zalivka: 'siniy', akcent: true, tolshchina: 1.4 }),
    tochka(...A, true),
    tochka(...B, true),
    tochka(...C, true),
    bukva(A[0] - 6, A[1] - 6, 'A', 'end'),
    bukva(B[0] + 6, B[1] - 6, 'B', 'start'),
    bukva(C[0] + 8, C[1] + 4, 'C', 'start'),
  );
  return skhema(
    300,
    yb + r + 16,
    'Схема: плоскость через три отмеченные точки отсекает угол многогранника',
    ch.join(''),
  );
}

/** Дом с двускатной крышей: длина a, ширина b, высота крыши h. */
export function risKryshaDoma(a: number, b: number, h: number): string {
  const s = Math.min(150 / a, 150 / b);
  const A = a * s;
  const Bd = b * s;
  const Hs = 70;
  const Hk = mezhdu(h * s, 30, 90);
  const o: T2 = [30, 30 + Hk + Hs + A * KY];
  /* Ширина b — по фасаду (x), длина a — вглубь (z). */
  const P = (x: number, y: number, z: number): T2 => pr(o, x, y, z);
  const tel =
    lomanaya([P(0, 0, 0), P(Bd, 0, 0), P(Bd, Hs, 0), P(0, Hs, 0)], { zalivka: 'fon' }) +
    lomanaya([P(Bd, 0, 0), P(Bd, 0, A), P(Bd, Hs, A), P(Bd, Hs, 0)], { zalivka: 'fon' }) +
    lomanaya([P(Bd / 2, Hs + Hk, 0), P(Bd, Hs, 0), P(Bd, Hs, A), P(Bd / 2, Hs + Hk, A)], {
      zalivka: 'siniy',
      akcent: true,
    }) +
    lomanaya(
      [P(0, Hs, 0), P(Bd / 2, Hs + Hk, 0), P(Bd / 2, Hs + Hk, A)],
      { tolshchina: 1.6 },
      false,
    ) +
    lomanaya([P(0, Hs, 0), P(Bd, Hs, 0), P(Bd / 2, Hs + Hk, 0)], { zalivka: 'fon' }) +
    otrezok(...P(Bd / 2, Hs, 0), ...P(Bd / 2, Hs + Hk, 0), { shtrih: true, tolshchina: 1 }) +
    podpis(...lab(P(Bd / 2, Hs, 0), 4, -Hk / 2 + 5), chS(h), { anchor: 'start' }) +
    podpis(...lab(P(Bd / 2, 0, 0), 0, 18), chS(b)) +
    podpis(...lab(P(Bd, 0, A / 2), 10, 12), chS(a), { anchor: 'start' });
  const [xe] = P(Bd, 0, A);
  return skhema(xe + 50, o[1] + 30, 'Схема: дом с двускатной крышей', tel);
}
