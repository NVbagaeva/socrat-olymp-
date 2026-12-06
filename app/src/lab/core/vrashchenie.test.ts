import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ostavitSvoyRakurs, vrashchenie, zadatVrashchenie } from './vrashchenie.ts';

const svoi = { yaw: 1, pitch: 0.5, mode: 'solid' };
const chuzhie = { yaw: 2, pitch: -0.3, mode: 'wire' };

test('вне комнаты поворот общий, чужой ракурс принимается', () => {
  zadatVrashchenie({ vKomnate: false, vedushchiy: false, uchenikiVrashchayut: false });
  assert.equal(vrashchenie().obshchiy, true);
  assert.deepEqual(ostavitSvoyRakurs(chuzhie, svoi, ['yaw', 'pitch']), chuzhie);
});

test('ученик без разрешения крутит у себя, его поворот другие не принимают', () => {
  zadatVrashchenie({ vKomnate: true, vedushchiy: false, uchenikiVrashchayut: false });
  assert.equal(vrashchenie().obshchiy, false);
  // Остальные поля — как пришли, ракурс — свой
  assert.deepEqual(ostavitSvoyRakurs(chuzhie, svoi, ['yaw', 'pitch']), { yaw: 1, pitch: 0.5, mode: 'wire' });
  // Нового объекта у нас нет — берём как есть
  assert.deepEqual(ostavitSvoyRakurs(chuzhie, undefined, ['yaw', 'pitch']), chuzhie);
});

test('ведущий вращает для всех, но поворот ученика не принимает', () => {
  zadatVrashchenie({ vKomnate: true, vedushchiy: true, uchenikiVrashchayut: false });
  assert.equal(vrashchenie().obshchiy, true);
  assert.deepEqual(ostavitSvoyRakurs(chuzhie, svoi, ['yaw', 'pitch']).yaw, 1);
});

test('учитель разрешил — ученик вращает для всех', () => {
  zadatVrashchenie({ vKomnate: true, vedushchiy: false, uchenikiVrashchayut: true });
  assert.equal(vrashchenie().obshchiy, true);
  assert.deepEqual(ostavitSvoyRakurs(chuzhie, svoi, ['yaw', 'pitch']), chuzhie);
});
