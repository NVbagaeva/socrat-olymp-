#!/usr/bin/env node
/* scripts/check-zadanie16.mjs — автотест каркаса задания №16 (неравенства).

   Запуск: pnpm test:zadanie16

   Проверяется:
     — разбор ответа-множества (lib/zadanie16/otvet.ts): промежутки,
       точки, бесконечности, дроби и корни, склейка соседних
       промежутков, «нет решений», ошибки записи;
     — знаки метода интервалов по кратности корней и штриховка
       (lib/zadanie16/chertezh.ts), выколотые нули знаменателя;
     — геометрия чертежей: точки по порядку, знаков на один больше,
       чем точек, кривая параболы в пределах рисунка;
     — чертежи витрины показывают ровно записанный ответ;
     — данные глав (content/teoriya16.ts): id уникальны, в работе
       не больше десяти заданий, каждый ответ разбирается, формулы
       условий набираются KaTeX в строгом режиме.

   Ненулевой код возврата — есть проблемы, они печатаются списком. */

import { createRequire } from 'node:module';
import { requireSrc } from './lib/load-ts.mjs';

const require = createRequire(import.meta.url);
const katex = require('katex');
requireSrc('lib/graph/katex-makrosy.js').podklyuchitMakrosy(katex); // общие макросы KaTeX: \arc{…}
const O = requireSrc('lib/zadanie16/otvet.ts');
const C = requireSrc('lib/zadanie16/chertezh.ts');
const P = requireSrc('lib/zadanie16/primery.ts');
const T = requireSrc('content/teoriya16.ts');
const M = requireSrc('lib/zadanie16/metod.ts');
const R = requireSrc('content/razbory16/index.ts');
const V = requireSrc('content/varianty16/index.ts');

const problems = [];
let checks = 0;
const ok = (cond, what) => {
  checks += 1;
  if (!cond) problems.push(what);
};

/* ── Разбор ответа ──────────────────────────────────────── */

const verno = [
  ['(-∞; -3] ∪ (2; 5)', '(-\\infty;\\,-3]\\cup(2;\\,5)'],
  ['(-беск;-3]U(2;5)', '(-\\infty;\\,-3]\\cup(2;\\,5)'],
  ['(−inf; −3] u (2; 5)', '(-\\infty;-3]\\cup(2;5)'],
  ['[1;2] ∪ (2;3)', '[1;3)'],
  ['(0,5; 7/2)', '(\\frac{1}{2};\\,3.5)'],
  ['(0.5, 3.5)', '(\\frac{1}{2};\\,\\frac{7}{2})'],
  ['(-√2; √2)', '(-\\sqrt{2};\\,\\sqrt{2})'],
  ['(-sqrt(2);2sqrt(2)]', '(-\\sqrt{2};\\,2\\sqrt{2}]'],
  ['{1} ∪ [4; +∞)', '\\{1\\}\\cup[4;\\,+\\infty)'],
  ['[4;+∞) ∪ {1}', '\\{1\\}\\cup[4;\\,+\\infty)'],
  ['1; 4', '\\{1;\\,4\\}'],
  ['нет решений', '\\varnothing'],
  ['∅', '\\varnothing'],
  ['R', '(-\\infty;\\,+\\infty)'],
  ['x ∈ (-∞; +∞)', '(-\\infty;\\,+\\infty)'],
  ['(-∞;1)∪(1;+∞)', '(-\\infty;\\,1)\\cup(1;\\,+\\infty)'],
  ['[2; 5]', '[2;\\,5]'],
];
for (const [u, e] of verno) {
  ok(
    O.proverit16(u, e) === 'verno',
    `«${u}» должно совпасть с ${e}: ${JSON.stringify(O.proverit16(u, e))}`,
  );
}

const neverno = [
  ['(-∞; -3) ∪ (2; 5)', '(-\\infty;\\,-3]\\cup(2;\\,5)'],
  ['(1;3)', '[1;3)'],
  ['(-∞;1)∪(1;+∞)', '(-\\infty;\\,+\\infty)'],
  ['[2;5]', '[2;\\,6]'],
  ['∅', '\\{0\\}'],
];
for (const [u, e] of neverno) {
  ok(O.proverit16(u, e) === 'neverno', `«${u}» не должно совпасть с ${e}`);
}

for (const u of ['', '(1;', '[-∞; 2)', '(5; 1)', '(1;2;3)', 'абв']) {
  const r = O.proverit16(u, '[2;\\,5]');
  ok(
    typeof r === 'object' && typeof r.oshibka === 'string',
    `«${u}» — ошибка записи, а не ${JSON.stringify(r)}`,
  );
}

/* ── Метод интервалов ───────────────────────────────────── */

const z = C.znakiPoKratnosti([{ x: -3 }, { x: 1, kratnost: 2 }, { x: 4 }], '+');
ok(z.join('') === '+--+', `знаки по кратности: ${z.join('')} вместо +--+`);
const z3 = C.znakiPoKratnosti([{ x: 0, kratnost: 3 }], '+');
ok(z3.join('') === '-+', `кратность 3 меняет знак: ${z3.join('')}`);

const drob = C.metodIntervalov16({
  korni: [
    { x: 2, tex: '2' },
    { x: -5, tex: '-5', znamenatel: true },
  ],
  sprava: '+',
  znak: '<=',
});
ok(
  drob.tochki[0].x === -5 && !drob.tochki[0].zakrashena,
  'нуль знаменателя выколот и отсортирован',
);
ok(drob.tochki[1].zakrashena, 'нуль числителя в нестрогом неравенстве закрашен');

/* ── Пересечение ────────────────────────────────────────── */

const mn = (t) => {
  const r = O.razobrat16(t);
  if (!r.ok) throw new Error(`${t}: ${r.oshibka}`);
  return r.mnozhestvo;
};
const per = [
  ['(-3;+∞)', '(-∞;2]', '(-3;2]'],
  ['[1;5]', '[5;7)', '{5}'],
  ['(1;5)', '[5;7)', '∅'],
  ['(-∞;0)∪(0;+∞)', '(-3;2]', '(-3;0)∪(0;2]'],
  ['[-1;4]', '(-∞;-1]∪[3;+∞)', '{-1}∪[3;4]'],
];
for (const [a, b, c] of per) {
  ok(O.ravny16(O.peresechenie16(mn(a), mn(b)), mn(c)), `пересечение ${a} и ${b} должно быть ${c}`);
}

/* ── Геометрия ──────────────────────────────────────────── */

const svgChisla = (d) => d.match(/-?\d+(?:\.\d+)?/g).map(Number);

for (const p of P.PRIMERY_CHERTEZHEY_16) {
  let g;
  try {
    g = C.geom16(p.spec);
  } catch (e) {
    problems.push(`${p.id}: ${e.message}`);
    continue;
  }
  for (const r of g.ryady) {
    const xs = r.tochki.map((t) => t.cx);
    ok(
      xs.every((x, i) => i === 0 || x > xs[i - 1]),
      `${p.id}: точки не по порядку`,
    );
    ok(
      xs.every((x) => x > 0 && x < g.w),
      `${p.id}: точка за краем рисунка`,
    );
    ok(
      r.shtrikh.every((s) => s.x1 < s.x2),
      `${p.id}: пустая штриховка`,
    );
  }
  /* Подписи: внутри рисунка и не налезают друг на друга. */
  g.podpisi.forEach((a, i) => {
    ok(
      a.ramka.x1 >= 0 && a.ramka.x2 <= g.w && a.ramka.y1 >= 0 && a.ramka.y2 <= g.h,
      `${p.id}: подпись ${a.tex} за краем`,
    );
    g.podpisi.slice(i + 1).forEach((b) => {
      ok(!C.peresekayutsya16(a.ramka, b.ramka), `${p.id}: подписи ${a.tex} и ${b.tex} налезают`);
    });
    try {
      katex.renderToString(a.tex, { throwOnError: true, strict: 'error' });
    } catch (e) {
      problems.push(`${p.id}: подпись ${a.tex} — ${e.message}`);
    }
  });
  /* Подписи чисел не залезают на кружки точек своей прямой. */
  for (const r of g.ryady) {
    for (const t of r.tochki) {
      const kr = { x1: t.cx - 7, x2: t.cx + 7, y1: r.osY - 7, y2: r.osY + 7 };
      ok(!g.podpisi.some((q) => C.peresekayutsya16(q.ramka, kr)), `${p.id}: подпись на точке`);
    }
  }
  if (g.krivaya !== undefined) {
    const ys = svgChisla(g.krivaya).filter((_, i) => i % 2 === 1);
    ok(
      [ys[0], ys[ys.length - 1]].every((y) => y >= 0 && y <= g.h),
      `${p.id}: концы ветвей за краем`,
    );
  }
  if (p.otvet !== undefined && p.spec.vid === 'pryamaya') {
    ok(
      O.ravny16(C.otvetPryamoy16(p.spec), mn(p.otvet)),
      `${p.id}: чертёж не совпадает с ответом ${p.otvet}`,
    );
  }
  if (p.otvet !== undefined && p.spec.vid === 'sistema') {
    ok(
      O.ravny16(C.reshenieSistemy16(p.spec), mn(p.otvet)),
      `${p.id}: пересечение не совпадает с ответом ${p.otvet}`,
    );
    ok(
      g.ryady.length === p.spec.ryady.length + 1 && g.ryady.at(-1).itog,
      `${p.id}: нет прямой пересечения`,
    );
  }
}

/* Парабола (x−5)²>0 с осью Oy: ось при x = 0 левее вершины, вершина на Ox. */
{
  const spec = P.PRIMERY_CHERTEZHEY_16.find((x) => x.id === 'parabola-oy').spec;
  const g = C.geom16(spec);
  const [, y0, qx, , , y2] = svgChisla(g.krivaya);
  const vershinaX = qx;
  ok(g.oy !== undefined && g.oy.x < vershinaX - 40, 'Oy должна стоять левее вершины в точке 5');
  ok(Math.abs(g.ryady[0].tochki[0].cx - vershinaX) < 1e-6, 'вершина параболы — в точке 5 на оси');
  ok(!g.ryady[0].tochki[0].zakrashena, 'точка 5 выколота');
  ok(y0 < g.ryady[0].osY && y2 < g.ryady[0].osY, 'ветви вверх: концы ветвей над осью Ox');
  ok(
    g.podpisi.some((q) => q.tex === '0') && g.podpisi.some((q) => q.tex === 'y'),
    'подписи 0 и y у оси Oy',
  );
}
{
  const g = C.geom16(P.PRIMERY_CHERTEZHEY_16.find((x) => x.id === 'tesno').spec);
  const chisla = g.podpisi.filter((q) => q.vid === 'chislo');
  ok(new Set(chisla.map((q) => q.ramka.y1)).size > 1, 'тесные подписи уходят строкой ниже');
  const n = C.geom16(P.PRIMERY_CHERTEZHEY_16.find((x) => x.id === 'parabola-oy-ryadom').spec);
  const nol = n.podpisi.find((q) => q.tex === '0');
  ok(nol && nol.ramka.x2 < n.oy.x, 'нуль в начале координат подписан левее оси Oy');
}

let bylaOshibka = false;
try {
  C.geomPryamoy({ vid: 'pryamaya', tochki: [{ x: 1, tex: '1', zakrashena: true }], znaki: ['+'] });
} catch {
  bylaOshibka = true;
}
ok(bylaOshibka, 'лишний или недостающий знак — ошибка');

/* ── Данные глав ────────────────────────────────────────── */

const ids = new Set();
const id = (v, gde) => {
  ok(!ids.has(v), `повторный id ${v} (${gde})`);
  ids.add(v);
};
const strogo = (text, gde) => {
  for (const [, f] of String(text ?? '').matchAll(/\$([^$]+)\$/g)) {
    try {
      katex.renderToString(f, { throwOnError: true, strict: 'error' });
    } catch (e) {
      problems.push(`${gde}: ${f} — ${e.message}`);
    }
  }
};
const chertezh = (ch, gde) => {
  try {
    const g = C.geom16(ch);
    g.podpisi.forEach((a, i) =>
      g.podpisi.slice(i + 1).forEach((b) => {
        ok(!C.peresekayutsya16(a.ramka, b.ramka), `${gde}: подписи ${a.tex} и ${b.tex} налезают`);
      }),
    );
  } catch (e) {
    problems.push(`${gde}: ${e.message}`);
  }
};
const otvet = (t, gde) => {
  ok(O.razobrat16(t).ok, `${gde}: ответ ${t} не разбирается`);
  ok(!/\d,\d/.test(t.replace(/\{,\}/g, '')), `${gde}: в ответе разделитель — запятая, нужна «;»`);
  ok(/\\infty|;|\\varnothing|\\\{/.test(t), `${gde}: концы промежутка через «;»`);
  katex.renderToString(`x\\in${t}`, { throwOnError: true, strict: 'error' });
};

ok(T.GLAVY_16.length === 11, `глав ${T.GLAVY_16.length} вместо 11 (все открыты)`);
ok(T.GLAVY_16.filter((g) => g.skoro).length === 0, 'глав «Скоро» быть не должно');
ok(
  T.BLOKI_16.razbor === 'Разбор' && T.BLOKI_16.rabota === 'Тренировочная работа (10 заданий)',
  'подписи вкладок главы',
);
T.GLAVY_16.forEach((g, i) => {
  id(g.id, 'глава');
  const punkty = T.punktyGlavy16(g, i + 1);
  punkty.forEach((p, k) => {
    id(p.id, `пункт ${p.no}`);
    ok(p.no === `${i + 1}.${k + 1}`, `${g.id}: номера пунктов не по порядку`);
  });
  if (g.skoro) {
    ok(g.teoriya.length === 0 && g.raboty.length === 0, `${g.id}: у главы «Скоро» нет содержания`);
    return;
  }
  ok(g.teoriya.length > 0 && g.raboty.length > 0, `${g.id}: нет пунктов теории или работы`);
  for (const t of g.teoriya) {
    for (const k of t.kartochki) {
      const gde = `${t.id} / ${k.metka ?? k.ton}`;
      [k.title, k.text, k.podpis, k.itog, ...(k.shagi ?? [])].forEach((x) => strogo(x, gde));
      for (const pl of k.plitki ?? []) {
        katex.renderToString(pl.tex, { throwOnError: true, strict: 'error' });
        strogo(pl.text, gde);
      }
      if (k.tex)
        katex.renderToString(k.tex, { throwOnError: true, strict: 'error', displayMode: true });
      if (k.chertezh) chertezh(k.chertezh, gde);
      if (k.otvet) otvet(k.otvet, gde);
      for (const v of k.sravnenie ? [k.sravnenie.neverno, k.sravnenie.verno] : []) {
        strogo(v.title, gde);
        strogo(v.text, gde);
        if (v.chertezh) chertezh(v.chertezh, gde);
        if (v.otvet) otvet(v.otvet, gde);
      }
      /* Ответ примера совпадает с тем, что показывает его чертёж. */
      if (k.otvet && k.chertezh?.vid === 'pryamaya') {
        ok(
          O.ravny16(C.otvetPryamoy16(k.chertezh), mn(k.otvet)),
          `${gde}: чертёж не сходится с ответом`,
        );
      }
      if (k.otvet && k.chertezh?.vid === 'sistema') {
        ok(
          O.ravny16(C.reshenieSistemy16(k.chertezh), mn(k.otvet)),
          `${gde}: пересечение не сходится с ответом`,
        );
      }
      if (k.sravnenie?.verno.chertezh?.vid === 'pryamaya' && k.sravnenie.verno.otvet) {
        ok(
          O.ravny16(C.otvetPryamoy16(k.sravnenie.verno.chertezh), mn(k.sravnenie.verno.otvet)),
          `${gde}: верный вариант не сходится с чертежом`,
        );
        ok(
          !O.ravny16(mn(k.sravnenie.neverno.otvet), mn(k.sravnenie.verno.otvet)),
          `${gde}: неверный и верный ответы совпадают`,
        );
      }
    }
  }
  for (const o of g.opornye) {
    id(o.id, 'разбор');
    strogo(o.uslovie, o.id);
    o.shagi.forEach((s) => strogo(s, o.id));
    otvet(o.otvet, o.id);
  }
  for (const r of g.raboty) {
    id(r.id, 'работа');
    ok(
      r.zadaniya.length <= T.ZADANIY_V_RABOTE,
      `${r.id}: заданий ${r.zadaniya.length} > ${T.ZADANIY_V_RABOTE}`,
    );
    for (const zd of r.zadaniya) {
      id(zd.id, r.id);
      strogo(zd.uslovie, zd.id);
      otvet(zd.otvet, zd.id);
    }
  }
});

/* Исправления макета: кратность нуля и ограничения tg/ctg. */
{
  const kartochki = T.GLAVY_16.flatMap((g) => g.teoriya.flatMap((t) => t.kartochki));
  const kr = kartochki.find((k) => k.title === 'Кратность нуля');
  ok(
    kr && /\(x-3\)\(2x-6\)>0/.test(kr.tex) && /2\(x-3\)\^2>0/.test(kr.tex),
    'кратность нуля: (x−3)(2x−6)>0 → 2(x−3)²>0',
  );
  ok(
    kr && kr.chertezh.znaki.join('') === '++' && !kr.chertezh.tochki[0].zakrashena,
    'кратность нуля: «+» с обеих сторон, точка 3 выколота',
  );
  const odz = kartochki.find((k) => k.ton === 'ogranicheniya');
  const tg = odz?.plitki.find((p) => p.tex.includes('tg'));
  ok(
    tg &&
      tg.text.includes('\\dfrac{\\pi}{2}+\\pi n') &&
      tg.text.includes('x\\ne\\pi n') &&
      tg.text.includes('\\mathbb{Z}'),
    'tg и ctg: x ≠ π/2 + πn и x ≠ πn, n ∈ ℤ',
  );
  /* «Вывод» и «ошибка» макета — в главе «Метод интервалов»: такие же
     карточки есть и в других главах, ищем только в своей. */
  const vIntervalah = T.GLAVY_16.find((g) => g.id === 'intervaly').teoriya.flatMap(
    (t) => t.kartochki,
  );
  const vyvod = vIntervalah.find((k) => k.ton === 'vyvod');
  ok(
    vyvod && /стандартному виду/.test(vyvod.shagi[0]) && /до конца/.test(vyvod.shagi[0]),
    'вывод: первый шаг — стандартный вид',
  );
  const osh = vIntervalah.find((k) => k.ton === 'oshibka');
  ok(
    osh?.sravnenie?.neverno.chertezh.znaki.join('') === '+-+',
    'частая ошибка: неверное чередование + − +',
  );
}

for (const zd of P.PROBNAYA_RABOTA_16) {
  strogo(zd.uslovie, zd.id);
  otvet(zd.otvet, `витрина ${zd.id}`);
}

/* ── Ответы верны по существу ───────────────────────────── */

/* TeX условия → функция x ↦ выполнено ли. Поддерживаются дроби,
   степени, скобки, неявное умножение, системы (cases) и
   совокупности (\left[ aligned). Что не разобралось — null. */
function skobka(s, i) {
  let d = 0;
  for (let j = i; j < s.length; j += 1) {
    if (s[j] === '{') d += 1;
    if (s[j] === '}') {
      d -= 1;
      if (d === 0) return j;
    }
  }
  throw new Error(`нет закрывающей скобки в ${s}`);
}
function vyrazhenie(tex) {
  let s = tex.replace(/\\left|\\right/g, '').replace(/\\[,;!]|\\quad/g, '');
  for (;;) {
    const i = s.search(/\\[dt]?frac/);
    if (i < 0) break;
    const a0 = s.indexOf('{', i);
    const a1 = skobka(s, a0);
    const b1 = skobka(s, a1 + 1);
    s = `${s.slice(0, i)}((${s.slice(a0 + 1, a1)})/(${s.slice(a1 + 2, b1)}))${s.slice(b1 + 1)}`;
  }
  /* Корень и модуль — в функции JS; отрицательное под корнем даёт NaN. */
  for (;;) {
    const i = s.indexOf('\\sqrt{');
    if (i < 0) break;
    const a1 = skobka(s, i + 5);
    s = `${s.slice(0, i)}Q((${s.slice(i + 6, a1)}))${s.slice(a1 + 1)}`;
  }
  /* Десятичная запятая {,} и логарифм \log_{a}(b) → L(a, b): вне ОДЗ
     логарифма — NaN, как у корня. */
  s = s.replace(/\{,\}/g, '.');
  for (;;) {
    const i = s.indexOf('\\log_');
    if (i < 0) break;
    let j = i + 5;
    let osn;
    if (s[j] === '{') {
      const e = skobka(s, j);
      osn = s.slice(j + 1, e);
      j = e + 1;
    } else {
      osn = /^\d+/.exec(s.slice(j))[0];
      j += osn.length;
    }
    /* Степень логарифма: \log_{2}^{2}x — (log₂x)². */
    let st = '';
    const mSt = /^\^\{(\d+)\}/.exec(s.slice(j));
    if (mSt) {
      st = `**${mSt[1]}`;
      j += mSt[0].length;
    }
    while (s[j] === ' ') j += 1;
    /* Аргумент без скобок — только x. */
    if (s[j] === 'x') {
      s = `${s.slice(0, i)}(L((${osn}),(x))${st})${s.slice(j + 1)}`;
      continue;
    }
    if (s[j] !== '(') return null;
    let d = 0;
    let k = j;
    for (; k < s.length; k += 1) {
      if (s[k] === '(') d += 1;
      if (s[k] === ')' && --d === 0) break;
    }
    s = `${s.slice(0, i)}(L((${osn}),(${s.slice(j + 1, k)}))${st})${s.slice(k + 1)}`;
  }
  /* Модуль, в том числе вложенный: черта закрывает, если перед ней
     (в уже переведённом) стоит число, x или закрывающая скобка,
     иначе открывает. */
  let vyhod = '';
  for (const ch of s) {
    const pered = vyhod.trimEnd().at(-1) ?? '';
    vyhod += ch !== '|' ? ch : /[\dx)}]/.test(pered) ? ')' : 'A(';
  }
  s = vyhod;
  s = s
    .replace(/\\cdot/g, '*')
    .replace(/\^\{([^{}]+)\}/g, '^($1)')
    .replace(/\^(\d)/g, '^($1)')
    .replace(/\^/g, '**')
    .replace(/(\d|x|\))\s*(?=x|\(|Q|A|L)/g, '$1*')
    /* Унарный минус перед степенью JS не принимает: −x² → (−1)·x². */
    .replace(/(^|\()\s*-/g, '$1(-1)*');
  if (/[^\dx+\-*/().,\sQAL]/.test(s)) return null;
  return s;
}
/* Знак сравнения; \\le не путать с \\left. */
const SRAVN = [
  [/\\ge(?![a-zA-Z])/, '>='],
  [/\\le(?![a-zA-Z])/, '<='],
  [/>/, '>'],
  [/</, '<'],
];
function odno(tex) {
  for (const [t, js] of SRAVN) {
    const m = t.exec(tex);
    if (!m) continue;
    const i = m.index;
    const l = vyrazhenie(tex.slice(0, i));
    const r = vyrazhenie(tex.slice(i + m[0].length));
    if (l === null || r === null) return null;
    const f = new Function(
      'x',
      `const Q=Math.sqrt, A=Math.abs, L=(a,b)=>{ if (!(a>0&&a!==1&&b>0)) return NaN; const v=Math.log(b)/Math.log(a); const n=Math.round(v); return Math.abs(v-n)<1e-12*Math.max(1,Math.abs(n))?n:v; }; const l=${l}; const r=${r}; return [l, r];`,
    );
    /* L округляет почти целое: log₃9 в двоичной арифметике — 2,0000000000000004,
       и в произведении с большим множителем ноль превращается в 1e-11. */
    return (x, tochno = false) => {
      const [a, b] = f(x);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
      const d = a - b;
      /* Справа ноль — допуск абсолютный (погрешность в нулях); иначе
         относительный: степени вроде 7^(-45) и 7^(-21) различимы.
         Вдали от нулей (tochno) допуска у нуля нет: малое значение вроде
         5^(-40) — не ноль, его знак и решает. */
      const eps =
        b === 0
          ? tochno
            ? 0
            : 1e-12
          : (tochno ? 1e-12 : 1e-9) * Math.max(Math.abs(a), Math.abs(b));
      return js === '>=' ? d >= -eps : js === '<=' ? d <= eps : js === '>' ? d > eps : d < -eps;
    };
  }
  return null;
}
function uslovie(text) {
  const m = /\$([^$]+)\$/.exec(text);
  if (!m) return null;
  let f = m[1].trim();
  if (!f.endsWith('\\right.')) f = f.replace(/[.,]$/, '');
  const sistema = /^\\begin\{cases\}(.+)\\end\{cases\}$/.exec(f);
  const sovok = /^\\left\[\\begin\{aligned\}(.+)\\end\{aligned\}\\right\.$/.exec(f);
  if (sistema || sovok) {
    const chasti = (sistema ?? sovok)[1]
      .split('\\\\')
      .map((c) => odno(c.replace(/&/g, '').replace(/[.,;]\s*$/, '')));
    if (chasti.some((c) => c === null)) return null;
    return sistema ? (x, t) => chasti.every((c) => c(x, t)) : (x, t) => chasti.some((c) => c(x, t));
  }
  return odno(f);
}
const vMnozhestve = (mnozh, x) =>
  mnozh.some(
    (p) =>
      (x > p.ot + 1e-9 || (Math.abs(x - p.ot) <= 1e-9 && p.otVkl)) &&
      (x < p.do - 1e-9 || (Math.abs(x - p.do) <= 1e-9 && p.doVkl)),
  );
function sveritOtvet(text, otvetTex, gde) {
  const f = uslovie(text);
  if (f === null) {
    problems.push(`${gde}: условие не разобрано для проверки ответа`);
    return;
  }
  const mnozh = mn(otvetTex);
  /* Сетка со сдвигами 0,003 и 0,0071 и точки в 0,001 от концов — не нули
     выражений (нули задач — целые и простые дроби): там сравнение без
     допуска, малое значение вроде 5^(-40) — не ноль. Сами концы — с
     допуском: в нуле выражение считается с погрешностью. */
  const tochnye = [];
  for (let k = -2000; k <= 2000; k += 1) tochnye.push(k / 100 + 0.003, k / 100 + 0.0071);
  const koncy = [];
  for (const p of mnozh) {
    for (const v of [p.ot, p.do]) {
      if (Number.isFinite(v)) {
        koncy.push(v);
        tochnye.push(v - 1e-3, v + 1e-3);
      }
    }
  }
  checks += 1;
  const plohaya =
    tochnye.find((x) => f(x, true) !== vMnozhestve(mnozh, x)) ??
    koncy.find((x) => f(x) !== vMnozhestve(mnozh, x));
  if (plohaya !== undefined) {
    problems.push(
      `${gde}: ответ ${otvetTex} неверен — при x=${plohaya} условие ${f(plohaya, !koncy.includes(plohaya)) ? 'выполнено' : 'не выполнено'}`,
    );
  }
}

for (const g of T.GLAVY_16) {
  for (const o of g.opornye) sveritOtvet(o.uslovie, o.otvet, o.id);
  for (const r of g.raboty) for (const zd of r.zadaniya) sveritOtvet(zd.uslovie, zd.otvet, zd.id);
}

/* ── Решения методом интервалов (mi) ────────────────────── */

const reshenie = (r, gde, otvetTex, uslovieText) => {
  const s = M.standartTex16(r);
  strogo(`$${s}$`, `${gde} стандартный вид`);
  strogo(`$${M.koefTex16(r)}$`, `${gde} способ 1`);
  strogo(`$${M.probnayaTex16(r)}$`, `${gde} способ 2`);
  if ((r.sokrashcheno ?? []).length > 0) strogo(`$${M.sistemaTex16(r)}$`, `${gde} система (1)–(2)`);
  /* Общая прямая: есть, когда есть ОДЗ или (2); закрашенные точки — ровно
     концы ответа, входящие в него. */
  const ob = M.obshchayaPryamaya16(r);
  ok((ob === null) === (M.ogranichenie16(r) === null), `${gde}: общая прямая не по условиям`);
  if (ob !== null) {
    chertezh(ob, `${gde} общая прямая`);
    const itog = M.otvetMetoda16(r);
    for (const t of ob.tochki) {
      ok(
        t.zakrashena === vMnozhestve(itog, t.x),
        `${gde}: на общей прямой точка ${t.tex} ${t.zakrashena ? 'закрашена' : 'выколота'} неверно`,
      );
    }
  }
  const v = M.peremennaya16(r);
  const n = M.nuliTex16(r.mnozhiteli, v);
  if (n) strogo(`$${n}$`, `${gde} нули`);
  for (const p of r.privedenie ?? []) {
    strogo(p.text, gde);
    if (p.tex)
      katex.renderToString(p.tex, { throwOnError: true, strict: 'error', displayMode: true });
  }
  chertezh(M.pryamayaTochki16(r), gde);
  chertezh(M.pryamayaZnaki16(r), gde);
  const otv = M.otvetMetoda16(r);
  /* С заменой схема решает неравенство для новой переменной; ответ задачи —
     после обратной замены. Без замены буква — только x. */
  ok((v === 'x') === (r.obratnaya === undefined), `${gde}: замена без обратной замены`);
  for (const p of r.obratnaya?.shagi ?? []) {
    strogo(p.text, gde);
    if (p.tex)
      katex.renderToString(p.tex, { throwOnError: true, strict: 'error', displayMode: true });
  }
  if (otvetTex !== undefined) {
    const itog = r.obratnaya === undefined ? otv : mn(r.obratnaya.otvet);
    ok(O.ravny16(itog, mn(otvetTex)), `${gde}: ответ схемы не равен ответу ${otvetTex}`);
  }
  /* Стандартный вид даёт промежутки до ОДЗ. */
  if (uslovieText !== undefined) {
    /* Буква замены → x: проверка условий понимает только x. */
    const sx = s.replace(new RegExp(`(?<![a-zA-Z\\\\])${v}(?![a-zA-Z])`, 'g'), 'x');
    sveritOtvet(
      `$${sx}$`,
      M.mnozhestvoTex16(M.otvetDoOdz16(r), M.korni16(r)),
      `${gde} стандартный вид`,
    );
  }
  /* Записанный ответ схемы разбирается и совпадает с её множеством. */
  ok(
    O.ravny16(mn(M.mnozhestvoTex16(otv, M.korni16(r))), otv),
    `${gde}: запись ответа схемы не совпадает с множеством`,
  );
  const x0 = M.probnaya16(r);
  ok(
    M.korni16(r).every((k) => k.x < x0),
    `${gde}: пробная точка ${x0} не правее всех нулей`,
  );
  ok(
    M.znachenie16(r, x0) > 0 === (M.znakSprava16(r) === '+'),
    `${gde}: пробная точка и коэффициенты дают разные знаки`,
  );
  ok(
    r.mnozhiteli.every((m) => m.a !== 0 && Number.isInteger(m.a) && Number.isInteger(m.b)),
    `${gde}: множители ax+b с целыми a≠0, b`,
  );
};
for (const g of T.GLAVY_16) {
  for (const t of g.teoriya) {
    for (const k of t.kartochki) {
      if (k.mi) reshenie(k.mi, `${t.id} / ${k.title ?? k.ton}`, k.otvet, k.title);
    }
  }
  for (const o of g.opornye) {
    if (o.mi) reshenie(o.mi, o.id, o.otvet, o.uslovie);
  }
}

/* ── Разборы тренировочных работ (content/razbory16) ─────── */
{
  const vseZadaniya = new Set();
  for (const g of T.GLAVY_16) {
    for (const r of g.raboty) {
      for (const zd of r.zadaniya) {
        vseZadaniya.add(zd.id);
        const rz = R.razbor16(zd.id);
        ok(rz !== undefined, `${zd.id}: нет разбора`);
        if (rz === undefined) continue;
        const gde = `${zd.id} разбор`;
        ok(rz.shagi.length > 0 || rz.mi !== undefined, `${gde}: пустой`);
        rz.shagi.forEach((s) => strogo(s, gde));
        if (rz.chertezh) chertezh(rz.chertezh, gde);
        if (rz.mi) reshenie(rz.mi, gde, zd.otvet, zd.uslovie);
        /* Разбор без схемы заканчивается ответом задания — его пишет
           страница; в шагах ответ другим множеством — ошибка. */
      }
    }
  }
  for (const id of Object.keys(R.RAZBORY_16)) {
    ok(vseZadaniya.has(id), `разбор ${id}: нет такого задания в работах`);
  }
}
{
  /* Схема на известном примере: (3-x)(2x+1)/(x+4)^2. */
  const r = {
    mnozhiteli: [
      { a: -1, b: 3, bSperedi: true },
      { a: 2, b: 1 },
      { a: 1, b: 4, stepen: 2, znamenatel: true },
    ],
    znak: '>=',
  };
  ok(
    M.standartTex16(r) === '\\dfrac{(3-x)(2x+1)}{(x+4)^{2}}\\ge0',
    `стандартный вид: ${M.standartTex16(r)}`,
  );
  ok(M.znakSprava16(r) === '-', 'знак справа по коэффициентам: −');
  ok(M.nuliTex16([{ a: 1, b: 0 }]) === 'x=0', `нуль множителя x: ${M.nuliTex16([{ a: 1, b: 0 }])}`);
  ok(
    M.koefTex16(r) ===
      '\\dfrac{(3-x)(2x+1)}{(x+4)^{2}}:\\quad\\dfrac{(-)\\cdot(+)}{(+)^{2}}\\;\\Rightarrow\\;-',
    `способ 1: ${M.koefTex16(r)}`,
  );
  ok(M.probnaya16(r) === 4, 'пробная точка — ближайшее целое правее нулей');
  ok(
    M.probnayaTex16(r) ===
      'x=4:\\quad \\dfrac{(3-4)(2\\cdot4+1)}{(4+4)^{2}}=\\dfrac{(-1)\\cdot9}{8^{2}}<0',
    `подстановка: ${M.probnayaTex16(r)}`,
  );
  ok(O.ravny16(M.otvetMetoda16(r), mn('[-\\frac{1}{2};\\,3]')), 'ответ схемы: [−1/2; 3]');
}

/* ── Варианты заданий работ (content/varianty16) ───────────
   К каждому заданию — 10 вариантов: условие того же вида (текст вне
   формулы, знаки сравнения по порядку, логарифмы, корни, модули,
   дроби, показательные степени, системы), ответ сверяется с условием
   численно, условия не повторяются. */
const VARIANTOV = 10;
const vid16 = (text) => {
  const f = [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]).join(' ');
  const priznaki = [
    ['лог', /\\log|\\lg/],
    ['корень', /\\sqrt/],
    ['модуль', /\|/],
    ['дробь', /\\[dt]?frac/],
    ['система', /\\begin\{cases\}/],
    ['совокупность', /\\begin\{aligned\}/],
    ['x в показателе', /\^\{[^{}]*x|\^x/],
    ['степень x', /x\^|\)\^/],
  ]
    .filter(([, re]) => re.test(f))
    .map(([n]) => n);
  const znaki = [...f.matchAll(/\\ge(?![a-zA-Z])|\\le(?![a-zA-Z])|(?<!\\)[<>]/g)].map((m) => m[0]);
  return `${text.replace(/\$[^$]*\$/g, '$').trim()} | ${znaki.join(' ')} | ${priznaki.join(', ')}`;
};
{
  const vseZadaniya = new Map();
  const vstrecheno = new Map();
  const klyuch = (u) => u.replace(/\s+/g, '').replace(/\\[,;!]/g, '');
  for (const g of T.GLAVY_16) {
    for (const r of g.raboty)
      for (const zd of r.zadaniya) {
        vseZadaniya.set(zd.id, zd);
        vstrecheno.set(klyuch(zd.uslovie), zd.id);
      }
  }
  for (const [id, zd] of vseZadaniya) {
    const vs = V.varianty16(id);
    ok(vs.length === VARIANTOV, `${id}: вариантов ${vs.length}, нужно ${VARIANTOV}`);
    const vid = vid16(zd.uslovie);
    vs.forEach((v, i) => {
      const gde = `${id}-v${i + 1}`;
      strogo(v.uslovie, gde);
      try {
        otvet(v.otvet, gde);
      } catch (e) {
        problems.push(`${gde}: ответ ${v.otvet} — ${e.message}`);
        return;
      }
      ok(vid16(v.uslovie) === vid, `${gde}: вид условия «${vid16(v.uslovie)}», у задания «${vid}»`);
      const k = klyuch(v.uslovie);
      ok(!vstrecheno.has(k), `${gde}: условие уже есть у ${vstrecheno.get(k)}`);
      vstrecheno.set(k, gde);
      sveritOtvet(v.uslovie, v.otvet, gde);
    });
  }
  for (const id of Object.keys(V.VARIANTY_16)) {
    ok(vseZadaniya.has(id), `варианты ${id}: нет такого задания в работах`);
  }
}

/* Потерянная косая в строке TS: '\;' — это просто ';', и KaTeX
   печатает точку с запятой вместо пробела. В строках данных команды
   TeX пишутся с двойной косой: '\;', '\\,'. */
{
  const fs = await import('node:fs');
  const faily = [new URL('../src/content/teoriya16.ts', import.meta.url)];
  for (const papka of ['razbory16', 'varianty16']) {
    const dir = new URL(`../src/content/${papka}/`, import.meta.url);
    faily.push(...fs.readdirSync(dir).map((f) => new URL(f, dir)));
  }
  for (const fail of faily) {
    const imya = fail.pathname.split('/src/content/')[1];
    const src = fs.readFileSync(fail, 'utf8');
    src.split('\n').forEach((line, i) => {
      if (/^\s*(\*|\/\/|\/\*)/.test(line)) return;
      ok(
        !/(?<!\\)\\[;,!:]/.test(line),
        `${imya}:${i + 1}: одиночная косая перед знаком — нужна двойная`,
      );
    });
  }
}

if (problems.length > 0) {
  console.error(`Задание №16: ${problems.length} проблем из ${checks} проверок:`);
  for (const p of problems) console.error(`  — ${p}`);
  process.exit(1);
}
console.log(`Задание №16: ${checks} проверок, всё в порядке.`);
