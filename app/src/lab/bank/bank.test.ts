import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chastiVerkhnegoUrovnya, podhodit, shagiResheniya, tekstUsloviya } from './razbor.ts';
import { dostupNomera, mozhnoNovuyu, ohranitPolyaUchitelya, uchitel } from './pravila.ts';

test('решение делится на шаги по абзацам', () => {
  assert.deepEqual(shagiResheniya('<p>Один</p><p>Два <b>x</b></p><p>Три</p>'), [
    '<p>Один</p>',
    '<p>Два <b>x</b></p>',
    '<p>Три</p>',
  ]);
});

test('обёртка div раскрывается, список — по пунктам с номером', () => {
  assert.deepEqual(shagiResheniya('<div><ol start="2"><li>а</li><li>б</li></ol></div>'), [
    '<ol start="2"><li>а</li></ol>',
    '<ol start="3"><li>б</li></ol>',
  ]);
});

test('один блок — один шаг, пусто — нет шагов', () => {
  assert.deepEqual(shagiResheniya('<p>Целиком</p>'), ['<p>Целиком</p>']);
  assert.deepEqual(shagiResheniya('  '), []);
});

test('заголовок «а)» приклеивается к следующему шагу', () => {
  assert.deepEqual(shagiResheniya('<p><b>а)</b></p><p>Решаем 2x = 4</p><p>x = 2</p>'), [
    '<p><b>а)</b></p><p>Решаем 2x = 4</p>',
    '<p>x = 2</p>',
  ]);
});

test('вложенные теги и одиночные элементы не ломают разбор', () => {
  const ch = chastiVerkhnegoUrovnya('<p>a<br>b<span><i>c</i></span></p><br/><div><p>d</p></div>');
  assert.deepEqual(
    ch.map((k) => k.tag),
    ['p', 'br', 'div'],
  );
});

test('текст условия для поиска: TeX формул, без разметки', () => {
  const html =
    '<p>Найдите <span class="katex"><span class="katex-mathml"><math><annotation encoding="application/x-tex">x^2</annotation></math></span></span> &amp; ещё</p>';
  const t = tekstUsloviya(html);
  assert.ok(t.includes('x^2') && t.includes('Найдите') && t.includes('&'));
  assert.ok(podhodit('Ёлка в лесу', 'ЕЛКА лес'));
  assert.ok(!podhodit('Ёлка', 'сосна'));
});

test('доступ — правилом генератора', () => {
  const u = { polnyy: false, bezLimita: false, otkrytBezTarifa: false, probnyh: 1 };
  assert.equal(dostupNomera({ ...u, polnyy: true }), 'otkryt', 'полный доступ — всё');
  assert.equal(dostupNomera({ ...u, bezLimita: true }), 'otkryt', 'база — открыта');
  assert.equal(dostupNomera(u), 'zakryt', 'закрытый номер');
  assert.equal(dostupNomera({ ...u, otkrytBezTarifa: true }), 'probnaya');
  assert.equal(dostupNomera({ ...u, otkrytBezTarifa: true, probnyh: 0 }), 'potrachena');
  assert.ok(mozhnoNovuyu('otkryt') && mozhnoNovuyu('probnaya'));
  assert.ok(!mozhnoNovuyu('zakryt') && !mozhnoNovuyu('potrachena'));
});

test('учитель — ведущий комнаты или доска без комнаты', () => {
  assert.equal(uchitel(false, false), true);
  assert.equal(uchitel(true, true), true);
  assert.equal(uchitel(true, false), false);
});

test('ученик не открывает ответ и решение даже подделанным сообщением', () => {
  const svoi = { otvet: false, shagov: 0, podskazka: false, w: 520 };
  const chuzhie = { otvet: true, shagov: 5, podskazka: true, w: 600 };
  assert.deepEqual(ohranitPolyaUchitelya(chuzhie, svoi), {
    otvet: false,
    shagov: 0,
    podskazka: false,
    w: 600,
  });
  // Учитель уже открыл — ученик не может закрыть
  assert.deepEqual(
    ohranitPolyaUchitelya({ ...svoi, otvet: false }, { ...svoi, otvet: true }).otvet,
    true,
  );
  // Новая задача от ученика — закрыта
  assert.deepEqual(ohranitPolyaUchitelya(chuzhie, undefined), {
    otvet: false,
    shagov: 0,
    podskazka: false,
    w: 600,
  });
});
