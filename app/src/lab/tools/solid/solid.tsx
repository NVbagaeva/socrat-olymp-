'use client';

import { LC } from '../../core/colors';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { registerTool } from '../../core/registry';
import { CM, type ContextAction, type Item, type ToolApi } from '../../core/types';
import { edges, makeSolid, surfaceArea, volume, type SolidKind } from '../../math/polyhedra';
import { flatNet, planNet, coneNet } from '../../math/net';
import { fmt } from '../../math/vec';
import type { EdgePoint } from '../../math/section';
import { Solid3D, type LiniyaSceny, type Popadanie, type RenderMode, type SceneSpec, type SolidInfo, type Stroyka } from './Solid3D';
import { newId } from '../../core/ids';
import { koordinaty, naOsi, nachaloV, novoeImya, opisanie, polozhenie, refPolozhenie, type Gde, type Ref, type Tochka } from '../../math/tochki';
import { cherezDve, geometriya, novoeImyaLinii, opisanieLinii, takayaZhe, udalitPostroenie, type Liniya, type Opora } from '../../math/pryamye';
import type { V3 } from '../../math/vec';
import { StroykaTela, type Instrument } from './StroykaTela';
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
const odinakovo = (a: Ref, b: Ref) => ('v' in a && 'v' in b && a.v === b.v) || ('p' in a && 'p' in b && a.p === b.p);

/** Тело в координатах доски: с началом в A, если так выбрано. */
function poleTela(p: Pick<SolidProps, 'kind' | 'n' | 'a' | 'b' | 'c' | 'h' | 'nachaloA'>) {
  const b = polyOf(p);
  return b && p.nachaloA ? nachaloV(b) : b;
}

function SolidWindow({
  item,
  update: obshcheeIzmenenie,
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
  const [instr, setInstr] = useState<Instrument>(null);
  const [aktivnaya, setAktivnaya] = useState<string | null>(null);
  const [aktivnayaL, setAktivnayaL] = useState<string | null>(null);
  const [pervaya, setPervaya] = useState<Ref | null>(null);
  /** Параллель и перпендикуляр: выбранная прямая, ребро или ось. */
  const [opora, setOpora] = useState<Opora | null>(null);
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
  };
  if (!selected && (instr || aktivnaya || aktivnayaL || pervaya || opora)) sbrosit();
  const naydeny = useMemo(
    () =>
      tochki.flatMap((t) => {
        const q = polozhenie(t, poly, tochki);
        return q ? [{ id: t.id, imya: t.imya, gde: t.gde, p: q }] : [];
      }),
    [tochki, poly],
  );
  const vybrannaya = aktivnaya ? tochki.find((t) => t.id === aktivnaya) ?? null : null;
  const mir = useMemo(() => ({ poly, tochki, linii }), [poly, tochki, linii]);
  const vybrannayaL = aktivnayaL ? linii.find((l) => l.id === aktivnayaL) ?? null : null;
  const liniiSceny = useMemo<LiniyaSceny[]>(
    () =>
      linii.flatMap((l) => {
        const g = geometriya(l, mir);
        return g ? [{ id: l.id, imya: cherezDve(l) ? null : l.imya, g }] : [];
      }),
    [linii, mir],
  );
  const podsvetka = useMemo<[V3, V3] | null>(() => {
    if (!opora) return null;
    if ('r' in opora) {
      const A = poly?.vertices[opora.r[0]];
      const B = poly?.vertices[opora.r[1]];
      return A && B ? [A, B] : null;
    }
    if ('os' in opora) {
      const S = poly ? Math.max(...poly.vertices.flat().map(Math.abs)) * 1.3 : 1.5;
      return [naOsi(opora.os, -S), naOsi(opora.os, S)];
    }
    return null;
  }, [opora, poly]);
  const zanyato = useMemo(
    () => [...(poly?.labels ?? []), ...(p.section ? SEC_NAMES : []), ...tochki.map((t) => t.imya)],
    [poly, p.section, tochki],
  );
  const vydeleno = useMemo(() => {
    if (pervaya) return refPolozhenie(pervaya, poly, tochki);
    return naydeny.find((t) => t.id === aktivnaya)?.p ?? null;
  }, [pervaya, aktivnaya, naydeny, poly, tochki]);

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
    if (!geometriya(nova, { poly, tochki: novye, linii })) {
      zapisat();
      setOshibka(instr === 'perp' ? 'Точка лежит на этой прямой — перпендикуляр из неё не опустить' : 'Не получилось: опоры прямой больше нет');
      return;
    }
    zapisat(nova);
    setAktivnaya(null);
  };
  const onTap = (h: Popadanie | null) => {
    if (DVUH.has(instr) || CHEREZ.has(instr)) {
      onTapLinii(h);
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
  };
  const onSdvig = (id: string, gde: Gde) =>
    obshcheeIzmenenie({ tochki: tochki.map((t) => (t.id === id ? { ...t, gde } : t)) }, false);
  const stroyka: Stroyka = { vybor: instr !== null && instr !== 'tochka', linii: instr === null || CHEREZ.has(instr), onTap, onSdvig };
  /** Delete: выбранная точка или прямая — со всем, что на ней построено. */
  const udalitTochku = useCallback(() => {
    if (!aktivnaya && !aktivnayaL) return;
    obshcheeIzmenenie(udalitPostroenie(tochki, linii, aktivnayaL ? { liniya: aktivnayaL } : { tochka: aktivnaya! }));
    setAktivnaya(null);
    setAktivnayaL(null);
  }, [aktivnaya, aktivnayaL, tochki, linii, obshcheeIzmenenie]);

  /* Delete убирает выбранную точку, а не всю фигуру; Esc — выход из построения */
  useEffect(() => {
    if (!selected || (!aktivnaya && !aktivnayaL && !instr && !pervaya)) return undefined;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if ((aktivnaya || aktivnayaL) && (e.key === 'Delete' || e.key === 'Backspace')) udalitTochku();
      else if (e.key === 'Escape') sbrosit();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [selected, aktivnaya, aktivnayaL, instr, pervaya, udalitTochku]);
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
      tochki: naydeny,
      vydeleno,
      linii: liniiSceny,
      vydelenaLiniya: opora && 'l' in opora ? opora.l : aktivnayaL,
      podsvetka,
    }),
    [poly, p.kind, p.a, p.h, p.mode, p.labels, p.unfold, p.revolve, p.section, p.diagonals, p.height, p.measure, p.yaw, p.pitch, p.zoom, p.osi, p.setka, p.color, naydeny, vydeleno, liniiSceny, opora, aktivnayaL, podsvetka],
  );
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
  if (selected && p.unfold === 0) {
    const q = vybrannaya && p.osi ? naydeny.find((t) => t.id === vybrannaya.id) : null;
    // Выбранная точка с осями — её координаты; иначе подсказка инструмента
    if (oshibka) lines.push(oshibka);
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
                  // Карточка выбранного не закрывает чертёж, пока строим
                  if (i) {
                    setAktivnaya(null);
                    setAktivnayaL(null);
                  }
                }}
                tochka={vybrannaya ? { id: vybrannaya.id, imya: vybrannaya.imya, opisanie: opisanie(vybrannaya, poly, tochki) } : null}
                zanyato={zanyato}
                fokus={fokus}
                onImya={(imya) => obshcheeIzmenenie({ tochki: tochki.map((t) => (t.id === vybrannaya?.id ? { ...t, imya } : t)) })}
                onUdalit={udalitTochku}
                liniya={vybrannayaL ? { id: vybrannayaL.id, opisanie: opisanieLinii(vybrannayaL, mir), vid: vybrannayaL.vid } : null}
                onVid={(vid) => obshcheeIzmenenie({ linii: linii.map((l) => (l.id === vybrannayaL?.id && cherezDve(l) ? { ...l, vid } : l)) })}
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
    if (p.kind === 'prostranstvo') return (p.tochki?.length ?? 0) > 1 ? [...osi, { ...izmerit, placeholder: 'KL · K, LMN' }] : osi;
    const poly = !ROUND.has(p.kind);
    const acts: ContextAction<SolidProps>[] = [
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
    hint: 'Вращайте мышью или пальцем. Точки, середины, отрезки, прямые, лучи, параллели и перпендикуляры, развёртка, сечение, измерения.',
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
