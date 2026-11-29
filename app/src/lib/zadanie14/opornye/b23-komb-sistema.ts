/**
 * Блок 23 «Комбинированные: несколько ограничений сразу». В уравнении
 * встречаются корень, логарифм, тангенс, показательная функция — у
 * каждой своё условие. Решение — строго равносильным переходом к
 * одной системе (или совокупности систем), где собраны все условия;
 * потом — отбор на окружности.
 */

import { cos, otrezok, s, sin, sqrt, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const lg = (b: number, y: number): number => Math.log(y) / Math.log(b);
const rt = (y: number): number => sqrt(Math.max(0, y));

export const ZADACHI_23: Zadacha14[] = [
  ur({
    id: 'z23-01',
    iz: 'авторская',
    uravnenie: '\\sqrt{\\sin x}\\cdot\\log_3(2\\cos x)=0',
    f: (x) => rt(sin(x)) * lg(3, 2 * cos(x)),
    odz: (x) => sin(x) >= -1e-9 && cos(x) > 0,
    serii: [s(u(0)), s(u(1, 3))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['komb-sistema', 'otbor-krug'],
    reshenie: [
      'Собираем все условия. Корень: $\\sin x\\ge0$. Логарифм: $2\\cos x>0$. Произведение равно нулю, когда один из множителей равен нулю, а другой определён:',
      '$\\sqrt{\\sin x}\\cdot\\log_3(2\\cos x)=0\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&\\left[\\begin{aligned}&\\sin x=0,\\\\&2\\cos x=1,\\end{aligned}\\right.\\\\&\\sin x\\ge0,\\\\&\\cos x>0.\\end{aligned}\\right.$',
      '$\\sin x=0$ при $\\cos x>0$: $x=2\\pi k$. $\\cos x=\\dfrac{1}{2}$ при $\\sin x\\ge0$: $x=\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Сколько условий-ограничений в системе?',
        ['Два: корень и логарифм', 'Одно', 'Ни одного'],
        0,
      ),
      v('Из точек $\\sin x=0$ остаётся', ['$2\\pi k$', '$\\pi k$', '$\\pi+2\\pi k$'], 0),
      v('Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?', ['Два', 'Один', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z23-02',
    iz: 'авторская',
    uravnenie: '\\log_2(\\sin x)=\\log_2\\left(-\\sqrt{3}\\cos x\\right)',
    f: (x) => lg(2, sin(x)) - lg(2, -sqrt(3) * cos(x)),
    odz: (x) => sin(x) > 0 && -cos(x) > 0,
    serii: [s(u(2, 3))],
    promezhutok: otrezok(u(-2), u(0)),
    otbor: 'krug',
    metody: ['komb-sistema', 'log-ravno'],
    reshenie: [
      '$\\log_2 f=\\log_2 g\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g,\\\\&f>0:\\end{aligned}\\right.$ $\\left\\{\\begin{aligned}&\\sin x=-\\sqrt{3}\\cos x,\\\\&\\sin x>0.\\end{aligned}\\right.$ Условие $-\\sqrt{3}\\cos x>0$ следует из равенства.',
      '$\\cos x\\ne0$ (иначе и $\\sin x=0$), делим: $\\operatorname{tg}x=-\\sqrt{3}$, точки $-\\dfrac{\\pi}{3}$ и $\\dfrac{2\\pi}{3}$.',
      'Синус положителен в $\\dfrac{2\\pi}{3}$: $x=\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('Какая точка подходит?', ['$\\dfrac{2\\pi}{3}$', '$-\\dfrac{\\pi}{3}$', 'обе'], 0),
      v('Сколько корней на $[-2\\pi;\\,0]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z23-03',
    iz: 'авторская',
    uravnenie: '\\left(\\log_2(\\sin x)+1\\right)\\sqrt{\\cos x}=0',
    f: (x) => (lg(2, sin(x)) + 1) * rt(cos(x)),
    odz: (x) => sin(x) > 0 && cos(x) >= -1e-9,
    serii: [s(u(1, 6)), s(u(1, 2))],
    promezhutok: otrezok(u(-2), u(0)),
    otbor: 'krug',
    metody: ['komb-sistema', 'log-mnozh', 'koren-mnozh'],
    reshenie: [
      'Условия: логарифм — $\\sin x>0$, корень — $\\cos x\\ge0$. $\\left\\{\\begin{aligned}&\\left[\\begin{aligned}&\\log_2(\\sin x)=-1,\\\\&\\cos x=0,\\end{aligned}\\right.\\\\&\\sin x>0,\\\\&\\cos x\\ge0.\\end{aligned}\\right.$',
      '$\\log_2(\\sin x)=-1\\ \\Leftrightarrow\\ \\sin x=\\dfrac{1}{2}$; при $\\cos x\\ge0$ — точка $\\dfrac{\\pi}{6}$.',
      '$\\cos x=0$ при $\\sin x>0$ — точка $\\dfrac{\\pi}{2}$. Ответ: $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{\\pi}{2}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\log_2(\\sin x)=-1$, когда',
        ['$\\sin x=\\dfrac{1}{2}$', '$\\sin x=-\\dfrac{1}{2}$', '$\\sin x=2$'],
        0,
      ),
      v(
        'Из точек $\\cos x=0$ остаётся',
        ['$\\dfrac{\\pi}{2}+2\\pi k$', '$-\\dfrac{\\pi}{2}+2\\pi k$', 'обе'],
        0,
      ),
      v('Сколько корней на $[-2\\pi;\\,0]$?', ['Два', 'Один', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z23-04',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\log_2(\\sin x+\\cos x)}{\\sqrt{\\sin x}}=0',
    f: (x) => lg(2, sin(x) + cos(x)) / rt(sin(x)),
    odz: (x) => sin(x) > 1e-3 && sin(x) + cos(x) > 0,
    serii: [s(u(1, 2))],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['komb-sistema', 'slozhenie'],
    reshenie: [
      'Числитель равен нулю, знаменатель определён и не ноль: $\\left\\{\\begin{aligned}&\\sin x+\\cos x=1,\\\\&\\sin x>0.\\end{aligned}\\right.$ Условие логарифма $\\sin x+\\cos x>0$ выполнено: эта сумма равна $1$.',
      '$\\sqrt{2}\\sin\\left(x+\\dfrac{\\pi}{4}\\right)=1$: $x+\\dfrac{\\pi}{4}=\\dfrac{\\pi}{4}+2\\pi k$ или $\\dfrac{3\\pi}{4}+2\\pi k$, то есть $x=2\\pi k$ или $x=\\dfrac{\\pi}{2}+2\\pi k$.',
      '$x=2\\pi k$ даёт $\\sin x=0$ — выпадает. Ответ: $x=\\dfrac{\\pi}{2}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Почему условие логарифма выполнено само?',
        ['Аргумент равен $1>0$', 'Синус положителен', 'Оно не нужно'],
        0,
      ),
      v('Корни $x=2\\pi k$', ['выпадают', 'подходят'], 0),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z23-05',
    iz: 'авторская',
    uravnenie: '3^{\\log_3(\\sin x)}=\\cos x',
    f: (x) => 3 ** lg(3, sin(x)) - cos(x),
    odz: (x) => sin(x) > 0,
    serii: [s(u(1, 4))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['komb-sistema', 'log-ravno'],
    reshenie: [
      'Ловушка: $3^{\\log_3 f}=f$ **только при $f>0$** — иначе логарифма нет. Равносильный переход: $3^{\\log_3(\\sin x)}=\\cos x\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&\\sin x=\\cos x,\\\\&\\sin x>0.\\end{aligned}\\right.$',
      '$\\operatorname{tg}x=1$ (делим на $\\cos x\\ne0$): точки $\\dfrac{\\pi}{4}$ и $\\dfrac{5\\pi}{4}$; синус положителен в первой.',
      '$x=\\dfrac{\\pi}{4}+2\\pi k$. Точка $\\dfrac{5\\pi}{4}$ посторонняя: там $\\sin x<0$ и левая часть не определена.',
    ],
    podskazki: [
      v('$3^{\\log_3 f}=f$', ['только при $f>0$', 'всегда'], 0),
      v('Точка $\\dfrac{5\\pi}{4}$', ['посторонняя', 'корень'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z23-06',
    iz: 'авторская',
    uravnenie: '\\log_3(\\cos 2x)\\cdot\\sqrt{\\sin x}=0',
    f: (x) => lg(3, cos(2 * x)) * rt(sin(x)),
    odz: (x) => cos(2 * x) > 1e-3 && sin(x) >= -1e-9,
    serii: [s(u(0), 1)],
    promezhutok: otrezok(u(-1), u(3, 2)),
    otbor: 'nerav',
    metody: ['komb-sistema'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&\\left[\\begin{aligned}&\\cos 2x=1,\\\\&\\sin x=0,\\end{aligned}\\right.\\\\&\\cos 2x>0,\\\\&\\sin x\\ge0.\\end{aligned}\\right.$',
      '$\\cos 2x=1\\ \\Leftrightarrow\\ x=\\pi k$; там $\\sin x=0$ — условия выполнены. $\\sin x=0$ даёт те же точки, и $\\cos 2x=1>0$.',
      '$x=\\pi k$.',
    ],
    podskazki: [
      v('$\\cos 2x=1$ при', ['$x=\\pi k$', '$x=2\\pi k$', '$x=\\dfrac{\\pi k}{2}$'], 0),
      v(
        'Сколько корней на $\\left[-\\pi;\\,\\dfrac{3\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z23-07',
    iz: 'авторская',
    uravnenie: '\\dfrac{9^{\\cos x}-3}{\\log_2(-\\sin x)}=0',
    f: (x) => (9 ** cos(x) - 3) / lg(2, -sin(x)),
    odz: (x) => -sin(x) > 0 && Math.abs(sin(x) + 1) > 1e-3,
    serii: [s(u(-1, 3))],
    promezhutok: otrezok(u(1), u(3)),
    otbor: 'krug',
    metody: ['komb-sistema', 'pokaz-osnovanie', 'log-mnozh'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&9^{\\cos x}=3,\\\\&-\\sin x>0,\\\\&-\\sin x\\ne1.\\end{aligned}\\right.$ Последнее — логарифм в знаменателе не ноль.',
      '$3^{2\\cos x}=3^1$: $\\cos x=\\dfrac{1}{2}$, точки $\\pm\\dfrac{\\pi}{3}$.',
      'Синус отрицателен в $-\\dfrac{\\pi}{3}$, там $\\sin x=-\\dfrac{\\sqrt{3}}{2}\\ne-1$. $x=-\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('Сколько условий у знаменателя?', ['Два: определён и не ноль', 'Одно', 'Ни одного'], 0),
      v('Сколько корней на $[\\pi;\\,3\\pi]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z23-08',
    iz: 'авторская',
    uravnenie: '\\log_2\\left(2\\sin^2x\\right)=\\log_2(-3\\cos x)',
    f: (x) => lg(2, 2 * sin(x) ** 2) - lg(2, -3 * cos(x)),
    odz: (x) => sin(x) ** 2 > 1e-9 && -cos(x) > 0,
    serii: [s(u(2, 3)), s(u(-2, 3))],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['komb-sistema', 'log-ravno', 'zamena'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&2\\sin^2x=-3\\cos x,\\\\&-3\\cos x>0.\\end{aligned}\\right.$ Условие ставим на правую часть — она проще.',
      '$2-2\\cos^2x+3\\cos x=0\\ \\Leftrightarrow\\ 2\\cos^2x-3\\cos x-2=0$: $\\cos x=-\\dfrac{1}{2}$ или $\\cos x=2$ (не бывает).',
      '$\\cos x=-\\dfrac{1}{2}<0$ — условие выполнено: $x=\\pm\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Корни относительно $\\cos x$:',
        ['$-\\dfrac{1}{2}$ и $2$', '$\\dfrac{1}{2}$ и $-2$', '$-\\dfrac{1}{2}$ и $-2$'],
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
    id: 'z23-09',
    iz: 'авторская',
    uravnenie: '\\sqrt{1-2\\cos x}\\cdot\\log_5\\left(\\operatorname{tg}^2x\\right)=0',
    f: (x) => rt(1 - 2 * cos(x)) * lg(5, tg(x) ** 2),
    odz: (x) => 1 - 2 * cos(x) >= -1e-9 && Math.abs(cos(x)) > 1e-6 && Math.abs(sin(x)) > 1e-3,
    serii: [s(u(1, 3)), s(u(-1, 3)), s(u(3, 4)), s(u(-3, 4))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['komb-sistema'],
    reshenie: [
      'Условия: корень — $1-2\\cos x\\ge0$; логарифм — $\\operatorname{tg}^2x>0$; тангенс — $\\cos x\\ne0$. $\\left\\{\\begin{aligned}&\\left[\\begin{aligned}&\\cos x=\\dfrac{1}{2},\\\\&\\operatorname{tg}^2x=1,\\end{aligned}\\right.\\\\&\\cos x\\le\\dfrac{1}{2},\\\\&\\operatorname{tg}x\\ne0,\\ \\cos x\\ne0.\\end{aligned}\\right.$',
      '$\\cos x=\\dfrac{1}{2}$: там $\\operatorname{tg}^2x=3>0$ — подходит, $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$.',
      '$\\operatorname{tg}^2x=1$: точки $\\pm\\dfrac{\\pi}{4}$, $\\pm\\dfrac{3\\pi}{4}$. Условию $\\cos x\\le\\dfrac{1}{2}$ отвечают только $\\pm\\dfrac{3\\pi}{4}$ (у $\\pm\\dfrac{\\pi}{4}$ косинус $\\dfrac{\\sqrt{2}}{2}>\\dfrac{1}{2}$).',
    ],
    podskazki: [
      v('Сколько ограничений в системе?', ['Три', 'Два', 'Одно'], 0),
      v('Точки $\\pm\\dfrac{\\pi}{4}$', ['выпадают: $\\cos x>\\dfrac{1}{2}$', 'подходят'], 0),
      v(
        'Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?',
        ['Три', 'Четыре', 'Два'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z23-10',
    iz: 'авторская',
    uravnenie: '\\dfrac{2^{\\sin x}-\\sqrt{2}}{\\log_3(\\operatorname{tg}x)}=0',
    f: (x) => (2 ** sin(x) - sqrt(2)) / lg(3, tg(x)),
    odz: (x) => tg(x) > 0 && Math.abs(tg(x) - 1) > 1e-3 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(1, 6))],
    promezhutok: otrezok(u(-2), u(0)),
    otbor: 'krug',
    metody: ['komb-sistema', 'pokaz-osnovanie'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&2^{\\sin x}=2^{\\frac{1}{2}},\\\\&\\operatorname{tg}x>0,\\\\&\\operatorname{tg}x\\ne1.\\end{aligned}\\right.$',
      '$\\sin x=\\dfrac{1}{2}$: точки $\\dfrac{\\pi}{6}$ (тангенс $\\dfrac{1}{\\sqrt{3}}$ — подходит) и $\\dfrac{5\\pi}{6}$ (тангенс отрицателен).',
      '$x=\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\sqrt{2}=$', ['$2^{\\frac{1}{2}}$', '$2^2$', '$2^{-\\frac{1}{2}}$'], 0),
      v('Сколько корней на $[-2\\pi;\\,0]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
];
