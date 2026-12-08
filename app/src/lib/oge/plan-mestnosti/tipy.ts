/**
 * ОГЭ, задания 1–5, сюжет «План местности»: модель карты.
 *
 * Карта — населённые пункты (точки), прямые шоссе и просёлочные дороги
 * между ними, ориентиры (пруд, река, конюшня…) и маршруты из пункта, где
 * живут герои, в пункт, куда они едут. Как у ФИПИ, два шоссе сходятся
 * под прямым углом, а каждая просёлочная дорога — гипотенуза
 * прямоугольного треугольника с катетами по шоссе.
 *
 * Координаты — в единицах карты: x вправо, y вниз, север — вверх. На
 * карте с клетками единица — клетка (setka км), без клеток — километр,
 * и длины шоссе даны в тексте условия (dannye). Ответы и рисунок
 * считаются из одних и тех же координат и разойтись не могут.
 */

export type TipPunkta = 'derevnya' | 'selo' | 'posyolok' | 'gorod';

export interface Punkt {
  /** Код в пределах карты. */
  id: string;
  tip: TipPunkta;
  /** Имя без слова «деревня»: «Старая», «Мишино». */
  imya: string;
  x: number;
  y: number;
  /** Можно ли спросить пункт в таблице задания 1. */
  vTablicu: boolean;
  /** Номер на рисунке ФИПИ (Разбор); в тренажёре номера случайные. */
  nomerFipi?: number;
  /** Как узнать пункт по тексту — строка разбора задания 1. */
  primeta: string;
}

export type VidDorogi = 'shosse' | 'prosyolok';

export interface Doroga {
  a: string;
  b: string;
  vid: VidDorogi;
  /**
   * Как ехать по этой дороге напрямик — для вопроса о времени:
   * «по прямой лесной дорожке». Нет — «по прямой просёлочной дороге».
   */
  po?: string;
}

/** Маршрут из текста условия: из start в finish. */
export interface Marshrut {
  /** Пункты по порядку, соседние соединены дорогой. */
  put: readonly string[];
  /** Как ехать: «через село Речное», «по просёлочной дороге мимо реки». */
  kak: string;
  /** Повороты, названные в тексте: test проверяет их по рисунку. */
  povoroty?: Readonly<Record<string, 'napravo' | 'nalevo'>>;
}

export type Orientir =
  /** Пруд или озеро: эллипс. */
  | {
      tip: 'prud';
      imya: 'пруд' | 'озеро';
      x: number;
      y: number;
      rx: number;
      ry: number;
      ugol?: number;
    }
  /** Лес: несколько ёлочек вокруг точки. */
  | { tip: 'les'; x: number; y: number; r: number }
  /** Поле: прямоугольник со штриховкой. */
  | { tip: 'pole'; x: number; y: number; w: number; h: number }
  /** Строение: домик; имя — в условных обозначениях. */
  | { tip: 'zdanie'; imya: 'конюшня' | 'мельница' | 'ферма' | 'пасека'; x: number; y: number };

export interface Reka {
  /** Ломаная по точкам; рисуется сглаженной. */
  tochki: readonly (readonly [number, number])[];
  /** Мосты: точка на дороге и направление дороги. */
  mosty: readonly { x: number; y: number; os: 'h' | 'v' }[];
}

export interface Karta {
  id: string;
  /** Короткое имя для переключателя: «ФИПИ: Старая — Мишино». */
  imya: string;
  /** Сторона клетки, км; null — карта без клеток, единица — 1 км. */
  setka: number | null;
  /** Размер карты в единицах. */
  w: number;
  h: number;
  punkty: readonly Punkt[];
  dorogi: readonly Doroga[];
  marshruty: readonly Marshrut[];
  orientiry: readonly Orientir[];
  reka?: Reka;
  /** Шоссе уходит за край карты: отрезки без пунктов, только рисунок. */
  khvosty?: readonly (readonly [number, number, number, number])[];
  /** Откуда и куда едут герои. */
  start: string;
  finish: string;
  transport: 'mashina' | 'velosiped';
  /** Кто едет — всегда двое: «Катя с дедушкой». */
  kto: string;
  /** Чья машина — для вопроса о бензине: «машина дедушки». */
  mashina?: string;
  /** «по просёлочным дорогам», «по лесной дорожке и тропинке». */
  poProsyolku: string;
  /** Подпись пунктира в условных обозначениях. */
  legendaProsyolka: string;
  /** Скорости: [по шоссе, по просёлку], км/ч. Первая пара — в условии ФИПИ. */
  skorosti: readonly (readonly [number, number])[];
  /**
   * Текст условия до скоростей: сюжет и маршруты. {N:id} — номер пункта
   * на рисунке (в тренажёре номера случайные).
   */
  tekst: string;
  /** Карта без клеток: пары пунктов, расстояние между которыми дано в тексте. */
  dannye?: readonly (readonly [string, string])[];
  /** Четыре пункта с магазинами — для задания про продукты. */
  magaziny: readonly [string, string, string, string];
}

/* ── Падежи названий ──────────────────────────────────────────── */

const SLOVO: Record<TipPunkta, { im: string; rod: string; vin: string; pr: string; kr: string }> = {
  derevnya: { im: 'деревня', rod: 'деревни', vin: 'деревню', pr: 'деревне', kr: 'д.' },
  selo: { im: 'село', rod: 'села', vin: 'село', pr: 'селе', kr: 'с.' },
  posyolok: { im: 'посёлок', rod: 'посёлка', vin: 'посёлок', pr: 'посёлке', kr: 'пос.' },
  gorod: { im: 'город', rod: 'города', vin: 'город', pr: 'городе', kr: 'г.' },
};

/** «деревня Старая» в нужном падеже; имя, как у ФИПИ, не склоняется. */
export function nazvanie(p: Punkt, padezh: 'im' | 'rod' | 'vin' | 'pr' | 'kr'): string {
  return `${SLOVO[p.tip][padezh]} ${p.imya}`;
}
