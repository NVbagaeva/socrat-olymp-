/**
 * Сюжеты «Тарифов»: рисунок ФИПИ (открытый банк, по «Задачнику ОГЭ 2026»
 * Е. А. Ширяевой) и пять своих. У своих — другие годы, тарифы, пакеты и
 * шкалы графика, чтобы тренажёр не был однообразным.
 *
 * Правила данных (их проверяет pnpm test:oge-tarify):
 *   — каждое значение лежит на линии сетки графика: минуты кратны
 *     половине шага шкалы, гигабайты — тоже;
 *   — SMS за год меньше месячного пакета — за SMS не доплачивают;
 *   — в каждом ряду не меньше четырёх значений, встречающихся один раз
 *     (по ним спрашивают номера месяцев), и среди соседних месяцев есть
 *     все четыре характеристики периода (задание «периоды»);
 *   — есть месяцы и с перерасходом, и без него.
 */

import type { Syuzhet } from '@/lib/oge/tarify/tipy';

/** Рисунок и тариф задачи ФИПИ — по ним собран разбор (razbor.ts). */
export const SYUZHET_FIPI: Syuzhet = {
  id: 'fipi',
  imya: 'Как у ФИПИ',
  god: 2019,
  tarif: {
    nazvanie: 'Стандартный',
    abonplata: 360,
    minuty: 300,
    gb: 3,
    sms: 140,
    tsenaMinuty: 3,
    tsenaPaketa: 80,
    paket: 0.5,
    tsenaSms: 2,
  },
  minuty: [300, 275, 325, 175, 350, 325, 325, 350, 200, 350, 150, 375],
  gb: [2.25, 1.5, 3.5, 2.5, 2, 2.5, 4, 3.75, 3, 2.75, 3.25, 1],
  smsZaGod: 125,
  shkalaMinut: { shag: 50 },
  shkalaGb: { shag: 0.5 },
  /* Новый тариф задачи 17: 400 минут, 4 ГБ, 150 SMS (плата — 420 руб.). */
  novyy: {
    minuty: 400,
    gb: 4,
    sms: 150,
    tsenaMinuty: 4,
    tsenaPaketa: 120,
    paket: 0.5,
    tsenaSms: 2,
  },
};

export const SYUZHETY: readonly Syuzhet[] = [
  SYUZHET_FIPI,
  {
    id: 'student',
    imya: 'Студент: мало звонков, много интернета',
    god: 2021,
    tarif: {
      nazvanie: 'Студенческий',
      abonplata: 290,
      minuty: 200,
      gb: 5,
      sms: 100,
      tsenaMinuty: 2,
      tsenaPaketa: 70,
      paket: 1,
      tsenaSms: 2,
    },
    minuty: [150, 175, 250, 200, 125, 100, 75, 125, 225, 275, 200, 300],
    gb: [4, 5.5, 6, 4.5, 3, 6.5, 7.5, 7, 5, 3.5, 4, 6],
    smsZaGod: 90,
    shkalaMinut: { shag: 50 },
    shkalaGb: { shag: 1 },
    novyy: {
      minuty: 300,
      gb: 8,
      sms: 100,
      tsenaMinuty: 3,
      tsenaPaketa: 100,
      paket: 1,
      tsenaSms: 2,
    },
  },
  {
    id: 'razgovornyy',
    imya: 'Много звонков: 500 минут в пакете',
    god: 2022,
    tarif: {
      nazvanie: 'Разговорный',
      abonplata: 420,
      minuty: 500,
      gb: 2,
      sms: 200,
      tsenaMinuty: 2,
      tsenaPaketa: 60,
      paket: 0.5,
      tsenaSms: 3,
    },
    minuty: [450, 600, 550, 350, 500, 650, 700, 400, 300, 550, 750, 500],
    gb: [1.5, 1.25, 2.25, 1.75, 2.5, 1, 1.75, 2, 3, 2.75, 1.5, 2.25],
    smsZaGod: 150,
    shkalaMinut: { shag: 100 },
    shkalaGb: { shag: 0.5 },
    novyy: {
      minuty: 700,
      gb: 3,
      sms: 200,
      tsenaMinuty: 2,
      tsenaPaketa: 80,
      paket: 0.5,
      tsenaSms: 2,
    },
  },
  {
    id: 'onlayn',
    imya: 'Интернет: 10 ГБ в пакете',
    god: 2023,
    tarif: {
      nazvanie: 'Онлайн',
      abonplata: 450,
      minuty: 160,
      gb: 10,
      sms: 50,
      tsenaMinuty: 3,
      tsenaPaketa: 120,
      paket: 1,
      tsenaSms: 2,
    },
    minuty: [120, 140, 200, 160, 100, 80, 180, 220, 140, 160, 120, 240],
    gb: [9, 12, 10, 8, 11, 14, 15, 13, 7, 10, 12, 9],
    smsZaGod: 40,
    shkalaMinut: { shag: 40 },
    shkalaGb: { shag: 2 },
    novyy: {
      minuty: 240,
      gb: 15,
      sms: 50,
      tsenaMinuty: 3,
      tsenaPaketa: 100,
      paket: 1,
      tsenaSms: 2,
    },
  },
  {
    id: 'semeynyy',
    imya: 'Семейный: 350 минут и 6 ГБ',
    god: 2024,
    tarif: {
      nazvanie: 'Семейный',
      abonplata: 500,
      minuty: 350,
      gb: 6,
      sms: 200,
      tsenaMinuty: 2,
      tsenaPaketa: 90,
      paket: 0.5,
      tsenaSms: 2,
    },
    minuty: [300, 375, 325, 250, 400, 350, 275, 225, 325, 175, 300, 350],
    gb: [5, 6.5, 7, 4.5, 6, 7.5, 5.5, 4, 6.5, 8, 5, 4.5],
    smsZaGod: 180,
    shkalaMinut: { shag: 50 },
    shkalaGb: { shag: 1 },
    novyy: {
      minuty: 450,
      gb: 8,
      sms: 200,
      tsenaMinuty: 3,
      tsenaPaketa: 100,
      paket: 0.5,
      tsenaSms: 2,
    },
  },
  {
    id: 'bazovyy',
    imya: 'Базовый: 250 минут и 2,5 ГБ',
    god: 2020,
    tarif: {
      nazvanie: 'Базовый',
      abonplata: 300,
      minuty: 250,
      gb: 2.5,
      sms: 100,
      tsenaMinuty: 4,
      tsenaPaketa: 70,
      paket: 0.5,
      tsenaSms: 3,
    },
    minuty: [225, 275, 200, 250, 325, 150, 175, 300, 250, 350, 200, 125],
    gb: [2, 1.75, 2.75, 3.25, 2.5, 1.5, 2.25, 3, 1.25, 3.5, 2.75, 1],
    smsZaGod: 80,
    shkalaMinut: { shag: 50 },
    shkalaGb: { shag: 0.5 },
    novyy: {
      minuty: 350,
      gb: 3.5,
      sms: 100,
      tsenaMinuty: 4,
      tsenaPaketa: 90,
      paket: 0.5,
      tsenaSms: 3,
    },
  },
];
