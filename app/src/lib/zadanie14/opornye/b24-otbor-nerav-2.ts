/**
 * Блок 24 «Отбор двойным неравенством: тренировка». Уравнения простые,
 * смысл — пункт б: подставить серию в двойное неравенство, решить его
 * относительно $k$ и взять целые $k$. Промежутки разные: длинные и
 * короткие, отрицательные, с шагом серии $\pi$, $\dfrac{\pi}{2}$,
 * $\dfrac{2\pi}{3}$, $4\pi$. Разбор пункта б собирает движок (otbor.ts).
 */

import { cos, otrezok, s, sin, sqrt, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

export const ZADACHI_24: Zadacha14[] = [
  ur({
    id: 'z24-01',
    iz: 'авторская',
    uravnenie: '2\\cos x=1',
    f: (x) => 2 * cos(x) - 1,
    serii: [s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(-7, 2), u(-2)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2'],
    reshenie: [
      '$\\cos x=\\dfrac{1}{2}$: $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$.',
      'Для пункта б каждую серию подставляем в двойное неравенство отдельно: $-\\dfrac{7\\pi}{2}\\le\\dfrac{\\pi}{3}+2\\pi k\\le-2\\pi$ и $-\\dfrac{7\\pi}{2}\\le-\\dfrac{\\pi}{3}+2\\pi k\\le-2\\pi$.',
    ],
    podskazki: [
      v(
        'Неравенство для первой серии делим на',
        ['$\\pi$', '$2\\pi$', 'ничего не делим'],
        0,
        'Сначала вычитаем $\\dfrac{\\pi}{3}$ из всех частей, затем делим на $\\pi>0$ — знаки сохраняются.',
      ),
      v(
        'Сколько корней на $\\left[-\\dfrac{7\\pi}{2};\\,-2\\pi\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z24-02',
    iz: 'авторская',
    uravnenie: '\\sin 2x=\\dfrac{\\sqrt{3}}{2}',
    f: (x) => sin(2 * x) - sqrt(3) / 2,
    serii: [s(u(1, 6), 1), s(u(1, 3), 1)],
    promezhutok: otrezok(u(3, 2), u(3)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2', 'argument'],
    reshenie: [
      '$2x=\\dfrac{\\pi}{3}+2\\pi k$ или $2x=\\dfrac{2\\pi}{3}+2\\pi k$.',
      'Делим на $2$ всё, включая период: $x=\\dfrac{\\pi}{6}+\\pi k$, $x=\\dfrac{\\pi}{3}+\\pi k$.',
    ],
    podskazki: [
      v('Шаг серий после деления на $2$:', ['$\\pi$', '$2\\pi$', '$\\dfrac{\\pi}{2}$'], 0),
      v(
        'Сколько корней на $\\left[\\dfrac{3\\pi}{2};\\,3\\pi\\right]$?',
        ['Два', 'Три', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z24-03',
    iz: 'авторская',
    uravnenie: '\\operatorname{tg}x=-\\sqrt{3}',
    f: (x) => tg(x) + sqrt(3),
    odz: (x) => Math.abs(cos(x)) > 1e-6,
    serii: [s(u(-1, 3), 1)],
    promezhutok: otrezok(u(-2), u(1, 2)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2'],
    reshenie: [
      '$x=-\\dfrac{\\pi}{3}+\\pi k$ — у тангенса период $\\pi$.',
      'Пункт б: $-2\\pi\\le-\\dfrac{\\pi}{3}+\\pi k\\le\\dfrac{\\pi}{2}$, прибавляем $\\dfrac{\\pi}{3}$ и делим на $\\pi$.',
    ],
    podskazki: [
      v(
        'Границы для $k$:',
        [
          '$-\\dfrac{5}{3}\\le k\\le\\dfrac{5}{6}$',
          '$-2\\le k\\le\\dfrac{1}{2}$',
          '$-\\dfrac{7}{3}\\le k\\le\\dfrac{1}{6}$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z24-04',
    iz: 'авторская',
    uravnenie: '\\cos\\left(x-\\dfrac{\\pi}{4}\\right)=0',
    f: (x) => cos(x - Math.PI / 4),
    serii: [s(u(3, 4), 1)],
    promezhutok: otrezok(u(-3), u(-1)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2', 'argument'],
    reshenie: [
      '$x-\\dfrac{\\pi}{4}=\\dfrac{\\pi}{2}+\\pi k$, откуда $x=\\dfrac{3\\pi}{4}+\\pi k$.',
      'Пункт б: $-3\\pi\\le\\dfrac{3\\pi}{4}+\\pi k\\le-\\pi$.',
    ],
    podskazki: [
      v('Целые $k$:', ['$-3$ и $-2$', '$-3$, $-2$, $-1$', '$-2$ и $-1$'], 0),
      v('Сколько корней на $[-3\\pi;\\,-\\pi]$?', ['Два', 'Три', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z24-05',
    iz: 'авторская',
    uravnenie: '2\\sin^2x=1',
    f: (x) => 2 * sin(x) ** 2 - 1,
    serii: [s(u(1, 4), 1, 2)],
    promezhutok: otrezok(u(5, 2), u(4)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2', 'obedinenie'],
    reshenie: [
      '$\\sin x=\\pm\\dfrac{\\sqrt{2}}{2}$: четыре точки через четверть оборота, $x=\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}$.',
      'Пункт б: $\\dfrac{5\\pi}{2}\\le\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}\\le4\\pi$. Умножаем на $\\dfrac{4}{\\pi}$, чтобы избавиться от дробей: $10\\le1+2k\\le16$.',
    ],
    podskazki: [
      v(
        'Неравенство для $k$:',
        [
          '$\\dfrac{9}{2}\\le k\\le\\dfrac{15}{2}$',
          '$5\\le k\\le8$',
          '$\\dfrac{9}{4}\\le k\\le\\dfrac{15}{4}$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\dfrac{5\\pi}{2};\\,4\\pi\\right]$?',
        ['Три', 'Четыре', 'Два'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z24-06',
    iz: 'авторская',
    uravnenie: '\\cos 3x=-1',
    f: (x) => cos(3 * x) + 1,
    serii: [s(u(1, 3), 2, 3)],
    promezhutok: otrezok(u(1), u(2)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2', 'argument'],
    reshenie: [
      '$3x=\\pi+2\\pi k$, $x=\\dfrac{\\pi}{3}+\\dfrac{2\\pi k}{3}$ — шаг серии $\\dfrac{2\\pi}{3}$.',
      'Пункт б: $\\pi\\le\\dfrac{\\pi}{3}+\\dfrac{2\\pi k}{3}\\le2\\pi$; умножаем на $\\dfrac{3}{\\pi}$: $3\\le1+2k\\le6$.',
    ],
    podskazki: [
      v('Шаг серии:', ['$\\dfrac{2\\pi}{3}$', '$2\\pi$', '$\\dfrac{\\pi}{3}$'], 0),
      v('Сколько корней на $[\\pi;\\,2\\pi]$?', ['Два', 'Три', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z24-07',
    iz: 'авторская',
    uravnenie: '\\sin\\dfrac{x}{2}=1',
    f: (x) => sin(x / 2) - 1,
    serii: [s(u(1), 4)],
    promezhutok: otrezok(u(-4), u(-1)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2', 'argument'],
    reshenie: [
      '$\\dfrac{x}{2}=\\dfrac{\\pi}{2}+2\\pi k$, $x=\\pi+4\\pi k$ — при делении на $\\dfrac{1}{2}$ период удваивается.',
      'Пункт б: $-4\\pi\\le\\pi+4\\pi k\\le-\\pi$, то есть $-\\dfrac{5}{4}\\le k\\le-\\dfrac{1}{2}$.',
    ],
    podskazki: [
      v('Шаг серии:', ['$4\\pi$', '$2\\pi$', '$\\pi$'], 0),
      v('Сколько корней на $[-4\\pi;\\,-\\pi]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z24-08',
    iz: 'авторская',
    uravnenie: '\\sqrt{2}\\cos x+1=0',
    f: (x) => sqrt(2) * cos(x) + 1,
    serii: [s(u(3, 4)), s(u(-3, 4))],
    promezhutok: otrezok(u(-5, 2), u(-1)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2'],
    reshenie: [
      '$\\cos x=-\\dfrac{\\sqrt{2}}{2}$: $x=\\pm\\dfrac{3\\pi}{4}+2\\pi k$.',
      'Пункт б — по каждой серии отдельно; у одной серии корень на промежутке есть, у другой может не быть.',
    ],
    podskazki: [
      v(
        'Сколько корней на $\\left[-\\dfrac{5\\pi}{2};\\,-\\pi\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z24-09',
    iz: 'авторская',
    uravnenie: '\\operatorname{tg}2x=1',
    f: (x) => tg(2 * x) - 1,
    odz: (x) => Math.abs(cos(2 * x)) > 1e-6,
    serii: [s(u(1, 8), 1, 2)],
    promezhutok: otrezok(u(-1), u(0)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2', 'argument'],
    reshenie: [
      '$2x=\\dfrac{\\pi}{4}+\\pi k$, $x=\\dfrac{\\pi}{8}+\\dfrac{\\pi k}{2}$.',
      'Пункт б: $-\\pi\\le\\dfrac{\\pi}{8}+\\dfrac{\\pi k}{2}\\le0$; умножаем на $\\dfrac{8}{\\pi}$: $-8\\le1+4k\\le0$.',
    ],
    podskazki: [
      v(
        'Неравенство для $k$:',
        [
          '$-\\dfrac{9}{4}\\le k\\le-\\dfrac{1}{4}$',
          '$-2\\le k\\le0$',
          '$-\\dfrac{9}{8}\\le k\\le-\\dfrac{1}{8}$',
        ],
        0,
      ),
      v('Сколько корней на $[-\\pi;\\,0]$?', ['Два', 'Один', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z24-10',
    iz: 'авторская',
    uravnenie: '\\sin x=-1',
    f: (x) => sin(x) + 1,
    serii: [s(u(-1, 2))],
    promezhutok: otrezok(u(-7, 2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['otbor-nerav-2'],
    reshenie: [
      '$x=-\\dfrac{\\pi}{2}+2\\pi k$.',
      'Пункт б: $-\\dfrac{7\\pi}{2}\\le-\\dfrac{\\pi}{2}+2\\pi k\\le-\\dfrac{\\pi}{2}$, то есть $-\\dfrac{3}{2}\\le k\\le0$.',
    ],
    podskazki: [
      v('Целые $k$:', ['$-1$ и $0$', '$-1$', '$-2$, $-1$, $0$'], 0),
      v(
        'Сколько корней на $\\left[-\\dfrac{7\\pi}{2};\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
];
