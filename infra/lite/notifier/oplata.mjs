/**
 * Оплата через Robokassa (docs/tarify-oplata.md, шаг 2).
 *
 *   POST /oplata/sozdat  — сайт, вошедший человек (его токен в
 *        Authorization): база создаёт счёт по роли и цене базы
 *        (oplata_sozdat), здесь ссылка подписывается паролем 1 и
 *        возвращается {url} — браузер уходит в Robokassa. В теле —
 *        срок и редакция оферты, которую человек принял галочкой
 *        («ДД.ММ.ГГГГ»), и по желанию промокод — скидку считает база.
 *        Акцепт (редакция, время, IP) пишется в
 *        offer_acceptances (oferta_akcept — только service_role). Не
 *        записался акцепт — ссылки на оплату нет.
 *   POST /oplata/result  — Result URL: Robokassa сообщает об оплате.
 *        Подпись проверяется паролем 2, платёж проводится в базе
 *        (oplata_provesti — только service_role), ответ «OK<InvId>».
 *
 * Пароли и логин магазина — из окружения (GitHub Secrets → .env на
 * сервере), в код и журнал не попадают. Без них оба адреса отвечают 503.
 */

import crypto from "node:crypto";
import net from "node:net";

const KASSA = "https://auth.robokassa.ru/Merchant/Index.aspx";

export function nastroykiOplaty(env = process.env) {
  return {
    // Пробел или перевод строки при вставке пароля с телефона ломает
    // подпись (ошибка 29 Robokassa) — обрезаем.
    login: (env.ROBOKASSA_LOGIN || "").trim(),
    pass1: (env.ROBOKASSA_PASS1 || "").trim(),
    pass2: (env.ROBOKASSA_PASS2 || "").trim(),
    test: env.ROBOKASSA_TEST === "1",
  };
}

export const oplataEst = (o) =>
  o.login !== "" && o.pass1 !== "" && o.pass2 !== "";

/** Подпись Robokassa: SHA-256 в шестнадцатеричном виде (алгоритм в настройках магазина — SHA256). */
export const hesh = (s) =>
  crypto.createHash("sha256").update(s, "utf8").digest("hex");

/** Сумма в виде, который Robokassa примет и вернёт: «390.00». */
export const summaStr = (n) => Number(n).toFixed(2);

/** IP человека: первый адрес из X-Forwarded-For (его ставит Caddy), иначе сокет. */
export function ipKlienta(req) {
  const xff = String(req.headers["x-forwarded-for"] ?? "")
    .split(",")[0]
    .trim();
  const ip = xff || req.socket?.remoteAddress || "";
  const chistyy = ip.replace(/^::ffff:/, "");
  return net.isIP(chistyy) ? chistyy : null;
}

const NAZVANIE = { uchenik: "Ученик", repetitor: "Учитель" };
const SROK = { d30: "30 дней", ege: "до ЕГЭ" };

/**
 * Описание и название позиции чека. Robokassa просит «без
 * спецсимволов» — поэтому без кавычек «» и двоеточия.
 */
export function opisanie(tarif, srok) {
  return `Будет на ЕГЭ, тариф ${NAZVANIE[tarif] ?? tarif}, ${SROK[srok] ?? srok}`;
}

/**
 * URL-кодирование как у PHP urlencode — так кодируют Receipt примеры
 * Robokassa: пробел — «+», ! ' ( ) * ~ — процентами. С ним подпись
 * совпадает и когда Robokassa берёт Receipt как пришёл, и когда
 * перекодирует его сама.
 */
export function urlencodePhp(s) {
  return encodeURIComponent(s)
    .replace(
      /[!'()*~]/g,
      (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
    )
    .replace(/%20/g, "+");
}

/**
 * Ссылка на оплату. Чек (54-ФЗ, у самозанятой — «Робочеки СМЗ»):
 * одна позиция — услуга доступа. Receipt участвует в подписи
 * URL-кодированным один раз, а в адресе — дважды (так требует Robokassa).
 */
export function ssylkaOplaty(o, { inv, summa, tarif, srok, email }) {
  const out = summaStr(summa);
  const nazv = opisanie(tarif, srok);
  const receipt = urlencodePhp(
    JSON.stringify({
      items: [
        {
          name: nazv.slice(0, 128),
          quantity: 1,
          sum: Number(out),
          payment_method: "full_payment",
          payment_object: "service",
          tax: "none",
        },
      ],
    }),
  );
  const podpis = hesh(`${o.login}:${out}:${inv}:${receipt}:${o.pass1}`);
  const p = new URLSearchParams({
    MerchantLogin: o.login,
    OutSum: out,
    InvId: String(inv),
    Description: nazv.slice(0, 100),
    SignatureValue: podpis,
    Culture: "ru",
    Encoding: "utf-8",
  });
  if (email) p.set("Email", email);
  if (o.test) p.set("IsTest", "1");
  // Receipt — дважды закодированным: URLSearchParams кодирует ещё раз.
  p.set("Receipt", receipt);
  return `${KASSA}?${p.toString()}`;
}

/** Подпись уведомления об оплате (Result URL): OutSum:InvId:Пароль2[:Shp_…]. */
export function podpisRezultataVerna(o, pole) {
  const out = pole.get("OutSum") ?? "";
  const inv = pole.get("InvId") ?? "";
  const prishla = (pole.get("SignatureValue") ?? "").toLowerCase();
  const shp = [...pole.keys()]
    .filter((k) => k.startsWith("Shp_"))
    .sort()
    .map((k) => `${k}=${pole.get(k)}`);
  const ozhidali = hesh([out, inv, o.pass2, ...shp].join(":"));
  if (prishla.length !== ozhidali.length) return false;
  return crypto.timingSafeEqual(Buffer.from(prishla), Buffer.from(ozhidali));
}

async function telo(req, maks = 16384) {
  let s = "";
  for await (const chunk of req) {
    s += chunk;
    if (s.length > maks)
      throw Object.assign(new Error("too_large"), { status: 413 });
  }
  return s;
}

/** Вызов функции базы от имени человека — его токеном (права и роль решает база). */
async function rpcKak(cfg, token, imya, args) {
  const r = await fetch(`${cfg.rest}/rpc/${imya}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(30000),
  });
  const tekst = await r.text();
  let dannye = null;
  try {
    dannye = tekst === "" ? null : JSON.parse(tekst);
  } catch {
    dannye = tekst;
  }
  if (!r.ok) {
    const kod =
      /^([a-z_]+)/.exec(String(dannye?.message ?? ""))?.[1] ?? "oshibka";
    throw Object.assign(new Error(kod), { status: r.status });
  }
  return dannye;
}

/**
 * Обработчик /oplata/*. Возвращает true, если адрес его.
 * rpc — вызов базы ключом service_role (notifier.mjs).
 */
export async function oplata(
  req,
  res,
  url,
  cfg,
  rpc,
  log,
  o = nastroykiOplaty(),
) {
  if (!url.pathname.startsWith("/oplata/")) return false;
  // Адрес и со слешем на конце, и без: в настройках магазина Robokassa
  // Result URL легко вписать как …/oplata/result/ — без этого уведомление
  // об оплате получало 404, и доступ не включался.
  const put =
    url.pathname.length > 8 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  const json = (kod, dannye) => {
    res.writeHead(kod, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(dannye));
  };
  const tekst = (kod, s) => {
    res.writeHead(kod, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(s);
  };

  if (put === "/oplata/sozdat") {
    if (req.method !== "POST") return (json(405, { error: "method" }), true);
    if (!oplataEst(o))
      return (json(503, { error: "oplata_ne_nastroena" }), true);
    const token = /^Bearer\s+(\S+)$/i.exec(
      req.headers.authorization ?? "",
    )?.[1];
    if (!token) return (json(401, { error: "not_signed_in" }), true);
    let srok, oferta, promokod;
    try {
      ({ srok, oferta, promokod } = JSON.parse((await telo(req)) || "{}"));
    } catch {
      return (json(400, { error: "bad_request" }), true);
    }
    // Промокод — по желанию; проверяет и применяет база (oplata_sozdat).
    if (
      promokod !== undefined &&
      promokod !== null &&
      (typeof promokod !== "string" || promokod.length > 64)
    )
      return (json(400, { error: "promokod_net" }), true);
    const kod = typeof promokod === "string" ? promokod.trim() : "";
    if (srok !== "d30" && srok !== "ege")
      return (json(400, { error: "srok_neizvesten" }), true);
    if (typeof oferta !== "string" || !/^\d{2}\.\d{2}\.\d{4}$/.test(oferta))
      return (json(400, { error: "oferta_ne_prinyata" }), true);
    try {
      const schet = await rpcKak(
        cfg,
        token,
        "oplata_sozdat",
        kod === "" ? { p_srok: srok } : { p_srok: srok, p_promokod: kod },
      );
      try {
        await rpc(cfg, "oferta_akcept", {
          p_inv: schet.inv,
          p_versiya: oferta,
          p_ip: ipKlienta(req),
        });
      } catch (e) {
        log(`счёт ${schet.inv}: акцепт оферты не записан: ${e.message}`);
        return (json(503, { error: "akcept_ne_zapisan" }), true);
      }
      log(
        `счёт ${schet.inv}: ${schet.tarif}, ${schet.srok}, ${summaStr(schet.summa)}` +
          `${schet.promokod ? `, код ${schet.promokod}` : ""}, оферта ${oferta}`,
      );
      return (json(200, { url: ssylkaOplaty(o, schet), inv: schet.inv }), true);
    } catch (e) {
      const kod =
        e.status === 401 || e.status === 403
          ? 401
          : e.status >= 500
            ? 503
            : 400;
      return (json(kod, { error: e.message }), true);
    }
  }

  if (put === "/oplata/result") {
    if (req.method !== "POST" && req.method !== "GET")
      return (tekst(405, "method"), true);
    if (!oplataEst(o)) return (tekst(503, "not configured"), true);
    let pole;
    try {
      pole =
        req.method === "POST"
          ? new URLSearchParams(await telo(req))
          : url.searchParams;
    } catch {
      return (tekst(400, "bad request"), true);
    }
    const inv = pole.get("InvId") ?? "";
    if (!/^\d{1,18}$/.test(inv) || !podpisRezultataVerna(o, pole)) {
      log(`оплата: неверная подпись (InvId ${inv.slice(0, 20)})`);
      return (tekst(400, "bad sign"), true);
    }
    try {
      const r = await rpc(cfg, "oplata_provesti", {
        p_inv: Number(inv),
        p_summa: Number(pole.get("OutSum")),
      });
      log(`оплата ${inv}: ${r?.povtor ? "повтор уведомления" : "проведена"}`);
      return (tekst(200, `OK${inv}`), true);
    } catch (e) {
      log(`оплата ${inv} не проведена: ${e.message}`);
      // 5xx — Robokassa повторит уведомление позже.
      return (tekst(e.status === 400 ? 400 : 503, "error"), true);
    }
  }

  return (tekst(404, "not found"), true);
}

/* ── Сверка с Robokassa (миграция …_oplata_sverka.sql) ─────────────── */

const SOSTOYANIE =
  "https://auth.robokassa.ru/Merchant/WebService/Service.asmx/OpStateExt";

/**
 * Состояние счёта в Robokassa (OpStateExt, подпись логин:InvId:Пароль2).
 * Возвращает { rezultat, sostoyanie }: rezultat 0 — ответ есть, 3 — такой
 * операции нет (человек не дошёл до оплаты); sostoyanie 100 — оплачено.
 */
export async function sostoyanieScheta(o, inv, fetchFn = fetch) {
  const q = new URLSearchParams({
    MerchantLogin: o.login,
    InvoiceID: String(inv),
    Signature: hesh(`${o.login}:${inv}:${o.pass2}`),
  });
  const r = await fetchFn(`${SOSTOYANIE}?${q}`, {
    signal: AbortSignal.timeout(20000),
  });
  const xml = await r.text();
  const kod = (teg) =>
    Number(
      new RegExp(`<${teg}>\\s*<Code>(\\d+)</Code>`).exec(xml)?.[1] ?? NaN,
    );
  return { rezultat: kod("Result"), sostoyanie: kod("State") };
}

/**
 * Проход сверки: неоплаченные счета последних 7 дней (база сама решает,
 * какие пора спросить), оплаченные в Robokassa — провести. Страховка на
 * случай, если уведомление на Result URL не дошло.
 */
export async function prohodSverka(
  cfg,
  rpc,
  log,
  o = nastroykiOplaty(),
  fetchFn = fetch,
) {
  const itog = { provereno: 0, provedeno: 0, oshibki: 0 };
  if (!oplataEst(o)) return itog;
  let pachka;
  try {
    pachka = (await rpc(cfg, "oplata_na_sverku", { p_limit: 20 })) ?? [];
  } catch (e) {
    // До миграции функции нет — тихо пропускаем.
    if (e.status === 404) return itog;
    throw e;
  }
  for (const s of pachka) {
    itog.provereno += 1;
    let st;
    try {
      st = await sostoyanieScheta(o, s.inv, fetchFn);
    } catch (e) {
      itog.oshibki += 1;
      log(`сверка ${s.inv}: Robokassa не ответила: ${e.message}`);
      continue;
    }
    if (st.rezultat !== 0 && st.rezultat !== 3) {
      itog.oshibki += 1;
      log(`сверка ${s.inv}: ответ Robokassa с кодом ${st.rezultat}`);
      continue;
    }
    if (st.sostoyanie !== 100) continue;
    try {
      const r = await rpc(cfg, "oplata_provesti", {
        p_inv: Number(s.inv),
        p_summa: Number(s.summa),
      });
      if (!r?.povtor) itog.provedeno += 1;
      log(`сверка ${s.inv}: оплачен в Robokassa — ${r?.povtor ? "уже проведён" : "проведён"}`);
    } catch (e) {
      itog.oshibki += 1;
      log(`сверка ${s.inv}: не проведён: ${e.message}`);
    }
  }
  return itog;
}
