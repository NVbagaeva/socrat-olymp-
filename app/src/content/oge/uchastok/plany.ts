/**
 * Планы сюжета «Участок» (ОГЭ, задания 1–5).
 *
 * Первые два — планы открытого банка ФИПИ из «Задачника ОГЭ 2026»
 * Е. А. Ширяевой (сняты по клеткам: п. Синицыно — примеры решений,
 * задание 1; с. Ласточкино — задание 2). Остальные пять нарисованы
 * для сайта: другие ворота, другие строения и дорожки, своё описание —
 * чтобы ученик учился читать план, а не запоминал ответ.
 *
 * Как устроены данные — lib/oge/uchastok/tipy.ts. Проверка: объекты не
 * накладываются и не выходят за участок, теплица внутри огорода,
 * плитка связна и ведёт от ворот, контуры домов — одним куском
 * (pnpm test:oge-uchastok).
 */

import type { Nazvanie, Plan } from '@/lib/oge/uchastok/tipy';

const N = {
  dom: { im: 'жилой дом', rod: 'жилого дома' },
  garazh: { im: 'гараж', rod: 'гаража' },
  saray: { im: 'сарай', rod: 'сарая' },
  banya: { im: 'баня', rod: 'бани' },
  teplica: { im: 'теплица', rod: 'теплицы' },
  ogorod: { im: 'огород', rod: 'огорода' },
  yabloni: { im: 'яблони', rod: 'яблонь' },
  eli: { im: 'ели', rod: 'елей' },
  cvetnik: { im: 'цветник', rod: 'цветника' },
  besedka: { im: 'беседка', rod: 'беседки' },
  mangal: { im: 'мангал', rod: 'мангала' },
} satisfies Record<string, Nazvanie>;

const KONEC_UCHASTOK = 'К участку подведено электричество. Имеется магистральное газоснабжение.';
const KONEC_DOM = 'К домохозяйству подведено электричество. Имеется магистральное газоснабжение.';
const VOROTA =
  'Участок имеет прямоугольную форму. Выезд и въезд осуществляются через единственные ворота.';
const PLITKA_1 =
  'Все дорожки внутри участка имеют ширину 1 м и вымощены тротуарной плиткой размером 1 м × 1 м.';
const PLITKA_50 =
  'Все дорожки внутри участка имеют ширину 1 м и вымощены тротуарной плиткой размером 50 см × 50 см.';

/** Задачник, примеры решений, задание 1: п. Синицыно. */
export const PLAN_FIPI: Plan = {
  id: 'fipi',
  imya: 'ФИПИ: п. Синицыно',
  chto: 'uchastok',
  adres: 'п. Синицыно, ул. Красная, д. 34',
  kletka: 2,
  w: 15,
  h: 10,
  plitka: 100,
  vorota: { storona: 'pravo', ot: 5, dl: 2 },
  obekty: [
    {
      id: 'dom',
      tip: 'dom',
      nazvanie: N.dom,
      chasti: [
        [6, 1, 5, 3],
        [6, 4, 4, 1],
      ],
      metka: [8, 3],
      vTablicu: true,
      nomerFipi: 1,
    },
    {
      id: 'ogorod',
      tip: 'ogorod',
      nazvanie: N.ogorod,
      chasti: [[0, 0, 5, 6]],
      metka: [4, 2],
      vTablicu: false,
      nomerFipi: 2,
    },
    {
      id: 'teplica',
      tip: 'teplica',
      nazvanie: N.teplica,
      chasti: [[1, 1, 1, 4]],
      metka: [1.5, 2],
      vTablicu: true,
      nomerFipi: 3,
    },
    {
      id: 'banya',
      tip: 'banya',
      nazvanie: N.banya,
      chasti: [[0, 7, 3, 3]],
      metka: [1.5, 8.5],
      vTablicu: true,
      nomerFipi: 4,
    },
    {
      id: 'yabloni',
      tip: 'yabloni',
      nazvanie: N.yabloni,
      chasti: [],
      metka: [7, 8],
      vTablicu: true,
      nomerFipi: 5,
    },
    {
      id: 'garazh',
      tip: 'garazh',
      nazvanie: N.garazh,
      chasti: [[11, 8, 4, 2]],
      metka: [13, 9],
      vTablicu: true,
      nomerFipi: 6,
    },
    {
      id: 'saray',
      tip: 'saray',
      nazvanie: N.saray,
      chasti: [[13, 0, 2, 3]],
      metka: [14, 1.5],
      vTablicu: true,
      ploshchadVTekste: true,
      nomerFipi: 7,
    },
  ],
  ploshchadki: [
    {
      id: 'mezhdu',
      vin: 'площадку между гаражом и сараем',
      chasti: [[13, 3, 2, 5]],
      ploshchadVTekste: false,
    },
  ],
  dorozhki: [
    [1, 6, 12, 0.5],
    [8, 5, 0.5, 1],
    [1, 6.5, 0.5, 0.5],
  ],
  znachki: [
    { tip: 'morkov', x: 3.6, y: 4 },
    { tip: 'yablonya', x: 4.2, y: 7.9 },
    { tip: 'yablonya', x: 5.6, y: 8.9 },
    { tip: 'yablonya', x: 8.6, y: 8.9 },
    { tip: 'yablonya', x: 9.9, y: 7.9 },
  ],
  opisanie: `${VOROTA} При входе на участок слева от ворот находится гараж. Справа от ворот находится сарай площадью 24 кв. м, а чуть подальше — жилой дом. Напротив жилого дома расположены яблоневые посадки. Также на участке есть баня, к которой ведёт дорожка, выложенная плиткой, и огород с теплицей внутри (огород отмечен на плане цифрой {ogorod}). ${PLITKA_1} Между гаражом и сараем находится площадка, вымощенная такой же плиткой. ${KONEC_UCHASTOK}`,
};

/** Задачник, примеры решений, задание 2: с. Ласточкино. */
export const PLAN_FIPI_2: Plan = {
  id: 'fipi-2',
  imya: 'ФИПИ: с. Ласточкино',
  chto: 'domokhozyaystvo',
  adres: 'с. Ласточкино, ул. Школьная, д. 18',
  kletka: 2,
  w: 15,
  h: 10,
  plitka: 100,
  vorota: { storona: 'niz', ot: 6, dl: 3 },
  obekty: [
    {
      id: 'banya',
      tip: 'banya',
      nazvanie: N.banya,
      chasti: [[12, 7, 3, 2]],
      metka: [13.5, 8],
      vTablicu: true,
      nomerFipi: 1,
    },
    {
      id: 'yabloni',
      tip: 'yabloni',
      nazvanie: N.yabloni,
      chasti: [],
      metka: [13, 5],
      vTablicu: true,
      nomerFipi: 2,
    },
    {
      id: 'dom',
      tip: 'dom',
      nazvanie: N.dom,
      chasti: [
        [7, 1, 7, 2],
        [7, 3, 5, 1],
      ],
      metka: [10, 2.2],
      vTablicu: true,
      nomerFipi: 3,
    },
    {
      id: 'ogorod',
      tip: 'ogorod',
      nazvanie: N.ogorod,
      chasti: [[0, 0, 6, 3]],
      metka: [4, 2],
      vTablicu: false,
      nomerFipi: 4,
    },
    {
      id: 'teplica',
      tip: 'teplica',
      nazvanie: N.teplica,
      chasti: [[0, 0, 4, 1]],
      metka: [1.2, 0.5],
      vTablicu: true,
      nomerFipi: 5,
    },
    {
      id: 'saray',
      tip: 'saray',
      nazvanie: N.saray,
      chasti: [[1, 4, 2, 2]],
      metka: [2, 5],
      vTablicu: true,
      nomerFipi: 6,
    },
    {
      id: 'garazh',
      tip: 'garazh',
      nazvanie: N.garazh,
      chasti: [[0, 7, 4, 3]],
      metka: [2, 8.5],
      vTablicu: false,
      nomerFipi: 7,
    },
  ],
  ploshchadki: [
    {
      id: 'mezhdu',
      vin: 'площадку между баней и гаражом',
      chasti: [[4, 8, 7, 2]],
      ploshchadVTekste: true,
    },
  ],
  dorozhki: [
    [5, 3, 0.5, 5],
    [3, 5, 6, 0.5],
    [8.5, 4, 0.5, 4],
  ],
  znachki: [
    { tip: 'morkov', x: 2.4, y: 2 },
    { tip: 'yablonya', x: 11, y: 5 },
    { tip: 'yablonya', x: 10, y: 6.9 },
  ],
  opisanie: `${VOROTA} При входе на участок справа от ворот находится баня, а слева — гараж, отмеченный на плане цифрой {garazh}. Жилой дом находится в глубине территории. Помимо гаража, жилого дома и бани, на участке имеется сарай, расположенный рядом с гаражом, и теплица, построенная на территории огорода (отмечен цифрой {ogorod}). Перед жилым домом имеются яблоневые посадки. ${PLITKA_1} Между баней и гаражом имеется площадка площадью 56 кв. м, вымощенная плиткой такого же размера, но другой фактуры и цвета. ${KONEC_DOM}`,
};

/** Ворота в верхнем заборе, площадка перед ними, дом в глубине. */
const PLAN_ROMASHKOVO: Plan = {
  id: 'romashkovo',
  imya: 'Ворота в дальнем заборе, огород у бани',
  chto: 'uchastok',
  adres: 'д. Ромашково, ул. Луговая, д. 7',
  kletka: 2,
  w: 16,
  h: 10,
  plitka: 100,
  vorota: { storona: 'verkh', ot: 6, dl: 2 },
  obekty: [
    {
      id: 'garazh',
      tip: 'garazh',
      nazvanie: N.garazh,
      chasti: [[1, 0, 4, 3]],
      metka: [3, 1.5],
      vTablicu: true,
    },
    {
      id: 'saray',
      tip: 'saray',
      nazvanie: N.saray,
      chasti: [[9, 0, 3, 2]],
      metka: [10.5, 1],
      vTablicu: true,
    },
    {
      id: 'dom',
      tip: 'dom',
      nazvanie: N.dom,
      chasti: [
        [9, 6, 6, 2],
        [11, 8, 4, 2],
      ],
      metka: [12, 7],
      vTablicu: true,
    },
    {
      id: 'banya',
      tip: 'banya',
      nazvanie: N.banya,
      chasti: [[0, 7, 3, 3]],
      metka: [1.5, 8.5],
      vTablicu: true,
    },
    {
      id: 'ogorod',
      tip: 'ogorod',
      nazvanie: N.ogorod,
      chasti: [[3, 5, 5, 5]],
      metka: [4.3, 6],
      vTablicu: false,
    },
    {
      id: 'teplica',
      tip: 'teplica',
      nazvanie: N.teplica,
      chasti: [[4, 7, 3, 1]],
      metka: [5.5, 7.5],
      vTablicu: true,
    },
    {
      id: 'yabloni',
      tip: 'yabloni',
      nazvanie: N.yabloni,
      chasti: [],
      metka: [14.3, 3.3],
      vTablicu: true,
    },
  ],
  ploshchadki: [
    {
      id: 'pered',
      vin: 'площадку перед воротами',
      chasti: [[5, 0, 4, 2]],
      ploshchadVTekste: false,
    },
  ],
  dorozhki: [
    [7, 2, 0.5, 2],
    [1, 4, 9, 0.5],
    [9.5, 4.5, 0.5, 1.5],
    [1, 4.5, 0.5, 2.5],
  ],
  znachki: [
    { tip: 'morkov', x: 6.7, y: 9 },
    { tip: 'yablonya', x: 13, y: 1.4 },
    { tip: 'yablonya', x: 15, y: 1.6 },
    { tip: 'yablonya', x: 12.8, y: 4.3 },
    { tip: 'yablonya', x: 15, y: 4.9 },
  ],
  opisanie: `${VOROTA} При въезде на участок справа от ворот находится гараж, а слева — сарай. Перед воротами, между гаражом и сараем, — площадка, вымощенная тротуарной плиткой. Жилой дом — самое большое строение — стоит в глубине участка, у дальнего забора. Между сараем и жилым домом растут яблони. Также на участке есть баня и огород с теплицей внутри (огород отмечен на плане цифрой {ogorod}); баня примыкает к огороду. ${PLITKA_1} ${KONEC_UCHASTOK}`,
};

/** Ворота слева, плитка 50 × 50 см, беседка с мангалом, цветник и ели. */
const PLAN_DUBKI: Plan = {
  id: 'dubki',
  imya: 'Беседка, мангал и цветник',
  chto: 'domokhozyaystvo',
  adres: 'СНТ «Дубки», 3-я Линия, д. 12',
  kletka: 2,
  w: 15,
  h: 11,
  plitka: 50,
  vorota: { storona: 'levo', ot: 7, dl: 2 },
  obekty: [
    {
      id: 'garazh',
      tip: 'garazh',
      nazvanie: N.garazh,
      chasti: [[0, 9, 5, 2]],
      metka: [2.5, 10],
      vTablicu: true,
    },
    {
      id: 'saray',
      tip: 'saray',
      nazvanie: N.saray,
      chasti: [[0, 4, 2, 3]],
      metka: [1, 5.5],
      vTablicu: true,
      ploshchadVTekste: true,
    },
    {
      id: 'dom',
      tip: 'dom',
      nazvanie: N.dom,
      chasti: [
        [9, 2, 6, 4],
        [9, 6, 2, 1],
      ],
      metka: [12, 4],
      vTablicu: true,
    },
    {
      id: 'besedka',
      tip: 'besedka',
      nazvanie: N.besedka,
      chasti: [[9, 9, 4, 2]],
      metka: [11, 10],
      vTablicu: true,
    },
    {
      id: 'mangal',
      tip: 'mangal',
      nazvanie: N.mangal,
      chasti: [[13.5, 9.5, 1, 0.5]],
      metka: [14, 8.6],
      vTablicu: true,
    },
    {
      id: 'cvetnik',
      tip: 'cvetnik',
      nazvanie: N.cvetnik,
      chasti: [
        [3, 3, 3, 2],
        [3, 5, 2, 1],
      ],
      metka: [5.1, 3.9],
      vTablicu: true,
    },
    { id: 'eli', tip: 'eli', nazvanie: N.eli, chasti: [], metka: [8.4, 1], vTablicu: true },
  ],
  ploshchadki: [
    { id: 'pered', vin: 'площадку перед гаражом', chasti: [[0, 7, 5, 2]], ploshchadVTekste: true },
    {
      id: 'mezhdu',
      vin: 'площадку между домом и беседкой',
      chasti: [[9, 7, 2, 2]],
      ploshchadVTekste: true,
    },
  ],
  dorozhki: [
    [2, 2, 7, 0.5],
    [2, 2.5, 0.5, 4.5],
    [5, 7.5, 4, 0.5],
  ],
  znachki: [
    { tip: 'cvetok', x: 3.8, y: 4.3 },
    { tip: 'el', x: 5.2, y: 1 },
    { tip: 'el', x: 6.7, y: 1 },
    { tip: 'el', x: 10.4, y: 1 },
    { tip: 'el', x: 12.2, y: 1 },
    { tip: 'el', x: 13.8, y: 1 },
  ],
  opisanie: `${VOROTA} При въезде на участок справа от ворот находится гараж, перед ним — площадка площадью 40 кв. м. Слева от ворот, вдоль забора, стоит сарай площадью 24 кв. м. Жилой дом находится в глубине территории. Напротив входа в дом расположена летняя беседка, рядом с ней — мангал; между домом и беседкой — площадка площадью 16 кв. м. Между сараем и домом разбит цветник, а вдоль забора за цветником растут ели. ${PLITKA_50} Площадки вымощены такой же плиткой. ${KONEC_DOM}`,
};

/** Ворота справа, большая площадка перед гаражом, огород и баня в дальних углах. */
const PLAN_OZYORKI: Plan = {
  id: 'ozyorki',
  imya: 'Ворота справа, огород в дальнем углу',
  chto: 'uchastok',
  adres: 'п. Озёрки, ул. Садовая, д. 21',
  kletka: 2,
  w: 16,
  h: 10,
  plitka: 100,
  vorota: { storona: 'pravo', ot: 2, dl: 2 },
  obekty: [
    {
      id: 'garazh',
      tip: 'garazh',
      nazvanie: N.garazh,
      chasti: [[12, 0, 4, 2]],
      metka: [14, 1],
      vTablicu: true,
      ploshchadVTekste: true,
    },
    {
      id: 'saray',
      tip: 'saray',
      nazvanie: N.saray,
      chasti: [[14, 7, 2, 3]],
      metka: [15, 8.5],
      vTablicu: true,
    },
    {
      id: 'dom',
      tip: 'dom',
      nazvanie: N.dom,
      chasti: [
        [6, 1, 5, 2],
        [6, 3, 3, 3],
      ],
      metka: [8.5, 2],
      vTablicu: true,
    },
    {
      id: 'ogorod',
      tip: 'ogorod',
      nazvanie: N.ogorod,
      chasti: [[0, 0, 5, 5]],
      metka: [4, 1],
      vTablicu: false,
    },
    {
      id: 'teplica',
      tip: 'teplica',
      nazvanie: N.teplica,
      chasti: [[1, 1, 2, 3]],
      metka: [2, 2.5],
      vTablicu: true,
    },
    {
      id: 'banya',
      tip: 'banya',
      nazvanie: N.banya,
      chasti: [[0, 7, 3, 3]],
      metka: [1.5, 8.5],
      vTablicu: true,
    },
    {
      id: 'yabloni',
      tip: 'yabloni',
      nazvanie: N.yabloni,
      chasti: [],
      metka: [9.8, 8.6],
      vTablicu: true,
    },
  ],
  ploshchadki: [
    {
      id: 'pered',
      vin: 'площадку перед гаражом',
      chasti: [[13, 2, 3, 5]],
      ploshchadVTekste: false,
    },
  ],
  dorozhki: [
    [11, 2, 2, 0.5],
    [1, 6.5, 12, 0.5],
    [4, 5, 0.5, 1.5],
    [7.5, 6, 0.5, 0.5],
  ],
  znachki: [
    { tip: 'morkov', x: 4, y: 3.6 },
    { tip: 'yablonya', x: 4.6, y: 8.5 },
    { tip: 'yablonya', x: 6.6, y: 8.9 },
    { tip: 'yablonya', x: 8.3, y: 8.2 },
    { tip: 'yablonya', x: 11.6, y: 8.6 },
  ],
  opisanie: `${VOROTA} При въезде на участок справа от ворот находится гараж площадью 32 кв. м, а перед ним — площадка, вымощенная тротуарной плиткой. Слева от ворот, в углу участка, стоит сарай. Жилой дом находится в глубине участка, к нему от площадки ведёт дорожка. В дальнем углу участка — огород с теплицей внутри (огород отмечен на плане цифрой {ogorod}), а в другом дальнем углу — баня. Между баней и сараем растут яблони. ${PLITKA_1} ${KONEC_UCHASTOK}`,
};

/** Ворота снизу, номер гаража в тексте, яблони перед домом. */
const PLAN_KLENOVOE: Plan = {
  id: 'klenovoe',
  imya: 'Ворота снизу, гараж назван в тексте',
  chto: 'domokhozyaystvo',
  adres: 'с. Кленовое, ул. Центральная, д. 40',
  kletka: 2,
  w: 15,
  h: 11,
  plitka: 100,
  vorota: { storona: 'niz', ot: 9, dl: 2 },
  obekty: [
    {
      id: 'banya',
      tip: 'banya',
      nazvanie: N.banya,
      chasti: [[12, 8, 3, 3]],
      metka: [13.5, 9.5],
      vTablicu: true,
    },
    {
      id: 'garazh',
      tip: 'garazh',
      nazvanie: N.garazh,
      chasti: [[4, 8, 4, 3]],
      metka: [6, 9.5],
      vTablicu: false,
    },
    {
      id: 'saray',
      tip: 'saray',
      nazvanie: N.saray,
      chasti: [[1, 9, 3, 2]],
      metka: [2.5, 10],
      vTablicu: true,
    },
    {
      id: 'dom',
      tip: 'dom',
      nazvanie: N.dom,
      chasti: [
        [8, 1, 6, 2],
        [11, 3, 3, 2],
      ],
      metka: [10, 2],
      vTablicu: true,
    },
    {
      id: 'yabloni',
      tip: 'yabloni',
      nazvanie: N.yabloni,
      chasti: [],
      metka: [12.5, 7.4],
      vTablicu: true,
    },
    {
      id: 'ogorod',
      tip: 'ogorod',
      nazvanie: N.ogorod,
      chasti: [[0, 0, 6, 4]],
      metka: [5, 2.8],
      vTablicu: true,
    },
    {
      id: 'teplica',
      tip: 'teplica',
      nazvanie: N.teplica,
      chasti: [[1, 1, 3, 1]],
      metka: [2.5, 1.5],
      vTablicu: true,
    },
  ],
  ploshchadki: [
    {
      id: 'mezhdu',
      vin: 'площадку между баней и гаражом',
      chasti: [[8, 9, 4, 2]],
      ploshchadVTekste: true,
    },
  ],
  dorozhki: [
    [2, 5, 11, 0.5],
    [9.5, 5.5, 0.5, 3.5],
    [2, 4, 0.5, 1],
  ],
  znachki: [
    { tip: 'morkov', x: 3.2, y: 3 },
    { tip: 'yablonya', x: 8.3, y: 6.9 },
    { tip: 'yablonya', x: 11.3, y: 6.6 },
    { tip: 'yablonya', x: 13.7, y: 6.5 },
  ],
  opisanie: `${VOROTA} При въезде на участок справа от ворот находится баня, а слева — гараж, отмеченный на плане цифрой {garazh}. Между баней и гаражом имеется площадка площадью 32 кв. м, вымощенная тротуарной плиткой. Рядом с гаражом расположен сарай. Жилой дом находится в глубине территории, перед ним растут яблони. Кроме того, на участке есть огород с теплицей внутри. ${PLITKA_1} ${KONEC_DOM}`,
};

/** Небольшой участок 28 × 20 м: ворота сверху, плитка 50 × 50 см, ели и беседка. */
const PLAN_SOLNECHNYY: Plan = {
  id: 'solnechnyy',
  imya: 'Небольшой участок с елями',
  chto: 'uchastok',
  adres: 'СНТ «Солнечный», ул. Вишнёвая, д. 3',
  kletka: 2,
  w: 14,
  h: 10,
  plitka: 50,
  vorota: { storona: 'verkh', ot: 2, dl: 2 },
  obekty: [
    {
      id: 'garazh',
      tip: 'garazh',
      nazvanie: N.garazh,
      chasti: [[0, 0, 2, 4]],
      metka: [1, 2],
      vTablicu: true,
    },
    {
      id: 'saray',
      tip: 'saray',
      nazvanie: N.saray,
      chasti: [[6, 0, 3, 2]],
      metka: [7.5, 1],
      vTablicu: true,
    },
    {
      id: 'cvetnik',
      tip: 'cvetnik',
      nazvanie: N.cvetnik,
      chasti: [[4, 3, 3, 2]],
      metka: [6.1, 4],
      vTablicu: true,
    },
    {
      id: 'banya',
      tip: 'banya',
      nazvanie: N.banya,
      chasti: [[0, 6, 3, 4]],
      metka: [1.5, 8],
      vTablicu: true,
    },
    {
      id: 'dom',
      tip: 'dom',
      nazvanie: N.dom,
      chasti: [
        [8, 5, 5, 2],
        [10, 7, 3, 2],
      ],
      metka: [10.5, 6],
      vTablicu: true,
    },
    {
      id: 'besedka',
      tip: 'besedka',
      nazvanie: N.besedka,
      chasti: [[4, 8, 3, 2]],
      metka: [5.5, 9],
      vTablicu: true,
    },
    { id: 'eli', tip: 'eli', nazvanie: N.eli, chasti: [], metka: [11.6, 2.2], vTablicu: true },
  ],
  ploshchadki: [
    { id: 'pered', vin: 'площадку перед гаражом', chasti: [[2, 0, 3, 3]], ploshchadVTekste: true },
  ],
  dorozhki: [
    [3, 3, 0.5, 3.5],
    [3, 6.5, 5, 0.5],
    [5, 7, 0.5, 1],
  ],
  znachki: [
    { tip: 'cvetok', x: 4.8, y: 4 },
    { tip: 'el', x: 10, y: 1 },
    { tip: 'el', x: 13, y: 1.2 },
    { tip: 'el', x: 10.2, y: 3.3 },
    { tip: 'el', x: 13, y: 3.4 },
  ],
  opisanie: `${VOROTA} При въезде на участок справа от ворот находится гараж, перед ним — площадка площадью 36 кв. м, а слева от ворот — сарай. Напротив площадки разбит цветник. Дальше вдоль того же забора, что и гараж, стоит баня, к ней от площадки ведёт дорожка. Жилой дом находится в глубине участка, а между баней и жилым домом стоит летняя беседка. За сараем растут ели. ${PLITKA_50} Площадка вымощена такой же плиткой. ${KONEC_UCHASTOK}`,
};

export const PLANY: readonly Plan[] = [
  PLAN_FIPI,
  PLAN_FIPI_2,
  PLAN_ROMASHKOVO,
  PLAN_DUBKI,
  PLAN_OZYORKI,
  PLAN_KLENOVOE,
  PLAN_SOLNECHNYY,
];
