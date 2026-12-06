import { test } from 'node:test';
import assert from 'node:assert/strict';
import { otpustit, ozhivit, zhivayaFigura } from './zhivaya3d.ts';

test('по умолчанию живых фигур нет', () => {
  assert.equal(zhivayaFigura(), null);
});

test('живой бывает только одна: оживили другую — первая снова картинка', () => {
  ozhivit('a');
  assert.equal(zhivayaFigura(), 'a');
  ozhivit('b');
  assert.equal(zhivayaFigura(), 'b');
});

test('отпустить может только живая фигура', () => {
  ozhivit('a');
  otpustit('b');
  assert.equal(zhivayaFigura(), 'a');
  otpustit('a');
  assert.equal(zhivayaFigura(), null);
});
