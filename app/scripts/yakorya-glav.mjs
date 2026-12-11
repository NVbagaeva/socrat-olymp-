/**
 * Якоря теории, разбитой по главам (lib/teoriya/glavy.ts). Ссылки
 * сайта вида /teoriya/#<якорь> ведут на пункт, который теперь может
 * стоять на странице другой главы: оболочка теории переводит такой
 * якорь на нужную главу по карте src/content/teoriya-yakorya-glav.json.
 *
 *   node scripts/yakorya-glav.mjs          — проверить карту по out/
 *   node scripts/yakorya-glav.mjs --write  — пересобрать карту из out/
 *
 * Запускать после сборки. Проверка падает, если ссылка ведёт на якорь,
 * которого нет на её странице, а карта не знает его главу.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'out';
const KARTA = 'src/content/teoriya-yakorya-glav.json';
const RAZDELY = [
  'neravenstvo',
  'uravnenie-s-otborom',
  'uravneniya',
  'ekonomika',
  'prikladnye-zadachi',
  'tekstovye-zadachi',
  'proizvodnaya',
];

function obkhod(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) obkhod(p, acc);
    else if (/\.(html|js|txt)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

const idyStranic = new Map();
function idy(url) {
  if (!idyStranic.has(url)) {
    const f = path.join(OUT, url, 'index.html');
    idyStranic.set(
      url,
      fs.existsSync(f)
        ? new Set([...fs.readFileSync(f, 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))
        : null,
    );
  }
  return idyStranic.get(url);
}

/* Главы каждой теории: адрес страницы → id главы (первая — /teoriya/). */
function glavy(teoriya) {
  const dir = path.join(OUT, teoriya);
  const res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'index.html')))
      res.push({ url: `${teoriya}${e.name}/`, id: e.name });
  }
  return res;
}

const ssylka = new RegExp(
  `(/zadaniya/(?:${RAZDELY.join('|')})/teoriya/(?:[a-z0-9-]+/)?)#([A-Za-z0-9_-]+)`,
  'g',
);
const nuzhny = new Map();
for (const f of obkhod(OUT)) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(ssylka)) {
    if (!idy(m[1])?.has(m[2])) nuzhny.set(`${m[1]}#${m[2]}`, f);
  }
}

const karta = {};
const net = [];
for (const [klyuch, f] of nuzhny) {
  const [url, yakor] = klyuch.split('#');
  const teoriya = url.replace(/(\/teoriya\/).*$/, '$1');
  const pervaya = idy(teoriya);
  const najdena = glavy(teoriya).find((g) => idy(g.url)?.has(yakor));
  let glava = najdena?.id;
  if (glava === undefined && pervaya?.has(yakor)) glava = '';
  if (glava === undefined) {
    net.push(`${klyuch} (ссылка из ${f})`);
    continue;
  }
  karta[teoriya] ??= {};
  karta[teoriya][yakor] = glava;
}

if (process.argv.includes('--write')) {
  const sort = Object.fromEntries(
    Object.keys(karta)
      .sort()
      .map((k) => [k, Object.fromEntries(Object.entries(karta[k]).sort())]),
  );
  fs.writeFileSync(KARTA, `${JSON.stringify(sort, null, 2)}\n`);
  console.log(
    `Карта якорей глав: ${Object.values(karta).reduce((s, x) => s + Object.keys(x).length, 0)}.`,
  );
} else {
  const est = JSON.parse(fs.readFileSync(KARTA, 'utf8'));
  const problemy = [];
  for (const [teoriya, yak] of Object.entries(karta))
    for (const [yakor, glava] of Object.entries(yak))
      if (est[teoriya]?.[yakor] !== glava)
        problemy.push(
          `${teoriya}#${yakor}: нет в карте или не та глава (нужна «${glava}») — node scripts/yakorya-glav.mjs --write`,
        );
  console.log(
    problemy.length === 0 ? 'Якоря глав теории в порядке.' : `Проблем: ${problemy.length}`,
  );
  for (const p of problemy) console.log(`  ${p}`);
  if (problemy.length > 0) process.exit(1);
}
if (net.length > 0) {
  console.log(`Якорь не найден ни в одной главе (ведёт в никуда): ${net.length}`);
  for (const n of net) console.log(`  ${n}`);
}
