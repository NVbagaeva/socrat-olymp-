/**
 * Страница /admin/funnel/ — воронка продаж для владельца
 * (docs/voronka-analitika.md). Шаги — события таблицы events.
 */

export const VORONKA_HREF = '/admin/funnel/';

/**
 * Шаги воронки по порядку. `ot` — шаг-основа для конверсии: воронка не
 * строго линейная (генератор открывают и без регистрации), поэтому доля
 * считается от того шага, из которого этот на самом деле вырастает.
 */
export const SHAGI: readonly { event: string; nazvanie: string; ot?: string }[] = [
  { event: 'page_view', nazvanie: 'Визит' },
  { event: 'lead_magnet_open', nazvanie: 'Открыли форму лид-магнита', ot: 'page_view' },
  { event: 'lead_submit', nazvanie: 'Оставили почту', ot: 'lead_magnet_open' },
  { event: 'signup_start', nazvanie: 'Открыли регистрацию', ot: 'page_view' },
  { event: 'signup_done', nazvanie: 'Зарегистрировались', ot: 'signup_start' },
  { event: 'generator_open', nazvanie: 'Открыли генератор', ot: 'page_view' },
  { event: 'generation_trial_used', nazvanie: 'Потратили пробную генерацию', ot: 'generator_open' },
  { event: 'paywall_shown', nazvanie: 'Увидели ограничение', ot: 'generator_open' },
  { event: 'pricing_view', nazvanie: 'Открыли тарифы', ot: 'page_view' },
  { event: 'checkout_start', nazvanie: 'Создали счёт', ot: 'pricing_view' },
  { event: 'payment_success', nazvanie: 'Оплатили', ot: 'checkout_start' },
];

/** События вне цепочки: показываются отдельной таблицей. */
export const PROCHIE: readonly { event: string; nazvanie: string }[] = [
  { event: 'payment_fail', nazvanie: 'Оплата не прошла' },
  { event: 'refund_request', nazvanie: 'Запросили возврат' },
  { event: 'login', nazvanie: 'Вошли в аккаунт' },
  { event: 'homework_assigned', nazvanie: 'Выдали ДЗ' },
];

/** Колонки разбивки по источнику. */
export const SHAGI_UTM: readonly { event: string; nazvanie: string }[] = [
  { event: 'page_view', nazvanie: 'Визиты' },
  { event: 'lead_submit', nazvanie: 'Почта' },
  { event: 'signup_done', nazvanie: 'Регистрации' },
  { event: 'generator_open', nazvanie: 'Генератор' },
  { event: 'paywall_shown', nazvanie: 'Ограничение' },
  { event: 'pricing_view', nazvanie: 'Тарифы' },
  { event: 'checkout_start', nazvanie: 'Счёт' },
  { event: 'payment_success', nazvanie: 'Оплата' },
];

export const VORONKA = {
  title: 'Воронка',
  lead: 'Люди — разные посетители: аккаунт, а до входа — браузер. Мои собственные визиты не считаются. Конверсия шага — доля от шага, из которого он вырастает: оплата от счёта, счёт от тарифов.',
  period: 'Период',
  s: 'С',
  po: 'По',
  pokazat: 'Показать',
  bystro: [
    { id: 'segodnya', nazvanie: 'Сегодня', dney: 1 },
    { id: 'nedelya', nazvanie: '7 дней', dney: 7 },
    { id: 'mesyac', nazvanie: '30 дней', dney: 30 },
    { id: 'kvartal', nazvanie: '90 дней', dney: 90 },
  ],
  gruzim: 'Считаю…',
  voyti: 'Страница только для администратора. Войдите в свой аккаунт.',
  voytiKnopka: 'Войти',
  neAdmin: 'Страница только для администратора.',
  oshibka: 'Не получилось загрузить цифры. Попробуйте ещё раз.',
  vyklyucheno: 'Вход на сайте выключен — цифр нет.',
  dengi: (oplat: number, summa: string) => `Оплат: ${oplat} на ${summa}`,
  tablica: {
    shag: 'Шаг',
    lyudi: 'Люди',
    sobytiy: 'События',
    otProshlogo: 'Конверсия шага',
    otVizita: 'От визита',
  },
  prochie: 'Вне цепочки',
  utm: {
    zagolovok: 'По источнику (utm_source)',
    istochnik: 'Источник',
    bezMetki: 'без метки',
    summa: 'Сумма',
    pusto: 'За период событий нет.',
  },
  nomera: {
    zagolovok: 'По номеру задания',
    lead: 'Где чаще всего показывается ограничение. «variant» — «Собрать вариант».',
    nomer: 'Задание',
    otkryli: 'Открыли генератор',
    probnaya: 'Потратили пробную',
    pokazov: 'Показов ограничения',
    lyudi: 'Увидели ограничение',
    pusto: 'За период генераторы не открывали.',
  },
} as const;
