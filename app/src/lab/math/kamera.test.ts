import { test } from 'node:test';
import assert from 'node:assert/strict';
import { napravlenie, normNaklon, povernut, shagOsi, VIDY, zum } from './kamera.ts';

const dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const blizko = (a: number[], b: number[]) => a.every((x, i) => Math.abs(x - b[i]!) < 1e-9);

test('направление и «верх» — единичные и перпендикулярны при любом наклоне', () => {
  for (const p of [-3, -1.57, -0.4, 0, 0.42, 1.5707963, 2, 3.1]) {
    const { dir, up } = napravlenie(-0.95, p);
    assert.ok(Math.abs(dot(dir, dir) - 1) < 1e-9);
    assert.ok(Math.abs(dot(up, up) - 1) < 1e-9);
    assert.ok(Math.abs(dot(dir, up)) < 1e-9);
  }
});

test('вид сверху — ровно сверху, ось y вверх по экрану', () => {
  const { dir, up } = napravlenie(VIDY.sverhu.yaw, VIDY.sverhu.pitch);
  assert.ok(blizko(dir, [0, 0, 1]));
  assert.ok(blizko(up, [0, 1, 0]));
});

test('вид спереди: камера на −y, верх — ось z', () => {
  const { dir, up } = napravlenie(VIDY.speredi.yaw, VIDY.speredi.pitch);
  assert.ok(blizko(dir, [0, -1, 0]));
  assert.ok(blizko(up, [0, 0, 1]));
});

test('наклон не упирается в полюс: перетаскивание переводит через верх', () => {
  let r = { yaw: 0, pitch: 1.4 };
  r = povernut(r, 0, 40);
  assert.ok(r.pitch > 1.6, `наклон ${r.pitch}`);
  // Камера прошла полюс плавно: «верх» развернулся, а не скачком
  const a = napravlenie(0, 1.5).dir;
  const b = napravlenie(0, 1.65).dir;
  assert.ok(dot(a, b) > 0.98);
});

test('за полюсом горизонтальное движение крутит в обратную сторону', () => {
  assert.ok(povernut({ yaw: 0, pitch: 0.3 }, 10, 0).yaw < 0);
  assert.ok(povernut({ yaw: 0, pitch: 2.5 }, 10, 0).yaw > 0);
});

test('наклон приводится к (−π, π]', () => {
  assert.ok(Math.abs(normNaklon(Math.PI + 0.1) - (-Math.PI + 0.1)) < 1e-9);
  assert.equal(normNaklon(Math.PI), Math.PI);
  assert.equal(normNaklon(-Math.PI), Math.PI);
  assert.ok(Math.abs(normNaklon(7) - (7 - 2 * Math.PI)) < 1e-9);
});

test('масштаб — в пределах', () => {
  assert.equal(zum(10), 4);
  assert.equal(zum(0.1), 0.4);
  assert.equal(zum(1.3), 1.3);
});

test('шаг делений: 1, 2 или 5 · 10ᵏ', () => {
  assert.equal(shagOsi(2), 0.5);
  assert.equal(shagOsi(4), 1);
  assert.equal(shagOsi(7), 2);
  assert.equal(shagOsi(30), 10);
});
