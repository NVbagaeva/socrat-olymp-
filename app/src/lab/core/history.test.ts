import { test } from 'node:test';
import assert from 'node:assert/strict';
import { History, type Step } from './history.ts';
import type { Item } from './types.ts';

const item = (id: string, x: number): Item => ({ id, type: 'stroke', x, y: 0, rotation: 0, scale: 1, z: 0, locked: false, v: 1, props: { points: [[0, 0, 0.5]] } });
const step = (id: string, before: number | undefined, after: number | undefined): Step => ({ items: new Map([[id, { before: before === undefined ? undefined : item(id, before), after: after === undefined ? undefined : item(id, after) }]]) });

test('история переживает сохранение: шаги, порядок, «повторить»', () => {
  const h = new History();
  h.push(step('a', undefined, 1));
  h.push(step('a', 1, 2));
  h.push(step('b', undefined, 5));
  h.undo();
  const back = History.fromJSON(JSON.parse(h.toJSONString()))!;
  assert.deepEqual(JSON.parse(h.toJSONString()), JSON.parse(JSON.stringify(h.toJSON())), 'строка и объект — одно и то же');
  assert.ok(back.canUndo && back.canRedo);
  assert.equal(back.redo()!.items.get('b')!.after!.x, 5);
  back.undo();
  assert.equal(back.undo()!.items.get('a')!.after!.x, 2);
  assert.equal(back.undo()!.items.get('a')!.before, undefined, 'объекта не было — так и осталось');
  assert.equal(back.undo(), null);
});

test('большая история урезается со старых шагов', () => {
  const h = new History();
  for (let k = 0; k < 40; k++) h.push(step('s' + k, undefined, k));
  // Ровно на последние 10 шагов (плюс «[]» пустого «повторить»)
  const all = h.toJSON().past;
  const budget = 2 + all.slice(-10).reduce((n, s) => n + JSON.stringify(s).length, 0);
  const cut = h.toJSON(budget);
  assert.equal(cut.past.length, 10);
  assert.equal((cut.past.at(-1)!.items[0]![1].after as Item).x, 39, 'остались последние шаги');
});

test('мусор вместо истории — не история', () => {
  assert.equal(History.fromJSON(null), null);
  assert.equal(History.fromJSON({ v: 2 }), null);
  assert.equal(History.fromJSON('x'), null);
});
