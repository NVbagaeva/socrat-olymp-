/**
 * Банк тренажёра №13, комбинированные уравнения. Решение — строго
 * равносильным переходом к системе со всеми условиями, затем отбор.
 */

import { cos, otrezok, s, sin, sqrt, u, ur, v } from './dsl';
import type { Uravnenie14 } from './tipy';

const lg = (b: number, y: number): number => Math.log(y) / Math.log(b);
const rt = (y: number): number => sqrt(Math.max(0, y));

export const BANK_KOMB_14: Uravnenie14[] = [
  ur({
    id: 'bank-komb-01',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\log_2\\left(2\\cos^2x\\right)}{\\sqrt{-\\sin x}}=0',
    f: (x) => lg(2, 2 * cos(x) ** 2) / rt(-sin(x)),
    odz: (x) => -sin(x) > 1e-3 && cos(x) ** 2 > 1e-9,
    serii: [s(u(-1, 4)), s(u(-3, 4))],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'krug',
    metody: ['komb-drob', 'log-ravno'],
    reshenie: [
      'Дробь равна нулю, когда числитель равен нулю, а знаменатель определён и не ноль: $\\dfrac{\\log_2(2\\cos^2x)}{\\sqrt{-\\sin x}}=0\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&\\log_2(2\\cos^2x)=0,\\\\&-\\sin x>0.\\end{aligned}\\right.$',
      '$\\log_2(2\\cos^2x)=0\\ \\Leftrightarrow\\ 2\\cos^2x=1$ — ОДЗ логарифма $2\\cos^2x>0$ выполнена, так как $2\\cos^2x=1>0$.',
      '$\\cos x=\\pm\\dfrac{\\sqrt{2}}{2}$: точки $\\pm\\dfrac{\\pi}{4}$, $\\pm\\dfrac{3\\pi}{4}$. Условию $\\sin x<0$ отвечают $-\\dfrac{\\pi}{4}$ и $-\\dfrac{3\\pi}{4}$.',
      '$x=-\\dfrac{\\pi}{4}+2\\pi k$, $x=-\\dfrac{3\\pi}{4}+2\\pi k$, $k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Равносильная система:',
        [
          '$\\log_2(2\\cos^2x)=0$, $\\sin x<0$',
          '$\\log_2(2\\cos^2x)=0$, $\\sin x\\le0$',
          '$\\log_2(2\\cos^2x)=0$',
        ],
        0,
      ),
      v('Сколько точек остаётся на окружности?', ['Две', 'Четыре', 'Одна'], 0),
      v(
        'Сколько корней на $\\left[2\\pi;\\,\\dfrac{7\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-komb-02',
    iz: 'авторская',
    uravnenie: '\\left(4^{\\sin x}-2\\right)\\sqrt{-\\cos x}=0',
    f: (x) => (4 ** sin(x) - 2) * rt(-cos(x)),
    odz: (x) => -cos(x) >= -1e-9,
    serii: [s(u(5, 6)), s(u(1, 2), 1)],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'krug',
    metody: ['komb-sistema', 'pokaz-osnovanie', 'koren-mnozh'],
    reshenie: [
      'Произведение равно нулю, когда один множитель равен нулю, а другой определён: $\\left[\\begin{aligned}&\\left\\{\\begin{aligned}&4^{\\sin x}=2,\\\\&\\cos x\\le0,\\end{aligned}\\right.\\\\&\\cos x=0.\\end{aligned}\\right.$',
      '$2^{2\\sin x}=2^1$: $\\sin x=\\dfrac{1}{2}$; при $\\cos x\\le0$ — точка $\\dfrac{5\\pi}{6}$.',
      '$\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$. Ответ: $x=\\dfrac{5\\pi}{6}+2\\pi k$, $x=\\dfrac{\\pi}{2}+\\pi k$, $k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v(
        'Подходящая точка $\\sin x=\\dfrac{1}{2}$:',
        ['$\\dfrac{5\\pi}{6}$', '$\\dfrac{\\pi}{6}$', 'обе'],
        0,
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-komb-03',
    iz: 'авторская',
    uravnenie: '\\dfrac{\\cos 2x-\\sin x}{\\log_5(\\cos x)}=0',
    f: (x) => (cos(2 * x) - sin(x)) / lg(5, cos(x)),
    odz: (x) => cos(x) > 1e-3 && Math.abs(cos(x) - 1) > 1e-3,
    serii: [s(u(1, 6))],
    promezhutok: otrezok(u(-3), u(-3, 2)),
    otbor: 'krug',
    metody: ['komb-drob', 'log-mnozh', 'dvoynoy'],
    reshenie: [
      '$\\left\\{\\begin{aligned}&\\cos 2x-\\sin x=0,\\\\&\\cos x>0,\\\\&\\cos x\\ne1.\\end{aligned}\\right.$ Второе и третье — логарифм в знаменателе определён и не ноль.',
      '$1-2\\sin^2x-\\sin x=0\\ \\Leftrightarrow\\ 2\\sin^2x+\\sin x-1=0$: $\\sin x=\\dfrac{1}{2}$ или $\\sin x=-1$.',
      '$\\sin x=-1$ даёт $\\cos x=0$ — выпадает. $\\sin x=\\dfrac{1}{2}$ при $\\cos x>0$: точка $\\dfrac{\\pi}{6}$, там $\\cos x=\\dfrac{\\sqrt{3}}{2}\\ne1$. $x=\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Логарифм в знаменателе не ноль, когда',
        ['$\\cos x\\ne1$', '$\\cos x\\ne0$', '$\\cos x\\ne-1$'],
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
    id: 'bank-komb-04',
    iz: 'авторская',
    uravnenie: '5^{\\log_5(-\\sin x)}=\\cos x',
    f: (x) => 5 ** lg(5, -sin(x)) - cos(x),
    odz: (x) => -sin(x) > 0,
    serii: [s(u(-1, 4))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['komb-sistema', 'log-ravno'],
    reshenie: [
      'Основное логарифмическое тождество $a^{\\log_a f}=f$ верно только при $f>0$. Равносильный переход: $\\left\\{\\begin{aligned}&-\\sin x=\\cos x,\\\\&-\\sin x>0.\\end{aligned}\\right.$',
      '$\\operatorname{tg}x=-1$: точки $-\\dfrac{\\pi}{4}$ и $\\dfrac{3\\pi}{4}$; синус отрицателен в первой.',
      '$x=-\\dfrac{\\pi}{4}+2\\pi k$, $k\\in\\mathbb{Z}$.',
    ],
    podskazki: [
      v('$5^{\\log_5 f}=f$', ['только при $f>0$', 'всегда'], 0),
      v(
        'Сколько корней на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$?',
        ['Один', 'Два', 'Ни одного'],
        0,
      ),
    ],
  }),
];
