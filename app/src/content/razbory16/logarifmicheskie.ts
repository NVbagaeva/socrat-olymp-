/**
 * Разборы тренировочных работ главы «logarifmicheskie» (content/teoriya16.ts):
 * ключ — id задания. Формат и правила — content/razbory16/index.ts.
 */

import type { Razbor16 } from '@/content/teoriya16';

export const RAZBORY_LOGARIFMICHESKIE: Record<string, Razbor16> = {
  'lo-1': {
    shagi: [
      'Неравенство имеет смысл: $x-2>0\\;\\Leftrightarrow\\;x>2$. ОДЗ: $x\\in(2;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $2=\\log_3 9$. Основание $3>1$ — знак сохраняем:',
          tex: '\\log_3(x-2)<\\log_3 9\\;\\Leftrightarrow\\;x-2<9\\;\\Leftrightarrow\\;x-11<0',
        },
      ],
      mnozhiteli: [{ a: 1, b: -11 }],
      znak: '<',
      odz: '(2;\\,+\\infty)',
    },
  },
  'lo-2': {
    shagi: [
      'Неравенство имеет смысл: $x+1>0\\;\\Leftrightarrow\\;x>-1$. ОДЗ: $x\\in(-1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $-2=\\log_{\\frac{1}{2}}\\left(\\dfrac{1}{2}\\right)^{-2}=\\log_{\\frac{1}{2}}4$. Основание $\\dfrac{1}{2}<1$ — знак меняем:',
          tex: 'x+1\\le4\\;\\Leftrightarrow\\;x-3\\le0',
        },
      ],
      mnozhiteli: [{ a: 1, b: -3 }],
      znak: '<=',
      odz: '(-1;\\,+\\infty)',
    },
  },
  'lo-3': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}3x-1>0,\\\\x+5>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>\\dfrac{1}{3},\\\\x>-5\\end{cases}\\Leftrightarrow\\;x>\\dfrac{1}{3}$. ОДЗ: $x\\in\\left(\\dfrac{1}{3};\\,+\\infty\\right)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Основание $2>1$ — логарифм возрастает, знак сохраняем:',
          tex: '3x-1>x+5\\;\\Leftrightarrow\\;2x>6\\;\\Leftrightarrow\\;x-3>0',
        },
      ],
      mnozhiteli: [{ a: 1, b: -3 }],
      znak: '>',
      odz: '(\\frac{1}{3};\\,+\\infty)',
    },
  },
  'lo-4': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x-1>0,\\\\5-x>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>1,\\\\x<5\\end{cases}\\Leftrightarrow\\;1<x<5$. ОДЗ: $x\\in(1;\\,5)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Основание $0{,}5<1$ — логарифм убывает, знак меняем:',
          tex: 'x-1<5-x\\;\\Leftrightarrow\\;2x<6\\;\\Leftrightarrow\\;x-3<0',
        },
      ],
      mnozhiteli: [{ a: 1, b: -3 }],
      znak: '<',
      odz: '(1;\\,5)',
    },
  },
  'lo-5': {
    shagi: [
      'Неравенство имеет смысл: $x^2-4x>0\\;\\Leftrightarrow\\;x(x-4)>0\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x<0,\\\\&x>4.\\end{aligned}\\right.$ ОДЗ: $x\\in(-\\infty;\\,0)\\cup(4;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_5 5$. Основание $5>1$ — знак сохраняем:',
          tex: '\\log_5(x^2-4x)\\le\\log_5 5\\;\\Leftrightarrow\\;x^2-4x\\le5\\;\\Leftrightarrow\\;x^2-4x-5\\le0',
        },
        { text: 'Корни $x^2-4x-5=0$: $x=5$ и $x=-1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -5 },
        { a: 1, b: 1 },
      ],
      znak: '<=',
      odz: '(-\\infty;\\,0)\\cup(4;\\,+\\infty)',
    },
  },
  'lo-6': {
    shagi: [
      'Неравенство имеет смысл: $x^2+2x>0\\;\\Leftrightarrow\\;x(x+2)>0\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x<-2,\\\\&x>0.\\end{aligned}\\right.$ ОДЗ: $x\\in(-\\infty;\\,-2)\\cup(0;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $3=\\log_2 8$. Основание $2>1$ — знак сохраняем:',
          tex: '\\log_2(x^2+2x)\\ge\\log_2 8\\;\\Leftrightarrow\\;x^2+2x\\ge8\\;\\Leftrightarrow\\;x^2+2x-8\\ge0',
        },
        { text: 'Корни $x^2+2x-8=0$: $x=2$ и $x=-4$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 4 },
      ],
      znak: '>=',
      odz: '(-\\infty;\\,-2)\\cup(0;\\,+\\infty)',
    },
  },
  'lo-7': {
    shagi: [
      'Неравенство имеет смысл: $x^2-5x+6>0\\;\\Leftrightarrow\\;(x-2)(x-3)>0\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x<2,\\\\&x>3.\\end{aligned}\\right.$ ОДЗ: $x\\in(-\\infty;\\,2)\\cup(3;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $-1=\\log_{\\frac{1}{2}}\\left(\\dfrac{1}{2}\\right)^{-1}=\\log_{\\frac{1}{2}}2$. Основание $\\dfrac{1}{2}<1$ — знак меняем:',
          tex: 'x^2-5x+6\\le2\\;\\Leftrightarrow\\;x^2-5x+4\\le0',
        },
        { text: 'Корни $x^2-5x+4=0$: $x=4$ и $x=1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -4 },
        { a: 1, b: -1 },
      ],
      znak: '<=',
      odz: '(-\\infty;\\,2)\\cup(3;\\,+\\infty)',
    },
  },
  'lo-8': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+1>0,\\\\x-1>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-1,\\\\x>1\\end{cases}\\Leftrightarrow\\;x>1$. ОДЗ: $x\\in(1;\\,+\\infty)$.',
      'На ОДЗ сумма логарифмов — логарифм произведения: $\\log_3(x+1)+\\log_3(x-1)=\\log_3\\bigl((x+1)(x-1)\\bigr)=\\log_3(x^2-1)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_3 3$. Основание $3>1$ — знак сохраняем:',
          tex: '\\log_3(x^2-1)<\\log_3 3\\;\\Leftrightarrow\\;x^2-1<3\\;\\Leftrightarrow\\;x^2-4<0',
        },
        { text: 'Корни $x^2-4=0$: $x=2$ и $x=-2$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 2 },
      ],
      znak: '<',
      odz: '(1;\\,+\\infty)',
    },
  },
  'lo-9': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x-2>0,\\\\x-3>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>2,\\\\x>3\\end{cases}\\Leftrightarrow\\;x>3$. ОДЗ: $x\\in(3;\\,+\\infty)$.',
      'На ОДЗ сумма логарифмов — логарифм произведения: $\\log_2(x-2)+\\log_2(x-3)=\\log_2\\bigl((x-2)(x-3)\\bigr)=\\log_2(x^2-5x+6)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_2 2$. Основание $2>1$ — знак сохраняем:',
          tex: '\\log_2(x^2-5x+6)\\le\\log_2 2\\;\\Leftrightarrow\\;x^2-5x+6\\le2\\;\\Leftrightarrow\\;x^2-5x+4\\le0',
        },
        { text: 'Корни $x^2-5x+4=0$: $x=4$ и $x=1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -4 },
        { a: 1, b: -1 },
      ],
      znak: '<=',
      odz: '(3;\\,+\\infty)',
    },
  },
  'lo-10': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+3>0,\\\\x^2+1>0\\end{cases}\\Leftrightarrow\\;x>-3$: второе условие верно при всех $x$, так как $x^2+1\\ge1$. ОДЗ: $x\\in(-3;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Основание $0{,}2<1$ — логарифм убывает, знак меняем:',
          tex: 'x+3\\ge x^2+1\\;\\Leftrightarrow\\;x^2-x-2\\le0',
        },
        { text: 'Корни $x^2-x-2=0$: $x=2$ и $x=-1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 1 },
      ],
      znak: '<=',
      odz: '(-3;\\,+\\infty)',
    },
  },
  'lz-1': {
    shagi: ['Неравенство имеет смысл: $x>0$. ОДЗ: $x\\in(0;\\,+\\infty)$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        { text: 'Замена $t=\\log_3 x$ — ограничений на $t$ нет:', tex: 't^2-t-2>0' },
        { text: 'Корни $t^2-t-2=0$: $t=2$ и $t=-1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 1 },
      ],
      znak: '>',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $-1=\\log_3\\dfrac{1}{3}$, $2=\\log_3 9$. Основание $3>1$ — знаки сохраняем:',
            tex: '\\left[\\begin{aligned}&\\log_3 x<\\log_3\\dfrac{1}{3},\\\\&\\log_3 x>\\log_3 9\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x<\\dfrac{1}{3},\\\\&x>9.\\end{aligned}\\right.',
          },
          {
            text: 'С учётом ОДЗ $x>0$: $x\\in\\left(0;\\,\\dfrac{1}{3}\\right)\\cup(9;\\,+\\infty)$.',
          },
        ],
        otvet: '(0;\\,\\frac{1}{3})\\cup(9;\\,+\\infty)',
      },
    },
  },
  'lz-2': {
    shagi: ['Неравенство имеет смысл: $x>0$. ОДЗ: $x\\in(0;\\,+\\infty)$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        { text: 'Замена $t=\\log_2 x$ — ограничений на $t$ нет:', tex: 't^2-4t+3\\le0' },
        { text: 'Корни $t^2-4t+3=0$: $t=1$ и $t=3$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -3 },
      ],
      znak: '<=',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $1=\\log_2 2$, $3=\\log_2 8$. Основание $2>1$ — знаки сохраняем:',
            tex: '\\log_2 2\\le\\log_2 x\\le\\log_2 8\\;\\Leftrightarrow\\;2\\le x\\le8',
          },
          { text: 'Промежуток $[2;\\,8]$ лежит в ОДЗ.' },
        ],
        otvet: '[2;\\,8]',
      },
    },
  },
  'lz-3': {
    shagi: ['Неравенство имеет смысл: $x>0$. ОДЗ: $x\\in(0;\\,+\\infty)$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        { text: 'Замена $t=\\log_2 x$ — ограничений на $t$ нет:', tex: 't^2+t-2\\ge0' },
        { text: 'Корни $t^2+t-2=0$: $t=1$ и $t=-2$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 2 },
      ],
      znak: '>=',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $-2=\\log_2\\dfrac{1}{4}$, $1=\\log_2 2$. Основание $2>1$ — знаки сохраняем:',
            tex: '\\left[\\begin{aligned}&\\log_2 x\\le\\log_2\\dfrac{1}{4},\\\\&\\log_2 x\\ge\\log_2 2\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x\\le\\dfrac{1}{4},\\\\&x\\ge2.\\end{aligned}\\right.',
          },
          {
            text: 'С учётом ОДЗ $x>0$: $x\\in\\left(0;\\,\\dfrac{1}{4}\\right]\\cup[2;\\,+\\infty)$.',
          },
        ],
        otvet: '(0;\\,\\frac{1}{4}]\\cup[2;\\,+\\infty)',
      },
    },
  },
  'lz-4': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x>0,\\\\\\log_3 x-2\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\\\log_3 x\\ne\\log_3 9\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne9.\\end{cases}$ ОДЗ: $x\\in(0;\\,9)\\cup(9;\\,+\\infty)$.',
    ],
    mi: {
      peremennaya: 't',
      privedenie: [{ text: 'Замена $t=\\log_3 x$:', tex: '\\dfrac{t+1}{t-2}<0' }],
      mnozhiteli: [
        { a: 1, b: 1 },
        { a: 1, b: -2, znamenatel: true },
      ],
      znak: '<',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $-1=\\log_3\\dfrac{1}{3}$, $2=\\log_3 9$. Основание $3>1$ — знаки сохраняем:',
            tex: '\\log_3\\dfrac{1}{3}<\\log_3 x<\\log_3 9\\;\\Leftrightarrow\\;\\dfrac{1}{3}<x<9',
          },
          { text: 'Промежуток $\\left(\\dfrac{1}{3};\\,9\\right)$ лежит в ОДЗ.' },
        ],
        otvet: '(\\frac{1}{3};\\,9)',
      },
    },
  },
  'lz-5': {
    shagi: ['Неравенство имеет смысл: $x>0$. ОДЗ: $x\\in(0;\\,+\\infty)$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=\\log_5 x$ — ограничений на $t$ нет:',
          tex: 't^2\\le1\\;\\Leftrightarrow\\;t^2-1\\le0',
        },
        { text: 'Корни $t^2-1=0$: $t=1$ и $t=-1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 1 },
      ],
      znak: '<=',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $-1=\\log_5\\dfrac{1}{5}$, $1=\\log_5 5$. Основание $5>1$ — знаки сохраняем:',
            tex: '\\log_5\\dfrac{1}{5}\\le\\log_5 x\\le\\log_5 5\\;\\Leftrightarrow\\;\\dfrac{1}{5}\\le x\\le5',
          },
          { text: 'Промежуток $\\left[\\dfrac{1}{5};\\,5\\right]$ лежит в ОДЗ.' },
        ],
        otvet: '[\\frac{1}{5};\\,5]',
      },
    },
  },
  'lz-6': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x>0,\\\\x\\ne1,\\\\3x-2>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne1,\\\\x>\\dfrac{2}{3}\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>\\dfrac{2}{3},\\\\x\\ne1.\\end{cases}$ ОДЗ: $x\\in\\left(\\dfrac{2}{3};\\,1\\right)\\cup(1;\\,+\\infty)$.',
      'Основание $x$ зависит от $x$ — применяем замену множителя: разность $\\log_p f-\\log_p g$ на ОДЗ имеет тот же знак, что $(p-1)(f-g)$. Множитель $p-1$ сам учитывает оба случая: $p>1$ и $0<p<1$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $2=\\log_x x^2$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_x(3x-2)-\\log_x x^2>0\\;\\Leftrightarrow\\;(x-1)(3x-2-x^2)>0',
        },
        {
          text: 'Корни $x^2-3x+2=0$: $x=1$ и $x=2$, поэтому $3x-2-x^2=-(x-1)(x-2)$. Умножаем на $-1$ — знак меняем:',
          tex: '(x-1)^2(x-2)<0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1, stepen: 2 },
        { a: 1, b: -2 },
      ],
      znak: '<',
      odz: '(\\frac{2}{3};\\,1)\\cup(1;\\,+\\infty)',
    },
  },
  'lz-7': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x>0,\\\\x\\ne1,\\\\x+6>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne1,\\\\x>-6\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne1.\\end{cases}$ ОДЗ: $x\\in(0;\\,1)\\cup(1;\\,+\\infty)$.',
      'Основание $x$ зависит от $x$ — применяем замену множителя: разность $\\log_p f-\\log_p g$ на ОДЗ имеет тот же знак, что $(p-1)(f-g)$. Множитель $p-1$ сам учитывает оба случая: $p>1$ и $0<p<1$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $2=\\log_x x^2$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_x(x+6)-\\log_x x^2\\le0\\;\\Leftrightarrow\\;(x-1)(x+6-x^2)\\le0',
        },
        {
          text: 'Корни $x^2-x-6=0$: $x=3$ и $x=-2$, поэтому',
          tex: 'x+6-x^2=(3-x)(x+2)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: -1, b: 3, bSperedi: true },
        { a: 1, b: 2 },
      ],
      znak: '<=',
      odz: '(0;\\,1)\\cup(1;\\,+\\infty)',
    },
  },
  'lz-8': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x-1>0,\\\\x-1\\ne1,\\\\x+1>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>1,\\\\x\\ne2,\\\\x>-1\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>1,\\\\x\\ne2.\\end{cases}$ ОДЗ: $x\\in(1;\\,2)\\cup(2;\\,+\\infty)$.',
      'Основание $x-1$ зависит от $x$ — применяем замену множителя: разность $\\log_p f-\\log_p g$ на ОДЗ имеет тот же знак, что $(p-1)(f-g)$. Множитель $p-1$ сам учитывает оба случая: $p>1$ и $0<p<1$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $2=\\log_{x-1}(x-1)^2$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_{x-1}(x+1)-\\log_{x-1}(x-1)^2<0\\;\\Leftrightarrow\\;(x-1-1)\\bigl(x+1-(x-1)^2\\bigr)<0',
        },
        {
          text: 'Упрощаем вторую скобку: $x+1-(x^2-2x+1)=3x-x^2=x(3-x)$.',
          tex: '(x-2)\\cdot x(3-x)<0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 0 },
        { a: -1, b: 3, bSperedi: true },
      ],
      znak: '<',
      odz: '(1;\\,2)\\cup(2;\\,+\\infty)',
    },
  },
  'lz-9': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}3-x>0,\\\\3-x\\ne1,\\\\x+5>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x<3,\\\\x\\ne2,\\\\x>-5.\\end{cases}$ ОДЗ: $x\\in(-5;\\,2)\\cup(2;\\,3)$.',
      'Основание $3-x$ зависит от $x$ — применяем замену множителя: разность $\\log_p f-\\log_p g$ на ОДЗ имеет тот же знак, что $(p-1)(f-g)$. Множитель $p-1$ сам учитывает оба случая: $p>1$ и $0<p<1$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_{3-x}(3-x)$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_{3-x}(x+5)-\\log_{3-x}(3-x)\\ge0\\;\\Leftrightarrow\\;(3-x-1)\\bigl(x+5-(3-x)\\bigr)\\ge0',
        },
        { text: 'Упрощаем скобки:', tex: '(2-x)(2x+2)\\ge0' },
      ],
      mnozhiteli: [
        { a: -1, b: 2, bSperedi: true },
        { a: 2, b: 2 },
      ],
      znak: '>=',
      odz: '(-5;\\,2)\\cup(2;\\,3)',
    },
  },
  'lz-10': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+1>0,\\\\x+1\\ne1,\\\\5-x>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-1,\\\\x\\ne0,\\\\x<5.\\end{cases}$ ОДЗ: $x\\in(-1;\\,0)\\cup(0;\\,5)$.',
      'Основание $x+1$ зависит от $x$ — применяем замену множителя: разность $\\log_p f-\\log_p g$ на ОДЗ имеет тот же знак, что $(p-1)(f-g)$. Множитель $p-1$ сам учитывает оба случая: $p>1$ и $0<p<1$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_{x+1}(x+1)$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_{x+1}(5-x)-\\log_{x+1}(x+1)\\le0\\;\\Leftrightarrow\\;(x+1-1)\\bigl(5-x-(x+1)\\bigr)\\le0',
        },
        { text: 'Упрощаем скобки:', tex: 'x(4-2x)\\le0' },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: -2, b: 4, bSperedi: true },
      ],
      znak: '<=',
      odz: '(-1;\\,0)\\cup(0;\\,5)',
    },
  },
};
