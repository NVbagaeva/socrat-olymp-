/**
 * Блок 21 «Показательное: замена»: $t=a^{f(x)}$, $t>0$ — показательная
 * функция положительна, отрицательные корни отбрасываем. Если в
 * показателе $\sin x$ или $\cos x$, у $t$ есть и границы:
 * $a^{-1}\le t\le a$. Сумма $a^{\sin^2x}+a^{\cos^2x}$ — через
 * $a^{\cos^2x}=a/t$.
 */

import { cos, otrezok, s, sin, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const T_POL =
  '**Почему $t>0$:** показательная функция принимает только положительные значения, $a^{f}>0$ при любом $f$. В части 2 эту фразу пишем.';

export const ZADACHI_21: Zadacha14[] = [
  ur({
    id: 'z21-01',
    iz: 'курс, том 2, ч. 1, №31 — промежуток свой',
    uravnenie:
      '\\left(\\dfrac{1}{16}\\right)^{\\cos x}+3\\cdot\\left(\\dfrac{1}{4}\\right)^{\\cos x}-4=0',
    f: (x) => (1 / 16) ** cos(x) + 3 * (1 / 4) ** cos(x) - 4,
    serii: [s(u(1, 2), 1)],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['pokaz-zamena'],
    reshenie: [
      '$\\left(\\dfrac{1}{16}\\right)^{\\cos x}=\\left(\\left(\\dfrac{1}{4}\\right)^{\\cos x}\\right)^2$. Замена $t=\\left(\\dfrac{1}{4}\\right)^{\\cos x}$, $t>0$. ' +
        T_POL,
      '$t^2+3t-4=0$: $t=1$ или $t=-4$. Корень $t=-4$ не подходит: $t>0$.',
      '$\\left(\\dfrac{1}{4}\\right)^{\\cos x}=1=\\left(\\dfrac{1}{4}\\right)^0$: $\\cos x=0$, $x=\\dfrac{\\pi}{2}+\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Почему $t=-4$ не подходит?',
        ['Показательная функция положительна', 'Он меньше $1$', 'Подходит'],
        0,
      ),
      v(
        '$\\left(\\dfrac{1}{4}\\right)^{\\cos x}=1$, когда',
        ['$\\cos x=0$', '$\\cos x=1$', '$\\cos x=\\dfrac{1}{4}$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z21-02',
    iz: 'отложенная задача главы, промежуток свой',
    uravnenie: '3^{2\\sin^2x+1}+3^{2\\cos^2x}=12',
    f: (x) => 3 ** (2 * sin(x) ** 2 + 1) + 3 ** (2 * cos(x) ** 2) - 12,
    serii: [s(u(0), 1), s(u(1, 4), 1, 2)],
    promezhutok: otrezok(u(5, 2), u(4)),
    otbor: 'krug',
    metody: ['pokaz-zamena', 'obedinenie'],
    reshenie: [
      '$3^{2\\sin^2x+1}=3\\cdot9^{\\sin^2x}$, $3^{2\\cos^2x}=9^{1-\\sin^2x}=\\dfrac{9}{9^{\\sin^2x}}$.',
      'Замена $t=9^{\\sin^2x}$, $t>0$ (показательная функция положительна): $3t+\\dfrac{9}{t}=12$. Умножаем на $t>0$: $t^2-4t+3=0$, $t=1$ или $t=3$.',
      '$9^{\\sin^2x}=1$: $\\sin x=0$, $x=\\pi k$. $9^{\\sin^2x}=3=9^{\\frac{1}{2}}$: $\\sin^2x=\\dfrac{1}{2}$, $x=\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}$.',
    ],
    podskazki: [
      v(
        '$3^{2\\cos^2x}$ через $t=9^{\\sin^2x}$:',
        ['$\\dfrac{9}{t}$', '$9t$', '$\\dfrac{1}{t}$'],
        0,
      ),
      v('Корни относительно $t$:', ['$1$ и $3$', '$-1$ и $3$', '$1$ и $9$'], 0),
      v(
        'Сколько корней на $\\left[\\dfrac{5\\pi}{2};\\,4\\pi\\right]$?',
        ['Пять', 'Четыре', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z21-03',
    iz: 'авторская',
    uravnenie: '4^{\\sin x}-3\\cdot2^{\\sin x}+2=0',
    f: (x) => 4 ** sin(x) - 3 * 2 ** sin(x) + 2,
    serii: [s(u(0), 1), s(u(1, 2))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['pokaz-zamena'],
    reshenie: [
      '$t=2^{\\sin x}>0$: $t^2-3t+2=0$, $t=1$ или $t=2$ — оба положительны.',
      '$2^{\\sin x}=1$: $\\sin x=0$, $x=\\pi k$. $2^{\\sin x}=2$: $\\sin x=1$, $x=\\dfrac{\\pi}{2}+2\\pi k$.',
    ],
    podskazki: [
      v('$4^{\\sin x}$ через $t=2^{\\sin x}$:', ['$t^2$', '$2t$', '$t^4$'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z21-04',
    iz: 'авторская',
    uravnenie: '9^{\\cos x}-4\\cdot3^{\\cos x}+3=0',
    f: (x) => 9 ** cos(x) - 4 * 3 ** cos(x) + 3,
    serii: [s(u(1, 2), 1), s(u(0))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['pokaz-zamena'],
    reshenie: [
      '$t=3^{\\cos x}>0$: $t^2-4t+3=0$, $t=1$ или $t=3$.',
      '$\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$. $\\cos x=1$: $x=2\\pi k$.',
    ],
    podskazki: [
      v('Корни относительно $t$:', ['$1$ и $3$', '$-1$ и $3$', '$1$ и $-3$'], 0),
      v(
        'Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z21-05',
    iz: 'авторская',
    uravnenie: '4^{\\cos x}+2^{\\cos x}-6=0',
    f: (x) => 4 ** cos(x) + 2 ** cos(x) - 6,
    serii: [s(u(0))],
    promezhutok: otrezok(u(-3), u(-1)),
    otbor: 'nerav',
    metody: ['pokaz-zamena'],
    reshenie: [
      '$t=2^{\\cos x}>0$: $t^2+t-6=0$, $t=2$ или $t=-3$. ' + T_POL,
      '$t=-3$ отбрасываем. $2^{\\cos x}=2$: $\\cos x=1$, $x=2\\pi k$.',
    ],
    podskazki: [
      v('Какой корень $t$ отбрасываем?', ['$-3$', '$2$', 'никакой'], 0),
      v('Сколько корней на $[-3\\pi;\\,-\\pi]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z21-06',
    iz: 'авторская',
    uravnenie: '3^{1+\\cos x}+3^{1-\\cos x}=10',
    f: (x) => 3 ** (1 + cos(x)) + 3 ** (1 - cos(x)) - 10,
    serii: [s(u(0), 1)],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['pokaz-zamena', 'obedinenie'],
    reshenie: [
      'Замена $t=3^{\\cos x}>0$: $3t+\\dfrac{3}{t}=10$. Умножаем на $t>0$: $3t^2-10t+3=0$, $t=3$ или $t=\\dfrac{1}{3}$.',
      '$\\cos x=1$ или $\\cos x=-1$ — точки $0$ и $\\pi$, противоположные: $x=\\pi k$.',
    ],
    podskazki: [
      v('Умножать на $t$', ['можно: $t>0$, не ноль', 'нельзя'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z21-07',
    iz: 'авторская',
    uravnenie: '4^{\\sin^2x}+4^{\\cos^2x}=5',
    f: (x) => 4 ** (sin(x) ** 2) + 4 ** (cos(x) ** 2) - 5,
    serii: [s(u(0), 1, 2)],
    promezhutok: otrezok(u(-1), u(1, 2)),
    otbor: 'krug',
    metody: ['pokaz-zamena', 'obedinenie'],
    reshenie: [
      '$4^{\\cos^2x}=4^{1-\\sin^2x}=\\dfrac{4}{4^{\\sin^2x}}$. Замена $t=4^{\\sin^2x}>0$: $t+\\dfrac{4}{t}=5$, $t^2-5t+4=0$.',
      '$t=1$: $\\sin^2x=0$. $t=4$: $\\sin^2x=1$. Вместе — четыре точки через четверть оборота: $x=\\dfrac{\\pi k}{2}$.',
    ],
    podskazki: [
      v('$4^{\\cos^2x}$ через $t$:', ['$\\dfrac{4}{t}$', '$4t$', '$\\dfrac{1}{t}$'], 0),
      v(
        'Сколько корней на $\\left[-\\pi;\\,\\dfrac{\\pi}{2}\\right]$?',
        ['Четыре', 'Три', 'Два'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z21-08',
    iz: 'авторская',
    uravnenie: '2^{\\sin x}+2^{-\\sin x}=\\dfrac{5}{2}',
    f: (x) => 2 ** sin(x) + 2 ** -sin(x) - 2.5,
    serii: [s(u(1, 2), 1)],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'nerav',
    metody: ['pokaz-zamena'],
    reshenie: [
      '$t=2^{\\sin x}>0$: $t+\\dfrac{1}{t}=\\dfrac{5}{2}$, $2t^2-5t+2=0$, $t=2$ или $t=\\dfrac{1}{2}$.',
      '$\\sin x=1$ или $\\sin x=-1$: $x=\\dfrac{\\pi}{2}+\\pi k$.',
    ],
    podskazki: [
      v('$2^{-\\sin x}=$', ['$\\dfrac{1}{t}$', '$-t$', '$t^{-2}$'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z21-09',
    iz: 'авторская',
    uravnenie: '4^{\\cos x}-5\\cdot2^{\\cos x}+4=0',
    f: (x) => 4 ** cos(x) - 5 * 2 ** cos(x) + 4,
    serii: [s(u(1, 2), 1)],
    promezhutok: otrezok(u(-1), u(1)),
    otbor: 'krug',
    metody: ['pokaz-zamena'],
    reshenie: [
      'Замена $t=2^{\\cos x}$. Раз $-1\\le\\cos x\\le1$, а $y=2^s$ возрастает, $\\dfrac{1}{2}\\le t\\le2$.',
      '$t^2-5t+4=0$: $t=1$ или $t=4$. Корень $t=4$ вне $\\left[\\dfrac{1}{2};\\,2\\right]$ — он дал бы $\\cos x=2$.',
      '$2^{\\cos x}=1$: $\\cos x=0$, $x=\\dfrac{\\pi}{2}+\\pi k$.',
    ],
    podskazki: [
      v(
        'Какие значения принимает $t=2^{\\cos x}$?',
        ['$\\left[\\dfrac{1}{2};\\,2\\right]$', '$(0;\\,+\\infty)$', '$[-2;\\,2]$'],
        0,
      ),
      v('Корень $t=4$', ['не подходит', 'подходит'], 0),
      v('Сколько корней на $[-\\pi;\\,\\pi]$?', ['Два', 'Один', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z21-10',
    iz: 'авторская',
    uravnenie: '25^{\\operatorname{tg}x}-6\\cdot5^{\\operatorname{tg}x}+5=0',
    f: (x) => 25 ** tg(x) - 6 * 5 ** tg(x) + 5,
    odz: (x) => Math.abs(cos(x)) > 1e-6,
    serii: [s(u(0), 1), s(u(1, 4), 1)],
    promezhutok: otrezok(u(3, 2), u(3)),
    otbor: 'krug',
    metody: ['pokaz-zamena'],
    reshenie: [
      'ОДЗ: $\\cos x\\ne0$. Замена $t=5^{\\operatorname{tg}x}>0$: $t^2-6t+5=0$, $t=1$ или $t=5$.',
      '$\\operatorname{tg}x=0$: $x=\\pi k$. $\\operatorname{tg}x=1$: $x=\\dfrac{\\pi}{4}+\\pi k$.',
    ],
    podskazki: [
      v('Корни относительно $t$:', ['$1$ и $5$', '$-1$ и $5$', '$1$ и $-5$'], 0),
      v(
        'Сколько корней на $\\left[\\dfrac{3\\pi}{2};\\,3\\pi\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
];
