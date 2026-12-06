/** Варианты заданий работ главы «sistemy» — по 10 на задание (см. index.ts). */

import type { Analog16 } from '@/content/teoriya16';

export const VARIANTY_SISTEMY: Record<string, Analog16[]> = {
  'sis-1': [
    {
      uslovie: 'Решите систему $\\begin{cases}x+4>0,\\\\1-x\\ge0.\\end{cases}$',
      otvet: '(-4;\\,1]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x-1>0,\\\\5-x\\ge0.\\end{cases}$',
      otvet: '(1;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x+3>0,\\\\6-x\\ge0.\\end{cases}$',
      otvet: '(-3;\\,6]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x+6>0,\\\\-2-x\\ge0.\\end{cases}$',
      otvet: '(-6;\\,-2]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x-2>0,\\\\7-x\\ge0.\\end{cases}$',
      otvet: '(2;\\,7]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x+1>0,\\\\4-x\\ge0.\\end{cases}$',
      otvet: '(-1;\\,4]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x+5>0,\\\\2-x\\ge0.\\end{cases}$',
      otvet: '(-5;\\,2]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x-3>0,\\\\9-x\\ge0.\\end{cases}$',
      otvet: '(3;\\,9]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x+2>0,\\\\8-x\\ge0.\\end{cases}$',
      otvet: '(-2;\\,8]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x-4>0,\\\\10-x\\ge0.\\end{cases}$',
      otvet: '(4;\\,10]',
    },
  ],
  'sis-2': [
    { uslovie: 'Решите систему $\\begin{cases}3x-2\\ge7,\\\\x<8.\\end{cases}$', otvet: '[3;\\,8)' },
    {
      uslovie: 'Решите систему $\\begin{cases}2x+3\\ge-1,\\\\x<5.\\end{cases}$',
      otvet: '[-2;\\,5)',
    },
    { uslovie: 'Решите систему $\\begin{cases}4x-1\\ge7,\\\\x<6.\\end{cases}$', otvet: '[2;\\,6)' },
    {
      uslovie: 'Решите систему $\\begin{cases}3x+4\\ge-8,\\\\x<1.\\end{cases}$',
      otvet: '[-4;\\,1)',
    },
    { uslovie: 'Решите систему $\\begin{cases}5x-3\\ge2,\\\\x<9.\\end{cases}$', otvet: '[1;\\,9)' },
    {
      uslovie: 'Решите систему $\\begin{cases}2x+5\\ge3,\\\\x<4.\\end{cases}$',
      otvet: '[-1;\\,4)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}4x+3\\ge23,\\\\x<12.\\end{cases}$',
      otvet: '[5;\\,12)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}3x+1\\ge-14,\\\\x<0.\\end{cases}$',
      otvet: '[-5;\\,0)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}2x-7\\ge1,\\\\x<11.\\end{cases}$',
      otvet: '[4;\\,11)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}5x+2\\ge-8,\\\\x<7.\\end{cases}$',
      otvet: '[-2;\\,7)',
    },
  ],
  'sis-3': [
    { uslovie: 'Решите систему $\\begin{cases}x^2<16,\\\\x>0.\\end{cases}$', otvet: '(0;\\,4)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<25,\\\\x>1.\\end{cases}$', otvet: '(1;\\,5)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<1,\\\\x>0.\\end{cases}$', otvet: '(0;\\,1)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<36,\\\\x>-2.\\end{cases}$', otvet: '(-2;\\,6)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<4,\\\\x>-1.\\end{cases}$', otvet: '(-1;\\,2)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<49,\\\\x>3.\\end{cases}$', otvet: '(3;\\,7)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<9,\\\\x>-2.\\end{cases}$', otvet: '(-2;\\,3)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<64,\\\\x>0.\\end{cases}$', otvet: '(0;\\,8)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<16,\\\\x>2.\\end{cases}$', otvet: '(2;\\,4)' },
    { uslovie: 'Решите систему $\\begin{cases}x^2<25,\\\\x>-3.\\end{cases}$', otvet: '(-3;\\,5)' },
  ],
  'sis-4': [
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-6x\\le0,\\\\x\\ge2.\\end{cases}$',
      otvet: '[2;\\,6]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-5x\\le0,\\\\x\\ge3.\\end{cases}$',
      otvet: '[3;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-3x\\le0,\\\\x\\ge1.\\end{cases}$',
      otvet: '[1;\\,3]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2+4x\\le0,\\\\x\\ge-2.\\end{cases}$',
      otvet: '[-2;\\,0]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-8x\\le0,\\\\x\\ge5.\\end{cases}$',
      otvet: '[5;\\,8]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-7x\\le0,\\\\x\\ge2.\\end{cases}$',
      otvet: '[2;\\,7]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2+6x\\le0,\\\\x\\ge-3.\\end{cases}$',
      otvet: '[-3;\\,0]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-9x\\le0,\\\\x\\ge4.\\end{cases}$',
      otvet: '[4;\\,9]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-2x\\le0,\\\\x\\ge1.\\end{cases}$',
      otvet: '[1;\\,2]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2+5x\\le0,\\\\x\\ge-1.\\end{cases}$',
      otvet: '[-1;\\,0]',
    },
  ],
  'sis-5': [
    {
      uslovie: 'Решите систему $\\begin{cases}(x-2)(x-6)>0,\\\\x>0.\\end{cases}$',
      otvet: '(0;\\,2)\\cup(6;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x+1)(x-3)>0,\\\\x>-4.\\end{cases}$',
      otvet: '(-4;\\,-1)\\cup(3;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x-3)(x-4)>0,\\\\x>1.\\end{cases}$',
      otvet: '(1;\\,3)\\cup(4;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x+2)(x-1)>0,\\\\x>-5.\\end{cases}$',
      otvet: '(-5;\\,-2)\\cup(1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x-1)(x-7)>0,\\\\x>-1.\\end{cases}$',
      otvet: '(-1;\\,1)\\cup(7;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x+3)(x+1)>0,\\\\x>-6.\\end{cases}$',
      otvet: '(-6;\\,-3)\\cup(-1;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x-2)(x-5)>0,\\\\x>-3.\\end{cases}$',
      otvet: '(-3;\\,2)\\cup(5;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x+4)(x-2)>0,\\\\x>-7.\\end{cases}$',
      otvet: '(-7;\\,-4)\\cup(2;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x-4)(x-8)>0,\\\\x>3.\\end{cases}$',
      otvet: '(3;\\,4)\\cup(8;\\,+\\infty)',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}(x+1)(x-6)>0,\\\\x>-2.\\end{cases}$',
      otvet: '(-2;\\,-1)\\cup(6;\\,+\\infty)',
    },
  ],
  'sis-6': [
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge4,\\\\x^2\\le9.\\end{cases}$',
      otvet: '[-3;\\,-2]\\cup[2;\\,3]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge1,\\\\x^2\\le9.\\end{cases}$',
      otvet: '[-3;\\,-1]\\cup[1;\\,3]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge4,\\\\x^2\\le16.\\end{cases}$',
      otvet: '[-4;\\,-2]\\cup[2;\\,4]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge9,\\\\x^2\\le25.\\end{cases}$',
      otvet: '[-5;\\,-3]\\cup[3;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge1,\\\\x^2\\le16.\\end{cases}$',
      otvet: '[-4;\\,-1]\\cup[1;\\,4]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge16,\\\\x^2\\le25.\\end{cases}$',
      otvet: '[-5;\\,-4]\\cup[4;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge4,\\\\x^2\\le25.\\end{cases}$',
      otvet: '[-5;\\,-2]\\cup[2;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge9,\\\\x^2\\le36.\\end{cases}$',
      otvet: '[-6;\\,-3]\\cup[3;\\,6]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge1,\\\\x^2\\le25.\\end{cases}$',
      otvet: '[-5;\\,-1]\\cup[1;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2\\ge16,\\\\x^2\\le49.\\end{cases}$',
      otvet: '[-7;\\,-4]\\cup[4;\\,7]',
    },
  ],
  'sis-7': [
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-4}{x+2}\\le0,\\\\x>0.\\end{cases}$',
      otvet: '(0;\\,4]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-5}{x+1}\\le0,\\\\x>2.\\end{cases}$',
      otvet: '(2;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-2}{x+3}\\le0,\\\\x>-1.\\end{cases}$',
      otvet: '(-1;\\,2]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-6}{x+2}\\le0,\\\\x>1.\\end{cases}$',
      otvet: '(1;\\,6]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-1}{x+4}\\le0,\\\\x>-2.\\end{cases}$',
      otvet: '(-2;\\,1]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-7}{x+1}\\le0,\\\\x>3.\\end{cases}$',
      otvet: '(3;\\,7]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x+1}{x+5}\\le0,\\\\x>-3.\\end{cases}$',
      otvet: '(-3;\\,-1]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-3}{x+2}\\le0,\\\\x>-1.\\end{cases}$',
      otvet: '(-1;\\,3]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-5}{x-1}\\le0,\\\\x>3.\\end{cases}$',
      otvet: '(3;\\,5]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{x-8}{x+3}\\le0,\\\\x>4.\\end{cases}$',
      otvet: '(4;\\,8]',
    },
  ],
  'sis-8': [
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-3x-4\\le0,\\\\x^2-16\\ge0.\\end{cases}$',
      otvet: '\\{4\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-7x+10\\le0,\\\\x^2-25\\ge0.\\end{cases}$',
      otvet: '\\{5\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-x-2\\le0,\\\\x^2-4\\ge0.\\end{cases}$',
      otvet: '\\{2\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2+x-6\\le0,\\\\x^2-9\\ge0.\\end{cases}$',
      otvet: '\\{-3\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-4x+3\\le0,\\\\x^2-9\\ge0.\\end{cases}$',
      otvet: '\\{3\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-2x-24\\le0,\\\\x^2-36\\ge0.\\end{cases}$',
      otvet: '\\{6\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2+3x-4\\le0,\\\\x^2-16\\ge0.\\end{cases}$',
      otvet: '\\{-4\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2+4x-5\\le0,\\\\x^2-25\\ge0.\\end{cases}$',
      otvet: '\\{-5\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2-8x+7\\le0,\\\\x^2-49\\ge0.\\end{cases}$',
      otvet: '\\{7\\}',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x^2+5x-6\\le0,\\\\x^2-36\\ge0.\\end{cases}$',
      otvet: '\\{-6\\}',
    },
  ],
  'sis-9': [
    { uslovie: 'Решите систему $\\begin{cases}x>3,\\\\x^2<9.\\end{cases}$', otvet: '\\varnothing' },
    {
      uslovie: 'Решите систему $\\begin{cases}x>5,\\\\x^2<25.\\end{cases}$',
      otvet: '\\varnothing',
    },
    { uslovie: 'Решите систему $\\begin{cases}x>2,\\\\x^2<4.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>1,\\\\x^2<1.\\end{cases}$', otvet: '\\varnothing' },
    {
      uslovie: 'Решите систему $\\begin{cases}x>6,\\\\x^2<36.\\end{cases}$',
      otvet: '\\varnothing',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x>7,\\\\x^2<49.\\end{cases}$',
      otvet: '\\varnothing',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}x>8,\\\\x^2<64.\\end{cases}$',
      otvet: '\\varnothing',
    },
    { uslovie: 'Решите систему $\\begin{cases}x>4,\\\\x^2<9.\\end{cases}$', otvet: '\\varnothing' },
    { uslovie: 'Решите систему $\\begin{cases}x>3,\\\\x^2<4.\\end{cases}$', otvet: '\\varnothing' },
    {
      uslovie: 'Решите систему $\\begin{cases}x>5,\\\\x^2<16.\\end{cases}$',
      otvet: '\\varnothing',
    },
  ],
  'sis-10': [
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x-1}>0,\\\\x^2-5x+4\\le0.\\end{cases}$',
      otvet: '(1;\\,4]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x-3}>0,\\\\x^2-9x+18\\le0.\\end{cases}$',
      otvet: '(3;\\,6]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x+1}>0,\\\\x^2-2x-3\\le0.\\end{cases}$',
      otvet: '(-1;\\,3]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x+2}>0,\\\\x^2-2x-8\\le0.\\end{cases}$',
      otvet: '(-2;\\,4]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x-4}>0,\\\\x^2-11x+28\\le0.\\end{cases}$',
      otvet: '(4;\\,7]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x+3}>0,\\\\x^2+x-6\\le0.\\end{cases}$',
      otvet: '(-3;\\,2]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x-2}>0,\\\\x^2-8x+12\\le0.\\end{cases}$',
      otvet: '(2;\\,6]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x+4}>0,\\\\x^2+3x-4\\le0.\\end{cases}$',
      otvet: '(-4;\\,1]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x-1}>0,\\\\x^2-8x+7\\le0.\\end{cases}$',
      otvet: '(1;\\,7]',
    },
    {
      uslovie: 'Решите систему $\\begin{cases}\\dfrac{1}{x-5}>0,\\\\x^2-13x+40\\le0.\\end{cases}$',
      otvet: '(5;\\,8]',
    },
  ],
};
