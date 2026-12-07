/**
 * База, задание №8 «Анализ утверждений»: прототипы тренажёра.
 *
 * Типы задач — те, что встречаются в этом задании (открытый банк
 * ФИПИ): сравнение трёх величин с разностями, порядок
 * четырёх, границы величины, наименьшее и наибольшее значение, выбор
 * случайных предметов, два множества, непересекающиеся группы,
 * кванторы «все» и «некоторые», правило «если — то» и правило с числовым
 * порогом. Тексты — свои; меняются сюжет, имена, числа, набор и порядок
 * утверждений.
 *
 * У каждого утверждения пула две оценки. Решение берёт готовую пометку
 * «верно / неверно» с объяснением — так, как рассуждает ученик. Проверка
 * (proverka) считает истинность заново, перебором: всех порядков, всех
 * возможных значений, всех «миров» — наборов людей, которые допускает
 * условие. Утверждение верно, если оно выполняется в каждом таком мире.
 *
 * Утверждения уходят в «рисунок» условия — нумерованный список
 * <ol class="baza-utv"> (стили — components/baza/sootvetstvie.css): так
 * каждое стоит с новой строки и в тренажёре, и на печатном листе.
 */

import { slovo } from '../chisla';
import { etap, num, otvetStroka, podobrat, spisok, vopros, type Rng } from '../kirpichi';
import type { GruppaBazy, HintStep, Params, Prototip, Resheno } from '../types';

export const GRUPPY_08: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Сравнение и порядок', znak: 'a > b > c', ton: 'blue' },
  { id: 'B', nazvanie: 'Числовые оценки', znak: 'a < x < b', ton: 'green' },
  { id: 'C', nazvanie: 'Множества', znak: 'A \\cap B', ton: 'orange' },
  { id: 'D', nazvanie: 'Если — то', znak: 'A \\Rightarrow B', ton: 'navy' },
];

/* ── Общее ─────────────────────────────────────────────────────── */

/** Утверждение пула: текст, пометка решения и объяснение. */
interface Utv {
  t: string;
  v: boolean;
  pochemu: string;
}

const VYBERITE =
  'Выберите утверждения, которые верны при указанных условиях. В ответе запишите номера выбранных утверждений без пробелов, запятых и других дополнительных символов.';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const zaglavnaya = (s: string): string => `${s[0]?.toUpperCase() ?? ''}${s.slice(1)}`;

/** Номера верных (с 1), по возрастанию: «14». */
const nomera = (istina: readonly boolean[]): string =>
  istina
    .map((v, i) => (v ? String(i + 1) : ''))
    .filter((s) => s !== '')
    .join('');

/**
 * Прототип №8: пул утверждений по сюжету, из пула в условие идут
 * четыре в случайном порядке — верных от одного до трёх.
 */
function nabor(o: {
  id: string;
  gruppa: string;
  title: string;
  zadach: number;
  /** Сюжет и числа (без выбора утверждений). */
  syuzhet(rng: Rng): Params;
  uslovie(p: Params): string;
  pul(p: Params): Utv[];
  /** Истинность каждого утверждения пула — независимо, перебором. */
  istina(p: Params): boolean[];
  /** Своя последняя фраза условия (например, «независимо от того…»). */
  vyberite?(p: Params): string;
}): Prototip {
  const vybrannye = (p: Params): Utv[] => {
    const pul = o.pul(p);
    return spisok(p, 'u').map((i) => {
      const u = pul[i];
      if (u === undefined) throw new Error(`№8 ${o.id}: нет утверждения ${i}`);
      return u;
    });
  };
  return {
    id: o.id,
    gruppa: o.gruppa,
    title: o.title,
    tip: 'nomera',
    zadach: o.zadach,
    generate(rng) {
      const s = o.syuzhet(rng);
      const pul = o.pul(s);
      const u = podobrat(
        () => rng.sample([...pul.keys()], 4),
        (idx) => {
          const k = idx.filter((i) => pul[i]?.v === true).length;
          return k >= 1 && k <= 3;
        },
      );
      return { ...s, u };
    },
    text: (p) => `${o.uslovie(p)} ${o.vyberite?.(p) ?? VYBERITE}`,
    risunok: (p) =>
      `<ol class="baza-utv">${vybrannye(p)
        .map((u) => `<li>${esc(u.t)}</li>`)
        .join('')}</ol>`,
    solve(p): Resheno {
      const u = vybrannye(p);
      const otvet = nomera(u.map((x) => x.v));
      const s = spisok(p, 'u').reduce((a, b) => a + b * 3, 0);
      const vernoe = u.findIndex((x) => x.v);
      const nevernoe = u.findIndex((x) => !x.v);
      const hints: HintStep[] = [];
      for (const i of [vernoe, nevernoe]) {
        if (i < 0) continue;
        const x = u[i] as Utv;
        hints.push(
          vopros(
            `Верно ли утверждение ${i + 1}?`,
            x.v ? 'Верно: следует из условия' : 'Неверно: из условия не следует',
            [x.v ? 'Неверно: из условия не следует' : 'Верно: следует из условия'],
            s + i,
            x.pochemu,
          ),
        );
      }
      const lishnee = nomera(u.map((x, i) => x.v || i === nevernoe));
      const malo =
        otvet.length > 1
          ? otvet.slice(1)
          : nomera(u.map((x, i) => x.v || i === (nevernoe + 1) % 4));
      hints.push(vopros('Какой ответ?', otvet, [lishnee, malo, nomera(u.map((x) => !x.v))], s + 5));
      return {
        otvet,
        etapy: [
          etap(
            'Проверяю каждое утверждение',
            ...u.map((x, i) => `${i + 1}) ${x.v ? '**Верно.**' : '**Неверно.**'} ${x.pochemu}`),
          ),
          etap(
            'Ответ',
            otvet.length === 1
              ? `Верно только утверждение ${otvet}.`
              : `Верны утверждения с номерами ${otvet.split('').join(', ')}.`,
            otvetStroka(otvet),
          ),
        ],
        hints,
      };
    },
    proverka(p) {
      const ist = o.istina(p);
      return nomera(spisok(p, 'u').map((i) => ist[i] === true));
    },
  };
}

/** Перебор «миров»: наборов типов людей (по битам признаков), допустимых условием. */
function vseMiry(priznakov: number, dopustim: (est: (tip: number) => boolean) => boolean) {
  const tipov = 1 << priznakov;
  const out: ((tip: number) => boolean)[] = [];
  for (let mir = 1; mir < 1 << tipov; mir += 1) {
    const est = (tip: number): boolean => ((mir >> tip) & 1) === 1;
    if (dopustim(est)) out.push(est);
  }
  return out;
}
/** Есть в мире человек с такими признаками. */
const estTakoy = (
  est: (t: number) => boolean,
  n: number,
  pred: (t: number) => boolean,
): boolean => {
  for (let t = 0; t < 1 << n; t += 1) if (est(t) && pred(t)) return true;
  return false;
};
/** Все люди мира обладают свойством. */
const vse = (est: (t: number) => boolean, n: number, pred: (t: number) => boolean): boolean =>
  !estTakoy(est, n, (t) => !pred(t));

/* ── A. Три величины с разностями ──────────────────────────────── */

interface Predmet {
  im: string;
  rod: string;
}
interface TemaTroih {
  /** Кого сравнивают: «дерево» — для «любое дерево, помимо указанных». */
  lyuboy: string;
  kotoryy: string;
  /** Больше / меньше: «выше» / «ниже». */
  bol: string;
  men: string;
  /** «самое высокое из трёх деревьев». */
  samyy: string;
  /** «одной высоты». */
  odin: string;
  /** Разность: «1 м», «2 года». */
  ed(d: number): string;
  vstuplenie(a: Predmet, b: Predmet, c: Predmet, d1: number, d2: number): string;
  spisok: readonly Predmet[];
}

const TEMY_TROIH: readonly TemaTroih[] = [
  {
    lyuboy: 'Любое дерево',
    kotoryy: 'которое',
    bol: 'выше',
    men: 'ниже',
    samyy: 'самое высокое из трёх деревьев',
    odin: 'одной высоты',
    ed: (d) => `${d} ${slovo(d, ['метр', 'метра', 'метров'])}`,
    vstuplenie: (a, b, c, d1, d2) =>
      `Во дворе школы растут всего три дерева: ${a.im}, ${b.im} и ${c.im}. ${zaglavnaya(a.im)} выше ${b.rod} на ${d1} ${slovo(d1, ['метр', 'метра', 'метров'])}, но ниже ${c.rod} на ${d2} ${slovo(d2, ['метр', 'метра', 'метров'])}.`,
    spisok: [
      { im: 'берёза', rod: 'берёзы' },
      { im: 'клён', rod: 'клёна' },
      { im: 'дуб', rod: 'дуба' },
      { im: 'ясень', rod: 'ясеня' },
      { im: 'рябина', rod: 'рябины' },
      { im: 'осина', rod: 'осины' },
      { im: 'липа', rod: 'липы' },
      { im: 'тополь', rod: 'тополя' },
      { im: 'сосна', rod: 'сосны' },
    ],
  },
  {
    lyuboy: 'Любая девочка',
    kotoryy: 'которая',
    bol: 'старше',
    men: 'младше',
    samyy: 'самая старшая из трёх девочек',
    odin: 'одного возраста',
    ed: (d) => `${d} ${slovo(d, ['год', 'года', 'лет'])}`,
    vstuplenie: (a, b, c, d1, d2) =>
      `${a.im} старше ${b.rod} на ${d1} ${slovo(d1, ['год', 'года', 'лет'])}, но младше ${c.rod} на ${d2} ${slovo(d2, ['год', 'года', 'лет'])}.`,
    spisok: [
      { im: 'Маша', rod: 'Маши' },
      { im: 'Алиса', rod: 'Алисы' },
      { im: 'Катя', rod: 'Кати' },
      { im: 'Оля', rod: 'Оли' },
      { im: 'Ира', rod: 'Иры' },
      { im: 'Лена', rod: 'Лены' },
      { im: 'Даша', rod: 'Даши' },
      { im: 'Соня', rod: 'Сони' },
      { im: 'Вера', rod: 'Веры' },
    ],
  },
  {
    lyuboy: 'Любая кошка',
    kotoryy: 'которая',
    bol: 'тяжелее',
    men: 'легче',
    samyy: 'самая тяжёлая из трёх кошек',
    odin: 'одного веса',
    ed: (d) => `${d} кг`,
    vstuplenie: (a, b, c, d1, d2) =>
      `Кошка ${a.im} весит на ${d1} кг больше кошки ${b.rod}, а кошка ${c.im} на ${d2} кг тяжелее кошки ${a.rod}.`,
    spisok: [
      { im: 'Мурка', rod: 'Мурки' },
      { im: 'Машка', rod: 'Машки' },
      { im: 'Лада', rod: 'Лады' },
      { im: 'Багира', rod: 'Багиры' },
      { im: 'Ночка', rod: 'Ночки' },
      { im: 'Дымка', rod: 'Дымки' },
      { im: 'Пуша', rod: 'Пуши' },
    ],
  },
];

function troe(p: Params) {
  const tema = TEMY_TROIH[num(p, 'tema')] as TemaTroih;
  const [a, b, c] = spisok(p, 'k').map((i) => tema.spisok[i] as Predmet) as [
    Predmet,
    Predmet,
    Predmet,
  ];
  return { tema, a, b, c, d1: num(p, 'd1'), d2: num(p, 'd2') };
}

/** Значения трёх: A — середина, B ниже на d1, C выше A на d2. */
const znacheniyaTroih = (p: Params): [number, number, number] => [0, -num(p, 'd1'), num(p, 'd2')];

const P01 = nabor({
  id: 'P01',
  gruppa: 'A',
  title: 'Три величины с разностями',
  zadach: 30,
  syuzhet(rng) {
    const tema = rng.int(0, TEMY_TROIH.length - 1);
    const t = TEMY_TROIH[tema] as TemaTroih;
    return { tema, k: rng.sample([...t.spisok.keys()], 3), d1: rng.int(1, 5), d2: rng.int(1, 5) };
  },
  uslovie(p) {
    const { tema, a, b, c, d1, d2 } = troe(p);
    return tema.vstuplenie(a, b, c, d1, d2);
  },
  pul(p) {
    const { tema: T, a, b, c, d1, d2 } = troe(p);
    const kto = T.lyuboy.replace('Любое ', '').replace('Любая ', '');
    return [
      {
        t: `Среди указанных трёх не найдётся двух ${T.odin}.`,
        v: true,
        pochemu: `${zaglavnaya(c.im)} ${T.bol} ${a.rod}, а ${a.im} ${T.bol} ${b.rod} — все три разные.`,
      },
      {
        t: `${zaglavnaya(a.im)} ${T.bol} ${c.rod}.`,
        v: false,
        pochemu: `Наоборот: ${a.im} ${T.men} ${c.rod} на ${T.ed(d2)}.`,
      },
      {
        t: `${zaglavnaya(c.im)} ${T.bol} ${b.rod} на ${T.ed(d1 + d2)}.`,
        v: true,
        pochemu: `${zaglavnaya(c.im)} ${T.bol} ${a.rod} на ${T.ed(d2)}, а ${a.im} ${T.bol} ${b.rod} на ${T.ed(d1)}: всего ${d1} + ${d2} = ${d1 + d2}.`,
      },
      {
        t: `${zaglavnaya(c.im)} ${T.bol} ${b.rod} на ${T.ed(d1 + d2 + 1)}.`,
        v: false,
        pochemu: `Разница между ними ${d1} + ${d2} = ${d1 + d2}, а не ${d1 + d2 + 1}.`,
      },
      {
        t: `${T.lyuboy}, помимо указанных, ${T.kotoryy} ${T.men} ${a.rod}, также ${T.men} ${b.rod}.`,
        v: false,
        pochemu: `${zaglavnaya(b.im)} ${T.men} ${a.rod}: ${kto} «между ними» ${T.men} ${a.rod}, но не ${T.men} ${b.rod}.`,
      },
      {
        t: `${T.lyuboy}, помимо указанных, ${T.kotoryy} ${T.men} ${b.rod}, также ${T.men} ${a.rod}.`,
        v: true,
        pochemu: `${zaglavnaya(b.im)} ${T.men} ${a.rod}, значит, всё, что ${T.men} ${b.rod}, тем более ${T.men} ${a.rod}.`,
      },
      {
        t: `${T.lyuboy}, помимо указанных, ${T.kotoryy} ${T.bol} ${c.rod}, также ${T.bol} ${b.rod}.`,
        v: true,
        pochemu: `${zaglavnaya(c.im)} ${T.bol} ${b.rod}, поэтому то, что ${T.bol} ${c.rod}, тем более ${T.bol} ${b.rod}.`,
      },
      {
        t: `${zaglavnaya(b.im)} — ${T.samyy}.`,
        v: false,
        pochemu: `${zaglavnaya(b.im)} ${T.men} ${a.rod}, а ${a.im} ${T.men} ${c.rod}.`,
      },
    ];
  },
  istina(p) {
    const [A, B, C] = znacheniyaTroih(p);
    const d1 = num(p, 'd1');
    const d2 = num(p, 'd2');
    /* «Любой другой»: перебор возможных значений на сетке шагом 0,5. */
    const drugie = Array.from({ length: 81 }, (_, i) => -20 + i / 2);
    const lyuboy = (x: number, y: number, bolshe: boolean): boolean =>
      drugie.every((z) => (bolshe ? !(z > x) || z > y : !(z < x) || z < y));
    return [
      new Set([A, B, C]).size === 3,
      A > C,
      C - B === d1 + d2,
      C - B === d1 + d2 + 1,
      lyuboy(A, B, false),
      lyuboy(B, A, false),
      lyuboy(C, B, true),
      B > A && B > C,
    ];
  },
});

/* ── A. Порядок четырёх ────────────────────────────────────────── */

interface Uchastnik {
  im: string;
  rod: string;
  /** «самый старший» / «самая старшая» / «самое дорогое». */
  samyy: string;
}
interface TemaPoryadka {
  bol: string;
  men: string;
  /** «не старше» — нестрогое сравнение. */
  neBol: string;
  /** «одного возраста». */
  odin: (a: Uchastnik, b: Uchastnik) => string;
  samyy: (x: Uchastnik) => string;
  nachalo: string;
  spisok: readonly Uchastnik[];
}

const TEMY_PORYADKA: readonly TemaPoryadka[] = [
  {
    bol: 'старше',
    men: 'младше',
    neBol: 'не старше',
    odin: (a, b) => `${a.im} и ${b.im} одного возраста.`,
    samyy: (x) => `${x.im} — ${x.samyy} из указанных четырёх человек.`,
    nachalo: '',
    spisok: [
      { im: 'Виктор', rod: 'Виктора', samyy: 'самый старший' },
      { im: 'Денис', rod: 'Дениса', samyy: 'самый старший' },
      { im: 'Егор', rod: 'Егора', samyy: 'самый старший' },
      { im: 'Андрей', rod: 'Андрея', samyy: 'самый старший' },
      { im: 'Оля', rod: 'Оли', samyy: 'самая старшая' },
      { im: 'Алиса', rod: 'Алисы', samyy: 'самая старшая' },
      { im: 'Ира', rod: 'Иры', samyy: 'самая старшая' },
      { im: 'Лена', rod: 'Лены', samyy: 'самая старшая' },
    ],
  },
  {
    bol: 'тяжелее',
    men: 'легче',
    neBol: 'не тяжелее',
    odin: (a, b) => `${zaglavnaya(a.im)} и ${b.im} весят одинаково.`,
    samyy: (x) => `${zaglavnaya(x.im)} — ${x.samyy} из этих четырёх животных.`,
    nachalo: 'При взвешивании животных в зоопарке выяснилось: ',
    spisok: [
      { im: 'буйвол', rod: 'буйвола', samyy: 'самый тяжёлый' },
      { im: 'лев', rod: 'льва', samyy: 'самый тяжёлый' },
      { im: 'медведь', rod: 'медведя', samyy: 'самый тяжёлый' },
      { im: 'рысь', rod: 'рыси', samyy: 'самая тяжёлая' },
      { im: 'жираф', rod: 'жирафа', samyy: 'самый тяжёлый' },
      { im: 'верблюд', rod: 'верблюда', samyy: 'самый тяжёлый' },
      { im: 'тигр', rod: 'тигра', samyy: 'самый тяжёлый' },
      { im: 'зебра', rod: 'зебры', samyy: 'самая тяжёлая' },
    ],
  },
  {
    bol: 'дороже',
    men: 'дешевле',
    neBol: 'не дороже',
    odin: (a, b) => `${zaglavnaya(a.im)} и ${b.im} стоили одинаково.`,
    samyy: (x) => `${zaglavnaya(x.im)} — ${x.samyy} из четырёх покупок.`,
    nachalo: 'Хозяйка купила к празднику четыре продукта. Оказалось: ',
    spisok: [
      { im: 'торт', rod: 'торта', samyy: 'самая дорогая' },
      { im: 'ананас', rod: 'ананаса', samyy: 'самая дорогая' },
      { im: 'сок', rod: 'сока', samyy: 'самая дорогая' },
      { im: 'рыба', rod: 'рыбы', samyy: 'самая дорогая' },
      { im: 'морс', rod: 'морса', samyy: 'самая дорогая' },
      { im: 'мороженое', rod: 'мороженого', samyy: 'самая дорогая' },
      { im: 'сыр', rod: 'сыра', samyy: 'самая дорогая' },
      { im: 'виноград', rod: 'винограда', samyy: 'самая дорогая' },
    ],
  },
];

/** Факт условия: x > y (strogo) или x ≥ y. */
type Fakt = [number, number, boolean];

function poryadok(p: Params) {
  const tema = TEMY_PORYADKA[num(p, 'tema')] as TemaPoryadka;
  const lyudi = spisok(p, 'k').map((i) => tema.spisok[i] as Uchastnik);
  const f = spisok(p, 'f');
  const fakty: Fakt[] = [];
  for (let i = 0; i + 2 < f.length; i += 3) fakty.push([f[i] ?? 0, f[i + 1] ?? 0, f[i + 2] === 1]);
  return { tema, lyudi, fakty };
}

/** Следует ли x > y (strogo) или x ≥ y из фактов — по цепочкам. */
function sleduet(fakty: readonly Fakt[], x: number, y: number, strogo: boolean): boolean {
  /* Поиск пути x → y; для строгого нужен хотя бы один строгий шаг. */
  const posesh = new Set<string>();
  const shag = (u: number, bylStrogiy: boolean): boolean => {
    if (u === y && (bylStrogiy || !strogo) && posesh.size > 0) return true;
    const kl = `${u}:${bylStrogiy}`;
    if (posesh.has(kl)) return false;
    posesh.add(kl);
    return fakty.some(([a, b, s]) => a === u && shag(b, bylStrogiy || s));
  };
  return shag(x, false);
}

const P02 = nabor({
  id: 'P02',
  gruppa: 'A',
  title: 'Порядок четырёх: кто больше',
  zadach: 30,
  syuzhet(rng) {
    const tema = rng.int(0, TEMY_PORYADKA.length - 1);
    const t = TEMY_PORYADKA[tema] as TemaPoryadka;
    /* Скрытый порядок: k[0] > k[1] > k[2] > k[3] по номерам в списке ниже. */
    const k = rng.sample([...t.spisok.keys()], 4);
    const fakty = podobrat(
      () => {
        const pary: Fakt[] = [];
        while (pary.length < 3) {
          const [i, j] = rng.sample([0, 1, 2, 3], 2) as [number, number];
          const [a, b] = i < j ? [i, j] : [j, i];
          if (!pary.some(([x, y]) => x === a && y === b)) pary.push([a, b, true]);
        }
        if (rng.int(0, 2) === 0) (pary[2] as Fakt)[2] = false;
        return pary;
      },
      (pary) =>
        /* Все четверо упомянуты в фактах. */
        new Set(pary.flatMap(([a, b]) => [a, b])).size === 4,
    );
    return { tema, k, f: fakty.flatMap(([a, b, s]) => [a, b, s ? 1 : 0]), r: rng.int(0, 1) };
  },
  uslovie(p) {
    const { tema: T, lyudi, fakty } = poryadok(p);
    const fraza = ([a, b, s]: Fakt, i: number): string => {
      const A = lyudi[a] as Uchastnik;
      const B = lyudi[b] as Uchastnik;
      if (!s) return `${A.im} не ${T.men.replace('не ', '')} ${B.rod}`;
      return (i + num(p, 'r')) % 2 === 0
        ? `${A.im} ${T.bol} ${B.rod}`
        : `${B.im} ${T.men} ${A.rod}`;
    };
    const frazy = fakty.map(fraza);
    const tekst = `${frazy[0]}, ${frazy[1]}, а ${frazy[2]}.`;
    return T.nachalo === '' ? zaglavnaya(tekst) : `${T.nachalo}${tekst}`;
  },
  pul(p) {
    const { tema: T, lyudi, fakty } = poryadok(p);
    const L = (i: number) => lyudi[i] as Uchastnik;
    const out: Utv[] = [];
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        if (i === j) continue;
        const v = sleduet(fakty, i, j, true);
        const naoborot = sleduet(fakty, j, i, false);
        out.push({
          t: `${zaglavnaya(L(i).im)} ${T.bol} ${L(j).rod}.`,
          v,
          pochemu: v
            ? `Это следует из условия: ${L(i).im} ${T.bol} ${L(j).rod}.`
            : naoborot
              ? `Из условия следует обратное: ${L(i).im} не ${T.bol} ${L(j).rod}.`
              : `Условие не сравнивает их — может быть и так, и иначе.`,
        });
      }
    }
    for (let i = 0; i < 4; i += 1) {
      const v = [0, 1, 2, 3].every((j) => j === i || sleduet(fakty, i, j, true));
      out.push({
        t: T.samyy(L(i)),
        v,
        pochemu: v
          ? `${zaglavnaya(L(i).im)} ${T.bol} каждого из остальных трёх.`
          : `Не про каждого из остальных известно, что ${L(i).im} ${T.bol} него.`,
      });
    }
    const [a, b] = [fakty[0]?.[0] ?? 0, fakty[0]?.[1] ?? 1];
    out.push({
      t: T.odin(L(a), L(b)),
      v: false,
      pochemu: `По условию ${L(a).im} ${T.bol} ${L(b).rod}.`,
    });
    return out;
  },
  istina(p) {
    const { fakty } = poryadok(p);
    /* Перебор всех значений 1…4 у четверых (равные допускаются). */
    const miry: number[][] = [];
    for (let m = 0; m < 256; m += 1) {
      const z = [m & 3, (m >> 2) & 3, (m >> 4) & 3, (m >> 6) & 3];
      if (
        fakty.every(([a, b, s]) => (s ? (z[a] ?? 0) > (z[b] ?? 0) : (z[a] ?? 0) >= (z[b] ?? 0)))
      ) {
        miry.push(z);
      }
    }
    const vsegda = (f: (z: number[]) => boolean): boolean => miry.every(f);
    const out: boolean[] = [];
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        if (i !== j) out.push(vsegda((z) => (z[i] ?? 0) > (z[j] ?? 0)));
      }
    }
    for (let i = 0; i < 4; i += 1) {
      out.push(vsegda((z) => [0, 1, 2, 3].every((j) => j === i || (z[i] ?? 0) > (z[j] ?? 0))));
    }
    const [a, b] = [fakty[0]?.[0] ?? 0, fakty[0]?.[1] ?? 1];
    out.push(vsegda((z) => z[a] === z[b]));
    return out;
  },
});

/* ── B. Границы величины ───────────────────────────────────────── */

interface TemaGranic {
  /** Условие по числам. */
  uslovie(n: number, a: number, b: number, sport: string): string;
  /** Нижняя граница строгая? Верхняя? */
  strogoNiz: boolean;
  strogoVerh: boolean;
  ed: string;
  /** «игрок» в разных формах. */
  estS(v: number): string;
  netS(v: number): string;
  lyuboyMenshe(c: number): string;
  lyuboyNeMenshe(c: number): string;
  lyuboyBolshe(c: number): string;
  raznicaBolshe(d: number): string;
  raznicaNeBolshe(d: number): string;
}

const SPORT = [
  ['футбольному', 'футбольной', 'футболистов'],
  ['баскетбольному', 'баскетбольной', 'баскетболистов'],
  ['волейбольному', 'волейбольной', 'волейболистов'],
  ['хоккейному', 'хоккейной', 'хоккеистов'],
] as const;

const TEMY_GRANIC: readonly TemaGranic[] = [
  {
    uslovie: (_n, a, b, s) => {
      const [t1, t2, t3] = SPORT[Number(s)] ?? SPORT[0];
      return `Перед ${t1} турниром измерили рост игроков ${t2} команды одного города. Оказалось, что рост каждого из ${t3} этой команды больше ${a} см и меньше ${b} см.`;
    },
    strogoNiz: true,
    strogoVerh: true,
    ed: 'см',
    estS: (v) => `В команде обязательно есть игрок, рост которого равен ${v} см.`,
    netS: (v) => `В команде нет игроков с ростом ${v} см.`,
    lyuboyMenshe: (c) => `Рост любого игрока этой команды меньше ${c} см.`,
    lyuboyNeMenshe: (c) => `Рост любого игрока этой команды не меньше ${c} см.`,
    lyuboyBolshe: (c) => `Рост каждого игрока этой команды больше ${c} см.`,
    raznicaBolshe: (d) => `Разница в росте любых двух игроков команды больше ${d} см.`,
    raznicaNeBolshe: (d) => `Разница в росте любых двух игроков команды не больше ${d} см.`,
  },
  {
    uslovie: (n, a, b) =>
      `В зоомагазине в один из аквариумов запустили ${n} рыбок. Длина каждой рыбки больше ${a} см, но не превышает ${b} см.`,
    strogoNiz: true,
    strogoVerh: false,
    ed: 'см',
    estS: (v) => `В этом аквариуме обязательно есть рыбка длиной ${v} см.`,
    netS: (v) => `В этом аквариуме нет рыбки длиной ${v} см.`,
    lyuboyMenshe: (c) => `Длина каждой рыбки меньше ${c} см.`,
    lyuboyNeMenshe: (c) => `Длина каждой рыбки не меньше ${c} см.`,
    lyuboyBolshe: (c) => `Длина каждой рыбки больше ${c} см.`,
    raznicaBolshe: (d) => `Разница в длине любых двух рыбок больше ${d} см.`,
    raznicaNeBolshe: (d) => `Разница в длине любых двух рыбок не больше ${d} см.`,
  },
  {
    uslovie: (n, a, b) =>
      `В посёлке всего ${n} жилых домов. Высота каждого дома меньше ${b} метров, но не меньше ${a} метров.`,
    strogoNiz: false,
    strogoVerh: true,
    ed: 'м',
    estS: (v) => `В посёлке обязательно есть жилой дом высотой ${v} метров.`,
    netS: (v) => `В посёлке нет жилого дома высотой ${v} метров.`,
    lyuboyMenshe: (c) => `Высота любого жилого дома в посёлке меньше ${c} метров.`,
    lyuboyNeMenshe: (c) => `Высота любого жилого дома в посёлке не меньше ${c} метров.`,
    lyuboyBolshe: (c) => `Высота каждого жилого дома в посёлке больше ${c} метров.`,
    raznicaBolshe: (d) => `Разница в высоте любых двух жилых домов посёлка больше ${d} метров.`,
    raznicaNeBolshe: (d) =>
      `Разница в высоте любых двух жилых домов посёлка не больше ${d} метров.`,
  },
];

function granicy(p: Params) {
  return {
    T: TEMY_GRANIC[num(p, 'tema')] as TemaGranic,
    a: num(p, 'a'),
    b: num(p, 'b'),
    n: num(p, 'n'),
  };
}

const P03 = nabor({
  id: 'P03',
  gruppa: 'B',
  title: 'Значения между двумя границами',
  zadach: 30,
  syuzhet(rng) {
    const tema = rng.int(0, TEMY_GRANIC.length - 1);
    const a = tema === 0 ? rng.int(16, 19) * 10 : tema === 1 ? rng.int(3, 5) : rng.int(3, 9);
    const b =
      tema === 0 ? a + rng.int(1, 3) * 10 : tema === 1 ? rng.int(a + 5, 15) : rng.int(20, 35);
    return { tema, a, b, n: rng.int(12, 19), s: rng.int(0, 3), e: rng.int(1, 2) };
  },
  uslovie(p) {
    const { T, a, b, n } = granicy(p);
    return T.uslovie(n, a, b, String(num(p, 's')));
  },
  pul(p) {
    const { T, a, b } = granicy(p);
    const e = num(p, 'e');
    const nizS = T.strogoNiz ? `больше ${a}` : `не меньше ${a}`;
    const verhS = T.strogoVerh ? `меньше ${b}` : `не больше ${b}`;
    const mezhdu = `все значения ${nizS} и ${verhS} ${T.ed}`;
    const vnutri = Math.round((a + b) / 2);
    return [
      {
        t: T.estS(vnutri),
        v: false,
        pochemu: `Значение ${vnutri} ${T.ed} возможно, но не обязательно: ${mezhdu}, и такого может не оказаться.`,
      },
      {
        t: T.netS(a - e),
        v: true,
        pochemu: `${a - e} ${T.ed} меньше нижней границы ${a} ${T.ed}.`,
      },
      {
        t: T.netS(b + e),
        v: true,
        pochemu: `${b + e} ${T.ed} больше верхней границы ${b} ${T.ed}.`,
      },
      {
        t: T.netS(vnutri),
        v: false,
        pochemu: `${vnutri} ${T.ed} лежит между границами — такое значение возможно.`,
      },
      {
        t: T.lyuboyMenshe(b + e),
        v: true,
        pochemu: `Каждое значение ${verhS} ${T.ed}, а значит, и меньше ${b + e} ${T.ed}.`,
      },
      {
        t: T.lyuboyNeMenshe(a - e),
        v: true,
        pochemu: `Каждое значение ${nizS} ${T.ed}, а значит, не меньше ${a - e} ${T.ed}.`,
      },
      {
        t: T.lyuboyBolshe(b),
        v: false,
        pochemu: `Наоборот: каждое значение ${verhS} ${T.ed}.`,
      },
      {
        t: T.raznicaBolshe(Math.max(1, b - a - 2 * e)),
        v: false,
        pochemu: 'Два значения могут быть равны или почти равны — тогда разница мала.',
      },
      {
        t: T.raznicaNeBolshe(b - a),
        v: true,
        pochemu: `Наибольшее и наименьшее значения отличаются не больше чем на ${b} − ${a} = ${b - a} ${T.ed}.`,
      },
      {
        t: T.raznicaNeBolshe(b - a - 2 * e),
        v: false,
        pochemu: `Значения могут быть почти ${a} и почти ${b} ${T.ed} — разница больше ${b - a - 2 * e} ${T.ed}.`,
      },
    ];
  },
  istina(p) {
    const { T, a, b } = granicy(p);
    const e = num(p, 'e');
    /* Все допустимые значения на сетке шагом 0,25. */
    const mozhno: number[] = [];
    for (let x = a - 10; x <= b + 10; x += 0.25) {
      if ((T.strogoNiz ? x > a : x >= a) && (T.strogoVerh ? x < b : x <= b)) mozhno.push(x);
    }
    const lo = Math.min(...mozhno);
    const hi = Math.max(...mozhno);
    const vnutri = Math.round((a + b) / 2);
    const est = (v: number): boolean => mozhno.includes(v);
    return [
      mozhno.length === 1 && est(vnutri),
      !est(a - e),
      !est(b + e),
      !est(vnutri),
      mozhno.every((x) => x < b + e),
      mozhno.every((x) => x >= a - e),
      mozhno.every((x) => x > b),
      /* Пара одинаковых значений тоже возможна: разница 0. */
      0 > Math.max(1, b - a - 2 * e),
      hi - lo <= b - a,
      hi - lo <= b - a - 2 * e,
    ];
  },
});

/* ── B. Наименьшее и наибольшее значение ───────────────────────── */

const PREDMETY_EGE = [
  ['обществознанию', 'обществознанию'],
  ['русскому языку', 'русскому языку'],
  ['истории', 'истории'],
  ['биологии', 'биологии'],
  ['информатике', 'информатике'],
] as const;

const P04 = nabor({
  id: 'P04',
  gruppa: 'B',
  title: 'Наименьшее и наибольшее значение',
  zadach: 30,
  syuzhet(rng) {
    const a = rng.int(25, 45);
    return { n: rng.int(12, 28), a, b: rng.int(a + 20, 95), pr: rng.int(0, 4), e: rng.int(1, 4) };
  },
  uslovie(p) {
    const [n, a, b] = [num(p, 'n'), num(p, 'a'), num(p, 'b')];
    const pr = PREDMETY_EGE[num(p, 'pr')]?.[0] ?? '';
    return `${n} ${slovo(n, ['выпускник', 'выпускника', 'выпускников'])} одного из одиннадцатых классов ${n % 10 === 1 && n % 100 !== 11 ? 'сдавал' : 'сдавали'} ЕГЭ по ${pr}. Самый низкий балл в этом классе был равен ${a}, а самый высокий — ${b}.`;
  },
  pul(p) {
    const [n, a, b, e] = [num(p, 'n'), num(p, 'a'), num(p, 'b'), num(p, 'e')];
    const sred = Math.round((a + b) / 2);
    const bal = (x: number): string => `${x} ${slovo(x, ['балл', 'балла', 'баллов'])}`;
    return [
      {
        t: `Среди этих выпускников есть человек, получивший ${bal(b)}.`,
        v: true,
        pochemu: `${b} — самый высокий балл, его кто-то получил.`,
      },
      {
        t: `Среди этих выпускников есть человек, получивший ${bal(a)}.`,
        v: true,
        pochemu: `${a} — самый низкий балл, его кто-то получил.`,
      },
      {
        t: `Среди этих выпускников есть ${n} человек с равными баллами.`,
        v: false,
        pochemu: `Баллы ${a} и ${b} разные, значит, все ${n} не могли получить одинаково.`,
      },
      {
        t: `Среди этих выпускников есть человек, получивший ${bal(a - e)}.`,
        v: false,
        pochemu: `Меньше ${a} баллов не получил никто.`,
      },
      {
        t: `Баллы любого из этих выпускников не ниже ${a - e}.`,
        v: true,
        pochemu: `Самый низкий балл ${a}, а ${a} больше ${a - e}.`,
      },
      {
        t: `Баллы любого из этих выпускников не выше ${b}.`,
        v: true,
        pochemu: `${b} — самый высокий балл.`,
      },
      {
        t: `Баллы любого из этих выпускников не ниже ${a + e}.`,
        v: false,
        pochemu: `Кто-то получил ${bal(a)}, а это меньше ${a + e}.`,
      },
      {
        t: `Среди этих выпускников обязательно есть человек, получивший ${bal(sred)}.`,
        v: false,
        pochemu: `Все, кроме двоих, могли получить, например, ${a} баллов — балл ${sred} не обязателен.`,
      },
    ];
  },
  istina(p) {
    const [n, a, b, e] = [num(p, 'n'), num(p, 'a'), num(p, 'b'), num(p, 'e')];
    const sred = Math.round((a + b) / 2);
    /* Миры-свидетели: остальные n − 2 получили низший, высший или средний балл. */
    const miry = [a, b, sred, a + 1].map((x) => [a, b, ...Array.from({ length: n - 2 }, () => x)]);
    const vsegda = (f: (m: number[]) => boolean): boolean => miry.every(f);
    return [
      vsegda((m) => m.includes(b)),
      vsegda((m) => m.includes(a)),
      vsegda((m) => m.some((x) => m.filter((y) => y === x).length >= n)),
      vsegda((m) => m.includes(a - e)),
      vsegda((m) => m.every((x) => x >= a - e)),
      vsegda((m) => m.every((x) => x <= b)),
      vsegda((m) => m.every((x) => x >= a + e)),
      vsegda((m) => m.includes(sred)),
    ];
  },
});

/* ── B. Случайный выбор: шарики с рисунками ────────────────────── */

const CVETA = [
  ['красный', 'красных', 'красные'],
  ['синий', 'синих', 'синие'],
  ['жёлтый', 'жёлтых', 'жёлтые'],
  ['зелёный', 'зелёных', 'зелёные'],
  ['белый', 'белых', 'белые'],
  ['голубой', 'голубых', 'голубые'],
] as const;
const IMENA_SHARIKI = ['Марусе', 'Тане', 'Даше', 'Соне', 'Ане', 'Вике'] as const;
const IMENA_SHARIKI_IM = ['Маруся', 'Таня', 'Даша', 'Соня', 'Аня', 'Вика'] as const;
const KOMU = ['маме', 'папе', 'брату', 'сестре', 'бабушке'] as const;
const SKOLKO_ROD = ['', '', 'двух', 'трёх', 'четырёх', 'пяти'] as const;

function shariki(p: Params) {
  const [N, r, k] = [num(p, 'N'), num(p, 'r'), num(p, 'k')];
  const c1 = CVETA[num(p, 'c1')] ?? CVETA[0];
  const c2 = CVETA[num(p, 'c2')] ?? CVETA[1];
  return { N, r, s: N - r, k, c1, c2, x: spisok(p, 'x') };
}
const sharikov = (n: number, cvet: string): string =>
  `${n} ${cvet} ${slovo(n, ['шарик', 'шарика', 'шариков'])}`;

const P05 = nabor({
  id: 'P05',
  gruppa: 'B',
  title: 'Случайный выбор: что обязательно найдётся',
  zadach: 30,
  syuzhet(rng) {
    const [c1, c2] = rng.sample([0, 1, 2, 3, 4, 5], 2) as [number, number];
    const N = rng.int(12, 25);
    const r = rng.int(Math.ceil(N / 2), N - 4);
    const k = rng.int(2, 5);
    return { N, r, k, c1, c2, im: rng.int(0, 5), x: [rng.int(2, 4), rng.int(2, 4), rng.int(2, 4)] };
  },
  uslovie(p) {
    const { N, r, k, c1, c2 } = shariki(p);
    const i = num(p, 'im');
    const komu = KOMU.slice(0, k);
    return `${IMENA_SHARIKI[i] ?? ''} на день рождения подарили ${N} ${slovo(N, ['шарик', 'шарика', 'шариков'])}: ${r} ${c1[2]}, остальные ${c2[2]}. ${IMENA_SHARIKI_IM[i] ?? ''} на ${SKOLKO_ROD[k]} случайных шариках нарисовала рисунки, чтобы подарить ${komu.slice(0, -1).join(', ')} и ${komu[komu.length - 1]}.`;
  },
  vyberite: () =>
    'Выберите утверждения, которые верны при указанных условиях независимо от того, на каких шариках появились рисунки. В ответе запишите номера выбранных утверждений без пробелов, запятых и других дополнительных символов.',
  pul(p) {
    const { r, s, k, c1, c2, x } = shariki(p);
    const [x1 = 2, x2 = 2, x3 = 2] = x;
    const minKrasRis = Math.max(0, k - s);
    const minSinBez = s - Math.min(k, s);
    const maxSinRis = Math.min(k, s);
    const minKrasBez = r - Math.min(k, r);
    const kr = (n: number) => sharikov(n, c1[1]);
    const sn = (n: number) => sharikov(n, c2[1]);
    return [
      {
        t: `Найдётся ${kr(x1)} с рисунками.`,
        v: minKrasRis >= x1,
        pochemu:
          minKrasRis >= x1
            ? `Даже если все ${c2[2]} шарики с рисунками, ${c1[1]} с рисунками не меньше ${minKrasRis}.`
            : `Рисунков всего ${k}: они могли попасть на ${c2[2]} шарики, и ${c1[1]} с рисунками может оказаться меньше ${x1}.`,
      },
      {
        t: `Найдётся ${sn(x2)} без рисунков.`,
        v: minSinBez >= x2,
        pochemu:
          minSinBez >= x2
            ? `${zaglavnaya(c2[1])} шариков ${s}, рисунков ${k}: без рисунков останется не меньше ${minSinBez}.`
            : `${zaglavnaya(c2[1])} шариков ${s}; если рисунки на них, без рисунков останется только ${minSinBez}.`,
      },
      {
        t: `Если шарик ${c1[0]}, то на нём есть рисунок.`,
        v: false,
        pochemu: `${zaglavnaya(c1[1])} шариков ${r}, а рисунков только ${k}.`,
      },
      {
        t: `Не найдётся ${sn(x3 + k - 1)} с рисунками.`,
        v: maxSinRis < x3 + k - 1,
        pochemu: `Рисунков всего ${k}, поэтому ${c2[1]} шариков с рисунками не больше ${maxSinRis}.`,
      },
      {
        t: `Найдётся ${kr(x2 + 1)} без рисунков.`,
        v: minKrasBez >= x2 + 1,
        pochemu:
          minKrasBez >= x2 + 1
            ? `${zaglavnaya(c1[1])} шариков ${r}, рисунков ${k}: без рисунков не меньше ${minKrasBez}.`
            : `Без рисунков может остаться всего ${minKrasBez} ${c1[1]}.`,
      },
      {
        t: `Найдётся ${sn(Math.min(k, s))} с рисунками.`,
        v: false,
        pochemu: `Рисунки могли попасть только на ${c1[2]} шарики — тогда ${c2[1]} с рисунками нет.`,
      },
    ];
  },
  istina(p) {
    const { r, s, k, x } = shariki(p);
    const [x1 = 2, x2 = 2, x3 = 2] = x;
    /* Перебор: сколько рисунков попало на шарики первого цвета. */
    const varianty: number[] = [];
    for (let t = 0; t <= k; t += 1) if (t <= r && k - t <= s) varianty.push(t);
    const vsegda = (f: (t: number) => boolean): boolean => varianty.every(f);
    return [
      vsegda((t) => t >= x1),
      vsegda((t) => s - (k - t) >= x2),
      r <= k && vsegda((t) => t === r),
      vsegda((t) => k - t < x3 + k - 1),
      vsegda((t) => r - t >= x2 + 1),
      vsegda((t) => k - t >= Math.min(k, s)),
    ];
  },
});

/* ── C. Два множества ──────────────────────────────────────────── */

interface TemaMnozhestv {
  vstuplenie(N: number, a: number, b: number): string;
  kto: readonly [string, string, string];
  /** «знают и английский, и немецкий языки» — после числа. */
  oba: string;
  /** «не знают ни английского, ни немецкого». */
  ni: string;
  /** «знают только английский». */
  tolkoA: string;
  esliAtoB: string;
  netNiOdnogo: string;
  kazhdyyVOboih: string;
}

const TEMY_MNOZHESTV: readonly TemaMnozhestv[] = [
  {
    vstuplenie: (N, a, b) =>
      `В фирме работает ${N} сотрудников, из них ${a} знают английский язык, а ${b} — немецкий.`,
    kto: ['сотрудник', 'сотрудника', 'сотрудников'],
    oba: 'знают и английский, и немецкий языки',
    ni: 'не знают ни английского, ни немецкого языка',
    tolkoA: 'знают английский, но не знают немецкого',
    esliAtoB: 'Если сотрудник этой фирмы знает английский язык, то он знает и немецкий.',
    netNiOdnogo: 'В этой фирме нет ни одного сотрудника, знающего и английский, и немецкий языки.',
    kazhdyyVOboih: 'Каждый сотрудник этой фирмы знает и английский, и немецкий языки.',
  },
  {
    vstuplenie: (N, a, b) =>
      `В классе учится ${N} человек, из них ${a} посещают кружок по биологии, а ${b} — кружок по географии.`,
    kto: ['ученик', 'ученика', 'учеников'],
    oba: 'посещают оба кружка',
    ni: 'не посещают ни одного из этих кружков',
    tolkoA: 'посещают кружок по биологии, но не ходят на географию',
    esliAtoB:
      'Если ученик этого класса ходит на кружок по биологии, то он обязательно ходит и на кружок по географии.',
    netNiOdnogo: 'В этом классе нет ни одного ученика, который посещает оба кружка.',
    kazhdyyVOboih: 'Каждый ученик этого класса посещает оба кружка.',
  },
  {
    vstuplenie: (N, a, b) =>
      `В компании из ${N} человек ${a} пользуются социальной сетью «Одноклассники», а ${b} — социальной сетью «ВКонтакте».`,
    kto: ['человек', 'человека', 'человек'],
    oba: 'пользуются обеими сетями',
    ni: 'не пользуются ни одной из этих сетей',
    tolkoA: 'пользуются только сетью «Одноклассники»',
    esliAtoB:
      'Если человек из этой компании пользуется сетью «Одноклассники», то он пользуется и сетью «ВКонтакте».',
    netNiOdnogo: 'В этой компании нет ни одного человека, пользующегося обеими сетями.',
    kazhdyyVOboih: 'Каждый человек в этой компании пользуется обеими сетями.',
  },
  {
    vstuplenie: (N, a, b) =>
      `В группе учится ${N} студентов, из них ${a} сдали зачёт по экономике, а ${b} — зачёт по английскому языку.`,
    kto: ['студент', 'студента', 'студентов'],
    oba: 'сдали оба зачёта',
    ni: 'не сдали ни одного из этих двух зачётов',
    tolkoA: 'сдали зачёт по экономике, но не сдали по английскому языку',
    esliAtoB:
      'Если студент этой группы сдал зачёт по экономике, то он сдал и зачёт по английскому языку.',
    netNiOdnogo: 'В этой группе нет ни одного студента, сдавшего оба зачёта.',
    kazhdyyVOboih: 'Каждый студент этой группы сдал оба зачёта.',
  },
  {
    vstuplenie: (N, a, b) =>
      `Повар испёк ${N} печений, из них ${a} он посыпал корицей, а ${b} — сахаром.`,
    kto: ['печенье', 'печенья', 'печений'],
    oba: 'посыпаны и корицей, и сахаром',
    ni: 'ничем не посыпаны',
    tolkoA: 'посыпаны только корицей',
    esliAtoB: 'Если печенье посыпано корицей, то оно посыпано и сахаром.',
    netNiOdnogo: 'Нет ни одного печенья, посыпанного и корицей, и сахаром.',
    kazhdyyVOboih: 'Каждое печенье посыпано и корицей, и сахаром.',
  },
];

function mnozhestva(p: Params) {
  return {
    T: TEMY_MNOZHESTV[num(p, 'tema')] as TemaMnozhestv,
    N: num(p, 'N'),
    a: num(p, 'a'),
    b: num(p, 'b'),
    x: spisok(p, 'x'),
  };
}

const P06 = nabor({
  id: 'P06',
  gruppa: 'C',
  title: 'Два множества: пересечение',
  zadach: 30,
  syuzhet(rng) {
    const tema = rng.int(0, TEMY_MNOZHESTV.length - 1);
    return podobrat(
      () => {
        const N = rng.int(4, 10) * 5;
        const a = rng.int(Math.round(N * 0.3), N - 2);
        const b = rng.int(3, N - 2);
        return { tema, N, a, b, x: [rng.int(2, 6), rng.int(2, 6)] };
      },
      (p) => num(p, 'a') !== num(p, 'b') && num(p, 'a') + num(p, 'b') !== num(p, 'N') + 2,
    );
  },
  uslovie(p) {
    const { T, N, a, b } = mnozhestva(p);
    return T.vstuplenie(N, a, b);
  },
  pul(p) {
    const { T, N, a, b, x } = mnozhestva(p);
    const [x1 = 2, x2 = 2] = x;
    const minOba = Math.max(0, a + b - N);
    const maxOba = Math.min(a, b);
    const minNi = N - Math.min(N, a + b);
    const kto = (n: number) => `${n} ${slovo(n, T.kto)}`;
    const k1 = Math.max(2, minOba + (x1 % 2 === 0 ? 0 : 1));
    const k2 = Math.max(2, minNi + (x2 % 2 === 0 ? 0 : 1));
    return [
      {
        t: `Хотя бы ${kto(k1)} ${T.oba}.`,
        v: minOba >= k1,
        pochemu:
          minOba >= k1
            ? `${a} + ${b} = ${a + b}, а всего ${N}: не меньше ${a + b - N} попали в оба множества.`
            : `${a} + ${b} = ${a + b}; если множества перекрываются меньше всего, общих ${minOba} — меньше ${k1}.`,
      },
      {
        t: T.netNiOdnogo,
        v: false,
        pochemu:
          minOba > 0
            ? `${a} + ${b} > ${N}: общие обязательно есть.`
            : 'Общие могут быть — из условия не следует, что их нет.',
      },
      {
        t: `Не более ${kto(maxOba)} ${T.oba}.`,
        v: true,
        pochemu: `В оба множества попадают не больше, чем в меньшее из них: ${maxOba}.`,
      },
      {
        t: `Не более ${kto(Math.max(2, maxOba - 1))} ${T.oba}.`,
        v: maxOba <= 2,
        pochemu: `Может оказаться, что всё меньшее множество (${maxOba}) входит в большее.`,
      },
      {
        t: `Найдётся ${kto(k2)}, которые ${T.ni}.`,
        v: minNi >= k2,
        pochemu:
          minNi >= k2
            ? `Даже без общих в двух множествах не больше ${a + b}, значит, не меньше ${N - a - b} не попали ни в одно.`
            : `Если общих нет, то вне обоих множеств остаётся только ${minNi}.`,
      },
      {
        t: T.esliAtoB,
        v: false,
        pochemu:
          a > b
            ? `${a} больше ${b}: все из первого множества во второе не поместятся.`
            : 'Из условия это не следует: часть первого множества может не входить во второе.',
      },
      { t: T.kazhdyyVOboih, v: false, pochemu: `В первом множестве ${a} из ${N}, а не все.` },
    ];
  },
  istina(p) {
    const { N, a, b, x } = mnozhestva(p);
    const [x1 = 2, x2 = 2] = x;
    /* Перебор возможного числа общих t. */
    const ts: number[] = [];
    for (let t = 0; t <= Math.min(a, b); t += 1) if (a + b - t <= N) ts.push(t);
    const vsegda = (f: (t: number) => boolean): boolean => ts.every(f);
    const minOba = Math.max(0, a + b - N);
    const minNi = N - Math.min(N, a + b);
    const k1 = Math.max(2, minOba + (x1 % 2 === 0 ? 0 : 1));
    const k2 = Math.max(2, minNi + (x2 % 2 === 0 ? 0 : 1));
    const maxOba = Math.min(a, b);
    return [
      vsegda((t) => t >= k1),
      vsegda((t) => t === 0),
      vsegda((t) => t <= maxOba),
      vsegda((t) => t <= Math.max(2, maxOba - 1)),
      vsegda((t) => N - (a + b - t) >= k2),
      vsegda((t) => t === a),
      vsegda((t) => t === N && a === N && b === N),
    ];
  },
});

/* ── C. Непересекающиеся группы ────────────────────────────────── */

interface TemaGrupp {
  vstuplenie: string;
  /** «десятиклассник», «десятиклассника», «учащихся 10-х классов этой школы». */
  kto: string;
  ktoRod: string;
  ktoMnRod: string;
  A: string;
  neA: string;
  B: string;
  neB: string;
  neBmn: string;
  nezavisimo: string;
}

const KLASSY = [
  ['9-х', 'девятиклассник', 'девятиклассника', 'девятиклассники', 'девятиклассников'],
  ['10-х', 'десятиклассник', 'десятиклассника', 'десятиклассники', 'десятиклассников'],
  [
    '11-х',
    'одиннадцатиклассник',
    'одиннадцатиклассника',
    'одиннадцатиклассники',
    'одиннадцатиклассников',
  ],
] as const;
const SEZONY = ['осенью', 'зимой', 'весной', 'летом'] as const;
const GORODA_EKSK = [
  'в Ярославль',
  'во Владимир',
  'в Суздаль',
  'в Кострому',
  'в Казань',
  'в Тверь',
  'в Псков',
  'в Нижний Новгород',
] as const;
const MESYACY = ['в октябре', 'в ноябре', 'в декабре', 'в феврале', 'в марте', 'в апреле'] as const;
const PESY = [
  '«Гроза»',
  '«Бесприданница»',
  '«Вишнёвый сад»',
  '«Три сестры»',
  '«Ревизор»',
  '«Горе от ума»',
] as const;
const ZAVTRAK = ['булочку с рисом', 'булочку с повидлом', 'ватрушку с творогом', 'сырник'] as const;
const OBED = ['пирожок', 'сочник', 'рогалик', 'кекс'] as const;

/** Сюжет «две группы без общих людей» из частей: класс, время, места. */
function temaGrupp(p: Params): TemaGrupp {
  const vid = num(p, 'vid');
  const [i, j, a, b] = [num(p, 'i'), num(p, 'j'), num(p, 'a'), num(p, 'b')];
  if (vid === 2) {
    const z = ZAVTRAK[a % ZAVTRAK.length] ?? ZAVTRAK[0];
    const o = OBED[b % OBED.length] ?? OBED[0];
    return {
      vstuplenie: `Некоторые учащиеся школы съели за завтраком ${z}. Некоторые учащиеся этой школы на обед получат ${o}, причём среди них не будет тех, кто съел за завтраком ${z}.`,
      kto: 'учащийся',
      ktoRod: 'учащегося',
      ktoMnRod: 'учащихся этой школы',
      A: `съел за завтраком ${z}`,
      neA: `не съел за завтраком ${z}`,
      B: `получит ${o} на обед`,
      neB: `не получит ${o} на обед`,
      neBmn: `не получат ${o} на обед`,
      nezavisimo: `кому достанется ${o}`,
    };
  }
  const [nomer, kto, ktoRod, ktoMn, ktoMnR] = KLASSY[num(p, 'k') % KLASSY.length] ?? KLASSY[0];
  if (vid === 1) {
    const [m1, m2] = [MESYACY[i] ?? MESYACY[0], MESYACY[j] ?? MESYACY[1]];
    const [s1, s2] = [PESY[a] ?? PESY[0], PESY[b] ?? PESY[1]];
    return {
      vstuplenie: `Некоторые учащиеся ${nomer} классов школы ходили ${m1} на спектакль ${s1}. ${zaglavnaya(m2)} некоторые ${ktoMn} этой школы пойдут на спектакль ${s2}, причём среди них не будет тех, кто ходил на ${s1}.`,
      kto,
      ktoRod,
      ktoMnRod: `учащихся ${nomer} классов этой школы`,
      A: `ходил на спектакль ${s1}`,
      neA: `не ходил на спектакль ${s1}`,
      B: `пойдёт на спектакль ${s2}`,
      neB: `не пойдёт на спектакль ${s2}`,
      neBmn: `не пойдут на спектакль ${s2}`,
      nezavisimo: `кто из ${ktoMnR} пойдёт на ${s2}`,
    };
  }
  const [t1, t2] = [SEZONY[i] ?? SEZONY[0], SEZONY[j] ?? SEZONY[1]];
  const [g1, g2] = [GORODA_EKSK[a] ?? GORODA_EKSK[0], GORODA_EKSK[b] ?? GORODA_EKSK[1]];
  return {
    vstuplenie: `Некоторые учащиеся ${nomer} классов школы ${t1} ездили на экскурсию ${g1}. ${zaglavnaya(t2)} некоторые ${ktoMn} этой школы поедут ${g2}, причём среди них не будет тех, кто ездил ${t1} ${g1}.`,
    kto,
    ktoRod,
    ktoMnRod: `учащихся ${nomer} классов этой школы`,
    A: `ездил на экскурсию ${g1}`,
    neA: `не ездил на экскурсию ${g1}`,
    B: `поедет ${g2}`,
    neB: `не поедет ${g2}`,
    neBmn: `не поедут ${g2}`,
    nezavisimo: `кто из ${ktoMnR} поедет ${g2}`,
  };
}

/* Признаки мира: бит 0 — A, бит 1 — B. */
const A_ = (t: number): boolean => (t & 1) === 1;
const B_ = (t: number): boolean => (t & 2) === 2;

const P07 = nabor({
  id: 'P07',
  gruppa: 'C',
  title: 'Группы без общих людей',
  zadach: 30,
  syuzhet(rng) {
    const [i, j] = rng.sample([0, 1, 2, 3], 2) as [number, number];
    const vid = rng.int(0, 2);
    const n = vid === 0 ? GORODA_EKSK.length : vid === 1 ? PESY.length : 4;
    const [a, b] = rng.sample([...Array(n).keys()], 2) as [number, number];
    return { vid, k: rng.int(0, 2), i, j, a, b };
  },
  uslovie: (p) => temaGrupp(p).vstuplenie,
  vyberite: (p) =>
    `Выберите утверждения, которые будут верны при указанных условиях независимо от того, ${temaGrupp(p).nezavisimo}. В ответе запишите номера выбранных утверждений без пробелов, запятых и других дополнительных символов.`,
  pul(p) {
    const T = temaGrupp(p);
    return [
      {
        t: `Нет ни одного ${T.ktoRod}, который ${T.A} и ${T.B}.`,
        v: true,
        pochemu: 'Это прямо сказано в условии: среди вторых нет первых.',
      },
      {
        t: `Среди ${T.ktoMnRod}, которые ${T.neBmn}, есть хотя бы один, который ${T.A}.`,
        v: true,
        pochemu: 'Первые есть, и ни один из них не попадёт во вторую группу.',
      },
      {
        t: `Каждый ${T.kto}, который ${T.neA}, ${T.B}.`,
        v: false,
        pochemu: 'Во вторую группу попадут лишь некоторые, а не все остальные.',
      },
      {
        t: `Найдётся ${T.kto}, который ${T.neA} и ${T.neB}.`,
        v: false,
        pochemu: 'Может оказаться, что все остальные попадут во вторую группу.',
      },
      {
        t: `Если ${T.kto} ${T.B}, то он ${T.neA}.`,
        v: true,
        pochemu: 'Во второй группе нет тех, кто был в первой.',
      },
      {
        t: `Если ${T.kto} ${T.neA}, то он ${T.B}.`,
        v: false,
        pochemu: 'Не все остальные обязательно попадут во вторую группу.',
      },
      {
        t: `Найдётся ${T.kto}, который ${T.A} и ${T.B}.`,
        v: false,
        pochemu: 'Таких нет по условию.',
      },
    ];
  },
  istina() {
    const miry = vseMiry(2, (est) => {
      const e = (f: (t: number) => boolean) => estTakoy(est, 2, f);
      return e(A_) && e(B_) && !e((t) => A_(t) && B_(t));
    });
    const vsegda = (f: (est: (t: number) => boolean) => boolean): boolean => miry.every(f);
    return [
      vsegda((est) => !estTakoy(est, 2, (t) => A_(t) && B_(t))),
      vsegda((est) => estTakoy(est, 2, (t) => !B_(t) && A_(t))),
      vsegda((est) => vse(est, 2, (t) => A_(t) || B_(t))),
      vsegda((est) => estTakoy(est, 2, (t) => !A_(t) && !B_(t))),
      vsegda((est) => vse(est, 2, (t) => !B_(t) || !A_(t))),
      vsegda((est) => vse(est, 2, (t) => A_(t) || B_(t))),
      vsegda((est) => estTakoy(est, 2, (t) => A_(t) && B_(t))),
    ];
  },
});

/* ── C. Кванторы «все» и «некоторые» ───────────────────────────── */

interface Kvantory {
  uslovie(p: Params): string;
  priznakov: number;
  dopustim(est: (t: number) => boolean): boolean;
  pul(p: Params): (Utv & { f: (est: (t: number) => boolean) => boolean })[];
}

const GODY = [2013, 2014, 2015, 2016, 2017, 2018] as const;
const GORODA = ['Твери', 'Минска', 'Казани', 'Самары', 'Пскова', 'Омска'] as const;
const DACHA = [
  ['на даче', 'на море'],
  ['в деревне', 'в лагере'],
  ['за городом', 'на море'],
] as const;
const RASTENIYA = [
  ['виноград', 'груши'],
  ['клубнику', 'малину'],
  ['яблони', 'вишни'],
] as const;

const KVANTORY: readonly Kvantory[] = [
  {
    /* Покрытие: кто не был во втором месте, был в первом. */
    priznakov: 2,
    uslovie(p) {
      const [d, m] = DACHA[num(p, 'v')] ?? DACHA[0];
      return `Некоторые сотрудники фирмы летом ${GODY[num(p, 'g')]} года отдыхали ${d}, а некоторые — ${m}. Все сотрудники, которые не отдыхали ${m}, отдыхали ${d}.`;
    },
    dopustim: (est) =>
      estTakoy(est, 2, A_) && estTakoy(est, 2, B_) && !estTakoy(est, 2, (t) => !A_(t) && !B_(t)),
    pul(p) {
      const [d, m] = DACHA[num(p, 'v')] ?? DACHA[0];
      return [
        {
          t: `Каждый сотрудник этой фирмы отдыхал летом или ${d}, или ${m}, или и там, и там.`,
          v: true,
          pochemu: `Кто не отдыхал ${m}, тот отдыхал ${d} — значит, никто не остался без отдыха в этих местах.`,
          f: (est) => vse(est, 2, (t) => A_(t) || B_(t)),
        },
        {
          t: `Сотрудник этой фирмы, который не отдыхал ${m}, не отдыхал и ${d}.`,
          v: false,
          pochemu: `Наоборот: кто не отдыхал ${m}, тот отдыхал ${d}.`,
          f: (est) => vse(est, 2, (t) => B_(t) || !A_(t)),
        },
        {
          t: `Если сотрудник этой фирмы не отдыхал ${m}, то он отдыхал ${d}.`,
          v: true,
          pochemu: 'Это пересказ условия.',
          f: (est) => vse(est, 2, (t) => B_(t) || A_(t)),
        },
        {
          t: `Если сотрудник этой фирмы не отдыхал ${d}, то он отдыхал ${m}.`,
          v: true,
          pochemu: `Иначе он не отдыхал бы ни ${m}, ни ${d}, а таких нет.`,
          f: (est) => vse(est, 2, (t) => A_(t) || B_(t)),
        },
        {
          t: `Если сотрудник этой фирмы отдыхал ${d}, то он не отдыхал ${m}.`,
          v: false,
          pochemu: 'Кто-то мог побывать и там, и там.',
          f: (est) => vse(est, 2, (t) => !A_(t) || !B_(t)),
        },
        {
          t: `Каждый сотрудник этой фирмы отдыхал ${m}.`,
          v: false,
          pochemu: `${zaglavnaya(m)} отдыхали только некоторые.`,
          f: (est) => vse(est, 2, B_),
        },
      ];
    },
  },
  {
    /* Пересечение: есть и те, и другие, и оба, и ни одного. */
    priznakov: 2,
    uslovie(p) {
      const [x, y] = RASTENIYA[num(p, 'v')] ?? RASTENIYA[0];
      return `Среди дачников посёлка есть те, кто выращивает ${x}, и есть те, кто выращивает ${y}. А также есть те, кто не выращивает ни ${x}, ни ${y}. Некоторые дачники этого посёлка, выращивающие ${x}, выращивают и ${y}.`;
    },
    dopustim: (est) =>
      estTakoy(est, 2, (t) => A_(t) && B_(t)) && estTakoy(est, 2, (t) => !A_(t) && !B_(t)),
    pul(p) {
      const [x, y] = RASTENIYA[num(p, 'v')] ?? RASTENIYA[0];
      return [
        {
          t: `Если дачник из этого посёлка не выращивает ${x}, то он выращивает ${y}.`,
          v: false,
          pochemu: `Есть дачники, которые не выращивают ни ${x}, ни ${y}.`,
          f: (est) => vse(est, 2, (t) => A_(t) || B_(t)),
        },
        {
          t: `Есть хотя бы один дачник в этом посёлке, который выращивает и ${y}, и ${x}.`,
          v: true,
          pochemu: 'Это сказано в условии: некоторые выращивают и то, и другое.',
          f: (est) => estTakoy(est, 2, (t) => A_(t) && B_(t)),
        },
        {
          t: `Если дачник в этом посёлке выращивает ${x}, то он не выращивает ${y}.`,
          v: false,
          pochemu: 'Некоторые выращивают и то, и другое.',
          f: (est) => vse(est, 2, (t) => !A_(t) || !B_(t)),
        },
        {
          t: `В этом посёлке есть дачник, который не выращивает ни ${x}, ни ${y}.`,
          v: true,
          pochemu: 'Такие дачники названы в условии.',
          f: (est) => estTakoy(est, 2, (t) => !A_(t) && !B_(t)),
        },
        {
          t: `Все дачники этого посёлка, выращивающие ${x}, выращивают и ${y}.`,
          v: false,
          pochemu: 'В условии сказано только про некоторых.',
          f: (est) => vse(est, 2, (t) => !A_(t) || B_(t)),
        },
        {
          t: `Каждый дачник этого посёлка выращивает ${x} или ${y}.`,
          v: false,
          pochemu: 'Есть дачники, которые не выращивают ни то, ни другое.',
          f: (est) => vse(est, 2, (t) => A_(t) || B_(t)),
        },
      ];
    },
  },
  {
    /* Три множества: соцсеть 1 ∩ школьники, школьники ∩ соцсеть 2. Биты: 0 — ВК, 1 — школьник, 2 — ОК. */
    priznakov: 3,
    uslovie(p) {
      const g = GORODA[num(p, 'g')] ?? GORODA[0];
      return `Среди тех, кто зарегистрирован во «ВКонтакте», есть школьники из ${g}. Среди школьников из ${g} есть те, кто зарегистрирован в «Одноклассниках».`;
    },
    dopustim: (est) =>
      estTakoy(est, 3, (t) => (t & 3) === 3) && estTakoy(est, 3, (t) => (t & 6) === 6),
    pul(p) {
      const g = GORODA[num(p, 'g')] ?? GORODA[0];
      const VK = (t: number) => (t & 1) === 1;
      const SH = (t: number) => (t & 2) === 2;
      const OK = (t: number) => (t & 4) === 4;
      return [
        {
          t: `Все школьники из ${g} не зарегистрированы ни во «ВКонтакте», ни в «Одноклассниках».`,
          v: false,
          pochemu: 'Наоборот: среди них есть зарегистрированные в обеих сетях.',
          f: (est) => vse(est, 3, (t) => !SH(t) || (!VK(t) && !OK(t))),
        },
        {
          t: `Среди школьников из ${g} нет тех, кто зарегистрирован во «ВКонтакте».`,
          v: false,
          pochemu: 'Во «ВКонтакте» есть школьники из этого города.',
          f: (est) => !estTakoy(est, 3, (t) => SH(t) && VK(t)),
        },
        {
          t: `Среди школьников из ${g} есть те, кто зарегистрирован во «ВКонтакте».`,
          v: true,
          pochemu: 'Это пересказ первого условия.',
          f: (est) => estTakoy(est, 3, (t) => SH(t) && VK(t)),
        },
        {
          t: `Хотя бы один из пользователей «Одноклассников» является школьником из ${g}.`,
          v: true,
          pochemu: 'Это пересказ второго условия.',
          f: (est) => estTakoy(est, 3, (t) => OK(t) && SH(t)),
        },
        {
          t: `Все школьники из ${g} зарегистрированы в «Одноклассниках».`,
          v: false,
          pochemu: 'Сказано только, что некоторые.',
          f: (est) => vse(est, 3, (t) => !SH(t) || OK(t)),
        },
        {
          t: `Есть школьник из ${g}, зарегистрированный и во «ВКонтакте», и в «Одноклассниках».`,
          v: false,
          pochemu:
            'Это могут быть разные школьники: одни во «ВКонтакте», другие в «Одноклассниках».',
          f: (est) => estTakoy(est, 3, (t) => SH(t) && VK(t) && OK(t)),
        },
      ];
    },
  },
];

const P08 = nabor({
  id: 'P08',
  gruppa: 'C',
  title: 'Все и некоторые',
  zadach: 30,
  syuzhet: (rng) => ({ s: rng.int(0, KVANTORY.length - 1), v: rng.int(0, 2), g: rng.int(0, 5) }),
  uslovie: (p) => (KVANTORY[num(p, 's')] as Kvantory).uslovie(p),
  pul: (p) => (KVANTORY[num(p, 's')] as Kvantory).pul(p),
  istina(p) {
    const K = KVANTORY[num(p, 's')] as Kvantory;
    const miry = vseMiry(K.priznakov, K.dopustim);
    return K.pul(p).map((u) => miry.every(u.f));
  },
});

/* ── D. Правило «если — то» ────────────────────────────────────── */

/** Утверждение-импликация: если (A), то (B); литералы — P, Q, ¬P, ¬Q. */
type Lit = 'P' | 'Q' | '-P' | '-Q';
interface Pravilo {
  uslovie(p: Params): string;
  pul(p: Params): (Utv & { esli: Lit; to: Lit })[];
}

const SOBAKI = [
  ['пёс Шарик', 'Шарик'],
  ['собака Жучка', 'Жучка'],
  ['пёс Тузик', 'Тузик'],
  ['пёс Бобик', 'Бобик'],
  ['собака Найда', 'Найда'],
  ['пёс Полкан', 'Полкан'],
  ['собака Белка', 'Белка'],
  ['пёс Дружок', 'Дружок'],
] as const;
const UCHITELYA = [
  [
    'учитель математики Иван Петрович',
    'Иван Петрович',
    'Ивана Петровича',
    'математики',
    'математике',
  ],
  ['учитель физики Николай Иванович', 'Николай Иванович', 'Николая Ивановича', 'физики', 'физике'],
  ['учитель истории Сергей Павлович', 'Сергей Павлович', 'Сергея Павловича', 'истории', 'истории'],
  ['учитель химии Олег Андреевич', 'Олег Андреевич', 'Олега Андреевича', 'химии', 'химии'],
  [
    'учитель биологии Павел Сергеевич',
    'Павел Сергеевич',
    'Павла Сергеевича',
    'биологии',
    'биологии',
  ],
  ['учитель географии Андрей Ильич', 'Андрей Ильич', 'Андрея Ильича', 'географии', 'географии'],
] as const;
const VIDY_SPORTA = [
  'плавании',
  'беге',
  'прыжках в длину',
  'метании копья',
  'прыжках в высоту',
  'тяжёлой атлетике',
] as const;
const VNUCHKI = [
  ['Надя', 'Нади'],
  ['Оля', 'Оли'],
  ['Катя', 'Кати'],
  ['Аня', 'Ани'],
  ['Маша', 'Маши'],
  ['Даша', 'Даши'],
  ['Света', 'Светы'],
  ['Лиза', 'Лизы'],
] as const;

const PRAVILA: readonly Pravilo[] = [
  {
    uslovie(p) {
      const [s] = SOBAKI[num(p, 'v') % SOBAKI.length] ?? SOBAKI[0];
      return `Когда какая-нибудь кошка идёт по забору, ${s}, живущ${s.startsWith('собака') ? 'ая' : 'ий'} в будке возле дома, обязательно лает.`;
    },
    pul(p) {
      const [, s] = SOBAKI[num(p, 'v') % SOBAKI.length] ?? SOBAKI[0];
      return [
        {
          t: `Если ${s} не лает, значит, по забору идёт кошка.`,
          v: false,
          pochemu: 'Наоборот: если бы по забору шла кошка, собака бы лаяла.',
          esli: '-Q',
          to: 'P',
        },
        {
          t: `Если ${s} молчит, значит, кошка по забору не идёт.`,
          v: true,
          pochemu: 'Если бы кошка шла, собака бы лаяла.',
          esli: '-Q',
          to: '-P',
        },
        {
          t: `Если по забору идёт чёрная кошка, ${s} не лает.`,
          v: false,
          pochemu: 'Правило касается любой кошки, и чёрной тоже.',
          esli: 'P',
          to: '-Q',
        },
        {
          t: `Если по забору пойдёт белая кошка, ${s} будет лаять.`,
          v: true,
          pochemu: 'Белая кошка — тоже кошка: собака лает.',
          esli: 'P',
          to: 'Q',
        },
        {
          t: `Если ${s} лает, значит, по забору идёт кошка.`,
          v: false,
          pochemu: 'Собака может лаять и по другой причине.',
          esli: 'Q',
          to: 'P',
        },
        {
          t: `Если кошка по забору не идёт, ${s} молчит.`,
          v: false,
          pochemu: 'Про то, что бывает без кошки, условие ничего не говорит.',
          esli: '-P',
          to: '-Q',
        },
      ];
    },
  },
  {
    uslovie(p) {
      const [u] = UCHITELYA[num(p, 'v') % UCHITELYA.length] ?? UCHITELYA[0];
      return `Когда ${u} ведёт урок, он обязательно отключает свой телефон.`;
    },
    pul(p) {
      const [, im, rod, pr, prDat] = UCHITELYA[num(p, 'v') % UCHITELYA.length] ?? UCHITELYA[0];
      return [
        {
          t: `Если телефон ${rod} включён, значит, он не ведёт урок.`,
          v: true,
          pochemu: 'Во время урока телефон был бы выключен.',
          esli: '-Q',
          to: '-P',
        },
        {
          t: `Если телефон ${rod} включён, значит, он ведёт урок.`,
          v: false,
          pochemu: 'На уроке телефон как раз выключен.',
          esli: '-Q',
          to: 'P',
        },
        {
          t: `Если ${im} проводит на уроке контрольную работу по ${prDat}, значит, его телефон выключен.`,
          v: true,
          pochemu: 'Контрольная — тоже урок.',
          esli: 'P',
          to: 'Q',
        },
        {
          t: `Если ${im} ведёт урок ${pr}, значит, его телефон включён.`,
          v: false,
          pochemu: 'Во время урока телефон выключен.',
          esli: 'P',
          to: '-Q',
        },
        {
          t: `Если телефон ${rod} выключен, значит, он ведёт урок.`,
          v: false,
          pochemu: 'Телефон можно выключить и в другое время.',
          esli: 'Q',
          to: 'P',
        },
        {
          t: `Если ${im} не ведёт урок, значит, его телефон включён.`,
          v: false,
          pochemu: 'Про время вне урока условие ничего не говорит.',
          esli: '-P',
          to: '-Q',
        },
      ];
    },
  },
  {
    uslovie(p) {
      const s = VIDY_SPORTA[num(p, 'v') % VIDY_SPORTA.length] ?? VIDY_SPORTA[0];
      return `Если спортсмен, участвующий в Олимпийских играх, установил мировой рекорд в ${s}, то его результат является и олимпийским рекордом.`;
    },
    pul() {
      return [
        {
          t: 'Если результат спортсмена на Олимпийских играх не является олимпийским рекордом, то он не является и мировым рекордом.',
          v: true,
          pochemu: 'Мировой рекорд на Играх был бы и олимпийским.',
          esli: '-Q',
          to: '-P',
        },
        {
          t: 'Если результат спортсмена на Олимпийских играх стал олимпийским рекордом, то он является и мировым рекордом.',
          v: false,
          pochemu: 'Олимпийский рекорд может быть хуже мирового.',
          esli: 'Q',
          to: 'P',
        },
        {
          t: 'Если спортсмен на Олимпийских играх установил мировой рекорд, то его результат — олимпийский рекорд.',
          v: true,
          pochemu: 'Это пересказ условия.',
          esli: 'P',
          to: 'Q',
        },
        {
          t: 'Если результат спортсмена на Олимпийских играх не является мировым рекордом, то он не может быть олимпийским рекордом.',
          v: false,
          pochemu: 'Олимпийский рекорд не обязан быть мировым.',
          esli: '-P',
          to: '-Q',
        },
        {
          t: 'Если спортсмен на Олимпийских играх установил мировой рекорд, то его результат не является олимпийским рекордом.',
          v: false,
          pochemu: 'Наоборот, является.',
          esli: 'P',
          to: '-Q',
        },
      ];
    },
  },
  {
    uslovie(p) {
      const [im] = VNUCHKI[num(p, 'v') % VNUCHKI.length] ?? VNUCHKI[0];
      return `Каждый раз, когда ${im} приезжает в гости к бабушке, бабушка заплетает ей косички.`;
    },
    pul(p) {
      const [im, rod] = VNUCHKI[num(p, 'v') % VNUCHKI.length] ?? VNUCHKI[0];
      return [
        {
          t: `Если у ${rod} нет косичек, значит, она сейчас не в гостях у бабушки.`,
          v: true,
          pochemu: 'В гостях у бабушки косички были бы заплетены.',
          esli: '-Q',
          to: '-P',
        },
        {
          t: `Если у ${rod} заплетены косички, значит, она в гостях у бабушки.`,
          v: false,
          pochemu: 'Косички можно заплести и в другое время.',
          esli: 'Q',
          to: 'P',
        },
        {
          t: `Когда ${im} гостит у бабушки, у неё заплетены косички.`,
          v: true,
          pochemu: 'Это пересказ условия.',
          esli: 'P',
          to: 'Q',
        },
        {
          t: `Если ${im} не у бабушки, то косичек у неё нет.`,
          v: false,
          pochemu: 'Про другие дни условие ничего не говорит.',
          esli: '-P',
          to: '-Q',
        },
        {
          t: `Когда ${im} приезжает к бабушке, косички ей не заплетают.`,
          v: false,
          pochemu: 'Наоборот: заплетают каждый раз.',
          esli: 'P',
          to: '-Q',
        },
      ];
    },
  },
];

const P09 = nabor({
  id: 'P09',
  gruppa: 'D',
  title: 'Правило «если — то»',
  zadach: 30,
  syuzhet: (rng) => ({ s: rng.int(0, PRAVILA.length - 1), v: rng.int(0, 7) }),
  uslovie: (p) => (PRAVILA[num(p, 's')] as Pravilo).uslovie(p),
  pul: (p) => (PRAVILA[num(p, 's')] as Pravilo).pul(p),
  istina(p) {
    /* Миры: какие ситуации (P, Q) бывают; запрещена только «P и не Q». */
    const zn = (l: Lit, t: number): boolean =>
      l === 'P' ? A_(t) : l === 'Q' ? B_(t) : l === '-P' ? !A_(t) : !B_(t);
    const miry = vseMiry(2, (est) => !estTakoy(est, 2, (t) => A_(t) && !B_(t)));
    return (PRAVILA[num(p, 's')] as Pravilo)
      .pul(p)
      .map((u) => miry.every((est) => vse(est, 2, (t) => !zn(u.esli, t) || zn(u.to, t))));
  },
});

/* ── D. Правило с числовым порогом ─────────────────────────────── */

interface Porog {
  uslovie(t: number): string;
  est: string;
  net: string;
  /** «в нём есть лифт» / «в нём лифта нет». */
  vNyomEst: string;
  vNyomNet: string;
}
const POROGI: readonly Porog[] = [
  {
    uslovie: (t) => `В жилых домах, в которых больше ${t} ${etazhRod(t)}, установлен лифт.`,
    est: 'есть лифт',
    net: 'нет лифта',
    vNyomEst: 'в нём есть лифт',
    vNyomNet: 'в нём лифта нет',
  },
  {
    uslovie: (t) =>
      `В жилых домах, в которых больше ${t} ${etazhRod(t)}, установлены электрические плиты вместо газовых.`,
    est: 'установлены электрические плиты',
    net: 'установлены газовые плиты',
    vNyomEst: 'в нём установлены электрические плиты',
    vNyomNet: 'в нём установлены газовые плиты',
  },
  {
    uslovie: (t) =>
      `В жилых домах, в которых больше ${t} ${etazhRod(t)}, на крыше установлен громоотвод.`,
    est: 'есть громоотвод',
    net: 'нет громоотвода',
    vNyomEst: 'на нём есть громоотвод',
    vNyomNet: 'на нём нет громоотвода',
  },
];
/** «больше 21 этажа», «больше 7 этажей». */
function etazhRod(n: number): string {
  return n % 10 === 1 && n % 100 !== 11 ? 'этажа' : 'этажей';
}
const etazhey = (n: number): string => `${n} ${slovo(n, ['этаж', 'этажа', 'этажей'])}`;

const P10 = nabor({
  id: 'P10',
  gruppa: 'D',
  title: 'Правило с числовым порогом',
  zadach: 30,
  syuzhet: (rng) => ({ s: rng.int(0, POROGI.length - 1), t: rng.int(4, 16), e: rng.int(1, 4) }),
  uslovie: (p) => (POROGI[num(p, 's')] as Porog).uslovie(num(p, 't')),
  pul(p) {
    const P = POROGI[num(p, 's')] as Porog;
    const [t, e] = [num(p, 't'), num(p, 'e')];
    return [
      {
        t: `Если в доме ${P.net}, то в этом доме меньше ${t + 1} ${etazhRod(t + 1)}.`,
        v: true,
        pochemu: `При ${t + 1} этажах и больше было бы: ${P.est}. Значит, этажей не больше ${t}.`,
      },
      {
        t: `Если в доме больше ${t + e} ${etazhRod(t + e)}, то ${P.vNyomNet}.`,
        v: false,
        pochemu: `Больше ${t + e} — тем более больше ${t}: ${P.vNyomEst}.`,
      },
      {
        t: `Если в доме больше ${t + e + 1} ${etazhRod(t + e + 1)}, то ${P.vNyomEst}.`,
        v: true,
        pochemu: `${t + e + 1} больше ${t} — правило действует.`,
      },
      {
        t: `Если в доме ${P.net}, то в этом доме больше ${t} ${etazhRod(t)}.`,
        v: false,
        pochemu: `Наоборот: тогда этажей не больше ${t}.`,
      },
      {
        t: `Если в доме ${P.est}, то в этом доме больше ${t} ${etazhRod(t)}.`,
        v: false,
        pochemu: 'Условие не запрещает этого и в невысоких домах.',
      },
      {
        t: `Если в доме ${etazhey(Math.max(2, t - e))}, то ${P.vNyomNet}.`,
        v: false,
        pochemu: `Про дома до ${t} этажей правило ничего не говорит.`,
      },
      {
        t: `Если в доме ${etazhey(t + e)}, то ${P.vNyomEst}.`,
        v: true,
        pochemu: `${t + e} больше ${t}.`,
      },
    ];
  },
  istina(p) {
    const [t, e] = [num(p, 't'), num(p, 'e')];
    /* Миры: дом с n этажами и признаком q; запрещено n > t без признака. */
    const doma: [number, boolean][] = [];
    for (let n = 1; n <= 60; n += 1)
      for (const q of [false, true]) if (n <= t || q) doma.push([n, q]);
    const vsegda = (f: (n: number, q: boolean) => boolean): boolean =>
      doma.every(([n, q]) => f(n, q));
    return [
      vsegda((n, q) => q || n < t + 1),
      vsegda((n, q) => !(n > t + e) || !q),
      vsegda((n, q) => !(n > t + e + 1) || q),
      vsegda((n, q) => q || n > t),
      vsegda((n, q) => !q || n > t),
      vsegda((n, q) => n !== Math.max(2, t - e) || !q),
      vsegda((n, q) => n !== t + e || q),
    ];
  },
});

/* ── D. Две причины и одно следствие ──────────────────────────────
   P11: «не делает X, если A или B» — A ⇒ ¬X, B ⇒ ¬X.
   P12: «Y нужно и для A, и для B» — A ⇒ Y, B ⇒ Y.
   Ситуация — три признака (биты: 1 — главное, 2 — A, 4 — B); правило
   запрещает часть ситуаций, остальные возможны. Утверждение верно,
   если выполняется в каждой возможной ситуации. */

interface UtvF extends Utv {
  /** Выполняется ли утверждение в ситуации t. */
  f(t: number): boolean;
}
interface Syuzhet3 {
  uslovie: string;
  pul: UtvF[];
}

const X3 = (t: number): boolean => (t & 1) === 1;
const A3 = (t: number): boolean => (t & 2) === 2;
const B3 = (t: number): boolean => (t & 4) === 4;
const vsegda3 = (dopustima: (t: number) => boolean, f: (t: number) => boolean): boolean => {
  for (let t = 0; t < 8; t += 1) if (dopustima(t) && !f(t)) return false;
  return true;
};

/* «Не делает X, если A или B»: X — главное действие. */
const NE_ESLI: readonly Syuzhet3[] = [
  {
    uslovie:
      'Кирилл часто гуляет с собакой в парке. Он не ходит в парк, когда идёт ливень, а также по вторникам, когда у него тренировка по плаванию.',
    pul: [
      {
        t: 'Если сегодня Кирилл гулял с собакой в парке, значит, сегодня не было ливня.',
        v: true,
        pochemu: 'В ливень Кирилл в парк не ходит.',
        f: (t) => !X3(t) || !A3(t),
      },
      {
        t: 'Каждый раз, когда нет ливня, Кирилл гуляет с собакой в парке.',
        v: false,
        pochemu: 'Условие не обещает прогулку в каждый сухой день: это может быть вторник.',
        f: (t) => A3(t) || X3(t),
      },
      {
        t: 'Каждый раз, когда Кирилл не гуляет в парке, у него тренировка по плаванию.',
        v: false,
        pochemu: 'Он может не пойти и из-за ливня.',
        f: (t) => X3(t) || B3(t),
      },
      {
        t: 'Каждый раз, когда идёт ливень, Кирилл не гуляет с собакой в парке.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !A3(t) || !X3(t),
      },
      {
        t: 'Если Кирилл гулял с собакой в парке, значит, сегодня не вторник.',
        v: true,
        pochemu: 'По вторникам Кирилл в парк не ходит.',
        f: (t) => !X3(t) || !B3(t),
      },
      {
        t: 'По вторникам Кирилл гуляет с собакой в парке.',
        v: false,
        pochemu: 'Наоборот: по вторникам у него тренировка.',
        f: (t) => !B3(t) || X3(t),
      },
      {
        t: 'Если нет ливня и сегодня не вторник, Кирилл обязательно гуляет с собакой в парке.',
        v: false,
        pochemu: 'Условие говорит только, когда он не ходит, а не когда ходит обязательно.',
        f: (t) => A3(t) || B3(t) || X3(t),
      },
    ],
  },
  {
    uslovie:
      'Бабушка Вера часто печёт по утрам блины. Она не печёт блины, когда дома нет молока, а также в те дни, когда с утра уезжает на рынок.',
    pul: [
      {
        t: 'Если сегодня бабушка Вера пекла блины, значит, молоко дома было.',
        v: true,
        pochemu: 'Без молока бабушка блины не печёт.',
        f: (t) => !X3(t) || !A3(t),
      },
      {
        t: 'Каждый раз, когда дома есть молоко, бабушка Вера печёт блины.',
        v: false,
        pochemu: 'Она может уехать на рынок.',
        f: (t) => A3(t) || X3(t),
      },
      {
        t: 'Если бабушка Вера сегодня не пекла блины, значит, она уезжала на рынок.',
        v: false,
        pochemu: 'Причиной могло быть то, что не было молока.',
        f: (t) => X3(t) || B3(t),
      },
      {
        t: 'Если бабушка Вера с утра уехала на рынок, то блины она в этот день утром не пекла.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !B3(t) || !X3(t),
      },
      {
        t: 'Если бабушка Вера пекла блины, значит, утром она не уезжала на рынок.',
        v: true,
        pochemu: 'В дни поездки на рынок она блины не печёт.',
        f: (t) => !X3(t) || !B3(t),
      },
      {
        t: 'Когда дома нет молока, бабушка Вера всё равно печёт блины.',
        v: false,
        pochemu: 'Наоборот: без молока не печёт.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если молоко есть и бабушка не едет на рынок, она обязательно печёт блины.',
        v: false,
        pochemu: 'Условие говорит только, когда она не печёт.',
        f: (t) => A3(t) || B3(t) || X3(t),
      },
    ],
  },
  {
    uslovie:
      'Соня часто занимается в читальном зале городской библиотеки. Она не ходит в библиотеку в санитарный день, когда библиотека закрыта, а также в дни, когда у неё репетиция хора.',
    pul: [
      {
        t: 'Если Соня сегодня занималась в читальном зале, значит, сегодня не санитарный день.',
        v: true,
        pochemu: 'В санитарный день библиотека закрыта.',
        f: (t) => !X3(t) || !A3(t),
      },
      {
        t: 'Каждый раз, когда библиотека открыта, Соня занимается в читальном зале.',
        v: false,
        pochemu: 'В этот день может быть репетиция хора.',
        f: (t) => A3(t) || X3(t),
      },
      {
        t: 'Каждый раз, когда Соня не пришла в библиотеку, у неё репетиция хора.',
        v: false,
        pochemu: 'Это мог быть санитарный день.',
        f: (t) => X3(t) || B3(t),
      },
      {
        t: 'В день репетиции хора Соня не ходит в библиотеку.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !B3(t) || !X3(t),
      },
      {
        t: 'Если Соня была в читальном зале, значит, в этот день у неё не было репетиции хора.',
        v: true,
        pochemu: 'В дни репетиций она в библиотеку не ходит.',
        f: (t) => !X3(t) || !B3(t),
      },
      {
        t: 'В санитарный день Соня занимается в читальном зале.',
        v: false,
        pochemu: 'В санитарный день библиотека закрыта.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если библиотека открыта и репетиции нет, Соня обязательно приходит в читальный зал.',
        v: false,
        pochemu: 'Условие говорит только, когда она не ходит.',
        f: (t) => A3(t) || B3(t) || X3(t),
      },
    ],
  },
  {
    uslovie:
      'Фермер Пётр часто поливает огород из шланга. Он не поливает огород, когда идёт дождь, а также в те дни, когда в деревне отключают воду.',
    pul: [
      {
        t: 'Если сегодня Пётр поливал огород из шланга, значит, воду в деревне не отключали.',
        v: true,
        pochemu: 'Без воды полить из шланга нельзя — Пётр в такие дни не поливает.',
        f: (t) => !X3(t) || !B3(t),
      },
      {
        t: 'Каждый раз, когда нет дождя, Пётр поливает огород.',
        v: false,
        pochemu: 'В сухой день могут отключить воду.',
        f: (t) => A3(t) || X3(t),
      },
      {
        t: 'Если Пётр сегодня не поливал огород, значит, шёл дождь.',
        v: false,
        pochemu: 'Могли отключить воду.',
        f: (t) => X3(t) || A3(t),
      },
      {
        t: 'Каждый раз, когда идёт дождь, Пётр не поливает огород.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !A3(t) || !X3(t),
      },
      {
        t: 'Если Пётр поливал огород, значит, в этот день не было дождя.',
        v: true,
        pochemu: 'В дождь он не поливает.',
        f: (t) => !X3(t) || !A3(t),
      },
      {
        t: 'Когда в деревне отключают воду, Пётр поливает огород из шланга.',
        v: false,
        pochemu: 'Наоборот: в такие дни он не поливает.',
        f: (t) => !B3(t) || X3(t),
      },
      {
        t: 'Если дождя нет и вода есть, Пётр обязательно поливает огород.',
        v: false,
        pochemu: 'Условие говорит только, когда он не поливает.',
        f: (t) => A3(t) || B3(t) || X3(t),
      },
    ],
  },
  {
    uslovie:
      'Тимур часто ездит на дачу на электричке. Он не ездит на электричке, когда электрички отменяют из-за ремонта путей, а также в те дни, когда отец везёт всю семью на дачу на машине.',
    pul: [
      {
        t: 'Если Тимур сегодня ехал на дачу на электричке, значит, электрички в этот день не отменяли.',
        v: true,
        pochemu: 'При отмене электричек он на них не ездит.',
        f: (t) => !X3(t) || !A3(t),
      },
      {
        t: 'Каждый раз, когда электрички ходят, Тимур едет на дачу на электричке.',
        v: false,
        pochemu: 'Его может отвезти отец на машине.',
        f: (t) => A3(t) || X3(t),
      },
      {
        t: 'Если Тимур добрался до дачи не на электричке, значит, его вёз отец.',
        v: false,
        pochemu: 'Электрички могли отменить.',
        f: (t) => X3(t) || B3(t),
      },
      {
        t: 'Когда отец везёт семью на машине, Тимур не едет на электричке.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !B3(t) || !X3(t),
      },
      {
        t: 'Если Тимур ехал на электричке, значит, в этот день отец не вёз семью на машине.',
        v: true,
        pochemu: 'В такие дни Тимур на электричке не ездит.',
        f: (t) => !X3(t) || !B3(t),
      },
      {
        t: 'Когда электрички отменяют, Тимур всё равно едет на электричке.',
        v: false,
        pochemu: 'Наоборот: в такие дни он на них не ездит.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если электрички ходят и отец не едет на машине, Тимур обязательно едет на электричке.',
        v: false,
        pochemu: 'Условие говорит только, когда он не ездит.',
        f: (t) => A3(t) || B3(t) || X3(t),
      },
    ],
  },
];

/* «Y нужно и для A, и для B»: X — есть Y. */
const NUZHNO_DLYA: readonly Syuzhet3[] = [
  {
    uslovie:
      'Фотограф Лиза снимает свадьбы только своим профессиональным фотоаппаратом. Также Лиза всегда берёт этот фотоаппарат в путешествия.',
    pul: [
      {
        t: 'Каждый раз, когда у Лизы с собой фотоаппарат, она снимает свадьбу.',
        v: false,
        pochemu: 'Фотоаппарат может быть с ней и в путешествии.',
        f: (t) => !X3(t) || A3(t),
      },
      {
        t: 'Когда Лиза не в путешествии, фотоаппарата у неё с собой нет.',
        v: false,
        pochemu: 'Она может снимать свадьбу.',
        f: (t) => B3(t) || !X3(t),
      },
      {
        t: 'Если у Лизы нет с собой фотоаппарата, значит, она не в путешествии.',
        v: true,
        pochemu: 'В путешествие она всегда берёт фотоаппарат.',
        f: (t) => X3(t) || !B3(t),
      },
      {
        t: 'Если Лиза снимает свадьбу, то её фотоаппарат с ней.',
        v: true,
        pochemu: 'Свадьбы она снимает только им.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если у Лизы нет с собой фотоаппарата, она сейчас не снимает свадьбу.',
        v: true,
        pochemu: 'Без своего фотоаппарата свадьбы она не снимает.',
        f: (t) => X3(t) || !A3(t),
      },
      {
        t: 'Если фотоаппарат у Лизы с собой, значит, она либо снимает свадьбу, либо путешествует.',
        v: false,
        pochemu: 'Условие не запрещает брать его и в другие дни.',
        f: (t) => !X3(t) || A3(t) || B3(t),
      },
      {
        t: 'Когда Лиза снимает свадьбу, она находится в путешествии.',
        v: false,
        pochemu: 'Условие никак не связывает свадьбы и путешествия.',
        f: (t) => !A3(t) || B3(t),
      },
    ],
  },
  {
    uslovie:
      'Дедушка Иван читает газету только в очках. Также он всегда надевает очки, когда садится за руль.',
    pul: [
      {
        t: 'Каждый раз, когда дедушка Иван в очках, он читает газету.',
        v: false,
        pochemu: 'Он может быть за рулём.',
        f: (t) => !X3(t) || A3(t),
      },
      {
        t: 'Когда дедушка Иван не за рулём, он без очков.',
        v: false,
        pochemu: 'Он может читать газету.',
        f: (t) => B3(t) || !X3(t),
      },
      {
        t: 'Если дедушка Иван без очков, значит, он сейчас не за рулём.',
        v: true,
        pochemu: 'За рулём он всегда в очках.',
        f: (t) => X3(t) || !B3(t),
      },
      {
        t: 'Если дедушка Иван читает газету, то он в очках.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если дедушка Иван без очков, он не читает газету.',
        v: true,
        pochemu: 'Газету он читает только в очках.',
        f: (t) => X3(t) || !A3(t),
      },
      {
        t: 'Если дедушка Иван в очках, значит, он либо читает газету, либо ведёт машину.',
        v: false,
        pochemu: 'Очки он может надеть и в другое время.',
        f: (t) => !X3(t) || A3(t) || B3(t),
      },
      {
        t: 'Когда дедушка Иван читает газету, он сидит за рулём.',
        v: false,
        pochemu: 'Условие не связывает чтение газеты и вождение.',
        f: (t) => !A3(t) || B3(t),
      },
    ],
  },
  {
    uslovie:
      'Рыбак Степан ловит рыбу только в своих резиновых сапогах. Ещё Степан всегда надевает эти сапоги, когда работает в огороде.',
    pul: [
      {
        t: 'Каждый раз, когда Степан в резиновых сапогах, он ловит рыбу.',
        v: false,
        pochemu: 'Он может работать в огороде.',
        f: (t) => !X3(t) || A3(t),
      },
      {
        t: 'Когда Степан не работает в огороде, он без резиновых сапог.',
        v: false,
        pochemu: 'Он может ловить рыбу.',
        f: (t) => B3(t) || !X3(t),
      },
      {
        t: 'Если Степан без резиновых сапог, значит, он не работает в огороде.',
        v: true,
        pochemu: 'В огороде он всегда в сапогах.',
        f: (t) => X3(t) || !B3(t),
      },
      {
        t: 'Если Степан ловит рыбу, то он в резиновых сапогах.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если Степан без резиновых сапог, он сейчас не ловит рыбу.',
        v: true,
        pochemu: 'Рыбу он ловит только в сапогах.',
        f: (t) => X3(t) || !A3(t),
      },
      {
        t: 'Если Степан в резиновых сапогах, значит, он либо на рыбалке, либо в огороде.',
        v: false,
        pochemu: 'Сапоги можно надеть и в другое время.',
        f: (t) => !X3(t) || A3(t) || B3(t),
      },
      {
        t: 'Когда Степан ловит рыбу, он работает в огороде.',
        v: false,
        pochemu: 'Условие не связывает рыбалку и огород.',
        f: (t) => !A3(t) || B3(t),
      },
    ],
  },
  {
    uslovie:
      'Врач Наталья принимает пациентов только в белом халате. Также Наталья всегда надевает белый халат, когда работает в лаборатории.',
    pul: [
      {
        t: 'Каждый раз, когда Наталья в белом халате, она принимает пациентов.',
        v: false,
        pochemu: 'Она может работать в лаборатории.',
        f: (t) => !X3(t) || A3(t),
      },
      {
        t: 'Когда Наталья не в лаборатории, она без белого халата.',
        v: false,
        pochemu: 'Она может принимать пациентов.',
        f: (t) => B3(t) || !X3(t),
      },
      {
        t: 'Если Наталья без белого халата, значит, она сейчас не в лаборатории.',
        v: true,
        pochemu: 'В лаборатории она всегда в халате.',
        f: (t) => X3(t) || !B3(t),
      },
      {
        t: 'Если Наталья принимает пациентов, то она в белом халате.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если Наталья без белого халата, она сейчас не принимает пациентов.',
        v: true,
        pochemu: 'Пациентов она принимает только в халате.',
        f: (t) => X3(t) || !A3(t),
      },
      {
        t: 'Если Наталья в белом халате, значит, она либо принимает пациентов, либо работает в лаборатории.',
        v: false,
        pochemu: 'Условие не запрещает надевать халат и в другое время.',
        f: (t) => !X3(t) || A3(t) || B3(t),
      },
      {
        t: 'Когда Наталья принимает пациентов, она находится в лаборатории.',
        v: false,
        pochemu: 'Условие не связывает приём и лабораторию.',
        f: (t) => !A3(t) || B3(t),
      },
    ],
  },
  {
    uslovie:
      'Пловец Артём тренируется в бассейне только в своих очках для плавания. Ещё Артём всегда берёт эти очки, когда едет на море.',
    pul: [
      {
        t: 'Каждый раз, когда у Артёма с собой очки для плавания, он тренируется в бассейне.',
        v: false,
        pochemu: 'Он может ехать на море.',
        f: (t) => !X3(t) || A3(t),
      },
      {
        t: 'Когда Артём не на море, очков для плавания у него с собой нет.',
        v: false,
        pochemu: 'Он может тренироваться в бассейне.',
        f: (t) => B3(t) || !X3(t),
      },
      {
        t: 'Если у Артёма нет с собой очков для плавания, значит, он не едет на море.',
        v: true,
        pochemu: 'На море он всегда берёт очки.',
        f: (t) => X3(t) || !B3(t),
      },
      {
        t: 'Если Артём тренируется в бассейне, то очки для плавания у него с собой.',
        v: true,
        pochemu: 'Это пересказ условия.',
        f: (t) => !A3(t) || X3(t),
      },
      {
        t: 'Если у Артёма нет с собой очков для плавания, он не тренируется в бассейне.',
        v: true,
        pochemu: 'В бассейне он тренируется только в очках.',
        f: (t) => X3(t) || !A3(t),
      },
      {
        t: 'Если очки для плавания у Артёма с собой, значит, он либо в бассейне, либо на море.',
        v: false,
        pochemu: 'Условие не запрещает брать очки и в другие дни.',
        f: (t) => !X3(t) || A3(t) || B3(t),
      },
      {
        t: 'Когда Артём тренируется в бассейне, он находится на море.',
        v: false,
        pochemu: 'Условие не связывает бассейн и море.',
        f: (t) => !A3(t) || B3(t),
      },
    ],
  },
];

const P11 = nabor({
  id: 'P11',
  gruppa: 'D',
  title: 'Не делает, если одно или другое',
  zadach: 30,
  syuzhet: (rng) => ({ s: rng.int(0, NE_ESLI.length - 1) }),
  uslovie: (p) => (NE_ESLI[num(p, 's')] as Syuzhet3).uslovie,
  pul: (p) => (NE_ESLI[num(p, 's')] as Syuzhet3).pul,
  istina(p) {
    /* Запрещены ситуации «главное и A», «главное и B». */
    const dop = (t: number): boolean => !(X3(t) && A3(t)) && !(X3(t) && B3(t));
    return (NE_ESLI[num(p, 's')] as Syuzhet3).pul.map((u) => vsegda3(dop, u.f));
  },
});

const P12 = nabor({
  id: 'P12',
  gruppa: 'D',
  title: 'Одно нужно для двух дел',
  zadach: 30,
  syuzhet: (rng) => ({ s: rng.int(0, NUZHNO_DLYA.length - 1) }),
  uslovie: (p) => (NUZHNO_DLYA[num(p, 's')] as Syuzhet3).uslovie,
  pul: (p) => (NUZHNO_DLYA[num(p, 's')] as Syuzhet3).pul,
  istina(p) {
    /* Запрещены ситуации «A без главного», «B без главного». */
    const dop = (t: number): boolean => !(A3(t) && !X3(t)) && !(B3(t) && !X3(t));
    return (NUZHNO_DLYA[num(p, 's')] as Syuzhet3).pul.map((u) => vsegda3(dop, u.f));
  },
});

export const PROTOTIPY_08: Prototip[] = [
  P01,
  P02,
  P03,
  P04,
  P05,
  P06,
  P07,
  P08,
  P09,
  P10,
  P11,
  P12,
];
