'use client';

import { clsx } from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AktivnyeFiltry,
  KnopkaFiltrov,
  Pole,
  Segm,
  Zvyozdy,
  type AktivnyyFiltr,
} from '@/components/filtry/chasti';
import { GEN_UI } from '@/content/generatorUi';
import { GENERATOR_BAZY } from '@/content/baza/generator';
import { typesetText } from '@/lib/tex';
import {
  changeLevelAt,
  countsByTopic,
  defaultState,
  extrasOn,
  flagVklyuchen,
  filterBySource,
  indexOfPos,
  levelsText,
  matchPreset,
  moveSlot,
  posKey,
  pruneZameny,
  relayout,
  removeAt,
  setSubtypeCount,
  setTopicCount,
  sPodskazkami,
  sFlagom,
  stateFromPreset,
  subtypeById,
  summary,
  SVOY_MAX,
  SVOY_VID,
  tasksText,
  topicAllowed,
  topicHasLevels,
  umolchaniyaPoTipu,
  urovniPodtipa,
  variantsText,
  type Rucnye,
} from '@/lib/generator/obshchiy/state';
import type {
  GenConfig,
  GenEngine,
  GenExtras,
  GenSheet,
  GenSlot,
  GenState,
  GenTopic,
  Level,
  SourceId,
} from '@/lib/generator/obshchiy/types';
import {
  currentKit,
  makeKit,
  markDownloaded,
  newKitId,
  setCurrentKit,
  type Kit,
  type SheetWhich,
} from '@/lib/komplekt';
import { ZADACH_NA_LIST_MAX } from '@/lib/generator/obshchiy/klyuchi';
import { adresListaUchenika, qrSvg } from '@/lib/generator/qr';
import { withSpace } from '@/lib/sheet/space.js';
import { SpaceOption } from '@/components/tasks/space/SpaceOption';
import { useSheetSpace } from '@/components/tasks/space/useSheetSpace';
import {
  generatorBezLimita,
  nomerDlyaStatistiki,
  potratitProbnuyu,
  usePolnyyDostup,
  useProbnyhOstalos,
} from '@/lib/tarify/dostup';
import { nomerDlyaPodpisi } from '@/lib/tarify/config';
import { VodyanoyPlashka } from '@/components/vodyanoy/VodyanoyPlashka';
import { VDomashkuGeneratora } from '@/components/dz2/VDomashkuGeneratora';
import { GenIcon } from './GenIcons';
import { GenKits } from './GenKits';
import { GenToast, GenSheet as GenWindow } from './GenOverlay';
import { GenSheetView, type TaskAction } from './GenSheetView';
import { ProbnayaPotrachena } from './GenZamok';
import { track } from '@/lib/voronka/track';
import './generator.css';

/** Номер генератора в окнах доступа: «12», у базы — «12 базы» (область «baza-12»). */
/** Номер для подписи: у базы — свой, у профиля — номер ЕГЭ, не хранения. */
function nomerGeneratora(scope: string): string {
  return scope.startsWith('baza-')
    ? GENERATOR_BAZY.nomer(Number(scope.slice(5)))
    : nomerDlyaPodpisi(scope);
}

type Overlay =
  | null
  | { kind: 'filters' }
  | { kind: 'task'; pos: string }
  | { kind: 'level'; pos: string }
  | { kind: 'actions' }
  | { kind: 'kits' }
  | { kind: 'link'; href: string }
  /** Пробная генерация потрачена — окно тарифов. */
  | { kind: 'tarif' };

export interface GeneratorProps {
  config: GenConfig;
  engine: GenEngine;
  /** Значки тем: id темы → элемент. */
  icons?: Partial<Record<string, ReactNode>>;
}

function isPhone(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 759.98px)').matches;
}

function Stepper({
  value,
  min,
  max,
  label,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (n: number) => void;
}) {
  /* Число можно вписать: десятки задач кнопкой «+» не набирают. Черновик
     живёт, пока поле в фокусе; вписанное применяется по Enter и при уходе
     из поля, лишнее приводится к границам. */
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = Math.floor(Number(draft));
    setDraft(null);
    if (draft.trim() !== '' && Number.isFinite(n)) {
      const v = Math.max(min, Math.min(max, n));
      if (v !== value) onChange(v);
    }
  };
  return (
    <span className="gen-step">
      <button
        type="button"
        aria-label={`${label}: меньше`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        aria-label={label}
        value={draft ?? String(value)}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') setDraft(null);
        }}
        style={{ width: `${Math.max(2, String(draft ?? value).length) + 1.2}ch` }}
      />
      <button
        type="button"
        aria-label={`${label}: больше`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </span>
  );
}

function stars(l: number): string {
  return '★'.repeat(l);
}

/** Подпись с формулами в $…$ → HTML KaTeX; без формул — undefined (текст как есть). */
function mathHtml(text: string, html?: string): string | undefined {
  return html ?? (text.includes('$') ? typesetText(text) : undefined);
}

/**
 * Подписи конфига, набранные KaTeX: в правиле сайта математика — только
 * KaTeX, а разделы заполняют titleHtml не всегда (у №1 названия
 * подтипов — с $…$ без него). Здесь набирается всё, что с формулами.
 */
function sFormulami(config: GenConfig): GenConfig {
  return {
    ...config,
    topics: config.topics.map((t) => {
      const titleHtml = mathHtml(t.title, t.titleHtml);
      return {
        ...t,
        ...(titleHtml === undefined ? {} : { titleHtml }),
        subtypes: t.subtypes.map((s) => {
          const sHtml = mathHtml(s.title, s.titleHtml);
          return sHtml === undefined ? s : { ...s, titleHtml: sHtml };
        }),
      };
    }),
  };
}

/** Код подтипа на экране: число — номер прототипа «№49», иначе код как есть («ПР-04»). */
function codeLabel(code: string): string {
  return /^\d+$/.test(code) ? `№${Number(code)}` : code;
}

/** Текст подписи: HTML с формулами или обычная строка. */
function Podpis({ text, html }: { text: string; html?: string }) {
  return html === undefined ? <>{text}</> : <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * Генератор с доступом без тарифа (lib/tarify/dostup.ts): бесплатное
 * задание и база — без ограничений; остальные — экран с одной пробной
 * генерацией, потом окно тарифов; аккаунт с полным доступом — всё.
 */
export function Generator(props: GeneratorProps) {
  const podpiska = usePolnyyDostup();
  const polnyy = podpiska || generatorBezLimita(props.config.scope);
  return <GeneratorEkran {...props} polnyy={polnyy} vodyanoy={!podpiska} />;
}

/**
 * Общий генератор листов (docs/generator/02-design.md, макет А).
 *
 * Сверху липкая полоса фильтров со сводкой и кнопкой «Сгенерировать»,
 * слева пресеты и состав, справа лист. До первой генерации в рамке
 * демонстрационный лист; после — лист обновляется при любой смене
 * настроек, seed сохраняется. «Перегенерировать всё» — новый seed.
 * Задача привязана к своей позиции в составе: правка состава, порядок
 * и «Убрать» не меняют остальные задачи, замены остаются.
 *
 * Состояние набора живёт в адресе (ссылка на набор) и в текущем
 * комплекте раздела (lib/komplekt.ts): после перезагрузки или
 * возвращения на вкладку открывается тот же лист.
 */
function GeneratorEkran({
  config: ishodnyy,
  engine,
  icons,
  polnyy,
  vodyanoy,
}: GeneratorProps & {
  polnyy: boolean;
  /** Без подписки: листы печатаются с водяным знаком (VodyanoyZnak). */
  vodyanoy: boolean;
}) {
  const config = useMemo(() => sFormulami(ishodnyy), [ishodnyy]);
  /* Воронка: генератор открыт (номер задания — для разбивки). */
  useEffect(() => {
    track('generator_open', { nomer: nomerDlyaStatistiki(config.scope) });
  }, [config.scope]);
  /* Памятка и пример — по виду работы, пока учитель их не переключил сам. */
  const ege = (s: GenState) => engine.formatEge?.(s) ?? false;
  const poTipu = (s: GenState, r: Rucnye): GenState => ({
    ...s,
    extras: umolchaniyaPoTipu(config, s.extras, ege(s), r),
  });
  const [st, setSt] = useState<GenState>(() => poTipu(defaultState(config), {}));
  const [rucnye, setRucnye] = useState<Rucnye>({});
  const [generated, setGenerated] = useState(false);
  const [sheet, setSheet] = useState<GenSheet | null>(null);
  /* Предпросмотр до «Сгенерировать»: лист ученика по текущим настройкам. */
  const [predpros, setPredpros] = useState<GenSheet | null>(null);
  /* Код набора предпросмотра: «Сгенерировать» оставляет те же задачи. */
  const [previewSeed, setPreviewSeed] = useState<string | null>(null);
  const [variant, setVariant] = useState(0);
  const [teacher, setTeacher] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [pick, setPick] = useState(false);
  const [dopOpen, setDopOpen] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  /* Место для решения: выбор на устройстве, лист ученика получает его адресом (sp=). */
  const [space, setSpace] = useSheetSpace();
  const pvRef = useRef<HTMLDivElement>(null);
  const buildNo = useRef(0);
  const previewNo = useRef(0);
  const scrollAfterBuild = useRef(false);

  const say = useCallback((text: string) => setToast(text), []);
  const closeOverlay = useCallback(() => setOverlay(null), []);

  /* Пробная генерация (lib/tarify/dostup.ts). null — ещё не прочитано
     из браузера: ничего не закрыто. */
  const ostalos = useProbnyhOstalos(config.scope);
  /* Бесплатный навсегда (BESPLATNO.generatorKody и база) — подпись вместо счётчика. */
  const besplatnyy = generatorBezLimita(config.scope);
  const probnayaPotrachena = !polnyy && ostalos !== null && ostalos <= 0;
  /**
   * Новые задачи без тарифа: пробная генерация потрачена — окно тарифов
   * вместо действия. До «Сгенерировать» состав меняется свободно: это
   * предпросмотр; собранный лист остаётся — его можно печатать,
   * переставлять задачи, менять оформление.
   */
  function nuzhenTarif(): boolean {
    if (!probnayaPotrachena) return false;
    setOverlay({ kind: 'tarif' });
    return true;
  }
  /** То же для правок собранного листа. */
  const pravkaZakryta = () => generated && nuzhenTarif();

  useEffect(() => {
    if (toast === null) return undefined;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* Набор из адреса (ссылка на набор, прежние адреса листов) или из
     текущего комплекта раздела; иначе — пресет по умолчанию и предпросмотр. */
  useEffect(() => {
    let alive = true;
    /* Адрес и хранилище есть только в браузере: читаем после монтирования,
       чтобы разметка сборки и первая отрисовка совпали. */
    void Promise.resolve().then(() => {
      if (!alive) return;
      let restored = engine.parse(new URLSearchParams(window.location.search));
      if (restored === null) {
        const kit = currentKit(config.slot);
        if (kit !== null)
          restored = engine.parse(new URLSearchParams(kit.studentHref.split('?')[1] ?? ''));
      }
      if (restored !== null) {
        setSt(restored);
        setGenerated(true);
      } else {
        setPreviewSeed(newKitId());
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Предпросмотр: до первой генерации лист ученика пересобирается при
     каждом изменении настроек с одним кодом набора. */
  useEffect(() => {
    if (generated || previewSeed === null || st.plan.length === 0) return undefined;
    previewNo.current += 1;
    const no = previewNo.current;
    const state = { ...st, seed: previewSeed };
    const t = window.setTimeout(() => {
      engine
        .build(state)
        .then((s) => {
          if (no === previewNo.current) setPredpros(s);
        })
        .catch(() => undefined);
    }, 60);
    return () => window.clearTimeout(t);
  }, [generated, previewSeed, st, engine]);

  /* Живой лист: после первой генерации пересобирается при каждом
     изменении состояния с тем же seed. */
  useEffect(() => {
    if (!generated || st.seed === null || st.plan.length === 0) return undefined;
    buildNo.current += 1;
    const no = buildNo.current;
    const state = { ...st, seed: st.seed };
    const t = window.setTimeout(() => {
      engine
        .build(state)
        .then((s) => {
          if (no !== buildNo.current) return;
          setSheet(s);
          setBusy(false);
        })
        .catch(() => setBusy(false));
    }, 60);
    return () => window.clearTimeout(t);
  }, [generated, st, engine]);

  /* Телефон, первая генерация: к листу — когда он уже на странице,
     иначе прокрутка упирается в конец короткой заглушки «Собираем…». */
  useEffect(() => {
    if (sheet === null || !scrollAfterBuild.current) return;
    scrollAfterBuild.current = false;
    pvRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [sheet]);

  /* Ракурсы чертежей, повёрнутых в предпросмотре (стереометрия): лист от
     них не пересобирается, они идут только в адреса печати. */
  const [rakursy, setRakursy] = useState<Record<string, [number, number]>>({});
  const onRakurs = useCallback((pos: string, az: number, el: number) => {
    setRakursy((r) => ({ ...r, [pos]: [Math.round(az), Math.round(el)] }));
  }, []);
  const ready = generated && st.seed !== null && st.plan.length > 0;
  const hrefs = useMemo(
    () => (ready && st.seed !== null ? engine.hrefs({ ...st, seed: st.seed, rakursy }) : null),
    [ready, st, engine, rakursy],
  );
  const kit: Kit | null = useMemo(
    () =>
      hrefs === null || st.seed === null
        ? null
        : makeKit({
            scope: config.scope,
            slot: config.slot,
            section: config.section,
            count: st.plan.length * st.variants,
            id: st.seed,
            hrefs: () => ({ student: hrefs.student, teacher: hrefs.teacher }),
          }),
    [hrefs, st.seed, st.plan.length, st.variants, config],
  );

  /* QR-код («Дополнительно») — на онлайн-набор, если он есть, иначе на лист
     ученика; до первой генерации — по коду предпросмотра. */
  const qrHrefs = useMemo(
    () =>
      hrefs ??
      (previewSeed === null || st.plan.length === 0
        ? null
        : engine.hrefs({ ...st, seed: previewSeed })),
    [hrefs, previewSeed, st, engine],
  );
  const studentHref = qrHrefs?.student ?? null;
  const onlineHref = qrHrefs?.online ?? null;
  useEffect(() => {
    if (!st.extras.qr || studentHref === null) return undefined;
    let alive = true;
    const adres =
      onlineHref === null
        ? adresListaUchenika(new URL(studentHref, window.location.origin).toString())
        : new URL(onlineHref, window.location.origin).toString();
    qrSvg(adres)
      .then((svg) => {
        if (alive) setQr(svg);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [st.extras.qr, studentHref, onlineHref]);

  /* Ссылка на набор — в адресе страницы; текущий комплект — в браузере. */
  useEffect(() => {
    if (hrefs === null || kit === null) return;
    const q = hrefs.link.split('?')[1] ?? '';
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${q}`);
    const cur = currentKit(config.slot);
    if (cur === null || cur.code !== kit.code || cur.settings !== kit.settings) setCurrentKit(kit);
  }, [hrefs, kit, config.slot]);

  /* ── Изменения ─────────────────────────────────────────────────── */

  const counts = countsByTopic(config, st.plan);
  const hasLevels = config.levels.length > 0;
  /* Уровень на весь лист (№8): у задачи «Другого уровня» нет. */
  const taskLevel = hasLevels && config.taskLevel !== false;
  const presetId = matchPreset(config, st);

  /**
   * Правка набора. Замены остаются у своих позиций; ушедшая позиция или
   * вариант забирают свои. Набор с адреса прежнего генератора первая
   * правка переводит на ключи позиций — лист собирается заново.
   */
  function commit(next: GenState) {
    const { legacy, ...rest } = next;
    setSt(
      legacy !== undefined
        ? { ...rest, zameny: {} }
        : { ...rest, zameny: pruneZameny(rest.zameny, rest.plan, rest.variants) },
    );
  }

  function changePlan(plan: GenSlot[], patch: Partial<GenState> = {}) {
    if (pravkaZakryta()) return;
    const next = { ...st, ...patch, plan };
    /* Вид «по составу»: лист стал вариантом ЕГЭ или перестал — другой вид. */
    commit(st.extras.kind === null && ege(next) !== ege(st) ? poTipu(next, rucnye) : next);
    if (generated) say(GEN_UI.toast.obnovlen);
  }

  function applyPreset(id: string) {
    const p = config.presets.find((x) => x.id === id);
    if (p === undefined || pravkaZakryta()) return;
    setSt(poTipu({ ...stateFromPreset(config, p, st.source, st.extras), seed: st.seed }, rucnye));
    setPick(p.pickTopic !== undefined);
    setVariant(0);
    say(GEN_UI.toast.preset);
  }

  function setTopic(topic: GenTopic, n: number) {
    if (pick && (counts[topic.id] ?? 0) === 0) {
      const p = config.presets.find((x) => x.pickTopic !== undefined);
      changePlan(setTopicCount(config, [], topic.id, p?.pickTopic ?? n, st.levels));
      setPick(false);
      return;
    }
    setPick(false);
    changePlan(setTopicCount(config, st.plan, topic.id, n, st.levels));
  }

  function toggleLevel(l: Level) {
    const has = st.levels.includes(l);
    if (has && st.levels.length === 1) {
      say(GEN_UI.urovenNado);
      return;
    }
    const levels = (has ? st.levels.filter((x) => x !== l) : [...st.levels, l]).sort() as Level[];
    changePlan(relayout(config, st.plan, levels), { levels });
  }

  /* Фильтры по умолчанию: источник и уровни первого пресета. */
  const nachalo = useMemo(() => defaultState(config), [config]);
  const sameLevels = (a: readonly Level[], b: readonly Level[]) =>
    a.length === b.length && a.every((l) => b.includes(l));

  /** Снять фильтр сложности: уровни по умолчанию. */
  function levelsDefault() {
    changePlan(relayout(config, st.plan, nachalo.levels), { levels: nachalo.levels });
  }

  function setSource(source: SourceId) {
    changePlan(filterBySource(config, st.plan, source), { source });
  }

  function setFiltr(filtr: string) {
    if (pravkaZakryta()) return;
    commit({ ...st, filtr });
    if (generated) say(GEN_UI.toast.obnovlen);
  }

  function setVariants(n: number) {
    const variants = Math.max(1, Math.min(config.limits.variantsMax, n));
    if (variants > st.variants && pravkaZakryta()) return;
    commit({ ...st, variants });
    if (variant >= variants) setVariant(0);
  }

  function setExtras(patch: Partial<GenExtras>, quiet = false) {
    /* «Урок серии» — следующие задачи банка. */
    if ('urok' in patch && pravkaZakryta()) return;
    commit({ ...st, extras: { ...st.extras, ...patch } });
    if (generated && !quiet) say(GEN_UI.toast.obnovlen);
  }

  /** Памятку или пример учитель переключил сам: вид работы их больше не меняет. */
  function setRucnoe(patch: Pick<Partial<GenExtras>, 'theory' | 'examples'>) {
    setRucnye({
      ...rucnye,
      ...('theory' in patch ? { theory: true } : {}),
      ...('examples' in patch ? { examples: true } : {}),
    });
    setExtras(patch);
  }

  function setKind(kind: string | null) {
    commit(poTipu({ ...st, extras: { ...st.extras, kind } }, rucnye));
    if (generated) say(GEN_UI.toast.obnovlen);
  }

  function generate() {
    if (st.plan.length === 0) {
      say(GEN_UI.pustoy);
      return;
    }
    if (nuzhenTarif()) return;
    if (!polnyy) potratitProbnuyu(config.scope);
    track('generation_done', { nomer: nomerDlyaStatistiki(config.scope), probnaya: !polnyy });
    const again = generated;
    setBusy(true);
    setVariant(0);
    const { legacy: _legacy, ...rest } = st;
    /* Первая генерация — те же задачи, что в предпросмотре; дальше — новый код. */
    const seed = again || previewSeed === null ? newKitId() : previewSeed;
    if (!again && predpros !== null) setSheet(predpros);
    setSt({ ...rest, seed, zameny: {} });
    setGenerated(true);
    scrollAfterBuild.current = !again && isPhone();
    if (again) say(GEN_UI.toast.novye);
  }

  /* Номер задачи в плане по её ключу; у листа прежней схемы ключ — номер. */
  const indexOf = (pos: string) =>
    st.legacy !== undefined ? Number(pos.split('.')[1] ?? 0) - 1 : indexOfPos(st.plan, pos);

  function move(pos: string, to: number) {
    const from = indexOf(pos);
    if (from < 0 || to < 0 || to >= st.plan.length || to === from) return;
    commit({ ...st, plan: moveSlot(st.plan, from, to) });
    say(GEN_UI.toast.peremeshchena);
  }

  function onTask(pos: string, action: TaskAction) {
    if (action === 'menu') {
      setOverlay({ kind: 'task', pos });
      return;
    }
    if (action === 'level') {
      setOverlay({ kind: 'level', pos });
      return;
    }
    if (action === 'swap') {
      if (pravkaZakryta()) return;
      if (st.legacy !== undefined && engine.legacyZameny !== true) {
        /* Прежний лист этого раздела замен не умеет: набор переходит на
           ключи позиций, задача заменяется уже в новой схеме. */
        const slot = st.plan[indexOf(pos)];
        const v = Number(pos.split('.')[0]);
        const { legacy: _old, ...rest } = st;
        commit({ ...rest, zameny: slot === undefined ? {} : { [posKey(v, slot)]: 1 } });
      } else {
        setSt({ ...st, zameny: { ...st.zameny, [pos]: (st.zameny[pos] ?? 0) + 1 } });
      }
      say(GEN_UI.toast.zamenena);
      setOverlay(null);
      return;
    }
    if (action === 'up' || action === 'down') {
      move(pos, indexOf(pos) + (action === 'up' ? -1 : 1));
      return;
    }
    commit({ ...st, plan: removeAt(st.plan, indexOf(pos)) });
    say(GEN_UI.toast.ubrana);
    setOverlay(null);
  }

  function chooseLevel(pos: string, level: Level) {
    if (pravkaZakryta()) return;
    commit({ ...st, plan: changeLevelAt(config, st.plan, indexOf(pos), level) });
    say(GEN_UI.toast.uroven(stars(level)));
    setOverlay(null);
  }

  function mark(which: SheetWhich[]) {
    if (kit === null) return;
    setCurrentKit(kit);
    let next = kit;
    for (const w of which) next = markDownloaded(next, w);
  }

  function copyLink() {
    setOverlay(null);
    if (hrefs === null) return;
    const url = new URL(hrefs.link, window.location.origin).toString();
    const manual = () => setOverlay({ kind: 'link', href: url });
    if (navigator.clipboard === undefined) {
      manual();
      return;
    }
    navigator.clipboard.writeText(url).then(() => say(GEN_UI.toast.ssylka), manual);
  }

  function openKit(k: Kit) {
    const parsed = engine.parse(new URLSearchParams(k.studentHref.split('?')[1] ?? ''));
    if (parsed !== null) {
      setSt(parsed);
      setGenerated(true);
      setVariant(0);
    }
    setOverlay(null);
  }

  /* ── Вид ───────────────────────────────────────────────────────── */

  const sum = summary(config, st);
  const source = config.sources.find((s) => s.id === st.source);
  const empty = st.plan.length === 0;
  const tasks = generated
    ? empty
      ? []
      : (sheet?.variants[variant] ?? [])
    : empty
      ? []
      : (predpros?.variants[0] ?? []);
  const live = generated && sheet !== null && !empty;
  const goLabel =
    busy && !empty ? GEN_UI.sobiraem : generated ? GEN_UI.peregenerirovat : GEN_UI.sgenerirovat;
  const go = (
    <button
      type="button"
      className={clsx('btn btn--primary btn--lg gen-go', busy && 'is-busy')}
      aria-busy={busy || undefined}
      title={probnayaPotrachena ? GEN_UI.dostup.ostalos(0) : undefined}
      onClick={generate}
    >
      <GenIcon name={probnayaPotrachena ? 'lock' : generated ? 'refresh' : 'play'} />
      {goLabel}
    </button>
  );

  const sourceDefault = nachalo.source;
  /** Источник в переключателе: коротко, с большой буквы; пояснение — подсказкой. */
  const sourceOptions = config.sources.map((s) => ({
    id: s.id,
    title: s.short.charAt(0).toUpperCase() + s.short.slice(1),
    hint: s.note,
  }));
  const sourceField = (
    <Segm label={GEN_UI.istochnik} value={st.source} options={sourceOptions} onPick={setSource} />
  );
  const levelsField = (
    <Zvyozdy
      urovni={config.levels.map(({ level, words }) => ({ uroven: level, words }))}
      vybrany={st.levels}
      onToggle={(l) => toggleLevel(l as Level)}
    />
  );

  /* Фильтр раздела (№6: формулировка) — тот же переключатель. */
  const filtr = config.filtr;
  const filtrDefault = nachalo.filtr ?? filtr?.options[0]?.id;
  const filtrNow = filtr?.options.find((o) => o.id === st.filtr) ?? filtr?.options[0];
  const filtrField =
    filtr === undefined ? null : (
      <Segm
        label={filtr.title}
        value={filtrNow?.id ?? ''}
        options={filtr.options.map((o) => ({ id: o.id, title: o.title, hint: o.note }))}
        onPick={setFiltr}
      />
    );

  /* Активные фильтры: что изменено против начального — чипами с крестиком. */
  const aktivnye: AktivnyyFiltr[] = [];
  if (config.sources.length > 1 && st.source !== sourceDefault && source !== undefined)
    aktivnye.push({
      id: 'source',
      label: source.title,
      onSnyat: () => setSource(sourceDefault),
    });
  if (filtr !== undefined && filtrNow !== undefined && filtrNow.id !== filtrDefault)
    aktivnye.push({
      id: 'filtr',
      label: filtrNow.title,
      onSnyat: () => setFiltr(filtrDefault ?? ''),
    });
  if (hasLevels && !sameLevels(st.levels, nachalo.levels))
    aktivnye.push({ id: 'levels', label: levelsText(st.levels), onSnyat: levelsDefault });
  const sbrosit = () => {
    const levels = hasLevels ? nachalo.levels : st.levels;
    changePlan(relayout(config, filterBySource(config, st.plan, sourceDefault), levels), {
      source: sourceDefault,
      levels,
      ...(filtrDefault === undefined ? {} : { filtr: filtrDefault }),
    });
  };
  const aktivnyeBlock = <AktivnyeFiltry items={aktivnye} onSbrosit={sbrosit} />;

  const overlayTask =
    overlay !== null && (overlay.kind === 'task' || overlay.kind === 'level') ? overlay.pos : null;
  const overlayLevel =
    overlayTask === null
      ? null
      : (subtypeById(config, st.plan[indexOf(overlayTask)]?.id ?? '')?.level ?? null);
  const levelCards = (pos: string) => (
    <div className="gen-lvcards" role="group" aria-label={GEN_UI.drugoyUroven}>
      {config.levels.map(({ level, words }) => (
        <button
          key={level}
          type="button"
          className="gen-lvcard"
          aria-pressed={overlayLevel === level}
          onClick={() => chooseLevel(pos, level)}
        >
          <b>{stars(level)}</b>
          <small>{words}</small>
        </button>
      ))}
    </div>
  );

  const extras = config.extras;
  const dopCount = extrasOn(st.extras) + (space.mode === 'none' ? 0 : 1);
  /* Памятка или пример включены там, где вид работы их не предполагает. */
  const podskazki = sPodskazkami(st.extras.kind, ege(st));
  const dopControls =
    extras === undefined ? null : (
      <div className="gen-dop__list">
        <SpaceOption className="gen-space" value={space} onChange={setSpace} />
        {extras.theory === false ? null : (
          <div className="gen-opt">
            <span>
              {GEN_UI.dop.teoriya}
              <small>{extras.teoriyaNote ?? GEN_UI.dop.teoriyaNote}</small>
              {st.extras.theory && !podskazki ? (
                <small className="gen-opt__warn" role="note">
                  {GEN_UI.dop.teoriyaPodskazka}
                </small>
              ) : null}
            </span>
            <button
              type="button"
              role="switch"
              className="gen-switch"
              aria-checked={st.extras.theory}
              aria-label={GEN_UI.dop.teoriya}
              onClick={() => setRucnoe({ theory: !st.extras.theory })}
            />
          </div>
        )}
        {extras.examples === false ? null : (
          <>
            <div className="gen-opt">
              <span>
                {GEN_UI.dop.primery}
                <small>{GEN_UI.dop.primeryNote}</small>
                {st.extras.examples > 0 && !podskazki ? (
                  <small className="gen-opt__warn" role="note">
                    {GEN_UI.dop.primeryPodskazka}
                  </small>
                ) : null}
              </span>
              <button
                type="button"
                role="switch"
                className="gen-switch"
                aria-checked={st.extras.examples > 0}
                aria-label={GEN_UI.dop.primery}
                onClick={() => setRucnoe({ examples: st.extras.examples > 0 ? 0 : 1 })}
              />
            </div>
            {st.extras.examples === 0 ? null : (
              <div className="gen-opt">
                <span>{GEN_UI.dop.primeryChislo}</span>
                <div className="gen-segm" role="group" aria-label={GEN_UI.dop.primeryChislo}>
                  {([1, 2] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={st.extras.examples === k}
                      onClick={() => setRucnoe({ examples: k })}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        {extras.flag === undefined ? null : (
          <div className="gen-opt">
            <span>
              {extras.flag.title}
              <small>{extras.flag.note}</small>
            </span>
            <button
              type="button"
              role="switch"
              className="gen-switch"
              aria-checked={st.extras.flag === true}
              aria-label={extras.flag.title}
              onClick={() => setExtras({ flag: st.extras.flag !== true })}
            />
          </div>
        )}
        {(extras.flagi ?? []).map((f) => (
          <div className="gen-opt" key={f.id}>
            <span>
              {f.title}
              <small>{f.note}</small>
            </span>
            <button
              type="button"
              role="switch"
              className="gen-switch"
              aria-checked={flagVklyuchen(st.extras, f.id)}
              aria-label={f.title}
              onClick={() =>
                setExtras({
                  flagi: sFlagom(st.extras, f.id, !flagVklyuchen(st.extras, f.id)).flagi,
                })
              }
            />
          </div>
        ))}
        {extras.vybor === undefined ? null : (
          <label className="gen-opt">
            <span>{extras.vybor.title}</span>
            <select
              className="gen-input"
              value={st.extras.vybor ?? extras.vybor.poUmolchaniyu}
              onChange={(e) => setExtras({ vybor: e.target.value })}
            >
              {extras.vybor.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {extras.seriya === undefined ? null : (
          <div className="gen-opt">
            <span>
              {GEN_UI.dop.urok}
              <small>{GEN_UI.dop.urokNote}</small>
            </span>
            <Stepper
              value={st.extras.urok + 1}
              min={1}
              max={extras.seriya}
              label={GEN_UI.dop.urok}
              onChange={(v) => setExtras({ urok: v - 1 })}
            />
          </div>
        )}
        <div className="gen-opt">
          <span>
            {GEN_UI.dop.qr}
            <small>
              {hrefs?.online === undefined ? GEN_UI.dop.qrNote : GEN_UI.dop.qrNoteOnlayn}
            </small>
          </span>
          <button
            type="button"
            role="switch"
            className="gen-switch"
            aria-checked={st.extras.qr}
            aria-label={GEN_UI.dop.qr}
            onClick={() => setExtras({ qr: !st.extras.qr })}
          />
        </div>
        <label className="gen-opt">
          <span>{GEN_UI.dop.vid}</span>
          <select
            className="gen-input"
            value={st.extras.kind ?? ''}
            onChange={(e) => setKind(e.target.value === '' ? null : e.target.value)}
          >
            <option value="">{GEN_UI.dop.vidAuto}</option>
            {extras.kinds.map((k) => (
              <option key={k.id} value={k.id}>
                {k.title}
              </option>
            ))}
            <option value={SVOY_VID}>{GEN_UI.dop.vidSvoy}</option>
          </select>
        </label>
        {st.extras.kind === SVOY_VID ? (
          <label className="gen-opt">
            <span className="sr-only">{GEN_UI.dop.vidSvoy}</span>
            <input
              type="text"
              className="gen-input"
              maxLength={SVOY_MAX}
              placeholder={GEN_UI.dop.vidSvoyPlaceholder}
              value={st.extras.svoy ?? ''}
              onChange={(e) => setExtras({ svoy: e.target.value }, true)}
            />
          </label>
        ) : null}
        <label className="gen-opt">
          <span>{GEN_UI.dop.data}</span>
          <input
            type="date"
            className="gen-input"
            value={st.extras.date}
            onChange={(e) => setExtras({ date: e.target.value }, true)}
          />
        </label>
        <label className="gen-opt">
          <span>{GEN_UI.dop.uchitel}</span>
          <input
            type="text"
            className="gen-input"
            maxLength={40}
            value={st.extras.teacher}
            onChange={(e) => setExtras({ teacher: e.target.value }, true)}
          />
        </label>
      </div>
    );

  return (
    <section className="gen" aria-label="Генератор">
      <div className="gen-strip">
        <div className="gen-strip__filters">
          {config.sources.length > 1 ? (
            <div className="gen-fld">
              <span className="gen-label">{GEN_UI.istochnik}</span>
              {sourceField}
            </div>
          ) : null}
          {filtr === undefined ? null : (
            <div className="gen-fld">
              <span className="gen-label">{filtr.title}</span>
              {filtrField}
            </div>
          )}
          {hasLevels ? (
            <div className="gen-fld">
              <span className="gen-label">{GEN_UI.slozhnost}</span>
              {levelsField}
            </div>
          ) : null}
          <div className="gen-fld">
            <span className="gen-label">{GEN_UI.variantov}</span>
            <Stepper
              value={st.variants}
              min={1}
              max={config.limits.variantsMax}
              label={GEN_UI.variantov}
              onChange={setVariants}
            />
          </div>
        </div>
        <div className="gen-strip__go">
          <span className="gen-sum" title={sum.full}>
            <b>{sum.main}</b>
            <small>{sum.rest}</small>
            {ostalos === null || (polnyy && !besplatnyy) ? null : (
              <small className="gen-sum__probnaya" data-testid="gen-probnye">
                {besplatnyy ? GEN_UI.dostup.besplatno : GEN_UI.dostup.ostalos(ostalos)}
              </small>
            )}
          </span>
          {go}
        </div>
        <div className="gen-strip__chips">
          <KnopkaFiltrov n={aktivnye.length} onClick={() => setOverlay({ kind: 'filters' })} />
          <button type="button" onClick={() => setOverlay({ kind: 'filters' })}>
            {variantsText(st.variants)}
          </button>
        </div>
        {aktivnye.length > 0 ? <div className="gen-strip__active">{aktivnyeBlock}</div> : null}
      </div>

      <div className="gen-cols">
        <div className="gen-cfg">
          <div className="gen-presets__head">
            <span className="gen-label">{GEN_UI.bystryyStart}</span>
            {presetId === null ? <span className="gen-hint">{GEN_UI.svoya}</span> : null}
          </div>
          <div className="gen-presets" role="group" aria-label={GEN_UI.bystryyStart}>
            {config.presets.map((p) => (
              <button
                key={p.id}
                type="button"
                className="gen-preset"
                aria-pressed={presetId === p.id}
                onClick={() => applyPreset(p.id)}
              >
                <b>
                  <Podpis text={p.title} html={mathHtml(p.title)} />
                </b>
                <span>
                  <Podpis text={p.sub} html={mathHtml(p.sub)} />
                </span>
              </button>
            ))}
          </div>

          <section className="gen-card gen-sostav" aria-label={GEN_UI.sostav}>
            <div className="gen-sostav__head">
              <h2>{st.variants > 1 ? GEN_UI.sostavVarianta : GEN_UI.sostav}</h2>
              <span>{tasksText(st.plan.length)}</span>
            </div>
            {pick ? <p className="gen-pick">{GEN_UI.pickHint}</p> : null}
            {config.topics.map((t) => {
              const n = counts[t.id] ?? 0;
              const allowed = topicAllowed(t, st.source);
              const bank = t.subtypes.reduce((a, s) => a + s.bank, 0);
              const meta = !allowed
                ? GEN_UI.netVIstochnike
                : (t.note ?? (st.source === 'new' ? GEN_UI.generiruyutsya : GEN_UI.vBanke(bank)));
              /* Темы, которой нет в открытом банке, — пометка бейджем, а не
                 серым: добавить её можно, задачи будут авторские. */
              const bezBanka = allowed && t.sources !== undefined && !t.sources.includes('bank');
              const isOpen = open[t.id] === true;
              return (
                <div key={t.id} className="gen-trow-wrap">
                  <div
                    className={clsx(
                      'gen-trow',
                      n === 0 && 'is-off',
                      !allowed && 'is-disabled',
                      pick && n > 0 && 'is-pick',
                    )}
                  >
                    <span className="gen-trow__icon">
                      {/* Без своего значка — метка темы в кружке (группы A–C №2,
                          римская цифра раздела №3). Длинный id в кружок не
                          пишется: он не для глаз, вместо него — точка. */}
                      {icons?.[t.id] ?? (
                        <span className="gen-trow__letter no-math-check" aria-hidden="true">
                          {t.mark ?? (t.id.length <= 2 ? t.id : '•')}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      className="gen-trow__name"
                      aria-expanded={isOpen}
                      onClick={() => setOpen((o) => ({ ...o, [t.id]: !isOpen }))}
                    >
                      {t.titleHtml === undefined ? (
                        <b>{t.title}</b>
                      ) : (
                        <b dangerouslySetInnerHTML={{ __html: t.titleHtml }} />
                      )}
                      {/* Мета-строка — неразрывными кусками: «в банке 16 ·» и
                          «подтипы ⌄» не рвутся посередине; не влезают — «подтипы»
                          целиком уходят на следующую строку. */}
                      <small className="gen-trow__meta">
                        {bezBanka ? (
                          <span className="gen-tag">{meta}</span>
                        ) : (
                          <span
                            className={clsx(
                              'gen-trow__metatext',
                              allowed && t.note !== undefined && 'is-note',
                            )}
                          >
                            {meta} ·
                          </span>
                        )}
                        <span className="gen-trow__podtipy">
                          {GEN_UI.podtipy}
                          <GenIcon
                            name="chevron"
                            className={clsx('gen-chev', isOpen && 'is-open')}
                          />
                        </span>
                      </small>
                    </button>
                    {n === 0 ? (
                      <button
                        type="button"
                        className="gen-add"
                        disabled={!allowed}
                        onClick={() => setTopic(t, 1)}
                      >
                        {GEN_UI.dobavit}
                      </button>
                    ) : (
                      <Stepper
                        value={n}
                        min={0}
                        max={ZADACH_NA_LIST_MAX}
                        label={t.title}
                        onChange={(v) => setTopic(t, v)}
                      />
                    )}
                  </div>
                  {hasLevels && n > 0 && !topicHasLevels(t, st.levels) ? (
                    <p className="gen-hint gen-trow__warn">{GEN_UI.netUrovnya}</p>
                  ) : null}
                  {isOpen ? (
                    <div className="gen-subs">
                      {t.subtypes.map((s) => {
                        const k = st.plan.filter((x) => x.id === s.id).length;
                        return (
                          <div key={s.id} className="gen-sub">
                            <span className="gen-sub__text">
                              <span className="gen-sub__name">
                                <Podpis text={s.title} html={s.titleHtml} />
                              </span>
                              {/* Мета-строка: номер прототипа бейджем, звёзды — в конце. */}
                              <span className="gen-sub__meta">
                                <span className="gen-sub__code no-math-check">
                                  {codeLabel(s.code)}
                                </span>
                                {hasLevels ? (
                                  <span
                                    className="gen-sub__lv"
                                    aria-label={`Сложность ${urovniPodtipa(s).join('–')} из ${config.levels.length}`}
                                  >
                                    {levelsText(urovniPodtipa(s))}
                                  </span>
                                ) : null}
                              </span>
                            </span>
                            <Stepper
                              value={k}
                              min={0}
                              max={ZADACH_NA_LIST_MAX}
                              label={s.title}
                              onChange={(v) => {
                                if (allowed) changePlan(setSubtypeCount(config, st.plan, s.id, v));
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
            <p className="gen-hint gen-sostav__limit">{GEN_UI.limit}</p>
          </section>
          {dopControls === null ? null : (
            <section className="gen-card gen-dop" aria-label={GEN_UI.dopolnitelno}>
              <button
                type="button"
                className="gen-dop__head"
                aria-expanded={dopOpen}
                onClick={() => setDopOpen((v) => !v)}
              >
                <span>
                  <b>{GEN_UI.dopolnitelno}</b>
                  <small>
                    {extras?.theory === false && extras.examples === false
                      ? GEN_UI.dop.chtoBezRamok
                      : GEN_UI.dop.chto}
                  </small>
                </span>
                {dopCount > 0 ? <span className="gen-dop__n">{dopCount}</span> : null}
                <GenIcon name="chevron" />
              </button>
              {dopOpen ? dopControls : null}
            </section>
          )}
        </div>

        <div className="gen-pv" ref={pvRef}>
          <div className="gen-pv__bar">
            {!generated ? (
              <p className="gen-pv__demo">
                <span className="gen-badge">{GEN_UI.predpros}</span>
                <span>{GEN_UI.predprosText}</span>
              </p>
            ) : (
              <>
                {st.variants > 1 ? (
                  <div className="gen-vtabs" role="group" aria-label={GEN_UI.variant}>
                    <span>{GEN_UI.variant}</span>
                    {Array.from({ length: st.variants }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-pressed={variant === i}
                        onClick={() => setVariant(i)}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="gen-segm" role="group" aria-label={GEN_UI.chey}>
                  <button type="button" aria-pressed={!teacher} onClick={() => setTeacher(false)}>
                    {GEN_UI.uchenik}
                  </button>
                  <button type="button" aria-pressed={teacher} onClick={() => setTeacher(true)}>
                    {GEN_UI.uchitel}
                  </button>
                </div>
                <span className="gen-pv__sp" />
                <a
                  className={clsx(
                    'btn btn--secondary btn--sm gen-pv__pdf',
                    kit === null && 'is-disabled',
                  )}
                  href={
                    kit === null
                      ? undefined
                      : teacher
                        ? kit.teacherHref
                        : withSpace(kit.studentHref, space)
                  }
                  target="_blank"
                  rel="noopener"
                  aria-disabled={kit === null || undefined}
                  onClick={() => mark([teacher ? 'teacher' : 'student'])}
                >
                  <GenIcon name="pdf" />
                  {GEN_UI.skachatPdf}
                </a>
                <span className="gen-pv__desk">
                  <a
                    className={clsx('btn btn--secondary btn--sm', hrefs === null && 'is-disabled')}
                    href={hrefs === null ? undefined : withSpace(hrefs.all, space)}
                    target="_blank"
                    rel="noopener"
                    onClick={() => mark(['student', 'teacher'])}
                  >
                    <GenIcon name="files" />
                    {GEN_UI.vseOdnim}
                  </a>
                  {hrefs?.online === undefined ? null : (
                    <a
                      className="btn btn--ghost btn--sm"
                      href={hrefs.online}
                      target="_blank"
                      rel="noopener"
                    >
                      <GenIcon name="play" />
                      {GEN_UI.onlayn}
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={copyLink}
                    disabled={hrefs === null}
                  >
                    <GenIcon name="link" />
                    {GEN_UI.ssylka}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setOverlay({ kind: 'kits' })}
                  >
                    <GenIcon name="box" />
                    {GEN_UI.moiKomplekty}
                  </button>
                </span>
                <button
                  type="button"
                  className="gen-iconbtn gen-pv__more"
                  aria-label={GEN_UI.esche}
                  onClick={() => setOverlay({ kind: 'actions' })}
                >
                  <GenIcon name="dots" />
                </button>
              </>
            )}
          </div>
          {/* «В домашку»: лист — задачами с ответами в корзину ДЗ (только учителю). */}
          {hrefs !== null && st.seed !== null ? (
            <VDomashkuGeneratora
              config={config}
              engine={engine}
              state={{ ...st, seed: st.seed }}
              link={hrefs.link}
              sheet={sheet}
            />
          ) : null}
          {generated && vodyanoy ? <VodyanoyPlashka /> : null}
          {generated && sheet?.note ? (
            <p className="gen-pv__note" role="status">
              {sheet.note}
            </p>
          ) : null}
          <div className="gen-pv__scroll">
            {tasks.length > 0 ? (
              <GenSheetView
                config={config}
                tasks={tasks}
                subtitle={engine.subtitle(st)}
                teacher={generated && teacher}
                live={live}
                levels={taskLevel}
                extras={st.extras}
                qr={st.extras.qr ? qr : null}
                space={space}
                onAction={onTask}
                onMove={move}
                onRakurs={onRakurs}
              />
            ) : (
              <p className="gen-pv__empty">{empty ? GEN_UI.pustoy : GEN_UI.sobiraem}</p>
            )}
          </div>
        </div>
      </div>

      {/* Телефон: одна строка — сводка (тап — фильтры) и кнопка; справа
          ячейка под кнопку «?» сайта, чтобы та не ложилась на кнопки. */}
      <div className="gen-actbar">
        <button
          type="button"
          className="gen-sum gen-actbar__sum"
          title={sum.full}
          onClick={() => setOverlay({ kind: 'filters' })}
        >
          <b>{sum.main}</b>
          {sum.rest === '' ? null : <small>{sum.rest}</small>}
        </button>
        {go}
      </div>

      {toast === null ? null : <GenToast text={toast} />}

      {overlay?.kind === 'filters' ? (
        <GenWindow
          title={GEN_UI.filtry}
          onClose={closeOverlay}
          foot={
            <button
              type="button"
              className="btn btn--primary btn--lg gen-wide"
              onClick={closeOverlay}
            >
              {GEN_UI.gotovo(tasksText(st.plan.length))}
            </button>
          }
        >
          <div className="gen-flt">
            {config.sources.length > 1 ? (
              <Pole label={GEN_UI.istochnik}>
                {sourceField}
                <p className="gen-hint">{source?.note}</p>
              </Pole>
            ) : null}
            {filtr === undefined ? null : (
              <Pole label={filtr.title}>
                {filtrField}
                <p className="gen-hint">{filtrNow?.note}</p>
              </Pole>
            )}
            {hasLevels ? (
              <Pole label={GEN_UI.slozhnost}>
                {levelsField}
                <ul className="gen-flt__lv">
                  {config.levels.map(({ level, words }) => (
                    <li key={level}>
                      <b>{stars(level)}</b> {words}
                    </li>
                  ))}
                </ul>
                <p className="gen-hint">{GEN_UI.levelsHint}</p>
              </Pole>
            ) : null}
            {aktivnyeBlock}
          </div>
          <section className="gen-sec">
            <h3>{GEN_UI.variantov}</h3>
            <Stepper
              value={st.variants}
              min={1}
              max={config.limits.variantsMax}
              label={GEN_UI.variantov}
              onChange={setVariants}
            />
          </section>
          {dopControls === null ? null : (
            <section className="gen-sec">
              <h3>{GEN_UI.dopolnitelno}</h3>
              {dopControls}
            </section>
          )}
        </GenWindow>
      ) : null}

      {overlay?.kind === 'task' ? (
        <GenWindow title={GEN_UI.zadacha(indexOf(overlay.pos) + 1)} onClose={closeOverlay}>
          <button
            type="button"
            className="gen-menu-item"
            onClick={() => onTask(overlay.pos, 'swap')}
          >
            <GenIcon name="swap" />
            {GEN_UI.zamenit}
          </button>
          {st.plan.length > 1 ? (
            <div className="gen-menu-row">
              <button
                type="button"
                className="gen-menu-item"
                disabled={indexOf(overlay.pos) <= 0}
                onClick={() => onTask(overlay.pos, 'up')}
              >
                <GenIcon name="up" />
                {GEN_UI.vyshe}
              </button>
              <button
                type="button"
                className="gen-menu-item"
                disabled={indexOf(overlay.pos) >= st.plan.length - 1}
                onClick={() => onTask(overlay.pos, 'down')}
              >
                <GenIcon name="down" />
                {GEN_UI.nizhe}
              </button>
            </div>
          ) : null}
          {taskLevel ? (
            <>
              <div className="gen-menu-item is-static">
                <GenIcon name="star" />
                {GEN_UI.drugoyUroven}
              </div>
              {levelCards(overlay.pos)}
            </>
          ) : null}
          <button
            type="button"
            className="gen-menu-item is-danger"
            onClick={() => onTask(overlay.pos, 'remove')}
          >
            <GenIcon name="x" />
            {GEN_UI.ubrat}
          </button>
        </GenWindow>
      ) : null}

      {overlay?.kind === 'level' ? (
        <GenWindow
          title={`${GEN_UI.drugoyUroven} · ${GEN_UI.zadacha(indexOf(overlay.pos) + 1).toLowerCase()}`}
          onClose={closeOverlay}
        >
          {levelCards(overlay.pos)}
        </GenWindow>
      ) : null}

      {overlay?.kind === 'actions' ? (
        <GenWindow title={GEN_UI.esche} onClose={closeOverlay}>
          <a
            className="gen-menu-item"
            href={hrefs === null ? undefined : withSpace(hrefs.all, space)}
            target="_blank"
            rel="noopener"
            onClick={() => {
              mark(['student', 'teacher']);
              closeOverlay();
            }}
          >
            <GenIcon name="files" />
            {GEN_UI.vseOdnim}
          </a>
          {hrefs?.online === undefined ? null : (
            <a
              className="gen-menu-item"
              href={hrefs.online}
              target="_blank"
              rel="noopener"
              onClick={closeOverlay}
            >
              <GenIcon name="play" />
              {GEN_UI.onlayn}
            </a>
          )}
          <button type="button" className="gen-menu-item" onClick={copyLink}>
            <GenIcon name="link" />
            {GEN_UI.ssylka}
          </button>
          <button
            type="button"
            className="gen-menu-item"
            onClick={() => setOverlay({ kind: 'kits' })}
          >
            <GenIcon name="box" />
            {GEN_UI.moiKomplekty}
          </button>
        </GenWindow>
      ) : null}

      {overlay?.kind === 'kits' ? (
        <GenWindow title={GEN_UI.komplekty.title} onClose={closeOverlay}>
          <GenKits
            scope={config.scope}
            slot={config.slot}
            onOpen={openKit}
            onSeed={(id) => {
              setSt({ ...st, seed: id, zameny: {} });
              setGenerated(true);
            }}
          />
        </GenWindow>
      ) : null}

      {overlay?.kind === 'tarif' ? (
        <ProbnayaPotrachena
          tekst={GEN_UI.dostup.potrachena.generator(nomerGeneratora(config.scope))}
          nomer={nomerDlyaStatistiki(config.scope)}
          scope={config.scope}
          onClose={closeOverlay}
        />
      ) : null}

      {overlay?.kind === 'link' ? (
        <GenWindow title={GEN_UI.ssylka} onClose={closeOverlay}>
          <p className="gen-hint">{GEN_UI.ssylkaRuchnaya}</p>
          <input
            className="input gen-wide"
            readOnly
            value={overlay.href}
            onFocus={(e) => e.currentTarget.select()}
          />
        </GenWindow>
      ) : null}
    </section>
  );
}
