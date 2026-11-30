#!/usr/bin/env node
/* scripts/lab/shots.mjs — снимки панели рисования доски для просмотра глазами.

   Запуск: pnpm build && node scripts/lab/shots.mjs [папка для снимков]
   Телефон 390×844, планшет 1180×820, компьютер 1440×900; светлая и
   тёмная тема; панель у каждого края, окно ручки, окно ластика, кружок. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from '../lib/load-ts.mjs';
import { bezBanneraCookie } from '../lib/cookie-notice.mjs';
import { serve, makeBoard, loadBoard } from './server.mjs';

const dir = path.resolve(process.argv[2] ?? path.join(os.tmpdir(), 'lab-shots'));
fs.mkdirSync(dir, { recursive: true });
const { base, close } = await serve(path.join(APP, 'out'));
const browser = bezBanneraCookie(await chromium.launch());
const SIZES = [
  [390, 844, 'telefon'],
  [1180, 820, 'planshet'],
  [1440, 900, 'kompyuter'],
];
for (const dark of [false, true]) {
  for (const [w, h, name] of SIZES) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: name !== 'kompyuter', deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
    if (dark) await context.addInitScript(() => localStorage.setItem('tema', 'dark'));
    const page = await context.newPage();
    await page.goto(`${base}/lab/`);
    await page.waitForSelector('.lab-tray', { timeout: 60000 });
    await loadBoard(page, makeBoard(40, 1));
    const shot = (tag) => page.screenshot({ path: path.join(dir, `${name}-${dark ? 'tyomnaya' : 'svetlaya'}-${tag}.png`) });
    for (const side of ['bottom', 'left', 'right', 'top']) {
      await page.evaluate((s) => {
        window.__lab.setDock(s);
        window.__lab.setBrush('gel');
      }, side);
      await page.waitForTimeout(300);
      if (dark && side !== 'bottom') continue;
      await shot(`kray-${side}`);
    }
    await page.evaluate(() => window.__lab.setDock('bottom'));
    await page.locator('.lab-pen[aria-checked=true]').click();
    await page.waitForTimeout(250);
    await shot('okno-ruchki');
    await page.locator('.lab-pen[aria-label="Ластик"]').click();
    await page.locator('.lab-pen[aria-label="Ластик"]').click();
    await page.waitForTimeout(250);
    await shot('okno-lastika');
    // На телефоне «Картинка» — внутри «Ещё»
    if (name === 'telefon') {
      await page.locator('.lab-round[aria-label="Ещё инструменты"]').click();
      await page.getByRole('button', { name: 'Картинка' }).click();
    } else await page.locator('.lab-round[aria-label="Картинка"]').click();
    await page.waitForTimeout(250);
    await shot('kartinka');
    await page.evaluate(() => window.__lab.setDockMin(true));
    await page.waitForTimeout(250);
    if (!dark) await shot('kruzhok');
    await context.close();
  }
}
await browser.close();
close();
console.log('Снимки: ' + dir);
