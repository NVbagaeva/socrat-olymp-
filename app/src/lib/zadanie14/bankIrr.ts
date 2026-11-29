/**
 * Банк тренажёра №13, иррациональные уравнения: корень рядом с
 * тригонометрией, пункты а и б. Промежутки пункта б — свои; у задачи
 * по мотивам курса (том 2, ч. 1, №33) промежуток другой.
 */

import { cos, otrezok, s, sin, sqrt, tg, u, ur, v } from './dsl';
import type { Uravnenie14 } from './tipy';

const E = 1e-9;
const rt = (y: number): number => sqrt(Math.max(0, y));

export const BANK_IRR_14: Uravnenie14[] = [
  ur({
    id: 'bank-irr-01',
    iz: 'курс, том 2, ч. 1, №33 — промежуток свой',
    uravnenie: '(2\\sin x-1)\\left(\\sqrt{-\\cos x}+1\\right)=0',
    f: (x) => (2 * sin(x) - 1) * (rt(-cos(x)) + 1),
    odz: (x) => -cos(x) >= -E,
    serii: [s(u(5, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'krug',
    metody: ['koren-mnozh', 'otbor-krug'],
    reshenie: [
      'ОДЗ: $-\\cos x\\ge0\\ \\Leftrightarrow\\ \\cos x\\le0$.',
      'Второй множитель не меньше $1$, нулём он быть не может. Поэтому уравнение равносильно системе $\\left\\{\\begin{aligned}&\\sin x=\\dfrac{1}{2},\\\\&\\cos x\\le0.\\end{aligned}\\right.$',
      'Точки $\\sin x=\\dfrac{1}{2}$: $\\dfrac{\\pi}{6}$ и $\\dfrac{5\\pi}{6}$. Косинус неположителен только во второй: $x=\\dfrac{5\\pi}{6}+2\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Может ли $\\sqrt{-\\cos x}+1$ равняться нулю?',
        ['Нет, он $\\ge1$', 'Да, при $\\cos x=1$'],
        0,
      ),
      v(
        'Какая точка $\\sin x=\\dfrac{1}{2}$ подходит?',
        ['$\\dfrac{5\\pi}{6}$', '$\\dfrac{\\pi}{6}$', 'обе'],
        0,
        'У $\\dfrac{\\pi}{6}$ косинус положителен — корень $\\sqrt{-\\cos x}$ там не определён.',
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-irr-02',
    iz: 'авторская',
    uravnenie: '\\left(\\operatorname{tg}^2x-3\\right)\\sqrt{11\\cos x}=0',
    f: (x) => (tg(x) ** 2 - 3) * rt(11 * cos(x)),
    odz: (x) => cos(x) > 1e-6,
    serii: [s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(-5, 2), u(-1)),
    otbor: 'nerav',
    metody: ['koren-mnozh', 'obedinenie'],
    reshenie: [
      'ОДЗ: $\\cos x\\ge0$ (корень) и $\\cos x\\ne0$ (тангенс), вместе $\\cos x>0$. Значит, корень нулём быть не может: $\\sqrt{11\\cos x}>0$.',
      'Остаётся $\\left\\{\\begin{aligned}&\\operatorname{tg}^2x=3,\\\\&\\cos x>0\\end{aligned}\\right.$: $\\operatorname{tg}x=\\pm\\sqrt{3}$, точки $\\pm\\dfrac{\\pi}{3}$ и $\\pm\\dfrac{2\\pi}{3}$.',
      'Косинус положителен только в $\\pm\\dfrac{\\pi}{3}$: $x=\\pm\\dfrac{\\pi}{3}+2\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Может ли корень $\\sqrt{11\\cos x}$ равняться нулю?',
        ['Нет: там не определён тангенс', 'Да'],
        0,
      ),
      v(
        'Подходящие корни $\\operatorname{tg}^2x=3$:',
        [
          '$\\pm\\dfrac{\\pi}{3}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{3}+\\pi k$',
          '$\\pm\\dfrac{2\\pi}{3}+2\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[-\\dfrac{5\\pi}{2};\\,-\\pi\\right]$?',
        ['Два', 'Один', 'Три'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-irr-03',
    iz: 'авторская',
    uravnenie: '\\sqrt{3\\sin x+2\\cos^2x}=-2\\cos x',
    f: (x) => rt(3 * sin(x) + 2 * cos(x) ** 2) + 2 * cos(x),
    odz: (x) => 3 * sin(x) + 2 * cos(x) ** 2 >= -E,
    serii: [s(u(5, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['koren-kvadrat', 'zamena'],
    reshenie: [
      '$\\sqrt{f}=g\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g^2,\\\\&g\\ge0\\end{aligned}\\right.$: $\\left\\{\\begin{aligned}&3\\sin x+2\\cos^2x=4\\cos^2x,\\\\&\\cos x\\le0.\\end{aligned}\\right.$',
      '$3\\sin x=2\\cos^2x=2-2\\sin^2x\\ \\Leftrightarrow\\ 2\\sin^2x+3\\sin x-2=0$: $\\sin x=\\dfrac{1}{2}$ или $\\sin x=-2$ (не бывает).',
      'Точки $\\dfrac{\\pi}{6}$ и $\\dfrac{5\\pi}{6}$; условие $\\cos x\\le0$ оставляет $x=\\dfrac{5\\pi}{6}+2\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('Условие на знак:', ['$\\cos x\\le0$', '$\\cos x\\ge0$', '$\\sin x\\ge0$'], 0),
      v(
        'Квадратное уравнение относительно $\\sin x$:',
        ['$2t^2+3t-2=0$', '$2t^2-3t-2=0$', '$2t^2+3t+2=0$'],
        0,
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-irr-04',
    iz: 'авторская',
    uravnenie: '\\dfrac{2\\sin^2x-\\sin x}{\\sqrt{-\\operatorname{tg}x}}=0',
    f: (x) => (2 * sin(x) ** 2 - sin(x)) / rt(-tg(x)),
    /* Числитель обнуляется и на границе $\operatorname{tg}x=0$ — численный
       поиск корней отступает от неё на $10^{-3}$. */
    odz: (x) => -tg(x) > 1e-3 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(5, 6))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['koren-mnozh'],
    reshenie: [
      'Корень в знаменателе: $-\\operatorname{tg}x>0\\ \\Leftrightarrow\\ \\operatorname{tg}x<0$ — II и IV четверти без концов.',
      'Числитель: $\\sin x(2\\sin x-1)=0$. При $\\sin x=0$ и $\\operatorname{tg}x=0$ — не подходит.',
      '$\\sin x=\\dfrac{1}{2}$: точки $\\dfrac{\\pi}{6}$ (тангенс положителен) и $\\dfrac{5\\pi}{6}$ (отрицателен). Ответ: $x=\\dfrac{5\\pi}{6}+2\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Условие на знаменатель:',
        ['$\\operatorname{tg}x<0$', '$\\operatorname{tg}x\\le0$', '$\\operatorname{tg}x\\ne0$'],
        0,
      ),
      v('Корни $\\sin x=0$', ['не подходят', 'подходят'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-irr-05',
    iz: 'авторская',
    uravnenie: '\\sqrt{\\cos x}\\left(2\\sin^2x+\\sin x-1\\right)=0',
    f: (x) => rt(cos(x)) * (2 * sin(x) ** 2 + sin(x) - 1),
    odz: (x) => cos(x) >= -E,
    serii: [s(u(1, 6)), s(u(1, 2), 1)],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['koren-mnozh', 'zamena'],
    reshenie: [
      'ОДЗ: $\\cos x\\ge0$. $\\left[\\begin{aligned}&\\cos x=0,\\\\&\\left\\{\\begin{aligned}&(2\\sin x-1)(\\sin x+1)=0,\\\\&\\cos x\\ge0.\\end{aligned}\\right.\\end{aligned}\\right.$',
      '$\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$. $\\sin x=-1$ — это точка $-\\dfrac{\\pi}{2}$, она уже в этой серии.',
      '$\\sin x=\\dfrac{1}{2}$ при $\\cos x\\ge0$: $x=\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Разложение $2\\sin^2x+\\sin x-1$:',
        ['$(2\\sin x-1)(\\sin x+1)$', '$(2\\sin x+1)(\\sin x-1)$', '$(\\sin x-1)^2$'],
        0,
      ),
      v('Точки $\\sin x=-1$', ['уже в серии $\\cos x=0$', 'новая серия', 'вне ОДЗ'], 0),
      v(
        'Сколько корней на $\\left[-3\\pi;\\,-\\dfrac{3\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-irr-06',
    iz: 'авторская',
    uravnenie: '\\sqrt{\\sin x}=\\sqrt{\\sin 2x}',
    f: (x) => rt(sin(x)) - rt(sin(2 * x)),
    odz: (x) => sin(x) >= -E && sin(2 * x) >= -E,
    serii: [s(u(0), 1), s(u(1, 3))],
    promezhutok: otrezok(u(5, 2), u(4)),
    otbor: 'krug',
    metody: ['koren-kvadrat', 'dvoynoy'],
    reshenie: [
      '$\\sqrt{f}=\\sqrt{g}\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g,\\\\&f\\ge0\\end{aligned}\\right.$: $\\left\\{\\begin{aligned}&\\sin x=2\\sin x\\cos x,\\\\&\\sin x\\ge0.\\end{aligned}\\right.$',
      '$\\sin x(1-2\\cos x)=0$. $\\sin x=0$: $x=\\pi k$, условие выполнено.',
      '$\\cos x=\\dfrac{1}{2}$ при $\\sin x\\ge0$: $x=\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Условие удобнее поставить на',
        ['$\\sin x\\ge0$', '$\\sin 2x\\ge0$', 'оба подкоренных'],
        0,
        'Подкоренные равны — хватит одного условия, берём простое.',
      ),
      v('На $\\sin x$ делить', ['нельзя — потеряем $\\sin x=0$', 'можно'], 0),
      v(
        'Сколько корней на $\\left[\\dfrac{5\\pi}{2};\\,4\\pi\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
      ),
    ],
  }),
];
