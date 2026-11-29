/**
 * Банк тренажёра №14: задачи в формате ЕГЭ (пункты а и б).
 * Промежутки пункта б — свои: у задач из сторонних листов они
 * переставлены и пересчитаны, ответы считает ядро (ugol.ts).
 */

import { PI, cos, otrezok, promezhutok, s, sin, sqrt, tg, u, ur, v } from './dsl';
import { BANK_IRR_14 } from './bankIrr';
import { BANK_LOG_14 } from './bankLog';
import { BANK_KOMB_14 } from './bankKomb';
import { BANK_POKAZ_14 } from './bankPokaz';
import type { Uravnenie14 } from './tipy';

const COS2X = ['$1-2\\sin^2x$', '$2\\sin^2x-1$', '$1-\\sin^2x$'];

export const BANK_14: Uravnenie14[] = [
  ur({
    id: 'bank-01',
    iz: 'лист 22, №19',
    uravnenie: '\\cos 2x=1-\\cos\\left(\\dfrac{\\pi}{2}-x\\right)',
    f: (x) => cos(2 * x) - 1 + cos(PI / 2 - x),
    serii: [s(u(0), 1), s(u(1, 6)), s(u(5, 6))],
    promezhutok: otrezok(u(-3, 2), u(0)),
    otbor: 'krug',
    metody: ['privedenie', 'dvoynoy'],
    reshenie: [
      'Формула приведения: $\\cos\\left(\\dfrac{\\pi}{2}-x\\right)=\\sin x$. Уравнение: $\\cos 2x=1-\\sin x$.',
      'Чтобы осталась одна функция, берём $\\cos 2x=1-2\\sin^2x$: $1-2\\sin^2x=1-\\sin x\\Leftrightarrow 2\\sin^2x-\\sin x=0$.',
      'Выносим общий множитель: $\\sin x(2\\sin x-1)=0\\Leftrightarrow\\left[\\begin{aligned}&\\sin x=0,\\\\&\\sin x=\\dfrac{1}{2}.\\end{aligned}\\right.$',
      '$\\sin x=0$: $x=\\pi k$. $\\sin x=\\dfrac{1}{2}$: $x=\\dfrac{\\pi}{6}+2\\pi k$ или $x=\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\cos\\left(\\dfrac{\\pi}{2}-x\\right)=$', ['$\\sin x$', '$-\\sin x$', '$\\cos x$'], 0),
      v(
        'Какую формулу $\\cos 2x$ взять?',
        COS2X,
        0,
        'Справа уже есть $\\sin x$ — выражаем всё через синус.',
      ),
      v(
        'Что даёт $\\sin x(2\\sin x-1)=0$?',
        [
          '$\\sin x=0$ или $\\sin x=\\dfrac{1}{2}$',
          'Только $\\sin x=\\dfrac{1}{2}$',
          '$\\sin x=0$ или $\\sin x=2$',
        ],
        0,
        'На $\\sin x$ не делим — теряли бы серию $x=\\pi k$.',
      ),
      v(
        'Решения $\\sin x=\\dfrac{1}{2}$:',
        [
          '$\\dfrac{\\pi}{6}+2\\pi k$ и $\\dfrac{5\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{3}+2\\pi k$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-02',
    iz: 'лист 22, №20',
    uravnenie: '\\cos 2x+\\sin^2x=0{,}75',
    f: (x) => cos(2 * x) + sin(x) ** 2 - 0.75,
    serii: [s(u(1, 6), 1), s(u(-1, 6), 1)],
    promezhutok: otrezok(u(2), u(7, 2)),
    otbor: 'nerav',
    metody: ['dvoynoy', 'obedinenie'],
    reshenie: [
      '$\\cos 2x=1-2\\sin^2x$: $1-2\\sin^2x+\\sin^2x=\\dfrac{3}{4}\\Leftrightarrow\\sin^2x=\\dfrac{1}{4}$.',
      '$\\sin x=\\dfrac{1}{2}$ или $\\sin x=-\\dfrac{1}{2}$: на окружности четыре точки $\\pm\\dfrac{\\pi}{6}$, $\\pm\\dfrac{5\\pi}{6}$.',
      'Точки $\\dfrac{\\pi}{6}$ и $-\\dfrac{5\\pi}{6}$ диаметрально противоположны, $-\\dfrac{\\pi}{6}$ и $\\dfrac{5\\pi}{6}$ — тоже. Объединяем: $x=\\pm\\dfrac{\\pi}{6}+\\pi k$.',
    ],
    podskazki: [
      v('Какую формулу $\\cos 2x$ взять?', COS2X, 0),
      v(
        'После упрощения:',
        ['$\\sin^2x=\\dfrac{1}{4}$', '$\\sin^2x=\\dfrac{3}{4}$', '$\\cos^2x=\\dfrac{1}{4}$'],
        0,
      ),
      v('Сколько точек на окружности?', ['Четыре', 'Две', 'Одна'], 0),
      v(
        'Запись одной формулой:',
        [
          '$x=\\pm\\dfrac{\\pi}{6}+\\pi k$',
          '$x=\\pm\\dfrac{\\pi}{6}+2\\pi k$',
          '$x=\\dfrac{\\pi}{6}+\\dfrac{\\pi k}{2}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-03',
    iz: 'лист 22, №21',
    uravnenie: '\\cos 2x-3\\cos x+2=0',
    f: (x) => cos(2 * x) - 3 * cos(x) + 2,
    serii: [s(u(0)), s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(-7, 2), u(-2)),
    otbor: 'krug',
    metody: ['zamena-preobr', 'dvoynoy', 'zamena'],
    reshenie: [
      'Оставляем одну функцию — косинус: $\\cos 2x=2\\cos^2x-1$. Получаем $2\\cos^2x-3\\cos x+1=0$.',
      'Замена $t=\\cos x$, $|t|\\le1$: $2t^2-3t+1=0$, корни $t=1$ и $t=\\dfrac{1}{2}$ — оба подходят.',
      '$\\cos x=1$: $x=2\\pi k$. $\\cos x=\\dfrac{1}{2}$: $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Какую формулу $\\cos 2x$ взять?',
        ['$2\\cos^2x-1$', '$1-2\\sin^2x$', '$\\cos^2x-\\sin^2x$'],
        0,
        'В уравнении уже есть $\\cos x$.',
      ),
      v(
        'Корни $2t^2-3t+1=0$:',
        ['$1$ и $\\dfrac{1}{2}$', '$-1$ и $-\\dfrac{1}{2}$', '$2$ и $1$'],
        0,
      ),
      v(
        'Решения $\\cos x=\\dfrac{1}{2}$:',
        [
          '$\\pm\\dfrac{\\pi}{3}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
          '$\\dfrac{\\pi}{3}+\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[-\\dfrac{7\\pi}{2};\\,-2\\pi\\right]$?',
        ['Два', 'Три', 'Один'],
        0,
        '$-\\dfrac{7\\pi}{3}$ и $-2\\pi$.',
      ),
    ],
  }),
  ur({
    id: 'bank-04',
    iz: 'файл решений, №13',
    uravnenie: '8\\sin^2x+2\\sqrt{3}\\cos x+1=0',
    f: (x) => 8 * sin(x) ** 2 + 2 * sqrt(3) * cos(x) + 1,
    serii: [s(u(5, 6)), s(u(-5, 6))],
    promezhutok: otrezok(u(-1), u(2)),
    otbor: 'nerav',
    metody: ['zamena-preobr', 'zamena'],
    reshenie: [
      'Заменяем $\\sin^2x=1-\\cos^2x$: $8-8\\cos^2x+2\\sqrt{3}\\cos x+1=0\\Leftrightarrow 8\\cos^2x-2\\sqrt{3}\\cos x-9=0$.',
      'Замена $t=\\cos x$, $|t|\\le1$: $8t^2-2\\sqrt{3}t-9=0$, $\\dfrac{D}{4}=3+72=75$, $\\sqrt{75}=5\\sqrt{3}$.',
      '$t=\\dfrac{\\sqrt{3}\\pm5\\sqrt{3}}{8}$: $t=\\dfrac{3\\sqrt{3}}{4}$ или $t=-\\dfrac{\\sqrt{3}}{2}$. Первый не подходит: $\\dfrac{3\\sqrt{3}}{4}=\\dfrac{\\sqrt{27}}{4}>\\dfrac{\\sqrt{16}}{4}=1$.',
      '$\\cos x=-\\dfrac{\\sqrt{3}}{2}$: $x=\\pm\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Как оставить одну функцию?',
        [
          '$\\sin^2x=1-\\cos^2x$',
          '$\\sin^2x=\\dfrac{1-\\cos 2x}{2}$',
          '$\\cos x=\\sqrt{1-\\sin^2x}$',
        ],
        0,
      ),
      v(
        'Квадратное уравнение:',
        ['$8t^2-2\\sqrt{3}t-9=0$', '$8t^2+2\\sqrt{3}t+9=0$', '$8t^2-2\\sqrt{3}t+1=0$'],
        0,
      ),
      v(
        'Какой корень отбросить?',
        [
          '$\\dfrac{3\\sqrt{3}}{4}$: он больше $1$',
          '$-\\dfrac{\\sqrt{3}}{2}$: он отрицательный',
          'Никакой',
        ],
        0,
      ),
      v(
        'Решения $\\cos x=-\\dfrac{\\sqrt{3}}{2}$:',
        [
          '$\\pm\\dfrac{5\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{2\\pi}{3}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-05',
    iz: 'сторонний задачник',
    uravnenie: '\\cos 2x+\\sin^2x=0{,}25',
    f: (x) => cos(2 * x) + sin(x) ** 2 - 0.25,
    serii: [s(u(1, 3), 1), s(u(-1, 3), 1)],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'krug',
    metody: ['dvoynoy', 'obedinenie'],
    reshenie: [
      '$\\cos 2x=\\cos^2x-\\sin^2x$, поэтому $\\cos 2x+\\sin^2x=\\cos^2x$. Уравнение: $\\cos^2x=\\dfrac{1}{4}$.',
      '$\\cos x=\\dfrac{1}{2}$ или $\\cos x=-\\dfrac{1}{2}$: точки $\\pm\\dfrac{\\pi}{3}$ и $\\pm\\dfrac{2\\pi}{3}$.',
      'Противоположные точки объединяем: $x=\\pm\\dfrac{\\pi}{3}+\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\cos 2x+\\sin^2x=$',
        ['$\\cos^2x$', '$1-\\sin^2x+\\cos x$', '$1$'],
        0,
        '$\\cos 2x=\\cos^2x-\\sin^2x$.',
      ),
      v(
        'Решения $\\cos^2x=\\dfrac{1}{4}$:',
        [
          '$x=\\pm\\dfrac{\\pi}{3}+\\pi k$',
          '$x=\\pm\\dfrac{\\pi}{3}+2\\pi k$',
          '$x=\\pm\\dfrac{\\pi}{6}+\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
        '$-\\dfrac{5\\pi}{3}$, $-\\dfrac{4\\pi}{3}$, $-\\dfrac{2\\pi}{3}$.',
      ),
    ],
  }),
  ur({
    id: 'bank-06',
    iz: 'сторонний задачник',
    uravnenie: '\\cos x\\cdot\\cos 2x=\\sqrt{2}\\sin^2x+\\cos x',
    f: (x) => cos(x) * cos(2 * x) - sqrt(2) * sin(x) ** 2 - cos(x),
    serii: [s(u(0), 1), s(u(3, 4)), s(u(-3, 4))],
    promezhutok: otrezok(u(1), u(2)),
    otbor: 'nerav',
    metody: ['dvoynoy', 'zamena-preobr'],
    reshenie: [
      'Переносим $\\cos x$ влево и выносим: $\\cos x(\\cos 2x-1)=\\sqrt{2}\\sin^2x$.',
      '$\\cos 2x-1=-2\\sin^2x$: $-2\\sin^2x\\cos x-\\sqrt{2}\\sin^2x=0\\Leftrightarrow -\\sin^2x\\left(2\\cos x+\\sqrt{2}\\right)=0$.',
      '$\\left[\\begin{aligned}&\\sin x=0,\\\\&\\cos x=-\\dfrac{\\sqrt{2}}{2}\\end{aligned}\\right.\\Leftrightarrow\\left[\\begin{aligned}&x=\\pi k,\\\\&x=\\pm\\dfrac{3\\pi}{4}+2\\pi k.\\end{aligned}\\right.$',
    ],
    podskazki: [
      v('Чему равно $\\cos 2x-1$?', ['$-2\\sin^2x$', '$2\\cos^2x$', '$-2\\cos^2x$'], 0),
      v(
        'Общий множитель после переноса:',
        ['$\\sin^2x$', '$\\cos x$', '$\\cos 2x$'],
        0,
        'Выносим, а не делим: $\\sin x=0$ — тоже решения.',
      ),
      v(
        'Решения $\\cos x=-\\dfrac{\\sqrt{2}}{2}$:',
        [
          '$\\pm\\dfrac{3\\pi}{4}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{4}+2\\pi k$',
          '$-\\dfrac{\\pi}{4}+2\\pi k$',
        ],
        0,
      ),
      v(
        'Корни на $[\\pi;\\,2\\pi]$:',
        [
          '$\\pi$, $\\dfrac{5\\pi}{4}$, $2\\pi$',
          '$\\pi$, $\\dfrac{7\\pi}{4}$, $2\\pi$',
          '$\\dfrac{5\\pi}{4}$, $\\dfrac{7\\pi}{4}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-07',
    iz: 'лист «Повторение», №1',
    uravnenie: '\\sin 2x-\\cos(\\pi-x)=0',
    f: (x) => sin(2 * x) - cos(PI - x),
    serii: [s(u(1, 2), 1), s(u(-1, 6)), s(u(-5, 6))],
    promezhutok: otrezok(u(3, 2), u(3)),
    otbor: 'krug',
    metody: ['dvoynoy', 'privedenie'],
    reshenie: [
      '$\\cos(\\pi-x)=-\\cos x$, $\\sin 2x=2\\sin x\\cos x$: $2\\sin x\\cos x+\\cos x=0$.',
      'Выносим $\\cos x$: $\\cos x(2\\sin x+1)=0\\Leftrightarrow\\left[\\begin{aligned}&\\cos x=0,\\\\&\\sin x=-\\dfrac{1}{2}.\\end{aligned}\\right.$',
      '$x=\\dfrac{\\pi}{2}+\\pi k$; $x=-\\dfrac{\\pi}{6}+2\\pi k$ или $x=-\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\cos(\\pi-x)=$', ['$-\\cos x$', '$\\cos x$', '$\\sin x$'], 0),
      v('Что выносим за скобку?', ['$\\cos x$', '$\\sin x$', '$2$'], 0),
      v(
        'Решения $\\sin x=-\\dfrac{1}{2}$:',
        [
          '$-\\dfrac{\\pi}{6}+2\\pi k$ и $-\\dfrac{5\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{2\\pi}{3}+2\\pi k$',
          '$-\\dfrac{\\pi}{6}+\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[\\dfrac{3\\pi}{2};\\,3\\pi\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
        '$\\dfrac{3\\pi}{2}$, $\\dfrac{11\\pi}{6}$, $\\dfrac{5\\pi}{2}$.',
      ),
    ],
  }),
  ur({
    id: 'bank-08',
    iz: 'лист «Повторение», №2',
    uravnenie: '2\\cos^2x-\\sqrt{3}\\sin(x-\\pi)-2=0',
    f: (x) => 2 * cos(x) ** 2 - sqrt(3) * sin(x - PI) - 2,
    serii: [s(u(0), 1), s(u(1, 3)), s(u(2, 3))],
    promezhutok: promezhutok(otrezok(u(-3, 2), u(0)), [true, false]),
    otbor: 'nerav',
    metody: ['privedenie', 'zamena-preobr', 'dvoynoy'],
    reshenie: [
      '$\\sin(x-\\pi)=-\\sin(\\pi-x)=-\\sin x$: $2\\cos^2x+\\sqrt{3}\\sin x-2=0$.',
      '$2\\cos^2x=2-2\\sin^2x$: $-2\\sin^2x+\\sqrt{3}\\sin x=0\\Leftrightarrow\\sin x\\left(\\sqrt{3}-2\\sin x\\right)=0$.',
      '$\\sin x=0$: $x=\\pi k$. $\\sin x=\\dfrac{\\sqrt{3}}{2}$: $x=\\dfrac{\\pi}{3}+2\\pi k$ или $x=\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\sin(x-\\pi)=$', ['$-\\sin x$', '$\\sin x$', '$-\\cos x$'], 0),
      v(
        'Что заменить, чтобы осталась одна функция?',
        ['$\\cos^2x=1-\\sin^2x$', '$\\sin x=\\sqrt{1-\\cos^2x}$', '$2\\cos^2x=1+\\cos 2x$'],
        0,
      ),
      v(
        'Множители:',
        [
          '$\\sin x=0$ или $\\sin x=\\dfrac{\\sqrt{3}}{2}$',
          '$\\sin x=0$ или $\\sin x=-\\dfrac{\\sqrt{3}}{2}$',
          'Только $\\sin x=\\dfrac{\\sqrt{3}}{2}$',
        ],
        0,
      ),
      v(
        'Корни на $\\left[-\\dfrac{3\\pi}{2};\\,0\\right)$:',
        [
          '$-\\dfrac{4\\pi}{3}$ и $-\\pi$',
          '$-\\dfrac{4\\pi}{3}$, $-\\pi$ и $0$',
          '$-\\dfrac{5\\pi}{3}$ и $-\\pi$',
        ],
        0,
        'Правый конец $0$ не входит.',
      ),
    ],
  }),
  ur({
    id: 'bank-09',
    iz: 'лист «Повторение», №5',
    uravnenie: '\\sin^2x+\\cos^2\\left(x+\\dfrac{\\pi}{4}\\right)=\\dfrac{1}{2}',
    f: (x) => sin(x) ** 2 + cos(x + PI / 4) ** 2 - 0.5,
    serii: [s(u(0), 1), s(u(1, 4), 1)],
    promezhutok: promezhutok(otrezok(u(-1), u(1, 2)), [false, true]),
    otbor: 'krug',
    metody: ['dvoynoy', 'vspomogatelnyy', 'abc', 'argument'],
    reshenie: [
      'Понижаем степень: $\\sin^2x=\\dfrac{1-\\cos 2x}{2}$, $\\cos^2\\left(x+\\dfrac{\\pi}{4}\\right)=\\dfrac{1+\\cos\\left(2x+\\frac{\\pi}{2}\\right)}{2}=\\dfrac{1-\\sin 2x}{2}$.',
      'Подставляем и умножаем на $2$: $1-\\cos 2x+1-\\sin 2x=1\\Leftrightarrow\\sin 2x+\\cos 2x=1$.',
      'Вспомогательный угол: делим на $\\sqrt{2}$, $\\sin\\left(2x+\\dfrac{\\pi}{4}\\right)=\\dfrac{\\sqrt{2}}{2}$.',
      '$2x+\\dfrac{\\pi}{4}=\\dfrac{\\pi}{4}+2\\pi k\\Leftrightarrow x=\\pi k$; $2x+\\dfrac{\\pi}{4}=\\dfrac{3\\pi}{4}+2\\pi k\\Leftrightarrow x=\\dfrac{\\pi}{4}+\\pi k$.',
    ],
    podskazki: [
      v(
        'Как избавиться от квадратов?',
        ['Формулы понижения степени', 'Замена $t=\\sin x$', 'Разделить на $\\cos^2x$'],
        0,
      ),
      v(
        '$\\cos\\left(2x+\\dfrac{\\pi}{2}\\right)=$',
        ['$-\\sin 2x$', '$\\sin 2x$', '$\\cos 2x$'],
        0,
      ),
      v(
        'Уравнение после упрощения:',
        ['$\\sin 2x+\\cos 2x=1$', '$\\sin 2x-\\cos 2x=1$', '$\\sin 2x+\\cos 2x=0$'],
        0,
      ),
      v(
        'Серии для $x$:',
        [
          '$\\pi k$ и $\\dfrac{\\pi}{4}+\\pi k$',
          '$2\\pi k$ и $\\dfrac{\\pi}{2}+2\\pi k$',
          '$\\dfrac{\\pi k}{2}$',
        ],
        0,
        'Из $2x=2\\pi k$ и $2x=\\dfrac{\\pi}{2}+2\\pi k$ делим на $2$.',
      ),
    ],
  }),
  ur({
    id: 'bank-10',
    iz: 'демоверсия 2027',
    uravnenie: '\\cos 2x+\\sqrt{2}\\cos(x+\\pi)+1=0',
    f: (x) => cos(2 * x) + sqrt(2) * cos(x + PI) + 1,
    serii: [s(u(1, 2), 1), s(u(1, 4)), s(u(-1, 4))],
    promezhutok: promezhutok(otrezok(u(-5, 2), u(-3, 2)), [true, false]),
    otbor: 'nerav',
    metody: ['dvoynoy', 'privedenie'],
    reshenie: [
      '$\\cos(x+\\pi)=-\\cos x$, $\\cos 2x=2\\cos^2x-1$: $2\\cos^2x-1-\\sqrt{2}\\cos x+1=0\\Leftrightarrow 2\\cos^2x-\\sqrt{2}\\cos x=0$.',
      'Выносим: $\\cos x\\left(2\\cos x-\\sqrt{2}\\right)=0\\Leftrightarrow\\left[\\begin{aligned}&\\cos x=0,\\\\&\\cos x=\\dfrac{\\sqrt{2}}{2}.\\end{aligned}\\right.$',
      '$x=\\dfrac{\\pi}{2}+\\pi k$; $x=\\pm\\dfrac{\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\cos(x+\\pi)=$', ['$-\\cos x$', '$\\cos x$', '$-\\sin x$'], 0),
      v(
        'Какую формулу $\\cos 2x$ взять?',
        ['$2\\cos^2x-1$', '$1-2\\sin^2x$', '$\\cos^2x-\\sin^2x$'],
        0,
        'Единицы взаимно уничтожатся.',
      ),
      v(
        'Множители:',
        [
          '$\\cos x=0$ или $\\cos x=\\dfrac{\\sqrt{2}}{2}$',
          '$\\cos x=0$ или $\\cos x=-\\dfrac{\\sqrt{2}}{2}$',
          'Только $\\cos x=\\dfrac{\\sqrt{2}}{2}$',
        ],
        0,
      ),
      v(
        'Корни на $\\left[-\\dfrac{5\\pi}{2};\\,-\\dfrac{3\\pi}{2}\\right)$:',
        [
          '$-\\dfrac{5\\pi}{2}$, $-\\dfrac{9\\pi}{4}$, $-\\dfrac{7\\pi}{4}$',
          '$-\\dfrac{9\\pi}{4}$, $-\\dfrac{7\\pi}{4}$, $-\\dfrac{3\\pi}{2}$',
          '$-\\dfrac{9\\pi}{4}$, $-\\dfrac{7\\pi}{4}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-11',
    iz: 'демоверсия 2027',
    uravnenie: '4\\cos\\left(x+\\dfrac{\\pi}{4}\\right)+2\\sqrt{2}\\cos(\\pi-x)=2',
    f: (x) => 4 * cos(x + PI / 4) + 2 * sqrt(2) * cos(PI - x) - 2,
    serii: [s(u(-1, 4)), s(u(-3, 4))],
    promezhutok: otrezok(u(1), u(4)),
    otbor: 'krug',
    metody: ['slozhenie', 'privedenie'],
    reshenie: [
      'Косинус суммы: $\\cos\\left(x+\\dfrac{\\pi}{4}\\right)=\\dfrac{\\sqrt{2}}{2}\\cos x-\\dfrac{\\sqrt{2}}{2}\\sin x$, значит $4\\cos\\left(x+\\dfrac{\\pi}{4}\\right)=2\\sqrt{2}\\cos x-2\\sqrt{2}\\sin x$.',
      'Приведение: $\\cos(\\pi-x)=-\\cos x$. Уравнение: $2\\sqrt{2}\\cos x-2\\sqrt{2}\\sin x-2\\sqrt{2}\\cos x=2\\Leftrightarrow -2\\sqrt{2}\\sin x=2$.',
      '$\\sin x=-\\dfrac{1}{\\sqrt{2}}=-\\dfrac{\\sqrt{2}}{2}$: $x=-\\dfrac{\\pi}{4}+2\\pi k$ или $x=-\\dfrac{3\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\cos\\left(x+\\dfrac{\\pi}{4}\\right)=$',
        [
          '$\\dfrac{\\sqrt{2}}{2}(\\cos x-\\sin x)$',
          '$\\dfrac{\\sqrt{2}}{2}(\\cos x+\\sin x)$',
          '$\\dfrac{\\sqrt{2}}{2}(\\sin x-\\cos x)$',
        ],
        0,
      ),
      v('$\\cos(\\pi-x)=$', ['$-\\cos x$', '$\\cos x$', '$\\sin x$'], 0),
      v(
        'После приведения подобных:',
        [
          '$\\sin x=-\\dfrac{\\sqrt{2}}{2}$',
          '$\\cos x=-\\dfrac{\\sqrt{2}}{2}$',
          '$\\sin x=\\dfrac{\\sqrt{2}}{2}$',
        ],
        0,
        'Слагаемые с $\\cos x$ взаимно уничтожаются.',
      ),
      v(
        'Сколько корней на $[\\pi;\\,4\\pi]$?',
        ['Четыре', 'Три', 'Два'],
        0,
        '$\\dfrac{5\\pi}{4}$, $\\dfrac{7\\pi}{4}$, $\\dfrac{13\\pi}{4}$, $\\dfrac{15\\pi}{4}$.',
      ),
    ],
  }),
  ur({
    id: 'bank-12',
    iz: '13-Уравнения, №2',
    uravnenie: '\\cos 2x+\\sin^2x=0{,}5',
    f: (x) => cos(2 * x) + sin(x) ** 2 - 0.5,
    serii: [s(u(1, 4), 1, 2)],
    promezhutok: otrezok(u(-3, 2), u(-1, 4)),
    otbor: 'nerav',
    metody: ['dvoynoy', 'obedinenie'],
    reshenie: [
      '$\\cos 2x=1-2\\sin^2x$: $1-\\sin^2x=\\dfrac{1}{2}\\Leftrightarrow\\sin^2x=\\dfrac{1}{2}$.',
      '$\\sin x=\\pm\\dfrac{\\sqrt{2}}{2}$: четыре точки $\\pm\\dfrac{\\pi}{4}$, $\\pm\\dfrac{3\\pi}{4}$ — через каждые $\\dfrac{\\pi}{2}$.',
      'Одной серией: $x=\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}$.',
    ],
    podskazki: [
      v(
        'После упрощения:',
        ['$\\sin^2x=\\dfrac{1}{2}$', '$\\cos^2x=\\dfrac{1}{2}$', '$\\sin^2x=\\dfrac{1}{4}$'],
        0,
      ),
      v(
        'Как расположены точки на окружности?',
        [
          'Четыре точки через $\\dfrac{\\pi}{2}$',
          'Две противоположные точки',
          'Две точки, симметричные относительно оси косинусов',
        ],
        0,
      ),
      v(
        'Ответ одной серией:',
        [
          '$\\dfrac{\\pi}{4}+\\dfrac{\\pi k}{2}$',
          '$\\dfrac{\\pi}{4}+\\pi k$',
          '$\\pm\\dfrac{\\pi}{4}+2\\pi k$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-13',
    iz: '13-Уравнения, №5',
    uravnenie: '\\cos 2x-5\\sqrt{2}\\cos x-5=0',
    f: (x) => cos(2 * x) - 5 * sqrt(2) * cos(x) - 5,
    serii: [s(u(3, 4)), s(u(-3, 4))],
    promezhutok: otrezok(u(-4), u(-1)),
    otbor: 'krug',
    metody: ['zamena-preobr', 'dvoynoy', 'zamena'],
    reshenie: [
      '$\\cos 2x=2\\cos^2x-1$: $2\\cos^2x-5\\sqrt{2}\\cos x-6=0$.',
      'Замена $t=\\cos x$, $|t|\\le1$: $2t^2-5\\sqrt{2}t-6=0$, $D=50+48=98=(7\\sqrt{2})^2$.',
      '$t=\\dfrac{5\\sqrt{2}\\pm7\\sqrt{2}}{4}$: $t=3\\sqrt{2}$ — больше $1$, не подходит; $t=-\\dfrac{\\sqrt{2}}{2}$.',
      '$\\cos x=-\\dfrac{\\sqrt{2}}{2}$: $x=\\pm\\dfrac{3\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Квадратное уравнение относительно $t=\\cos x$:',
        ['$2t^2-5\\sqrt{2}t-6=0$', '$2t^2-5\\sqrt{2}t-4=0$', '$t^2-5\\sqrt{2}t-5=0$'],
        0,
      ),
      v(
        'Корни:',
        [
          '$3\\sqrt{2}$ и $-\\dfrac{\\sqrt{2}}{2}$',
          '$-3\\sqrt{2}$ и $\\dfrac{\\sqrt{2}}{2}$',
          '$\\sqrt{2}$ и $-\\dfrac{3\\sqrt{2}}{2}$',
        ],
        0,
      ),
      v(
        'Решения $\\cos x=-\\dfrac{\\sqrt{2}}{2}$:',
        [
          '$\\pm\\dfrac{3\\pi}{4}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{4}+2\\pi k$',
          '$-\\dfrac{\\pi}{4}+\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $[-4\\pi;\\,-\\pi]$?',
        ['Три', 'Два', 'Четыре'],
        0,
        '$-\\dfrac{13\\pi}{4}$, $-\\dfrac{11\\pi}{4}$, $-\\dfrac{5\\pi}{4}$.',
      ),
    ],
  }),
  ur({
    id: 'bank-14',
    iz: '13-Уравнения, №6',
    uravnenie: '\\operatorname{tg}^2x+\\left(1+\\sqrt{3}\\right)\\operatorname{tg}x+\\sqrt{3}=0',
    f: (x) => tg(x) ** 2 + (1 + sqrt(3)) * tg(x) + sqrt(3),
    odz: (x) => Math.abs(cos(x)) > 1e-6,
    serii: [s(u(-1, 4), 1), s(u(-1, 3), 1)],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'nerav',
    metody: ['zamena'],
    reshenie: [
      'ОДЗ: $\\cos x\\ne0$. Замена $t=\\operatorname{tg}x$ (любое число): $t^2+\\left(1+\\sqrt{3}\\right)t+\\sqrt{3}=0$.',
      'По теореме Виета сумма корней $-1-\\sqrt{3}$, произведение $\\sqrt{3}$: $t=-1$ и $t=-\\sqrt{3}$.',
      '$\\operatorname{tg}x=-1$: $x=-\\dfrac{\\pi}{4}+\\pi k$; $\\operatorname{tg}x=-\\sqrt{3}$: $x=-\\dfrac{\\pi}{3}+\\pi k$. Обе серии входят в ОДЗ.',
    ],
    podskazki: [
      v(
        'Корни $t^2+(1+\\sqrt{3})t+\\sqrt{3}=0$:',
        ['$-1$ и $-\\sqrt{3}$', '$1$ и $\\sqrt{3}$', '$-1$ и $\\sqrt{3}$'],
        0,
      ),
      v(
        '$\\operatorname{tg}x=-\\sqrt{3}$ при',
        [
          '$x=-\\dfrac{\\pi}{3}+\\pi k$',
          '$x=-\\dfrac{\\pi}{6}+\\pi k$',
          '$x=\\pm\\dfrac{\\pi}{3}+\\pi k$',
        ],
        0,
      ),
      v(
        'Корни на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$:',
        [
          '$\\dfrac{5\\pi}{3}$ и $\\dfrac{7\\pi}{4}$',
          '$\\dfrac{2\\pi}{3}$ и $\\dfrac{3\\pi}{4}$',
          '$\\dfrac{5\\pi}{3}$, $\\dfrac{7\\pi}{4}$ и $\\dfrac{8\\pi}{3}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-15',
    iz: '13-Уравнения, №10',
    uravnenie: '\\sqrt{3}\\operatorname{tg}(7\\pi-2x)=-1',
    f: (x) => sqrt(3) * tg(7 * PI - 2 * x) + 1,
    odz: (x) => Math.abs(cos(2 * x)) > 1e-6,
    serii: [s(u(1, 12), 1, 2)],
    promezhutok: otrezok(u(-1), u(0)),
    otbor: 'krug',
    metody: ['privedenie', 'argument'],
    reshenie: [
      'Период тангенса $\\pi$, и тангенс нечётный: $\\operatorname{tg}(7\\pi-2x)=\\operatorname{tg}(-2x)=-\\operatorname{tg}2x$.',
      'Уравнение: $-\\sqrt{3}\\operatorname{tg}2x=-1\\Leftrightarrow\\operatorname{tg}2x=\\dfrac{\\sqrt{3}}{3}$.',
      '$2x=\\dfrac{\\pi}{6}+\\pi k\\Leftrightarrow x=\\dfrac{\\pi}{12}+\\dfrac{\\pi k}{2}$. При этом $\\cos 2x\\ne0$ — ОДЗ выполнено.',
    ],
    podskazki: [
      v(
        '$\\operatorname{tg}(7\\pi-2x)=$',
        ['$-\\operatorname{tg}2x$', '$\\operatorname{tg}2x$', '$\\operatorname{ctg}2x$'],
        0,
        'Сдвиг на $7\\pi$ — несколько периодов тангенса.',
      ),
      v(
        'Уравнение для $2x$:',
        [
          '$\\operatorname{tg}2x=\\dfrac{\\sqrt{3}}{3}$',
          '$\\operatorname{tg}2x=-\\dfrac{\\sqrt{3}}{3}$',
          '$\\operatorname{tg}2x=\\sqrt{3}$',
        ],
        0,
      ),
      v(
        'Решения для $x$:',
        [
          '$\\dfrac{\\pi}{12}+\\dfrac{\\pi k}{2}$',
          '$\\dfrac{\\pi}{12}+\\pi k$',
          '$\\dfrac{\\pi}{6}+\\dfrac{\\pi k}{2}$',
        ],
        0,
      ),
      v(
        'Корни на $[-\\pi;\\,0]$:',
        [
          '$-\\dfrac{11\\pi}{12}$ и $-\\dfrac{5\\pi}{12}$',
          '$-\\dfrac{5\\pi}{12}$',
          '$-\\dfrac{11\\pi}{12}$, $-\\dfrac{5\\pi}{12}$ и $0$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-16',
    iz: '13-Уравнения, №11',
    uravnenie: '\\cos 2x=\\sin\\left(x+\\dfrac{\\pi}{2}\\right)',
    f: (x) => cos(2 * x) - sin(x + PI / 2),
    serii: [s(u(0)), s(u(2, 3)), s(u(-2, 3))],
    promezhutok: otrezok(u(-3), u(-1)),
    otbor: 'nerav',
    metody: ['privedenie', 'dvoynoy', 'zamena'],
    reshenie: [
      '$\\sin\\left(x+\\dfrac{\\pi}{2}\\right)=\\cos x$, $\\cos 2x=2\\cos^2x-1$: $2\\cos^2x-\\cos x-1=0$.',
      'Замена $t=\\cos x$: $2t^2-t-1=0$, корни $t=1$ и $t=-\\dfrac{1}{2}$.',
      '$\\cos x=1$: $x=2\\pi k$; $\\cos x=-\\dfrac{1}{2}$: $x=\\pm\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\sin\\left(x+\\dfrac{\\pi}{2}\\right)=$', ['$\\cos x$', '$-\\cos x$', '$\\sin x$'], 0),
      v(
        'Корни $2t^2-t-1=0$:',
        ['$1$ и $-\\dfrac{1}{2}$', '$-1$ и $\\dfrac{1}{2}$', '$2$ и $-1$'],
        0,
      ),
      v(
        'Решения $\\cos x=-\\dfrac{1}{2}$:',
        [
          '$\\pm\\dfrac{2\\pi}{3}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{3}+2\\pi k$',
          '$-\\dfrac{\\pi}{3}+2\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $[-3\\pi;\\,-\\pi]$?',
        ['Три', 'Два', 'Четыре'],
        0,
        '$-\\dfrac{8\\pi}{3}$, $-2\\pi$, $-\\dfrac{4\\pi}{3}$.',
      ),
    ],
  }),
  ur({
    id: 'bank-17',
    iz: '13-Уравнения, №13',
    uravnenie: '6\\sin^2x+15\\sin\\left(\\dfrac{3\\pi}{2}+x\\right)-12=0',
    f: (x) => 6 * sin(x) ** 2 + 15 * sin((3 * PI) / 2 + x) - 12,
    serii: [s(u(2, 3)), s(u(-2, 3))],
    promezhutok: otrezok(u(1, 2), u(3)),
    otbor: 'krug',
    metody: ['privedenie', 'zamena-preobr', 'zamena'],
    reshenie: [
      '$\\sin\\left(\\dfrac{3\\pi}{2}+x\\right)=-\\cos x$ (функция меняется, в четвёртой четверти синус отрицателен). $\\sin^2x=1-\\cos^2x$.',
      '$6-6\\cos^2x-15\\cos x-12=0\\Leftrightarrow 2\\cos^2x+5\\cos x+2=0$.',
      'Замена $t=\\cos x$: корни $t=-\\dfrac{1}{2}$ и $t=-2$; $t=-2$ не подходит.',
      '$\\cos x=-\\dfrac{1}{2}$: $x=\\pm\\dfrac{2\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\sin\\left(\\dfrac{3\\pi}{2}+x\\right)=$', ['$-\\cos x$', '$\\cos x$', '$-\\sin x$'], 0),
      v(
        'Квадратное уравнение после упрощения:',
        ['$2t^2+5t+2=0$', '$2t^2-5t+2=0$', '$6t^2+15t+6=12$'],
        0,
      ),
      v('Какой корень отбросить?', ['$-2$', '$-\\dfrac{1}{2}$', 'Никакой'], 0),
      v(
        'Корни на $\\left[\\dfrac{\\pi}{2};\\,3\\pi\\right]$:',
        [
          '$\\dfrac{2\\pi}{3}$, $\\dfrac{4\\pi}{3}$, $\\dfrac{8\\pi}{3}$',
          '$\\dfrac{2\\pi}{3}$, $\\dfrac{4\\pi}{3}$',
          '$\\dfrac{4\\pi}{3}$, $\\dfrac{8\\pi}{3}$, $\\dfrac{10\\pi}{3}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-18',
    iz: '13-Уравнения, №14',
    uravnenie: '2\\sin^2\\left(\\dfrac{3\\pi}{2}+x\\right)=\\sqrt{3}\\cos x',
    f: (x) => 2 * sin((3 * PI) / 2 + x) ** 2 - sqrt(3) * cos(x),
    serii: [s(u(1, 2), 1), s(u(1, 6)), s(u(-1, 6))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['privedenie-kvadrat', 'dvoynoy'],
    reshenie: [
      'Под квадратом знак не важен: $\\sin^2\\left(\\dfrac{3\\pi}{2}+x\\right)=\\cos^2x$. Уравнение: $2\\cos^2x-\\sqrt{3}\\cos x=0$.',
      'Выносим $\\cos x$: $\\cos x\\left(2\\cos x-\\sqrt{3}\\right)=0\\Leftrightarrow\\left[\\begin{aligned}&\\cos x=0,\\\\&\\cos x=\\dfrac{\\sqrt{3}}{2}.\\end{aligned}\\right.$',
      '$x=\\dfrac{\\pi}{2}+\\pi k$; $x=\\pm\\dfrac{\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\sin^2\\left(\\dfrac{3\\pi}{2}+x\\right)=$',
        ['$\\cos^2x$', '$\\sin^2x$', '$-\\cos^2x$'],
        0,
        'Функция меняется, а знак после возведения в квадрат не важен.',
      ),
      v(
        'Можно ли разделить на $\\cos x$?',
        ['Нет, выносим за скобку', 'Да, $\\cos x\\ne0$', 'Да, если $x\\ne0$'],
        0,
        'При $\\cos x=0$ уравнение верно — это тоже корни.',
      ),
      v(
        'Решения $\\cos x=\\dfrac{\\sqrt{3}}{2}$:',
        [
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{3}+2\\pi k$',
          '$\\dfrac{\\pi}{6}+\\pi k$',
        ],
        0,
      ),
      v(
        'Корни на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$:',
        [
          '$-\\dfrac{11\\pi}{6}$, $-\\dfrac{3\\pi}{2}$, $-\\dfrac{\\pi}{2}$',
          '$-\\dfrac{3\\pi}{2}$, $-\\dfrac{\\pi}{2}$',
          '$-\\dfrac{11\\pi}{6}$, $-\\dfrac{3\\pi}{2}$, $-\\dfrac{\\pi}{6}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-19',
    iz: '13-Уравнения, №17',
    uravnenie: '\\cos 2x-\\sin\\left(\\dfrac{\\pi}{2}+x\\right)+1=0',
    f: (x) => cos(2 * x) - sin(PI / 2 + x) + 1,
    serii: [s(u(1, 2), 1), s(u(1, 3)), s(u(-1, 3))],
    promezhutok: otrezok(u(2), u(3)),
    otbor: 'krug',
    metody: ['privedenie', 'dvoynoy'],
    reshenie: [
      '$\\sin\\left(\\dfrac{\\pi}{2}+x\\right)=\\cos x$, $\\cos 2x=2\\cos^2x-1$: $2\\cos^2x-\\cos x=0$.',
      '$\\cos x(2\\cos x-1)=0$: $\\cos x=0$ или $\\cos x=\\dfrac{1}{2}$.',
      '$x=\\dfrac{\\pi}{2}+\\pi k$; $x=\\pm\\dfrac{\\pi}{3}+2\\pi k$.',
    ],
    podskazki: [
      v('$\\sin\\left(\\dfrac{\\pi}{2}+x\\right)=$', ['$\\cos x$', '$-\\cos x$', '$\\sin x$'], 0),
      v(
        'Уравнение после замены $\\cos 2x$:',
        ['$2\\cos^2x-\\cos x=0$', '$2\\cos^2x-\\cos x+2=0$', '$1-2\\sin^2x-\\cos x=0$'],
        0,
      ),
      v(
        'Решения $\\cos x=\\dfrac{1}{2}$:',
        [
          '$\\pm\\dfrac{\\pi}{3}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
          '$\\dfrac{\\pi}{3}+\\pi k$',
        ],
        0,
      ),
      v(
        'Корни на $[2\\pi;\\,3\\pi]$:',
        [
          '$\\dfrac{7\\pi}{3}$ и $\\dfrac{5\\pi}{2}$',
          '$\\dfrac{7\\pi}{3}$, $\\dfrac{5\\pi}{2}$ и $\\dfrac{8\\pi}{3}$',
          '$2\\pi$ и $\\dfrac{5\\pi}{2}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-20',
    iz: '13-Уравнения, №18',
    uravnenie: '\\cos^2(\\pi-x)=\\dfrac{1}{2}+\\cos^2\\left(\\dfrac{3\\pi}{2}+x\\right)',
    f: (x) => cos(PI - x) ** 2 - 0.5 - cos((3 * PI) / 2 + x) ** 2,
    serii: [s(u(1, 6), 1), s(u(-1, 6), 1)],
    promezhutok: otrezok(u(-1), u(1, 2)),
    otbor: 'nerav',
    metody: ['privedenie-kvadrat', 'dvoynoy', 'argument'],
    reshenie: [
      'Под квадратом знак не важен: $\\cos^2(\\pi-x)=\\cos^2x$, $\\cos^2\\left(\\dfrac{3\\pi}{2}+x\\right)=\\sin^2x$.',
      'Уравнение: $\\cos^2x-\\sin^2x=\\dfrac{1}{2}\\Leftrightarrow\\cos 2x=\\dfrac{1}{2}$.',
      '$2x=\\pm\\dfrac{\\pi}{3}+2\\pi k\\Leftrightarrow x=\\pm\\dfrac{\\pi}{6}+\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\cos^2\\left(\\dfrac{3\\pi}{2}+x\\right)=$',
        ['$\\sin^2x$', '$\\cos^2x$', '$-\\sin^2x$'],
        0,
      ),
      v('$\\cos^2x-\\sin^2x=$', ['$\\cos 2x$', '$1$', '$\\sin 2x$'], 0),
      v(
        'Решения $\\cos 2x=\\dfrac{1}{2}$:',
        [
          '$x=\\pm\\dfrac{\\pi}{6}+\\pi k$',
          '$x=\\pm\\dfrac{\\pi}{3}+2\\pi k$',
          '$x=\\pm\\dfrac{\\pi}{6}+2\\pi k$',
        ],
        0,
        'Делим на $2$ и угол, и период.',
      ),
      v(
        'Сколько корней на $\\left[-\\pi;\\,\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
        '$-\\dfrac{5\\pi}{6}$, $-\\dfrac{\\pi}{6}$, $\\dfrac{\\pi}{6}$.',
      ),
    ],
  }),
  ur({
    id: 'bank-21',
    iz: '13-Уравнения, №19',
    uravnenie: '\\sin 2x+\\sqrt{3}\\sin x=0',
    f: (x) => sin(2 * x) + sqrt(3) * sin(x),
    serii: [s(u(0), 1), s(u(5, 6)), s(u(-5, 6))],
    promezhutok: otrezok(u(1), u(5, 2)),
    otbor: 'krug',
    metody: ['dvoynoy'],
    reshenie: [
      '$\\sin 2x=2\\sin x\\cos x$: $2\\sin x\\cos x+\\sqrt{3}\\sin x=0\\Leftrightarrow\\sin x\\left(2\\cos x+\\sqrt{3}\\right)=0$.',
      '$\\sin x=0$: $x=\\pi k$.',
      '$\\cos x=-\\dfrac{\\sqrt{3}}{2}$: $x=\\pm\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v('Что выносим за скобку?', ['$\\sin x$', '$\\cos x$', '$\\sqrt{3}$'], 0),
      v(
        'Решения $\\cos x=-\\dfrac{\\sqrt{3}}{2}$:',
        [
          '$\\pm\\dfrac{5\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{2\\pi}{3}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
        ],
        0,
      ),
      v(
        'Корни на $\\left[\\pi;\\,\\dfrac{5\\pi}{2}\\right]$:',
        [
          '$\\pi$, $\\dfrac{7\\pi}{6}$, $2\\pi$',
          '$\\pi$, $2\\pi$',
          '$\\dfrac{7\\pi}{6}$, $\\dfrac{17\\pi}{6}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-22',
    iz: '13-Уравнения, №20',
    uravnenie: '\\sin 2x+\\sqrt{2}\\sin x=2\\cos x+\\sqrt{2}',
    f: (x) => sin(2 * x) + sqrt(2) * sin(x) - 2 * cos(x) - sqrt(2),
    serii: [s(u(1, 2)), s(u(3, 4)), s(u(-3, 4))],
    promezhutok: otrezok(u(-2), u(-1, 2)),
    otbor: 'nerav',
    metody: ['dvoynoy'],
    reshenie: [
      'Переносим всё влево: $2\\sin x\\cos x+\\sqrt{2}\\sin x-2\\cos x-\\sqrt{2}=0$.',
      'Группируем: $\\sin x\\left(2\\cos x+\\sqrt{2}\\right)-\\left(2\\cos x+\\sqrt{2}\\right)=0\\Leftrightarrow(\\sin x-1)\\left(2\\cos x+\\sqrt{2}\\right)=0$.',
      '$\\sin x=1$: $x=\\dfrac{\\pi}{2}+2\\pi k$. $\\cos x=-\\dfrac{\\sqrt{2}}{2}$: $x=\\pm\\dfrac{3\\pi}{4}+2\\pi k$.',
    ],
    podskazki: [
      v(
        'Как разложить левую часть на множители?',
        [
          'Группировкой: общий множитель $2\\cos x+\\sqrt{2}$',
          'Вынести $\\sin x$ из всех слагаемых',
          'Разделить на $\\cos x$',
        ],
        0,
      ),
      v(
        'Множители:',
        [
          '$(\\sin x-1)(2\\cos x+\\sqrt{2})$',
          '$(\\sin x+1)(2\\cos x-\\sqrt{2})$',
          '$(\\cos x-1)(2\\sin x+\\sqrt{2})$',
        ],
        0,
      ),
      v(
        'Решения $\\sin x=1$:',
        ['$\\dfrac{\\pi}{2}+2\\pi k$', '$\\dfrac{\\pi}{2}+\\pi k$', '$2\\pi k$'],
        0,
      ),
      v(
        'Корни на $\\left[-2\\pi;\\,-\\dfrac{\\pi}{2}\\right]$:',
        [
          '$-\\dfrac{3\\pi}{2}$, $-\\dfrac{5\\pi}{4}$, $-\\dfrac{3\\pi}{4}$',
          '$-\\dfrac{3\\pi}{2}$, $-\\dfrac{3\\pi}{4}$',
          '$-\\dfrac{7\\pi}{4}$, $-\\dfrac{5\\pi}{4}$, $-\\dfrac{3\\pi}{4}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-23',
    iz: '13-Уравнения, №21',
    uravnenie: '\\cos^2x-\\dfrac{1}{2}\\sin 2x+\\cos x=\\sin x',
    f: (x) => cos(x) ** 2 - 0.5 * sin(2 * x) + cos(x) - sin(x),
    serii: [s(u(1, 4), 1), s(u(1))],
    promezhutok: otrezok(u(-3, 2), u(1, 2)),
    otbor: 'krug',
    metody: ['dvoynoy', 'odnorodnye-1'],
    reshenie: [
      '$\\dfrac{1}{2}\\sin 2x=\\sin x\\cos x$. Переносим $\\sin x$ влево: $\\cos^2x-\\sin x\\cos x+\\cos x-\\sin x=0$.',
      'Группируем: $\\cos x(\\cos x-\\sin x)+(\\cos x-\\sin x)=0\\Leftrightarrow(\\cos x-\\sin x)(\\cos x+1)=0$.',
      '$\\cos x=\\sin x$: если $\\cos x=0$, то и $\\sin x=0$ — противоречие с $\\sin^2x+\\cos^2x=1$; делим на $\\cos x$: $\\operatorname{tg}x=1$, $x=\\dfrac{\\pi}{4}+\\pi k$.',
      '$\\cos x=-1$: $x=\\pi+2\\pi k$.',
    ],
    podskazki: [
      v('$\\dfrac{1}{2}\\sin 2x=$', ['$\\sin x\\cos x$', '$\\sin x$', '$2\\sin x\\cos x$'], 0),
      v(
        'Общий множитель после группировки:',
        ['$\\cos x-\\sin x$', '$\\cos x+1$', '$\\sin x+1$'],
        0,
      ),
      v(
        'Решения $\\cos x=\\sin x$:',
        [
          '$\\dfrac{\\pi}{4}+\\pi k$',
          '$\\dfrac{\\pi}{4}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{4}+\\pi k$',
        ],
        0,
      ),
      v(
        'Корни на $\\left[-\\dfrac{3\\pi}{2};\\,\\dfrac{\\pi}{2}\\right]$:',
        [
          '$-\\pi$, $-\\dfrac{3\\pi}{4}$, $\\dfrac{\\pi}{4}$',
          '$-\\dfrac{3\\pi}{4}$, $\\dfrac{\\pi}{4}$',
          '$-\\pi$, $-\\dfrac{5\\pi}{4}$, $\\dfrac{\\pi}{4}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-24',
    iz: '13-Уравнения, №22',
    uravnenie: '\\cos\\left(\\dfrac{3\\pi}{2}+2x\\right)=\\cos x',
    f: (x) => cos((3 * PI) / 2 + 2 * x) - cos(x),
    serii: [s(u(1, 2), 1), s(u(1, 6)), s(u(5, 6))],
    promezhutok: otrezok(u(-2), u(-1)),
    otbor: 'nerav',
    metody: ['privedenie', 'dvoynoy'],
    reshenie: [
      '$\\cos\\left(\\dfrac{3\\pi}{2}+2x\\right)=\\sin 2x$ (функция меняется, в четвёртой четверти косинус положителен). Уравнение: $2\\sin x\\cos x=\\cos x$.',
      'Переносим и выносим: $\\cos x(2\\sin x-1)=0$.',
      '$\\cos x=0$: $x=\\dfrac{\\pi}{2}+\\pi k$. $\\sin x=\\dfrac{1}{2}$: $x=\\dfrac{\\pi}{6}+2\\pi k$ или $x=\\dfrac{5\\pi}{6}+2\\pi k$.',
    ],
    podskazki: [
      v(
        '$\\cos\\left(\\dfrac{3\\pi}{2}+2x\\right)=$',
        ['$\\sin 2x$', '$-\\sin 2x$', '$\\cos 2x$'],
        0,
      ),
      v(
        'Можно ли разделить обе части на $\\cos x$?',
        ['Нет — выносим $\\cos x$ за скобку', 'Да, это равносильно', 'Да, если $\\cos x>0$'],
        0,
      ),
      v(
        'Решения $\\sin x=\\dfrac{1}{2}$:',
        [
          '$\\dfrac{\\pi}{6}+2\\pi k$ и $\\dfrac{5\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{6}+2\\pi k$',
          '$\\pm\\dfrac{\\pi}{3}+2\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $[-2\\pi;\\,-\\pi]$?',
        ['Три', 'Два', 'Четыре'],
        0,
        '$-\\dfrac{11\\pi}{6}$, $-\\dfrac{3\\pi}{2}$, $-\\dfrac{7\\pi}{6}$.',
      ),
    ],
  }),
  ur({
    id: 'bank-25',
    iz: '13-Уравнения, №24',
    uravnenie: '\\sin 2x-2\\sqrt{3}\\sin^2x+4\\cos x-4\\sqrt{3}\\sin x=0',
    f: (x) => sin(2 * x) - 2 * sqrt(3) * sin(x) ** 2 + 4 * cos(x) - 4 * sqrt(3) * sin(x),
    serii: [s(u(1, 6), 1)],
    promezhutok: otrezok(u(1), u(3)),
    otbor: 'krug',
    metody: ['dvoynoy', 'odnorodnye-1'],
    reshenie: [
      '$\\sin 2x=2\\sin x\\cos x$. Группируем: $2\\sin x\\left(\\cos x-\\sqrt{3}\\sin x\\right)+4\\left(\\cos x-\\sqrt{3}\\sin x\\right)=0$.',
      '$\\left(\\cos x-\\sqrt{3}\\sin x\\right)(2\\sin x+4)=0$. Второй множитель не равен нулю: $\\sin x=-2$ невозможно.',
      '$\\cos x=\\sqrt{3}\\sin x$ — однородное первой степени. Пусть $\\sin x=0$. Тогда и $\\cos x=0$, что противоречит $\\sin^2x+\\cos^2x=1$. Делим на $\\sin x$: $\\operatorname{ctg}x=\\sqrt{3}$, то есть $\\operatorname{tg}x=\\dfrac{\\sqrt{3}}{3}$.',
      '$x=\\dfrac{\\pi}{6}+\\pi k$.',
    ],
    podskazki: [
      v(
        'Общий множитель после группировки:',
        ['$\\cos x-\\sqrt{3}\\sin x$', '$\\sin x+2$', '$\\cos x+\\sqrt{3}\\sin x$'],
        0,
      ),
      v(
        'Что даёт множитель $2\\sin x+4$?',
        ['Ничего: $\\sin x=-2$ невозможно', '$x=-\\dfrac{\\pi}{2}+2\\pi k$', '$x=\\pi k$'],
        0,
      ),
      v(
        'Решения $\\cos x=\\sqrt{3}\\sin x$:',
        ['$\\dfrac{\\pi}{6}+\\pi k$', '$\\dfrac{\\pi}{3}+\\pi k$', '$\\dfrac{\\pi}{6}+2\\pi k$'],
        0,
      ),
      v(
        'Корни на $[\\pi;\\,3\\pi]$:',
        [
          '$\\dfrac{7\\pi}{6}$ и $\\dfrac{13\\pi}{6}$',
          '$\\dfrac{7\\pi}{6}$, $\\dfrac{13\\pi}{6}$ и $\\dfrac{19\\pi}{6}$',
          '$\\dfrac{4\\pi}{3}$ и $\\dfrac{7\\pi}{3}$',
        ],
        0,
      ),
    ],
  }),
  ur({
    id: 'bank-26',
    iz: '13-Уравнения, №26',
    uravnenie: '\\sqrt{3}\\sin 2x+3\\cos 2x=0',
    f: (x) => sqrt(3) * sin(2 * x) + 3 * cos(2 * x),
    serii: [s(u(-1, 6), 1, 2)],
    promezhutok: otrezok(u(-1), u(1, 2)),
    otbor: 'nerav',
    metody: ['odnorodnye-1', 'argument'],
    reshenie: [
      'Однородное первой степени относительно $2x$. Пусть $\\cos 2x=0$. Тогда из уравнения $\\sin 2x=0$, что противоречит $\\sin^2 2x+\\cos^2 2x=1$. Значит, $\\cos 2x\\ne0$, делим на $\\sqrt{3}\\cos 2x$.',
      '$\\operatorname{tg}2x=-\\dfrac{3}{\\sqrt{3}}=-\\sqrt{3}$.',
      '$2x=-\\dfrac{\\pi}{3}+\\pi k\\Leftrightarrow x=-\\dfrac{\\pi}{6}+\\dfrac{\\pi k}{2}$.',
    ],
    podskazki: [
      v(
        'На что делим?',
        ['На $\\cos 2x$ — он не равен нулю', 'На $\\sin 2x$ — он не равен нулю', 'На $\\cos x$'],
        0,
      ),
      v('$\\operatorname{tg}2x=$', ['$-\\sqrt{3}$', '$-\\dfrac{\\sqrt{3}}{3}$', '$\\sqrt{3}$'], 0),
      v(
        'Решения для $x$:',
        [
          '$-\\dfrac{\\pi}{6}+\\dfrac{\\pi k}{2}$',
          '$-\\dfrac{\\pi}{3}+\\pi k$',
          '$-\\dfrac{\\pi}{6}+\\pi k$',
        ],
        0,
      ),
      v(
        'Сколько корней на $\\left[-\\pi;\\,\\dfrac{\\pi}{2}\\right]$?',
        ['Три', 'Два', 'Четыре'],
        0,
        '$-\\dfrac{2\\pi}{3}$, $-\\dfrac{\\pi}{6}$, $\\dfrac{\\pi}{3}$.',
      ),
    ],
  }),
  ...BANK_IRR_14,
  ...BANK_LOG_14,
  ...BANK_POKAZ_14,
  ...BANK_KOMB_14,
];
