/**
 * Блок 20 «Показательное: одно основание»: $a^{f}=a^{g}\
 * \Leftrightarrow\ f=g$ при $a>0,\ a\ne1$ — показательная функция
 * монотонна. Обе части приводим к одному основанию, в показателе —
 * тригонометрия.
 */

import { cos, otrezok, PI, s, sin, sqrt, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const OSNOVANIE =
  'Показательная функция $y=a^t$ при $a>0,\\ a\\ne1$ монотонна, поэтому каждое значение принимает ровно один раз: $a^f=a^g\\ \\Leftrightarrow\\ f=g$.';

export const ZADACHI_20: Zadacha14[] = [
  ur({
    id: 'z20-01',
    iz: 'курс, том 2, ч. 1, №32 — промежуток свой',
    uravnenie:
      '\\left(\\dfrac{1}{9}\\right)^{\\cos\\left(\\frac{\\pi}{2}-x\\right)}=3^{2\\sin\\left(x+\\frac{\\pi}{2}\\right)}',
    f: (x) => (1 / 9) ** cos(PI / 2 - x) - 3 ** (2 * sin(x + PI / 2)),
    serii: [s(u(-1, 4), 1)],
    promezhutok: otrezok(u(-5, 2), u(-1)),
    otbor: 'nerav',
    metody: ['pokaz-osnovanie', 'privedenie'],
    reshenie: [
      'Приводим к основанию $3$: $\\dfrac{1}{9}=3^{-2}$, левая часть $3^{-2\\cos\\left(\\frac{\\pi}{2}-x\\right)}$.',
      OSNOVANIE +
        ' Приравниваем показатели: $-2\\cos\\left(\\dfrac{\\pi}{2}-x\\right)=2\\sin\\left(x+\\dfrac{\\pi}{2}\\right)$.',
      'Формулы приведения: $\\cos\\left(\\dfrac{\\pi}{2}-x\\right)=\\sin x$, $\\sin\\left(x+\\dfrac{\\pi}{2}\\right)=\\cos x$. Получаем $\\sin x=-\\cos x$.',
      'Если $\\cos x=0$, то и $\\sin x=0$ — так не бывает, поэтому делим на $\\cos x$: $\\operatorname{tg}x=-1$, $x=-\\dfrac{\\pi}{4}+\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('$\\dfrac{1}{9}=$', ['$3^{-2}$', '$3^{2}$', '$3^{-1}$'], 0),
      v('После приведения:', ['$\\sin x=-\\cos x$', '$\\sin x=\\cos x$', '$\\cos x=-1$'], 0),
      v(
        'Сколько корней на $\\left[-\\dfrac{5\\pi}{2};\\,-\\pi\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z20-02',
    iz: 'авторская',
    uravnenie: '2^{\\sin 2x}=2^{\\sqrt{3}\\cos x}',
    f: (x) => sin(2 * x) - sqrt(3) * cos(x),
    serii: [s(u(1, 2), 1), s(u(1, 3)), s(u(2, 3))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['pokaz-osnovanie', 'dvoynoy'],
    reshenie: [
      OSNOVANIE + ' $\\sin 2x=\\sqrt{3}\\cos x$.',
      '$2\\sin x\\cos x-\\sqrt{3}\\cos x=0\\ \\Leftrightarrow\\ \\cos x\\left(2\\sin x-\\sqrt{3}\\right)=0$: $\\cos x=0$ или $\\sin x=\\dfrac{\\sqrt{3}}{2}$.',
      '$x=\\dfrac{\\pi}{2}+\\pi k$, $x=\\dfrac{\\pi}{3}+2\\pi k$, $x=\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('На $\\cos x$ делить', ['нельзя — потеряем $\\cos x=0$', 'можно'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Четыре', 'Три', 'Два'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z20-03',
    iz: 'авторская',
    uravnenie: '4^{\\cos x}=2',
    f: (x) => 4 ** cos(x) - 2,
    serii: [s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['pokaz-osnovanie'],
    reshenie: [
      '$4^{\\cos x}=2^{2\\cos x}$, $2=2^1$. ' + OSNOVANIE,
      '$2\\cos x=1$, $\\cos x=\\dfrac{1}{2}$: $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('$4^{\\cos x}=$', ['$2^{2\\cos x}$', '$2^{\\cos^2 x}$', '$2^{\\cos x+2}$'], 0),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z20-04',
    iz: 'авторская',
    uravnenie: '9^{\\sin x}=\\dfrac{1}{3}',
    f: (x) => 9 ** sin(x) - 1 / 3,
    serii: [s(u(-1, 6)), s(u(-5, 6))],
    promezhutok: otrezok(u(1), u(3)),
    otbor: 'krug',
    metody: ['pokaz-osnovanie'],
    reshenie: [
      '$9^{\\sin x}=3^{2\\sin x}$, $\\dfrac{1}{3}=3^{-1}$: $2\\sin x=-1$.',
      '$\\sin x=-\\dfrac{1}{2}$: $x=-\\dfrac{\\pi}{6}+2\\pi k$, $x=-\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('Показатели:', ['$2\\sin x=-1$', '$\\sin x=-1$', '$2\\sin x=1$'], 0),
      v('Сколько корней на $[\\pi;\\,3\\pi]$?', ['Два', 'Один', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z20-05',
    iz: 'авторская',
    uravnenie: '5^{2\\cos^2x}=5^{1-\\sin x}',
    f: (x) => 2 * cos(x) ** 2 - 1 + sin(x),
    serii: [s(u(1, 2)), s(u(-1, 6)), s(u(-5, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'krug',
    metody: ['pokaz-osnovanie', 'zamena'],
    reshenie: [
      OSNOVANIE + ' $2\\cos^2x=1-\\sin x$.',
      '$2-2\\sin^2x=1-\\sin x\\ \\Leftrightarrow\\ 2\\sin^2x-\\sin x-1=0$: $\\sin x=1$ или $\\sin x=-\\dfrac{1}{2}$.',
      '$x=\\dfrac{\\pi}{2}+2\\pi k$, $x=-\\dfrac{\\pi}{6}+2\\pi k$, $x=-\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Корни относительно $\\sin x$:',
        ['$1$ и $-\\dfrac{1}{2}$', '$-1$ и $\\dfrac{1}{2}$', '$1$ и $\\dfrac{1}{2}$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z20-06',
    iz: 'авторская',
    uravnenie: '8^{\\cos x}=4^{\\cos^2x}',
    f: (x) => 3 * cos(x) - 2 * cos(x) ** 2,
    serii: [s(u(1, 2), 1)],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['pokaz-osnovanie'],
    reshenie: [
      'Основание $2$: $2^{3\\cos x}=2^{2\\cos^2x}$, значит $3\\cos x=2\\cos^2x$.',
      '$\\cos x(2\\cos x-3)=0$: $\\cos x=\\dfrac{3}{2}$ не бывает, $\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$.',
    ],
    podskazki: [
      v('Показатели:', ['$3\\cos x=2\\cos^2x$', '$\\cos x=\\cos^2x$', '$8\\cos x=4\\cos^2x$'], 0),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z20-07',
    iz: 'авторская',
    uravnenie: '3^{\\cos 2x}=3^{\\cos x}',
    f: (x) => cos(2 * x) - cos(x),
    serii: [s(u(0)), s(u(2, 3)), s(u(-2, 3))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['pokaz-osnovanie', 'dvoynoy'],
    reshenie: [
      OSNOVANIE + ' $2\\cos^2x-1=\\cos x$, $2\\cos^2x-\\cos x-1=0$.',
      '$\\cos x=1$ или $\\cos x=-\\dfrac{1}{2}$: $x=2\\pi k$, $x=\\pm\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Корни относительно $\\cos x$:',
        ['$1$ и $-\\dfrac{1}{2}$', '$-1$ и $\\dfrac{1}{2}$', '$1$ и $\\dfrac{1}{2}$'],
        0,
      ),
      v('Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?', ['Два', 'Три', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z20-08',
    iz: 'авторская',
    uravnenie: '2^{\\sin^2x}\\cdot4^{\\cos x}=2',
    f: (x) => sin(x) ** 2 + 2 * cos(x) - 1,
    serii: [s(u(1, 2), 1)],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'nerav',
    metody: ['pokaz-osnovanie'],
    reshenie: [
      '$2^{\\sin^2x}\\cdot2^{2\\cos x}=2^{\\sin^2x+2\\cos x}=2^1$: $\\sin^2x+2\\cos x=1$.',
      '$1-\\cos^2x+2\\cos x=1\\ \\Leftrightarrow\\ \\cos x(2-\\cos x)=0$: $\\cos x=0$, $x=\\dfrac{\\pi}{2}+\\pi k$.',
    ],
    podskazki: [
      v('Произведение степеней:', ['показатели складываются', 'показатели перемножаются'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z20-09',
    iz: 'авторская',
    uravnenie: '\\left(\\sqrt{3}\\right)^{\\operatorname{tg}x}=\\sqrt{3}',
    f: (x) => tg(x) - 1,
    odz: (x) => Math.abs(cos(x)) > 1e-6,
    serii: [s(u(1, 4), 1)],
    promezhutok: otrezok(u(-1), u(1)),
    otbor: 'krug',
    metody: ['pokaz-osnovanie'],
    reshenie: [
      'ОДЗ: $\\cos x\\ne0$ — иначе нет тангенса в показателе.',
      '$\\sqrt{3}=\\left(\\sqrt{3}\\right)^1$: $\\operatorname{tg}x=1$, $x=\\dfrac{\\pi}{4}+\\pi k$.',
    ],
    podskazki: [
      v(
        'Показатели:',
        [
          '$\\operatorname{tg}x=1$',
          '$\\operatorname{tg}x=\\sqrt{3}$',
          '$\\operatorname{tg}x=\\dfrac{1}{2}$',
        ],
        0,
      ),
      v('Сколько корней на $[-\\pi;\\,\\pi]$?', ['Два', 'Один', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z20-10',
    iz: 'авторская',
    uravnenie: '25^{\\sin x}=5^{\\sqrt{2}}',
    f: (x) => 2 * sin(x) - sqrt(2),
    serii: [s(u(1, 4)), s(u(3, 4))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['pokaz-osnovanie'],
    reshenie: [
      '$25^{\\sin x}=5^{2\\sin x}$: $2\\sin x=\\sqrt{2}$, $\\sin x=\\dfrac{\\sqrt{2}}{2}$.',
      '$x=\\dfrac{\\pi}{4}+2\\pi k$, $x=\\dfrac{3\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v('$25^{\\sin x}=$', ['$5^{2\\sin x}$', '$5^{\\sin^2x}$', '$5^{\\sin x+2}$'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
];
