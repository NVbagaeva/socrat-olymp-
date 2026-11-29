// Покадровая запись «математической ёлки»: Playwright → PNG-кадры → ffmpeg (H.264, 60 fps).
//
//   node record.mjs shots  [vertical|wide]   — 5 контрольных кадров в out/shots/
//   node record.mjs video  [vertical|wide]   — видео с подписью и без (по умолчанию оба формата)
//   node record.mjs still                    — tree-4k.png, 2160×3840
//   node record.mjs all                      — всё сразу
//
// Нужны: Node 18+, playwright (с Chromium) и ffmpeg в PATH.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire('/opt/node-tools/')('playwright')); }

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'out');
const TMP = process.env.TREE_TMP || path.join(os.tmpdir(), 'math-tree-frames');
const PAGE = pathToFileURL(path.join(DIR, 'index.html')).href;
const SIZES = { vertical: [1080, 1920], wide: [1920, 1080] };
const FPS = 60, TOTAL = 600;
const WORKERS = Math.max(1, Math.min(4, os.cpus().length));
const STILL_FRAME = +(process.env.STILL_FRAME || 452);
const SHOTS = { '1-start': 42, '2-grow': 108, '3-ignite': 186, '4-peak': STILL_FRAME, '5-end': 599 };
// GPU=1 — считать на видеокарте компьютера (на макбуке в разы быстрее); без него — на процессоре, работает везде
const GL_ARGS = [...(process.env.GPU ? ['--use-angle=default', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
  '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--force-color-profile=srgb', '--hide-scrollbars'];

async function open(browser, format, scale = 1, query = '') {
  const [width, height] = SIZES[format];
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('page error:', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(`${PAGE}?format=${format}&capture=1${query}`);
  await page.evaluate(() => window.ready);
  return page;
}
const shoot = async (page, frame, file, opts = {}) => {
  await page.evaluate(f => window.renderFrame(f), frame);
  await page.screenshot({ path: file, type: 'png', ...opts });
};

async function shots(browser, format) {
  const dir = path.join(OUT, 'shots'); mkdirSync(dir, { recursive: true });
  const page = await open(browser, format, 1, '&caption=1');
  for (const [name, frame] of Object.entries(SHOTS)) {
    await shoot(page, frame, path.join(dir, `${format}-${name}.png`));
    console.log(`shot ${format} ${name} (кадр ${frame})`);
  }
  await page.context().close();
}

async function still(browser) {
  mkdirSync(OUT, { recursive: true });
  const page = await open(browser, 'vertical', 2);
  await shoot(page, STILL_FRAME, path.join(OUT, 'tree-4k.png'));
  await page.context().close();
  const cap = await open(browser, 'vertical', 2, '&caption=1');
  await shoot(cap, STILL_FRAME, path.join(OUT, 'tree-4k-caption.png'));
  await cap.context().close();
  console.log('tree-4k.png и tree-4k-caption.png готовы');
}

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg завершился с ошибкой');
}

async function video(browser, format) {
  const frames = path.join(TMP, format);
  rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true }); mkdirSync(OUT, { recursive: true });
  const t0 = Date.now(); let next = 0, done = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const page = await open(browser, format);
    while (next < TOTAL) {
      const f = next++;
      await shoot(page, f, path.join(frames, `f${String(f).padStart(4, '0')}.png`));
      if (++done % 60 === 0) console.log(`${format}: ${done}/${TOTAL} кадров, ${((Date.now() - t0) / 1000).toFixed(0)} с`);
    }
    await page.context().close();
  }));
  // подпись — отдельным прозрачным слоем (тоже покадрово), чтобы обе версии были из одних и тех же кадров
  const capPage = await open(browser, format, 1, '&captionOnly=1');
  for (let f = 0; f < TOTAL; f++) await shoot(capPage, f, path.join(frames, `c${String(f).padStart(4, '0')}.png`), { omitBackground: true });
  await capPage.context().close();

  const input = ['-framerate', String(FPS), '-i', path.join(frames, 'f%04d.png')];
  const enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF || '13', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-r', String(FPS), '-g', '60', '-bf', '2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-movflags', '+faststart', '-an'];
  const toYuv = 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p';
  ffmpeg([...input, '-vf', toYuv, ...enc, path.join(OUT, `tree-${format}.mp4`)]);
  ffmpeg([...input, '-framerate', String(FPS), '-i', path.join(frames, 'c%04d.png'), '-filter_complex',
    `[0:v][1:v]overlay=format=auto,${toYuv}[v]`, '-map', '[v]', ...enc, path.join(OUT, `tree-${format}-caption.mp4`)]);
  console.log(`tree-${format}.mp4 и tree-${format}-caption.mp4 готовы`);
  if (!process.env.KEEP_FRAMES) rmSync(frames, { recursive: true, force: true });
}

const [mode = 'all', only] = process.argv.slice(2);
const formats = only ? [only] : ['vertical', 'wide'];
const browser = await chromium.launch({ args: GL_ARGS });
try {
  if (mode === 'shots' || mode === 'all') for (const f of formats) await shots(browser, f);
  if (mode === 'still' || mode === 'all') await still(browser);
  if (mode === 'video' || mode === 'all') for (const f of formats) await video(browser, f);
} finally { await browser.close(); }
