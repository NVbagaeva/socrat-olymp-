import { test } from 'node:test';
import assert from 'node:assert/strict';
import { podhodit, shagiZadachi, tekstUsloviya } from './razbor.ts';
import { dostupNomera, mozhnoNovuyu, ohranitPolyaUchitelya, uchitel } from './pravila.ts';

test('шаги — только этапами движка, с подписью', () => {
  assert.deepEqual(
    shagiZadachi({
      shagi: [
        { zagolovok: 'Найдём катет', html: '<p>a = 3</p>' },
        { zagolovok: '', html: '<p>b = 4</p>' },
      ],
      solutionHtml: '<p>всё</p>',
    }),
    ['<p class="lab-bank__etap">Найдём катет</p><p>a = 3</p>', '<p>b = 4</p>'],
  );
});

test('нет этапов — решение целиком, по абзацам не делится', () => {
  assert.deepEqual(shagiZadachi({ solutionHtml: '<p>Один</p><p>Два</p>' }), [
    '<p>Один</p><p>Два</p>',
  ]);
  assert.deepEqual(shagiZadachi({ shagi: [], solutionHtml: '<p>Целиком</p>' }), ['<p>Целиком</p>']);
  assert.deepEqual(shagiZadachi({ solutionHtml: '  ' }), []);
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
