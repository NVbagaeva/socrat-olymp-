/**
 * База, №6, группа A: выбор строк таблицы по условиям — магазины,
 * поезда, ручная кладь и багаж, грамоты, факультеты, интернет-магазин,
 * гостиница. Таблицы — случайные, условия подобраны так, чтобы
 * подходило несколько строк, а очевидный «самый дешёвый» вариант не
 * проходил по условию.
 */

import { etap, num, otvetStroka, podobrat, spisok, syuzhet, vopros } from '../kirpichi';
import { blokSootv } from '../sootvetstvie';
import type { Params, Prototip } from '../types';
import { bl, ch, cht, dlit, tabl, vremya } from './obshchee';

const NOMERA_POSLE =
  'В ответе укажите номера всех выбранных вариантов без пробелов, запятых и других дополнительных символов.';

/** Номера (с единицы) строк, где верно условие. */
const nomeraGde = (n: number, f: (i: number) => boolean): number[] =>
  Array.from({ length: n }, (_, i) => i)
    .filter(f)
    .map((i) => i + 1);

/* ── P01. Ближний магазин, наименьшая цена ─────────────────────── */

const TOVARY_01 = [
  { im: 'пылесос', vin: 'пылесос', rod: 'пылесоса', ot: 3500, do: 5200 },
  { im: 'утюг', vin: 'утюг', rod: 'утюга', ot: 1800, do: 3200 },
  { im: 'электрический чайник', vin: 'чайник', rod: 'чайника', ot: 1200, do: 2600 },
  { im: 'блендер', vin: 'блендер', rod: 'блендера', ot: 2500, do: 4200 },
  {
    im: 'микроволновая печь',
    vin: 'микроволновую печь',
    rod: 'микроволновой печи',
    ot: 5200,
    do: 7400,
  },
] as const;

export const P01_06: Prototip = {
  id: 'P01',
  gruppa: 'A',
  title: 'Ближний магазин и наименьшая цена',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const v = rng.int(0, TOVARY_01.length - 1);
        const t = TOVARY_01[v] ?? TOVARY_01[0];
        const c = Array.from({ length: 6 }, () => rng.int(t.ot, t.do));
        const d = Array.from({ length: 6 }, () => rng.int(3, 25));
        const l = rng.int(8, 18);
        return { v, c, d, l } as Params;
      },
      (p) => {
        const c = spisok(p, 'c');
        const d = spisok(p, 'd');
        const l = num(p, 'l');
        const ok = c.filter((_, i) => (d[i] ?? 0) <= l);
        const minVse = Math.min(...c);
        return new Set(c).size === 6 && ok.length >= 2 && ok.length <= 4 && !ok.includes(minVse);
      },
    );
  },
  text(p) {
    const t = syuzhet(TOVARY_01, p);
    return `Алексею нужен ${t.im}. В таблице показано $6$ предложений от разных магазинов и их удалённость от дома Алексея. Алексей хочет купить ${t.vin} в магазине, который находится не дальше $${cht(num(p, 'l'), 10)}$ км от него. Найдите наименьшую стоимость ${t.rod} в магазинах (из представленных), удовлетворяющих данному условию. Ответ дайте в рублях.`;
  },
  risunok(p) {
    const t = syuzhet(TOVARY_01, p);
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    return tabl(
      ['Номер магазина', `Стоимость ${t.rod} (руб.)`, 'Удалённость от Алексея (км)'],
      c.map((x, i) => [String(i + 1), ch(x), ch(d[i] ?? 0, 10)]),
    );
  },
  solve(p) {
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    const l = num(p, 'l');
    const ok = nomeraGde(6, (i) => (d[i] ?? 0) <= l);
    const cena = Math.min(...ok.map((k) => c[k - 1] ?? 0));
    const otvet = bl(cena);
    return {
      otvet,
      etapy: [
        etap(
          'Отбираем магазины',
          `Подходят магазины не дальше $${cht(l, 10)}$ км: ${ok.map((k) => `магазин ${k} ($${cht(d[k - 1] ?? 0, 10)}$ км)`).join(', ')}.`,
          `Самый дешёвый в таблице — за $${cht(Math.min(...c))}$ руб., но он дальше, чем нужно.`,
        ),
        etap(
          'Выбираем наименьшую цену',
          `Цены подходящих: ${ok.map((k) => `$${cht(c[k - 1] ?? 0)}$`).join(', ')}.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько магазинов подходят по расстоянию?',
          String(ok.length),
          ['1', '2', '3', '4', '5'],
          l,
          `Сравни удалённость каждого магазина с $${cht(l, 10)}$ км: «не дальше» — меньше или равно.`,
        ),
        vopros(
          'Какая наименьшая цена среди подходящих магазинов?',
          `$${cht(cena)}$`,
          [`$${cht(Math.min(...c))}$`, ...ok.map((k) => `$${cht(c[k - 1] ?? 0)}$`)],
          l + 1,
          'Самый дешёвый магазин таблицы может оказаться слишком далеко.',
        ),
      ],
    };
  },
  proverka(p) {
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    const l = num(p, 'l') / 10;
    const ceny = c.filter((_, i) => (d[i] ?? 0) / 10 <= l + 1e-9).sort((a, b) => a - b);
    return bl(ceny[0] ?? 0);
  },
};

/* ── P02. Поезда: какой-нибудь один подходящий ─────────────────── */

const MARSHRUTY_02 = [
  { im: 'Минск', kuda: 'в Минск', vin: 'Минска', noch: 1 },
  { im: 'Казань', kuda: 'в Казань', vin: 'Казани', noch: 1 },
  { im: 'Пермь', kuda: 'в Пермь', vin: 'Перми', noch: 1 },
  { im: 'Самара', kuda: 'в Самару', vin: 'Самары', noch: 1 },
  { im: 'Рязань', kuda: 'в Рязань', vin: 'Рязани', noch: 0 },
  { im: 'Тверь', kuda: 'в Тверь', vin: 'Твери', noch: 0 },
  { im: 'Владимир', kuda: 'во Владимир', vin: 'Владимира', noch: 0 },
] as const;

const IMENA_02 = ['Вадиму Алексеевичу', 'Ольге Сергеевне', 'Игорю Петровичу', 'Марине Олеговне'];

interface Poezda {
  ot: number[];
  put: number[];
  cena: number[];
}

function poezda(p: Params): Poezda {
  return { ot: spisok(p, 'ot'), put: spisok(p, 'put'), cena: spisok(p, 'cena') };
}

/** Подходит ли поезд i: прибытие (в минутах от полуночи дня прибытия), путь, цена. */
function podhodit02(p: Params, i: number): { prib: number; ok: boolean; pochemu: string } {
  const { ot, put, cena } = poezda(p);
  const t = num(p, 't');
  const neRanshe = num(p, 'r') === 1;
  const h = num(p, 'h');
  const c = num(p, 'c');
  const prib = ((ot[i] ?? 0) + (put[i] ?? 0)) % 1440;
  const okT = neRanshe ? prib >= t : prib <= t;
  const okH = (put[i] ?? 0) <= h * 60;
  const okC = (cena[i] ?? 0) <= c;
  const pochemu = !okT
    ? `прибывает в ${vremya(prib)} — ${neRanshe ? 'раньше' : 'позже'} ${vremya(t)}`
    : !okH
      ? `в пути ${dlit(put[i] ?? 0)} — больше ${h} ч`
      : !okC
        ? `билет ${ch(cena[i] ?? 0)} руб. — дороже ${ch(c)} руб.`
        : `прибывает в ${vremya(prib)}, в пути ${dlit(put[i] ?? 0)}, билет ${ch(cena[i] ?? 0)} руб. — подходит`;
  return { prib, ok: okT && okH && okC, pochemu };
}

const podhodyashchie02 = (p: Params): number[] => nomeraGde(7, (i) => podhodit02(p, i).ok);

export const P02_06: Prototip = {
  id: 'P02',
  gruppa: 'A',
  title: 'Поезд по расписанию: время, путь, цена',
  tip: 'lyuboe',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const v = rng.int(0, MARSHRUTY_02.length - 1);
        const noch = MARSHRUTY_02[v]?.noch === 1;
        const baza = rng.int(noch ? 9 : 2, noch ? 11 : 3) * 60;
        const ot = Array.from({ length: 7 }, () =>
          noch ? rng.int(13 * 12, 23 * 12) * 5 : rng.int(5 * 12, 17 * 12) * 5,
        ).sort((a, b) => a - b);
        const put = ot.map(() => baza + rng.int(-12, 18) * 5);
        const urovni = noch ? [2190, 2242, 2294, 2544, 2380] : [490, 560, 640, 720, 690];
        const cena = ot.map(() => rng.pick(urovni));
        const prib = ot.map((x, i) => (x + (put[i] ?? 0)) % 1440);
        const r = rng.int(0, 1);
        const t = rng.pick(prib) + (r === 1 ? -rng.int(0, 6) * 5 : rng.int(0, 6) * 5);
        const h = Math.round(baza / 60) + rng.int(-1, 0);
        const c = rng.pick(urovni.slice(1, 4));
        return {
          v,
          i: rng.int(0, IMENA_02.length - 1),
          ot,
          put,
          cena,
          r,
          t: Math.round(t / 30) * 30,
          h,
          c,
        } as Params;
      },
      (p) => {
        const ok = podhodyashchie02(p);
        const ot = spisok(p, 'ot');
        const noch = MARSHRUTY_02[num(p, 'v')]?.noch === 1;
        /* Ночной поезд прибывает на следующие сутки, дневной — в тот же день. */
        const vernyeSutki = ot.every((x, i) => {
          const konec = x + (spisok(p, 'put')[i] ?? 0);
          return noch ? konec >= 1440 && konec < 2880 : konec < 1440;
        });
        return vernyeSutki && new Set(ot).size === 7 && ok.length >= 1 && ok.length <= 2;
      },
    );
  },
  text(p) {
    const m = syuzhet(MARSHRUTY_02, p);
    const kto = syuzhet(IMENA_02, p, 'i');
    const kogda = num(p, 'r') === 1 ? 'не раньше' : 'не позже';
    return `Расписание поездов Москва — ${m.im} и стоимость билетов представлены в таблице. ${kto} нужно доехать до ${m.vin} из Москвы поездом. При этом необходимо приехать ${m.kuda} ${kogda} ${vremya(num(p, 't'))}, в пути провести не более $${num(p, 'h')}$ ч и потратить на билет не больше $${cht(num(p, 'c'))}$ руб. В ответе укажите какой-нибудь один номер подходящего поезда.`;
  },
  risunok(p) {
    const { ot, put, cena } = poezda(p);
    const noch = syuzhet(MARSHRUTY_02, p).noch === 1;
    return tabl(
      [
        'Номер поезда',
        'Время отправления',
        noch ? 'Время прибытия (на следующие сутки)' : 'Время прибытия',
        'Стоимость билета (руб.)',
      ],
      ot.map((x, i) => [String(i + 1), vremya(x), vremya(x + (put[i] ?? 0)), ch(cena[i] ?? 0)]),
    );
  },
  solve(p) {
    const ok = podhodyashchie02(p);
    const otvet = String(ok[0] ?? 1);
    const noch = syuzhet(MARSHRUTY_02, p).noch === 1;
    return {
      otvet,
      dopustimye: ok.map(String),
      etapy: [
        etap(
          'Время в пути',
          noch
            ? 'Поезд прибывает на следующие сутки: время в пути = (24 ч − время отправления) + время прибытия.'
            : 'Время в пути = время прибытия − время отправления.',
        ),
        etap(
          'Проверяем каждый поезд',
          ...Array.from({ length: 7 }, (_, i) => `Поезд ${i + 1}: ${podhodit02(p, i).pochemu}.`),
          `Подходит: ${ok.map((k) => `$${k}$`).join(' или ')}. ${otvetStroka(otvet)}`,
        ),
      ],
      hints: [
        vopros(
          'Сколько времени в пути поезд 1?',
          dlit(spisok(p, 'put')[0] ?? 0),
          [
            dlit((spisok(p, 'put')[0] ?? 0) + 60),
            dlit((spisok(p, 'put')[0] ?? 0) - 60),
            dlit(1440 - (spisok(p, 'put')[0] ?? 0)),
          ],
          num(p, 'h'),
          noch
            ? 'До полуночи и после полуночи — складываем.'
            : 'Из времени прибытия вычти время отправления.',
        ),
        vopros(
          'Какой поезд подходит по всем трём условиям?',
          `Поезд ${otvet}`,
          Array.from({ length: 7 }, (_, i) => `Поезд ${i + 1}`).filter(
            (s) => !ok.slice(1).some((k) => s === `Поезд ${k}`),
          ),
          num(p, 't'),
          'Проверяй условия по очереди: время прибытия, время в пути, цена.',
        ),
      ],
    };
  },
  proverka(p) {
    const ot = spisok(p, 'ot');
    const put = spisok(p, 'put');
    const cena = spisok(p, 'cena');
    const t = num(p, 't');
    const verno = ot.findIndex((x, i) => {
      const prib = x + (put[i] ?? 0) - (MARSHRUTY_02[num(p, 'v')]?.noch === 1 ? 1440 : 0);
      const vremyaOk = num(p, 'r') === 1 ? prib >= t : prib <= t;
      return vremyaOk && (put[i] ?? 0) / 60 <= num(p, 'h') && (cena[i] ?? 0) <= num(p, 'c');
    });
    return String(verno + 1);
  },
};

/* ── P03. Ручная кладь: все подходящие сумки ───────────────────── */

export const P03_06: Prototip = {
  id: 'P03',
  gruppa: 'A',
  title: 'Ручная кладь: размеры и масса',
  tip: 'nomera',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const lim = [rng.int(50, 56), rng.int(36, 40), rng.int(18, 22), rng.int(8, 10) * 10];
        const r = (a: number) => a + rng.int(-10, 8);
        const sumki = Array.from({ length: 6 }, () => [
          r(lim[0] ?? 55),
          rng.int((lim[1] ?? 40) - 8, (lim[1] ?? 40) + 6),
          rng.int((lim[2] ?? 20) - 5, (lim[2] ?? 20) + 5),
          rng.int((lim[3] ?? 100) - 50, (lim[3] ?? 100) + 20),
        ]);
        return { lim, s: sumki.flat() } as Params;
      },
      (p) => {
        const ok = podhodyat03(p);
        return ok.length >= 1 && ok.length <= 3;
      },
    );
  },
  text(p) {
    const [l, h, w, m] = spisok(p, 'lim');
    return `В таблице приведены данные о шести сумках. По правилам авиакомпании в ручную кладь может быть взята сумка, размеры которой не превышают $${l}$ см в длину, $${h}$ см в высоту, $${w}$ см в ширину и масса которой не превышает $${cht(m ?? 0, 10)}$ кг. Какие сумки можно взять в ручную кладь по правилам этой авиакомпании? ${NOMERA_POSLE}`;
  },
  risunok(p) {
    const s = spisok(p, 's');
    return tabl(
      ['Номер сумки', 'Длина (см)', 'Высота (см)', 'Ширина (см)', 'Масса (кг)'],
      Array.from({ length: 6 }, (_, i) => [
        String(i + 1),
        String(s[i * 4]),
        String(s[i * 4 + 1]),
        String(s[i * 4 + 2]),
        ch(s[i * 4 + 3] ?? 0, 10),
      ]),
    );
  },
  solve(p) {
    const ok = podhodyat03(p);
    const otvet = ok.join('');
    return {
      otvet,
      etapy: [
        etap(
          'Проверяем каждую сумку',
          ...Array.from({ length: 6 }, (_, i) => `Сумка ${i + 1}: ${pochemu03(p, i)}.`),
        ),
        etap(
          'Записываем номера',
          `Подходят сумки ${ok.map((k) => `$${k}$`).join(', ')}. ${otvetStroka(otvet)}`,
        ),
      ],
      hints: [
        vopros(
          'Подходит ли сумка 1?',
          ok.includes(1) ? 'да' : 'нет',
          ['да', 'нет'],
          spisok(p, 's')[0] ?? 0,
          'Сравни каждый из четырёх параметров с ограничением; хватит одного превышения, чтобы сумка не подошла.',
        ),
        vopros(
          'Сколько сумок подходит?',
          String(ok.length),
          ['1', '2', '3', '4'],
          spisok(p, 's')[1] ?? 0,
          '«Не превышает» — меньше или равно.',
        ),
      ],
    };
  },
  proverka(p) {
    const s = spisok(p, 's');
    const lim = spisok(p, 'lim');
    let otvet = '';
    for (let i = 0; i < 6; i += 1) {
      const sumka = s.slice(i * 4, i * 4 + 4);
      if (sumka.every((x, j) => x - (lim[j] ?? 0) <= 0)) otvet += String(i + 1);
    }
    return otvet;
  },
};

const PARAM_03 = ['длина', 'высота', 'ширина', 'масса'];

function podhodyat03(p: Params): number[] {
  return nomeraGde(6, (i) => pochemu03(p, i) === 'подходит');
}

function pochemu03(p: Params, i: number): string {
  const s = spisok(p, 's');
  const lim = spisok(p, 'lim');
  for (let j = 0; j < 4; j += 1) {
    const x = s[i * 4 + j] ?? 0;
    const l = lim[j] ?? 0;
    if (x > l) {
      const ed = j === 3 ? 'кг' : 'см';
      return `${PARAM_03[j]} $${j === 3 ? cht(x, 10) : x}$ ${ed} больше $${j === 3 ? cht(l, 10) : l}$ ${ed}`;
    }
  }
  return 'подходит';
}

/* ── P04. Багаж: сумма измерений и масса ───────────────────────── */

export const P04_06: Prototip = {
  id: 'P04',
  gruppa: 'A',
  title: 'Багаж: сумма трёх измерений и масса',
  tip: 'nomera',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const S = rng.pick([158, 175, 203, 190]);
        const M = rng.pick([20, 23, 25, 32]) * 2;
        const ch4 = Array.from({ length: 6 }, () => {
          const sum = S + rng.int(-25, 20);
          const l = Math.round(sum * (0.4 + rng.int(-3, 3) / 100));
          const h = Math.round(sum * (0.33 + rng.int(-3, 3) / 100));
          return [l, h, sum - l - h, M + rng.int(-6, 4)];
        });
        return { S, M, s: ch4.flat() } as Params;
      },
      (p) => {
        const ok = podhodyat04(p);
        return ok.length >= 1 && ok.length <= 3;
      },
    );
  },
  text(p) {
    return `В таблице приведены данные о шести чемоданах. По правилам авиакомпании сумма трёх измерений (длина, высота, ширина) чемодана, сдаваемого в багаж, не должна превышать $${num(p, 'S')}$ см, а масса не должна быть больше $${cht(num(p, 'M'), 2)}$ кг. Какие чемоданы можно сдать в багаж по правилам этой авиакомпании? ${NOMERA_POSLE}`;
  },
  risunok(p) {
    const s = spisok(p, 's');
    return tabl(
      ['Номер чемодана', 'Длина (см)', 'Высота (см)', 'Ширина (см)', 'Масса (кг)'],
      Array.from({ length: 6 }, (_, i) => [
        String(i + 1),
        String(s[i * 4]),
        String(s[i * 4 + 1]),
        String(s[i * 4 + 2]),
        ch(s[i * 4 + 3] ?? 0, 2),
      ]),
    );
  },
  solve(p) {
    const s = spisok(p, 's');
    const S = num(p, 'S');
    const M = num(p, 'M');
    const ok = podhodyat04(p);
    const otvet = ok.join('');
    const stroka = (i: number) => {
      const [l = 0, h = 0, w = 0, m = 0] = s.slice(i * 4, i * 4 + 4);
      const sum = l + h + w;
      const pr =
        sum > S
          ? `больше $${S}$ — не подходит`
          : m > M
            ? `не больше $${S}$, но масса $${cht(m, 2)}$ кг больше $${cht(M, 2)}$ кг — не подходит`
            : 'подходит';
      return `Чемодан ${i + 1}: $${l} + ${h} + ${w} = ${sum}$ см, ${pr}.`;
    };
    return {
      otvet,
      etapy: [
        etap(
          'Складываем три измерения и смотрим массу',
          ...Array.from({ length: 6 }, (_, i) => stroka(i)),
        ),
        etap(
          'Записываем номера',
          `Подходят чемоданы ${ok.map((k) => `$${k}$`).join(', ')}. ${otvetStroka(otvet)}`,
        ),
      ],
      hints: [
        vopros(
          'Чему равна сумма трёх измерений чемодана 1?',
          `$${(s[0] ?? 0) + (s[1] ?? 0) + (s[2] ?? 0)}$ см`,
          [
            `$${(s[0] ?? 0) + (s[1] ?? 0)}$ см`,
            `$${(s[0] ?? 0) * 2}$ см`,
            `$${(s[0] ?? 0) + (s[1] ?? 0) + (s[2] ?? 0) + 10}$ см`,
          ],
          S,
          'Сложи длину, высоту и ширину.',
        ),
        vopros(
          'Сколько чемоданов подходит?',
          String(ok.length),
          ['1', '2', '3', '4'],
          M,
          'Проверь оба условия: сумму измерений и массу.',
        ),
      ],
    };
  },
  proverka(p) {
    const s = spisok(p, 's');
    return Array.from({ length: 6 }, (_, i) => s.slice(i * 4, i * 4 + 4))
      .map((c, i) =>
        (c[0] ?? 0) + (c[1] ?? 0) + (c[2] ?? 0) <= num(p, 'S') && (c[3] ?? 0) / 2 <= num(p, 'M') / 2
          ? String(i + 1)
          : '',
      )
      .join('');
  },
};

function podhodyat04(p: Params): number[] {
  const s = spisok(p, 's');
  return nomeraGde(6, (i) => {
    const [l = 0, h = 0, w = 0, m = 0] = s.slice(i * 4, i * 4 + 4);
    return l + h + w <= num(p, 'S') && m <= num(p, 'M');
  });
}

/* ── P05. Похвальные грамоты ───────────────────────────────────── */

const PREDMETY_05: readonly (readonly [string, string, string])[] = [
  ['физике', 'химии', 'физика'],
  ['математике', 'обществознанию', 'математика'],
  ['географии', 'биологии', 'география'],
  ['русскому языку', 'биологии', 'русский язык'],
  ['истории', 'литературе', 'история'],
  ['информатике', 'физике', 'информатика'],
];

export const P05_06: Prototip = {
  id: 'P05',
  gruppa: 'A',
  title: 'Похвальные грамоты по двум олимпиадам',
  tip: 'nomera',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const S = rng.pick([110, 120, 130, 140, 150]);
        const T = rng.pick([60, 65, 70, 75, 80]);
        const a = Array.from({ length: 9 }, () => rng.int(35, 99));
        const b = Array.from({ length: 9 }, () => rng.int(35, 99));
        return { v: rng.int(0, PREDMETY_05.length - 1), S, T, k: rng.int(9, 11), a, b } as Params;
      },
      (p) => {
        const ok = gramoty05(p);
        const T = num(p, 'T');
        const nizhe = spisok(p, 'a').filter((x) => x < T).length;
        return ok.length >= 1 && ok.length <= 3 && nizhe >= 4;
      },
    );
  },
  text(p) {
    const [p1, p2] = syuzhet(PREDMETY_05, p);
    const klass = `${num(p, 'k')} «А»`;
    return `В таблице даны результаты олимпиад по ${p1} и ${p2} в ${klass} классе. Похвальные грамоты дают тем школьникам, у кого суммарный балл по двум олимпиадам больше $${num(p, 'S')}$ или хотя бы по одному предмету набрано не меньше $${num(p, 'T')}$ баллов. Укажите номера учащихся ${klass}, набравших меньше $${num(p, 'T')}$ баллов по ${p1} и получивших похвальные грамоты, без пробелов, запятых и других дополнительных символов.`;
  },
  risunok(p) {
    const [p1, p2] = syuzhet(PREDMETY_05, p);
    const a = spisok(p, 'a');
    const b = spisok(p, 'b');
    return tabl(
      ['Номер ученика', `Балл по ${p1}`, `Балл по ${p2}`],
      a.map((x, i) => [String(i + 1), String(x), String(b[i])]),
    );
  },
  solve(p) {
    const [p1, p2] = syuzhet(PREDMETY_05, p);
    const a = spisok(p, 'a');
    const b = spisok(p, 'b');
    const S = num(p, 'S');
    const T = num(p, 'T');
    const ok = gramoty05(p);
    const otvet = ok.join('');
    const kandidaty = nomeraGde(9, (i) => (a[i] ?? 0) < T);
    return {
      otvet,
      etapy: [
        etap(
          'Меньше нормы по первому предмету',
          `Меньше $${T}$ баллов по ${p1}: ученики ${kandidaty.map((k) => `$${k}$`).join(', ')}.`,
        ),
        etap(
          'Кто из них получил грамоту',
          `Грамота — если сумма больше $${S}$ или по ${p2} не меньше $${T}$.`,
          ...kandidaty.map((k) => {
            const x = a[k - 1] ?? 0;
            const y = b[k - 1] ?? 0;
            const da = x + y > S || y >= T;
            return `Ученик ${k}: $${x} + ${y} = ${x + y}$, по ${p2} $${y}$ — ${da ? 'грамота есть' : 'грамоты нет'}.`;
          }),
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          `Сколько учеников набрали меньше $${T}$ баллов по ${p1}?`,
          String(kandidaty.length),
          ['3', '4', '5', '6', '7'],
          S,
          'Сначала отбери учеников по первому условию вопроса.',
        ),
        vopros(
          `Получает ли грамоту ученик ${kandidaty[0] ?? 1}?`,
          ok.includes(kandidaty[0] ?? 1) ? 'да' : 'нет',
          ['да', 'нет'],
          T,
          'Достаточно одного из двух условий: сумма больше порога или высокий балл по второму предмету.',
        ),
      ],
    };
  },
  proverka(p) {
    const a = spisok(p, 'a');
    const b = spisok(p, 'b');
    const S = num(p, 'S');
    const T = num(p, 'T');
    return a
      .map((x, i) => {
        const y = b[i] ?? 0;
        const gramota = x + y > S || x >= T || y >= T;
        return gramota && !(x >= T) ? String(i + 1) : '';
      })
      .join('');
  },
};

function gramoty05(p: Params): number[] {
  const a = spisok(p, 'a');
  const b = spisok(p, 'b');
  const S = num(p, 'S');
  const T = num(p, 'T');
  return nomeraGde(
    9,
    (i) => (a[i] ?? 0) < T && ((a[i] ?? 0) + (b[i] ?? 0) > S || (b[i] ?? 0) >= T),
  );
}

/* ── P06. Факультеты: минимальные баллы ────────────────────────── */

const NABORY_06: readonly (readonly string[])[] = [
  ['русский язык', 'обществознание', 'история', 'английский язык'],
  ['математика (проф. ур.)', 'русский язык', 'обществознание', 'английский язык'],
  ['математика (проф. ур.)', 'русский язык', 'физика', 'информатика'],
  ['русский язык', 'литература', 'история', 'обществознание'],
];

export const P06_06: Prototip = {
  id: 'P06',
  gruppa: 'A',
  title: 'Факультеты по минимальным баллам',
  tip: 'nomera',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const ball = Array.from({ length: 4 }, () => rng.int(40, 85));
        const min = Array.from({ length: 24 }, (_, k) => {
          const b = ball[k % 4] ?? 60;
          return Math.max(22, b + rng.pick([-30, -20, -12, -6, 0, 4, 8, 15]));
        });
        return { v: rng.int(0, NABORY_06.length - 1), ball, min } as Params;
      },
      (p) => {
        const ok = fakultety06(p);
        return ok.length >= 1 && ok.length <= 3;
      },
    );
  },
  text: () =>
    `В таблице 1 приведены минимальные баллы ЕГЭ по четырём предметам, необходимые для подачи документов на факультеты 1–6. В таблице 2 приведены баллы ЕГЭ по этим предметам абитуриента В. Выберите факультеты, на которые может подавать документы абитуриент В. В ответе укажите номера всех выбранных факультетов без пробелов, запятых и других дополнительных символов.`,
  risunok(p) {
    const pr = syuzhet(NABORY_06, p);
    const min = spisok(p, 'min');
    const ball = spisok(p, 'ball');
    const t1 = tabl(
      ['Факультет', ...pr],
      Array.from({ length: 6 }, (_, i) => [
        String(i + 1),
        ...min.slice(i * 4, i * 4 + 4).map(String),
      ]),
      'Таблица 1',
    );
    const t2 = tabl(['Предмет', ...pr], [['Баллы', ...ball.map(String)]], 'Таблица 2');
    return blokSootv(t1, t2);
  },
  solve(p) {
    const pr = syuzhet(NABORY_06, p);
    const min = spisok(p, 'min');
    const ball = spisok(p, 'ball');
    const ok = fakultety06(p);
    const otvet = ok.join('');
    return {
      otvet,
      etapy: [
        etap(
          'Правило',
          'Подавать документы можно, только если по **каждому** предмету балл не ниже минимального.',
        ),
        etap(
          'Проверяем факультеты',
          ...Array.from({ length: 6 }, (_, i) => {
            const j = [0, 1, 2, 3].find((k) => (ball[k] ?? 0) < (min[i * 4 + k] ?? 0));
            return j === undefined
              ? `Факультет ${i + 1}: все баллы не ниже минимальных — подходит.`
              : `Факультет ${i + 1}: ${pr[j]} — $${ball[j]} < ${min[i * 4 + j]}$, не подходит.`;
          }),
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Подходит ли факультет 1?',
          ok.includes(1) ? 'да' : 'нет',
          ['да', 'нет'],
          ball[0] ?? 0,
          'Сравни каждый балл абитуриента с минимальным баллом факультета.',
        ),
        vopros(
          'Сколько факультетов подходит?',
          String(ok.length),
          ['1', '2', '3', '4'],
          ball[1] ?? 0,
          'Хватит одного предмета ниже минимума, чтобы факультет не подошёл.',
        ),
      ],
    };
  },
  proverka(p) {
    const min = spisok(p, 'min');
    const ball = spisok(p, 'ball');
    let s = '';
    for (let i = 1; i <= 6; i += 1) {
      if (min.slice((i - 1) * 4, i * 4).every((m, k) => (ball[k] ?? 0) - m >= 0)) s += String(i);
    }
    return s;
  },
};

function fakultety06(p: Params): number[] {
  const min = spisok(p, 'min');
  const ball = spisok(p, 'ball');
  return nomeraGde(6, (i) => [0, 1, 2, 3].every((k) => (ball[k] ?? 0) >= (min[i * 4 + k] ?? 0)));
}

/* ── P07. Интернет-магазин: рейтинг и цена с доставкой ─────────── */

const TOVARY_07 = [
  { vin: 'микроволновую печь', ot: 12000, do: 18500 },
  { vin: 'стиральную машину', ot: 21000, do: 29000 },
  { vin: 'холодильник', ot: 26000, do: 36000 },
  { vin: 'телевизор', ot: 17000, do: 25000 },
  { vin: 'посудомоечную машину', ot: 19000, do: 27000 },
] as const;

export const P07_06: Prototip = {
  id: 'P07',
  gruppa: 'A',
  title: 'Интернет-магазин: рейтинг и доставка',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const v = rng.int(0, TOVARY_07.length - 1);
        const t = TOVARY_07[v] ?? TOVARY_07[0];
        const baza = rng.int(t.ot, t.do - 2000);
        return {
          v,
          r: Array.from({ length: 6 }, () => rng.int(3, 5)),
          c: Array.from({ length: 6 }, () => baza + rng.int(-300, 1800)),
          d: Array.from({ length: 6 }, () => rng.pick([0, 0, 290, 350, 390, 400, 450, 550])),
        } as Params;
      },
      (p) => {
        const r = spisok(p, 'r');
        const itog = itog07(p);
        const ok = itog.filter((_, i) => (r[i] ?? 0) >= 4);
        const luchshiy = Math.min(...ok);
        /* Самая дешёвая покупка с доставкой — у магазина с рейтингом 3; лучший среди подходящих — один. */
        return (
          ok.length >= 3 &&
          ok.filter((x) => x === luchshiy).length === 1 &&
          Math.min(...itog) < luchshiy &&
          new Set(spisok(p, 'c')).size === 6
        );
      },
    );
  },
  text(p) {
    const t = syuzhet(TOVARY_07, p);
    return `Сергей Петрович хочет купить в интернет-магазине ${t.vin} определённой модели. В таблице показано $6$ предложений от разных интернет-магазинов. Сергей Петрович считает, что покупку нужно делать в магазине, рейтинг которого не ниже $4$. Среди магазинов, удовлетворяющих этому условию, выберите предложение с самой низкой стоимостью покупки с учётом доставки. В ответе запишите номер выбранного магазина.`;
  },
  risunok(p) {
    const r = spisok(p, 'r');
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    return tabl(
      [
        'Номер магазина',
        'Рейтинг магазина',
        'Стоимость товара (руб.)',
        'Стоимость доставки (руб.)',
      ],
      r.map((x, i) => [String(i + 1), String(x), ch(c[i] ?? 0), ch(d[i] ?? 0)]),
    );
  },
  solve(p) {
    const r = spisok(p, 'r');
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    const itog = itog07(p);
    const ok = nomeraGde(6, (i) => (r[i] ?? 0) >= 4);
    const luchshiy = ok.reduce((a, b) => ((itog[b - 1] ?? 0) < (itog[a - 1] ?? 0) ? b : a));
    const otvet = String(luchshiy);
    return {
      otvet,
      etapy: [
        etap(
          'Отбираем по рейтингу',
          `Рейтинг не ниже $4$: магазины ${ok.map((k) => `$${k}$`).join(', ')}.`,
        ),
        etap(
          'Считаем стоимость с доставкой',
          ...ok.map(
            (k) =>
              `Магазин ${k}: $${cht(c[k - 1] ?? 0)} + ${cht(d[k - 1] ?? 0)} = ${cht(itog[k - 1] ?? 0)}$.`,
          ),
          `Дешевле всего — магазин ${luchshiy}. ${otvetStroka(otvet)}`,
        ),
      ],
      hints: [
        vopros(
          'Сколько магазинов имеют рейтинг не ниже 4?',
          String(ok.length),
          ['2', '3', '4', '5', '6'],
          c[0] ?? 0,
          '«Не ниже 4» — рейтинг 4 или 5.',
        ),
        vopros(
          'Какой магазин дешевле всех с учётом доставки (среди подходящих)?',
          `Магазин ${luchshiy}`,
          Array.from({ length: 6 }, (_, i) => `Магазин ${i + 1}`),
          d[0] ?? 0,
          'Сложи цену товара и доставку, затем сравни.',
        ),
      ],
    };
  },
  proverka(p) {
    const r = spisok(p, 'r');
    const c = spisok(p, 'c');
    const d = spisok(p, 'd');
    const pary = c
      .map((x, i) => [x + (d[i] ?? 0), i + 1] as const)
      .filter(([, k]) => (r[k - 1] ?? 0) > 3);
    pary.sort((a, b) => a[0] - b[0]);
    return String(pary[0]?.[1] ?? 0);
  },
};

function itog07(p: Params): number[] {
  const c = spisok(p, 'c');
  const d = spisok(p, 'd');
  return c.map((x, i) => x + (d[i] ?? 0));
}

/* ── P08. Гостиница на несколько суток ─────────────────────────── */

const GOSTINICY = [
  '«Южная»',
  '«Уют-плюс»',
  '«Центральная»',
  '«Вокзальная»',
  '«Турист»',
  '«Эльдорадо»',
];
const SUTKI = [
  { n: 2, slovo: 'двое суток', rod: 'двух суток' },
  { n: 3, slovo: 'трое суток', rod: 'трёх суток' },
  { n: 4, slovo: 'четверо суток', rod: 'четырёх суток' },
] as const;

export const P08_06: Prototip = {
  id: 'P08',
  gruppa: 'A',
  title: 'Гостиница: условия и стоимость проживания',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => {
        const rezhim = rng.int(0, 1);
        return {
          rezhim,
          s: rng.int(0, 2),
          z: rng.int(0, 1),
          r: Array.from({ length: 6 }, () => rng.int(45, 99)),
          d: Array.from({ length: 6 }, () => rng.int(9, 36)),
          c: Array.from({ length: 6 }, () => rng.int(30, 75) * 50),
          ld: rng.int(18, 28),
          lr: rng.int(80, 88),
          lc: rng.int(64, 72) * 50,
        } as Params;
      },
      (p) => {
        const ok = podhodyat08(p);
        if (ok.length < 2 || ok.length > 4) return false;
        const r = spisok(p, 'r');
        const c = spisok(p, 'c');
        const klyuch = (i: number) => (num(p, 'rezhim') === 0 ? -(c[i] ?? 0) : (r[i] ?? 0));
        const best = Math.max(...ok.map(klyuch));
        return ok.filter((i) => klyuch(i) === best).length === 1 && new Set(r).size === 6;
      },
    );
  },
  text(p) {
    const s = SUTKI[num(p, 's')] ?? SUTKI[1];
    const kto = num(p, 'z') === 0 ? ['Дмитрий Валентинович', 'его'] : ['Любовь Игнатьевна', 'её'];
    const usl =
      num(p, 'rezhim') === 0
        ? `которая находится не далее $${cht(num(p, 'ld'), 10)}$ км от центральной площади и рейтинг которой не ниже $${cht(num(p, 'lr'), 10)}$. Среди гостиниц, удовлетворяющих этим условиям, выберите гостиницу с наименьшей ценой номера за сутки.`
        : `которая находится не далее $${cht(num(p, 'ld'), 10)}$ км от центральной площади города и цена номера не превышает $${cht(num(p, 'lc'))}$ рублей за сутки. Среди гостиниц, удовлетворяющих этим условиям, выберите гостиницу с наивысшим рейтингом.`;
    return `${kto[0]} собирается в туристическую поездку на ${s.slovo} в некоторый город. В таблице дана информация о гостиницах в этом городе со свободными номерами на время ${kto[1]} поездки. ${kto[0]} хочет остановиться в гостинице, ${usl} Сколько рублей стоит проживание в этой гостинице в течение ${s.rod}?`;
  },
  risunok(p) {
    const r = spisok(p, 'r');
    const d = spisok(p, 'd');
    const c = spisok(p, 'c');
    return tabl(
      [
        'Название гостиницы',
        'Рейтинг гостиницы',
        'Расстояние до центральной площади (км)',
        'Цена номера (руб. за сутки)',
      ],
      GOSTINICY.map((g, i) => [g, ch(r[i] ?? 0, 10), ch(d[i] ?? 0, 10), ch(c[i] ?? 0)]),
    );
  },
  solve(p) {
    const s = SUTKI[num(p, 's')] ?? SUTKI[1];
    const r = spisok(p, 'r');
    const d = spisok(p, 'd');
    const c = spisok(p, 'c');
    const ok = podhodyat08(p);
    const rezhim = num(p, 'rezhim');
    const vybor = ok.reduce((a, b) =>
      rezhim === 0 ? ((c[b] ?? 0) < (c[a] ?? 0) ? b : a) : (r[b] ?? 0) > (r[a] ?? 0) ? b : a,
    );
    const cena = c[vybor] ?? 0;
    const itog = cena * s.n;
    const otvet = bl(itog);
    const uslovie =
      rezhim === 0
        ? `расстояние не больше $${cht(num(p, 'ld'), 10)}$ км и рейтинг не ниже $${cht(num(p, 'lr'), 10)}$`
        : `расстояние не больше $${cht(num(p, 'ld'), 10)}$ км и цена не выше $${cht(num(p, 'lc'))}$ руб. за сутки`;
    return {
      otvet,
      etapy: [
        etap(
          'Отбираем гостиницы',
          `Условия: ${uslovie}.`,
          `Подходят: ${ok.map((i) => `${GOSTINICY[i]} (рейтинг $${cht(r[i] ?? 0, 10)}$, $${cht(d[i] ?? 0, 10)}$ км, $${cht(c[i] ?? 0)}$ руб.)`).join('; ')}.`,
        ),
        etap(
          'Выбираем и считаем',
          `${rezhim === 0 ? 'Самая дешёвая' : 'С наивысшим рейтингом'} — ${GOSTINICY[vybor]}: $${cht(cena)}$ руб. за сутки.`,
          `За ${s.slovo}: $${cht(cena)} \\cdot ${s.n} = ${cht(itog)}$. ${otvetStroka(otvet)}`,
        ),
      ],
      hints: [
        vopros(
          'Какая гостиница подходит под условия и выбирается?',
          GOSTINICY[vybor] ?? '',
          GOSTINICY,
          num(p, 'ld'),
          'Сначала отбрось гостиницы, которые не подходят хотя бы по одному условию.',
        ),
        vopros(
          'Сколько стоит проживание?',
          `$${cht(itog)}$ руб.`,
          [
            `$${cht(cena)}$ руб.`,
            `$${cht(cena * (s.n + 1))}$ руб.`,
            `$${cht(Math.min(...c) * s.n)}$ руб.`,
          ],
          num(p, 'lr'),
          'Цену за сутки умножь на число суток.',
        ),
      ],
    };
  },
  proverka(p) {
    const s = SUTKI[num(p, 's')] ?? SUTKI[1];
    const r = spisok(p, 'r');
    const d = spisok(p, 'd');
    const c = spisok(p, 'c');
    const gost = c
      .map((cena, i) => ({ cena, r: r[i] ?? 0, d: d[i] ?? 0 }))
      .filter((g) =>
        num(p, 'rezhim') === 0
          ? g.d <= num(p, 'ld') && g.r >= num(p, 'lr')
          : g.d <= num(p, 'ld') && g.cena <= num(p, 'lc'),
      )
      .sort((a, b) => (num(p, 'rezhim') === 0 ? a.cena - b.cena : b.r - a.r));
    return bl((gost[0]?.cena ?? 0) * s.n);
  },
};

function podhodyat08(p: Params): number[] {
  const r = spisok(p, 'r');
  const d = spisok(p, 'd');
  const c = spisok(p, 'c');
  return [0, 1, 2, 3, 4, 5].filter((i) =>
    num(p, 'rezhim') === 0
      ? (d[i] ?? 0) <= num(p, 'ld') && (r[i] ?? 0) >= num(p, 'lr')
      : (d[i] ?? 0) <= num(p, 'ld') && (c[i] ?? 0) <= num(p, 'lc'),
  );
}
