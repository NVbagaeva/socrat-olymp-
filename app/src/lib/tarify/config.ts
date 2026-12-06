/**
 * Тарифы: единственный источник цен, сроков, лимитов и списков
 * возможностей. Страница /tarify/, будущий кабинет и будущие ограничения
 * доступа читают только этот файл. Поменять цену — поменять одно число.
 *
 * Оплаты и ограничений на сайте пока нет: файл описывает, что будет,
 * и ничего не включает сам.
 */

import { nomerRazdela, RAZDELY } from '@/content/struktura';
import { LISTY_UCHITELYA } from '@/content/paywallListy';

/** Флаг оплаты: «1» — кнопки ведут на регистрацию и оплату. */
export const PAYMENTS_ENABLED = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === '1';

/**
 * Механизмы, спрятанные за флагами (решение владельца от 02.12.2026,
 * docs/funnel-audit.md, раздел 7). По умолчанию оба выключены. В базе
 * у каждого — свой флаг в таблице public.flagi с тем же именем: сайт и
 * база включаются вместе (docs/tarify-oplata.md).
 *   trial_7_days — пробный доступ на PROBNYY.dney дней: плашка, кнопка в
 *                  кабинете, раздел 5 оферты;
 *   price_ladder — цена «До ЕГЭ» по ступеням (LESENKA), снижается к
 *                  экзамену; без флага — одна цена TSENA_DO_EGE.
 */
export const FLAGI = {
  trial7Days: process.env.NEXT_PUBLIC_TRIAL_7_DAYS === '1',
  priceLadder: process.env.NEXT_PUBLIC_PRICE_LADDER === '1',
} as const;

/** Один тариф для ученика и учителя (оффер волны 1): за месяц и до ЕГЭ, ₽. */
export const TSENA_30 = 890;
export const TSENA_DO_EGE = 3490;

export { TARIFY_HREF } from './href';

export type Rol = 'uchenik' | 'repetitor';
export type Srok = 'd30' | 'ege';
export type TarifId = 'besplatno' | 'probnyy' | Rol;

/** Последний день доступа по сроку «До ЕГЭ» (ГГГГ-ММ-ДД). */
export const DO_EGE = { data: '2027-06-30', podpis: 'до 30 июня 2027' } as const;

/** Срок обычной оплаты, дней. */
export const PERIOD_DNEY = 30;

/** Бесплатные генераторы — коды разделов (описание у BESPLATNO.generatorKody). */
const BESPLATNYE_KODY = ['planimetriya', 'stereometriya', 'veroyatnost', 'tekstovye-zadachi'] as const;

const BESPLATNYE_NOMERA: readonly string[] = BESPLATNYE_KODY.map((kod) => {
  const r = RAZDELY.find((x) => x.kod === kod);
  if (!r) throw new Error(`BESPLATNO.generatorKody: нет раздела с кодом «${kod}»`);
  return String(r.hranenie);
});

/** Лимиты бесплатного доступа. */
export const BESPLATNO = {
  /** Задач тренажёра в день. */
  trenazherVDen: 10,
  /** Вариантов онлайн всего. */
  variantovOnlayn: 1,
  /**
   * Пробных генераций в каждом генераторе профиля, кроме бесплатных, и
   * в «Собрать вариант» — всего, а не в день. Дальше — окно тарифов.
   * Правило на экране генератора — lib/tarify/dostup.ts.
   */
  generatorProbnyh: 1,
  /**
   * Единственный источник бесплатных генераторов: коды разделов (как в
   * адресе /zadaniya/<код>/), чей генератор бесплатен навсегда, без
   * счётчика. Решение владельца от 02.12.2026 (docs/funnel-audit.md).
   * Номера хранения (generatorNomera) и подписи «№…» (nomeraGeneratorov)
   * выводятся отсюда — номеров строкой нигде больше не пишем.
   */
  generatorKody: BESPLATNYE_KODY,
  /** Номера хранения тех же разделов — их сравнивают со scope генератора. Выводятся из generatorKody. */
  generatorNomera: BESPLATNYE_NOMERA,
  /**
   * Генераторы базовой математики (области «baza-N») открыты целиком:
   * без тарифа и без счётчика пробных генераций. Решение владельца.
   */
  generatorBazy: true,
} as const;

/**
 * Номер задания ЕГЭ для подписи по номеру хранения. В правиле
 * (generatorNomera, адреса страниц) — номера хранения, а человек на
 * странице видит номер ЕГЭ (content/struktura.js): подписи — только им.
 */
export function nomerDlyaPodpisi(nomerHraneniya: string): string {
  return /^\d+$/.test(nomerHraneniya)
    ? String(nomerRazdela(Number(nomerHraneniya)))
    : nomerHraneniya;
}

/** «№1, 3, 4, 10» — номера ЕГЭ бесплатных генераторов для подписей (из BESPLATNO.generatorKody). */
export function nomeraGeneratorov(): string {
  return `№${BESPLATNO.generatorNomera.map(nomerDlyaPodpisi).join(', ')}`;
}

/**
 * Водяной знак на печатных листах (lib/sheet/vodyanoy.css): без тарифа
 * лист печатается со знаком сайта, по подписке — чистым. Знак ставит
 * браузер, как и счётчик пробных генераций: это мягкое ограничение
 * витрины, а не защита.
 */
export const VODYANOY = {
  znak: 'budetege.ru',
  /** Пункт бесплатной плашки. */
  besplatno: 'листы — с водяным знаком budetege.ru',
  /** Пункт платных плашек. */
  platno: 'Листы без водяного знака — раздавайте как свои',
} as const;

/** Пробный доступ: полный, без карты. */
export const PROBNYY = {
  dney: 7,
  /** Сколько раз на аккаунт. */
  raz: 1,
} as const;

/** Учеников в одном классе учителя. */
export const KLASS_MAKS = 30;

/**
 * Цена «До ЕГЭ» снижается к экзамену: ступень действует с даты `s`
 * (включительно) до следующей ступени. После `konets` срок «До ЕГЭ»
 * не продаётся — остаётся оплата за 30 дней.
 */
export interface Stupen {
  s: string;
  tsena: number;
}

export interface PlatnyyTarif {
  nazvanie: string;
  /** Цена за PERIOD_DNEY дней, ₽. */
  tsena30: number;
  /** Ступени цены «До ЕГЭ» по дате покупки, от ранней к поздней. */
  doEge: Stupen[];
}

/** С этой даты срок «До ЕГЭ» не продаётся: до экзамена меньше месяца. */
export const DO_EGE_KONETS_PRODAZH = '2027-06-01';

/**
 * Прежняя лесенка цен «До ЕГЭ» по ролям — действует только с флагом
 * price_ladder (FLAGI.priceLadder). Те же числа — в базе, функция
 * tarif_tsena (сверка — pnpm test:tarify-tseny).
 */
export const LESENKA: Record<Rol, Stupen[]> = {
  uchenik: [
    { s: '2026-01-01', tsena: 1990 },
    { s: '2027-02-01', tsena: 1590 },
    { s: '2027-03-01', tsena: 1290 },
    { s: '2027-04-01', tsena: 990 },
    { s: '2027-05-01', tsena: 690 },
  ],
  repetitor: [
    { s: '2026-01-01', tsena: 4990 },
    { s: '2027-02-01', tsena: 3990 },
    { s: '2027-03-01', tsena: 2990 },
    { s: '2027-04-01', tsena: 2290 },
    { s: '2027-05-01', tsena: 1590 },
  ],
};

/**
 * Тариф по роли аккаунта: цена у ролей одна, отличается то, что
 * открывается (учителю — классы и ДЗ). Название — для чека и кабинета.
 */
export const PLATNYE: Record<Rol, PlatnyyTarif> = {
  uchenik: {
    nazvanie: 'Ученик',
    tsena30: TSENA_30,
    doEge: FLAGI.priceLadder ? LESENKA.uchenik : [{ s: '2026-01-01', tsena: TSENA_DO_EGE }],
  },
  repetitor: {
    nazvanie: 'Учитель',
    tsena30: TSENA_30,
    doEge: FLAGI.priceLadder ? LESENKA.repetitor : [{ s: '2026-01-01', tsena: TSENA_DO_EGE }],
  },
};

/** Дата по Москве в виде ГГГГ-ММ-ДД. */
export function segodnya(now: Date = new Date()): string {
  return new Date(now.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Цена «До ЕГЭ» на дату покупки; null — срок уже не продаётся. */
export function tsenaDoEge(rol: Rol, data: string = segodnya()): number | null {
  if (data >= DO_EGE_KONETS_PRODAZH) return null;
  let tsena: number | null = null;
  for (const stupen of PLATNYE[rol].doEge) {
    if (data >= stupen.s) tsena = stupen.tsena;
  }
  return tsena;
}

/** Цена тарифа роли на выбранный срок; null — срок не продаётся. */
export function tsena(rol: Rol, srok: Srok, data?: string): number | null {
  return srok === 'd30' ? PLATNYE[rol].tsena30 : tsenaDoEge(rol, data);
}

/** «1 990 ₽» — с неразрывными пробелами. */
export function rubli(summa: number): string {
  return `${summa.toLocaleString('ru-RU').replace(/\s/g, ' ')} ₽`;
}

/* ── Тексты плашек ────────────────────────────────────────────── */

/* ── Главная ценность: методические подсказки ─────────────────── */

/**
 * Во всех тренажёрах и опорных задачах подсказка — не готовый ответ, а
 * вопрос к следующему шагу с вариантами ответа. После ошибки — подсказка
 * и вторая попытка. Это и есть то, за что платят: занятие с учителем,
 * а не сборник ответов.
 */
export const PODSKAZKI = {
  punkt: 'Методические подсказки во всех тренажёрах и опорных задачах',
  punktBesplatno: 'Методические подсказки к каждому шагу решения',
  zagolovok: 'Подсказки, которые учат решать, а не выдают ответ',
  lid: 'Каждый тренажёр и каждая опорная задача сопровождаются подсказками, которые составил учитель. Они ведут к решению так, как это делают на занятии.',
  primery: [
    {
      nazvanie: 'Вопрос вместо ответа',
      tekst:
        'Застряли — подсказка задаёт вопрос к следующему шагу и предлагает варианты. Ученик сам делает шаг и понимает, почему он верный.',
    },
    {
      nazvanie: 'Разбор ошибки сразу',
      tekst:
        'Ответ проверяется сразу. Ошибся — подсказка показывает, где свернул не туда, и даёт вторую попытку.',
    },
    {
      nazvanie: 'Приём, который пригодится снова',
      tekst:
        'Подсказки называют приём, а не только числа: тот же ход сработает в следующей задаче этого типа и на экзамене.',
    },
  ],
} as const;

/* ── Плашки ───────────────────────────────────────────────────── */

export interface Plashka {
  id: TarifId;
  nazvanie: string;
  /** Одна строка «для кого». */
  dlyaKogo: string;
  /** Что входит: 5–7 пунктов. */
  vhodit: string[];
  /** Чего нет: 1–2 серых пункта. */
  net: string[];
}

const besplatno: Plashka = {
  id: 'besplatno',
  nazvanie: 'Бесплатно',
  dlyaKogo: 'Чтобы начать и заниматься в своём темпе',
  vhodit: [
    PODSKAZKI.punktBesplatno,
    'Теория и «О задании» — целиком',
    'Опорные задачи: первый блок каждого навыка',
    `Тренажёр: ${BESPLATNO.trenazherVDen} задач в день`,
    `${BESPLATNO.variantovOnlayn} вариант онлайн`,
    `Генераторы ${nomeraGeneratorov()} — без ограничений, в остальных — одна пробная генерация; ${VODYANOY.besplatno}`,
  ],
  net: ['Работа над ошибками, прогресс и история', 'Листы учителя с решениями'],
};

const probnyy: Record<Rol, Plashka> = {
  uchenik: {
    id: 'probnyy',
    nazvanie: `Пробный ${PROBNYY.dney} дней`,
    dlyaKogo: 'Чтобы посмотреть всё, прежде чем платить',
    vhodit: [
      `Всё из тарифа «Ученик» на ${PROBNYY.dney} дней`,
      PODSKAZKI.punkt,
      'Тренажёр без ограничений',
      'Все опорные задачи',
      'Работа над ошибками, прогресс и история',
      'Все варианты онлайн с баллами',
    ],
    net: ['Один раз на аккаунт', `Через ${PROBNYY.dney} дней — снова бесплатный доступ`],
  },
  repetitor: {
    id: 'probnyy',
    nazvanie: `Пробный ${PROBNYY.dney} дней`,
    dlyaKogo: 'Чтобы посмотреть всё, прежде чем платить',
    vhodit: [
      `Всё из тарифа «Учитель» на ${PROBNYY.dney} дней`,
      PODSKAZKI.punkt,
      'Генератор и «Собрать вариант» без ограничений',
      'Листы учителя с решениями',
      VODYANOY.platno,
      `Классы до ${KLASS_MAKS} учеников`,
      'Домашние задания и таблица результатов',
    ],
    net: ['Один раз на аккаунт', `Через ${PROBNYY.dney} дней — снова бесплатный доступ`],
  },
};

const platnye: Record<Rol, Plashka> = {
  uchenik: {
    id: 'uchenik',
    nazvanie: PLATNYE.uchenik.nazvanie,
    dlyaKogo: 'Тому, кто готовится к экзамену сам',
    vhodit: [
      PODSKAZKI.punkt,
      'Тренажёр без ограничений',
      'Все опорные задачи',
      'Работа над ошибками',
      'Прогресс и история решений',
      'Все варианты онлайн с баллами',
      'Варианты повышенной сложности',
    ],
    net: ['Классы и домашние задания — в тарифе «Учитель»'],
  },
  repetitor: {
    id: 'repetitor',
    nazvanie: PLATNYE.repetitor.nazvanie,
    dlyaKogo: 'Тому, кто готовит к экзамену других',
    vhodit: [
      'Всё из «Ученика», включая подсказки во всех задачах',
      'Генератор и «Собрать вариант» без ограничений',
      'Листы учителя с решениями, без водяного знака',
      `Классы до ${KLASS_MAKS} учеников`,
      'Домашние задания',
      'Таблица результатов',
      'Ученики решают выданные задания бесплатно',
    ],
    net: [`Больше ${KLASS_MAKS} учеников в классе — напишите нам`],
  },
};

/** Три плашки страницы для выбранной роли: бесплатно, пробный, платный. */
export function plashki(rol: Rol): [Plashka, Plashka, Plashka] {
  return [besplatno, probnyy[rol], platnye[rol]];
}

/* ── Три колонки страницы тарифов (шаг 4 воронки) ─────────────── */

/**
 * Номера ЕГЭ платных генераторов — тех, у кого есть страница генератора
 * и снимок листа учителя (content/paywallListy.ts), — для подписей:
 * «№2, 5, 6, 7, 8, 9, 11, 12, 16, 17». Руками номера не пишутся.
 */
export function nomeraPlatnyhGeneratorov(): string {
  const nomera = Object.keys(LISTY_UCHITELYA)
    .map((scope) => Number(nomerDlyaPodpisi(scope)))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  return `№${[...new Set(nomera)].join(', ')}`;
}

/**
 * Колонки страницы тарифов. Без пробного доступа — Бесплатно / 30 дней /
 * До ЕГЭ; с флагом trial_7_days — Бесплатно / Пробная неделя / Платный
 * (в нём оба срока: месяц и до ЕГЭ).
 */
export type KolonkaId = 'besplatno' | Srok | 'probnyy' | 'platnyy';

export interface Kolonka {
  id: KolonkaId;
  nazvanie: string;
  /** Одна строка «для кого». */
  dlyaKogo: string;
  /** Что открывается: 5–7 пунктов, по номерам заданий. */
  vhodit: string[];
  /** Чего нет или условие: 1–2 серых пункта. */
  net: string[];
}

/** Бесплатно / 890 ₽ в месяц / 3 490 ₽ до ЕГЭ — акцент на последней. */
export const KOLONKI: readonly Kolonka[] = [
  {
    id: 'besplatno',
    nazvanie: 'Бесплатно',
    dlyaKogo: 'Попробовать генератор и заниматься в своём темпе',
    vhodit: [
      `Генераторы ${nomeraGeneratorov()} — без ограничений, с листом учителя; ${VODYANOY.besplatno}`,
      `В остальных генераторах и «Собрать вариант» — ${BESPLATNO.generatorProbnyh === 1 ? 'одна пробная генерация' : `${BESPLATNO.generatorProbnyh} пробные генерации`}`,
      PODSKAZKI.punktBesplatno,
      'Теория и «О задании» по всем заданиям',
      `Тренажёр — ${BESPLATNO.trenazherVDen} задач в день, опорные — первый блок навыка`,
      `${BESPLATNO.variantovOnlayn} вариант онлайн с баллами`,
    ],
    net: ['Генераторы остальных заданий после пробной', 'Классы и выдача ДЗ'],
  },
  {
    id: 'd30',
    nazvanie: `${PERIOD_DNEY} дней`,
    dlyaKogo: 'Попробовать в работе на своих учениках',
    vhodit: [
      `Генераторы ${nomeraPlatnyhGeneratorov()} и «Собрать вариант» — без ограничений`,
      'Лист учителя к каждому варианту: ответы и пошаговые решения',
      VODYANOY.platno,
      `Классы до ${KLASS_MAKS} учеников, ДЗ и таблица результатов`,
      PODSKAZKI.punkt,
      'Тренажёр, опорные и варианты онлайн — без ограничений',
      'Работа над ошибками, прогресс и история',
    ],
    net: [`Без автопродления: через ${PERIOD_DNEY} дней доступ закончится сам`],
  },
  {
    id: 'ege',
    nazvanie: 'До ЕГЭ',
    dlyaKogo: 'Готовить к экзамену весь сезон — и не думать о продлении',
    vhodit: [
      `Всё, что в «${PERIOD_DNEY} днях»: генераторы ${nomeraPlatnyhGeneratorov()} без ограничений`,
      'Лист учителя к каждому варианту: ответы и пошаговые решения',
      VODYANOY.platno,
      `Классы до ${KLASS_MAKS} учеников, ДЗ и таблица результатов`,
      PODSKAZKI.punkt,
      `Доступ ${DO_EGE.podpis} — до самого экзамена`,
      'Одна оплата за сезон, без продлений',
    ],
    net: [
      `С ${DO_EGE_KONETS_PRODAZH.slice(8, 10)}.${DO_EGE_KONETS_PRODAZH.slice(5, 7)}.${DO_EGE_KONETS_PRODAZH.slice(0, 4)} не продаётся — останется помесячно`,
    ],
  },
];

/** С пробным доступом (FLAGI.trial7Days): средняя — неделя без карты, справа — оба срока. */
export const KOLONKI_S_PROBNYM: readonly Kolonka[] = [
  KOLONKI[0]!,
  {
    id: 'probnyy',
    nazvanie: 'Пробная неделя',
    dlyaKogo: 'Посмотреть всё в работе, прежде чем платить',
    vhodit: [
      `Всё из платного тарифа на ${PROBNYY.dney} дней`,
      `Генераторы ${nomeraPlatnyhGeneratorov()} и «Собрать вариант» — без ограничений`,
      'Лист учителя к каждому варианту: ответы и пошаговые решения',
      VODYANOY.platno,
      `Классы до ${KLASS_MAKS} учеников, ДЗ и таблица результатов`,
      'Тренажёр, опорные и варианты онлайн — без ограничений',
    ],
    net: ['Один раз на аккаунт', `Через ${PROBNYY.dney} дней — снова бесплатный доступ`],
  },
  {
    id: 'platnyy',
    nazvanie: 'Платный',
    dlyaKogo: 'Готовить к экзамену без ограничений — на месяц или до ЕГЭ',
    vhodit: [
      `Генераторы ${nomeraPlatnyhGeneratorov()} и «Собрать вариант» — без ограничений`,
      'Лист учителя к каждому варианту: ответы и пошаговые решения',
      VODYANOY.platno,
      `Классы до ${KLASS_MAKS} учеников, ДЗ и таблица результатов`,
      PODSKAZKI.punkt,
      'Тренажёр, опорные и варианты онлайн — без ограничений',
      'Работа над ошибками, прогресс и история',
    ],
    net: ['Без автопродления: доступ заканчивается сам'],
  },
];

/** Колонки, которые показывает страница тарифов сейчас. */
export const kolonki = (): readonly Kolonka[] => (FLAGI.trial7Days ? KOLONKI_S_PROBNYM : KOLONKI);

/** Общие подписи. */
export const TARIFY_TEXT = {
  metkaGlavnoy: 'Полный доступ',
  /** Метка платной плашки на сроке «До ЕГЭ»: рядом всегда виден якорь. */
  metkaVygodno: 'Выгоднее всего',
  /** Якорь под ценой «До ЕГЭ»: «помесячно вышло бы ~~3 120 ₽~~ (8 × 390 ₽)». */
  yakor: 'помесячно вышло бы',
  yakorRaschet: (oplat: number, tsena30: string) => `(${oplat} × ${tsena30})`,
  vygoda: (summa: string) => `выгоднее на ${summa}`,
  bezKarty: 'без карты',
  bezAvtoprodleniya: 'Без автопродления: доступ заканчивается сам',
  /** Подпись под «Узнать об открытии», пока оплата выключена. */
  skoroSnoska: 'Оплата скоро откроется — сообщим в Telegram-канале. Пока занимайтесь бесплатно.',
  za30: `за ${PERIOD_DNEY} дней`,
  knopki: {
    nachat: 'Начать заниматься',
    skoro: 'Оплата скоро откроется',
    /** Пока оплата выключена: ссылка на Telegram-канал, почту не собираем. */
    uznat: 'Узнать об открытии',
    probnyy: 'Попробовать бесплатно',
    oplatit: 'Оформить доступ',
  },
  /**
   * Галочка в будущей форме оплаты: без неё кнопка оплаты неактивна.
   * «оферты» — ссылка на OFERTA_HREF (lib/legal/prodavets.ts), раздел 3
   * оферты ссылается на эту формулировку.
   */
  galochkaOferty: { tekst: 'Принимаю условия', ssylka: 'оферты' },
} as const;
