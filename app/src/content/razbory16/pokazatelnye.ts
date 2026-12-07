/**
 * Разборы тренировочных работ главы «pokazatelnye» (content/teoriya16.ts):
 * ключ — id задания. Формат и правила — content/razbory16/index.ts.
 */

import type { Razbor16 } from '@/content/teoriya16';

export const RAZBORY_POKAZATELNYE: Record<string, Razbor16> = {
  'pk-1': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Записываем $8=2^3$: $2^{x-3}>2^3$.',
      'Основание $2>1$ — знак сохраняем: $x-3>3\\;\\Leftrightarrow\\;x>6$.',
    ],
  },
  'pk-2': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Записываем $4=2^2=\\left(\\dfrac{1}{2}\\right)^{-2}$: $\\left(\\dfrac{1}{2}\\right)^x\\le\\left(\\dfrac{1}{2}\\right)^{-2}$.',
      'Основание $\\dfrac{1}{2}<1$ — знак меняем: $x\\ge-2$.',
    ],
  },
  'pk-3': {
    shagi: ['Неравенство имеет смысл при всех $x$: показатель определён везде.'],
    mi: {
      privedenie: [
        {
          text: 'Записываем $\\dfrac{1}{25}=5^{-2}$. Основание $5>1$ — знак сохраняем:',
          tex: '5^{x^2-3x}\\le5^{-2}\\;\\Leftrightarrow\\;x^2-3x\\le-2\\;\\Leftrightarrow\\;x^2-3x+2\\le0',
        },
        { text: 'Корни $x^2-3x+2=0$: $x=1$ и $x=2$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -2 },
      ],
      znak: '<=',
    },
  },
  'pk-4': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Записываем $0{,}04=0{,}2^2$: $0{,}2^{x-1}\\ge0{,}2^2$.',
      'Основание $0{,}2<1$ — знак меняем: $x-1\\le2\\;\\Leftrightarrow\\;x\\le3$.',
    ],
  },
  'pk-5': {
    shagi: ['Неравенство имеет смысл при всех $x$: показатели определены везде.'],
    mi: {
      privedenie: [
        {
          text: 'Записываем $9^{x+4}=\\bigl(3^2\\bigr)^{x+4}=3^{2x+8}$. Основание $3>1$ — знак сохраняем:',
          tex: '3^{x^2}>3^{2x+8}\\;\\Leftrightarrow\\;x^2>2x+8\\;\\Leftrightarrow\\;x^2-2x-8>0',
        },
        { text: 'Корни $x^2-2x-8=0$: $x=4$ и $x=-2$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -4 },
        { a: 1, b: 2 },
      ],
      znak: '>',
    },
  },
  'pk-6': {
    shagi: ['Неравенство имеет смысл при всех $x$: показатель определён везде.'],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\left(\\dfrac{2}{3}\\right)^0$. Основание $\\dfrac{2}{3}<1$ — функция убывает, знак меняем:',
          tex: '\\left(\\dfrac{2}{3}\\right)^{x^2-4}\\ge\\left(\\dfrac{2}{3}\\right)^{0}\\;\\Leftrightarrow\\;x^2-4\\le0',
        },
        { text: 'Корни $x^2-4=0$: $x=2$ и $x=-2$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 2 },
      ],
      znak: '<=',
    },
  },
  'pk-7': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Основание $7>1$ — знак сохраняем: $2x-5<x-1\\;\\Leftrightarrow\\;x<4$.',
    ],
  },
  'pk-8': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Степень $2^x$ положительна при всех $x$: $2^x>0>-3$. Неравенство верно при любом $x$.',
    ],
  },
  'pk-9': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Выносим за скобки степень с наименьшим показателем: $3^{x+2}+3^x=3^x\\bigl(3^2+1\\bigr)=10\\cdot3^x$.',
      'Делим на $10>0$: $3^x\\le9\\;\\Leftrightarrow\\;3^x\\le3^2$.',
      'Основание $3>1$ — знак сохраняем: $x\\le2$.',
    ],
  },
  'pk-10': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Выносим за скобки степень с наименьшим показателем: $2^{x+3}-2^{x+1}=2^{x+1}\\bigl(2^2-1\\bigr)=3\\cdot2^{x+1}$.',
      'Делим на $3>0$: $2^{x+1}>16\\;\\Leftrightarrow\\;2^{x+1}>2^4$.',
      'Основание $2>1$ — знак сохраняем: $x+1>4\\;\\Leftrightarrow\\;x>3$.',
    ],
  },
  'pz-1': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=2^x$, $t>0$. Тогда $4^x=\\bigl(2^x\\bigr)^2=t^2$:',
          tex: 't^2-6t+8<0',
        },
        { text: 'Корни $t^2-6t+8=0$: $t=2$ и $t=4$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: -4 },
      ],
      znak: '<',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Возвращаемся к $x$. Основание $2>1$ — знаки сохраняем:',
            tex: '2<2^x<4\\;\\Leftrightarrow\\;2^1<2^x<2^2\\;\\Leftrightarrow\\;1<x<2',
          },
        ],
        otvet: '(1;\\,2)',
      },
    },
  },
  'pz-2': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=3^x$, $t>0$. Тогда $9^x=\\bigl(3^x\\bigr)^2=t^2$:',
          tex: 't^2-2t-3\\ge0',
        },
        { text: 'Корни $t^2-2t-3=0$: $t=3$ и $t=-1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 1 },
      ],
      znak: '>=',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Возвращаемся к $x$. Основание $3>1$ — знак сохраняем:',
            tex: '3^x\\ge3\\;\\Leftrightarrow\\;3^x\\ge3^1\\;\\Leftrightarrow\\;x\\ge1',
          },
        ],
        otvet: '[1;\\,+\\infty)',
      },
    },
  },
  'pz-3': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=5^x$, $t>0$. Тогда $25^x=\\bigl(5^x\\bigr)^2=t^2$:',
          tex: 't^2+t-30>0',
        },
        { text: 'Корни $t^2+t-30=0$: $t=5$ и $t=-6$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -5 },
        { a: 1, b: 6 },
      ],
      znak: '>',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Возвращаемся к $x$. Основание $5>1$ — знак сохраняем:',
            tex: '5^x>5\\;\\Leftrightarrow\\;5^x>5^1\\;\\Leftrightarrow\\;x>1',
          },
        ],
        otvet: '(1;\\,+\\infty)',
      },
    },
  },
  'pz-4': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=2^x$, $t>0$. Тогда $4^x=t^2$, $2^{x+1}=2t$:',
          tex: 't^2-2t-8\\le0',
        },
        { text: 'Корни $t^2-2t-8=0$: $t=4$ и $t=-2$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -4 },
        { a: 1, b: 2 },
      ],
      znak: '<=',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Неравенство $2^x>0$ верно всегда, остаётся $2^x\\le4$. Основание $2>1$ — знак сохраняем:',
            tex: '0<2^x\\le4\\;\\Leftrightarrow\\;2^x\\le2^2\\;\\Leftrightarrow\\;x\\le2',
          },
        ],
        otvet: '(-\\infty;\\,2]',
      },
    },
  },
  'pz-5': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=3^x$, $t>0$. Тогда $3^{2x+1}=3\\cdot\\bigl(3^x\\bigr)^2=3t^2$:',
          tex: '3t^2-10t+3\\le0',
        },
        {
          text: 'Корни $3t^2-10t+3=0$: $t=3$ и $t=\\dfrac{1}{3}$, поэтому $3t^2-10t+3=(t-3)(3t-1)$.',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 3, b: -1 },
      ],
      znak: '<=',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $\\dfrac{1}{3}=3^{-1}$. Основание $3>1$ — знаки сохраняем:',
            tex: '\\dfrac{1}{3}\\le3^x\\le3\\;\\Leftrightarrow\\;3^{-1}\\le3^x\\le3^1\\;\\Leftrightarrow\\;-1\\le x\\le1',
          },
        ],
        otvet: '[-1;\\,1]',
      },
    },
  },
  'pz-6': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Записываем $2^{2-x}=\\dfrac{2^2}{2^x}=\\dfrac{4}{2^x}$.',
    ],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=2^x$, $t>0$:',
          tex: 't+\\dfrac{4}{t}<5',
        },
        {
          text: 'Умножаем на $t>0$ — знак не меняется — и переносим всё влево:',
          tex: 't^2-5t+4<0',
        },
        { text: 'Корни $t^2-5t+4=0$: $t=1$ и $t=4$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -4 },
      ],
      znak: '<',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $1=2^0$, $4=2^2$. Основание $2>1$ — знаки сохраняем:',
            tex: '1<2^x<4\\;\\Leftrightarrow\\;2^0<2^x<2^2\\;\\Leftrightarrow\\;0<x<2',
          },
        ],
        otvet: '(0;\\,2)',
      },
    },
  },
  'pz-7': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Неравенство однородное: $9^x=3^{2x}$, $6^x=3^x\\cdot2^x$, $4^x=2^{2x}$. Делим на $4^x>0$ — знак не меняется: $4\\left(\\dfrac{3}{2}\\right)^{2x}-13\\left(\\dfrac{3}{2}\\right)^x+9\\ge0$.',
    ],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=\\left(\\dfrac{3}{2}\\right)^x$, $t>0$:',
          tex: '4t^2-13t+9\\ge0',
        },
        {
          text: 'Корни $4t^2-13t+9=0$: $t=1$ и $t=\\dfrac{9}{4}$, поэтому $4t^2-13t+9=(t-1)(4t-9)$.',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 4, b: -9 },
      ],
      znak: '>=',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $1=\\left(\\dfrac{3}{2}\\right)^0$ и $\\dfrac{9}{4}=\\left(\\dfrac{3}{2}\\right)^2$. Основание $\\dfrac{3}{2}>1$ — знаки сохраняем:',
            tex: '\\left[\\begin{aligned}&0<\\left(\\dfrac{3}{2}\\right)^x\\le\\left(\\dfrac{3}{2}\\right)^0,\\\\&\\left(\\dfrac{3}{2}\\right)^x\\ge\\left(\\dfrac{3}{2}\\right)^2\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x\\le0,\\\\&x\\ge2.\\end{aligned}\\right.',
          },
        ],
        otvet: '(-\\infty;\\,0]\\cup[2;\\,+\\infty)',
      },
    },
  },
  'pz-8': {
    shagi: [
      'Неравенство имеет смысл при всех $x$.',
      'Неравенство однородное: $4^x=2^{2x}$, $6^x=2^x\\cdot3^x$, $9^x=3^{2x}$. Делим на $9^x>0$ — знак не меняется: $3\\left(\\dfrac{2}{3}\\right)^{2x}-5\\left(\\dfrac{2}{3}\\right)^x+2<0$.',
    ],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=\\left(\\dfrac{2}{3}\\right)^x$, $t>0$:',
          tex: '3t^2-5t+2<0',
        },
        {
          text: 'Корни $3t^2-5t+2=0$: $t=1$ и $t=\\dfrac{2}{3}$, поэтому $3t^2-5t+2=(t-1)(3t-2)$.',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 3, b: -2 },
      ],
      znak: '<',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Записываем $\\dfrac{2}{3}=\\left(\\dfrac{2}{3}\\right)^1$ и $1=\\left(\\dfrac{2}{3}\\right)^0$. Основание $\\dfrac{2}{3}<1$ — знаки меняем:',
            tex: '\\left(\\dfrac{2}{3}\\right)^1<\\left(\\dfrac{2}{3}\\right)^x<\\left(\\dfrac{2}{3}\\right)^0\\;\\Leftrightarrow\\;0<x<1',
          },
        ],
        otvet: '(0;\\,1)',
      },
    },
  },
  'pz-9': {
    shagi: [
      'Неравенство имеет смысл: $2^x-1\\ne0\\;\\Leftrightarrow\\;2^x\\ne2^0\\;\\Leftrightarrow\\;x\\ne0$.',
    ],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=2^x$, $t>0$:',
          tex: '\\dfrac{t-4}{t-1}\\ge0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -4 },
        { a: 1, b: -1, znamenatel: true },
      ],
      znak: '>=',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Возвращаемся к $x$. Основание $2>1$ — знаки сохраняем:',
            tex: '\\left[\\begin{aligned}&0<2^x<1,\\\\&2^x\\ge4\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&2^x<2^0,\\\\&2^x\\ge2^2\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x<0,\\\\&x\\ge2.\\end{aligned}\\right.',
          },
          { text: 'Точка $x=0$ не входит — это совпадает с ОДЗ.' },
        ],
        otvet: '(-\\infty;\\,0)\\cup[2;\\,+\\infty)',
      },
    },
  },
  'pz-10': {
    shagi: [
      'Неравенство имеет смысл: $3^x-9\\ne0\\;\\Leftrightarrow\\;3^x\\ne3^2\\;\\Leftrightarrow\\;x\\ne2$.',
    ],
    mi: {
      peremennaya: 't',
      privedenie: [
        {
          text: 'Замена $t=3^x$, $t>0$; $9^x=t^2$:',
          tex: '\\dfrac{t^2-4t+3}{t-9}\\le0',
        },
        { text: 'Корни числителя: $t=1$ и $t=3$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -3 },
        { a: 1, b: -9, znamenatel: true },
      ],
      znak: '<=',
      odz: '(0;\\,+\\infty)',
      obratnaya: {
        shagi: [
          {
            text: 'Возвращаемся к $x$. Основание $3>1$ — знаки сохраняем:',
            tex: '\\left[\\begin{aligned}&0<3^x\\le1,\\\\&3\\le3^x<9\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&3^x\\le3^0,\\\\&3^1\\le3^x<3^2\\end{aligned}\\right.\\;\\Leftrightarrow\\;\\left[\\begin{aligned}&x\\le0,\\\\&1\\le x<2.\\end{aligned}\\right.',
          },
          { text: 'Точка $x=2$ не входит — это совпадает с ОДЗ.' },
        ],
        otvet: '(-\\infty;\\,0]\\cup[1;\\,2)',
      },
    },
  },
};
