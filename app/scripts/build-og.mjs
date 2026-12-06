#!/usr/bin/env node
/* scripts/build-og.mjs — картинки превью ссылки (Open Graph) 1200×630.

   Одна заготовка в стиле сайта (фон --ice, Inter, синий акцент) и список
   карточек: у каждой страницы, которой нужна своя картинка, — своя
   строка в KARTOCHKI. Остальные страницы берут общую og-budetege.jpg.
   Подключение — третий аргумент ogStranicy() в lib/og.ts:
     openGraph: ogStranicy(title, description, '/og/og-about.jpg')

   Правила карточки (их проверяет мессенджер, а не код):
   - заголовок — до ~28 знаков, лид — до ~90: в Telegram превью
     показывается шириной ~400 px, мелкое не читается;
   - всё важное — в центральных 1000×500: ВК и WhatsApp подрезают края;
   - без цен и дат: превью кешируется неделями, цена «до ЕГЭ» за это
     время меняется.

   JPEG, а не WebP: WebP-превью показывают не все мессенджеры. Файл —
   до 300 КБ (WhatsApp не показывает картинки тяжелее ~600 КБ).

   Сменили картинку — меняйте и имя файла (og-about-2.jpg) или ставьте
   ?v=2 в ogStranicy: Telegram и ВК держат старую по адресу.

   Запуск: node scripts/build-og.mjs            — все карточки
           node scripts/build-og.mjs og-about   — одна */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/og');
fs.mkdirSync(OUT, { recursive: true });

const b64 = (file) => fs.readFileSync(path.join(ROOT, file)).toString('base64');
const SHRIFT = b64('src/fonts/inter-variable.woff2');
const KRISTALL = `data:image/png;base64,${b64('public/hero/hero-kristall-600.png')}`;
const PORTRET = `data:image/png;base64,${b64('public/images/author/nata-portrait.png')}`;

/**
 * nad       — надзаголовок капсом (раздел);
 * zagolovok — крупно, 1–2 строки;
 * lid       — 1–2 строки серым;
 * kartinka  — 'kristall' (справа, по центру) или 'portret' (справа, до низа);
 * ton       — 'sin' (синее свечение) или 'tepl' (тёплое — для автора и базы).
 */
const KARTOCHKI = [
  {
    fail: 'og-budetege',
    nad: 'ЕГЭ · профильная математика',
    zagolovok: 'Будет на&nbsp;ЕГЭ',
    lid: 'Теория, разобранные задачи и тренажёр с&nbsp;подсказками учителя по&nbsp;каждому заданию',
    kartinka: 'kristall',
    ton: 'sin',
  },
  {
    fail: 'og-baza',
    nad: 'ЕГЭ · базовая математика',
    zagolovok: 'Все 21 задание базы',
    lid: 'Теория под уровень базы, тренажёр и&nbsp;вариант с&nbsp;отметкой 2–5',
    kartinka: 'kristall',
    ton: 'tepl',
  },
  {
    fail: 'og-tarify',
    nad: 'Будет на ЕГЭ · тарифы',
    zagolovok: 'Начать можно бесплатно',
    lid: 'Полный доступ — одной оплатой на&nbsp;месяц или до&nbsp;ЕГЭ. Без автопродления',
    kartinka: 'kristall',
    ton: 'sin',
  },
  {
    fail: 'og-about',
    nad: 'Автор «Будет на ЕГЭ»',
    zagolovok: 'Наталия Багаева',
    lid: 'Учитель математики, эксперт ГИА. Подсказки на&nbsp;сайте — так, как я веду урок',
    kartinka: 'portret',
    ton: 'tepl',
  },
];

const FON = {
  sin: `radial-gradient(560px 420px at 86% 30%, rgb(31 95 208 / 0.22), transparent 70%),
        radial-gradient(420px 320px at 70% 95%, rgb(245 160 74 / 0.22), transparent 70%),
        radial-gradient(380px 300px at 4% 0%, rgb(31 95 208 / 0.12), transparent 70%), #f5f9ff`,
  tepl: `radial-gradient(560px 460px at 84% 60%, rgb(245 160 74 / 0.26), transparent 70%),
        radial-gradient(480px 360px at 96% 0%, rgb(31 95 208 / 0.16), transparent 70%),
        radial-gradient(380px 300px at 4% 0%, rgb(31 95 208 / 0.10), transparent 70%), #f5f9ff`,
};

function html(k) {
  const img =
    k.kartinka === 'portret'
      ? `<img class="portret" src="${PORTRET}" alt="">`
      : `<img class="kristall" src="${KRISTALL}" alt="">`;
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(data:font/woff2;base64,${SHRIFT}) format('woff2'); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative;
  font-family: Inter, sans-serif; color: #101728; background: ${FON[k.ton]}; }
.t { position: absolute; left: 80px; top: 92px; width: ${k.kartinka === 'portret' ? 700 : 640}px; }
.n { color: #1f5fd0; font-size: 22px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
h1 { margin-top: 22px; font-size: 72px; line-height: 1.04; font-weight: 680; letter-spacing: -0.03em; }
p { margin-top: 26px; font-size: 30px; line-height: 1.35; color: #3b4658; }
.u { position: absolute; left: 80px; bottom: 64px; font-size: 24px; font-weight: 600; color: #1f5fd0; }
.kristall { position: absolute; right: 30px; top: 70px; width: 470px; height: 470px; object-fit: contain; }
.portret { position: absolute; right: 40px; bottom: 0; height: 600px; width: auto;
  filter: drop-shadow(0 24px 40px rgb(16 40 100 / 0.18)); }
</style></head><body>
<div class="t">
  <div class="n">${k.nad}</div>
  <h1>${k.zagolovok}</h1>
  <p>${k.lid}</p>
</div>
<div class="u">budetege.ru</div>
${img}
</body></html>`;
}

const tolko = process.argv[2];
const spisok = tolko ? KARTOCHKI.filter((k) => k.fail === tolko) : KARTOCHKI;
if (spisok.length === 0) {
  console.error(`Нет карточки «${tolko}». Есть: ${KARTOCHKI.map((k) => k.fail).join(', ')}`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
for (const k of spisok) {
  await page.setContent(html(k), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(OUT, `${k.fail}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 });
  const kb = Math.round(fs.statSync(file).size / 1024);
  console.log(`public/og/${k.fail}.jpg — ${kb} КБ`);
  if (kb > 300) console.warn(`  ! тяжелее 300 КБ: WhatsApp может не показать`);
}
await browser.close();
