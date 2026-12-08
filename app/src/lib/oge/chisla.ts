/**
 * Числа сюжета «Квартира»: запись по-русски и случайность с зерном.
 */

/** Число в записи бланка и текста: десятичная запятая, без хвостовых нулей. */
export function chislo(x: number): string {
  const r = Math.round(x * 1e6) / 1e6;
  const [cel, drob] = String(Math.abs(r)).split('.');
  /* Разряды — неразрывным узким пробелом с 10 000, как в задачнике. */
  const c = cel!.length > 4 ? cel!.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : cel!;
  return `${r < 0 ? '−' : ''}${c}${drob === undefined ? '' : `,${drob}`}`;
}

/** Ответ в записи бланка: «23,04», «20190» — без пробелов. */
export function otvetBlanka(x: number): string {
  return chislo(x).replace(/ /g, '').replace('−', '-');
}

/** Случайность с зерном: тот же номер варианта — те же задачи. */
export interface Sluchay {
  /** Целое от a до b включительно. */
  ot(a: number, b: number): number;
  iz<T>(spisok: readonly T[]): T;
  peremeshat<T>(spisok: readonly T[]): T[];
}

export function sluchay(zerno: number): Sluchay {
  let s = zerno >>> 0;
  const next = () => {
    /* mulberry32 */
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r: Sluchay = {
    ot: (a, b) => a + Math.floor(next() * (b - a + 1)),
    iz: (spisok) => spisok[Math.floor(next() * spisok.length)]!,
    peremeshat: (spisok) => {
      const a = [...spisok];
      for (let i = a.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    },
  };
  return r;
}

/**
 * Ответ из бланка — для показа в разборе: «20190» → «20 190» (узкий
 * пробел, как в тексте), «23,04» и «4365» (цифры задания 1) — как есть.
 */
export function pokazOtveta(otvet: string, cifry = false): string {
  return !cifry && /^\d{5,}$/.test(otvet) ? chislo(Number(otvet)) : otvet;
}
