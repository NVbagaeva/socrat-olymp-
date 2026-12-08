/**
 * Структурированные данные главной (schema.org, JSON-LD) для поисковиков:
 * кто делает сайт и как он называется. Стоят только на главной — на
 * остальных страницах они ничего не добавляют, а байты <head> считает
 * test:first-load.
 */

import { TELEGRAM_HREF } from '@/content/site';
import { SITE_NAME, SITE_URL } from '@/lib/og';

export function glavnayaJsonLd(description: string): string {
  const org = `${SITE_URL}/#org`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'EducationalOrganization',
        '@id': org,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/icon-512.png`,
        sameAs: [TELEGRAM_HREF],
        /* Автор сайта. @id — тот же, что у Person на /about/
           (content/about.ts, PERSON_ID): поисковик склеит их в одно лицо. */
        founder: {
          '@type': 'Person',
          '@id': `${SITE_URL}/about/#person`,
          name: 'Багаева Наталия Витальевна',
          url: `${SITE_URL}/about/`,
        },
      },
      {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        inLanguage: 'ru',
        description,
        publisher: { '@id': org },
        /* Поиск по банку заданий: /zadaniya/?q=… (TaskBank читает q из адреса). */
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/zadaniya/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
  /* «<» внутри <script> экранируем: строка не закроет тег раньше времени. */
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * /dlya-uchitelya/: курс подготовки (генератор вариантов) и его автор.
 * Person — тот же @id, что на /about/: поисковик склеит в одно лицо.
 * Цены — из конфига тарифов, как на /tarify/.
 */
export function uchitelyuJsonLd(d: {
  name: string;
  description: string;
  url: string;
  tseny: readonly { price: number; name: string }[];
}): string {
  const person = {
    '@type': 'Person',
    '@id': `${SITE_URL}/about/#person`,
    name: 'Багаева Наталия Витальевна',
    jobTitle: 'учитель математики, эксперт ГИА',
    url: `${SITE_URL}/about/`,
  };
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Course',
        name: d.name,
        description: d.description,
        url: `${SITE_URL}${d.url}`,
        inLanguage: 'ru',
        educationalLevel: '11 класс, профильный уровень ЕГЭ',
        about: 'ЕГЭ по профильной математике',
        provider: { '@id': `${SITE_URL}/about/#person` },
        author: { '@id': `${SITE_URL}/about/#person` },
        hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
        // Цены — только когда оплата включена (pnpm test:tarify).
        ...(d.tseny.length === 0
          ? {}
          : {
              offers: d.tseny.map((t) => ({
                '@type': 'Offer',
                name: t.name,
                price: String(t.price),
                priceCurrency: 'RUB',
                category: t.price === 0 ? 'Free' : 'Paid',
                url: `${SITE_URL}/tarify/`,
              })),
            }),
      },
      person,
    ],
  }).replace(/</g, '\\u003c');
}

/**
 * Раздел ОГЭ: курс подготовки (Course), путь до страницы (BreadcrumbList)
 * и, если передан, список заданий (ItemList). Вопросы-ответы (FAQPage)
 * ставит сам текстовый блок — SeoTekstBlok.
 */
export function ogeJsonLd(d: {
  name: string;
  description: string;
  url: string;
  crumbs: readonly { name: string; url: string }[];
  spisok?: readonly { name: string; url?: string }[];
}): string {
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Course',
      name: d.name,
      description: d.description,
      url: `${SITE_URL}${d.url}`,
      inLanguage: 'ru',
      educationalLevel: '9 класс, ОГЭ',
      about: 'ОГЭ по математике',
      isAccessibleForFree: true,
      provider: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
      author: { '@id': `${SITE_URL}/about/#person` },
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: d.crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        item: `${SITE_URL}${c.url}`,
      })),
    },
  ];
  if (d.spisok !== undefined) {
    graph.push({
      '@type': 'ItemList',
      itemListElement: d.spisok.map((s, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: s.name,
        ...(s.url === undefined ? {} : { url: `${SITE_URL}${s.url}` }),
      })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(
    /</g,
    '\\u003c',
  );
}
