/**
 * Банк тренажёра №13, логарифмические уравнения: тригонометрия под
 * логарифмом, пункты а и б. Промежутки пункта б — свои.
 */

import { cos, otrezok, s, sin, tg, u, ur, v } from './dsl';
import type { Uravnenie14 } from './tipy';

const lg = (b: number, y: number): number => Math.log(y) / Math.log(b);

export const BANK_LOG_14: Uravnenie14[] = [
  ur({
    id: 'bank-log-01',
    iz: 'авторская',
    uravnenie: '\\log_{\\frac{1}{3}}\\left(2\\sin^2x-3\\cos x+1\\right)=-1',
    f: (x) => lg(1 / 3, 2 * sin(x) ** 2 - 3 * cos(x) + 1) + 1,
    odz: (x) => 2 * sin(x) ** 2 - 3 * cos(x) + 1 > 0,
    serii: [s(u(1, 2), 1)],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'nerav',
    metody: ['log-ravno', 'zamena'],
    reshenie: [
      '$\\log_{\\frac{1}{3}}f=-1\\ \\Leftrightarrow\\ f=\\left(\\dfrac{1}{3}\\right)^{-1}=3$. ОДЗ выполнится сама: $f=3>0$.',
      '$2-2\\cos^2x-3\\cos x+1=3\\ \\Leftrightarrow\\ 2\\cos^2x+3\\cos x=0\\ \\Leftrightarrow\\ \\cos x(2\\cos x+3)=0$.',
      '$\\cos x=-\\dfrac{3}{2}$ не бывает; $\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('$\\left(\\dfrac{1}{3}\\right)^{-1}=$', ['$3$', '$-3$', '$\\dfrac{1}{3}$'], 0),
      v(
        'После упрощения:',
        ['$\\cos x(2\\cos x+3)=0$', '$\\cos x(2\\cos x-3)=0$', '$2\\cos^2x=3$'],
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
    id: 'bank-log-02',
    iz: 'авторская',
    uravnenie: '\\log_3(\\sin x)-\\log_3(\\cos x)=\\dfrac{1}{2}',
    f: (x) => lg(3, sin(x)) - lg(3, cos(x)) - 0.5,
    odz: (x) => sin(x) > 0 && cos(x) > 0,
    serii: [s(u(1, 3))],
    promezhutok: otrezok(u(-4), u(-5, 2)),
    otbor: 'krug',
    metody: ['log-ravno'],
    reshenie: [
      'ОДЗ: $\\sin x>0$ и $\\cos x>0$ — I четверть без концов. Разность логарифмов сворачиваем только на ОДЗ.',
      '$\\log_3\\dfrac{\\sin x}{\\cos x}=\\dfrac{1}{2}\\ \\Leftrightarrow\\ \\operatorname{tg}x=3^{\\frac{1}{2}}=\\sqrt{3}$.',
      'Точки $\\dfrac{\\pi}{3}$ и $\\dfrac{4\\pi}{3}$; в I четверти только первая: $x=\\dfrac{\\pi}{3}+2\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('ОДЗ — какая четверть?', ['I', 'I и III', 'II'], 0),
      v(
        'Из серии $\\operatorname{tg}x=\\sqrt{3}$ остаётся',
        ['$\\dfrac{\\pi}{3}+2\\pi k$', '$\\dfrac{\\pi}{3}+\\pi k$', '$\\dfrac{4\\pi}{3}+2\\pi k$'],
        0,
        'В точке $\\dfrac{4\\pi}{3}$ синус и косинус отрицательны — логарифмов нет.',
      ),
      v(
        'Сколько корней на $\\left[-4\\pi;\\,-\\dfrac{5\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-log-03',
    iz: 'авторская',
    uravnenie: '\\log_2(-\\cos x)=\\log_2(\\sin 2x)',
    f: (x) => lg(2, -cos(x)) - lg(2, sin(2 * x)),
    odz: (x) => -cos(x) > 0 && sin(2 * x) > 0,
    serii: [s(u(-5, 6))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['log-ravno', 'dvoynoy'],
    reshenie: [
      '$\\log_a f=\\log_a g\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g,\\\\&f>0\\end{aligned}\\right.$: $\\left\\{\\begin{aligned}&-\\cos x=2\\sin x\\cos x,\\\\&\\cos x<0.\\end{aligned}\\right.$',
      'Делим на $\\cos x\\ne0$: $2\\sin x=-1$, $\\sin x=-\\dfrac{1}{2}$.',
      'Точки $-\\dfrac{\\pi}{6}$ и $-\\dfrac{5\\pi}{6}$; $\\cos x<0$ только во второй: $x=-\\dfrac{5\\pi}{6}+2\\pi k,\\ k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('Условие проще взять', ['$\\cos x<0$', '$\\sin 2x>0$', 'оба'], 0),
      v('Делить на $\\cos x$', ['можно: $\\cos x<0$, не ноль', 'нельзя'], 0),
      v(
        'Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-log-04',
    iz: 'авторская',
    uravnenie: '(2\\cos x+1)\\log_4(\\operatorname{tg}x)=0',
    f: (x) => (2 * cos(x) + 1) * lg(4, tg(x)),
    odz: (x) => tg(x) > 0 && Math.abs(cos(x)) > 1e-6,
    serii: [s(u(1, 4), 1), s(u(-2, 3))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['log-mnozh'],
    reshenie: [
      'ОДЗ: $\\operatorname{tg}x>0$ — I и III четверти без концов.',
      '$\\log_4(\\operatorname{tg}x)=0\\ \\Leftrightarrow\\ \\operatorname{tg}x=1$: $x=\\dfrac{\\pi}{4}+\\pi k$.',
      '$\\cos x=-\\dfrac{1}{2}$: точки $\\pm\\dfrac{2\\pi}{3}$. Тангенс положителен в $-\\dfrac{2\\pi}{3}$ (III четверть): $x=-\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Подходящая точка $\\cos x=-\\dfrac{1}{2}$:',
        ['$-\\dfrac{2\\pi}{3}$', '$\\dfrac{2\\pi}{3}$', 'обе'],
        0,
      ),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Один'],
        0,
      ),
    ],
  }),
];
