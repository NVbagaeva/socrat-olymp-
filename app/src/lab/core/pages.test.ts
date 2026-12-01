import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addPage, allItems, pageCount, pageId, pageIndex, pageList, patchPage, removePage, showPage, totalItems } from './pages.ts';
import type { Board, Item } from './types.ts';

const item = (id: string): Item => ({ id, type: 'stroke', x: 0, y: 0, rotation: 0, scale: 1, z: 0, locked: false, v: 1, props: {} });
const board = (items: Item[]): Board => ({ schemaVersion: 1, title: 'т', items, viewport: { x: 0, y: 0, zoom: 1 }, settings: { background: 'grid', snap: false, grid: 20 } });

test('одна страница — без списка страниц', () => {
  const b = board([item('a')]);
  assert.equal(pageCount(b), 1);
  assert.equal(pageId(b), 'p1');
  assert.deepEqual(pageList(b).map((p) => p.items.length), [1]);
});

test('новая страница: пустая, после текущей, на неё переходим; прежняя сохранена', () => {
  const b0 = board([item('a'), item('b')]);
  const b1 = addPage(b0, 'p2');
  assert.equal(pageId(b1), 'p2');
  assert.equal(b1.items.length, 0);
  assert.equal(pageCount(b1), 2);
  assert.equal(totalItems(b1), 2);
  const b2 = showPage({ ...b1, items: [item('c')], viewport: { x: 5, y: 6, zoom: 2 } }, 'p1');
  assert.deepEqual(b2.items.map((i) => i.id), ['a', 'b']);
  assert.deepEqual(allItems(b2).map((i) => i.id).sort(), ['a', 'b', 'c']);
  const b3 = showPage(b2, 'p2');
  assert.deepEqual(b3.items.map((i) => i.id), ['c']);
  assert.deepEqual(b3.viewport, { x: 5, y: 6, zoom: 2 }, 'у страницы свой вид');
  // Вставка между: после p1 — перед p2
  const b4 = addPage(showPage(b3, 'p1'), 'pm');
  assert.deepEqual(pageList(b4).map((p) => p.id), ['p1', 'pm', 'p2']);
  assert.equal(pageIndex(b4), 1);
});

test('удаление: текущей — переход на соседнюю; последнюю не удалить', () => {
  let b = addPage(addPage(board([item('a')]), 'p2'), 'p3');
  b = removePage(b, 'p3');
  assert.equal(pageId(b), 'p2');
  assert.equal(pageCount(b), 2);
  b = removePage(b, 'p1');
  assert.equal(pageCount(b), 1);
  assert.equal(b.pages, undefined);
  assert.equal(removePage(b, 'p2'), b);
});

test('правка не открытой страницы (совместная работа)', () => {
  const b = addPage(board([item('a')]), 'p2');
  const c = patchPage(b, 'p1', (list) => [...list, item('z')]);
  assert.equal(c.items.length, 0, 'открытая страница не тронута');
  assert.deepEqual(showPage(c, 'p1').items.map((i) => i.id), ['a', 'z']);
});
