#!/usr/bin/env node
/* scripts/check-dz2-otchet-site.mjs — подробный отчёт по ДЗ в браузере.

   Запуск (сборка со входом и новой выдачей ДЗ, адрес и ключ — ненастоящие,
   запросы к ним перехватывает мок, как в check-ustnyy-reyting-site.mjs):
     NEXT_PUBLIC_AUTH_ENABLED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
     NEXT_PUBLIC_SUPABASE_ANON_KEY=mock-anon-key NEXT_PUBLIC_DZ2=1 pnpm build
     pnpm test:dz2-otchet-site [--snimki <папка>]

   Сами функции базы (dz2_otchet, dz2_ustnyy_primery, права) проверяются
   на настоящей базе: supabase/tests/dz2-otchet.test.sql. Здесь — экран:
     1. учитель: сводка «верно из», номера ошибок ведут к задачам, все
        попытки по порядку, верный ответ, ошибки отмечены;
     2. «Только ошибки» прячет верные задачи и элементы без ошибок;
     3. примеры подхода устного счёта грузятся только при раскрытии и
        один раз; старые подходы — одной строкой, без пустых таблиц;
     4. карточки «знаю / не знаю», теория, вторая часть;
     5. 375 px — без прокрутки вбок;
     6. ученик до сдачи — понятный текст, а не пустая страница. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { welcomeSeen } from './lib/onboarding.mjs';
import { bezBanneraCookieVsyudu } from './lib/cookie-notice.mjs';

bezBanneraCookieVsyudu(chromium);

const OUT = path.join(APP, 'out');
const SUPABASE = 'http://127.0.0.1:54321';
const args = process.argv.slice(2);
const SNIMKI = args.includes('--snimki') ? path.resolve(args[args.indexOf('--snimki') + 1]) : null;
if (SNIMKI !== null) fs.mkdirSync(SNIMKI, { recursive: true });
if (!fs.existsSync(path.join(OUT, 'kabinet', 'dz2', 'otchet', 'index.html'))) {
  console.error('Нет out/kabinet/dz2/otchet/ — сначала pnpm build (со входом и ДЗ, см. начало файла).');
  process.exit(1);
}

const failures = [];
let checks = 0;
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
  console.log(`  ${ok ? 'ok' : 'НЕТ'}  ${what}`);
  return ok;
}

/* ── Мок ───────────────────────────────────────────────────── */

const UCHITEL = { id: 'b1000000-0000-0000-0000-000000000000', email: 't1@x.ru', name: 'Учитель' };
const UCHENIK = { id: 'c1000000-0000-0000-0000-000000000000', email: 's1@x.ru', name: 'Аня' };
const HW = 'd1000000-0000-0000-0000-000000000000';

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function sessiya(u, rol) {
  const exp = Math.floor(Date.now() / 1000) + 24 * 3600;
  return {
    access_token: `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: u.id, email: u.email, role: 'authenticated', exp })}.mock`,
    token_type: 'bearer',
    expires_in: 24 * 3600,
    expires_at: exp,
    refresh_token: 'r-1',
    user: {
      id: u.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: u.email,
      user_metadata: { name: u.name, role: rol },
      app_metadata: { provider: 'email' },
    },
  };
}

const zadacha = (position, state, attempts, answers, extra = {}) => ({
  id: `t${position}`,
  position,
  kind: '8.A',
  task_ref: `8.A|${position}`,
  question_html: `<p>Условие задачи ${position}: найдите значение выражения.</p>`,
  answer_key: String(position * 10),
  state,
  attempts,
  hint_steps: 0,
  seconds: 95,
  answers: answers.map(([a, ok, vid = 'answer']) => ({ a, ok, vid, at: '2026-12-09T10:00:00Z' })),
  ...extra,
});

const OTCHET = {
  id: HW,
  title: 'ДЗ к пятнице',
  rol: 'uchitel',
  kontrol: false,
  hints_allowed: true,
  solutions_when: 'instant',
  status: 'submitted',
  submitted_at: '2026-12-09T18:00:00Z',
  due_at: '2026-12-12T20:59:00Z',
  uchenik: { id: UCHENIK.id, name: 'Аня Петрова' },
  items: [
    {
      id: 'i1', position: 1, kind: 'opornye', task_no: 8, title: 'Опорные: степени', goal_kind: 'all',
      progress: { done: 4, need: 4, completed: true },
      tasks: [
        zadacha(1, 'right', 1, [['10', true]]),
        zadacha(2, 'wrong', 3, [['abc', false, 'format'], ['21', false], ['22', false], ['23', false]], { hint_steps: 2 }),
        zadacha(3, 'right', 2, [['31', false], ['30', true]]),
        zadacha(4, 'open', 0, []),
      ],
    },
    {
      id: 'i2', position: 2, kind: 'ustnyy', task_no: null, title: 'Устный счёт: квадраты', goal_kind: 'all',
      spec: { priyomy: ['kvadraty-11-30'], uroven: 1, cel: 'verno', n: 20 },
      progress: { done: 12, need: 20, completed: false, cel: 'verno' },
      ustnyy: {
        podhody: [
          { id: 'p2', created_at: '2026-12-09T11:00:00Z', rezhim: 'seriya', uroven: 1, sek: 75, verno: 9, vsego: 10 },
          { id: 'p1', created_at: '2026-12-08T11:00:00Z', rezhim: 'seriya', uroven: 1, sek: 60, verno: 3, vsego: 3 },
        ],
        priyomy: [{ priyom: 'kvadraty-11-30', vsego: 13, oshibok: 1 }],
        bez_podrobnostey: 0,
      },
    },
    {
      id: 'i3', position: 3, kind: 'ustnyy', task_no: null, title: 'Устный счёт: старый', goal_kind: 'all',
      progress: { done: 8, need: 10, completed: false, cel: 'verno' },
      ustnyy: { podhody: [], priyomy: [], bez_podrobnostey: 8 },
    },
    {
      id: 'i4', position: 4, kind: 'kartochki', task_no: 5, title: 'Карточки №5', goal_kind: 'all',
      progress: { done: 3, need: 3, completed: true }, completed_at: '2026-12-09T12:00:00Z',
      kartochki: [
        { card_id: '5-nesovmestnye', znayu: true, raz: 1, oshibok: 0, last_at: '2026-12-09T12:00:00Z' },
        { card_id: '5-protivopolozhnye', znayu: false, raz: 2, oshibok: 2, last_at: '2026-12-09T12:00:00Z' },
      ],
    },
    {
      id: 'i5', position: 5, kind: 'teoriya', task_no: 8, title: 'Глава «Степени»', goal_kind: 'all',
      progress: { done: 1, need: 1, completed: true }, completed_at: '2026-12-09T09:00:00Z',
    },
    {
      id: 'i6', position: 6, kind: 'chast2', task_no: 13, title: 'Вторая часть', goal_kind: 'all',
      progress: { done: 0, need: 1, completed: false },
    },
  ],
};

const PRIMERY = Array.from({ length: 10 }, (_, i) => {
  const n = 11 + i;
  const verno = i !== 3;
  return { pos: i + 1, priyom: 'kvadraty-11-30', d: [String(n)], expr: `${n}^2`, otvet: String(n * n), vvod: verno ? String(n * n) : '200', verno, ms: 2100 + i * 100 };
});

function createMock(rol) {
  const st = { primery: 0, otchet: 0, otchetArgs: null };
  const u = rol === 'tutor' ? UCHITEL : UCHENIK;
  function handle(url, body) {
    const p = new URL(url).pathname;
    if (p === '/auth/v1/user') return { status: 200, body: sessiya(u, rol).user };
    if (p === '/auth/v1/token') return { status: 200, body: sessiya(u, rol) };
    if (p === '/rest/v1/rpc/dz2_otchet') {
      st.otchet += 1;
      st.otchetArgs = body === null ? {} : JSON.parse(body);
      if (rol !== 'tutor') {
        return { status: 400, body: { code: '23514', message: 'not_submitted: подробности откроются после сдачи', details: null, hint: null } };
      }
      return { status: 200, body: OTCHET };
    }
    if (p === '/rest/v1/rpc/dz2_ustnyy_primery') {
      st.primery += 1;
      return { status: 200, body: PRIMERY, delay: 300 };
    }
    if (p.startsWith('/rest/v1/rpc/')) return { status: 200, body: null };
    if (p.startsWith('/rest/v1/')) return { status: 200, body: [] };
    return { status: 200, body: {} };
  }
  return { st, handle, u, rol };
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers':
    'apikey, authorization, content-type, x-client-info, x-supabase-api-version, prefer, accept, accept-profile, content-profile',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
};

/* ── Сервер и браузер ──────────────────────────────────────── */

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let file = path.join(OUT, url);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(OUT) || !fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

async function context(mock, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: SNIMKI === null ? 1 : 2, ...opts });
  await welcomeSeen(ctx);
  await ctx.addInitScript((s) => {
    try {
      localStorage.setItem('budetege-auth', s);
      localStorage.setItem('budetege:auth:remember', '1');
    } catch {
      /* нет хранилища */
    }
  }, JSON.stringify(sessiya(mock.u, mock.rol)));
  await ctx.route(`${SUPABASE}/**`, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    const out = mock.handle(req.url(), req.postData());
    if (out.delay) await new Promise((r) => setTimeout(r, out.delay));
    await route.fulfill({
      status: out.status,
      headers: { ...CORS, 'content-type': 'application/json' },
      body: out.body === null ? 'null' : JSON.stringify(out.body),
    });
  });
  return ctx;
}

async function open(ctx, url, wait) {
  const p = await ctx.newPage();
  p.setDefaultTimeout(20_000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(BASE + url, { waitUntil: 'load' });
  await p.locator(wait).first().waitFor({ state: 'visible' });
  return p;
}

async function snimok(p, name) {
  if (SNIMKI === null) return;
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(SNIMKI, `${name}.png`), fullPage: true });
}

const ADRES = `/kabinet/dz2/otchet/?id=${HW}&uchenik=${UCHENIK.id}`;

/* ── 1–4. Учитель ──────────────────────────────────────────── */
console.log('1. Учитель: сводка, задачи, ошибки');
{
  const mock = createMock('tutor');
  const ctx = await context(mock);
  const p = await open(ctx, ADRES, '[data-svodka]');
  check(mock.st.otchetArgs?.p_student === UCHENIK.id && mock.st.otchetArgs?.p_id === HW, 'запрос отчёта — по ДЗ и ученику из адреса');
  const svodka = await p.locator('[data-svodka]').innerText();
  check(svodka.includes('2 из 4 верно'), `сводка «2 из 4 верно»: ${svodka.replace(/\s+/g, ' ')}`);
  const nomera = await p.locator('.dz2-otchet__oshibka-ssylka').allInnerTexts();
  check(nomera.join(',') === '№1.2', `номера ошибок: ${nomera}`);
  check((await p.locator('#z-1-2.is-oshibka').count()) === 1, 'ссылка ошибки ведёт к отмеченной задаче');
  const popytki = await p.locator('#z-1-2 .dz2-otchet__popytka').allInnerTexts();
  check(popytki.length === 4 && popytki[0].includes('abc') && popytki[3].includes('23'), `все попытки по порядку: ${popytki.join(' | ')}`);
  check((await p.locator('#z-1-2 .dz2-otchet__popytka.is-net').count()) === 3, 'неверные попытки — красные');
  const meta = await p.locator('#z-1-2 .dz2-otvety__meta').innerText();
  check(meta.includes('верный ответ: 20') && meta.includes('попыток: 3') && meta.includes('шагов подсказки: 2'), `верный ответ, попытки, подсказки: ${meta}`);
  check((await p.locator('#z-1-3').getAttribute('data-isxod')) === 'verno-ne-srazu', 'верно не с первой попытки');
  check((await p.locator('#z-1-4').getAttribute('data-isxod')) === 'ne-reshal', 'не решал');
  check((await p.locator('#z-1-1 details[open]').count()) === 0, 'условие свёрнуто по умолчанию');
  /* Старые подходы — строкой, без пустого списка подходов. */
  const staryy = p.locator('[data-item="i3"]');
  check((await staryy.locator('[data-starye]').innerText()).includes('засчитано 8'), 'старые подходы — итогом');
  check((await staryy.locator('.dz2-otchet__podhody').count()) === 0, 'у старого элемента нет пустого списка подходов');
  /* Карточки, теория, вторая часть. */
  const kart = p.locator('[data-item="i4"]');
  check((await kart.locator('.dz2-otchet__kartochka.is-oshibka').count()) === 1, 'карточка «не знаю» отмечена');
  check((await kart.innerText()).includes('отвечал 2 раз'), 'карточка: сколько раз отвечал');
  check((await p.locator('[data-item="i5"]').innerText()).includes('отмечено прочитанным'), 'теория: когда отмечено');
  check((await p.locator('[data-item="i6"]').innerText()).includes('пока не подключена'), 'вторая часть — честно');
  await snimok(p, 'otchet-1280');

  console.log('2. Устный счёт: примеры при раскрытии');
  check(mock.st.primery === 0, 'примеры не грузятся до раскрытия');
  const podhod = p.locator('[data-podhod="p2"]');
  await podhod.locator('summary').click();
  await podhod.locator('.dz2-otchet__primer').first().waitFor();
  check(mock.st.primery === 1, 'примеры загружены при раскрытии');
  check((await podhod.locator('.dz2-otchet__primer').count()) === 10, 'все 10 примеров');
  check((await podhod.locator('.dz2-otchet__primer.is-oshibka').count()) === 1, 'ошибка примера выделена');
  const oshibkaPrimera = await podhod.locator('.dz2-otchet__primer.is-oshibka').innerText();
  check(oshibkaPrimera.includes('200') && oshibkaPrimera.includes('196'), `ввод и верный ответ: ${oshibkaPrimera.replace(/\s+/g, ' ')}`);
  check((await podhod.locator('.dz2-otchet__primer .katex').count()) > 0, 'пример — формулой, как у ученика');
  await podhod.locator('summary').click();
  await podhod.locator('summary').click();
  check(mock.st.primery === 1, 'повторное раскрытие — без нового запроса');
  check((await p.locator('.dz2-otchet__priyomy').innerText()).includes('ошибок 1 из 13'), 'сводка по приёмам');

  console.log('3. Только ошибки');
  await p.getByRole('button', { name: 'Только ошибки' }).click();
  check((await p.locator('#z-1-1').count()) === 0 && (await p.locator('#z-1-2').count()) === 1, 'верные задачи скрыты, ошибки на месте');
  check((await p.locator('[data-item="i5"]').count()) === 0, 'элемент без ошибок скрыт');
  check((await p.locator('[data-podhod="p1"]').count()) === 0, 'подход без ошибок скрыт');
  check((await podhod.locator('.dz2-otchet__primer').count()) === 1, 'в подходе — только ошибочный пример');
  await p.getByRole('button', { name: 'Показать всё' }).click();
  check((await p.locator('#z-1-1').count()) === 1, '«Показать всё» возвращает задачи');
  check(p.errors.length === 0, `ошибок на странице нет ${p.errors.join('; ')}`);
  await ctx.close();
}

console.log('4. Телефон 375 px');
{
  const mock = createMock('tutor');
  const ctx = await context(mock, { viewport: { width: 375, height: 800 } });
  const p = await open(ctx, ADRES, '[data-svodka]');
  const podhod = p.locator('[data-podhod="p2"]');
  await podhod.locator('summary').click();
  await podhod.locator('.dz2-otchet__primer').first().waitFor();
  const shire = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(shire <= 0, `без прокрутки вбок (лишних ${shire} px)`);
  await snimok(p, 'otchet-375');
  await ctx.close();
}

console.log('5. Ученик до сдачи');
{
  const mock = createMock('student');
  const ctx = await context(mock);
  const p = await open(ctx, `/kabinet/domashki/otchet/?id=${HW}`, '.dz2-otchet');
  await p.getByText('Подробности откроются после сдачи ДЗ.').waitFor();
  check(mock.st.otchetArgs !== null && mock.st.otchetArgs.p_student === undefined, 'ученик просит свой отчёт без чужого id');
  check((await p.locator('[data-svodka]').count()) === 0, 'ученику до сдачи — текст вместо пустого отчёта');
  await ctx.close();
}

await browser.close();
server.close();
console.log(`\nОтчёт по ДЗ в браузере: ${checks} проверок, не прошло ${failures.length}.`);
if (failures.length > 0) {
  for (const f of failures) console.error(`  НЕТ ${f}`);
  process.exit(1);
}
