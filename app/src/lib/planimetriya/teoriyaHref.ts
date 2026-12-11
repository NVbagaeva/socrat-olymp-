/**
 * Адреса глав «Справочника по планиметрии» (теория №1). Справочник
 * разбит на страницы по разделам: первый — на самой вкладке «Теория»,
 * остальные — /teoriya/<раздел>/. Одной страницей он весил 6,8 МБ, и
 * поисковики не дочитывали её до конца.
 */

import { RAZDELY_SPRAVOCHNIKA_1, novayaTema1 } from '../../content/spravochnik1';
import { RAZDEL1 } from './trening/links';

const PERVAYA = RAZDELY_SPRAVOCHNIKA_1[0]?.id ?? '';

/** Страница раздела справочника. */
export function glava1Href(glava: string): string {
  return glava === PERVAYA ? `${RAZDEL1}teoriya/` : `${RAZDEL1}teoriya/${glava}/`;
}

/** Раздел, в котором стоит карточка (по её id или id прежней карточки). */
export function glavaTemy1(temaId: string): string {
  const id = novayaTema1(temaId)?.id ?? temaId;
  return RAZDELY_SPRAVOCHNIKA_1.find((r) => r.temy.some((t) => t.id === id))?.id ?? PERVAYA;
}

/** Карточка справочника: страница её раздела и якорь #k-<id>. */
export function tema1Href(temaId: string): string {
  return `${glava1Href(glavaTemy1(temaId))}#k-${temaId}`;
}

/** Разделы со своей страницей — для generateStaticParams. */
export function glavy1sostranicey(): { glava: string }[] {
  return RAZDELY_SPRAVOCHNIKA_1.slice(1).map((r) => ({ glava: r.id }));
}

/** Все разделы → адрес: содержание рядом ведёт на страницы глав. */
export function hrefyGlav1(): Record<string, string> {
  return Object.fromEntries(RAZDELY_SPRAVOCHNIKA_1.map((r) => [r.id, glava1Href(r.id)]));
}

/** Якоря прежних карточек (zamenyaet) → раздел: старые ссылки находят главу. */
export function yakoryaGlav1(): Record<string, string> {
  return Object.fromEntries(
    RAZDELY_SPRAVOCHNIKA_1.flatMap((r) =>
      r.temy.flatMap((t) => (t.zamenyaet ?? []).map((id) => [`k-${id}`, r.id])),
    ),
  );
}
