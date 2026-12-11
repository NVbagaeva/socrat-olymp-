/**
 * Адреса глав теории стереометрии. Теория №3 разбита на страницы по
 * главам: первая — на самой вкладке «Теория», остальные —
 * /teoriya/<глава>/ (одной страницей она весила 5,9 МБ). Теория №15
 * пока одной страницей: глава — якорем #teoriya-<глава>.
 */

import { GLAVY_3, STARYE_GLAVY_3 } from '@/content/stereo/glavy';
import { STEREO, type StereoNo } from '@/content/stereo/zadaniya';
import { razdelBase } from '@/lib/paths';

const PERVAYA_3 = GLAVY_3[0]?.id ?? '';

/** Страница главы теории (у №15 — якорь главы на общей странице). */
export function glavaStereoHref(no: StereoNo, glava: string): string {
  const teoriya = `${razdelBase(STEREO[no].slug)}/teoriya/`;
  if (no !== '3') return `${teoriya}#teoriya-${glava}`;
  return glava === PERVAYA_3 ? teoriya : `${teoriya}${glava}/`;
}

/** Главы №3 со своей страницей — для generateStaticParams. */
export function glavy3sostranicey(): { glava: string }[] {
  return GLAVY_3.slice(1).map((g) => ({ glava: g.id }));
}

/** Все главы №3 → адрес: содержание рядом ведёт на страницы глав. */
export function hrefyGlav3(): Record<string, string> {
  return Object.fromEntries(GLAVY_3.map((g) => [g.id, glavaStereoHref('3', g.id)]));
}

/** Якоря прежних глав №3 (#teoriya-kub …) → новая глава. */
export function yakoryaGlav3(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(STARYE_GLAVY_3).map(([staraya, novaya]) => [`teoriya-${staraya}`, novaya]),
  );
}
