#!/usr/bin/env node
/* scripts/check-oge-pechi.mjs — ОГЭ, задания 1–5, сюжет «Печь для бани».

   Запуск: pnpm test:oge-pechi (сборка не нужна).

   1. Наборы данных (content/oge/pechi/nabory.ts) устроены как у ФИПИ:
      две дровяные печи и одна электрическая, по объёму подходит ровно
      одна дровяная и электрическая, массы, цены и границы объёмов
      разные, электрическая дешевле дровяной, а с кабелем — дороже.
   2. Разбор задачи ФИПИ: ответы генератора совпадают с ответами
      задачника (примеры решений).
   3. Тренажёры задачника («тренажёр», «тренажёр по 5»): генератор на
      их числах даёт ответы, решённые вручную (scripts/lib/oge-pechi-
      zadachnik.mjs).
   4. Случайные варианты: на тысячах зёрен каждый ответ пересчитан здесь
      заново — в целых сантиметрах и рублях, без функций генератора;
      ответ — верная запись бланка (proverit), без NaN и бесконечных
      дробей; в задании 1 числа строки разные; все виды вопросов и все
      наборы выпадают; каждая строка разбора набирается KaTeX без ошибок.

   Ненулевой код возврата — расхождение, оно печатается. */

import { requireSrc } from './lib/load-ts.mjs';
import { NABORY_ZADACHNIKA, ZADACHI_ZADACHNIKA } from './lib/oge-pechi-zadachnik.mjs';

const { NABORY } = requireSrc('content/oge/pechi/nabory.ts');
const { RAZBOR } = requireSrc('content/oge/pechi/razbor.ts');
const Z = requireSrc('lib/oge/pechi/zadachi.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');
const { matem } = requireSrc('lib/oge/matem.ts');
const { typeset } = requireSrc('lib/tex.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok && failures.length < 60) failures.push(what);
  if (!ok) failures.count = (failures.count ?? 0) + 1;
}

/* ── Свой счёт: длины в сантиметрах, деньги в рублях — только целые. ── */
const sm = (m) => Math.round(m * 100);
/** Запись бланка из дроби ch/zn с конечной записью: «15,84», «20570». */
function blank(ch, zn) {
  const g = (a, b) => (b === 0 ? a : g(b, a % b));
  const d = g(Math.abs(ch), zn);
  let c = ch / d;
  let z = zn / d;
  let k = 0;
  while (z % 2 === 0 || z % 5 === 0) {
    if (z % 2 === 0) {
      z /= 2;
      c *= 5;
    } else {
      z /= 5;
      c *= 2;
    }
    k += 1;
  }
  if (z !== 1) return null;
  const s = String(c).padStart(k + 1, '0');
  return k === 0 ? s : `${s.slice(0, -k)},${s.slice(-k)}`.replace(/,?0+$/, '');
}
/** Объём парилки в см³ и границы печей в см³ — сравнение без дробей. */
const obemSm3 = (p) => sm(p.dlina) * sm(p.shirina) * sm(p.vysota);
const goditsya = (pech, v3) => v3 >= sm(pech.obemMin) * 1e4 && v3 <= sm(pech.obemMax) * 1e4;
const podkhodyashchaya = (n) =>
  n.pechi.filter((p) => p.tip === 'drova' && goditsya(p, obemSm3(n.parilka)));
const el = (n) => n.pechi.find((p) => p.tip === 'elektro');
const pechN = (n, k) => n.pechi.find((p) => p.nomer === k);

/** Ответ вопроса, посчитанный заново по набору и dannye. */
function pereschet(n, v) {
  const p = n.parilka;
  const a = sm(p.dlina);
  const b = sm(p.shirina);
  const c = sm(p.vysota);
  const dd = v.dannye;
  switch (v.vid) {
    case 'massy':
    case 'stoimosti':
    case 'obemMax':
    case 'obemMin': {
      const pole = { massy: 'massa', stoimosti: 'tsena', obemMax: 'obemMax', obemMin: 'obemMin' }[
        v.vid
      ];
      /* По числам строки — обратно к номерам, поиском по таблице. */
      return v.sootvetstvie.znacheniya
        .map((s) => Number(s.replace(/\s/g, '').replace(',', '.')))
        .map((x) => n.pechi.find((q) => q[pole] === x).nomer)
        .join('');
    }
    case 'obem':
      return blank(a * b * c, 1e6);
    case 'pol':
    case 'potolok':
      return blank(a * b, 1e4);
    case 'steny':
      return blank(2 * (a + b) * c - p.dverShirina * sm(p.dverVysota), 1e4);
    case 'deshevle':
      return String(el(n).tsena + n.kabel - podkhodyashchaya(n)[0].tsena);
    case 'dorozhe':
      return String(podkhodyashchaya(n)[0].tsena - el(n).tsena);
    case 'drovaDostavka':
      return String(podkhodyashchaya(n)[0].tsena + dd.dostavka);
    case 'elektroDostavka':
      return String(el(n).tsena + n.kabel + dd.dostavka);
    case 'skidkaDrova':
    case 'skidkaElektro':
      return blank(pechN(n, dd.nomer).tsena * (100 - dd.procent), 100);
    case 'proshlyyGod':
      return blank(pechN(n, dd.nomer).tsena * 100, 100 - dd.skidki[dd.nomer - 1]);
    case 'dostavkaSkidka': {
      const t = pechN(n, dd.nomer).tsena;
      const est = t > dd.porog;
      return blank(
        t * (100 - (est ? dd.naTovar : 0)) + dd.dostavka * (100 - (est ? dd.naDostavku : 0)),
        100,
      );
    }
    case 'arkaCentr': {
      const r2 = v.arka.h ** 2 + (v.arka.w / 2) ** 2;
      let r = 0;
      while ((r + 1) * (r + 1) <= r2) r += 1;
      return r * r === r2 ? String(r) : null;
    }
    case 'arkaSegment': {
      /* Перебором: R в десятых, при котором |OB|² − R² меняет знак
         (OB — от центра на высоте H − R до конца дуги). */
      const { w, h, H } = v.arka;
      const f = (R) => (R - (H - h)) ** 2 + (w / 2) ** 2 - R * R;
      /* t десятых: идём, пока середина между t и t + 1 не дальше корня;
         останавливаемся на t, для которого корень в (t − 0,5; t + 0,5]
         десятых, — округление половины вверх. */
      let t = 0;
      while (f((t + 0.5) / 10) >= 0) t += 1;
      return blank(t, 10);
    }
    default:
      return null;
  }
}

const VSE_VIDY = Object.keys(Z.ZADANIE_VIDA);
const ZNAKI_PO_VIDU = (v) => (v.klyuch.tip === 'cifry' ? /^[123]{3}$/ : /^-?\d+(,\d{1,3})?$/);

function proverkaVoprosa(n, v, gde) {
  const o = v.klyuch.otvet;
  check(ZNAKI_PO_VIDU(v).test(o), `${gde}: запись ответа «${o}» (${v.vid})`);
  check(!/NaN|Infinity|e/.test(o), `${gde}: ответ «${o}» не число`);
  check(proverit(o, v.klyuch).kind === 'right', `${gde}: proverit не принимает свой ответ «${o}»`);
  const p = pereschet(n, v);
  check(p === o, `${gde}: ${v.vid} — генератор «${o}», пересчёт «${p}»`);
  if (v.klyuch.tip === 'cifry') {
    check(new Set(o).size === 3, `${gde}: в ответе задания 1 повтор цифр «${o}»`);
    const zn = v.sootvetstvie.znacheniya;
    check(
      new Set(zn).size === zn.length,
      `${gde}: в строке задания 1 повтор чисел ${zn.join(', ')}`,
    );
  } else {
    /* Последний шаг разбора заканчивается ответом. */
    /* Числа в формулах $…$ записаны в TeX: «38{,}1», «32\,000». */
    const posledniy = v.reshenie[v.reshenie.length - 1]
      .replace(/\{,\}/g, ',')
      .replace(/\\,/g, '\u202F');
    const chislo = o.length > 4 && !o.includes(',') ? o.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : o;
    check(
      posledniy.includes(chislo),
      `${gde}: последний шаг разбора без ответа ${o}: «${posledniy}»`,
    );
  }
  check(v.reshenie.length >= 2, `${gde}: разбор короче двух шагов`);
  for (const s of [v.tekst, ...v.reshenie, ...(v.sootvetstvie?.znacheniya ?? [])]) {
    check(!/NaN|undefined|Infinity/.test(s), `${gde}: в тексте «${s}»`);
    check(!typeset(matem(s)).includes('katex-error'), `${gde}: KaTeX не набирает «${s}»`);
  }
}

/* ── 1. Наборы ─────────────────────────────────────────────────── */
/** svoy — набор сайта: на нём генератор задаёт любые вопросы, в том числе «дешевле с учётом установки». */
function proverkaNabora(n, svoy) {
  const g = n.id;
  check(n.pechi.length === 3, `${g}: печей не три`);
  check(
    n.pechi.every((p, i) => p.nomer === i + 1),
    `${g}: номера печей не 1, 2, 3`,
  );
  check(n.pechi.filter((p) => p.tip === 'drova').length === 2, `${g}: дровяных не две`);
  check(n.pechi.filter((p) => p.tip === 'elektro').length === 1, `${g}: электрических не одна`);
  for (const pole of ['massa', 'tsena', 'obemMin', 'obemMax']) {
    check(new Set(n.pechi.map((p) => p[pole])).size === 3, `${g}: у печей совпадает ${pole}`);
  }
  check(
    n.pechi.every((p) => p.obemMin < p.obemMax),
    `${g}: промежуток объёма пуст`,
  );
  const v3 = obemSm3(n.parilka);
  check(
    podkhodyashchaya(n).length === 1,
    `${g}: по объёму подходит дровяных ${podkhodyashchaya(n).length}`,
  );
  check(goditsya(el(n), v3), `${g}: электрическая не подходит по объёму`);
  const d = podkhodyashchaya(n)[0];
  if (d !== undefined && svoy) {
    check(el(n).tsena < d.tsena, `${g}: электрическая не дешевле подходящей дровяной`);
    check(d.tsena < el(n).tsena + n.kabel, `${g}: дровяная не дешевле электрической с кабелем`);
  }
  check(
    n.pechi.every((p) => p.tsena % 100 === 0) && n.kabel % 100 === 0,
    `${g}: цены не кратны 100`,
  );
  const p = n.parilka;
  check(
    p.dverVysota < p.vysota && p.dverShirina / 100 + 0.6 < p.dlina,
    `${g}: дверь не помещается`,
  );
}
for (const n of NABORY) proverkaNabora(n, true);
check(new Set(NABORY.map((n) => n.id)).size === NABORY.length, 'повторяются id наборов');
check(NABORY.length >= 6, 'своих наборов меньше пяти');
for (const n of Object.values(NABORY_ZADACHNIKA)) proverkaNabora(n, false);

/* ── 2. Разбор ФИПИ ────────────────────────────────────────────── */
const FIPI = NABORY[0];
for (const [i, p] of RAZBOR.entries()) {
  check(
    p.vopros.klyuch.otvet === p.otvetZadachnika,
    `разбор ${i + 1}: генератор «${p.vopros.klyuch.otvet}», задачник «${p.otvetZadachnika}»`,
  );
  check(
    Z.ZADANIE_VIDA[p.vopros.vid] === p.zadanie,
    `разбор ${i + 1}: вид ${p.vopros.vid} — не задание ${p.zadanie}`,
  );
  proverkaVoprosa(FIPI, p.vopros, `разбор ${i + 1}`);
}
const vidyRazbora = new Set(RAZBOR.map((p) => p.vopros.vid));

/* ── 3. Тренажёры задачника ────────────────────────────────────── */
function postroit(z) {
  const n = NABORY_ZADACHNIKA[z.n];
  switch (z.vid) {
    case 'massy':
    case 'stoimosti':
    case 'obemMax':
    case 'obemMin':
      return Z.voprosSootvetstvie(n, z.vid, z.poryadok);
    case 'obem':
      return Z.voprosObem(n);
    case 'pol':
    case 'potolok':
      return Z.voprosPol(n, z.vid);
    case 'steny':
      return Z.voprosSteny(n);
    case 'deshevle':
      return Z.voprosDeshevle(n);
    case 'dorozhe':
      return Z.voprosDorozhe(n);
    case 'drovaDostavka':
      return Z.voprosDrovaDostavka(n, z.dostavka);
    case 'elektroDostavka':
      return Z.voprosElektroDostavka(n, z.dostavka);
    case 'skidka':
      return Z.voprosSkidka(n, z.nomer, z.procent);
    case 'proshlyyGod':
      return Z.voprosProshlyyGod(n, z.skidki, z.nomer);
    case 'dostavkaSkidka':
      return Z.voprosDostavkaSkidka(n, z.nomer, z.u);
    case 'arka':
      return Z.voprosArka({ vid: 'centr', w: z.w, h: z.h });
    default:
      throw new Error(z.vid);
  }
}
const vidyZadachnika = new Set();
for (const z of ZADACHI_ZADACHNIKA) {
  const v = postroit(z);
  vidyZadachnika.add(v.vid);
  check(
    v.klyuch.otvet === z.otvet,
    `${z.gde}: генератор «${v.klyuch.otvet}», задачник «${z.otvet}»`,
  );
  proverkaVoprosa(NABORY_ZADACHNIKA[z.n] ?? FIPI, v, z.gde);
}

/* ── 4. Случайные варианты ─────────────────────────────────────── */
const ZYOREN = 6000;
const vidy = new Map(VSE_VIDY.map((v) => [v, 0]));
const nabory = new Map(NABORY.map((n) => [n.id, 0]));
const otvetySegmenta = new Set();
for (let zerno = 1; zerno <= ZYOREN; zerno += 1) {
  const naborId = zerno % 7 === 0 ? NABORY[zerno % NABORY.length].id : undefined;
  const v = Z.variant(NABORY, zerno, naborId);
  nabory.set(v.nabor.id, nabory.get(v.nabor.id) + 1);
  check(v.voprosy.length === 5, `зерно ${zerno}: вопросов ${v.voprosy.length}`);
  v.voprosy.forEach((q, i) => {
    vidy.set(q.vid, vidy.get(q.vid) + 1);
    check(Z.ZADANIE_VIDA[q.vid] === i + 1, `зерно ${zerno}: вопрос ${i + 1} — вид ${q.vid}`);
    proverkaVoprosa(v.nabor, q, `зерно ${zerno}, задание ${i + 1}`);
    if (q.vid === 'arkaSegment') otvetySegmenta.add(q.klyuch.otvet);
  });
  /* Тот же номер — тот же вариант. */
  if (zerno % 500 === 0) {
    const w = Z.variant(NABORY, zerno, naborId);
    check(
      JSON.stringify(w.voprosy) === JSON.stringify(v.voprosy),
      `зерно ${zerno}: вариант не повторяется`,
    );
  }
}
for (const [vid, k] of vidy) check(k > 0, `вид «${vid}» ни разу не выпал`);
for (const [id, k] of nabory) check(k > 0, `набор «${id}» ни разу не выпал`);
check(Z.ARKI_CENTR.length >= 10 && Z.ARKI_SEGMENT.length >= 10, 'арок мало');
for (const a of [...Z.ARKI_CENTR, ...Z.ARKI_SEGMENT]) {
  proverkaVoprosa(FIPI, Z.voprosArka(a), `арка ${JSON.stringify(a)}`);
}

const vidyBezRazbora = VSE_VIDY.filter((v) => !vidyRazbora.has(v) && !vidyZadachnika.has(v));
check(vidyBezRazbora.length === 0, `виды без задачи из задачника: ${vidyBezRazbora.join(', ')}`);

console.log(
  `oge-pechi: наборов ${NABORY.length} (+${Object.keys(NABORY_ZADACHNIKA).length} из задачника), ` +
    `разбор ФИПИ ${RAZBOR.length} вопросов, задач тренажёров ${ZADACHI_ZADACHNIKA.length}, ` +
    `вариантов ${ZYOREN}, арок ${Z.ARKI_CENTR.length} + ${Z.ARKI_SEGMENT.length}, проверок ${checks}.`,
);
console.log(`Виды вопросов в вариантах: ${[...vidy].map(([v, k]) => `${v} ${k}`).join(', ')}.`);
if (failures.length > 0) {
  console.error(`\nРасхождений: ${failures.count}. Первые:`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log('Расхождений нет.');
