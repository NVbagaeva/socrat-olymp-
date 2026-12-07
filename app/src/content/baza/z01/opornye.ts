/**
 * База, №1: опорные задачи — короткие задачи на один шаг. Из этих шагов
 * складывается любая задача номера: округлить частное вверх или вниз,
 * сначала посчитать всё, перевести единицы, найти сдачу, посчитать
 * время через полночь. Ответы считаются из чисел условия, независимый
 * пересчёт (перебором) сверяет pnpm test:baza.
 */

import { slovo, zapis } from '@/lib/baza/chisla';
import { pereborVniz, pereborVverh } from '@/lib/baza/z01/prototipy';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b1-${slug}-${String(i + 1).padStart(2, '0')}` }));

const ost = (a: number, b: number): string =>
  a % b === 0
    ? `$${a} : ${b} = ${a / b}$`
    : `$${a} : ${b} = ${Math.floor(a / b)}$ и $${a % b}$ в остатке`;

/* ── Блок 1. Хватит на всё: вверх ── */
const VVERH: [string, number, string, number, string][] = [
  ['В поход идут', 23, 'человека, в палатку помещается', 4, 'Сколько палаток нужно взять?'],
  ['Нужно', 50, 'рулонов обоев, пачка клея — на', 8, 'Сколько пачек клея купить?'],
  ['Едут', 130, 'человек, в автобус помещается', 45, 'Сколько автобусов нужно?'],
  ['Нужно', 37, 'литров воды, в бутыль входит', 5, 'Сколько бутылей нужно?'],
  ['Нужно разложить', 100, 'яиц, в коробку входит', 12, 'Сколько коробок нужно?'],
  ['Нужно', 61, 'место для гостей, за стол садятся', 6, 'Сколько столов поставить?'],
];

const blokVverh: BlokOpornyh = {
  slug: 'vverh',
  nazvanie: 'Хватит на всё: вверх',
  opisanie: 'Разделить и добавить ещё одну, если есть остаток',
  zapomni: 'Всё должно поместиться — округляем **вверх**: остаток тоже требует места.',
  znak: '\\lceil x \\rceil',
  zadachi: zadachi(
    'vverh',
    VVERH.map(([a, n, b, k, v]) => {
      const otvet = String(Math.ceil(n / k));
      return {
        uslovie: `${a} ${n} ${b} ${k}. ${v}`,
        otvet,
        podskazka: 'Остаток тоже нужно разместить — значит, ещё одна.',
        razbor: [`${ost(n, k)}.`, `Нужно $${otvet}$.`],
        proverka: () => pereborVverh(n, k),
      };
    }),
  ),
};

/* ── Блок 2. Сколько можно купить: вниз ── */
const VNIZ: [string, number, number][] = [
  ['Тетрадь стоит', 23, 200],
  ['Йогурт стоит', 37, 300],
  ['Билет в кино стоит', 350, 2000],
  ['Мороженое стоит', 45, 500],
  ['Карандаш стоит', 14, 100],
  ['Шарик стоит', 65, 400],
];

const blokVniz: BlokOpornyh = {
  slug: 'vniz',
  nazvanie: 'Сколько можно купить: вниз',
  opisanie: 'Разделить и отбросить остаток',
  zapomni:
    'Спрашивают, сколько можно купить, — округляем **вниз**: на остаток ещё одну вещь не купишь.',
  znak: '\\lfloor x \\rfloor',
  zadachi: zadachi(
    'vniz',
    VNIZ.map(([a, c, d]) => {
      const otvet = String(Math.floor(d / c));
      return {
        uslovie: `${a} ${c} ${slovo(c, ['рубль', 'рубля', 'рублей'])}. Какое наибольшее количество можно купить на ${d} рублей?`,
        otvet,
        podskazka: 'На остаток ещё одну не купишь.',
        razbor: [`${ost(d, c)}.`, `Можно купить $${otvet}$.`],
        proverka: () => String(pereborVniz(d, c)),
      };
    }),
  ),
};

/* ── Блок 3. Сначала посчитать всё ── */
const VSE: { uslovie: string; a: number; b: number; slozhit: boolean }[] = [
  {
    uslovie: 'В лагере 168 детей и 24 воспитателя. Сколько всего человек нужно перевезти?',
    a: 168,
    b: 24,
    slozhit: true,
  },
  {
    uslovie:
      'На теплоходе 740 пассажиров и 35 членов команды. Сколько человек должны поместиться в шлюпки?',
    a: 740,
    b: 35,
    slozhit: true,
  },
  {
    uslovie: 'В день тратят 70 пакетиков чая. Сколько пакетиков уйдёт за 6 дней?',
    a: 70,
    b: 6,
    slozhit: false,
  },
  {
    uslovie: 'На 1 кв. м нужно 250 г краски. Сколько граммов краски нужно на 36 кв. м?',
    a: 250,
    b: 36,
    slozhit: false,
  },
  {
    uslovie: 'За неделю в офисе уходит 1200 листов. Сколько листов уйдёт за 3 недели?',
    a: 1200,
    b: 3,
    slozhit: false,
  },
  {
    uslovie:
      'Каждому из 190 человек положено 30 г сахара в день. Сколько граммов сахара нужно на всех в день?',
    a: 30,
    b: 190,
    slozhit: false,
  },
];

const blokVse: BlokOpornyh = {
  slug: 'vse',
  nazvanie: 'Сначала посчитать всё',
  opisanie: 'Сложить группы или умножить расход на срок',
  zapomni: 'Прежде чем делить, найди **всё**: всех людей, весь расход за все дни.',
  znak: 'a + b',
  zadachi: zadachi(
    'vse',
    VSE.map(({ uslovie, a, b, slozhit }) => {
      const otvet = String(slozhit ? a + b : a * b);
      return {
        uslovie,
        otvet,
        podskazka: slozhit ? 'Складываем обе группы.' : 'Умножаем расход на количество.',
        razbor: [slozhit ? `$${a} + ${b} = ${otvet}$.` : `$${a} \\cdot ${b} = ${otvet}$.`],
        proverka: () => {
          let s = 0;
          if (slozhit) {
            for (let j = 0; j < a; j += 1) s += 1;
            for (let j = 0; j < b; j += 1) s += 1;
          } else {
            for (let j = 0; j < b; j += 1) s += a;
          }
          return String(s);
        },
      };
    }),
  ),
};

/* ── Блок 4. Перевод единиц ── */
const PEREVOD: [string, number, number, string, string][] = [
  ['Сколько секунд в', 7, 60, 'минутах', 'В минуте 60 секунд.'],
  ['Сколько минут в', 5, 60, 'часах', 'В часе 60 минут.'],
  ['Сколько граммов в', 3, 1000, 'кг', 'В килограмме 1000 граммов.'],
  ['Сколько метров в', 4, 1000, 'км', 'В километре 1000 метров.'],
  ['Сколько сантиметров в', 6, 100, 'м', 'В метре 100 сантиметров.'],
  ['Сколько секунд в', 2, 3600, 'часах', 'В часе 3600 секунд.'],
];

const blokPerevod: BlokOpornyh = {
  slug: 'perevod',
  nazvanie: 'Перевод единиц',
  opisanie: 'Крупные единицы в мелкие',
  zapomni: '$1$ ч $= 60$ мин $= 3600$ с; $1$ кг $= 1000$ г; $1$ км $= 1000$ м; $1$ м $= 100$ см.',
  znak: '\\cdot 1000',
  zadachi: zadachi('perevod', [
    ...PEREVOD.map(([v, n, k, ed, pod]) => ({
      uslovie: `${v} ${n} ${ed}?`,
      otvet: String(n * k),
      podskazka: pod,
      razbor: [`$${n} \\cdot ${k} = ${n * k}$.`],
      proverka: () => {
        let s = 0;
        for (let j = 0; j < n; j += 1) s += k;
        return String(s);
      },
    })),
    {
      uslovie: 'Сколько килограммов в 2 кг 300 г? Запишите десятичной дробью.',
      otvet: '2,3',
      podskazka: '300 г — это 300 тысячных килограмма.',
      razbor: ['$300$ г $= 0{,}3$ кг, всего $2{,}3$.'],
      proverka: () => zapis(2300, 1000),
    },
    {
      uslovie: 'Бегун бежит со скоростью 5 м/с. Сколько это километров в час?',
      otvet: '18',
      podskazka: 'Умножь на 3,6.',
      razbor: ['$5 \\cdot 3{,}6 = 18$.'],
      proverka: () => String((5 * 3600) / 1000),
    },
  ]),
};

/* ── Блок 5. Сдача и стоимость ── */
const SDACHA: [number, number][] = [
  [23, 41],
  [18, 52],
  [25, 38],
  [30, 29],
  [15, 64],
  [21, 45],
];

const blokSdacha: BlokOpornyh = {
  slug: 'sdacha',
  nazvanie: 'Стоимость и сдача',
  opisanie: 'Цена на количество, потом вычесть из отданного',
  zapomni: 'Стоимость $=$ цена $\\cdot$ количество. Сдача $=$ отдали $-$ стоимость.',
  znak: '1000 - x',
  zadachi: zadachi(
    'sdacha',
    SDACHA.map(([l, c]) => {
      const otvet = String(1000 - l * c);
      return {
        uslovie: `Залили ${l} ${slovo(l, ['литр', 'литра', 'литров'])} бензина по ${c} ${slovo(c, ['рубль', 'рубля', 'рублей'])} за литр и отдали 1000 рублей. Сколько рублей сдачи?`,
        otvet,
        podskazka: 'Сначала стоимость бензина, потом вычитаем из 1000.',
        razbor: [`$${l} \\cdot ${c} = ${l * c}$, $1000 - ${l * c} = ${otvet}$.`],
        proverka: () => {
          let s = 1000;
          for (let j = 0; j < l; j += 1) s -= c;
          return String(s);
        },
      };
    }),
  ),
};

/* ── Блок 6. Время через полночь ── */
const POLNOCH: [number, number][] = [
  [22 * 60 + 15, 7 * 60 + 15],
  [23 * 60 + 40, 6 * 60 + 40],
  [20 * 60, 9 * 60],
  [21 * 60 + 50, 5 * 60 + 50],
  [19 * 60 + 25, 10 * 60 + 25],
  [23 * 60 + 5, 8 * 60 + 5],
];
const chm = (m: number): string => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

const blokPolnoch: BlokOpornyh = {
  slug: 'polnoch',
  nazvanie: 'Время через полночь',
  opisanie: 'Сложить время до полуночи и после',
  zapomni: 'Время в пути $=$ (до $24{:}00$) $+$ (после $0{:}00$).',
  znak: '24{:}00',
  zadachi: zadachi(
    'polnoch',
    POLNOCH.map(([o, p]) => {
      const minut = 24 * 60 - o + p;
      const otvet = String(minut / 60);
      return {
        uslovie: `Поезд отправляется в ${chm(o)} и прибывает в ${chm(p)} на следующий день. Сколько часов он в пути?`,
        otvet,
        podskazka: 'Посчитай время до полуночи и прибавь время после.',
        razbor: [
          `До полуночи: $${Math.floor((24 * 60 - o) / 60)}$ ч $${(24 * 60 - o) % 60}$ мин, после — $${Math.floor(p / 60)}$ ч $${p % 60}$ мин.`,
          `Всего $${otvet}$ ч.`,
        ],
        proverka: () => {
          let m = 0;
          for (let t = o; t % (24 * 60) !== p; t += 1) m += 1;
          return String(m / 60);
        },
      };
    }),
  ),
};

export const OPORNYE_01: NavykOpornyh[] = [
  {
    id: 'okruglenie',
    nazvanie: 'Делим и округляем',
    lead: 'Посчитать всё, разделить и решить, куда округлить',
    ton: 'blue',
    bloki: [blokVse, blokVverh, blokVniz],
  },
  {
    id: 'raschety',
    nazvanie: 'Деньги, время, единицы',
    lead: 'Перевести единицы, найти сдачу, посчитать время в пути',
    ton: 'orange',
    bloki: [blokPerevod, blokSdacha, blokPolnoch],
  },
];
