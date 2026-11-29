// Сборка рилса: reel.html покадрово → reel.mp4 (без звука), reel-preview.mp4 (со звуком референса),
// cover.jpg, контрольные кадры на склейках и таблица таймкодов.
//
//   node build.mjs          — всё
//   node build.mjs check    — только контрольные кадры на склейках (быстро)
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire('/opt/node-tools/')('playwright')); }

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'out'), CHECK = path.join(OUT, 'check');
const TMP = process.env.REEL_TMP || path.join(os.tmpdir(), 'reel-frames');
const mode = process.argv[2] || 'all';
mkdirSync(CHECK, { recursive: true });

const ffmpeg = args => { const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg: ошибка'); };
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--force-color-profile=srgb', '--hide-scrollbars'] });
const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', e => console.error('ошибка страницы:', e.message));
await page.goto(pathToFileURL(path.join(DIR, 'reel.html')).href + '?capture=1');
await page.evaluate(() => window.ready);
const { fps, frames } = await page.evaluate(() => CONFIG), shots = await page.evaluate(() => SHOTS);
const grab = async (n, file, type = 'png') => { await page.evaluate(f => renderFrame(f), n); await page.screenshot({ path: file, type, ...(type === 'jpeg' ? { quality: 95 } : {}) }); };

// Таблица таймкодов
const sec = f => (f / fps).toFixed(2).replace('.', ',');
const rows = shots.map((s, i) => `| ${i + 1} | ${sec(s.from)} | ${sec(s.to)} | ${sec(s.to - s.from)} | ${s.name} | ${s.caption || '—'} |`);
writeFileSync(path.join(OUT, 'timecodes.md'), `# Таймкоды\n\n| № | Начало, с | Конец, с | Длина, с | Кадр | Подпись внизу |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n`);

// Контрольные кадры: первый кадр после каждой склейки и середина каждого плана
for (const [i, s] of shots.entries()) {
  const id = String(i + 1).padStart(2, '0');
  await grab(Math.min(s.from + 1, frames - 1), path.join(CHECK, `${id}-cut.png`));
  await grab(Math.floor((s.from + s.to) / 2), path.join(CHECK, `${id}-mid.png`));
}
console.log('контрольные кадры: out/check/');

if (mode === 'all') {
  rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });
  for (let f = 0; f < frames; f++) { await grab(f, path.join(TMP, `f${String(f).padStart(4, '0')}.png`)); if (f % 60 === 59) console.log(`${f + 1}/${frames} кадров`); }
  const enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(fps), '-g', String(fps),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart'];
  const vf = 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p';
  ffmpeg(['-framerate', String(fps), '-i', path.join(TMP, 'f%04d.png'), '-vf', vf, ...enc, '-an', path.join(OUT, 'reel.mp4')]);
  // превью со звуком референса — только чтобы проверить попадание в ритм, не для публикации
  ffmpeg(['-i', path.join(OUT, 'reel.mp4'), '-i', path.join(DIR, 'reference.mp4'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
    '-movflags', '+faststart', path.join(OUT, 'reel-preview.mp4')]);
  await grab(Math.round(1.2 * fps), path.join(OUT, 'cover.jpg'), 'jpeg');
  if (!process.env.KEEP_FRAMES) rmSync(TMP, { recursive: true, force: true });
  console.log('готово: out/reel.mp4, out/reel-preview.mp4, out/cover.jpg, out/timecodes.md');
}
await browser.close();
