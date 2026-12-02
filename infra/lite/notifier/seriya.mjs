/**
 * Письма по расписанию (миграция …_pisma.sql, docs/pisma.md): серия после
 * лид-магнита (письма 2–7; письмо 1 — сам вариант, pismoLid в pisma.mjs),
 * второе напоминание о брошенном чекауте, «пробная потрачена», «тариф
 * кончается через 3 дня».
 *
 * Голос — автора, от первого лица, без «мы». Каждое письмо — одна мысль
 * и одна кнопка. В каждом — отписка в один клик (List-Unsubscribe).
 * Ссылки на сайт — с метками: серия — utm_source=email, utm_medium=seriya,
 * utm_campaign=<номер письма>; разовые — utm_medium=napominanie.
 */

import {
  lidOtpiskaHref,
  mime,
  oplataHref,
  SROK_IMYA,
  TARIF_IMYA,
  TELEGRAM_KANAL,
  VOZVRAT_7_DNEY,
} from "./pisma.mjs";

/** Цены и бесплатные генераторы — сверяет app/scripts/check-tarify-tseny.mjs. */
export const TSENY = { d30: 890, ege: 3490 };
export const BESPLATNYE_GENERATORY = "№1, 3, 4 и 10";

/** Адреса сайта из писем — проверяет app/scripts/check-lid.mjs по сборке. */
export const ADRESA_PISEM = {
  variant: "/variant/",
  tarify: "/tarify/",
  stereometriya: "/zadaniya/stereometriya/",
  uchitelyu: "/dlya-uchitelya/",
};

const rub = (n) => `${Math.round(Number(n)).toLocaleString("ru-RU")} ₽`;

function sMetkami(sayt, adres, medium, campaign) {
  const q = new URLSearchParams({
    utm_source: "email",
    utm_medium: medium,
    utm_campaign: String(campaign),
    utm_content: "knopka",
  });
  return `${sayt}${adres}?${q}`;
}

/** Отписка от писем аккаунта: /pisma/otpiska рассыльщика. */
export function pismaOtpiskaHref(apiDomain, email, podpis) {
  return `https://${apiDomain}/pisma/otpiska?e=${encodeURIComponent(email)}&t=${encodeURIComponent(podpis)}`;
}

/* ── Серия ─────────────────────────────────────────────────────── */

/** Тексты писем 2–7. uchenik — для тех, кто в форме выбрал «Ученик». */
function soderzhanieSerii(nomer, uchenik) {
  switch (nomer) {
    case 2:
      return uchenik
        ? {
            tema: "Вариант под себя — за 2 минуты",
            abzacy: [
              "Вчера я прислала вам вариант. Сегодня — фокус посильнее: как собрать вариант ровно под себя.",
              "Открываете «Собрать вариант», оставляете темы, которые хотите добить, — и жмёте «Сформировать». Всё. Каждый раз новые числа, так что ответ не подсмотришь, даже если очень хочется.",
              "Лист с ответами и решениями — тоже там. Договоримся: открываете его после, а не во время. Я узнаю.",
            ],
            knopka: { tekst: "Собрать вариант", adres: ADRESA_PISEM.variant },
          }
        : {
            tema: "Вариант под свою группу — за 2 минуты",
            abzacy: [
              "Вчера я прислала вам вариант. Сегодня — фокус посильнее: как собрать такой же, но под свою группу.",
              "Открываете «Собрать вариант», выключаете темы, которые ещё не прошли, — и жмёте «Сформировать». Всё. Хотите, чтобы списать было не у кого, — поставьте пять вариантов: у соседей по парте одни и те же прототипы, но разные числа. А лист ответов при этом один.",
              "Кофе остыть не успеет. Проверено на мне.",
            ],
            knopka: { tekst: "Собрать вариант", adres: ADRESA_PISEM.variant },
          };
    case 3:
      return {
        tema: "Лист учителя: ответы сразу и решения по шагам",
        abzacy: [
          "Признаюсь: лист учителя — моя любимая часть сайта.",
          "Сверху — таблица ответов на весь вариант: проверять работу можно, не перелистывая. А дальше — решения по шагам. Не «ответ 98, очевидно», а как я объясняю у доски: что видим, что из этого следует, что получаем.",
          uchenik
            ? "Решили вариант — откройте лист и разберите каждую ошибку. Это полезнее, чем решить ещё три варианта вслепую."
            : "Раздали ученикам после работы — и разбор ошибок наполовину сделан без вас.",
        ],
        knopka: {
          tekst: "Собрать вариант с листом учителя",
          adres: ADRESA_PISEM.variant,
        },
      };
    case 4:
      return {
        tema: "Пирамида, которую можно покрутить",
        abzacy: [
          "Пирамида на доске всегда плоская. На сайте — нет: чертежи к стереометрии крутятся мышкой или пальцем, и сразу видно, где у сечения та самая невидимая грань.",
          "А тренажёр с подсказками не выдаёт ответ, а задаёт вопрос к следующему шагу — как я на уроке. Застрял — подсказка ведёт, а не решает за тебя.",
          "Покрутите — это залипательно. Предупреждаю честно.",
        ],
        knopka: {
          tekst: "Покрутить пирамиду",
          adres: ADRESA_PISEM.stereometriya,
        },
      };
    case 5:
      return {
        tema: "Сколько стоит — и как вернуть деньги",
        abzacy: [
          "Обещала говорить честно — говорю.",
          `Генераторы ${BESPLATNYE_GENERATORY} бесплатны навсегда, без счётчиков. Всё остальное — ${rub(TSENY.d30)} за 30 дней или ${rub(TSENY.ege)} сразу до ЕГЭ. Второе выгоднее: помесячно до экзамена вышло бы почти вдвое дороже.`,
          VOZVRAT_7_DNEY,
          "Автопродления нет. Я не люблю подписки, которые сами списывают деньги, и вам такую не подсуну.",
        ],
        knopka: { tekst: "Посмотреть тарифы", adres: ADRESA_PISEM.tarify },
      };
    case 6:
      return {
        tema: "«Дорого», «сам сделаю» и «а базовая?»",
        abzacy: [
          "Три вопроса, которые мне задают чаще всего. Отвечаю коротко.",
          `«Дорого». ${rub(TSENY.ege)} за весь сезон до ЕГЭ — это меньше одного занятия у репетитора. А вечера, которые уходят на подбор задач и ответов, вообще бесценны.`,
          "«Сам сделаю». Конечно, сделаете — я тоже делала так годами. Вопрос только в том, сколько вечеров. Генератор собирает вариант с решениями за минуту, а вы за это время… ну, например, спите.",
          "«А базовая?». Базовая математика на сайте открыта бесплатно и продаваться не будет. Профиль — платно, база — нет. Так честно.",
        ],
        knopka: { tekst: "Выбрать тариф", adres: ADRESA_PISEM.tarify },
      };
    case 7:
      return {
        tema: "Последнее письмо (честно)",
        abzacy: [
          "Это последнее письмо серии — дальше не буду мешать.",
          `Если генератор пригодится — он здесь, а бесплатные ${BESPLATNYE_GENERATORY} никуда не денутся. Разборы задач и новые варианты я выкладываю в Telegram-канале: ${TELEGRAM_KANAL}`,
          "Спасибо, что дочитали до седьмого письма. Правда. Это редкость.",
        ],
        knopka: { tekst: "Собрать вариант", adres: ADRESA_PISEM.variant },
      };
    default:
      return null;
  }
}

/** Письмо серии. r — строка lead_seriya_zabrat: { id, email, rol, nomer, otpiska_t }. */
export function pismoSerii(r, cfg) {
  const s = soderzhanieSerii(Number(r.nomer), r.rol === "uchenik");
  if (s === null) return null;
  const otpiska = lidOtpiskaHref(cfg.apiDomain, r.id, r.otpiska_t);
  return mime(
    {
      tema: `${s.tema} — Будет на ЕГЭ`,
      abzacy: s.abzacy,
      knopka: {
        tekst: s.knopka.tekst,
        href: sMetkami(cfg.sayt, s.knopka.adres, "seriya", r.nomer),
      },
    },
    {
      pochemu:
        "Письмо пришло, потому что этот адрес оставили в форме на budetege.ru и согласились получать письма о подготовке к ЕГЭ. Отписаться — в один клик, ссылка ниже.",
      nastroyki: null,
      otpiska,
    },
    { to: r.email, id: `seriya-${r.id}-${r.nomer}`, otpiska },
    cfg,
  );
}

/* ── Разовые ───────────────────────────────────────────────────── */

const PODVAL_AKKAUNT =
  "Письмо пришло, потому что этот адрес — от аккаунта на budetege.ru. Отписаться от таких писем — в один клик, ссылка ниже.";

/** Брошенный чекаут, через сутки. r — строка oplata_napominaniya2_zabrat (+ podpis). */
export function pismoChekaut24(r, cfg) {
  const otpiska = pismaOtpiskaHref(cfg.apiDomain, r.email, r.podpis);
  const href = oplataHref(cfg.sayt, r.srok).replace(
    "utm_campaign=oplata-1ch",
    "utm_campaign=oplata-24ch",
  );
  return mime(
    {
      tema: "Тариф всё ещё ждёт — Будет на ЕГЭ",
      abzacy: [
        `Вчера вы начали оплату тарифа «${TARIF_IMYA[r.tarif] ?? "Ученик"}», ${SROK_IMYA[r.srok] ?? SROK_IMYA.d30} — ${rub(r.summa)}, но не закончили. Деньги не списаны.`,
        "Это последнее напоминание, больше не побеспокою. Тариф и срок уже выбраны — вернуться можно одной кнопкой.",
        VOZVRAT_7_DNEY,
      ],
      knopka: { tekst: "Вернуться к оплате", href },
    },
    { pochemu: PODVAL_AKKAUNT, nastroyki: null, otpiska },
    { to: r.email, id: `chekaut24-${r.inv}`, otpiska },
    cfg,
  );
}

/** Пробная генерация потрачена. r — строка probnaya_zabrat. */
export function pismoProbnaya(r, cfg) {
  const otpiska = pismaOtpiskaHref(cfg.apiDomain, r.email, r.podpis);
  const nomer = /^\d{1,2}$/.test(String(r.nomer ?? "")) ? ` №${r.nomer}` : "";
  return mime(
    {
      tema: "Пробная генерация потрачена — что дальше",
      abzacy: [
        `Вы попробовали генератор${nomer} — надеюсь, лист учителя не разочаровал.`,
        `Пробная генерация в каждом платном генераторе одна, дальше — по тарифу: ${rub(TSENY.d30)} за 30 дней или ${rub(TSENY.ege)} до ЕГЭ. Но не всё платно: генераторы ${BESPLATNYE_GENERATORY} открыты навсегда, без ограничений.`,
        VOZVRAT_7_DNEY,
      ],
      knopka: {
        tekst: "Посмотреть тарифы",
        href: sMetkami(
          cfg.sayt,
          ADRESA_PISEM.tarify,
          "napominanie",
          "probnaya",
        ),
      },
    },
    { pochemu: PODVAL_AKKAUNT, nastroyki: null, otpiska },
    { to: r.email, id: `probnaya-${r.user_id}`, otpiska },
    cfg,
  );
}

/** Последний день доступа (включительно) — по Москве. */
function poslednijDen(konets) {
  return new Date(new Date(konets).getTime() - 1).toLocaleDateString("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "numeric",
    month: "long",
  });
}

/** За 3 дня до конца 30 дней. r — строка konets_zabrat. */
export function pismoKonets(r, cfg) {
  const otpiska = pismaOtpiskaHref(cfg.apiDomain, r.email, r.podpis);
  return mime(
    {
      tema: "Через 3 дня тариф закончится — Будет на ЕГЭ",
      abzacy: [
        `Ваш тариф «${TARIF_IMYA[r.tarif] ?? "Ученик"}» действует до ${poslednijDen(r.konets)} включительно.`,
        "Автопродления нет — сама я ничего не спишу. Хотите продолжить — продлите: новый срок добавится к текущему, ни дня не пропадёт.",
        `Если готовитесь до самого экзамена, выгоднее сразу «До ЕГЭ» — ${rub(TSENY.ege)} за весь сезон.`,
      ],
      knopka: {
        tekst: "Продлить",
        href: sMetkami(
          cfg.sayt,
          ADRESA_PISEM.tarify,
          "napominanie",
          "konets-3d",
        ),
      },
    },
    {
      pochemu:
        "Письмо пришло, потому что на этом аккаунте budetege.ru оплачен тариф. Отписаться от таких писем — в один клик, ссылка ниже.",
      nastroyki: null,
      otpiska,
    },
    { to: r.email, id: `konets-${r.dostup_id}`, otpiska },
    cfg,
  );
}
