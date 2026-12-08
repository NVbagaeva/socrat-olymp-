/**
 * База, №8: опорные задачи — один шаг логики с числовым ответом:
 * сложить разности, найти наименьшую общую часть двух множеств, выбрать
 * единственное верное утверждение об оценке или о правиле «если — то».
 * Пересчёт — перебором ситуаций; его сверяет pnpm test:baza.
 */

import { slovo } from '@/lib/baza/chisla';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b8-${slug}-${String(i + 1).padStart(2, '0')}` }));

const nomera = (spisok: readonly string[]): string =>
  spisok.map((s, i) => `${i + 1}) ${s}`).join('; ');

/* ── Блок 1. Разности по цепочке ── */
/** Участник: именительный и родительный падеж. */
type Uch = readonly [string, string];
/**
 * A больше B на d1; в цепочке B больше C на d2, иначе C больше B на d2
 * (тогда d2 < d1). Найти, на сколько A больше C.
 */
const RAZNOSTI: [Uch, Uch, Uch, 'м' | 'кг', number, number, boolean][] = [
  [['Ель', 'ели'], ['берёза', 'берёзы'], ['липа', 'липы'], 'м', 3, 2, true],
  [['Миша', 'Миши'], ['Петя', 'Пети'], ['Коля', 'Коли'], 'кг', 5, 4, true],
  [['Башня', 'башни'], ['дом', 'дома'], ['гараж', 'гаража'], 'м', 12, 7, true],
  [['Ель', 'ели'], ['сосна', 'сосны'], ['клён', 'клёна'], 'м', 6, 2, false],
  [['Аня', 'Ани'], ['Оля', 'Оли'], ['Катя', 'Кати'], 'кг', 7, 3, false],
  [['Дуб', 'дуба'], ['тополь', 'тополя'], ['ива', 'ивы'], 'м', 4, 9, true],
];

const blokRaznosti: BlokOpornyh = {
  slug: 'raznosti',
  nazvanie: 'Разности по цепочке',
  opisanie: 'Расставить величины по порядку и сложить разности',
  zapomni: 'Если $a - b = m$ и $b - c = n$, то $a - c = m + n$.',
  znak: 'a > b > c',
  zadachi: zadachi(
    'raznosti',
    RAZNOSTI.map(([A, B, C, ed, d1, d2, cepochka]) => {
      const sv = ed === 'кг' ? 'тяжелее' : 'выше';
      const edMn = ed === 'кг' ? 'килограммов' : 'метров';
      const otvet = cepochka ? d1 + d2 : d1 - d2;
      /* Люди (масса) — по имени, деревья и здания — со строчной в середине фразы. */
      const a = ed === 'кг' ? A[0] : A[0].toLowerCase();
      const vtoroe = cepochka
        ? `${B[0]} ${sv} ${C[1]} на ${d2} ${ed}`
        : `а ${C[0]} ${sv} ${B[1]} на ${d2} ${ed}`;
      return {
        uslovie: `${A[0]} ${sv} ${B[1]} на ${d1} ${ed}, ${vtoroe}. На сколько ${edMn} ${a} ${sv} ${C[1]}?`,
        otvet: String(otvet),
        podskazka: cepochka
          ? 'Каждый следующий меньше предыдущего — разности складываются.'
          : 'Оба сравниваются со вторым: из большей разности вычтите меньшую.',
        razbor: cepochka
          ? [`Порядок: ${a}, ${B[0]}, ${C[0]}.`, `Разность: $${d1} + ${d2} = ${otvet}$.`]
          : [
              `Относительно ${B[1]}: ${a} — на ${d1} ${ed} больше, ${C[0]} — на ${d2} ${ed}.`,
              `Разность: $${d1} - ${d2} = ${otvet}$.`,
            ],
        proverka: () => {
          const vA = 100;
          const vB = vA - d1;
          const vC = cepochka ? vB - d2 : vB + d2;
          return String(vA - vC);
        },
      };
    }),
  ),
};

/* ── Блок 2. Наименьшая общая часть ── */
/** Всего N, первым свойством обладают a, вторым — b. */
const OBSHCHIE: [string, number, number, number][] = [
  ['В классе $30$ учеников, $18$ ходят в хор, $20$ — в спортивную секцию.', 30, 18, 20],
  ['В фирме $40$ сотрудников, $25$ знают английский, $22$ — немецкий.', 40, 25, 22],
  ['В группе $25$ студентов, $17$ сдали зачёт по истории, $14$ — по праву.', 25, 17, 14],
  ['В компании $20$ человек, $13$ есть во «ВКонтакте», $11$ — в «Одноклассниках».', 20, 13, 11],
  ['В пачке $36$ печений, $21$ с изюмом, $24$ с орехами.', 36, 21, 24],
  ['В классе $28$ учеников, $16$ занимаются плаванием, $19$ — шахматами.', 28, 16, 19],
];

const blokObshchie: BlokOpornyh = {
  slug: 'obshchie',
  nazvanie: 'Общая часть двух множеств',
  opisanie: 'Сколько наверняка обладают обоими свойствами',
  zapomni: 'Общих не меньше $a + b - N$ (если это число положительно).',
  znak: 'A \\cap B',
  zadachi: zadachi(
    'obshchie',
    OBSHCHIE.map(([tekst, N, a, b]) => {
      const otvet = a + b - N;
      return {
        uslovie: `${tekst} Какое наименьшее число может обладать обоими свойствами?`,
        otvet: String(otvet),
        podskazka: 'Если сложить обе группы, общие посчитаются дважды.',
        razbor: [
          `Вместе $${a} + ${b} = ${a + b}$, а всего ${N}: лишние ${a + b - N} посчитаны дважды.`,
          `Наименьшее число общих: $${a} + ${b} - ${N} = ${otvet}$.`,
        ],
        proverka: () => {
          let min = Infinity;
          for (let t = 0; t <= Math.min(a, b); t++) if (a + b - t <= N) min = Math.min(min, t);
          return String(min);
        },
      };
    }),
  ),
};

/* ── Блок 3. Оценки: минимум и максимум ── */
type Ocenka = { vse: boolean; bolshe: boolean; x: number };
/** Наименьшее и наибольшее значение, три утверждения, ровно одно верно. */
const OCENKI: [string, string, number, number, Ocenka[]][] = [
  [
    'рост игроков команды',
    'см',
    172,
    195,
    [
      { vse: true, bolshe: false, x: 196 },
      { vse: false, bolshe: true, x: 200 },
      { vse: true, bolshe: true, x: 175 },
    ],
  ],
  [
    'баллы учеников за экзамен',
    'баллов',
    52,
    88,
    [
      { vse: true, bolshe: true, x: 55 },
      { vse: false, bolshe: true, x: 90 },
      { vse: false, bolshe: false, x: 60 },
    ],
  ],
  [
    'масса рыб в улове',
    'г',
    300,
    900,
    [
      { vse: true, bolshe: false, x: 800 },
      { vse: false, bolshe: true, x: 850 },
      { vse: true, bolshe: true, x: 350 },
    ],
  ],
  [
    'высота домов на улице',
    'м',
    9,
    32,
    [
      { vse: false, bolshe: false, x: 8 },
      { vse: true, bolshe: true, x: 10 },
      { vse: true, bolshe: false, x: 35 },
    ],
  ],
  [
    'баллы участников олимпиады',
    'баллов',
    41,
    97,
    [
      { vse: false, bolshe: false, x: 45 },
      { vse: true, bolshe: false, x: 95 },
      { vse: false, bolshe: true, x: 98 },
    ],
  ],
  [
    'длина удавов в зоопарке',
    'см',
    180,
    410,
    [
      { vse: false, bolshe: true, x: 420 },
      { vse: true, bolshe: true, x: 200 },
      { vse: true, bolshe: false, x: 450 },
    ],
  ],
];

const verno = (lo: number, hi: number, o: Ocenka): boolean =>
  o.vse ? (o.bolshe ? lo > o.x : hi < o.x) : o.bolshe ? hi > o.x : lo < o.x;

/** Число с единицей: «52 балла», «172 см»; rod — после «больше / меньше». */
const sEd = (x: number, ed: string, rod = false): string =>
  ed === 'баллов'
    ? `$${x}$ ${slovo(x, rod ? ['балла', 'баллов', 'баллов'] : ['балл', 'балла', 'баллов'])}`
    : `$${x}$ ${ed}`;

const fraza = (ed: string, o: Ocenka): string =>
  `${o.vse ? 'все значения' : 'хотя бы одно значение'} ${o.bolshe ? 'больше' : 'меньше'} ${sEd(o.x, ed, true)}`;

const blokOcenki: BlokOpornyh = {
  slug: 'ocenki',
  nazvanie: 'Минимум и максимум',
  opisanie: 'Что следует из наименьшего и наибольшего значения',
  zapomni: 'Наименьшее $m$: **все** не меньше $m$ и **кто-то** ровно $m$. Наибольшее — так же.',
  znak: 'm \\le x \\le M',
  zadachi: zadachi(
    'ocenki',
    OCENKI.map(([chto, ed, lo, hi, utv]) => {
      const otvet = utv.findIndex((o) => verno(lo, hi, o)) + 1;
      return {
        uslovie: `${chto.charAt(0).toUpperCase() + chto.slice(1)}: наименьшее значение — ${sEd(lo, ed)}, наибольшее — ${sEd(hi, ed)}. Какое из утверждений верно: ${nomera(utv.map((o) => fraza(ed, o)))}? Запишите его номер.`,
        otvet: String(otvet),
        tip: 'nomera' as const,
        podskazka:
          '«У всех» сравнивайте с крайним значением, «хотя бы у одного» — с противоположным крайним.',
        razbor: [
          ...utv.map(
            (o, i) =>
              `${i + 1}) ${verno(lo, hi, o) ? 'верно' : 'неверно'}: сравниваю $${o.x}$ с $${o.vse === o.bolshe ? lo : hi}$.`,
          ),
          `Ответ: $${otvet}$.`,
        ],
        proverka: () => {
          /* Перебор: утверждение верно, если выполняется в любом наборе со значениями lo и hi. */
          const nabory = [
            [lo, hi],
            [lo, lo, hi],
            [lo, hi, hi],
            [lo, Math.round((lo + hi) / 2), hi],
          ];
          const ok = utv.map((o) =>
            nabory.every((n) =>
              o.vse
                ? n.every((v) => (o.bolshe ? v > o.x : v < o.x))
                : n.some((v) => (o.bolshe ? v > o.x : v < o.x)),
            ),
          );
          return String(ok.indexOf(true) + 1);
        },
      };
    }),
  ),
};

/* ── Блок 4. Правило «если — то» ── */
type Lit = 'P' | '-P' | 'Q' | '-Q';
/** Правило «если P, то Q»: тексты P, Q, не-P, не-Q; три утверждения «если X, то Y». */
const PRAVILA: [string, Record<Lit, string>, [Lit, Lit][]][] = [
  [
    'Если идёт дождь, асфальт мокрый.',
    { P: 'идёт дождь', '-P': 'дождя нет', Q: 'асфальт мокрый', '-Q': 'асфальт сухой' },
    [
      ['Q', 'P'],
      ['-Q', '-P'],
      ['-P', '-Q'],
    ],
  ],
  [
    'В домах выше $9$ этажей есть лифт.',
    {
      P: 'в доме больше $9$ этажей',
      '-P': 'в доме не больше $9$ этажей',
      Q: 'в доме есть лифт',
      '-Q': 'в доме нет лифта',
    },
    [
      ['-P', '-Q'],
      ['Q', 'P'],
      ['-Q', '-P'],
    ],
  ],
  [
    'Когда кошка идёт по забору, Шарик лает.',
    {
      P: 'кошка идёт по забору',
      '-P': 'кошки на заборе нет',
      Q: 'Шарик лает',
      '-Q': 'Шарик молчит',
    },
    [
      ['-Q', '-P'],
      ['-P', '-Q'],
      ['Q', 'P'],
    ],
  ],
  [
    'Каждый раз, когда Оля у бабушки, ей заплетают косички.',
    { P: 'Оля у бабушки', '-P': 'Оля не у бабушки', Q: 'у Оли косички', '-Q': 'у Оли нет косичек' },
    [
      ['Q', 'P'],
      ['P', '-Q'],
      ['-Q', '-P'],
    ],
  ],
  [
    'Если учитель задал сочинение, Петя сидит в библиотеке.',
    {
      P: 'задано сочинение',
      '-P': 'сочинения не задано',
      Q: 'Петя в библиотеке',
      '-Q': 'Пети нет в библиотеке',
    },
    [
      ['-Q', '-P'],
      ['Q', 'P'],
      ['P', '-Q'],
    ],
  ],
  [
    'Все, кто сдал нормы ГТО, получили значок.',
    {
      P: 'ученик сдал нормы',
      '-P': 'ученик не сдал нормы',
      Q: 'у ученика есть значок',
      '-Q': 'у ученика нет значка',
    },
    [
      ['-P', '-Q'],
      ['-Q', '-P'],
      ['Q', 'P'],
    ],
  ],
];

const znach = (l: Lit, p: boolean, q: boolean): boolean =>
  l === 'P' ? p : l === '-P' ? !p : l === 'Q' ? q : !q;

const blokEsliTo: BlokOpornyh = {
  slug: 'esli-to',
  nazvanie: 'Если — то',
  opisanie: 'Что следует из правила, а что нет',
  zapomni: 'Из «если $A$, то $B$» следует «если не $B$, то не $A$» — и только.',
  znak: 'A \\Rightarrow B',
  zadachi: zadachi(
    'esli-to',
    PRAVILA.map(([pravilo, L, utv]) => {
      const sleduet = (x: Lit, y: Lit) =>
        x[0] === '-' && y[0] === '-' && x[1] === 'Q' && y[1] === 'P';
      const otvet = utv.findIndex(([x, y]) => sleduet(x, y)) + 1;
      return {
        uslovie: `${pravilo} Какое утверждение следует из этого правила: ${nomera(utv.map(([x, y]) => `если ${L[x]}, то ${L[y]}`))}? Запишите его номер.`,
        otvet: String(otvet),
        tip: 'nomera' as const,
        podskazka: 'Ищите утверждение «если не следствие, то не причина».',
        razbor: [
          `Правило: если ${L.P}, то ${L.Q}. Следует только «если ${L['-Q']}, то ${L['-P']}».`,
          `Это утверждение номер $${otvet}$.`,
        ],
        proverka: () => {
          /* Перебор миров, где правило выполнено: (P, Q) ∈ {(1,1), (0,1), (0,0)}. */
          const miry: [boolean, boolean][] = [
            [true, true],
            [false, true],
            [false, false],
          ];
          return String(
            utv.findIndex(([x, y]) => miry.every(([p, q]) => !znach(x, p, q) || znach(y, p, q))) +
              1,
          );
        },
      };
    }),
  ),
};

export const OPORNYE_08: NavykOpornyh[] = [
  {
    id: 'chisla',
    nazvanie: 'Числа в условии',
    lead: 'Разности, минимум и максимум, общая часть',
    ton: 'blue',
    bloki: [blokRaznosti, blokOcenki, blokObshchie],
  },
  {
    id: 'logika',
    nazvanie: 'Логика правила',
    lead: 'Что следует из «если — то»',
    ton: 'orange',
    bloki: [blokEsliTo],
  },
];
