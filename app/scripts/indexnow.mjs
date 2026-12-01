#!/usr/bin/env node
/* scripts/indexnow.mjs — сообщить Яндексу об изменившихся страницах.

   Запускается в deploy.yml после заливки на хостинг (pnpm seo:indexnow):
   к этому моменту новые страницы уже на сайте, и робот, придя по
   уведомлению, увидит их, а не прежние.

   Список адресов — out/seo-izmeneniya.json (его пишет
   scripts/build-sitemap.mjs: страницы, у которых с прошлой выкладки
   поменялись заголовок, описание или текст). Пустой список — запроса
   нет. Протокол IndexNow общий: Яндекс передаёт уведомление и другим
   поисковикам, которые его поддерживают.

   Ключ — scripts/lib/indexnow.mjs, файл ключа — public/<ключ>.txt.
   Ошибка отправки выкладку не валит: страницы робот всё равно найдёт
   по sitemap.xml, только позже. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IZMENENIYA, siteUrl } from './build-sitemap.mjs';
import { INDEXNOW_KEY } from './lib/indexnow.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENDPOINT = 'https://yandex.com/indexnow';
/** Предел протокола на один запрос. */
const ZA_RAZ = 10000;

const out = path.join(APP, 'out');
const file = path.join(out, IZMENENIYA);
if (!fs.existsSync(file)) {
  console.log(`IndexNow: нет ${IZMENENIYA} — сначала pnpm build.`);
  process.exit(0);
}
if (!fs.existsSync(path.join(APP, 'public', `${INDEXNOW_KEY}.txt`))) {
  console.error(`IndexNow: нет файла ключа public/${INDEXNOW_KEY}.txt.`);
  process.exit(1);
}

const site = siteUrl();
const adresa = JSON.parse(fs.readFileSync(file, 'utf8')).map((a) => site + encodeURI(a));
if (adresa.length === 0) {
  console.log('IndexNow: изменений нет — отправлять нечего.');
  process.exit(0);
}

for (let i = 0; i < adresa.length; i += ZA_RAZ) {
  const urlList = adresa.slice(i, i + ZA_RAZ);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(site).host,
        key: INDEXNOW_KEY,
        keyLocation: `${site}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(30000),
    });
    console.log(`IndexNow: ${urlList.length} адресов → ответ ${res.status}.`);
  } catch (e) {
    console.log(`IndexNow: не отправлено (${e instanceof Error ? e.message : e}).`);
  }
}
