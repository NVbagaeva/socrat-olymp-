#!/usr/bin/env node
/* scripts/build-sitemap.mjs — карта сайта out/sitemap.xml для поисковиков.

   Запускается сам после сборки (postbuild, вслед за build-skrytye):
   pnpm build. Отдельно: node scripts/build-sitemap.mjs [--out <папка>]

   Список адресов берётся из собранного сайта, руками его не ведут:
   каждая out/…/index.html — страница, кроме
     — заглушек «Страница переехала» (<meta http-equiv="refresh">):
       им отвечает 301, в карте нужен новый адрес, и он там уже есть;
     — страниц с <meta name="robots" content="noindex">: печатные листы,
       витрины движков, кабинет, вход;
     — скрытых разделов (build-skrytye.mjs): посетителю они отвечают 404;
     — личных и служебных страниц без noindex (BEZ_KARTY ниже): у
       робота там пусто — данные ученика живут в его браузере.
   robots.txt (public/robots.txt) указывает на эту карту.

   lastmod — день, когда у страницы последний раз менялось содержимое:
   заголовок, описание или текст в <main>. Отпечатки прошлой выкладки
   скрипт берёт с самого сайта (seo-manifest.json в корне), сравнивает
   с новыми и дату ставит только изменившимся страницам; остальным
   оставляет прежнюю. Список изменившихся — out/seo-izmeneniya.json:
   после заливки на хостинг его отправляет в IndexNow
   scripts/indexnow.mjs. Сайт недоступен (сборка без сети,
   SEO_BEZ_SETI=1) — все даты сегодняшние, а список изменений пуст:
   без прошлой выкладки неизвестно, что поменялось.

   Адрес сайта — SITE_URL из src/lib/og.ts: один на весь проект. */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { skrytyeVSborke } from './build-skrytye.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Начала адресов, которым в карте не место, хотя noindex у них нет. */
export const BEZ_KARTY = [
  '/styleguide/',
  '/dev/',
  '/ne-naydeno/',
  '/eshche/',
  '/nastroyki/',
  '/uvedomleniya/',
  '/statistika/',
  '/izbrannoe/',
  '/istoriya-resheniy/',
  '/moi-zadaniya/',
  '/moi-materialy/',
  '/moi-konspekty/',
];

const REFRESH = /<meta\s+http-equiv="refresh"/i;
const NOINDEX = /<meta\s+name="robots"\s+content="[^"]*noindex/i;

/** Адрес сайта без «/» на конце — из src/lib/og.ts. */
export function siteUrl() {
  const og = fs.readFileSync(path.join(APP, 'src/lib/og.ts'), 'utf8');
  const m = og.match(/export const SITE_URL = '([^']+)'/);
  if (!m) throw new Error('В src/lib/og.ts не найден SITE_URL');
  return m[1].replace(/\/$/, '');
}

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === '_next') continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else if (name === 'index.html') out.push(full);
  }
  return out;
}

/**
 * Все страницы сборки: адрес от корня с «/» на конце и путь к index.html.
 * @param {string} out Папка сборки.
 * @returns {{ url: string, file: string }[]}
 */
export function stranicySborki(out) {
  return walk(out).map((file) => {
    const rel = path.relative(out, path.dirname(file)).split(path.sep).join('/');
    return { url: rel === '' ? '/' : `/${rel}/`, file };
  });
}

/**
 * Адреса для карты, по алфавиту; главная — первой.
 * @param {string} out Папка сборки.
 * @returns {string[]} Пути от корня с «/» на конце.
 */
export function adresaKarty(out) {
  const skrytye = skrytyeVSborke(out).flatMap((r) => r.adresa.map((a) => `/zadaniya/${a}/`));
  return stranicySborki(out)
    .filter(({ url }) => !BEZ_KARTY.some((p) => url.startsWith(p)))
    .filter(({ url }) => !skrytye.some((p) => url.startsWith(p)))
    .filter(({ file }) => {
      const html = fs.readFileSync(file, 'utf8');
      /* Мета-теги — в <head>; дальше читать незачем. */
      const head = html.slice(0, html.indexOf('</head>') + 1 || undefined);
      return !REFRESH.test(head) && !NOINDEX.test(head);
    })
    .map(({ url }) => url)
    .sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
}

const xml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Файл с отпечатками страниц в корне сайта: по нему следующая сборка узнаёт, что поменялось. */
export const MANIFEST = 'seo-manifest.json';
/** Адреса, изменившиеся с прошлой выкладки: их отправит scripts/indexnow.mjs. */
export const IZMENENIYA = 'seo-izmeneniya.json';

const bezTegov = (s) =>
  s
    .replace(/<(script|style|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Отпечаток содержимого страницы: заголовок, описание и текст <main>.
 * Разметку, скрипты и адреса файлов сборки не учитывает — они меняются
 * на каждой сборке, а для поисковика страница от этого не новая.
 */
export function otpechatok(html) {
  const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
  const opisanie = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const nachalo = html.indexOf('<main');
  const konec = html.lastIndexOf('</main>');
  const main = nachalo !== -1 && konec > nachalo ? html.slice(nachalo, konec) : html;
  return crypto
    .createHash('sha1')
    .update(`${title}\n${opisanie}\n${bezTegov(main)}`)
    .digest('hex')
    .slice(0, 16);
}

/**
 * Прошлые отпечатки с сайта.
 * @returns {Promise<Record<string, { h: string, d: string }> | null>} null — прошлых данных нет.
 */
export async function proshlyyManifest(site) {
  if (process.env.SEO_BEZ_SETI === '1') return null;
  try {
    const res = await fetch(`${site}/${MANIFEST}`, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

/**
 * Даты lastmod и список изменившихся адресов.
 * @param {{ url: string, html: string }[]} stranicy
 * @param {Record<string, { h: string, d: string }> | null} proshlyy
 * @param {string} segodnya ГГГГ-ММ-ДД.
 */
export function datyIzmeneniy(stranicy, proshlyy, segodnya) {
  /** @type {Record<string, { h: string, d: string }>} */
  const manifest = {};
  const izmenilis = [];
  for (const { url, html } of stranicy) {
    const h = otpechatok(html);
    const byl = proshlyy?.[url];
    if (byl !== undefined && byl.h === h && /^\d{4}-\d{2}-\d{2}$/.test(byl.d)) {
      manifest[url] = byl;
    } else {
      manifest[url] = { h, d: segodnya };
      if (proshlyy !== null) izmenilis.push(url);
    }
  }
  return { manifest, izmenilis };
}

/** Текст sitemap.xml; lastmod — дата из манифеста, если она есть. */
export function kartaXml(adresa, site, manifest = {}) {
  const stroki = adresa.map((a) => {
    const loc = `<loc>${xml(site + encodeURI(a))}</loc>`;
    const d = manifest[a]?.d;
    return `  <url>${loc}${d ? `<lastmod>${d}</lastmod>` : ''}</url>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `${stroki.join('\n')}\n` +
    '</urlset>\n'
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const out = path.resolve(
    args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(APP, 'out'),
  );
  if (!fs.existsSync(path.join(out, 'index.html'))) {
    console.error(`Нет ${out}/index.html: сначала next build.`);
    process.exit(1);
  }
  const adresa = adresaKarty(out);
  /* Карта из горстки адресов — признак поломки фильтра, а не сайта. */
  if (adresa.length < 50 || adresa[0] !== '/') {
    console.error(`Карта сайта подозрительно мала (${adresa.length} адресов) — не записана.`);
    process.exit(1);
  }
  const site = siteUrl();
  const segodnya = new Date().toISOString().slice(0, 10);
  const proshlyy = await proshlyyManifest(site);
  const stranicy = adresa.map((url) => ({
    url,
    html: fs.readFileSync(path.join(out, url, 'index.html'), 'utf8'),
  }));
  const { manifest, izmenilis } = datyIzmeneniy(stranicy, proshlyy, segodnya);
  fs.writeFileSync(path.join(out, 'sitemap.xml'), kartaXml(adresa, site, manifest));
  fs.writeFileSync(path.join(out, MANIFEST), JSON.stringify(manifest));
  fs.writeFileSync(path.join(out, IZMENENIYA), JSON.stringify(izmenilis));
  console.log(`Карта сайта: ${adresa.length} адресов → sitemap.xml`);
  console.log(
    proshlyy === null
      ? 'lastmod: прошлой выкладки не видно — даты сегодняшние, в IndexNow ничего не уйдёт.'
      : `lastmod: изменилось ${izmenilis.length} страниц с прошлой выкладки.`,
  );
}
