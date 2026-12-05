/**
 * Страница /admin/funnel/ — воронка продаж для владельца
 * (docs/voronka-analitika.md). Шаги — события таблицы events.
 */

export const VORONKA_HREF = '/admin/funnel/';

/**
 * Главная цепочка — шаги из ТЗ по порядку. `ot` — шаг-основа для
 * конверсии: воронка не строго линейная (лист собирают и без
 * регистрации), поэтому доля считается от того шага, из которого этот
 * на самом деле вырастает.
 *
 * «Первый результат» — человек впервые за всё время собрал лист в
 * генераторе или верно решил задачу (generation_done / task_solved).
 */
export const SHAGI: readonly { event: string; nazvanie: string; ot?: string }[] = [
  { event: 'page_view', nazvanie: 'Пришли на сайт' },
  { event: 'signup_done', nazvanie: 'Зарегистрировались', ot: 'page_view' },
  { event: 'pervyy_rezultat', nazvanie: 'Первый лист или решённая задача', ot: 'page_view' },
  { event: 'pricing_view', nazvanie: 'Открыли тарифы', ot: 'page_view' },
  { event: 'checkout_start', nazvanie: 'Начали оплату', ot: 'pricing_view' },
  { event: 'payment_success', nazvanie: 'Оплатили', ot: 'checkout_start' },
  { event: 'renewal', nazvanie: 'Продлили', ot: 'payment_success' },
];

/** Промежуточные шаги: где именно теряются люди. */
export const PODROBNO: readonly { event: string; nazvanie: string; ot?: string }[] = [
  { event: 'lead_magnet_open', nazvanie: 'Увидели форму лид-магнита', ot: 'page_view' },
  { event: 'lead_submit', nazvanie: 'Оставили почту', ot: 'lead_magnet_open' },
  { event: 'lead_telegram', nazvanie: 'Выбрали Telegram вместо почты', ot: 'lead_magnet_open' },
  { event: 'signup_start', nazvanie: 'Открыли регистрацию', ot: 'page_view' },
  { event: 'signup_done', nazvanie: 'Зарегистрировались', ot: 'signup_start' },
  { event: 'generator_open', nazvanie: 'Открыли генератор', ot: 'page_view' },
  { event: 'generation_done', nazvanie: 'Собрали лист', ot: 'generator_open' },
  { event: 'generation_trial_used', nazvanie: 'Потратили пробную генерацию', ot: 'generator_open' },
  { event: 'paywall_shown', nazvanie: 'Увидели ограничение', ot: 'generator_open' },
  { event: 'task_solved', nazvanie: 'Решили задачу', ot: 'page_view' },
  { event: 'school_form_open', nazvanie: 'Школы: увидели форму пилота', ot: 'page_view' },
  { event: 'school_lead', nazvanie: 'Школы: оставили заявку', ot: 'school_form_open' },
  { event: 'school_join', nazvanie: 'Школы: учитель принял приглашение', ot: 'school_lead' },
  { event: 'referral_link_copy', nazvanie: 'Рекомендации: скопировали свою ссылку', ot: 'page_view' },
  { event: 'referral_visit', nazvanie: 'Рекомендации: пришли по ссылке друга', ot: 'page_view' },
  { event: 'referral_signup', nazvanie: 'Рекомендации: зарегистрировались по ссылке', ot: 'referral_visit' },
  { event: 'referral_bonus', nazvanie: 'Рекомендации: первая оплата, бонус обоим', ot: 'referral_signup' },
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
  { event: 'pervyy_rezultat', nazvanie: 'Первый результат' },
  { event: 'paywall_shown', nazvanie: 'Ограничение' },
  { event: 'pricing_view', nazvanie: 'Тарифы' },
  { event: 'checkout_start', nazvanie: 'Счёт' },
  { event: 'payment_success', nazvanie: 'Оплата' },
  { event: 'renewal', nazvanie: 'Продление' },
];

export const VORONKA = {
  title: 'Воронка',
  lead: 'Люди — разные посетители: аккаунт, а до входа — браузер. Мои собственные визиты не считаются. Конверсия шага — доля от шага, из которого он вырастает: оплата от начала оплаты, продление от оплаты. «Первый результат» — впервые за всё время, а не за период.',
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
  dengi: (oplat: number, summa: string, prodleniy: number) =>
    `Оплат: ${oplat} на ${summa}` + (prodleniy > 0 ? `, из них продлений: ${prodleniy}` : ''),
  podrobno: 'Подробнее: где теряются люди',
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
