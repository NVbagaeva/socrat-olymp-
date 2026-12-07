/**
 * Разборы тренировочных работ главы «kombinirovannye» (content/teoriya16.ts):
 * ключ — id задания. Формат и правила — content/razbory16/index.ts.
 */

import type { Razbor16 } from '@/content/teoriya16';

export const RAZBORY_KOMBINIROVANNYE: Record<string, Razbor16> = {
  'km-1': {
    shagi: [
      'Неравенство имеет смысл: $x+1>0\\;\\Leftrightarrow\\;x>-1$. ОДЗ: $x\\in(-1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $3^x-9=3^x-3^2$ и $\\log_2(x+1)=\\log_2(x+1)-\\log_2 1$. Заменяем каждый множитель по таблице:',
          tex: '(3-1)(x-2)\\cdot(2-1)(x+1-1)\\ge0',
        },
        { text: 'Числа $3-1$ и $2-1$ положительны — на знак не влияют.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 0 },
      ],
      znak: '>=',
      odz: '(-1;\\,+\\infty)',
    },
  },
  'km-2': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+4>0,\\\\\\log_3(x+4)\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-4,\\\\\\log_3(x+4)\\ne\\log_3 1\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-4,\\\\x+4\\ne1\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-4,\\\\x\\ne-3.\\end{cases}$ ОДЗ: $x\\in(-4;\\,-3)\\cup(-3;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $4=2^2$, $0=\\log_3 1$ и заменяем числитель и знаменатель по таблице:',
          tex: '\\dfrac{2^x-2^2}{\\log_3(x+4)-\\log_3 1}\\le0\\;\\Leftrightarrow\\;\\dfrac{(2-1)(x-2)}{(3-1)(x+4-1)}\\le0',
        },
        { text: 'Числа $2-1$ и $3-1$ положительны — на знак не влияют.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 3, znamenatel: true },
      ],
      znak: '<=',
      odz: '(-4;\\,-3)\\cup(-3;\\,+\\infty)',
    },
  },
  'km-3': {
    shagi: ['Неравенство имеет смысл: $x>0$. ОДЗ: $x\\in(0;\\,+\\infty)$.'],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=5^0$, $3=\\log_2 8$ и заменяем каждый множитель по таблице:',
          tex: '(5^x-5^0)(\\log_2 x-\\log_2 8)\\le0\\;\\Leftrightarrow\\;(5-1)(x-0)\\cdot(2-1)(x-8)\\le0',
        },
        { text: 'Числа $5-1$ и $2-1$ положительны — на знак не влияют.' },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -8 },
      ],
      znak: '<=',
      odz: '(0;\\,+\\infty)',
    },
  },
  'km-4': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x-1>0,\\\\x-4\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>1,\\\\x\\ne4.\\end{cases}$ ОДЗ: $x\\in(1;\\,4)\\cup(4;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $0=\\log_{\\frac{1}{2}}1$ и заменяем числитель по таблице:',
          tex: '\\dfrac{\\log_{\\frac{1}{2}}(x-1)-\\log_{\\frac{1}{2}}1}{x-4}\\ge0\\;\\Leftrightarrow\\;\\dfrac{\\left(\\frac{1}{2}-1\\right)(x-1-1)}{x-4}\\ge0\\;\\Leftrightarrow\\;\\dfrac{2-x}{x-4}\\ge0',
        },
        {
          text: 'Основание $\\frac{1}{2}<1$: множитель $\\frac{1}{2}-1=-\\frac{1}{2}$ отрицателен. Умножили на $2>0$ и внесли минус в скобку: $-(x-2)=2-x$.',
        },
      ],
      mnozhiteli: [
        { a: -1, b: 2, bSperedi: true },
        { a: 1, b: -4, znamenatel: true },
      ],
      znak: '>=',
      odz: '(1;\\,4)\\cup(4;\\,+\\infty)',
    },
  },
  'km-5': {
    shagi: [
      'Неравенство имеет смысл: $x+1\\ge0\\;\\Leftrightarrow\\;x\\ge-1$. ОДЗ: $x\\in[-1;\\,+\\infty)$.',
      'Корень неотрицателен, поэтому разбираем два случая: $\\left[\\begin{aligned}&x+1=0,\\\\&\\begin{cases}x+1>0,\\\\4^x-16\\le0.\\end{cases}\\end{aligned}\\right.$',
      'Первый случай: $x+1=0\\;\\Leftrightarrow\\;x=-1$ — произведение равно нулю, неравенство верно.',
      'Второй случай: корень положителен, делим на него — знак не меняется. Записываем $16=4^2$ и заменяем по таблице: $4^x-4^2\\le0\\;\\Leftrightarrow\\;(4-1)(x-2)\\le0\\;\\Leftrightarrow\\;x-2\\le0$. Основание $4>1$ — знак сохранился: $x\\le2$. С условием $x>-1$: $x\\in(-1;\\,2]$.',
      'Объединяем: $x=-1$ и $(-1;\\,2]$, то есть $x\\in[-1;\\,2]$.',
    ],
  },
  'km-6': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}6-x\\ge0,\\\\x-1>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\le6,\\\\x>1.\\end{cases}$ ОДЗ: $x\\in(1;\\,6]$.',
      'Корень неотрицателен, поэтому разбираем два случая: $\\left[\\begin{aligned}&6-x=0,\\\\&\\begin{cases}6-x>0,\\\\\\log_2(x-1)\\ge0.\\end{cases}\\end{aligned}\\right.$',
      'Первый случай: $6-x=0\\;\\Leftrightarrow\\;x=6$. Логарифм при этом определён: $\\log_2 5$. Произведение равно нулю, неравенство верно.',
      'Второй случай: корень положителен, делим на него — знак не меняется. Записываем $0=\\log_2 1$ и заменяем по таблице: $\\log_2(x-1)-\\log_2 1\\ge0\\;\\Leftrightarrow\\;(2-1)(x-1-1)\\ge0\\;\\Leftrightarrow\\;x-2\\ge0$. Основание $2>1$ — знак сохранился: $x\\ge2$. С условиями $1<x<6$: $x\\in[2;\\,6)$.',
      'Объединяем: $[2;\\,6)$ и $x=6$, то есть $x\\in[2;\\,6]$.',
    ],
  },
  'km-7': {
    shagi: [
      'Неравенство имеет смысл: $x+2\\ne0\\;\\Leftrightarrow\\;x\\ne-2$. ОДЗ: $x\\in(-\\infty;\\,-2)\\cup(-2;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Делим на $x^2+1>0$ — знак не меняется. Записываем $27=3^3$ и заменяем по таблице:',
          tex: '\\dfrac{3^x-3^3}{x+2}\\le0\\;\\Leftrightarrow\\;\\dfrac{(3-1)(x-3)}{x+2}\\le0',
        },
        { text: 'Число $3-1$ положительно — на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 2, znamenatel: true },
      ],
      znak: '<=',
      odz: '(-\\infty;\\,-2)\\cup(-2;\\,+\\infty)',
    },
  },
  'km-8': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x^2>0,\\\\x+1\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\ne0,\\\\x\\ne-1.\\end{cases}$ ОДЗ: $x\\in(-\\infty;\\,-1)\\cup(-1;\\,0)\\cup(0;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $4=\\log_2 16$ и заменяем числитель по таблице:',
          tex: '\\dfrac{\\log_2(x^2)-\\log_2 16}{x+1}\\ge0\\;\\Leftrightarrow\\;\\dfrac{(2-1)(x^2-16)}{x+1}\\ge0',
        },
        { text: 'Число $2-1$ положительно. Раскладываем $x^2-16=(x-4)(x+4)$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -4 },
        { a: 1, b: 4 },
        { a: 1, b: 1, znamenatel: true },
      ],
      znak: '>=',
      odz: '(-\\infty;\\,-1)\\cup(-1;\\,0)\\cup(0;\\,+\\infty)',
    },
  },
  'km-9': {
    shagi: [
      'Неравенство имеет смысл при всех $x$. ОДЗ: $x\\in\\mathbb{R}$.',
      'Модуль неотрицателен, поэтому разбираем два случая: $\\left[\\begin{aligned}&|x-5|=0,\\\\&\\begin{cases}|x-5|>0,\\\\2^x-8\\le0.\\end{cases}\\end{aligned}\\right.$',
      'Первый случай: $|x-5|=0\\;\\Leftrightarrow\\;x=5$ — произведение равно нулю, неравенство верно.',
      'Второй случай: $|x-5|>0\\;\\Leftrightarrow\\;x\\ne5$, делим на модуль — знак не меняется. Записываем $8=2^3$ и заменяем по таблице: $2^x-2^3\\le0\\;\\Leftrightarrow\\;(2-1)(x-3)\\le0\\;\\Leftrightarrow\\;x-3\\le0$. Основание $2>1$ — знак сохранился: $x\\le3$. Условие $x\\ne5$ выполнено: $x\\in(-\\infty;\\,3]$.',
      'Объединяем: $(-\\infty;\\,3]$ и $x=5$.',
    ],
  },
  'km-10': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x>0,\\\\x\\ne1,\\\\3x-2>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne1,\\\\x>\\frac{2}{3}\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>\\frac{2}{3},\\\\x\\ne1.\\end{cases}$ ОДЗ: $x\\in\\left(\\frac{2}{3};\\,1\\right)\\cup(1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_x x$. Основание переменное — заменяем по таблице $\\log_a f-\\log_a g\\;\\to\\;(a-1)(f-g)$:',
          tex: '\\log_x(3x-2)-\\log_x x\\ge0\\;\\Leftrightarrow\\;(x-1)(3x-2-x)\\ge0\\;\\Leftrightarrow\\;(x-1)(2x-2)\\ge0',
        },
        {
          text: 'Выносим $2$: $(x-1)(2x-2)=2(x-1)^2$. Делим на $2>0$:',
          tex: '(x-1)^2\\ge0',
        },
      ],
      mnozhiteli: [{ a: 1, b: -1, stepen: 2 }],
      znak: '>=',
      odz: '(\\frac{2}{3};\\,1)\\cup(1;\\,+\\infty)',
    },
  },
  'kz-1': {
    shagi: ['Неравенство имеет смысл: $x>0$. ОДЗ: $x\\in(0;\\,+\\infty)$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Обе части положительны. Логарифмируем по основанию $2>1$ — знак сохраняется:',
          tex: '\\log_2\\left(x^{\\log_2 x}\\right)<\\log_2(8x^2)\\;\\Leftrightarrow\\;\\log_2 x\\cdot\\log_2 x<3+2\\log_2 x',
        },
        { text: 'Замена $t=\\log_2 x$ — ограничений на $t$ нет:', tex: 't^2-2t-3<0' },
        { text: 'Корни $t^2-2t-3=0$: $t=3$ и $t=-1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 1 },
      ],
      znak: '<',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $-1=\\log_2\\dfrac{1}{2}$, $3=\\log_2 8$. Основание $2>1$ — знаки сохраняем:',
            tex: '\\log_2\\dfrac{1}{2}<\\log_2 x<\\log_2 8\\;\\Leftrightarrow\\;\\dfrac{1}{2}<x<8',
          },
          { text: 'Промежуток $\\left(\\dfrac{1}{2};\\,8\\right)$ лежит в ОДЗ.' },
        ],
        otvet: '(\\frac{1}{2};\\,8)',
      },
    },
  },
  'kz-2': {
    shagi: ['Неравенство имеет смысл: $x>0$. ОДЗ: $x\\in(0;\\,+\\infty)$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Обе части положительны. Логарифмируем по основанию $3>1$ — знак сохраняется:',
          tex: '\\log_3\\left(x^{\\log_3 x}\\right)\\ge\\log_3 81\\;\\Leftrightarrow\\;\\log_3 x\\cdot\\log_3 x\\ge4',
        },
        { text: 'Замена $t=\\log_3 x$ — ограничений на $t$ нет:', tex: 't^2-4\\ge0' },
        { text: 'Корни $t^2-4=0$: $t=2$ и $t=-2$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 2 },
      ],
      znak: '>=',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $-2=\\log_3\\dfrac{1}{9}$, $2=\\log_3 9$. Основание $3>1$ — знаки сохраняем:',
            tex: '\\left[\\begin{aligned}&\\log_3 x\\le\\log_3\\dfrac{1}{9},\\\\&\\log_3 x\\ge\\log_3 9\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x\\le\\dfrac{1}{9},\\\\&x\\ge9.\\end{aligned}\\right.',
          },
          {
            text: 'С учётом ОДЗ $x>0$: $x\\in\\left(0;\\,\\dfrac{1}{9}\\right]\\cup[9;\\,+\\infty)$.',
          },
        ],
        otvet: '(0;\\,\\frac{1}{9}]\\cup[9;\\,+\\infty)',
      },
    },
  },
  'kz-3': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+2>0,\\\\\\log_2(x+2)\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-2,\\\\\\log_2(x+2)\\ne\\log_2 1\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-2,\\\\x+2\\ne1\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-2,\\\\x\\ne-1.\\end{cases}$ ОДЗ: $x\\in(-2;\\,-1)\\cup(-1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Числитель — квадратный трёхчлен относительно $3^x$: $9^x-4\\cdot3^x+3=(3^x)^2-4\\cdot3^x+3$. Корни $t^2-4t+3=0$: $t=1$ и $t=3$. Раскладываем:',
          tex: '\\dfrac{(3^x-1)(3^x-3)}{\\log_2(x+2)}\\ge0',
        },
        {
          text: 'Записываем $1=3^0$, $3=3^1$, $0=\\log_2 1$ и заменяем каждый множитель по таблице:',
          tex: '\\dfrac{(3^x-3^0)(3^x-3^1)}{\\log_2(x+2)-\\log_2 1}\\ge0\\;\\Leftrightarrow\\;\\dfrac{(3-1)(x-0)\\cdot(3-1)(x-1)}{(2-1)(x+2-1)}\\ge0',
        },
        { text: 'Числа $3-1$ и $2-1$ положительны — на знак не влияют.' },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -1 },
        { a: 1, b: 1, znamenatel: true },
      ],
      znak: '>=',
      odz: '(-2;\\,-1)\\cup(-1;\\,+\\infty)',
    },
  },
  'kz-4': {
    shagi: [
      'Неравенство имеет смысл: $x^2-9\\ne0\\;\\Leftrightarrow\\;(x-3)(x+3)\\ne0\\;\\Leftrightarrow\\;\\begin{cases}x\\ne3,\\\\x\\ne-3.\\end{cases}$ ОДЗ: $x\\in(-\\infty;\\,-3)\\cup(-3;\\,3)\\cup(3;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Числитель — квадратный трёхчлен относительно $2^x$: $4^x-3\\cdot2^x+2=(2^x)^2-3\\cdot2^x+2$. Корни $t^2-3t+2=0$: $t=1$ и $t=2$. Раскладываем:',
          tex: '\\dfrac{(2^x-1)(2^x-2)}{(x-3)(x+3)}\\le0',
        },
        {
          text: 'Записываем $1=2^0$, $2=2^1$ и заменяем множители числителя по таблице:',
          tex: '\\dfrac{(2-1)(x-0)\\cdot(2-1)(x-1)}{(x-3)(x+3)}\\le0',
        },
        { text: 'Число $2-1$ положительно — на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -1 },
        { a: 1, b: -3, znamenatel: true },
        { a: 1, b: 3, znamenatel: true },
      ],
      znak: '<=',
      odz: '(-\\infty;\\,-3)\\cup(-3;\\,3)\\cup(3;\\,+\\infty)',
    },
  },
  'kz-5': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x-1\\ge0,\\\\x>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\ge1,\\\\x>0\\end{cases}\\Leftrightarrow\\;x\\ge1$. ОДЗ: $x\\in[1;\\,+\\infty)$.',
      'Корень неотрицателен, поэтому разбираем два случая: $\\left[\\begin{aligned}&x-1=0,\\\\&\\begin{cases}x-1>0,\\\\\\log_2^2x-1\\le0.\\end{cases}\\end{aligned}\\right.$',
      'Первый случай: $x-1=0\\;\\Leftrightarrow\\;x=1$ — произведение равно нулю, неравенство верно.',
      'Второй случай: корень положителен, делим на него — знак не меняется. Раскладываем: $\\log_2^2x-1=(\\log_2 x-1)(\\log_2 x+1)$. При $x>1$ имеем $\\log_2 x>0$, значит, $\\log_2 x+1>0$ — множитель постоянного знака, делим на него.',
      'Остаётся $\\log_2 x-1\\le0$. Записываем $1=\\log_2 2$ и заменяем по таблице: $\\log_2 x-\\log_2 2\\le0\\;\\Leftrightarrow\\;(2-1)(x-2)\\le0\\;\\Leftrightarrow\\;x-2\\le0$, то есть $x\\le2$. С условием $x>1$: $x\\in(1;\\,2]$.',
      'Объединяем: $x=1$ и $(1;\\,2]$, то есть $x\\in[1;\\,2]$.',
    ],
  },
  'kz-6': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x>0,\\\\x-5\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne5.\\end{cases}$ ОДЗ: $x\\in(0;\\,5)\\cup(5;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Раскладываем числитель как разность квадратов и записываем $2=\\log_3 9$, $-2=\\log_3\\frac{1}{9}$:',
          tex: '\\dfrac{(\\log_3 x-2)(\\log_3 x+2)}{x-5}\\ge0\\;\\Leftrightarrow\\;\\dfrac{\\left(\\log_3 x-\\log_3 9\\right)\\left(\\log_3 x-\\log_3\\frac{1}{9}\\right)}{x-5}\\ge0',
        },
        {
          text: 'Заменяем множители числителя по таблице:',
          tex: '\\dfrac{(3-1)(x-9)\\cdot(3-1)\\left(x-\\frac{1}{9}\\right)}{x-5}\\ge0',
        },
        {
          text: 'Число $3-1$ положительно. Записываем $x-\\frac{1}{9}=\\frac{1}{9}(9x-1)$, число $\\frac{1}{9}>0$ тоже отбрасываем.',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -9 },
        { a: 9, b: -1 },
        { a: 1, b: -5, znamenatel: true },
      ],
      znak: '>=',
      odz: '(0;\\,5)\\cup(5;\\,+\\infty)',
    },
  },
  'kz-7': {
    shagi: [
      'Неравенство имеет смысл: $x-1>0\\;\\Leftrightarrow\\;x>1$. ОДЗ: $x\\in(1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Раскладываем $x^2-4x=x(x-4)$. Записываем $0=\\log_{0{,}2}1$ и заменяем логарифм по таблице:',
          tex: 'x(x-4)\\left(\\log_{0{,}2}(x-1)-\\log_{0{,}2}1\\right)\\le0\\;\\Leftrightarrow\\;x(x-4)\\cdot(0{,}2-1)(x-1-1)\\le0',
        },
        {
          text: 'Основание $0{,}2<1$: множитель $0{,}2-1=-0{,}8$ отрицателен. Делим на $0{,}8>0$ и вносим минус в скобку: $-(x-2)=2-x$.',
          tex: 'x(x-4)(2-x)\\le0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -4 },
        { a: -1, b: 2, bSperedi: true },
      ],
      znak: '<=',
      odz: '(1;\\,+\\infty)',
    },
  },
  'kz-8': {
    shagi: [
      'Неравенство имеет смысл: $2^x-4\\ne0\\;\\Leftrightarrow\\;2^x\\ne2^2\\;\\Leftrightarrow\\;x\\ne2$. ОДЗ: $x\\in(-\\infty;\\,2)\\cup(2;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $3=|3|$, $4=2^2$ и заменяем числитель и знаменатель по таблице:',
          tex: '\\dfrac{|x|-|3|}{2^x-2^2}\\ge0\\;\\Leftrightarrow\\;\\dfrac{(x-3)(x+3)}{(2-1)(x-2)}\\ge0',
        },
        { text: 'Число $2-1$ положительно — на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 3 },
        { a: 1, b: -2, znamenatel: true },
      ],
      znak: '>=',
      odz: '(-\\infty;\\,2)\\cup(2;\\,+\\infty)',
    },
  },
  'kz-9': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+1>0,\\\\x+1\\ne1,\\\\5-x>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-1,\\\\x\\ne0,\\\\x<5.\\end{cases}$ ОДЗ: $x\\in(-1;\\,0)\\cup(0;\\,5)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_{x+1}(x+1)$. Основание переменное — заменяем по таблице $\\log_a f-\\log_a g\\;\\to\\;(a-1)(f-g)$:',
          tex: '\\log_{x+1}(5-x)-\\log_{x+1}(x+1)>0\\;\\Leftrightarrow\\;(x+1-1)(5-x-x-1)>0\\;\\Leftrightarrow\\;x(4-2x)>0',
        },
        { text: 'Выносим $2$: $4-2x=2(2-x)$. Делим на $2>0$:', tex: 'x(2-x)>0' },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: -1, b: 2, bSperedi: true },
      ],
      znak: '>',
      odz: '(-1;\\,0)\\cup(0;\\,5)',
    },
  },
  'kz-10': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+4\\ge0,\\\\3^x-1\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\ge-4,\\\\3^x\\ne3^0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\ge-4,\\\\x\\ne0.\\end{cases}$ ОДЗ: $x\\in[-4;\\,0)\\cup(0;\\,+\\infty)$.',
      'Корень неотрицателен, поэтому разбираем два случая: $\\left[\\begin{aligned}&x+4=0,\\\\&\\begin{cases}x+4>0,\\\\3^x-1>0.\\end{cases}\\end{aligned}\\right.$ Во втором случае числитель положителен, и дробь неотрицательна только при положительном знаменателе (равняться нулю знаменатель не может).',
      'Первый случай: $x+4=0\\;\\Leftrightarrow\\;x=-4$. Знаменатель $3^{-4}-1\\ne0$, дробь равна нулю — неравенство верно.',
      'Второй случай: записываем $1=3^0$ и заменяем по таблице: $3^x-3^0>0\\;\\Leftrightarrow\\;(3-1)(x-0)>0\\;\\Leftrightarrow\\;x>0$. Основание $3>1$ — знак сохранился. С условием $x>-4$: $x\\in(0;\\,+\\infty)$.',
      'Объединяем: $x=-4$ и $(0;\\,+\\infty)$.',
    ],
  },
};
