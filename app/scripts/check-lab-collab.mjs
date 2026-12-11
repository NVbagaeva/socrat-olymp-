#!/usr/bin/env node
/* scripts/check-lab-collab.mjs — совместная работа на доске (pnpm test:lab-collab).

   Запуск: сборка со входом, адрес сервера любой — сеть подменяется:
     NEXT_PUBLIC_AUTH_ENABLED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 \
     NEXT_PUBLIC_SUPABASE_ANON_KEY=mock-anon-key pnpm build && pnpm test:lab-collab
   (или --base http://localhost:3000 для dev-сервера с теми же переменными).
   На сборке без входа совместной работы нет — проверка это скажет и выйдет.

   Два браузера в одной комнате (?room=…), между ними — имитация Supabase
   Realtime (scripts/lab/realtime-mock.mjs). Проверяется:
     — оба видят друг друга («Вместе: 2»);
     — новичок получает доску старожила, вместе с картинкой;
     — штрих, перенос, стирание и отмена доходят в обе стороны;
     — «Отменить» откатывает только своё действие: чужие линии, в том числе
       нарисованные во время своего перетаскивания, остаются;
     — байты картинки рассылаются один раз, дальше — короткая ссылка;
     — большая доска уходит новичку несколькими сообщениями;
     — после обрыва связи доски сливаются: никто ничего не теряет;
     — роли: ведущий разрешает всем или одному только смотреть — изменения
       «смотрящего» никто не принимает; указка работает и у него;
     — «все за мной»: ученик видит ту же часть доски, что учитель, сам
       сдвинул — появляется «Вернуться к учителю»;
     — новая ссылка учителя: прошлая доска ученика из браузера не
       открывается и не затирает доску учителя, кто бы ни пришёл первым.
   Сам сервер (Caddy + Realtime) проверяет infra/lite/test/realtime.mjs,
   разрешение веб-сокета в политике сайта — pnpm test:headers. */
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { bezBanneraCookie } from './lib/cookie-notice.mjs';
import { serve } from './lab/server.mjs';
import { realtimeMock } from './lab/realtime-mock.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : def;
};
let base = arg('base', '');
let close = () => {};
if (!base) ({ base, close } = await serve(path.resolve(arg('out', path.join(APP, 'out')))));

const browser = bezBanneraCookie(await chromium.launch());
const mock = realtimeMock();
const fails = [];
let passed = 0;
const ok = (cond, what) => {
  if (cond) passed++;
  else {
    fails.push(what);
    console.log('  ✗ ' + what);
  }
};
const errors = [];
const ROOM = 'proverka' + Date.now().toString(36);

async function open(room = ROOM, { host = false, viewport = { width: 1100, height: 700 } } = {}) {
  const context = await browser.newContext({ viewport });
  await mock.attach(context);
  // Ведущий — браузер, который начал совместную работу: он это помнит
  if (host) await context.addInitScript((r) => localStorage.setItem('lab:host:' + r, '{"all":"write","follow":false}'), room);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/lab/?room=${room}`, { timeout: 120000 });
  await page.waitForSelector('.lab-canvas', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__lab);
  return page;
}
const count = (p) => p.evaluate(() => window.__lab.getState().board.items.length);
const badge = (p) => p.locator('.lab-collab-badge').textContent({ timeout: 3000 }).catch(() => '');
const until = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false);

const a = await open();
await a.waitForTimeout(1500);
if (!(await badge(a))) {
  const toast = await a.locator('.lab-toast').textContent().catch(() => '');
  console.log(`Совместной работы на этой сборке нет (${toast || 'сборка без входа'}): соберите с NEXT_PUBLIC_AUTH_ENABLED=1. Проверка пропущена.`);
  await browser.close();
  close();
  process.exit(arg('strict', '') ? 1 : 0);
}

console.log('• старожил один в комнате, рисует и ставит картинку');
ok(await until(a, () => document.querySelector('.lab-collab-badge')?.textContent.includes('Вместе: 1')), 'первый участник на связи');
await a.evaluate(() => {
  const l = window.__lab;
  const c = l.viewCenter();
  l.addItem({ type: 'stroke', x: c.x - 100, y: c.y, props: { points: [[0, 0, 0.5], [40, 20, 0.5], [80, 0, 0.5]], color: '#16326b', width: 3 } }, { select: false });
  // Картинка ~400 КБ: уезжает к новичку байтами
  const cv = document.createElement('canvas');
  cv.width = 500;
  cv.height = 400;
  const g = cv.getContext('2d');
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `hsl(${(i * 47) % 360} 70% ${30 + (i % 50)}%)`;
    g.fillRect((i * 131) % 500, (i * 71) % 400, 22, 22);
  }
  window.__img = cv.toDataURL('image/png');
  l.pasteItems([{ id: 'x', type: 'image', x: c.x + 120, y: c.y, rotation: 0, scale: 1, z: 5, locked: false, v: 1, props: { src: window.__img, w: 200, h: 160 } }], 0);
});
ok((await count(a)) === 2, 'на доске штрих и картинка');
const src = await a.evaluate(() => window.__lab.getState().board.items.find((i) => i.type === 'image').props.src);
ok(src.startsWith('lab-img:'), 'в данных доски — короткая ссылка на картинку, а не её байты');

console.log('• приходит второй участник');
const b = await open();
ok(await until(b, () => document.querySelector('.lab-collab-badge')?.textContent.includes('Вместе: 2')), 'второй видит двоих');
ok(await until(a, () => document.querySelector('.lab-collab-badge')?.textContent.includes('Вместе: 2')), 'первый видит двоих');
ok(await until(b, () => window.__lab.getState().board.items.length === 2), 'новичок получил доску старожила');
ok(await until(b, () => !!document.querySelector('[data-item] image')?.getAttribute('href')?.startsWith('data:image/png')), 'и картинку целиком — она показана');

console.log('• изменения ходят в обе стороны');
await a.evaluate(() => {
  const l = window.__lab;
  const c = l.viewCenter();
  l.addItem({ type: 'stroke', x: c.x, y: c.y + 120, props: { points: [[0, 0, 0.5], [30, 30, 0.5]], color: '#dc2626', width: 3 } }, { select: false });
});
ok(await until(b, () => window.__lab.getState().board.items.length === 3), 'штрих первого дошёл до второго');
await b.evaluate(() => {
  const l = window.__lab;
  const c = l.viewCenter();
  l.addItem({ type: 'stroke', x: c.x, y: c.y - 120, props: { points: [[0, 0, 0.5], [30, -30, 0.5]], color: '#0a9a6e', width: 3 } }, { select: false });
});
ok(await until(a, () => window.__lab.getState().board.items.length === 4), 'штрих второго дошёл до первого');
// Перенос картинки: вторым сообщением уходит ссылка, а не байты
const before = mock.log.sent.length;
await a.evaluate(() => {
  const l = window.__lab;
  const im = l.getState().board.items.find((i) => i.type === 'image');
  l.updateItem(im.id, { x: im.x + 77 });
});
ok(await until(b, (x) => window.__lab.getState().board.items.some((i) => i.type === 'image' && Math.abs(i.x - x) < 0.01), await a.evaluate(() => window.__lab.getState().board.items.find((i) => i.type === 'image').x)), 'перенос картинки дошёл');
const moved = mock.log.sent.slice(before).filter((m) => m.event === 'ops');
ok(moved.length > 0 && moved.every((m) => m.bytes < 2000), `перенос картинки — маленькое сообщение (${moved.map((m) => m.bytes).join(', ')} байт), байты не шлются повторно`);
ok(await b.evaluate(() => !!document.querySelector('[data-item] image')?.getAttribute('href')?.startsWith('data:image/png')), 'картинка у второго по-прежнему показана');
// Стирание и отмена
await b.evaluate(() => {
  const l = window.__lab;
  l.removeItems([l.getState().board.items.find((i) => i.props.color === '#dc2626').id]);
});
ok(await until(a, () => window.__lab.getState().board.items.length === 3), 'стирание у второго дошло до первого');
await b.evaluate(() => window.__lab.undo());
ok(await until(a, () => window.__lab.getState().board.items.length === 4), 'отмена стирания тоже дошла');

console.log('• «Отменить» откатывает только своё');
const colors = (p) => p.evaluate(() => window.__lab.getState().board.items.map((i) => i.props.color).filter(Boolean).sort().join());
const draw = (p, color, y) =>
  p.evaluate(
    ([color, y]) => {
      const l = window.__lab;
      const c = l.viewCenter();
      l.addItem({ type: 'stroke', x: c.x - 300, y: c.y + y, props: { points: [[0, 0, 0.5], [20, 10, 0.5]], color, width: 3 } }, { select: false });
    },
    [color, y],
  );
await draw(a, '#111111', 200);
ok(await until(b, () => window.__lab.getState().board.items.some((i) => i.props.color === '#111111')), 'первый нарисовал линию — второй её видит');
await draw(b, '#222222', 230);
ok(await until(a, () => window.__lab.getState().board.items.some((i) => i.props.color === '#222222')), 'второй нарисовал свою — первый её видит');
await a.evaluate(() => window.__lab.undo());
ok(await until(a, () => !window.__lab.getState().board.items.some((i) => i.props.color === '#111111')), 'первый отменил: его линия исчезла');
ok(await a.evaluate(() => window.__lab.getState().board.items.some((i) => i.props.color === '#222222')), 'а линия второго у первого осталась');
ok(await until(b, () => !window.__lab.getState().board.items.some((i) => i.props.color === '#111111')), 'у второго линия первого тоже исчезла');
await b.waitForTimeout(300);
ok(await b.evaluate(() => window.__lab.getState().board.items.some((i) => i.props.color === '#222222')), 'а своя линия у второго на месте — отмена первого её не стёрла');
await a.evaluate(() => window.__lab.redo());
ok(await until(b, () => window.__lab.getState().board.items.some((i) => i.props.color === '#111111')), '«Повторить» у первого вернула его линию обоим');
// Первый тащит объект, второй в это время рисует: чужая линия не попадает в шаг истории первого
await a.evaluate(() => {
  const l = window.__lab;
  const it = l.getState().board.items.find((i) => i.props.color === '#111111');
  window.__drag = { id: it.id, x: it.x };
  l.beginGesture();
  l.updateItem(it.id, { x: it.x + 40 }, false);
});
await draw(b, '#333333', 260);
ok(await until(a, () => window.__lab.getState().board.items.some((i) => i.props.color === '#333333')), 'пока первый тащит объект, линия второго до него дошла');
await a.evaluate(() => {
  const l = window.__lab;
  l.updateItem(window.__drag.id, { x: window.__drag.x + 90 }, false);
  l.endGesture();
  l.undo();
});
ok(await a.evaluate(() => Math.abs(window.__lab.itemById(window.__drag.id).x - window.__drag.x) < 0.01), 'первый отменил перенос — объект вернулся');
ok(await a.evaluate(() => window.__lab.getState().board.items.some((i) => i.props.color === '#333333')), 'линия второго, нарисованная во время переноса, не стёрлась');
await b.waitForTimeout(300);
ok(await b.evaluate(() => window.__lab.getState().board.items.some((i) => i.props.color === '#333333')), 'и у второго она на месте');
// Убираем проверочные линии: дальше считаем объекты
for (const p of [a, b]) await p.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => ['#111111', '#222222', '#333333'].includes(i.props.color)).map((i) => i.id)));
ok((await until(a, () => window.__lab.getState().board.items.length === 4)) && (await until(b, () => window.__lab.getState().board.items.length === 4)), 'доски снова одинаковые');
void colors;

console.log('• обрыв связи: оба рисуют без сети, потом доски сливаются');
mock.dropAll();
await a.evaluate(() => {
  const l = window.__lab;
  l.addItem({ type: 'stroke', x: 1000, y: 1000, props: { points: [[0, 0, 0.5], [10, 10, 0.5]], color: '#7c4dcc', width: 3 } }, { select: false });
});
await b.evaluate(() => {
  const l = window.__lab;
  l.addItem({ type: 'stroke', x: -1000, y: -1000, props: { points: [[0, 0, 0.5], [10, 10, 0.5]], color: '#e6b800', width: 3 } }, { select: false });
});
ok(await until(a, () => document.querySelector('.lab-collab-badge')?.textContent.includes('Вместе: 2')), 'связь восстановилась сама');
const merged = (p) => until(p, () => window.__lab.getState().board.items.length === 6 && ['#7c4dcc', '#e6b800'].every((c) => window.__lab.getState().board.items.some((i) => i.props.color === c)));
ok(await merged(a), 'у первого есть и своё, и нарисованное вторым без связи');
ok(await merged(b), 'у второго — тоже');

console.log('• большая доска уходит новичку частями');
await a.evaluate(() => {
  const l = window.__lab;
  const pts = Array.from({ length: 60 }, (_, i) => [i * 3.1, Math.sin(i / 4) * 20, 0.5]);
  l.pasteItems(Array.from({ length: 700 }, (_, k) => ({ id: 'n' + k, type: 'stroke', x: (k % 40) * 30, y: Math.floor(k / 40) * 30, rotation: 0, scale: 1, z: 10 + k, locked: false, v: 1, props: { points: pts, color: '#16326b', width: 3 } })), 0);
});
ok(await until(b, () => window.__lab.getState().board.items.length === 706), 'семьсот штрихов дошли до второго');
const big = mock.log.sent.filter((m) => m.event === 'ops' && m.bytes > 100_000);
ok(big.length >= 2 && big.every((m) => m.bytes < 260_000), `большое изменение разбито на сообщения до 260 КБ (их ${big.length})`);
const marker = mock.log.sent.length;
const c = await open();
ok(await until(c, () => window.__lab.getState().board.items.length === 706), 'третий участник получил всю большую доску');
const states = mock.log.sent.slice(marker).filter((m) => m.event === 'state');
ok(states.length >= 3 && states.every((m) => m.bytes < 800_000), `доска новичку — частями (${states.length} сообщ.)`);
ok(await until(c, () => !!document.querySelector('[data-item] image')?.getAttribute('href')?.startsWith('data:image/png')), 'и картинка у третьего показана');

console.log('• роли: ведущий решает, кто пишет');
const ROOM2 = 'roli' + Date.now().toString(36);
const H = await open(ROOM2, { host: true });
const S = await open(ROOM2, { viewport: { width: 800, height: 600 } });
ok(await until(S, () => document.querySelector('.lab-collab-badge')?.textContent.includes('Вместе: 2')), 'ученик подключился к ведущему');
await S.locator('.lab-collab-badge').click();
ok(/Ведущий — /.test(await S.locator('.lab-dialog').textContent()), 'ученик видит, кто ведущий');
await S.locator('.lab-dialog .lab-ibtn[aria-label="Закрыть"]').click();
await H.locator('.lab-collab-badge').click();
await H.getByRole('radio', { name: /только смотрят/ }).check();
ok(await until(S, () => window.__lab.getState().readOnly), 'ведущий включил «только смотрят» — у ученика доска только для просмотра');
ok(await until(S, () => /Учитель включил/.test(document.querySelector('.lab-readonly')?.textContent ?? '')), 'и ученик видит, почему');
ok(!(await S.locator('.lab-readonly').getByRole('button', { name: 'Редактировать копию' }).count()), 'кнопки «Редактировать копию» у него нет');
ok(await until(S, () => /смотрю/.test(document.querySelector('.lab-collab-badge')?.textContent ?? '')), 'на значке — «смотрю»');
const hCount = await count(H);
await S.evaluate(() => {
  // Даже если браузер ученика что-то пришлёт, его изменения не принимают
  const l = window.__lab;
  l.addItem({ type: 'stroke', x: 0, y: 0, props: { points: [[0, 0, 0.5], [10, 10, 0.5]], color: '#abcdef', width: 3 } }, { select: false });
});
await H.waitForTimeout(700);
ok((await count(H)) === hCount, 'изменение «смотрящего» до ведущего не дошло');
await draw(H, '#444444', 0);
ok(await until(S, () => window.__lab.getState().board.items.some((i) => i.props.color === '#444444')), 'а линии ведущего ученик видит');
const sid = await H.locator('.lab-roles li').first().textContent();
await H.locator('.lab-roles li').first().getByRole('button', { name: 'пишет' }).click();
ok(await until(S, () => !window.__lab.getState().readOnly), `ведущий разрешил одному (${sid?.replace(/пишетсмотрит/, '').trim()}) писать — у него снова можно рисовать`);
await draw(S, '#555555', 40);
ok(await until(H, () => window.__lab.getState().board.items.some((i) => i.props.color === '#555555')), 'и его линия дошла до ведущего');
await H.getByRole('radio', { name: /могут писать/ }).check();

console.log('• 3D-фигуры вращает учитель (правило «Ученики вращают»)');
// Вид досок вернём после проверки: следующие проверки рассчитаны на прежний
const vidDo = await Promise.all([H, S].map((p) => p.evaluate(() => ({ ...window.__lab.getState().board.viewport }))));
const solidId = await H.evaluate(() => {
  window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
  return window.__lab.addItem({ type: 'solid', x: 300, y: 120, props: { kind: 'cube' } }, { select: false });
});
await S.evaluate(() => window.__lab.setViewport({ x: 100, y: 100, zoom: 1 }));
ok(await until(S, (id) => !!window.__lab.itemById(id), solidId), 'тело учителя дошло до ученика');
const yawOf = (p) => p.evaluate((id) => window.__lab.itemById(id).props.yaw, solidId);
const krutit = async (p) => {
  await p.evaluate(() => window.__lab.setMode('select'));
  const telo = p.locator(`[data-item="${solidId}"] .lab-solid3d`);
  await telo.locator('canvas').waitFor();
  const b = await telo.boundingBox();
  await p.mouse.move(b.x + 60, b.y + 60);
  await p.mouse.down();
  for (let k = 1; k <= 10; k++) await p.mouse.move(b.x + 60 + k * 12, b.y + 60 + k * 4);
  await p.mouse.up();
};
const hYaw0 = await yawOf(H);
await krutit(S);
await S.waitForTimeout(700);
ok(Math.abs((await yawOf(H)) - hYaw0) < 1e-9, 'правило выключено: поворот ученика до учителя не дошёл');
ok(Math.abs((await yawOf(S)) - hYaw0) < 1e-9, 'и в данных доски ученика ракурс прежний — повёрнуто только на экране');
ok((await S.getByRole('button', { name: 'Вид учителя' }).count()) === 1, 'у ученика на повёрнутой фигуре — кнопка «Вид учителя»');
await S.evaluate((id) => {
  // Даже если браузер ученика пришлёт поворот, его не примут
  window.__lab.updateItem(id, { props: { ...window.__lab.itemById(id).props, yaw: 2.5 } });
}, solidId);
await H.waitForTimeout(700);
ok(Math.abs((await yawOf(H)) - hYaw0) < 1e-9, 'присланный учеником поворот учитель не принял');
// Вернуть ученику прежний ракурс в данных — дальше проверяем, что доходит от учителя
await S.evaluate(([id, y]) => window.__lab.updateItem(id, { props: { ...window.__lab.itemById(id).props, yaw: y } }), [solidId, hYaw0]);
// Окно «Вместе» у учителя открыто с прошлых проверок — закрываем, чтобы жест попал в фигуру
await H.locator('.lab-dialog .lab-ibtn[aria-label="Закрыть"]').click();
await krutit(H);
ok(Math.abs((await yawOf(H)) - hYaw0) > 0.05, 'учитель повернул фигуру');
ok(await until(S, ([id, y]) => Math.abs(window.__lab.itemById(id).props.yaw - y) > 0.05, [solidId, hYaw0]), 'поворот учителя ученик видит');
await S.getByRole('button', { name: 'Вид учителя' }).click();
ok((await S.getByRole('button', { name: 'Вид учителя' }).count()) === 0, '«Вид учителя» вернул общий ракурс — кнопка ушла');
await H.locator('.lab-collab-badge').click();
await H.getByRole('checkbox', { name: /^Ученики вращают/ }).check();
await H.locator('.lab-dialog .lab-ibtn[aria-label="Закрыть"]').click();
const hYaw1 = await yawOf(H);
await krutit(S);
ok(await until(H, ([id, y]) => Math.abs(window.__lab.itemById(id).props.yaw - y) > 0.05, [solidId, hYaw1]), 'учитель разрешил — поворот ученика дошёл до всех');
await H.locator('.lab-collab-badge').click();
await H.getByRole('checkbox', { name: /^Ученики вращают/ }).uncheck();
await H.evaluate((id) => window.__lab.removeItems([id]), solidId);
ok(await until(S, (id) => !window.__lab.itemById(id), solidId), 'тело убрано и у ученика');
await Promise.all([H, S].map((p, i) => p.evaluate((v) => window.__lab.setViewport(v), vidDo[i])));

console.log('• указка');
await S.evaluate(() => window.__lab.setMode('laser'));
const sBox = await S.locator('.lab-canvas').boundingBox();
const before2 = await count(H);
await S.mouse.move(sBox.x + 200, sBox.y + 200);
await S.mouse.down();
for (let i = 1; i <= 12; i++) {
  await S.mouse.move(sBox.x + 200 + i * 15, sBox.y + 200 + i * 5);
  await S.waitForTimeout(40);
}
ok((await S.locator('.lab-laser line').count()) > 0, 'ученик видит свой след указки');
ok(await until(H, () => document.querySelectorAll('.lab-laser line').length > 0), 'и ведущий его видит');
await S.mouse.up();
ok(await until(H, () => !document.querySelector('.lab-laser')), 'след гаснет сам');
ok((await count(H)) === before2 && (await count(S)) === before2, 'указка ничего не добавила на доску');

// Недорисованный штрих ученика ведущий видит ещё до того, как ученик отпустил перо
await S.evaluate(() => window.__lab.setMode('pen'));
await S.mouse.move(sBox.x + 150, sBox.y + 300);
await S.mouse.down();
for (let i = 1; i <= 10; i++) {
  await S.mouse.move(sBox.x + 150 + i * 12, sBox.y + 300 - i * 6);
  await S.waitForTimeout(40);
}
ok(await until(H, () => !!document.querySelector('[data-ui="peers"] path')), 'недорисованный штрих ученика ведущий видит сразу');
await S.mouse.up();
await S.evaluate(() => window.__lab.setMode('select'));

console.log('• все смотрят туда же, куда учитель');
const center = (p) => p.evaluate(() => {
  const { board, screen } = window.__lab.getState();
  const v = board.viewport;
  return { x: (screen.w / 2 - v.x) / v.zoom, y: (screen.h / 2 - v.y) / v.zoom, w: screen.w / v.zoom };
});
await H.getByRole('checkbox', { name: /^Все смотрят туда же/ }).check();
await H.evaluate(() => window.__lab.setViewport({ x: -4000, y: -2500, zoom: 1.5 }));
const near = async () => {
  const [h, st] = [await center(H), await center(S)];
  return Math.hypot(h.x - st.x, h.y - st.y) < 2;
};
let same = false;
for (let i = 0; i < 20 && !same; i++) {
  same = await near();
  if (!same) await S.waitForTimeout(200);
}
ok(same, 'ученик видит ту же часть доски, что учитель');
const [hc, sc] = [await center(H), await center(S)];
ok(sc.w >= hc.w - 1, `видимое учителем целиком влезает в меньший экран ученика (${Math.round(hc.w)} → ${Math.round(sc.w)})`);
await S.evaluate(() => {
  const v = window.__lab.getState().board.viewport;
  window.__lab.setViewport({ ...v, x: v.x + 300 });
});
ok(await S.getByRole('button', { name: 'Вернуться к учителю' }).waitFor({ timeout: 4000 }).then(() => true, () => false), 'ученик сдвинул доску сам — появилась «Вернуться к учителю»');
await H.evaluate(() => window.__lab.setViewport({ x: 1000, y: 600, zoom: 1 }));
await S.waitForTimeout(600);
ok(!(await near()), 'пока он смотрит сам, его не уводит');
await S.getByRole('button', { name: 'Вернуться к учителю' }).click();
ok(await until(S, () => !document.querySelector('.lab-collab-follow')), 'нажал «Вернуться» — кнопка ушла');
ok(await near(), 'и он снова видит то же, что учитель');

// Ученик пишет — вид учителя ждёт конца штриха, доска из-под пера не уезжает
await S.evaluate(() => window.__lab.setMode('pen'));
await S.mouse.move(sBox.x + 200, sBox.y + 260);
await S.mouse.down();
for (let i = 1; i <= 4; i++) await S.mouse.move(sBox.x + 200 + i * 10, sBox.y + 260);
const sMid = await S.evaluate(() => window.__lab.getState().board.viewport);
await H.evaluate(() => window.__lab.setViewport({ x: -1500, y: -900, zoom: 1.2 }));
await S.waitForTimeout(700);
for (let i = 5; i <= 8; i++) await S.mouse.move(sBox.x + 200 + i * 10, sBox.y + 260);
const sStill = await S.evaluate(() => window.__lab.getState().board.viewport);
ok(sStill.x === sMid.x && sStill.y === sMid.y && sStill.zoom === sMid.zoom, 'учитель сдвинул доску, пока ученик пишет, — у ученика вид не прыгнул посреди штриха');
await S.mouse.up();
await S.evaluate(() => window.__lab.setMode('select'));
let caught = false;
for (let i = 0; i < 20 && !caught; i++) {
  caught = await near();
  if (!caught) await S.waitForTimeout(150);
}
ok(caught, 'штрих закончен — вид учителя пришёл');

// Учитель закрепляет масштаб всем
await H.getByRole('checkbox', { name: /^Закрепить масштаб всем/ }).check();
ok(await until(S, () => window.__lab.getState().zoomLockHost === true), 'учитель закрепил масштаб — у ученика он закреплён');
ok(await S.getByRole('button', { name: 'Масштаб закрепил учитель' }).isDisabled(), 'у ученика замок закрыт и подписан «закрепил учитель»');
await H.getByRole('checkbox', { name: /^Закрепить масштаб всем/ }).uncheck();
ok(await until(S, () => window.__lab.getState().zoomLockHost === false), 'учитель открепил — у ученика снова свободно');

console.log('• страницы доски в совместной работе');
await H.getByRole('checkbox', { name: /^Все смотрят туда же/ }).uncheck();
const onPage = (p) => p.evaluate(() => window.__lab.getState().board.page ?? 'p1');
const hFirst = await onPage(H);
await S.evaluate((id) => window.__lab.goPage(id), hFirst);
await H.evaluate(() => window.__lab.newPage());
ok(await until(S, () => document.querySelector('.lab-pages__num')?.textContent.trim() === '1 / 2'), 'учитель добавил страницу — у ученика тоже две, а сам он остался на первой');
const sBefore = await count(S);
await draw(H, '#666666', 0);
await S.waitForTimeout(500);
ok((await count(S)) === sBefore, 'линия учителя со второй страницы на первую ученика не попала');
await S.getByRole('button', { name: 'Следующая страница' }).click();
ok(await until(S, () => window.__lab.getState().board.items.some((i) => i.props.color === '#666666')), 'ученик перешёл на вторую — линия там');
await draw(S, '#777777', 60);
ok(await until(H, () => window.__lab.getState().board.items.some((i) => i.props.color === '#777777')), 'линия ученика на второй странице дошла до учителя');
const N = await open(ROOM2);
ok(await until(N, () => document.querySelector('.lab-pages__num')?.textContent.trim().endsWith('/ 2')), 'новичок получил обе страницы');
const nPages = await N.evaluate(() => window.__lab.getState().board.pages.map((p) => p.id === window.__lab.getState().board.page ? window.__lab.getState().board.items.length : p.items.length));
ok(nPages.reduce((a, b) => a + b, 0) === (await H.evaluate(() => window.__lab.getState().board.pages.reduce((n, p) => n + (p.id === window.__lab.getState().board.page ? window.__lab.getState().board.items.length : p.items.length), 0))), `и все объекты по страницам (${nPages.join(' + ')})`);
// Учитель ведёт — ученик переходит за ним и на другую страницу
await H.getByRole('checkbox', { name: /^Все смотрят туда же/ }).check();
await H.evaluate((id) => window.__lab.goPage(id), hFirst);
ok(await until(S, (id) => (window.__lab.getState().board.page ?? 'p1') === id, hFirst), 'учитель ведёт и перешёл на первую — ученик тоже там');
await H.getByRole('checkbox', { name: /^Все смотрят туда же/ }).uncheck();
// Учитель удалил вторую страницу — у всех одна
const second = await H.evaluate(() => window.__lab.getState().board.pages.find((p) => p.id !== window.__lab.getState().board.page).id);
await H.evaluate((id) => window.__lab.dropPage(id), second);
ok(await until(S, () => document.querySelector('.lab-pages__num')?.textContent.trim() === '1 / 1'), 'учитель удалил страницу — у ученика она тоже пропала');
ok(await until(N, () => document.querySelector('.lab-pages__num')?.textContent.trim() === '1 / 1'), 'и у новичка');

console.log('• новая ссылка учителя: у ученика не открывается его прошлая доска');
{
  const colors = (p) => p.evaluate(() => window.__lab.getState().board.items.map((i) => i.props.color).sort().join(','));
  const go = async (p, q) => {
    await p.goto(`${base}/lab/${q}`, { timeout: 120000 });
    await p.waitForSelector('.lab-canvas', { timeout: 120000 });
    await p.waitForFunction(() => !!window.__lab);
  };
  const kontekst = async (host, room) => {
    const c = await browser.newContext({ viewport: { width: 1100, height: 700 } });
    await mock.attach(c);
    if (host) await c.addInitScript((r) => localStorage.setItem('lab:host:' + r, '{"all":"write","follow":false}'), room);
    return c;
  };
  const OLD = '#00aa00';
  const NEW = '#ff0000';
  for (const uchitelPervym of [true, false]) {
    const room = 'nov' + Date.now().toString(36) + (uchitelPervym ? 'a' : 'b');
    // Ученик: доска прошлого занятия — в автосохранении браузера
    const sc = await kontekst(false, room);
    const st = await sc.newPage();
    st.on('pageerror', (e) => errors.push(String(e)));
    await go(st, '');
    await draw(st, OLD, 0);
    await draw(st, OLD, 40);
    await st.waitForTimeout(1200);
    // Учитель: новая доска, новая комната — он ведущий
    const tc = await kontekst(true, room);
    const te = await tc.newPage();
    te.on('pageerror', (e) => errors.push(String(e)));
    if (uchitelPervym) {
      await go(te, `?room=${room}`);
      await draw(te, NEW, 0);
      await te.waitForTimeout(800);
      await go(st, `?room=${room}`);
    } else {
      // Ученик открыл ссылку раньше, учитель пришёл (или обновил страницу) потом
      await go(st, `?room=${room}`);
      await st.waitForTimeout(800);
      await go(te, '');
      await draw(te, NEW, 0);
      await te.waitForTimeout(1200);
      await go(te, `?room=${room}`);
    }
    const kak = uchitelPervym ? 'учитель в комнате раньше' : 'ученик в комнате раньше';
    ok(await until(st, (c) => window.__lab.getState().board.items.some((i) => i.props.color === c), NEW), `${kak}: у ученика доска учителя`);
    await st.waitForTimeout(1500);
    ok(!(await colors(st)).includes(OLD), `${kak}: прошлой доски ученика у него нет (${await colors(st)})`);
    ok((await colors(te)) === NEW, `${kak}: доска учителя не затёрта (${await colors(te)})`);
    // Ученик обновил страницу в той же комнате — доска комнаты остаётся
    await go(st, `?room=${room}`);
    ok(await until(st, (c) => window.__lab.getState().board.items.some((i) => i.props.color === c), NEW), `${kak}: после обновления страницы у ученика та же доска`);
    await sc.close();
    await tc.close();
  }
}

ok(errors.length === 0, 'нет ошибок страницы: ' + errors.slice(0, 2).join(' | '));
await browser.close();
close();
console.log(fails.length ? `\nПроблем: ${fails.length}\n` + fails.map((f) => ' — ' + f).join('\n') : `\nСовместная работа: все проверки пройдены (${passed}).`);
process.exit(fails.length ? 1 : 0);
