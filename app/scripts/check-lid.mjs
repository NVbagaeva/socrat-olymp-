#!/usr/bin/env node
/* scripts/check-lid.mjs — форма лид-магнита в браузере (docs/lid-magnit.md).

   Запуск после сборки со входом и флагом формы:
     NEXT_PUBLIC_AUTH_ENABLED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
     NEXT_PUBLIC_SUPABASE_ANON_KEY=mock-anon-key NEXT_PUBLIC_LID_MAGNIT=1 pnpm build
     node scripts/check-lid.mjs [папка-для-снимков]

   Функция базы lead_ostavit и проверка домена — мок внутри Playwright.
   Проверяется:
     — /dlya-uchitelya/: форма под первым экраном, роль «Учитель» выбрана;
       без почты, роли или галочки — подсказка, а запроса нет; с ними —
       почта, роль, место, согласие, редакция документов, посетитель и
       метки уходят в базу; на месте формы — «Готово» и Telegram;
     — ловушка для ботов не видна и не в порядке Tab;
     — ответ базы too_many — понятная подсказка;
     — страница раздела профиля: форма в конце, роль не выбрана, у пустых
       переключателей нет «черты»; раздел базы — без формы;
     — окно ограничения генератора: кнопка «Пока не готовы платить?»
       открывает форму с местом paywall;
     — /tarify/: курсор за верхний край — карточка у нижнего края, один
       раз за сеанс; после нажатия оплаты — не показывается;
     — главная: формы нет; телефон 390 — без горизонтальной прокрутки. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP, requireSrc } from './lib/load-ts.mjs';
import { pathToFileURL } from 'node:url';
import { kod } from './lib/adres.mjs';

const OUT = path.join(APP, 'out');
if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет папки сборки out: сначала pnpm build');
  process.exit(1);
}
const SHOTS = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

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

let checks = 0;
const errors = [];
function check(ok, text) {
  checks += 1;
  if (!ok) errors.push(text);
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
};

/* Файл варианта: один путь у сайта и у рассыльщика, файл на месте. */
{
  const { LID_PDF } = requireSrc('content/lidMagnit.ts');
  const pisma = await import(
    pathToFileURL(path.join(APP, '..', 'infra/lite/notifier/pisma.mjs')).href
  );
  check(pisma.LID_PDF === LID_PDF, `путь к PDF: сайт ${LID_PDF}, рассыльщик ${pisma.LID_PDF}`);
  check(
    fs.existsSync(path.join(OUT, LID_PDF)),
    `в сборке нет файла ${LID_PDF} (pnpm build:lid-pdf)`,
  );
}

/* Адреса сайта из писем по расписанию (infra/lite/notifier/seriya.mjs)
   есть в сборке: переехала страница — письма не ведут в 404. */
{
  const { ADRESA_PISEM } = await import(
    pathToFileURL(path.join(APP, '..', 'infra/lite/notifier/seriya.mjs')).href
  );
  for (const adres of Object.values(ADRESA_PISEM)) {
    check(
      fs.existsSync(path.join(OUT, adres, 'index.html')),
      `письма ведут на ${adres}, а его нет в сборке`,
    );
  }
}

const browser = await chromium.launch();

async function posetitel({ width = 1280, otvet = null, coarse = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    hasTouch: coarse,
    isMobile: coarse,
  });
  const lidy = [];
  await ctx.route('**/rest/v1/rpc/lead_ostavit', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    lidy.push(JSON.parse(req.postData() ?? '{}'));
    if (otvet !== null) {
      return route.fulfill({
        status: 400,
        headers: { ...CORS, 'content-type': 'application/json' },
        body: JSON.stringify({ code: '23514', message: otvet }),
      });
    }
    return route.fulfill({
      status: 200,
      headers: { ...CORS, 'content-type': 'application/json' },
      body: '{"ok":true}',
    });
  });
  await ctx.route('**/rest/v1/rpc/track', (route) => route.fulfill({ status: 204, headers: CORS }));
  await ctx.route('**/pochta/mx**', (route) =>
    route.fulfill({
      status: 200,
      headers: { ...CORS, 'content-type': 'application/json' },
      body: '{"ok":true}',
    }),
  );
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem(
        'budetege:cookie-notice:v1',
        JSON.stringify({ seen: true, analytics: false }),
      );
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
    } catch {
      /* без хранилища */
    }
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`ошибка на странице ${page.url()}: ${e}`));
  return { ctx, page, lidy };
}

const bezProkrutki = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function snimok(page, loc, imya) {
  if (SHOTS === null) return;
  await loc.screenshot({ path: path.join(SHOTS, `${imya}.png`) });
}

/* ── /dlya-uchitelya/ ─────────────────────────────────────────── */
for (const width of [390, 1280]) {
  const { ctx, page, lidy } = await posetitel({ width });
  await page.goto(
    `${BASE}/dlya-uchitelya/?utm_source=telegram&utm_medium=channel&utm_campaign=2026-12-15-start`,
    {
      waitUntil: 'networkidle',
    },
  );
  const forma = page.locator('[data-lid="dlya-uchitelya"]');
  check((await forma.count()) === 1, `/dlya-uchitelya/ ${width}: нет формы`);
  check(
    (await forma.getAttribute('id')) === 'variant-pdf',
    `${width}: у формы нет якоря #variant-pdf`,
  );
  check(
    await forma.locator('input[type="radio"][value="uchitel"]').isChecked(),
    `${width}: на странице для учителя роль «Учитель» не выбрана`,
  );
  check(await bezProkrutki(page), `/dlya-uchitelya/ ${width}: горизонтальная прокрутка`);
  await snimok(page, forma, `lid-dlya-uchitelya-${width}`);

  /* Ловушка: не видна и не в порядке Tab. */
  const lovushka = forma.locator('input[name="website"]');
  check(
    !(await lovushka.isVisible()) || (await lovushka.boundingBox())?.x < -1000,
    `${width}: ловушка видна`,
  );
  check((await lovushka.getAttribute('tabindex')) === '-1', `${width}: ловушка в порядке Tab`);

  const knopka = forma.locator('[data-testid="lid-knopka"]');
  await knopka.click();
  await forma
    .getByText('Проверьте адрес почты')
    .waitFor({ timeout: 3000 })
    .catch(() => {});
  check(
    await forma.getByText('Проверьте адрес почты').isVisible(),
    `${width}: пустая почта без подсказки`,
  );
  await forma.locator('input[name="email"]').fill('Masha@Example.ru');
  await knopka.click();
  check(
    await forma.getByText('Отметьте галочку').isVisible(),
    `${width}: без галочки нет подсказки`,
  );
  check(lidy.length === 0, `${width}: без галочки запрос ушёл`);
  await forma.locator('input[name="lid-soglasie"]').check();
  await knopka.click();
  await forma
    .locator('[data-testid="lid-gotovo"]')
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  check(
    (await forma.locator('[data-testid="lid-gotovo"]').textContent())?.includes('Masha@Example.ru'),
    `${width}: после отправки нет «Готово» с почтой`,
  );
  const tg = forma.locator('a:has-text("Забрать ещё 2 варианта в Telegram")');
  check(
    (await tg.getAttribute('href')) === 'https://t.me/budet_na_ege_math',
    `${width}: нет кнопки «Забрать ещё 2 варианта в Telegram»`,
  );
  const l = lidy[0] ?? {};
  check(
    l.p_email === 'Masha@Example.ru' &&
      l.p_rol === 'uchitel' &&
      l.p_mesto === 'dlya-uchitelya' &&
      l.p_soglasie === true &&
      /^\d{4}-\d{2}-\d{2}$|^chernovik$/.test(l.p_versiya) &&
      l.p_hp === '' &&
      /^[a-z0-9]{16,40}$/.test(l.p_anon ?? '') &&
      l.p_utm?.source === 'telegram' &&
      l.p_utm?.campaign === '2026-12-15-start',
    `${width}: в базу ушло не то: ${JSON.stringify(l)}`,
  );
  await snimok(page, forma, `lid-gotovo-${width}`);
  await ctx.close();
}

/* ── Ответ базы: слишком много заявок ─────────────────────────── */
{
  const { ctx, page } = await posetitel({ otvet: 'too_many: слишком много заявок' });
  await page.goto(`${BASE}/dlya-uchitelya/`, { waitUntil: 'networkidle' });
  const forma = page.locator('[data-lid="dlya-uchitelya"]');
  await forma.locator('input[name="email"]').fill('a@b.ru');
  await forma.locator('input[name="lid-soglasie"]').check();
  await forma.locator('[data-testid="lid-knopka"]').click();
  await page.waitForTimeout(800);
  check(
    await forma.getByText('Слишком много заявок с этого адреса').isVisible(),
    'too_many: нет понятной подсказки',
  );
  await ctx.close();
}

/* ── Раздел профиля и раздел базы ─────────────────────────────── */
{
  const { ctx, page, lidy } = await posetitel({ width: 390 });
  await page.goto(`${BASE}/zadaniya/${kod('13')}/`, { waitUntil: 'networkidle' });
  const forma = page.locator('[data-lid="razdel"]');
  check((await forma.count()) === 1, 'раздел профиля: нет формы в конце');
  const poryadok = await page.evaluate(() => {
    const f = document.querySelector('[data-lid="razdel"]');
    const n = document.querySelector('.chit-takzhe');
    return f !== null && n !== null && (f.compareDocumentPosition(n) & 4) !== 0;
  });
  check(poryadok, 'раздел профиля: форма не перед «Читайте также»');
  check(
    !(await forma.locator('input[type="radio"]:checked').count()),
    'раздел профиля: роль выбрана заранее',
  );
  const cherta = await forma
    .locator('input[type="radio"]')
    .first()
    .evaluate((el) => getComputedStyle(el, '::after').content);
  check(cherta === 'none' || cherta === 'normal', `пустой переключатель с чертой (${cherta})`);
  check(await bezProkrutki(page), 'раздел 390: горизонтальная прокрутка');
  await snimok(page, forma, 'lid-razdel-390');
  await forma.locator('input[name="email"]').fill('u@x.ru');
  await forma.locator('input[name="lid-soglasie"]').check();
  await forma.locator('[data-testid="lid-knopka"]').click();
  check(
    await forma.getByText('Выберите: учитель вы или ученик').isVisible(),
    'раздел: без роли нет подсказки',
  );
  await forma.locator('input[type="radio"][value="uchenik"]').check();
  await forma.locator('[data-testid="lid-knopka"]').click();
  await forma
    .locator('[data-testid="lid-gotovo"]')
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  check(
    lidy[0]?.p_mesto === 'razdel' && lidy[0]?.p_rol === 'uchenik',
    `раздел: ${JSON.stringify(lidy[0])}`,
  );

  const baza = fs
    .readdirSync(path.join(OUT, 'baza'), { withFileTypes: true })
    .find((d) => d.isDirectory() && fs.existsSync(path.join(OUT, 'baza', d.name, 'index.html')));
  if (baza) {
    await page.goto(`${BASE}/baza/${baza.name}/`, { waitUntil: 'networkidle' });
    check(
      (await page.locator('[data-lid]').count()) === 0,
      `раздел базы /baza/${baza.name}/: форма лид-магнита (база не продаётся)`,
    );
  }
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  check((await page.locator('[data-lid]').count()) === 0, 'главная: форма лид-магнита');
  await ctx.close();
}

/* ── Окно ограничения генератора ──────────────────────────────── */
{
  const { ctx, page, lidy } = await posetitel({ width: 1280 });
  await page.goto(`${BASE}/zadaniya/${kod('13')}/generator/`, { waitUntil: 'networkidle' });
  await page.locator('.gen-go').first().click();
  await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
  await page.locator('.gen-go').first().click();
  const raskryt = page.locator('[data-testid="lid-raskryt"]');
  await raskryt.waitFor({ timeout: 8000 }).catch(() => {});
  check((await raskryt.count()) === 1, 'окно ограничения: нет кнопки «Пока не готовы платить?»');
  if ((await raskryt.count()) === 1) {
    await raskryt.click();
    const forma = page.locator('[data-lid="paywall"]');
    await forma.waitFor({ timeout: 5000 }).catch(() => {});
    check((await forma.count()) === 1, 'окно ограничения: форма не открылась');
    await forma.locator('input[name="email"]').fill('t@x.ru');
    await forma.locator('input[type="radio"][value="uchitel"]').check();
    await forma.locator('input[name="lid-soglasie"]').check();
    await forma.locator('[data-testid="lid-knopka"]').click();
    await forma
      .locator('[data-testid="lid-gotovo"]')
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    check(lidy[0]?.p_mesto === 'paywall', `окно ограничения: ${JSON.stringify(lidy[0])}`);
    await snimok(page, page.locator('[data-testid="paywall"]'), 'lid-paywall-1280');
  }
  await ctx.close();
}

/* ── Выход со страницы тарифов ────────────────────────────────── */
const naVyhod = (page) =>
  page.evaluate(() =>
    document.dispatchEvent(
      new MouseEvent('mouseout', { bubbles: true, clientX: 400, clientY: 0, relatedTarget: null }),
    ),
  );
{
  const { ctx, page, lidy } = await posetitel({ width: 1280 });
  await page.goto(`${BASE}/tarify/`, { waitUntil: 'networkidle' });
  check((await page.locator('[data-testid="lid-vyhod"]').count()) === 0, 'тарифы: карточка сразу');
  await naVyhod(page);
  const karta = page.locator('[data-testid="lid-vyhod"]');
  await karta.waitFor({ timeout: 5000 }).catch(() => {});
  check((await karta.count()) === 1, 'тарифы: курсор за край — карточки нет');
  const ramka = await karta.boundingBox();
  check(ramka !== null && ramka.y + ramka.height >= 900 - 40, 'тарифы: карточка не у нижнего края');
  await snimok(page, karta, 'lid-tarify-vyhod-1280');
  await karta.locator('input[name="email"]').fill('v@x.ru');
  await karta.locator('input[type="radio"][value="uchenik"]').check();
  await karta.locator('input[name="lid-soglasie"]').check();
  await karta.locator('[data-testid="lid-knopka"]').click();
  await karta
    .locator('[data-testid="lid-gotovo"]')
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  check(lidy[0]?.p_mesto === 'tarify', `тарифы: ${JSON.stringify(lidy[0])}`);
  await karta.locator('button[aria-label="Закрыть"]').click();
  check((await karta.count()) === 0, 'тарифы: крестик не закрыл карточку');
  await page.reload({ waitUntil: 'networkidle' });
  await naVyhod(page);
  await page.waitForTimeout(600);
  check((await karta.count()) === 0, 'тарифы: карточка второй раз за сеанс');
  await ctx.close();
}
{
  const { ctx, page } = await posetitel({ width: 1280 });
  await page.route('**/oplata/**', (route) => route.abort());
  await page.goto(`${BASE}/tarify/`, { waitUntil: 'networkidle' });
  const oplata = page.locator('[data-oplata]').first();
  if ((await oplata.count()) === 1) {
    await oplata.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
    await oplata.click();
    await naVyhod(page);
    await page.waitForTimeout(600);
    check(
      (await page.locator('[data-testid="lid-vyhod"]').count()) === 0,
      'тарифы: после нажатия оплаты — карточка на выходе',
    );
  }
  await ctx.close();
}

/* ── /besplatnyy-variant/: превью, почта → PDF, Telegram → PDF ─── */
for (const width of [360, 390, 430, 1280]) {
  const { ctx, page, lidy } = await posetitel({ width, coarse: width < 500 });
  const sobytiya = [];
  await page.route('**/rest/v1/rpc/track', (route) => {
    const req = route.request();
    if (req.method() === 'POST') sobytiya.push(JSON.parse(req.postData() ?? '{}'));
    return route.fulfill({ status: 204, headers: CORS });
  });
  await page.addInitScript(() => localStorage.setItem('budetege:voronka:proverka', '1'));
  await page.goto(`${BASE}/besplatnyy-variant/`, { waitUntil: 'networkidle' });
  const stranica = page.locator('[data-testid="besplatnyy-variant"]');
  check(
    (await page.locator('h1').textContent())?.includes('Бесплатный вариант с ответами и решениями'),
    `/besplatnyy-variant/ ${width}: нет заголовка`,
  );
  const prevyu = stranica.locator('.bv__list img');
  check((await prevyu.count()) === 2, `${width}: нет двух превью листа`);
  for (const img of await prevyu.all()) {
    check(
      await img.evaluate((i) => i.complete && i.naturalWidth > 0),
      `${width}: превью не загрузилось`,
    );
  }
  check(await bezProkrutki(page), `/besplatnyy-variant/ ${width}: горизонтальная прокрутка`);
  if (width <= 430)
    await page.screenshot({ path: SHOTS ? path.join(SHOTS, `bv-verh-${width}.png`) : undefined });

  /* Почта: согласие обязательно, после отправки — сразу кнопка на PDF. */
  const forma = page.locator('[data-lid="stranica"]');
  check((await forma.count()) === 1, `${width}: нет формы почты`);
  const politika = forma.locator('a[href*="politika"]');
  check((await politika.count()) >= 1, `${width}: у галочки нет ссылки на политику`);
  await forma.locator('input[name="email"]').fill('uchenik@example.ru');
  await forma.locator('input[type="radio"][value="uchenik"]').check({ force: true });
  const knopka = forma.locator('[data-testid="lid-knopka"]');
  await knopka.click();
  check(lidy.length === 0, `${width}: без галочки запрос ушёл`);
  await forma.locator('input[name="lid-soglasie"]').check();
  await knopka.click();
  const pdf = forma.locator('[data-testid="lid-pdf"]');
  await pdf.waitFor({ timeout: 5000 }).catch(() => {});
  check(
    /^\/materials\/variant\/variant-ege-bagaeva\.pdf\?v=\w+$/.test(
      (await pdf.getAttribute('href')) ?? '',
    ),
    `${width}: после почты нет кнопки «Открыть вариант (PDF)»`,
  );
  check((lidy[0] ?? {}).p_mesto === 'stranica', `${width}: место формы не stranica`);
  check(await bezProkrutki(page), `${width}: после отправки горизонтальная прокрутка`);
  await snimok(page, page.locator('[data-testid="bv-pochta"]'), `bv-pochta-gotovo-${width}`);

  /* Telegram: без личных данных, канал в новой вкладке, PDF здесь. */
  const tgKnopka = page.locator('[data-testid="lid-telegram"]');
  check(
    (await tgKnopka.getAttribute('href')) === 'https://t.me/budet_na_ege_math' &&
      (await tgKnopka.getAttribute('target')) === '_blank',
    `${width}: кнопка Telegram не на канал в новой вкладке`,
  );
  const [vkladka] = await Promise.all([
    ctx.waitForEvent('page', { timeout: 3000 }).catch(() => null),
    tgKnopka.click(),
  ]);
  await vkladka?.close();
  const tgPdf = page.locator('[data-testid="lid-telegram-gotovo"] [data-testid="lid-pdf"]');
  await tgPdf.waitFor({ timeout: 3000 }).catch(() => {});
  check(
    /^\/materials\/variant\/variant-ege-bagaeva\.pdf\?v=\w+$/.test(
      (await tgPdf.getAttribute('href')) ?? '',
    ),
    `${width}: после Telegram нет кнопки на PDF`,
  );
  await page.waitForTimeout(800);
  check(
    sobytiya.some((e) => e.p_event === 'lead_telegram'),
    `${width}: нет события lead_telegram (${sobytiya.map((e) => e.p_event).join(',')})`,
  );
  await snimok(page, page.locator('[data-testid="bv-telegram"]'), `bv-telegram-${width}`);
  await ctx.close();
}

/* В подвале — ссылка на страницу варианта. */
{
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  check(html.includes('href="/besplatnyy-variant/"'), 'в подвале нет ссылки «Бесплатный вариант»');
}

await browser.close();
server.close();

if (errors.length > 0) {
  console.error(`Лид-магнит: проверок ${checks}, не прошло ${errors.length}:`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log(`Лид-магнит: все проверки прошли (${checks}).`);
