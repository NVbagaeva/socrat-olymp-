/**
 * База, №10 и №11: схемы к условиям — здания и транспортёр, лестница у
 * стены, фонарь и тень, шлагбаум, сосуды и тела. Чистые функции: числа
 * задачи → строка SVG, которая уходит в поле risunok (тренажёр, лист
 * генератора) и в блоки теории {vid: 'risunok'}.
 *
 * Схема, а не чертёж в масштабе: пропорции близки к настоящим, но
 * слишком плоское или вытянутое сжимается, чтобы схема читалась на
 * телефоне. Данные условия подписаны числами, искомое — оранжевым «?».
 * Цвета — только токены дизайн-системы (var(--chertezh-…),
 * var(--graph-axis)): тёмная тема и печать подменяют сами переменные.
 * Готовый SVG разбирается (razobratSvg): незакрытый тег — исключение,
 * такая задача в банк не попадёт.
 */

import { BUKVY, CHISLA } from '@/lib/risunki/shrifty.js';
import { razobratSvg } from './z12/chast1-ris';

const C = {
  liniya: 'var(--chertezh-liniya)',
  tekst: 'var(--chertezh-tekst)',
  akcent: 'var(--chertezh-akcent)',
  zalivka: 'var(--chertezh-zalivka-siniy)',
  voda: 'var(--chertezh-goluboy-svet)',
  zemlya: 'var(--graph-axis)',
  fon: 'var(--chertezh-fon)',
  reka: 'var(--chertezh-goluboy)',
} as const;

const px = (x: number): string => String(Math.round(x * 100) / 100);

/** Число на схеме: десятичная запятая. */
export const chS = (x: number): string => String(Math.round(x * 1000) / 1000).replace('.', ',');

export interface Stil {
  akcent?: boolean;
  shtrih?: boolean;
  tolshchina?: number;
  zalivka?: 'net' | 'siniy' | 'voda' | 'fon';
}

const zal = (s: Stil): string =>
  s.zalivka === 'siniy'
    ? C.zalivka
    : s.zalivka === 'voda'
      ? C.voda
      : s.zalivka === 'fon'
        ? C.fon
        : 'none';

const obvodka = (s: Stil): string =>
  `stroke="${s.akcent === true ? C.akcent : C.liniya}" stroke-width="${px(s.tolshchina ?? 1.6)}"` +
  `${s.shtrih === true ? ' stroke-dasharray="5 4"' : ''} stroke-linecap="round" stroke-linejoin="round"`;

export const otrezok = (x1: number, y1: number, x2: number, y2: number, s: Stil = {}): string =>
  `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}" ${obvodka(s)}/>`;

export const lomanaya = (
  t: readonly (readonly [number, number])[],
  s: Stil = {},
  zamknut = true,
): string =>
  `<${zamknut ? 'polygon' : 'polyline'} points="${t.map(([x, y]) => `${px(x)},${px(y)}`).join(' ')}" fill="${zal(s)}" ${obvodka(s)}/>`;

export const ellips = (cx: number, cy: number, rx: number, ry: number, s: Stil = {}): string =>
  `<ellipse cx="${px(cx)}" cy="${px(cy)}" rx="${px(rx)}" ry="${px(ry)}" fill="${zal(s)}" ${obvodka(s)}/>`;

/** Половина эллипса: верхняя (вверх = true) или нижняя дуга. */
export function dugaEllipsa(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  vverh: boolean,
  s: Stil = {},
): string {
  const d = `M ${px(cx - rx)} ${px(cy)} A ${px(rx)} ${px(ry)} 0 0 ${vverh ? 1 : 0} ${px(cx + rx)} ${px(cy)}`;
  return `<path d="${d}" fill="none" ${obvodka(s)}/>`;
}

export const tochka = (x: number, y: number, akcent = false): string =>
  `<circle cx="${px(x)}" cy="${px(y)}" r="2.8" fill="${akcent ? C.akcent : C.liniya}"/>`;

/** Подпись: число или «?» (искомое — акцентом). */
export function podpis(
  x: number,
  y: number,
  s: string,
  o: { anchor?: 'start' | 'middle' | 'end'; akcent?: boolean } = {},
): string {
  const akcent = o.akcent ?? s === '?';
  return `<text x="${px(x)}" y="${px(y)}" text-anchor="${o.anchor ?? 'middle'}" font-family="${CHISLA}" font-size="14"${akcent ? ' font-weight="700"' : ''} fill="${akcent ? C.akcent : C.tekst}">${s}</text>`;
}

/** Земля: линия со штриховкой снизу. */
export function zemlya(x1: number, x2: number, y: number): string {
  const sh: string[] = [];
  for (let x = x1 + 4; x < x2; x += 9) {
    sh.push(
      `<line x1="${px(x)}" y1="${px(y)}" x2="${px(x - 6)}" y2="${px(y + 6)}" stroke="${C.zemlya}" stroke-width="1"/>`,
    );
  }
  return `<line x1="${px(x1)}" y1="${px(y)}" x2="${px(x2)}" y2="${px(y)}" stroke="${C.zemlya}" stroke-width="1.6"/>${sh.join('')}`;
}

/** Размерная линия со стрелками-засечками и подписью посередине. */
export function razmer(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  s: string,
  o: { sdvig?: [number, number]; akcent?: boolean } = {},
): string {
  const [dx, dy] = o.sdvig ?? [0, -6];
  const dl = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / dl) * 4;
  const ny = ((x2 - x1) / dl) * 4;
  const st: Stil = { tolshchina: 1, akcent: o.akcent ?? s === '?' };
  return (
    otrezok(x1, y1, x2, y2, st) +
    otrezok(x1 - nx, y1 - ny, x1 + nx, y1 + ny, st) +
    otrezok(x2 - nx, y2 - ny, x2 + nx, y2 + ny, st) +
    podpis((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, s, { akcent: o.akcent ?? s === '?' })
  );
}

/** Готовый SVG: размеры, подпись для экранного диктора, проверка разметки. */
export function skhema(w: number, h: number, alt: string, telo: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" class="g3 skhema" data-engine="baza-skhema" viewBox="0 0 ${px(w)} ${px(h)}" width="${px(w)}" height="${px(h)}" role="img" aria-label="${alt}" style="max-width:100%;height:auto">` +
    `<title>${alt}</title>${telo}</svg>`;
  razobratSvg(svg);
  return svg;
}

/** Река (море): волнистая линия вдоль стороны участка. */
export function volna(x1: number, x2: number, y: number): string {
  const n = Math.max(2, Math.round((x2 - x1) / 18));
  const shag = (x2 - x1) / n;
  let d = `M ${px(x1)} ${px(y)}`;
  for (let i = 0; i < n; i += 1) {
    d += ` q ${px(shag / 4)} -5 ${px(shag / 2)} 0 t ${px(shag / 2)} 0`;
  }
  return `<path d="${d}" fill="none" stroke="${C.reka}" stroke-width="2"/>`;
}

/** Подпись-буква курсивом (h, l). */
export function bukva(
  x: number,
  y: number,
  s: string,
  anchor: 'start' | 'middle' | 'end' = 'middle',
): string {
  return `<text x="${px(x)}" y="${px(y)}" text-anchor="${anchor}" font-family="${BUKVY}" font-style="italic" font-size="15" fill="${C.tekst}">${s}</text>`;
}

/** Окружность. */
export const krug = (cx: number, cy: number, r: number, s: Stil = {}): string =>
  `<circle cx="${px(cx)}" cy="${px(cy)}" r="${px(r)}" fill="${zal(s)}" ${obvodka(s)}/>`;

/** Дуга окружности от угла u1 до u2 (градусы, против часовой, ось x вправо, y вверх). */
export function duga(
  cx: number,
  cy: number,
  r: number,
  u1: number,
  u2: number,
  s: Stil = {},
): string {
  const a = (u: number): [number, number] => [
    cx + r * Math.cos((u * Math.PI) / 180),
    cy - r * Math.sin((u * Math.PI) / 180),
  ];
  const [x1, y1] = a(u1);
  const [x2, y2] = a(u2);
  const bolshaya = u2 - u1 > 180 ? 1 : 0;
  return `<path d="M ${px(x1)} ${px(y1)} A ${px(r)} ${px(r)} 0 ${bolshaya} 0 ${px(x2)} ${px(y2)}" fill="none" ${obvodka(s)}/>`;
}

/** Стена со штриховкой с одной стороны (вертикальная). */
export function stena(x: number, y1: number, y2: number, vpravo = true): string {
  const sh: string[] = [];
  const z = vpravo ? 1 : -1;
  for (let y = y1 + 4; y < y2; y += 8) {
    sh.push(
      `<line x1="${px(x)}" y1="${px(y)}" x2="${px(x + 6 * z)}" y2="${px(y - 6)}" stroke="${C.zemlya}" stroke-width="1"/>`,
    );
  }
  return `<line x1="${px(x)}" y1="${px(y1)}" x2="${px(x)}" y2="${px(y2)}" stroke="${C.zemlya}" stroke-width="1.8"/>${sh.join('')}`;
}

/** Ограничить значение отрезком. */
export const mezhdu = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
