/** Варианты заданий работ главы «lineynye» — по 10 на задание (см. index.ts). */

import type { Analog16 } from '@/content/teoriya16';

export const VARIANTY_LINEYNYE: Record<string, Analog16[]> = {
  'lin-1': [
    { uslovie: 'Решите неравенство $2x-5>7$.', otvet: '(6;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $4x+3>-9$.', otvet: '(-3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $5x-8>12$.', otvet: '(4;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $3x+11>-1$.', otvet: '(-4;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $6x-1>11$.', otvet: '(2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $2x+9>-1$.', otvet: '(-5;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $7x-4>31$.', otvet: '(5;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $4x-9>-1$.', otvet: '(2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $5x+6>1$.', otvet: '(-1;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $3x-2>19$.', otvet: '(7;\\,+\\infty)' },
  ],
  'lin-2': [
    { uslovie: 'Решите неравенство $3-4x\\ge15$.', otvet: '(-\\infty;\\,-3]' },
    { uslovie: 'Решите неравенство $1-2x\\ge-7$.', otvet: '(-\\infty;\\,4]' },
    { uslovie: 'Решите неравенство $5-3x\\ge-1$.', otvet: '(-\\infty;\\,2]' },
    { uslovie: 'Решите неравенство $4-6x\\ge28$.', otvet: '(-\\infty;\\,-4]' },
    { uslovie: 'Решите неравенство $7-2x\\ge-3$.', otvet: '(-\\infty;\\,5]' },
    { uslovie: 'Решите неравенство $6-5x\\ge1$.', otvet: '(-\\infty;\\,1]' },
    { uslovie: 'Решите неравенство $9-4x\\ge29$.', otvet: '(-\\infty;\\,-5]' },
    { uslovie: 'Решите неравенство $3-7x\\ge3$.', otvet: '(-\\infty;\\,0]' },
    { uslovie: 'Решите неравенство $8-3x\\ge-10$.', otvet: '(-\\infty;\\,6]' },
    { uslovie: 'Решите неравенство $2-3x\\ge5$.', otvet: '(-\\infty;\\,-1]' },
  ],
  'lin-3': [
    { uslovie: 'Решите неравенство $3(x-2)<x+4$.', otvet: '(-\\infty;\\,5)' },
    { uslovie: 'Решите неравенство $5(x+1)<x-7$.', otvet: '(-\\infty;\\,-3)' },
    { uslovie: 'Решите неравенство $2(x-3)<x+1$.', otvet: '(-\\infty;\\,7)' },
    { uslovie: 'Решите неравенство $4(x+2)<x+2$.', otvet: '(-\\infty;\\,-2)' },
    { uslovie: 'Решите неравенство $3(x+4)<x+10$.', otvet: '(-\\infty;\\,-1)' },
    { uslovie: 'Решите неравенство $5(x-1)<x+11$.', otvet: '(-\\infty;\\,4)' },
    { uslovie: 'Решите неравенство $2(x+5)<x+4$.', otvet: '(-\\infty;\\,-6)' },
    { uslovie: 'Решите неравенство $6(x-1)<x+4$.', otvet: '(-\\infty;\\,2)' },
    { uslovie: 'Решите неравенство $4(x-3)<x+12$.', otvet: '(-\\infty;\\,8)' },
    { uslovie: 'Решите неравенство $3(x+1)<x+3$.', otvet: '(-\\infty;\\,0)' },
  ],
  'lin-4': [
    { uslovie: 'Решите неравенство $\\dfrac{x}{4}+1\\le\\dfrac{x}{2}$.', otvet: '[4;\\,+\\infty)' },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{5}+2\\le\\dfrac{x}{3}$.',
      otvet: '[15;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{3}+2\\le\\dfrac{x}{2}$.',
      otvet: '[12;\\,+\\infty)',
    },
    { uslovie: 'Решите неравенство $\\dfrac{x}{6}+1\\le\\dfrac{x}{2}$.', otvet: '[3;\\,+\\infty)' },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{3}-1\\le\\dfrac{x}{2}$.',
      otvet: '[-6;\\,+\\infty)',
    },
    { uslovie: 'Решите неравенство $\\dfrac{x}{4}+2\\le\\dfrac{x}{2}$.', otvet: '[8;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $\\dfrac{x}{9}+2\\le\\dfrac{x}{3}$.', otvet: '[9;\\,+\\infty)' },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{4}-1\\le\\dfrac{x}{2}$.',
      otvet: '[-4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{10}+1\\le\\dfrac{x}{5}$.',
      otvet: '[10;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{x}{9}+1\\le\\dfrac{x}{6}$.',
      otvet: '[18;\\,+\\infty)',
    },
  ],
  'lin-5': [
    { uslovie: 'Решите неравенство $9-3(1-x)>5x$.', otvet: '(-\\infty;\\,3)' },
    { uslovie: 'Решите неравенство $5-2(4-x)>3x$.', otvet: '(-\\infty;\\,-3)' },
    { uslovie: 'Решите неравенство $8-4(3-x)>6x$.', otvet: '(-\\infty;\\,-2)' },
    { uslovie: 'Решите неравенство $10-3(2-x)>4x$.', otvet: '(-\\infty;\\,4)' },
    { uslovie: 'Решите неравенство $4-2(6-x)>4x$.', otvet: '(-\\infty;\\,-4)' },
    { uslovie: 'Решите неравенство $15-5(1-x)>7x$.', otvet: '(-\\infty;\\,5)' },
    { uslovie: 'Решите неравенство $6-2(4-x)>4x$.', otvet: '(-\\infty;\\,-1)' },
    { uslovie: 'Решите неравенство $2-3(4-x)>5x$.', otvet: '(-\\infty;\\,-5)' },
    { uslovie: 'Решите неравенство $20-3(2-x)>5x$.', otvet: '(-\\infty;\\,7)' },
    { uslovie: 'Решите неравенство $7-3(3-x)>4x$.', otvet: '(-\\infty;\\,-2)' },
  ],
  'lin-6': [
    {
      uslovie: 'Решите неравенство $\\dfrac{3x+1}{4}\\ge\\dfrac{x+2}{2}$.',
      otvet: '[3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5x-1}{6}\\ge\\dfrac{x+1}{2}$.',
      otvet: '[2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{4x+3}{6}\\ge\\dfrac{x-1}{2}$.',
      otvet: '[-6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3x+2}{4}\\ge\\dfrac{x-1}{2}$.',
      otvet: '[-4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5x+1}{8}\\ge\\dfrac{x+2}{4}$.',
      otvet: '[1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{7x-2}{9}\\ge\\dfrac{2x+1}{3}$.',
      otvet: '[5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3x+5}{6}\\ge\\dfrac{x-2}{3}$.',
      otvet: '[-9;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{4x-5}{6}\\ge\\dfrac{x+1}{2}$.',
      otvet: '[8;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5x+4}{6}\\ge\\dfrac{2x+1}{3}$.',
      otvet: '[-2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5x-9}{6}\\ge\\dfrac{x-1}{2}$.',
      otvet: '[3;\\,+\\infty)',
    },
  ],
  'lin-7': [
    { uslovie: 'Решите неравенство $(x-2)^2\\le x^2+8$.', otvet: '[-1;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-4)^2\\le x^2-8$.', otvet: '[3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-5)^2\\le x^2+5$.', otvet: '[2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-1)^2\\le x^2+7$.', otvet: '[-3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-3)^2\\le x^2+21$.', otvet: '[-2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-6)^2\\le x^2-24$.', otvet: '[5;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-2)^2\\le x^2+20$.', otvet: '[-4;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-5)^2\\le x^2-15$.', otvet: '[4;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-1)^2\\le x^2-5$.', otvet: '[3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $(x-3)^2\\le x^2-27$.', otvet: '[6;\\,+\\infty)' },
  ],
  'lin-8': [
    { uslovie: 'Решите неравенство $3(x+2)-3x>4$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $4(x-1)-4x>-7$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $2(x+3)-2x>5$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $6(x-1)-6x>-10$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $7(x+1)-7x>0$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $3(x-2)-3x>-8$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $4(x+3)-4x>9$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $2(x-5)-2x>-11$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $5(x+2)-5x>7$.', otvet: '(-\\infty;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $6(x+1)-6x>1$.', otvet: '(-\\infty;\\,+\\infty)' },
  ],
  'lin-9': [
    { uslovie: 'Решите неравенство $2(5-x)+2x\\le7$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $4(3-x)+4x\\le10$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $5(1-x)+5x\\le3$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $3(4-x)+3x\\le11$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $2(1-x)+2x\\le-1$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $6(2-x)+6x\\le9$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $4(1-x)+4x\\le0$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $7(2-x)+7x\\le13$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $5(3-x)+5x\\le-2$.', otvet: '\\varnothing' },
    { uslovie: 'Решите неравенство $3(5-x)+3x\\le14$.', otvet: '\\varnothing' },
  ],
  'lin-10': [
    {
      uslovie: 'Решите неравенство $\\dfrac{1-x}{3}<\\dfrac{x}{6}-1$.',
      otvet: '(\\frac{8}{3};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3-x}{4}<\\dfrac{x}{8}-2$.',
      otvet: '(\\frac{22}{3};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{4-x}{2}<\\dfrac{x}{6}-1$.',
      otvet: '(\\frac{9}{2};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{2-x}{3}<\\dfrac{x}{9}-1$.',
      otvet: '(\\frac{15}{4};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{5-x}{4}<\\dfrac{x}{12}-1$.',
      otvet: '(\\frac{27}{4};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{1-x}{5}<\\dfrac{x}{10}-3$.',
      otvet: '(\\frac{32}{3};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3-x}{2}<\\dfrac{x}{4}-1$.',
      otvet: '(\\frac{10}{3};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{7-x}{6}<\\dfrac{x}{12}-1$.',
      otvet: '(\\frac{26}{3};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{3-x}{7}<\\dfrac{x}{14}-1$.',
      otvet: '(\\frac{20}{3};\\,+\\infty)',
    },
    {
      uslovie: 'Решите неравенство $\\dfrac{6-x}{5}<\\dfrac{x}{15}-1$.',
      otvet: '(\\frac{33}{4};\\,+\\infty)',
    },
  ],
};
