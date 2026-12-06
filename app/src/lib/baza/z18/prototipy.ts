/**
 * База, задание «Числа и неравенства»: прототипы тренажёра.
 *
 * Четыре группы, как в открытом банке: точки на координатной прямой,
 * числа и отрезки (часть I — lib/baza/z18/chisla.ts), неравенства с
 * дробями и трёхчленами, показательные, логарифмические и области
 * определения (часть II — lib/baza/z18/neravenstva.ts). Ответ —
 * четыре цифры соответствия.
 */

import type { GruppaBazy, Prototip } from '../types';
import { prototipChisel } from './chisla';
import { prototipNeravenstv } from './neravenstva';

export const GRUPPY_18: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Точки на прямой', znak: 'A\\,B\\,C\\,D', ton: 'blue' },
  { id: 'B', nazvanie: 'Числа и отрезки', znak: '[a;\\,b]', ton: 'green' },
  { id: 'C', nazvanie: 'Дроби и трёхчлены', znak: '\\tfrac{x-a}{x-b}', ton: 'orange' },
  { id: 'D', nazvanie: 'Степени, логарифмы, корни', znak: '\\log_2 x', ton: 'navy' },
];

export const PROTOTIPY_18: Prototip[] = [
  prototipChisel({
    id: 'P01',
    gruppa: 'A',
    title: 'Число $m$ на прямой: выражения с $m$',
    zadach: 30,
    vid: { rezhim: 'risunok-m', s: 'tochki' },
  }),
  prototipChisel({
    id: 'P02',
    gruppa: 'A',
    title: 'Числа $m$ и $n$ на прямой',
    zadach: 30,
    vid: { rezhim: 'risunok-mn', s: 'tochki' },
  }),
  prototipChisel({
    id: 'P03',
    gruppa: 'A',
    title: 'Число $m$ задано точно: корень, логарифм, дробь',
    zadach: 30,
    vid: { rezhim: 'tochno-m', s: 'tochki' },
  }),
  prototipChisel({
    id: 'P04',
    gruppa: 'A',
    title: 'Корни, логарифмы и дроби на прямой',
    zadach: 30,
    vid: { rezhim: 'gotovye', s: 'tochki' },
  }),
  prototipChisel({
    id: 'P05',
    gruppa: 'B',
    title: 'Число $m$ на прямой: какому отрезку принадлежит',
    zadach: 30,
    vid: { rezhim: 'risunok-m', s: 'otrezki' },
  }),
  prototipChisel({
    id: 'P06',
    gruppa: 'B',
    title: 'Числа $m$ и $n$ на прямой: отрезки',
    zadach: 30,
    vid: { rezhim: 'risunok-mn', s: 'otrezki' },
  }),
  prototipChisel({
    id: 'P07',
    gruppa: 'B',
    title: 'Число $m$ задано точно: отрезки',
    zadach: 30,
    vid: { rezhim: 'tochno-m', s: 'otrezki' },
  }),
  prototipChisel({
    id: 'P08',
    gruppa: 'B',
    title: 'Корни, логарифмы и дроби: отрезки',
    zadach: 30,
    vid: { rezhim: 'gotovye', s: 'otrezki' },
  }),
  prototipNeravenstv({
    id: 'P09',
    gruppa: 'C',
    title: 'Произведения и дроби с двумя множителями',
    zadach: 30,
    semya: 'drobi',
  }),
  prototipNeravenstv({
    id: 'P10',
    gruppa: 'C',
    title: 'Нестрогие неравенства с нулём',
    zadach: 30,
    semya: 'nul',
  }),
  prototipNeravenstv({
    id: 'P11',
    gruppa: 'C',
    title: 'Квадратные неравенства',
    zadach: 30,
    semya: 'kvadrat',
  }),
  prototipNeravenstv({
    id: 'P12',
    gruppa: 'D',
    title: 'Показательные неравенства',
    zadach: 30,
    semya: 'pokaz',
  }),
  prototipNeravenstv({
    id: 'P13',
    gruppa: 'D',
    title: 'Логарифмические неравенства',
    zadach: 30,
    semya: 'log',
  }),
  prototipNeravenstv({
    id: 'P14',
    gruppa: 'D',
    title: 'Разные неравенства в одной задаче',
    zadach: 30,
    semya: 'smesh',
  }),
  prototipNeravenstv({
    id: 'P15',
    gruppa: 'D',
    title: 'Области определения функций с корнем',
    zadach: 30,
    semya: 'oblasti',
  }),
];
