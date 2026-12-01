#!/usr/bin/env node
/* scripts/check-lab-cloud.mjs — доски лаборатории в аккаунте (pnpm test:lab-cloud).

   Запуск: сборка со входом, адрес сервера любой — запросы подменяются:
     NEXT_PUBLIC_AUTH_ENABLED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 \
     NEXT_PUBLIC_SUPABASE_ANON_KEY=mock-anon-key pnpm build && pnpm test:lab-cloud
   (или --base http://localhost:3000 для dev-сервера с теми же переменными).

   Таблицу lab_boards изображает сама проверка (перехват /rest/v1/lab_boards);
   права и пределы настоящей таблицы проверяет supabase/tests/lab-doski.test.sql.
   Проверяется:
     — вошедший сохраняет доску в аккаунт; на другом устройстве она в списке
       «Мои доски» и открывается;
     — доска из аккаунта дописывается туда сама, пока с ней работают;
     — гость сохраняет в браузер и видит подсказку войти; после входа доску
       из браузера можно перенести в аккаунт;
     — удаление доски из аккаунта; сервер недоступен — понятное сообщение. */
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { bezBanneraCookie } from './lib/cookie-notice.mjs';
import { serve } from './lab/server.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : def;
};
let base = arg('base', '');
let close = () => {};
if (!base) ({ base, close } = await serve(path.resolve(arg('out', path.join(APP, 'out')))));

const browser = bezBanneraCookie(await chromium.launch());
const fails = [];
let passed = 0;
const ok = (cond, what) => {
  if (cond) passed++;
  else {
    fails.push(what);
    console.log('  ✗ ' + what);
  }
};

/* ── Таблица lab_boards «на сервере» ── */
const table = new Map(); // id → { id, user_id, title, items_count, board, updated_at }
let down = false;
const USER = { id: 'e1000000-0000-0000-0000-000000000000', email: 't1@x.ru', user_metadata: { name: 'Репетитор', role: 'tutor' } };
const SESSION = JSON.stringify({ access_token: 'mock-access', refresh_token: 'mock-refresh', token_type: 'bearer', expires_in: 360000, expires_at: Math.floor(Date.now() / 1000) + 360000, user: USER });

async function device({ loggedIn }) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 760 } });
  if (loggedIn) await context.addInitScript((s) => localStorage.setItem('budetege-auth', s), SESSION);
  await context.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r.request().url().includes('/user') ? USER : {}) }));
  await context.route(/\/rest\/v1\/lab_boards/, async (route) => {
    const req = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (down) return route.fulfill({ status: 503, headers: cors, contentType: 'application/json', body: JSON.stringify({ message: 'нет связи' }) });
    if (req.headers().authorization !== 'Bearer mock-access') return route.fulfill({ status: 401, headers: cors, contentType: 'application/json', body: JSON.stringify({ message: 'permission denied for table lab_boards' }) });
    const url = new URL(req.url());
    const id = url.searchParams.get('id')?.replace(/^eq\./, '');
    const json = (status, body) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
    if (req.method() === 'GET') {
      const rows = [...table.values()].filter((r) => !id || r.id === id).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      const cols = (url.searchParams.get('select') ?? '*').split(',').map((c) => c.trim());
      const pick = (r) => (cols.includes('*') ? r : Object.fromEntries(cols.map((c) => [c, r[c]])));
      if ((req.headers().accept ?? '').includes('vnd.pgrst.object')) return rows.length === 1 ? json(200, pick(rows[0])) : json(406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' });
      return json(200, rows.map(pick));
    }
    if (req.method() === 'POST') {
      const body = req.postDataJSON();
      for (const row of Array.isArray(body) ? body : [body]) {
        if (JSON.stringify(row.board).length > 6_000_000) return json(400, { code: '23514', message: 'new row for relation "lab_boards" violates check constraint "lab_boards_board_check"' });
        table.set(row.id, { ...table.get(row.id), ...row, user_id: USER.id, updated_at: new Date().toISOString() });
      }
      return route.fulfill({ status: 201, headers: cors });
    }
    if (req.method() === 'DELETE') {
      if (id) table.delete(id);
      return route.fulfill({ status: 204, headers: cors });
    }
    return json(405, {});
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/lab/`, { timeout: 120000 });
  await page.waitForSelector('.lab-canvas', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__lab);
  return { page, context, errors };
}
const menu = async (page, item) => {
  await page.locator('.lab-hbtn[aria-label="Ещё"]').click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
};
const toast = (page) => page.locator('.lab-toast').textContent();
const draw = (page, n) =>
  page.evaluate((n) => {
    const l = window.__lab;
    for (let k = 0; k < n; k++) l.addItem({ type: 'stroke', x: k * 30, y: 0, props: { points: [[0, 0, 0.5], [20, 10, 0.5]], color: '#16326b', width: 3 } }, { select: false });
  }, n);

console.log('• вошедший сохраняет доску в аккаунт');
const A = await device({ loggedIn: true });
if (!(await A.page.evaluate(() => !!localStorage.getItem('budetege-auth')))) throw new Error('сессия не подставилась');
await A.page.locator('.lab-title input').fill('Урок про дроби');
await draw(A.page, 3);
await menu(A.page, 'Сохранить в «Мои доски»');
await A.page.waitForFunction(() => document.querySelector('.lab-toast')?.textContent.length > 0);
const t1 = await toast(A.page);
if (/Войдите|в этом браузере/.test(t1) && table.size === 0) {
  console.log('Досок в аккаунте на этой сборке нет (сборка без входа): соберите с NEXT_PUBLIC_AUTH_ENABLED=1. Проверка пропущена.');
  await browser.close();
  close();
  process.exit(arg('strict', '') ? 1 : 0);
}
ok(/в аккаунт/.test(t1), `сообщение говорит, что доска в аккаунте («${t1}»)`);
ok(table.size === 1, 'на сервере появилась одна доска');
const row = [...table.values()][0];
ok(row?.title === 'Урок про дроби' && row.items_count === 3 && row.board.items.length === 3, 'у неё название, число объектов и сами объекты');

console.log('• другое устройство того же пользователя');
const B = await device({ loggedIn: true });
ok((await B.page.evaluate(() => window.__lab.getState().board.items.length)) === 0, 'на новом устройстве доска пустая — в браузере ничего нет');
await menu(B.page, 'Мои доски');
ok(await B.page.locator('.lab-boards__open', { hasText: 'Урок про дроби' }).first().waitFor({ timeout: 5000 }).then(() => true, () => false), 'доска из аккаунта есть в списке');
ok(/в аккаунте/.test(await B.page.locator('.lab-boards__open').first().textContent()), 'и помечена «в аккаунте»');
await B.page.locator('.lab-boards__open', { hasText: 'Урок про дроби' }).first().click();
ok(await B.page.waitForFunction(() => window.__lab.getState().board.items.length === 3, null, { timeout: 5000 }).then(() => true, () => false), 'доска открылась на втором устройстве целиком');

console.log('• доска из аккаунта дописывается сама');
await draw(A.page, 2);
ok(await A.page.waitForFunction(() => true, null, { timeout: 100 }).then(() => true), 'нарисовали ещё две линии');
const saved = async () => [...table.values()][0]?.items_count;
for (let i = 0; i < 16 && (await saved()) !== 5; i++) await A.page.waitForTimeout(500);
ok((await saved()) === 5, 'через несколько секунд они на сервере без нажатия «Сохранить»');

console.log('• гость: браузер и подсказка войти; после входа — перенос в аккаунт');
const G = await device({ loggedIn: false });
await G.page.locator('.lab-title input').fill('Черновик гостя');
await draw(G.page, 1);
await menu(G.page, 'Сохранить в «Мои доски»');
await G.page.waitForFunction(() => document.querySelector('.lab-toast')?.textContent.length > 0);
ok(/в этом браузере/.test(await toast(G.page)) && table.size === 1, 'гость сохранил в браузер, на сервер ничего не ушло');
await menu(G.page, 'Мои доски');
ok(await G.page.locator('.lab-dialog a', { hasText: 'Войдите' }).isVisible(), 'в «Моих досках» — подсказка войти');
await G.page.evaluate((s) => localStorage.setItem('budetege-auth', s), SESSION);
await G.page.reload();
await G.page.waitForFunction(() => !!window.__lab);
await menu(G.page, 'Мои доски');
const local = G.page.locator('.lab-boards li', { hasText: 'Черновик гостя' });
ok(/в этом браузере/.test((await local.textContent().catch(() => '')) ?? ''), 'после входа доска из браузера видна рядом с досками аккаунта');
await local.getByRole('button', { name: 'В аккаунт' }).click();
ok(await G.page.waitForFunction(() => [...document.querySelectorAll('.lab-boards li')].some((li) => li.textContent.includes('Черновик гостя') && li.textContent.includes('в аккаунте')), null, { timeout: 5000 }).then(() => true, () => false), 'нажали «В аккаунт» — доска переехала');
ok(table.size === 2 && [...table.values()].some((r) => r.title === 'Черновик гостя'), 'на сервере теперь две доски');
ok((await G.page.locator('.lab-boards li', { hasText: 'Черновик гостя' }).count()) === 1, 'копии в браузере не осталось');

console.log('• удаление и недоступный сервер');
await G.page.locator('.lab-boards li', { hasText: 'Черновик гостя' }).getByRole('button', { name: /Удалить/ }).click();
ok(await G.page.waitForFunction(() => ![...document.querySelectorAll('.lab-boards li')].some((li) => li.textContent.includes('Черновик гостя')), null, { timeout: 5000 }).then(() => true, () => false), 'доска удалена из списка');
ok(table.size === 1, 'и с сервера');
down = true;
await G.page.locator('.lab-dialog .lab-ibtn[aria-label="Закрыть"]').click();
await menu(G.page, 'Мои доски');
ok(await G.page.locator('.lab-error').waitFor({ timeout: 8000 }).then(() => true, () => false), 'сервер недоступен — в «Моих досках» понятное сообщение, а не пустота');
down = false;

for (const d of [A, B, G]) ok(d.errors.length === 0, 'нет ошибок страницы: ' + d.errors.slice(0, 2).join(' | '));
await browser.close();
close();
console.log(fails.length ? `\nПроблем: ${fails.length}\n` + fails.map((f) => ' — ' + f).join('\n') : `\nДоски в аккаунте: все проверки пройдены (${passed}).`);
process.exit(fails.length ? 1 : 0);
