/**
 * Задание 8 ОГЭ: все примеры прототипов из стороннего
 * задачника 2026 года (файл «примеры прототипов», блоки 1–3).
 *
 * У каждого примера — запись выражения так, как оно напечатано в
 * задачнике (zapis.ts), и параметры типа, по которым его собирает и
 * решает модель (lib/oge/stepeni-i-korni/zadachi.ts). Тест
 * (pnpm test:oge-stepeni-i-korni) сверяет, что модель собирает ровно
 * это выражение и что её ответ совпадает с точным значением записи.
 *
 * naStranice — пример, который разбирается на странице в карточке типа.
 */

import type { Parametry, Pri } from '@/lib/oge/stepeni-i-korni/zadachi';

export interface Primer {
  /** «Блок 1, задание 1, № 7.3». */
  istochnik: string;
  /** Выражение, как в задачнике. */
  zapis: string;
  pri?: Pri;
  p: Parametry;
  naStranice?: boolean;
}

const B1 = 'Блок 1 «ФИПИ»';
const B2 = 'Блок 2 «ФИПИ. Расширенная версия»';
const B3 = 'Блок 3 «Типовые экзаменационные варианты»';

export const PRIMERY: readonly Primer[] = [
  /* ── Блок 1. ФИПИ, задание 1 ──────────────────────────────────── */
  {
    istochnik: `${B1}, задание 1, № 1`,
    zapis: 'sqrt({64a^10}/{a^6})',
    pri: { a: '5' },
    p: { tip: 'koren-drobi', k: 64, chisl: ['a', 10], znam: ['a', 6], pri: { a: '5' } },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 2`,
    zapis: 'sqrt({81x^2}/{y^4})',
    pri: { x: '2', y: '6' },
    p: { tip: 'koren-drobi', k: 81, chisl: ['x', 2], znam: ['y', 4], pri: { x: '2', y: '6' } },
  },
  {
    istochnik: `${B1}, задание 1, № 3`,
    zapis: 'sqrt(1/100*x^4y^6)',
    pri: { x: '5', y: '2' },
    p: {
      tip: 'koren-odnochlena',
      c: '1/100',
      bukvy: ['x', 'y'],
      e: [4, 6],
      pri: { x: '5', y: '2' },
    },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 4`,
    zapis: 'sqrt((-a)^6*a^4)',
    pri: { a: '2' },
    p: {
      tip: 'minus-pod-kornem',
      chleny: [
        [true, 6],
        [false, 4],
      ],
      tochka: true,
      b: 'a',
      pri: { a: '2' },
    },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 5`,
    zapis: 'sqrt(a^2+18ab+81b^2)',
    pri: { a: '2 4/13', b: '1/13' },
    p: { tip: 'polnyy-kvadrat', p: 1, q: 9, znak: 1, pri: { a: '2 4/13', b: '1/13' } },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 6`,
    zapis: 'sqrt(a^2+16ab+64b^2)',
    pri: { a: '9', b: '-2' },
    p: { tip: 'polnyy-kvadrat', p: 1, q: 8, znak: 1, pri: { a: '9', b: '-2' } },
  },
  {
    istochnik: `${B1}, задание 1, № 7.1`,
    zapis: '(sqrt(28)-sqrt(7))*sqrt(7)',
    p: { tip: 'skobka-na-koren', p: 28, q: 7, znak: -1 },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 7.2`,
    zapis: 'sqrt(7*12)*sqrt(21)',
    p: { tip: 'proizvedenie-korney', forma: 'proizv-pod', chisla: ['7', '12', '21'] },
  },
  {
    istochnik: `${B1}, задание 1, № 7.3`,
    zapis: '{sqrt(30)*sqrt(15)}/sqrt(18)',
    p: { tip: 'proizvedenie-korney', forma: 'drob', chisla: ['30', '15', '18'] },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 7.4`,
    zapis: '4sqrt(13)*2sqrt(3)*sqrt(39)',
    p: { tip: 'mnozhiteli', forma: 'tri', k: [4, 2], chisla: [13, 3, 39] },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 7.5`,
    zapis: 'sqrt(7^4)',
    p: { tip: 'koren-iz-stepeni', forma: 'stepen', mnozh: [[7, 4]] },
  },
  {
    istochnik: `${B1}, задание 1, № 7.6`,
    zapis: 'sqrt(9^5)',
    p: { tip: 'koren-iz-stepeni', forma: 'stepen', mnozh: [[9, 5]] },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 8.1`,
    zapis: '(7sqrt(11))^2/110',
    p: { tip: 'kvadrat-kornya', forma: 'drob', k: 7, p: 11, n: 110 },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 8.2`,
    zapis: '48/(2sqrt(6))^2',
    p: { tip: 'kvadrat-kornya', forma: 'obr', k: 2, p: 6, n: 48 },
  },
  {
    istochnik: `${B1}, задание 1, № 8.3`,
    zapis: '(sqrt(23)-4)(sqrt(23)+4)',
    p: { tip: 'raznost-kvadratov', p: 23, q: 4, koren: false },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 8.4`,
    zapis: '(sqrt(15)-sqrt(7))(sqrt(15)+sqrt(7))',
    p: { tip: 'raznost-kvadratov', p: 15, q: 7, koren: true },
  },
  {
    istochnik: `${B1}, задание 1, № 8.5`,
    zapis: '(sqrt(14)-3)^2+6sqrt(14)',
    p: { tip: 'kvadrat-dvuchlena', forma: 'minus', p: 14, q: 3 },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 8.6`,
    zapis: '1/{4+sqrt(14)}+1/{4-sqrt(14)}',
    p: { tip: 'sopryazhennye', forma: 'plus', a: 4, b: 14 },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 1, № 8.7`,
    zapis: '1/{sqrt(37)-6}-1/{sqrt(37)+6}',
    p: { tip: 'sopryazhennye', forma: 'minus', a: 6, b: 37 },
  },

  /* ── Блок 1. ФИПИ, задание 2 ──────────────────────────────────── */
  {
    istochnik: `${B1}, задание 2, № 1`,
    zapis: '{a^7*a^6}/a^11',
    pri: { a: '5' },
    p: { tip: 'stepen-bukvy', forma: 'drob', b: 'a', e: [7, 6, 11], pri: { a: '5' } },
  },
  {
    istochnik: `${B1}, задание 2, № 2`,
    zapis: '{a^12*a^-6}/a^5',
    pri: { a: '7' },
    p: { tip: 'stepen-bukvy', forma: 'drob', b: 'a', e: [12, -6, 5], pri: { a: '7' } },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 2, № 3`,
    zapis: '(a^5)^4/a^17',
    pri: { a: '4' },
    p: { tip: 'stepen-bukvy', forma: 'stepen-drob', b: 'a', e: [5, 4, 17], pri: { a: '4' } },
  },
  {
    istochnik: `${B1}, задание 2, № 4`,
    zapis: 'a^10*a^5:a^11',
    pri: { a: '3' },
    p: { tip: 'stepen-bukvy', forma: 'delenie', b: 'a', e: [10, 5, 11], pri: { a: '3' } },
  },
  {
    istochnik: `${B1}, задание 2, № 5`,
    zapis: 'a^27*a^-12:a^10',
    pri: { a: '2' },
    p: { tip: 'stepen-bukvy', forma: 'delenie', b: 'a', e: [27, -12, 10], pri: { a: '2' } },
  },
  {
    istochnik: `${B1}, задание 2, № 6`,
    zapis: 'a^-23*(a^4)^6',
    pri: { a: '8' },
    p: { tip: 'stepen-bukvy', forma: 'umn', b: 'a', e: [-23, 4, 6], pri: { a: '8' } },
  },
  {
    istochnik: `${B1}, задание 2, № 7`,
    zapis: '(a^2)^-7:a^-16',
    pri: { a: '6' },
    p: {
      tip: 'stepen-bukvy',
      forma: 'stepen-delenie',
      b: 'a',
      e: [2, -7, -16],
      pri: { a: '6' },
    },
  },
  {
    istochnik: `${B1}, задание 2, № 8`,
    zapis: '{(a^3)^9*a^11}/a^36',
    pri: { a: '8' },
    p: { tip: 'stepen-bukvy', forma: 'tri', b: 'a', e: [3, 9, 11, 36], pri: { a: '8' } },
  },
  {
    istochnik: `${B1}, задание 2, № 9`,
    zapis: '{a^19*(b^4)^3}/(a*b)^12',
    pri: { a: '2', b: 'sqrt(2)' },
    p: {
      tip: 'stepen-dvuh-bukv',
      forma: 'a(b)',
      bukvy: ['a', 'b'],
      e: [19, 4, 3, 12],
      tochka: true,
      pri: { a: '2', b: 'sqrt(2)' },
    },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 2, № 10.1`,
    zapis: '4^5/64',
    p: { tip: 'obshchee-osnovanie', p: 4, a: 5, q: 64, b: 1 },
  },
  {
    istochnik: `${B1}, задание 2, № 10.2`,
    zapis: '12^7/{2^5*6^6}',
    p: { tip: 'raznye-osnovaniya', forma: 'razlozhit', a: 2, b: 6, e: [7, 5, 6] },
    naStranice: true,
  },
  {
    istochnik: `${B1}, задание 2, № 10.3`,
    zapis: '{8^11*9^13}/72^11',
    p: { tip: 'raznye-osnovaniya', forma: 'sobrat', a: 8, b: 9, e: [11, 13, 11] },
  },
  {
    istochnik: `${B1}, задание 2, № 10.4`,
    zapis: '(5*8)^9/{5^6*8^9}',
    p: { tip: 'raznye-osnovaniya', forma: 'skobka', a: 5, b: 8, e: [9, 6, 9] },
  },
  {
    istochnik: `${B1}, задание 2, № 10.5`,
    zapis: '7^-13*(7^5)^3',
    p: { tip: 'odno-osnovanie', forma: 'umn', n: 7, e: [-13, 5, 3] },
  },
  {
    istochnik: `${B1}, задание 2, № 10.6`,
    zapis: '(10^4)^-6/10^-27',
    p: { tip: 'odno-osnovanie', forma: 'stepen-drob', n: 10, e: [4, -6, -27] },
  },
  {
    istochnik: `${B1}, задание 2, № 10.7`,
    zapis: '1/3^-18*1/3^15',
    p: { tip: 'odno-osnovanie', forma: 'dve-drobi', n: 3, e: [-18, 15] },
  },
  {
    istochnik: `${B1}, задание 2, № 10.8`,
    zapis: '{6^-8*6^21}/6^10',
    p: { tip: 'odno-osnovanie', forma: 'drob', n: 6, e: [-8, 21, 10] },
    naStranice: true,
  },

  /* ── Блок 2. ФИПИ. Расширенная версия ─────────────────────────── */
  {
    istochnik: `${B2}, задание 1, № 1`,
    zapis: 'sqrt(54)/sqrt(6)',
    p: { tip: 'proizvedenie-korney', forma: 'chastnoe', chisla: ['54', '6'] },
  },
  {
    istochnik: `${B2}, задание 1, № 2`,
    zapis: 'sqrt(15*20*27)',
    p: { tip: 'proizvedenie-korney', forma: 'tri-pod', chisla: ['15', '20', '27'] },
  },
  {
    istochnik: `${B2}, задание 1, № 3`,
    zapis: 'sqrt(25*2^8)',
    p: {
      tip: 'koren-iz-stepeni',
      forma: 'proizv',
      mnozh: [
        [25, 1],
        [2, 8],
      ],
    },
  },
  {
    istochnik: `${B2}, задание 1, № 4`,
    zapis: 'sqrt(7*5^2)*sqrt(7*3^4)',
    p: {
      tip: 'koren-iz-stepeni',
      forma: 'dva-kornya',
      p: 7,
      mnozh: [
        [5, 2],
        [3, 4],
      ],
    },
  },
  {
    istochnik: `${B2}, задание 1, № 5`,
    zapis: 'sqrt(2^6*5^4*19^2)',
    p: {
      tip: 'koren-iz-stepeni',
      forma: 'proizv',
      mnozh: [
        [2, 6],
        [5, 4],
        [19, 2],
      ],
    },
  },
  {
    istochnik: `${B2}, задание 1, № 6`,
    zapis: 'sqrt(4x^8y^2)',
    pri: { x: '3', y: '10' },
    p: { tip: 'koren-odnochlena', c: '4', bukvy: ['x', 'y'], e: [8, 2], pri: { x: '3', y: '10' } },
  },
  {
    istochnik: `${B2}, задание 1, № 7`,
    zapis: '{sqrt(49a^11)*sqrt(16b^6)}/sqrt(a^7b^6)',
    pri: { a: '4', b: '11' },
    p: {
      tip: 'drob-korney',
      forma: 'stepeni',
      k: [49, 16],
      e: [11, 6, 7, 6],
      pri: { a: '4', b: '11' },
    },
  },
  {
    istochnik: `${B2}, задание 1, № 8`,
    zapis: '(2+sqrt(11))^2+(2-sqrt(11))^2',
    p: { tip: 'kvadrat-dvuchlena', forma: 'summa', a: 2, b: 11 },
  },
  {
    istochnik: `${B2}, задание 1, № 9`,
    zapis: 'sqrt((-21)^2)',
    p: { tip: 'koren-iz-kvadrata', forma: 'chislo', n: 21 },
  },
  {
    istochnik: `${B2}, задание 1, № 10`,
    zapis: 'sqrt((2sqrt(3)-7)^2)+2sqrt(3)',
    p: { tip: 'koren-iz-kvadrata', forma: 'koren', k: 2, c: 3, m: 7 },
    naStranice: true,
  },
  {
    istochnik: `${B2}, задание 2, № 1`,
    zapis: '{(6^2*6^7)^4}/(6*6^6)^5',
    p: { tip: 'odno-osnovanie', forma: 'skobki', n: 6, e: [2, 7, 4, 6, 5] },
  },
  {
    istochnik: `${B2}, задание 2, № 2`,
    zapis: '9^5/27^3',
    p: { tip: 'obshchee-osnovanie', p: 9, a: 5, q: 27, b: 3 },
    naStranice: true,
  },
  {
    istochnik: `${B2}, задание 2, № 3`,
    zapis: '{5^-4*5^-12}/5^-17',
    p: { tip: 'odno-osnovanie', forma: 'drob', n: 5, e: [-4, -12, -17] },
  },

  /* ── Блок 3. Типовые экзаменационные варианты ─────────────────── */
  {
    istochnik: `${B3}, задание 1, № 1`,
    zapis: '(sqrt(3)*sqrt(7))^2-1',
    p: { tip: 'kvadrat-kornya', forma: 'minus', p: 3, q: 7, r: 1 },
  },
  {
    istochnik: `${B3}, задание 1, № 2`,
    zapis: 'sqrt(9)+(sqrt(0.9))^2',
    p: { tip: 'kvadrat-kornya', forma: 'plus', n: 9, d: '0.9' },
  },
  {
    istochnik: `${B3}, задание 1, № 3`,
    zapis: 'sqrt(2.4)*sqrt(60)',
    p: { tip: 'proizvedenie-korney', forma: 'dva', chisla: ['2.4', '60'] },
  },
  {
    istochnik: `${B3}, задание 1, № 4`,
    zapis: '3/5 sqrt(50)*sqrt(8)',
    p: { tip: 'mnozhiteli', forma: 'drob', drob: [3, 5], chisla: [50, 8] },
  },
  {
    istochnik: `${B3}, задание 2, № 1`,
    zapis: 'sqrt(0.49a^2b^4)',
    pri: { a: '5', b: '2' },
    p: {
      tip: 'koren-odnochlena',
      c: '0.49',
      bukvy: ['a', 'b'],
      e: [2, 4],
      pri: { a: '5', b: '2' },
    },
  },
  {
    istochnik: `${B3}, задание 2, № 2`,
    zapis: 'sqrt((-a)^3(-a)^5)',
    pri: { a: '4' },
    p: {
      tip: 'minus-pod-kornem',
      chleny: [
        [true, 3],
        [true, 5],
      ],
      tochka: false,
      b: 'a',
      pri: { a: '4' },
    },
  },
  {
    istochnik: `${B3}, задание 2, № 3`,
    zapis: '{10sqrt(x)*27sqrt(y)}/{18sqrt(xy)}',
    pri: { x: '5', y: '13' },
    p: {
      tip: 'drob-korney',
      forma: 'koef',
      k: [10, 27, 18],
      bukvy: ['x', 'y'],
      pri: { x: '5', y: '13' },
    },
    naStranice: true,
  },
  {
    istochnik: `${B3}, задание 2, № 4`,
    zapis: 'sqrt({b^19}/{16b^15})',
    pri: { b: '3' },
    p: {
      tip: 'koren-drobi',
      k: 16,
      vZnam: true,
      chisl: ['b', 19],
      znam: ['b', 15],
      pri: { b: '3' },
    },
  },
  {
    istochnik: `${B3}, задание 3, № 1`,
    zapis: 'm^-7*(m^3)^2',
    pri: { m: '4' },
    p: { tip: 'stepen-bukvy', forma: 'umn', b: 'm', e: [-7, 3, 2], pri: { m: '4' } },
  },
  {
    istochnik: `${B3}, задание 3, № 2`,
    zapis: '(q^-4)^3/q^-15',
    pri: { q: '5' },
    p: { tip: 'stepen-bukvy', forma: 'stepen-drob', b: 'q', e: [-4, 3, -15], pri: { q: '5' } },
  },
  {
    istochnik: `${B3}, задание 3, № 3`,
    zapis: '{a^20*a^3}/a^17',
    pri: { a: '2' },
    p: { tip: 'stepen-bukvy', forma: 'drob', b: 'a', e: [20, 3, 17], pri: { a: '2' } },
  },
  {
    istochnik: `${B3}, задание 3, № 4`,
    zapis: '{(z^3)^7z^9}/z^26',
    pri: { z: '3' },
    p: {
      tip: 'stepen-bukvy',
      forma: 'tri',
      b: 'z',
      e: [3, 7, 9, 26],
      tochka: false,
      pri: { z: '3' },
    },
  },
  {
    istochnik: `${B3}, задание 3, № 5`,
    zapis: '{m^13(n^6)^2}/(mn)^11',
    pri: { m: '10', n: '9' },
    p: {
      tip: 'stepen-dvuh-bukv',
      forma: 'a(b)',
      bukvy: ['m', 'n'],
      e: [13, 6, 2, 11],
      tochka: false,
      pri: { m: '10', n: '9' },
    },
  },
];
