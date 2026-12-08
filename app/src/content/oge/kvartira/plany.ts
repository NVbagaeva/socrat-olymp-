/**
 * Планировки сюжета «Квартира» (ОГЭ, задания 1–5).
 *
 * Первая — квартира открытого банка ФИПИ (снята по клеткам с плана
 * задачника: гостиная 12×12, кухня 8×10, коридор 132 клетки…).
 * Остальные пять нарисованы для сайта: другая планировка, другое
 * описание, — чтобы ученик учился читать план, а не запоминал ответ.
 *
 * Как устроены данные — lib/oge/kvartira/tipy.ts. Проверка: каждая
 * клетка в одном помещении, двери на стенах, из коридора можно дойти
 * везде, факты описания сходятся с планом (pnpm test:oge-kvartira).
 */

import type { Nazvanie, Plan } from '@/lib/oge/kvartira/tipy';

const N = {
  koridor: { im: 'коридор', rod: 'коридора', pr: 'в коридоре' },
  sanuzel: { im: 'санузел', rod: 'санузла', pr: 'в санузле' },
  vannaya: { im: 'ванная', rod: 'ванной', pr: 'в ванной' },
  tualet: { im: 'туалет', rod: 'туалета', pr: 'в туалете' },
  kladovaya: { im: 'кладовая', rod: 'кладовой', pr: 'в кладовой' },
  spalnya: { im: 'спальня', rod: 'спальни', pr: 'в спальне' },
  gostinaya: { im: 'гостиная', rod: 'гостиной', pr: 'в гостиной' },
  kukhnya: { im: 'кухня', rod: 'кухни', pr: 'в кухне' },
  detskaya: { im: 'детская', rod: 'детской', pr: 'в детской' },
  kabinet: { im: 'кабинет', rod: 'кабинета', pr: 'в кабинете' },
} satisfies Record<string, Nazvanie>;

/** Лоджия, примыкающая к комнате: «к кухне», «к спальне». */
function lodzhiya(k: string): Nazvanie {
  return {
    im: `лоджия, примыкающая ${k}`,
    rod: `лоджии, примыкающей ${k}`,
    pr: `на лоджии, примыкающей ${k}`,
  };
}

const LODZHIYA = { im: 'лоджия', rod: 'лоджии', pr: 'на лоджии' } satisfies Nazvanie;

export const PLAN_FIPI: Plan = {
  id: 'fipi',
  imya: 'Как в банке ФИПИ',
  komnat: 2,
  kletka: 0.4,
  w: 33,
  h: 18,
  pomeshcheniya: [
    { id: 'lodzhiya-spalnya', tip: 'lodzhiya', nazvanie: lodzhiya('к спальне'), ploshchadi: [[22, 0, 11, 5]], vTablicu: false, nomerFipi: 1 },
    { id: 'lodzhiya-kukhnya', tip: 'lodzhiya', nazvanie: lodzhiya('к кухне'), ploshchadi: [[0, 0, 10, 4]], vTablicu: false, nomerFipi: 2 },
    { id: 'sanuzel', tip: 'sanuzel', nazvanie: N.sanuzel, ploshchadi: [[0, 12, 5, 6]], vTablicu: true, nomerFipi: 3 },
    { id: 'kladovaya', tip: 'kladovaya', nazvanie: N.kladovaya, ploshchadi: [[28, 13, 5, 5]], vTablicu: true, nomerFipi: 4 },
    { id: 'kukhnya', tip: 'kukhnya', nazvanie: N.kukhnya, ploshchadi: [[0, 4, 10, 8]], vTablicu: true, nomerFipi: 5 },
    { id: 'spalnya', tip: 'spalnya', nazvanie: N.spalnya, ploshchadi: [[22, 5, 11, 8]], vTablicu: true, nomerFipi: 6 },
    { id: 'gostinaya', tip: 'gostinaya', nazvanie: N.gostinaya, ploshchadi: [[10, 0, 12, 12]], vTablicu: true, nomerFipi: 7 },
    { id: 'koridor', tip: 'koridor', nazvanie: N.koridor, ploshchadi: [[5, 12, 17, 6], [22, 13, 6, 5]], vTablicu: true, nomerFipi: 8 },
  ],
  dveri: [
    { os: 'h', x: 6, y: 4, dl: 2, vnutr: 'lodzhiya-kukhnya' },
    { os: 'v', x: 10, y: 7, dl: 2, vnutr: 'kukhnya' },
    { os: 'h', x: 12, y: 12, dl: 2, vnutr: 'gostinaya' },
    { os: 'h', x: 24, y: 5, dl: 2, vnutr: 'lodzhiya-spalnya' },
    { os: 'h', x: 24, y: 13, dl: 2, vnutr: 'spalnya' },
    { os: 'v', x: 5, y: 14, dl: 2, vnutr: 'sanuzel' },
    { os: 'v', x: 28, y: 15, dl: 2, vnutr: 'kladovaya' },
  ],
  vkhod: { os: 'h', x: 17, y: 18, dl: 2, vnutr: 'koridor' },
  okna: [
    { os: 'h', x: 13, y: 0, dl: 6 },
    { os: 'h', x: 2, y: 4, dl: 3 },
    { os: 'h', x: 28, y: 5, dl: 3 },
    /* Остекление лоджий. */
    { os: 'h', x: 0, y: 0, dl: 10 },
    { os: 'v', x: 0, y: 0, dl: 4 },
    { os: 'h', x: 22, y: 0, dl: 11 },
    { os: 'v', x: 33, y: 0, dl: 5 },
  ],
  opisanie:
    'Вход в квартиру находится в коридоре. Слева от входа в квартиру находится санузел, а в противоположном конце коридора — дверь в кладовую. Рядом с кладовой находится спальня, из которой можно пройти на одну из застеклённых лоджий. Самое большое по площади помещение — гостиная, откуда можно попасть в коридор и на кухню. Из кухни также можно попасть на застеклённую лоджию.',
};

const PLAN_RAZDELNYY: Plan = {
  id: 'razdelnyy',
  imya: 'Ванная и туалет отдельно',
  komnat: 2,
  kletka: 0.4,
  w: 34,
  h: 18,
  pomeshcheniya: [
    { id: 'lodzhiya-spalnya', tip: 'lodzhiya', nazvanie: lodzhiya('к спальне'), ploshchadi: [[0, 0, 10, 4]], vTablicu: false },
    { id: 'spalnya', tip: 'spalnya', nazvanie: N.spalnya, ploshchadi: [[0, 4, 10, 10]], vTablicu: true },
    { id: 'kladovaya', tip: 'kladovaya', nazvanie: N.kladovaya, ploshchadi: [[0, 14, 5, 4]], vTablicu: true },
    { id: 'gostinaya', tip: 'gostinaya', nazvanie: N.gostinaya, ploshchadi: [[10, 0, 14, 12]], vTablicu: true },
    { id: 'lodzhiya-kukhnya', tip: 'lodzhiya', nazvanie: lodzhiya('к кухне'), ploshchadi: [[24, 0, 10, 3]], vTablicu: false },
    { id: 'kukhnya', tip: 'kukhnya', nazvanie: N.kukhnya, ploshchadi: [[24, 3, 10, 9]], vTablicu: true },
    { id: 'vannaya', tip: 'vannaya', nazvanie: N.vannaya, ploshchadi: [[28, 12, 6, 6]], vTablicu: true },
    { id: 'tualet', tip: 'tualet', nazvanie: N.tualet, ploshchadi: [[24, 14, 4, 4]], vTablicu: true },
    { id: 'koridor', tip: 'koridor', nazvanie: N.koridor, ploshchadi: [[5, 14, 5, 4], [10, 12, 14, 6], [24, 12, 4, 2]], vTablicu: true },
  ],
  dveri: [
    { os: 'h', x: 1, y: 4, dl: 2, vnutr: 'lodzhiya-spalnya' },
    { os: 'h', x: 6, y: 14, dl: 2, vnutr: 'spalnya' },
    { os: 'v', x: 5, y: 15, dl: 2, vnutr: 'kladovaya' },
    { os: 'h', x: 12, y: 12, dl: 2, vnutr: 'gostinaya' },
    { os: 'h', x: 25, y: 12, dl: 2, vnutr: 'kukhnya' },
    { os: 'h', x: 25, y: 3, dl: 2, vnutr: 'lodzhiya-kukhnya' },
    { os: 'v', x: 28, y: 12, dl: 2, vnutr: 'vannaya' },
    { os: 'h', x: 25, y: 14, dl: 2, vnutr: 'tualet' },
  ],
  vkhod: { os: 'h', x: 16, y: 18, dl: 2, vnutr: 'koridor' },
  okna: [
    { os: 'h', x: 16, y: 0, dl: 5 },
    { os: 'h', x: 5, y: 4, dl: 3 },
    { os: 'h', x: 29, y: 3, dl: 4 },
    { os: 'h', x: 0, y: 0, dl: 10 },
    { os: 'v', x: 0, y: 0, dl: 4 },
    { os: 'h', x: 24, y: 0, dl: 10 },
    { os: 'v', x: 34, y: 0, dl: 3 },
  ],
  opisanie:
    'Вход в квартиру находится в коридоре. Справа от входа находятся ванная комната и туалет; туалет — самое маленькое помещение в квартире. В левом конце коридора — дверь в кладовую. Рядом с кладовой находится спальня, из которой можно выйти на одну из застеклённых лоджий. Самое большое по площади помещение — гостиная, в неё можно попасть только из коридора. Дверь в кухню находится напротив двери в туалет; из кухни тоже можно выйти на застеклённую лоджию.',
};

const PLAN_TRYOKHKOMNATNAYA: Plan = {
  id: 'tryokhkomnatnaya',
  imya: 'Трёхкомнатная с детской',
  komnat: 3,
  kletka: 0.4,
  w: 38,
  h: 16,
  pomeshcheniya: [
    { id: 'gostinaya', tip: 'gostinaya', nazvanie: N.gostinaya, ploshchadi: [[0, 0, 13, 12]], vTablicu: true },
    { id: 'kukhnya', tip: 'kukhnya', nazvanie: N.kukhnya, ploshchadi: [[13, 0, 9, 8]], vTablicu: true },
    { id: 'sanuzel', tip: 'sanuzel', nazvanie: N.sanuzel, ploshchadi: [[13, 8, 9, 4]], vTablicu: true },
    { id: 'detskaya', tip: 'detskaya', nazvanie: N.detskaya, ploshchadi: [[22, 0, 8, 10]], vTablicu: true },
    { id: 'spalnya', tip: 'spalnya', nazvanie: N.spalnya, ploshchadi: [[30, 0, 8, 12]], vTablicu: true },
    { id: 'kladovaya', tip: 'kladovaya', nazvanie: N.kladovaya, ploshchadi: [[33, 12, 5, 4]], vTablicu: true },
    { id: 'koridor', tip: 'koridor', nazvanie: N.koridor, ploshchadi: [[0, 12, 33, 4], [22, 10, 8, 2]], vTablicu: true },
  ],
  dveri: [
    { os: 'h', x: 5, y: 12, dl: 2, vnutr: 'gostinaya' },
    { os: 'v', x: 13, y: 3, dl: 2, vnutr: 'kukhnya' },
    { os: 'h', x: 16, y: 12, dl: 2, vnutr: 'sanuzel' },
    { os: 'h', x: 24, y: 10, dl: 2, vnutr: 'detskaya' },
    { os: 'h', x: 30, y: 12, dl: 2, vnutr: 'spalnya' },
    { os: 'v', x: 33, y: 13, dl: 2, vnutr: 'kladovaya' },
  ],
  vkhod: { os: 'h', x: 18, y: 16, dl: 2, vnutr: 'koridor' },
  okna: [
    { os: 'h', x: 3, y: 0, dl: 6 },
    { os: 'h', x: 15, y: 0, dl: 4 },
    { os: 'h', x: 24, y: 0, dl: 4 },
    { os: 'h', x: 32, y: 0, dl: 3 },
  ],
  opisanie:
    'Вход в квартиру находится в коридоре. Прямо напротив входа — дверь в санузел. В левом конце коридора — дверь в гостиную, самое большое по площади помещение; из гостиной можно пройти на кухню. В правом конце коридора — кладовая, рядом с ней — спальня. Между санузлом и спальней находится детская.',
};

const PLAN_DLINNYY: Plan = {
  id: 'dlinnyy-koridor',
  imya: 'Длинный коридор',
  komnat: 3,
  kletka: 0.4,
  w: 28,
  h: 22,
  pomeshcheniya: [
    { id: 'lodzhiya', tip: 'lodzhiya', nazvanie: LODZHIYA, ploshchadi: [[0, 0, 12, 3]], vTablicu: false },
    { id: 'gostinaya', tip: 'gostinaya', nazvanie: N.gostinaya, ploshchadi: [[0, 3, 12, 11]], vTablicu: true },
    { id: 'kukhnya', tip: 'kukhnya', nazvanie: N.kukhnya, ploshchadi: [[0, 14, 12, 8]], vTablicu: true },
    { id: 'kladovaya', tip: 'kladovaya', nazvanie: N.kladovaya, ploshchadi: [[12, 0, 5, 4]], vTablicu: true },
    { id: 'koridor', tip: 'koridor', nazvanie: N.koridor, ploshchadi: [[12, 4, 5, 18]], vTablicu: true },
    { id: 'spalnya', tip: 'spalnya', nazvanie: N.spalnya, ploshchadi: [[17, 0, 11, 10]], vTablicu: true },
    { id: 'sanuzel', tip: 'sanuzel', nazvanie: N.sanuzel, ploshchadi: [[17, 10, 11, 4]], vTablicu: true },
    { id: 'detskaya', tip: 'detskaya', nazvanie: N.detskaya, ploshchadi: [[17, 14, 11, 8]], vTablicu: true },
  ],
  dveri: [
    { os: 'h', x: 13, y: 4, dl: 2, vnutr: 'kladovaya' },
    { os: 'v', x: 12, y: 8, dl: 2, vnutr: 'gostinaya' },
    { os: 'v', x: 12, y: 17, dl: 2, vnutr: 'kukhnya' },
    { os: 'v', x: 17, y: 6, dl: 2, vnutr: 'spalnya' },
    { os: 'v', x: 17, y: 11, dl: 2, vnutr: 'sanuzel' },
    { os: 'v', x: 17, y: 17, dl: 2, vnutr: 'detskaya' },
    { os: 'h', x: 2, y: 3, dl: 2, vnutr: 'lodzhiya' },
  ],
  vkhod: { os: 'h', x: 13, y: 22, dl: 2, vnutr: 'koridor' },
  okna: [
    { os: 'h', x: 0, y: 0, dl: 12 },
    { os: 'v', x: 0, y: 0, dl: 3 },
    { os: 'h', x: 6, y: 3, dl: 4 },
    { os: 'v', x: 0, y: 16, dl: 4 },
    { os: 'h', x: 20, y: 0, dl: 5 },
    { os: 'v', x: 28, y: 16, dl: 4 },
  ],
  opisanie:
    'Вход в квартиру находится в коридоре, который тянется от входа вглубь квартиры. В конце коридора — дверь в кладовую. Первая дверь слева от входа ведёт на кухню, вторая — в гостиную, самое большое по площади помещение; из гостиной можно выйти на застеклённую лоджию. Справа от входа — детская, за ней — санузел, а дальше — спальня.',
};

const PLAN_UGLOVAYA: Plan = {
  id: 'uglovaya',
  imya: 'Угловая с лоджией',
  komnat: 2,
  kletka: 0.4,
  w: 32,
  h: 18,
  pomeshcheniya: [
    { id: 'gostinaya', tip: 'gostinaya', nazvanie: N.gostinaya, ploshchadi: [[0, 0, 12, 13]], vTablicu: true },
    { id: 'kukhnya', tip: 'kukhnya', nazvanie: N.kukhnya, ploshchadi: [[12, 0, 10, 8]], vTablicu: true },
    { id: 'sanuzel', tip: 'sanuzel', nazvanie: N.sanuzel, ploshchadi: [[12, 8, 6, 5]], vTablicu: true },
    { id: 'kladovaya', tip: 'kladovaya', nazvanie: N.kladovaya, ploshchadi: [[18, 8, 4, 5]], vTablicu: true },
    { id: 'lodzhiya', tip: 'lodzhiya', nazvanie: LODZHIYA, ploshchadi: [[22, 3, 10, 3]], vTablicu: false },
    { id: 'spalnya', tip: 'spalnya', nazvanie: N.spalnya, ploshchadi: [[22, 6, 10, 9]], vTablicu: true },
    { id: 'koridor', tip: 'koridor', nazvanie: N.koridor, ploshchadi: [[0, 13, 22, 5], [22, 15, 10, 3]], vTablicu: true },
  ],
  dveri: [
    { os: 'h', x: 8, y: 13, dl: 2, vnutr: 'gostinaya' },
    { os: 'v', x: 12, y: 3, dl: 2, vnutr: 'kukhnya' },
    { os: 'h', x: 14, y: 13, dl: 2, vnutr: 'sanuzel' },
    { os: 'h', x: 19, y: 13, dl: 2, vnutr: 'kladovaya' },
    { os: 'h', x: 25, y: 15, dl: 2, vnutr: 'spalnya' },
    { os: 'h', x: 29, y: 6, dl: 2, vnutr: 'lodzhiya' },
  ],
  vkhod: { os: 'h', x: 3, y: 18, dl: 2, vnutr: 'koridor' },
  okna: [
    { os: 'h', x: 3, y: 0, dl: 6 },
    { os: 'h', x: 15, y: 0, dl: 4 },
    { os: 'v', x: 32, y: 9, dl: 4 },
    { os: 'h', x: 24, y: 6, dl: 3 },
    { os: 'h', x: 22, y: 3, dl: 10 },
    { os: 'v', x: 32, y: 3, dl: 3 },
  ],
  opisanie:
    'Вход в квартиру находится в левом конце коридора. Первая дверь по коридору ведёт в гостиную — самое большое по площади помещение; из гостиной можно пройти на кухню. Следующие двери — в санузел и в кладовую; кладовая меньше санузла. В правом конце коридора — спальня, из которой можно выйти на застеклённую лоджию.',
};

const PLAN_KABINET: Plan = {
  id: 'kabinet',
  imya: 'Трёхкомнатная с кабинетом',
  komnat: 3,
  kletka: 0.4,
  w: 36,
  h: 17,
  pomeshcheniya: [
    { id: 'lodzhiya-gostinaya', tip: 'lodzhiya', nazvanie: lodzhiya('к гостиной'), ploshchadi: [[0, 0, 14, 3]], vTablicu: false },
    { id: 'gostinaya', tip: 'gostinaya', nazvanie: N.gostinaya, ploshchadi: [[0, 3, 14, 10]], vTablicu: true },
    { id: 'kabinet', tip: 'kabinet', nazvanie: N.kabinet, ploshchadi: [[14, 0, 8, 9]], vTablicu: true },
    { id: 'kukhnya', tip: 'kukhnya', nazvanie: N.kukhnya, ploshchadi: [[22, 0, 9, 9]], vTablicu: true },
    { id: 'lodzhiya-kukhnya', tip: 'lodzhiya', nazvanie: lodzhiya('к кухне'), ploshchadi: [[31, 0, 5, 9]], vTablicu: false },
    { id: 'spalnya', tip: 'spalnya', nazvanie: N.spalnya, ploshchadi: [[26, 9, 10, 8]], vTablicu: true },
    { id: 'sanuzel', tip: 'sanuzel', nazvanie: N.sanuzel, ploshchadi: [[0, 13, 6, 4]], vTablicu: true },
    { id: 'kladovaya', tip: 'kladovaya', nazvanie: N.kladovaya, ploshchadi: [[10, 13, 4, 4]], vTablicu: true },
    { id: 'koridor', tip: 'koridor', nazvanie: N.koridor, ploshchadi: [[6, 13, 4, 4], [14, 9, 12, 8]], vTablicu: true },
  ],
  dveri: [
    { os: 'h', x: 2, y: 3, dl: 2, vnutr: 'lodzhiya-gostinaya' },
    { os: 'v', x: 14, y: 10, dl: 2, vnutr: 'gostinaya' },
    { os: 'h', x: 16, y: 9, dl: 2, vnutr: 'kabinet' },
    { os: 'h', x: 23, y: 9, dl: 2, vnutr: 'kukhnya' },
    { os: 'v', x: 31, y: 5, dl: 2, vnutr: 'lodzhiya-kukhnya' },
    { os: 'v', x: 26, y: 13, dl: 2, vnutr: 'spalnya' },
    { os: 'v', x: 6, y: 14, dl: 2, vnutr: 'sanuzel' },
    { os: 'v', x: 10, y: 14, dl: 2, vnutr: 'kladovaya' },
  ],
  vkhod: { os: 'h', x: 18, y: 17, dl: 2, vnutr: 'koridor' },
  okna: [
    { os: 'h', x: 0, y: 0, dl: 14 },
    { os: 'v', x: 0, y: 0, dl: 3 },
    { os: 'h', x: 7, y: 3, dl: 5 },
    { os: 'h', x: 16, y: 0, dl: 4 },
    { os: 'v', x: 31, y: 1, dl: 3 },
    { os: 'h', x: 31, y: 0, dl: 5 },
    { os: 'v', x: 36, y: 0, dl: 9 },
    { os: 'v', x: 36, y: 11, dl: 3 },
  ],
  opisanie:
    'Вход в квартиру находится в коридоре. Слева от входа находятся кладовая и санузел, причём санузел — в самом конце коридора. Справа от входа — дверь в спальню. Самое большое по площади помещение — гостиная, из неё можно выйти на застеклённую лоджию. Кабинет находится между гостиной и кухней. Из кухни можно выйти на вторую застеклённую лоджию.',
};

/** Все планировки: первая — ФИПИ (на ней разбор). */
export const PLANY: readonly Plan[] = [
  PLAN_FIPI,
  PLAN_RAZDELNYY,
  PLAN_TRYOKHKOMNATNAYA,
  PLAN_DLINNYY,
  PLAN_UGLOVAYA,
  PLAN_KABINET,
];
