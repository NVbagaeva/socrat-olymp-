/**
 * Лид-магнит: авторский вариант профильного ЕГЭ в PDF (docs/lid-magnit.md).
 * Форма — components/lid/LidForma.tsx, база — миграция …_lidy.sql,
 * письмо — infra/lite/notifier (pismoLid), файл собирает
 * scripts/build-lid-pdf.mjs.
 */

/** Код партии «Собрать вариант», из которой собран PDF. */
export const LID_KOD = 'PR7T-407ZZ-R5';

/** Файл на сайте. Тот же путь — LID_PDF в infra/lite/notifier/pisma.mjs. */
export const LID_PDF = '/materials/variant/variant-ege-bagaeva.pdf';

/** Telegram-канал, где ещё два варианта. */
export const LID_TELEGRAM = 'https://t.me/budet_na_ege_math';

/** Якорь формы на /dlya-uchitelya/: туда ведёт страница «Ссылка устарела». */
export const LID_YAKOR = 'variant-pdf';

/** Тексты формы (components/lid/LidForma.tsx). Голос автора, без «мы». */
export const LID_TEXT = {
  zagolovok: 'Вариант ЕГЭ в PDF — бесплатно',
  lead: 'Авторский вариант профильного ЕГЭ: лист ученика без ответов и лист учителя с ответами и пошаговыми решениями. Пришлю на почту сразу.',
  pochta: 'Почта',
  pochtaPlaceholder: 'name@mail.ru',
  rol: 'Кто вы',
  roli: { uchitel: 'Учитель', uchenik: 'Ученик' },
  galochka: {
    nachalo: 'Соглашаюсь на обработку почты и на письма о подготовке к ЕГЭ — по',
    politika: 'политике конфиденциальности',
    otpiska: '. Отписаться можно в любом письме.',
    oferta: 'Оферта',
  },
  knopka: 'Получить вариант',
  gotovo: (email: string) =>
    `Готово! Письмо с вариантом уже идёт на ${email}. Если за 5 минут не пришло — загляните в «Спам».`,
  telegram: 'Забрать ещё 2 варианта в Telegram',
  /* Компактный вид — в окне ограничения генератора. */
  kompaktKnopka: 'Пока не готовы платить? Вариант в PDF — бесплатно',
  /* Выход со страницы тарифов. */
  vyhod: {
    zagolovok: 'Уходите? Заберите вариант ЕГЭ в PDF',
    zakryt: 'Закрыть',
  },
  oshibki: {
    bad_email: 'Проверьте адрес почты.',
    mx: 'Похоже, в адресе опечатка: этот домен не принимает почту.',
    bad_rol: 'Выберите: учитель вы или ученик.',
    consent_required: 'Отметьте галочку — без согласия письмо не отправить.',
    too_many: 'Слишком много заявок с этого адреса — попробуйте через час.',
    outdated_documents: 'Документы сайта обновились — обновите страницу и отправьте ещё раз.',
    oshibka: 'Не получилось отправить. Попробуйте ещё раз через минуту.',
  },
} as const;
