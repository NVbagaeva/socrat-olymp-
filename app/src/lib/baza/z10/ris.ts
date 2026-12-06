/**
 * База, №10 «Прикладная планиметрия»: схемы условий. Каждая функция —
 * числа задачи → SVG (lib/baza/skhema.ts). Подпись — число из условия
 * или «?» у искомого; null — величину на схеме не подписывать.
 */

import {
  bukva,
  chS,
  duga,
  krug,
  lomanaya,
  mezhdu,
  otrezok,
  podpis,
  razmer,
  skhema,
  stena,
  tochka,
  volna,
  zemlya,
} from '../skhema';

export type Metka = number | '?' | null;
const m = (x: Metka): string => (x === '?' ? '?' : x === null ? '' : chS(x));
type T2 = [number, number];
const pryam = (x: number, y: number, w: number, h: number): T2[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/* ── Участки и комнаты ─────────────────────────────────────────── */

export interface OpciiUchastka {
  /** Река вдоль нижней (длинной) стороны. */
  reka?: boolean;
  /** Проезд шириной g в нижней стороне. */
  proezd?: number;
  /** Забор, отделяющий квадрат со стороной, равной короткой стороне. */
  delenie?: boolean;
  /** Квадрат со стороной s в левом верхнем углу (вольер, участок). */
  kvadrat?: number;
  /** Дом c × e внутри участка. */
  dom?: [number, number];
}

/** Прямоугольный участок a × b (a — по горизонтали). */
export function risUchastok(a: number, b: number, o: OpciiUchastka = {}): string {
  const s = Math.min(240 / a, 140 / b);
  const W = a * s;
  const H = b * s;
  const x0 = 46;
  const y0 = 24;
  const ch: string[] = [];
  if (o.proezd !== undefined) {
    const g = mezhdu(o.proezd * s, 18, W / 3);
    const gx = x0 + W / 2 - g / 2;
    ch.push(
      lomanaya(
        [
          [gx, y0 + H],
          [x0, y0 + H],
          [x0, y0],
          [x0 + W, y0],
          [x0 + W, y0 + H],
          [gx + g, y0 + H],
        ],
        { zalivka: 'siniy' },
        false,
      ),
      otrezok(gx, y0 + H, gx + g, y0 + H, { shtrih: true, akcent: true, tolshchina: 1.4 }),
      podpis(gx + g / 2, y0 + H - 7, chS(o.proezd)),
    );
  } else if (o.reka === true) {
    ch.push(
      lomanaya(
        [
          [x0, y0 + H],
          [x0, y0],
          [x0 + W, y0],
          [x0 + W, y0 + H],
        ],
        { zalivka: 'siniy' },
        false,
      ),
      otrezok(x0, y0 + H, x0 + W, y0 + H, { shtrih: true, tolshchina: 1 }),
      volna(x0 - 20, x0 + W + 20, y0 + H + 8),
    );
  } else {
    ch.push(lomanaya(pryam(x0, y0, W, H), { zalivka: 'siniy' }));
  }
  if (o.delenie === true) {
    const k = Math.min(a, b) * s;
    if (a >= b) ch.push(otrezok(x0 + k, y0, x0 + k, y0 + H, { akcent: true }));
    else ch.push(otrezok(x0, y0 + k, x0 + W, y0 + k, { akcent: true }));
  }
  if (o.kvadrat !== undefined) {
    const k = o.kvadrat * s;
    ch.push(
      lomanaya(
        [
          [x0, y0 + k],
          [x0 + k, y0 + k],
          [x0 + k, y0],
        ],
        { akcent: true },
        false,
      ),
      podpis(x0 + k + 6, y0 + k / 2 + 5, chS(o.kvadrat), { anchor: 'start' }),
    );
  }
  if (o.dom !== undefined) {
    const [c, e] = o.dom;
    const cw = mezhdu(c * s, 22, W * 0.4);
    const chh = mezhdu(e * s, 18, H * 0.5);
    const dx = x0 + W - 14 - cw;
    const dy = y0 + 14;
    ch.push(
      lomanaya(pryam(dx, dy, cw, chh), { zalivka: 'fon', akcent: true }),
      podpis(dx + cw / 2, dy + chh + 15, chS(c)),
      podpis(dx - 5, dy + chh / 2 + 5, chS(e), { anchor: 'end' }),
    );
  }
  const niz = o.reka === true ? 30 : 18;
  ch.push(
    razmer(x0, y0 + H + niz, x0 + W, y0 + H + niz, chS(a), { sdvig: [0, 17] }),
    razmer(x0 + W + 14, y0, x0 + W + 14, y0 + H, chS(b), { sdvig: [16, 5] }),
  );
  return skhema(x0 + W + 54, y0 + H + niz + 30, 'Схема: прямоугольный участок', ch.join(''));
}

/** Комната на плане: размеры или указанная площадь. */
export function risKomnata(a: number, b: number): string {
  const s = Math.min(200 / a, 130 / b);
  const W = a * s;
  const H = b * s;
  const x0 = 40;
  const y0 = 30;
  const telo =
    lomanaya(pryam(x0, y0, W, H), { zalivka: 'siniy' }) +
    podpis(x0 + W / 2, y0 - 9, chS(a)) +
    podpis(x0 - 8, y0 + H / 2 + 5, chS(b), { anchor: 'end' });
  return skhema(x0 + W + 30, y0 + H + 20, 'План прямоугольной комнаты', telo);
}

/**
 * План квартиры, тип 1: сверху кухня (kw × kh) и комната (длина L), снизу
 * санузел (s × s) и коридор.
 */
export function risKvartira1(kw: number, kh: number, L: number, su: number): string {
  const s = 230 / (kw + L);
  const x0 = 46;
  const y0 = 30;
  const KW = kw * s;
  const KH = kh * s;
  const LL = L * s;
  const SU = su * s;
  const telo =
    lomanaya(pryam(x0, y0, KW, KH), { zalivka: 'fon' }) +
    lomanaya(pryam(x0 + KW, y0, LL, KH), { zalivka: 'fon' }) +
    lomanaya(pryam(x0, y0 + KH, SU, SU), { zalivka: 'fon' }) +
    lomanaya(pryam(x0 + SU, y0 + KH, KW + LL - SU, SU), { zalivka: 'siniy', akcent: true }) +
    podpis(x0 + KW / 2, y0 - 8, chS(kw)) +
    podpis(x0 + KW + LL / 2, y0 - 8, chS(L)) +
    podpis(x0 - 6, y0 + KH / 2 + 5, chS(kh), { anchor: 'end' }) +
    podpis(x0 - 6, y0 + KH + SU / 2 + 5, chS(su), { anchor: 'end' }) +
    podpis(x0 + SU / 2, y0 + KH + SU + 16, chS(su)) +
    podpis(x0 + SU + (KW + LL - SU) / 2, y0 + KH + SU / 2 + 5, '?');
  return skhema(
    x0 + KW + LL + 24,
    y0 + KH + SU + 26,
    'План квартиры: кухня, комната, санузел и коридор',
    telo,
  );
}

/**
 * План квартиры, тип 2: сверху кухня, первая и вторая комнаты (высота
 * ряда h), снизу санузел (suw × suh) и коридор длины kor.
 */
export function risKvartira2(
  kw: number,
  h: number,
  r2: number,
  suw: number,
  suh: number,
  kor: number,
): string {
  const vsego = suw + kor;
  const r1 = vsego - kw - r2;
  const s = 260 / vsego;
  const x0 = 46;
  const y0 = 30;
  const H = h * s;
  const SH = suh * s;
  const telo =
    lomanaya(pryam(x0, y0, kw * s, H), { zalivka: 'fon' }) +
    lomanaya(pryam(x0 + kw * s, y0, r1 * s, H), { zalivka: 'siniy', akcent: true }) +
    lomanaya(pryam(x0 + (kw + r1) * s, y0, r2 * s, H), { zalivka: 'fon' }) +
    lomanaya(pryam(x0, y0 + H, suw * s, SH), { zalivka: 'fon' }) +
    lomanaya(pryam(x0 + suw * s, y0 + H, kor * s, SH), { zalivka: 'fon' }) +
    podpis(x0 + (kw * s) / 2, y0 - 8, chS(kw)) +
    podpis(x0 + (kw + r1 + r2 / 2) * s, y0 - 8, chS(r2)) +
    podpis(x0 + (kw + r1 / 2) * s, y0 + H / 2 + 5, '?') +
    podpis(x0 - 6, y0 + H / 2 + 5, chS(h), { anchor: 'end' }) +
    podpis(x0 - 6, y0 + H + SH / 2 + 5, chS(suh), { anchor: 'end' }) +
    podpis(x0 + (suw * s) / 2, y0 + H + SH + 16, chS(suw)) +
    podpis(x0 + (suw + kor / 2) * s, y0 + H + SH + 16, chS(kor));
  return skhema(
    x0 + vsego * s + 24,
    y0 + H + SH + 26,
    'План квартиры: кухня, две комнаты, санузел и коридор',
    telo,
  );
}

/** Два соседних участка и общий круглый пруд на границе. */
export function risPrud(a: number, b: number): string {
  const s = Math.min(130 / a, 130 / b);
  const W = a * s;
  const H = b * s;
  const x0 = 30;
  const y0 = 30;
  const r = Math.min(W, H) * 0.28;
  const telo =
    lomanaya(pryam(x0, y0, 2 * W, H), { zalivka: 'siniy' }) +
    otrezok(x0 + W, y0, x0 + W, y0 + H) +
    krug(x0 + W, y0 + H / 2, r, { zalivka: 'voda', akcent: true }) +
    otrezok(x0 + W, y0 + H / 2 - r, x0 + W, y0 + H / 2 + r, { shtrih: true, tolshchina: 1.4 }) +
    podpis(x0 + W / 2, y0 - 8, chS(a)) +
    podpis(x0 - 6, y0 + H / 2 + 5, chS(b), { anchor: 'end' });
  return skhema(x0 + 2 * W + 24, y0 + H + 20, 'Схема: два участка с общим круглым прудом', telo);
}

/* ── Теорема Пифагора ──────────────────────────────────────────── */

/** Экран с диагональю. */
export function risEkran(w: Metka, h: Metka, d: Metka, chisla: { w: number; h: number }): string {
  const s = Math.min(220 / chisla.w, 140 / chisla.h);
  const W = chisla.w * s;
  const H = chisla.h * s;
  const x0 = 40;
  const y0 = 20;
  const telo =
    lomanaya(pryam(x0, y0, W, H), { zalivka: 'siniy', tolshchina: 2.4 }) +
    otrezok(x0, y0, x0 + W, y0 + H, { akcent: d === '?', tolshchina: 1.8 }) +
    podpis(x0 + W / 2 + 6, y0 + H / 2 - 8, m(d), { anchor: 'start' }) +
    podpis(x0 + W / 2, y0 + H + 18, m(w)) +
    podpis(x0 - 8, y0 + H / 2 + 5, m(h), { anchor: 'end' });
  return skhema(x0 + W + 30, y0 + H + 30, 'Схема: прямоугольный экран и его диагональ', telo);
}

/** Пожарная лестница у стены дома. */
export function risLestnica(
  x: Metka,
  h: Metka,
  L: Metka,
  chisla: { x: number; h: number },
): string {
  const gy = 200;
  const s = Math.min(165 / chisla.h, 190 / chisla.x);
  const X = mezhdu(chisla.x * s, 36, 190);
  const Hh = mezhdu(chisla.h * s, 60, 165);
  const xw = 40 + X;
  const dl = Math.hypot(X, Hh);
  const nx = (Hh / dl) * 5;
  const ny = (X / dl) * 5;
  const perek: string[] = [];
  for (let k = 1; k < 9; k += 1) {
    const px = xw - X + (X * k) / 9;
    const py = gy - (Hh * k) / 9;
    perek.push(otrezok(px - nx, py + ny, px + nx, py - ny, { tolshchina: 1.2 }));
  }
  const telo =
    zemlya(16, xw + 30, gy) +
    stena(xw + 2, gy - 190, gy) +
    otrezok(xw - X, gy, xw, gy - Hh, { akcent: L === '?', tolshchina: 3 }) +
    perek.join('') +
    razmer(xw - X, gy + 18, xw, gy + 18, m(x), { sdvig: [0, 17] }) +
    razmer(xw - 14, gy, xw - 14, gy - Hh, m(h), { sdvig: [-14, 5] }) +
    podpis(xw - X / 2 - 12, gy - Hh / 2 - 4, m(L), { anchor: 'end' });
  return skhema(xw + 40, gy + 44, 'Схема: пожарная лестница у стены дома', telo);
}

/** Провод от верхушки столба к стене дома. */
export function risProvod(
  H: Metka,
  h: Metka,
  d: Metka,
  L: Metka,
  chisla: { H: number; h: number; d: number },
): string {
  const gy = 190;
  const sy = 150 / chisla.H;
  const D = mezhdu(chisla.d * 12, 150, 220);
  const xs = 60;
  const xd = xs + D;
  const Hs = 150;
  const Hd = mezhdu(chisla.h * sy, 16, 130);
  const telo =
    zemlya(20, xd + 30, gy) +
    otrezok(xs, gy, xs, gy - Hs, { tolshchina: 4 }) +
    stena(xd, gy - 175, gy) +
    otrezok(xs, gy - Hs, xd, gy - Hd, { akcent: L === '?', tolshchina: 2.2 }) +
    tochka(xs, gy - Hs) +
    tochka(xd, gy - Hd) +
    podpis(xs - 10, gy - Hs / 2 + 5, m(H), { anchor: 'end' }) +
    podpis(xd - 8, gy - Hd / 2 + 5, m(h), { anchor: 'end' }) +
    podpis((xs + xd) / 2 + 4, gy - (Hs + Hd) / 2 - 10, m(L)) +
    podpis((xs + xd) / 2, gy + 20, m(d));
  return skhema(xd + 44, gy + 30, 'Схема: провод от столба к дому', telo);
}

/** Два здания и транспортёр между верхними точками креплений. */
export function risZdaniya(d: number, h1: number, h2: number): string {
  const gy = 175;
  const bw = 40;
  const D = mezhdu(d * 8, 130, 200);
  const H1 = 130;
  const H2 = mezhdu((h2 * 130) / h1, 18, 112);
  const xL0 = 60;
  const xL1 = xL0 + bw;
  const xR0 = xL1 + D;
  const xR1 = xR0 + bw;
  const W = xR1 + 60;
  const telo =
    zemlya(20, W - 20, gy) +
    lomanaya(pryam(xL0, gy - H1, bw, H1), { zalivka: 'siniy' }) +
    lomanaya(pryam(xR0, gy - H2, bw, H2), { zalivka: 'siniy' }) +
    otrezok(xL1, gy - H1, xR0, gy - H2, { akcent: true, tolshchina: 3 }) +
    tochka(xL1, gy - H1) +
    tochka(xR0, gy - H2) +
    razmer(xL1, gy + 20, xR0, gy + 20, chS(d), { sdvig: [0, 18] }) +
    razmer(xL0 - 16, gy, xL0 - 16, gy - H1, chS(h1), { sdvig: [-18, 5] }) +
    razmer(xR1 + 16, gy, xR1 + 16, gy - H2, chS(h2), { sdvig: [20, 5] }) +
    podpis((xL1 + xR0) / 2, gy - (H1 + H2) / 2 - 12, '?');
  return skhema(W, gy + 48, 'Схема: два здания и транспортёр между ними', telo);
}

/* ── Подобные треугольники ─────────────────────────────────────── */

/** Детская горка: столб посередине. */
export function risGorka(h: Metka, l: Metka): string {
  const x0 = 30;
  const gy = 150;
  const W = 240;
  const H = 110;
  const telo =
    lomanaya(
      [
        [x0, gy],
        [x0 + W, gy],
        [x0 + W, gy - H],
      ],
      { zalivka: 'siniy', tolshchina: 2.2 },
    ) +
    otrezok(x0 + W / 2, gy, x0 + W / 2, gy - H / 2, { akcent: l === '?', tolshchina: 2.4 }) +
    bukva(x0 + W + 8, gy - H / 2 + 5, 'h', 'start') +
    podpis(x0 + W + 22, gy - H / 2 + 5, h === null ? '' : `= ${m(h)}`, { anchor: 'start' }) +
    bukva(x0 + W / 2 + 7, gy - H / 4 + 5, 'l', 'start') +
    (l === '?' ? '' : podpis(x0 + W / 2 + 18, gy - H / 4 + 5, `= ${m(l)}`, { anchor: 'start' }));
  return skhema(x0 + W + 80, gy + 14, 'Схема: детская горка и столб посередине', telo);
}

/** Фонарь на столбе, человек и его тень. */
export function risFonar(
  H: Metka,
  h: Metka,
  d: Metka,
  tn: Metka,
  chisla: { H: number; h: number; d: number; t: number },
): string {
  const gy = 190;
  /* Схема: высота фонаря и длины по земле — каждая в своём масштабе,
     рост человека — по лучу от фонаря, чтобы треугольники остались
     подобными. */
  const Xp = 56;
  const Hp = 140;
  const vsego = chisla.d + chisla.t;
  const T = mezhdu((260 * chisla.t) / vsego, 50, 150);
  const D = 260 - T;
  const Xm = Xp + D;
  const Xt = Xm + T;
  const Hm = (Hp * T) / (D + T);
  const telo =
    zemlya(20, Xt + 40, gy) +
    otrezok(Xp, gy, Xp, gy - Hp, { tolshchina: 4 }) +
    otrezok(Xp, gy - Hp, Xt, gy, { shtrih: true, tolshchina: 1.2 }) +
    tochka(Xp, gy - Hp, true) +
    otrezok(Xm, gy, Xm, gy - Hm, { tolshchina: 4, akcent: h === '?' }) +
    tochka(Xm, gy - Hm) +
    razmer(Xp, gy + 18, Xm, gy + 18, m(d), { sdvig: [0, 17] }) +
    razmer(Xm, gy + 18, Xt, gy + 18, m(tn), { sdvig: [0, 17] }) +
    razmer(Xp - 22, gy, Xp - 22, gy - Hp, m(H), { sdvig: [-16, 5] }) +
    podpis(Xm - 9, gy - Hm / 2 + 5, m(h), { anchor: 'end' });
  return skhema(Xt + 50, gy + 44, 'Схема: фонарь на столбе, человек и его тень', telo);
}

/** Колодец с «журавлём»: рычаг на опоре. */
export function risZhuravl(a: number, b: number): string {
  const L = 250;
  const ap = mezhdu((L * a) / (a + b), 50, 110);
  const bp = L - ap;
  const ug = (22 * Math.PI) / 180;
  const Xp = 40 + ap * Math.cos(ug);
  const gy = 200;
  const yp = 130;
  const Ax = Xp - ap * Math.cos(ug);
  const Ay = yp + ap * Math.sin(ug);
  const Bx = Xp + bp * Math.cos(ug);
  const By = yp - bp * Math.sin(ug);
  const telo =
    zemlya(10, Bx + 40, gy) +
    otrezok(Xp, yp, Xp, gy, { tolshchina: 4 }) +
    otrezok(Ax, Ay, Bx, By, { tolshchina: 4 }) +
    tochka(Xp, yp) +
    otrezok(Bx, By, Bx, gy - 40, { tolshchina: 1 }) +
    lomanaya(
      [
        [Bx - 8, gy - 40],
        [Bx + 8, gy - 40],
        [Bx + 6, gy - 24],
        [Bx - 6, gy - 24],
      ],
      { zalivka: 'siniy' },
    ) +
    podpis((Ax + Xp) / 2 - 6, (Ay + yp) / 2 - 8, chS(a), { anchor: 'end' }) +
    podpis((Bx + Xp) / 2 - 6, (By + yp) / 2 - 10, chS(b), { anchor: 'end' });
  return skhema(Bx + 50, gy + 14, 'Схема: колодец с журавлём', telo);
}

/* ── Окружность ────────────────────────────────────────────────── */

/** Колесо с n спицами; угол между соседними — акцентом. */
export function risKoleso(n: number, ugol: Metka): string {
  const c = 110;
  const R = 80;
  const sp: string[] = [];
  for (let k = 0; k < n; k += 1) {
    const u = 90 + (360 * k) / n;
    sp.push(
      otrezok(c, c, c + R * Math.cos((u * Math.PI) / 180), c - R * Math.sin((u * Math.PI) / 180), {
        tolshchina: 1.4,
        akcent: k < 2,
      }),
    );
  }
  const u2 = 90 + 360 / n;
  const rd = Math.max(18, Math.min(40, 600 / n));
  const um = ((90 + u2) / 2) * (Math.PI / 180);
  const telo =
    krug(c, c, R + 6, { tolshchina: 4 }) +
    krug(c, c, R, { tolshchina: 1.2 }) +
    sp.join('') +
    krug(c, c, 6, { zalivka: 'siniy' }) +
    duga(c, c, rd, 90, u2, { akcent: true, tolshchina: 1.4 }) +
    podpis(c + (rd + 14) * Math.cos(um), c - (rd + 14) * Math.sin(um) + 5, m(ugol));
  return skhema(2 * c, 2 * c, 'Схема: колесо со спицами', telo);
}

/* ── Средняя линия ─────────────────────────────────────────────── */

/** Перила лестницы и столб посередине: трапеция с вертикальными сторонами. */
export function risPerila(h1: Metka, h2: Metka, l: Metka): string {
  const gy = 210;
  const x1 = 50;
  const x2 = 270;
  const H1 = 50;
  const H2 = 92;
  const podx = (x: number): number => gy - ((x - x1) / (x2 - x1)) * 70;
  const perx = (x: number): number => podx(x) - H1 - ((x - x1) / (x2 - x1)) * (H2 - H1);
  const stup: T2[] = [];
  for (let k = 0; k <= 6; k += 1) {
    const x = x1 + ((x2 - x1) * k) / 6;
    stup.push([x, podx(x)]);
    if (k < 6) stup.push([x + (x2 - x1) / 6, podx(x)]);
  }
  const xm = (x1 + x2) / 2;
  const telo =
    lomanaya(stup, { tolshchina: 1.2 }, false) +
    otrezok(x1, podx(x1), x2, podx(x2), { shtrih: true, tolshchina: 1 }) +
    otrezok(x1, podx(x1), x1, perx(x1), { tolshchina: 2.4 }) +
    otrezok(x2, podx(x2), x2, perx(x2), { tolshchina: 2.4 }) +
    otrezok(x1, perx(x1), x2, perx(x2), { tolshchina: 3 }) +
    otrezok(xm, podx(xm), xm, perx(xm), { akcent: l === '?', tolshchina: 2.4 }) +
    podpis(x1 - 8, podx(x1) - H1 / 2 + 5, m(h1), { anchor: 'end' }) +
    podpis(x2 + 8, podx(x2) - H2 / 2 + 5, m(h2), { anchor: 'start' }) +
    podpis(xm + 8, (podx(xm) + perx(xm)) / 2 + 5, m(l), { anchor: 'start' });
  return skhema(330, gy + 16, 'Схема: перила лестницы и столб посередине', telo);
}
