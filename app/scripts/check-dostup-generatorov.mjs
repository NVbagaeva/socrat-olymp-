#!/usr/bin/env node
/* scripts/check-dostup-generatorov.mjs — генераторы без тарифа
   (lib/tarify/dostup.ts) в браузере, на собранном сайте (out/).
   Правило владельца от 02.12.2026:

     • Бесплатные навсегда — разделы из BESPLATNO.generatorKody
       (lib/tarify/config.ts; сейчас №1, 3, 4, 10 по ЕГЭ):
       вторая генерация проходит без окна тарифов, у кнопки — подпись
       «Этот генератор бесплатный».
     • Остальные (№2, №13 хранения): до клика у кнопки «Осталось пробных
       генераций: 1», первая генерация проходит, потом «…: 0», вторая —
       окно «Лист готов…» со снимком листа учителя этого задания и
       двумя кнопками с ценой (оплата включена в сборке —
       NEXT_PUBLIC_PAYMENTS_ENABLED; без неё — «Посмотреть тарифы»).
       Закрытых целиком генераторов нет.
     • «Собрать вариант»: одна пробная генерация, счётчик виден до клика.
     • Генераторы базы (№5, №12) открыты без тарифа и без счётчика.
     • Ключ проверок budetege:dostup:proverka открывает всё.

   Браузер здесь — посетитель без ключа проверок: общий помощник
   scripts/lib/cookie-notice.mjs кладёт ключ, поэтому баннер cookie и
   окно «Впервые здесь?» закрываются здесь своим скриптом. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP, requireSrc } from './lib/load-ts.mjs';
import { nomerRazdela } from '../src/content/struktura.js';
import { kod } from './lib/adres.mjs';

/* Бесплатные — из единственного источника (BESPLATNO.generatorKody): первый и последний. */
const { BESPLATNO } = requireSrc('lib/tarify/config.ts');
const BESPLATNYE = [BESPLATNO.generatorNomera[0], BESPLATNO.generatorNomera.at(-1)];
/* Платные для проверки — №2 и №13 хранения; если их сделают бесплатными, проверку надо перенацелить. */
const PLATNYE = ['2', '13'];
if (PLATNYE.some((no) => BESPLATNO.generatorNomera.includes(no))) {
  console.error('check-dostup-generatorov: №2 или №13 стали бесплатными — выберите другие платные задания для проверки');
  process.exit(1);
}

/* Заголовок окна после пробной генерации (content/generatorUi.ts). */
const OKNO_TEKST = 'Лист готов — его можно скачать и распечатать';
/* Номер для показа: в адресе — номер хранения, на экране — номер ЕГЭ. */
const ege = (no) => String(nomerRazdela(Number(no)));

const OUT = path.join(APP, 'out');
if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет папки сборки out: сначала pnpm build');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const server = http.createServer((req, res) => {
  let file = path.join(OUT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const BASE = 'http://127.0.0.1:' + server.address().port;

let checks = 0;
const errors = [];
function check(ok, text) {
  checks += 1;
  if (!ok) errors.push(text);
}

const browser = await chromium.launch();
async function posetitel({ proverka = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((klyuch) => {
    try {
      localStorage.setItem(
        'budetege:cookie-notice:v1',
        JSON.stringify({ seen: true, analytics: false }),
      );
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
      if (klyuch) localStorage.setItem('budetege:dostup:proverka', 'true');
    } catch {
      /* без хранилища */
    }
  }, proverka);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`ошибка на странице: ${e}`));
  return { ctx, page };
}

const OKNO = '.gen-sheet__title';
const okno = async (page) =>
  (await page.locator(OKNO).count()) > 0 ? await page.locator(OKNO).first().innerText() : null;

/* ── Бесплатные навсегда: без счётчика ─────────────────────────── */
{
  const { ctx, page } = await posetitel();
  for (const no of BESPLATNYE) {
    await page.goto(`${BASE}/zadaniya/${kod(no)}/generator/`, { waitUntil: 'networkidle' });
    const go = page.locator('.gen-strip .gen-go');
    await go.waitFor();
    const podpis = (await page.locator('[data-testid="gen-probnye"]').innerText()).trim();
    check(podpis === 'Этот генератор бесплатный — без ограничений', `№${no}: подпись «${podpis}»`);
    await go.click();
    await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
    await go.click();
    await page.waitForTimeout(400);
    check((await okno(page)) === null, `№${no} (бесплатный): вторая генерация с окном тарифов`);
  }
  await ctx.close();
}

/* ── Платные задания: одна пробная, окно со снимком и ценами ─────── */
const OPLATA = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === '1';
{
  const { ctx, page } = await posetitel();
  for (const no of PLATNYE) {
    await page.goto(`${BASE}/zadaniya/${kod(no)}/generator/`, { waitUntil: 'networkidle' });
    check(
      (await page.locator('.gen-zamok').count()) === 0,
      `№${no}: закрытая карточка вместо генератора`,
    );
    const go = page.locator('.gen-strip .gen-go');
    await go.waitFor();
    const schyotchik = page.locator('[data-testid="gen-probnye"]');
    check(
      (await schyotchik.innerText()).trim() === 'Осталось пробных генераций: 1',
      `№${no}: до клика счётчик «${await schyotchik.innerText()}»`,
    );
    await go.click();
    await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
    check((await okno(page)) === null, `№${no}: первая генерация не прошла`);
    check(
      (await schyotchik.innerText()).trim() === 'Осталось пробных генераций: 0',
      `№${no}: после первой счётчик «${await schyotchik.innerText()}»`,
    );
    await go.click();
    await page.waitForTimeout(400);
    check((await okno(page)) === OKNO_TEKST, `№${no}: вторая генерация без окна тарифов`);
    const paywall = page.locator('[data-testid="paywall"]');
    const tekstOkna = await paywall.innerText();
    check(
      tekstOkna.includes(`№${ege(no)} `),
      `№${no}: в окне не номер ЕГЭ №${ege(no)}: «${tekstOkna}»`,
    );
    const img = paywall.locator('img');
    const src = (await img.getAttribute('src')) ?? '';
    const zagruzhena = await img.evaluate((el) => el.complete && el.naturalWidth > 0);
    check(zagruzhena, `№${no}: снимок листа учителя не загрузился (${src})`);
    check(
      src.includes(`list-uchitelya-${no}.webp`) || src.includes('tri-lista'),
      `№${no}: снимок не того листа: ${src}`,
    );
    if (OPLATA) {
      const ege_ = page.locator('[data-testid="paywall-ege"]');
      const mes = page.locator('[data-testid="paywall-mesyac"]');
      check(
        /^Открыть за [\d\s]+\s₽ до ЕГЭ$/u.test((await ege_.innerText()).trim()),
        `№${no}: кнопка «до ЕГЭ»: «${await ege_.innerText()}»`,
      );
      check(
        /^Попробовать за [\d\s]+\s₽$/u.test((await mes.innerText()).trim()),
        `№${no}: кнопка «месяц»: «${await mes.innerText()}»`,
      );
      check(
        (await ege_.getAttribute('href')) === '/oplata/?srok=ege',
        `№${no}: «до ЕГЭ» ведёт не на оплату`,
      );
      check(
        (await mes.getAttribute('href')) === '/oplata/?srok=d30',
        `№${no}: месяц ведёт не на оплату`,
      );
      check(
        tekstOkna.includes('Возврат 100% стоимости в течение 7 календарных дней'),
        `№${no}: нет условия возврата`,
      );
    } else {
      check(
        (await page.locator('.gen-zamok__knopki a[href="/tarify/"]').count()) === 1,
        `№${no}: без оплаты нет ссылки на тарифы`,
      );
    }
    await page.keyboard.press('Escape');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
    check(true, `№${no}: лист после перезагрузки на месте`);
  }
  await ctx.close();
}

/* ── Генераторы базы: открыты целиком, без счётчика ─────────── */
{
  const { ctx, page } = await posetitel();
  for (const no of ['5', '12']) {
    await page.goto(`${BASE}/baza/zadaniya/${no}/generator/`, { waitUntil: 'networkidle' });
    await page.locator('section.gen').waitFor();
    check((await page.locator('.gen-zamok').count()) === 0, `база №${no}: генератор закрыт`);
    const go = page.locator('.gen-strip .gen-go');
    await go.click();
    await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
    await go.click();
    await page.waitForTimeout(400);
    check((await okno(page)) === null, `база №${no}: вторая генерация с окном тарифов`);
  }
  await ctx.close();
}

/* ── «Собрать вариант» ────────────────────────────────────────── */
{
  const { ctx, page } = await posetitel();
  await page.goto(`${BASE}/variant/`, { waitUntil: 'networkidle' });
  const go = page.locator('button.var-btn--tyoplyy', { hasText: /Сформировать|Перегенерировать/ });
  await go.first().waitFor();
  check(
    (await page.locator('[data-testid="var-probnye"]').innerText()).trim() ===
      'Осталось пробных генераций: 1',
    '«Собрать вариант»: счётчик не виден до клика',
  );
  await go.first().click();
  await page.locator('button.var-btn--tyoplyy', { hasText: 'Перегенерировать' }).waitFor({
    timeout: 60000,
  });
  check((await okno(page)) === null, '«Собрать вариант»: первая генерация не прошла');
  await go.first().click();
  await page.waitForTimeout(400);
  check((await okno(page)) === OKNO_TEKST, '«Собрать вариант»: вторая генерация без окна тарифов');
  await ctx.close();
}

/* ── Ключ проверок открывает всё ─────────────────────────────── */
{
  const { ctx, page } = await posetitel({ proverka: true });
  await page.goto(`${BASE}/zadaniya/${kod('13')}/generator/`, { waitUntil: 'networkidle' });
  await page.locator('section.gen').waitFor();
  check(
    (await page.locator('.gen-zamok').count()) === 0,
    'ключ проверок: платный генератор закрыт',
  );
  check(
    (await page.locator('[data-testid="gen-probnye"]').count()) === 0,
    'ключ проверок: счётчик пробных у полного доступа',
  );
  const go = page.locator('.gen-strip .gen-go');
  await go.click();
  await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
  await go.click();
  await page.waitForTimeout(400);
  check((await okno(page)) === null, 'ключ проверок: вторая генерация с окном тарифов');
  await page.goto(`${BASE}/baza/zadaniya/12/generator/`, { waitUntil: 'networkidle' });
  await page.locator('section.gen').waitFor();
  check((await page.locator('.gen-zamok').count()) === 0, 'ключ проверок: база №12 закрыта');
  await page.locator('.gen-strip .gen-go').click();
  await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
  check(true, 'ключ проверок: база №12 собирает лист');
  await ctx.close();
}

await browser.close();
server.close();

if (errors.length > 0) {
  console.error(`Генераторы без тарифа: ${errors.length} из ${checks} проверок не прошли:`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log(`Генераторы без тарифа: проверок ${checks}, расхождений нет.`);
