/**
 * Прежние редакции оферты (решение владельца от 02.12.2026): каждая
 * лежит замороженным текстом — со всеми подстановками на день, когда
 * действовала, — в content/legal/arhiv/oferta-<ГГГГ-ММ-ДД>.md и
 * открывается по адресу /oferta/arhiv/<ГГГГ-ММ-ДД>/. Новая редакция
 * оферты — сначала сюда строкой и файлом прежняя, потом правка
 * oferta.md и даты в prodavets.json.
 */

export const OFERTA_ARHIV_HREF = '/oferta/arhiv/';

export interface ArhivnayaRedakciya {
  /** ГГГГ-ММ-ДД — часть адреса и имени файла. */
  slug: string;
  /** Дата редакции, как на странице. */
  data: string;
  /** Последний день, когда действовала. */
  deystvovalaDo: string;
}

/** От новых к старым. */
export const ARHIV_OFERTY: readonly ArhivnayaRedakciya[] = [
  { slug: '2026-12-03', data: '03.12.2026', deystvovalaDo: '03.12.2026' },
  { slug: '2026-12-02', data: '02.12.2026', deystvovalaDo: '02.12.2026' },
  { slug: '2026-11-22', data: '22.11.2026', deystvovalaDo: '01.12.2026' },
];

export const arhivHref = (slug: string) => `${OFERTA_ARHIV_HREF}${slug}/`;

export const ARHIV_TEXT = {
  title: 'Прежние редакции оферты',
  lead: 'Здесь — тексты оферты, которые действовали раньше. Действующая редакция — на странице оферты.',
  deystvuyushchaya: 'Действующая редакция оферты',
  redakciya: (data: string, doDnya: string) => `Редакция от ${data} — действовала по ${doDnya}`,
  plashka: (data: string, doDnya: string) =>
    `Это прежняя редакция оферты от ${data}, она действовала по ${doDnya}. Действующая — на странице budetege.ru/oferta.`,
} as const;
