/**
 * Разборы тренировочных работ главы «zamena-mnozhitelya» (content/teoriya16.ts):
 * ключ — id задания. Формат и правила — content/razbory16/index.ts.
 */

import type { Razbor16 } from '@/content/teoriya16';

export const RAZBORY_ZAMENA_MNOZHITELYA: Record<string, Razbor16> = {
  'zm-1': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      privedenie: [
        {
          text: 'Переносим всё влево и заменяем разность степеней с основанием $3$:',
          tex: '3^{x^2-4x}-3^{x-6}<0\\;\\Leftrightarrow\\;(3-1)(x^2-4x-x+6)<0\\;\\Leftrightarrow\\;x^2-5x+6<0',
        },
        {
          text: 'Положительное число $3-1=2$ на знак не влияет. Корни $x^2-5x+6=0$: $x=2$ и $x=3$.',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: -3 },
      ],
      znak: '<',
    },
  },
  'zm-2': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      privedenie: [
        {
          text: 'Переносим всё влево и заменяем разность степеней с основанием $0{,}5$:',
          tex: '0{,}5^{x^2}-0{,}5^{x+2}\\ge0\\;\\Leftrightarrow\\;(0{,}5-1)(x^2-x-2)\\ge0',
        },
        {
          text: 'Число $0{,}5-1=-0{,}5$ отрицательно: делим на него — знак меняем.',
          tex: 'x^2-x-2\\le0',
        },
        { text: 'Корни $x^2-x-2=0$: $x=2$ и $x=-1$.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 1 },
      ],
      znak: '<=',
    },
  },
  'zm-3': {
    shagi: ['Неравенство имеет смысл: $x+1\\ne0\\;\\Leftrightarrow\\;x\\ne-1$.'],
    mi: {
      privedenie: [
        {
          text: 'Записываем $8=2^3$ и заменяем разность степеней:',
          tex: '\\dfrac{2^x-2^3}{x+1}\\le0\\;\\Leftrightarrow\\;\\dfrac{(2-1)(x-3)}{x+1}\\le0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 1, znamenatel: true },
      ],
      znak: '<=',
    },
  },
  'zm-4': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      privedenie: [
        {
          text: 'Записываем $25=5^2$ и заменяем разность степеней:',
          tex: '(5^x-5^2)(x+4)\\ge0\\;\\Leftrightarrow\\;(5-1)(x-2)(x+4)\\ge0',
        },
        { text: 'Положительное число $4$ на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 4 },
      ],
      znak: '>=',
    },
  },
  'zm-5': {
    shagi: [
      'Неравенство имеет смысл: $3^x-27\\ne0\\;\\Leftrightarrow\\;3^x\\ne3^3\\;\\Leftrightarrow\\;x\\ne3$. ОДЗ: $x\\in(-\\infty;\\,3)\\cup(3;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $27=3^3$ и заменяем знаменатель:',
          tex: '\\dfrac{x-1}{3^x-3^3}\\ge0\\;\\Leftrightarrow\\;\\dfrac{x-1}{(3-1)(x-3)}\\ge0',
        },
        { text: 'Положительное число $\\dfrac{1}{2}$ на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -3, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'zm-6': {
    shagi: ['Неравенство имеет смысл: $x-4\\ne0\\;\\Leftrightarrow\\;x\\ne4$.'],
    mi: {
      privedenie: [
        {
          text: 'В числителе — разность модулей: $|f|-|g|\\to(f-g)(f+g)$.',
          tex: '\\dfrac{(x-3-x-1)(x-3+x+1)}{x-4}\\le0\\;\\Leftrightarrow\\;\\dfrac{-4(2x-2)}{x-4}\\le0\\;\\Leftrightarrow\\;\\dfrac{-8(x-1)}{x-4}\\le0',
        },
        {
          text: 'Делим на $-8<0$ — знак меняем:',
          tex: '\\dfrac{x-1}{x-4}\\ge0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -4, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'zm-7': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+7\\ge0,\\\\x-5\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\ge-7,\\\\x\\ne5.\\end{cases}$ ОДЗ: $x\\in[-7;\\,5)\\cup(5;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $3=\\sqrt{9}$ и заменяем разность корней: $\\sqrt{f}-\\sqrt{g}\\to f-g$.',
          tex: '\\dfrac{\\sqrt{x+7}-\\sqrt{9}}{x-5}\\le0\\;\\Leftrightarrow\\;\\dfrac{x+7-9}{x-5}\\le0\\;\\Leftrightarrow\\;\\dfrac{x-2}{x-5}\\le0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: -5, znamenatel: true },
      ],
      znak: '<=',
      odz: '[-7;\\,5)\\cup(5;\\,+\\infty)',
    },
  },
  'zm-8': {
    shagi: ['Неравенство имеет смысл при всех $x$.'],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=2^0$, $9=3^2$ и заменяем обе разности степеней:',
          tex: '(2^x-2^0)(3^x-3^2)\\le0\\;\\Leftrightarrow\\;(2-1)(x-0)\\cdot(3-1)(x-2)\\le0',
        },
        { text: 'Положительное число $2$ на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -2 },
      ],
      znak: '<=',
    },
  },
  'zm-9': {
    shagi: [
      'Неравенство имеет смысл: $x^2-9\\ne0\\;\\Leftrightarrow\\;(x-3)(x+3)\\ne0\\;\\Leftrightarrow\\;\\begin{cases}x\\ne3,\\\\x\\ne-3.\\end{cases}$ Это нули знаменателя — они останутся выколотыми.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $4^x=2^{2x}$, заменяем разность степеней и раскладываем знаменатель:',
          tex: '\\dfrac{2^{2x}-2^{x+3}}{x^2-9}\\ge0\\;\\Leftrightarrow\\;\\dfrac{(2-1)(2x-x-3)}{(x-3)(x+3)}\\ge0\\;\\Leftrightarrow\\;\\dfrac{x-3}{(x-3)(x+3)}\\ge0',
        },
      ],
      mnozhiteli: [{ a: 1, b: 3, znamenatel: true }],
      sokrashcheno: [{ a: 1, b: -3 }],
      znak: '>=',
    },
  },
  'zm-10': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+3\\ge0,\\\\2^x-4\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\ge-3,\\\\2^x\\ne2^2\\end{cases}\\Leftrightarrow\\;\\begin{cases}x\\ge-3,\\\\x\\ne2.\\end{cases}$ ОДЗ: $x\\in[-3;\\,2)\\cup(2;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $2=|2|$, $1=\\sqrt{1}$, $4=2^2$ и заменяем каждый множитель:',
          tex: '\\dfrac{(|x|-|2|)(\\sqrt{x+3}-\\sqrt{1})}{2^x-2^2}\\ge0\\;\\Leftrightarrow\\;\\dfrac{(x-2)(x+2)(x+3-1)}{(2-1)(x-2)}\\ge0\\;\\Leftrightarrow\\;\\dfrac{(x-2)(x+2)^2}{x-2}\\ge0',
        },
      ],
      mnozhiteli: [{ a: 1, b: 2, stepen: 2 }],
      sokrashcheno: [{ a: 1, b: -2 }],
      znak: '>=',
      odz: '[-3;\\,2)\\cup(2;\\,+\\infty)',
    },
  },
  'lg-1': {
    shagi: [
      'Неравенство имеет смысл: $x-1>0\\;\\Leftrightarrow\\;x>1$. ОДЗ: $x\\in(1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Логарифм сравниваем с нулём: $\\log_a f\\to(a-1)(f-1)$.',
          tex: '(3-1)(x-1-1)(x-5)\\le0\\;\\Leftrightarrow\\;2(x-2)(x-5)\\le0',
        },
        { text: 'Положительное число $2$ на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: -5 },
      ],
      znak: '<=',
      odz: '(1;\\,+\\infty)',
    },
  },
  'lg-2': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+3>0,\\\\x-1\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-3,\\\\x\\ne1.\\end{cases}$ ОДЗ: $x\\in(-3;\\,1)\\cup(1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Числитель сравниваем с нулём: $\\log_a f\\to(a-1)(f-1)$.',
          tex: '\\dfrac{(2-1)(x+3-1)}{x-1}\\ge0\\;\\Leftrightarrow\\;\\dfrac{x+2}{x-1}\\ge0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 2 },
        { a: 1, b: -1, znamenatel: true },
      ],
      znak: '>=',
      odz: '(-3;\\,1)\\cup(1;\\,+\\infty)',
    },
  },
  'lg-3': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x>0,\\\\x\\ne1,\\\\x+2>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne1,\\\\x>-2.\\end{cases}$ ОДЗ: $x\\in(0;\\,1)\\cup(1;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $2=\\log_x x^2$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_x(x+2)-\\log_x x^2\\ge0\\;\\Leftrightarrow\\;(x-1)(x+2-x^2)\\ge0',
        },
        {
          text: 'Раскладываем квадратный трёхчлен: корни $x^2-x-2=0$: $x=2$ и $x=-1$.',
          tex: 'x+2-x^2=(2-x)(x+1)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: -1, b: 2, bSperedi: true },
        { a: 1, b: 1 },
      ],
      znak: '>=',
      odz: '(0;\\,1)\\cup(1;\\,+\\infty)',
    },
  },
  'lg-4': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x-1>0,\\\\x-1\\ne1,\\\\x+5>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>1,\\\\x\\ne2,\\\\x>-5.\\end{cases}$ ОДЗ: $x\\in(1;\\,2)\\cup(2;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $2=\\log_{x-1}(x-1)^2$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_{x-1}(x+5)-\\log_{x-1}(x-1)^2>0\\;\\Leftrightarrow\\;(x-1-1)\\bigl(x+5-(x-1)^2\\bigr)>0',
        },
        {
          text: 'Упрощаем: $x+5-(x-1)^2=-x^2+3x+4$. Корни $x^2-3x-4=0$: $x=4$ и $x=-1$.',
          tex: '-x^2+3x+4=(4-x)(x+1)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: -1, b: 4, bSperedi: true },
        { a: 1, b: 1 },
      ],
      znak: '>',
      odz: '(1;\\,2)\\cup(2;\\,+\\infty)',
    },
  },
  'lg-5': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+2>0,\\\\x+2\\ne1,\\\\4-x>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-2,\\\\x\\ne-1,\\\\x<4.\\end{cases}$ ОДЗ: $x\\in(-2;\\,-1)\\cup(-1;\\,4)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_{x+2}(x+2)$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_{x+2}(4-x)-\\log_{x+2}(x+2)<0\\;\\Leftrightarrow\\;(x+2-1)\\bigl(4-x-(x+2)\\bigr)<0\\;\\Leftrightarrow\\;(x+1)(2-2x)<0',
        },
        { text: 'Выносим $2$: $2-2x=2(1-x)$. Положительное число $2$ на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: 1 },
        { a: -1, b: 1, bSperedi: true },
      ],
      znak: '<',
      odz: '(-2;\\,-1)\\cup(-1;\\,4)',
    },
  },
  'lg-6': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}2x>0,\\\\2x\\ne1,\\\\x+3>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>0,\\\\x\\ne\\dfrac{1}{2},\\\\x>-3.\\end{cases}$ ОДЗ: $x\\in\\left(0;\\,\\dfrac{1}{2}\\right)\\cup\\left(\\dfrac{1}{2};\\,+\\infty\\right)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Записываем $1=\\log_{2x}(2x)$, переносим влево и заменяем разность логарифмов:',
          tex: '\\log_{2x}(x+3)-\\log_{2x}(2x)\\le0\\;\\Leftrightarrow\\;(2x-1)(x+3-2x)\\le0\\;\\Leftrightarrow\\;(2x-1)(3-x)\\le0',
        },
      ],
      mnozhiteli: [
        { a: 2, b: -1 },
        { a: -1, b: 3, bSperedi: true },
      ],
      znak: '<=',
      odz: '(0;\\,\\frac{1}{2})\\cup(\\frac{1}{2};\\,+\\infty)',
    },
  },
  'lg-7': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x-3>0,\\\\x-3\\ne1,\\\\x^2-10x+26>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>3,\\\\x\\ne4,\\\\(x-5)^2+1>0.\\end{cases}$ Третье условие верно при всех $x$. ОДЗ: $x\\in(3;\\,4)\\cup(4;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Логарифм сравниваем с нулём: $\\log_a f\\to(a-1)(f-1)$.',
          tex: '(x-3-1)(x^2-10x+26-1)\\ge0\\;\\Leftrightarrow\\;(x-4)(x^2-10x+25)\\ge0',
        },
        { text: 'Сворачиваем полный квадрат:', tex: 'x^2-10x+25=(x-5)^2' },
      ],
      mnozhiteli: [
        { a: 1, b: -4 },
        { a: 1, b: -5, stepen: 2 },
      ],
      znak: '>=',
      odz: '(3;\\,4)\\cup(4;\\,+\\infty)',
    },
  },
  'lg-8': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+1>0,\\\\5-x>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-1,\\\\x<5.\\end{cases}$ ОДЗ: $x\\in(-1;\\,5)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Каждый логарифм сравниваем с нулём: $\\log_a f\\to(a-1)(f-1)$.',
          tex: '(2-1)(x+1-1)\\cdot(3-1)(5-x-1)\\ge0\\;\\Leftrightarrow\\;2x(4-x)\\ge0',
        },
        { text: 'Положительное число $2$ на знак не влияет.' },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: -1, b: 4, bSperedi: true },
      ],
      znak: '>=',
      odz: '(-1;\\,5)',
    },
  },
  'lg-9': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+4>0,\\\\x+4\\ne1,\\\\x+5>0,\\\\6-x>0,\\\\6-x\\ne1,\\\\x+2>0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-4,\\\\x\\ne-3,\\\\x>-5,\\\\x<6,\\\\x\\ne5,\\\\x>-2.\\end{cases}$ ОДЗ: $x\\in(-2;\\,5)\\cup(5;\\,6)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Каждый логарифм сравниваем с нулём: $\\log_a f\\to(a-1)(f-1)$.',
          tex: '(x+4-1)(x+5-1)\\cdot(6-x-1)(x+2-1)\\le0\\;\\Leftrightarrow\\;(x+3)(x+4)(5-x)(x+1)\\le0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 3 },
        { a: 1, b: 4 },
        { a: -1, b: 5, bSperedi: true },
        { a: 1, b: 1 },
      ],
      znak: '<=',
      odz: '(-2;\\,5)\\cup(5;\\,6)',
    },
  },
  'lg-10': {
    shagi: [
      'Неравенство имеет смысл: $\\begin{cases}x+1>0,\\\\x+1\\ne1,\\\\2x>0,\\\\x-2\\ne0\\end{cases}\\Leftrightarrow\\;\\begin{cases}x>-1,\\\\x\\ne0,\\\\x>0,\\\\x\\ne2.\\end{cases}$ ОДЗ: $x\\in(0;\\,2)\\cup(2;\\,+\\infty)$.',
    ],
    mi: {
      privedenie: [
        {
          text: 'Числитель сравниваем с нулём: $\\log_a f\\to(a-1)(f-1)$.',
          tex: '\\dfrac{(x+1-1)(2x-1)}{x-2}\\le0\\;\\Leftrightarrow\\;\\dfrac{x(2x-1)}{x-2}\\le0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 2, b: -1 },
        { a: 1, b: -2, znamenatel: true },
      ],
      znak: '<=',
      odz: '(0;\\,2)\\cup(2;\\,+\\infty)',
    },
  },
};
