/**
 * Адреса раздела задания 19 «Задачи на числа», которые собираются в
 * коде: по номеру хранения через href() (в адресе — код chisla), хвосты
 * вкладок — из общих констант (CLAUDE.md).
 */

import { OPORNYE } from '@/content/opornye';
import { ZADANIYA, href } from '@/lib/paths';

export const RAZDEL20 = href(ZADANIYA, 20);
export const TRENAZHER20_HREF = href(ZADANIYA, 20, 'trenazher');
export const TEORIYA20_HREF = href(ZADANIYA, 20, 'teoriya');
export const GENERATOR20_HREF = href(ZADANIYA, 20, 'generator');
export const OPORNYE20_HREF = `${RAZDEL20}${OPORNYE.tail}`;
export const NABOR20_HREF = href(ZADANIYA, 20, 'nabor');

/** Блок опорных задач. */
export function blokHref20(slug: string): string {
  return `${OPORNYE20_HREF}${slug}/`;
}
