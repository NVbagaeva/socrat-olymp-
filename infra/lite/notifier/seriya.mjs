/**
 * Письма по расписанию (миграция …_pisma.sql, docs/pisma.md): приветственная
 * цепочка после лид-магнита (письма 2–4; письмо 1 — сам вариант, pismoLid в
 * pisma.mjs; тексты всех четырёх — privetstvie.mjs),
 * второе напоминание о брошенном чекауте, «пробная потрачена», «тариф
 * кончается через 3 дня».
 *
 * Голос — автора, от первого лица, без «мы». Каждое письмо — одна мысль
 * и одна кнопка. В каждом — отписка в один клик (List-Unsubscribe).
 * Ссылки на сайт — с метками: серия — utm_source=email, utm_medium=seriya,
 * utm_campaign=<номер письма>; разовые — utm_medium=napominanie.
 */

import { PRIVETSTVIE } from "./privetstvie.mjs";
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
  uchitelyu: "/dlya-uchitelya/",
  ...Object.fromEntries(
    Object.entries(PRIVETSTVIE)
      .filter(([, p]) => p.knopka.adres !== undefined)
      .map(([n, p]) => [`privetstvie${n}`, p.knopka.adres]),
  ),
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

/* ── Приветственная цепочка ────────────────────────────────────── */

/** Подстановки для текстов цепочки (privetstvie.mjs). */
const PODSTANOVKI = {
  telegram: TELEGRAM_KANAL,
  besplatnye: BESPLATNYE_GENERATORY,
  mesyac: rub(TSENY.d30),
  doEge: rub(TSENY.ege),
  vozvrat: VOZVRAT_7_DNEY,
};

/** Содержание письма n (2–4) или null: нет такого или текст не готов. */
function soderzhanieSerii(nomer, uchenik) {
  if (nomer < 2) return null;
  const P = PRIVETSTVIE[nomer];
  if (P === undefined || P.gotovo !== true) return null;
  return { tema: P.tema, abzacy: P.abzacy(!uchenik, PODSTANOVKI), knopka: P.knopka };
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
