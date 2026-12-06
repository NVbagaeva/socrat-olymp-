/* Решатели главы 7 «Сравнение с суммой арифметической прогрессии».

   Везде перебираются наборы различных натуральных чисел с заданной
   суммой S. Каждое число набора не больше S, поэтому пространство
   конечно: рюкзак «0/1» по числам 1…S (каждое число берётся не больше
   одного раза) находит все достижимые количества чисел — это и есть
   полный перебор наборов, только без хранения самих наборов. Где
   наборы небольшие, они перебираются явно (разбиения на различные
   слагаемые, паросочетания карточек). */

const sum = (a) => a.reduce((s, x) => s + x, 0);
const razlichny = (a) => new Set(a).size === a.length;
const naturalnye = (a) => a.every((x) => Number.isInteger(x) && x >= 1);

/**
 * Достижимые количества: dost[s] — множество (битовая маска) количеств k,
 * при которых из чисел списка можно выбрать k различных с суммой s.
 */
function kolichestva(chisla, S) {
  const dost = Array.from({ length: S + 1 }, () => 0n);
  dost[0] = 1n;
  for (const c of chisla) {
    for (let s = S; s >= c; s--) if (dost[s - c]) dost[s] |= dost[s - c] << 1n;
  }
  const res = [];
  for (let k = 0; k < 200; k++) if ((dost[S] >> BigInt(k)) & 1n) res.push(k);
  return res;
}

/** Все разбиения S на различные натуральные слагаемые (по убыванию), колбэк на каждое. */
function razbieniya(S, f, max = S, tek = []) {
  if (S === 0) {
    f(tek);
    return;
  }
  for (let x = Math.min(S, max); x >= 1; x--) {
    tek.push(x);
    razbieniya(S - x, f, x - 1, tek);
    tek.pop();
  }
}

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const RESHATELI = {
  'm07-r': {
    proverka:
      'рюкзак по чётным и нечётным числам 1…120 отдельно: все пары (количество чётных, количество нечётных) у наборов различных чисел с суммой 120',
    reshit() {
      // чётные с суммой s: количества; нечётные с суммой 120 − s: количества
      const chet = range(1, 60).map((x) => 2 * x);
      const nechet = range(0, 59).map((x) => 2 * x + 1);
      const vozm = new Set();
      for (let s = 0; s <= 120; s++) {
        const kc = kolichestva(chet, s);
        if (!kc.includes(5)) continue;
        for (const m of kolichestva(nechet, 120 - s)) vozm.add(5 + m);
      }
      return { а: vozm.has(11), б: vozm.has(15), в: Math.max(...vozm) };
    },
    primer: {
      а: (pr) => ok_r(pr) && pr.length === 11,
      в: (pr, v) => ok_r(pr) && pr.length === v,
    },
  },

  'm07-z1': {
    proverka: 'рюкзак по числам 1…100 (и по чётным 2…100): все количества конвертов с суммой 100',
    reshit() {
      const vse = kolichestva(range(1, 100), 100);
      const chet = kolichestva(
        range(1, 50).map((x) => 2 * x),
        100,
      );
      return { а: vse.includes(13), б: vse.includes(14), в: Math.max(...chet) };
    },
    primer: {
      а: (pr) => naturalnye(pr) && razlichny(pr) && sum(pr) === 100 && pr.length === 13,
      в: (pr, v) =>
        naturalnye(pr) &&
        razlichny(pr) &&
        sum(pr) === 100 &&
        pr.every((x) => x % 2 === 0) &&
        pr.length === v,
    },
  },

  'm07-z2': {
    proverka: 'все разбиения 40 на различные слагаемые, каждое не меньше 3',
    reshit() {
      const kol = new Set();
      let minMax = Infinity;
      razbieniya(40, (r) => {
        if (r.some((x) => x < 3)) return;
        kol.add(r.length);
        if (r.length === 6) minMax = Math.min(minMax, r[0]);
      });
      return { а: kol.has(6), б: kol.has(7), в: minMax };
    },
    primer: {
      а: (pr) => ok_z2(pr) && pr.length === 6,
      в: (pr, v) => ok_z2(pr) && pr.length === 6 && Math.max(...pr) === v,
    },
  },

  'm07-z3': {
    proverka:
      'все наборы непересекающихся пар из карточек 1…14 с различными суммами не больше 17 (полный обход паросочетаний)',
    reshit() {
      let maxPar = 0;
      let est6 = false;
      let maxOst = -Infinity;
      const vsego = 105;
      const obhod = (i, ispolz, summy, pary) => {
        // i — наименьшая карточка, для которой ещё решаем: в паре с большей или нет
        while (i <= 14 && ispolz & (1 << i)) i++;
        if (i > 14) {
          maxPar = Math.max(maxPar, pary.length);
          if (pary.length === 6) {
            est6 = true;
            maxOst = Math.max(maxOst, vsego - sum(pary.map(([a, b]) => a + b)));
          }
          return;
        }
        obhod(i + 1, ispolz, summy, pary); // карточка i без пары
        for (let j = i + 1; j <= 14; j++) {
          if (ispolz & (1 << j)) continue;
          const s = i + j;
          if (s > 17 || summy.has(s)) continue;
          summy.add(s);
          pary.push([i, j]);
          obhod(i + 1, ispolz | (1 << i) | (1 << j), summy, pary);
          pary.pop();
          summy.delete(s);
        }
      };
      obhod(1, 0, new Set(), []);
      return { а: est6, б: maxPar >= 7, в: maxOst };
    },
    primer: {
      а: (pr) => ok_z3(pr) && pr.length === 6,
      в: (pr, v) => ok_z3(pr) && pr.length === 6 && 105 - sum(pr.flat()) === v,
    },
  },

  'm07-z4': {
    proverka:
      'рюкзак по числам вида 4k + 1 от 1 до 197 (и отдельно от 41 до 197): все количества чисел с суммой 200',
    reshit() {
      const chisla = range(0, 49).map((k) => 4 * k + 1);
      const kol = kolichestva(chisla, 200);
      const kolBolshe40 = kolichestva(
        chisla.filter((x) => x > 40),
        200,
      );
      return { а: kol.includes(5), б: kolBolshe40.includes(4), в: Math.max(...kol) };
    },
    primer: {
      б: (pr) => ok_z4(pr) && pr.length === 4 && pr.every((x) => x > 40),
      в: (pr, v) => ok_z4(pr) && pr.length === v,
    },
  },

  'm07-z5': {
    proverka:
      'все разбиения 100 на различные натуральные слагаемые (444 793 штуки); отбираются те, где три наибольших дают 40',
    reshit() {
      const kol = new Set();
      const lidery = new Set();
      razbieniya(100, (r) => {
        if (r.length >= 3 && r[0] + r[1] + r[2] === 40) {
          kol.add(r.length);
          lidery.add(r[0]);
        }
      });
      return { а: lidery.has(16), б: kol.has(14), в: Math.min(...kol) };
    },
    primer: {
      в: (pr, v) => ok_z5(pr) && pr.length === v,
    },
  },
};

function ok_r(pr) {
  return (
    naturalnye(pr) && razlichny(pr) && sum(pr) === 120 && pr.filter((x) => x % 2 === 0).length === 5
  );
}

function ok_z2(pr) {
  return naturalnye(pr) && razlichny(pr) && sum(pr) === 40 && pr.every((x) => x >= 3);
}

/** Пары карточек: каждая карточка 1…14 не больше одного раза, суммы различны и не больше 17. */
function ok_z3(pr) {
  const vse = pr.flat();
  const summy = pr.map(([a, b]) => a + b);
  return (
    pr.every((p) => p.length === 2) &&
    vse.every((x) => Number.isInteger(x) && x >= 1 && x <= 14) &&
    razlichny(vse) &&
    razlichny(summy) &&
    summy.every((s) => s <= 17)
  );
}

function ok_z4(pr) {
  return naturalnye(pr) && razlichny(pr) && sum(pr) === 200 && pr.every((x) => x % 4 === 1);
}

/** Количества задач у школьников: различные натуральные, всего 100, три наибольших — 40. */
function ok_z5(pr) {
  const s = [...pr].sort((a, b) => b - a);
  return naturalnye(pr) && razlichny(pr) && sum(pr) === 100 && s[0] + s[1] + s[2] === 40;
}

export default RESHATELI;
