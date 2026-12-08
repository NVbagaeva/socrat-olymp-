#!/usr/bin/env node
/* scripts/check-oge-uchastok.mjs — ОГЭ, задания 1–5, сюжет «Участок».

   Запуск: pnpm test:oge-uchastok (сборка не нужна).

   1. Планы (content/oge/uchastok/plany.ts): всё внутри участка, объекты,
      дорожки и площадки не накладываются, теплица внутри огорода,
      дорожки шириной 1 м и кратны плитке, плитка — одним куском и
      начинается у ворот, контуры строений — одним куском, номера не
      налезают друг на друга, «справа/слева от ворот» в описаниях
      сходится с планом, номера из текста не попадают в таблицу.
   2. Задачник: ответы разбора ФИПИ (примеры решений) и задачи
      тренажёра (fixtures/oge-uchastok-zadachnik.mjs, решены вручную) —
      ответы и формулировки генератора совпадают с задачником.
   3. Случайные варианты: на тысячах зёрен каждый ответ пересчитан
      здесь заново, своим способом (растр клеток, перебор точек,
      целочисленные дроби, разбор строк таблиц), запись бланка верна
      по proverit, нет NaN и бесконечных дробей, выпадают все виды.

   Ненулевой код возврата — расхождение, оно печатается. */

import { requireSrc } from './lib/load-ts.mjs';
import {
  AVDEEVO,
  KRASKA,
  OTOPLENIE,
  PLANY_ZADACHNIKA,
  ZADACHI,
} from './fixtures/oge-uchastok-zadachnik.mjs';

const { PLANY } = requireSrc('content/oge/uchastok/plany.ts');
const G = requireSrc('lib/oge/uchastok/geometriya.ts');
const Z = requireSrc('lib/oge/uchastok/zadachi.ts');
const T = requireSrc('lib/oge/uchastok/tablicy.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');
const { normalizeAnswer } = requireSrc('lib/otvet/index.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* ── Свой счёт: растр в четверть клетки ────────────────────────── */

const R = 4; /* ячеек растра на клетку */
function rastr(chasti) {
  const s = new Set();
  for (const [x, y, w, h] of chasti) {
    for (let j = Math.round(y * R); j < Math.round((y + h) * R); j += 1) {
      for (let i = Math.round(x * R); i < Math.round((x + w) * R); i += 1) s.add(`${i},${j}`);
    }
  }
  return s;
}
/** Площадь в м²: ячейка растра — (kletka / R)². */
const m2r = (plan, s) => (s.size * plan.kletka * plan.kletka) / (R * R);

/** Периметр в метрах: граничные рёбра растра. */
function perimetrR(plan, chasti) {
  const s = rastr(chasti);
  let n = 0;
  for (const k of s) {
    const [i, j] = k.split(',').map(Number);
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      if (!s.has(`${i + di},${j + dj}`)) n += 1;
  }
  return (n * plan.kletka) / R;
}

/** Точки границы прямоугольников с шагом растра. */
function tochkiGranicy(chasti) {
  const t = [];
  for (const [x, y, w, h] of chasti) {
    for (let i = 0; i <= Math.round(w * R); i += 1) {
      t.push([x + i / R, y], [x + i / R, y + h]);
    }
    for (let j = 0; j <= Math.round(h * R); j += 1) {
      t.push([x, y + j / R], [x + w, y + j / R]);
    }
  }
  return t;
}
/** Расстояние перебором точек границы, в метрах. */
function rasstoyanieR(plan, a, b) {
  const ta = tochkiGranicy(a);
  const tb = tochkiGranicy(b);
  let min = Infinity;
  for (const [x1, y1] of ta)
    for (const [x2, y2] of tb) min = Math.min(min, (x1 - x2) ** 2 + (y1 - y2) ** 2);
  return Math.sqrt(min) * plan.kletka;
}

const chastiId = (plan, id) => {
  if (id !== 'vorota') return plan.obekty.find((o) => o.id === id).chasti;
  const { storona, ot, dl } = plan.vorota;
  return {
    verkh: [[ot, 0, dl, 0]],
    niz: [[ot, plan.h, dl, 0]],
    levo: [[0, ot, 0, dl]],
    pravo: [[plan.w, ot, 0, dl]],
  }[storona];
};
const plosh = (plan, id) => m2r(plan, rastr(chastiId(plan, id)));

/** Площадь выкладки: дорожки без повторов и площадки, м². */
function vykladkaR(plan, chto) {
  const d = m2r(plan, rastr(plan.dorozhki));
  const pl = (ids) =>
    plan.ploshchadki
      .filter((p) => ids === undefined || ids.includes(p.id))
      .reduce((s, p) => s + m2r(plan, rastr(p.chasti)), 0);
  if (chto === 'dorozhki') return d;
  if (chto === 'vse') return d + pl();
  return pl([chto.ploshchadka]);
}

/** Окончательный ответ в процентах: конечная дробь до сотых или целое. */
function procentR(chast, celoe) {
  /* Точная дробь в сотых долях процента: chast · 10000 / celoe. */
  const ch = Math.round(chast * 16);
  const ce = Math.round(celoe * 16);
  return (ch * 10000) % ce === 0 ? (ch * 10000) / ce / 100 : Math.round((ch * 100) / ce);
}

/** Независимый пересчёт ответа вопроса. */
function pereschet(plan, nomera, q) {
  const d = q.dano ?? {};
  switch (q.vid) {
    case 'tablica': {
      const poImeni = new Map(plan.obekty.map((o) => [o.nazvanie.im, o.id]));
      return q.obekty.map((im) => String(nomera[poImeni.get(im)])).join('');
    }
    case 'rasstoyanie':
      return rasstoyanieR(plan, chastiId(plan, d.ids[0]), chastiId(plan, d.ids[1]));
    case 'perimetr':
      return perimetrR(plan, chastiId(plan, 'dom'));
    case 'ploshchad':
      return plosh(plan, d.ids[0]);
    case 'grunt': {
      const og = rastr(chastiId(plan, 'ogorod'));
      for (const k of rastr(chastiId(plan, 'teplica'))) og.delete(k);
      return m2r(plan, og);
    }
    case 'plitka': {
      const shtuk = vykladkaR(plan, d.chto) / (plan.plitka / 100) ** 2;
      return Math.ceil(Math.round(shtuk) / d.upakovka - 1e-9);
    }
    case 'plitkaM2':
      return Math.ceil(vykladkaR(plan, d.chto) / d.paket - 1e-9);
    case 'dolya':
      return procentR(plosh(plan, d.ids[0]), plan.w * plan.h * plan.kletka ** 2);
    case 'dolyaOgoroda':
      return procentR(plosh(plan, 'teplica'), plosh(plan, 'ogorod'));
    case 'dolyaPlitki':
      return procentR(vykladkaR(plan, 'vse'), plan.w * plan.h * plan.kletka ** 2);
    case 'dolyaStroeniy': {
      const s = plan.obekty
        .filter((o) => ['dom', 'garazh', 'saray', 'banya'].includes(o.tip))
        .reduce((a, o) => a + plosh(plan, o.id), 0);
      return procentR(s, plan.w * plan.h * plan.kletka ** 2);
    }
    case 'procent': {
      const a = plosh(plan, d.ids[0]);
      const b = plosh(plan, d.ids[1]);
      return procentR(Math.abs(a - b), b);
    }
    case 'otoplenie': {
      /* Разбор строк таблицы: «24 000 руб.», «1,1 куб. м/ч». */
      const ch = (s) => Number(s.replace(/[^\d,]/g, '').replace(',', '.'));
      const [g, e] = q.tablica5.stroki.map((r) => r.slice(1).map(ch));
      const raznica = g[0] + g[1] - e[0] - e[1];
      return raznica / (e[2] * e[3] - g[2] * g[3]);
    }
    case 'kraska': {
      const S = Number(q.tablica5.uslovie.match(/равна (\d+) кв\. м/)[1]);
      const ch = (s) => Number(s.replace(/[^\d,]/g, '').replace(',', '.'));
      return Math.min(
        ...q.tablica5.stroki.map((r) => {
          const [raskhod, massa, tsena, dost] = r.slice(1).map(ch);
          return Math.ceil((raskhod * S) / massa - 1e-9) * tsena + dost;
        }),
      );
    }
    default:
      return NaN;
  }
}

const odinakovo = (otvet, x) =>
  typeof x === 'string' ? otvet === x : Math.abs(Number(otvet.replace(',', '.')) - x) < 1e-6;

/* ── 1. Планы ──────────────────────────────────────────────────── */

const ZALITYE = new Set([
  'dom',
  'garazh',
  'saray',
  'banya',
  'teplica',
  'besedka',
  'mangal',
  'cvetnik',
]);

/** Где объект относительно ворот — глазами входящего. */
function storonaOtVorot(plan, id) {
  const ch = chastiId(plan, id);
  const cx = ch.reduce((s, [x, , w]) => s + x + w / 2, 0) / ch.length;
  const cy = ch.reduce((s, [, y, , h]) => s + y + h / 2, 0) / ch.length;
  const { storona, ot, dl } = plan.vorota;
  const m = ot + dl / 2;
  /* Входим внутрь: снизу — смотрим вверх (справа — больше x), сверху — вниз,
     слева — вправо (справа — больше y), справа — влево. */
  const d = { niz: cx - m, verkh: m - cx, levo: cy - m, pravo: m - cy }[storona];
  return d > 0 ? 'справа' : 'слева';
}

for (const plan of PLANY) {
  const P = `${plan.id}`;
  const ids = plan.obekty.map((o) => o.id);
  check(new Set(ids).size === ids.length, `${P}: повторяются id`);
  check(plan.obekty.length <= 9, `${P}: больше девяти объектов — номер не одна цифра`);

  const vse = [];
  const dobav = (imya, chasti) => vse.push({ imya, s: rastr(chasti), chasti });
  for (const o of plan.obekty) if (o.tip !== 'ogorod' && o.chasti.length > 0) dobav(o.id, o.chasti);
  plan.ploshchadki.forEach((p) => dobav(`площадка ${p.id}`, p.chasti));
  dobav('дорожки', plan.dorozhki);

  /* Внутри участка и кратно полуклетке. */
  for (const { imya, chasti } of [
    ...vse,
    ...plan.obekty.filter((o) => o.tip === 'ogorod').map((o) => ({ imya: o.id, chasti: o.chasti })),
  ]) {
    for (const [x, y, w, h] of chasti) {
      check(
        x >= 0 && y >= 0 && x + w <= plan.w && y + h <= plan.h,
        `${P}: ${imya} выходит за участок`,
      );
      check(
        [x, y, w, h].every((v) => Number.isInteger(v * 2)),
        `${P}: ${imya} не кратно полуклетке`,
      );
    }
  }
  /* Наложения. */
  for (let i = 0; i < vse.length; i += 1) {
    for (let j = i + 1; j < vse.length; j += 1) {
      const a = vse[i];
      const b = vse[j];
      const obshchie = [...a.s].filter((k) => b.s.has(k)).length;
      check(obshchie === 0, `${P}: ${a.imya} и ${b.imya} накладываются`);
    }
  }
  /* Части одного объекта не накладываются друг на друга. */
  for (const o of plan.obekty) {
    const sum = o.chasti.reduce((s, [, , w, h]) => s + w * h * R * R, 0);
    check(rastr(o.chasti).size === sum, `${P}: части ${o.id} накладываются`);
  }
  /* Теплица — внутри огорода. */
  const og = plan.obekty.find((o) => o.tip === 'ogorod');
  const tp = plan.obekty.find((o) => o.tip === 'teplica');
  if (og !== undefined || tp !== undefined) {
    check(og !== undefined && tp !== undefined, `${P}: огород без теплицы или наоборот`);
    if (og !== undefined && tp !== undefined) {
      const sOg = rastr(og.chasti);
      check(
        [...rastr(tp.chasti)].every((k) => sOg.has(k)),
        `${P}: теплица не внутри огорода`,
      );
      for (const x of vse) {
        if (x.imya !== 'teplica')
          check(
            [...x.s].every((k) => !sOg.has(k)),
            `${P}: ${x.imya} заходит в огород`,
          );
      }
    }
  }
  /* Дорожки — шириной 1 м, координаты кратны плитке. */
  const t = plan.plitka / 100 / plan.kletka;
  for (const [x, y, w, h] of plan.dorozhki) {
    check(Math.min(w, h) * plan.kletka === 1, `${P}: дорожка ${[x, y, w, h]} не шириной 1 м`);
  }
  for (const [x, y, w, h] of [...plan.dorozhki, ...plan.ploshchadki.flatMap((p) => p.chasti)]) {
    check(
      [x, y, w, h].every((v) => Math.abs(v / t - Math.round(v / t)) < 1e-9),
      `${P}: плитка не ложится целиком на ${[x, y, w, h]}`,
    );
  }
  /* Плитка — одним куском и касается ворот. */
  const plitka = rastr([...plan.dorozhki, ...plan.ploshchadki.flatMap((p) => p.chasti)]);
  const start = [...plitka][0];
  const vidno = new Set([start]);
  const och = [start];
  while (och.length > 0) {
    const [i, j] = och.shift().split(',').map(Number);
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = `${i + di},${j + dj}`;
      if (plitka.has(k) && !vidno.has(k)) {
        vidno.add(k);
        och.push(k);
      }
    }
  }
  check(vidno.size === plitka.size, `${P}: плитка не одним куском`);
  check(
    rasstoyanieR(plan, chastiId(plan, 'vorota'), [
      ...plan.dorozhki,
      ...plan.ploshchadki.flatMap((p) => p.chasti),
    ]) === 0,
    `${P}: плитка не начинается у ворот`,
  );
  /* Контуры строений — одним куском. */
  for (const o of plan.obekty.filter((x) => ZALITYE.has(x.tip) && x.chasti.length > 0)) {
    try {
      const k = G.kontur(o.chasti);
      check(k.length >= 4, `${P}: у ${o.id} контур из ${k.length} вершин`);
      check(
        G.storonyKontura(k).reduce((a, b) => a + b, 0) * plan.kletka === perimetrR(plan, o.chasti),
        `${P}: периметр ${o.id} не сходится`,
      );
    } catch (e) {
      check(false, `${P}: ${o.id} — ${e.message}`);
    }
  }
  /* Номера: внутри участка, не друг на друге, у строений — внутри строения. */
  for (const o of plan.obekty) {
    const [x, y] = o.metka;
    check(
      x > 0.4 && y > 0.4 && x < plan.w - 0.4 && y < plan.h - 0.4,
      `${P}: номер ${o.id} у забора`,
    );
    for (const b of plan.obekty) {
      if (b.id !== o.id)
        check(
          Math.hypot(b.metka[0] - x, b.metka[1] - y) >= 1,
          `${P}: номера ${o.id} и ${b.id} налезают`,
        );
    }
    if (ZALITYE.has(o.tip) && o.tip !== 'mangal') {
      check(
        o.chasti.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h),
        `${P}: номер ${o.id} не внутри объекта`,
      );
    }
  }
  /* Значки — внутри участка и не на строениях и плитке. */
  const cvetniki = plan.obekty.filter((o) => o.tip === 'cvetnik').map((o) => o.id);
  const zanyato = new Set(vse.filter((v) => !cvetniki.includes(v.imya)).flatMap((v) => [...v.s]));
  const vCvetnike = new Set(vse.filter((v) => cvetniki.includes(v.imya)).flatMap((v) => [...v.s]));
  for (const z of plan.znachki) {
    const k = `${Math.floor(z.x * R)},${Math.floor(z.y * R)}`;
    if (z.tip === 'cvetok') check(vCvetnike.has(k), `${P}: цветок (${z.x}, ${z.y}) не в цветнике`);
    else
      check(
        !zanyato.has(k) && !vCvetnike.has(k),
        `${P}: значок ${z.tip} (${z.x}, ${z.y}) стоит на объекте или плитке`,
      );
  }
  /* Номера, названные в тексте, — не в таблице задания 1; в таблицу — не меньше четырёх. */
  const vTekste = [...plan.opisanie.matchAll(/\{([a-z-]+)\}/g)].map((m) => m[1]);
  for (const id of vTekste) {
    check(ids.includes(id), `${P}: в описании {${id}}, такого объекта нет`);
    check(
      !plan.obekty.find((o) => o.id === id)?.vTablicu,
      `${P}: номер ${id} дан в тексте, но объект — в таблице`,
    );
  }
  check(
    plan.obekty.filter((o) => o.vTablicu).length >= 4,
    `${P}: для задания 1 меньше четырёх объектов`,
  );
  /* «Справа/слева от ворот находится X» — сходится с планом. */
  for (const m of plan.opisanie.matchAll(
    /(справа|слева) от ворот(?:, [^,]+,)? (?:находится |стоит |расположен )?(жилой дом|гараж|сарай|баня)/g,
  )) {
    const id = Object.entries({
      'жилой дом': 'dom',
      гараж: 'garazh',
      сарай: 'saray',
      баня: 'banya',
    }).find(([k]) => k === m[2])[1];
    check(
      storonaOtVorot(plan, id) === m[1],
      `${P}: в описании «${m[0]}», а на плане ${id} ${storonaOtVorot(plan, id)}`,
    );
  }
  for (const m of plan.opisanie.matchAll(/а (справа|слева)(?: от ворот)? — (гараж|сарай|баня)/g)) {
    const id = { гараж: 'garazh', сарай: 'saray', баня: 'banya' }[m[2]];
    check(
      storonaOtVorot(plan, id) === m[1],
      `${P}: в описании «${m[0]}», а на плане ${id} ${storonaOtVorot(plan, id)}`,
    );
  }
  /* Площади, названные в тексте, сходятся с планом. */
  for (const o of plan.obekty.filter((x) => x.ploshchadVTekste)) {
    const s = plosh(plan, o.id);
    check(
      new RegExp(`${o.nazvanie.im} площадью ${s} кв\\. м`).test(plan.opisanie),
      `${P}: в описании нет «${o.nazvanie.im} площадью ${s} кв. м»`,
    );
  }
  for (const p of plan.ploshchadki.filter((x) => x.ploshchadVTekste)) {
    const s = m2r(plan, rastr(p.chasti));
    check(
      plan.opisanie.includes(`площадью ${s} кв. м`),
      `${P}: площадь площадки ${p.id} (${s}) не названа в описании`,
    );
  }
  check(
    plan.opisanie.includes(plan.plitka === 100 ? '1 м × 1 м' : '50 см × 50 см'),
    `${P}: размер плитки в описании не тот`,
  );
  /* Для задания 2 есть расстояние «наискосок» (по теореме Пифагора) — кроме плана ФИПИ. */
  if (plan.id !== 'fipi') {
    check(
      Z.paryRasstoyaniy(plan).some(([a, b]) => {
        const r = G.rasstoyanie(chastiId(plan, a), chastiId(plan, b));
        return r.dx > 0 && r.dy > 0;
      }),
      `${P}: нет расстояния по теореме Пифагора`,
    );
  }
}

/* ── 2. Задачник ───────────────────────────────────────────────── */

const { RAZBOR, RAZBOR_2 } = requireSrc('content/oge/uchastok/razbor.ts');
const fipi = [...RAZBOR, ...RAZBOR_2];
check(fipi.length === 12, `ФИПИ: в разборе ${fipi.length} вопросов, в примерах решений 12`);
for (const p of fipi) {
  check(
    p.vopros.klyuch.otvet === p.otvetZadachnika,
    `ФИПИ: «${p.vopros.tekst.slice(0, 60)}…» — ${p.vopros.klyuch.otvet}, в задачнике ${p.otvetZadachnika}`,
  );
}
for (const p of RAZBOR.slice(0, 9)) {
  const { PLAN_FIPI } = requireSrc('content/oge/uchastok/plany.ts');
  const x = pereschet(PLAN_FIPI, Z.nomeraFipi(PLAN_FIPI), p.vopros);
  check(
    odinakovo(p.vopros.klyuch.otvet, x),
    `ФИПИ: пересчёт «${p.vopros.tekst.slice(0, 50)}…» — ${x}`,
  );
}

let sverenoZadachnika = fipi.length;
const funkcii = {
  tablica: (plan, n, [ids]) => Z.voprosTablica(plan, n, ids),
  rasstoyanie: (plan, n, [a, b]) => Z.voprosRasstoyanie(plan, n, a, b),
  perimetr: (plan, n) => Z.voprosPerimetr(plan, n),
  ploshchad: (plan, n, [id]) => Z.voprosPloshchad(plan, n, id),
  grunt: (plan, n) => Z.voprosGrunt(plan, n),
  plitka: (plan, n, [chto, up, sad]) => Z.voprosPlitka(plan, chto, up, sad === true),
  plitkaM2: (plan, n, [chto, paket]) => Z.voprosPlitkaM2(plan, chto, paket),
  dolya: (plan, n, [id]) => Z.voprosDolya(plan, n, id),
  dolyaOgoroda: (plan, n) => Z.voprosDolyaOgoroda(plan, n),
  dolyaPlitki: (plan) => Z.voprosDolyaPlitki(plan),
  dolyaStroeniy: (plan, n) => Z.voprosDolyaStroeniy(plan, n),
  procent: (plan, n, [a, b]) => Z.voprosProcent(plan, n, a, b),
};
for (const [nomer, planId, f, args, otvet, tekst] of ZADACHI) {
  const plan = PLANY_ZADACHNIKA.find((p) => p.id === planId);
  const n = Z.nomeraFipi(plan);
  let q;
  try {
    q = funkcii[f](plan, n, args);
  } catch (e) {
    check(false, `Задачник ${nomer}: ${e.message}`);
    continue;
  }
  check(
    q.klyuch.otvet === otvet,
    `Задачник ${nomer}: генератор ${q.klyuch.otvet}, решение ${otvet}`,
  );
  check(
    odinakovo(otvet, pereschet(plan, n, q)),
    `Задачник ${nomer}: пересчёт ${pereschet(plan, n, q)}, решение ${otvet}`,
  );
  if (tekst !== undefined)
    check(
      q.tekst === tekst,
      `Задачник ${nomer}: формулировка\n      «${q.tekst}»\n    в задачнике\n      «${tekst}»`,
    );
  sverenoZadachnika += 1;
}
for (const [nomer, [kg, mg, rg, cg], [ke, me, pe, ce], otvet] of OTOPLENIE) {
  const o = {
    gaz: { kotel: kg, montazh: mg, raskhod: rg, tsena: cg },
    elektro: { kotel: ke, montazh: me, moshchnost: pe, tsena: ce },
  };
  check(
    T.chasyOtopleniya(o) === otvet,
    `Задачник ${nomer}: отопление ${T.chasyOtopleniya(o)}, решение ${otvet}`,
  );
  check(T.zadachaOtopleniya(o).otvet === otvet, `Задачник ${nomer}: задача отопления`);
  sverenoZadachnika += 1;
}
for (const [nomer, m, otvet] of KRASKA) {
  const k = {
    ploshchad: 232,
    magaziny: m.map(([raskhod, massa, tsena, dostavka]) => ({ raskhod, massa, tsena, dostavka })),
  };
  check(
    T.zadachaKraski(k).otvet === otvet,
    `Задачник ${nomer}: краска ${T.zadachaKraski(k).otvet}, решение ${otvet}`,
  );
  sverenoZadachnika += 1;
}
check(G.dorozhki(AVDEEVO).povtor === 2, 'Авдеево: перекрёстков не 2');

/* ── 3. Случайные варианты ─────────────────────────────────────── */

const ZYOREN = 5000;
const vidy = new Map();
const vidyPlana = new Map();
const VSE_VIDY = [
  'tablica',
  'rasstoyanie',
  'perimetr',
  'ploshchad',
  'grunt',
  'plitka',
  'plitkaM2',
  'dolya',
  'dolyaOgoroda',
  'dolyaPlitki',
  'dolyaStroeniy',
  'procent',
  'otoplenie',
  'kraska',
];
let pifagor = 0;
let voprosov = 0;
for (let z = 1; z <= ZYOREN; z += 1) {
  const v = Z.variant(PLANY, z);
  check(v.voprosy.length === 5, `зерно ${z}: вопросов не 5`);
  const cifry = Object.values(v.nomera);
  check(
    new Set(cifry).size === cifry.length && cifry.every((c) => c >= 1 && c <= 9),
    `зерно ${z}: номера объектов ${cifry}`,
  );
  const [q1] = v.voprosy;
  check(
    /^\d{4}$/.test(q1.klyuch.otvet) && new Set(q1.klyuch.otvet).size === 4,
    `зерно ${z}: ответ задания 1 «${q1.klyuch.otvet}»`,
  );
  check(new Set(q1.obekty).size === 4, `зерно ${z}: повтор в таблице задания 1`);
  for (const q of v.voprosy) {
    voprosov += 1;
    vidy.set(q.vid, (vidy.get(q.vid) ?? 0) + 1);
    vidyPlana.set(`${v.plan.id}:${q.vid}`, 1);
    const x = pereschet(v.plan, v.nomera, q);
    check(
      odinakovo(q.klyuch.otvet, x),
      `зерно ${z}, ${v.plan.id}: «${q.tekst.slice(0, 70)}» — ${q.klyuch.otvet}, пересчёт ${x}`,
    );
    check(
      proverit(q.klyuch.otvet, q.klyuch).kind === 'right',
      `зерно ${z}: ответ «${q.klyuch.otvet}» не принят proverit`,
    );
    if (q.vid !== 'tablica') {
      check(
        normalizeAnswer(q.klyuch.otvet).ok,
        `зерно ${z}: «${q.klyuch.otvet}» — не запись бланка`,
      );
      check(
        !/,\d{3}/.test(q.klyuch.otvet),
        `зерно ${z}: ответ «${q.klyuch.otvet}» длиннее сотых (${q.tekst})`,
      );
      check(
        Number(q.klyuch.otvet.replace(',', '.')) > 0,
        `зерно ${z}: ответ «${q.klyuch.otvet}» не положительный`,
      );
    }
    const tekst = [q.tekst, ...q.reshenie, ...(q.tablica5?.stroki.flat() ?? [])].join(' ');
    /* Фигурные скобки — мусор шаблона, но не в формулах $…$: там «2{,}5». */
    check(
      !/NaN|undefined|Infinity|null/.test(tekst) && !/[{}]/.test(tekst.replace(/\$[^$]*\$/g, '')),
      `зерно ${z}: мусор в тексте (${q.tekst.slice(0, 50)})`,
    );
    check(
      !/\d\.\d/.test(tekst),
      `зерно ${z}: десятичная точка вместо запятой (${q.tekst.slice(0, 50)})`,
    );
    if (q.vid === 'rasstoyanie' && q.otrezok.dx > 0 && q.otrezok.dy > 0) pifagor += 1;
    if (q.tablica5 !== undefined) {
      const t = q.tablica5;
      check(
        t.stroki.every((r) => r.length === t.kolonki.length),
        `зерно ${z}: строки таблицы разной длины`,
      );
    }
    if (q.vid === 'kraska') {
      const [a, b] = q.tablica5.stroki.map((r) => r[1]);
      check(a !== b, `зерно ${z}: у магазинов одинаковый расход`);
    }
  }
  if (z % 1000 === 0) {
    check(
      JSON.stringify(Z.variant(PLANY, z)) === JSON.stringify(v),
      `зерно ${z}: вариант не повторяется`,
    );
  }
}
for (const vid of VSE_VIDY) check((vidy.get(vid) ?? 0) > 0, `ни разу не выпал вопрос «${vid}»`);
for (const p of PLANY) {
  for (const vid of [
    'tablica',
    'rasstoyanie',
    'perimetr',
    'ploshchad',
    'plitka',
    'plitkaM2',
    'procent',
    'otoplenie',
    'kraska',
  ]) {
    check(vidyPlana.has(`${p.id}:${vid}`), `${p.id}: ни разу не выпал вопрос «${vid}»`);
  }
}
check(pifagor > ZYOREN / 50, `расстояние по теореме Пифагора выпало ${pifagor} раз из ${ZYOREN}`);

if (failures.length > 0) {
  console.error(`Участок ОГЭ: расхождений ${failures.length} из ${checks}:`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(
  `Участок ОГЭ: планов ${PLANY.length}, сверено с задачником ${sverenoZadachnika} задач, вариантов ${ZYOREN} (${voprosov} вопросов, по теореме Пифагора — ${pifagor}), проверок ${checks} — расхождений нет.`,
);
console.log(`  виды: ${VSE_VIDY.map((v) => `${v} ${vidy.get(v) ?? 0}`).join(', ')}`);
