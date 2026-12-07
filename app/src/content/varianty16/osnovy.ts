/** Варианты заданий работ главы «osnovy» — по 10 на задание (см. index.ts). */

import type { Analog16 } from '@/content/teoriya16';

export const VARIANTY_OSNOVY: Record<string, Analog16[]> = {
  'osn-1': [
    { uslovie: 'Решите неравенство $6x-4>2x+8$.', otvet: '(3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $7x+2>4x-10$.', otvet: '(-4;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $9x-7>5x+13$.', otvet: '(5;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $4x+5>x-1$.', otvet: '(-2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $8x-1>3x+14$.', otvet: '(3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $6x+11>2x+3$.', otvet: '(-2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $5x-9>x+19$.', otvet: '(7;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $7x-6>2x-1$.', otvet: '(1;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $3x+8>x+2$.', otvet: '(-3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $9x-4>4x+6$.', otvet: '(2;\\,+\\infty)' },
  ],
  'osn-2': [
    { uslovie: 'Решите неравенство $5-2x\\le11$.', otvet: '[-3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $3-4x\\le-9$.', otvet: '[3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $7-5x\\le17$.', otvet: '[-2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $1-3x\\le-14$.', otvet: '[5;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $6-2x\\le8$.', otvet: '[-1;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $9-4x\\le1$.', otvet: '[2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $2-6x\\le20$.', otvet: '[-3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $8-3x\\le-4$.', otvet: '[4;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $10-7x\\le3$.', otvet: '[1;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $5-4x\\le25$.', otvet: '[-5;\\,+\\infty)' },
  ],
  'osn-3': [
    { uslovie: 'Решите неравенство $\\dfrac{x-2}{2}<\\dfrac{x+1}{3}$.', otvet: '(-\\infty;\\,8)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+3}{4}<\\dfrac{x+4}{5}$.', otvet: '(-\\infty;\\,1)' },
    { uslovie: 'Решите неравенство $\\dfrac{x-5}{3}<\\dfrac{x-1}{5}$.', otvet: '(-\\infty;\\,11)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{2}<\\dfrac{x+5}{4}$.', otvet: '(-\\infty;\\,3)' },
    { uslovie: 'Решите неравенство $\\dfrac{x-2}{5}<\\dfrac{x+1}{6}$.', otvet: '(-\\infty;\\,17)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+4}{3}<\\dfrac{x+6}{4}$.', otvet: '(-\\infty;\\,2)' },
    { uslovie: 'Решите неравенство $\\dfrac{x-1}{2}<\\dfrac{x+2}{5}$.', otvet: '(-\\infty;\\,3)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+8}{2}<\\dfrac{x+9}{3}$.', otvet: '(-\\infty;\\,-6)' },
    { uslovie: 'Решите неравенство $\\dfrac{x-3}{4}<\\dfrac{x-2}{6}$.', otvet: '(-\\infty;\\,5)' },
    { uslovie: 'Решите неравенство $\\dfrac{x+1}{3}<\\dfrac{x-1}{4}$.', otvet: '(-\\infty;\\,-7)' },
  ],
  'osn-4': [
    { uslovie: 'Решите неравенство $-3(x+4)\\ge x$.', otvet: '(-\\infty;\\,-3]' },
    { uslovie: 'Решите неравенство $-2(x-6)\\ge x$.', otvet: '(-\\infty;\\,4]' },
    { uslovie: 'Решите неравенство $-4(x+5)\\ge x$.', otvet: '(-\\infty;\\,-4]' },
    { uslovie: 'Решите неравенство $-3(x-4)\\ge x$.', otvet: '(-\\infty;\\,3]' },
    { uslovie: 'Решите неравенство $-5(x-6)\\ge x$.', otvet: '(-\\infty;\\,5]' },
    { uslovie: 'Решите неравенство $-2(x+12)\\ge x$.', otvet: '(-\\infty;\\,-8]' },
    { uslovie: 'Решите неравенство $-4(x-10)\\ge x$.', otvet: '(-\\infty;\\,8]' },
    { uslovie: 'Решите неравенство $-6(x-7)\\ge x$.', otvet: '(-\\infty;\\,6]' },
    { uslovie: 'Решите неравенство $-3(x+8)\\ge x$.', otvet: '(-\\infty;\\,-6]' },
    { uslovie: 'Решите неравенство $-5(x+6)\\ge x$.', otvet: '(-\\infty;\\,-5]' },
  ],
  'osn-5': [
    { uslovie: 'Решите систему $\\begin{cases}x+3>0,\\\\2-x>0.\\end{cases}$', otvet: '(-3;\\,2)' },
    { uslovie: 'Решите систему $\\begin{cases}x-1>0,\\\\6-x>0.\\end{cases}$', otvet: '(1;\\,6)' },
    { uslovie: 'Решите систему $\\begin{cases}x+5>0,\\\\1-x>0.\\end{cases}$', otvet: '(-5;\\,1)' },
    { uslovie: 'Решите систему $\\begin{cases}x+2>0,\\\\7-x>0.\\end{cases}$', otvet: '(-2;\\,7)' },
    { uslovie: 'Решите систему $\\begin{cases}x-2>0,\\\\5-x>0.\\end{cases}$', otvet: '(2;\\,5)' },
    { uslovie: 'Решите систему $\\begin{cases}x+4>0,\\\\3-x>0.\\end{cases}$', otvet: '(-4;\\,3)' },
    {
      uslovie: 'Решите систему $\\begin{cases}x+6>0,\\\\-1-x>0.\\end{cases}$',
      otvet: '(-6;\\,-1)',
    },
    { uslovie: 'Решите систему $\\begin{cases}x-3>0,\\\\8-x>0.\\end{cases}$', otvet: '(3;\\,8)' },
    { uslovie: 'Решите систему $\\begin{cases}x+7>0,\\\\9-x>0.\\end{cases}$', otvet: '(-7;\\,9)' },
    { uslovie: 'Решите систему $\\begin{cases}x-4>0,\\\\10-x>0.\\end{cases}$', otvet: '(4;\\,10)' },
  ],
  'osn-6': [
    {
      uslovie: 'Решите систему $\\begin{cases}3x\\ge-12,\\\\2-x>0.\\end{cases}$',
      otvet: '[-4;\\,2)',
    },
    { uslovie: 'Решите систему $\\begin{cases}4x\\ge8,\\\\7-x>0.\\end{cases}$', otvet: '[2;\\,7)' },
    {
      uslovie: 'Решите систему $\\begin{cases}5x\\ge-5,\\\\6-x>0.\\end{cases}$',
      otvet: '[-1;\\,6)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}2x\\ge-10,\\\\1-x>0.\\end{cases}$',
      otvet: '[-5;\\,1)',
    },
    { uslovie: 'Решите систему $\\begin{cases}3x\\ge6,\\\\9-x>0.\\end{cases}$', otvet: '[2;\\,9)' },
    {
      uslovie: 'Решите систему $\\begin{cases}6x\\ge-12,\\\\4-x>0.\\end{cases}$',
      otvet: '[-2;\\,4)',
    },
    { uslovie: 'Решите систему $\\begin{cases}2x\\ge2,\\\\8-x>0.\\end{cases}$', otvet: '[1;\\,8)' },
    {
      uslovie: 'Решите систему $\\begin{cases}4x\\ge-24,\\\\-2-x>0.\\end{cases}$',
      otvet: '[-6;\\,-2)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}7x\\ge-21,\\\\3-x>0.\\end{cases}$',
      otvet: '[-3;\\,3)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}5x\\ge15,\\\\10-x>0.\\end{cases}$',
      otvet: '[3;\\,10)',
    },
  ],
  'osn-7': [
    { uslovie: 'Решите систему $\\begin{cases}x>5,\\\\x<2.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>0,\\\\x<-3.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>7,\\\\x<4.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>-1,\\\\x<-6.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>2,\\\\x<-2.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>9,\\\\x<6.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>-4,\\\\x<-5.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>6,\\\\x<0.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>1,\\\\x<-1.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>8,\\\\x<3.\\end{cases}$', otvet: '\\varnothing' },
  ],
  'osn-8': [
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le-3,\\\\&3x>6.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,-3]\\cup(2;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le1,\\\\&2x>10.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,1]\\cup(5;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le-5,\\\\&4x>-8.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,-5]\\cup(-2;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le0,\\\\&3x>9.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,0]\\cup(3;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le-2,\\\\&5x>5.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,-2]\\cup(1;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le2,\\\\&2x>12.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,2]\\cup(6;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le-6,\\\\&3x>-12.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,-6]\\cup(-4;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le-1,\\\\&4x>8.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,-1]\\cup(2;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le3,\\\\&2x>14.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,3]\\cup(7;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x\\le-7,\\\\&5x>-15.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,-7]\\cup(-3;\\,+\\infty)',
    },
  ],
  'osn-9': [
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<3,\\\\&x\\ge-2.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<0,\\\\&x\\ge-4.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<7,\\\\&x\\ge2.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<-1,\\\\&x\\ge-6.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<4,\\\\&x\\ge0.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<8,\\\\&x\\ge-3.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<2,\\\\&x\\ge1.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<-3,\\\\&x\\ge-5.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<6,\\\\&x\\ge5.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
    {
      uslovie:
        'Решите совокупность $\\left[\\begin{aligned}&x<1,\\\\&x\\ge-7.\\end{aligned}\\right.$',
      otvet: '(-\\infty;\\,+\\infty)',
    },
  ],
  'osn-10': [
    { uslovie: 'Решите неравенство $x^2>3x$.', otvet: '(-\\infty;\\,0)\\cup(3;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>6x$.', otvet: '(-\\infty;\\,0)\\cup(6;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>-2x$.', otvet: '(-\\infty;\\,-2)\\cup(0;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>5x$.', otvet: '(-\\infty;\\,0)\\cup(5;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>7x$.', otvet: '(-\\infty;\\,0)\\cup(7;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>-5x$.', otvet: '(-\\infty;\\,-5)\\cup(0;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>2x$.', otvet: '(-\\infty;\\,0)\\cup(2;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>9x$.', otvet: '(-\\infty;\\,0)\\cup(9;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>-3x$.', otvet: '(-\\infty;\\,-3)\\cup(0;\\,+\\infty)' },
    { uslovie: 'Решите неравенство $x^2>8x$.', otvet: '(-\\infty;\\,0)\\cup(8;\\,+\\infty)' },
  ],
};
