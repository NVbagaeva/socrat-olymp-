import { test } from 'node:test';
import assert from 'node:assert/strict';
import { razmestit } from './mestoPaneli.ts';

const ekran = { w: 1000, h: 680 };
const panel = { w: 600, h: 231 };
// Объект 360×360 по центру холста
const obj = (x: number, y: number, w = 360, h = 360) => ({ top: { x: x + w / 2, y }, bottom: { x: x + w / 2, y: y + h }, levo: x, pravo: x + w });

test('над объектом, если влезает; иначе под ним', () => {
  assert.equal(razmestit(obj(300, 300, 360, 200), panel, ekran).vid, 'nad');
  assert.equal(razmestit(obj(300, 20, 360, 200), panel, ekran).vid, 'pod');
});

test('ни над, ни под — сбоку, где места больше, и не шире места', () => {
  const m = razmestit(obj(220, 140), panel, ekran);
  assert.equal(m.vid, 'sboku');
  const left = m.style.left as number;
  const w = m.style.width as number;
  assert.ok(left >= 580 + 12 && left + w <= 1000 - 72, `справа от объекта и левее полосы вида (${left}, ${w})`);
  // Объект у правого края — панель слева
  const l = razmestit(obj(560, 140), panel, ekran);
  assert.equal(l.vid, 'sboku');
  assert.ok((l.style.left as number) + (l.style.width as number) <= 560 - 12, 'слева от объекта');
});

test('тесно со всех сторон — у края, дальнего от объекта', () => {
  const shirokiy = obj(100, 120, 800, 400);
  const m = razmestit(shirokiy, panel, ekran);
  assert.equal(m.vid, 'kray');
  assert.equal(m.style.top, ekran.h - 96 - 8, 'объект выше середины — панель внизу');
  assert.equal(razmestit(obj(100, 200, 800, 470), panel, ekran).style.top, 8, 'объект ниже — панель вверху');
});
