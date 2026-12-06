#!/usr/bin/env node
/* scripts/build-og-razdely.mjs — превью ссылки (Open Graph) 1200×630
   для каждого раздела банка: «Задание 6 · ЕГЭ профиль», «Уравнения».

   Шаблон, фон, кристалл и шрифт — как у общей картинки (build-og.mjs).
   Номер ЕГЭ — из структуры экзамена (content/struktura.js), название —
   из каталога разделов (content/kabinet/katalog.json). Картинка
   делается только для разделов, у которых есть страницы
   (src/app/zadaniya/<код>/). Подключение — ogRazdela() в src/lib/og.ts,
   её вызывает layout.tsx каждого раздела (src/app/zadaniya/<код>/).

   Сменилась структура экзамена или название — перезапустить:
   pnpm build:og-razdely. Кеш картинок на хостинге не мешает: адрес
   идёт с хешем содержимого (?v=…, OG_ASSET_VERSIONS в next.config.ts).

   JPEG, а не WebP: WebP-превью показывают не все мессенджеры. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/og');
fs.mkdirSync(OUT, { recursive: true });

const { RAZDELY, nomerEge } = await import(
  pathToFileURL(path.join(ROOT, 'src/content/struktura.js')).href
);
const KATALOG = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/content/kabinet/katalog.json'), 'utf8'),
);
const IMYA = new Map(KATALOG.tasks.map((t) => [t.no, t.name]));

const b64 = (file) => fs.readFileSync(path.join(ROOT, file)).toString('base64');
const SHRIFT = b64('src/fonts/inter-variable.woff2');
const KRISTALL = b64('public/hero/hero-kristall-600.png');
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

const html = (nomer, imya) => `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(data:font/woff2;base64,${SHRIFT}) format('woff2'); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; font-family: Inter, sans-serif; color: #101728;
  background:
    radial-gradient(560px 420px at 86% 30%, rgb(31 95 208 / 0.22), transparent 70%),
    radial-gradient(420px 320px at 70% 95%, rgb(245 160 74 / 0.22), transparent 70%),
    radial-gradient(380px 300px at 4% 0%, rgb(31 95 208 / 0.12), transparent 70%),
    #f5f9ff; }
.t { position: absolute; left: 80px; top: 92px; width: 680px; }
.n { display: inline-block; padding: 10px 20px; border-radius: 999px; background: #1f5fd0; color: #fff;
  font-size: 26px; font-weight: 650; }
h1 { margin-top: 28px; font-size: ${imya.length > 18 ? 64 : 80}px; line-height: 1.04; font-weight: 700;
  letter-spacing: -0.03em; text-wrap: balance; }
p { margin-top: 24px; font-size: 30px; line-height: 1.35; color: #4e5a70; }
.u { position: absolute; left: 80px; bottom: 64px; font-size: 24px; font-weight: 600; color: #1f5fd0; }
img { position: absolute; right: 40px; top: 110px; width: 400px; height: 400px; object-fit: contain; }
</style></head><body>
<div class="t">
  <div class="n">${nomer ? `Задание ${nomer} · ЕГЭ профиль` : 'ЕГЭ профиль'}</div>
  <h1>${esc(imya)}</h1>
  <p>Теория, разобранные задачи и&nbsp;тренажёр с&nbsp;подсказками</p>
</div>
<div class="u">budetege.ru · Будет на&nbsp;ЕГЭ</div>
<img src="data:image/png;base64,${KRISTALL}" alt="">
</body></html>`;

const razdely = RAZDELY.filter(
  (r) => IMYA.has(r.hranenie) && fs.existsSync(path.join(ROOT, 'src/app/zadaniya', r.kod)),
);

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
for (const r of razdely) {
  await page.setContent(html(nomerEge(r.kod), IMYA.get(r.hranenie)), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(OUT, `razdel-${r.kod}.jpg`), type: 'jpeg', quality: 84 });
}
await browser.close();
console.log(`Превью разделов: ${razdely.length} файлов в public/og/`);
