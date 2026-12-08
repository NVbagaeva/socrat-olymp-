/**
 * ОГЭ, задания 1–5, сюжет «Участок»: модель плана.
 *
 * План — прямоугольный участок на клетках (сторона клетки — kletka
 * метров, у ФИПИ 2 м). Объект — набор прямоугольников из клеток:
 * Г-образный дом — два прямоугольника. Дорожки шириной 1 м — полоса в
 * полклетки, поэтому координаты кратны 0,5 клетки (1 м). Площади,
 * расстояния, периметры, плитка и рисунок берут числа из одних и тех
 * же данных и разойтись не могут.
 *
 * Координаты — в клетках: x вправо, y вниз, (0, 0) — левый верхний угол
 * участка.
 */

/** Прямоугольник: [x, y, ширина, высота] в клетках. */
export type Pryamougolnik = readonly [x: number, y: number, w: number, h: number];

export type TipObekta =
  | 'dom'
  | 'garazh'
  | 'saray'
  | 'banya'
  | 'teplica'
  | 'ogorod'
  | 'yabloni'
  | 'eli'
  | 'cvetnik'
  | 'besedka'
  | 'mangal';

/** Падежи названия — для текста вопросов. */
export interface Nazvanie {
  /** Им.: «жилой дом», «баня» — таблица задания 1, «площадь, которую занимает …». */
  im: string;
  /** Род.: «расстояние от гаража до бани». */
  rod: string;
}

export interface Obekt {
  /** Код в пределах плана: dom, garazh… */
  id: string;
  tip: TipObekta;
  nazvanie: Nazvanie;
  /**
   * Прямоугольники объекта, без наложений. У посадок (яблони, ели) —
   * пусто: на плане у них нет границы, только деревья и номер.
   */
  chasti: readonly Pryamougolnik[];
  /** Центр кружка с номером, в клетках. */
  metka: readonly [x: number, y: number];
  /** Можно узнать по тексту условия — попадает в таблицу задания 1. */
  vTablicu: boolean;
  /** Площадь объекта названа в условии — о ней не спрашиваем. */
  ploshchadVTekste?: boolean;
  /** Номер на плане ФИПИ (разбор); в тренажёре номера случайные. */
  nomerFipi?: number;
}

/** Строения — для вопроса «сколько процентов занимают строения». */
export const STROENIYA: ReadonlySet<TipObekta> = new Set(['dom', 'garazh', 'saray', 'banya']);

/** Площадка, вымощенная той же плиткой: перед гаражом, между домом и беседкой. */
export interface Ploshchadka {
  id: string;
  /** Вин.: «площадку между гаражом и сараем» — «чтобы выложить …». */
  vin: string;
  chasti: readonly Pryamougolnik[];
  /** Площадь названа в условии («площадью 56 кв. м»). */
  ploshchadVTekste: boolean;
}

/** Ворота — отрезок на заборе: сторона участка, начало и длина в клетках. */
export interface Vorota {
  storona: 'verkh' | 'niz' | 'levo' | 'pravo';
  ot: number;
  dl: number;
}

/** Значок на плане: дерево, морковь огорода, цветок цветника. */
export interface Znachok {
  tip: 'yablonya' | 'el' | 'morkov' | 'cvetok';
  x: number;
  y: number;
}

export interface Plan {
  id: string;
  /** Короткое имя для переключателя в тренажёре. */
  imya: string;
  /** «дачный участок» или «домохозяйство» — первая фраза условия. */
  chto: 'uchastok' | 'domokhozyaystvo';
  /** «п. Синицыно, ул. Красная, д. 34». */
  adres: string;
  /** Сторона клетки, м. */
  kletka: number;
  w: number;
  h: number;
  obekty: readonly Obekt[];
  /**
   * Дорожки — прямые полосы шириной 1 м. Полосы могут пересекаться:
   * плитка на перекрёстке одна, площадь считается без повторов.
   */
  dorozhki: readonly Pryamougolnik[];
  ploshchadki: readonly Ploshchadka[];
  /** Тротуарная плитка, сторона в сантиметрах: 100 или 50. */
  plitka: 100 | 50;
  vorota: Vorota;
  znachki: readonly Znachok[];
  /**
   * Текст условия после первой фразы: где что стоит. {id} заменяется
   * номером объекта на плане («огород отмечен цифрой {ogorod}»).
   */
  opisanie: string;
}
