/** Адреса новой выдачи ДЗ — одним местом (CLAUDE.md). */

import { href, ZADANIYA } from '@/lib/paths';

export const DZ2_HREF = {
  spisok: '/kabinet/dz2/',
  vydat: '/kabinet/dz2/vydat/',
  itogi: '/kabinet/dz2/itogi/',
  otchet: '/kabinet/dz2/otchet/',
  moi: '/kabinet/domashki/',
  reshat: '/kabinet/domashki/reshat/',
  moyOtchet: '/kabinet/domashki/otchet/',
} as const;

export const dz2VydatHref = (id?: string) =>
  id === undefined ? DZ2_HREF.vydat : `${DZ2_HREF.vydat}?id=${encodeURIComponent(id)}`;
export const dz2ItogiHref = (id: string) => `${DZ2_HREF.itogi}?id=${encodeURIComponent(id)}`;
/** Отчёт «Посмотреть подробнее»: учителю — по ученику, ученику — свой. */
export const dz2OtchetHref = (id: string, uchenik: string) =>
  `${DZ2_HREF.otchet}?id=${encodeURIComponent(id)}&u=${encodeURIComponent(uchenik)}`;
export const dz2MoyOtchetHref = (id: string) =>
  `${DZ2_HREF.moyOtchet}?id=${encodeURIComponent(id)}`;
export const dz2ReshatHref = (id: string) => `${DZ2_HREF.reshat}?id=${encodeURIComponent(id)}`;

/* Ученик идёт из ДЗ в раздел: карточки и глава теории (PR 2в). */
export const dz2KartochkiHref = (taskNo: number) => href(ZADANIYA, taskNo, 'kartochki');
export const dz2TeoriyaHref = (taskNo: number, glava: string) =>
  `${href(ZADANIYA, taskNo, 'teoriya')}#teoriya-${encodeURIComponent(glava)}`;
