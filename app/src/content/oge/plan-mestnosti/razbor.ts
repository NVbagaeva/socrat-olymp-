/**
 * Разбор сюжета «План местности»: обе задачи ФИПИ из задачника
 * (примеры прототипов) — все их вопросы, собранные генератором вопросов
 * с текстом задачника. otvetZadachnika — ответ, решённый вручную по
 * условию задачника (в самом файле примеров ответов нет): pnpm
 * test:oge-plan-mestnosti сверяет его с генератором.
 */

import {
  magazinyKarty,
  nomeraFipi,
  voprosBenzin,
  voprosMagazin,
  voprosMinVremya,
  voprosPryamaya,
  voprosPutKm,
  voprosShosse,
  voprosTablica,
  voprosVremya,
  type Nomera,
  type Skorosti,
  type Vopros,
} from '@/lib/oge/plan-mestnosti/zadachi';
import type { TablicaMagazinov } from '@/lib/oge/plan-mestnosti/magaziny';
import type { Karta } from '@/lib/oge/plan-mestnosti/tipy';
import { KARTA_FIPI_1, KARTA_FIPI_2 } from './karty';

export interface PunktRazbora {
  /** Номер в задачнике: «1.4». */
  nomer: string;
  vopros: Vopros;
  otvetZadachnika: string;
}

export interface ZadachaRazbora {
  karta: Karta;
  nomera: Nomera;
  skorosti: Skorosti;
  /** Заголовок задачи на странице. */
  nazvanie: string;
  punkty: readonly PunktRazbora[];
}

/* ── Задача 1: Старая — Мишино ─────────────────────────────────── */

const K1 = KARTA_FIPI_1;
const N1 = nomeraFipi(K1);
const V1: Skorosti = [40, 25];

const ZADACHA_1: ZadachaRazbora = {
  karta: K1,
  nomera: N1,
  skorosti: V1,
  nazvanie: 'Задача 1. Катя с дедушкой: Старая — Мишино',
  punkty: [
    {
      nomer: '1.1',
      vopros: voprosTablica(
        K1,
        N1,
        ['novaya', 'arbuzovo', 'blagoe', 'ivushka'],
        'Пользуясь описанием, определите, какими цифрами на плане обозначены деревни. Заполните таблицу, в бланк ответов перенесите последовательность четырёх цифр без пробелов, запятых и других дополнительных символов.',
      ),
      otvetZadachnika: '5263',
    },
    {
      nomer: '1.2',
      vopros: voprosShosse(
        K1,
        N1,
        'ivushka',
        'mishino',
        'Найдите расстояние от деревни Ивушка до деревни Мишино по шоссе. Ответ дайте в километрах.',
      ),
      otvetZadachnika: '24',
    },
    {
      nomer: '1.3',
      vopros: voprosShosse(
        K1,
        N1,
        'staraya',
        'rechnoe',
        'Найдите расстояние от деревни Старая до села Речное по шоссе. Ответ дайте в километрах.',
      ),
      otvetZadachnika: '30',
    },
    {
      nomer: '1.4',
      vopros: voprosPryamaya(
        K1,
        N1,
        'arbuzovo',
        'blagoe',
        'Найдите расстояние от деревни Арбузово до села Благое по прямой. Ответ дайте в километрах.',
      ),
      otvetZadachnika: '26',
    },
    {
      nomer: '1.5',
      vopros: voprosVremya(
        K1,
        N1,
        V1,
        {
          tochki: ['staraya', 'blagoe', 'novaya', 'ivushka', 'mishino'],
          kak: 'через деревню Новую и деревню Ивушка мимо конюшни',
        },
        'Сколько минут затратят на дорогу Катя с дедушкой из деревни Старая в деревню Мишино, если поедут через деревню Новую и деревню Ивушка мимо конюшни?',
      ),
      otvetZadachnika: '111',
    },
    {
      nomer: '1.6',
      vopros: voprosMinVremya(
        K1,
        N1,
        V1,
        'За какое наименьшее количество минут Катя с дедушкой могут добраться из деревни Старая до деревни Мишино?',
      ),
      otvetZadachnika: '105',
    },
    {
      nomer: '1.7',
      vopros: voprosBenzin(
        K1,
        N1,
        {
          tochki: ['staraya', 'blagoe', 'novaya', 'rechnoe', 'arbuzovo', 'ivushka', 'mishino'],
          kak: 'через Речное',
        },
        { tochki: ['staraya', 'ivushka', 'mishino'], kak: 'через Ивушку мимо пруда' },
        { vid: 'prosyolok', rashod: 9.2 },
        'На просёлочных дорогах машина дедушки расходует 9,2 литра бензина на 100 км. Известно, что на путь из деревни Старая до деревни Мишино через Речное и путь через Ивушку мимо пруда ей необходим один и тот же объём бензина. Сколько литров бензина на 100 км машина дедушки расходует на шоссе?',
      ),
      otvetZadachnika: '6,8',
    },
    {
      nomer: '1.8',
      vopros: voprosBenzin(
        K1,
        N1,
        { tochki: ['blagoe', 'novaya', 'rechnoe', 'arbuzovo'], kak: 'через село Речное' },
        { tochki: ['blagoe', 'arbuzovo'], kak: 'напрямик' },
        { vid: 'shosse', rashod: 6.5 },
        'На шоссе машина дедушки расходует 6,5 литра бензина на 100 км. Известно, что на путь из села Благое до деревни Арбузово через село Речное и путь напрямик ей необходим один и тот же объём бензина. Сколько литров бензина на 100 км машина дедушки расходует на просёлочных дорогах?',
      ),
      otvetZadachnika: '8,5',
    },
  ],
};

/* ── Задача 2: Надеждино — Ромашково ──────────────────────────── */

const K2 = KARTA_FIPI_2;
const N2 = nomeraFipi(K2);
const V2: Skorosti = [20, 15];

/** Таблица цен задачника (2.7). */
export const MAGAZINY_FIPI: TablicaMagazinov = {
  magaziny: magazinyKarty(K2),
  ceny: [
    { produkt: 'moloko', ceny: [35, 39, 35, 42] },
    { produkt: 'hleb', ceny: [18, 15, 19, 23] },
    { produkt: 'syr', ceny: [280, 210, 230, 200] },
    { produkt: 'govyadina', ceny: [430, 410, 445, 390] },
    { produkt: 'kartofel', ceny: [31, 25, 37, 28] },
  ],
  nabor: [
    { produkt: 'moloko', n: 2 },
    { produkt: 'govyadina', n: 2 },
    { produkt: 'kartofel', n: 3 },
  ],
};

const ZADACHA_2: ZadachaRazbora = {
  karta: K2,
  nomera: N2,
  skorosti: V2,
  nazvanie: 'Задача 2. Митя с дедушкой: Надеждино — Ромашково',
  punkty: [
    {
      nomer: '2.1',
      vopros: voprosTablica(K2, N2, ['gorka', 'romashkovo', 'nadezhdino']),
      otvetZadachnika: '312',
    },
    {
      nomer: '2.2',
      vopros: voprosPutKm(
        K2,
        N2,
        'nadezhdino',
        'gorka',
        'romashkovo',
        'Сколько километров проедут Митя с дедушкой от деревни Надеждино до села Ромашково, если они поедут по шоссе через деревню Горка?',
      ),
      otvetZadachnika: '42',
    },
    {
      nomer: '2.3',
      vopros: voprosPryamaya(
        K2,
        N2,
        'nadezhdino',
        'kudryavcevo',
        'Найдите расстояние от деревни Надеждино до деревни Кудрявцево по прямой. Ответ дайте в километрах.',
      ),
      otvetZadachnika: '26',
    },
    {
      nomer: '2.4',
      vopros: voprosVremya(
        K2,
        N2,
        V2,
        { tochki: ['nadezhdino', 'gorka', 'kudryavcevo'], kak: 'через деревню Горка' },
        'Сколько минут затратят на дорогу из деревни Надеждино в деревню Кудрявцево Митя с дедушкой, если поедут через деревню Горка?',
      ),
      otvetZadachnika: '102',
    },
    {
      nomer: '2.5',
      vopros: voprosVremya(
        K2,
        N2,
        V2,
        { tochki: ['nadezhdino', 'romashkovo'], kak: 'по прямой лесной дорожке' },
        'Сколько минут затратят на дорогу из деревни Надеждино в село Ромашково Митя с дедушкой, если они поедут по прямой лесной дорожке?',
      ),
      otvetZadachnika: '120',
    },
    {
      nomer: '2.6',
      vopros: voprosVremya(
        K2,
        N2,
        V2,
        {
          tochki: ['nadezhdino', 'kudryavcevo', 'romashkovo'],
          kak: 'сначала в деревню Кудрявцево по прямой тропинке',
        },
        'Сколько минут затратят на дорогу из деревни Надеждино в село Ромашково Митя с дедушкой, если они поедут сначала в деревню Кудрявцево по прямой тропинке, которая проходит мимо пруда, а потом свернут на шоссе?',
      ),
      otvetZadachnika: '128',
    },
    {
      nomer: '2.7',
      vopros: voprosMagazin(K2, MAGAZINY_FIPI),
      otvetZadachnika: '948',
    },
  ],
};

export const RAZBOR: readonly ZadachaRazbora[] = [ZADACHA_1, ZADACHA_2];
