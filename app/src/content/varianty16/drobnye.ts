/** Варианты заданий работ главы «drobnye» — по 10 на задание (см. index.ts). */

import type { Analog16 } from '@/content/teoriya16';

export const VARIANTY_DROBNYE: Record<string, Analog16[]> = {
  'dr-1': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x-2}{x+4}>0$.',
      otvet: '(-\\infty;\\,-4)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-3}{x+1}>0$.',
      otvet: '(-\\infty;\\,-1)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-5}{x+2}>0$.',
      otvet: '(-\\infty;\\,-2)\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-1}{x+6}>0$.',
      otvet: '(-\\infty;\\,-6)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-4}{x+3}>0$.',
      otvet: '(-\\infty;\\,-3)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+1}{x+5}>0$.',
      otvet: '(-\\infty;\\,-5)\\cup(-1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-6}{x+1}>0$.',
      otvet: '(-\\infty;\\,-1)\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-2}{x+7}>0$.',
      otvet: '(-\\infty;\\,-7)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+2}{x+4}>0$.',
      otvet: '(-\\infty;\\,-4)\\cup(-2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-7}{x+3}>0$.',
      otvet: '(-\\infty;\\,-3)\\cup(7;\\,+\\infty)',
    },
  ],
  'dr-2': [
    { uslovie: 'Решите неравенство $\\dfrac{x-2}{x+5}\\le0$.', otvet: '(-5;\\,2]' },
    { uslovie: 'Решите неравенство $\\dfrac{x-4}{x+1}\\le0$.', otvet: '(-1;\\,4]' },
    { uslovie: 'Решите неравенство $\\dfrac{x-3}{x+3}\\le0$.', otvet: '(-3;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{x-1}{x+2}\\le0$.', otvet: '(-2;\\,1]' },
    { uslovie: 'Решите неравенство $\\dfrac{x-5}{x+4}\\le0$.', otvet: '(-4;\\,5]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{x+6}\\le0$.', otvet: '(-6;\\,-1]' },
    { uslovie: 'Решите неравенство $\\dfrac{x-6}{x+2}\\le0$.', otvet: '(-2;\\,6]' },
    { uslovie: 'Решите неравенство $\\dfrac{x-2}{x+8}\\le0$.', otvet: '(-8;\\,2]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+3}{x+5}\\le0$.', otvet: '(-5;\\,-3]' },
    { uslovie: 'Решите неравенство $\\dfrac{x-7}{x+1}\\le0$.', otvet: '(-1;\\,7]' },
  ],
  'dr-3': [
    { uslovie: 'Решите неравенство $\\dfrac{3-x}{x+1}\\ge0$.', otvet: '(-1;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{5-x}{x+2}\\ge0$.', otvet: '(-2;\\,5]' },
    { uslovie: 'Решите неравенство $\\dfrac{1-x}{x+6}\\ge0$.', otvet: '(-6;\\,1]' },
    { uslovie: 'Решите неравенство $\\dfrac{4-x}{x+3}\\ge0$.', otvet: '(-3;\\,4]' },
    { uslovie: 'Решите неравенство $\\dfrac{6-x}{x+5}\\ge0$.', otvet: '(-5;\\,6]' },
    { uslovie: 'Решите неравенство $\\dfrac{2-x}{x+2}\\ge0$.', otvet: '(-2;\\,2]' },
    { uslovie: 'Решите неравенство $\\dfrac{7-x}{x+1}\\ge0$.', otvet: '(-1;\\,7]' },
    { uslovie: 'Решите неравенство $\\dfrac{3-x}{x+7}\\ge0$.', otvet: '(-7;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{8-x}{x+4}\\ge0$.', otvet: '(-4;\\,8]' },
    { uslovie: 'Решите неравенство $\\dfrac{1-x}{x+3}\\ge0$.', otvet: '(-3;\\,1]' },
  ],
  'dr-4': [
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-3)^2}{x+2}\\le0$.',
      otvet: '(-\\infty;\\,-2)\\cup\\{3\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-1)^2}{x+4}\\le0$.',
      otvet: '(-\\infty;\\,-4)\\cup\\{1\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-5)^2}{x+1}\\le0$.',
      otvet: '(-\\infty;\\,-1)\\cup\\{5\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-4)^2}{x+3}\\le0$.',
      otvet: '(-\\infty;\\,-3)\\cup\\{4\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-2)^2}{x+6}\\le0$.',
      otvet: '(-\\infty;\\,-6)\\cup\\{2\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-6)^2}{x+2}\\le0$.',
      otvet: '(-\\infty;\\,-2)\\cup\\{6\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x+1)^2}{x+5}\\le0$.',
      otvet: '(-\\infty;\\,-5)\\cup\\{-1\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-7)^2}{x+4}\\le0$.',
      otvet: '(-\\infty;\\,-4)\\cup\\{7\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-3)^2}{x+8}\\le0$.',
      otvet: '(-\\infty;\\,-8)\\cup\\{3\\}',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-1)^2}{x+1}\\le0$.',
      otvet: '(-\\infty;\\,-1)\\cup\\{1\\}',
    },
  ],
  'dr-5': [
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{(x-4)^2}<0$.', otvet: '(-\\infty;\\,-1)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+3}{(x-2)^2}<0$.', otvet: '(-\\infty;\\,-3)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+4}{(x-1)^2}<0$.', otvet: '(-\\infty;\\,-4)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+2}{(x-5)^2}<0$.', otvet: '(-\\infty;\\,-2)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+5}{(x-3)^2}<0$.', otvet: '(-\\infty;\\,-5)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+6}{(x-1)^2}<0$.', otvet: '(-\\infty;\\,-6)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{(x-2)^2}<0$.', otvet: '(-\\infty;\\,-1)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+7}{(x-4)^2}<0$.', otvet: '(-\\infty;\\,-7)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+3}{(x-6)^2}<0$.', otvet: '(-\\infty;\\,-3)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+2}{(x-8)^2}<0$.', otvet: '(-\\infty;\\,-2)' },
  ],
  'dr-6': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x+3}{(x-1)^2}\\ge0$.',
      otvet: '[-3;\\,1)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+1}{(x-5)^2}\\ge0$.',
      otvet: '[-1;\\,5)\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+4}{(x-2)^2}\\ge0$.',
      otvet: '[-4;\\,2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+2}{(x-4)^2}\\ge0$.',
      otvet: '[-2;\\,4)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+5}{(x-4)^2}\\ge0$.',
      otvet: '[-5;\\,4)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+6}{(x-2)^2}\\ge0$.',
      otvet: '[-6;\\,2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+1}{(x-1)^2}\\ge0$.',
      otvet: '[-1;\\,1)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+3}{(x-7)^2}\\ge0$.',
      otvet: '[-3;\\,7)\\cup(7;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+7}{(x-3)^2}\\ge0$.',
      otvet: '[-7;\\,3)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x+2}{(x-6)^2}\\ge0$.',
      otvet: '[-2;\\,6)\\cup(6;\\,+\\infty)',
    },
  ],
  'dr-7': [
    { uslovie: 'Решите неравенство $\\dfrac{1}{x-3}\\le0$.', otvet: '(-\\infty;\\,3)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x-2}\\le0$.', otvet: '(-\\infty;\\,2)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x-7}\\le0$.', otvet: '(-\\infty;\\,7)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x+4}\\le0$.', otvet: '(-\\infty;\\,-4)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x-1}\\le0$.', otvet: '(-\\infty;\\,1)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x+1}\\le0$.', otvet: '(-\\infty;\\,-1)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x-6}\\le0$.', otvet: '(-\\infty;\\,6)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x+3}\\le0$.', otvet: '(-\\infty;\\,-3)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x-8}\\le0$.', otvet: '(-\\infty;\\,8)' },
    { uslovie: 'Решите неравенство $\\dfrac{1}{x+6}\\le0$.', otvet: '(-\\infty;\\,-6)' },
  ],
  'dr-8': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-1}{x-1}>0$.',
      otvet: '(-1;\\,1)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-9}{x-3}>0$.',
      otvet: '(-3;\\,3)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-16}{x-4}>0$.',
      otvet: '(-4;\\,4)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-25}{x-5}>0$.',
      otvet: '(-5;\\,5)\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-36}{x-6}>0$.',
      otvet: '(-6;\\,6)\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-49}{x-7}>0$.',
      otvet: '(-7;\\,7)\\cup(7;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-64}{x-8}>0$.',
      otvet: '(-8;\\,8)\\cup(8;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-81}{x-9}>0$.',
      otvet: '(-9;\\,9)\\cup(9;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-100}{x-10}>0$.',
      otvet: '(-10;\\,10)\\cup(10;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-144}{x-12}>0$.',
      otvet: '(-12;\\,12)\\cup(12;\\,+\\infty)',
    },
  ],
  'dr-9': [
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-2)(x+3)}{x(x-5)}\\ge0$.',
      otvet: '(-\\infty;\\,-3]\\cup(0;\\,2]\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-3)(x+1)}{x(x-7)}\\ge0$.',
      otvet: '(-\\infty;\\,-1]\\cup(0;\\,3]\\cup(7;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-1)(x+2)}{x(x-4)}\\ge0$.',
      otvet: '(-\\infty;\\,-2]\\cup(0;\\,1]\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-4)(x+5)}{x(x-8)}\\ge0$.',
      otvet: '(-\\infty;\\,-5]\\cup(0;\\,4]\\cup(8;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-2)(x+6)}{x(x-3)}\\ge0$.',
      otvet: '(-\\infty;\\,-6]\\cup(0;\\,2]\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-5)(x+2)}{x(x-9)}\\ge0$.',
      otvet: '(-\\infty;\\,-2]\\cup(0;\\,5]\\cup(9;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-1)(x+3)}{x(x-2)}\\ge0$.',
      otvet: '(-\\infty;\\,-3]\\cup(0;\\,1]\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-3)(x+4)}{x(x-6)}\\ge0$.',
      otvet: '(-\\infty;\\,-4]\\cup(0;\\,3]\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-2)(x+1)}{x(x-7)}\\ge0$.',
      otvet: '(-\\infty;\\,-1]\\cup(0;\\,2]\\cup(7;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{(x-6)(x+3)}{x(x-8)}\\ge0$.',
      otvet: '(-\\infty;\\,-3]\\cup(0;\\,6]\\cup(8;\\,+\\infty)',
    },
  ],
  'dr-10': [
    { uslovie: 'Решите неравенство $\\dfrac{(x-2)^2}{(x+1)^2}\\le0$.', otvet: '\\{2\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-3)^2}{(x+4)^2}\\le0$.', otvet: '\\{3\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x+1)^2}{(x+3)^2}\\le0$.', otvet: '\\{-1\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-4)^2}{(x+2)^2}\\le0$.', otvet: '\\{4\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-1)^2}{(x+5)^2}\\le0$.', otvet: '\\{1\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-5)^2}{(x+3)^2}\\le0$.', otvet: '\\{5\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x+2)^2}{(x+1)^2}\\le0$.', otvet: '\\{-2\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-6)^2}{(x+4)^2}\\le0$.', otvet: '\\{6\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-3)^2}{(x+6)^2}\\le0$.', otvet: '\\{3\\}' },
    { uslovie: 'Решите неравенство $\\dfrac{(x+3)^2}{(x+2)^2}\\le0$.', otvet: '\\{-3\\}' },
  ],
  'dr-11': [
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{x-2}\\ge2$.', otvet: '(2;\\,5]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+5}{x+1}\\ge2$.', otvet: '(-1;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+4}{x-3}\\ge2$.', otvet: '(3;\\,10]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+7}{x+2}\\ge2$.', otvet: '(-2;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{x-1}\\ge3$.', otvet: '(1;\\,2]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+5}{x-1}\\ge3$.', otvet: '(1;\\,4]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+2}{x-4}\\ge2$.', otvet: '(4;\\,10]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+9}{x+1}\\ge3$.', otvet: '(-1;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+3}{x-3}\\ge3$.', otvet: '(3;\\,6]' },
    { uslovie: 'Решите неравенство $\\dfrac{x+4}{x-2}\\ge2$.', otvet: '(2;\\,8]' },
  ],
  'dr-12': [
    {
      uslovie: 'Решите неравенство $\\dfrac{2}{x-1}<1$.',
      otvet: '(-\\infty;\\,1)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{4}{x+1}<1$.',
      otvet: '(-\\infty;\\,-1)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5}{x-3}<1$.',
      otvet: '(-\\infty;\\,3)\\cup(8;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{1}{x+4}<1$.',
      otvet: '(-\\infty;\\,-4)\\cup(-3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{6}{x+2}<1$.',
      otvet: '(-\\infty;\\,-2)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3}{x-4}<1$.',
      otvet: '(-\\infty;\\,4)\\cup(7;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{2}{x+5}<1$.',
      otvet: '(-\\infty;\\,-5)\\cup(-3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{8}{x-1}<1$.',
      otvet: '(-\\infty;\\,1)\\cup(9;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5}{x+3}<1$.',
      otvet: '(-\\infty;\\,-3)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{4}{x-2}<1$.',
      otvet: '(-\\infty;\\,2)\\cup(6;\\,+\\infty)',
    },
  ],
  'dr-13': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-4}{x+1}\\le0$.',
      otvet: '(-\\infty;\\,-2]\\cup(-1;\\,2]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-16}{x+1}\\le0$.',
      otvet: '(-\\infty;\\,-4]\\cup(-1;\\,4]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-16}{x-2}\\le0$.',
      otvet: '(-\\infty;\\,-4]\\cup(2;\\,4]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-25}{x+2}\\le0$.',
      otvet: '(-\\infty;\\,-5]\\cup(-2;\\,5]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-25}{x-3}\\le0$.',
      otvet: '(-\\infty;\\,-5]\\cup(3;\\,5]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-9}{x-2}\\le0$.',
      otvet: '(-\\infty;\\,-3]\\cup(2;\\,3]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-36}{x+1}\\le0$.',
      otvet: '(-\\infty;\\,-6]\\cup(-1;\\,6]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-49}{x-4}\\le0$.',
      otvet: '(-\\infty;\\,-7]\\cup(4;\\,7]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-4}{x-1}\\le0$.',
      otvet: '(-\\infty;\\,-2]\\cup(1;\\,2]',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-16}{x+3}\\le0$.',
      otvet: '(-\\infty;\\,-4]\\cup(-3;\\,4]',
    },
  ],
  'dr-14': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-6x+9}{x^2-1}\\ge0$.',
      otvet: '(-\\infty;\\,-1)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+6x+9}{x^2-4}\\ge0$.',
      otvet: '(-\\infty;\\,-2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-8x+16}{x^2-4}\\ge0$.',
      otvet: '(-\\infty;\\,-2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-10x+25}{x^2-9}\\ge0$.',
      otvet: '(-\\infty;\\,-3)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+4x+4}{x^2-1}\\ge0$.',
      otvet: '(-\\infty;\\,-1)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-12x+36}{x^2-16}\\ge0$.',
      otvet: '(-\\infty;\\,-4)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+8x+16}{x^2-9}\\ge0$.',
      otvet: '(-\\infty;\\,-3)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-10x+25}{x^2-4}\\ge0$.',
      otvet: '(-\\infty;\\,-2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-6x+9}{x^2-4}\\ge0$.',
      otvet: '(-\\infty;\\,-2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+10x+25}{x^2-1}\\ge0$.',
      otvet: '(-\\infty;\\,-1)\\cup(1;\\,+\\infty)',
    },
  ],
  'dr-15': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-5}\\ge\\dfrac{2}{x-5}$.',
      otvet: '(-\\infty;\\,2]\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-4}\\ge\\dfrac{3}{x-4}$.',
      otvet: '(-\\infty;\\,3]\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-7}\\ge\\dfrac{2}{x-7}$.',
      otvet: '(-\\infty;\\,2]\\cup(7;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-6}\\ge\\dfrac{4}{x-6}$.',
      otvet: '(-\\infty;\\,4]\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-5}\\ge\\dfrac{1}{x-5}$.',
      otvet: '(-\\infty;\\,1]\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-8}\\ge\\dfrac{5}{x-8}$.',
      otvet: '(-\\infty;\\,5]\\cup(8;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-9}\\ge\\dfrac{3}{x-9}$.',
      otvet: '(-\\infty;\\,3]\\cup(9;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-2}\\ge\\dfrac{1}{x-2}$.',
      otvet: '(-\\infty;\\,1]\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-10}\\ge\\dfrac{4}{x-10}$.',
      otvet: '(-\\infty;\\,4]\\cup(10;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{x-7}\\ge\\dfrac{6}{x-7}$.',
      otvet: '(-\\infty;\\,6]\\cup(7;\\,+\\infty)',
    },
  ],
  'dr-16': [
    {
      uslovie: 'Решите неравенство $\\dfrac{1}{x}<\\dfrac{1}{3}$.',
      otvet: '(-\\infty;\\,0)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{1}{x}<\\dfrac{1}{5}$.',
      otvet: '(-\\infty;\\,0)\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{2}{x}<\\dfrac{1}{3}$.',
      otvet: '(-\\infty;\\,0)\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3}{x}<\\dfrac{1}{2}$.',
      otvet: '(-\\infty;\\,0)\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{1}{x}<\\dfrac{1}{4}$.',
      otvet: '(-\\infty;\\,0)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{2}{x}<\\dfrac{1}{5}$.',
      otvet: '(-\\infty;\\,0)\\cup(10;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3}{x}<\\dfrac{1}{4}$.',
      otvet: '(-\\infty;\\,0)\\cup(12;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{1}{x}<\\dfrac{2}{5}$.',
      otvet: '(-\\infty;\\,0)\\cup(\\frac{5}{2};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{4}{x}<\\dfrac{1}{3}$.',
      otvet: '(-\\infty;\\,0)\\cup(12;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5}{x}<\\dfrac{1}{2}$.',
      otvet: '(-\\infty;\\,0)\\cup(10;\\,+\\infty)',
    },
  ],
  'dr-17': [
    { uslovie: 'Решите неравенство $\\dfrac{x+3}{x^2+1}>0$.', otvet: '(-3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{x^2+4}>0$.', otvet: '(-1;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+5}{x^2+3}>0$.', otvet: '(-5;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+2}{x^2+5}>0$.', otvet: '(-2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+6}{x^2+1}>0$.', otvet: '(-6;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{x^2+2}>0$.', otvet: '(-1;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+7}{x^2+6}>0$.', otvet: '(-7;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+4}{x^2+9}>0$.', otvet: '(-4;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+8}{x^2+3}>0$.', otvet: '(-8;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+2}{x^2+7}>0$.', otvet: '(-2;\\,+\\infty)' },
  ],
  'dr-18': [
    { uslovie: 'Решите неравенство $\\dfrac{(x-2)(x+1)}{(x-5)^2}\\le0$.', otvet: '[-1;\\,2]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-3)(x+4)}{(x-6)^2}\\le0$.', otvet: '[-4;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-1)(x+3)}{(x-2)^2}\\le0$.', otvet: '[-3;\\,1]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-4)(x+2)}{(x-7)^2}\\le0$.', otvet: '[-2;\\,4]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-2)(x+5)}{(x-3)^2}\\le0$.', otvet: '[-5;\\,2]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-5)(x+1)}{(x-8)^2}\\le0$.', otvet: '[-1;\\,5]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-1)(x+6)}{(x-4)^2}\\le0$.', otvet: '[-6;\\,1]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-3)(x+2)}{(x-9)^2}\\le0$.', otvet: '[-2;\\,3]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-6)(x+3)}{(x-7)^2}\\le0$.', otvet: '[-3;\\,6]' },
    { uslovie: 'Решите неравенство $\\dfrac{(x-2)(x+2)}{(x-6)^2}\\le0$.', otvet: '[-2;\\,2]' },
  ],
  'dr-19': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x-3}{x+1}+\\dfrac{x+1}{x-3}\\ge2$.',
      otvet: '(-\\infty;\\,-1)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-1}{x+2}+\\dfrac{x+2}{x-1}\\ge2$.',
      otvet: '(-\\infty;\\,-2)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-4}{x+3}+\\dfrac{x+3}{x-4}\\ge2$.',
      otvet: '(-\\infty;\\,-3)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-2}{x+5}+\\dfrac{x+5}{x-2}\\ge2$.',
      otvet: '(-\\infty;\\,-5)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-5}{x+1}+\\dfrac{x+1}{x-5}\\ge2$.',
      otvet: '(-\\infty;\\,-1)\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-1}{x+4}+\\dfrac{x+4}{x-1}\\ge2$.',
      otvet: '(-\\infty;\\,-4)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-3}{x+2}+\\dfrac{x+2}{x-3}\\ge2$.',
      otvet: '(-\\infty;\\,-2)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-6}{x+3}+\\dfrac{x+3}{x-6}\\ge2$.',
      otvet: '(-\\infty;\\,-3)\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-4}{x+1}+\\dfrac{x+1}{x-4}\\ge2$.',
      otvet: '(-\\infty;\\,-1)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x-2}{x+6}+\\dfrac{x+6}{x-2}\\ge2$.',
      otvet: '(-\\infty;\\,-6)\\cup(2;\\,+\\infty)',
    },
  ],
  'dr-20': [
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-3x-4}{x-4}>0$.',
      otvet: '(-1;\\,4)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+x-6}{x-2}>0$.',
      otvet: '(-3;\\,2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-6x+5}{x-5}>0$.',
      otvet: '(1;\\,5)\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+3x-4}{x-1}>0$.',
      otvet: '(-4;\\,1)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+6x+5}{x+1}>0$.',
      otvet: '(-5;\\,-1)\\cup(-1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-8x+12}{x-6}>0$.',
      otvet: '(2;\\,6)\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+x-12}{x-3}>0$.',
      otvet: '(-4;\\,3)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-x-2}{x-2}>0$.',
      otvet: '(-1;\\,2)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2-x-12}{x-4}>0$.',
      otvet: '(-3;\\,4)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x^2+8x+12}{x+2}>0$.',
      otvet: '(-6;\\,-2)\\cup(-2;\\,+\\infty)',
    },
  ],
};
