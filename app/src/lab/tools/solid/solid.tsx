'use client';

import { LC } from '../../core/colors';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { registerTool } from '../../core/registry';
import { CM, type ContextAction, type Item, type ToolApi } from '../../core/types';
import { edges, makeSolid, surfaceArea, volume, type SolidKind } from '../../math/polyhedra';
import { flatNet, planNet, coneNet } from '../../math/net';
import { fmt } from '../../math/vec';
import type { EdgePoint, Section } from '../../math/section';
import { Solid3D, type LiniyaSceny, type PloskostSceny, type Popadanie, type RenderMode, type SceneSpec, type ShagiSceny, type SolidInfo, type Stroyka } from './Solid3D';
import { shagiSecheniya } from '../../math/shagiSecheniya';
import { newId } from '../../core/ids';
import { koordinaty, naOsi, nachaloV, novoeImya, opisanie, polozhenie, refPolozhenie, type Gde, type Obj, type Ref, type Tochka } from '../../math/tochki';
import { pochemuNetPeresech, ploskiy } from '../../math/peresecheniya';
import { izmerit, takoeZhe, zhivye, type Cel, type Chertezh, type Izmerenie, type Masshtab } from '../../math/izmereniya';
import { cherezDve, geometriya, novoeImyaLinii, opisanieLinii, takayaZhe, type Liniya, type Opora } from '../../math/pryamye';
import { geometriyaPl, novoeImyaPl, opisaniePl, pochemuNet, sechenie, takayaZhePl, udalitVse, type PlOpora, type Ploskost } from '../../math/ploskosti';
import type { V3 } from '../../math/vec';
import { StroykaTela, type Instrument } from './StroykaTela';
import { postroenieDlyaTela } from '../../math/smenaTela';
import { noviyPoryadok, protokol, type Zapis } from '../../math/protokol';
import { chertezhSvg } from './chertezhSvg';
import { download } from '../../core/exportPng';
import { ostavitSvoyRakurs, useVrashchenieObshchee } from '../../core/vrashchenie';
import { VidUchitelya } from '../../ui/VidUchitelya';
import { VidTela } from './VidTela';

/** prostranstvo — пустое пространство: оси и сетка без тела. */
export type BodyKind = SolidKind | 'cylinder' | 'cone' | 'sphere' | 'prostranstvo';

export interface SolidProps {
  kind: BodyKind;
  n: number;
  a: number;
  b: number;
  c: number;
  h: number;
  mode: RenderMode;
  labels: boolean;
  unfold: number;
  section: EdgePoint[] | null;
  diagonals: boolean;
  height: boolean;
  measure: string;
  yaw: number;
  pitch: number;
  /** Масштаб вида (math/kamera.ts): 1 — фигура во всё окно. */
  zoom: number;
  /** Оси x, y, z с делениями. */
  osi: boolean;
  /** Сетка плоскости xOy. */
  setka: boolean;
  /** Точки построений (math/tochki.ts). */
  tochki: Tochka[];
  /** Прямые, отрезки, лучи построений (math/pryamye.ts). */
  linii: Liniya[];
  /** Плоскости построений (math/ploskosti.ts). */
  ploskosti: Ploskost[];
  /** Измерения на чертеже (math/izmereniya.ts). */
  izmereniya: Izmerenie[];
  /** Сечение плоскостью pl по шагам, открыт шаг i — общее для всех на доске. */
  poShagam: { pl: string; i: number } | null;
  /** Порядок построения (id точек, прямых, плоскостей, измерений) — для протокола. */
  poryadok: string[];
  /** Скрытые объекты построения: есть и держат другие, но не нарисованы. */
  skryto: string[];
  /** Протокол: построение показано до шага i (с нуля) — общее для всех на доске. */
  protokolShag: number | null;
  /** Карточка протокола у выделенной фигуры открыта (переключатель в панели фигуры). */
  protokol: boolean;
  /** Начало координат в вершине A, а не в центре основания. */
  nachaloA: boolean;
  w: number;
  hgt: number;
  color: string;
  /** Тела вращения: доля оборота образующей фигуры (1 — готовое тело). */
  revolve: number;
  /** Анимация: цель 0 или 1 и какой ползунок ведём. */
  animTo: number | null;
  animKey: 'unfold' | 'revolve';
}

const TITLE = 30;
const ROUND = new Set(['cylinder', 'cone', 'sphere']);

const NAMES: Record<BodyKind, string> = {
  tetrahedron: 'Тетраэдр',
  cube: 'Куб',
  octahedron: 'Октаэдр',
  dodecahedron: 'Додекаэдр',
  icosahedron: 'Икосаэдр',
  prism: 'Призма',
  pyramid: 'Пирамида',
  box: 'Параллелепипед',
  frustum: 'Усечённая пирамида',
  cylinder: 'Цилиндр',
  cone: 'Конус',
  sphere: 'Шар',
  prostranstvo: 'Пространство',
};

export function polyOf(p: Pick<SolidProps, 'kind' | 'n' | 'a' | 'b' | 'c' | 'h'>) {
  if (ROUND.has(p.kind) || p.kind === 'prostranstvo') return null;
  return makeSolid({ kind: p.kind as SolidKind, n: p.n, a: p.a, b: p.b, c: p.c, h: p.h });
}

function title(p: SolidProps) {
  if (p.kind === 'prism' || p.kind === 'pyramid' || p.kind === 'frustum') {
    const nm = ['', '', '', 'Треугольная', 'Четырёхугольная', 'Пятиугольная', 'Шестиугольная'][p.n] ?? `${p.n}-угольная`;
    return `${nm} ${p.kind === 'prism' ? 'призма' : p.kind === 'pyramid' ? 'пирамида' : 'усечённая пирамида'}`;
  }
  return NAMES[p.kind];
}

type Vid = { yaw: number; pitch: number; zoom: number };

const SEC_NAMES = ['K', 'L', 'M'];
const NET: Tochka[] = [];
const NET_LINIY: Liniya[] = [];
const DVUH = new Set<Instrument>(['otrezok', 'pryamaya', 'luch']);
const CHEREZ = new Set<Instrument>(['parallel', 'perp']);
const PLOSKOSTI = new Set<Instrument>(['ploskost', 'pl_parallel', 'pl_perp']);
const NET_PL: Ploskost[] = [];
const NET_IZM: Izmerenie[] = [];
const NET_ID: string[] = [];
/** Цвета плоскостей по порядку — из палитры доски. */
const CVETA_PL = [LC.amber, LC.green, LC.pink, LC.blue, LC.violet];
/** Что набрано для плоскости: точки, прямые (рёбра, оси), плоскость или грань. */
type Sbor = { refs: Ref[]; opory: Opora[]; pl: PlOpora | null };
const PUSTO: Sbor = { refs: [], opory: [], pl: null };
/** Один и тот же объект построения (ребро — в любом направлении). */
const totZhe = (a: Cel, b: Cel) =>
  ('p' in a && 'p' in b && a.p === b.p) ||
  ('v' in a && 'v' in b && a.v === b.v) ||
  ('l' in a && 'l' in b && a.l === b.l) ||
  ('pl' in a && 'pl' in b && a.pl === b.pl) ||
  ('gran' in a && 'gran' in b && a.gran === b.gran) ||
  ('os' in a && 'os' in b && a.os === b.os) ||
  ('r' in a && 'r' in b && ((a.r[0] === b.r[0] && a.r[1] === b.r[1]) || (a.r[0] === b.r[1] && a.r[1] === b.r[0])));
const odinakovo = (a: Ref, b: Ref) => ('v' in a && 'v' in b && a.v === b.v) || ('p' in a && 'p' in b && a.p === b.p);

/** Тело в координатах доски: с началом в A, если так выбрано. */
function poleTela(p: Pick<SolidProps, 'kind' | 'n' | 'a' | 'b' | 'c' | 'h' | 'nachaloA'>) {
  const b = polyOf(p);
  return b && p.nachaloA ? nachaloV(b) : b;
}

/** Сменить тело в той же системе координат (что остаётся из построений — math/smenaTela.ts). */
export function smenaTela(p: SolidProps, kind: BodyKind): Partial<SolidProps> {
  if (kind === p.kind) return {};
  const pr = PRESETS.find((x) => x.kind === kind);
  const telo: Partial<SolidProps> = {
    kind,
    n: pr?.n ?? 4,
    h: kind === 'cone' || kind === 'cylinder' ? 1.4 : kind === 'pyramid' ? 1.2 : 1,
    section: null,
    unfold: 0,
    revolve: 1,
    animTo: null,
    nachaloA: false,
    // Пустое пространство без осей ничего не показывает
    ...(kind === 'prostranstvo' ? { osi: true } : {}),
  };
  const b = postroenieDlyaTela(
    {
      tochki: p.tochki ?? NET,
      linii: p.linii ?? NET_LINIY,
      ploskosti: p.ploskosti ?? NET_PL,
      izmereniya: p.izmereniya ?? NET_IZM,
      poryadok: p.poryadok ?? NET_ID,
      skryto: p.skryto ?? NET_ID,
      poShagam: p.poShagam ?? null,
    },
    poleTela(p),
    poleTela({ ...p, ...telo }),
  );
  return {
    ...telo,
    tochki: b.tochki as Tochka[],
    linii: b.linii as Liniya[],
    ploskosti: b.ploskosti as Ploskost[],
    izmereniya: b.izmereniya as Izmerenie[],
    poryadok: b.poryadok as string[],
    skryto: b.skryto as string[],
    poShagam: b.poShagam,
    protokolShag: null,
  };
}

/** Выбор тела в панели фигуры: «Пространство» и все тела плиток. */
const TELO_V_PANELI = (): ContextAction<SolidProps> => ({
  kind: 'select',
  label: 'Фигура',
  key: 'kind',
  options: PRESETS.map((x) => ({ value: x.kind, label: x.kind === 'prostranstvo' ? 'Без тела' : x.title })),
  pick: (v, it) => smenaTela(it.props, v as BodyKind),
});

function SolidWindow({
  item,
  update: izmenitDosku,
  api,
  selected,
}: {
  item: Item<SolidProps>;
  update: (patch: Partial<SolidProps>, commit?: boolean) => void;
  api: ToolApi;
  selected: boolean;
}) {
  /* Ученик без права вращать для всех крутит фигуру у себя: ракурс живёт
     здесь и никуда не уходит (core/vrashchenie.ts). */
  const obshchiy = useVrashchenieObshchee();
  /* Всё, что меняет построение, ведёт и порядок построения для протокола:
     новое — в конец, удалённое — прочь; новое вне показа по шагам —
     показ закрывается, иначе построенного не видно. */
  const obshcheeIzmenenie = useCallback(
    (patch: Partial<SolidProps>, commit?: boolean) => {
      if (patch.tochki || patch.linii || patch.ploskosti || patch.izmereniya) {
        const pp = item.props;
        const ids = [
          ...(patch.tochki ?? pp.tochki ?? []),
          ...(patch.linii ?? pp.linii ?? []),
          ...(patch.ploskosti ?? pp.ploskosti ?? []),
          ...(patch.izmereniya ?? pp.izmereniya ?? []),
        ].map((x) => x.id);
        const bylo = pp.poryadok ?? NET_ID;
        const stalo = noviyPoryadok(bylo, ids);
        const est = new Set(ids);
        const skr = pp.skryto ?? NET_ID;
        const skr2 = skr.filter((id) => est.has(id));
        const bylyId = new Set([...(pp.tochki ?? []), ...(pp.linii ?? []), ...(pp.ploskosti ?? []), ...(pp.izmereniya ?? [])].map((x) => x.id));
        const novoe = ids.some((id) => !bylyId.has(id));
        patch = {
          ...patch,
          ...(stalo !== bylo ? { poryadok: stalo } : {}),
          ...(skr2.length !== skr.length ? { skryto: skr2 } : {}),
          ...(novoe && pp.protokolShag != null ? { protokolShag: null } : {}),
        };
      }
      izmenitDosku(patch, commit);
    },
    [izmenitDosku, item.props],
  );
  const [svoy, setSvoy] = useState<Vid | null>(null);
  // Учитель разрешил вращать для всех — свой ракурс больше не нужен
  const [bylObshchiy, setBylObshchiy] = useState(obshchiy);
  if (bylObshchiy !== obshchiy) {
    setBylObshchiy(obshchiy);
    if (obshchiy) setSvoy(null);
  }
  const update = useCallback(
    (patch: Partial<SolidProps>, commit?: boolean) => {
      if (obshchiy || (patch.yaw === undefined && patch.pitch === undefined && patch.zoom === undefined)) {
        obshcheeIzmenenie(patch, commit);
        return;
      }
      const { yaw, pitch, zoom, ...rest } = patch;
      setSvoy((s) => ({
        yaw: yaw ?? s?.yaw ?? item.props.yaw,
        pitch: pitch ?? s?.pitch ?? item.props.pitch,
        zoom: zoom ?? s?.zoom ?? item.props.zoom,
      }));
      if (Object.keys(rest).length > 0) obshcheeIzmenenie(rest, commit);
    },
    [obshchiy, obshcheeIzmenenie, item.props.yaw, item.props.pitch, item.props.zoom],
  );
  const p = svoy ? { ...item.props, ...svoy } : item.props;
  const poly = useMemo(() => poleTela(p), [p.kind, p.n, p.a, p.b, p.c, p.h, p.nachaloA]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Построения: инструмент, выбранная точка, первая опора середины —
     у каждого свои, на доску уходят только сами точки. */
  const tochki = p.tochki ?? NET;
  const linii = p.linii ?? NET_LINIY;
  const ploskosti = p.ploskosti ?? NET_PL;
  const [aktivnayaPl, setAktivnayaPl] = useState<string | null>(null);
  const [sbor, setSbor] = useState<Sbor>(PUSTO);
  const [instr, setInstr] = useState<Instrument>(null);
  const [aktivnaya, setAktivnaya] = useState<string | null>(null);
  const [aktivnayaL, setAktivnayaL] = useState<string | null>(null);
  const [pervaya, setPervaya] = useState<Ref | null>(null);
  /** Параллель и перпендикуляр: выбранная прямая, ребро или ось. */
  const [opora, setOpora] = useState<Opora | null>(null);
  /** Пересечение: первый выбранный объект. */
  /** Пересечение и измерение: первый выбранный объект. */
  const [obj, setObj] = useState<Cel | null>(null);
  const izmereniya = p.izmereniya ?? NET_IZM;
  const [aktivnoeI, setAktivnoeI] = useState<string | null>(null);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const [fokus, setFokus] = useState(0);
  const posledneeNazhatie = useRef<{ id: string; t: number } | null>(null);
  const sbrosit = () => {
    setInstr(null);
    setAktivnaya(null);
    setAktivnayaL(null);
    setPervaya(null);
    setOpora(null);
    setOshibka(null);
    setAktivnayaPl(null);
    setSbor(PUSTO);
    setObj(null);
    setAktivnoeI(null);
  };
  if (!selected && (instr || aktivnaya || aktivnayaL || aktivnayaPl || aktivnoeI || pervaya || opora || obj || sbor !== PUSTO)) sbrosit();
  /** Прямые и плоскости — опоры точек пересечения. */
  const ext = useMemo(() => ({ linii, ploskosti }), [linii, ploskosti]);
  const naydeny = useMemo(
    () =>
      tochki.flatMap((t) => {
        const q = polozhenie(t, poly, tochki, undefined, ext);
        return q ? [{ id: t.id, imya: t.imya, gde: t.gde, p: q }] : [];
      }),
    [tochki, poly, ext],
  );
  const vybrannaya = aktivnaya ? tochki.find((t) => t.id === aktivnaya) ?? null : null;
  const mir = useMemo(() => ({ poly, tochki, linii, ploskosti }), [poly, tochki, linii, ploskosti]);
  const vybrannayaPl = aktivnayaPl ? ploskosti.find((q) => q.id === aktivnayaPl) ?? null : null;
  const ploskostiSceny = useMemo<(PloskostSceny & { s: Section | null })[]>(
    () =>
      ploskosti.flatMap((q, i) => {
        const g = geometriyaPl(q, mir);
        if (!g) return [];
        const s = poly ? sechenie(poly, g) : null;
        return [{ id: q.id, imya: q.imya, g, cvet: CVETA_PL[i % CVETA_PL.length]!, sech: s?.points ?? null, s }];
      }),
    [ploskosti, mir, poly],
  );
  /** Сечение тела плоскостью — словами: «Сечение α: шестиугольник, S = 0,65». */
  const sechenieSlovami = (id: string) => {
    const q = ploskostiSceny.find((x) => x.id === id);
    return q?.s ? `Сечение ${q.imya}: ${q.s.type}, S = ${fmt(q.s.area, 3)}` : null;
  };
  const vybrannayaL = aktivnayaL ? linii.find((l) => l.id === aktivnayaL) ?? null : null;
  const liniiSceny = useMemo<LiniyaSceny[]>(
    () =>
      linii.flatMap((l) => {
        const g = geometriya(l, mir);
        return g ? [{ id: l.id, imya: cherezDve(l) ? null : l.imya, g }] : [];
      }),
    [linii, mir],
  );
  const podsvetka = useMemo<[V3, V3][]>(() => {
    const out: [V3, V3][] = [];
    const pervyy = obj && ('r' in obj || 'os' in obj) ? [obj] : [];
    for (const k of [...(opora ? [opora] : []), ...sbor.opory, ...pervyy]) {
      if ('r' in k) {
        const A = poly?.vertices[k.r[0]];
        const B = poly?.vertices[k.r[1]];
        if (A && B) out.push([A, B]);
      } else if ('os' in k) {
        const S = poly ? Math.max(...poly.vertices.flat().map(Math.abs)) * 1.3 : 1.5;
        out.push([naOsi(k.os, -S), naOsi(k.os, S)]);
      }
    }
    // Грань — опора параллельной плоскости: её контур
    const gran = sbor.pl && 'gran' in sbor.pl ? sbor.pl.gran : obj && 'gran' in obj ? obj.gran : null;
    if (gran !== null && poly) {
      const f = poly.faces[gran] ?? [];
      f.forEach((a, i) => out.push([poly.vertices[a]!, poly.vertices[f[(i + 1) % f.length]!]!]));
    }
    return out;
  }, [opora, sbor, obj, poly]);
  const zanyato = useMemo(
    () => [...(poly?.labels ?? []), ...(p.section ? SEC_NAMES : []), ...tochki.map((t) => t.imya)],
    [poly, p.section, tochki],
  );
  /* Сечение по шагам: шаги считаются из построения, на доске — только номер */
  const poShagam = p.poShagam ?? null;
  const shagiPl = poShagam ? (ploskosti.find((q) => q.id === poShagam.pl) ?? null) : null;
  const shagiVse = useMemo(() => (shagiPl ? shagiSecheniya(shagiPl, mir, zanyato) : null), [shagiPl, mir, zanyato]);
  const spisok = shagiVse && 'shagi' in shagiVse ? shagiVse.shagi : null;
  const nomer = spisok && poShagam ? Math.max(0, Math.min(poShagam.i, spisok.length - 1)) : 0;
  const shagiSceny = useMemo<ShagiSceny | null>(() => {
    if (!spisok || !shagiPl) return null;
    const do_ = spisok.slice(0, nomer + 1);
    const tek = spisok[nomer]!;
    return {
      tochki: do_.flatMap((x) => x.tochki),
      storony: do_.flatMap((x) => x.storony),
      vspom: do_.flatMap((x) => x.vspom),
      novye: [...tek.storony, ...tek.vspom],
      cvet: ploskostiSceny.find((q) => q.id === shagiPl.id)?.cvet ?? LC.amber,
    };
  }, [spisok, nomer, shagiPl, ploskostiSceny]);
  /** Плоскость и её сечение целиком — только на последнем шаге. */
  const ploskostiNaChertezhe = useMemo(
    () => (spisok && shagiPl && !spisok[nomer]?.itog ? ploskostiSceny.filter((q) => q.id !== shagiPl.id) : ploskostiSceny),
    [spisok, shagiPl, nomer, ploskostiSceny],
  );
  const poShagamNachat = (id: string) => {
    const q = ploskosti.find((x) => x.id === id);
    const r = q ? shagiSecheniya(q, mir, zanyato) : null;
    if (!r || 'net' in r) {
      setOshibka(r?.net ?? 'Плоскости нет');
      return;
    }
    sbrosit();
    obshcheeIzmenenie({ poShagam: { pl: id, i: 0 } });
  };
  const vydeleno = useMemo(() => {
    const out: V3[] = [];
    const pervyy = obj && ('p' in obj || 'v' in obj) ? [obj] : [];
    for (const r of [...(pervaya ? [pervaya] : []), ...sbor.refs, ...pervyy]) {
      const q = refPolozhenie(r, poly, tochki, undefined, ext);
      if (q) out.push(q);
    }
    const t = naydeny.find((x) => x.id === aktivnaya)?.p;
    if (t) out.push(t);
    return out;
  }, [pervaya, sbor, obj, aktivnaya, naydeny, poly, tochki, ext]);
  /** Центр и размер тела: по ним — дуги углов и где брать точку на линии пересечения. */
  const masshtab = useMemo<Masshtab>(() => {
    if (!poly?.vertices.length) return { c: [0, 0, 0], s: 1 };
    const v = poly.vertices;
    const c = [0, 1, 2].map((k) => v.reduce((s, q) => s + q[k]!, 0) / v.length) as V3;
    const s = Math.max(...[0, 1, 2].map((k) => Math.max(...v.map((q) => q[k]!)) - Math.min(...v.map((q) => q[k]!))));
    return { c, s: s || 1 };
  }, [poly]);
  const izmSceny = useMemo(
    () =>
      izmereniya.flatMap((iz) => {
        const ch = izmerit(iz, mir, masshtab);
        return 'net' in ch ? [] : [{ id: iz.id, ch }];
      }),
    [izmereniya, mir, masshtab],
  );
  const vybrannoeI: { id: string; ch: Chertezh } | null = (aktivnoeI && izmSceny.find((x) => x.id === aktivnoeI)) || null;
  /* Протокол построения: что строили по порядку, что скрыто, до какого шага показано */
  const poryadok = p.poryadok ?? NET_ID;
  const zapisi = useMemo(() => protokol(mir, izmereniya, poryadok, masshtab), [mir, izmereniya, poryadok, masshtab]);
  const skryto = p.skryto ?? NET_ID;
  const shag = p.protokolShag == null || !zapisi.length ? null : Math.max(0, Math.min(p.protokolShag, zapisi.length - 1));
  const vidimo = useMemo(() => {
    const skr = new Set(skryto);
    const do_ = shag === null ? null : new Set(zapisi.slice(0, shag + 1).map((z) => z.id));
    return (id: string) => !skr.has(id) && (!do_ || do_.has(id));
  }, [skryto, shag, zapisi]);
  const skryt = (id: string) => obshcheeIzmenenie({ skryto: skryto.includes(id) ? skryto.filter((x) => x !== id) : [...skryto, id] });
  /** Убрать последний шаг протокола — со всем, что на нём держится (на нём держаться может только измерение). */
  const ubratPosledniy = () => {
    const z: Zapis | undefined = zapisi.at(-1);
    if (!z) return;
    if (z.vid === 'izmerenie') {
      obshcheeIzmenenie({ izmereniya: izmereniya.filter((x) => x.id !== z.id) });
      return;
    }
    const chto = z.vid === 'tochka' ? { tochka: z.id } : z.vid === 'liniya' ? { liniya: z.id } : { ploskost: z.id };
    const ostalos = udalitVse({ tochki, linii, ploskosti }, chto);
    obshcheeIzmenenie({ ...ostalos, izmereniya: zhivye(izmereniya, ostalos) });
    setAktivnaya(null);
    setAktivnayaL(null);
    setAktivnayaPl(null);
  };
  /** Линии, взятые опорой плоскости или прямой, подсвечены; выбранная — тоже. */
  const vydelenaLiniya =
    opora && 'l' in opora ? opora.l : obj && 'l' in obj ? obj.l : (sbor.opory.find((k): k is { l: string } => 'l' in k)?.l ?? aktivnayaL);

  const dobavit = (gde: Gde) => {
    const id = newId();
    obshcheeIzmenenie({ tochki: [...tochki, { id, imya: novoeImya(zanyato), gde }] });
    setAktivnaya(id);
  };
  /** Прямые: опора под пальцем — точка, вершина или новая точка на месте. */
  const onTapLinii = (h: Popadanie | null) => {
    setOshibka(null);
    let ref: Ref | null = h?.t === 'tochka' ? { p: h.id } : h?.t === 'vershina' ? { v: h.v } : null;
    let k: Opora | null = null;
    if (CHEREZ.has(instr)) {
      if (h?.t === 'liniya') k = { l: h.id };
      else if (h?.t === 'mesto' && h.gde.t === 'rebro') k = { r: [h.gde.a, h.gde.b] };
      else if (h?.t === 'mesto' && h.gde.t === 'os') k = { os: h.gde.a };
    }
    let novye = tochki;
    // Нажали на ребро, грань, сетку — точка появляется там же, как в GeoGebra
    if (!ref && !k && h?.t === 'mesto') {
      const id = newId();
      novye = [...tochki, { id, imya: novoeImya(zanyato), gde: h.gde }];
      ref = { p: id };
    }
    if (!ref && !k) {
      setPervaya(null);
      setOpora(null);
      return;
    }
    const zapisat = (l?: Liniya) => {
      if (l) {
        obshcheeIzmenenie({ tochki: novye, linii: [...linii, l] });
        setAktivnayaL(l.id);
      } else if (novye !== tochki) obshcheeIzmenenie({ tochki: novye });
    };
    const vybrat = (l: Liniya) => {
      zapisat();
      setAktivnayaL(l.id);
      setAktivnaya(null);
    };
    if (DVUH.has(instr)) {
      if (!pervaya) {
        setPervaya(ref);
        setAktivnayaL(null);
        zapisat();
        return;
      }
      if (odinakovo(ref!, pervaya)) return;
      const nova: Liniya = { id: newId(), vid: instr as 'otrezok' | 'pryamaya' | 'luch', a: pervaya, b: ref! };
      setPervaya(null);
      const est = takayaZhe(linii, nova);
      if (est) vybrat(est);
      else {
        zapisat(nova);
        setAktivnaya(null);
      }
      return;
    }
    const P = ref ?? pervaya;
    const K = k ?? opora;
    if (!P || !K) {
      if (ref) setPervaya(ref);
      if (k) setOpora(k);
      setAktivnayaL(null);
      zapisat();
      return;
    }
    setPervaya(null);
    setOpora(null);
    const nova: Liniya = { id: newId(), vid: instr as 'parallel' | 'perp', a: P, k: K, imya: novoeImyaLinii(linii) };
    const est = takayaZhe(linii, nova);
    if (est) return vybrat(est);
    if (!geometriya(nova, { poly, tochki: novye, linii, ploskosti })) {
      zapisat();
      setOshibka(instr === 'perp' ? 'Точка лежит на этой прямой — перпендикуляр из неё не опустить' : 'Не получилось: опоры прямой больше нет');
      return;
    }
    zapisat(nova);
    setAktivnaya(null);
  };
  /**
   * Плоскости. «Плоскость» сама понимает, что набрано: три точки, прямая
   * (ребро, ось) и точка, две прямые. «∥» — точка и плоскость или грань,
   * «⊥» — точка и прямая. Нажатие на пустое место ставит там точку.
   */
  const onTapPl = (h: Popadanie | null) => {
    setOshibka(null);
    let ref: Ref | null = h?.t === 'tochka' ? { p: h.id } : h?.t === 'vershina' ? { v: h.v } : null;
    let k: Opora | null = null;
    let pl: PlOpora | null = null;
    if (instr === 'pl_parallel') {
      if (h?.t === 'ploskost') pl = { pl: h.id };
      else if (h?.t === 'mesto' && h.gde.t === 'gran') pl = { gran: h.gde.f };
    } else {
      if (h?.t === 'liniya') k = { l: h.id };
      else if (h?.t === 'mesto' && h.gde.t === 'rebro') k = { r: [h.gde.a, h.gde.b] };
      else if (h?.t === 'mesto' && h.gde.t === 'os') k = { os: h.gde.a };
    }
    let novye = tochki;
    if (!ref && !k && !pl && h?.t === 'mesto') {
      const id = newId();
      novye = [...tochki, { id, imya: novoeImya(zanyato), gde: h.gde }];
      ref = { p: id };
    }
    if (!ref && !k && !pl) {
      setSbor(PUSTO);
      return;
    }
    // Одну и ту же точку дважды не берём; у ∥ и ⊥ новая точка заменяет прежнюю
    const s: Sbor = { refs: [...sbor.refs], opory: [...sbor.opory], pl: sbor.pl };
    if (ref && !s.refs.some((r) => odinakovo(r, ref!))) s.refs = instr === 'ploskost' ? [...s.refs, ref] : [ref];
    if (k) s.opory = instr === 'ploskost' ? [...s.opory, k] : [k];
    if (pl) s.pl = pl;
    const imya = novoeImyaPl(ploskosti);
    let nova: Ploskost | null = null;
    if (instr === 'ploskost') {
      if (s.refs.length >= 3) nova = { id: newId(), vid: 'tri', a: s.refs[0]!, b: s.refs[1]!, c: s.refs[2]!, imya };
      else if (s.opory.length >= 2) nova = { id: newId(), vid: 'dve', k1: s.opory[0]!, k2: s.opory[1]!, imya };
      else if (s.opory.length && s.refs.length) nova = { id: newId(), vid: 'pryamaya', k: s.opory[0]!, a: s.refs[0]!, imya };
    } else if (instr === 'pl_parallel' && s.refs[0] && s.pl) nova = { id: newId(), vid: 'parallel', a: s.refs[0], k: s.pl, imya };
    else if (instr === 'pl_perp' && s.refs[0] && s.opory[0]) nova = { id: newId(), vid: 'perp', a: s.refs[0], k: s.opory[0], imya };
    if (!nova) {
      setSbor(s);
      setAktivnayaPl(null);
      if (novye !== tochki) obshcheeIzmenenie({ tochki: novye });
      return;
    }
    setSbor(PUSTO);
    const est = takayaZhePl(ploskosti, nova);
    if (est || !geometriyaPl(nova, { ...mir, tochki: novye })) {
      if (novye !== tochki) obshcheeIzmenenie({ tochki: novye });
      if (est) setAktivnayaPl(est.id);
      else setOshibka(pochemuNet(nova));
      return;
    }
    obshcheeIzmenenie({ tochki: novye, ploskosti: [...ploskosti, nova] });
    setAktivnayaPl(nova.id);
    setAktivnaya(null);
    setAktivnayaL(null);
  };
  /**
   * Пересечение: два объекта — прямая (ребро, ось) и плоскость (грань) или
   * две прямые дают точку, две плоскости — прямую. Что строить — понятно
   * по самим объектам.
   */
  const onTapPeresech = (h: Popadanie | null) => {
    setOshibka(null);
    const x: Obj | null =
      h?.t === 'liniya'
        ? { l: h.id }
        : h?.t === 'ploskost'
          ? { pl: h.id }
          : h?.t === 'mesto' && h.gde.t === 'rebro'
            ? { r: [h.gde.a, h.gde.b] }
            : h?.t === 'mesto' && h.gde.t === 'os'
              ? { os: h.gde.a }
              : h?.t === 'mesto' && h.gde.t === 'gran'
                ? { gran: h.gde.f }
                : null;
    if (!x) {
      setObj(null);
      return;
    }
    if (!obj) {
      setObj(x);
      setAktivnaya(null);
      setAktivnayaL(null);
      setAktivnayaPl(null);
      return;
    }
    if (totZhe(obj, x)) return;
    setObj(null);
    const o = obj as Obj;
    const net = pochemuNetPeresech(o, x, mir);
    if (ploskiy(o) && ploskiy(x)) {
      const nova: Liniya = { id: newId(), vid: 'peresech', p1: o, p2: x, imya: novoeImyaLinii(linii) };
      const est = takayaZhe(linii, nova);
      if (est) setAktivnayaL(est.id);
      else if (net) setOshibka(net);
      else {
        obshcheeIzmenenie({ linii: [...linii, nova] });
        setAktivnayaL(nova.id);
      }
      return;
    }
    const a = obj as Obj;
    const est = tochki.find((t) => t.gde.t === 'peresech' && ((totZhe(t.gde.a, a) && totZhe(t.gde.b, x)) || (totZhe(t.gde.a, x) && totZhe(t.gde.b, a))));
    if (est) setAktivnaya(est.id);
    else if (net) setOshibka(net);
    else dobavit({ t: 'peresech', a, b: x });
  };
  /** Измерить: два объекта — точки, прямые, рёбра, оси, плоскости, грани. */
  const onTapIzm = (h: Popadanie | null) => {
    setOshibka(null);
    const x: Cel | null =
      h?.t === 'tochka'
        ? { p: h.id }
        : h?.t === 'vershina'
          ? { v: h.v }
          : h?.t === 'liniya'
            ? { l: h.id }
            : h?.t === 'ploskost'
              ? { pl: h.id }
              : h?.t === 'mesto' && h.gde.t === 'rebro'
                ? { r: [h.gde.a, h.gde.b] }
                : h?.t === 'mesto' && h.gde.t === 'os'
                  ? { os: h.gde.a }
                  : h?.t === 'mesto' && h.gde.t === 'gran'
                    ? { gran: h.gde.f }
                    : null;
    if (!x) {
      setObj(null);
      return;
    }
    if (!obj) {
      setObj(x);
      setAktivnoeI(null);
      return;
    }
    if (totZhe(obj, x)) return;
    const a = obj;
    setObj(null);
    const est = takoeZhe(izmereniya, a, x);
    if (est) {
      setAktivnoeI(est.id);
      return;
    }
    const ch = izmerit({ a, b: x }, mir, masshtab);
    if ('net' in ch) {
      setOshibka(ch.net);
      return;
    }
    const novoe: Izmerenie = { id: newId(), a, b: x };
    obshcheeIzmenenie({ izmereniya: [...izmereniya, novoe] });
    setAktivnoeI(novoe.id);
  };
  const onTap = (h: Popadanie | null) => {
    if (instr === 'izmerit') {
      onTapIzm(h);
      return;
    }
    if (instr === 'peresech') {
      onTapPeresech(h);
      return;
    }
    if (DVUH.has(instr) || CHEREZ.has(instr)) {
      onTapLinii(h);
      return;
    }
    if (PLOSKOSTI.has(instr)) {
      onTapPl(h);
      return;
    }
    if (h?.t === 'tochka') {
      const sey = performance.now();
      const pr = posledneeNazhatie.current;
      posledneeNazhatie.current = { id: h.id, t: sey };
      // Двойное нажатие на точку — переименовать
      if (instr !== 'seredina' && pr?.id === h.id && sey - pr.t < 450) setFokus((f) => f + 1);
    }
    if (instr === 'seredina') {
      const ref: Ref | null = h?.t === 'tochka' ? { p: h.id } : h?.t === 'vershina' ? { v: h.v } : null;
      if (!ref || !pervaya) {
        setPervaya(ref);
        return;
      }
      if (odinakovo(ref, pervaya)) return;
      setPervaya(null);
      const est = tochki.find((t) => t.gde.t === 'seredina' && ((odinakovo(t.gde.a, ref) && odinakovo(t.gde.b, pervaya)) || (odinakovo(t.gde.b, ref) && odinakovo(t.gde.a, pervaya))));
      if (est) setAktivnaya(est.id);
      else dobavit({ t: 'seredina', a: pervaya, b: ref });
      return;
    }
    if (instr === 'tochka' && h?.t === 'mesto') {
      dobavit(h.gde);
      return;
    }
    setAktivnaya(h?.t === 'tochka' ? h.id : null);
    setAktivnayaL(h?.t === 'liniya' ? h.id : null);
    setAktivnayaPl(h?.t === 'ploskost' ? h.id : null);
    setAktivnoeI(h?.t === 'izmerenie' ? h.id : null);
  };
  const onSdvig = (id: string, gde: Gde) =>
    obshcheeIzmenenie({ tochki: tochki.map((t) => (t.id === id ? { ...t, gde } : t)) }, false);
  const stroyka: Stroyka = {
    vybor: instr !== null && instr !== 'tochka',
    linii: instr === null || CHEREZ.has(instr) || instr === 'ploskost' || instr === 'pl_perp' || instr === 'peresech' || instr === 'izmerit',
    ploskosti: instr === null ? 'pervye' : instr === 'pl_parallel' ? 'blizhe' : instr === 'peresech' || instr === 'izmerit' ? 'sechenie' : 'net',
    izmereniya: instr === null,
    onTap,
    onSdvig,
  };
  /** Delete: выбранная точка, прямая или плоскость — со всем, что на ней построено. */
  const udalitTochku = useCallback(() => {
    if (aktivnoeI) {
      obshcheeIzmenenie({ izmereniya: izmereniya.filter((x) => x.id !== aktivnoeI) });
      setAktivnoeI(null);
      return;
    }
    const chto = aktivnayaPl ? { ploskost: aktivnayaPl } : aktivnayaL ? { liniya: aktivnayaL } : aktivnaya ? { tochka: aktivnaya } : null;
    if (!chto) return;
    // Ушли точки, прямые, плоскости — уходят и измерения между ними
    const ostalos = udalitVse({ tochki, linii, ploskosti }, chto);
    obshcheeIzmenenie({ ...ostalos, izmereniya: zhivye(izmereniya, ostalos) });
    setAktivnaya(null);
    setAktivnayaL(null);
    setAktivnayaPl(null);
  }, [aktivnaya, aktivnayaL, aktivnayaPl, aktivnoeI, tochki, linii, ploskosti, izmereniya, obshcheeIzmenenie]);

  /* Delete убирает выбранную точку, а не всю фигуру; Esc — выход из построения */
  useEffect(() => {
    if (!selected || (!aktivnaya && !aktivnayaL && !aktivnayaPl && !aktivnoeI && !instr && !pervaya)) return undefined;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if ((aktivnaya || aktivnayaL || aktivnayaPl || aktivnoeI) && (e.key === 'Delete' || e.key === 'Backspace')) udalitTochku();
      else if (e.key === 'Escape') sbrosit();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [selected, aktivnaya, aktivnayaL, aktivnayaPl, aktivnoeI, instr, pervaya, udalitTochku]);
  /* Видимые объекты — отдельно от ракурса: новый массив на каждый поворот
     пересобирал всю сцену (сетки, материалы, шейдеры) на каждое движение
     пальца, и фигура с построениями «висла». */
  const tochkiVidno = useMemo(() => naydeny.filter((t) => vidimo(t.id)), [naydeny, vidimo]);
  const liniiVidno = useMemo(() => liniiSceny.filter((l) => vidimo(l.id)), [liniiSceny, vidimo]);
  const ploskostiVidno = useMemo(() => ploskostiNaChertezhe.filter((q) => vidimo(q.id)), [ploskostiNaChertezhe, vidimo]);
  const izmVidno = useMemo(() => izmSceny.filter((x) => vidimo(x.id)), [izmSceny, vidimo]);
  const vydelenaPl = sbor.pl && 'pl' in sbor.pl ? sbor.pl.pl : obj && 'pl' in obj ? obj.pl : aktivnayaPl;
  const spec: SceneSpec = useMemo(
    () => ({
      poly,
      round: poly || p.kind === 'prostranstvo' ? undefined : { kind: p.kind as 'cylinder' | 'cone' | 'sphere', r: p.a / 2, h: p.h },
      mode: p.mode,
      labels: p.labels,
      unfold: p.kind === 'sphere' ? 0 : p.unfold,
      revolve: poly ? 1 : p.revolve,
      section: p.section,
      diagonals: p.diagonals,
      height: p.height,
      measure: p.measure,
      yaw: p.yaw,
      pitch: p.pitch,
      zoom: p.zoom,
      osi: p.osi,
      setka: p.setka,
      color: p.color,
      tochki: tochkiVidno,
      vydeleno,
      linii: liniiVidno,
      vydelenaLiniya,
      podsvetka,
      ploskosti: ploskostiVidno,
      shagi: shagiSceny,
      vydelenaPl,
      izmereniya: izmVidno,
      vydelenoIzm: aktivnoeI,
    }),
    [poly, p.kind, p.a, p.h, p.mode, p.labels, p.unfold, p.revolve, p.section, p.diagonals, p.height, p.measure, p.yaw, p.pitch, p.zoom, p.osi, p.setka, p.color, tochkiVidno, vydeleno, liniiVidno, vydelenaLiniya, podsvetka, ploskostiVidno, shagiSceny, vydelenaPl, izmVidno, aktivnoeI],
  );
  /* Чертёж — в SVG и на печать: та же проекция, видимое сплошным, невидимое пунктиром */
  const svg = () => chertezhSvg(spec, p.w, p.hgt);
  const skachatSvg = () => {
    const s = svg();
    if (!s) return;
    download(new Blob([s], { type: 'image/svg+xml' }), `${title(p)}.svg`);
    api.track('solid_svg');
  };
  const pechat = () => {
    const s = svg();
    if (!s) return;
    const spisokZapisey = zapisi.filter((z) => vidimo(z.id));
    pechatat(title(p), s, spisokZapisey.map((z) => z.text));
    api.track('solid_print');
  };
  const [info, setInfo] = useState<SolidInfo>({});
  const onInfo = useCallback((i: SolidInfo) => setInfo(i), []);

  /* Плавная анимация развёртки: без шагов истории, итог — одним шагом */
  const anim = useRef<number | null>(null);
  useEffect(() => {
    if (p.animTo === null) return;
    const key = p.animKey ?? 'unfold';
    const from = key === 'revolve' && p.animTo === 1 && p.revolve >= 1 ? 0 : p[key];
    const to = p.animTo;
    const t0 = performance.now();
    const dur = 1400 * Math.abs(to - from) + 1;
    api.beginGesture();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      update({ [key]: from + (to - from) * e, ...(key === 'revolve' ? { unfold: 0 } : {}), ...(k === 1 ? { animTo: null } : {}) } as Partial<SolidProps>, false);
      if (k < 1) anim.current = requestAnimationFrame(step);
      else api.endGesture();
    };
    anim.current = requestAnimationFrame(step);
    return () => {
      if (anim.current) cancelAnimationFrame(anim.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- запуск только по смене цели
  }, [p.animTo]);

  const lines: string[] = [];
  if (poly) {
    lines.push(`V = ${fmt(volume(poly), 3)}, S = ${fmt(surfaceArea(poly), 3)}`);
    if (p.section && p.unfold === 0) {
      lines.push(info.section ? `Сечение KLM: ${info.section.type}, S = ${fmt(info.section.area, 3)}` : 'Точки K, L, M не задают плоскость');
    }
  } else if (p.kind !== 'prostranstvo') {
    const r = p.a / 2;
    if (p.kind === 'sphere') lines.push(`R = ${fmt(r)}, V = ${fmt((4 / 3) * Math.PI * r ** 3, 3)}, S = ${fmt(4 * Math.PI * r * r, 3)}`);
    else if (p.kind === 'cylinder') lines.push(`R = ${fmt(r)}, H = ${fmt(p.h)}, V = ${fmt(Math.PI * r * r * p.h, 3)}`);
    else lines.push(`R = ${fmt(r)}, H = ${fmt(p.h)}, l = ${fmt(Math.hypot(r, p.h), 3)}, V = ${fmt((Math.PI * r * r * p.h) / 3, 3)}`);
  }
  if (!poly && p.kind !== 'prostranstvo' && p.revolve < 1 && p.unfold === 0) {
    const fig = p.kind === 'cylinder' ? 'прямоугольника' : p.kind === 'cone' ? 'прямоугольного треугольника' : 'полукруга';
    lines.push(`Вращение ${fig} вокруг оси: ${Math.round(p.revolve * 360)}°`);
  }
  if (info.measure && p.unfold === 0) lines.push(info.measure);
  // Сечение тела плоскостью — под фигурой, как сечение KLM: у выбранной
  // плоскости, иначе у последней построенной (строк под фигурой мало)
  // По шагам — текст шага для всех на доске (вместо строки сечения: она в последнем шаге)
  if (shag !== null && p.unfold === 0) lines.push(`Шаг ${shag + 1} из ${zapisi.length}: ${zapisi[shag]!.text}`);
  if (spisok && p.unfold === 0) lines.push(`Шаг ${nomer + 1}. ${spisok[nomer]!.text}`);
  else if (p.unfold === 0) {
    // Скрытая или ещё не построенная (протокол по шагам) плоскость — без строки сечения
    const vidny = ploskostiSceny.filter((x) => vidimo(x.id));
    const q = vidny.find((x) => x.id === aktivnayaPl) ?? vidny.at(-1);
    const t = q ? sechenieSlovami(q.id) : null;
    if (t) lines.push(t);
  }
  if (selected && p.unfold === 0) {
    const q = vybrannaya && p.osi ? naydeny.find((t) => t.id === vybrannaya.id) : null;
    // Выбранная точка с осями — её координаты; иначе подсказка инструмента
    if (oshibka) lines.push(oshibka);
    else if (vybrannoeI) lines.push(vybrannoeI.ch.text);
    else if (q) lines.push(`${q.imya}${koordinaty(q.p)}`);
    else if (DVUH.has(instr)) {
      const chto = instr === 'otrezok' ? 'Отрезок' : instr === 'luch' ? 'Луч' : 'Прямая';
      lines.push(pervaya ? `${chto}: теперь вторая точка` : `${chto}: нажмите на точку, вершину, ребро или грань`);
    } else if (CHEREZ.has(instr)) {
      const chto = instr === 'parallel' ? 'Параллельная' : 'Перпендикуляр';
      lines.push(
        pervaya && !opora
          ? `${chto}: теперь прямая, ребро или ось`
          : opora && !pervaya
            ? `${chto}: теперь точка`
            : `${chto}: нажмите на точку и на прямую, ребро или ось`,
      );
    } else if (instr === 'ploskost') {
      const n = sbor.refs.length + sbor.opory.length;
      lines.push(n ? `Плоскость: ещё точка или прямая (выбрано ${n})` : 'Плоскость: три точки, прямая (ребро) и точка или две прямые');
    } else if (instr === 'pl_parallel') {
      lines.push(sbor.refs.length ? 'Параллельная плоскость: теперь плоскость или грань' : sbor.pl ? 'Параллельная плоскость: теперь точка' : 'Параллельная плоскость: нажмите на точку и на плоскость или грань');
    } else if (instr === 'pl_perp') {
      lines.push(sbor.refs.length ? 'Перпендикулярная плоскость: теперь прямая, ребро или ось' : sbor.opory.length ? 'Перпендикулярная плоскость: теперь точка' : 'Перпендикулярная плоскость: нажмите на точку и на прямую, ребро или ось');
    } else if (instr === 'peresech') {
      lines.push(obj ? 'Пересечение: теперь второй объект — прямая, ребро, ось, плоскость или грань' : 'Пересечение: нажмите на прямую, ребро, ось, плоскость или грань');
    } else if (instr === 'izmerit') {
      lines.push(obj ? 'Измерить: теперь второй объект' : 'Измерить: нажмите на точку, прямую, ребро, плоскость или грань, потом на второй');
    } else if (instr === 'seredina') lines.push(pervaya ? 'Середина: теперь вторая точка или вершина' : 'Середина: нажмите на точку или вершину');
    else if (instr === 'tochka') lines.push(poly ? 'Нажмите на ребро, грань, ось или сетку — появится точка' : 'Нажмите на ось или сетку — появится точка');
  }
  return (
    /* data-title — заголовок окна для Safari: там его рисует HTML (lab.css). */
    <div className="lab-solid" data-html data-title={`${title(p)} · тяните, чтобы вращать`}>
      <Solid3D
        spec={spec}
        w={p.w}
        h={p.hgt}
        update={update as (patch: Record<string, unknown>, commit?: boolean) => void}
        api={api}
        onInfo={onInfo}
        vybrano={selected}
        stroyka={stroyka}
        poverh={
          <>
            {selected && p.unfold === 0 ? (
              <StroykaTela
                instr={instr}
                onInstr={(i) => {
                  setInstr(i);
                  setPervaya(null);
                  setOpora(null);
                  setOshibka(null);
                  setSbor(PUSTO);
                  setObj(null);
                  // Карточка выбранного не закрывает чертёж, пока строим
                  if (i) {
                    setAktivnoeI(null);
                    setAktivnaya(null);
                    setAktivnayaL(null);
                    setAktivnayaPl(null);
                  }
                }}
                tochka={vybrannaya ? { id: vybrannaya.id, imya: vybrannaya.imya, opisanie: opisanie(vybrannaya, poly, tochki, ext) } : null}
                zanyato={zanyato}
                fokus={fokus}
                onImya={(imya) => obshcheeIzmenenie({ tochki: tochki.map((t) => (t.id === vybrannaya?.id ? { ...t, imya } : t)) })}
                onUdalit={udalitTochku}
                liniya={vybrannayaL ? { id: vybrannayaL.id, opisanie: opisanieLinii(vybrannayaL, mir), vid: vybrannayaL.vid } : null}
                onVid={(vid) => obshcheeIzmenenie({ linii: linii.map((l) => (l.id === vybrannayaL?.id && cherezDve(l) ? { ...l, vid } : l)) })}
                ploskost={vybrannayaPl ? { opisanie: opisaniePl(vybrannayaPl, mir) } : null}
                izmerenie={vybrannoeI ? { opisanie: vybrannoeI.ch.text } : null}
                onShagi={vybrannayaPl && poly ? () => poShagamNachat(vybrannayaPl.id) : undefined}
                shagi={spisok && poShagam ? { text: spisok[nomer]!.text, i: nomer, n: spisok.length } : null}
                onShag={(i) => poShagam && obshcheeIzmenenie({ poShagam: { ...poShagam, i } })}
                onVyhod={() => obshcheeIzmenenie({ poShagam: null })}
                protokol={
                  p.protokol
                    ? {
                        zapisi: zapisi.map((z) => ({ id: z.id, text: z.text, skryt: skryto.includes(z.id) })),
                        shag,
                        onShag: (i) => obshcheeIzmenenie({ protokolShag: i }),
                        onSkryt: skryt,
                        onUbrat: ubratPosledniy,
                        ...(spec.round ? {} : { onSvg: skachatSvg, onPechat: pechat }),
                      }
                    : null
                }
              />
            ) : null}
            {selected ? <VidTela zoom={p.zoom} onVid={(v) => update(v)} /> : null}
            {svoy ? <VidUchitelya onClick={() => setSvoy(null)} /> : null}
          </>
        }
      />
      <div className="lab-solid__info" aria-live="polite">
        {lines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </div>
  );
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Печать чертежа с протоколом: страница в скрытой рамке — печатается она
 * одна, без доски вокруг. Рамка остаётся до следующей печати (Safari
 * печатает уже после возврата из print()).
 */
function pechatat(zagolovok: string, svg: string, shagi: string[]) {
  document.querySelector('iframe[data-pechat-tela]')?.remove();
  const f = document.createElement('iframe');
  f.setAttribute('data-pechat-tela', '');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  f.srcdoc = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${esc(zagolovok)}</title><style>
@page { margin: 14mm; }
body { margin: 0; font: 13pt/1.45 'Times New Roman', Times, serif; color: ${LC.ink}; }
h1 { font-size: 15pt; margin: 0 0 8pt; }
svg { display: block; max-width: 100%; height: auto; margin: 0 0 10pt; }
ol { margin: 0; padding-left: 1.6em; }
</style></head><body><h1>${esc(zagolovok)}</h1>${svg.replace(/<rect [^>]*\/>/, '')}${shagi.length ? `<ol>${shagi.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}</body></html>`;
  f.onload = () => f.contentWindow?.print();
  document.body.appendChild(f);
}

function netItem(item: Item<SolidProps>, api: ToolApi) {
  const p = item.props;
  const unit = 2.5 * CM;
  const poly = polyOf(p);
  let faces: { x: number; y: number }[][] = [];
  let circles: { x: number; y: number; r: number }[] = [];
  let sectors: { r: number; deg: number }[] = [];
  if (poly) {
    faces = flatNet(poly, planNet(poly)).map((f) => f.map((q) => ({ x: q.x * unit, y: -q.y * unit })));
  } else if (p.kind === 'cylinder') {
    const r = (p.a / 2) * unit;
    const W = 2 * Math.PI * r;
    const H = p.h * unit;
    faces = [[{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }]];
    circles = [
      { x: W / 2, y: -r, r },
      { x: W / 2, y: H + r, r },
    ];
  } else if (p.kind === 'cone') {
    const k = coneNet(p.a / 2, p.h);
    sectors = [{ r: k.l * unit, deg: k.angleDeg }];
    circles = [{ x: 0, y: k.l * unit + (p.a / 2) * unit, r: (p.a / 2) * unit }];
  } else {
    api.track('net_sphere');
    return;
  }
  const all = [...faces.flat(), ...circles.flatMap((c) => [{ x: c.x - c.r, y: c.y - c.r }, { x: c.x + c.r, y: c.y + c.r }])];
  if (sectors[0]) all.push({ x: -sectors[0].r, y: -sectors[0].r }, { x: sectors[0].r, y: sectors[0].r });
  const cx = (Math.min(...all.map((q) => q.x)) + Math.max(...all.map((q) => q.x))) / 2;
  const cy = (Math.min(...all.map((q) => q.y)) + Math.max(...all.map((q) => q.y))) / 2;
  api.addItem({
    type: 'net',
    x: item.x + p.w + 40,
    y: item.y,
    props: {
      faces: faces.map((f) => f.map((q) => ({ x: q.x - cx, y: q.y - cy }))),
      circles: circles.map((c) => ({ ...c, x: c.x - cx, y: c.y - cy })),
      sectors: sectors.map((s) => ({ ...s, x: -cx, y: -cy })),
      color: p.color,
      title: `Развёртка: ${title(p).toLowerCase()}`,
    },
  });
}

/** Тело (общий тип): плитки панели ниже добавляют его с нужным kind. */
const SOLID_TOOL = registerTool<SolidProps>({
  type: 'solid',
  category: 'solid',
  title: 'Тело',
  icon: <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />,
  hidden: true,
  html: true,
  version: 1,
  defaultProps: () => ({
    kind: 'cube',
    n: 4,
    a: 1,
    b: 1.5,
    c: 1,
    h: 1.2,
    mode: 'glass',
    labels: true,
    unfold: 0,
    section: null,
    diagonals: false,
    height: false,
    measure: '',
    yaw: -0.95,
    pitch: 0.42,
    zoom: 1,
    osi: false,
    setka: false,
    tochki: [],
    linii: [],
    ploskosti: [],
    izmereniya: [],
    poShagam: null,
    poryadok: [],
    skryto: [],
    protokolShag: null,
    protokol: false,
    nachaloA: false,
    w: 360,
    hgt: 300,
    color: LC.violet,
    animTo: null,
    revolve: 1,
    animKey: 'unfold',
  }),
  bounds: (p) => ({ x: -p.w / 2, y: -(p.hgt + TITLE) / 2, w: p.w, h: p.hgt + TITLE + 66 }),
  render: ({ props: p, item, update, api, selected }) => {
    const x = -p.w / 2;
    const y = -(p.hgt + TITLE) / 2;
    return (
      <>
        <rect x={x} y={y} width={p.w} height={p.hgt + TITLE + 66} rx={12} className="lab-window" />
        <text x={x + 12} y={y + 20} fontSize={13} className="lab-window__title">
          {title(p)} · тяните, чтобы вращать
        </text>
        {/* Окно целиком, с полосой заголовка: в Safari HTML закрывает окна под ним (lab.css). */}
        <foreignObject x={x} y={y} width={p.w} height={p.hgt + TITLE + 66}>
          <SolidWindow item={item} update={update} api={api} selected={selected} />
        </foreignObject>
      </>
    );
  },
  /* Поворот от ученика принимаем, только если учитель разрешил ученикам вращать */
  fromGuest: (chuzhoy, svoy) => ({ ...chuzhoy, props: ostavitSvoyRakurs(chuzhoy.props, svoy?.props, ['yaw', 'pitch', 'zoom']) }),
  contextActions: (item) => {
    const p = item.props;
    const osi: ContextAction<SolidProps>[] = [
      { kind: 'toggle', label: 'Оси', key: 'osi' },
      { kind: 'toggle', label: 'Сетка', key: 'setka' },
      // Протокол построения: шаги по порядку, показ до шага, SVG и печать
      { kind: 'toggle', label: 'Протокол', key: 'protokol' },
    ];
    const cvet: ContextAction<SolidProps> = {
      kind: 'select',
      label: 'Цвет',
      key: 'color',
      options: [
        { value: LC.violet, label: 'Фиолетовый' },
        { value: LC.blue, label: 'Синий' },
        { value: LC.teal, label: 'Бирюзовый' },
        { value: LC.green, label: 'Зелёный' },
        { value: LC.lime, label: 'Салатовый' },
        { value: LC.yellow, label: 'Жёлтый' },
        { value: LC.amber, label: 'Оранжевый' },
        { value: LC.red, label: 'Красный' },
        { value: LC.pink, label: 'Розовый' },
        { value: LC.silver, label: 'Серый' },
        // Цвет «Заливкой» не из списка — показать его, а не пустое поле
        ...([LC.violet, LC.blue, LC.teal, LC.green, LC.lime, LC.yellow, LC.amber, LC.red, LC.pink, LC.silver] as string[]).includes(p.color) ? [] : [{ value: p.color, label: 'Свой' }],
      ],
    };
    const izmerit: ContextAction<SolidProps> = { kind: 'text', label: 'Измерить', key: 'measure', placeholder: 'AC1 · A, BCD · AC1, ABC' };
    // Пустое пространство — оси, сетка и измерения по точкам
    if (p.kind === 'prostranstvo') return [TELO_V_PANELI(), ...osi, ...((p.tochki?.length ?? 0) > 1 ? [{ ...izmerit, placeholder: 'KL · K, LMN' }] : [])];
    const poly = !ROUND.has(p.kind);
    const acts: ContextAction<SolidProps>[] = [
      TELO_V_PANELI(),
      {
        kind: 'select',
        label: 'Вид',
        key: 'mode',
        options: [
          { value: 'solid', label: 'Сплошной' },
          { value: 'glass', label: 'Прозрачный' },
          { value: 'wire', label: 'Каркас' },
        ],
      },
      cvet,
    ];
    if (p.kind === 'prism' || p.kind === 'pyramid' || p.kind === 'frustum') acts.push({ kind: 'slider', label: 'n', key: 'n', min: 3, max: 10, step: 1 });
    if (p.kind === 'box') {
      acts.push({ kind: 'number', label: 'a', key: 'a', min: 0.2, max: 5, step: 0.1 }, { kind: 'number', label: 'b', key: 'b', min: 0.2, max: 5, step: 0.1 }, { kind: 'number', label: 'c', key: 'c', min: 0.2, max: 5, step: 0.1 });
    } else if (p.kind === 'cylinder' || p.kind === 'cone' || p.kind === 'prism' || p.kind === 'pyramid' || p.kind === 'frustum') {
      acts.push({ kind: 'number', label: p.kind === 'cylinder' || p.kind === 'cone' ? 'диаметр' : 'a', key: 'a', min: 0.2, max: 5, step: 0.1 }, { kind: 'number', label: 'h', key: 'h', min: 0.2, max: 5, step: 0.1 });
      if (p.kind === 'frustum') acts.push({ kind: 'number', label: 'b', key: 'b', min: 0.1, max: 5, step: 0.1 });
    }
    if (poly) {
      acts.push(
        { kind: 'toggle', label: 'Подписи', key: 'labels' },
        { kind: 'slider', label: 'Развёртка', key: 'unfold', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
        { kind: 'button', label: p.unfold > 0.5 ? 'Свернуть' : 'Развернуть', run: (it) => ({ animTo: it.props.unfold > 0.5 ? 0 : 1, animKey: 'unfold' }) },
        {
          kind: 'button',
          label: p.section ? 'Убрать сечение' : 'Сечение',
          run: (it) => {
            if (it.props.section) return { section: null };
            const P = polyOf(it.props)!;
            const E = edges(P);
            // Три ребра у первой вершины — сразу видно треугольное сечение
            const at = E.map((e, i) => [e, i] as const).filter(([e]) => e[0] === 0 || e[1] === 0).slice(0, 3);
            const sec = (at.length === 3 ? at : E.slice(0, 3).map((e, i) => [e, i] as const)).map(([, i]) => ({ edge: i, t: 0.5 }));
            return { section: sec, unfold: 0 };
          },
        },
        { kind: 'toggle', label: 'Диагонали', key: 'diagonals' },
      );
    }
    if (!poly) {
      if (p.kind !== 'sphere')
        acts.push(
          { kind: 'slider', label: 'Развёртка', key: 'unfold', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
          { kind: 'button', label: p.unfold > 0.5 ? 'Свернуть' : 'Развернуть', run: (it) => ({ animTo: it.props.unfold > 0.5 ? 0 : 1, animKey: 'unfold', revolve: 1 }) },
        );
      acts.push(
        { kind: 'slider', label: 'Вращение', key: 'revolve', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 360)}°` },
        { kind: 'button', label: 'Как получается тело', run: () => ({ animTo: 1, animKey: 'revolve', unfold: 0 }) },
      );
    }
    acts.push({ kind: 'toggle', label: 'Высота', key: 'height' });
    if (poly) acts.push(izmerit);
    if (p.kind !== 'sphere') acts.push({ kind: 'button', label: 'Развёртку — на холст', run: (it, api) => netItem(it, api) });
    acts.push(...osi);
    // Начало координат в вершине — как в задачах с координатами
    if (poly && p.osi) acts.push({ kind: 'toggle', label: 'Начало в A', key: 'nachaloA' });
    return acts;
  },
});

/** Плитки панели: по одной на тело. */
const PRESETS: { kind: BodyKind; title: string; icon: React.ReactNode; n?: number; keywords?: string[]; props?: Partial<SolidProps> }[] = [
  {
    kind: 'prostranstvo',
    title: 'Пространство',
    icon: <path d="M12 13V3M12 13l8 5M12 13l-8 5M10 5l2-2 2 2M18 15.5l2 2.5-3 .5M6 15.5l-2 2.5 3 .5" />,
    keywords: ['оси координат', 'система координат', 'xyz', 'сетка'],
    props: { osi: true, setka: true },
  },
  { kind: 'cube', title: 'Куб', icon: <path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" />, keywords: ['гексаэдр', 'сечение куба'] },
  { kind: 'tetrahedron', title: 'Тетраэдр', icon: <path d="M12 3L3 19h18zM12 3l3 16M3 19l12 0" />, keywords: ['тела платона'] },
  { kind: 'octahedron', title: 'Октаэдр', icon: <path d="M12 2l8 10-8 10-8-10zM4 12h16M12 2l3 10-3 10" />, keywords: ['тела платона'] },
  { kind: 'dodecahedron', title: 'Додекаэдр', icon: <path d="M12 3l8 6-3 10H7L4 9zM12 7l4 3-1.5 5h-5L8 10z" />, keywords: ['тела платона'] },
  { kind: 'icosahedron', title: 'Икосаэдр', icon: <path d="M12 2l9 5v10l-9 5-9-5V7zM12 2l-5 13h10zM3 7l4 8M21 7l-4 8" />, keywords: ['тела платона'] },
  { kind: 'prism', title: 'Призма', n: 3, icon: <path d="M5 6l7-3 7 3v12l-7 3-7-3zM5 6l7 3 7-3M12 9v12" />, keywords: ['прямая призма', 'n-угольная'] },
  { kind: 'pyramid', title: 'Пирамида', n: 4, icon: <path d="M12 3L3 18l7 3 11-4zM12 3l-2 18M12 3l9 14" />, keywords: ['правильная пирамида'] },
  { kind: 'box', title: 'Прямоугольный параллелепипед', icon: <path d="M3 8l6-3h12v11l-6 3H3zM3 8h12l6-3M15 8v11" />, keywords: ['параллелепипед', 'брус'] },
  { kind: 'frustum', title: 'Усечённая пирамида', n: 4, icon: <path d="M8 5h8l5 14H3zM3 19l5-14M21 19l-5-14" /> },
  { kind: 'cylinder', title: 'Цилиндр', icon: <path d="M5 6a7 2.5 0 0 0 14 0a7 2.5 0 0 0-14 0v12a7 2.5 0 0 0 14 0V6" />, keywords: ['тела вращения'] },
  { kind: 'cone', title: 'Конус', icon: <path d="M12 3L5 18a7 2.5 0 0 0 14 0zM5 18a7 2.5 0 0 1 14 0" />, keywords: ['тела вращения'] },
  { kind: 'sphere', title: 'Шар', icon: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12a9 3 0 0 0 18 0" />, keywords: ['сфера', 'тела вращения'] },
];

for (const pr of PRESETS) {
  registerTool({
    type: `solid:${pr.kind}`,
    category: 'solid',
    title: pr.title,
    hint: 'Вращайте мышью или пальцем. Точки, середины, прямые, лучи, плоскости и их сечения, параллели и перпендикуляры, развёртка, измерения.',
    keywords: ['3d', 'стереометрия', ...(pr.keywords ?? [])],
    icon: pr.icon,
    version: 1,
    defaultProps: () => ({}),
    bounds: () => ({ x: -180, y: -170, w: 360, h: 340 }),
    render: () => null,
    create: (at, api) => {
      api.addItem({ type: 'solid', x: at.x, y: at.y, props: { kind: pr.kind, n: pr.n ?? 4, h: pr.kind === 'cone' || pr.kind === 'cylinder' ? 1.4 : pr.kind === 'pyramid' ? 1.2 : 1, ...pr.props } });
    },
  });
}

/* ── Заготовки ЕГЭ: тело с уже включёнными сечением, высотой, измерением ── */
function edgeAt(p: SolidProps, a: string, b: string, t: number): EdgePoint {
  const poly = polyOf(p)!;
  const ia = poly.labels.indexOf(a);
  const ib = poly.labels.indexOf(b);
  const E = edges(poly);
  const e = E.findIndex(([x, y]) => (x === ia && y === ib) || (x === ib && y === ia));
  return { edge: Math.max(0, e), t: E[e]?.[0] === ia ? t : 1 - t };
}

const BASE = (): SolidProps => SOLID_TOOL.defaultProps();

const TEMPLATES: { id: string; title: string; hint: string; props: (b: SolidProps) => Partial<SolidProps> }[] = [
  {
    id: 'cube-hex',
    title: 'Куб: сечение-шестиугольник',
    hint: 'Плоскость через середины рёбер AB, CC₁ и A₁D₁ — правильный шестиугольник.',
    props: (b) => {
      const p = { ...b, kind: 'cube' as const };
      return { kind: 'cube', section: [edgeAt(p, 'A', 'B', 0.5), edgeAt(p, 'C', 'C₁', 0.5), edgeAt(p, 'A₁', 'D₁', 0.5)] };
    },
  },
  {
    id: 'cube-penta',
    title: 'Куб: сечение-пятиугольник',
    hint: 'Через A₁ и середины BC и CD.',
    props: (b) => {
      const p = { ...b, kind: 'cube' as const };
      return { kind: 'cube', section: [edgeAt(p, 'A', 'A₁', 1), edgeAt(p, 'B', 'C', 0.5), edgeAt(p, 'C', 'D', 0.5)] };
    },
  },
  { id: 'cube-diag', title: 'Куб: диагональ и угол с основанием', hint: 'Диагональ AC₁ и угол между ней и плоскостью ABC.', props: () => ({ kind: 'cube', measure: 'AC1, ABC' }) },
  { id: 'pyr-height', title: 'Пирамида SABCD: высота', hint: 'Правильная четырёхугольная пирамида с высотой и расстоянием от S до основания.', props: () => ({ kind: 'pyramid', n: 4, h: 1.3, height: true, measure: 'S, ABC' }) },
  { id: 'pyr-edge-angle', title: 'Пирамида: угол бокового ребра', hint: 'Угол между ребром SA и плоскостью основания.', props: () => ({ kind: 'pyramid', n: 4, h: 1.3, height: true, measure: 'SA, ABC' }) },
  {
    id: 'prism-tri',
    title: 'Треугольная призма: сечение ABC₁',
    hint: 'Сечение через ребро основания AB и вершину C₁.',
    props: (b) => {
      const p = { ...b, kind: 'prism' as const, n: 3 };
      return { kind: 'prism', n: 3, h: 1.4, section: [edgeAt(p, 'A', 'A₁', 0), edgeAt(p, 'B', 'B₁', 0), edgeAt(p, 'C', 'C₁', 1)] };
    },
  },
  {
    id: 'tetra-mid',
    title: 'Тетраэдр: сечение через середины рёбер',
    hint: 'Через середины AB, BC и CD — квадрат.',
    props: (b) => {
      const p = { ...b, kind: 'tetrahedron' as const };
      return { kind: 'tetrahedron', section: [edgeAt(p, 'A', 'B', 0.5), edgeAt(p, 'B', 'C', 0.5), edgeAt(p, 'C', 'D', 0.5)] };
    },
  },
  { id: 'box-diag', title: 'Параллелепипед: диагональ', hint: 'Диагональ AC₁ прямоугольного параллелепипеда 1 × 1,5 × 1.', props: () => ({ kind: 'box', measure: 'AC1', diagonals: false }) },
  { id: 'skew', title: 'Куб: скрещивающиеся прямые', hint: 'Угол и расстояние между прямыми AB₁ и BC₁.', props: () => ({ kind: 'cube', measure: 'AB1, BC1' }) },
  { id: 'cyl-rev', title: 'Цилиндр: как получается', hint: 'Прямоугольник вращается вокруг стороны.', props: () => ({ kind: 'cylinder', h: 1.4, revolve: 0, animTo: 1, animKey: 'revolve' }) },
  { id: 'cone-net', title: 'Конус: развёртка', hint: 'Конус раскрывается в сектор и круг.', props: () => ({ kind: 'cone', h: 1.4, animTo: 1, animKey: 'unfold' }) },
];

for (const t of TEMPLATES) {
  registerTool({
    type: `solid-tpl:${t.id}`,
    category: 'solid',
    title: t.title,
    hint: t.hint,
    keywords: ['заготовка', 'егэ', '14', 'стереометрия'],
    icon: <path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8M8 15l8-6" />,
    version: 1,
    defaultProps: () => ({}),
    bounds: () => ({ x: -180, y: -170, w: 360, h: 340 }),
    render: () => null,
    create: (at, api) => {
      const b = BASE();
      api.addItem({ type: 'solid', x: at.x, y: at.y, props: { ...t.props(b) } });
    },
  });
}
