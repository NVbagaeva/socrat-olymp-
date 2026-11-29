/**
 * Блок 17 «Корень равен выражению»: $\sqrt{f}=g\ \Leftrightarrow\
 * \left\{f=g^2,\ g\ge0\right\}$ и $\sqrt{f}=\sqrt{g}\ \Leftrightarrow\
 * \left\{f=g,\ g\ge0\right\}$. Возводим в квадрат только вместе с
 * условием на знак — иначе появляются посторонние корни. ОДЗ
 * $f\ge0$ отдельно не пишем: она следует из $f=g^2$.
 */

import { cos, otrezok, s, sin, sqrt, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const E = 1e-9;
/** Корень с запасом на погрешность: $1-\sin\dfrac{\pi}{2}$ может выйти $-10^{-16}$. */
const rt = (y: number): number => sqrt(Math.max(0, y));

const PEREHOD = [
  '$\\left\\{\\begin{aligned}&f=g^2,\\\\&g\\ge0\\end{aligned}\\right.$',
  '$f=g^2$',
  '$\\left\\{\\begin{aligned}&f=g^2,\\\\&f\\ge0\\end{aligned}\\right.$',
];

export const ZADACHI_17: Zadacha14[] = [
  ur({
    id: 'z17-01',
    iz: 'авторская',
    uravnenie: '\\sqrt{1-\\sin x}=\\cos x',
    f: (x) => rt(1 - sin(x)) - cos(x),
    odz: (x) => 1 - sin(x) >= -E,
    serii: [s(u(0)), s(u(1, 2))],
    promezhutok: otrezok(u(-5, 2), u(-1)),
    otbor: 'krug',
    metody: ['koren-kvadrat', 'otbor-krug'],
    reshenie: [
      'Арифметический корень неотрицателен, поэтому и правая часть должна быть неотрицательна. Возводим в квадрат **вместе с этим условием**: $\\sqrt{f}=g\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g^2,\\\\&g\\ge0.\\end{aligned}\\right.$ Условие $f\\ge0$ писать не нужно: $f=g^2$ и так неотрицательно.',
      '$\\left\\{\\begin{aligned}&1-\\sin x=\\cos^2x,\\\\&\\cos x\\ge0.\\end{aligned}\\right.$ Заменяем $\\cos^2x=1-\\sin^2x$: $1-\\sin x=1-\\sin^2x\\ \\Leftrightarrow\\ \\sin x(\\sin x-1)=0$.',
      '$\\sin x=0$: точки $0$ и $\\pi$. Условию $\\cos x\\ge0$ отвечает только $0$: $x=2\\pi k$. В точке $\\pi$ слева $1$, справа $-1$ — посторонний корень, он появился бы без условия.',
      '$\\sin x=1$: $x=\\dfrac{\\pi}{2}+2\\pi k$, там $\\cos x=0\\ge0$ — подходит.',
    ],
    podskazki: [
      v('$\\sqrt{f}=g$ равносильно', PEREHOD, 0, 'Без $g\\ge0$ появятся посторонние корни.'),
      v(
        'После замены $\\cos^2x=1-\\sin^2x$:',
        ['$\\sin x(\\sin x-1)=0$', '$\\sin x(\\sin x+1)=0$', '$\\sin^2x=1$'],
        0,
      ),
      v('Точка $x=\\pi$', ['посторонняя: $\\cos\\pi<0$', 'корень'], 0),
      v(
        'Сколько корней на $\\left[-\\dfrac{5\\pi}{2};\\,-\\pi\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z17-02',
    iz: 'авторская',
    uravnenie: '\\sqrt{1+\\cos x}=\\sin x',
    f: (x) => rt(1 + cos(x)) - sin(x),
    odz: (x) => 1 + cos(x) >= -E,
    serii: [s(u(1, 2)), s(u(1))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'nerav',
    metody: ['koren-kvadrat'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&1+\\cos x=\\sin^2x,\\\\&\\sin x\\ge0.\\end{aligned}\\right.$ Заменяем $\\sin^2x=1-\\cos^2x$: $\\cos^2x+\\cos x=0\\ \\Leftrightarrow\\ \\cos x(\\cos x+1)=0$.',
      '$\\cos x=0$ при $\\sin x\\ge0$: только $x=\\dfrac{\\pi}{2}+2\\pi k$.',
      '$\\cos x=-1$: $x=\\pi+2\\pi k$, там $\\sin x=0$ — подходит.',
    ],
    podskazki: [
      v('Условие на знак:', ['$\\sin x\\ge0$', '$\\cos x\\ge-1$', '$\\sin x>0$'], 0),
      v(
        'Из точек $\\cos x=0$ остаётся',
        ['$\\dfrac{\\pi}{2}+2\\pi k$', '$-\\dfrac{\\pi}{2}+2\\pi k$', 'обе'],
        0,
      ),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z17-03',
    iz: 'авторская',
    uravnenie: '\\sqrt{\\sin x}=\\sqrt{\\cos x}',
    f: (x) => rt(sin(x)) - rt(cos(x)),
    odz: (x) => sin(x) >= -E && cos(x) >= -E,
    serii: [s(u(1, 4))],
    promezhutok: otrezok(u(-4), u(-2)),
    otbor: 'nerav',
    metody: ['koren-kvadrat'],
    reshenie: [
      'Корень равен корню: $\\sqrt{f}=\\sqrt{g}\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g,\\\\&g\\ge0.\\end{aligned}\\right.$ Второе подкоренное неотрицательно — значит, и первое, ведь они равны.',
      '$\\left\\{\\begin{aligned}&\\sin x=\\cos x,\\\\&\\cos x\\ge0.\\end{aligned}\\right.$ При $\\cos x=0$ было бы и $\\sin x=0$ — так не бывает, поэтому делим на $\\cos x$: $\\operatorname{tg}x=1$.',
      'Точки $\\dfrac{\\pi}{4}$ и $\\dfrac{5\\pi}{4}$; $\\cos x\\ge0$ только в первой: $x=\\dfrac{\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\sqrt{f}=\\sqrt{g}$ равносильно',
        ['$\\left\\{\\begin{aligned}&f=g,\\\\&g\\ge0\\end{aligned}\\right.$', '$f=g$', '$f=g^2$'],
        0,
      ),
      v(
        'Какая точка $\\operatorname{tg}x=1$ подходит?',
        ['$\\dfrac{\\pi}{4}$', '$\\dfrac{5\\pi}{4}$', 'обе'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z17-04',
    iz: 'авторская',
    uravnenie: '\\sqrt{1+\\sin x}=\\sqrt{2}\\cos x',
    f: (x) => rt(1 + sin(x)) - sqrt(2) * cos(x),
    odz: (x) => 1 + sin(x) >= -E,
    serii: [s(u(1, 6)), s(u(-1, 2))],
    promezhutok: otrezok(u(-1), u(3, 2)),
    otbor: 'krug',
    metody: ['koren-kvadrat', 'zamena'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&1+\\sin x=2\\cos^2x,\\\\&\\cos x\\ge0.\\end{aligned}\\right.$ $2\\cos^2x=2-2\\sin^2x$: $2\\sin^2x+\\sin x-1=0$.',
      'Замена $t=\\sin x$: $2t^2+t-1=0$, $t=\\dfrac{1}{2}$ или $t=-1$.',
      '$\\sin x=\\dfrac{1}{2}$ при $\\cos x\\ge0$: $x=\\dfrac{\\pi}{6}+2\\pi k$ (точка $\\dfrac{5\\pi}{6}$ посторонняя). $\\sin x=-1$: $x=-\\dfrac{\\pi}{2}+2\\pi k$, $\\cos x=0$ — подходит.',
    ],
    podskazki: [
      v(
        'Квадратное уравнение относительно $\\sin x$:',
        ['$2t^2+t-1=0$', '$2t^2-t-1=0$', '$t^2+t-1=0$'],
        0,
      ),
      v('Точка $\\dfrac{5\\pi}{6}$', ['посторонняя: $\\cos x<0$', 'корень'], 0),
      v(
        'Сколько корней на $\\left[-\\pi;\\,\\dfrac{3\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z17-05',
    iz: 'авторская',
    uravnenie: '\\sqrt{\\cos 2x}=\\cos x',
    f: (x) => rt(cos(2 * x)) - cos(x),
    odz: (x) => cos(2 * x) >= -E,
    serii: [s(u(0))],
    promezhutok: otrezok(u(1), u(7, 2)),
    otbor: 'nerav',
    metody: ['koren-kvadrat', 'dvoynoy'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&\\cos 2x=\\cos^2x,\\\\&\\cos x\\ge0.\\end{aligned}\\right.$ $\\cos 2x=2\\cos^2x-1$, поэтому $\\cos^2x=1$, $\\cos x=\\pm1$.',
      'Условию $\\cos x\\ge0$ отвечает $\\cos x=1$: $x=2\\pi k$. При $\\cos x=-1$ слева $1$, справа $-1$ — посторонний корень.',
    ],
    podskazki: [
      v(
        'Какую формулу $\\cos 2x$ взять?',
        ['$2\\cos^2x-1$', '$1-2\\sin^2x$', '$\\cos^2x-\\sin^2x$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z17-06',
    iz: 'авторская',
    uravnenie: '\\sqrt{5\\cos x-\\cos 2x}=-2\\sin x',
    f: (x) => rt(5 * cos(x) - cos(2 * x)) + 2 * sin(x),
    odz: (x) => 5 * cos(x) - cos(2 * x) >= -E,
    serii: [s(u(-1, 3))],
    promezhutok: otrezok(u(3, 2), u(4)),
    otbor: 'krug',
    metody: ['koren-kvadrat', 'zamena'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&5\\cos x-\\cos 2x=4\\sin^2x,\\\\&-2\\sin x\\ge0.\\end{aligned}\\right.$ Всё через косинус: $5\\cos x-2\\cos^2x+1=4-4\\cos^2x$, то есть $2\\cos^2x+5\\cos x-3=0$.',
      '$\\cos x=\\dfrac{1}{2}$ или $\\cos x=-3$ (не бывает). Точки $\\pm\\dfrac{\\pi}{3}$; условие $\\sin x\\le0$ оставляет $x=-\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('Условие на знак:', ['$\\sin x\\le0$', '$\\sin x\\ge0$', '$\\cos x\\ge0$'], 0),
      v(
        'Квадратное уравнение относительно $\\cos x$:',
        ['$2t^2+5t-3=0$', '$2t^2-5t+3=0$', '$t^2+5t-3=0$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\dfrac{3\\pi}{2};\\,4\\pi\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z17-07',
    iz: 'авторская',
    uravnenie: '\\sqrt{3\\sin x+\\cos 2x}=-\\cos x',
    f: (x) => rt(3 * sin(x) + cos(2 * x)) + cos(x),
    odz: (x) => 3 * sin(x) + cos(2 * x) >= -E,
    serii: [s(u(1))],
    promezhutok: otrezok(u(-3), u(-1, 2)),
    otbor: 'nerav',
    metody: ['koren-kvadrat', 'dvoynoy'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&3\\sin x+\\cos 2x=\\cos^2x,\\\\&\\cos x\\le0.\\end{aligned}\\right.$ $\\cos 2x=1-2\\sin^2x$, $\\cos^2x=1-\\sin^2x$: $\\sin^2x-3\\sin x=0$.',
      '$\\sin x=3$ не бывает, $\\sin x=0$: точки $0$ и $\\pi$. Условие $\\cos x\\le0$ оставляет $x=\\pi+2\\pi k$.',
    ],
    podskazki: [
      v(
        'После упрощения:',
        ['$\\sin x(\\sin x-3)=0$', '$\\sin x(\\sin x+3)=0$', '$\\sin^2x=3$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z17-08',
    iz: 'авторская',
    uravnenie: '\\sqrt{-3\\cos x}=\\sqrt{2}\\sin x',
    f: (x) => rt(-3 * cos(x)) - sqrt(2) * sin(x),
    odz: (x) => -cos(x) >= -E,
    serii: [s(u(2, 3))],
    promezhutok: otrezok(u(-2), u(0)),
    otbor: 'krug',
    metody: ['koren-kvadrat', 'zamena'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&-3\\cos x=2\\sin^2x,\\\\&\\sin x\\ge0.\\end{aligned}\\right.$ $2\\sin^2x=2-2\\cos^2x$: $2\\cos^2x-3\\cos x-2=0$.',
      '$\\cos x=-\\dfrac{1}{2}$ или $\\cos x=2$ (не бывает). Точки $\\pm\\dfrac{2\\pi}{3}$; при $\\sin x\\ge0$ остаётся $x=\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Корни относительно $\\cos x$:',
        ['$-\\dfrac{1}{2}$ и $2$', '$\\dfrac{1}{2}$ и $-2$', '$-\\dfrac{1}{2}$ и $-2$'],
        0,
      ),
      v('Сколько корней на $[-2\\pi;\\,0]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z17-09',
    iz: 'авторская',
    uravnenie: '\\sqrt{\\cos 2x}=\\sqrt{-\\sin x}',
    f: (x) => rt(cos(2 * x)) - rt(-sin(x)),
    odz: (x) => cos(2 * x) >= -E && -sin(x) >= -E,
    serii: [s(u(-1, 6)), s(u(-5, 6))],
    promezhutok: otrezok(u(1), u(3)),
    otbor: 'krug',
    metody: ['koren-kvadrat', 'dvoynoy', 'zamena'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&\\cos 2x=-\\sin x,\\\\&-\\sin x\\ge0.\\end{aligned}\\right.$ $1-2\\sin^2x=-\\sin x\\ \\Leftrightarrow\\ 2\\sin^2x-\\sin x-1=0$.',
      '$\\sin x=1$ или $\\sin x=-\\dfrac{1}{2}$. Условию $\\sin x\\le0$ отвечает только $\\sin x=-\\dfrac{1}{2}$.',
      '$x=-\\dfrac{\\pi}{6}+2\\pi k$ или $x=-\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Условие на знак — к какому подкоренному?',
        ['$-\\sin x\\ge0$', '$\\cos 2x\\ge0$', 'к обоим сразу'],
        0,
        'Хватит одного: подкоренные равны.',
      ),
      v('$\\sin x=1$', ['посторонний', 'подходит'], 0),
      v('Сколько корней на $[\\pi;\\,3\\pi]$?', ['Два', 'Четыре', 'Один'], 0),
    ],
  }),
  ur({
    id: 'z17-10',
    iz: 'авторская',
    uravnenie: '\\sqrt{3-\\cos 2x}=2\\sin x',
    f: (x) => rt(3 - cos(2 * x)) - 2 * sin(x),
    odz: () => true,
    serii: [s(u(1, 2))],
    promezhutok: otrezok(u(-5, 2), u(0)),
    otbor: 'nerav',
    metody: ['koren-kvadrat', 'dvoynoy'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&3-\\cos 2x=4\\sin^2x,\\\\&\\sin x\\ge0.\\end{aligned}\\right.$ $\\cos 2x=1-2\\sin^2x$: $2+2\\sin^2x=4\\sin^2x$, $\\sin^2x=1$.',
      '$\\sin x=\\pm1$, условие $\\sin x\\ge0$ оставляет $\\sin x=1$: $x=\\dfrac{\\pi}{2}+2\\pi k$.',
    ],
    podskazki: [
      v('После упрощения:', ['$\\sin^2x=1$', '$\\sin^2x=\\dfrac{1}{2}$', '$\\cos^2x=1$'], 0),
      v(
        'Сколько корней на $\\left[-\\dfrac{5\\pi}{2};\\,0\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
];
