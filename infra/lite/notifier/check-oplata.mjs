#!/usr/bin/env node
/**
 * Проверка сервера оплаты (oplata.mjs, docs/tarify-oplata.md) без
 * Robokassa и без базы: поддельный PostgREST на 127.0.0.1.
 *
 *   node infra/lite/notifier/check-oplata.mjs
 *
 * Ссылка на оплату: подпись логин:сумма:InvId:Receipt:пароль1, Receipt в
 * адресе закодирован дважды, тестовый режим, почта для чека. Result URL:
 * верная подпись паролем 2 проводит платёж и отвечает OK<InvId>, неверная
 * и подпись паролем 1 — 400, база не вызывается. Создание счёта — токеном
 * вошедшего, без токена 401; без паролей оба адреса — 503.
 */

import assert from "node:assert/strict";
import http from "node:http";
import { obrabotchik } from "./notifier.mjs";
import {
  hesh,
  opisanie,
  podpisRezultataVerna,
  ssylkaOplaty,
  urlencodePhp,
  nastroykiOplaty,
  prohodSverka,
  sostoyanieScheta,
  summaStr,
} from "./oplata.mjs";

let n = 0;
const ok = (name, fn) =>
  Promise.resolve()
    .then(fn)
    .then(
      () => {
        n += 1;
      },
      (e) => {
        console.error(`✗ ${name}\n  ${e.stack ?? e}`);
        process.exitCode = 1;
      },
    );

const O = {
  login: "budetege",
  pass1: "parol-odin",
  pass2: "parol-dva",
  test: true,
};

await ok("ссылка на оплату", () => {
  const url = new URL(
    ssylkaOplaty(O, {
      inv: 42,
      summa: 390,
      tarif: "uchenik",
      srok: "d30",
      email: "a@x.ru",
    }),
  );
  assert.equal(
    url.origin + url.pathname,
    "https://auth.robokassa.ru/Merchant/Index.aspx",
  );
  const p = url.searchParams;
  assert.equal(p.get("MerchantLogin"), "budetege");
  assert.equal(p.get("OutSum"), "390.00");
  assert.equal(p.get("InvId"), "42");
  assert.equal(p.get("IsTest"), "1");
  assert.equal(p.get("Email"), "a@x.ru");
  assert.equal(p.get("Description"), "Будет на ЕГЭ, тариф Ученик, 30 дней");
  assert.ok(!/[«»:]/.test(p.get("Description")), "в описании спецсимволы");
  // searchParams раскодировал один раз: остался один слой кодирования.
  const receipt = p.get("Receipt");
  assert.match(receipt, /^%7B/);
  // Как PHP urlencode: пробел — «+», без «%20».
  assert.ok(receipt.includes("+") && !receipt.includes("%20"), receipt);
  const chek = JSON.parse(decodeURIComponent(receipt.replace(/\+/g, " ")));
  assert.deepEqual(chek.items, [
    {
      name: "Будет на ЕГЭ, тариф Ученик, 30 дней",
      quantity: 1,
      sum: 390,
      payment_method: "full_payment",
      payment_object: "service",
      tax: "none",
    },
  ]);
  assert.equal(
    p.get("SignatureValue"),
    hesh(`budetege:390.00:42:${receipt}:parol-odin`),
  );
  assert.match(p.get("SignatureValue"), /^[0-9a-f]{64}$/);
  // Без тестового режима — без IsTest.
  const boevaya = new URL(
    ssylkaOplaty(
      { ...O, test: false },
      { inv: 1, summa: 4990, tarif: "repetitor", srok: "ege" },
    ),
  );
  assert.equal(boevaya.searchParams.get("IsTest"), null);
  assert.equal(boevaya.searchParams.get("OutSum"), "4990.00");
  assert.equal(
    opisanie("repetitor", "ege"),
    "Будет на ЕГЭ, тариф Учитель, до ЕГЭ",
  );
  assert.equal(summaStr("1290.5"), "1290.50");
  // Пароль с пробелом или переводом строки после вставки — обрезан.
  const n = nastroykiOplaty({
    ROBOKASSA_LOGIN: " budetege\n",
    ROBOKASSA_PASS1: "abc \n",
    ROBOKASSA_PASS2: "\tdef",
  });
  assert.deepEqual([n.login, n.pass1, n.pass2], ["budetege", "abc", "def"]);
  assert.equal(urlencodePhp("a b!'()*~-_.«"), "a+b%21%27%28%29%2A%7E-_.%C2%AB");
});

await ok("подпись уведомления", () => {
  const pole = (sig, extra = {}) =>
    new URLSearchParams({
      OutSum: "390.000000",
      InvId: "42",
      SignatureValue: sig,
      ...extra,
    });
  assert.equal(
    podpisRezultataVerna(O, pole(hesh("390.000000:42:parol-dva"))),
    true,
  );
  assert.equal(
    podpisRezultataVerna(
      O,
      pole(hesh("390.000000:42:parol-dva").toUpperCase()),
    ),
    true,
  );
  assert.equal(
    podpisRezultataVerna(O, pole(hesh("390.000000:42:parol-odin"))),
    false,
  );
  assert.equal(
    podpisRezultataVerna(O, pole(hesh("390.000000:43:parol-dva"))),
    false,
  );
  assert.equal(podpisRezultataVerna(O, pole("")), false);
  assert.equal(podpisRezultataVerna(O, pole("zz")), false);
  // Параметры Shp_ — в подписи по алфавиту.
  assert.equal(
    podpisRezultataVerna(
      O,
      pole(hesh("390.000000:42:parol-dva:Shp_a=1:Shp_b=2"), {
        Shp_b: "2",
        Shp_a: "1",
      }),
    ),
    true,
  );
});

/* ── Обработчик целиком: поддельный PostgREST ─────────────────── */

function restServer() {
  const st = { vyzovy: [] };
  const server = http.createServer(async (req, res) => {
    let s = "";
    for await (const c of req) s += c;
    const imya = req.url.replace("/rpc/", "");
    st.vyzovy.push({
      imya,
      args: JSON.parse(s || "{}"),
      auth: req.headers.authorization,
    });
    const json = (kod, d) => {
      res.writeHead(kod, { "Content-Type": "application/json" });
      res.end(JSON.stringify(d));
    };
    if (imya === "oplata_sozdat") {
      if (req.headers.authorization !== "Bearer token-uchenika")
        return json(401, { message: "JWT expired" });
      return json(200, {
        inv: 7,
        summa: 390,
        tarif: "uchenik",
        srok: "d30",
        email: "a@x.ru",
      });
    }
    if (imya === "oferta_akcept") {
      if (st.akceptLomaem) return json(503, { message: "db down" });
      return json(200, 1);
    }
    if (imya === "oplata_provesti") {
      if (st.lomaem) return json(503, { message: "db down" });
      return json(200, {
        ok: true,
        povtor: st.vyzovy.filter((v) => v.imya === imya).length > 1,
      });
    }
    json(404, { message: "no" });
  });
  return new Promise((r) =>
    server.listen(0, "127.0.0.1", () =>
      r({ server, st, port: server.address().port }),
    ),
  );
}

const rs = await restServer();
const cfg = (oplata) => ({
  rest: `http://127.0.0.1:${rs.port}`,
  klyuch: "service-key",
  sayt: "https://budetege.ru",
  oplata,
});
const zapusk = (c) =>
  new Promise((r) => {
    const s = http.createServer(obrabotchik(c, { posledniyUspeh: Date.now() }));
    s.listen(0, "127.0.0.1", () =>
      r({ s, H: `http://127.0.0.1:${s.address().port}` }),
    );
  });
const { s: hs, H } = await zapusk(cfg(O));
const { s: hsPusto, H: Hpusto } = await zapusk(
  cfg({ login: "", pass1: "", pass2: "", test: false }),
);

await ok("создание счёта", async () => {
  const bez = await fetch(`${H}/oplata/sozdat`, {
    method: "POST",
    body: '{"srok":"d30"}',
  });
  assert.equal(bez.status, 401);
  const chuzhoy = await fetch(`${H}/oplata/sozdat`, {
    method: "POST",
    headers: { Authorization: "Bearer drugoy" },
    body: '{"srok":"d30","oferta":"02.12.2026"}',
  });
  assert.equal(chuzhoy.status, 401);
  const plohoy = await fetch(`${H}/oplata/sozdat`, {
    method: "POST",
    headers: { Authorization: "Bearer token-uchenika" },
    body: '{"srok":"god","oferta":"02.12.2026"}',
  });
  assert.equal(plohoy.status, 400);
  // Без принятой оферты счёта нет — и база не вызвана.
  const bylo = rs.st.vyzovy.length;
  for (const telo of [
    '{"srok":"d30"}',
    '{"srok":"d30","oferta":"2 декабря"}',
    '{"srok":"d30","oferta":1}',
  ]) {
    const bezOferty = await fetch(`${H}/oplata/sozdat`, {
      method: "POST",
      headers: { Authorization: "Bearer token-uchenika" },
      body: telo,
    });
    assert.equal(bezOferty.status, 400);
    assert.equal((await bezOferty.json()).error, "oferta_ne_prinyata");
  }
  assert.equal(rs.st.vyzovy.length, bylo, "без оферты база вызвана");
  const r = await fetch(`${H}/oplata/sozdat`, {
    method: "POST",
    headers: {
      Authorization: "Bearer token-uchenika",
      "X-Forwarded-For": "203.0.113.5, 10.0.0.1",
    },
    body: '{"srok":"d30","oferta":"02.12.2026"}',
  });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.inv, 7);
  assert.equal(new URL(d.url).searchParams.get("InvId"), "7");
  // Счёт создаётся токеном человека, а не ключом сервера.
  const v = rs.st.vyzovy.filter((x) => x.imya === "oplata_sozdat").at(-1);
  assert.equal(v.auth, "Bearer token-uchenika");
  assert.deepEqual(v.args, { p_srok: "d30" });
  // Акцепт — ключом сервера: счёт, редакция, IP человека.
  const a = rs.st.vyzovy.filter((x) => x.imya === "oferta_akcept").at(-1);
  assert.equal(a.auth, "Bearer service-key");
  assert.deepEqual(a.args, {
    p_inv: 7,
    p_versiya: "02.12.2026",
    p_ip: "203.0.113.5",
  });
  // Акцепт не записался — ссылки на оплату нет.
  rs.st.akceptLomaem = true;
  const bezAkcepta = await fetch(`${H}/oplata/sozdat`, {
    method: "POST",
    headers: { Authorization: "Bearer token-uchenika" },
    body: '{"srok":"ege","oferta":"02.12.2026"}',
  });
  rs.st.akceptLomaem = false;
  assert.equal(bezAkcepta.status, 503);
  assert.equal((await bezAkcepta.json()).url, undefined);
  assert.equal((await fetch(`${H}/oplata/sozdat`)).status, 405);
  // Промокод уходит в базу как есть (без пробелов по краям); пустой — не уходит.
  for (const [kod, zhdem] of [
    [" ZIMA ", { p_srok: "ege", p_promokod: "ZIMA" }],
    ["", { p_srok: "ege" }],
  ]) {
    const sk = await fetch(`${H}/oplata/sozdat`, {
      method: "POST",
      headers: { Authorization: "Bearer token-uchenika" },
      body: JSON.stringify({
        srok: "ege",
        oferta: "02.12.2026",
        promokod: kod,
      }),
    });
    assert.equal(sk.status, 200);
    const vk = rs.st.vyzovy.filter((x) => x.imya === "oplata_sozdat").at(-1);
    assert.deepEqual(vk.args, zhdem);
  }
  const dlinnyy = await fetch(`${H}/oplata/sozdat`, {
    method: "POST",
    headers: { Authorization: "Bearer token-uchenika" },
    body: JSON.stringify({
      srok: "ege",
      oferta: "02.12.2026",
      promokod: "X".repeat(65),
    }),
  });
  assert.equal(dlinnyy.status, 400);
});

await ok("уведомление об оплате", async () => {
  const otpravit = (pole) =>
    fetch(`${H}/oplata/result`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(pole).toString(),
    });
  const bylo = rs.st.vyzovy.length;
  const plohaya = await otpravit({
    OutSum: "390.000000",
    InvId: "7",
    SignatureValue: hesh("390.000000:7:parol-odin"),
  });
  assert.equal(plohaya.status, 400);
  assert.equal(rs.st.vyzovy.length, bylo, "с чужой подписью база вызвана");

  const pole = {
    OutSum: "390.000000",
    InvId: "7",
    SignatureValue: hesh("390.000000:7:parol-dva"),
  };
  const r = await otpravit(pole);
  assert.equal(r.status, 200);
  assert.equal(await r.text(), "OK7");
  const v = rs.st.vyzovy.at(-1);
  assert.equal(v.imya, "oplata_provesti");
  assert.deepEqual(v.args, { p_inv: 7, p_summa: 390 });
  assert.equal(v.auth, "Bearer service-key");
  // Повтор — тоже OK.
  const povtor = await otpravit(pole);
  assert.equal(await povtor.text(), "OK7");
  // База недоступна — 503, Robokassa повторит.
  rs.st.lomaem = true;
  assert.equal((await otpravit(pole)).status, 503);
  rs.st.lomaem = false;
  assert.equal((await otpravit({ ...pole, InvId: "7; drop" })).status, 400);
  // Result URL со слешем на конце (так его легко вписать в настройках
  // магазина) — тоже проводит, а не 404.
  const soSleshem = await fetch(`${H}/oplata/result/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(pole).toString(),
  });
  assert.equal(soSleshem.status, 200);
  assert.equal(await soSleshem.text(), "OK7");
});

const XML = (rez, st) =>
  `\uFEFF<?xml version="1.0" encoding="utf-8"?><OperationStateResponse xmlns="http://merchant.roboxchange.com/WebService/"><Result><Code>${rez}</Code></Result>` +
  (st === undefined ? "" : `<State><Code>${st}</Code><RequestDate>2026-12-05T16:00:00+03:00</RequestDate></State><Info><OutSum>890.000000</OutSum></Info>`) +
  `</OperationStateResponse>`;

await ok("состояние счёта в Robokassa", async () => {
  let adres = "";
  const st = await sostoyanieScheta(O, 77, async (u) => {
    adres = u;
    return new Response(XML(0, 100));
  });
  assert.deepEqual(st, { rezultat: 0, sostoyanie: 100 });
  const u = new URL(adres);
  assert.equal(u.pathname, "/Merchant/WebService/Service.asmx/OpStateExt");
  assert.equal(u.searchParams.get("MerchantLogin"), "budetege");
  assert.equal(u.searchParams.get("InvoiceID"), "77");
  assert.equal(u.searchParams.get("Signature"), hesh("budetege:77:parol-dva"));
  const net = await sostoyanieScheta(O, 78, async () => new Response(XML(3)));
  assert.equal(net.rezultat, 3);
  assert.ok(Number.isNaN(net.sostoyanie));
});

await ok("сверка проводит оплаченные счета", async () => {
  const vyzovy = [];
  const rpc = async (_cfg, imya, args) => {
    vyzovy.push({ imya, args });
    if (imya === "oplata_na_sverku")
      return [
        { inv: 1, summa: 890 },
        { inv: 2, summa: 3490 },
        { inv: 3, summa: 890 },
        { inv: 4, summa: 890 },
      ];
    if (imya === "oplata_provesti") return { ok: true, povtor: false };
    throw new Error("неизвестно");
  };
  const otvety = { 1: XML(0, 100), 2: XML(0, 5), 3: XML(3), 4: null };
  const fetchFn = async (u) => {
    const inv = new URL(u).searchParams.get("InvoiceID");
    if (otvety[inv] === null) throw new Error("timeout");
    return new Response(otvety[inv]);
  };
  const itog = await prohodSverka({}, rpc, () => {}, O, fetchFn);
  assert.deepEqual(itog, { provereno: 4, provedeno: 1, oshibki: 1 });
  const provedeny = vyzovy.filter((v) => v.imya === "oplata_provesti");
  assert.deepEqual(provedeny.map((v) => v.args), [{ p_inv: 1, p_summa: 890 }]);
  // Без паролей — не спрашивает ни базу, ни Robokassa.
  const pusto = await prohodSverka({}, async () => assert.fail("база вызвана"), () => {}, { login: "", pass1: "", pass2: "" });
  assert.equal(pusto.provereno, 0);
  // До миграции функции нет — тихо пропускаем.
  const doMigracii = await prohodSverka({}, async () => {
    throw Object.assign(new Error("no"), { status: 404 });
  }, () => {}, O);
  assert.equal(doMigracii.provereno, 0);
});

await ok("без паролей оплата выключена", async () => {
  assert.equal(
    (await fetch(`${Hpusto}/oplata/sozdat`, { method: "POST" })).status,
    503,
  );
  assert.equal(
    (await fetch(`${Hpusto}/oplata/result`, { method: "POST" })).status,
    503,
  );
  assert.equal((await fetch(`${H}/oplata/drugoe`)).status, 404);
});

hs.close();
hsPusto.close();
rs.server.close();

if (process.exitCode) {
  console.error("Оплата: есть ошибки.");
} else {
  console.log(`Оплата: все проверки прошли (${n}).`);
}
