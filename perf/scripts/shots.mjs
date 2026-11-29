// Скриншоты до/после и сравнение по пикселям.
//   node perf/scripts/shots.mjs <база-до> <база-после> <папка> <путь>...
// Для каждого пути и ширины (375, 1440): полный снимок страницы на обоих
// серверах, доля отличающихся пикселей, картинка различий (если есть).
// Плюс проверки на «после»: ошибки и предупреждения консоли (гидрация),
// сырой TeX в видимом тексте, .katex-error, число формул.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(path.resolve('app/package.json'));
const { chromium } = createRequire(import.meta.url)('playwright');
const sharp = require('sharp');

const [before, after, dir, ...paths] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();

async function shot(base, p, width, cookieSeen = true) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 800 ? 812 : 900 },
    deviceScaleFactor: 1,
    ignoreHTTPSErrors: true,
    reducedMotion: 'reduce',
    ...(width < 800 ? { isMobile: true, hasTouch: true } : {}),
  });
  await ctx.addInitScript((seen) => {
    try {
      if (seen) localStorage.setItem('budetege:cookie-notice:v1', JSON.stringify({ seen: true, analytics: false }));
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
    } catch {}
  }, cookieSeen);
  const page = await ctx.newPage();
  const log = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') log.push(`${m.type()}: ${m.text().slice(0, 300)}`);
  });
  page.on('pageerror', (e) => log.push(`pageerror: ${e.message.slice(0, 300)}`));
  await page.goto(base + p, { waitUntil: 'networkidle', timeout: 120000 });
  await page.addStyleTag({
    content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}',
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => {
    const text = document.body.innerText;
    const raw = (text.match(/\\(frac|sqrt|cdot|alpha|angle|left|right)\b|\$[^$\n]{1,40}\$/g) ?? []).slice(0, 5);
    return {
      katex: document.querySelectorAll('.katex').length,
      katexError: document.querySelectorAll('.katex-error').length,
      rawTex: raw,
      cookieBanner: document.querySelectorAll('.cookie-notice').length,
      title: document.title,
    };
  });
  const buf = await page.screenshot({ fullPage: true });
  await ctx.close();
  return { buf, log, info };
}

const rows = [];
for (const p of paths) {
  for (const width of [375, 1440]) {
    const a = await shot(before, p, width);
    const b = await shot(after, p, width);
    const name = `${p.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'root'}-${width}`;
    const ma = await sharp(a.buf).metadata();
    const mb = await sharp(b.buf).metadata();
    let diff = null;
    if (ma.width === mb.width && ma.height === mb.height) {
      const ra = await sharp(a.buf).raw().toBuffer();
      const rb = await sharp(b.buf).raw().toBuffer();
      const ch = ma.channels;
      const out = Buffer.alloc(ma.width * ma.height * 3, 255);
      let n = 0;
      for (let i = 0, j = 0; i < ra.length; i += ch, j += 3) {
        const d = Math.abs(ra[i] - rb[i]) + Math.abs(ra[i + 1] - rb[i + 1]) + Math.abs(ra[i + 2] - rb[i + 2]);
        if (d > 24) {
          n += 1;
          out[j] = 255;
          out[j + 1] = 0;
          out[j + 2] = 0;
        } else {
          const g = Math.round((ra[i] + ra[i + 1] + ra[i + 2]) / 3 / 1.6 + 96);
          out[j] = out[j + 1] = out[j + 2] = g;
        }
      }
      diff = n / (ma.width * ma.height);
      if (n > 0) {
        await sharp(out, { raw: { width: ma.width, height: ma.height, channels: 3 } })
          .png()
          .toFile(path.join(dir, `${name}.diff.png`));
        fs.writeFileSync(path.join(dir, `${name}.before.png`), a.buf);
        fs.writeFileSync(path.join(dir, `${name}.after.png`), b.buf);
      }
    }
    const row = {
      page: p,
      width,
      size: `${ma.width}×${ma.height} → ${mb.width}×${mb.height}`,
      diffPct: diff === null ? 'размер разный' : +(diff * 100).toFixed(4),
      katex: `${a.info.katex} → ${b.info.katex}`,
      katexError: b.info.katexError,
      rawTex: b.info.rawTex,
      titleSame: a.info.title === b.info.title,
      consoleAfter: b.log,
      consoleBefore: a.log.length,
    };
    rows.push(row);
    console.log(JSON.stringify(row));
  }
}
fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(rows, null, 2));
await browser.close();
