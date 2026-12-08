/**
 * ОГЭ, задание 6: все примеры прототипов стороннего задачника 2026
 * года (три блока) с ответами из его «примеров решений».
 *
 * Задачи собраны конструкторами модели (lib/oge/vychisleniya/zadachi.ts)
 * по числам задачника; `otvetZadachnika` — ответ автора, его сверяет
 * pnpm test:oge-vychisleniya. Страница берёт отсюда пример к каждому
 * типу.
 */

import type { KodTipa } from '@/lib/oge/vychisleniya/tipy';
import {
  chislitel,
  chisloNaSkobku,
  deystvie,
  desyatichnayaDrob,
  desyatichnye,
  drobDrobey,
  drobIDesyatichnaya,
  drobSEdinicey,
  edinicaNaSummu,
  kvadratDrobi,
  nuli,
  otricatelnye,
  poryadok,
  razryady,
  skobkaMnozhitel,
  skobkaNaChislo,
  skobkaNaDrob,
  standartnyyVid,
  stepeni,
  znamenatel,
  type Chast,
  type Zadacha,
} from '@/lib/oge/vychisleniya/zadachi';

export interface PrimerZadachnika {
  /** «Блок 1, задание 1.1». */
  mesto: string;
  zadacha: Zadacha;
  /** Ответ автора в записи бланка. */
  otvetZadachnika: string;
}

/** Смешанное число: s(2, 3, 17) — 2 3/17; s(0, 3, 8) — 3/8. */
const s = (cel: number, c: number, z: number): Chast => ({ cel, c, z });

const p = (mesto: string, zadacha: Zadacha, otvetZadachnika: string): PrimerZadachnika => ({
  mesto,
  zadacha,
  otvetZadachnika,
});

export const PRIMERY: readonly PrimerZadachnika[] = [
  /* Блок 1. ФИПИ */
  p('Блок 1, задание 1.1', deystvie([2, 7], '·', [42, 5]), '2,4'),
  p('Блок 1, задание 1.2', deystvie([3, 16], ':', [5, 8]), '0,3'),
  p('Блок 1, задание 1.3', deystvie([1, 10], '-', [39, 50]), '-0,68'),
  p('Блок 1, задание 1.4', deystvie([1, 5], '+', [3, 20]), '0,35'),
  p('Блок 1, задание 2.1', desyatichnye('8,8', '+', '5,9'), '14,7'),
  p('Блок 1, задание 2.2', desyatichnye('9,2', '-', '2,4'), '6,8'),
  p('Блок 1, задание 2.3', desyatichnye('1,6', '·', '5,1'), '8,16'),
  p('Блок 1, задание 2.4', desyatichnye('6,8', '/', '1,7'), '4'),
  p('Блок 1, задание 3', znamenatel([5, 6], '-', [2, 5], 90), '39'),
  p('Блок 1, задание 4.1', edinicaNaSummu(28, '+', 12), '8,4'),
  p('Блок 1, задание 4.2', edinicaNaSummu(14, '-', 63), '18'),

  /* Блок 2. ФИПИ. Расширенная версия */
  p('Блок 2, задание 1.1', skobkaMnozhitel([1, 12], '-', [17, 15], [10, 3]), '-3,5'),
  p('Блок 2, задание 1.2', skobkaMnozhitel([7, 15], '+', [19, 30], [9, 11]), '0,9'),
  p('Блок 2, задание 1.3', skobkaMnozhitel([3, 25], '-', [2, 35], 14), '0,88'),
  p('Блок 2, задание 1.4', skobkaMnozhitel([1, 30], '+', [7, 10], 6), '4,4'),
  p('Блок 2, задание 2.1', skobkaNaChislo(s(2, 3, 17), '+', s(0, 1, 34), 17), '37,5'),
  p('Блок 2, задание 2.2', skobkaNaChislo(s(1, 1, 4), '-', s(0, 3, 19), 19), '20,75'),
  p('Блок 2, задание 2.3', chisloNaSkobku(s(4, 3, 8), s(0, 3, 8), '+', s(1, 4, 13)), '2,6'),
  p('Блок 2, задание 2.4', chisloNaSkobku(s(5, 2, 5), s(3, 1, 4), '-', s(2, 4, 5)), '12'),
  p('Блок 2, задание 3.1', desyatichnayaDrob('3,6', ['5,9', '-', '1,1']), '0,75'),
  p('Блок 2, задание 3.2', desyatichnayaDrob(['1,3', '+', '9,2'], '1,5'), '7'),
  p('Блок 2, задание 3.3', desyatichnayaDrob('28', ['17,5', '·', '0,5']), '3,2'),
  p('Блок 2, задание 3.4', desyatichnayaDrob(['5,6', '·', '0,7'], '0,8'), '4,9'),
  p('Блок 2, задание 4.1', drobSEdinicey('3,4', '-', 18), '3,6'),
  p('Блок 2, задание 4.2', drobSEdinicey('0,8', '+', 7), '0,7'),
  p('Блок 2, задание 4.3', kvadratDrobi(40, 8, 13), '-1'),
  p('Блок 2, задание 5.1', otricatelnye(1, 3, '7,1', '2,8'), '18,5'),
  p('Блок 2, задание 5.2', stepeni(-10, [{ k: '-0,4', p: 2 }, { k: '54' }]), '14'),
  p('Блок 2, задание 5.3', stepeni(-10, [{ k: '91' }, { k: '0,3', p: 3 }]), '-209'),
  p('Блок 2, задание 5.4', standartnyyVid('1,3', -2, 1, '6', -3), '0,000078'),
  p('Блок 2, задание 5.5', standartnyyVid('5', 3, 2, '11', -3), '275000'),
  p('Блок 2, задание 5.6', standartnyyVid('11', -2, 2, '15', 3), '181,5'),
  p(
    'Блок 2, задание 5.7',
    stepeni(-10, [{ k: '-0,7', p: 3 }, { k: '-9', p: 2 }, { k: '-51' }]),
    '-251',
  ),
  p('Блок 2, задание 5.8', nuli(['0,009', '9', '900000']), '72900'),
  p('Блок 2, задание 5.9', nuli(['0,2', '0,002', '200']), '0,08'),
  p(
    'Блок 2, задание 5.10',
    stepeni(-5, [{ k: '-0,1', p: 4 }, { k: '-2', p: 3 }, { k: '-16' }]),
    '171,5',
  ),
  p(
    'Блок 2, задание 5.11',
    razryady(
      [
        [7, 1],
        [9, 0],
        [8, -3],
      ],
      'znachenie',
    ),
    '79,008',
  ),

  /* Блок 3. ФИПИ. Типовые экзаменационные варианты */
  p('Блок 3, задание 1.1', skobkaNaDrob(s(0, 3, 16), '+', s(1, 1, 5), 32), '44,4'),
  p('Блок 3, задание 1.2', skobkaNaDrob(s(0, 7, 8), '-', s(2, 3, 20), 48), '-61,2'),
  p('Блок 3, задание 1.3', drobDrobey(28, '-', 35, 1, 91), '0,65'),
  p('Блок 3, задание 2.1', poryadok('5,6', '-', '3,5', '2,4'), '-2,8'),
  p('Блок 3, задание 2.2', drobIDesyatichnaya(1, [11, 13], [22, 39], '+', '4,1'), '2,6'),
  p('Блок 3, задание 2.3', drobIDesyatichnaya(2, [14, 55], [7, 33], '-', '3,52'), '-4,72'),
  p('Блок 3, задание 3.1', chislitel(1, [s(0, 1, 4), s(0, 7, 15)]), '43'),
  p('Блок 3, задание 3.2', chislitel(2, [s(3, 4, 21), s(2, 5, 14)]), '5'),
  p('Блок 3, задание 3.3', chislitel(3, [s(1, 23, 44), s(0, 16, 67)]), '4'),
  p('Блок 3, задание 3.4', chislitel(4, [s(0, 9, 16), s(2, 4, 7)]), '7'),
  p('Блок 3, задание 3.5', chislitel(5, [s(0, 5, 6), s(2, 1, 4), s(0, 2, 33)]), '32'),
  p('Блок 3, задание 3.6', chislitel(6, [s(3, 2, 5), s(0, 7, 51), s(0, 5, 21)]), '8'),
];

/** Пример к типу для страницы: заданный номер задачника или первый по порядку. */
const VYBOR: Partial<Record<KodTipa, string>> = {
  deystvie: 'Блок 1, задание 1.2',
  smeshannye: 'Блок 2, задание 2.3',
  'stepen-10': 'Блок 2, задание 5.2',
  'dve-stepeni': 'Блок 2, задание 5.7',
  'standartnyy-vid': 'Блок 2, задание 5.6',
  chislitel: 'Блок 3, задание 3.2',
};

export function primerTipa(kod: KodTipa): PrimerZadachnika {
  const mesto = VYBOR[kod];
  return (
    PRIMERY.find((x) => x.zadacha.tip === kod && (mesto === undefined || x.mesto === mesto)) ??
    PRIMERY.find((x) => x.zadacha.tip === kod)!
  );
}
