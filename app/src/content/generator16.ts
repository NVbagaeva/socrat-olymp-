/**
 * Тексты генератора и печатного листа задания №16 «Неравенства».
 * Устройство — lib/zadanie16/generator16.ts и lib/zadanie16/sheet16.ts.
 * Задачи — из глав теории (content/teoriya16.ts): тренировочные работы
 * (ответ) и опорные задачи (полное решение).
 */

import type { GenPreset } from '@/lib/generator/obshchiy/types';
import { SHEET_13 } from './generator13';
import { nomerRazdela } from './struktura';

const NO = nomerRazdela('neravenstvo');

export const GENERATOR16_TEXTS = {
  section: `№${NO} · Неравенства`,
  sheet: {
    chip: `Задание ${NO}`,
    title: 'Неравенства',
    course: 'Профильная математика',
    teacher: 'Багаева Н.В.',
  },
  podzagolovok: 'Решите неравенство',
} as const;

/** Откуда задачи: тренировочные работы глав, опорные задачи или вперемешку. */
export const GENERATOR16_SOURCES = [
  {
    id: 'mix' as const,
    title: 'Вперемешку',
    short: 'вперемешку',
    note: 'Задания тренировочных работ и опорные задачи глав.',
  },
  {
    id: 'bank' as const,
    title: 'Тренировочные работы',
    short: 'из работ',
    note: 'Задания тренировочных работ глав и их варианты с другими числами: у учителя — разбор решения или ответ.',
  },
  {
    id: 'new' as const,
    title: 'Опорные',
    short: 'опорные',
    note: 'Опорные задачи глав: у учителя — полное решение с прямыми.',
  },
];

/** Темы генератора — группы глав; подтипы — главы теории (id главы). */
export const GRUPPY_16 = [
  {
    id: 'RA',
    title: 'Рациональные неравенства',
    glavy: ['osnovy', 'lineynye', 'kvadratichnye', 'intervaly', 'drobnye', 'sistemy'],
  },
  { id: 'IM', title: 'Иррациональные и с модулем', glavy: ['irracionalnye'] },
  { id: 'ZM', title: 'Метод замены множителя', glavy: ['zamena-mnozhitelya'] },
  { id: 'PK', title: 'Показательные', glavy: ['pokazatelnye'] },
  { id: 'LG', title: 'Логарифмические', glavy: ['logarifmicheskie'] },
  { id: 'KB', title: 'Комбинированные', glavy: ['kombinirovannye'] },
] as const;

export const GENERATOR16_PRESETS: GenPreset[] = [
  {
    id: 'dz',
    title: 'Домашка',
    sub: '6 задач · все темы',
    variants: 1,
    levels: [],
    sostav: { RA: 2, IM: 1, PK: 1, LG: 1, KB: 1 },
    kind: 'dz',
  },
  {
    id: 'sr',
    title: 'Самостоятельная',
    sub: '4 задачи · 2 варианта',
    variants: 2,
    levels: [],
    sostav: { PK: 2, LG: 2 },
    kind: 'sr',
  },
  {
    id: 'kr',
    title: 'Контрольная',
    sub: '5 задач · 2 варианта',
    variants: 2,
    levels: [],
    sostav: { RA: 1, IM: 1, PK: 1, LG: 1, KB: 1 },
    kind: 'kr',
  },
  {
    id: 'one',
    title: 'Один тип',
    sub: 'отработать · 6 задач',
    variants: 1,
    levels: [],
    sostav: { LG: 6 },
    pickTopic: 6,
  },
];

export const SHEET_16 = {
  head: SHEET_13.head,
  chip: `Задание ${NO}`,
  text: 'Неравенства',
  runner: `Задание ${NO} · Неравенства`,
  uchitel: 'Багаева Н.В.',
  resheniya: 'файл для учителя',
  svodka: 'Сводка ответов',
  ramka: 'Запомни',
  obrazec: 'Образец решения',
  otvetRaboty: 'Задание тренировочной работы: решение — по схеме главы.',
  foot: SHEET_13.foot,
  pechat: 'Распечатать',
  pechatLead: 'Лист собран — откройте печать или сохраните PDF.',
} as const;
