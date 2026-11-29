/**
 * Блок 18 «Логарифм равен числу или логарифму»: $\log_a f=c\
 * \Leftrightarrow\ f=a^c$ (ОДЗ выполнена сама), $\log_a f=\log_a g\
 * \Leftrightarrow\ \{f=g,\ g>0\}$, сумма логарифмов — только после
 * ОДЗ. Тригонометрия под логарифмом, отбор условий на окружности.
 */

import { cos, otrezok, PI, s, sin, sqrt, tg, u, ur, v } from '../dsl';
import type { Zadacha14 } from '../tipy';

const lg = (b: number, y: number): number => Math.log(y) / Math.log(b);

export const ZADACHI_18: Zadacha14[] = [
  ur({
    id: 'z18-01',
    iz: 'курс, том 2, ч. 1, №35 — промежуток свой',
    uravnenie: '\\log_3(\\sin 2x+\\cos(\\pi-x)+9)=2',
    f: (x) => lg(3, sin(2 * x) + cos(PI - x) + 9) - 2,
    odz: (x) => sin(2 * x) + cos(PI - x) + 9 > 0,
    serii: [s(u(1, 2), 1), s(u(1, 6)), s(u(5, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'krug',
    metody: ['log-ravno', 'privedenie', 'dvoynoy'],
    reshenie: [
      'По определению логарифма $\\log_a f=c\\ \\Leftrightarrow\\ f=a^c$. **Обоснование ОДЗ:** условие $f>0$ выполнено автоматически — в корнях уравнения $f=3^2=9$, а $9>0$. В части 2 это обоснование пишем обязательно, в части 1 его можно опустить.',
      'Формула приведения: $\\cos(\\pi-x)=-\\cos x$. Уравнение: $\\sin 2x-\\cos x+9=3^2\\ \\Leftrightarrow\\ \\sin 2x-\\cos x=0$.',
      '$2\\sin x\\cos x-\\cos x=0\\ \\Leftrightarrow\\ \\cos x(2\\sin x-1)=0$: $\\cos x=0$ или $\\sin x=\\dfrac{1}{2}$.',
      '$x=\\dfrac{\\pi}{2}+\\pi k$, $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        '$\\log_3 f=2$ равносильно',
        [
          '$f=9$',
          '$\\left\\{\\begin{aligned}&f=9,\\\\&f>0\\end{aligned}\\right.$ — и второе условие обязательно',
          '$f=6$',
        ],
        0,
        'Условие $f>0$ верно, но лишнее: $f=9$ и так положительно.',
      ),
      v('$\\cos(\\pi-x)=$', ['$-\\cos x$', '$\\cos x$', '$\\sin x$'], 0),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Четыре', 'Три', 'Два'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z18-02',
    iz: 'отложенная задача главы, промежуток свой',
    uravnenie: '\\log_2(\\sin 2x)=\\log_2\\left(\\sqrt{2}\\cos x\\right)',
    f: (x) => lg(2, sin(2 * x)) - lg(2, sqrt(2) * cos(x)),
    odz: (x) => sin(2 * x) > 0 && cos(x) > 0,
    serii: [s(u(1, 4))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['log-ravno', 'dvoynoy'],
    reshenie: [
      'Логарифм равен логарифму с тем же основанием: $\\log_a f=\\log_a g\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g,\\\\&g>0.\\end{aligned}\\right.$ Второго условия хватает: раз $f=g$, то и $f>0$.',
      '$\\left\\{\\begin{aligned}&2\\sin x\\cos x=\\sqrt{2}\\cos x,\\\\&\\cos x>0.\\end{aligned}\\right.$ На $\\cos x$ делить можно — он положителен: $\\sin x=\\dfrac{\\sqrt{2}}{2}$.',
      'Точки $\\dfrac{\\pi}{4}$ и $\\dfrac{3\\pi}{4}$; $\\cos x>0$ только в первой: $x=\\dfrac{\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Какое условие взять?',
        ['$\\cos x>0$', '$\\sin 2x\\ge0$', 'никакого'],
        0,
        'Проще правая часть; $\\ge$ не годится — логарифм нуля не существует.',
      ),
      v('Делить на $\\cos x$', ['можно: он положителен', 'нельзя'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z18-03',
    iz: 'авторская',
    uravnenie: '\\log_7(2\\cos^2x+3\\sin x-2)=0',
    f: (x) => lg(7, 2 * cos(x) ** 2 + 3 * sin(x) - 2),
    odz: (x) => 2 * cos(x) ** 2 + 3 * sin(x) - 2 > 0,
    serii: [s(u(1, 2)), s(u(1, 6)), s(u(5, 6))],
    promezhutok: otrezok(u(5, 2), u(4)),
    otbor: 'nerav',
    metody: ['log-ravno', 'zamena'],
    reshenie: [
      '$\\log_7 f=0\\ \\Leftrightarrow\\ f=1$: $2\\cos^2x+3\\sin x-2=1$.',
      '$2-2\\sin^2x+3\\sin x-3=0\\ \\Leftrightarrow\\ 2\\sin^2x-3\\sin x+1=0$: $\\sin x=1$ или $\\sin x=\\dfrac{1}{2}$.',
      '$x=\\dfrac{\\pi}{2}+2\\pi k$, $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\log_7 f=0$ означает', ['$f=1$', '$f=0$', '$f=7$'], 0),
      v(
        'Корни относительно $\\sin x$:',
        ['$1$ и $\\dfrac{1}{2}$', '$-1$ и $\\dfrac{1}{2}$', '$1$ и $-\\dfrac{1}{2}$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\dfrac{5\\pi}{2};\\,4\\pi\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z18-04',
    iz: 'авторская',
    uravnenie: '\\log_3(\\cos x)=\\log_3(\\sin 2x)',
    f: (x) => lg(3, cos(x)) - lg(3, sin(2 * x)),
    odz: (x) => cos(x) > 0 && sin(2 * x) > 0,
    serii: [s(u(1, 6))],
    promezhutok: otrezok(u(-2), u(0)),
    otbor: 'krug',
    metody: ['log-ravno', 'dvoynoy'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&\\cos x=2\\sin x\\cos x,\\\\&\\cos x>0.\\end{aligned}\\right.$ Делим на положительный $\\cos x$: $\\sin x=\\dfrac{1}{2}$.',
      'Точки $\\dfrac{\\pi}{6}$ и $\\dfrac{5\\pi}{6}$; $\\cos x>0$ только в первой: $x=\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Какая точка $\\sin x=\\dfrac{1}{2}$ подходит?',
        ['$\\dfrac{\\pi}{6}$', '$\\dfrac{5\\pi}{6}$', 'обе'],
        0,
      ),
      v('Сколько корней на $[-2\\pi;\\,0]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z18-05',
    iz: 'авторская',
    uravnenie: '\\log_2(-\\sin x)+\\log_2(\\cos x)=-2',
    f: (x) => lg(2, -sin(x)) + lg(2, cos(x)) + 2,
    odz: (x) => -sin(x) > 0 && cos(x) > 0,
    serii: [s(u(-1, 12)), s(u(-5, 12))],
    promezhutok: otrezok(u(3, 2), u(3)),
    otbor: 'krug',
    metody: ['log-ravno', 'dvoynoy'],
    reshenie: [
      'Сумму логарифмов сворачиваем **только на ОДЗ**: $-\\sin x>0$ и $\\cos x>0$ — это IV четверть, без концов.',
      'На ОДЗ $\\log_2(-\\sin x\\cos x)=-2\\ \\Leftrightarrow\\ -\\sin x\\cos x=\\dfrac{1}{4}\\ \\Leftrightarrow\\ \\sin 2x=-\\dfrac{1}{2}$.',
      '$2x=-\\dfrac{\\pi}{6}+2\\pi k$ или $2x=-\\dfrac{5\\pi}{6}+2\\pi k$, то есть $x=-\\dfrac{\\pi}{12}+\\pi k$ или $x=-\\dfrac{5\\pi}{12}+\\pi k$.',
      'В IV четверти из каждой серии — точки с чётным $k$: $x=-\\dfrac{\\pi}{12}+2\\pi k$, $x=-\\dfrac{5\\pi}{12}+2\\pi k$.',
    ],
    podskazki: [
      v('ОДЗ — какая четверть?', ['IV', 'II', 'III'], 0),
      v(
        'После сворачивания:',
        ['$\\sin 2x=-\\dfrac{1}{2}$', '$\\sin 2x=-\\dfrac{1}{4}$', '$\\sin 2x=\\dfrac{1}{2}$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\dfrac{3\\pi}{2};\\,3\\pi\\right]$?',
        ['Два', 'Четыре', 'Один'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z18-06',
    iz: 'авторская',
    uravnenie: '\\log_{\\frac{1}{2}}(\\cos x)=1',
    f: (x) => lg(0.5, cos(x)) - 1,
    odz: (x) => cos(x) > 0,
    serii: [s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['log-ravno'],
    reshenie: [
      '$\\log_{\\frac{1}{2}}f=1\\ \\Leftrightarrow\\ f=\\left(\\dfrac{1}{2}\\right)^1=\\dfrac{1}{2}$. Основание меньше единицы — для уравнения это ничего не меняет.',
      '$\\cos x=\\dfrac{1}{2}$: $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\log_{\\frac{1}{2}}(\\cos x)=1$ означает',
        ['$\\cos x=\\dfrac{1}{2}$', '$\\cos x=2$', '$\\cos x=-\\dfrac{1}{2}$'],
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
    id: 'z18-07',
    iz: 'авторская',
    uravnenie: '\\log_2(\\cos 2x)=\\log_2(\\sin x)',
    f: (x) => lg(2, cos(2 * x)) - lg(2, sin(x)),
    odz: (x) => cos(2 * x) > 0 && sin(x) > 0,
    serii: [s(u(1, 6)), s(u(5, 6))],
    promezhutok: otrezok(u(1), u(3)),
    otbor: 'krug',
    metody: ['log-ravno', 'dvoynoy', 'zamena'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&\\cos 2x=\\sin x,\\\\&\\sin x>0.\\end{aligned}\\right.$ $1-2\\sin^2x=\\sin x\\ \\Leftrightarrow\\ 2\\sin^2x+\\sin x-1=0$.',
      '$\\sin x=\\dfrac{1}{2}$ или $\\sin x=-1$; условие $\\sin x>0$ оставляет $\\sin x=\\dfrac{1}{2}$.',
      '$x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\sin x=-1$', ['посторонний: $\\sin x>0$', 'подходит'], 0),
      v('Сколько корней на $[\\pi;\\,3\\pi]$?', ['Два', 'Один', 'Четыре'], 0),
    ],
  }),
  ur({
    id: 'z18-08',
    iz: 'авторская',
    uravnenie: '\\log_2(\\operatorname{tg}x)=\\log_2(2\\sin x)',
    f: (x) => lg(2, tg(x)) - lg(2, 2 * sin(x)),
    odz: (x) => tg(x) > 0 && sin(x) > 0,
    serii: [s(u(1, 3))],
    promezhutok: otrezok(u(-4), u(-2)),
    otbor: 'nerav',
    metody: ['log-ravno'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&\\operatorname{tg}x=2\\sin x,\\\\&\\sin x>0.\\end{aligned}\\right.$ Тангенс тоже должен быть положителен — но он равен $2\\sin x>0$, это выполнится само.',
      '$\\dfrac{\\sin x}{\\cos x}=2\\sin x$. Делим на $\\sin x>0$: $\\cos x=\\dfrac{1}{2}$.',
      'При $\\sin x>0$: $x=\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('На $\\sin x$ делить', ['можно: по условию $\\sin x>0$', 'нельзя'], 0),
      v('Сколько корней на $[-4\\pi;\\,-2\\pi]$?', ['Один', 'Два', 'Ни одного'], 0),
    ],
  }),
  ur({
    id: 'z18-09',
    iz: 'авторская',
    uravnenie: '\\log_3\\left(4\\sin^2x\\right)=1',
    f: (x) => lg(3, 4 * sin(x) ** 2) - 1,
    odz: (x) => sin(x) ** 2 > 1e-12,
    serii: [s(u(1, 3), 1), s(u(-1, 3), 1)],
    promezhutok: otrezok(u(-1), u(1, 2)),
    otbor: 'krug',
    metody: ['log-ravno', 'obedinenie'],
    reshenie: [
      '$4\\sin^2x=3\\ \\Leftrightarrow\\ \\sin x=\\pm\\dfrac{\\sqrt{3}}{2}$.',
      'Точки $\\pm\\dfrac{\\pi}{3}$ и $\\pm\\dfrac{2\\pi}{3}$ — две пары противоположных: $x=\\pm\\dfrac{\\pi}{3}+\\pi k$.',
    ],
    podskazki: [
      v('$4\\sin^2x=$', ['$3$', '$1$', '$9$'], 0),
      v(
        'Сколько корней на $\\left[-\\pi;\\,\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'z18-10',
    iz: 'авторская',
    uravnenie: '\\log_2(1+\\cos x)+\\log_2(1-\\cos x)=-1',
    f: (x) => lg(2, 1 + cos(x)) + lg(2, 1 - cos(x)) + 1,
    odz: (x) => 1 + cos(x) > 1e-12 && 1 - cos(x) > 1e-12,
    serii: [s(u(1, 4), 1, 2)],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'nerav',
    metody: ['log-ravno', 'obedinenie'],
    reshenie: [
      'ОДЗ: $1+\\cos x>0$ и $1-\\cos x>0$, то есть $\\cos x\\ne\\pm1$.',
      'На ОДЗ сворачиваем: $\\log_2(1-\\cos^2x)=-1\\ \\Leftrightarrow\\ \\sin^2x=\\dfrac{1}{2}$.',
      'Четыре точки через четверть оборота: $x=\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}$; косинус там $\\pm\\dfrac{\\sqrt{2}}{2}\\ne\\pm1$ — ОДЗ выполнена.',
    ],
    podskazki: [
      v('Произведение под логарифмом:', ['$\\sin^2x$', '$\\cos^2x$', '$1+\\cos^2x$'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
];
