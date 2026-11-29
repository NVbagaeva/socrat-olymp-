/**
 * Банк тренажёра №13, показательные уравнения: тригонометрия в
 * показателе, пункты а и б. Промежутки пункта б — свои.
 */

import { cos, otrezok, s, sin, u, ur, v } from './dsl';
import type { Uravnenie14 } from './tipy';

export const BANK_POKAZ_14: Uravnenie14[] = [
  ur({
    id: 'bank-pokaz-01',
    iz: 'авторская',
    uravnenie: '9^{\\sin x}+9^{-\\sin x}=\\dfrac{10}{3}',
    f: (x) => 9 ** sin(x) + 9 ** -sin(x) - 10 / 3,
    serii: [s(u(1, 6), 1), s(u(-1, 6), 1)],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['pokaz-zamena', 'obedinenie'],
    reshenie: [
      'Замена $t=9^{\\sin x}$, $t>0$, так как показательная функция принимает только положительные значения. Тогда $9^{-\\sin x}=\\dfrac{1}{t}$.',
      '$t+\\dfrac{1}{t}=\\dfrac{10}{3}$. Умножаем на $3t>0$: $3t^2-10t+3=0$, $t=3$ или $t=\\dfrac{1}{3}$ — оба положительны.',
      '$9^{\\sin x}=3=9^{\\frac{1}{2}}$: $\\sin x=\\dfrac{1}{2}$. $9^{\\sin x}=\\dfrac{1}{3}=9^{-\\frac{1}{2}}$: $\\sin x=-\\dfrac{1}{2}$.',
      'Четыре точки $\\pm\\dfrac{\\pi}{6}$, $\\pm\\dfrac{5\\pi}{6}$ — две пары противоположных: $x=\\pm\\dfrac{\\pi}{6}+\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('$3$ как степень девятки:', ['$9^{\\frac{1}{2}}$', '$9^{\\frac{1}{3}}$', '$9^2$'], 0),
      v(
        'Объединённая запись:',
        [
          '$\\pm\\dfrac{\\pi}{6}+\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
          '$\\dfrac{\\pi}{6}+\\dfrac{\\pi k}{2}$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-pokaz-02',
    iz: 'авторская',
    uravnenie: '2^{\\sin 2x}=4^{\\cos^2x}',
    f: (x) => sin(2 * x) - 2 * cos(x) ** 2,
    serii: [s(u(1, 2), 1), s(u(1, 4), 1)],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['pokaz-osnovanie', 'dvoynoy'],
    reshenie: [
      '$4^{\\cos^2x}=2^{2\\cos^2x}$. Показательная функция монотонна: $\\sin 2x=2\\cos^2x$.',
      '$2\\sin x\\cos x-2\\cos^2x=0\\ \\Leftrightarrow\\ 2\\cos x(\\sin x-\\cos x)=0$.',
      '$\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$. $\\sin x=\\cos x$ (здесь $\\cos x\\ne0$, делим): $\\operatorname{tg}x=1$, $x=\\dfrac{\\pi}{4}+\\pi k$.',
    ],
    podskazki: [
      v('На $\\cos x$ сразу делить', ['нельзя — потеряем $\\cos x=0$', 'можно'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Четыре', 'Три', 'Два'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-pokaz-03',
    iz: 'авторская',
    uravnenie: '6\\cdot4^{\\cos x}-13\\cdot6^{\\cos x}+6\\cdot9^{\\cos x}=0',
    f: (x) => 6 * 4 ** cos(x) - 13 * 6 ** cos(x) + 6 * 9 ** cos(x),
    serii: [s(u(0), 1)],
    promezhutok: otrezok(u(5, 2), u(4)),
    otbor: 'krug',
    metody: ['pokaz-zamena'],
    reshenie: [
      'Однородное уравнение: $4^{\\cos x}=\\left(2^{\\cos x}\\right)^2$, $9^{\\cos x}=\\left(3^{\\cos x}\\right)^2$, $6^{\\cos x}=2^{\\cos x}\\cdot3^{\\cos x}$.',
      'Делим на $9^{\\cos x}$. **Это равносильно:** $9^{\\cos x}>0$ при любом $x$, на ноль мы не делим. Получаем $6t^2-13t+6=0$, где $t=\\left(\\dfrac{2}{3}\\right)^{\\cos x}>0$.',
      '$t=\\dfrac{3}{2}$ или $t=\\dfrac{2}{3}$: $\\cos x=-1$ или $\\cos x=1$. Точки $\\pi$ и $0$ противоположны: $x=\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Почему на $9^{\\cos x}$ делить можно?',
        ['Он всегда положителен', 'Он больше единицы', 'Нельзя'],
        0,
        'В части 2 это обоснование пишем.',
      ),
      v(
        '$\\left(\\dfrac{2}{3}\\right)^{\\cos x}=\\dfrac{3}{2}$, когда',
        ['$\\cos x=-1$', '$\\cos x=1$', '$\\cos x=0$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\dfrac{5\\pi}{2};\\,4\\pi\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-pokaz-04',
    iz: 'авторская',
    uravnenie: '2^{\\cos^2x}+2^{\\sin^2x}=3',
    f: (x) => 2 ** (cos(x) ** 2) + 2 ** (sin(x) ** 2) - 3,
    serii: [s(u(0), 1, 2)],
    promezhutok: otrezok(u(-3, 2), u(0)),
    otbor: 'nerav',
    metody: ['pokaz-zamena', 'obedinenie'],
    reshenie: [
      '$2^{\\sin^2x}=2^{1-\\cos^2x}=\\dfrac{2}{2^{\\cos^2x}}$. Замена $t=2^{\\cos^2x}>0$: $t+\\dfrac{2}{t}=3$, $t^2-3t+2=0$.',
      '$t=1$: $\\cos^2x=0$. $t=2$: $\\cos^2x=1$. Вместе — точки через четверть оборота: $x=\\dfrac{\\pi k}{2},\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        '$2^{\\sin^2x}$ через $t=2^{\\cos^2x}$:',
        ['$\\dfrac{2}{t}$', '$2t$', '$\\dfrac{1}{t}$'],
        0,
      ),
      v('Сколько корней на $\\left[-\\dfrac{3\\pi}{2};\\,0\\right]$?', ['Четыре', 'Три', 'Два'], 0),
    ],
  }),
];
