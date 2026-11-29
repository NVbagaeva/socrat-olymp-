/**
 * Блок 22 «Комбинированные: дробь равна нулю». Решение — строго
 * равносильным переходом к системе: числитель равен нулю, знаменатель
 * определён и не равен нулю. Все условия знаменателя (тангенс, корень,
 * логарифм) — в одну систему, потом отбор на окружности.
 */

import { cos, otrezok, s, sin, sqrt, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const lg = (b: number, y: number): number => Math.log(y) / Math.log(b);
const rt = (y: number): number => sqrt(Math.max(0, y));

const DROB =
  'Дробь равна нулю тогда и только тогда, когда числитель равен нулю, а знаменатель определён и не равен нулю. Записываем равносильную систему:';

export const ZADACHI_22: Zadacha14[] = [
  ur({
    id: 'z22-01',
    iz: 'авторская',
    uravnenie: '\\dfrac{2\\sin^2x-\\sin x}{2\\cos x-\\sqrt{3}}=0',
    f: (x) => (2 * sin(x) ** 2 - sin(x)) / (2 * cos(x) - sqrt(3)),
    odz: (x) => Math.abs(2 * cos(x) - sqrt(3)) > 1e-6,
    serii: [s(u(0), 1), s(u(5, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'krug',
    metody: ['komb-drob', 'otbor-krug'],
    reshenie: [
      DROB +
        ' $\\dfrac{2\\sin^2x-\\sin x}{2\\cos x-\\sqrt{3}}=0\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&\\sin x(2\\sin x-1)=0,\\\\&\\cos x\\ne\\dfrac{\\sqrt{3}}{2}.\\end{aligned}\\right.$',
      'Первое уравнение: $\\sin x=0$ (точки $0$ и $\\pi$) или $\\sin x=\\dfrac{1}{2}$ (точки $\\dfrac{\\pi}{6}$ и $\\dfrac{5\\pi}{6}$).',
      'Условие $\\cos x\\ne\\dfrac{\\sqrt{3}}{2}$ выкалывает точки $\\pm\\dfrac{\\pi}{6}$. Из найденных выпадает $\\dfrac{\\pi}{6}$.',
      '$x=\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Равносильная система:',
        [
          'числитель $=0$, $\\cos x\\ne\\dfrac{\\sqrt{3}}{2}$',
          'только числитель $=0$',
          'числитель $=0$, $\\cos x=\\dfrac{\\sqrt{3}}{2}$',
        ],
        0,
      ),
      v('Какая точка выпадает?', ['$\\dfrac{\\pi}{6}$', '$\\dfrac{5\\pi}{6}$', '$\\pi$'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z22-02',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\cos 2x+\\cos x}{\\sin x}=0',
    f: (x) => (cos(2 * x) + cos(x)) / sin(x),
    odz: (x) => Math.abs(sin(x)) > 1e-3,
    serii: [s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'nerav',
    metody: ['komb-drob', 'dvoynoy'],
    reshenie: [
      DROB +
        ' $\\left\\{\\begin{aligned}&\\cos 2x+\\cos x=0,\\\\&\\sin x\\ne0.\\end{aligned}\\right.$',
      '$2\\cos^2x+\\cos x-1=0\\ \\Leftrightarrow\\ (2\\cos x-1)(\\cos x+1)=0$: $\\cos x=\\dfrac{1}{2}$ или $\\cos x=-1$.',
      '$\\cos x=-1$ даёт $\\sin x=0$ — противоречит системе. Остаётся $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$ (там $\\sin x\\ne0$).',
    ],
    podskazki: [
      v('Корень $\\cos x=-1$', ['не подходит: $\\sin x=0$', 'подходит'], 0),
      v('Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?', ['Два', 'Три', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z22-03',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\sin 2x}{1+\\cos x}=0',
    f: (x) => sin(2 * x) / (1 + cos(x)),
    odz: (x) => 1 + cos(x) > 1e-3,
    serii: [s(u(0)), s(u(1, 2), 1)],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'krug',
    metody: ['komb-drob', 'dvoynoy'],
    reshenie: [
      DROB +
        ' $\\left\\{\\begin{aligned}&2\\sin x\\cos x=0,\\\\&\\cos x\\ne-1.\\end{aligned}\\right.$',
      '$\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$ — условие выполнено.',
      '$\\sin x=0$: точки $0$ и $\\pi$; в точке $\\pi$ косинус $-1$, она выпадает. Остаётся $x=2\\pi k$.',
    ],
    podskazki: [
      v('Из точек $\\sin x=0$ остаётся', ['$2\\pi k$', '$\\pi k$', '$\\pi+2\\pi k$'], 0),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z22-04',
    iz: 'авторская',
    uravnenie: '\\dfrac{2\\cos^2x+\\sin x-1}{\\operatorname{tg}x-1}=0',
    f: (x) => (2 * cos(x) ** 2 + sin(x) - 1) / (tg(x) - 1),
    /* У точки $\frac{\pi}{2}$ (вне ОДЗ) дробь стремится к нулю: числитель
       обнуляется, тангенс уходит в бесконечность — численный поиск корней
       отступает от неё на $10^{-2}$. */
    odz: (x) => Math.abs(cos(x)) > 1e-2 && Math.abs(tg(x) - 1) > 1e-6,
    serii: [s(u(-1, 6)), s(u(-5, 6))],
    promezhutok: otrezok(u(1), u(3)),
    otbor: 'krug',
    metody: ['komb-drob', 'zamena'],
    reshenie: [
      DROB +
        ' $\\left\\{\\begin{aligned}&2\\cos^2x+\\sin x-1=0,\\\\&\\cos x\\ne0,\\\\&\\operatorname{tg}x\\ne1.\\end{aligned}\\right.$ Условие $\\cos x\\ne0$ — чтобы существовал тангенс.',
      '$2-2\\sin^2x+\\sin x-1=0\\ \\Leftrightarrow\\ 2\\sin^2x-\\sin x-1=0$: $\\sin x=1$ или $\\sin x=-\\dfrac{1}{2}$.',
      '$\\sin x=1$ даёт $\\cos x=0$ — выпадает. $\\sin x=-\\dfrac{1}{2}$: точки $-\\dfrac{\\pi}{6}$ и $-\\dfrac{5\\pi}{6}$, тангенс там $\\mp\\dfrac{1}{\\sqrt{3}}\\ne1$.',
    ],
    podskazki: [
      v(
        'Сколько условий в системе?',
        ['Три', 'Два', 'Одно'],
        0,
        'Числитель, существование тангенса, знаменатель не ноль.',
      ),
      v('Корень $\\sin x=1$', ['выпадает: $\\cos x=0$', 'подходит'], 0),
      v('Сколько корней на $[\\pi;\\,3\\pi]$?', ['Два', 'Один', 'Три'], 0),
    ],
  }),
  ur({
    id: 'z22-05',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\operatorname{tg}^2x-3}{2\\sin x+\\sqrt{3}}=0',
    f: (x) => (tg(x) ** 2 - 3) / (2 * sin(x) + sqrt(3)),
    odz: (x) => Math.abs(cos(x)) > 1e-6 && Math.abs(2 * sin(x) + sqrt(3)) > 1e-3,
    serii: [s(u(1, 3)), s(u(2, 3))],
    promezhutok: otrezok(u(-2), u(0)),
    otbor: 'krug',
    metody: ['komb-drob'],
    reshenie: [
      DROB +
        ' $\\left\\{\\begin{aligned}&\\operatorname{tg}^2x=3,\\\\&\\cos x\\ne0,\\\\&\\sin x\\ne-\\dfrac{\\sqrt{3}}{2}.\\end{aligned}\\right.$',
      '$\\operatorname{tg}x=\\pm\\sqrt{3}$: точки $\\dfrac{\\pi}{3}$, $\\dfrac{2\\pi}{3}$, $\\dfrac{4\\pi}{3}$, $\\dfrac{5\\pi}{3}$.',
      'В $\\dfrac{4\\pi}{3}$ и $\\dfrac{5\\pi}{3}$ синус равен $-\\dfrac{\\sqrt{3}}{2}$ — выпадают. Остаются $x=\\dfrac{\\pi}{3}+2\\pi k$, $x=\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Какие точки выпадают?',
        [
          '$\\dfrac{4\\pi}{3}$ и $\\dfrac{5\\pi}{3}$',
          '$\\dfrac{\\pi}{3}$ и $\\dfrac{2\\pi}{3}$',
          'никакие',
        ],
        0,
      ),
      v('Сколько корней на $[-2\\pi;\\,0]$?', ['Два', 'Четыре', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z22-06',
    iz: 'курс, том 2, ч. 1, №34 (отложенная задача главы) — промежуток свой',
    uravnenie: '\\dfrac{9^{\\sin 2x}-3^{2\\sqrt{2}\\sin x}}{\\sqrt{2\\sin x}}=0',
    f: (x) => (9 ** sin(2 * x) - 3 ** (2 * sqrt(2) * sin(x))) / rt(2 * sin(x)),
    odz: (x) => sin(x) > 1e-3,
    serii: [s(u(1, 4))],
    promezhutok: otrezok(u(-4), u(-2)),
    otbor: 'nerav',
    metody: ['komb-drob', 'pokaz-osnovanie'],
    reshenie: [
      DROB +
        ' корень в знаменателе определён и не ноль, то есть $2\\sin x>0$: $\\left\\{\\begin{aligned}&9^{\\sin 2x}=3^{2\\sqrt{2}\\sin x},\\\\&\\sin x>0.\\end{aligned}\\right.$',
      'Основание $3$: $3^{2\\sin 2x}=3^{2\\sqrt{2}\\sin x}\\ \\Leftrightarrow\\ \\sin 2x=\\sqrt{2}\\sin x\\ \\Leftrightarrow\\ \\sin x\\left(2\\cos x-\\sqrt{2}\\right)=0$.',
      'С условием $\\sin x>0$: $\\sin x=0$ выпадает, $\\cos x=\\dfrac{\\sqrt{2}}{2}$ при $\\sin x>0$ — точка $\\dfrac{\\pi}{4}$. $x=\\dfrac{\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v('Условие на знаменатель:', ['$\\sin x>0$', '$\\sin x\\ge0$', '$\\sin x\\ne0$'], 0),
      v('$9^{\\sin 2x}=$', ['$3^{2\\sin 2x}$', '$3^{\\sin 4x}$', '$3^{\\sin^2 2x}$'], 0),
      v('Сколько корней на $[-4\\pi;\\,-2\\pi]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z22-07',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\sin x+\\cos x}{\\log_2(\\sin x)}=0',
    f: (x) => (sin(x) + cos(x)) / lg(2, sin(x)),
    odz: (x) => sin(x) > 0 && Math.abs(sin(x) - 1) > 1e-3,
    serii: [s(u(3, 4))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['komb-drob', 'log-mnozh'],
    reshenie: [
      DROB +
        ' логарифм определён ($\\sin x>0$) и не ноль ($\\sin x\\ne1$): $\\left\\{\\begin{aligned}&\\sin x+\\cos x=0,\\\\&\\sin x>0,\\\\&\\sin x\\ne1.\\end{aligned}\\right.$',
      '$\\cos x\\ne0$ (иначе и $\\sin x=0$), делим: $\\operatorname{tg}x=-1$, точки $-\\dfrac{\\pi}{4}$ и $\\dfrac{3\\pi}{4}$.',
      'Синус положителен только в $\\dfrac{3\\pi}{4}$, там $\\sin x=\\dfrac{\\sqrt{2}}{2}\\ne1$. $x=\\dfrac{3\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Логарифм в знаменателе не ноль, когда',
        ['$\\sin x\\ne1$', '$\\sin x\\ne0$', '$\\sin x\\ne-1$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z22-08',
    iz: 'авторская',
    uravnenie: '\\dfrac{2\\sin x-1}{\\sqrt{\\operatorname{tg}x}}=0',
    f: (x) => (2 * sin(x) - 1) / rt(tg(x)),
    odz: (x) => tg(x) > 1e-3 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(1, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['komb-drob', 'koren-mnozh'],
    reshenie: [
      DROB +
        ' корень в знаменателе положителен: $\\left\\{\\begin{aligned}&\\sin x=\\dfrac{1}{2},\\\\&\\operatorname{tg}x>0.\\end{aligned}\\right.$',
      'Точки $\\dfrac{\\pi}{6}$ (тангенс $\\dfrac{1}{\\sqrt{3}}>0$) и $\\dfrac{5\\pi}{6}$ (тангенс отрицателен). $x=\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('Какая точка подходит?', ['$\\dfrac{\\pi}{6}$', '$\\dfrac{5\\pi}{6}$', 'обе'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z22-09',
    iz: 'авторская',
    uravnenie: '\\dfrac{4^{\\cos x}-2}{\\sin x}=0',
    f: (x) => (4 ** cos(x) - 2) / sin(x),
    odz: (x) => Math.abs(sin(x)) > 1e-3,
    serii: [s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['komb-drob', 'pokaz-osnovanie'],
    reshenie: [
      DROB + ' $\\left\\{\\begin{aligned}&4^{\\cos x}=2,\\\\&\\sin x\\ne0.\\end{aligned}\\right.$',
      '$2^{2\\cos x}=2^1$: $\\cos x=\\dfrac{1}{2}$, точки $\\pm\\dfrac{\\pi}{3}$ — синус там не ноль. $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$4^{\\cos x}=2$ означает',
        ['$\\cos x=\\dfrac{1}{2}$', '$\\cos x=2$', '$\\cos x=\\dfrac{1}{4}$'],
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
    id: 'z22-10',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\cos x\\left(2\\sin x+\\sqrt{2}\\right)}{\\sqrt{-\\cos x}}=0',
    f: (x) => (cos(x) * (2 * sin(x) + sqrt(2))) / rt(-cos(x)),
    odz: (x) => -cos(x) > 1e-3,
    serii: [s(u(5, 4))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['komb-drob', 'koren-mnozh'],
    reshenie: [
      DROB +
        ' $\\left\\{\\begin{aligned}&\\cos x\\left(2\\sin x+\\sqrt{2}\\right)=0,\\\\&\\cos x<0.\\end{aligned}\\right.$',
      '$\\cos x=0$ противоречит $\\cos x<0$. $\\sin x=-\\dfrac{\\sqrt{2}}{2}$: точки $-\\dfrac{\\pi}{4}$ и $\\dfrac{5\\pi}{4}$, косинус отрицателен во второй.',
      '$x=\\dfrac{5\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v('Корни $\\cos x=0$', ['выпадают', 'подходят'], 0, 'Знаменатель в них обращается в ноль.'),
      v(
        'Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
];
