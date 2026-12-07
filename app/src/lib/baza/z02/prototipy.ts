/**
 * База, задание №2 «Размеры и единицы измерения»: прототипы тренажёра.
 *
 * Задача — соответствие: четыре величины (А–Г) и четыре значения (1–4),
 * ответ — четыре цифры. Предметы и значения берутся из справочника
 * (spravochnik.ts). Генератор выбирает предметы с непересекающимися
 * диапазонами и значения, соседние из которых после упорядочивания
 * отличаются не меньше чем в MIN_RAZNICA раз: соответствие однозначно
 * и угадывается по здравому смыслу.
 *
 * proverka не пользуется порядком значений: перебирает все 24
 * соответствия и оставляет те, где каждое значение лежит в диапазоне
 * своего предмета. Подходящих должно быть ровно одно, иначе задача —
 * ошибка (в банк не попадёт).
 *
 * Таблица условия — HTML в поле risunok (две колонки, как в бланке):
 * её показывают тренажёр, предпросмотр генератора и лист печати.
 */

import { etap, otvetStroka, podobrat, spisok, vopros } from '../kirpichi';
import type { GruppaBazy, Params, Prototip, Resheno } from '../types';
import {
  EDINICY,
  PREDMETY,
  VELICHINY,
  diapazon,
  znachenie,
  zapisHtml,
  zapisTekst,
  type Predmet,
  type Velichina,
  type Zapis,
} from './spravochnik';

export const GRUPPY_02: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Масса и длина', znak: '\\text{кг}', ton: 'blue' },
  { id: 'B', nazvanie: 'Площадь и объём', znak: '\\text{м}^2', ton: 'green' },
  { id: 'C', nazvanie: 'Время', znak: '\\text{ч}', ton: 'orange' },
  { id: 'D', nazvanie: 'Разные величины и ловушки', znak: '\\text{?}', ton: 'navy' },
];

/** Во сколько раз, не меньше, соседние значения отличаются друг от друга. */
export const MIN_RAZNICA = 5;

const BUKVY = ['А', 'Б', 'В', 'Г'] as const;

export const USLOVIE_02 =
  'Установите соответствие между величинами и их возможными значениями: к каждому элементу первого столбца подберите соответствующий элемент из второго столбца. В таблице под каждой буквой, соответствующей величине, укажите номер её возможного значения.';

/* ── Чтение параметров ────────────────────────────────────────── */

interface Zadacha2 {
  /** Предметы А–Г. */
  predmety: Predmet[];
  /** Запись значения каждого предмета А–Г. */
  zapisi: Zapis[];
  /** Значения в столбце 1–4: номер предмета (0–3) на каждой позиции. */
  stolbec: number[];
}

function prochitat(p: Params): Zadacha2 {
  const predmety = spisok(p, 'i').map((i) => {
    const pr = PREDMETY[i];
    if (pr === undefined) throw new Error(`нет предмета ${i}`);
    return pr;
  });
  const zapisi = spisok(p, 'z').map((j, k) => {
    const z = predmety[k]?.zapisi[j];
    if (z === undefined) throw new Error(`нет записи ${j}`);
    return z;
  });
  return { predmety, zapisi, stolbec: spisok(p, 's') };
}

/** Ответ: для каждого предмета А–Г — номер его значения в столбце. */
function otvetIz(z: Zadacha2): string {
  return z.predmety.map((_, k) => String(z.stolbec.indexOf(k) + 1)).join('');
}

/* ── Однозначность ────────────────────────────────────────────── */

const peresekayutsya = (a: Predmet, b: Predmet): boolean => {
  const [a1, a2] = diapazon(a);
  const [b1, b2] = diapazon(b);
  return a.vel === b.vel && a1 <= b2 && b1 <= a2;
};

/** Все перестановки 0..n−1. */
function perestanovki(n: number): number[][] {
  if (n === 0) return [[]];
  return perestanovki(n - 1).flatMap((r) =>
    Array.from({ length: n }, (_, i) => [...r.slice(0, i), n - 1, ...r.slice(i)]),
  );
}

/**
 * Соответствия, при которых каждое значение лежит в диапазоне своего
 * предмета (и в той же величине). Ответ — цифры для А–Г.
 */
function podhodyashchie(z: Zadacha2): string[] {
  const vse = perestanovki(4);
  const out: string[] = [];
  for (const perm of vse) {
    /* perm[k] — позиция в столбце значений, которую получает предмет k. */
    const goditsya = z.predmety.every((pr, k) => {
      const nomerPredmeta = z.stolbec[perm[k] ?? -1];
      const zap = z.zapisi[nomerPredmeta ?? -1];
      if (zap === undefined) return false;
      if (EDINICY[zap[1]].vel !== pr.vel) return false;
      const [lo, hi] = diapazon(pr);
      const x = znachenie(zap);
      return x >= lo * (1 - 1e-9) && x <= hi * (1 + 1e-9);
    });
    if (goditsya) out.push(perm.map((pos) => String(pos + 1)).join(''));
  }
  return out;
}

/* ── Генерация ────────────────────────────────────────────────── */

/** Перемешать номера 0–3 так, чтобы порядок не совпал с исходным. */
function peremeshat(rng: { sample<T>(a: readonly T[], n: number): T[] }): number[] {
  return podobrat(
    () => rng.sample([0, 1, 2, 3], 4),
    (s) => s.some((x, i) => x !== i),
  );
}

interface Vybor {
  /** Какие величины можно брать; один элемент — все предметы одной величины. */
  velichiny: readonly Velichina[];
  /** Все четыре — разных величин. */
  raznye?: boolean;
  /** Числа без единиц упорядочены не так, как значения (ловушка). */
  lovushka?: boolean;
}

function sgenerirovat(rng: Parameters<Prototip['generate']>[0], v: Vybor): Params {
  return podobrat(
    () => {
      let idx: number[];
      if (v.raznye === true) {
        const vel = rng.sample(v.velichiny, 4);
        idx = vel.map((x) => {
          const svoi = PREDMETY.map((pr, i) => [pr, i] as const).filter(([pr]) => pr.vel === x);
          return rng.pick(svoi)[1];
        });
      } else {
        const vel = rng.pick(v.velichiny);
        const svoi = PREDMETY.map((pr, i) => [pr, i] as const)
          .filter(([pr]) => pr.vel === vel)
          .map(([, i]) => i);
        idx = rng.sample(svoi, 4);
      }
      const z = idx.map((i) => rng.int(0, (PREDMETY[i]?.zapisi.length ?? 1) - 1));
      return { i: idx, z, s: peremeshat(rng) };
    },
    (params) => {
      const zd = prochitat(params);
      const { predmety } = zd;
      for (let a = 0; a < 4; a += 1)
        for (let b = a + 1; b < 4; b += 1) {
          const pa = predmety[a];
          const pb = predmety[b];
          if (pa === undefined || pb === undefined || peresekayutsya(pa, pb)) return false;
        }
      if (v.raznye !== true) {
        const x = zd.zapisi.map(znachenie).sort((a, b) => a - b);
        for (let k = 1; k < 4; k += 1)
          if ((x[k] ?? 0) < (x[k - 1] ?? 0) * MIN_RAZNICA) return false;
      }
      if (v.lovushka === true && naivnyyOtvet(zd) === otvetIz(zd)) return false;
      return podhodyashchie(zd).length === 1;
    },
  );
}

/**
 * Ответ того, кто сравнивает числа и не смотрит на единицы: самое
 * большое число — самому большому предмету.
 */
function naivnyyOtvet(z: Zadacha2): string {
  const poPredmetam = [0, 1, 2, 3].sort(
    (a, b) => znachenie(z.zapisi[a] ?? ['0', 'г']) - znachenie(z.zapisi[b] ?? ['0', 'г']),
  );
  const chislo = (k: number) =>
    Number((z.zapisi[k]?.[0] ?? '0').replace(/\s/g, '').replace(',', '.').split('·')[0]);
  const poChislam = [0, 1, 2, 3].sort((a, b) => chislo(a) - chislo(b));
  /* Предмет poPredmetam[r] получает значение предмета poChislam[r]. */
  return [0, 1, 2, 3]
    .map((k) => {
      const r = poPredmetam.indexOf(k);
      return String(z.stolbec.indexOf(poChislam[r] ?? 0) + 1);
    })
    .join('');
}

/* ── Условие и разбор ─────────────────────────────────────────── */

function tablica(z: Zadacha2): string {
  const stroki = BUKVY.map((b, k) => {
    const pr = z.predmety[k];
    const zap = z.zapisi[z.stolbec[k] ?? 0];
    if (pr === undefined || zap === undefined) throw new Error('нет строки таблицы');
    return `<tr><td>${b})&nbsp;${pr.nazvanie}</td><td>${k + 1})&nbsp;${zapisHtml(zap)}</td></tr>`;
  }).join('');
  return `<table class="baza-sootv"><thead><tr><th>Величины</th><th>Значения</th></tr></thead><tbody>${stroki}</tbody></table>`;
}

/** Число в записи для разбора: 0.25 → «0,25», без хвоста плавающей точки. */
function chisloTekst(x: number): string {
  const s = Number(x.toPrecision(10)).toString();
  if (s.includes('e')) return s;
  const [t = '', d] = s.split('.');
  const kl = t.length > 4 ? t.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : t;
  return d === undefined ? kl : `${kl},${d}`;
}

/** Пояснение сравнения соседних значений в разных единицах: «250 мг = 0,25 г». */
function perevod(a: Zapis, b: Zapis): string | null {
  if (a[1] === b[1] || a[0].includes('·') || b[0].includes('·')) return null;
  const ka = EDINICY[a[1]].k;
  const kb = EDINICY[b[1]].k;
  if (kb / ka > 1000 || ka / kb > 1000) return null;
  /* Запись перевода — короткая: не больше четырёх знаков после запятой. */
  const chisto = (x: number): boolean => Math.abs(x * 1e4 - Math.round(x * 1e4)) < 1e-6;
  const x = znachenie(a) / kb;
  if (chisto(x)) return `${zapisTekst(a)} $=$ ${chisloTekst(x)} ${b[1]}`;
  const y = znachenie(b) / ka;
  if (chisto(y)) return `${zapisTekst(b)} $=$ ${chisloTekst(y)} ${a[1]}`;
  return null;
}

function resheno(z: Zadacha2, sdvig: number, raznye: boolean): Resheno {
  const otvet = otvetIz(z);
  const poRostu = [0, 1, 2, 3].sort(
    (a, b) => znachenie(z.zapisi[a] ?? ['0', 'г']) - znachenie(z.zapisi[b] ?? ['0', 'г']),
  );
  const zap = (k: number): Zapis => z.zapisi[k] ?? ['0', 'г'];
  const pr = (k: number): Predmet => z.predmety[k] ?? (PREDMETY[0] as Predmet);
  const sopostavlenie = BUKVY.map((b, k) => `${b} — ${z.stolbec.indexOf(k) + 1}`).join(', ');
  const samyy = poRostu[3] ?? 0;
  const nomerZnach = (k: number) => z.stolbec.indexOf(k) + 1;

  if (raznye) {
    return {
      otvet,
      etapy: [
        etap(
          'Смотрим на единицы',
          'Каждое значение подходит только к величине со своей единицей:',
          ...[0, 1, 2, 3].map(
            (k) =>
              `${nomerZnach(k)}) ${zapisTekst(zap(k))} — ${VELICHINY[pr(k).vel].nazvanie}: ${pr(k).nazvanie}.`,
          ),
        ),
        etap('Сопоставляем', `${sopostavlenie}.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          `Какой величине может соответствовать значение «${zapisTekst(zap(0))}»?`,
          VELICHINY[pr(0).vel].nazvanie,
          [pr(1), pr(2), pr(3)].map((x) => VELICHINY[x.vel].nazvanie),
          sdvig,
          'Величину выдаёт единица измерения.',
        ),
        vopros(
          `Какое значение подходит к «${BUKVY[1]}) ${pr(1).nazvanie}»?`,
          `${nomerZnach(1)}) ${zapisTekst(zap(1))}`,
          [0, 2, 3].map((k) => `${nomerZnach(k)}) ${zapisTekst(zap(k))}`),
          sdvig + 1,
        ),
      ],
    };
  }

  const cepochka = poRostu.map((k) => zapisTekst(zap(k))).join(' $<$ ');
  const perevody = [0, 1, 2]
    .map((r) => perevod(zap(poRostu[r] ?? 0), zap(poRostu[r + 1] ?? 0)))
    .filter((s): s is string => s !== null);
  const vel = VELICHINY[pr(0).vel];
  const chislo = (k: number) =>
    Number(zap(k)[0].replace(/\s/g, '').replace(',', '.').split('·')[0]);
  const poChislu = [0, 1, 2, 3].sort((a, b) => chislo(b) - chislo(a))[0] ?? 0;

  return {
    otvet,
    etapy: [
      etap(
        'Упорядочиваем значения',
        ...(perevody.length === 0
          ? []
          : [`Где единицы разные, переводим: ${perevody.join('; ')}.`]),
        `От меньшего к большему: ${cepochka}.`,
      ),
      etap(
        'Упорядочиваем величины',
        'По здравому смыслу, от меньшего к большему:',
        ...poRostu.map((k, r) => `${r + 1}. ${pr(k).nazvanie}.`),
      ),
      etap(
        'Сопоставляем по порядку',
        'Самому маленькому — наименьшее значение, самому большому — наибольшее.',
        `${sopostavlenie}.`,
        otvetStroka(otvet),
      ),
    ],
    hints: [
      vopros(
        'Какое из значений наибольшее?',
        zapisTekst(zap(samyy)),
        [poChislu, ...[0, 1, 2, 3]].map((k) => zapisTekst(zap(k))),
        sdvig,
        'Сравнивай не числа, а величины: сначала посмотри на единицы.',
      ),
      vopros(
        `Какая величина из первого столбца самая большая (${vel.nazvanie})?`,
        pr(samyy).nazvanie,
        [0, 1, 2, 3].filter((k) => k !== samyy).map((k) => pr(k).nazvanie),
        sdvig + 2,
      ),
      vopros(
        `Какое значение подходит к «${BUKVY[samyy]}) ${pr(samyy).nazvanie}»?`,
        `${nomerZnach(samyy)}) ${zapisTekst(zap(samyy))}`,
        [0, 1, 2, 3]
          .filter((k) => k !== samyy)
          .map((k) => `${nomerZnach(k)}) ${zapisTekst(zap(k))}`),
        sdvig + 1,
        'Самому большому — наибольшее значение.',
      ),
    ],
  };
}

/* ── Прототипы ────────────────────────────────────────────────── */

function prototip(o: {
  id: string;
  gruppa: string;
  title: string;
  zadach: number;
  vybor: Vybor;
}): Prototip {
  const raznye = o.vybor.raznye === true;
  return {
    id: o.id,
    gruppa: o.gruppa,
    title: o.title,
    tip: 'cifry',
    zadach: o.zadach,
    generate: (rng) => sgenerirovat(rng, o.vybor),
    text: () => USLOVIE_02,
    risunok: (p) => tablica(prochitat(p)),
    solve: (p) => {
      const z = prochitat(p);
      const sdvig = spisok(p, 'i').reduce((a, b) => a + b, 0) + (spisok(p, 's')[0] ?? 0);
      return resheno(z, sdvig, raznye);
    },
    proverka: (p) => {
      const vse = podhodyashchie(prochitat(p));
      if (vse.length !== 1) throw new Error(`соответствий ${vse.length}, а нужно одно`);
      return vse[0] ?? '';
    },
  };
}

export const PROTOTIPY_02: Prototip[] = [
  prototip({ id: 'P01', gruppa: 'A', title: 'Масса', zadach: 30, vybor: { velichiny: ['massa'] } }),
  prototip({
    id: 'P02',
    gruppa: 'A',
    title: 'Длина, высота, расстояние',
    zadach: 30,
    vybor: { velichiny: ['dlina'] },
  }),
  prototip({
    id: 'P03',
    gruppa: 'B',
    title: 'Площадь',
    zadach: 30,
    vybor: { velichiny: ['ploshchad'] },
  }),
  prototip({ id: 'P04', gruppa: 'B', title: 'Объём', zadach: 30, vybor: { velichiny: ['obem'] } }),
  prototip({
    id: 'P05',
    gruppa: 'C',
    title: 'Время',
    zadach: 30,
    vybor: { velichiny: ['vremya'] },
  }),
  prototip({
    id: 'P06',
    gruppa: 'D',
    title: 'Разные величины',
    zadach: 30,
    vybor: { velichiny: ['massa', 'dlina', 'ploshchad', 'obem', 'vremya'], raznye: true },
  }),
  prototip({
    id: 'P07',
    gruppa: 'D',
    title: 'Числа обманывают: смотри на единицы',
    zadach: 30,
    vybor: { velichiny: ['massa', 'dlina', 'ploshchad', 'obem', 'vremya'], lovushka: true },
  }),
];

/** Для опорных задач и проверок. */
export { podhodyashchie, prochitat };
