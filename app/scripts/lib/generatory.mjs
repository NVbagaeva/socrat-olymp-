/* scripts/lib/generatory.mjs — конфиг и движок генератора листов каждого
   раздела для проверок без сборки: те же конструкторы, что у вкладок
   «Генератор» и доски (src/lab/bank/istochniki.ts), данные банка — с
   диска (public/data), как в check-generator.mjs.

   generator(scope) → { config, engine }; scope — «11», «baza-12». */

import fs from 'node:fs';
import path from 'node:path';
import { APP, requireSrc } from './load-ts.mjs';

const DATA = path.join(APP, 'public', 'data');
const json = (...p) => JSON.parse(fs.readFileSync(path.join(DATA, ...p), 'utf8'));

/** Банк №6, 7, 10 с диска: индекс и задачи прототипов. */
function bankRazdela(z) {
  const indeks = json(`zadanie${z}`, 'indeks.json');
  const vse = new Map();
  for (const pr of [...new Set(indeks.map((x) => x.p))])
    for (const x of json(`zadanie${z}`, `${pr}.json`)) vse.set(x.id, x);
  return {
    indeks,
    dannye: {
      indeks: async () => indeks,
      zadachi: async (ps) => new Map([...vse].filter(([, x]) => ps.includes(x.prototypeId))),
    },
  };
}

const SBORKA = {
  1() {
    const A = requireSrc('lib/planimetriya/generator1.ts');
    const d = requireSrc('lib/planimetriya/trenazher/dannye.ts').dannyeTrenazhera1();
    const config = A.config1(d.razdely, '/zadaniya/planimetriya');
    return { config, engine: A.engine1(config, d.razdely, d.bank, '/zadaniya/planimetriya') };
  },
  2() {
    const A = requireSrc('lib/vektory/generator2.ts');
    const config = A.config2('/zadaniya/vektory');
    return { config, engine: A.engine2(config, '/zadaniya/vektory') };
  },
  3() {
    const A = requireSrc('lib/zadanie3/gen/generator3.ts');
    const razdely = requireSrc('lib/zadanie3/gen/info.ts').info3();
    const dannye = requireSrc('lib/variant/data/z03.ts').dannye();
    const config = A.config3(razdely, '/zadaniya/stereometriya/generator/');
    return { config, engine: A.engine3(config, razdely, '/zadaniya/stereometriya', async () => dannye) };
  },
  4: () => veroyatnost(4),
  5: () => veroyatnost(5),
  7() {
    const C = requireSrc('lib/zadanie7/generator7.ts');
    const E = requireSrc('lib/zadanie7/engine7.ts');
    const P = requireSrc('lib/zadanie7/protoInfo.ts');
    const { indeks, dannye } = bankRazdela('7');
    const config = C.config7('/zadaniya/uravneniya', P.protoInfo7(), P.gruppy7(), indeks);
    return { config, engine: E.engine7(config, '/zadaniya/uravneniya', dannye) };
  },
  8() {
    const A = requireSrc('lib/vychisleniya/generator8.ts');
    const config = A.config8('/zadaniya/vychisleniya');
    return { config, engine: A.engine8(config, '/zadaniya/vychisleniya') };
  },
  9() {
    const A = requireSrc('lib/proizvodnaya/generator9.ts');
    const config = A.config9('/zadaniya/proizvodnaya');
    return { config, engine: A.engine9(config, '/zadaniya/proizvodnaya') };
  },
  10() {
    const C = requireSrc('lib/zadanie10/generator10.ts');
    const E = requireSrc('lib/zadanie10/engine10.ts');
    const P = requireSrc('lib/zadanie10/protoInfo.ts');
    const ill = requireSrc('lib/zadanie10/illyustracii.ts').kartinkiPrototipov();
    const { indeks, dannye } = bankRazdela('10');
    const base = '/zadaniya/prikladnye-zadachi';
    const config = C.config10(base, P.protoInfo10(), P.gruppy10(), indeks);
    return { config, engine: E.engine10(config, base, ill, dannye) };
  },
  11() {
    const A = requireSrc('lib/zadanie11/generator11.ts');
    const { razdely, bank } = requireSrc('lib/zadanie11/trenazher/dannye.ts').dannyeTrenazhera();
    const config = A.config11(razdely, '/zadaniya/tekstovye-zadachi');
    return { config, engine: A.engine11(config, razdely, bank, '/zadaniya/tekstovye-zadachi') };
  },
  12() {
    const C = requireSrc('lib/ves12/generator12.ts');
    const E = requireSrc('lib/ves12/engine12.ts');
    const base = '/zadaniya/grafiki-funkciy/generator';
    const config = C.config12(base);
    return { config, engine: E.engine12(config, base, (q) => `${base}/?${q}`) };
  },
  13() {
    const A = requireSrc('lib/zadanie13/gen/generator13.ts');
    const config = A.config13();
    return { config, engine: A.engine13(config) };
  },
  21() {
    const A = requireSrc('lib/zadanie21/generator21.ts');
    const config = A.config21('/zadaniya/naibolshee-naimenshee');
    return { config, engine: A.engine21(config, '/zadaniya/naibolshee-naimenshee') };
  },
};

function veroyatnost(z) {
  const P = requireSrc('lib/veroyatnost/pool.ts');
  const C = requireSrc('lib/veroyatnost/generator45.ts');
  const E = requireSrc('lib/veroyatnost/engine45.ts');
  const { navykiZadaniya } = requireSrc('components/tasks/veroyatnost/metody.ts');
  const { syuzhetyPrototipov } = requireSrc('components/tasks/veroyatnost/navyki.tsx');
  const { dannyeVeroyatnosti } = requireSrc('lib/variant/data/z04.ts');
  const pool = z === 4 ? P.bank4Pool() : P.bank5Pool();
  const base = `/zadaniya/${z === 4 ? 'veroyatnost' : 'slozhnaya-veroyatnost'}`;
  const config = C.config45(z, base, navykiZadaniya(z), syuzhetyPrototipov(pool));
  const dannye = dannyeVeroyatnosti(z);
  return { config, engine: E.engine45(config, base, z, async () => dannye) };
}

function baza(slug) {
  const razdel = requireSrc('lib/baza/razdely.ts')
    .napolnennyeRazdely()
    .find((r) => r.slug === slug && r.prototipy !== undefined);
  if (razdel === undefined) return null;
  const GB = requireSrc('lib/baza/generatorBazy.ts');
  const EB = requireSrc('lib/baza/engineBazy.ts');
  const { bazaTasks } = requireSrc('content/baza/tasks.ts');
  const task = bazaTasks.find((t) => t.slug === slug);
  const base = `/baza/zadaniya/${slug}`;
  const ekran = `${base}/generator/`;
  const config = GB.configBazy(task, razdel, ekran);
  const dir = path.join(DATA, 'baza', slug);
  const vse = new Map();
  for (const f of fs.readdirSync(dir))
    for (const x of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) vse.set(x.id, x);
  const reshit = (x) => razdel.prototipy.find((p) => p.id === x.prototypeId).solve(x.params);
  return { config, engine: EB.engineBazy(config, base, ekran, async () => ({ zadacha: (id) => vse.get(id), reshit })) };
}

/** Разделы базы с генератором (банк прототипов). */
export function razdelyBazy() {
  return requireSrc('lib/baza/razdely.ts')
    .napolnennyeRazdely()
    .filter((r) => r.prototipy !== undefined)
    .map((r) => r.slug);
}

export function generator(scope) {
  if (scope.startsWith('baza-')) return baza(scope.slice(5));
  const f = SBORKA[scope];
  return f === undefined ? null : f();
}
