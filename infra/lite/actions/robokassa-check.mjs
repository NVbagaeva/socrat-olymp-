#!/usr/bin/env node
/**
 * «Сервер: проверить Robokassa» — почему ссылка на оплату даёт ошибку.
 * Берёт логин и пароли из того же окружения server, что и «Развернуть»,
 * собирает ссылки на 1 ₽ несколькими способами и открывает их на
 * auth.robokassa.ru. Печатает только коды ответа — ни паролей, ни подписей.
 *
 *   26 — магазин с таким логином не найден или не активирован;
 *   29 — подпись не совпала (не тот Пароль #1, не тот алгоритм) или
 *        магазин не допущен к приёму платежей.
 */
import { hesh, nastroykiOplaty, ssylkaOplaty } from "../notifier/oplata.mjs";

const o = nastroykiOplaty();
const say = (s) => console.log(s);
const syroy = process.env.ROBOKASSA_PASS1 ?? "";

say("Настройки (без значений):");
say(`  логин: «${o.login}» (${o.login.length} симв.)`);
say(`  Пароль #1: ${o.pass1.length} симв., пробелы по краям: ${syroy !== syroy.trim() ? "да (обрезаются)" : "нет"}, только латиница и цифры: ${/^[A-Za-z0-9]+$/.test(o.pass1) ? "да" : "НЕТ"}`);
say(`  Пароль #2: ${o.pass2.length} симв.`);
say(`  Пароль #1 совпадает с #2: ${o.pass1 !== "" && o.pass1 === o.pass2 ? "ДА — так быть не должно" : "нет"}`);
say(`  тестовый режим (ROBOKASSA_TEST): ${o.test ? "включён" : "выключен"}`);
if (o.login === "" || o.pass1 === "") {
  say("ПРОБЛЕМА: логина или Пароля #1 нет в окружении server.");
  process.exit(1);
}

const inv = 900000000 + Math.floor(Math.random() * 99999999);
const KASSA = "https://auth.robokassa.ru/Merchant/Index.aspx";

function bezCheka(test) {
  const out = "1.00";
  const p = new URLSearchParams({
    MerchantLogin: o.login,
    OutSum: out,
    InvId: String(inv),
    Description: "Проверка",
    SignatureValue: hesh(`${o.login}:${out}:${inv}:${o.pass1}`),
    Culture: "ru",
  });
  if (test) p.set("IsTest", "1");
  return `${KASSA}?${p}`;
}

async function otvet(url) {
  try {
    const r = await fetch(url, { redirect: "follow" });
    const html = await r.text();
    const m = html.match(/"error":\{[^}]*"code":(\d+)/);
    if (m) return `ошибка ${m[1]}`;
    return `ошибки нет (HTTP ${r.status}) — форма оплаты открылась`;
  } catch (e) {
    return `не удалось открыть: ${e.message}`;
  }
}

const proverki = [
  ["Как на сайте (с чеком)", ssylkaOplaty({ ...o, test: false }, { inv, summa: 1, tarif: "uchenik", srok: "d30", email: "" })],
  ["Без чека", bezCheka(false)],
  ["Без чека, тестовый платёж", bezCheka(true)],
  ["Заведомо неверная подпись", bezCheka(false).replace(/SignatureValue=[0-9a-f]+/, "SignatureValue=00")],
];

say("");
say("Ответ Robokassa:");
for (const [imya, url] of proverki) say(`  ${imya}: ${await otvet(url)}`);
