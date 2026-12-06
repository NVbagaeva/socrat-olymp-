/**
 * Разборы тренировочных работ главы «intervaly» (content/teoriya16.ts):
 * ключ — id задания. Формат и правила — content/razbory16/index.ts.
 */

import type { Razbor16 } from '@/content/teoriya16';

export const RAZBORY_INTERVALY: Record<string, Razbor16> = {
  'int-1': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -2 },
        { a: 1, b: 5 },
      ],
      znak: '>',
    },
  },
  'int-2': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -3 },
        { a: 1, b: 4 },
      ],
      znak: '<',
    },
  },
  'int-3': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 2 },
        { a: 1, b: -5 },
      ],
      znak: '>=',
    },
  },
  'int-4': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: -1, b: 4, bSperedi: true },
        { a: 1, b: 3 },
      ],
      znak: '>',
    },
  },
  'int-5': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 2, b: -1 },
        { a: 1, b: 3 },
      ],
      znak: '<=',
    },
  },
  'int-6': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -3, stepen: 2 },
        { a: 1, b: 1 },
      ],
      znak: '>',
    },
  },
  'int-7': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: -3, stepen: 2 },
        { a: 1, b: 1 },
      ],
      znak: '<=',
    },
  },
  'int-8': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: 2, stepen: 2 },
        { a: 1, b: -4, stepen: 3 },
      ],
      znak: '<',
    },
  },
  'int-9': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: 1, b: 0, stepen: 2 },
        { a: 1, b: -5 },
      ],
      znak: '>=',
    },
  },
  'int-10': {
    shagi: [],
    mi: {
      mnozhiteli: [
        { a: -1, b: 1, bSperedi: true },
        { a: 1, b: 2 },
        { a: 3, b: -6 },
      ],
      znak: '>=',
    },
  },
  'int-11': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Корни $x^2-x-12=0$: $x=-3$ и $x=4$. Раскладываем трёхчлен:',
          tex: 'x^2-x-12=(x+3)(x-4)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 3 },
        { a: 1, b: -4 },
      ],
      znak: '>',
    },
  },
  'int-12': {
    shagi: [],
    mi: {
      privedenie: [
        { text: 'Переносим $9$ влево:', tex: 'x^2-9\\le0' },
        { text: 'Раскладываем разность квадратов:', tex: 'x^2-9=(x-3)(x+3)' },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 3 },
      ],
      znak: '<=',
    },
  },
  'int-13': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Выносим $x$ за скобку и раскладываем разность квадратов:',
          tex: 'x^3-16x=x(x^2-16)=x(x-4)(x+4)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -4 },
        { a: 1, b: 4 },
      ],
      znak: '<',
    },
  },
  'int-14': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Выносим $x$ за скобку и сворачиваем квадрат разности:',
          tex: 'x^3-6x^2+9x=x(x^2-6x+9)=x(x-3)^2',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 0 },
        { a: 1, b: -3, stepen: 2 },
      ],
      znak: '<=',
    },
  },
  'int-15': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Слева — квадратный трёхчлен относительно $x^2$: при $t=x^2$ корни $t^2-5t+4=0$: $t=1$ и $t=4$. Значит,',
          tex: 'x^4-5x^2+4=(x^2-1)(x^2-4)',
        },
        {
          text: 'Каждую скобку раскладываем как разность квадратов:',
          tex: '(x^2-1)(x^2-4)=(x-1)(x+1)(x-2)(x+2)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: 1 },
        { a: 1, b: -2 },
        { a: 1, b: 2 },
      ],
      znak: '>=',
    },
  },
  'int-16': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Раскрывать скобки не нужно: переносим всё влево и выносим общий множитель $x-1$:',
          tex: '(x-1)(x+2)-4(x-1)>0\\;\\Leftrightarrow\\;(x-1)(x+2-4)>0\\;\\Leftrightarrow\\;(x-1)(x-2)>0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 1, b: -2 },
      ],
      znak: '>',
    },
  },
  'int-17': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Группируем и раскладываем разность квадратов:',
          tex: 'x^2(x+1)-4(x+1)=(x+1)(x^2-4)=(x+1)(x-2)(x+2)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: 1 },
        { a: 1, b: -2 },
        { a: 1, b: 2 },
      ],
      znak: '<',
    },
  },
  'int-18': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Множитель $x^2+1>0$ при всех $x$ — нулей у него нет. Делим на него обе части, знак неравенства сохраняется:',
          tex: '(x^2+1)(x-3)(x+5)\\le0\\;\\Leftrightarrow\\;(x-3)(x+5)\\le0',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -3 },
        { a: 1, b: 5 },
      ],
      znak: '<=',
    },
  },
  'int-19': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Справа уже $0$. Корни $3x^2-x-2=0$: $D=1+24=25$, $x=\\dfrac{1\\pm5}{6}$, то есть $x=1$ и $x=-\\dfrac{2}{3}$. Раскладываем трёхчлен:',
          tex: '3x^2-x-2=3(x-1)\\left(x+\\dfrac{2}{3}\\right)=(x-1)(3x+2)',
        },
      ],
      mnozhiteli: [
        { a: 1, b: -1 },
        { a: 3, b: 2 },
      ],
      znak: '>=',
    },
  },
  'int-20': {
    shagi: [],
    mi: {
      privedenie: [
        {
          text: 'Раскрываем скобки и переносим $-4$ влево:',
          tex: 'x^2-4x+4\\ge0',
        },
        { text: 'Сворачиваем квадрат разности:', tex: 'x^2-4x+4=(x-2)^2' },
      ],
      mnozhiteli: [{ a: 1, b: -2, stepen: 2 }],
      znak: '>=',
    },
  },
};
