/**
 * Новая выдача ДЗ — корзина и мастер выдачи (docs/kabinet-dz2.md).
 * Чистые функции, без браузера: проверяет scripts/check-dz2.mjs.
 *
 * Корзина — элементы из разных разделов, которые учитель добавил кнопкой
 * «В домашку». Мастер дописывает к ним настройки и получателей и собирает
 * запрос dz2_save. Задачи с ответами собираются в браузере учителя:
 * у опорных — в момент добавления (блок фиксированный), у тренажёра — при
 * выдаче, из запаса генератора (у каждого ученика свой набор, если
 * включены «индивидуальные числа»).
 */

import type { HintStep } from '@/lib/variant/types';

export type VidElementa = 'opornye' | 'trenazher' | 'kartochki' | 'variant' | 'teoriya' | 'ustnyy';

/**
 * Устный счёт в ДЗ: какие приёмы, уровень и цель — решить верно n
 * примеров или тренироваться minut минут. Раздела ЕГЭ нет: task_no в
 * корзине 0, в базу уходит пустым.
 */
export interface SpecUstnyy {
  priyomy: string[];
  uroven: 1 | 2 | 3;
  cel: 'verno' | 'vremya';
  n: number;
  minut: number;
}
export const USTNYY_N = { min: 5, max: 300, po_umolchaniyu: 20 } as const;
export const USTNYY_MINUT = { min: 1, max: 60, po_umolchaniyu: 10 } as const;

const ogranichit = (x: unknown, min: number, max: number, d: number): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.min(max, Math.round(x))) : d;

/** Спецификация устного счёта из spec элемента (лишнее отбрасывается, числа — в пределах). */
export function specUstnyy(spec: Record<string, unknown>): SpecUstnyy {
  const u = spec.uroven;
  return {
    priyomy: Array.isArray(spec.priyomy)
      ? [...new Set(spec.priyomy.filter((x): x is string => typeof x === 'string' && x.length > 0))].slice(0, 40)
      : [],
    uroven: u === 1 || u === 3 ? u : 2,
    cel: spec.cel === 'vremya' ? 'vremya' : 'verno',
    n: ogranichit(spec.n, USTNYY_N.min, USTNYY_N.max, USTNYY_N.po_umolchaniyu),
    minut: ogranichit(spec.minut, USTNYY_MINUT.min, USTNYY_MINUT.max, USTNYY_MINUT.po_umolchaniyu),
  };
}

/** spec для базы: у цели — только её число. */
export function specUstnyyDlyaBazy(s: SpecUstnyy): Record<string, unknown> {
  return {
    priyomy: s.priyomy,
    uroven: s.uroven,
    cel: s.cel,
    ...(s.cel === 'verno' ? { n: s.n } : { minut: s.minut }),
  };
}

/** Новый элемент «Устный счёт» в корзину (приёмы учитель отметит в мастере). */
export function elementUstnyy(key: string, title: string): ElementKorziny {
  return {
    key,
    vid: 'ustnyy',
    task_no: 0,
    title,
    spec: specUstnyyDlyaBazy(specUstnyy({})) as Record<string, unknown>,
  };
}

/** Готовая задача для ДЗ: условие, ответ в нормальной записи, разбор. */
export interface ZadachaDz {
  kind: string;
  task_ref: string;
  question_html: string;
  risunok?: string;
  level?: 1 | 2 | 3;
  /** Нормальная запись ответа ЕГЭ: «0.25», «-3». */
  answer: string;
  /**
   * Шаги разбора для подсказок и решения: {shagi: [{chto, tex}]}.
   * voprosy — подсказки-вопросы раздела (lib/variant/types.ts, HintStep):
   * ведут к ответу вопросами; после сдачи открываются в «Работе над
   * ошибками» (dz2_voprosy). У разделов без своих подсказок их нет.
   */
  razbor?: { shagi: { chto: string; tex?: string }[]; voprosy?: HintStep[] };
  /**
   * Тип ответа задачи базы (lib/otvet/tipy.ts). Нет поля — число, как у
   * всех задач профиля. cifry — цифры по порядку, nomera — номера по
   * возрастанию, lyuboe — любой из dopustimye (answer — первый из них).
   */
  tip?: 'cifry' | 'nomera' | 'lyuboe';
  dopustimye?: string[];
}

/**
 * Ключ задачи базы для ДЗ: ответ в записи, которую сверяет база
 * (dz2_klyuch_ok). null — ключ записан не так, задачу не выдать.
 */
export function klyuchDz(k: {
  tip: 'chislo' | 'cifry' | 'nomera' | 'lyuboe';
  otvet: string;
  dopustimye?: readonly string[];
}): Pick<ZadachaDz, 'answer' | 'tip' | 'dopustimye'> | null {
  const bez = k.otvet.replace(/[\s\u00a0\u2009\u202f]+/g, '');
  switch (k.tip) {
    case 'chislo': {
      const answer = normalnayaZapis(k.otvet);
      return answer === null ? null : { answer };
    }
    case 'cifry':
      return /^\d{1,20}$/.test(bez) ? { answer: bez, tip: 'cifry' } : null;
    case 'nomera': {
      const answer = [...bez].sort().join('');
      return /^[1-9]{1,9}$/.test(answer) && new Set(answer).size === answer.length
        ? { answer, tip: 'nomera' }
        : null;
    }
    case 'lyuboe': {
      const vse = (k.dopustimye ?? [k.otvet]).map(normalnayaZapis);
      if (vse.length === 0 || vse.some((x) => x === null)) return null;
      const dopustimye = [...new Set(vse as string[])];
      return { answer: dopustimye[0] as string, tip: 'lyuboe', dopustimye };
    }
  }
}

/* ── Лист генератора (lib/dz2/generator.ts) ───────────────────── */

/** Что хранит элемент генератора в spec. */
export interface SpecGeneratora {
  /** Источник движка (lab/bank/istochniki.ts). */
  generator: string;
  /** Ссылка на набор без адреса: строка параметров hrefs.link. */
  nabor: string;
  /** Код набора — тот же, что в nabor. */
  seed: string;
  /** Вариант листа с 1; 0 — каждому ученику свой вариант (по очереди). */
  nomer: number;
  /** Вариантов на листе. */
  variantov: number;
}

/** spec элемента генератора; null — элемент не из генератора. */
export function specGeneratora(spec: Record<string, unknown>): SpecGeneratora | null {
  const { generator, nabor, seed, nomer, variantov } = spec;
  if (typeof generator !== 'string' || typeof nabor !== 'string' || typeof seed !== 'string') return null;
  if (typeof nomer !== 'number' || typeof variantov !== 'number' || !Number.isInteger(nomer) || nomer < 0) return null;
  if (!Number.isInteger(variantov) || variantov < 1 || nomer > variantov) return null;
  return { generator, nabor, seed, nomer, variantov };
}

export function izGeneratora(e: ElementKorziny): boolean {
  return e.vid === 'opornye' && specGeneratora(e.spec) !== null;
}

export interface ElementKorziny {
  /** Ключ в корзине: повторное «В домашку» того же не дублирует. */
  key: string;
  vid: VidElementa;
  /**
   * Номер хранения раздела. У элемента базы — номер задания базы
   * (у варианта базы — 0): в запрос он уходит как baza_no.
   */
  task_no: number;
  /** Элемент из базовой математики. Нет поля — профиль. */
  uroven?: 'base';
  title: string;
  /** Что именно — для показа и для «Повторить ДЗ». */
  spec: Record<string, unknown>;
  /** Опорные: все задачи блока (как собрал «В домашку»). */
  tasks?: ZadachaDz[];
  /**
   * Опорные: какие задачи блока идут в ДЗ — task_ref в порядке блока.
   * Нет поля — все задачи.
   */
  vybrany?: string[];
  /** Тренажёр: типы (подтипы генератора), сколько задач в запасе, цель. */
  tipy?: string[];
  /**
   * Тренажёр: все типы раздела, которые можно выдать, — чтобы в мастере
   * снять или добавить тип. Нет поля — элемент из старой корзины, типы
   * меняются только на странице тренажёра.
   */
  katalog?: TipKataloga[];
  /** Тренажёр: отмеченные типы каталога (id), в порядке каталога. */
  vyborTipov?: string[];
  zapas?: number;
  goal_kind?: 'all' | 'count' | 'streak';
  goal_n?: number;
  /** Вариант: выданная работа. */
  variant_work_id?: string;
}

/** Тип тренажёра в каталоге элемента. */
export interface TipKataloga {
  id: string;
  /** Название (HTML с KaTeX, как на экране «Выбрать темы»). */
  html: string;
  /** Группа типов — подзаголовок списка. */
  gruppa: string;
  /** Подтипы генератора, которые даёт этот тип (№3: тип → прототипы). Нет — [id]. */
  tipy?: string[];
}

export interface Korzina {
  v: 1;
  elementy: ElementKorziny[];
}

export const PUSTAYA_KORZINA: Korzina = { v: 1, elementy: [] };
export const PREDEL_ELEMENTOV = 30;

export function dobavit(k: Korzina, e: ElementKorziny): Korzina {
  if (k.elementy.some((x) => x.key === e.key)) {
    /* Повторное «В домашку» того же блока обновляет задачи, а выбор
       учителя сохраняет — для задач, которые остались в блоке. */
    return {
      ...k,
      elementy: k.elementy.map((x) => (x.key === e.key ? sVyborom(e, x.vybrany) : x)),
    };
  }
  if (k.elementy.length >= PREDEL_ELEMENTOV) return k;
  return { ...k, elementy: [...k.elementy, e] };
}

export function ubrat(k: Korzina, key: string): Korzina {
  return { ...k, elementy: k.elementy.filter((x) => x.key !== key) };
}

export function sdvinut(k: Korzina, key: string, na: -1 | 1): Korzina {
  const i = k.elementy.findIndex((x) => x.key === key);
  const j = i + na;
  if (i < 0 || j < 0 || j >= k.elementy.length) return k;
  const el = [...k.elementy];
  const a = el[i];
  const b = el[j];
  if (a === undefined || b === undefined) return k;
  el[i] = b;
  el[j] = a;
  return { ...k, elementy: el };
}

export function izmenit(k: Korzina, key: string, patch: Partial<ElementKorziny>): Korzina {
  return { ...k, elementy: k.elementy.map((x) => (x.key === key ? { ...x, ...patch, key: x.key } : x)) };
}

/* ── Выбор задач опорного блока ─────────────────────────────────── */

/** Элемент с выбором задач: только те, что есть в блоке; все или ни одной — без поля. */
function sVyborom(e: ElementKorziny, vybrany: readonly string[] | undefined): ElementKorziny {
  const { vybrany: _staryy, ...bez } = e;
  if (vybrany === undefined || e.tasks === undefined) return bez;
  const est = new Set(vybrany);
  const ostalis = e.tasks.filter((z) => est.has(z.task_ref)).map((z) => z.task_ref);
  return ostalis.length === e.tasks.length ? bez : { ...bez, vybrany: ostalis };
}

/** Задачи элемента, которые идут в ДЗ: выбранные, в порядке блока. */
export function vybrannye(e: ElementKorziny): ZadachaDz[] {
  if (e.tasks === undefined) return [];
  if (e.vybrany === undefined) return e.tasks;
  const est = new Set(e.vybrany);
  return e.tasks.filter((z) => est.has(z.task_ref));
}

/** Отметить или снять задачу блока. */
export function otmetit(k: Korzina, key: string, taskRef: string, vkl: boolean): Korzina {
  return {
    ...k,
    elementy: k.elementy.map((x) => {
      if (x.key !== key || x.tasks === undefined) return x;
      const sejchas = new Set(vybrannye(x).map((z) => z.task_ref));
      if (vkl) sejchas.add(taskRef);
      else sejchas.delete(taskRef);
      const refs = x.tasks.filter((z) => sejchas.has(z.task_ref)).map((z) => z.task_ref);
      return refs.length === x.tasks.length ? sVyborom(x, undefined) : { ...x, vybrany: refs };
    }),
  };
}

/** Отметить все задачи блока или снять все. */
export function otmetitVse(k: Korzina, key: string, vkl: boolean): Korzina {
  return {
    ...k,
    elementy: k.elementy.map((x) =>
      x.key !== key || x.tasks === undefined ? x : vkl ? sVyborom(x, undefined) : { ...x, vybrany: [] },
    ),
  };
}

/* ── Выбор типов тренажёра ──────────────────────────────────────── */

/** Подтипы генератора для отмеченных типов каталога — в порядке каталога. */
export function tipyIzVybora(katalog: readonly TipKataloga[], vybor: readonly string[]): string[] {
  const est = new Set(vybor);
  return [...new Set(katalog.filter((t) => est.has(t.id)).flatMap((t) => t.tipy ?? [t.id]))];
}

/** Отмеченные типы каталога: у элемента без поля — те, чьи подтипы все в его tipy. */
export function otmechennyeTipy(e: ElementKorziny): string[] {
  if (e.katalog === undefined) return [];
  if (e.vyborTipov !== undefined) {
    const est = new Set(e.vyborTipov);
    return e.katalog.filter((t) => est.has(t.id)).map((t) => t.id);
  }
  const tipy = new Set(e.tipy ?? []);
  return e.katalog.filter((t) => (t.tipy ?? [t.id]).every((x) => tipy.has(x))).map((t) => t.id);
}

/**
 * Новый выбор типов элемента тренажёра: подтипы генератора и название
 * пересчитываются. nazvanie(n, vse) — «Тренажёр №7: 3 типа» / «все типы».
 */
export function vybratTipy(
  k: Korzina,
  key: string,
  vybor: readonly string[],
  nazvanie: (n: number, vse: boolean) => string,
): Korzina {
  return {
    ...k,
    elementy: k.elementy.map((x) => {
      if (x.key !== key || x.katalog === undefined) return x;
      const est = new Set(vybor);
      const ids = x.katalog.filter((t) => est.has(t.id)).map((t) => t.id);
      const tipy = tipyIzVybora(x.katalog, ids);
      return {
        ...x,
        vyborTipov: ids,
        tipy,
        spec: { ...x.spec, tipy },
        title: nazvanie(ids.length, ids.length === x.katalog.length),
      };
    }),
  };
}

export function v(k: Korzina, key: string): boolean {
  return k.elementy.some((x) => x.key === key);
}

export function razobrat(raw: unknown): Korzina {
  if (typeof raw !== 'object' || raw === null) return PUSTAYA_KORZINA;
  const x = raw as Partial<Korzina>;
  if (x.v !== 1 || !Array.isArray(x.elementy)) return PUSTAYA_KORZINA;
  return {
    v: 1,
    elementy: x.elementy
      .filter(
        (e): e is ElementKorziny =>
          typeof e === 'object' &&
          e !== null &&
          typeof e.key === 'string' &&
          typeof e.title === 'string' &&
          typeof e.task_no === 'number' &&
          ['opornye', 'trenazher', 'kartochki', 'variant', 'teoriya', 'ustnyy'].includes(e.vid) &&
          (e.uroven === undefined || (e.uroven === 'base' && ['opornye', 'trenazher'].includes(e.vid))),
      )
      .map((e) =>
        e.vybrany === undefined || (Array.isArray(e.vybrany) && e.vybrany.every((r) => typeof r === 'string'))
          ? e
          : sVyborom(e, undefined),
      )
      .map((e) => (katalogVPoryadke(e) ? e : bezKataloga(e)))
      .slice(0, PREDEL_ELEMENTOV),
  };
}

/** Каталог и выбор типов из хранилища — правильной формы. */
function katalogVPoryadke(e: ElementKorziny): boolean {
  const stroki = (a: unknown) => Array.isArray(a) && a.every((x) => typeof x === 'string');
  if (e.katalog === undefined) return e.vyborTipov === undefined;
  return (
    Array.isArray(e.katalog) &&
    e.katalog.every(
      (t) =>
        typeof t === 'object' &&
        t !== null &&
        typeof t.id === 'string' &&
        typeof t.html === 'string' &&
        typeof t.gruppa === 'string' &&
        (t.tipy === undefined || stroki(t.tipy)),
    ) &&
    (e.vyborTipov === undefined || stroki(e.vyborTipov))
  );
}

function bezKataloga(e: ElementKorziny): ElementKorziny {
  const { katalog: _k, vyborTipov: _v, ...bez } = e;
  return bez;
}

/* ── Настройки выдачи ───────────────────────────────────────────── */

export interface Nastroyki {
  title: string;
  note: string;
  /** Кому: классы и отдельные ученики. */
  klassy: string[];
  ucheniki: string[];
  /** Публикация и дедлайн — по Москве, «ГГГГ-ММ-ДДTчч:мм»; пусто — сразу / без срока. */
  publish_msk: string;
  due_msk: string;
  after_due: 'late_ok' | 'closed';
  hints_allowed: boolean;
  attempts_limit: 1 | 2 | 3 | null;
  solutions_when: 'instant' | 'after_due' | 'never';
  individual: boolean;
  kontrol: boolean;
}

export const NASTROYKI_PO_UMOLCHANIYU: Nastroyki = {
  title: '',
  note: '',
  klassy: [],
  ucheniki: [],
  publish_msk: '',
  due_msk: '',
  after_due: 'late_ok',
  hints_allowed: true,
  attempts_limit: null,
  solutions_when: 'instant',
  individual: false,
  kontrol: false,
};

/**
 * Контрольная (В-9 и задание): одна попытка, без подсказок, «Запомни» и
 * разобранный пример выключены, решения — после дедлайна.
 */
export function kontrolnaya(n: Nastroyki, vkl: boolean): Nastroyki {
  return vkl
    ? { ...n, kontrol: true, hints_allowed: false, attempts_limit: 1, solutions_when: n.due_msk === '' ? 'never' : 'after_due' }
    : { ...n, kontrol: false, hints_allowed: true, attempts_limit: null, solutions_when: 'instant' };
}

/** «ГГГГ-ММ-ДДTчч:мм» по Москве → ISO в UTC. Москва без перехода на летнее время: UTC+3. */
export function mskVUtc(msk: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(msk);
  if (m === null) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]) - 3, Number(m[5]));
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** ISO → «ГГГГ-ММ-ДДTчч:мм» по Москве (для полей мастера). */
export function utcVMsk(iso: string): string {
  const d = new Date(Date.parse(iso) + 3 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

export type OshibkaVydachi =
  | 'net_nazvaniya'
  | 'net_elementov'
  | 'net_poluchateley'
  | 'srok_proshel'
  | 'srok_ranshe_publikacii'
  | 'reshenia_bez_sroka'
  | 'cel_bolshe_zapasa'
  | 'net_vybrannyh_zadach'
  | 'net_tipov'
  | 'net_priyomov'
  | 'kazhdomu_bez_individualnyh';

/** Что мешает выдать. Пусто — можно. */
export function proverit(k: Korzina, n: Nastroyki, now = Date.now()): OshibkaVydachi[] {
  const out: OshibkaVydachi[] = [];
  if (n.title.trim() === '') out.push('net_nazvaniya');
  if (k.elementy.length === 0) out.push('net_elementov');
  if (n.klassy.length === 0 && n.ucheniki.length === 0) out.push('net_poluchateley');
  const due = n.due_msk === '' ? null : mskVUtc(n.due_msk);
  const pub = n.publish_msk === '' ? null : mskVUtc(n.publish_msk);
  if (due !== null && Date.parse(due) <= now) out.push('srok_proshel');
  if (due !== null && pub !== null && Date.parse(due) <= Date.parse(pub)) out.push('srok_ranshe_publikacii');
  if (n.solutions_when === 'after_due' && due === null) out.push('reshenia_bez_sroka');
  if (k.elementy.some((e) => e.vid === 'trenazher' && (e.goal_n ?? 0) > (e.zapas ?? 0))) out.push('cel_bolshe_zapasa');
  if (k.elementy.some((e) => e.tasks !== undefined && vybrannye(e).length === 0)) out.push('net_vybrannyh_zadach');
  if (k.elementy.some((e) => e.vid === 'trenazher' && e.katalog !== undefined && (e.tipy ?? []).length === 0)) {
    out.push('net_tipov');
  }
  if (k.elementy.some((e) => e.vid === 'ustnyy' && specUstnyy(e.spec).priyomy.length === 0)) out.push('net_priyomov');
  /* Лист генератора «каждому свой вариант» (lib/dz2/generator.ts): у
     каждого ученика свои задачи — база показывает их только при
     индивидуальных числах. */
  if (!n.individual && k.elementy.some((e) => izGeneratora(e) && specGeneratora(e.spec)?.nomer === 0)) {
    out.push('kazhdomu_bez_individualnyh');
  }
  return out;
}

/* ── Запрос dz2_save ────────────────────────────────────────────── */

/** Задачи элемента: общие или по ученикам (индивидуальные числа). */
export type ZadachiElementa = { obshchie: ZadachaDz[] } | { poUchenikam: Record<string, ZadachaDz[]> };

export function zapros(
  k: Korzina,
  n: Nastroyki,
  zadachi: Record<string, ZadachiElementa>,
  status: 'draft' | 'template',
  id?: string,
): Record<string, unknown> {
  const due = n.due_msk === '' ? null : mskVUtc(n.due_msk);
  const pub = n.publish_msk === '' ? null : mskVUtc(n.publish_msk);
  return {
    ...(id === undefined ? {} : { id }),
    status,
    title: n.title.trim(),
    note: n.note.trim(),
    publish_at: pub,
    due_at: due,
    after_due: n.after_due,
    hints_allowed: n.hints_allowed && !n.kontrol,
    attempts_limit: n.attempts_limit,
    solutions_when: n.solutions_when,
    individual: n.individual,
    kontrol: n.kontrol,
    targets: status === 'template'
      ? []
      : [...n.klassy.map((c) => ({ class_id: c })), ...n.ucheniki.map((s) => ({ student_id: s }))],
    items: k.elementy.map((e, i) => {
      const z = zadachi[e.key];
      const tasks =
        z === undefined
          ? []
          : 'obshchie' in z
            ? z.obshchie.map((t, j) => ({ ...t, position: j + 1 }))
            : Object.entries(z.poUchenikam).flatMap(([student, list]) =>
                list.map((t, j) => ({ ...t, position: j + 1, student_id: student })),
              );
      return {
        position: i + 1,
        kind: e.vid,
        task_no: e.vid === 'ustnyy' || e.uroven === 'base' ? null : e.task_no,
        ...(e.uroven === 'base' ? { uroven: 'base', baza_no: e.task_no > 0 ? e.task_no : null } : {}),
        title: e.title,
        spec: e.vid === 'ustnyy' ? specUstnyyDlyaBazy(specUstnyy(e.spec)) : e.spec,
        goal_kind: e.vid === 'trenazher' ? (e.goal_kind ?? 'all') : 'all',
        goal_n: e.vid === 'trenazher' && (e.goal_kind ?? 'all') !== 'all' ? (e.goal_n ?? null) : null,
        variant_work_id: e.vid === 'variant' ? (e.variant_work_id ?? null) : null,
        tasks,
      };
    }),
  };
}

/**
 * Ответ в нормальной записи ЕГЭ — та же запись, что normalize_ege_answer
 * в базе: запятая → точка, минусы → «-», без лишних нулей. null — не число.
 */
export function normalnayaZapis(otvet: string): string | null {
  const v = otvet.trim().replace(/[−‒–—‐‑﹣－]/g, '-');
  const m = /^(-?)(\d+)(?:[.,](\d+))?$/.exec(v);
  if (m === null) return null;
  const whole = (m[2] ?? '0').replace(/^0+(\d)/, '$1');
  const frac = (m[3] ?? '').replace(/0+$/, '');
  const body = frac === '' ? whole : `${whole}.${frac}`;
  return m[1] === '-' && body !== '0' ? `-${body}` : body;
}
