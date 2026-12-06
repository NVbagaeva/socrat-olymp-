/**
 * Разборы тренировочных работ главы «drobnye» (content/teoriya16.ts):
 * ключ — id задания. Формат и правила — content/razbory16/index.ts.
 */

import type { Razbor16 } from '@/content/teoriya16';

export const RAZBORY_DROBNYE: Record<string, Razbor16> = {
  'dr-1': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 3, znamenatel: true },
      ],
      znak: '>',
    },
  },
  'dr-2': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 3, znamenatel: true },
      ],
      znak: '<=',
    },
  },
  'dr-3': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: -1, b: 2, bSperedi: true },
        { a: 1, b: 4, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'dr-4': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -2, stepen: 2 },
        { a: 1, b: 1, znamenatel: true },
      ],
      znak: '<=',
    },
  },
  'dr-5': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: 2 },
        { a: 1, b: -3, stepen: 2, znamenatel: true },
      ],
      znak: '<',
    },
  },
  'dr-6': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: 2 },
        { a: 1, b: -3, stepen: 2, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'dr-7': {
    shagi: [],
    mi: {
      mnozhiteli: [{ a: 1, b: -5, znamenatel: true }],
      znak: '<=',
    },
  },
  'dr-8': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Раскладываем числитель как разность квадратов:',
          tex: '\\dfrac{x^2-4}{x-2}=\\dfrac{(x-2)(x+2)}{x-2}',
        },
      ],
      mnozhiteli: [{ a: 1, b: 2 }],
      sokrashcheno: [{ a: 1, b: -2 }],
      znak: '>',
    },
  },
  'dr-9': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 4 },
        { a: 1, b: 0, znamenatel: true },
        { a: 1, b: -6, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'dr-10': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -1, stepen: 2 },
        { a: 1, b: 2, stepen: 2, znamenatel: true },
      ],
      znak: '<=',
    },
  },
  'dr-11': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Умножать на $x-1$ нельзя — знак неизвестен. Переносим $2$ влево и приводим к общему знаменателю:',
          tex: '\\dfrac{x+3}{x-1}-2\\ge0\\;\\Leftrightarrow\\;\\dfrac{x+3-2(x-1)}{x-1}\\ge0\\;\\Leftrightarrow\\;\\dfrac{5-x}{x-1}\\ge0',
        },
      ],
      mnozhiteli: [
        { a: -1, b: 5, bSperedi: true },
        { a: 1, b: -1, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'dr-12': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Умножать на $x-2$ нельзя — знак неизвестен. Переносим $1$ влево и приводим к общему знаменателю:',
          tex: '\\dfrac{3}{x-2}-1<0\\;\\Leftrightarrow\\;\\dfrac{3-(x-2)}{x-2}<0\\;\\Leftrightarrow\\;\\dfrac{5-x}{x-2}<0',
        },
      ],
      mnozhiteli: [
        { a: -1, b: 5, bSperedi: true },
        { a: 1, b: -2, znamenatel: true },
      ],
      znak: '<',
    },
  },
  'dr-13': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Раскладываем числитель как разность квадратов:',
          tex: '\\dfrac{x^2-9}{x+1}=\\dfrac{(x-3)(x+3)}{x+1}',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 3 },
        { a: 1, b: 1, znamenatel: true },
      ],
      znak: '<=',
    },
  },
  'dr-14': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. В числителе сворачиваем квадрат разности, знаменатель раскладываем как разность квадратов:',
          tex: '\\dfrac{x^2-4x+4}{x^2-1}=\\dfrac{(x-2)^2}{(x-1)(x+1)}',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -2, stepen: 2 },
        { a: 1, b: -1, znamenatel: true },
        { a: 1, b: 1, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'dr-15': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Переносим дробь влево — знаменатели уже одинаковые:',
          tex: '\\dfrac{x}{x-3}-\\dfrac{1}{x-3}\\ge0\\;\\Leftrightarrow\\;\\dfrac{x-1}{x-3}\\ge0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -3, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'dr-16': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Умножать на $x$ нельзя — знак неизвестен. Переносим $\\dfrac{1}{2}$ влево и приводим к общему знаменателю $2x$:',
          tex: '\\dfrac{1}{x}-\\dfrac{1}{2}<0\\;\\Leftrightarrow\\;\\dfrac{2-x}{2x}<0',
        },
        {
          text: 'Умножаем обе части на $2>0$ — знак неравенства сохраняется:',
          tex: '\\dfrac{2-x}{x}<0',
        },
      ],
      mnozhiteli: [
        { a: -1, b: 2, bSperedi: true },
        { a: 1, b: 0, znamenatel: true },
      ],
      znak: '<',
    },
  },
  'dr-17': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Знаменатель $x^2+2>0$ при всех $x$ — нулей у него нет. Умножаем на него обе части, знак неравенства сохраняется:',
          tex: '\\dfrac{x+4}{x^2+2}>0\\;\\Leftrightarrow\\;x+4>0',
        },
      ],
      mnozhiteli: [{ a: 1, b: 4 }],
      znak: '>',
    },
  },
  'dr-18': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 2 },
        { a: 1, b: -4, stepen: 2, znamenatel: true },
      ],
      znak: '<=',
    },
  },
  'dr-19': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Переносим $2$ влево и приводим к общему знаменателю $(x+1)(x-2)$:',
          tex: '\\dfrac{(x-2)^2+(x+1)^2-2(x+1)(x-2)}{(x+1)(x-2)}\\ge0',
        },
        {
          text: 'Числитель — квадрат разности $(a-b)^2=a^2+b^2-2ab$ при $a=x-2$, $b=x+1$:',
          tex: '(x-2)^2+(x+1)^2-2(x+1)(x-2)=\\big((x-2)-(x+1)\\big)^2=(-3)^2=9',
        },
        {
          text: 'Получили $\\dfrac{9}{(x+1)(x-2)}\\ge0$. Делим обе части на $9>0$ — знак неравенства сохраняется:',
          tex: '\\dfrac{1}{(x+1)(x-2)}\\ge0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 1, znamenatel: true },
        { a: 1, b: -2, znamenatel: true },
      ],
      znak: '>=',
    },
  },
  'dr-20': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Корни $x^2-x-6=0$: $x=-2$ и $x=3$. Раскладываем числитель:',
          tex: '\\dfrac{x^2-x-6}{x-3}=\\dfrac{(x-3)(x+2)}{x-3}',
        },
      ],
      mnozhiteli: [{ a: 1, b: 2 }],
      sokrashcheno: [{ a: 1, b: -3 }],
      znak: '>',
    },
  },
};
