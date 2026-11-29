/**
 * Блок 16 «Произведение и дробь с корнем»: $A\cdot\sqrt{B}=0$ и
 * $\dfrac{A}{\sqrt{B}}=0$. Произведение — совокупность: либо $A=0$ при
 * $B\ge0$, либо $B=0$. Корень в знаменателе — строгое условие $B>0$.
 * Отбор условия на окружности. Первая задача — с полным разбором.
 */

import { cos, otrezok, s, sin, sqrt, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const E = 1e-9;
/** Корень с запасом на погрешность: $-\sin\pi\approx-10^{-16}$ не даёт NaN. */
const rt = (y: number): number => sqrt(Math.max(0, y));

export const ZADACHI_16: Zadacha14[] = [
  ur({
    id: 'z16-01',
    iz: 'авторская',
    uravnenie: '(2\\cos x-1)\\sqrt{-\\sin x}=0',
    f: (x) => (2 * cos(x) - 1) * rt(-sin(x)),
    odz: (x) => -sin(x) >= -E,
    serii: [s(u(0), 1), s(u(-1, 3))],
    promezhutok: otrezok(u(5, 2), u(4)),
    otbor: 'krug',
    metody: ['koren-mnozh', 'otbor-krug'],
    reshenie: [
      'ОДЗ: под корнем неотрицательное число, $-\\sin x\\ge0\\ \\Leftrightarrow\\ \\sin x\\le0$ — нижняя половина окружности вместе с концами.',
      'Произведение равно нулю, когда хотя бы один множитель равен нулю, **а другой при этом имеет смысл**. Корень имеет смысл на ОДЗ, поэтому уравнение равносильно совокупности: $\\left[\\begin{aligned}&\\left\\{\\begin{aligned}&2\\cos x-1=0,\\\\&\\sin x\\le0,\\end{aligned}\\right.\\\\&\\sin x=0.\\end{aligned}\\right.$',
      '$\\sin x=0\\ \\Leftrightarrow\\ x=\\pi k$ — обе точки $0$ и $\\pi$ лежат на границе ОДЗ, условие выполнено.',
      '$\\cos x=\\dfrac{1}{2}$: точки $\\dfrac{\\pi}{3}$ и $-\\dfrac{\\pi}{3}$. Условию $\\sin x\\le0$ отвечает только нижняя: $x=-\\dfrac{\\pi}{3}+2\\pi k$. Точка $\\dfrac{\\pi}{3}$ — посторонняя: там $\\sin x>0$ и корень не определён.',
      'Ответ пункта а: $x=\\pi k$, $x=-\\dfrac{\\pi}{3}+2\\pi k$, $k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('ОДЗ уравнения:', ['$\\sin x\\le0$', '$\\sin x\\ge0$', '$\\cos x\\ge\\dfrac{1}{2}$'], 0),
      v(
        'Когда произведение с корнем равно нулю?',
        [
          'Первый множитель равен нулю при $\\sin x\\le0$ или корень равен нулю',
          'Только когда первый множитель равен нулю',
          'Только когда корень равен нулю',
        ],
        0,
        'Первый множитель может обнулиться там, где корня нет, — такие точки не подходят.',
      ),
      v(
        'Какие точки $\\cos x=\\dfrac{1}{2}$ подходят?',
        ['Только $-\\dfrac{\\pi}{3}$', 'Только $\\dfrac{\\pi}{3}$', 'Обе'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z16-02',
    iz: 'авторская',
    uravnenie: '(2\\sin x+1)\\sqrt{\\cos x}=0',
    f: (x) => (2 * sin(x) + 1) * rt(cos(x)),
    odz: (x) => cos(x) >= -E,
    serii: [s(u(1, 2), 1), s(u(-1, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['koren-mnozh'],
    reshenie: [
      'ОДЗ: $\\cos x\\ge0$ — правая половина окружности с концами.',
      '$(2\\sin x+1)\\sqrt{\\cos x}=0\\ \\Leftrightarrow\\ \\left[\\begin{aligned}&\\left\\{\\begin{aligned}&\\sin x=-\\dfrac{1}{2},\\\\&\\cos x\\ge0,\\end{aligned}\\right.\\\\&\\cos x=0.\\end{aligned}\\right.$',
      '$\\cos x=0\\ \\Leftrightarrow\\ x=\\dfrac{\\pi}{2}+\\pi k$.',
      '$\\sin x=-\\dfrac{1}{2}$: точки $-\\dfrac{\\pi}{6}$ и $-\\dfrac{5\\pi}{6}$; в правой половине только $-\\dfrac{\\pi}{6}$: $x=-\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('ОДЗ:', ['$\\cos x\\ge0$', '$\\cos x>0$', '$\\sin x\\ge-\\dfrac{1}{2}$'], 0),
      v(
        'Какая точка $\\sin x=-\\dfrac{1}{2}$ подходит?',
        ['$-\\dfrac{\\pi}{6}$', '$-\\dfrac{5\\pi}{6}$', 'Обе'],
        0,
        'У $-\\dfrac{5\\pi}{6}$ косинус отрицателен — корня там нет.',
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z16-03',
    iz: 'авторская',
    uravnenie: '(\\operatorname{tg}x-1)\\sqrt{\\sin x}=0',
    f: (x) => (tg(x) - 1) * rt(sin(x)),
    odz: (x) => sin(x) >= -E && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(0), 1), s(u(1, 4))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['koren-mnozh'],
    reshenie: [
      'ОДЗ: $\\sin x\\ge0$ (корень) и $\\cos x\\ne0$ (тангенс).',
      '$\\left[\\begin{aligned}&\\left\\{\\begin{aligned}&\\operatorname{tg}x=1,\\\\&\\sin x\\ge0,\\end{aligned}\\right.\\\\&\\sin x=0.\\end{aligned}\\right.$ В точках $\\sin x=0$ косинус равен $\\pm1$, тангенс определён: $x=\\pi k$.',
      '$\\operatorname{tg}x=1$: точки $\\dfrac{\\pi}{4}$ и $\\dfrac{5\\pi}{4}$, синус неотрицателен только в $\\dfrac{\\pi}{4}$: $x=\\dfrac{\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Из серии $\\operatorname{tg}x=1$, то есть $\\dfrac{\\pi}{4}+\\pi k$, остаётся',
        ['$\\dfrac{\\pi}{4}+2\\pi k$', '$\\dfrac{5\\pi}{4}+2\\pi k$', 'вся серия'],
        0,
      ),
      v('Подходит ли $\\sin x=0$?', ['Да, тангенс там определён', 'Нет'], 0),
    ],
  }),
  ur({
    id: 'z16-04',
    iz: 'авторская',
    uravnenie: '\\dfrac{2\\cos^2x-\\cos x}{\\sqrt{\\sin x}}=0',
    f: (x) => (2 * cos(x) ** 2 - cos(x)) / rt(sin(x)),
    odz: (x) => sin(x) > 1e-9,
    serii: [s(u(1, 2)), s(u(1, 3))],
    promezhutok: otrezok(u(-3), u(-1)),
    otbor: 'nerav',
    metody: ['koren-mnozh'],
    reshenie: [
      'Корень стоит в знаменателе, поэтому он должен быть **положителен**: $\\sin x>0$ — строго, без концов.',
      'Дробь равна нулю, когда числитель равен нулю, а знаменатель определён и не ноль: $\\left\\{\\begin{aligned}&\\cos x(2\\cos x-1)=0,\\\\&\\sin x>0.\\end{aligned}\\right.$',
      '$\\cos x=0$, $\\sin x>0$: только $x=\\dfrac{\\pi}{2}+2\\pi k$. $\\cos x=\\dfrac{1}{2}$, $\\sin x>0$: только $x=\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('Условие на знаменатель:', ['$\\sin x>0$', '$\\sin x\\ge0$', '$\\sin x\\ne0$'], 0),
      v(
        'Из серии $\\cos x=0$ остаётся',
        ['$\\dfrac{\\pi}{2}+2\\pi k$', '$-\\dfrac{\\pi}{2}+2\\pi k$', '$\\dfrac{\\pi}{2}+\\pi k$'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z16-05',
    iz: 'авторская',
    uravnenie: '(2\\sin^2x-\\sin x)\\sqrt{\\cos x}=0',
    f: (x) => (2 * sin(x) ** 2 - sin(x)) * rt(cos(x)),
    odz: (x) => cos(x) >= -E,
    serii: [s(u(1, 2), 1), s(u(0)), s(u(1, 6))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['koren-mnozh'],
    reshenie: [
      'ОДЗ: $\\cos x\\ge0$. Совокупность: $\\left[\\begin{aligned}&\\left\\{\\begin{aligned}&\\sin x(2\\sin x-1)=0,\\\\&\\cos x\\ge0,\\end{aligned}\\right.\\\\&\\cos x=0.\\end{aligned}\\right.$',
      '$\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$.',
      '$\\sin x=0$ при $\\cos x\\ge0$: только $x=2\\pi k$ (в точке $\\pi$ косинус $-1$). $\\sin x=\\dfrac{1}{2}$ при $\\cos x\\ge0$: только $x=\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('Из серии $\\sin x=0$ остаётся', ['$2\\pi k$', '$\\pi k$', '$\\pi+2\\pi k$'], 0),
      v(
        'Из точек $\\sin x=\\dfrac{1}{2}$ остаётся',
        ['$\\dfrac{\\pi}{6}$', '$\\dfrac{5\\pi}{6}$', 'обе'],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?',
        ['Четыре', 'Три', 'Пять'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z16-06',
    iz: 'авторская',
    uravnenie: '\\sqrt{2\\sin x}\\,(\\cos 2x+\\cos x)=0',
    f: (x) => rt(2 * sin(x)) * (cos(2 * x) + cos(x)),
    odz: (x) => sin(x) >= -E,
    serii: [s(u(0), 1), s(u(1, 3))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['koren-mnozh', 'dvoynoy'],
    reshenie: [
      'ОДЗ: $\\sin x\\ge0$. Вторая скобка: $\\cos 2x+\\cos x=2\\cos^2x+\\cos x-1=(2\\cos x-1)(\\cos x+1)$.',
      '$\\left[\\begin{aligned}&\\sin x=0,\\\\&\\left\\{\\begin{aligned}&(2\\cos x-1)(\\cos x+1)=0,\\\\&\\sin x\\ge0.\\end{aligned}\\right.\\end{aligned}\\right.$',
      '$\\sin x=0$: $x=\\pi k$. $\\cos x=-1$ даёт точки $\\pi+2\\pi k$ — они уже в серии $\\pi k$. $\\cos x=\\dfrac{1}{2}$ при $\\sin x\\ge0$: $x=\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\cos 2x+\\cos x$ раскладывается как',
        ['$(2\\cos x-1)(\\cos x+1)$', '$(2\\cos x+1)(\\cos x-1)$', '$2\\cos x(\\cos x+1)$'],
        0,
      ),
      v('Серия $\\cos x=-1$', ['уже входит в $x=\\pi k$', 'даёт новые корни', 'вне ОДЗ'], 0),
    ],
  }),
  ur({
    id: 'z16-07',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\sin 2x-\\sin x}{\\sqrt{-\\cos x}}=0',
    f: (x) => (sin(2 * x) - sin(x)) / rt(-cos(x)),
    odz: (x) => -cos(x) > 1e-9,
    serii: [s(u(1))],
    promezhutok: otrezok(u(2), u(5)),
    otbor: 'nerav',
    metody: ['koren-mnozh', 'dvoynoy'],
    reshenie: [
      'Корень в знаменателе: $-\\cos x>0\\ \\Leftrightarrow\\ \\cos x<0$ — левая половина окружности без концов.',
      'Числитель: $2\\sin x\\cos x-\\sin x=\\sin x(2\\cos x-1)$. Система: $\\left\\{\\begin{aligned}&\\sin x(2\\cos x-1)=0,\\\\&\\cos x<0.\\end{aligned}\\right.$',
      '$\\cos x=\\dfrac{1}{2}$ противоречит условию $\\cos x<0$. $\\sin x=0$ при $\\cos x<0$: только точка $\\pi$, $x=\\pi+2\\pi k$.',
    ],
    podskazki: [
      v('Условие на знаменатель:', ['$\\cos x<0$', '$\\cos x\\le0$', '$\\cos x\\ne0$'], 0),
      v('Корни $\\cos x=\\dfrac{1}{2}$', ['не подходят', 'подходят'], 0),
      v('Сколько корней на $[2\\pi;\\,5\\pi]$?', ['Два', 'Три', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z16-08',
    iz: 'авторская',
    uravnenie: '(\\sqrt{3}\\operatorname{tg}x-1)\\sqrt{-\\sin x}=0',
    f: (x) => (rt(3) * tg(x) - 1) * rt(-sin(x)),
    odz: (x) => -sin(x) >= -E && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(0), 1), s(u(7, 6))],
    promezhutok: otrezok(u(-1), u(1, 2)),
    otbor: 'krug',
    metody: ['koren-mnozh'],
    reshenie: [
      'ОДЗ: $\\sin x\\le0$ и $\\cos x\\ne0$.',
      '$\\sin x=0$: $x=\\pi k$, тангенс там определён.',
      '$\\operatorname{tg}x=\\dfrac{1}{\\sqrt{3}}$: точки $\\dfrac{\\pi}{6}$ и $\\dfrac{7\\pi}{6}$. Синус неположителен только в $\\dfrac{7\\pi}{6}$: $x=\\dfrac{7\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Какая точка $\\operatorname{tg}x=\\dfrac{1}{\\sqrt{3}}$ подходит?',
        ['$\\dfrac{7\\pi}{6}$', '$\\dfrac{\\pi}{6}$', 'обе'],
        0,
      ),
      v(
        'Сколько корней на $\\left[-\\pi;\\,\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z16-09',
    iz: 'авторская',
    uravnenie: '(4\\cos^2x-3)\\sqrt{\\operatorname{tg}x}=0',
    f: (x) => (4 * cos(x) ** 2 - 3) * rt(tg(x)),
    odz: (x) => tg(x) >= -E && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(0), 1), s(u(1, 6), 1)],
    promezhutok: otrezok(u(3, 2), u(3)),
    otbor: 'krug',
    metody: ['koren-mnozh', 'obedinenie'],
    reshenie: [
      'ОДЗ: $\\operatorname{tg}x\\ge0$ — I и III четверти вместе с точками $\\operatorname{tg}x=0$.',
      '$\\operatorname{tg}x=0$: $x=\\pi k$.',
      '$\\cos^2x=\\dfrac{3}{4}$: $\\cos x=\\pm\\dfrac{\\sqrt{3}}{2}$, точки $\\pm\\dfrac{\\pi}{6}$ и $\\pm\\dfrac{5\\pi}{6}$. Тангенс положителен в $\\dfrac{\\pi}{6}$ и $\\dfrac{7\\pi}{6}=-\\dfrac{5\\pi}{6}+2\\pi$ — они диаметрально противоположны: $x=\\dfrac{\\pi}{6}+\\pi k$.',
    ],
    podskazki: [
      v('Где $\\operatorname{tg}x\\ge0$?', ['В I и III четвертях', 'В I и II', 'В I и IV'], 0),
      v(
        'Подходящие корни $\\cos^2x=\\dfrac{3}{4}$:',
        [
          '$\\dfrac{\\pi}{6}+\\pi k$',
          '$-\\dfrac{\\pi}{6}+\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+\\pi k$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'z16-10',
    iz: 'авторская',
    uravnenie: '\\dfrac{2\\sin^2x+3\\cos x-3}{\\sqrt{\\sin x}}=0',
    f: (x) => (2 * sin(x) ** 2 + 3 * cos(x) - 3) / rt(sin(x)),
    /* Числитель стремится к нулю у границы $\sin x\to0^+$ (точка $\cos x=1$
       вне ОДЗ) — численный поиск корней (check-zadanie14) отступает от
       границы на $10^{-3}$. */
    odz: (x) => sin(x) > 1e-3,
    serii: [s(u(1, 3))],
    promezhutok: otrezok(u(-4), u(-2)),
    otbor: 'nerav',
    metody: ['koren-mnozh', 'zamena'],
    reshenie: [
      'Знаменатель: $\\sin x>0$.',
      'Числитель через косинус: $2(1-\\cos^2x)+3\\cos x-3=-2\\cos^2x+3\\cos x-1=-(2\\cos x-1)(\\cos x-1)$.',
      '$\\cos x=1$ даёт $\\sin x=0$ — знаменатель обращается в ноль, не подходит. $\\cos x=\\dfrac{1}{2}$ при $\\sin x>0$: $x=\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Корни квадратного уравнения относительно $\\cos x$:',
        ['$\\dfrac{1}{2}$ и $1$', '$-\\dfrac{1}{2}$ и $1$', '$\\dfrac{1}{2}$ и $-1$'],
        0,
      ),
      v('$\\cos x=1$', ['не подходит: $\\sin x=0$', 'подходит'], 0),
    ],
  }),
];
