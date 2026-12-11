/**
 * Главы теории №14 по страницам. Глава «Тригонометрические уравнения»
 * одной страницей весила 5,9 МБ (поисковик читает первые 2 МБ), поэтому
 * её пункты 3.0–3.12 разложены на четыре страницы. Тексты не меняются —
 * content/teoriya14.ts; старые ссылки #t-p… на пункты оболочка теории
 * переводит на нужную страницу (пункты — подпункты содержания).
 */

import { GLAVY_14 } from '@/content/teoriya14';
import type { Glava14 } from '@/lib/zadanie14/teoriyaTipy';

const CHASTI_TRIG: { id: string; title: string; ot: number; do: number }[] = [
  { id: 'trig', title: 'Тригонометрические уравнения: окружность и функции', ot: 0, do: 3 },
  {
    id: 'serii-i-otbor',
    title: 'Тригонометрические уравнения: серии и отбор корней',
    ot: 4,
    do: 6,
  },
  { id: 'formuly', title: 'Тригонометрические уравнения: формулы и замена', ot: 7, do: 9 },
  {
    id: 'metody',
    title: 'Тригонометрические уравнения: однородные и вспомогательный угол',
    ot: 10,
    do: 99,
  },
];

/* Номер пункта из id «t-p05-…». */
function nomer(id: string): number {
  return Number(/^t-p(\d+)/.exec(id)?.[1] ?? -1);
}

export const GLAVY_14_STRANICY: Glava14[] = GLAVY_14.flatMap((g) =>
  g.id !== 'trig' || g.skoro
    ? [g]
    : CHASTI_TRIG.map((c, i) => ({
        ...g,
        /* Id части — не тип уравнения, но тело главы его не читает. */
        id: c.id as Glava14['id'],
        title: c.title,
        ...(i === 0 ? {} : { lead: undefined }),
        punkty: g.punkty.filter((p) => nomer(p.id) >= c.ot && nomer(p.id) <= c.do),
      })).filter((c) => c.punkty.length > 0),
);
