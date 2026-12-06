/**
 * Превью ссылки в мессенджерах и соцсетях (Open Graph). Общая картинка —
 * public/og/og-budetege.jpg (scripts/build-og.mjs), 1200×630. У разделов
 * банка — свои: public/og/razdel-<код>.jpg (scripts/build-og-razdely.mjs).
 *
 * Next.js не сливает openGraph страницы с openGraph корневого макета, а
 * заменяет целиком: страница, которая задаёт свой заголовок превью,
 * берёт объект отсюда, иначе картинка пропадёт.
 */

import type { Metadata } from 'next';
import type { RazdelKod } from '@/content/struktura';
import { withVersion } from '@/lib/assetUrl';

export const SITE_URL = 'https://budetege.ru';
export const SITE_NAME = 'Будет на ЕГЭ';

/* Только адрес: размеры и подпись мессенджеры берут из самого файла,
   а каждый мета-тег <head> идёт в первую загрузку всех страниц дважды
   (в HTML и в данных RSC) — test:first-load. */
export const OG_KARTINKA = { url: '/og/og-budetege.jpg' } as const;

type Og = NonNullable<Metadata['openGraph']>;

/** openGraph для страницы: свой заголовок и описание; картинка — общая,
 *  если не передана своя. */
export function ogStranicy(
  title?: string,
  description?: string,
  kartinka: string = OG_KARTINKA.url,
): Og {
  /* Без og:type и og:locale: «website» — значение по умолчанию, язык
     мессенджеры берут из страницы; байты <head> — test:first-load. */
  return {
    siteName: SITE_NAME,
    images: [{ url: kartinka }],
    ...(title === undefined ? {} : { title }),
    ...(description === undefined ? {} : { description }),
  };
}

let versii: Record<string, string> | null = null;
function ogVersii(): Record<string, string> {
  versii ??= JSON.parse(process.env.OG_ASSET_VERSIONS ?? '{}') as Record<string, string>;
  return versii;
}

/**
 * openGraph раздела банка: картинка «Задание N · название раздела».
 * Ставится в layout.tsx папки раздела (zadaniya/<код>/) — так её
 * получают все страницы раздела: вкладки, печать, витрина, шпаргалки,
 * подготовка. Своего openGraph они не задают и наследуют этот; заголовок
 * и описание мессенджер тогда берёт из <title> и description страницы. Страница со своим openGraph
 * передаёт заголовок и описание сюда.
 *
 * Адрес — с ?v=<хеш> из OG_ASSET_VERSIONS (next.config.ts): перерисованная
 * картинка не залипнет в годовом кеше хостинга. Таблица своя, не общая
 * ASSET_VERSIONS: та идёт в первую загрузку каждой страницы.
 */
export function ogRazdela(kod: RazdelKod, title?: string, description?: string): Og {
  return ogStranicy(title, description, withVersion(`/og/razdel-${kod}.jpg`, ogVersii()));
}
