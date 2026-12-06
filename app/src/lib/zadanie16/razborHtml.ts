/**
 * Разбор задания тренировочной работы строкой HTML — собирается в
 * браузере по нажатию «Показать разбор» (модуль грузится отдельно,
 * import()), чтобы двести решений с формулами не утяжеляли страницу.
 * Разметка — та же, что у решения на листе учителя (reshenieHtml.ts).
 */

import { razbor16 } from '@/content/razbory16';
import { reshenieOpornoyHtml16 } from './reshenieHtml';

/** Разбор по id задания; разбора нет — null. */
export function razborHtml16(id: string, otvet: string): string | null {
  const r = razbor16(id);
  return r === undefined ? null : reshenieOpornoyHtml16({ ...r, otvet });
}
