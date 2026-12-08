#!/usr/bin/env node
/* scripts/check-oge-listy-bumagi.mjs — ОГЭ, задания 1–5, сюжет «Листы бумаги».

   Запуск: pnpm test:oge-listy-bumagi (сборка не нужна).

   1. Раскладки листа А0 (content/oge/listy-bumagi/raskladki.ts): куски
      не накладываются и покрывают лист, площадь куска Аn — 1/2^n листа,
      у каждого куска стороны относятся как √2.
   2. Разбор ФИПИ (задачник, примеры решений): ответы генератора
      совпадают с ответами задачника.
   3. Тренажёр задачника «по 5» (14 задач, 70 вопросов): данные задач —
      ниже, в TREN. В файле задачника ответов нет, поэтому ответы решены
      вручную и сверяются дважды: с генератором и с точной моделью.
      Тексты вопросов сверяются с формулировками задачника.
   4. Случайные варианты: на тысячах зёрен каждый ответ пересчитан
      заново — по тексту вопроса и точной модели форматов (стороны А0 —
      2^(1/4) и 2^(−1/4) м), а не функциями генератора. Ответ — запись
      бланка, proverit признаёт его верным, разбор кончается этим же
      числом, в разборе нет NaN, все виды вопросов выпадают.

   Ненулевой код возврата — расхождение, оно печатается. */

import { requireSrc } from './lib/load-ts.mjs';

const { RASKLADKI } = requireSrc('content/oge/listy-bumagi/raskladki.ts');
const { RAZBOR, USLOVIE_FIPI } = requireSrc('content/oge/listy-bumagi/razbor.ts');
const F = requireSrc('lib/oge/listy-bumagi/formaty.ts');
const Z = requireSrc('lib/oge/listy-bumagi/zadachi.ts');
const { normalizeAnswer } = requireSrc('lib/otvet/index.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');
const { matem } = requireSrc('lib/oge/matem.ts');
const { typeset } = requireSrc('lib/tex.ts');
const { pokazOtveta } = requireSrc('lib/oge/chisla.ts');

/** Текст набирается KaTeX без ошибок (числа с разрядами, запятые, степени). */
const bezOshibokKatex = (s) => !/katex-error/.test(typeset(matem(s)));

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* ── Точная модель — независимо от formaty.ts ───────────────────── */
/** Стороны листа Аn в мм без округления: А0 — 2^(1/4) × 2^(−1/4) м. */
const tochno = (n) => ({
  dlina: 1000 * 2 ** (0.25 - n / 2),
  shirina: 1000 * 2 ** (-0.25 - n / 2),
});
const okr = (x, k) => Math.round(x / k) * k;
const blank = (x) => String(Math.round(x * 1e6) / 1e6).replace('.', ',');
const OTNOSHENIYA = {
  'bolshaya-k-menshey': Math.SQRT2,
  'menshaya-k-bolshey': Math.SQRT1_2,
  'diagonal-k-menshey': Math.sqrt(3),
  'diagonal-k-bolshey': Math.sqrt(1.5),
};
/** Формат листа по размерам в мм: площадь 1 м² / 2^n. */
const formatPoRazmeram = (L, W) => Math.round(Math.log2(1e6 / (L * W)));

/* ── 1. Раскладки ──────────────────────────────────────────────── */
check(RASKLADKI.length >= 6, `раскладок ${RASKLADKI.length}, нужно ФИПИ + 5 своих`);
check(new Set(RASKLADKI.map((r) => r.id)).size === RASKLADKI.length, 'повторяются id раскладок');
check(
  new Set(RASKLADKI.map((r) => r.khody.join())).size === RASKLADKI.length,
  'две раскладки режут лист одинаково',
);
check(
  RASKLADKI[0].id === 'fipi' && RASKLADKI[0].khody.join() === 'konec,konec,konec,konec,konec',
  'первая раскладка — не как у ФИПИ',
);
for (const r of RASKLADKI) {
  const { w, h, kuski, razrezy } = F.raskroy(r);
  const S = w * h;
  const eps = 1e-6 * S;
  check(kuski.length === r.khody.length + 1, `${r.id}: кусков ${kuski.length}`);
  check(razrezy.length === r.khody.length, `${r.id}: разрезов ${razrezy.length}`);
  check(
    Math.abs(kuski.reduce((s, k) => s + k.w * k.h, 0) - S) < eps,
    `${r.id}: куски не покрывают лист`,
  );
  kuski.forEach((k, i) => {
    const n = k.format ?? r.khody.length;
    check(Math.abs(k.w * k.h - S / 2 ** n) < eps, `${r.id}: кусок ${i} — не А${n} по площади`);
    const q = Math.max(k.w, k.h) / Math.min(k.w, k.h);
    check(Math.abs(q - Math.SQRT2) < 1e-9, `${r.id}: у куска ${i} стороны не как √2`);
    check(
      k.x >= -1e-9 && k.y >= -1e-9 && k.x + k.w <= w + 1e-9 && k.y + k.h <= h + 1e-9,
      `${r.id}: кусок ${i} вне листа`,
    );
    for (const m of kuski.slice(i + 1)) {
      const dx = Math.min(k.x + k.w, m.x + m.w) - Math.max(k.x, m.x);
      const dy = Math.min(k.y + k.h, m.y + m.h) - Math.max(k.y, m.y);
      check(!(dx > 1e-6 && dy > 1e-6), `${r.id}: куски накладываются`);
    }
  });
  check(
    kuski
      .filter((k) => k.format !== null)
      .map((k) => k.format)
      .join() === r.khody.map((_, i) => i + 1).join(),
    `${r.id}: подписи не А1…А${r.khody.length}`,
  );
}

/* Таблица размеров — с точностью до мм (усечение, как в ISO 216). */
F.RAZMERY.forEach((r, n) => {
  const t = tochno(n);
  check(
    Math.abs(r.dlina - t.dlina) < 1 && Math.abs(r.shirina - t.shirina) < 1,
    `А${n}: размеры ${r.dlina}×${r.shirina} не сходятся с точными`,
  );
});

/* ── 2. Разбор ФИПИ ────────────────────────────────────────────── */
check(RAZBOR.length === 9, `ФИПИ: в разборе ${RAZBOR.length} вопросов, в задачнике 9`);
check(
  USLOVIE_FIPI.stroki.map((s) => `${s.dlina}×${s.shirina}`).join(' ') ===
    '210×148 594×420 1189×841 420×297',
  'ФИПИ: таблица не как в задачнике',
);
for (const p of RAZBOR) {
  for (const s of [
    p.vopros.tekst,
    ...p.vopros.reshenie,
    pokazOtveta(p.vopros.klyuch.otvet, p.vopros.klyuch.tip === 'cifry'),
  ]) {
    check(bezOshibokKatex(s), `ФИПИ: KaTeX не набирает «${s}»`);
  }
  check(
    p.vopros.klyuch.otvet === p.otvetZadachnika,
    `ФИПИ: «${p.vopros.tekst.slice(0, 70)}…» — ${p.vopros.klyuch.otvet}, в задачнике ${p.otvetZadachnika}`,
  );
}

/* ── 3. Тренажёр задачника «по 5» ──────────────────────────────── */
/* stroki — форматы листов № 1–4 (размеры — из таблицы задачника, в
   задаче 10 у А0 там 1189 × 840); v — пять вопросов с ответами,
   решёнными вручную. */
const ISO = F.RAZMERY;
const TREN = [
  {
    z: 1,
    stroki: [4, 3, 0, 1],
    v: [
      ['s', '3421'],
      ['k', 0, 4, '16'],
      ['r', 5, 'shirina', 10, '150'],
      ['p', 3, '1250'],
      ['o', 5, 'menshaya-k-bolshey', '0,7'],
    ],
  },
  {
    z: 2,
    stroki: [2, 3, 0, 5],
    v: [
      ['s', '3124'],
      ['k', 0, 5, '32'],
      ['r', 1, 'shirina', 10, '590'],
      ['p', 2, '2500'],
      ['o', 6, 'bolshaya-k-menshey', '1,4'],
    ],
  },
  {
    z: 3,
    stroki: [6, 3, 4, 1],
    v: [
      ['s', '4231'],
      ['k', 0, 6, '64'],
      ['r', 7, 'dlina', 5, '105'],
      ['p', 4, '625'],
      ['sh', 3, 4, 17, '12'],
    ],
  },
  {
    z: 4,
    stroki: [2, 6, 5, 1],
    v: [
      ['s', '4132'],
      ['k', 3, 6, '8'],
      ['r', 4, 'dlina', 10, '300'],
      ['p', 1, '5000'],
      ['sh', 4, 5, 16, '11'],
    ],
  },
  {
    z: 5,
    stroki: [5, 2, 6, 3],
    v: [
      ['s', '2413'],
      ['k', 2, 4, '4'],
      ['r', 4, 'shirina', 10, '210'],
      ['p', 6, '156,25'],
      ['m', 3, 200, 80, '2000'],
    ],
  },
  {
    z: 6,
    stroki: [4, 6, 2, 5],
    v: [
      ['s', '3142'],
      ['k', 2, 6, '16'],
      ['r', 3, 'dlina', 10, '420'],
      ['p', 5, '312,5'],
      ['m', 1, 80, 120, '4800'],
    ],
  },
  {
    z: 7,
    stroki: [5, 1, 3, 6],
    v: [
      ['s', '2314'],
      ['k', 0, 3, '8'],
      ['r', 0, 'shirina', 10, '840'],
      ['o', 2, 'diagonal-k-menshey', '1,7'],
      ['sh', 4, 5, 20, '14'],
    ],
  },
  {
    z: 8,
    stroki: [5, 2, 3, 1],
    v: [
      ['s', '4231'],
      ['k', 2, 3, '2'],
      ['r', 6, 'dlina', 5, '150'],
      ['o', 7, 'diagonal-k-menshey', '1,7'],
      ['sh', 5, 4, 12, '17'],
    ],
  },
  {
    z: 9,
    stroki: [6, 5, 3, 4],
    v: [
      ['s', '3421'],
      ['k', 1, 4, '8'],
      ['r', 2, 'shirina', 10, '420'],
      ['o', 0, 'diagonal-k-bolshey', '1,2'],
      ['sh', 3, 4, 21, '15'],
    ],
  },
  {
    z: 10,
    stroki: [4, 0, 5, 2],
    a0: { dlina: 1189, shirina: 840 },
    v: [
      ['s', '2413'],
      ['k', 0, 5, '32'],
      ['r', 3, 'dlina', 10, '420'],
      ['o', 2, 'diagonal-k-bolshey', '1,2'],
      ['sh', 5, 4, 17, '24'],
    ],
  },
  {
    z: 11,
    stroki: [1, 0, 4, 2],
    v: [
      ['s', '2143'],
      ['k', 1, 6, '32'],
      ['r', 3, 'shirina', 10, '300'],
      ['o', 3, 'menshaya-k-bolshey', '0,7'],
      ['m', 2, 100, 96, '2400'],
    ],
  },
  {
    z: 12,
    stroki: [2, 3, 6, 4],
    v: [
      ['s', '1243'],
      ['k', 3, 5, '4'],
      ['r', 1, 'dlina', 10, '840'],
      ['o', 1, 'bolshaya-k-menshey', '1,4'],
      ['m', 4, 500, 80, '2500'],
    ],
  },
  {
    z: 13,
    stroki: [3, 4, 1, 5],
    v: [
      ['s', '3124'],
      ['k', 1, 5, '16'],
      ['r', 2, 'dlina', 10, '590'],
      ['o', 4, 'menshaya-k-bolshey', '0,7'],
      ['m', 6, 320, 108, '540'],
    ],
  },
  {
    z: 14,
    stroki: [1, 3, 2, 4],
    v: [
      ['s', '1324'],
      ['k', 1, 3, '4'],
      ['r', 5, 'dlina', 10, '210'],
      ['o', 6, 'bolshaya-k-menshey', '1,4'],
      ['m', 4, 800, 80, '4000'],
    ],
  },
];

/* Формулировки задачника (задача 3 и задача 5) — дословно. */
const TEKSTY = {
  '3:2': 'Сколько листов формата А6 получится из одного листа формата А0?',
  '3:3':
    'Найдите длину листа бумаги формата А7. Ответ дайте в миллиметрах и округлите до ближайшего целого числа, кратного 5.',
  '3:4': 'Найдите площадь листа формата А4. Ответ дайте в квадратных сантиметрах.',
  '3:5':
    'Размер (высота) типографского шрифта измеряется в пунктах. Один пункт равен $1/72$ дюйма, то есть 0,3528 мм. Какой высоты нужен шрифт (в пунктах), чтобы текст был расположен на листе формата А4 так же, как этот же текст, напечатанный шрифтом высотой 17 пунктов на листе формата А3? Размер шрифта округляется до целого.',
  '5:5':
    'Бумагу формата А3 упаковали в пачки по 200 листов. Найдите массу пачки, если масса бумаги площади 1 кв. м равна 80 г. Ответ дайте в граммах.',
  '1:5':
    'Найдите отношение длины меньшей стороны листа формата А5 к большей. Ответ округлите до десятых.',
  '7:4':
    'Найдите отношение длины диагонали листа формата А2 к его меньшей стороне. Ответ округлите до десятых.',
  '9:4':
    'Найдите отношение длины диагонали листа формата А0 к его большей стороне. Ответ округлите до десятых.',
  '1:1':
    'Установите соответствие между форматами и номерами листов бумаги из таблицы. Заполните таблицу, в бланк ответов перенесите последовательность четырёх цифр.',
};

/** Ответ точной модели для вопроса из фикстуры. */
function tochnyyOtvet(q) {
  switch (q[0]) {
    case 'k':
      return blank(2 ** (q[2] - q[1]));
    case 'r':
      return blank(okr(tochno(q[1])[q[2]], q[3]));
    case 'p':
      return blank(10000 / 2 ** q[1]);
    case 'o':
      return blank(Math.round(OTNOSHENIYA[q[2]] * 10) / 10);
    case 'm':
      return blank((q[2] * q[3]) / 2 ** q[1]);
    case 'sh':
      return blank(Math.round(q[3] * 2 ** ((q[1] - q[2]) / 2)));
    default:
      return null;
  }
}

let sverenoZadachnik = 0;
for (const t of TREN) {
  const u = {
    stroki: t.stroki.map((f) => ({ format: f, ...(f === 0 && t.a0 ? t.a0 : ISO[f]) })),
  };
  t.v.forEach((q, i) => {
    let v;
    switch (q[0]) {
      case 's':
        v = Z.voprosSootvetstvie(u);
        break;
      case 'k':
        v = Z.voprosKolichestvo(q[1], q[2]);
        break;
      case 'r':
        v = Z.voprosRazmer(u, q[1], q[2], { k: q[3] });
        check(
          F.kratnost(q[1]) === q[3],
          `задача ${t.z}.${i + 1}: кратность ${q[3]}, а генератор взял бы ${F.kratnost(q[1])}`,
        );
        break;
      case 'p':
        v = Z.voprosPloshchad(q[1]);
        break;
      case 'o':
        v = Z.voprosOtnoshenie(u, q[1], q[2]);
        break;
      case 'm':
        v = Z.voprosMassa(q[1], q[2], q[3]);
        break;
      case 'sh':
        v = Z.voprosShrift(u, q[1], q[2], q[3]);
        break;
    }
    const otvet = q[q.length - 1];
    check(
      v.klyuch.otvet === otvet,
      `задача ${t.z}.${i + 1}: генератор ${v.klyuch.otvet}, решено ${otvet} (${v.tekst.slice(0, 60)}…)`,
    );
    const tn = q[0] === 's' ? null : tochnyyOtvet(q);
    if (tn !== null)
      check(tn === otvet, `задача ${t.z}.${i + 1}: точная модель ${tn}, решено ${otvet}`);
    const tekst = TEKSTY[`${t.z}:${i + 1}`];
    if (tekst !== undefined)
      check(
        v.tekst === tekst,
        `задача ${t.z}.${i + 1}: текст не как в задачнике:\n    ${v.tekst}\n    ${tekst}`,
      );
    sverenoZadachnik += 1;
  });
  /* Задание 1 — ещё и по площади каждого листа. */
  const poPloshchadi = [...u.stroki]
    .map((s, i) => ({ f: formatPoRazmeram(s.dlina, s.shirina), n: i + 1 }))
    .sort((a, b) => a.f - b.f)
    .map((x) => x.n)
    .join('');
  check(
    poPloshchadi === t.v[0][1],
    `задача ${t.z}.1: по площадям листов ${poPloshchadi}, решено ${t.v[0][1]}`,
  );
}

/* ── 4. Случайные варианты ─────────────────────────────────────── */
const ZYOREN = 5000;
const vidy = new Map();
const otnosheniya = new Set();
const storony = new Set();
const raskladki = new Set();
const unikalnye = new Set();
const sch = (k) => vidy.set(k, (vidy.get(k) ?? 0) + 1);

/** Пересчёт ответа по тексту вопроса и таблице — без генератора. */
function pereschet(q, u) {
  const t = q.tekst;
  let m;
  switch (q.vid) {
    case 'sootvetstvie': {
      const f = u.stroki.map((s, i) => ({ f: formatPoRazmeram(s.dlina, s.shirina), n: i + 1 }));
      return f
        .sort((a, b) => a.f - b.f)
        .map((x) => x.n)
        .join('');
    }
    case 'kolichestvo':
      m = t.match(/^Сколько листов формата А(\d) получится из одного листа формата А(\d)\?$/);
      return m && blank(2 ** (Number(m[1]) - Number(m[2])));
    case 'razmer':
      m = t.match(
        /^Найдите (длину|ширину) листа бумаги формата А(\d)\. Ответ дайте в миллиметрах и округлите до ближайшего целого числа, кратного (\d+)\.$/,
      );
      return (
        m && blank(okr(tochno(Number(m[2]))[m[1] === 'длину' ? 'dlina' : 'shirina'], Number(m[3])))
      );
    case 'ploshchad':
      m = t.match(/^Найдите площадь листа формата А(\d)\. Ответ дайте в квадратных сантиметрах\.$/);
      return m && blank(10000 / 2 ** Number(m[1]));
    case 'otnoshenie':
    case 'diagonal': {
      m = t.match(
        /^Найдите отношение длины (большей|меньшей) стороны листа формата А\d к (меньшей|большей)\. Ответ округлите до десятых\.$/,
      );
      if (m) {
        otnosheniya.add(m[1]);
        return blank(Math.round((m[1] === 'большей' ? Math.SQRT2 : Math.SQRT1_2) * 10) / 10);
      }
      m = t.match(
        /^Найдите отношение длины диагонали листа формата А\d к его (меньшей|большей) стороне\. Ответ округлите до десятых\.$/,
      );
      if (m) {
        otnosheniya.add(`диагональ к ${m[1]}`);
        return blank(Math.round((m[1] === 'меньшей' ? Math.sqrt(3) : Math.sqrt(1.5)) * 10) / 10);
      }
      return null;
    }
    case 'massa':
      m = t.match(
        /^Бумагу формата А(\d) упаковали в пачки по (\d+) листов\. Найдите массу пачки, если масса бумаги площади 1 кв\. м равна (\d+) г\. Ответ дайте в граммах\.$/,
      );
      return m && blank((Number(m[2]) * Number(m[3])) / 2 ** Number(m[1]));
    case 'shrift':
      m = t.match(
        /на листе формата А(\d) так же, как этот же текст, напечатанный шрифтом высотой (\d+) пункт(?:а|ов)? на листе формата А(\d)\?/,
      );
      return m && blank(Math.round(Number(m[2]) * 2 ** ((Number(m[3]) - Number(m[1])) / 2)));
    default:
      return null;
  }
}

for (let z = 1; z <= ZYOREN; z += 1) {
  const v = Z.variant(RASKLADKI, z);
  raskladki.add(v.raskladka.id);
  check(v.voprosy.length === 5, `зерно ${z}: вопросов не 5`);
  const f = v.uslovie.stroki.map((s) => s.format);
  check(
    new Set(f).size === 4 && f.every((x) => x >= 0 && x <= 6),
    `зерно ${z}: форматы таблицы ${f}`,
  );
  v.uslovie.stroki.forEach((s) =>
    check(
      s.dlina === ISO[s.format].dlina && s.shirina === ISO[s.format].shirina,
      `зерно ${z}: размеры А${s.format} не из таблицы`,
    ),
  );
  unikalnye.add(JSON.stringify(v.voprosy.map((q) => [q.tekst, q.klyuch.otvet]).concat(f)));

  const [q1] = v.voprosy;
  check(
    q1.vid === 'sootvetstvie' &&
      /^[1-4]{4}$/.test(q1.klyuch.otvet) &&
      new Set(q1.klyuch.otvet).size === 4,
    `зерно ${z}: ответ задания 1 «${q1.klyuch.otvet}»`,
  );
  check(
    q1.formaty.length === 4 && new Set(q1.formaty).size === 4,
    `зерно ${z}: в задании 1 повторяются форматы`,
  );
  check(
    v.voprosy[1].vid === 'kolichestvo' && v.voprosy[2].vid === 'razmer',
    `зерно ${z}: задания 2–3 не того вида`,
  );
  check(
    !(v.voprosy[3].vid === 'otnoshenie' && v.voprosy[4].vid === 'otnoshenie'),
    `зерно ${z}: два отношения сторон подряд`,
  );

  v.voprosy.forEach((q, i) => {
    sch(q.vid);
    sch(`${v.raskladka.id}:${q.vid}`);
    const p = pereschet(q, v.uslovie);
    check(p !== null, `зерно ${z}: текст вопроса не разобран: ${q.tekst}`);
    check(
      p === q.klyuch.otvet,
      `зерно ${z}, задание ${i + 1}: ключ ${q.klyuch.otvet}, пересчёт ${p} (${q.tekst})`,
    );
    check(
      proverit(q.klyuch.otvet, q.klyuch).kind === 'right',
      `зерно ${z}: ключ «${q.klyuch.otvet}» не проходит proverit`,
    );
    if (q.klyuch.tip === 'chislo') {
      const n = normalizeAnswer(q.klyuch.otvet);
      check(
        n.ok && Number.isFinite(Number(n.value)),
        `зерно ${z}: ответ «${q.klyuch.otvet}» — не запись бланка`,
      );
      check(
        !/,\d{4}/.test(q.klyuch.otvet),
        `зерно ${z}: ответ «${q.klyuch.otvet}» — длинная дробь`,
      );
      check(Number(q.klyuch.otvet.replace(',', '.')) > 0, `зерно ${z}: ответ не положителен`);
    }
    check(
      !q.reshenie.some((s) => /NaN|undefined|Infinity|null/.test(s)),
      `зерно ${z}: в разборе мусор (${q.tekst})`,
    );
    check(q.reshenie.length >= 2, `зерно ${z}: разбор короче двух шагов`);
    /* Разбор кончается ответом: последнее число последнего шага — ключ. */
    const posl = q.reshenie[q.reshenie.length - 1].replace(/[.)]?$/, '');
    const chisla = posl.match(/\d[\d ]*(?:,\d+)?/g) ?? [];
    const pokaz =
      q.klyuch.tip === 'cifry'
        ? q.klyuch.otvet
        : F.chislo(Number(q.klyuch.otvet.replace(',', '.')));
    check(
      chisla[chisla.length - 1] === pokaz ||
        posl.endsWith(pokaz) ||
        posl.includes(`${pokaz} (г)`) ||
        posl.includes(`${pokaz} см²`),
      `зерно ${z}: разбор не кончается ответом ${pokaz}: «${posl}»`,
    );
    if (q.vid === 'razmer') storony.add(/длину/.test(q.tekst) ? 'длина' : 'ширина');
  });

  /* KaTeX — на первых зёрнах (набор медленный). */
  if (z <= 400) {
    for (const q of v.voprosy) {
      for (const s of [
        q.tekst,
        ...q.reshenie,
        pokazOtveta(q.klyuch.otvet, q.klyuch.tip === 'cifry'),
      ]) {
        check(bezOshibokKatex(s), `зерно ${z}: KaTeX не набирает «${s}»`);
      }
    }
  }

  if (z % 1000 === 0) {
    check(
      JSON.stringify(Z.variant(RASKLADKI, z)) === JSON.stringify(v),
      `зерно ${z}: вариант не повторяется`,
    );
  }
}

for (const vid of [
  'sootvetstvie',
  'kolichestvo',
  'razmer',
  'ploshchad',
  'otnoshenie',
  'diagonal',
  'massa',
  'shrift',
]) {
  check((vidy.get(vid) ?? 0) > 0, `ни разу не выпал вопрос «${vid}»`);
}
for (const r of RASKLADKI) {
  check(raskladki.has(r.id), `раскладка ${r.id} ни разу не выпала`);
  for (const vid of ['massa', 'shrift', 'ploshchad']) {
    check((vidy.get(`${r.id}:${vid}`) ?? 0) > 0, `${r.id}: ни разу не выпал «${vid}»`);
  }
}
check(otnosheniya.size === 4, `выпали не все отношения: ${[...otnosheniya]}`);
check(storony.size === 2, `выпали не обе стороны листа: ${[...storony]}`);
check(unikalnye.size > ZYOREN * 0.98, `различных вариантов ${unikalnye.size} из ${ZYOREN}`);

/* Выбранная раскладка — та, что просили. */
for (const r of RASKLADKI)
  check(Z.variant(RASKLADKI, 7, r.id).raskladka.id === r.id, `раскладка ${r.id} не выбирается`);

if (failures.length > 0) {
  console.error(`Листы бумаги ОГЭ: расхождений ${failures.length} из ${checks}:`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(
  `Листы бумаги ОГЭ: раскладок ${RASKLADKI.length}, разбор ФИПИ ${RAZBOR.length}/9, задач задачника сверено ${sverenoZadachnik}, вариантов ${ZYOREN}, различных ${unikalnye.size}, проверок ${checks} — расхождений нет.`,
);
