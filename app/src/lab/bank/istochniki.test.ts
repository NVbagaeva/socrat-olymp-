import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * Каталог банка на доске помечает номер «с генератором», если он есть в
 * dannyeGeneratorov (данные генераторов сайта). Значит, у каждого такого
 * номера на доске должна быть сборка движка в SBORKA — иначе задача в
 * каталоге есть, а открыть её нельзя («нет движка pN»).
 * istochniki.ts тянет модули через «@/», поэтому сверяем по тексту.
 */
const tekst = (put: string) => readFileSync(new URL(put, import.meta.url), 'utf8');
const klyuchi = (src: string, re: RegExp) => [...src.matchAll(re)].map((m) => m[1]!);

test('у каждого генератора профиля есть сборка движка на доске', () => {
  const generatory = klyuchi(tekst('../../lib/dannyeGeneratorov.ts'), /^ {2}(p\d+): /gm);
  const sborka = new Set(klyuchi(tekst('./istochniki.ts'), /^ {2}async (p\d+)\(/gm));
  assert.ok(generatory.length > 10, 'ключи генераторов не нашлись');
  assert.deepEqual(generatory.filter((k) => !sborka.has(k)), []);
});
