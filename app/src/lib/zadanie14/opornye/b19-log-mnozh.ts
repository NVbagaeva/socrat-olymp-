/**
 * Блок 19 «Произведение и дробь с логарифмом»: $A\cdot\log_a B=0\
 * \Leftrightarrow\ \left[\{A=0,\ B>0\},\ B=1\right]$; логарифм равен
 * нулю, когда аргумент равен единице. В знаменателе — $\log_a B\ne0$,
 * то есть $B\ne1$. Отбор условий на окружности.
 */

import { cos, otrezok, s, sin, sqrt, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const lg = (b: number, y: number): number => Math.log(y) / Math.log(b);
const rt = (y: number): number => sqrt(Math.max(0, y));

export const ZADACHI_19: Zadacha14[] = [
  ur({
    id: 'z19-01',
    iz: 'авторская',
    uravnenie: '(2\\cos x-1)\\log_3(-\\sin x)=0',
    f: (x) => (2 * cos(x) - 1) * lg(3, -sin(x)),
    odz: (x) => -sin(x) > 0,
    serii: [s(u(-1, 3)), s(u(-1, 2))],
    promezhutok: otrezok(u(2), u(4)),
    otbor: 'krug',
    metody: ['log-mnozh', 'otbor-krug'],
    reshenie: [
      'ОДЗ: аргумент логарифма **строго** положителен, $-\\sin x>0\\ \\Leftrightarrow\\ \\sin x<0$ — нижняя половина окружности без концов.',
      'Произведение равно нулю, когда один множитель равен нулю, а другой имеет смысл. Логарифм равен нулю, когда аргумент равен единице: $\\log_a B=0\\ \\Leftrightarrow\\ B=1$.',
      '$\\left[\\begin{aligned}&\\left\\{\\begin{aligned}&\\cos x=\\dfrac{1}{2},\\\\&\\sin x<0,\\end{aligned}\\right.\\\\&-\\sin x=1.\\end{aligned}\\right.$ Из точек $\\pm\\dfrac{\\pi}{3}$ подходит $-\\dfrac{\\pi}{3}$; $\\sin x=-1$ даёт $-\\dfrac{\\pi}{2}$.',
      '$x=-\\dfrac{\\pi}{3}+2\\pi k$, $x=-\\dfrac{\\pi}{2}+2\\pi k$, $k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('ОДЗ:', ['$\\sin x<0$', '$\\sin x\\le0$', '$\\cos x>\\dfrac{1}{2}$'], 0),
      v('$\\log_3(-\\sin x)=0$, когда', ['$\\sin x=-1$', '$\\sin x=0$', '$\\sin x=1$'], 0),
      v('Сколько корней на $[2\\pi;\\,4\\pi]$?', ['Два', 'Три', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z19-02',
    iz: 'авторская',
    uravnenie: '(2\\sin x+1)\\log_2(\\cos x)=0',
    f: (x) => (2 * sin(x) + 1) * lg(2, cos(x)),
    odz: (x) => cos(x) > 0,
    serii: [s(u(0)), s(u(-1, 6))],
    promezhutok: otrezok(u(-2), u(0)),
    otbor: 'nerav',
    metody: ['log-mnozh'],
    reshenie: [
      'ОДЗ: $\\cos x>0$.',
      '$\\log_2(\\cos x)=0\\ \\Leftrightarrow\\ \\cos x=1$: $x=2\\pi k$.',
      '$\\sin x=-\\dfrac{1}{2}$ при $\\cos x>0$: $x=-\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\log_2(\\cos x)=0$, когда', ['$\\cos x=1$', '$\\cos x=0$', '$\\cos x=2$'], 0),
      v(
        'Какая точка $\\sin x=-\\dfrac{1}{2}$ подходит?',
        ['$-\\dfrac{\\pi}{6}$', '$-\\dfrac{5\\pi}{6}$', 'обе'],
        0,
      ),
      v('Сколько корней на $[-2\\pi;\\,0]$?', ['Три', 'Два', 'Четыре'], 0),
    ],
  }),
  ur({
    id: 'z19-03',
    iz: 'авторская',
    uravnenie: '\\operatorname{tg}x\\cdot\\log_5(2\\sin x)=0',
    f: (x) => tg(x) * lg(5, 2 * sin(x)),
    /* Произведение $\operatorname{tg}x\cdot\log_5(2\sin x)$ стремится к нулю у
       границы $\sin x\to0^+$ — численный поиск корней отступает на $10^{-3}$. */
    odz: (x) => sin(x) > 1e-3 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(1, 6)), s(u(5, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['log-mnozh'],
    reshenie: [
      'ОДЗ: $\\sin x>0$ (логарифм) и $\\cos x\\ne0$ (тангенс).',
      '$\\operatorname{tg}x=0$ означает $\\sin x=0$ — вне ОДЗ, логарифма нуля нет.',
      '$\\log_5(2\\sin x)=0\\ \\Leftrightarrow\\ \\sin x=\\dfrac{1}{2}$: $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$; косинус там не ноль.',
    ],
    podskazki: [
      v(
        'Корни $\\operatorname{tg}x=0$',
        ['вне ОДЗ', 'подходят'],
        0,
        'В этих точках $\\sin x=0$ — логарифм не определён.',
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z19-04',
    iz: 'авторская',
    uravnenie: '\\dfrac{2\\sin^2x-\\sin x}{\\log_3(\\cos x+1)}=0',
    f: (x) => (2 * sin(x) ** 2 - sin(x)) / lg(3, cos(x) + 1),
    odz: (x) => cos(x) + 1 > 1e-9 && Math.abs(cos(x)) > 1e-3,
    serii: [s(u(0)), s(u(1, 6)), s(u(5, 6))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['log-mnozh'],
    reshenie: [
      'Знаменатель: логарифм определён ($\\cos x+1>0$, то есть $\\cos x\\ne-1$) и не равен нулю ($\\cos x+1\\ne1$, то есть $\\cos x\\ne0$).',
      'Числитель: $\\sin x(2\\sin x-1)=0$.',
      '$\\sin x=0$: точки $0$ и $\\pi$; в $\\pi$ косинус $-1$ — не подходит. Остаётся $x=2\\pi k$.',
      '$\\sin x=\\dfrac{1}{2}$: $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$ — косинус там $\\pm\\dfrac{\\sqrt{3}}{2}$, условия выполнены.',
    ],
    podskazki: [
      v(
        'Логарифм в знаменателе не равен нулю, когда',
        ['$\\cos x\\ne0$', '$\\cos x\\ne1$', '$\\cos x\\ne-1$'],
        0,
      ),
      v('Точка $x=\\pi$', ['не подходит: $\\cos x+1=0$', 'подходит'], 0),
      v('Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?', ['Два', 'Три', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z19-05',
    iz: 'авторская',
    uravnenie: '\\left(\\sqrt{3}\\operatorname{tg}x+1\\right)\\log_2(-\\cos x)=0',
    f: (x) => (sqrt(3) * tg(x) + 1) * lg(2, -cos(x)),
    odz: (x) => -cos(x) > 0,
    serii: [s(u(5, 6)), s(u(1))],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['log-mnozh'],
    reshenie: [
      'ОДЗ: $-\\cos x>0$, то есть $\\cos x<0$ — тангенс при этом определён.',
      '$\\log_2(-\\cos x)=0\\ \\Leftrightarrow\\ \\cos x=-1$: $x=\\pi+2\\pi k$.',
      '$\\operatorname{tg}x=-\\dfrac{1}{\\sqrt{3}}$: точки $-\\dfrac{\\pi}{6}$ и $\\dfrac{5\\pi}{6}$; косинус отрицателен во второй: $x=\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Подходящая точка $\\operatorname{tg}x=-\\dfrac{1}{\\sqrt{3}}$:',
        ['$\\dfrac{5\\pi}{6}$', '$-\\dfrac{\\pi}{6}$', 'обе'],
        0,
      ),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z19-06',
    iz: 'авторская',
    uravnenie: '\\cos 2x\\cdot\\log_5(\\sin x)=0',
    f: (x) => cos(2 * x) * lg(5, sin(x)),
    odz: (x) => sin(x) > 0,
    serii: [s(u(1, 4)), s(u(3, 4)), s(u(1, 2))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['log-mnozh', 'argument'],
    reshenie: [
      'ОДЗ: $\\sin x>0$ — верхняя половина окружности без концов.',
      '$\\log_5(\\sin x)=0\\ \\Leftrightarrow\\ \\sin x=1$: $x=\\dfrac{\\pi}{2}+2\\pi k$.',
      '$\\cos 2x=0\\ \\Leftrightarrow\\ x=\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}$ — четыре точки; в верхней половине $\\dfrac{\\pi}{4}$ и $\\dfrac{3\\pi}{4}$.',
    ],
    podskazki: [
      v('Сколько точек $\\cos 2x=0$ в верхней половине?', ['Две', 'Четыре', 'Одна'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z19-07',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\log_3\\left(2\\sin^2x\\right)}{\\operatorname{tg}x}=0',
    f: (x) => lg(3, 2 * sin(x) ** 2) / tg(x),
    odz: (x) => sin(x) ** 2 > 1e-9 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(1, 4), 1, 2)],
    promezhutok: otrezok(u(-1), u(0)),
    otbor: 'nerav',
    metody: ['log-mnozh', 'obedinenie'],
    reshenie: [
      'Знаменатель: тангенс определён и не ноль, $\\sin x\\ne0$ и $\\cos x\\ne0$. Это же даёт ОДЗ логарифма $2\\sin^2x>0$.',
      'Числитель: $\\log_3(2\\sin^2x)=0\\ \\Leftrightarrow\\ \\sin^2x=\\dfrac{1}{2}$ — четыре точки $\\pm\\dfrac{\\pi}{4}$, $\\pm\\dfrac{3\\pi}{4}$, тангенс там $\\pm1$.',
      'Объединяем: $x=\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}$.',
    ],
    podskazki: [
      v(
        '$\\log_3(2\\sin^2x)=0$, когда',
        ['$\\sin^2x=\\dfrac{1}{2}$', '$\\sin^2x=0$', '$\\sin^2x=\\dfrac{3}{2}$'],
        0,
      ),
      v('Сколько корней на $[-\\pi;\\,0]$?', ['Два', 'Один', 'Четыре'], 0),
    ],
  }),
  ur({
    id: 'z19-08',
    iz: 'авторская',
    uravnenie: '\\cos x\\cdot\\log_2(\\operatorname{tg}x)=0',
    f: (x) => cos(x) * lg(2, tg(x)),
    odz: (x) => tg(x) > 0 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(1, 4), 1)],
    promezhutok: otrezok(u(3, 2), u(3)),
    otbor: 'krug',
    metody: ['log-mnozh'],
    reshenie: [
      'ОДЗ: $\\operatorname{tg}x>0$ — значит, $\\cos x\\ne0$, и первый множитель нулём быть не может.',
      '$\\log_2(\\operatorname{tg}x)=0\\ \\Leftrightarrow\\ \\operatorname{tg}x=1$: $x=\\dfrac{\\pi}{4}+\\pi k$.',
    ],
    podskazki: [
      v('Корни $\\cos x=0$', ['вне ОДЗ: там нет тангенса', 'подходят'], 0),
      v(
        'Сколько корней на $\\left[\\dfrac{3\\pi}{2};\\,3\\pi\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z19-09',
    iz: 'авторская',
    uravnenie: '\\left(2\\sin x-\\sqrt{3}\\right)\\log_7(-\\operatorname{tg}x)=0',
    f: (x) => (2 * sin(x) - sqrt(3)) * lg(7, -tg(x)),
    odz: (x) => -tg(x) > 0 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(2, 3)), s(u(-1, 4), 1)],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['log-mnozh'],
    reshenie: [
      'ОДЗ: $\\operatorname{tg}x<0$ — II и IV четверти без концов.',
      '$\\log_7(-\\operatorname{tg}x)=0\\ \\Leftrightarrow\\ \\operatorname{tg}x=-1$: $x=-\\dfrac{\\pi}{4}+\\pi k$.',
      '$\\sin x=\\dfrac{\\sqrt{3}}{2}$: точки $\\dfrac{\\pi}{3}$ (тангенс положителен) и $\\dfrac{2\\pi}{3}$ (отрицателен). Остаётся $x=\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('Где $\\operatorname{tg}x<0$?', ['Во II и IV четвертях', 'В I и III', 'Во II и III'], 0),
      v(
        'Подходящая точка $\\sin x=\\dfrac{\\sqrt{3}}{2}$:',
        ['$\\dfrac{2\\pi}{3}$', '$\\dfrac{\\pi}{3}$', 'обе'],
        0,
      ),
      v('Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?', ['Один', 'Два', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z19-10',
    iz: 'авторская',
    uravnenie: '\\log_2\\left(4\\cos^2x\\right)\\cdot\\sqrt{\\sin x}=0',
    f: (x) => lg(2, 4 * cos(x) ** 2) * rt(sin(x)),
    odz: (x) => sin(x) >= -1e-9 && cos(x) ** 2 > 1e-9,
    serii: [s(u(0), 1), s(u(1, 3)), s(u(2, 3))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['log-mnozh', 'koren-mnozh'],
    reshenie: [
      'ОДЗ: $\\cos x\\ne0$ (логарифм) и $\\sin x\\ge0$ (корень).',
      '$\\sqrt{\\sin x}=0$: $x=\\pi k$, там $\\cos^2x=1$ — логарифм определён.',
      '$\\log_2(4\\cos^2x)=0\\ \\Leftrightarrow\\ \\cos^2x=\\dfrac{1}{4}$: точки $\\pm\\dfrac{\\pi}{3}$, $\\pm\\dfrac{2\\pi}{3}$; при $\\sin x\\ge0$ — $\\dfrac{\\pi}{3}$ и $\\dfrac{2\\pi}{3}$.',
    ],
    podskazki: [
      v('Корни $\\sin x=0$', ['подходят: логарифм там определён', 'вне ОДЗ'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Четыре', 'Три', 'Два'],
        0,
      ),
    ],
  }),
];
