#!/usr/bin/env node
/* scripts/build-lid-pdf.mjs — PDF лид-магнита (docs/lid-magnit.md).

   Запуск после pnpm build: pnpm build:lid-pdf

   Открывает собранный сайт, печатает «Собрать вариант» с кодом LID_KOD
   (content/lidMagnit.ts) — лист ученика и лист учителя с ответами и
   пошаговыми решениями — и склеивает их в один файл:
     public/materials/variant/variant-ege-bagaeva.pdf

   Задачи определяет код, поэтому файл воспроизводится, пока не сменилась
   версия генератора. Сменилась — скрипт остановится: поставьте в
   LID_KOD новый код (тот, что печатает лист учителя) и запустите снова. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';
import { APP, requireSrc } from './lib/load-ts.mjs';

const OUT = path.join(APP, 'out');
if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет папки сборки out: сначала pnpm build');
  process.exit(1);
}
const { LID_KOD, LID_PDF } = requireSrc('content/lidMagnit.ts');
const FILE = path.join(APP, 'public', LID_PDF);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const server = http.createServer((req, res) => {
  let file = path.join(OUT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const lists = [];
for (const list of ['uchenik', 'uchitel']) {
  // Каждый лист — в своей вкладке: окно печати первой держит страницу.
  const page = await browser.newPage();
  await page.goto(`${BASE}/variant/pechat/?list=${list}&kod=${LID_KOD}`, { waitUntil: 'networkidle' });
  // Лист готов, когда разложен по страницам и набраны формулы. Опрос
  // вручную: страница зовёт окно печати, и ожидание по кадрам замирает.
  const gotov = async () =>
    page.evaluate(
      (uchitel) =>
        document.fonts.status === 'loaded' &&
        /Вариант\s1/.test(document.body.innerText) &&
        (!uchitel || /Лист учителя:\sответы\sи\sрешения/.test(document.body.innerText)),
      list === 'uchitel',
    );
  for (let i = 0; !(await gotov()); i += 1) {
    if (i > 120) {
      const sost = await page.evaluate(() => [document.fonts.status, document.body.innerText.slice(0, 300)]);
      console.error(`Лист «${list}» не собрался за минуту:`, sost);
      process.exit(1);
    }
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(2000);
  const tekst = await page.evaluate(() => document.body.innerText);
  if (/прежней версией генератора/.test(tekst)) {
    console.error(`Код ${LID_KOD} собран прежней версией генератора — поставьте новый в content/lidMagnit.ts`);
    process.exit(1);
  }
  if (list === 'uchitel' && !/Лист учителя:\sответы\sи\sрешения/.test(tekst)) {
    console.error('Лист учителя не собрался');
    process.exit(1);
  }
  lists.push(await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }));
  await page.close();
}
await browser.close();
server.close();

const out = await PDFDocument.create();
out.setTitle('Вариант профильного ЕГЭ — лист ученика и лист учителя');
out.setAuthor('Багаева Наталия Витальевна');
out.setSubject('Авторский вариант профильного ЕГЭ по математике: задания, ответы и решения');
out.setCreator('budetege.ru');
out.setProducer('budetege.ru');
for (const bytes of lists) {
  const src = await PDFDocument.load(bytes);
  for (const p of await out.copyPages(src, src.getPageIndices())) out.addPage(p);
}
fs.mkdirSync(path.dirname(FILE), { recursive: true });
fs.writeFileSync(FILE, await out.save());
console.log(`${path.relative(APP, FILE)}: ${out.getPageCount()} стр., ${Math.round(fs.statSync(FILE).size / 1024)} КБ`);
