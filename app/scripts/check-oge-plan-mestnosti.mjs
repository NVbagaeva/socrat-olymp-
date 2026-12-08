#!/usr/bin/env node
/* scripts/check-oge-plan-mestnosti.mjs — ОГЭ, задания 1–5, сюжет «План местности».

   Запуск: pnpm test:oge-plan-mestnosti (сборка не нужна).

   1. Карты (content/oge/plan-mestnosti/karty.ts): шоссе — горизонтальные
      и вертикальные, длины всех дорог — целые километры, каждый просёлок
      — гипотенуза с углом на пункте, маршруты идут по дорогам, повороты
      «направо/налево» из текста сходятся с рисунком, на карте без клеток
      любую длину по шоссе можно вывести из данных условия, метки
      пунктов на рисунке не налезают друг на друга.
   2. Задачник (примеры прототипов, обе задачи — 15 вопросов): ответы
      решены вручную по условию (в файле задачника ответов нет) и
      записаны здесь числами; каждый пересчитан тестом из сырых чисел
      условия и сверен с генератором (content/oge/plan-mestnosti/razbor.ts).
   3. Свои карты: ключевые длины и времена, решённые вручную.
   4. Случайные варианты: на тысячах зёрен каждый ответ пересчитан
      заново — своими формулами по координатам, наименьшее время —
      алгоритмом Дейкстры, а не перебором маршрутов; ответ — верная
      запись бланка (proverit), без бесконечных дробей и NaN; все виды
      вопросов выпадают на каждой карте.

   Ненулевой код возврата — расхождение, оно печатается. */

import { requireSrc } from './lib/load-ts.mjs';

const { KARTY } = requireSrc('content/oge/plan-mestnosti/karty.ts');
const { RAZBOR } = requireSrc('content/oge/plan-mestnosti/razbor.ts');
const Z = requireSrc('lib/oge/plan-mestnosti/zadachi.ts');
const G = requireSrc('lib/oge/plan-mestnosti/geometriya.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');
const { normalizeAnswer } = requireSrc('lib/otvet/index.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* Своя арифметика теста — не из lib/oge/plan-mestnosti. */
const tochka = (k, id) => k.punkty.find((p) => p.id === id);
const shag = (k) => k.setka ?? 1;
const dlina = (k, a, b) => {
  const p = tochka(k, a);
  const q = tochka(k, b);
  return Math.sqrt((p.x - q.x) ** 2 + (p.y - q.y) ** 2) * shag(k);
};
const rebro = (k, a, b) =>
  k.dorogi.find((d) => (d.a === a && d.b === b) || (d.a === b && d.b === a));
const blanka = (x) => String(Math.round(x * 1e6) / 1e6).replace('.', ',');
const pochti = (a, b) => Math.abs(a - b) < 1e-9;
/** Конечная десятичная дробь не длиннее сотых. */
const korotkaya = (x) => pochti(Math.round(x * 100), x * 100);

/* ── 1. Карты ─────────────────────────────────────────────────── */
for (const k of KARTY) {
  const ids = k.punkty.map((p) => p.id);
  check(new Set(ids).size === ids.length, `${k.id}: повторяются id пунктов`);
  check(ids.includes(k.start) && ids.includes(k.finish), `${k.id}: нет старта или финиша`);
  for (const p of k.punkty) {
    check(p.x >= 0 && p.x <= k.w && p.y >= 0 && p.y <= k.h, `${k.id}: ${p.id} вне карты`);
  }
  /* Метки на рисунке: единица — как в KartaMestnosti, метки ≥ 40 px друг от друга. */
  const K = Math.min(600 / k.w, 520 / k.h);
  for (const p of k.punkty)
    for (const q of k.punkty)
      if (p.id < q.id) {
        const d = Math.hypot(p.x - q.x, p.y - q.y) * K;
        check(d >= 40, `${k.id}: метки ${p.id} и ${q.id} ближе 40 px (${d.toFixed(0)})`);
      }
  for (const d of k.dorogi) {
    check(
      ids.includes(d.a) && ids.includes(d.b),
      `${k.id}: дорога ${d.a}—${d.b} к несуществующему пункту`,
    );
    const L = dlina(k, d.a, d.b);
    check(
      Number.isInteger(Math.round(L * 1e9) / 1e9),
      `${k.id}: длина ${d.a}—${d.b} не целая (${L})`,
    );
    const p = tochka(k, d.a);
    const q = tochka(k, d.b);
    if (d.vid === 'shosse') {
      check(
        p.x === q.x || p.y === q.y,
        `${k.id}: шоссе ${d.a}—${d.b} не горизонтально и не вертикально`,
      );
    } else {
      check(p.x !== q.x && p.y !== q.y, `${k.id}: просёлок ${d.a}—${d.b} идёт вдоль клеток`);
      const c = k.punkty.find((r) => (r.x === p.x && r.y === q.y) || (r.x === q.x && r.y === p.y));
      check(c !== undefined, `${k.id}: у просёлка ${d.a}—${d.b} нет пункта в прямом угле`);
      if (c !== undefined) {
        const k1 = dlina(k, d.a, c.id);
        const k2 = dlina(k, c.id, d.b);
        check(pochti(k1 * k1 + k2 * k2, L * L), `${k.id}: ${d.a}—${d.b} не по Пифагору`);
      }
    }
  }
  /* Маршруты: по дорогам, из старта в финиш, повороты как в тексте. */
  check(k.marshruty.length >= 3, `${k.id}: маршрутов меньше трёх`);
  for (const m of k.marshruty) {
    check(
      m.put[0] === k.start && m.put[m.put.length - 1] === k.finish,
      `${k.id}: маршрут «${m.kak}» не из старта в финиш`,
    );
    for (let i = 1; i < m.put.length; i += 1) {
      check(
        rebro(k, m.put[i - 1], m.put[i]) !== undefined,
        `${k.id}: в маршруте «${m.kak}» нет дороги ${m.put[i - 1]}—${m.put[i]}`,
      );
    }
    for (const [id, kuda] of Object.entries(m.povoroty ?? {})) {
      const i = m.put.indexOf(id);
      const a = tochka(k, m.put[i - 1]);
      const c = tochka(k, id);
      const b = tochka(k, m.put[i + 1]);
      /* y вниз: векторное произведение > 0 — поворот по часовой, направо. */
      const vp = (c.x - a.x) * (b.y - c.y) - (c.y - a.y) * (b.x - c.x);
      const skalar = (c.x - a.x) * (b.x - c.x) + (c.y - a.y) * (b.y - c.y);
      check(skalar === 0, `${k.id}: поворот в ${id} не под прямым углом`);
      check((vp > 0 ? 'napravo' : 'nalevo') === kuda, `${k.id}: в ${id} поворот не ${kuda}`);
      const slovo = kuda === 'napravo' ? 'направо' : 'налево';
      check(
        k.tekst.includes(`под прямым углом ${slovo}`),
        `${k.id}: в тексте нет «под прямым углом ${slovo}»`,
      );
    }
  }
  /* Текст: номера только через {N:id}, названия всех пунктов есть в тексте. */
  for (const id of Z.dannyeNomera(k))
    check(ids.includes(id), `${k.id}: {N:${id}} — нет такого пункта`);
  for (const p of k.punkty)
    check(k.tekst.includes(p.imya), `${k.id}: в тексте нет пункта «${p.imya}»`);
  check(
    new Set(k.magaziny).size === 4 && k.magaziny.every((m) => ids.includes(m)),
    `${k.id}: магазины`,
  );
  check(
    k.punkty.filter((p) => p.vTablicu && !Z.dannyeNomera(k).includes(p.id)).length >= 3,
    `${k.id}: для задания 1 меньше трёх пунктов`,
  );
  /* Карта без клеток: любая длина по шоссе выводится из данных условия. */
  if (k.setka === null) {
    check((k.dannye ?? []).length > 0, `${k.id}: без клеток, но длины не даны`);
    for (const p of k.punkty)
      for (const q of k.punkty)
        if (p.id < q.id && G.naOdnomShosse(k, p.id, q.id)) {
          let o = null;
          try {
            o = G.vyvodShosse(k, p.id, q.id);
          } catch (e) {
            check(false, e.message);
          }
          if (o !== null)
            check(pochti(o.km, dlina(k, p.id, q.id)), `${k.id}: вывод ${p.id}—${q.id} неверен`);
        }
  }
  /* Скорости: 60 : v — конечная дробь, на каждой паре есть вопрос 4. */
  for (const v of k.skorosti) {
    for (const x of v)
      check(
        korotkaya(60 / x) || pochti((60 / x) * 1000, Math.round((60 / x) * 1000)),
        `${k.id}: скорость ${x}`,
      );
    check(v[0] > v[1], `${k.id}: по шоссе не быстрее (${v})`);
    const est =
      Z.putiVremeni(k).some((p) => Z.celoeVremya(k, p.tochki, v)) || Z.minVremyaGodno(k, v);
    check(est, `${k.id}: при скоростях ${v} нечего спросить в задании 4`);
  }
}

/* ── 2. Задачник: примеры прототипов ───────────────────────────── */
/* Каждая задача решена тестом из сырых чисел условия, без карты. */
const h = (a, b) => Math.sqrt(a * a + b * b);
const ZADACHNIK = {
  /* Задача 1: Старая — Новая 18, Благое — Речное 24, Новая — Благое 12,
     Речное — Ивушка 16, Ивушка — Арбузово 6, Арбузово — Мишино 30;
     40 и 25 км/ч. Отсюда Старая — Речное 18 + 24 − 12 = 30,
     Речное — Мишино 16 + 30 − 6 = 40, Речное — Арбузово 10, Речное — Новая 12. */
  1.1: '5263',
  1.2: blanka(30 - 6),
  1.3: blanka(18 + 24 - 12),
  1.4: blanka(h(24, 16 - 6)),
  1.5: blanka(((18 + 24) / 40) * 60 + (h(24 - 12, 16) / 25) * 60),
  1.6: blanka(
    Math.min(
      (h(30, 40) / 25) * 60,
      (70 / 40) * 60,
      (h(30, 16) / 25) * 60 + (24 / 40) * 60,
      ((6 + 30) / 40) * 60 + (h(24, 10) / 25) * 60,
      ((18 + 24) / 40) * 60 + (h(12, 16) / 25) * 60,
    ),
  ),
  /* 70x = 24x + 34 · 9,2 */
  1.7: blanka((h(30, 16) * 9.2) / (70 - 24)),
  /* (24 + 10) · 6,5 = 26y */
  1.8: blanka(((24 + 10) * 6.5) / h(24, 10)),
  /* Задача 2: клетка 2 км; Надеждино — Горка 12 клеток, Горка —
     Кудрявцево 5, Кудрявцево — Ромашково 4; 20 и 15 км/ч. */
  2.1: '312',
  2.2: blanka((12 + 9) * 2),
  2.3: blanka(h(24, 10)),
  2.4: blanka(((24 + 10) / 20) * 60),
  2.5: blanka((h(24, 18) / 15) * 60),
  2.6: blanka((h(24, 10) / 15) * 60 + (8 / 20) * 60),
  2.7: blanka(
    Math.min(
      2 * 35 + 2 * 430 + 3 * 31,
      2 * 39 + 2 * 410 + 3 * 25,
      2 * 35 + 2 * 445 + 3 * 37,
      2 * 42 + 2 * 390 + 3 * 28,
    ),
  ),
};
const razbor = RAZBOR.flatMap((z) => z.punkty);
check(razbor.length === 15, `задачник: в разборе ${razbor.length} вопросов, в задачнике 15`);
for (const p of razbor) {
  const sam = ZADACHNIK[p.nomer];
  check(
    sam === p.otvetZadachnika,
    `задачник ${p.nomer}: тест решил ${sam}, записано ${p.otvetZadachnika}`,
  );
  check(
    p.vopros.klyuch.otvet === p.otvetZadachnika,
    `задачник ${p.nomer}: генератор ${p.vopros.klyuch.otvet}, ответ ${p.otvetZadachnika}`,
  );
  check(
    proverit(p.otvetZadachnika, p.vopros.klyuch).kind === 'right',
    `задачник ${p.nomer}: ответ не проходит проверку бланка`,
  );
}
/* Все прототипы задачника представлены в разборе. */
for (const vid of [
  'tablica',
  'shosse',
  'put-km',
  'pryamaya',
  'vremya',
  'min-vremya',
  'benzin',
  'magazin',
]) {
  check(
    razbor.some((p) => p.vopros.vid === vid),
    `задачник: в разборе нет вида «${vid}»`,
  );
}

/* ── 3. Свои карты: решено вручную ─────────────────────────────── */
const karta = (id) => KARTY.find((k) => k.id === id);
const RUCHNYE = [
  /* Сосновка: клетка 2 км, Сосновка — Ключи 8 клеток, Ключи — Холмы 6, — Липовка 15. */
  ['sosnovka', 'pryamaya', ['sosnovka', 'lipovka'], 34],
  ['sosnovka', 'pryamaya', ['sosnovka', 'kholmy'], 20],
  ['sosnovka', 'pryamaya', ['bory', 'dubrava'], 10],
  [
    'sosnovka',
    'vremya',
    ['sosnovka', 'kholmy', 'lipovka'],
    (20 / 15) * 60 + (18 / 20) * 60,
    [20, 15],
  ],
  /* Лесной: Лесной — Покровское 16, Покровское — Малиновка 12, — Заречный 30. */
  ['lesnoy', 'pryamaya', ['lesnoy', 'zarechnyy'], 34],
  ['lesnoy', 'pryamaya', ['olkhovka', 'dubki'], 15],
  ['lesnoy', 'shosse', ['malinovka', 'zarechnyy'], 18],
  [
    'lesnoy',
    'vremya',
    ['lesnoy', 'malinovka', 'zarechnyy'],
    (20 / 25) * 60 + (18 / 40) * 60,
    [40, 25],
  ],
  /* Высокое: клетка 3 км, Высокое — Сосново 12 клеток, Сосново — Красногорск 16. */
  ['vysokoe', 'pryamaya', ['vysokoe', 'krasnogorsk'], 60],
  ['vysokoe', 'pryamaya', ['beryozki', 'lugovoy'], 39],
  [
    'vysokoe',
    'vremya',
    ['vysokoe', 'beryozki', 'sosnovo', 'yasenevo', 'lugovoy', 'krasnogorsk'],
    (84 / 60) * 60,
    [60, 40],
  ],
  /* Кленовка: Кленовка — Бережки 24, Бережки — Овражки 10, Ручьи — Заозёрье 25. */
  ['klenovka', 'pryamaya', ['klenovka', 'ruchi'], 25],
  ['klenovka', 'shosse', ['ovrazhki', 'zaozere'], 22],
  ['klenovka', 'vremya', ['klenovka', 'zaozere'], (40 / 15) * 60, [20, 15]],
  /* Каменка: клетка 2 км, Каменка — Ивановка 12 клеток, Ивановка — Ольшанск 16. */
  ['kamenka', 'pryamaya', ['kamenka', 'topoli'], 30],
  ['kamenka', 'pryamaya', ['mikhaylovka', 'polyanka'], 10],
  [
    'kamenka',
    'vremya',
    ['kamenka', 'mikhaylovka', 'polyanka', 'topoli', 'olshansk'],
    (16 / 40) * 60 + (10 / 25) * 60 + (26 / 40) * 60,
    [40, 25],
  ],
];
for (const [kid, vid, tochki, otvet, v] of RUCHNYE) {
  const k = karta(kid);
  const N = Z.nomeraFipi(k);
  const q =
    vid === 'pryamaya'
      ? Z.voprosPryamaya(k, N, tochki[0], tochki[1])
      : vid === 'shosse'
        ? Z.voprosShosse(k, N, tochki[0], tochki[1])
        : Z.voprosVremya(k, N, v, { tochki, kak: 'так' });
  check(
    q.klyuch.otvet === blanka(otvet),
    `${kid}: ${vid} ${tochki.join('→')} — генератор ${q.klyuch.otvet}, вручную ${blanka(otvet)}`,
  );
}

/* ── 4. Случайные варианты ─────────────────────────────────────── */

/** Время пути своим счётом: по рёбрам, без склейки участков. */
function vremya(k, put, [v1, v2]) {
  let t = 0;
  for (let i = 1; i < put.length; i += 1) {
    const d = rebro(k, put[i - 1], put[i]);
    t += (dlina(k, put[i - 1], put[i]) / (d.vid === 'shosse' ? v1 : v2)) * 60;
  }
  return t;
}
/** Наименьшее время из старта в финиш — алгоритм Дейкстры по всем дорогам. */
function deykstra(k, v) {
  const dist = new Map(k.punkty.map((p) => [p.id, Infinity]));
  dist.set(k.start, 0);
  const gotovo = new Set();
  while (gotovo.size < k.punkty.length) {
    let u = null;
    for (const [id, d] of dist) if (!gotovo.has(id) && (u === null || d < dist.get(u))) u = id;
    gotovo.add(u);
    for (const d of k.dorogi) {
      const w = d.a === u ? d.b : d.b === u ? d.a : null;
      if (w === null) continue;
      const t = dist.get(u) + vremya(k, [u, w], v);
      if (t < dist.get(w)) dist.set(w, t);
    }
  }
  return dist.get(k.finish);
}
/** Км по шоссе и по просёлку — своим счётом. */
function km2(k, put) {
  const s = { shosse: 0, prosyolok: 0 };
  for (let i = 1; i < put.length; i += 1)
    s[rebro(k, put[i - 1], put[i]).vid] += dlina(k, put[i - 1], put[i]);
  return s;
}

function pereschet(v, q) {
  const k = v.karta;
  const t = q.ishodnye.tochki ?? [];
  switch (q.vid) {
    case 'tablica':
      return t.map((id) => String(v.nomera[id])).join('');
    case 'shosse':
      return blanka(
        Math.abs(tochka(k, t[0]).x - tochka(k, t[1]).x) * shag(k) +
          Math.abs(tochka(k, t[0]).y - tochka(k, t[1]).y) * shag(k),
      );
    case 'put-km':
      return blanka(dlina(k, t[0], t[1]) + dlina(k, t[1], t[2]));
    case 'pryamaya':
      return blanka(dlina(k, t[0], t[1]));
    case 'vremya':
      return blanka(vremya(k, t, q.ishodnye.skorosti));
    case 'min-vremya':
      return blanka(deykstra(k, q.ishodnye.skorosti));
    case 'benzin': {
      const { dano } = q.ishodnye;
      const a = km2(k, t);
      const b = km2(k, q.ishodnye.tochki2);
      const nez = dano.vid === 'shosse' ? 'prosyolok' : 'shosse';
      /* a[nez]·x + a[dano]·r = b[nez]·x + b[dano]·r */
      return blanka(((b[dano.vid] - a[dano.vid]) * dano.rashod) / (a[nez] - b[nez]));
    }
    case 'magazin': {
      const m = q.ishodnye.magaziny;
      const st = m.magaziny.map((_, j) =>
        m.nabor.reduce((s, x) => s + x.n * m.ceny.find((c) => c.produkt === x.produkt).ceny[j], 0),
      );
      const min = Math.min(...st);
      check(st.filter((x) => x === min).length === 1, `магазины: два самых дешёвых (${st})`);
      return blanka(min);
    }
    default:
      return null;
  }
}

const ZYOREN = 5000;
const vidy = new Map();
let voprosov = 0;
for (let z = 1; z <= ZYOREN; z += 1) {
  const v = Z.variant(KARTY, z);
  const k = v.karta;
  check(v.voprosy.length === 5, `зерно ${z}: вопросов не 5`);
  check(
    new Set(Object.values(v.nomera)).size === k.punkty.length,
    `зерно ${z}: номера пунктов повторяются`,
  );
  const usl = Z.tekstUsloviya(k, v.nomera, v.skorosti);
  check(!/\{|\}|undefined|NaN/.test(usl), `зерно ${z}: в условии мусор`);
  v.voprosy.forEach((q, i) => {
    voprosov += 1;
    check(q.zadanie === i + 1, `зерно ${z}: вопрос ${i + 1} помечен заданием ${q.zadanie}`);
    const sam = pereschet(v, q);
    check(
      sam === q.klyuch.otvet,
      `зерно ${z} (${k.id}): ${q.vid} — генератор ${q.klyuch.otvet}, пересчёт ${sam} («${q.tekst.slice(0, 70)}…»)`,
    );
    check(
      proverit(q.klyuch.otvet, q.klyuch).kind === 'right',
      `зерно ${z}: ответ «${q.klyuch.otvet}» не проходит проверку`,
    );
    const tekst = [q.tekst, ...q.reshenie, ...(q.obekty ?? [])].join(' ');
    check(!/NaN|undefined|Infinity|\{N:/.test(tekst), `зерно ${z}: мусор в вопросе ${q.vid}`);
    if (q.vid === 'tablica') {
      check(
        /^\d{3,4}$/.test(q.klyuch.otvet) && new Set(q.klyuch.otvet).size === q.klyuch.otvet.length,
        `зерно ${z}: ответ задания 1 «${q.klyuch.otvet}»`,
      );
    } else {
      const n = normalizeAnswer(q.klyuch.otvet);
      check(n.ok, `зерно ${z}: «${q.klyuch.otvet}» — не запись бланка`);
      check(
        !/,\d{2}/.test(q.klyuch.otvet),
        `зерно ${z}: ответ «${q.klyuch.otvet}» длиннее десятых (${q.vid})`,
      );
      check(Number(q.klyuch.otvet.replace(',', '.')) > 0, `зерно ${z}: ответ не положительный`);
    }
    /* Названия пунктов из исходных данных — в тексте вопроса. */
    if (['shosse', 'put-km', 'pryamaya', 'vremya', 'min-vremya', 'benzin'].includes(q.vid)) {
      const t = q.ishodnye.tochki;
      for (const id of [t[0], t[t.length - 1]]) {
        check(
          q.tekst.includes(tochka(k, id).imya),
          `зерно ${z}: в тексте «${q.tekst.slice(0, 60)}…» нет «${tochka(k, id).imya}»`,
        );
      }
    }
    if (q.vid === 'vremya' || q.vid === 'min-vremya') {
      check(
        Number.isInteger(Number(q.klyuch.otvet)),
        `зерно ${z}: время не целое (${q.klyuch.otvet})`,
      );
    }
    if (q.vid === 'min-vremya') {
      /* Наименьшее — у одного маршрута из условия, остальные дольше хотя бы на полминуты. */
      const t = k.marshruty.map((m) => vremya(k, m.put, q.ishodnye.skorosti)).sort((a, b) => a - b);
      check(t[1] - t[0] >= 0.5, `зерно ${z}: два маршрута почти одинаково быстрые (${t})`);
    }
    if (q.vid === 'benzin') {
      const r = q.ishodnye.dano.rashod;
      const x = Number(q.klyuch.otvet.replace(',', '.'));
      const [sh, pr] = q.ishodnye.dano.vid === 'shosse' ? [r, x] : [x, r];
      check(sh < pr, `зерно ${z}: на шоссе расход не меньше (${sh} и ${pr})`);
      check(korotkaya(r * 10) && korotkaya(x * 10), `зерно ${z}: расход не в десятых`);
      check(
        q.ishodnye.tochki[0] === q.ishodnye.tochki2[0] &&
          q.ishodnye.tochki.at(-1) === q.ishodnye.tochki2.at(-1),
        `зерно ${z}: пути бензина с разными концами`,
      );
    }
    if (q.vid === 'magazin') {
      const kol = q.tablica.kolonki.length;
      check(
        kol === 5 && q.tablica.stroki.every((s) => s.length === kol),
        `зерно ${z}: таблица магазинов`,
      );
    }
    vidy.set(`${k.id}:${q.vid}`, (vidy.get(`${k.id}:${q.vid}`) ?? 0) + 1);
  });
  if (z % 500 === 0) {
    check(
      JSON.stringify(Z.variant(KARTY, z)) === JSON.stringify(v),
      `зерно ${z}: вариант не повторяется`,
    );
  }
}
for (const k of KARTY) {
  const nado = ['tablica', 'shosse', 'put-km', 'pryamaya', 'vremya', 'min-vremya', 'magazin'];
  if (k.transport === 'mashina') nado.push('benzin');
  for (const vid of nado) {
    check((vidy.get(`${k.id}:${vid}`) ?? 0) > 0, `${k.id}: ни разу не выпал вопрос «${vid}»`);
  }
  if (k.transport !== 'mashina') check(!vidy.has(`${k.id}:benzin`), `${k.id}: бензин у велосипеда`);
}

if (failures.length > 0) {
  console.error(`План местности ОГЭ: расхождений ${failures.length} из ${checks}:`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(
  `План местности ОГЭ: карт ${KARTY.length}, задач задачника ${razbor.length}, своих задач вручную ${RUCHNYE.length}, вариантов ${ZYOREN} (вопросов ${voprosov}), проверок ${checks} — расхождений нет.`,
);
