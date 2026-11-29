#!/usr/bin/env node
/* scripts/lab/perf.mjs — замер скорости доски (pnpm test:lab-perf).

   Запуск: pnpm build && node scripts/lab/perf.mjs [--out папка_сборки] [--json файл] [--n 300,1000,3000]

   Chromium с замедлением процессора ×4 (как слабый планшет), доска с
   N штрихов разными кистями и 5 картинками. Для каждого сценария —
   длительность кадров (requestAnimationFrame) и долгие задачи > 50 мс:
   рисование длинного штриха каждой кистью, сдвиг и щипок доски
   пальцами, ластик, перетаскивание 50 выделенных объектов.
   Ничего не «проваливает» — печатает таблицу; сравнение «до/после» —
   два запуска с разными --out и --json. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from '../lib/load-ts.mjs';
import { bezBanneraCookie } from '../lib/cookie-notice.mjs';
import { serve, openLab, touches, makeBoard, loadBoard } from './server.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : def;
};
const OUT = path.resolve(arg('out', path.join(APP, 'out')));
const NS = arg('n', '300,1000,3000').split(',').map(Number);
const THROTTLE = Number(arg('throttle', '4'));

const { base, close } = await serve(OUT);
const browser = bezBanneraCookie(await chromium.launch());

async function measure(page, run) {
  await page.evaluate(() => {
    const m = (window.__perf = { frames: [], long: [], on: true });
    let last = performance.now();
    const tick = (t) => {
      if (!m.on) return;
      m.frames.push(t - last);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame((t) => {
      last = t;
      requestAnimationFrame(tick);
    });
    m.po = new PerformanceObserver((l) => l.getEntries().forEach((e) => m.long.push(e.duration)));
    m.po.observe({ entryTypes: ['longtask'] });
  });
  await run();
  await page.waitForTimeout(100);
  return page.evaluate(() => {
    const m = window.__perf;
    m.on = false;
    m.po.disconnect();
    const f = [...m.frames].sort((a, b) => a - b);
    const q = (p) => f[Math.min(f.length - 1, Math.floor(f.length * p))] ?? 0;
    return {
      frames: f.length,
      med: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      max: +(f[f.length - 1] ?? 0).toFixed(1),
      long: m.long.length,
      longMs: Math.round(m.long.reduce((a, b) => a + b, 0)),
    };
  });
}

const results = {};
for (const n of NS) {
  const { page, cdp, context, errors } = await openLab(browser, base);
  await loadBoard(page, makeBoard(n));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const t = touches(cdp);
  const box = await page.locator('.lab-canvas').boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const setMode = (fn) => page.evaluate(fn);
  const row = {};

  const stroke = async () => {
    await page.mouse.move(cx - 300, cy - 100);
    await page.mouse.down();
    for (let i = 1; i <= 240; i++) await page.mouse.move(cx - 300 + i * 2.5, cy - 100 + Math.sin(i / 9) * 90 + i * 0.4);
    await page.mouse.up();
  };
  for (const brush of ['gel', 'pencil', 'highlighter']) {
    await setMode(`window.__lab.setBrush('${brush}')`);
    row['рисование: ' + brush] = await measure(page, stroke);
  }

  await setMode(`window.__lab.setMode('pan')`);
  row['сдвиг доски'] = await measure(page, async () => {
    await t.start([{ x: cx, y: cy }]);
    for (let i = 1; i <= 120; i++) await t.move([{ x: cx + Math.sin(i / 20) * 260, y: cy + Math.cos(i / 20) * 160 - 160 }]);
    await t.end();
  });
  row['щипок (масштаб)'] = await measure(page, async () => {
    await t.start([{ x: cx - 60, y: cy, id: 0 }, { x: cx + 60, y: cy, id: 1 }]);
    for (let i = 1; i <= 120; i++) {
      const d = 60 + 110 * Math.abs(Math.sin(i / 25));
      await t.move([{ x: cx - d, y: cy, id: 0 }, { x: cx + d, y: cy + i * 0.3, id: 1 }]);
    }
    await t.end();
  });
  await page.evaluate(() => window.__lab.setViewport({ x: 512, y: 384, zoom: 1 }));

  await setMode(`window.__lab.setMode('eraser')`);
  row['ластик'] = await measure(page, async () => {
    await page.mouse.move(cx - 350, cy + 60);
    await page.mouse.down();
    for (let i = 1; i <= 160; i++) await page.mouse.move(cx - 350 + i * 4.4, cy + 60 + Math.sin(i / 7) * 120);
    await page.mouse.up();
  });

  // Перетаскивание 50 выделенных: берём за первую точку одного из них
  const grab = await page.evaluate(() => {
    const lab = window.__lab;
    lab.setMode('select');
    const s = lab.getState();
    const v = s.board.viewport;
    const on = s.board.items.filter((i) => i.type === 'stroke').filter((i) => {
      const x = i.x * v.zoom + v.x;
      const y = i.y * v.zoom + v.y;
      return x > 150 && x < s.screen.w - 150 && y > 150 && y < s.screen.h - 150;
    });
    const pick = on.slice(-50);
    lab.select(pick.map((i) => i.id));
    const it = pick[pick.length - 1];
    const p = it.props.points[Math.floor(it.props.points.length / 2)];
    return { x: (it.x + p[0]) * v.zoom + v.x, y: (it.y + p[1]) * v.zoom + v.y, count: pick.length };
  });
  row[`перенос ${grab.count} объектов`] = await measure(page, async () => {
    await page.mouse.move(box.x + grab.x, box.y + grab.y);
    await page.mouse.down();
    for (let i = 1; i <= 100; i++) await page.mouse.move(box.x + grab.x + Math.sin(i / 16) * 120, box.y + grab.y + i * 0.8);
    await page.mouse.up();
  });

  results[n] = row;
  console.log(`\n── ${n} штрихов + 5 картинок (CPU ×${THROTTLE}) ──`);
  console.log('сценарий'.padEnd(26) + 'кадр мед.  p95     макс    долгих задач (мс всего)');
  for (const [k, r] of Object.entries(row))
    console.log(k.padEnd(26) + String(r.med).padEnd(10) + String(r.p95).padEnd(8) + String(r.max).padEnd(8) + `${r.long} (${r.longMs})`);
  if (errors.length) console.log('Ошибки страницы:', errors.slice(0, 3));
  await context.close();
}
const json = arg('json', '');
if (json) fs.writeFileSync(json, JSON.stringify(results, null, 1));
await browser.close();
close();
