#!/usr/bin/env node
/* scripts/check-voronka-zadachi.mjs — событие task_solved
   (src/lib/zhurnal/voronka.ts, docs/voronka-analitika.md) без браузера:
     — неверная попытка события не даёт, верная — task_solved с номером
       ЕГЭ и местом;
     — повтор на той же задаче — тот же ключ «один раз»;
     — карточки (самооценка) не считаются;
     — гость (журнала нет) событие получает, журнал вошедшего ученика
       получает все вызовы как раньше. */

import assert from 'node:assert/strict';
import { requireSrc } from './lib/load-ts.mjs';

const { sVoronkoy } = requireSrc('lib/zhurnal/voronka.ts');
const { nomerRazdela } = requireSrc('content/struktura.js');

const meta = (place, taskNo = 13) => ({
  id: 'z1',
  task_no: taskNo,
  kind: 'p',
  task_ref: 'r',
  place,
});

function zapusk(place, zhurnal) {
  const otmetki = [];
  const vyzovy = [];
  const z = zhurnal
    ? new Proxy(
        {},
        {
          get:
            (_, imya) =>
            (...args) =>
              vyzovy.push([imya, ...args]),
        },
      )
    : null;
  const api = sVoronkoy(z, meta(place), (klyuch, sobytie, svoystva) =>
    otmetki.push({ klyuch, sobytie, svoystva }),
  );
  return { api, otmetki, vyzovy };
}

/* Гость в тренажёре. */
{
  const { api, otmetki } = zapusk('trenazher', false);
  api.popytka('5', false);
  api.shagPodskazki(1);
  assert.equal(otmetki.length, 0, 'неверная попытка дала событие');
  api.popytka('162', true);
  api.zakryt(true);
  assert.ok(otmetki.length >= 1, 'верная попытка без события');
  assert.ok(
    otmetki.every((o) => o.klyuch === 'task_solved:z1' && o.sobytie === 'task_solved'),
    'ключ «один раз»',
  );
  assert.deepEqual(otmetki[0].svoystva, { nomer: String(nomerRazdela(13)), mesto: 'trenazher' });
}

/* Карточки — самооценка. */
{
  const { api, otmetki } = zapusk('kartochki', false);
  api.popytka('знаю', true);
  api.zakryt(true);
  assert.equal(otmetki.length, 0, 'карточки дали task_solved');
}

/* Вошедший ученик: журнал получает все вызовы без изменений. */
{
  const { api, otmetki, vyzovy } = zapusk('opornye', true);
  api.popytka('1', false, 'format');
  api.reshenie();
  api.zakrytKak('revealed', '7');
  api.propustit();
  assert.deepEqual(vyzovy, [
    ['popytka', '1', false, 'format'],
    ['reshenie'],
    ['zakrytKak', 'revealed', '7'],
    ['propustit', undefined],
  ]);
  assert.equal(otmetki.length, 0);
}

console.log('task_solved: все проверки прошли');
