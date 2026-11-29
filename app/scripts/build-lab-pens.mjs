#!/usr/bin/env node
/* scripts/build-lab-pens.mjs — картинки инструментов панели рисования доски.

   Запуск: node scripts/build-lab-pens.mjs

   Исходники — фотографии инструментов с прозрачным фоном в
   design-reference/public/ (маркер, перо, карандаш, ручка, шариковая
   ручка, ластик). Для каждого в public/images/lab/pens/ кладётся:
     <имя>.webp        — сам инструмент, 180×540;
     <имя>-mask.png    — где он красится в выбранный цвет (кольцо и кончик):
                         альфа-маска для CSS mask-image;
     <имя>-shade.webp  — свет и тень этих деталей (чёрное и белое с
                         прозрачностью): ложится поверх цвета, чтобы кольцо
                         оставалось объёмным при любом цвете.
   Панель (src/lab/ui/Dock.tsx) складывает три слоя. У ластика красить
   нечего — только картинка. */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { APP } from './lib/load-ts.mjs';

const SRC = path.join(APP, '..', 'design-reference', 'public');
const OUT = path.join(APP, 'public', 'images', 'lab', 'pens');
const W = 180;
const H = 540;

/* tip / band — строки исходника (px), где деталь красится; all — красить всё в этих
   строках (металлический кончик), иначе — только тёмно-серое (не белый корпус и не дерево). */
const PENS = [
  { name: 'marker', file: '383B8510-DF66-464E-A434-8CABBA745209.png', tip: [280, 538], band: [1125, 1262] },
  { name: 'pero', file: '559990FA-932E-4EC9-B9A1-3D305BBA56BF.png', tip: [0, 74, 'all'], band: [1092, 1226] },
  { name: 'karandash', file: '7F492018-6A84-465B-8167-0A3D3F7D40D2.png', tip: [100, 372], band: [960, 1100] },
  { name: 'ruchka', file: 'BD3C4457-5280-4A7F-86E5-E8113DA02DE0.png', tip: [100, 206, 'all'], band: [985, 1118] },
  { name: 'sharik', file: 'F8C1857D-ADDE-446B-AC0B-48CB8D2C7327.png', tip: [140, 318], band: [1058, 1226] },
  // Ластик снят крупнее остальных: берём полосу вокруг него, корпус внизу дотягиваем
  { name: 'lastik', file: '1FB31F62-12AD-4FC0-9003-2A51BD8DAD03.png', crop: { left: 188, width: 640 } },
];

fs.mkdirSync(OUT, { recursive: true });
for (const pen of PENS) {
  let img = sharp(path.join(SRC, pen.file)).ensureAlpha();
  let meta = await img.metadata();
  if (pen.crop) {
    const buf = await img.extract({ left: pen.crop.left, top: 0, width: pen.crop.width, height: meta.height }).png().toBuffer();
    const h = Math.round((pen.crop.width / W) * H);
    // Ниже снимка — тот же корпус: тянем последнюю строку
    const last = await sharp(buf).extract({ left: 0, top: meta.height - 2, width: pen.crop.width, height: 1 }).resize(pen.crop.width, h - meta.height, { fit: 'fill' }).png().toBuffer();
    img = sharp({ create: { width: pen.crop.width, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([
      { input: buf, left: 0, top: 0 },
      { input: last, left: 0, top: meta.height },
    ]);
    img = sharp(await img.png().toBuffer());
    meta = await img.metadata();
  }
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const mask = Buffer.alloc(width * height * 4);
  const shade = Buffer.alloc(width * height * 4);
  for (const zone of [pen.tip, pen.band]) {
    if (!zone) continue;
    const [y0, y1, all] = zone;
    // Сила окраски каждой точки и средняя яркость детали
    const k = new Float32Array(width * (y1 - y0));
    let sum = 0;
    let n = 0;
    for (let y = y0; y < y1; y++)
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const a = data[i + 3] / 255;
        if (!a) continue;
        const r = data[i] / 255;
        const g = data[i + 1] / 255;
        const b = data[i + 2] / 255;
        const lum = 0.3 * r + 0.59 * g + 0.11 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const dark = all ? 1 : Math.max(0, Math.min(1, (0.8 - lum) / 0.1)) * (sat < 0.1 ? 1 : 0);
        const v = dark * a;
        k[(y - y0) * width + x] = v;
        sum += lum * v;
        n += v;
      }
    const mean = sum / (n || 1);
    for (let y = y0; y < y1; y++)
      for (let x = 0; x < width; x++) {
        const v = k[(y - y0) * width + x];
        if (!v) continue;
        const i = (y * width + x) * 4;
        mask[i] = mask[i + 1] = mask[i + 2] = 255;
        mask[i + 3] = Math.round(v * 255);
        const lum = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
        const s = lum / mean;
        const white = s > 1;
        shade[i] = shade[i + 1] = shade[i + 2] = white ? 255 : 0;
        shade[i + 3] = Math.round(Math.min(1, white ? (s - 1) * 0.75 : (1 - s) * 0.9) * v * 255);
      }
  }
  const raw = { raw: { width, height, channels: 4 } };
  const fit = { width: W, height: H, fit: 'fill' };
  await sharp(data, raw).resize(fit).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT, `${pen.name}.webp`));
  if (pen.tip || pen.band) {
    await sharp(mask, raw).resize(fit).png({ palette: true }).toFile(path.join(OUT, `${pen.name}-mask.png`));
    await sharp(shade, raw).resize(fit).webp({ quality: 88, alphaQuality: 100 }).toFile(path.join(OUT, `${pen.name}-shade.webp`));
  }
  console.log(pen.name, `${width}×${height} → ${W}×${H}`);
}
console.log('Инструменты доски: ' + OUT);
