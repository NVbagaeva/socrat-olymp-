/**
 * Тангенс и котангенс: 8.O2.
 *
 * Известен $\operatorname{tg}\alpha$ — найти выражение, не находя
 * самого угла: однородная дробь (делим на $\cos\alpha$), однородное
 * выражение второй степени (делим на $\sin^2 + \cos^2 = 1$), сумма
 * тангенса и котангенса, $1/\cos^2$ и тангенс двойного угла.
 */

import { nice, round9 } from '../numbers';
import type { Rng } from '../rng';
import { d, paren } from '../tex';
import type { Draft, Prototype } from '../types';
import { podtip, shag } from './common';
import { cep } from './trig-preobr';

const TG = '\\operatorname{tg}';
const CTG = '\\operatorname{ctg}';

const ZNACHENIYA = [2, 3, 4, 5, -2, -3, -4, 0.5, -0.5, 0.2, 0.25, 1.5, -1.5, 2.5, -0.2];

function uslovie(tex: string, t: number): string {
  return `Найдите значение выражения $${tex}$, если $${TG}\\alpha = ${d(t)}$.`;
}

/** Угол с этим тангенсом — для независимого численного счёта. */
function alfa(t: number): { s: number; c: number } {
  const a = Math.atan(t);
  return { s: Math.sin(a), c: Math.cos(a) };
}

/** Коэффициент перед функцией: 1 и −1 пишутся знаком. */
function k(x: number, first: boolean): string {
  const sign = x < 0 ? '-' : first ? '' : '+';
  const abs = Math.abs(x);
  const num = abs === 1 ? '' : String(abs);
  return first ? `${sign}${num}` : ` ${sign} ${num}`;
}

/** Ненулевое целое из отрезка. */
function nz(r: Rng, a: number, b: number): number {
  const x = r.int(a, b);
  return x === 0 ? 1 : x;
}

function ok(x: number): boolean {
  return Number.isFinite(x) && nice(x, 2) && Math.abs(x) < 1000;
}

export const P8O2: Prototype = {
  id: '8.O2',
  group: 'III',
  nazvanie: 'Тангенс и котангенс: выражение через $\\operatorname{tg}\\alpha$',
  podtipy: [
    /* (a sin + b cos) / (p sin + q cos): делим на cos α. */
    podtip('drob', 'base', (r): Draft | null => {
      const t = r.pick(ZNACHENIYA);
      const a = nz(r, -9, 9);
      const b = nz(r, -9, 9);
      const p = nz(r, -9, 9);
      const q = nz(r, -9, 9);
      const top = round9(a * t + b);
      const bot = round9(p * t + q);
      if (bot === 0 || top === 0) return null;
      const ans = round9(top / bot);
      if (!ok(ans)) return null;
      const tex = `\\dfrac{${k(a, true)}\\sin\\alpha${k(b, false)}\\cos\\alpha}{${k(p, true)}\\sin\\alpha${k(q, false)}\\cos\\alpha}`;
      const posle = `\\dfrac{${k(a, true)}${TG}\\alpha${k(b, false)}${Math.abs(b) === 1 ? '1' : ''}}{${k(p, true)}${TG}\\alpha${k(q, false)}${Math.abs(q) === 1 ? '1' : ''}}`;
      const x = alfa(t);
      return {
        uslovie: uslovie(tex, t),
        otvet: ans,
        razbor: [
          shag(
            `Делим числитель и знаменатель на $\\cos\\alpha$ — он не ноль, раз тангенс существует. Получается $\\dfrac{\\sin\\alpha}{\\cos\\alpha} = ${TG}\\alpha$`,
            cep([tex, posle]),
          ),
          shag(
            `Подставляем $${TG}\\alpha = ${d(t)}$`,
            cep([
              `\\dfrac{${a} \\cdot ${paren(t)} ${b < 0 ? '-' : '+'} ${Math.abs(b)}}{${p} \\cdot ${paren(t)} ${q < 0 ? '-' : '+'} ${Math.abs(q)}}`,
              `\\dfrac{${d(top)}}{${d(bot)}}`,
              d(ans),
            ]),
          ),
        ],
        proverka: (a * x.s + b * x.c) / (p * x.s + q * x.c),
        signature: `${t}:${a}:${b}:${p}:${q}`,
        params: { t, a, b, p, q, form: 'drob' },
      };
    }),
    /* c(tg α + ctg α): ctg = 1 / tg. */
    podtip('summa', 'base', (r) => {
      const t = r.pick(ZNACHENIYA);
      const c = r.int(1, 12);
      const plus = r.int(0, 1) === 0;
      const sum = round9(t + (plus ? 1 : -1) / t);
      const ans = round9(c * sum);
      if (!ok(ans) || ans === 0) return null;
      const kk = c === 1 ? '' : String(c);
      const op = plus ? '+' : '-';
      const tex = `${kk}(${TG}\\alpha ${op} ${CTG}\\alpha)`;
      const x = alfa(t);
      return {
        uslovie: uslovie(tex, t),
        otvet: ans,
        razbor: [
          shag(
            `Котангенс — обратное к тангенсу число: $${CTG}\\alpha = \\dfrac{1}{${TG}\\alpha} = \\dfrac{1}{${d(t)}} = ${d(round9(1 / t))}$`,
            cep([`${CTG}\\alpha`, `\\dfrac{1}{${d(t)}}`, d(round9(1 / t))]),
          ),
          shag(
            'Подставляем',
            cep([
              `${kk}${kk === '' ? '' : ' \\cdot '}\\left(${d(t)} ${op} ${paren(round9(1 / t))}\\right)`,
              ...(kk === '' ? [] : [`${kk} \\cdot ${paren(sum)}`]),
              d(ans),
            ]),
          ),
        ],
        proverka: c * (x.s / x.c + (plus ? 1 : -1) * (x.c / x.s)),
        signature: `${t}:${op}:${c}`,
        params: { t, c, form: `summa${op}` },
      };
    }),
    /* c / cos²α = c(1 + tg²α); c / sin²α = c(1 + ctg²α). */
    podtip('kos', 'advanced', (r) => {
      const t = r.pick(ZNACHENIYA);
      const c = r.int(1, 15);
      const sin = r.int(0, 1) === 0;
      const sq = round9(sin ? 1 + 1 / (t * t) : 1 + t * t);
      const ans = round9(c * sq);
      if (!ok(ans)) return null;
      const f = sin ? '\\sin' : '\\cos';
      const tex = `\\dfrac{${c}}{${f}^2\\alpha}`;
      const ct = round9(1 / t);
      const x = alfa(t);
      const tozhd = sin
        ? `1 + ${CTG}^2\\alpha = \\dfrac{1}{\\sin^2\\alpha}`
        : `1 + ${TG}^2\\alpha = \\dfrac{1}{\\cos^2\\alpha}`;
      return {
        uslovie: uslovie(tex, t),
        otvet: ans,
        razbor: [
          shag(
            `Делим основное тождество $\\sin^2\\alpha + \\cos^2\\alpha = 1$ на $${f}^2\\alpha$: получаем $${tozhd}$${sin ? `, а $${CTG}\\alpha = \\dfrac{1}{${TG}\\alpha} = ${d(ct)}$` : ''}`,
            cep([tex, `${c}\\left(1 + ${sin ? CTG : TG}^2\\alpha\\right)`]),
          ),
          shag(
            'Подставляем',
            cep([
              `${c}\\left(1 + ${paren(sin ? ct : t)}^2\\right)`,
              `${c} \\cdot ${d(sq)}`,
              d(ans),
            ]),
          ),
        ],
        proverka: c / (sin ? x.s : x.c) ** 2,
        signature: `${t}:${sin ? 's' : 'c'}:${c}`,
        params: { t, c, form: sin ? 'sin2' : 'cos2' },
      };
    }),
    /* a sin² + b sin cos + c cos²: делим на sin² + cos² = 1, потом на cos². */
    podtip('odnorodnoe', 'advanced', (r) => {
      const t = r.pick(ZNACHENIYA);
      const a = nz(r, -6, 6);
      const b = nz(r, -6, 6);
      const c = nz(r, -6, 6);
      const top = round9(a * t * t + b * t + c);
      const bot = round9(t * t + 1);
      const ans = round9(top / bot);
      if (!ok(ans) || ans === 0) return null;
      const tex = `${k(a, true)}\\sin^2\\alpha${k(b, false)}\\sin\\alpha\\cos\\alpha${k(c, false)}\\cos^2\\alpha`;
      const x = alfa(t);
      return {
        uslovie: uslovie(tex, t),
        otvet: ans,
        razbor: [
          shag(
            `Запишем выражение дробью со знаменателем $1 = \\sin^2\\alpha + \\cos^2\\alpha$ и разделим числитель и знаменатель на $\\cos^2\\alpha$ — всё выразится через тангенс`,
            cep([
              tex,
              `\\dfrac{${tex}}{\\sin^2\\alpha + \\cos^2\\alpha}`,
              `\\dfrac{${k(a, true)}${TG}^2\\alpha${k(b, false)}${TG}\\alpha${k(c, false)}${Math.abs(c) === 1 ? '1' : ''}}{${TG}^2\\alpha + 1}`,
            ]),
          ),
          shag(
            `Подставляем $${TG}\\alpha = ${d(t)}$`,
            cep([
              `\\dfrac{${a} \\cdot ${paren(t)}^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)} \\cdot ${paren(t)} ${c < 0 ? '-' : '+'} ${Math.abs(c)}}{${paren(t)}^2 + 1}`,
              `\\dfrac{${d(top)}}{${d(bot)}}`,
              d(ans),
            ]),
          ),
        ],
        proverka: a * x.s * x.s + b * x.s * x.c + c * x.c * x.c,
        signature: `${t}:${a}:${b}:${c}`,
        params: { t, a, b, c, form: 'odnorodnoe' },
      };
    }),
    /* c · tg 2α = c · 2tg α / (1 − tg²α). */
    podtip('dvoynoy', 'advanced', (r) => {
      const t = r.pick(ZNACHENIYA);
      if (Math.abs(t) === 1) return null;
      const c = r.int(1, 15);
      const top = round9(2 * t);
      const bot = round9(1 - t * t);
      const ans = round9((c * top) / bot);
      if (!ok(ans)) return null;
      const kk = c === 1 ? '' : String(c);
      const tex = `${kk}${TG}2\\alpha`;
      const x = alfa(t);
      return {
        uslovie: uslovie(tex, t),
        otvet: ans,
        razbor: [
          shag(
            `Тангенс двойного угла: $${TG}2\\alpha = \\dfrac{\\sin2\\alpha}{\\cos2\\alpha} = \\dfrac{2\\sin\\alpha\\cos\\alpha}{\\cos^2\\alpha - \\sin^2\\alpha}$. Делим на $\\cos^2\\alpha$`,
            cep([`${TG}2\\alpha`, `\\dfrac{2${TG}\\alpha}{1 - ${TG}^2\\alpha}`]),
          ),
          shag(
            `Подставляем $${TG}\\alpha = ${d(t)}$`,
            cep([
              `${kk}${kk === '' ? '' : ' \\cdot '}\\dfrac{2 \\cdot ${paren(t)}}{1 - ${paren(t)}^2}`,
              `${kk}${kk === '' ? '' : ' \\cdot '}\\dfrac{${d(top)}}{${d(bot)}}`,
              d(ans),
            ]),
          ),
        ],
        proverka: (c * 2 * x.s * x.c) / (x.c * x.c - x.s * x.s),
        signature: `${t}:${c}`,
        params: { t, c, form: 'dvoynoy' },
      };
    }),
  ],
};
