#!/usr/bin/env node
/**
 * Совместная доска лаборатории: Supabase Realtime за Caddy.
 * Две вкладки браузера со страницы сайта (127.0.0.1:4173) входят в один
 * канал: presence видит обоих, broadcast из первой доходит до второй.
 * Без Origin сайта и без ключа — отказ.
 *
 *   LITE_API=https://api.lite.test LITE_ENV=…/.env.generated node realtime.mjs
 */
import http from "node:http";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const appRequire = createRequire(join(here, "../../../app/package.json"));
const { chromium } = appRequire("playwright");
const SDK = readFileSync(join(dirname(appRequire.resolve("@supabase/supabase-js")), "umd/supabase.js"));
const env = Object.fromEntries(
  readFileSync(process.env.LITE_ENV, "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^'|'$/g, "")];
    }),
);
const API = process.env.LITE_API ?? "https://api.lite.test";
const fail = (m) => {
  console.error("✗ " + m);
  process.exit(1);
};

// Без ключа и с чужого адреса — отказ (обычный HTTP-запрос к /realtime/v1).
for (const [q, origin, want] of [
  ["", "http://127.0.0.1:4173", 401],
  [`apikey=${env.ANON_KEY}`, "https://evil.example", 403],
]) {
  const r = await fetch(`${API}/realtime/v1/websocket?${q}&vsn=1.0.0`, { headers: { Origin: origin } });
  if (r.status !== want) fail(`/realtime/v1 ${q ? "с ключом" : "без ключа"} от ${origin}: ${r.status}, ждали ${want}`);
}

const server = http.createServer((req, res) => {
  if (req.url === "/sdk.js") {
    res.writeHead(200, { "content-type": "text/javascript" });
    return res.end(SDK);
  }
  res.writeHead(200, { "content-type": "text/html" });
  res.end('<!doctype html><script src="/sdk.js"></script>');
});
await new Promise((r) => server.listen(4173, "127.0.0.1", r));

const browser = await chromium.launch();
const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
const vojti = async (name) => {
  const p = await ctx.newPage();
  await p.goto("http://127.0.0.1:4173/");
  await p.evaluate(
    ([api, key, name]) =>
      new Promise((resolve, reject) => {
        const sb = window.supabase.createClient(api, key);
        const ch = sb.channel("lab:ci-room", { config: { broadcast: { self: false }, presence: { key: name } } });
        window.got = [];
        window.peers = () => Object.keys(ch.presenceState());
        ch.on("broadcast", { event: "ops" }, ({ payload }) => window.got.push(payload));
        window.ch = ch;
        setTimeout(() => reject(new Error("нет подписки за 20 с")), 20000);
        ch.subscribe(async (s) => {
          if (s === "SUBSCRIBED") {
            await ch.track({ name });
            resolve();
          } else if (s !== "SUBSCRIBED" && s !== "CLOSED") reject(new Error(s));
        });
      }),
    [API, env.ANON_KEY, name],
  );
  return p;
};
try {
  const a = await vojti("учитель");
  const b = await vojti("ученик");
  await a.waitForFunction(() => window.peers().length === 2, null, { timeout: 15000 });
  await a.evaluate(() => window.ch.send({ type: "broadcast", event: "ops", payload: { upsert: [{ id: "x", type: "stroke" }] } }));
  await b.waitForFunction(() => window.got.length === 1 && window.got[0].upsert[0].id === "x", null, { timeout: 15000 });
  console.log("Realtime: presence 2 участника, broadcast дошёл; без ключа 401, чужой адрес 403.");
} catch (e) {
  fail(`Realtime: ${e.message}`);
} finally {
  await browser.close();
  server.close();
}
