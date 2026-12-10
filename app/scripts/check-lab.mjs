#!/usr/bin/env node
/* scripts/check-lab.mjs — онлайн-доска «Математическая лаборатория» (pnpm test:lab-site).

   Запуск: pnpm build && pnpm test:lab-site   (или --base http://localhost:3000 для dev-сервера)

   Открывает /lab/ в Chromium и проверяет то, что руками проверять долго:
     — панель рисования: один ластик, его окно («Точный» / «Объектом», размер),
       толщина своя у каждого инструмента, панель переносится к краю и
       помнит место, сворачивается в кружок;
     — рисование: штрих попадает на доску, оборванный жест (pointercancel) — нет;
     — ластик: точный режет штрих на части, «объектом» убирает целиком;
     — жесты пальцами: два пальца на выделенном объекте двигают, вращают и
       масштабируют его одним шагом истории, два пальца мимо — доску;
       тап двумя пальцами — отмена, тремя — повтор; ручки рамки берутся
       пальцем с запасом; долгий тап по пустому месту — рамка выделения;
     — картинки: несколько файлов разом, бросок файла в точку доски;
     — растровый кэш линий: готовая линия рисуется на canvas, а не лежит в
       SVG; стирание, отмена, выделение тапом, сдвиг доски, порядок с
       картинками, экспорт (для него линии возвращаются в SVG);
     — доска сохраняется в IndexedDB и переживает перезагрузку, старая
       доска из localStorage переносится. */
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { bezBanneraCookie } from './lib/cookie-notice.mjs';
import { serve, openLab, touches } from './lab/server.mjs';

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
const near = (a, b, eps) => Math.abs(a - b) <= eps;
const st = (page, fn, arg) => page.evaluate(fn, arg);
const items = (page) => st(page, () => window.__lab.getState().board.items.map((i) => ({ id: i.id, type: i.type, x: i.x, y: i.y, scale: i.scale, rotation: i.rotation, flip: !!i.flip, n: i.props.points?.length ?? 0 })));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAFklEQVQYV2P8z8Dwn4EIwDiqkL4KAZKnCAGmGQ2DAAAAAElFTkSuQmCC', 'base64');

async function section(name, fn) {
  // LAB_ONLY=«часть названия» — прогнать одну секцию при отладке
  if (process.env.LAB_ONLY && !name.includes(process.env.LAB_ONLY)) return;
  console.log('• ' + name);
  try {
    await fn();
  } catch (e) {
    fails.push(`${name}: ${String(e).split('\n')[0]}`);
    console.log('  ✗ упало: ' + String(e).split('\n')[0]);
    if (process.env.LAB_DEBUG) console.log(String(e).split('\n').slice(0, 14).join('\n'));
  }
}

/* ── Компьютер: панель, рисование, ластик, картинки ── */
{
  const { page, context, errors } = await openLab(browser, base, { w: 1280, h: 800, touch: false });
  const box = await page.locator('.lab-canvas').boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const drawLine = async (x1, y1, x2, y2, steps = 30) => {
    await page.mouse.move(x1, y1);
    await page.mouse.down();
    for (let i = 1; i <= steps; i++) await page.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
    await page.mouse.up();
  };

  await section('панель: инструменты и один ластик', async () => {
    ok((await page.locator('.lab-pens .lab-pen').count()) === 4, 'в ряду четыре инструмента');
    ok((await page.locator('.lab-dock [aria-label^="Ластик"]').count()) === 1, 'ластик на панели один');
    await page.locator('.lab-pen[aria-label="Ластик"]').click();
    ok((await st(page, () => window.__lab.getState().mode)) === 'eraser', 'тап по ластику включает ластик');
    ok((await page.locator('.lab-penpop').count()) === 0, 'первый тап окно не открывает');
    await page.locator('.lab-pen[aria-label="Ластик"]').click();
    ok(await page.getByRole('radio', { name: 'Точный' }).isVisible(), 'повторный тап открывает окно ластика');
    await page.getByRole('radio', { name: 'Объектом' }).click();
    ok((await st(page, () => window.__lab.getState().eraser)) === 'object', 'режим «Объектом» включается');
    await page.getByRole('radio', { name: 'Точный' }).click();
  });

  await section('панель: толщина своя у каждого инструмента', async () => {
    await st(page, () => {
      const l = window.__lab;
      l.setBrush('gel');
      l.setWidth(8);
      l.setBrush('pencil');
      l.setWidth(1.5);
      l.setMode('eraser');
      l.setEraserSize(40);
      l.setBrush('gel');
    });
    ok((await st(page, () => window.__lab.getState().width)) === 8, 'ручка помнит свою толщину после карандаша и ластика');
    await st(page, () => window.__lab.setBrush('pencil'));
    ok((await st(page, () => window.__lab.getState().width)) === 1.5, 'карандаш помнит свою');
    await st(page, () => {
      window.__lab.setEraserSize(10);
      window.__lab.setBrush('gel');
      window.__lab.setWidth(3);
    });
  });

  await section('рисование и ластик', async () => {
    await st(page, () => window.__lab.clearBoard());
    await drawLine(cx - 200, cy, cx + 200, cy);
    let its = await items(page);
    ok(its.length === 1 && its[0].type === 'stroke' && its[0].n > 8, 'штрих на доске');
    ok(await page.evaluate(() => {
      const c = document.querySelector('.lab-ink');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < d.length; i += 4) if (d[i]) return false;
      return true;
    }), 'после отпускания слой живого штриха чист');
    // Точный ластик поперёк середины — два куска
    await st(page, () => window.__lab.setMode('eraser'));
    await drawLine(cx, cy - 60, cx, cy + 60, 12);
    its = await items(page);
    ok(its.length === 2 && its.every((i) => i.type === 'stroke'), `точный ластик делит штрих на два куска (вышло ${its.length})`);
    // Перед отменой сдвинули доску: отмена возвращает штрих, а доску оставляет, где была
    const v0 = await st(page, () => window.__lab.getState().board.viewport);
    await st(page, () => window.__lab.setViewport({ ...window.__lab.getState().board.viewport, x: window.__lab.getState().board.viewport.x + 33 }));
    await st(page, () => window.__lab.undo());
    const v1 = await st(page, () => window.__lab.getState().board.viewport);
    ok(v1.x === v0.x + 33, 'отмена не двигает доску — вид остаётся, где был');
    await st(page, () => window.__lab.setViewport({ ...window.__lab.getState().board.viewport, x: window.__lab.getState().board.viewport.x - 33 }));
    ok((await items(page)).length === 1, 'отмена возвращает целый штрих одним шагом');
    // Ластик «объектом» — целиком
    await st(page, () => window.__lab.setEraser('object'));
    await drawLine(cx - 100, cy - 60, cx - 100, cy + 60, 12);
    ok((await items(page)).length === 0, 'ластик «объектом» убирает штрих целиком');
    await st(page, () => {
      window.__lab.undo();
      window.__lab.setEraser('precise');
    });
    ok((await items(page)).length === 1, 'и это отменяется');
  });

  await section('панель: перенос к краю, память, сворачивание', async () => {
    const grip = await page.locator('.lab-tray__grip').boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + 8);
    await page.mouse.down();
    await page.mouse.move(box.x + 300, box.y + box.height / 2, { steps: 8 });
    await page.mouse.move(box.x + 30, box.y + box.height / 2, { steps: 8 });
    ok((await page.locator('.lab-dock').getAttribute('data-drag')) === '1', 'панель едет за указателем');
    await page.mouse.up();
    ok((await page.locator('.lab-dock').getAttribute('data-side')) === 'left', 'панель прилипла к левому краю');
    const tray = await page.locator('.lab-tray').boundingBox();
    ok(tray.height > tray.width * 2, 'у бокового края панель вертикальная');
    ok(await page.evaluate(() => { const t = document.querySelector('.lab-tray'); t.scrollTop = 50; t.scrollLeft = 50; const moved = t.scrollTop + t.scrollLeft; t.scrollTop = t.scrollLeft = 0; return moved === 0; }), 'у панели нет скрытой прокрутки');
    ok(tray.y >= box.y && tray.y + tray.height <= box.y + box.height + 1, 'и целиком помещается в холст');
    ok((await items(page)).length === 1, 'перенос панели ничего не нарисовал');
    await page.reload();
    await page.waitForSelector('.lab-tray');
    ok((await page.locator('.lab-dock').getAttribute('data-side')) === 'left', 'место панели запоминается');
    await page.locator('.lab-round[aria-label="Ещё инструменты"]').click();
    await page.getByRole('button', { name: 'Свернуть в кружок' }).click();
    ok((await page.locator('.lab-dock__bubble').count()) === 1 && (await page.locator('.lab-tray').count()) === 0, 'панель сворачивается в кружок');
    await page.locator('.lab-dock__bubble').click();
    ok((await page.locator('.lab-tray').count()) === 1, 'и разворачивается тапом');
    await st(page, () => window.__lab.setDock('bottom'));
  });

  await section('страницы доски', async () => {
    const n0 = (await items(page)).length;
    const bar = page.locator('.lab-pages');
    ok((await bar.locator('.lab-pages__num').textContent())?.trim() === '1 / 1', 'внизу справа — «1 / 1»');
    await bar.getByRole('button', { name: 'Новая страница' }).click();
    ok((await bar.locator('.lab-pages__num').textContent())?.trim() === '2 / 2', '«+» — новая страница, на ней и стоим');
    ok((await items(page)).length === 0, 'новая страница пустая');
    const c = await page.locator('.lab-canvas').boundingBox();
    await st(page, () => window.__lab.setMode('pen'));
    await page.mouse.move(c.x + 300, c.y + 300);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(c.x + 300 + i * 15, c.y + 300 + i * 6);
    await page.mouse.up();
    await st(page, () => window.__lab.setMode('select'));
    ok((await items(page)).length === 1, 'на второй странице нарисовали линию');
    await bar.getByRole('button', { name: 'Предыдущая страница' }).click();
    ok((await items(page)).length === n0 && (await bar.locator('.lab-pages__num').textContent())?.trim() === '1 / 2', 'на первой — её прежние объекты, линии со второй нет');
    // «Отменить» на первой странице не трогает вторую
    await st(page, () => {
      const l = window.__lab;
      l.addItem({ type: 'stroke', x: 50, y: 50, props: { points: [[0, 0, 0.5], [30, 30, 0.5]], color: '#123456', width: 3 } }, { select: false });
    });
    await st(page, () => window.__lab.undo());
    ok((await items(page)).length === n0, 'отмена на первой убрала её последнюю линию');
    await page.keyboard.press('PageDown');
    ok((await items(page)).length === 1, 'PageDown — вторая страница, её линия на месте');
    ok(await page.evaluate(() => window.__lab.getState().canUndo), 'у второй своя история: её линию можно отменить');
    // Страницы переживают перезагрузку
    await page.waitForTimeout(1500);
    await page.reload();
    await page.waitForFunction(() => !!window.__lab);
    await page.locator('.lab-pages').waitFor();
    ok((await page.locator('.lab-pages__num').textContent())?.trim() === '2 / 2' && (await items(page)).length === 1, 'после перезагрузки — те же две страницы и открыта вторая');
    // PDF — по листу на каждую непустую страницу
    await page.locator('.lab-hbtn', { hasText: 'Экспорт' }).click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: /PDF — все страницы/ }).click()]);
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.load(await readFile(await dl.path()));
    ok(pdf.getPageCount() === (n0 > 0 ? 2 : 1), `PDF доски из двух страниц — ${pdf.getPageCount()} листа`);
    ok((await page.locator('.lab-pages__num').textContent())?.trim() === '2 / 2' && (await items(page)).length === 1, 'после выгрузки открыта та же страница');
    // Удалить вторую
    page.once('dialog', (d) => void d.accept());
    await page.locator('.lab-pages__num').click();
    await page.getByRole('menuitem', { name: 'Удалить эту страницу' }).click();
    ok((await page.locator('.lab-pages__num').textContent())?.trim() === '1 / 1' && (await items(page)).length === n0, 'страницу удалили — осталась первая с её объектами');
  });

  await section('надпись правится на месте', async () => {
    await st(page, () => window.__lab.setMode('text'));
    const c = await page.locator('.lab-canvas').boundingBox();
    await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
    const ed = page.locator('.lab-editor--inplace textarea');
    ok(await ed.waitFor({ timeout: 3000 }).then(() => true, () => false), 'поле правки — прямо на надписи');
    await ed.pressSequentially('Привет');
    const r = await ed.boundingBox();
    ok(Math.abs(r.x + r.width / 2 - (c.x + c.width / 2)) < 6 && Math.abs(r.y + r.height / 2 - (c.y + c.height / 2)) < 6, 'поле стоит там, где надпись (по центру)');
    const fs = await ed.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const want = await page.evaluate(() => { const s = window.__lab.getState(); const it = s.board.items.find((i) => i.id === s.editing); return it.props.size * s.board.viewport.zoom * it.scale; });
    ok(Math.abs(fs - want) < 0.5, `размер букв в поле — как на холсте (${fs} px)`);
    ok(await page.evaluate(() => { const s = window.__lab.getState(); const t = document.querySelector(`[data-item="${s.editing}"] text`); return t && getComputedStyle(t).visibility === 'hidden'; }), 'сама надпись на холсте на время правки спрятана — двойного текста нет');
    await page.keyboard.press('Escape');
    ok(await page.evaluate(() => { const it = window.__lab.getState().board.items.at(-1); return it.type === 'text' && it.props.text === 'Привет'; }), 'текст записан');
    ok(await page.evaluate(() => { const t = document.querySelector(`[data-item="${window.__lab.getState().board.items.at(-1).id}"] text`); return getComputedStyle(t).visibility !== 'hidden'; }), 'после правки надпись снова видна');
    // Надпись у самого нижнего края: доска сдвигается, чтобы поле было видно целиком
    await st(page, () => window.__lab.setMode('text'));
    await page.mouse.click(c.x + c.width / 2 - 200, c.y + c.height - 4);
    await page.locator('.lab-editor--inplace textarea').waitFor();
    await page.waitForTimeout(300);
    const r2 = await page.locator('.lab-editor--inplace textarea').boundingBox();
    ok(r2.y + r2.height <= c.y + c.height, `поле у нижнего края не уходит за холст (низ ${Math.round(r2.y + r2.height)} ≤ ${Math.round(c.y + c.height)})`);
    await page.keyboard.press('Escape');
    await st(page, () => {
      const l = window.__lab;
      l.removeItems(l.getState().board.items.filter((i) => i.type === 'text').map((i) => i.id));
      const s = l.getState().screen;
      l.setViewport({ x: s.w / 2, y: s.h / 2, zoom: 1 });
      l.setMode('select');
    });
  });

  await section('группировка и направляющие', async () => {
    const ids = await st(page, () => {
      const l = window.__lab;
      const c = l.viewCenter();
      const add = (dx, dy) => l.addItem({ type: 'shape', x: c.x + dx, y: c.y + dy, props: { kind: 'rect', w: 80, h: 60 } }, { select: false });
      return [add(-200, -120), add(-60, -120), add(200, 100)];
    });
    await st(page, (ids) => window.__lab.select(ids.slice(0, 2)), ids);
    await page.getByRole('button', { name: /Сгруппировать/ }).click();
    const groups = await st(page, (ids) => ids.map((id) => window.__lab.itemById(id).group ?? ''), ids);
    ok(groups[0] && groups[0] === groups[1] && !groups[2], 'две фигуры сгруппированы, третья — нет');
    await st(page, (ids) => window.__lab.select([ids[0]]), ids);
    ok((await st(page, () => window.__lab.getState().selection.length)) === 2, 'тап по одной из группы выделяет всю группу');
    // Перенос группы мышью: двигаются обе
    const pos = (id) => st(page, (id) => { const i = window.__lab.itemById(id); return { x: i.x, y: i.y }; }, id);
    const scr = (p) => st(page, (p) => { const v = window.__lab.getState().board.viewport; return { x: p.x * v.zoom + v.x, y: p.y * v.zoom + v.y }; }, p);
    const c = await page.locator('.lab-canvas').boundingBox();
    const a0 = await pos(ids[0]);
    const b0 = await pos(ids[1]);
    const sa = await scr(a0);
    await st(page, () => window.__lab.select([]));
    await page.mouse.move(c.x + sa.x, c.y + sa.y);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(c.x + sa.x + i * 7, c.y + sa.y + i * 3);
    await page.mouse.up();
    const a1 = await pos(ids[0]);
    const b1 = await pos(ids[1]);
    ok(a1.x - a0.x > 10 && Math.abs(a1.x - a0.x - (b1.x - b0.x)) < 0.01 && Math.abs(a1.y - a0.y - (b1.y - b0.y)) < 0.01, 'взяли одну — группа поехала целиком');
    // Копия группы — своя группа
    await st(page, () => window.__lab.duplicate());
    const copyGroup = await st(page, () => window.__lab.itemById(window.__lab.getState().selection[0]).group);
    ok(copyGroup && copyGroup !== groups[0], 'у копии группы — своя группа');
    await st(page, () => window.__lab.undo());
    // Направляющие: третью фигуру подносим так, что её левый край почти на краю первой
    await st(page, () => window.__lab.select([]));
    const g = await st(page, (ids) => { const a = window.__lab.itemById(ids[0]); const t = window.__lab.itemById(ids[2]); return { a: { x: a.x, y: a.y }, t: { x: t.x, y: t.y } }; }, ids);
    const zoom = await st(page, () => window.__lab.getState().board.viewport.zoom);
    const st0 = await scr(g.t);
    // Цель: центр третьей по x = центр первой + 3 px (в пределах прилипания)
    const want = (g.a.x - g.t.x) * zoom + 3 / 1;
    await page.mouse.move(c.x + st0.x, c.y + st0.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(c.x + st0.x + (want * i) / 10, c.y + st0.y + (i * 2));
    ok((await page.locator('[data-ui="guides"] line').count()) > 0, 'у соседнего края показалась направляющая');
    await page.mouse.up();
    const t1 = await pos(ids[2]);
    ok(Math.abs(t1.x - g.a.x) < 0.01, `фигура прилипла: середины на одной вертикали (${(t1.x - g.a.x).toFixed(2)})`);
    ok(!(await page.locator('[data-ui="guides"]').count()), 'отпустили — направляющие пропали');
    // Разгруппировать
    await st(page, (ids) => window.__lab.select([ids[0]]), ids);
    await page.getByRole('button', { name: /Разгруппировать/ }).click();
    await st(page, (ids) => window.__lab.select([ids[0]]), ids);
    ok((await st(page, () => window.__lab.getState().selection.length)) === 1, 'разгруппировали — выделяется по одной');
    await st(page, (ids) => {
      window.__lab.removeItems(ids);
      window.__lab.select([]);
    }, ids);
  });

  await section('урок: таймер и шторка', async () => {
    await page.locator('.lab-hbtn[aria-label="Ещё"]').click();
    await page.getByRole('menuitem', { name: 'Таймер урока' }).click();
    const t = page.locator('.lab-timer');
    ok(await t.isVisible(), '«Ещё → Таймер урока» — таймер на доске');
    await t.getByRole('button', { name: '1', exact: true }).click();
    ok((await t.locator('.lab-timer__time').textContent()) === '01:00', 'одна минута — 01:00');
    await t.getByRole('button', { name: 'Старт' }).click();
    await page.waitForTimeout(1600);
    const run = await t.locator('.lab-timer__time').textContent();
    ok(run === '00:59' || run === '00:58', `идёт обратный отсчёт (${run})`);
    await t.getByRole('button', { name: 'Пауза' }).click();
    const paused = await t.locator('.lab-timer__time').textContent();
    await page.waitForTimeout(1200);
    ok((await t.locator('.lab-timer__time').textContent()) === paused, 'пауза останавливает');
    await t.getByRole('button', { name: 'Добавить минуту' }).click();
    ok((await t.locator('.lab-timer__time').textContent())?.startsWith('01:5'), '+1 добавляет минуту');
    await t.getByRole('button', { name: 'Закрыть таймер' }).click();
    ok(!(await t.count()), 'таймер закрывается');
    await page.locator('.lab-hbtn[aria-label="Ещё"]').click();
    await page.getByRole('menuitem', { name: 'Шторка' }).click();
    const cur = page.locator('.lab-curtain');
    const main = await page.locator('.lab-main').boundingBox();
    const h0 = (await cur.boundingBox()).height;
    ok(Math.abs(h0 / main.height - 0.6) < 0.05 && Math.abs((await cur.boundingBox()).y + h0 - (main.y + main.height)) < 2, 'шторка закрывает низ доски');
    const grip = await page.locator('.lab-curtain__grip').boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2 + 120, { steps: 6 });
    await page.mouse.up();
    const h1 = (await cur.boundingBox()).height;
    ok(Math.abs(h0 - h1 - 120) < 8, `тянем край вниз — открывается следующий шаг (${Math.round(h0)} → ${Math.round(h1)})`);
    await page.getByRole('button', { name: 'Убрать шторку' }).click();
    ok(!(await cur.count()), 'шторку можно убрать');
  });

  await section('линейка, циркуль, тригонометрическая окружность', async () => {
    // Доску этого раздела потом вернём как была: следующие разделы на неё рассчитывают
    await st(page, () => {
      const l = window.__lab;
      window.__before = structuredClone(l.getState().board);
      l.clearBoard();
      const s = l.getState().screen;
      l.setViewport({ x: s.w / 2, y: s.h / 2, zoom: 1 });
      l.setMode('pen');
    });
    const c = await page.locator('.lab-canvas').boundingBox();
    // Открыть «Ещё», только если оно закрыто (повторный клик закрывает)
    const more = async () => {
      if (!(await page.locator('.lab-more').count())) await page.locator('.lab-round[aria-label="Ещё инструменты"]').click();
      await page.locator('.lab-more').waitFor({ timeout: 3000 });
    };
    const count = (t) => st(page, (t) => window.__lab.getState().board.items.filter((i) => i.type === t).length, t);
    // Линейка — переключатель; перо остаётся в руке
    await more();
    await page.getByRole('button', { name: /^Линейка/ }).click();
    ok((await count('ruler')) === 1 && (await st(page, () => window.__lab.getState().mode)) === 'pen', '«Линейка» ставит линейку, перо остаётся в руке');
    await more();
    await page.getByRole('button', { name: /^Линейка/ }).click();
    ok((await count('ruler')) === 0, 'ещё раз «Линейка» — линейка убрана');
    await more();
    await page.getByRole('button', { name: /^Линейка/ }).click();
    // Линия вдоль верхнего ребра — и линейка убирается сама
    const r = await st(page, () => { const it = window.__lab.getState().board.items.find((i) => i.type === 'ruler'); const v = window.__lab.getState().board.viewport; return { x: it.x * v.zoom + v.x, y: it.y * v.zoom + v.y, h: 72 * v.zoom }; });
    const y0 = c.y + r.y - r.h / 2 - 3;
    await page.mouse.move(c.x + r.x - 120, y0);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(c.x + r.x - 120 + i * 20, y0 + (i % 2 ? 4 : -2));
    await page.mouse.up();
    const strokes = await st(page, () => window.__lab.getState().board.items.filter((i) => i.type === 'stroke').map((i) => i.props.points.length));
    ok(strokes.length === 1 && strokes[0] === 2, 'вдоль линейки — ровная линия');
    ok((await count('ruler')) === 0, 'провели линию — линейка убралась сама');
    await st(page, () => window.__lab.undo());
    ok((await count('ruler')) === 1 && (await count('stroke')) === 0, 'одна отмена возвращает линейку и убирает линию');
    await st(page, () => window.__lab.removeItems(window.__lab.getState().board.items.map((i) => i.id)));
    // Циркуль: игла касанием, раствор протяжкой, дуга — ведём у окружности
    await more();
    await page.getByRole('button', { name: /^Циркуль/ }).click();
    ok((await st(page, () => window.__lab.getState().mode)) === 'compass', '«Циркуль» включает режим циркуля');
    const cx = c.x + c.width / 2;
    const cy = c.y + c.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(cx + i * 15, cy);
    await page.mouse.up();
    const comp = await st(page, () => window.__lab.getState().board.items.find((i) => i.type === 'compass')?.props);
    ok(comp && Math.abs(comp.r - 120) < 3, `протяжка от иглы задала раствор (${Math.round(comp?.r ?? 0)})`);
    ok(await page.locator('.lab-label', { hasText: 'r = 3 см' }).count() > 0, 'раствор подписан в сантиметрах');
    // Дуга на четверть оборота
    await page.mouse.move(cx + 120, cy);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) { const a = (-i / 12) * (Math.PI / 2); await page.mouse.move(cx + 120 * Math.cos(a), cy + 120 * Math.sin(a)); }
    await page.mouse.up();
    let arcs = await st(page, () => window.__lab.getState().board.items.filter((i) => i.type === 'arc').map((i) => ({ r: i.props.r, span: i.props.a1 - i.props.a0 })));
    ok(arcs.length === 1 && Math.abs(arcs[0].r - 120) < 3 && Math.abs(arcs[0].span - Math.PI / 2) < 0.15, `ведём у окружности — дуга того же радиуса, четверть (${arcs[0]?.span.toFixed(2)})`);
    // Полный оборот — окружность
    await page.mouse.move(cx + 120, cy);
    await page.mouse.down();
    for (let i = 1; i <= 40; i++) { const a = (i / 40) * 2.05 * Math.PI; await page.mouse.move(cx + 120 * Math.cos(a), cy + 120 * Math.sin(a)); }
    await page.mouse.up();
    arcs = await st(page, () => window.__lab.getState().board.items.filter((i) => i.type === 'arc').map((i) => i.props.a1 - i.props.a0));
    ok(arcs.length === 2 && Math.abs(arcs[1] - 2 * Math.PI) < 0.01, 'полный оборот — окружность');
    await more();
    await page.getByRole('button', { name: /^Циркуль/ }).click();
    ok((await count('compass')) === 0 && (await st(page, () => window.__lab.getState().mode)) === 'select', 'ещё раз «Циркуль» — циркуль убран, дуги остались');
    ok((await count('arc')) === 2, 'дуги на месте');
    // Тригонометрические окружности
    await st(page, () => {
      const l = window.__lab;
      l.removeItems(l.getState().board.items.map((i) => i.id));
      l.addTool('trigCircle', { x: -400, y: 0 });
      l.addTool('trigCircle:tan', { x: 0, y: 0 });
      l.addTool('trigCircle:cot', { x: 450, y: 0 });
    });
    const trig = await st(page, () => window.__lab.getState().board.items.map((i) => `${i.type}:${i.props.variant}`).join());
    ok(trig === 'trigCircle:sincos,trigCircle:tan,trigCircle:cot', `три окружности: оси sin/cos, тангенсов, котангенсов (${trig})`);
    const texts = () => page.evaluate(() => [...document.querySelectorAll('[data-layer="items"] text')].map((t) => t.textContent));
    let tx = await texts();
    for (const t of ['sin', 'cos', 'tg', 'ctg', '√3/2', '√3/3']) ok(tx.includes(t), `на окружностях есть подпись «${t}»`);
    ok(!tx.includes('π/6') && !tx.includes('5π/4'), 'углы по умолчанию скрыты');
    // «Показать углы» в панели действий окружности
    // Средняя окружность — в центре экрана, её панель действий не уходит под край
    const first = await st(page, () => window.__lab.getState().board.items[1].id);
    await st(page, (id) => window.__lab.select([id]), first);
    await page.getByRole('button', { name: 'Показать углы' }).click();
    tx = await texts();
    ok(tx.includes('π/6') && tx.includes('5π/4'), '«Показать углы» — точки и подписи углов на месте');
    ok(await page.getByRole('button', { name: 'Скрыть углы' }).isVisible(), 'кнопка стала «Скрыть углы»');
    await st(page, () => {
      const l = window.__lab;
      const id = l.getState().board.items[1].id;
      l.updateProps(id, { labels: 'deg' });
    });
    ok(await page.evaluate(() => [...document.querySelectorAll('[data-layer="items"] text')].some((t) => t.textContent === '210°')), 'подписи углов переключаются на градусы');
    await st(page, () => {
      const l = window.__lab;
      l.loadBoard(window.__before);
      l.setMode('select');
    });
  });

  await section('фигура протяжкой', async () => {
    const n0 = (await items(page)).length;
    await page.locator('.lab-round[aria-label="Ещё инструменты"]').click();
    await page.getByRole('button', { name: 'Эллипс, круг' }).click();
    ok((await page.evaluate(() => [window.__lab.getState().mode, window.__lab.getState().shapeKind].join())) === 'shape,ellipse', 'в «Ещё» выбрали эллипс');
    const c = await page.locator('.lab-canvas').boundingBox();
    const zoom = await page.evaluate(() => window.__lab.getState().board.viewport.zoom);
    const [x0, y0] = [c.x + c.width / 2 - 100, c.y + c.height / 2 - 60];
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(x0 + i * 16, y0 + i * 8);
    ok((await page.locator('svg.lab-svg polygon[stroke-dasharray]').count()) === 1, 'пока тянем — пунктирный контур будущей фигуры');
    await page.mouse.up();
    const last = () => page.evaluate(() => window.__lab.getState().board.items.at(-1));
    let it = await last();
    ok((await items(page)).length === n0 + 1 && it.type === 'shape' && it.props.kind === 'ellipse', 'появился эллипс');
    ok(Math.abs(it.props.w - 160 / zoom) < 25 && Math.abs(it.props.h - 80 / zoom) < 25, `его размер — как протянули (${Math.round(it.props.w)}×${Math.round(it.props.h)})`);
    ok((await page.evaluate(() => [window.__lab.getState().mode, window.__lab.getState().selection.length].join())) === 'select,1', 'нарисовали — фигура выделена, можно двигать');
    // Shift — ровная: круг
    await st(page, () => window.__lab.setShapeKind('rect'));
    await page.keyboard.down('Shift');
    await page.mouse.move(x0, y0 + 150);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(x0 + i * 20, y0 + 150 + i * 6);
    await page.mouse.up();
    await page.keyboard.up('Shift');
    it = await last();
    ok(it.props.kind === 'rect' && Math.abs(it.props.w - it.props.h) < 1, `с Shift — квадрат (${Math.round(it.props.w)}×${Math.round(it.props.h)})`);
    // Тап без протяжки — фигура обычного размера
    await st(page, () => window.__lab.setShapeKind('triangle'));
    await page.mouse.click(x0 + 250, y0 + 200);
    it = await last();
    ok(it.props.kind === 'triangle' && it.props.w > 100, 'тап — треугольник обычного размера');
    await st(page, () => {
      const l = window.__lab;
      l.undo();
      l.undo();
      l.undo();
      l.setMode('select');
    });
    ok((await items(page)).length === n0, 'каждая фигура — один шаг отмены');
  });

  await section('формула обычной записью и шаблонами', async () => {
    await st(page, () => window.__lab.setMode('formula'));
    const c = await page.locator('.lab-canvas').boundingBox();
    await page.mouse.click(c.x + c.width * 0.3, c.y + c.height * 0.25);
    const ed = page.locator('#lab-editor');
    ok(await ed.waitFor({ timeout: 3000 }).then(() => true, () => false), 'щелчок с «Формулой» открывает редактор');
    ok((await page.locator('.lab-tpl__btn').count()) >= 20, 'над полем — шаблоны и знаки');
    await ed.pressSequentially('1/2 + sqrt(x) >= pi');
    const f = () => page.evaluate(() => window.__lab.getState().board.items.find((i) => i.type === 'formula')?.props);
    ok((await f())?.tex === '\\frac{1}{2}+\\sqrt{x}\\geq \\pi', `обычная запись стала формулой (${(await f())?.tex})`);
    ok(await page.waitForFunction(() => !!document.querySelector('[data-item] .katex .mfrac') && !!document.querySelector('[data-item] .katex .sqrt'), null, { timeout: 5000 }).then(() => true, () => false), 'на холсте — настоящая дробь и корень');
    ok(!(await page.locator('[data-item] .lab-formula__err').count()), 'и никакой «ошибки в формуле»');
    // Шаблон: выделили «x» — «Корень» обернул его; курсор внутри скобок
    await ed.fill('x + 1');
    await ed.evaluate((el) => el.setSelectionRange(0, 1));
    await page.getByRole('button', { name: 'Дробь', exact: true }).click();
    ok((await ed.inputValue()) === '(x)/() + 1', `«Дробь» сделала выделенное числителем (${await ed.inputValue()})`);
    await page.keyboard.type('2');
    ok((await ed.inputValue()) === '(x)/(2) + 1', 'курсор встал в знаменатель');
    ok((await f())?.tex === '\\frac{x}{2}+1', 'формула — x/2 + 1');
    await page.getByRole('button', { name: 'Знак ≤' }).click();
    ok((await ed.inputValue()).includes('≤'), 'знак ≤ вставлен одной кнопкой');
    // LaTeX по-прежнему понимается
    await ed.fill('\\frac{a}{b}');
    ok((await f())?.tex === '\\frac{a}{b}', 'LaTeX остаётся как есть');
    await page.keyboard.press('Enter');
    ok(!(await page.locator('#lab-editor').count()), 'Enter — формула готова');
    // Повторная правка показывает то, что набрали, а не LaTeX
    await ed.waitFor({ state: 'detached' });
    const id = await page.evaluate(() => window.__lab.getState().board.items.find((i) => i.type === 'formula').id);
    await page.evaluate((id) => { window.__lab.updateProps(id, { src: '1/3', tex: '\\frac{1}{3}' }); window.__lab.setEditing(id); }, id);
    ok((await page.locator('#lab-editor').inputValue()) === '1/3', 'при повторной правке — обычная запись');
    await page.keyboard.press('Escape');
    await st(page, () => {
      const l = window.__lab;
      l.removeItems(l.getState().board.items.filter((i) => i.type === 'formula').map((i) => i.id));
      l.setMode('select');
    });
  });

  await section('лазерная указка', async () => {
    const n0 = (await items(page)).length;
    await page.locator('.lab-round[aria-label="Ещё инструменты"]').click();
    await page.getByRole('button', { name: 'Указка', exact: true }).click();
    ok((await page.evaluate(() => window.__lab.getState().mode)) === 'laser', 'в «Ещё» есть «Указка»');
    // Закрыть «Ещё» (Esc здесь не годится: он возвращает к выделению)
    if (await page.locator('.lab-more').count()) await page.locator('.lab-round[aria-label="Ещё инструменты"]').click();
    const c = await page.locator('.lab-canvas').boundingBox();
    await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(c.x + c.width / 2 + i * 12, c.y + c.height / 2 + i * 4);
    ok((await page.locator('.lab-laser line').count()) > 3, 'указка оставляет след');
    await page.mouse.up();
    ok(await page.waitForFunction(() => !document.querySelector('.lab-laser'), null, { timeout: 3000 }).then(() => true, () => false), 'след гаснет за секунду');
    ok((await items(page)).length === n0, 'на доску указка ничего не добавила');
    // В режиме «только просмотр» указка тоже есть
    await st(page, () => window.__lab.setReadOnly(true));
    try {
      await page.locator('.lab-readonly').getByRole('button', { name: 'Убрать указку' }).waitFor({ timeout: 2000 });
      await page.mouse.move(c.x + 100, c.y + 100);
      await page.mouse.down();
      await page.mouse.move(c.x + 160, c.y + 120);
      ok((await page.locator('.lab-laser line').count()) > 0, 'в режиме «только просмотр» указка работает');
      await page.mouse.up();
    } finally {
      await st(page, () => {
        window.__lab.setReadOnly(false);
        window.__lab.setMode('select');
      });
    }
  });

  await section('сохранение в браузере', async () => {
    await page.waitForFunction(() => !!window.__lab);
    ok((await items(page)).length === 1, 'доска пережила перезагрузку (автосохранение)');
    const inIdb = await page.evaluate(
      () =>
        new Promise((res) => {
          const r = indexedDB.open('lab');
          r.onsuccess = () => {
            const q = r.result.transaction('boards').objectStore('boards').get('autosave');
            q.onsuccess = () => res(!!q.result && q.result.items.length === 1);
            q.onerror = () => res(false);
          };
          r.onerror = () => res(false);
        }),
    );
    ok(inIdb, 'автосохранение лежит в IndexedDB');
    // «Отменить» работает и после перезагрузки
    const before = (await items(page)).length;
    await st(page, () => window.__lab.addItem({ type: 'stroke', x: 10, y: 10, props: { points: [[0, 0, 0.5], [30, 10, 0.5]], color: '#0a9a6e', width: 3 } }, { select: false }));
    await page.waitForTimeout(1200);
    await page.reload();
    await page.waitForFunction(() => !!window.__lab && window.__lab.getState().board.items.length > 0);
    ok((await items(page)).length === before + 1 && (await st(page, () => window.__lab.getState().canUndo)), 'после перезагрузки «Отменить» доступна');
    await st(page, () => window.__lab.undo());
    ok((await items(page)).length === before, 'и отменяет последнюю линию, нарисованную до перезагрузки');
    await st(page, () => window.__lab.redo());
    ok((await items(page)).length === before + 1, '«Повторить» возвращает её');
    // «Сохранить в Мои доски» — с миниатюрой
    await page.locator('.lab-hbtn[aria-label="Ещё"]').click();
    await page.getByRole('menuitem', { name: 'Сохранить в «Мои доски»' }).click();
    await page.waitForFunction(() => !!window.__lab.getState().board.thumb, null, { timeout: 5000 }).catch(() => {});
    await page.locator('.lab-hbtn[aria-label="Ещё"]').click();
    await page.getByRole('menuitem', { name: 'Мои доски', exact: true }).click();
    const thumb = page.locator('.lab-boards__open img.lab-boards__thumb').first();
    ok(/^data:image\/jpeg/.test((await thumb.getAttribute('src', { timeout: 5000 }).catch(() => '')) ?? ''), 'в «Моих досках» у доски — миниатюра');
    const tb = await thumb.boundingBox().catch(() => null);
    ok(!!tb && tb.width > 60 && tb.height > 30, 'миниатюра видна');
    await page.locator('.lab-dialog .lab-ibtn[aria-label="Закрыть"]').click();
  });

  await section('PDF подложкой', async () => {
    await st(page, () => window.__lab.clearBoard());
    const { PDFDocument, StandardFonts } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    for (const t of ['Page one', 'Page two']) pdf.addPage([595, 842]).drawText(t, { x: 60, y: 760, size: 32, font });
    const bytes = Buffer.from(await pdf.save());
    const pages0 = await st(page, () => window.__lab.getState().board.pages?.length || 1);
    await page.locator('.lab-round[aria-label="Картинка"]').click();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Из файлов/ }).click()]);
    await chooser.setFiles([{ name: 'listok.pdf', mimeType: 'application/pdf', buffer: bytes }]);
    ok(await page.waitForFunction((p0) => (window.__lab.getState().board.pages?.length || 1) === p0 + 1, pages0, { timeout: 20000 }).then(() => true, () => false), 'PDF из двух листов: первый — на пустую страницу, второй — на новую');
    const it = await st(page, () => window.__lab.getState().board.items[0]);
    ok(it?.type === 'image' && it.locked && it.props.h > it.props.w, 'на странице — закреплённая картинка листа (книжного)');
    ok((await st(page, () => window.__lab.getState().mode)) === 'pen', 'сразу можно писать поверх');
    await st(page, () => {
      const l = window.__lab;
      l.addItem({ type: 'stroke', x: 0, y: 0, props: { points: [[0, 0, 0.5], [40, 20, 0.5]], color: '#16326b', width: 3 } }, { select: false });
    });
    const order = await st(page, () => window.__lab.getState().board.items.map((i) => i.type).join());
    ok(order === 'image,stroke' && (await st(page, () => window.__lab.getState().board.items[0].z < window.__lab.getState().board.items[1].z)), 'линия — поверх листа');
    // Убрать: страницы PDF и сам лист
    await st(page, () => {
      const l = window.__lab;
      for (const p of [...(l.getState().board.pages ?? [])].reverse()) if ((l.getState().board.pages?.length || 1) > 1 && p.id !== l.getState().board.pages[0].id) l.dropPage(p.id);
      l.clearBoard();
      l.setMode('select');
    });
  });

  await section('картинки: несколько файлов и бросок в точку', async () => {
    await st(page, () => window.__lab.clearBoard());
    await page.locator('.lab-round[aria-label="Картинка"]').click();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Из файлов' }).click()]);
    ok(chooser.isMultiple(), 'можно выбрать несколько файлов');
    await chooser.setFiles([
      { name: 'a.png', mimeType: 'image/png', buffer: PNG },
      { name: 'b.png', mimeType: 'image/png', buffer: PNG },
    ]);
    await page.waitForFunction(() => window.__lab.getState().board.items.length === 2);
    const s1 = await st(page, () => ({ sel: window.__lab.getState().selection.length, mode: window.__lab.getState().mode }));
    ok(s1.sel === 2 && s1.mode === 'select', 'обе картинки на доске и выделены');
    await st(page, () => window.__lab.undo());
    ok((await items(page)).length === 0, 'вставка нескольких картинок — один шаг отмены');
    // Бросок файла: картинка встаёт под указателем
    const at = { x: box.x + 200, y: box.y + 150 };
    await page.evaluate(
      async ({ b64, at }) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const dt = new DataTransfer();
        dt.items.add(new File([bytes], 'c.png', { type: 'image/png' }));
        window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true }));
        window.__zone = document.querySelector('.lab-main').dataset.drop;
        window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX: at.x, clientY: at.y, bubbles: true, cancelable: true }));
      },
      { b64: PNG.toString('base64'), at },
    );
    await page.waitForFunction(() => window.__lab.getState().board.items.length === 1);
    ok((await st(page, () => window.__zone)) === '1', 'пока файл над доской, зона подсвечена');
    const pos = await st(page, () => {
      const s = window.__lab.getState();
      const i = s.board.items[0];
      return { x: i.x * s.board.viewport.zoom + s.board.viewport.x, y: i.y * s.board.viewport.zoom + s.board.viewport.y };
    });
    ok(near(pos.x, at.x - box.x, 2) && near(pos.y, at.y - box.y, 2), 'брошенная картинка встала под указателем');
    // Байты картинки — в отдельном хранилище: в самой доске короткая ссылка
    const src = await st(page, () => window.__lab.getState().board.items[0].props.src);
    ok(src.startsWith('lab-img:'), 'в данных доски — ссылка на картинку, а не её байты');
    ok(await page.locator('[data-item] image').first().getAttribute('href').then((h) => h.startsWith('data:image/'), () => false), 'картинка при этом показана');
    await st(page, () => window.__lab.updateItem(window.__lab.getState().board.items[0].id, { props: { cropping: false } }));
    await page.waitForTimeout(900);
    const saved = await page.evaluate(
      () =>
        new Promise((res) => {
          const r = indexedDB.open('lab');
          r.onsuccess = () => {
            const q = r.result.transaction('boards').objectStore('boards').get('autosave');
            // Только объекты: миниатюра доски (thumb) — законная маленькая data-ссылка
            q.onsuccess = () => res(JSON.stringify(q.result.items));
          };
        }),
    );
    ok(saved.includes('lab-img:') && !saved.includes('data:image'), `автосохранение не таскает байты картинки (${saved.length} знаков)`);
    await page.reload();
    await page.waitForFunction(() => !!window.__lab && window.__lab.getState().board.items.length === 1);
    ok(await page.waitForFunction(() => document.querySelector('[data-item] image')?.getAttribute('href')?.startsWith('data:image/'), null, { timeout: 5000 }).then(() => true, () => false), 'после перезагрузки картинка подтянулась из хранилища');
    // Старая доска с картинкой-dataURL внутри (файл, ссылка): байты переезжают в хранилище при открытии
    const moved = await page.evaluate(() => {
      const l = window.__lab;
      const old = l.getState().board.items[0];
      const url = document.querySelector('[data-item] image').getAttribute('href');
      l.clearBoard();
      l.pasteItems([{ ...old, id: 'old', props: { ...old.props, src: url } }], 0);
      return l.getState().board.items[0].props.src;
    });
    ok(moved === src, 'картинка из старой доски (dataURL внутри) стала той же ссылкой');
  });

  await section('уборка ненужных картинок', async () => {
    const mk = (color) => page.evaluate((color) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 40;
      const g = cv.getContext('2d');
      g.fillStyle = color;
      g.fillRect(0, 0, 40, 40);
      const l = window.__lab;
      l.pasteItems([{ id: 'x', type: 'image', x: 0, y: 0, rotation: 0, scale: 1, z: 1, locked: false, v: 1, props: { src: cv.toDataURL('image/png'), w: 40, h: 40 } }], 0);
      return l.getState().board.items.at(-1).props.src;
    }, color);
    const keep = await mk('#2563eb');
    const gone = await mk('#dc2626');
    await st(page, (ref) => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.props.src === ref).map((i) => i.id)), gone);
    await page.waitForTimeout(1200);
    const hist = () => page.evaluate(() => localStorage.getItem('lab:history') ?? '');
    ok((await hist()).includes(gone), 'удалённую картинку помнит история отмены — её уборка не тронет');
    // Новая доска с тем же содержимым — история начинается заново, картинка становится ничьей
    await st(page, () => window.__lab.loadBoard({ ...window.__lab.getState().board, items: [...window.__lab.getState().board.items] }));
    await st(page, () => window.__lab.addItem({ type: 'stroke', x: 0, y: 0, props: { points: [[0, 0, 0.5], [5, 5, 0.5]], color: '#123456', width: 3 } }, { select: false }));
    await page.waitForTimeout(1200);
    ok(!(await hist()).includes(gone), 'история новой доски о ней не знает');
    const has = (ref) => page.evaluate((ref) => new Promise((res) => {
      const r = indexedDB.open('lab-images');
      r.onsuccess = () => { const q = r.result.transaction('images').objectStore('images').getKey(ref); q.onsuccess = () => res(q.result === ref); };
    }), ref);
    ok((await has(keep)) && (await has(gone)), 'обе картинки сначала лежат в хранилище браузера');
    // Новая вкладка (в памяти картинок нет): ничья картинка помечается, удаляется через неделю
    await page.reload();
    await page.waitForFunction(() => !!window.__labGc);
    ok((await page.evaluate(() => window.__labGc())) === 0 && (await has(gone)), 'первая уборка ничего не удаляет — только запоминает ничью картинку');
    // Удаляются и ничьи картинки прошлых проверок (PDF, вставка) — поэтому «не меньше одной»
    const removed = await page.evaluate(() => window.__labGc(Date.now() + 8 * 86_400_000));
    ok(removed >= 1, `через неделю ничьи картинки удаляются (${removed})`);
    ok(!(await has(gone)) && (await has(keep)), 'удалена только ничья; картинка с доски на месте');
    await st(page, () => window.__lab.clearBoard());
  });

  await section('растровый кэш линий', async () => {
    /** Есть ли чернила в кэше под точкой экрана (в квадрате 5×5 px). */
    const inked = (x, y) =>
      page.evaluate(
        ([x, y]) => {
          const c = document.querySelector('.lab-cache');
          const r = c.getBoundingClientRect();
          const k = c.width / r.width;
          const d = c.getContext('2d').getImageData(Math.round((x - r.left) * k) - 2, Math.round((y - r.top) * k) - 2, 5, 5).data;
          for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true;
          return false;
        },
        [x, y],
      );
    const inDom = () => page.locator('[data-layer="items"] [data-item]').count();
    await st(page, () => {
      const l = window.__lab;
      l.clearBoard();
      l.setEraser('precise');
      l.setBrush('gel');
      l.setWidth(5);
    });
    await drawLine(cx - 200, cy, cx + 200, cy);
    ok((await inDom()) === 0, 'готовая линия не лежит в SVG отдельным элементом');
    ok((await inked(cx - 150, cy)) && (await inked(cx, cy)) && (await inked(cx + 150, cy)), 'линия нарисована в кэше');
    ok(!(await inked(cx, cy - 40)), 'рядом с линией кэш пуст');
    // Точный ластик поперёк середины: кусок пропал, концы на месте
    await st(page, () => window.__lab.setMode('eraser'));
    await drawLine(cx, cy - 50, cx, cy + 50, 10);
    ok(!(await inked(cx, cy)), 'стёртый кусок исчез из кэша');
    ok((await inked(cx - 150, cy)) && (await inked(cx + 150, cy)), 'остальная линия на месте');
    await st(page, () => window.__lab.undo());
    ok(await inked(cx, cy), 'отмена вернула кусок');
    // Вторая линия поверх: дорисовывается, первая не страдает
    await st(page, () => window.__lab.setBrush('pencil'));
    await drawLine(cx - 100, cy - 80, cx + 100, cy + 80);
    ok((await inked(cx - 60, cy - 48)) && (await inked(cx - 150, cy)), 'новая линия дорисована поверх, прежняя цела');
    // Тап по линии из кэша выделяет её: она переезжает в SVG, из кэша уходит
    await st(page, () => window.__lab.setMode('select'));
    await page.mouse.click(cx - 150, cy + 3);
    const sel = await st(page, () => window.__lab.getState().selection.length);
    ok(sel === 1, 'тап по линии из кэша выделяет её');
    ok((await inDom()) === 1 && !(await inked(cx - 150, cy)), 'выделенная линия — в SVG, в кэше её нет');
    await page.mouse.click(cx + 250, cy - 200);
    ok((await inDom()) === 0 && (await inked(cx - 150, cy)), 'сняли выделение — линия снова в кэше');
    // Сдвиг вида: кэш перерисован на новом месте
    await st(page, () => {
      const v = window.__lab.getState().board.viewport;
      window.__lab.setViewport({ ...v, x: v.x + 70, y: v.y - 30 });
    });
    ok((await inked(cx - 150 + 70, cy - 30)) && !(await inked(cx - 150, cy)), 'после сдвига доски линия в кэше на новом месте');
    // Сдвиг далеко: линия уходит за край холста и возвращается — открывшаяся полоса дорисована
    await st(page, () => {
      const v = window.__lab.getState().board.viewport;
      window.__lab.setViewport({ ...v, x: v.x + 900 });
    });
    await st(page, () => {
      const v = window.__lab.getState().board.viewport;
      window.__lab.setViewport({ ...v, x: v.x - 450 });
    });
    await st(page, () => {
      const v = window.__lab.getState().board.viewport;
      window.__lab.setViewport({ ...v, x: v.x - 450 });
    });
    ok((await inked(cx - 150 + 70, cy - 30)) && (await inked(cx + 150 + 70, cy - 30)), 'ушла за край и вернулась — линия целая');
    await st(page, () => {
      const v = window.__lab.getState().board.viewport;
      window.__lab.setViewport({ ...v, x: v.x - 70, y: v.y + 30 });
    });
    // Картинка поверх линии: линия уходит в SVG под неё, а не рисуется поверх
    await st(page, () => {
      const l = window.__lab;
      const c = l.viewCenter();
      l.addItem({ type: 'image', x: c.x + 150, y: c.y, props: { src: '', w: 120, h: 80 } }, { select: false });
    });
    await page.waitForTimeout(60);
    ok(!(await inked(cx + 150, cy)), 'линия под картинкой не рисуется в кэше поверх неё');
    // Обе линии задевают картинку габаритами — обе в SVG, вместе с самой картинкой
    ok((await inDom()) === 3, 'она в SVG, под картинкой');
    // Текстовыделитель — всегда в SVG (ему нужно наложение на то, что под ним)
    await st(page, () => {
      const l = window.__lab;
      l.clearBoard();
      const c = l.viewCenter();
      const pts = [[0, 0, 0.5], [30, 10, 0.5], [60, 0, 0.5]];
      l.addItem({ type: 'stroke', x: c.x, y: c.y, props: { points: pts, color: '#e6b800', width: 3, brush: 'highlighter' } }, { select: false });
      l.addItem({ type: 'stroke', x: c.x, y: c.y + 60, props: { points: pts, color: '#16326b', width: 3 } }, { select: false });
      l.addItem({ type: 'stroke', x: c.x + 9000, y: c.y, props: { points: pts, color: '#16326b', width: 3 } }, { select: false });
    });
    await page.waitForTimeout(60);
    ok((await inDom()) === 1, 'текстовыделитель остаётся в SVG, обычные линии — в кэше');
    // Экспорт в картинку собирается из SVG: для него выводятся все линии, и далёкие тоже
    await st(page, () => window.__lab.setRenderAll(true));
    await page.waitForTimeout(100);
    ok((await inDom()) === 3, 'для экспорта все линии выводятся в SVG');
    ok(!(await inked(cx + 20, cy + 62)), 'и кэш на это время пуст (линии не двоятся)');
    await st(page, () => window.__lab.setRenderAll(false));
    await page.waitForTimeout(100);
    ok((await inDom()) === 1 && (await inked(cx + 20, cy + 62)), 'после экспорта линии вернулись в кэш');
  });

  await section('перенос объекта мышью: быстрый путь', async () => {
    const id = await st(page, () => {
      const l = window.__lab;
      l.clearBoard();
      l.setMode('select');
      l.setSettings({ snap: false });
      const c = l.viewCenter();
      return l.addItem({ type: 'image', x: c.x, y: c.y, props: { src: '', w: 200, h: 120 } }, { select: false });
    });
    await page.waitForTimeout(80);
    const p0 = (await items(page)).find((i) => i.id === id);
    const rect = (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y }; }, sel);
    const node = `[data-layer="items"] > [data-item="${id}"]`;
    const r0 = await rect(node);
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 40, cy + 20, { steps: 4 });
    await page.mouse.move(cx + 90, cy + 50, { steps: 4 });
    await page.waitForTimeout(60);
    const mid = (await items(page)).find((i) => i.id === id);
    const r1 = await rect(node);
    ok(near(r1.x - r0.x, 90, 1) && near(r1.y - r0.y, 50, 1), 'объект едет за указателем');
    ok(mid.x === p0.x && mid.y === p0.y, 'пока тащат, доска в сторе не пересобирается');
    const frame = await rect('[data-ui="selection"] .lab-sel');
    ok(near(frame.x - r1.x, -6, 3), 'рамка выделения едет вместе с объектом');
    await page.mouse.up();
    const p1 = (await items(page)).find((i) => i.id === id);
    ok(near(p1.x - p0.x, 90, 0.5) && near(p1.y - p0.y, 50, 0.5), 'после отпускания новое место записано');
    const r2 = await rect(node);
    ok(near(r2.x, r1.x, 0.5) && near(r2.y, r1.y, 0.5), 'и объект не дёрнулся');
    await st(page, () => window.__lab.undo());
    const p2 = (await items(page)).find((i) => i.id === id);
    ok(p2.x === p0.x && p2.y === p0.y, 'перенос — один шаг отмены');
    const r3 = await rect(node);
    ok(near(r3.x, r0.x, 0.5), 'после отмены объект на прежнем месте и на холсте');
  });

  await section('объекты под пером стоят на месте', async () => {
    const ids = await st(page, () => {
      const l = window.__lab;
      l.clearBoard();
      l.setSettings({ snap: false });
      const c = l.viewCenter();
      const arrow = l.addItem({ type: 'line', x: c.x - 150, y: c.y - 100, props: { x1: -80, y1: 0, x2: 80, y2: 0, kind: 'arrow', color: '#16326b', width: 3 } }, { select: false });
      const text = l.addItem({ type: 'text', x: c.x + 100, y: c.y - 100, props: { text: 'Надпись', color: '#16326b' } }, { select: false });
      const ink = l.addItem({ type: 'stroke', x: c.x - 150, y: c.y + 60, props: { points: [[-80, 0, 0.5], [0, 10, 0.5], [80, 0, 0.5]], color: '#16326b', width: 4 } }, { select: false });
      const ruler = l.addItem({ type: 'ruler', x: c.x + 120, y: c.y + 120 }, { select: false });
      l.setBrush('gel');
      return { arrow, text, ink, ruler };
    });
    await page.waitForTimeout(100);
    const pos = () => st(page, () => Object.fromEntries(window.__lab.getState().board.items.map((i) => [i.id, [i.x, i.y]])));
    const p0 = await pos();
    // Перо ставят на объект, медлят больше полсекунды и ведут линию — как при аккуратном начале письма
    const slow = async (x, y) => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.waitForTimeout(650);
      for (let i = 1; i <= 10; i++) await page.mouse.move(x + i * 5, y + i * 4);
      await page.mouse.up();
    };
    const n0 = (await items(page)).length;
    await slow(cx - 150, cy - 100);
    await slow(cx + 100, cy - 100);
    await slow(cx - 150, cy + 62);
    const p1 = await pos();
    ok(p1[ids.arrow].join() === p0[ids.arrow].join(), 'стрелка под пером не сдвинулась');
    ok(p1[ids.text].join() === p0[ids.text].join(), 'надпись под пером не сдвинулась');
    ok(p1[ids.ink].join() === p0[ids.ink].join(), 'написанное раньше не сдвинулось');
    ok((await items(page)).length === n0 + 3, 'поверх каждого объекта нарисована линия');
    ok((await st(page, () => window.__lab.getState().mode)) === 'pen', 'перо осталось пером');
    // Чертёжный инструмент удержанием по-прежнему берётся: линейку поправляют, не бросая перо
    await slow(cx + 120, cy + 120);
    const p2 = await pos();
    ok(p2[ids.ruler].join() !== p0[ids.ruler].join(), 'линейку удержанием подвинуть можно');
    // Надпись: после ввода доска возвращается к перу, и следующее касание пишет, а не двигает её
    await st(page, () => {
      window.__lab.clearBoard();
      window.__lab.setBrush('gel');
      window.__lab.setMode('text');
    });
    await page.mouse.click(cx, cy);
    await page.keyboard.type('Ответ');
    const tid = await st(page, () => window.__lab.getState().editing);
    ok(!!tid, 'поставили надпись — открыт её редактор');
    await st(page, () => window.__lab.setEditing(null));
    const after = await st(page, () => ({ mode: window.__lab.getState().mode, sel: window.__lab.getState().selection.length }));
    ok(after.mode === 'pen' && after.sel === 0, `надпись дописана — снова перо, выделение снято (режим ${after.mode})`);
    const t0 = await pos();
    await page.mouse.move(cx + 5, cy + 5);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(cx + 5 + i * 6, cy + 5 + i * 3);
    await page.mouse.up();
    const t1 = await pos();
    ok(t1[tid].join() === t0[tid].join() && (await items(page)).length === 2, 'пишем поверх надписи: она на месте, линия нарисована');
  });

  await section('растяжение по одной оси', async () => {
    const dragSel = async (kind, dx, dy) => {
      const h = await page.locator(`[data-sel="${kind}"] .lab-sel-handle`).boundingBox();
      const x = h.x + h.width / 2;
      const y = h.y + h.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 3 });
      await page.mouse.move(x + dx, y + dy, { steps: 3 });
      await page.mouse.up();
    };
    // Картинка 200×120: тянем правую сторону на 100 px — ширина вдвое, высота прежняя
    const img = await st(page, () => {
      const l = window.__lab;
      l.clearBoard();
      l.setMode('select');
      l.setSettings({ snap: false });
      const c = l.viewCenter();
      const id = l.addItem({ type: 'image', x: c.x, y: c.y, props: { src: '', w: 200, h: 120 } });
      return id;
    });
    await page.waitForTimeout(80);
    await dragSel('sx', 106, 0);
    let p = await st(page, () => window.__lab.getState().board.items[0].props);
    ok(near(p.w, 400, 8) && p.h === 120, `картинка растянулась по ширине, высота та же (${Math.round(p.w)}×${p.h})`);
    await dragSel('sy', 0, 66);
    p = await st(page, () => window.__lab.getState().board.items[0].props);
    ok(near(p.h, 240, 8), `и по высоте (${Math.round(p.h)})`);
    await st(page, () => { window.__lab.undo(); window.__lab.undo(); });
    p = await st(page, () => window.__lab.getState().board.items[0].props);
    ok(p.w === 200 && p.h === 120 && !!img, 'каждое растяжение — один шаг отмены');
    // Написанное от руки: две линии, выделены вместе — тянем группу по ширине
    const span = () =>
      st(page, () => {
        const its = window.__lab.getState().board.items;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const it of its) for (const q of it.props.points) { x0 = Math.min(x0, it.x + q[0]); x1 = Math.max(x1, it.x + q[0]); y0 = Math.min(y0, it.y + q[1]); y1 = Math.max(y1, it.y + q[1]); }
        return { w: x1 - x0, h: y1 - y0 };
      });
    await st(page, () => {
      const l = window.__lab;
      l.clearBoard();
      const c = l.viewCenter();
      const a = l.addItem({ type: 'stroke', x: c.x - 60, y: c.y, props: { points: [[-40, -20, 0.5], [0, 20, 0.5], [40, -20, 0.5]], color: '#16326b', width: 3 } }, { select: false });
      const b = l.addItem({ type: 'stroke', x: c.x + 60, y: c.y, props: { points: [[-40, 20, 0.5], [0, -20, 0.5], [40, 20, 0.5]], color: '#16326b', width: 3 } }, { select: false });
      l.select([a, b]);
    });
    await page.waitForTimeout(80);
    const s0 = await span();
    await dragSel('gsx', 110, 0);
    const s1 = await span();
    ok(s1.w > s0.w * 1.7 && near(s1.h, s0.h, 0.5), `группа линий растянулась по ширине (×${(s1.w / s0.w).toFixed(2)}), высота та же`);
    const w = await st(page, () => window.__lab.getState().board.items.map((i) => i.props.width));
    ok(w.every((x) => x === 3), 'толщина линий не изменилась');
  });

  await section('отражение и поворот', async () => {
    const r = await st(page, () => {
      const l = window.__lab;
      l.clearBoard();
      const id = l.addItem({ type: 'image', props: { src: '', w: 100, h: 60 } });
      l.updateItem(id, { rotation: 30 });
      l.select([id]);
      l.flipSelection(true);
      const a = { ...l.itemById(id) };
      l.flipSelection(true);
      const b = { ...l.itemById(id) };
      l.rotateSelection(90);
      return { a: [a.flip, a.rotation], b: [!!b.flip, b.rotation], c: l.itemById(id).rotation };
    });
    ok(r.a[0] === true && r.a[1] === 210, 'отражение сверху вниз = отражение + пол-оборота');
    ok(r.b[0] === false && r.b[1] === 30, 'дважды — как было');
    ok(r.c === 120, 'поворот на 90°');
  });

  ok(errors.length === 0, 'нет ошибок страницы (компьютер): ' + errors.slice(0, 2).join(' | '));
  await context.close();
}

/* ── Планшет: жесты пальцами ── */
{
  const { page, cdp, context, errors } = await openLab(browser, base, { w: 1024, h: 768, touch: true });
  const t = touches(cdp);
  const box = await page.locator('.lab-canvas').boundingBox();
  const cx = Math.round(box.x + box.width / 2);
  const cy = Math.round(box.y + box.height / 2);
  const view = () => st(page, () => window.__lab.getState().board.viewport);
  const fresh = () =>
    st(page, () => {
      const l = window.__lab;
      l.loadBoard({ schemaVersion: 1, title: '', items: [], viewport: l.getState().board.viewport, settings: { background: 'grid', snap: false, grid: 20 } });
      l.setMode('select');
      l.setFingerDraw(true);
      const c = l.viewCenter();
      return l.addItem({ type: 'image', x: c.x, y: c.y, props: { src: '', w: 240, h: 160 } }, { select: false });
    });
  const tapAt = async (x, y) => {
    await t.start([{ x, y }]);
    await t.end();
  };

  await section('два пальца на выделенном объекте: перенос, поворот, масштаб', async () => {
    const id = await fresh();
    await page.waitForTimeout(80);
    await tapAt(cx, cy);
    ok((await st(page, () => window.__lab.getState().selection.length)) === 1, 'тап выделяет объект');
    const v0 = await view();
    // Пальцы по горизонтали на объекте → разводим вдвое и поворачиваем на 90°, сдвигая центр на (60, 40)
    await t.start([{ x: cx - 50, y: cy, id: 0 }]);
    await t.start([{ x: cx - 50, y: cy, id: 0 }, { x: cx + 50, y: cy, id: 1 }]);
    const N = 24;
    for (let i = 1; i <= N; i++) {
      const a = (Math.PI / 2) * (i / N);
      const r = 50 * (1 + i / N);
      const mx = cx + (60 * i) / N;
      const my = cy + (40 * i) / N;
      await t.move([{ x: mx - r * Math.cos(a), y: my - r * Math.sin(a), id: 0 }, { x: mx + r * Math.cos(a), y: my + r * Math.sin(a), id: 1 }]);
    }
    await page.waitForTimeout(60);
    await t.end();
    const it = (await items(page)).find((i) => i.id === id);
    const v1 = await view();
    ok(near(it.rotation, 90, 1), `поворот на 90° (вышло ${it.rotation.toFixed(1)})`);
    ok(near(it.scale, 2, 0.06), `масштаб ×2 (вышло ${it.scale.toFixed(2)})`);
    const c = await st(page, () => window.__lab.viewCenter());
    ok(near(it.x - c.x, 60 / v1.zoom, 3) && near(it.y - c.y, 40 / v1.zoom, 3), 'объект уехал вместе с пальцами');
    ok(v0.x === v1.x && v0.y === v1.y && v0.zoom === v1.zoom, 'доска при этом не сдвинулась');
    await st(page, () => window.__lab.undo());
    const back = (await items(page)).find((i) => i.id === id);
    ok(back.rotation === 0 && back.scale === 1 && near(back.x, c.x, 0.01), 'всё это — один шаг отмены');
  });

  await section('два пальца мимо объекта двигают доску', async () => {
    const id = await fresh();
    await page.waitForTimeout(80);
    const v0 = await view();
    const before = (await items(page)).find((i) => i.id === id);
    // Пустое место слева, ниже панели страниц (она в левом верхнем углу)
    await t.start([{ x: cx - 330, y: cy - 150, id: 0 }]);
    await t.start([{ x: cx - 330, y: cy - 150, id: 0 }, { x: cx - 250, y: cy - 150, id: 1 }]);
    for (let i = 1; i <= 12; i++) await t.move([{ x: cx - 330 - i * 4, y: cy - 150, id: 0 }, { x: cx - 250 + i * 4, y: cy - 150, id: 1 }]);
    await page.waitForTimeout(60);
    await t.end();
    const v1 = await view();
    const after = (await items(page)).find((i) => i.id === id);
    ok(v1.zoom > v0.zoom * 1.5, `щипок приближает доску (×${(v1.zoom / v0.zoom).toFixed(2)})`);
    ok(after.scale === before.scale && after.x === before.x, 'объекты не тронуты');
    await st(page, () => {
      const s = window.__lab.getState().screen;
      window.__lab.setViewport({ x: s.w / 2, y: s.h / 2, zoom: 1 });
    });
  });

  await section('сдвиг и щипок двигают готовую картинку, без перерисовки', async () => {
    const id = await fresh();
    await st(page, () => window.__lab.setMode('pan'));
    await page.waitForTimeout(80);
    const node = `[data-layer="items"] > [data-item="${id}"]`;
    const read = () => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, tr: document.querySelector('.lab-svg').style.transform, vp: window.__lab.getState().board.viewport }; }, node);
    const a0 = await read();
    await t.start([{ x: cx - 300, y: cy - 200 }]);
    for (let i = 1; i <= 6; i++) await t.move([{ x: cx - 300 + i * 10, y: cy - 200 + i * 7 }]);
    await page.waitForTimeout(50);
    const a1 = await read();
    ok(a1.tr !== '' && a1.vp.x === a0.vp.x, 'во время сдвига холст не перерисовывается (двигается картинка)');
    ok(near(a1.x - a0.x, 60, 0.5) && near(a1.y - a0.y, 42, 0.5), 'картинка едет ровно за пальцем');
    await page.waitForTimeout(350);
    const a2 = await read();
    ok(a2.tr === '' && near(a2.vp.x - a0.vp.x, 60, 0.01), 'палец остановился — вид записан, холст перерисован');
    ok(near(a2.x, a1.x, 0.75) && near(a2.y, a1.y, 0.75), 'и ничего не сдвинулось при перерисовке');
    await t.end();
    await t.start([{ x: cx - 50, y: cy, id: 0 }, { x: cx + 50, y: cy, id: 1 }]);
    for (let i = 1; i <= 6; i++) await t.move([{ x: cx - 50 - i * 3, y: cy, id: 0 }, { x: cx + 50 + i * 3, y: cy + i, id: 1 }]);
    await page.waitForTimeout(50);
    const b1 = await read();
    await page.waitForTimeout(350);
    const b2 = await read();
    ok(b1.tr.includes('scale(1.36') && near(b1.w / a2.w, 1.36, 0.01), 'щипок растягивает готовую картинку');
    ok(near(b2.x, b1.x, 0.75) && near(b2.y, b1.y, 0.75) && near(b2.w, b1.w, 0.5), 'после перерисовки объект там же и того же размера');
    await t.end();
    // Далёкий сдвиг: запас холста кончается — перерисовка на ходу, пустых краёв нет
    await t.start([{ x: cx + 300, y: cy + 200 }]);
    for (let i = 1; i <= 20; i++) await t.move([{ x: cx + 300 - i * 30, y: cy + 200 }]);
    await page.waitForTimeout(40);
    const edge = await page.evaluate(() => { const r = document.querySelector('.lab-svg').getBoundingClientRect(); const c = document.querySelector('.lab-canvas').getBoundingClientRect(); return r.left <= c.left && r.right >= c.right && r.top <= c.top && r.bottom >= c.bottom; });
    ok(edge, 'при долгом сдвиге холст всегда закрывает экран');
    await t.end();
    await st(page, () => {
      const s = window.__lab.getState().screen;
      window.__lab.setMode('select');
      window.__lab.setViewport({ x: s.w / 2, y: s.h / 2, zoom: 1 });
    });
  });

  await section('тап двумя пальцами — отмена, тремя — повтор', async () => {
    await fresh();
    await st(page, () => {
      const l = window.__lab;
      l.addItem({ type: 'stroke', x: 0, y: 0, props: { points: [[0, 0, 0.5], [9, 9, 0.5]], color: '#16326b', width: 3 } }, { select: false });
    });
    const n0 = (await items(page)).length;
    await t.start([{ x: cx - 300, y: cy + 200, id: 0 }, { x: cx - 240, y: cy + 200, id: 1 }]);
    await t.end();
    ok((await items(page)).length === n0 - 1, 'тап двумя пальцами отменил последнее действие');
    await t.start([{ x: cx - 300, y: cy + 200, id: 0 }, { x: cx - 240, y: cy + 200, id: 1 }, { x: cx - 180, y: cy + 200, id: 2 }]);
    await t.end();
    ok((await items(page)).length === n0, 'тап тремя пальцами вернул его');
  });

  await section('пунктирное перо и свой цвет у каждого инструмента (по умолчанию — как на iPad)', async () => {
    await fresh();
    const now = () => page.evaluate(() => { const s = window.__lab.getState(); return { color: s.color, dash: s.dash }; });
    await page.evaluate(() => window.__lab.setBrush('gel'));
    ok((await now()).color === '#101728', 'ручка по умолчанию чёрная, как на iPad');
    await page.evaluate(() => window.__lab.setBrush('highlighter'));
    ok((await now()).color === '#e6b800', 'текстовыделитель по умолчанию жёлтый');
    await page.evaluate(() => {
      window.__lab.setBrush('gel');
      window.__lab.setColor('#dc2626');
      window.__lab.setBrush('highlighter');
    });
    ok((await now()).color === '#e6b800', 'красная ручка не перекрасила текстовыделитель');
    await page.evaluate(() => window.__lab.setBrush('pencil'));
    ok((await now()).color === '#101728', 'и карандаш остался своим');
    await page.evaluate(() => window.__lab.setMode('line'));
    ok((await now()).color === '#101728', 'и отрезок');
    await page.evaluate(() => window.__lab.setBrush('gel'));
    ok((await now()).color === '#dc2626', 'ручка вернулась красной');
    ok((await page.evaluate(() => JSON.parse(localStorage.getItem('lab:prefs')).colors?.gel)) === '#dc2626', 'цвет ручки запомнен');
    await page.evaluate(() => {
      window.__lab.setMode('select');
      window.__lab.setColor('#2563eb');
      window.__lab.setBrush('gel');
    });
    ok((await now()).color === '#dc2626', 'цвет, выбранный в «Выделении», ручку не перекрасил');

    // Пунктир — в окне ручки
    const pen = page.locator('.lab-pens [role="radio"][aria-checked="true"]');
    await pen.click();
    await page.locator('.lab-penpop [role="radio"][aria-label="Пунктир"]').click();
    ok((await now()).dash === 'dashed', 'в окне ручки выбран пунктир');
    await pen.click();
    const c = await page.locator('.lab-canvas').boundingBox();
    const y = c.y + c.height / 2;
    await page.mouse.move(c.x + c.width / 2 - 150, y);
    await page.mouse.down();
    for (let k = 1; k <= 20; k++) await page.mouse.move(c.x + c.width / 2 - 150 + k * 15, y + Math.sin(k / 3) * 20);
    await page.mouse.up();
    await page.waitForTimeout(150);
    const last = await page.evaluate(() => window.__lab.getState().board.items.filter((i) => i.type === 'stroke').at(-1)?.props);
    ok(last?.dash === 'dashed' && last?.color === '#dc2626', 'линия пунктирная и красная');
    await page.evaluate(() => window.__lab.setBrush('highlighter'));
    ok((await now()).dash === 'solid', 'у текстовыделителя линия своя — сплошная');
    await page.evaluate(() => window.__lab.setBrush('gel'));
    ok((await now()).dash === 'dashed', 'ручка помнит пунктир');
    await page.evaluate(() => {
      window.__lab.setDash('solid');
      window.__lab.setColor('#101728');
    });
  });

  await section('перо пишет поверх 3D-тела, а в «Выделении» тело вращается', async () => {
    await fresh();
    const id = await page.evaluate(() => {
      window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
      const id = window.__lab.addItem({ type: 'solid', x: 450, y: 50, props: { kind: 'cube' } }, { select: false });
      window.__lab.select([]);
      return id;
    });
    await page.waitForSelector('.lab-solid3d canvas');
    const b = await page.locator('.lab-solid3d').first().boundingBox();
    const solid = () => page.evaluate((id) => window.__lab.itemById(id), id);
    const strokes = () => page.evaluate(() => window.__lab.getState().board.items.filter((i) => i.type === 'stroke'));
    const drag = async () => {
      await page.mouse.move(b.x + 40, b.y + 50);
      await page.mouse.down();
      for (let k = 1; k <= 12; k++) await page.mouse.move(b.x + 40 + k * 15, b.y + 50 + k * 10);
      await page.mouse.up();
      await page.waitForTimeout(150);
    };
    ok(
      await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.lab-solid3d'), [b.x + 40, b.y + 50]),
      'начало штриха — на самом теле (не под панелью)',
    );
    const yaw0 = (await solid()).props.yaw;
    await page.evaluate(() => window.__lab.setMode('pen'));
    await drag();
    const st = await strokes();
    ok(st.length === 1, `перо по телу — линия есть (${st.length})`);
    ok((await solid()).props.yaw === yaw0, 'перо тело не повернуло');
    ok(st[0] && st[0].z > (await solid()).z, 'линия лежит поверх тела');
    await page.evaluate(() => window.__lab.setMode('select'));
    await drag();
    ok((await solid()).props.yaw !== yaw0, 'в «Выделении» тело вращается, как раньше');
    ok((await strokes()).length === 1, 'вращение линий не рисует');
    // Палец и при пере крутит тело: на телефоне палец — единственный способ повернуть фигуру
    const yaw1 = (await solid()).props.yaw;
    await page.evaluate(() => window.__lab.setMode('pen'));
    const x0 = Math.round(b.x + 60);
    const y0 = Math.round(b.y + 60);
    await t.start([{ x: x0, y: y0, id: 0 }]);
    for (let k = 1; k <= 10; k++) await t.move([{ x: x0 + k * 12, y: y0 + k * 6, id: 0 }]);
    await t.end();
    await page.waitForTimeout(200);
    ok((await solid()).props.yaw !== yaw1, 'палец при пере тело вращает');
    ok((await strokes()).length === 1, 'и линий не рисует');
    // «Заливка» красит тело выбранным цветом
    await page.evaluate(() => {
      window.__lab.setMode('fill');
      window.__lab.setColor('#0a9a6e');
    });
    await page.mouse.click(b.x + 60, b.y + 60);
    ok((await solid()).props.color === '#0a9a6e', `«Заливка» перекрасила тело (${(await solid()).props.color})`);
    await page.evaluate(() => window.__lab.setMode('select'));
  });

  await section('3D: свободный обзор, масштаб, виды, оси и пустое пространство', async () => {
    await fresh();
    /* Панель выделенной фигуры высокая: на экране 860 она ложится поверх
       самой фигуры. Экран повыше, фигура ниже — панель встаёт над ней. */
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        const id = window.__lab.addItem({ type: 'solid', x: 450, y: 650, props: { kind: 'cube' } }, { select: false });
        window.__lab.select([]);
        return id;
      });
      await page.waitForSelector('.lab-solid3d canvas');
      const solid = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      ok((await page.locator('.lab-solid3d__vid').count()) === 0, 'без выделения кнопок вида нет — чертёж чистый');
      await page.evaluate((id) => window.__lab.select([id]), id);
      await page.waitForSelector('.lab-solid3d__vid');
      const b = await page.locator('.lab-solid3d').first().boundingBox();
      // Тянем вниз далеко: наклон проходит через полюс, а не упирается в ±83°.
      // Начало — ниже кнопок построений вверху слева: в узком окне они в два ряда
      const knopki = await page.locator('.lab-solid3d__stroyka').first().boundingBox();
      const y0 = Math.max(b.y + 70, knopki.y + knopki.height + 24);
      ok(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [b.x + b.width / 2, y0]), 'начало перетаскивания — на самой фигуре');
      await page.mouse.move(b.x + b.width / 2, y0);
      await page.mouse.down();
      for (let k = 1; k <= 20; k++) await page.mouse.move(b.x + b.width / 2, y0 + k * 10);
      await page.mouse.up();
      const p1 = await solid();
      ok(Math.abs(p1.pitch) > 1.6, `наклон не упирается в полюс (${p1.pitch.toFixed(2)})`);
      const knopka = (t) => page.locator(`.lab-solid3d__vid button[title="${t}"]`);
      await knopka('Вид сверху').click();
      let p = await solid();
      ok(Math.abs(p.pitch - Math.PI / 2) < 1e-6 && Math.abs(p.yaw + Math.PI / 2) < 1e-6, '«Сверху» — ровно сверху');
      await knopka('Вид спереди').click();
      p = await solid();
      ok(Math.abs(p.pitch) < 1e-6, '«Спереди» — без наклона');
      await knopka('Крупнее').click();
      ok(Math.abs((await solid()).zoom - 1.25) < 1e-6, '«Крупнее» приближает фигуру');
      const vpDo = await page.evaluate(() => window.__lab.getState().board.viewport.zoom);
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.wheel(0, -300);
      await page.waitForTimeout(200);
      ok((await solid()).zoom > 1.4, `колесо над выделенной фигурой приближает её (${(await solid()).zoom.toFixed(2)})`);
      ok((await page.evaluate(() => window.__lab.getState().board.viewport.zoom)) === vpDo, 'а доска при этом не масштабируется');
      await knopka('Сбросить вид').click();
      p = await solid();
      ok(p.zoom === 1 && Math.abs(p.pitch - 0.42) < 1e-6, '«Сбросить вид» — исходный ракурс и масштаб');
      // Оси: буквы x, y, z и числа делений
      await page.evaluate((id) => window.__lab.updateProps(id, { osi: true, setka: true }), id);
      ok(
        await page
          .waitForFunction(() => ['x', 'y', 'z'].every((b) => document.querySelector(`.lab-solid3d__labels .is-os-${b}`)), null, { timeout: 5000 })
          .then(() => true, () => false),
        'оси подписаны: x, y, z',
      );
      ok((await page.locator('.lab-solid3d__labels .is-del').count()) >= 3, 'на осях — числа делений');
      // Пустое пространство: плитка панели, оси и сетка сразу
      const pid = await page.evaluate(() => {
        window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id));
        return window.__lab.addItem({ type: 'solid', x: 450, y: 650, props: { kind: 'prostranstvo', osi: true, setka: true } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d .is-os-z');
      ok(
        await page.evaluate(() => {
          const c = document.querySelector('.lab-solid3d canvas');
          const g = c?.getContext('2d');
          if (!g || !c.width) return false;
          const d = g.getImageData(0, 0, c.width, c.height).data;
          for (let k = 3; k < d.length; k += 16) if (d[k] > 0) return true;
          return false;
        }),
        'пустое пространство нарисовано: оси и сетка без тела',
      );
      ok(
        (await page.locator('.lab-solid3d__labels span:not(.is-os):not(.is-del)').count()) === 0,
        'у пустого пространства нет букв вершин',
      );
      const vsego = await page.evaluate(() => window.__lab.getState().board.items.filter((i) => i.type === 'solid').length);
      ok(vsego === 1 && !!pid, 'пространство — один объект');
      // Тело — прямо в эту систему координат: «Фигура» в панели; точка на оси остаётся
      await page.evaluate((pid) => window.__lab.updateProps(pid, { tochki: [{ id: 'k', imya: 'K', gde: { t: 'os', a: 2, k: 1 } }] }), pid);
      const figura = page.locator('.lab-field:has(span:text-is("Фигура")) select');
      ok((await figura.count()) === 1 && (await figura.inputValue()) === 'prostranstvo', 'у пространства в панели — «Фигура: Без тела»');
      await figura.selectOption('cube');
      await page.waitForSelector('.lab-solid3d__labels [data-imya="B"]');
      let pp = await page.evaluate((pid) => window.__lab.itemById(pid).props, pid);
      ok(pp.kind === 'cube' && pp.osi && pp.setka && pp.tochki.length === 1, `куб встал в пространство, оси, сетка и точка K остались (${pp.kind}, точек ${pp.tochki.length})`);
      // Поворот не пересобирает сцену: только камера и кадр
      const sborok = () => page.locator('.lab-solid3d').first().getAttribute('data-sborok');
      const s0 = await sborok();
      const ob = await page.locator('.lab-solid3d').first().boundingBox();
      await page.mouse.move(ob.x + ob.width / 2 + 60, ob.y + ob.height / 2 + 40);
      await page.mouse.down();
      for (let k = 1; k <= 12; k++) await page.mouse.move(ob.x + ob.width / 2 + 60 + k * 6, ob.y + ob.height / 2 + 40);
      await page.mouse.up();
      const yaw1 = (await page.evaluate((pid) => window.__lab.itemById(pid).props, pid)).yaw;
      ok(yaw1 !== pp.yaw && (await sborok()) === s0, `поворот с построениями не пересобирает сцену (сборок ${s0} → ${await sborok()})`);
      await figura.selectOption('prostranstvo');
      pp = await page.evaluate((pid) => window.__lab.itemById(pid).props, pid);
      ok(pp.kind === 'prostranstvo' && pp.tochki.length === 1, '«Без тела» — снова пространство, точка на оси на месте');
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('3D: точки — на ребре, грани, сетке, середина, имя, перетаскивание, удаление', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        return window.__lab.addItem({ type: 'solid', x: 450, y: 650, props: { kind: 'cube', osi: true } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d__labels [data-imya="B"]');
      const props = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      const okno = await page.locator('.lab-solid3d').first().boundingBox();
      // Экранная точка по подписи: data-x, data-y — проекция самой вершины или точки
      const gde = (imya) =>
        page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
          },
          [imya, okno],
        );
      const instr = (t) => page.locator(`.lab-solid3d__instr button[title^="${t}"]`);
      const info = () => page.locator('.lab-solid__info').first().innerText();
      const zhdatInfo = async (t, chto) => {
        const est = await page
          .waitForFunction((t) => document.querySelector('.lab-solid__info')?.textContent.includes(t), t, { timeout: 5000 })
          .then(() => true, () => false);
        ok(est, `${chto} (под фигурой: «${est ? t : await info()}»)`);
      };

      await instr('Точка').click();
      ok((await instr('Точка').getAttribute('aria-pressed')) === 'true', '«Точка» включается');
      const yaw0 = (await props()).yaw;
      const A = await gde('A');
      const B = await gde('B');
      await page.mouse.click(A.x + (B.x - A.x) / 3, A.y + (B.y - A.y) / 3);
      let p = await props();
      ok(p.yaw === yaw0, 'нажатие с инструментом не вращает фигуру');
      ok(p.tochki.length === 1 && p.tochki[0].gde.t === 'rebro' && p.tochki[0].imya === 'K', `на ребре появилась точка K (${JSON.stringify(p.tochki[0]?.gde)})`);
      ok(/K — на ребре (AB, AK : KB = 1 : 2|BA, BK : KA = 2 : 1)/.test(await page.locator('.lab-solid3d__opisanie').innerText()), 'доля притянулась к трети, описание словами');
      ok((await info()).includes('K(−0,17; −0,5; 0)'), 'с осями — координаты выбранной точки');
      ok((await page.locator('.lab-solid3d__labels .is-tochka').count()) === 1, 'точка подписана');

      // Переименовать: буква по-русски тоже принимается
      await page.locator('.lab-solid3d__imya').fill('р');
      await page.locator('.lab-solid3d__imya').press('Enter');
      ok((await props()).tochki[0].imya === 'P', 'переименование: «р» → P');
      await page.locator('.lab-solid3d__imya').fill('A');
      await page.locator('.lab-solid3d__imya').press('Enter');
      ok((await props()).tochki[0].imya === 'P', 'занятое имя (A) не принимается');
      ok((await page.locator('.lab-solid3d__opisanie').innerText()).includes('занято'), 'и сказано почему');

      // Середина отрезка CP
      await instr('Середина').click();
      const C = await gde('C');
      await page.mouse.click(C.x, C.y);
      const P = await gde('P');
      await page.mouse.click(P.x, P.y);
      p = await props();
      ok(p.tochki.length === 2 && p.tochki[1].gde.t === 'seredina' && p.tochki[1].imya === 'K', 'середина CP — новая точка K');

      // Перетаскивание P по ребру: середина едет следом
      await instr('Середина').click();
      const K0 = await gde('K');
      const P0 = await gde('P');
      await page.mouse.move(P0.x, P0.y);
      await page.mouse.down();
      for (let k = 1; k <= 8; k++) await page.mouse.move(P0.x + ((B.x - P0.x) * k) / 10, P0.y + ((B.y - P0.y) * k) / 10);
      await page.mouse.up();
      p = await props();
      ok(p.tochki[0].gde.t === 'rebro' && p.tochki[0].gde.k !== 1 / 3 && p.tochki[0].gde.k !== 2 / 3, `P переехала по ребру (k = ${p.tochki[0].gde.k})`);
      ok(p.yaw === yaw0, 'перетаскивание точки не вращает фигуру');
      const K1 = await gde('K');
      ok(Math.hypot(K1.x - K0.x, K1.y - K0.y) > 3, 'середина пересчиталась за точкой');

      // Измерение по точкам
      await page.evaluate((id) => window.__lab.updateProps(id, { measure: 'PC' }), id);
      await zhdatInfo('PC = ', '«Измерить» понимает точки: PC');

      // Точка на грани: середина окна — грань куба
      await instr('Точка').click();
      await page.mouse.click(okno.x + okno.width / 2, okno.y + okno.height / 2);
      p = await props();
      ok(p.tochki.length === 3 && p.tochki[2].gde.t === 'gran', `в середине окна — точка на грани (${p.tochki[2]?.gde.t})`);
      await page.keyboard.press('Escape');
      ok((await instr('Точка').getAttribute('aria-pressed')) !== 'true', 'Esc выключает инструмент');

      // Удаление P: зависящая середина уходит вместе с ней, фигура остаётся
      const P1 = await gde('P');
      await page.mouse.click(P1.x, P1.y);
      ok((await page.locator('.lab-solid3d__imya').inputValue()) === 'P', 'нажатие на точку выбирает её');
      await page.keyboard.press('Delete');
      p = await props();
      ok(p.tochki.length === 1 && p.tochki[0].gde.t === 'gran', 'Delete убрал P и середину, зависящую от неё');
      ok(await page.evaluate((id) => !!window.__lab.itemById(id), id), 'а сама фигура на месте');

      // Начало координат в A: вершина A — в нуле, середина A₁B₁ — (0,5; 0; 1)
      // Вершины куба: 0–3 — ABCD, 4–7 — A₁B₁C₁D₁ (math/polyhedra.ts)
      await page.evaluate((id) => window.__lab.updateProps(id, { nachaloA: true, measure: '', tochki: [{ id: 't', imya: 'K', gde: { t: 'rebro', a: 4, b: 5, k: 0.5 } }] }), id);
      await page.waitForSelector('.lab-solid3d__labels [data-imya="K"]');
      const K2 = await gde('K');
      await page.mouse.click(K2.x, K2.y);
      await zhdatInfo('K(0,5; 0; 1)', '«Начало в A»: середина A₁B₁ — K(0,5; 0; 1)');

      // Пустое пространство: точка в сетке или на оси
      const pid = await page.evaluate(() => {
        window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id));
        return window.__lab.addItem({ type: 'solid', x: 450, y: 650, props: { kind: 'prostranstvo', osi: true, setka: true } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d .is-os-z');
      await instr('Точка').click();
      const o2 = await page.locator('.lab-solid3d').first().boundingBox();
      await page.mouse.click(o2.x + o2.width * 0.62, o2.y + o2.height * 0.7);
      const t2 = await page.evaluate((id) => window.__lab.itemById(id).props.tochki, pid);
      ok(t2.length === 1 && ['svob', 'os'].includes(t2[0].gde.t), `в пространстве точка ставится в сетку (${t2[0]?.gde.t})`);
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('3D: прямые — отрезок, прямая, перпендикуляр, параллель, удаление', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        // Окно побольше: кнопки построений и вида не закрывают вершины
        return window.__lab.addItem({ type: 'solid', x: 500, y: 700, props: { kind: 'cube', w: 620, hgt: 520 } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d__labels [data-imya="B"]');
      const props = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      const okno = await page.locator('.lab-solid3d').first().boundingBox();
      // Нажатия по чертежу — в сам canvas, а не в кнопки поверх него
      for (const v of ['A', 'B', 'C', 'D', 'C₁', 'D₁']) {
        const q = await page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return document.elementFromPoint(b.x + Number(s.dataset.x), b.y + Number(s.dataset.y))?.tagName;
          },
          [v, okno],
        );
        ok(q === 'CANVAS', `вершина ${v} не под кнопками (${q})`);
      }
      const gde = (imya) =>
        page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
          },
          [imya, okno],
        );
      const instr = (t) => page.locator(`.lab-solid3d__instr button[title^="${t}"]`);
      const opisanie = () => page.locator('.lab-solid3d__tochka .lab-solid3d__opisanie').first().innerText();
      // Вершины куба: 0–3 — ABCD, 4–7 — A₁B₁C₁D₁ (math/polyhedra.ts)
      const yaw0 = (await props()).yaw;

      // Отрезок AC₁ по двум вершинам
      await instr('Отрезок').click();
      ok((await instr('Отрезок').getAttribute('aria-pressed')) === 'true', '«Отрезок» включается');
      const A = await gde('A');
      const C1 = await gde('C₁');
      await page.mouse.click(A.x, A.y);
      await page.mouse.click(C1.x, C1.y);
      let p = await props();
      ok(p.yaw === yaw0, 'нажатия с инструментом не вращают фигуру');
      ok(p.linii.length === 1 && p.linii[0].vid === 'otrezok' && p.linii[0].a.v === 0 && p.linii[0].b.v === 6, `отрезок AC₁ (${JSON.stringify(p.linii)})`);
      ok((await opisanie()) === 'Отрезок AC₁, AC₁ = 1,73', `карточка отрезка с длиной («${await opisanie()}»)`);

      // Тот же отрезок в обратном порядке — не дубль
      await page.mouse.click(C1.x, C1.y);
      await page.mouse.click(A.x, A.y);
      ok((await props()).linii.length === 1, 'C₁A — тот же отрезок, второй не появился');

      // Вид в карточке: отрезок → прямая
      await page.locator('.lab-solid3d__vidy button', { hasText: 'Прямая' }).click();
      ok((await props()).linii[0].vid === 'pryamaya', 'отрезок стал прямой');

      // Перпендикуляр из B к прямой AC₁: середина AC₁ на экране — сама прямая
      await instr('Перпендикуляр').click();
      const B = await gde('B');
      await page.mouse.click(B.x, B.y);
      await page.mouse.click((A.x + C1.x) / 2, (A.y + C1.y) / 2);
      p = await props();
      if (process.env.LAB_DEBUG_PRYAMYE) {
        console.log(JSON.stringify(p.linii), JSON.stringify(p.tochki), await page.locator('.lab-solid__info').first().innerText(), JSON.stringify({ A, B, C1 }));
        await page.screenshot({ path: process.env.LAB_DEBUG_PRYAMYE });
      }
      ok(p.linii.length === 2 && p.linii[1].vid === 'perp' && p.linii[1].a.v === 1 && p.linii[1].k.l === p.linii[0].id, `перпендикуляр из B к AC₁ (${JSON.stringify(p.linii[1])})`);
      ok((await opisanie()) === 'a — перпендикуляр из B к AC₁, расстояние 0,82', `расстояние от B до AC₁ («${await opisanie()}»)`);
      ok((await page.locator('.lab-solid3d__labels .is-liniya').count()) === 1, 'у перпендикуляра — буква a');

      // Параллель: сначала ребро AB, потом точка D₁
      await instr('Параллельная').click();
      await page.mouse.click(A.x + (B.x - A.x) * 0.4, A.y + (B.y - A.y) * 0.4);
      const D1 = await gde('D₁');
      await page.mouse.click(D1.x, D1.y);
      p = await props();
      ok(p.linii.length === 3 && p.linii[2].vid === 'parallel' && p.linii[2].a.v === 7 && p.linii[2].k.r?.join() === '0,1', `параллель AB через D₁ (${JSON.stringify(p.linii[2])})`);
      ok(p.tochki.length === 0, 'нажатие на ребро при параллели выбирает ребро, а не ставит точку');
      ok((await opisanie()) === 'b — через D₁ параллельно AB', `описание параллели («${await opisanie()}»)`);

      // Отрезок к новой точке: нажатие на ребро ставит точку K
      await instr('Отрезок').click();
      const C = await gde('C');
      const D = await gde('D');
      await page.mouse.click(C.x + (D.x - C.x) / 2, C.y + (D.y - C.y) / 2);
      await page.mouse.click(B.x, B.y);
      p = await props();
      ok(p.tochki.length === 1 && p.tochki[0].imya === 'K' && p.linii.length === 4, 'отрезок KB: на ребре появилась точка K');

      // Выбор прямой и Delete: уходит AC₁ и перпендикуляр к ней
      await page.keyboard.press('Escape');
      await page.mouse.click(A.x + (C1.x - A.x) * 0.3, A.y + (C1.y - A.y) * 0.3);
      ok((await page.locator('.lab-solid3d__vidy button[aria-pressed="true"]').innerText().catch(() => '')) === 'Прямая', 'нажатие на прямую выбирает её');
      await page.keyboard.press('Delete');
      p = await props();
      ok(p.linii.length === 2 && p.linii.every((l) => l.vid !== 'perp' && l.vid !== 'pryamaya'), `Delete убрал AC₁ и перпендикуляр к ней (${p.linii.map((l) => l.vid)})`);
      ok(await page.evaluate((id) => !!window.__lab.itemById(id), id), 'а сама фигура на месте');

      // Удаление точки K уносит отрезок KB
      const K = await gde('K');
      await page.mouse.click(K.x, K.y);
      await page.keyboard.press('Delete');
      p = await props();
      ok(p.tochki.length === 0 && p.linii.length === 1 && p.linii[0].vid === 'parallel', 'Delete у точки K убрал и отрезок KB');
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('3D: плоскости — три точки, ребро и точка, параллельная, перпендикулярная, сечение', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      // Вершины куба: 0–3 — ABCD, 4–7 — A₁B₁C₁D₁ (math/polyhedra.ts); K, L, M — середины AB, CC₁, A₁D₁
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        const tochki = [
          { id: 'k', imya: 'K', gde: { t: 'rebro', a: 0, b: 1, k: 0.5 } },
          { id: 'l', imya: 'L', gde: { t: 'rebro', a: 2, b: 6, k: 0.5 } },
          { id: 'm', imya: 'M', gde: { t: 'rebro', a: 4, b: 7, k: 0.5 } },
        ];
        return window.__lab.addItem({ type: 'solid', x: 500, y: 700, props: { kind: 'cube', w: 620, hgt: 520, tochki } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d__labels [data-imya="M"]');
      const props = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      const okno = await page.locator('.lab-solid3d').first().boundingBox();
      const gde = (imya) =>
        page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
          },
          [imya, okno],
        );
      const instr = (t) => page.locator(`.lab-solid3d__instr button[title^="${t}"]`);
      const info = () => page.locator('.lab-solid__info').first().innerText();
      const opisanie = () => page.locator('.lab-solid3d__tochka .lab-solid3d__opisanie').first().innerText();
      ok((await page.locator('.lab-solid3d__instr button').count()) === 12, 'двенадцать инструментов значками');
      const ryad = await page.locator('.lab-solid3d__instr button').evaluateAll((b) => new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size);
      ok(ryad === 1, `инструменты — в одну строку (рядов: ${ryad})`);

      // Через три точки: сечение — правильный шестиугольник
      await instr('Плоскость: через').click();
      for (const t of ['K', 'L', 'M']) {
        const q = await gde(t);
        await page.mouse.click(q.x, q.y);
      }
      let p = await props();
      ok(p.ploskosti.length === 1 && p.ploskosti[0].vid === 'tri' && p.ploskosti[0].imya === 'α', `плоскость α через K, L, M (${JSON.stringify(p.ploskosti)})`);
      ok((await opisanie()) === 'α = (KLM)', `карточка плоскости («${await opisanie()}»)`);
      ok(/Сечение α: [^,]*шестиугольник, S = 1,299/.test(await info()), `под фигурой — сечение α («${await info()}»)`);
      ok((await page.locator('.lab-solid3d__labels .is-ploskost').count()) === 1, 'у плоскости — буква α');

      // Через ребро AB и вершину C₁ — диагональное сечение ABC₁D₁
      const A = await gde('A');
      const B = await gde('B');
      const C1 = await gde('C₁');
      await page.mouse.click(A.x + (B.x - A.x) * 0.25, A.y + (B.y - A.y) * 0.25);
      await page.mouse.click(C1.x, C1.y);
      p = await props();
      ok(p.ploskosti.length === 2 && p.ploskosti[1].vid === 'pryamaya' && p.ploskosti[1].k.r?.join() === '0,1', `β через AB и C₁ (${JSON.stringify(p.ploskosti[1])})`);
      ok((await opisanie()) === 'β — через AB и C₁', 'описание β');
      ok(/Сечение β: прямоугольник, S = 1,414/.test(await info()), `сечение β — прямоугольник ABC₁D₁ («${await info()}»)`);

      // Точка на самой прямой — подсказка, плоскости нет
      await page.mouse.click(A.x, A.y);
      await page.mouse.click(A.x + (B.x - A.x) * 0.25, A.y + (B.y - A.y) * 0.25);
      ok((await props()).ploskosti.length === 2, 'A и ребро AB плоскость не задают');
      ok((await info()).includes('Точка лежит на прямой'), 'и сказано почему');

      // Перпендикулярная ребру CC₁ через A — плоскость основания
      await instr('Плоскость через точку перпендикулярно').click();
      await page.mouse.click(A.x, A.y);
      const C = await gde('C');
      await page.mouse.click(C.x + (C1.x - C.x) * 0.3, C.y + (C1.y - C.y) * 0.3);
      p = await props();
      ok(p.ploskosti.length === 3 && p.ploskosti[2].vid === 'perp' && p.ploskosti[2].a.v === 0, `γ через A перпендикулярно CC₁ (${JSON.stringify(p.ploskosti[2])})`);
      ok(/Сечение γ: квадрат, S = 1(\D|$)/.test(await info()), `сечение γ — основание, квадрат («${await info()}»)`);

      // Параллельная грани через L: середина окна — передняя грань
      await instr('Плоскость через точку параллельно').click();
      const L = await gde('L');
      await page.mouse.click(L.x, L.y);
      await page.mouse.click(okno.x + okno.width / 2, okno.y + okno.height / 2);
      p = await props();
      ok(p.ploskosti.length === 4 && p.ploskosti[3].vid === 'parallel' && typeof p.ploskosti[3].k.gran === 'number', `δ через L параллельно грани (${JSON.stringify(p.ploskosti[3])})`);

      // Delete у точки K уносит α, остальные остаются
      await page.keyboard.press('Escape');
      const K = await gde('K');
      await page.mouse.click(K.x, K.y);
      ok((await page.locator('.lab-solid3d__imya').inputValue()) === 'K', 'нажатие на K выбирает точку');
      await page.keyboard.press('Delete');
      p = await props();
      ok(p.ploskosti.length === 3 && p.ploskosti.every((q) => q.vid !== 'tri'), `Delete у K убрал и плоскость α (${p.ploskosti.map((q) => q.imya)})`);
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('3D: пересечения — прямая и плоскость, плоскость и грань, скрещивающиеся рёбра, удаление', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      // Вершины куба: 0–3 — ABCD, 4–7 — A₁B₁C₁D₁ (math/polyhedra.ts); α — сечение через середины AB, CC₁, A₁D₁
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        const tochki = [
          { id: 'k', imya: 'K', gde: { t: 'rebro', a: 0, b: 1, k: 0.5 } },
          { id: 'l', imya: 'L', gde: { t: 'rebro', a: 2, b: 6, k: 0.5 } },
          { id: 'm', imya: 'M', gde: { t: 'rebro', a: 4, b: 7, k: 0.5 } },
        ];
        const linii = [{ id: 'ac1', vid: 'pryamaya', a: { v: 0 }, b: { v: 6 } }];
        const ploskosti = [{ id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' }];
        return window.__lab.addItem({ type: 'solid', x: 500, y: 700, props: { kind: 'cube', w: 620, hgt: 520, tochki, linii, ploskosti } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d__labels [data-imya="M"]');
      const props = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      const okno = await page.locator('.lab-solid3d').first().boundingBox();
      const gde = (imya) =>
        page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
          },
          [imya, okno],
        );
      const instr = (t) => page.locator(`.lab-solid3d__instr button[title^="${t}"]`);
      const info = () => page.locator('.lab-solid__info').first().innerText();
      const opisanie = () => page.locator('.lab-solid3d__tochka .lab-solid3d__opisanie').first().innerText();
      ok((await page.locator('.lab-solid3d__instr button').count()) === 12, 'двенадцать инструментов значками');
      const ryad = await page.locator('.lab-solid3d__instr button').evaluateAll((b) => new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size);
      ok(ryad === 1, `инструменты — в одну строку (рядов: ${ryad})`);

      const A = await gde('A');
      const B = await gde('B');
      const C = await gde('C');
      const C1 = await gde('C₁');
      const K = await gde('K');
      const M = await gde('M');
      // Сечение α под пальцем: середина KM — хорда шестиугольника
      const naAlfa = { x: (K.x + M.x) / 2, y: (K.y + M.y) / 2 };

      // Прямая AC₁ и плоскость α — точка N в центре куба
      await instr('Пересечение').click();
      await page.mouse.click(A.x + (C1.x - A.x) * 0.2, A.y + (C1.y - A.y) * 0.2);
      await page.mouse.click(naAlfa.x, naAlfa.y);
      let p = await props();
      const N = p.tochki[3];
      ok(p.tochki.length === 4 && N?.gde.t === 'peresech' && N.gde.a.l === 'ac1' && N.gde.b.pl === 'al', `точка пересечения AC₁ и α (${JSON.stringify(p.tochki.slice(3))})`);
      ok((await opisanie()) === 'N — пересечение AC₁ и α', `карточка точки («${await opisanie()}»)`);
      const n = await gde('N');
      const centr = { x: (A.x + C1.x) / 2, y: (A.y + C1.y) / 2 };
      ok(n && Math.hypot(n.x - centr.x, n.y - centr.y) < 25, `N — в центре куба на экране (${JSON.stringify(n)} ≈ ${JSON.stringify(centr)})`);

      // Те же два объекта ещё раз — не дубль, выбирается N
      await page.mouse.click(naAlfa.x, naAlfa.y);
      await page.mouse.click(A.x + (C1.x - A.x) * 0.2, A.y + (C1.y - A.y) * 0.2);
      ok((await props()).tochki.length === 4, 'α и AC₁ — та же точка N, второй нет');

      // α и грань: второе нажатие в то же место берёт грань за выделенной α
      await page.mouse.click(naAlfa.x, naAlfa.y);
      await page.mouse.click(naAlfa.x, naAlfa.y);
      p = await props();
      const a = p.linii[1];
      ok(p.linii.length === 2 && a?.vid === 'peresech' && a.p1.pl === 'al' && typeof a.p2.gran === 'number', `прямая пересечения α и грани (${JSON.stringify(a)})`);
      ok(/^a — пересечение α и \(\S+\)$/.test(await opisanie()), `описание следа («${await opisanie()}»)`);

      // Скрещивающиеся рёбра AB и CC₁ — точки нет, сказано почему
      await page.mouse.click(A.x + (B.x - A.x) * 0.3, A.y + (B.y - A.y) * 0.3);
      await page.mouse.click(C.x + (C1.x - C.x) * 0.25, C.y + (C1.y - C.y) * 0.25);
      ok((await props()).tochki.length === 4, 'AB и CC₁ точку не дают');
      ok((await info()).includes('скрещиваются'), `и сказано почему («${await info()}»)`);

      // Delete у α уносит N и след a, AC₁ остаётся
      await page.keyboard.press('Escape');
      await page.mouse.click(naAlfa.x, naAlfa.y);
      await page.keyboard.press('Delete');
      p = await props();
      ok(p.ploskosti.length === 0 && p.tochki.length === 3 && p.linii.length === 1 && p.linii[0].id === 'ac1', `Delete у α убрал N и след (${p.tochki.map((t) => t.imya)}; ${p.linii.map((l) => l.id)})`);
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('3D: измерения — расстояние, угол с плоскостью, скрещивающиеся рёбра, выбор, удаление', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      // Вершины куба: 0–3 — ABCD, 4–7 — A₁B₁C₁D₁ (math/polyhedra.ts); α — сечение через середины AB, CC₁, A₁D₁
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        const tochki = [
          { id: 'k', imya: 'K', gde: { t: 'rebro', a: 0, b: 1, k: 0.5 } },
          { id: 'l', imya: 'L', gde: { t: 'rebro', a: 2, b: 6, k: 0.5 } },
          { id: 'm', imya: 'M', gde: { t: 'rebro', a: 4, b: 7, k: 0.5 } },
        ];
        const linii = [{ id: 'ac1', vid: 'pryamaya', a: { v: 0 }, b: { v: 6 } }];
        const ploskosti = [{ id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' }];
        return window.__lab.addItem({ type: 'solid', x: 500, y: 700, props: { kind: 'cube', w: 620, hgt: 520, tochki, linii, ploskosti } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d__labels [data-imya="M"]');
      const props = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      const okno = await page.locator('.lab-solid3d').first().boundingBox();
      const gde = (imya) =>
        page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
          },
          [imya, okno],
        );
      const instr = (t) => page.locator(`.lab-solid3d__instr button[title^="${t}"]`);
      const info = () => page.locator('.lab-solid__info').first().innerText();
      const opisanie = () => page.locator('.lab-solid3d__tochka .lab-solid3d__opisanie').first().innerText();
      ok((await page.locator('.lab-solid3d__instr button').count()) === 12, 'двенадцать инструментов значками');
      const ryad = await page.locator('.lab-solid3d__instr button').evaluateAll((b) => new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size);
      ok(ryad === 1, `инструменты — в одну строку (рядов: ${ryad})`);

      const A = await gde('A');
      const B = await gde('B');
      const C = await gde('C');
      const C1 = await gde('C₁');
      const K = await gde('K');
      const M = await gde('M');
      const naAC1 = { x: A.x + (C1.x - A.x) * 0.2, y: A.y + (C1.y - A.y) * 0.2 };
      const naAlfa = { x: (K.x + M.x) / 2, y: (K.y + M.y) / 2 };

      // От вершины B до прямой AC₁ — перпендикуляр и число на чертеже
      await instr('Измерить').click();
      await page.mouse.click(B.x, B.y);
      await page.mouse.click(naAC1.x, naAC1.y);
      let p = await props();
      ok(p.izmereniya?.length === 1 && p.izmereniya[0].a.v === 1 && p.izmereniya[0].b.l === 'ac1', `измерение B и AC₁ (${JSON.stringify(p.izmereniya)})`);
      ok((await opisanie()) === 'ρ(B, AC₁) = 0,82', `карточка измерения («${await opisanie()}»)`);
      ok((await page.locator('.lab-solid3d__labels .is-izm').first().innerText()) === '0,82', 'на чертеже — число 0,82');

      // Угол прямой AC₁ с плоскостью α
      await page.mouse.click(naAC1.x, naAC1.y);
      await page.mouse.click(naAlfa.x, naAlfa.y);
      ok((await opisanie()) === '∠(AC₁, α) = 19,47°', `угол прямой с плоскостью («${await opisanie()}»)`);

      // Скрещивающиеся рёбра AB и CC₁: угол и расстояние
      await page.mouse.click(A.x + (B.x - A.x) * 0.3, A.y + (B.y - A.y) * 0.3);
      await page.mouse.click(C.x + (C1.x - C.x) * 0.25, C.y + (C1.y - C.y) * 0.25);
      ok((await opisanie()) === '∠(AB, CC₁) = 90°, ρ = 1', `скрещивающиеся рёбра («${await opisanie()}»)`);
      ok((await props()).izmereniya.length === 3, 'три измерения');

      // То же в обратном порядке — не дубль; точка на прямой — сказано почему
      await page.mouse.click(naAC1.x, naAC1.y);
      await page.mouse.click(B.x, B.y);
      ok((await props()).izmereniya.length === 3, 'AC₁ и B — то же измерение');
      await page.mouse.click(A.x, A.y);
      await page.mouse.click(A.x + (B.x - A.x) * 0.3, A.y + (B.y - A.y) * 0.3);
      ok((await props()).izmereniya.length === 3 && (await info()).includes('Точка лежит на прямой'), `A и AB — расстояния нет («${await info()}»)`);

      // Без инструмента нажатие на число выбирает измерение, Delete убирает
      await page.keyboard.press('Escape');
      const chislo = await page.evaluate((b) => {
        const s = [...document.querySelectorAll('.lab-solid3d__labels .is-izm')].find((x) => x.textContent === '0,82');
        return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
      }, okno);
      await page.mouse.click(chislo.x, chislo.y);
      ok((await opisanie()) === 'ρ(B, AC₁) = 0,82', 'нажатие на число выбирает измерение');
      await page.keyboard.press('Delete');
      p = await props();
      ok(p.izmereniya.length === 2 && p.linii.length === 1, `Delete убрал только измерение (${p.izmereniya.length})`);

      // Убрали плоскость α — ушло и измерение угла с ней
      await page.mouse.click(naAlfa.x, naAlfa.y);
      await page.keyboard.press('Delete');
      p = await props();
      ok(p.ploskosti.length === 0 && p.izmereniya.length === 1, `с α ушло измерение угла (${JSON.stringify(p.izmereniya)})`);
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('3D: сечение по шагам — методом следов, листание, плоскость в конце, выход', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      // Вершины куба: 0–3 — ABCD, 4–7 — A₁B₁C₁D₁; K — треть AB, L — середина BB₁, M — три четверти DD₁
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        const tochki = [
          { id: 'k', imya: 'K', gde: { t: 'rebro', a: 0, b: 1, k: 1 / 3 } },
          { id: 'l', imya: 'L', gde: { t: 'rebro', a: 1, b: 5, k: 0.5 } },
          { id: 'm', imya: 'M', gde: { t: 'rebro', a: 3, b: 7, k: 0.75 } },
        ];
        const ploskosti = [{ id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' }];
        return window.__lab.addItem({ type: 'solid', x: 500, y: 700, props: { kind: 'cube', w: 620, hgt: 520, tochki, ploskosti } }, { select: true });
      });
      await page.waitForSelector('.lab-solid3d__labels [data-imya="M"]');
      const props = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      const okno = await page.locator('.lab-solid3d').first().boundingBox();
      const gde = (imya) =>
        page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
          },
          [imya, okno],
        );
      const info = () => page.locator('.lab-solid__info').first().innerText();
      const knopka = (t) => page.locator('.lab-solid3d__stroyka button', { hasText: t });
      const bukvaAlfa = () => page.locator('.lab-solid3d__labels .is-ploskost').count();

      // Выбрали α (нажатие на сечение) — в карточке «Сечение по шагам»
      const K = await gde('K');
      const M = await gde('M');
      await page.mouse.click((K.x + M.x) / 2, (K.y + M.y) / 2);
      await knopka('Сечение по шагам').click();
      let p = await props();
      ok(p.poShagam?.pl === 'al' && p.poShagam.i === 0, `открыт шаг 1 (${JSON.stringify(p.poShagam)})`);
      ok((await info()).includes('Шаг 1. Дано: K, L, M — точки плоскости α'), `шаг 1 под фигурой («${await info()}»)`);
      ok((await bukvaAlfa()) === 0, 'плоскость α спрятана, пока строим');
      ok((await page.locator('.lab-solid3d__shag').innerText()).startsWith('1 из '), 'счётчик шагов');

      await knopka('Далее').click();
      ok((await info()).includes('Шаг 2. K и L — в одной грани (ABB₁A₁): соединяем, KL — сторона сечения'), `шаг 2 («${await info()}»)`);
      ok((await props()).poShagam.i === 1, 'номер шага — в props (общий для доски)');
      await knopka('Назад').click();
      ok((await props()).poShagam.i === 0, '«Назад» листает обратно');

      // Листаем до следа и до конца
      let sled = false;
      for (let i = 0; i < 12; i++) {
        await knopka('Далее').click();
        if ((await info()).includes('— след')) sled = sled || (await page.locator('.lab-solid3d__labels .is-sled').count()) > 0;
      }
      ok(sled, 'след на продолжении ребра — серой буквой');
      ok(/Сечение \S+: шестиугольник, S = 1,267/.test(await info()), `последний шаг — сечение целиком («${await info()}»)`);
      ok((await bukvaAlfa()) === 1, 'в конце плоскость α снова на чертеже');

      await knopka('Готово').click();
      p = await props();
      ok(p.poShagam === null && (await page.locator('.lab-solid3d__shagi').count()) === 0, '«Готово» — выход из показа по шагам');
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('3D: протокол построения — шаги словами, показ до шага, скрыть, SVG и печать', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 1400 });
    try {
      const id = await page.evaluate(() => {
        window.__lab.setViewport({ x: 100, y: 100, zoom: 1 });
        const tochki = [
          { id: 'k', imya: 'K', gde: { t: 'rebro', a: 0, b: 1, k: 1 / 3 } },
          { id: 'l', imya: 'L', gde: { t: 'rebro', a: 1, b: 5, k: 0.5 } },
          { id: 'm', imya: 'M', gde: { t: 'rebro', a: 3, b: 7, k: 0.75 } },
        ];
        const ploskosti = [{ id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' }];
        return window.__lab.addItem(
          { type: 'solid', x: 500, y: 700, props: { kind: 'cube', w: 620, hgt: 520, tochki, ploskosti, poryadok: ['k', 'l', 'm', 'al'] } },
          { select: true },
        );
      });
      await page.waitForSelector('.lab-solid3d__labels [data-imya="M"]');
      const props = () => page.evaluate((id) => window.__lab.itemById(id).props, id);
      const info = () => page.locator('.lab-solid__info').first().innerText();
      const est = (imya) => page.locator(`.lab-solid3d__labels [data-imya="${imya}"]`).count();
      const knopka = (t) => page.locator('.lab-solid3d__protokol button', { hasText: t });
      const zapisi = page.locator('.lab-solid3d__zapis');

      // «Протокол» — переключатель в панели фигуры
      await page.locator('.lab-ctx button[aria-pressed]', { hasText: 'Протокол' }).click();
      ok((await props()).protokol === true, 'протокол открыт');
      ok((await zapisi.count()) === 4, `в протоколе четыре шага (${await zapisi.count()})`);
      const teksty = await page.locator('.lab-solid3d__zapis-text').allInnerTexts();
      ok(
        teksty[0] === '1. K — на ребре AB, AK : KB = 1 : 2' && teksty[1] === '2. L — середина ребра BB₁' && teksty[3] === '4. α = (KLM)',
        `шаги словами (${JSON.stringify(teksty)})`,
      );

      // Нажали на шаг 2 — на чертеже построение до него, у всех на доске
      await page.locator('.lab-solid3d__zapis-text').nth(1).click();
      ok((await props()).protokolShag === 1, 'шаг — в props');
      ok((await info()).includes('Шаг 2 из 4: L — середина ребра BB₁'), `шаг под фигурой («${await info()}»)`);
      ok(!(await info()).includes('Сечение α'), 'строки сечения ещё нет — α не построена');
      ok((await est('L')) === 1 && (await est('M')) === 0 && (await page.locator('.lab-solid3d__labels .is-ploskost').count()) === 0, 'M и α ещё не построены');
      await knopka('›').click();
      await knopka('›').click();
      ok((await props()).protokolShag === 3 && (await page.locator('.lab-solid3d__labels .is-ploskost').count()) === 1, '«›» — дальше, до α');
      await knopka('Всё').click();
      ok((await props()).protokolShag === null, '«Всё» — построение целиком');

      // Глаз — скрыть точку с чертежа (плоскость через неё остаётся)
      await page.locator('.lab-solid3d__zapis').first().locator('button[aria-pressed]').click();
      ok((await props()).skryto.includes('k') && (await est('K')) === 0, 'K скрыта');
      ok((await page.locator('.lab-solid3d__labels .is-ploskost').count()) === 1, 'α на месте');
      await page.locator('.lab-solid3d__zapis').first().locator('button[aria-pressed]').click();
      ok((await est('K')) === 1, 'K снова видна');

      // Построили новое, пока показан шаг, — показ закрывается, новое — последним шагом
      await page.locator('.lab-solid3d__zapis-text').nth(3).click();
      ok((await props()).protokolShag === 3, 'показан шаг 4');
      await page.locator('.lab-solid3d__instr button[title^="Середина"]').click();
      const okno = await page.locator('.lab-solid3d').first().boundingBox();
      const gde = (imya) =>
        page.evaluate(
          ([imya, b]) => {
            const s = document.querySelector(`.lab-solid3d__labels [data-imya="${imya}"]`);
            return s ? { x: b.x + Number(s.dataset.x), y: b.y + Number(s.dataset.y) } : null;
          },
          [imya, okno],
        );
      const K = await gde('K');
      const L = await gde('L');
      await page.mouse.click(K.x, K.y);
      await page.mouse.click(L.x, L.y);
      let p = await props();
      ok(p.tochki.length === 4 && p.poryadok.at(-1) === p.tochki[3].id, `новая точка — в конце порядка (${JSON.stringify(p.poryadok)})`);
      ok(p.protokolShag === null, 'показ по шагам закрылся');
      ok(/^5\. \S+ — середина KL$/.test(await page.locator('.lab-solid3d__zapis-text').nth(4).innerText()), 'шаг 5 — середина KL');
      await page.locator('.lab-solid3d__instr button[title^="Середина"]').click();

      // SVG: файл с чертежом, невидимое — пунктиром
      // Имя файла — из ссылки: безголовый Chromium кириллицу в имени заменяет на «download»
      await page.evaluate(() => {
        const click = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () {
          window.__imyaFayla = this.download;
          return click.call(this);
        };
      });
      const [zagruzka] = await Promise.all([page.waitForEvent('download'), knopka('SVG').click()]);
      const imyaFayla = await page.evaluate(() => window.__imyaFayla);
      ok(imyaFayla === 'Куб.svg', `имя файла (${imyaFayla})`);
      const fs = await import('node:fs/promises');
      const svg = await fs.readFile(await zagruzka.path(), 'utf8');
      ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && svg.includes('stroke-dasharray') && svg.includes('>K</text>') && svg.includes('>α</text>'), 'SVG: рёбра, пунктир, точки и плоскость');

      // Печать — страница с чертежом и протоколом
      await knopka('Печать').click();
      const doc = await page.locator('iframe[data-pechat-tela]').getAttribute('srcdoc');
      ok(doc?.includes('<svg') && doc.includes('<li>α = (KLM)</li>') && doc.includes('<h1>Куб</h1>'), 'на печать — чертёж и шаги');

      // «Убрать шаг» — последний шаг уходит
      await knopka('Убрать шаг').click();
      p = await props();
      ok(p.tochki.length === 3 && p.poryadok.length === 4 && (await zapisi.count()) === 4, '«Убрать шаг» убрал середину KL');
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('панель действий не закрывает выделенную 3D-фигуру — на компьютере и телефоне', async () => {
    await fresh();
    const razmerDo = page.viewportSize();
    const peresechenie = () =>
      page.evaluate(() => {
        const a = document.querySelector('.lab-ctx').getBoundingClientRect();
        const b = document.querySelector('.lab-solid').getBoundingClientRect();
        const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return { ploshad: Math.round(w * h), ctx: [a.left, a.top, a.width, a.height].map(Math.round) };
      });
    try {
      // Тело в середине: над и под ним панели места нет — она встаёт сбоку
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.evaluate(() => {
        window.__lab.setViewport({ x: 400, y: 300, zoom: 1 });
        window.__lab.addItem({ type: 'solid', x: 0, y: 0, props: { kind: 'cube' } }, { select: true });
      });
      await page.waitForSelector('.lab-ctx');
      await page.waitForTimeout(300);
      let r = await peresechenie();
      ok(r.ploshad === 0, `компьютер: панель не на фигуре (${JSON.stringify(r)})`);
      ok((await page.locator('.lab-ctx.is-sboku').count()) === 1, 'панель — сбоку');
      ok(await page.locator('.lab-ctx button', { hasText: 'Сечение' }).isVisible(), 'настройки тела на виду');

      // Телефон: действия одной строкой, настройки — по кнопке
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => window.__lab.setViewport({ x: 160, y: 260, zoom: 1 }));
      await page.waitForTimeout(400);
      r = await peresechenie();
      ok(r.ctx[3] <= 80, `телефон: полоса низкая (${JSON.stringify(r)})`);
      ok(r.ploshad === 0, `телефон: полоса не на фигуре (${JSON.stringify(r)})`);
      const nastroyki = page.locator('.lab-ctx__nastroyki');
      ok((await page.locator('.lab-ctx__row--tool').count()) === 0 && (await nastroyki.getAttribute('aria-expanded')) === 'false', 'настройки свёрнуты');
      await nastroyki.click();
      ok(await page.locator('.lab-ctx button', { hasText: 'Сечение' }).isVisible(), '«Настройки» открывают настройки тела');
      await nastroyki.click();
      await page.evaluate(() => window.__lab.removeItems(window.__lab.getState().board.items.filter((i) => i.type === 'solid').map((i) => i.id)));
    } finally {
      await page.setViewportSize(razmerDo);
    }
  });

  await section('20 тел на доске — один WebGL на все (Safari держит не больше 16)', async () => {
    await fresh();
    await page.evaluate(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      window.__webgl = 0;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        const had = this.__gl;
        const r = orig.call(this, type, ...rest);
        if (r && /webgl/.test(type) && !had) {
          this.__gl = true;
          window.__webgl++;
        }
        return r;
      };
      const kinds = ['cube', 'prism', 'pyramid', 'cylinder', 'cone'];
      for (let i = 0; i < 20; i++) {
        window.__lab.addItem({ type: 'solid', x: (i % 5) * 320, y: Math.floor(i / 5) * 320, props: { kind: kinds[i % 5] } });
      }
    });
    const drawn = async () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.lab-solid3d canvas')].filter((c) => {
          const g = c.getContext('2d');
          if (!g || !c.width) return false;
          const d = g.getImageData(0, 0, c.width, c.height).data;
          for (let k = 3; k < d.length; k += 16) if (d[k] > 0) return true;
          return false;
        }).length,
      );
    let n = 0;
    for (let t = 0; t < 40 && n < 20; t++) {
      await page.waitForTimeout(250);
      n = await drawn();
    }
    ok(n === 20, `все 20 тел нарисованы (${n})`);
    const gl = await page.evaluate(() => window.__webgl);
    ok(gl <= 1, `WebGL создан не больше одного раза на все тела (${gl})`);
    // Потеря WebGL: картинки тел остаются, следующий поворот рисует заново
    await page.evaluate(() => {
      const c = [...document.querySelectorAll('canvas')].find((x) => x.__gl);
      c?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext() ??
        c?.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
    });
    await page.waitForTimeout(300);
    ok((await drawn()) === 20, 'WebGL отобран — картинки тел на месте, пустых прямоугольников нет');
    await page.evaluate(() => {
      const it = window.__lab.getState().board.items.find((i) => i.type === 'solid');
      window.__lab.updateProps(it.id, { yaw: it.props.yaw + 0.5 });
    });
    await page.waitForTimeout(500);
    ok((await drawn()) === 20, 'после потери WebGL тело поворачивается и рисуется снова');
    await page.evaluate(() => {
      window.__lab.select(window.__lab.getState().board.items.map((i) => i.id));
      window.__lab.removeItems(window.__lab.getState().selection);
    });
  });

  await section('Apple Pencil: касания пера отменены на доске, а в полях ввода — нет', async () => {
    await fresh();
    const r = await page.evaluate(() => {
      const el = document.querySelector('.lab-canvas');
      const fire = (target, type, touchType) => {
        const t = new Touch({ identifier: 7, target, clientX: 300, clientY: 300 });
        // touchType есть в Safari, в Chromium его нет — задаём сами, как пришло бы от Apple Pencil
        Object.defineProperty(t, 'touchType', { value: touchType });
        const ev = new TouchEvent(type, { cancelable: true, bubbles: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t] });
        target.dispatchEvent(ev);
        return ev.defaultPrevented;
      };
      const input = document.createElement('input');
      const btn = document.createElement('button');
      el.append(input, btn);
      const out = {
        start: fire(el, 'touchstart', 'stylus'),
        move: fire(el, 'touchmove', 'stylus'),
        end: fire(el, 'touchend', 'stylus'),
        finger: fire(el, 'touchstart', 'direct'),
        field: fire(input, 'touchstart', 'stylus'),
        button: fire(btn, 'touchstart', 'stylus'),
      };
      input.remove();
      btn.remove();
      return out;
    });
    ok(r.start && r.move && r.end, 'перо: touchstart/move/end отменены — iPadOS не забирает штрих себе (рукописный ввод, двойное касание)');
    ok(!r.finger, 'пальцы не трогаем: их касания не отменены');
    ok(!r.field, 'в поле ввода перо работает как обычно');
    ok(!r.button, 'кнопки на доске нажимаются пером как обычно');
  });

  await section('масштаб не сбивается при письме: ладонь, закрепление, возврат к записи', async () => {
    await fresh();
    await st(page, () => {
      const s = window.__lab.getState().screen;
      window.__lab.setViewport({ x: s.w / 2, y: s.h / 2, zoom: 1 });
      window.__lab.setMode('pen');
      window.__lab.setBrush('gel');
    });
    await page.waitForTimeout(60);
    const n0 = (await items(page)).length;
    const v0 = await view();
    // Пишем пальцем; через 0,25 с на экран ложится ладонь и съезжает в сторону — как при письме на планшете
    const x0 = cx - 320;
    const y0 = cy + 120;
    await t.start([{ x: x0, y: y0, id: 0 }]);
    for (let i = 1; i <= 6; i++) await t.move([{ x: x0 + i * 8, y: y0, id: 0 }]);
    await page.waitForTimeout(250);
    await t.start([{ x: x0 + 48, y: y0, id: 0 }, { x: x0 + 200, y: y0 + 60, id: 1 }]);
    for (let i = 1; i <= 10; i++) await t.move([{ x: x0 + 48 + i * 8, y: y0 + i * 2, id: 0 }, { x: x0 + 200 + i * 15, y: y0 + 60 + i * 6, id: 1 }]);
    await page.waitForTimeout(60);
    await t.end();
    await page.waitForTimeout(220);
    const v1 = await view();
    const after = await items(page);
    ok(after.length === n0 + 1, 'ладонь посреди штриха: штрих сохранён, а не оборван');
    ok(after.at(-1).n >= 14, `штрих целый — точки до и после ладони (${after.at(-1).n})`);
    ok(v1.zoom === v0.zoom && v1.x === v0.x && v1.y === v0.y, 'вид доски не изменился: ни масштаба, ни сдвига');
    ok(await page.locator('.lab-inkback').count() === 0, 'место записи на экране — кнопки «Вернуться к записи» нет');

    // Два пальца разом — по-прежнему щипок (и «Назад» помнит вид до него)
    await st(page, () => window.__lab.setMode('select'));
    await t.start([{ x: cx - 330, y: cy - 150, id: 0 }, { x: cx - 250, y: cy - 150, id: 1 }]);
    for (let i = 1; i <= 12; i++) await t.move([{ x: cx - 330 - i * 4, y: cy - 150, id: 0 }, { x: cx - 250 + i * 4, y: cy - 150, id: 1 }]);
    await page.waitForTimeout(60);
    await t.end();
    await page.waitForTimeout(220);
    const v2 = await view();
    ok(v2.zoom > v0.zoom * 1.5, 'два пальца разом — щипок, масштаб меняется');
    ok(await page.locator('.lab-inkback').isVisible(), 'масштаб ушёл от того, при котором писали, — появилась «Вернуться к записи»');
    await page.locator('.lab-inkback').click();
    await page.waitForTimeout(320);
    const v3 = await view();
    const ink = await st(page, () => window.__lab.getState().lastInk);
    const sx = ink.x * v3.zoom + v3.x;
    const sy = ink.y * v3.zoom + v3.y;
    const scr = await st(page, () => window.__lab.getState().screen);
    ok(near(v3.zoom, v0.zoom, 1e-6) && near(sx, scr.w / 2, 1) && near(sy, scr.h / 2, 1), '«Вернуться к записи»: конец записи в центре, масштаб тот, при котором писали');
    ok(await page.locator('.lab-inkback').count() === 0, 'после возврата кнопка пропала');
    await page.getByRole('button', { name: 'Назад: прежний вид доски' }).click();
    await page.waitForTimeout(320);
    const v4 = await view();
    ok(near(v4.zoom, v2.zoom, 1e-6) && near(v4.x, v2.x, 1), '«Назад» вернул вид, что был до перехода к записи');
    await page.getByRole('button', { name: 'Назад: прежний вид доски' }).click();
    await page.waitForTimeout(320);
    const v5 = await view();
    ok(near(v5.zoom, v0.zoom, 1e-6) && near(v5.x, v0.x, 1), 'ещё раз «Назад» — вид до щипка');

    // Закреплённый масштаб: щипок только двигает, + и − работают, настройка помнится
    await page.getByRole('button', { name: /^Закрепить масштаб/ }).click();
    ok(await st(page, () => window.__lab.getState().zoomLock), 'замок включается одним касанием');
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('lab:prefs') || '{}').zoomLock === true), 'и запоминается на этом устройстве');
    const w0 = await view();
    await t.start([{ x: cx - 330, y: cy - 150, id: 0 }, { x: cx - 250, y: cy - 150, id: 1 }]);
    for (let i = 1; i <= 12; i++) await t.move([{ x: cx - 330 - i * 4 + i * 5, y: cy - 150 + i * 3, id: 0 }, { x: cx - 250 + i * 4 + i * 5, y: cy - 150 + i * 3, id: 1 }]);
    await page.waitForTimeout(60);
    await t.end();
    await page.waitForTimeout(220);
    const w1 = await view();
    ok(w1.zoom === w0.zoom, 'масштаб закреплён: щипок его не меняет');
    ok(near(w1.x - w0.x, 60, 2) && near(w1.y - w0.y, 36, 2), 'двумя пальцами доска при этом двигается');
    await page.mouse.move(cx, cy);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(220);
    const w2 = await view();
    ok(w2.zoom === w0.zoom && near(w1.y - w2.y, 120, 2), 'колесо при замке прокручивает, а не масштабирует');
    await page.getByRole('button', { name: 'Приблизить' }).click();
    await page.waitForTimeout(60);
    ok((await view()).zoom > w0.zoom * 1.2, 'кнопка «Приблизить» при замке работает');
    await page.getByRole('button', { name: /^Масштаб \d+ %/ }).click();
    await page.waitForTimeout(320);
    ok(near((await view()).zoom, 1, 1e-6), 'касание по «%» — ровно 100 %');
    await page.getByRole('button', { name: /^Масштаб закреплён/ }).click();
    ok(!(await st(page, () => window.__lab.getState().zoomLock)), 'повторное касание — открепить');
    await st(page, () => {
      const s = window.__lab.getState().screen;
      window.__lab.setMode('select');
      window.__lab.setViewport({ x: s.w / 2, y: s.h / 2, zoom: 1 });
    });
  });

  await section('оборванный жест не оставляет штриха; второй палец — тоже', async () => {
    await fresh();
    await st(page, () => window.__lab.setBrush('gel'));
    const n0 = (await items(page)).length;
    await t.start([{ x: cx - 300, y: cy - 200 }]);
    for (let i = 1; i <= 10; i++) await t.move([{ x: cx - 300 + i * 10, y: cy - 200 }]);
    await t.cancel();
    ok((await items(page)).length === n0, 'pointercancel: штрих не сохранён');
    await t.start([{ x: cx - 300, y: cy - 200 }]);
    for (let i = 1; i <= 10; i++) await t.move([{ x: cx - 300 + i * 10, y: cy - 200 }]);
    await t.end();
    ok((await items(page)).length === n0 + 1, 'обычный штрих пальцем сохраняется');
    await st(page, () => window.__lab.setFingerDraw(false));
    await t.start([{ x: cx - 300, y: cy - 150 }]);
    for (let i = 1; i <= 10; i++) await t.move([{ x: cx - 300 + i * 10, y: cy - 150 }]);
    await t.end();
    ok((await items(page)).length === n0 + 1, '«Рисовать пальцем» выключено — палец двигает доску, а не рисует');
    await st(page, () => {
      const s = window.__lab.getState().screen;
      window.__lab.setFingerDraw(true);
      window.__lab.setViewport({ x: s.w / 2, y: s.h / 2, zoom: 1 });
    });
  });

  await section('ручки рамки берутся пальцем с запасом', async () => {
    const id = await fresh();
    await page.waitForTimeout(80);
    await tapAt(cx, cy);
    const h = await page.locator('[data-sel="rotate"] .lab-sel-handle').boundingBox();
    const hx = h.x + h.width / 2;
    const hy = h.y + h.height / 2;
    // Палец попал на 14 px мимо видимой ручки поворота
    await t.start([{ x: hx + 14, y: hy - 6 }]);
    for (let i = 1; i <= 10; i++) await t.move([{ x: hx + 14 + i * 12, y: hy - 6 + i * 12 }]);
    await page.waitForTimeout(60);
    await t.end();
    const it = (await items(page)).find((i) => i.id === id);
    ok(it.rotation > 20 && it.rotation < 120, `поворот за ручку с промахом в 14 px (вышло ${it.rotation.toFixed(0)}°)`);
    const corners = await page.locator('[data-sel="scale"]').count();
    ok(corners === 4, 'масштаб — за любой из четырёх углов');
  });

  await section('долгий тап по пустому месту — рамка выделения', async () => {
    await fresh();
    await page.waitForTimeout(80);
    const v0 = await view();
    await t.start([{ x: cx - 220, y: cy - 180 }]);
    await page.waitForTimeout(600);
    for (let i = 1; i <= 10; i++) await t.move([{ x: cx - 220 + i * 40, y: cy - 180 + i * 34 }]);
    await page.waitForTimeout(60);
    await t.end();
    const v1 = await view();
    ok((await st(page, () => window.__lab.getState().selection.length)) === 1, 'рамка выделила объект');
    ok(v0.x === v1.x && v0.y === v1.y, 'доска не сдвинулась');
  });

  ok(errors.length === 0, 'нет ошибок страницы (планшет): ' + errors.slice(0, 2).join(' | '));
  await context.close();
}

/* ── Телефон: панель помещается; старая доска из localStorage переносится ── */
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await context.addInitScript(() => {
    if (localStorage.getItem('lab:idb')) return;
    const pts = [[0, 0, 0.5], [30, 10, 0.5], [60, 0, 0.5]];
    const item = { id: 'old1', type: 'stroke', x: 0, y: 0, rotation: 0, scale: 1, z: 1, locked: false, v: 1, props: { points: pts, color: '#16326b', width: 3, marker: false } };
    localStorage.setItem('lab:board:autosave', JSON.stringify({ schemaVersion: 1, title: 'Старая', items: [item], viewport: { x: 0, y: 0, zoom: 1 }, settings: { background: 'grid', snap: false, grid: 20 } }));
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/lab/`);
  await page.waitForSelector('.lab-tray', { timeout: 60000 });
  await section('перенос старой доски из localStorage', async () => {
    const r = await page.evaluate(() => ({ n: window.__lab.getState().board.items.length, title: window.__lab.getState().board.title, old: localStorage.getItem('lab:board:autosave'), flag: localStorage.getItem('lab:idb') }));
    ok(r.n === 1 && r.title === 'Старая', 'старая доска открылась');
    ok(r.old === null && r.flag === '1', 'и переехала в IndexedDB');
  });
  await section('телефон 390 px', async () => {
    const tray = await page.locator('.lab-tray').boundingBox();
    ok(tray.x >= 0 && tray.x + tray.width <= 390, `панель помещается по ширине (${Math.round(tray.width)} px)`);
    const fits = await page.evaluate(() => {
      const el = document.querySelector('.lab-tray');
      return el.scrollWidth <= el.clientWidth + 1;
    });
    ok(fits, 'панель не приходится прокручивать');
    const small = () => page.evaluate(() => [...document.querySelectorAll('.lab button, .lab a, .lab input, .lab select')].filter((b) => b.offsetParent && b.type !== 'file').map((b) => { const q = b.getBoundingClientRect(); return [b.getAttribute('aria-label') ?? b.textContent.trim().slice(0, 16), Math.round(q.width), Math.round(q.height)]; }).filter(([, w, h]) => w < 44 || h < 44));
    // Панель появляется с короткой анимацией (чуть уменьшена) — меряем после неё
    await page.waitForTimeout(400);
    let bad = await small();
    ok(bad.length === 0, 'все кнопки не меньше 44×44: ' + JSON.stringify(bad.slice(0, 4)));
    const canvas = await page.locator('.lab-canvas').boundingBox();
    const side = await page.locator('.lab-side').boundingBox();
    ok(side.height <= 56, `панель вида не занимает полосу письма (высота ${Math.round(side.height)})`);
    ok(tray.y + tray.height <= 844 && tray.y > canvas.y + canvas.height * 0.8, 'панель рисования — у нижнего края, в зоне большого пальца');
    ok(tray.height <= 80, `панель в один ряд (${Math.round(tray.height)} px)`);
    // Толщина и цвет — в один тап; окно закрывается само, когда начинают писать
    await page.locator('.lab-round[aria-label="Толщина"]').tap();
    ok(await page.locator('.lab-penpop [role="radio"][aria-label^="Толщина"]').first().isVisible(), 'толщина открывается одним тапом');
    await page.waitForTimeout(250);
    bad = await small();
    ok(bad.length === 0, 'в окне толщины кнопки не меньше 44: ' + JSON.stringify(bad.slice(0, 4)));
    const cdp = await context.newCDPSession(page);
    const tt = touches(cdp);
    const n0 = await page.evaluate(() => window.__lab.getState().board.items.length);
    await tt.start([{ x: 120, y: 330 }]);
    for (let i = 1; i <= 8; i++) await tt.move([{ x: 120 + i * 12, y: 330 + i * 6 }]);
    await tt.end();
    ok((await page.locator('.lab-penpop').count()) === 0, 'начали писать — окно закрылось само');
    ok((await page.evaluate(() => window.__lab.getState().board.items.length)) === n0 + 1, 'и штрих при этом нарисован');
    await page.locator('.lab-round[aria-label="Палитра"]').tap();
    await page.waitForTimeout(150);
    ok(await page.locator('.lab-palette-pop').isVisible(), 'палитра открывается одним тапом — сразу после штриха, без задержки');
    await page.waitForTimeout(250);
    bad = await small();
    ok(bad.length === 0, 'в палитре кнопки не меньше 44: ' + JSON.stringify(bad.slice(0, 4)));
    await page.locator('.lab-palette-pop .lab-swatch').nth(8).tap();
    ok((await page.locator('.lab-palette-pop').count()) === 0, 'выбрали цвет — палитра закрылась');
    // Смахнуть панель вниз — свернуть: вся доска свободна
    const g = await page.locator('.lab-tray__grip').boundingBox();
    await tt.start([{ x: g.x + g.width / 2, y: g.y + 8 }]);
    for (let i = 1; i <= 6; i++) await tt.move([{ x: g.x + g.width / 2, y: g.y + 8 + i * 9 }]);
    await tt.end();
    ok((await page.locator('.lab-dock__bubble').count()) === 1, 'панель сворачивается смахиванием вниз');
    await page.locator('.lab-dock__bubble').tap();
    ok((await page.locator('.lab-tray').count()) === 1, 'и разворачивается тапом');
    for (const side of ['left', 'right', 'top']) {
      await page.evaluate((s) => window.__lab.setDock(s), side);
      await page.waitForTimeout(250);
      const r = await page.locator('.lab-tray').boundingBox();
      const m = await page.locator('.lab-main').boundingBox();
      ok(r.x >= m.x - 1 && r.x + r.width <= m.x + m.width + 1 && r.y >= m.y - 1 && r.y + r.height <= m.y + m.height + 1, `панель у края «${side}» целиком в холсте`);
    }
    await page.evaluate(() => window.__lab.setDock('bottom'));
  });
  // Меню шапки на телефоне: панель снизу поверх холста, пункты доступны (раньше их обрезала стеклянная шапка)
  for (const [btn, item] of [['.lab-hbtn[aria-label="Ещё"]', 'Мои доски'], ['.lab-hbtn:has-text("Экспорт"), .lab-hbtn[aria-label="Экспорт"]', 'Файл доски (JSON)']]) {
    await page.locator(btn).first().tap();
    const it = page.getByRole('menuitem', { name: item, exact: true });
    await it.waitFor({ timeout: 3000 }).catch(() => {});
    const top = await it.evaluate((el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[role="menuitem"]') === el; }).catch(() => false);
    ok(top, `меню шапки на телефоне: «${item}» видно и нажимается`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
  }
  ok(errors.length === 0, 'нет ошибок страницы (телефон): ' + errors.slice(0, 2).join(' | '));
  await context.close();
}

// Подсказки по жестам: при первом открытии — сами, «Понятно» — больше не показываются
{
  console.log('• подсказки по жестам при первом открытии');
  const context = await browser.newContext({ viewport: { width: 1100, height: 760 } });
  await context.addInitScript(() => {
    if (!sessionStorage.getItem('hints-test')) {
      localStorage.removeItem('lab:hints:v1');
      sessionStorage.setItem('hints-test', '1');
    }
  });
  const p = await context.newPage();
  await p.goto(`${base}/lab/`);
  const dlg = p.locator('.lab-dialog', { hasText: 'Жесты и клавиши' });
  ok(await dlg.waitFor({ timeout: 30000 }).then(() => true, () => false), 'в первый раз доска показывает «Жесты и клавиши»');
  ok((await dlg.locator('dt').count()) >= 8, 'там жесты пальцами и сочетания клавиш');
  await dlg.getByRole('button', { name: 'Понятно' }).click();
  await p.reload();
  await p.waitForFunction(() => !!window.__lab);
  await p.waitForTimeout(500);
  ok(!(await p.locator('.lab-dialog', { hasText: 'Жесты и клавиши' }).count()), 'после «Понятно» — больше не показываются');
  await p.locator('.lab-hbtn[aria-label="Ещё"]').click();
  await p.getByRole('menuitem', { name: 'Жесты и клавиши' }).click();
  ok(await p.locator('.lab-dialog', { hasText: 'Жесты и клавиши' }).isVisible(), 'их можно открыть снова: «Ещё → Жесты и клавиши»');
  await context.close();
}

await browser.close();
close();
console.log(fails.length ? `\nПроблем: ${fails.length}\n` + fails.map((f) => ' — ' + f).join('\n') : `\nДоска: все проверки пройдены (${passed}).`);
process.exit(fails.length ? 1 : 0);
