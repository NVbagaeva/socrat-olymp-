'use client';

import { LC } from '../../core/colors';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type * as THREE from 'three';
import { loadThree, type Lines, type Three } from './three';

import { INK_OVER, type ToolApi } from '../../core/types';
import { tochkaVElemente } from '../../ui/webkitFo';
import { razobrat } from '@/lib/risunki/shrifty.js';
import { edges, type Polyhedron } from '../../math/polyhedra';
import { planNet, unfold } from '../../math/net';
import { edgePointPos, sectionThrough, type EdgePoint } from '../../math/section';
import { measure } from '../../math/measure';
import type { Chertezh } from '../../math/izmereniya';
import { coneUnfold, cylinderUnfold, revolve, type RoundMesh } from '../../math/round';
import { add3, cross3, dot3, len3, mul3, norm3, sub3, type V3 } from '../../math/vec';
import { obrezat, type Geom } from '../../math/pryamye';
import { vKuske, vRamke, type PlGeom } from '../../math/ploskosti';
import { napravlenie, povernut, shagOsi, zum } from '../../math/kamera';
import {
  blizhayshayaDolya,
  karkas,
  kSetke,
  luchGran,
  luchPloskost,
  naOsi,
  prityanutDolyu,
  uvGrani,
  vGrani,
  type Gde,
  type Luch,
} from '../../math/tochki';

/*
 * Один WebGL на все тела доски. Safari на iPhone и iPad держит не больше
 * 16 живых WebGL на странице и лишние гасит молча — тело становится
 * пустым прямоугольником. Поэтому тело рисует общий рендерер, а картинка
 * копируется в обычный canvas тела: она остаётся на месте, даже если
 * браузер WebGL отобрал, — при следующем повороте рендерер создаётся заново.
 */
let shared: THREE.WebGLRenderer | null = null;
function sharedRenderer(T: Three): THREE.WebGLRenderer {
  if (shared && !shared.getContext().isContextLost()) return shared;
  shared = null;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.domElement.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      if (shared === r) shared = null;
    },
    { once: true },
  );
  shared = r;
  return r;
}

/** Сколько WebGL занято телами доски — для проверок: всегда не больше одного. */
export function solidRendererCount(): number {
  return shared ? 1 : 0;
}

/**
 * Чёткость кадра. Пока палец ведёт фигуру — экранная (не выше 2): кадр
 * копируется из WebGL в обычный canvas через память, и на iPhone (экран
 * ×3) кадр в 9 раз больше экрана не успевает за пальцем. Отпустили —
 * перерисовка с запасом чёткости.
 */
function pixelRatio(bystro: boolean) {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return bystro ? Math.min(2, dpr) : Math.min(3, dpr * 1.5);
}

/** Нарисовать сцену общим рендерером и перенести картинку в canvas тела. */
function paint(c: Ctx, w: number, h: number): boolean {
  const pr = pixelRatio(c.bystro);
  const W = Math.max(1, Math.round(w * pr));
  const H = Math.max(1, Math.round(h * pr));
  if (c.canvas.width !== W) c.canvas.width = W;
  if (c.canvas.height !== H) c.canvas.height = H;
  c.canvas.style.width = `${w}px`;
  c.canvas.style.height = `${h}px`;
  let r: THREE.WebGLRenderer;
  try {
    r = sharedRenderer(c.T);
  } catch {
    return false; // WebGL сейчас не дали — прежняя картинка остаётся
  }
  r.setPixelRatio(pr);
  r.setSize(w, h, false);
  r.render(c.scene, c.camera);
  // Тот же кадр, до возврата в браузер: буфер рендерера ещё не очищен
  c.g2.clearRect(0, 0, W, H);
  c.g2.drawImage(r.domElement, 0, 0, W, H);
  return true;
}

/** Убрать прежнюю сцену и освободить её память в рендерере. */
function clearGroup(group: THREE.Group) {
  for (const ch of [...group.children]) {
    group.remove(ch);
    ch.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose?.();
    });
  }
}

export type RenderMode = 'solid' | 'glass' | 'wire';

export interface SceneSpec {
  /** Многогранник (или null для тел вращения). */
  poly: Polyhedron | null;
  round?: { kind: 'cylinder' | 'cone' | 'sphere'; r: number; h: number };
  mode: RenderMode;
  labels: boolean;
  unfold: number;
  /** Тела вращения: доля оборота образующей фигуры (1 — готовое тело). */
  revolve: number;
  section: EdgePoint[] | null;
  diagonals: boolean;
  height: boolean;
  measure: string;
  yaw: number;
  pitch: number;
  /** Масштаб вида: 1 — фигура во всё окно. */
  zoom: number;
  /** Оси x, y, z с делениями. */
  osi: boolean;
  /** Сетка плоскости xOy. */
  setka: boolean;
  color: string;
  /** Точки построений с уже найденными координатами (math/tochki.ts). */
  tochki: TochkaSceny[];
  /** Подсвеченные места: выбранная точка, опоры середины, прямой, плоскости. */
  vydeleno: V3[];
  /** Прямые, отрезки, лучи построений с найденным положением (math/pryamye.ts). */
  linii: LiniyaSceny[];
  /** Выбранная линия — с подсветкой. */
  vydelenaLiniya: string | null;
  /** Подсвеченные рёбра и оси — опоры будущей прямой или плоскости. */
  podsvetka: [V3, V3][];
  /** Плоскости построений: положение, цвет и сечение тела (math/ploskosti.ts). */
  ploskosti: PloskostSceny[];
  /** Выбранная (или взятая опорой) плоскость. */
  vydelenaPl: string | null;
  /** Измерения на чертеже (math/izmereniya.ts). */
  izmereniya: { id: string; ch: Chertezh }[];
  /** Выбранное измерение — с подсветкой. */
  vydelenoIzm: string | null;
  /** Сечение по шагам: что уже построено к текущему шагу (math/shagiSecheniya.ts). */
  shagi: ShagiSceny | null;
}

export interface ShagiSceny {
  tochki: { imya: string; p: V3; sled?: boolean }[];
  storony: [V3, V3][];
  vspom: [V3, V3][];
  /** Проведённое на текущем шаге — с подсветкой. */
  novye: [V3, V3][];
  cvet: string;
}

export interface PloskostSceny {
  id: string;
  imya: string;
  g: PlGeom;
  cvet: string;
  /** Сечение тела — многоугольник; плоскость мимо тела или тела нет — null. */
  sech: V3[] | null;
}

export interface LiniyaSceny {
  id: string;
  /** Строчная буква у параллели и перпендикуляра; у AB подписи нет — её дают точки. */
  imya: string | null;
  g: Geom;
}

export interface TochkaSceny {
  id: string;
  imya: string;
  gde: Gde;
  p: V3;
}

/** Куда пришлось нажатие: в точку, в вершину или в место для новой точки. */
export type Popadanie =
  | { t: 'tochka'; id: string }
  | { t: 'vershina'; v: number }
  | { t: 'liniya'; id: string }
  | { t: 'ploskost'; id: string }
  | { t: 'izmerenie'; id: string }
  | { t: 'mesto'; gde: Gde };

/** Построения: что делать по нажатию и при перетаскивании точки. */
export interface Stroyka {
  /** Середина, прямые: нажатие на точку выбирает её, а не тащит. */
  vybor: boolean;
  /** Ловить нажатие на прямые (выбор, опора параллели и перпендикуляра). */
  linii: boolean;
  /**
   * Ловить нажатие на плоскости: «pervye» — раньше граней тела (выбор:
   * плоскость обычно внутри тела), «blizhe» — что ближе к глазу,
   * «sechenie» — ближе к глазу или внутри своего сечения тела (сечение
   * видно сквозь грани, им плоскость и берут); уже выделенная плоскость
   * пропускается — второе нажатие на неё берёт грань за ней.
   */
  ploskosti: 'net' | 'pervye' | 'blizhe' | 'sechenie';
  /** Ловить нажатие на подпись измерения (выбор). */
  izmereniya: boolean;
  onTap: (h: Popadanie | null) => void;
  onSdvig: (id: string, gde: Gde) => void;
}

export interface SolidInfo {
  section?: { type: string; area: number } | null;
  measure?: string;
}

const SEC_NAMES = ['K', 'L', 'M'];

export function Solid3D({
  spec,
  w,
  h,
  update,
  api,
  onInfo,
  poverh,
  vybrano = false,
  stroyka,
}: {
  spec: SceneSpec;
  w: number;
  h: number;
  update: (patch: Record<string, unknown>, commit?: boolean) => void;
  api: ToolApi;
  onInfo?: (i: SolidInfo) => void;
  /** Поверх фигуры: кнопки вида, «Вид учителя». */
  poverh?: ReactNode;
  /** Объект выделен: колесо мыши приближает фигуру, а не доску. */
  vybrano?: boolean;
  stroyka?: Stroyka;
}) {
  const host = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const ctx = useRef<Ctx | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const specRef = useRef(spec);
  useEffect(() => {
    specRef.current = spec;
  }, [spec]);

  /* Создать рендерер один раз */
  useEffect(() => {
    let alive = true;
    loadThree()
      .then(({ T, L }) => {
        if (!alive || !host.current) return;
        try {
          sharedRenderer(T);
        } catch {
          setFailed(true);
          return;
        }
        const canvas = document.createElement('canvas');
        /* Программный canvas: ускоренный WebKit выносит в отдельный слой,
           а слои внутри <foreignObject> рисует мимо окна (lab.css). */
        const g2 = canvas.getContext('2d', { willReadFrequently: true });
        if (!g2) {
          setFailed(true);
          return;
        }
        host.current.prepend(canvas);
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(28, w / h, 0.01, 100);
        camera.up.set(0, 0, 1);
        scene.add(new T.AmbientLight(0xffffff, 1.6));
        const dl = new T.DirectionalLight(0xffffff, 1.6);
        dl.position.set(2, -3, 4);
        scene.add(dl);
        const group = new T.Group();
        scene.add(group);
        ctx.current = { T, L, canvas, g2, scene, camera, group, sobrano: null, bystro: false, razmery: new Map(), otrezki: [], kuski: [] };
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      alive = false;
      const c = ctx.current;
      if (c) {
        clearGroup(c.group);
        c.canvas.remove();
      }
      ctx.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- рендерер создаётся один раз
  }, []);

  /* Перестроить сцену при смене параметров */
  useEffect(() => {
    const c = ctx.current;
    if (!c || !ready) return;
    /* Повернули или приблизили — сцена та же: только камера и кадр.
       Пересобирать сетки и материалы на каждое движение пальца дорого. */
    if (c.sobrano && tolkoVid(c.sobrano.spec, spec) && c.sobrano.w === w && c.sobrano.h === h) {
      placeCamera(c, spec, w, h);
      paint(c, w, h);
      c.sobrano = { spec, w, h };
      drawLabels(c, spec, labelsRef.current, w, h);
      return undefined;
    }
    const info = build(c, spec, w, h);
    c.sobrano = { spec, w, h };
    drawLabels(c, spec, labelsRef.current, w, h);
    onInfo?.(info);
    /* Шрифт подписей мог ещё грузиться: размеры подписей — заново. */
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (!alive || ctx.current !== c) return;
      c.razmery.clear();
      drawLabels(c, spec, labelsRef.current, w, h);
    });
    return () => {
      alive = false;
    };
  }, [ready, spec, w, h, onInfo]);

  /* Колесо мыши и щипок на трекпаде (колесо с Ctrl) приближают фигуру —
     только у выделенной, иначе колесо над фигурой листает доску, как везде. */
  const updateRef = useRef(update);
  const stroykaRef = useRef(stroyka);
  useEffect(() => {
    updateRef.current = update;
    stroykaRef.current = stroyka;
  }, [update, stroyka]);
  useEffect(() => {
    const el = host.current;
    if (!el || !vybrano) return undefined;
    const onWheel = (e: WheelEvent) => {
      if (INK_OVER.has(api.mode())) return;
      e.preventDefault();
      e.stopPropagation();
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      updateRef.current({ zoom: zum(specRef.current.zoom * k) }, false);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [vybrano, api]);

  /* Указатель: вращение, перетаскивание точки сечения по рёбрам и точки
     построения по её месту; два пальца — масштаб (щипок), палец остался
     один — снова вращение. Нажатие без сдвига — выбор (Stroyka.onTap). */
  const palcy = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<
    | { kind: 'rotate'; x: number; y: number; yaw: number; pitch: number; sdvig: boolean }
    | { kind: 'sec'; i: number }
    | { kind: 'pinch'; d0: number; zoom0: number }
    | { kind: 'tochka'; id: string; x: number; y: number; sdvig: boolean }
    | null
  >(null);
  /* Поворот и масштаб — не чаще кадра: на iPhone событий касания больше,
     чем кадров, и каждое лишнее обновление доски — работа впустую. */
  const ozhidaet = useRef<Record<string, unknown> | null>(null);
  const raf = useRef(0);
  const vKadr = (patch: Record<string, unknown>) => {
    ozhidaet.current = { ...ozhidaet.current, ...patch };
    raf.current ||= requestAnimationFrame(() => {
      raf.current = 0;
      const p = ozhidaet.current;
      ozhidaet.current = null;
      if (p) updateRef.current(p, false);
    });
  };
  const doslat = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = 0;
    const p = ozhidaet.current;
    ozhidaet.current = null;
    if (p) updateRef.current(p, false);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  /** Палец ведёт фигуру — кадры попроще; отпустил — чёткий кадр. */
  const bystro = (da: boolean) => {
    const c = ctx.current;
    if (!c || c.bystro === da) return;
    c.bystro = da;
    if (!da && c.sobrano) paint(c, c.sobrano.w, c.sobrano.h);
  };
  const rasstoyanie = () => {
    const [a, b] = [...palcy.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = ctx.current;
    if (!c) return;
    // Перо, маркер, ластик: стилус и мышь пишут поверх тела — касание уходит
    // доске. Палец крутит тело и при пере: на телефоне палец — единственный
    // способ повернуть фигуру (ui/Canvas.tsx пропускает его телу).
    if (INK_OVER.has(api.mode()) && e.pointerType !== 'touch') return;
    // «Заливка» красит тело выбранным цветом
    if (api.mode() === 'fill') {
      e.stopPropagation();
      if (palcy.current.size === 0) update({ color: api.color() });
      return;
    }
    e.stopPropagation();
    palcy.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = specRef.current;
    if (palcy.current.size === 2) {
      if (!drag.current) api.beginGesture();
      drag.current = { kind: 'pinch', d0: rasstoyanie() || 1, zoom0: s.zoom };
      return;
    }
    if (palcy.current.size > 2) return;
    const { x: px, y: py } = tochkaVElemente(e.currentTarget, e.clientX, e.clientY);
    if (s.section && s.poly && s.unfold === 0) {
      const i = s.section.findIndex((ep) => {
        const q = project(c, edgePointPos(s.poly!, ep), w, h);
        return Math.hypot(q.x - px, q.y - py) < 18;
      });
      if (i >= 0) {
        drag.current = { kind: 'sec', i };
        api.beginGesture();
        return;
      }
    }
    // Точку тащат по её месту; в режиме «Середина» нажатие на точку — выбор
    const st = stroykaRef.current;
    if (st && !st.vybor && s.unfold === 0) {
      const t = s.tochki.find((q) => podvizhnaV(q.gde) && blizhe(project(c, q.p, w, h), px, py, 14));
      if (t) {
        drag.current = { kind: 'tochka', id: t.id, x: e.clientX, y: e.clientY, sdvig: false };
        api.beginGesture();
        return;
      }
    }
    drag.current = { kind: 'rotate', x: e.clientX, y: e.clientY, yaw: s.yaw, pitch: s.pitch, sdvig: false };
    api.beginGesture();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (palcy.current.has(e.pointerId)) palcy.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const d = drag.current;
    const c = ctx.current;
    if (!d || !c) return;
    e.stopPropagation();
    const s = specRef.current;
    if (d.kind === 'pinch') {
      const r = rasstoyanie();
      if (r > 0) {
        bystro(true);
        vKadr({ zoom: zum((d.zoom0 * r) / d.d0) });
      }
      return;
    }
    // Мелкое дрожание пальца — ещё нажатие, а не поворот
    if ((d.kind === 'rotate' || d.kind === 'tochka') && !d.sdvig) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
      d.sdvig = true;
    }
    bystro(true);
    if (d.kind === 'rotate') {
      vKadr(povernut(d, e.clientX - d.x, e.clientY - d.y));
      return;
    }
    const { x: px, y: py } = tochkaVElemente(e.currentTarget, e.clientX, e.clientY);
    if (d.kind === 'tochka') {
      const t = s.tochki.find((q) => q.id === d.id);
      const gde = t ? sdvinut(t.gde, luchIz(c, px, py, w, h), s) : null;
      if (gde) stroykaRef.current?.onSdvig(d.id, gde);
      return;
    }
    const poly = s.poly!;
    let best: EdgePoint | null = null;
    let bd = Infinity;
    edges(poly).forEach(([a, b], ei) => {
      const A = project(c, poly.vertices[a]!, w, h);
      const B = project(c, poly.vertices[b]!, w, h);
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const l2 = dx * dx + dy * dy || 1;
      let t = ((px - A.x) * dx + (py - A.y) * dy) / l2;
      t = Math.max(0, Math.min(1, t));
      const dist = Math.hypot(A.x + dx * t - px, A.y + dy * t - py);
      if (dist < bd) {
        bd = dist;
        // Вершины и середины — с притяжением
        for (const m of [0, 0.5, 1, 1 / 3, 2 / 3, 0.25, 0.75]) if (Math.abs(t - m) < 0.035) t = m;
        best = { edge: ei, t };
      }
    });
    if (best) {
      const sec = [...s.section!];
      sec[d.i] = best;
      update({ section: sec }, false);
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    palcy.current.delete(e.pointerId);
    const d = drag.current;
    if (!d) return;
    e.stopPropagation();
    if (palcy.current.size > 0) {
      // Щипок кончился, палец остался — дальше он вращает с этого места
      const [p] = [...palcy.current.values()];
      doslat();
      const s = specRef.current;
      if (d.kind === 'pinch' && p) drag.current = { kind: 'rotate', x: p.x, y: p.y, yaw: s.yaw, pitch: s.pitch, sdvig: true };
      return;
    }
    drag.current = null;
    doslat();
    api.endGesture();
    bystro(false);
    const c = ctx.current;
    const st = stroykaRef.current;
    if (e.type !== 'pointerup' || !c || !st) return;
    if ((d.kind === 'rotate' || d.kind === 'tochka') && !d.sdvig) {
      const { x: px, y: py } = tochkaVElemente(e.currentTarget, e.clientX, e.clientY);
      st.onTap(popadanie(c, specRef.current, px, py, w, h, st.linii, st.ploskosti, st.izmereniya));
    }
  };

  return (
    <div
      ref={host}
      className="lab-solid3d"
      data-ink
      style={{ width: w, height: h }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div ref={labelsRef} className="lab-solid3d__labels" aria-hidden="true" />
      {!ready && !failed && <div className="lab-solid3d__msg">Загружаю 3D…</div>}
      {failed && <div className="lab-solid3d__msg">Браузер не поддерживает WebGL — 3D недоступно</div>}
      {poverh}
    </div>
  );
}

interface Ctx {
  T: Three;
  L: Lines;
  /** Обычный canvas тела: сюда копируется кадр общего рендерера. */
  canvas: HTMLCanvasElement;
  g2: CanvasRenderingContext2D;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  group: THREE.Group;
  /** Что собрано в сцене сейчас: повороту и масштабу хватит камеры. */
  sobrano: { spec: SceneSpec; w: number; h: number } | null;
  /** Палец ведёт фигуру: кадр экранной чёткости. */
  bystro: boolean;
  /** Размеры подписей по тексту: не мерить их заново на каждом кадре. */
  razmery: Map<string, { w: number; h: number }>;
  /** Прямые построений, обрезанные рамкой сцены: для нажатий и подписей. */
  otrezki: { id: string; imya: string | null; a: V3; b: V3 }[];
  /** Куски плоскостей в рамке сцены: для нажатий и подписей. */
  kuski: { id: string; imya: string; cvet: string; g: PlGeom; pts: V3[] }[];
}

const VID = new Set(['yaw', 'pitch', 'zoom']);

/**
 * Отличаются только ракурсом и масштабом — сцену можно не пересобирать.
 * Кроме тел вращения целиком: их боковые образующие рисуются по ракурсу.
 */
function tolkoVid(a: SceneSpec, b: SceneSpec): boolean {
  if (b.round && b.unfold === 0 && b.revolve >= 1) return false;
  for (const k of Object.keys(b) as (keyof SceneSpec)[]) if (!VID.has(k) && a[k] !== b[k]) return false;
  return true;
}

function center(spec: SceneSpec): { c: V3; r: number } {
  if (spec.poly) {
    const vs = spec.poly.vertices;
    const min = [0, 1, 2].map((k) => Math.min(...vs.map((v) => v[k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...vs.map((v) => v[k]!)));
    const c: V3 = [(min[0]! + max[0]!) / 2, (min[1]! + max[1]!) / 2, (min[2]! + max[2]!) / 2];
    const r = Math.max(...vs.map((v) => Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2])));
    return { c, r };
  }
  const rd = spec.round;
  // Пустое пространство: начало координат в центре
  if (!rd) return { c: [0, 0, 0], r: 1.6 };
  const hh = rd.kind === 'sphere' ? rd.r : rd.h / 2;
  return { c: [0, 0, hh], r: Math.hypot(rd.r, hh) };
}

/** Габарит тела (без тела — null). */
function gabarit(spec: SceneSpec): { min: V3; max: V3 } | null {
  if (spec.poly) {
    const vs = spec.poly.vertices;
    const min = [0, 1, 2].map((k) => Math.min(...vs.map((v) => v[k]!))) as V3;
    const max = [0, 1, 2].map((k) => Math.max(...vs.map((v) => v[k]!))) as V3;
    return { min, max };
  }
  const rd = spec.round;
  if (!rd) return null;
  return { min: [-rd.r, -rd.r, 0], max: [rd.r, rd.r, rd.kind === 'sphere' ? 2 * rd.r : rd.h] };
}

/**
 * Оси как на школьном чертеже: положительные полуоси выходят за тело,
 * отрицательные — короткие. В пустом пространстве — симметрично.
 * plus и minus — концы осей (minus < 0), shag — шаг делений.
 */
function osiSceny(spec: SceneSpec): { plus: number; minus: number; shag: number } {
  const g = gabarit(spec);
  if (!g) return { plus: 1.5, minus: -1.5, shag: shagOsi(1.5) };
  const S = Math.max(g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2]);
  const plus = Math.max(0, ...g.max) + 0.35 * S;
  const minus = Math.min(0, ...g.min) - 0.25 * S;
  return { plus, minus, shag: shagOsi(plus) };
}

const CVET_OSI = [LC.crimson, LC.green, LC.blue] as const;

/** Деления на осях: точки без нуля, не у самых концов. */
function deleniya(o: { plus: number; minus: number; shag: number }): number[] {
  const out: number[] = [];
  for (let k = 1; k * o.shag <= o.plus * 0.92; k++) out.push(k * o.shag);
  for (let k = 1; -k * o.shag >= o.minus * 0.92; k++) out.push(-k * o.shag);
  return out;
}

/** Что держит в кадре камера: тело, а с осями — и концы осей. */
function kadr(spec: SceneSpec): { c: V3; r: number } {
  const t = center(spec);
  if (!spec.osi) return t;
  const o = osiSceny(spec);
  const tochki: V3[] = [];
  for (let a = 0; a < 3; a++)
    for (const v of [o.plus, o.minus]) tochki.push([a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0]);
  const g = gabarit(spec);
  if (g) tochki.push(g.min, g.max);
  const min = [0, 1, 2].map((k) => Math.min(...tochki.map((v) => v[k]!)));
  const max = [0, 1, 2].map((k) => Math.max(...tochki.map((v) => v[k]!)));
  const c: V3 = [(min[0]! + max[0]!) / 2, (min[1]! + max[1]!) / 2, (min[2]! + max[2]!) / 2];
  const r = Math.max(
    ...tochki.map((v) => Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2])),
    t.r + Math.hypot(t.c[0] - c[0], t.c[1] - c[1], t.c[2] - c[2]),
  );
  // Оси — тонкие линии к краям, тело — в середине: чуть плотнее кадр
  return { c, r: r * 0.9 };
}

/**
 * Рамка сцены, которой обрезаны прямые и лучи: тело (или оси пустого
 * пространства) с полями, с осями и всеми точками построений.
 */
function ramka(spec: SceneSpec): { min: V3; max: V3 } {
  const tochki: V3[] = spec.tochki.map((t) => t.p);
  for (const l of spec.linii) {
    tochki.push(l.g.o);
    if (Number.isFinite(l.g.t1)) tochki.push(add3(l.g.o, mul3(l.g.d, l.g.t1)));
    if (l.g.osnovanie) tochki.push(l.g.osnovanie.h);
  }
  const g = gabarit(spec);
  if (g) tochki.push(g.min, g.max);
  if (spec.osi || !g) {
    const o = osiSceny(spec);
    tochki.push([o.minus, o.minus, o.minus], [o.plus, o.plus, o.plus]);
  }
  const min = [0, 1, 2].map((k) => Math.min(...tochki.map((v) => v[k]!))) as V3;
  const max = [0, 1, 2].map((k) => Math.max(...tochki.map((v) => v[k]!))) as V3;
  const S = g ? Math.max(g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2]) : 1;
  const pole = 0.3 * S;
  return { min: [min[0] - pole, min[1] - pole, min[2] - pole], max: [max[0] + pole, max[1] + pole, max[2] + pole] };
}

function placeCamera(c: Ctx, spec: SceneSpec, w: number, h: number) {
  const { c: cc, r } = kadr(spec);
  // При развёртке объект растёт — отодвигаем камеру
  const k = 1 + spec.unfold * 1.4;
  const dist = ((r * k) / Math.sin((c.camera.fov * Math.PI) / 360)) * 1.08 / zum(spec.zoom || 1);
  c.camera.aspect = w / h;
  // «Верх» — из ракурса: камера проходит через полюс без рывка (math/kamera.ts)
  const { dir, up } = napravlenie(spec.yaw, spec.pitch);
  c.camera.position.set(cc[0] + dist * dir[0], cc[1] + dist * dir[1], cc[2] + dist * dir[2]);
  c.camera.up.set(up[0], up[1], up[2]);
  c.camera.lookAt(cc[0], cc[1], cc[2]);
  c.camera.near = dist / 50;
  c.camera.far = dist * 10;
  c.camera.updateProjectionMatrix();
}

function project(c: Ctx, v: V3, w: number, h: number) {
  const p = new c.T.Vector3(v[0], v[1], v[2]).project(c.camera);
  return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
}

function css(name: string, fallback: string) {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function build(c: Ctx, spec: SceneSpec, w: number, h: number): SolidInfo {
  const { T, L, group } = c;
  clearGroup(group);
  placeCamera(c, spec, w, h);
  const ink = css('--color-text', LC.ink);
  const accent = css('--color-accent', LC.amber);
  const faceColor = new T.Color(spec.color);
  const info: SolidInfo = {};

  const faceMat = new T.MeshLambertMaterial({
    color: faceColor,
    transparent: spec.mode !== 'solid',
    opacity: spec.mode === 'solid' ? 1 : spec.mode === 'glass' ? 0.22 : 0,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    depthWrite: spec.mode !== 'wire',
  });

  const lineMat = (opts: { color: string; width: number; dashed?: boolean; hidden?: boolean }) => {
    const m = new L.LineMaterial({
      color: new T.Color(opts.color).getHex(),
      linewidth: opts.width,
      dashed: !!opts.dashed,
      dashSize: 0.06,
      gapSize: 0.05,
      transparent: true,
      worldUnits: false,
    });
    m.resolution.set(w, h);
    if (opts.hidden) {
      m.depthFunc = T.GreaterDepth;
      m.depthWrite = false;
      m.opacity = 0.75;
    }
    return m;
  };
  const segs = (pairs: [V3, V3][], mat: InstanceType<Lines['LineMaterial']>) => {
    const g = new L.LineSegmentsGeometry();
    g.setPositions(pairs.flatMap(([a, b]) => [...a, ...b]));
    const ls = new L.LineSegments2(g, mat);
    ls.computeLineDistances();
    /* Линии — после граней: иначе прозрачные объекты сортируются по
       расстоянию до центра, и линия внутри тела рисуется раньше граней —
       сплошной, а не пунктиром. */
    ls.renderOrder = 1;
    return ls;
  };
  /** Видимые рёбра сплошные, невидимые — пунктиром (в каркасе — все сплошные). */
  const addEdges = (pairs: [V3, V3][], color: string, width: number) => {
    group.add(segs(pairs, lineMat({ color, width })));
    if (spec.mode !== 'wire') group.add(segs(pairs, lineMat({ color, width: width * 0.8, dashed: true, hidden: true })));
  };

  /* Сетка плоскости xOy и оси координат. Внутри тела оси — пунктиром,
     как невидимые рёбра. */
  if (spec.osi || spec.setka) {
    const o = osiSceny(spec);
    const { plus, minus, shag } = o;
    if (spec.setka) {
      const lines: [V3, V3][] = [];
      const a0 = Math.ceil(minus / shag) * shag;
      const a1 = Math.floor(plus / shag) * shag;
      for (let v = a0; v <= a1 + 1e-9; v += shag) {
        lines.push([[v, a0, 0], [v, a1, 0]], [[a0, v, 0], [a1, v, 0]]);
      }
      const m = lineMat({ color: css('--color-border', LC.silver), width: 1 });
      m.opacity = 0.9;
      group.add(segs(lines, m));
    }
    if (spec.osi) {
      const r = center(spec).r;
      const t = r * 0.025;
      const del = deleniya(o);
      for (let a = 0; a < 3; a++) {
        const e = (v: number): V3 => [a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0];
        // Делимые штрихи — поперёк оси: у x и y вдоль z, у z вдоль x
        const poperek: V3 = a === 2 ? [t, 0, 0] : [0, 0, t];
        const pary: [V3, V3][] = [[e(minus), e(plus)]];
        for (const v of del) {
          const q = e(v);
          pary.push([
            [q[0] - poperek[0], q[1] - poperek[1], q[2] - poperek[2]],
            [q[0] + poperek[0], q[1] + poperek[1], q[2] + poperek[2]],
          ]);
        }
        addEdges(pary, CVET_OSI[a]!, 1.6);
        const strelka = new T.Mesh(new T.ConeGeometry(r * 0.03, r * 0.1, 16), new T.MeshBasicMaterial({ color: new T.Color(CVET_OSI[a]!) }));
        // Конус three.js смотрит вдоль +y — разворачиваем вдоль оси
        if (a === 0) strelka.rotation.z = -Math.PI / 2;
        if (a === 2) strelka.rotation.x = Math.PI / 2;
        const kon = e(plus);
        strelka.position.set(kon[0], kon[1], kon[2]);
        group.add(strelka);
      }
    }
  }

  if (spec.poly) {
    const p = spec.poly;
    const faces3 = spec.unfold > 0 ? unfold(p, spec.unfold, planNet(p)) : p.faces.map((f) => f.map((i) => p.vertices[i]!));
    const pos: number[] = [];
    for (const f of faces3) for (let i = 1; i + 1 < f.length; i++) pos.push(...f[0]!, ...f[i]!, ...f[i + 1]!);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, faceMat);
    mesh.renderOrder = 0;
    group.add(mesh);
    const pairs: [V3, V3][] =
      spec.unfold > 0
        ? faces3.flatMap((f) => f.map((v, i) => [v, f[(i + 1) % f.length]!] as [V3, V3]))
        : edges(p).map(([a, b]) => [p.vertices[a]!, p.vertices[b]!]);
    addEdges(pairs, ink, 2.2);

    if (spec.unfold === 0) {
      if (spec.diagonals) {
        const onFace = (a: number, b: number) => p.faces.some((f) => f.includes(a) && f.includes(b));
        const d: [V3, V3][] = [];
        for (let a = 0; a < p.vertices.length; a++)
          for (let b = a + 1; b < p.vertices.length; b++) if (!onFace(a, b)) d.push([p.vertices[a]!, p.vertices[b]!]);
        if (d.length) addEdges(d, LC.violet, 1.6);
      }
      if (spec.height) {
        // Высота из самой верхней вершины на плоскость основания (z = 0)
        const top = p.vertices.reduce((m, v) => (v[2] > m[2] ? v : m));
        if (top[2] > 1e-6) addEdges([[top, [top[0], top[1], 0]]], LC.crimson, 1.8);
      }
      if (spec.section) {
        const s = sectionThrough(p, spec.section[0]!, spec.section[1]!, spec.section[2]!);
        info.section = s ? { type: s.type, area: s.area } : null;
        if (s) {
          const sp: number[] = [];
          for (let i = 1; i + 1 < s.points.length; i++) sp.push(...s.points[0]!, ...s.points[i]!, ...s.points[i + 1]!);
          const sg = new T.BufferGeometry();
          sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
          const sm = new T.Mesh(sg, new T.MeshBasicMaterial({ color: new T.Color(accent), transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false }));
          sm.renderOrder = 2;
          group.add(sm);
          addEdges(s.points.map((q, i) => [q, s.points[(i + 1) % s.points.length]!] as [V3, V3]), accent, 2.6);
        }
        const r = center(spec).r;
        for (const ep of spec.section) {
          const q = edgePointPos(p, ep);
          const ball = new T.Mesh(new T.SphereGeometry(r * 0.035, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(accent), depthTest: false }));
          ball.position.set(q[0], q[1], q[2]);
          ball.renderOrder = 5;
          group.add(ball);
        }
      }
    }
  } else if (spec.round) {
    const { kind, r, h: hh } = spec.round;
    const meshFrom = (m: RoundMesh) => {
      const mk = (tris: V3[], mat: THREE.Material) => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(tris.flat(), 3));
        g.computeVertexNormals();
        group.add(new T.Mesh(g, mat));
      };
      if (m.tris.length) mk(m.tris, faceMat);
      if (m.lines.length) addEdges(m.lines, ink, 2);
      if (m.figTris.length) {
        mk(m.figTris, new T.MeshBasicMaterial({ color: new T.Color(accent), transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }));
        group.add(segs(m.figLines, lineMat({ color: accent, width: 2.8 })));
      }
    };
    if (spec.unfold > 0 && kind !== 'sphere') {
      meshFrom(kind === 'cylinder' ? cylinderUnfold(r, hh, spec.unfold) : coneUnfold(r, hh, spec.unfold));
    } else if (spec.revolve < 1) {
      const top = kind === 'sphere' ? 2 * r : hh;
      // Ось вращения — штрихпунктиром за пределы тела
      group.add(segs([[[0, 0, -0.25 * top], [0, 0, 1.25 * top]]], lineMat({ color: LC.crimson, width: 1.6, dashed: true })));
      meshFrom(revolve(kind, r, hh, spec.revolve));
    } else {
      let geo: THREE.BufferGeometry;
      if (kind === 'sphere') geo = new T.SphereGeometry(r, 48, 32);
      else geo = new T.CylinderGeometry(kind === 'cone' ? 0 : r, r, hh, 64, 1, false);
      const mesh = new T.Mesh(geo, faceMat);
      if (kind === 'sphere') mesh.position.set(0, 0, r);
      else {
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(0, 0, hh / 2);
      }
      group.add(mesh);
      const circ = (z: number, rr: number): [V3, V3][] =>
        Array.from({ length: 64 }, (_, i) => {
          const a = (i / 64) * 2 * Math.PI;
          const b = ((i + 1) / 64) * 2 * Math.PI;
          return [
            [rr * Math.cos(a), rr * Math.sin(a), z],
            [rr * Math.cos(b), rr * Math.sin(b), z],
          ] as [V3, V3];
        });
      const pairs: [V3, V3][] = [];
      if (kind === 'sphere') pairs.push(...circ(r, r));
      else {
        pairs.push(...circ(0, r));
        if (kind === 'cylinder') pairs.push(...circ(hh, r));
        const view: V3 = [Math.cos(spec.yaw), Math.sin(spec.yaw), 0];
        const side: V3 = [-view[1], view[0], 0];
        for (const sgn of [1, -1]) {
          const base: V3 = [side[0] * r * sgn, side[1] * r * sgn, 0];
          pairs.push([base, kind === 'cone' ? [0, 0, hh] : [base[0], base[1], hh]]);
        }
        if (spec.height) addEdges([[[0, 0, 0], [0, 0, hh]]], LC.crimson, 1.8);
      }
      addEdges(pairs, ink, 2);
    }
  }
  /* Прямые построений: обрезаны рамкой сцены, невидимое — пунктиром */
  c.otrezki = [];
  if (spec.unfold === 0 && spec.linii.length) {
    const r = center(spec).r;
    const { min, max } = ramka(spec);
    for (const l of spec.linii) {
      const t = obrezat(l.g, min, max);
      if (!t) continue;
      const a = add3(l.g.o, mul3(l.g.d, t[0]));
      const b = add3(l.g.o, mul3(l.g.d, t[1]));
      c.otrezki.push({ id: l.id, imya: l.imya, a, b });
      if (l.id === spec.vydelenaLiniya) {
        const m = lineMat({ color: accent, width: 6 });
        m.opacity = 0.45;
        m.depthTest = false;
        group.add(segs([[a, b]], m));
      }
      addEdges([[a, b]], LC.teal, 1.8);
      // Перпендикуляр: значок прямого угла у основания
      const os = l.g.osnovanie;
      if (os) {
        const s = r * 0.07;
        const u = norm3(os.k);
        // Сторона значка — к той части опоры, что ближе к центру рамки
        const k = dot3(sub3(mul3(add3(min, max), 0.5), os.h), u) < 0 ? -1 : 1;
        const v = norm3(sub3(l.g.o, os.h));
        if (len3(cross3(u, v)) > 1e-6) {
          const p1 = add3(os.h, mul3(u, s * k));
          const p2 = add3(p1, mul3(v, s));
          const p3 = add3(os.h, mul3(v, s));
          addEdges([[p1, p2], [p2, p3]], LC.teal, 1.4);
        }
      }
    }
  }
  /* Сечение по шагам: стороны цветом плоскости, продолжения и проекции — пунктиром */
  if (spec.unfold === 0 && spec.shagi) {
    const sh = spec.shagi;
    if (sh.novye.length) {
      const m = lineMat({ color: accent, width: 7 });
      m.opacity = 0.45;
      m.depthTest = false;
      group.add(segs(sh.novye, m));
    }
    if (sh.vspom.length) {
      const m = lineMat({ color: css('--color-text-secondary', LC.grey), width: 1.3, dashed: true });
      m.depthTest = false;
      group.add(segs(sh.vspom, m));
    }
    if (sh.storony.length) addEdges(sh.storony, sh.cvet, 2.6);
    const rr = center(spec).r;
    for (const t of sh.tochki) {
      const ball = new T.Mesh(new T.SphereGeometry(rr * (t.sled ? 0.022 : 0.03), 16, 12), new T.MeshBasicMaterial({ color: new T.Color(t.sled ? css('--color-text-secondary', LC.grey) : ink), depthTest: false }));
      ball.position.set(t.p[0], t.p[1], t.p[2]);
      ball.renderOrder = 6;
      group.add(ball);
    }
  }
  /* Измерения: измеренное — сплошным красным, вспомогательное — пунктиром, дуги и значки — тонко */
  if (spec.unfold === 0) {
    for (const iz of spec.izmereniya) {
      const { linii, punktir, znaki } = iz.ch;
      if (iz.id === spec.vydelenoIzm && linii.length + punktir.length + znaki.length) {
        const m = lineMat({ color: accent, width: 6 });
        m.opacity = 0.45;
        m.depthTest = false;
        group.add(segs([...linii, ...punktir, ...znaki], m));
      }
      if (linii.length) addEdges(linii, LC.red, 2.2);
      if (punktir.length) {
        const m = lineMat({ color: LC.red, width: 1.6, dashed: true });
        m.depthTest = false;
        group.add(segs(punktir, m));
      }
      if (znaki.length) addEdges(znaki, LC.red, 1.3);
    }
  }
  if (spec.unfold === 0 && spec.podsvetka.length) {
    const m = lineMat({ color: accent, width: 6 });
    m.opacity = 0.45;
    m.depthTest = false;
    group.add(segs(spec.podsvetka, m));
  }
  /* Плоскости: полупрозрачный кусок в рамке сцены, внутри тела — сечение */
  c.kuski = [];
  if (spec.unfold === 0 && spec.ploskosti.length) {
    const { min, max } = ramka(spec);
    const vreer = (pts: V3[]) => {
      const pos: number[] = [];
      for (let i = 1; i + 1 < pts.length; i++) pos.push(...pts[0]!, ...pts[i]!, ...pts[i + 1]!);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      return g;
    };
    const kontur = (pts: V3[]) => pts.map((q, i) => [q, pts[(i + 1) % pts.length]!] as [V3, V3]);
    for (const pl of spec.ploskosti) {
      const pts = vRamke(pl.g, min, max);
      if (!pts) continue;
      c.kuski.push({ id: pl.id, imya: pl.imya, cvet: pl.cvet, g: pl.g, pts });
      const vyb = pl.id === spec.vydelenaPl;
      const kusok = new T.Mesh(
        vreer(pts),
        new T.MeshBasicMaterial({ color: new T.Color(pl.cvet), transparent: true, opacity: vyb ? 0.24 : 0.12, side: T.DoubleSide, depthWrite: false }),
      );
      kusok.renderOrder = 3;
      group.add(kusok);
      const m = lineMat({ color: pl.cvet, width: vyb ? 2 : 1.2 });
      m.opacity = 0.8;
      group.add(segs(kontur(pts), m));
      if (pl.sech) {
        const sm = new T.Mesh(
          vreer(pl.sech),
          new T.MeshBasicMaterial({ color: new T.Color(pl.cvet), transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false }),
        );
        sm.renderOrder = 2;
        group.add(sm);
        addEdges(kontur(pl.sech), pl.cvet, 2.4);
      }
    }
  }
  /* Точки построений — поверх всего, как на чертеже; при развёртке их нет */
  if (spec.unfold === 0) {
    const r = center(spec).r;
    for (const q of spec.vydeleno) {
      const halo = new T.Mesh(new T.SphereGeometry(r * 0.06, 20, 14), new T.MeshBasicMaterial({ color: new T.Color(accent), transparent: true, opacity: 0.5, depthTest: false, depthWrite: false }));
      halo.position.set(q[0], q[1], q[2]);
      halo.renderOrder = 5;
      group.add(halo);
    }
    for (const t of spec.tochki) {
      const ball = new T.Mesh(new T.SphereGeometry(r * 0.03, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(ink), depthTest: false }));
      ball.position.set(t.p[0], t.p[1], t.p[2]);
      ball.renderOrder = 6;
      group.add(ball);
    }
    // Измерения — по вершинам и точкам
    if (spec.measure.trim() && (spec.poly || spec.tochki.length)) {
      const m = measure(spec.measure, [...(spec.poly?.labels ?? []), ...spec.tochki.map((t) => t.imya)], [...(spec.poly?.vertices ?? []), ...spec.tochki.map((t) => t.p)]);
      if ('error' in m) info.measure = m.error;
      else {
        info.measure = m.text;
        if (m.segments.length) addEdges(m.segments, LC.red, 2.6);
      }
    }
  }
  paint(c, w, h);
  return info;
}

const podvizhnaV = (g: Gde) => g.t !== 'seredina' && g.t !== 'peresech';
const blizhe = (q: P2, x: number, y: number, r: number) => Math.hypot(q.x - x, q.y - y) < r;

/** Расстояние в пикселях от точки до отрезка. */
function doOtrezka(x: number, y: number, A: P2, B: P2): number {
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (y - A.y) * dy) / l2));
  return Math.hypot(A.x + dx * t - x, A.y + dy * t - y);
}

/** Луч из глаза через пиксель (px, py) окна. */
function luchIz(c: Ctx, px: number, py: number, w: number, h: number): Luch {
  const v = new c.T.Vector3((px / w) * 2 - 1, 1 - (py / h) * 2, 0.5).unproject(c.camera);
  const o = c.camera.position;
  return { o: [o.x, o.y, o.z], d: norm3([v.x - o.x, v.y - o.y, v.z - o.z]) };
}

/** Пределы сетки xOy (как у осей). */
function predelSetki(spec: SceneSpec) {
  const o = osiSceny(spec);
  return { min: Math.ceil(o.minus / o.shag) * o.shag, max: Math.floor(o.plus / o.shag) * o.shag, shag: o.shag };
}

/** Новое место точки под лучом — по её же месту (ребро, грань, ось, сетка). */
function sdvinut(g: Gde, l: Luch, spec: SceneSpec): Gde | null {
  const poly = spec.poly;
  switch (g.t) {
    case 'rebro': {
      const A = poly?.vertices[g.a];
      const B = poly?.vertices[g.b];
      const k = A && B ? blizhayshayaDolya(l, A, B) : null;
      return k === null ? null : { ...g, k: prityanutDolyu(k) };
    }
    case 'gran': {
      const k = poly ? karkas(poly, g.f) : null;
      const x = k ? luchPloskost(l, k.o, k.n) : null;
      if (!poly || !x || !vGrani(poly, g.f, x.p)) return null;
      const uv = uvGrani(poly, g.f, x.p);
      return uv ? { ...g, ...uv } : null;
    }
    case 'os': {
      const o = osiSceny(spec);
      const k = blizhayshayaDolya(l, [0, 0, 0], naOsi(g.a, 1));
      return k === null ? null : { ...g, k: kSetke(Math.max(o.minus, Math.min(o.plus, k)), o.shag) };
    }
    case 'svob': {
      const x = luchPloskost(l, [0, 0, 0], [0, 0, 1]);
      if (!x) return null;
      const s = predelSetki(spec);
      const v = (z: number) => kSetke(Math.max(s.min, Math.min(s.max, z)), s.shag);
      return { ...g, x: v(x.p[0]), y: v(x.p[1]) };
    }
    case 'seredina':
    case 'peresech':
      return null;
  }
}

/**
 * Что под пальцем: точка, вершина, ребро, ось, ближняя грань, плоскость
 * сетки — в этом порядке. Доли на рёбрах и координаты на осях и сетке —
 * с притяжением к ровным.
 */
function popadanie(
  c: Ctx,
  spec: SceneSpec,
  px: number,
  py: number,
  w: number,
  h: number,
  linii = false,
  ploskosti: Stroyka['ploskosti'] = 'net',
  izmereniya = false,
): Popadanie | null {
  if (spec.unfold > 0) return null;
  let tochka: string | null = null;
  let bd = 14;
  // Подпись измерения стоит рядом со своей меткой — нажатие на неё выбирает измерение
  if (izmereniya) {
    let id: string | null = null;
    let bi = 24;
    for (const iz of spec.izmereniya) {
      const q = project(c, iz.ch.metka, w, h);
      const d = Math.hypot(q.x - px, q.y - py);
      if (d < bi) [bi, id] = [d, iz.id];
    }
    if (id) return { t: 'izmerenie', id };
  }
  for (const t of spec.tochki) {
    const q = project(c, t.p, w, h);
    const d = Math.hypot(q.x - px, q.y - py);
    if (d < bd) [bd, tochka] = [d, t.id];
  }
  if (tochka) return { t: 'tochka', id: tochka };
  const poly = spec.poly;
  const l = luchIz(c, px, py, w, h);
  if (poly) {
    let v = -1;
    bd = 14;
    poly.vertices.forEach((p, i) => {
      const q = project(c, p, w, h);
      const d = Math.hypot(q.x - px, q.y - py);
      if (d < bd) [bd, v] = [d, i];
    });
    if (v >= 0) return { t: 'vershina', v };
  }
  // Прямая построений — раньше ребра: прямая AB поверх ребра AB выбирается
  if (linii) {
    let id: string | null = null;
    bd = 8;
    for (const o of c.otrezki) {
      const d = doOtrezka(px, py, project(c, o.a, w, h), project(c, o.b, w, h));
      if (d < bd) [bd, id] = [d, o.id];
    }
    if (id) return { t: 'liniya', id };
  }
  if (poly) {
    let rebro: [number, number] | null = null;
    bd = 10;
    for (const [a, b] of edges(poly)) {
      const d = doOtrezka(px, py, project(c, poly.vertices[a]!, w, h), project(c, poly.vertices[b]!, w, h));
      if (d < bd) [bd, rebro] = [d, [a, b]];
    }
    if (rebro) {
      const [a, b] = rebro;
      const k = blizhayshayaDolya(l, poly.vertices[a]!, poly.vertices[b]!);
      if (k !== null) return { t: 'mesto', gde: { t: 'rebro', a, b, k: prityanutDolyu(k) } };
    }
  }
  // Ось и грань под пальцем — берём ближнюю к глазу: ось внутри тела за гранью не ловится
  const gran = poly ? luchGran(l, poly) : null;
  // Плоскость под пальцем: при выборе — раньше граней (она обычно внутри тела)
  if (ploskosti !== 'net') {
    let pl: { id: string; t: number; vSech: boolean } | null = null;
    for (const k of c.kuski) {
      if (ploskosti === 'sechenie' && k.id === spec.vydelenaPl) continue;
      const x = luchPloskost(l, k.g.o, k.g.n);
      if (!x || !vKuske(k.pts, k.g.n, x.p)) continue;
      const sech = spec.ploskosti.find((q) => q.id === k.id)?.sech;
      const nov = { id: k.id, t: x.t, vSech: !!sech && vKuske(sech, k.g.n, x.p) };
      // По сечению: плоскость, чьё сечение под пальцем, — раньше той, что задета вне тела
      const luchshe = !pl || (ploskosti === 'sechenie' && nov.vSech !== pl.vSech ? nov.vSech : nov.t < pl.t);
      if (luchshe) pl = nov;
    }
    if (pl && (ploskosti === 'pervye' || !gran || pl.t < gran.t || (ploskosti === 'sechenie' && pl.vSech))) return { t: 'ploskost', id: pl.id };
  }
  if (spec.osi) {
    const o = osiSceny(spec);
    for (const a of [0, 1, 2] as const) {
      if (doOtrezka(px, py, project(c, naOsi(a, o.minus), w, h), project(c, naOsi(a, o.plus), w, h)) >= 9) continue;
      const g = sdvinut({ t: 'os', a, k: 0 }, l, spec);
      if (!g || g.t !== 'os') continue;
      const X = naOsi(a, g.k);
      const t = (X[0] - l.o[0]) * l.d[0] + (X[1] - l.o[1]) * l.d[1] + (X[2] - l.o[2]) * l.d[2];
      if (!gran || t < gran.t + 1e-6) return { t: 'mesto', gde: g };
    }
  }
  if (gran) return { t: 'mesto', gde: { t: 'gran', f: gran.f, u: gran.u, v: gran.v } };
  if (spec.setka || (!poly && !spec.round)) {
    const x = luchPloskost(l, [0, 0, 0], [0, 0, 1]);
    const s = predelSetki(spec);
    const vnutri = (z: number) => z >= s.min - s.shag * 0.25 && z <= s.max + s.shag * 0.25;
    if (x && vnutri(x.p[0]) && vnutri(x.p[1])) return { t: 'mesto', gde: sdvinut({ t: 'svob', x: 0, y: 0 }, l, spec)! };
  }
  return null;
}

type Box = { x: number; y: number; w: number; h: number };
type P2 = { x: number; y: number };

/** Расстояние от прямоугольника до отрезка (0 — пересекаются); отрезок — по точкам. */
function dalshe(b: Box, a: P2, c: P2): number {
  let d = Infinity;
  for (let k = 0; k <= 16; k++) {
    const x = a.x + ((c.x - a.x) * k) / 16;
    const y = a.y + ((c.y - a.y) * k) / 16;
    const dx = Math.max(b.x - x, 0, x - (b.x + b.w));
    const dy = Math.max(b.y - y, 0, y - (b.y + b.h));
    d = Math.min(d, Math.hypot(dx, dy));
  }
  return d;
}

/** Зазор между прямоугольниками (0 — наложились). */
function zazor(a: Box, b: Box): number {
  const dx = Math.max(a.x - (b.x + b.w), 0, b.x - (a.x + a.w));
  const dy = Math.max(a.y - (b.y + b.h), 0, b.y - (a.y + a.h));
  return Math.hypot(dx, dy);
}

/**
 * Подписи вершин: шрифтом рисунков сайта (KaTeX_Math курсивом, индекс
 * прямыми цифрами — lib/risunki/shrifty), место — со стороны, где до рёбер
 * и уже поставленных подписей дальше всего; при равенстве — снаружи фигуры.
 */
function drawLabels(c: Ctx, spec: SceneSpec, el: HTMLDivElement | null, w: number, h: number) {
  if (!el) return;
  el.replaceChildren();
  const poly = spec.poly && spec.unfold === 0 ? spec.poly : null;
  const pts = poly ? poly.vertices.map((v) => project(c, v, w, h)) : [];
  const otrezki: (readonly [P2, P2])[] = poly ? edges(poly).map(([a, b]) => [pts[a]!, pts[b]!] as const) : [];
  const osi = spec.osi ? osiSceny(spec) : null;
  const os = (a: number, v: number): V3 => [a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0];
  // Подписи вершин обходят и оси
  if (osi) for (let a = 0; a < 3; a++) otrezki.push([project(c, os(a, osi.minus), w, h), project(c, os(a, osi.plus), w, h)]);
  const cc = project(c, center(spec).c, w, h);
  const centr = pts.length
    ? { x: pts.reduce((s, q) => s + q.x, 0) / pts.length, y: pts.reduce((s, q) => s + q.y, 0) / pts.length }
    : cc;
  const zanyato: Box[] = [];
  const add = (text: string, v: V3, cls = '', cvet?: string) => {
    const q = project(c, v, w, h);
    // Подпись оси, ушедшей за край (крупный масштаб), не вылезает на заголовок окна
    if (cls.startsWith('is-os') || cls === 'is-del') if (q.x < 0 || q.y < 0 || q.x > w || q.y > h) return;
    const s = document.createElement('span');
    s.className = cls;
    if (cvet) s.style.color = cvet;
    // Где сама точка на экране окна — для проверок (scripts/check-lab.mjs)
    s.dataset.imya = text;
    s.dataset.x = q.x.toFixed(1);
    s.dataset.y = q.y.toFixed(1);
    // Числа делений — как есть; буквы — буква и индекс (A₁)
    const { bukva, indeks } = cls === 'is-del' || cls.startsWith('is-izm') ? { bukva: text, indeks: '' } : (razobrat(text) as { bukva: string; indeks: string });
    s.textContent = bukva;
    if (indeks !== '') {
      const sub = document.createElement('sub');
      sub.textContent = indeks;
      s.append(sub);
    }
    el.append(s);
    const kl = `${cls}|${text}`;
    let r0 = c.razmery.get(kl);
    if (!r0) {
      r0 = { w: s.offsetWidth, h: s.offsetHeight };
      // Окно ещё не показано (нулевой размер) — не запоминать
      if (r0.w > 0) c.razmery.set(kl, r0);
    }
    const { w: bw, h: bh } = r0;
    const nx = q.x - centr.x;
    const ny = q.y - centr.y;
    const nl = Math.hypot(nx, ny) || 1;
    let luchshe: Box | null = null;
    let ochki = -Infinity;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      for (const r of [4, 8]) {
        /* Центр подписи — на луче от вершины, край — в r пикселях от неё. */
        const ext = (Math.abs(dx) * bw) / 2 + (Math.abs(dy) * bh) / 2;
        const box = { x: q.x + dx * (r + ext) - bw / 2, y: q.y + dy * (r + ext) - bh / 2, w: bw, h: bh };
        let d = Infinity;
        for (const [p1, p2] of otrezki) d = Math.min(d, dalshe(box, p1, p2));
        for (const z of zanyato) d = Math.min(d, zazor(box, z));
        const vne = box.x < 0 || box.y < 0 || box.x + bw > w || box.y + bh > h;
        const o = Math.min(d, 6) + ((dx * nx + dy * ny) / nl) * 0.8 - r * 0.05 - (vne ? 20 : 0);
        if (o > ochki) {
          ochki = o;
          luchshe = box;
        }
      }
    }
    const b = luchshe!;
    zanyato.push(b);
    /* Поля, а не transform: transform внутри <foreignObject> — слой,
       WebKit рисует его мимо окна (lab.css). */
    s.style.marginLeft = `${b.x}px`;
    s.style.marginTop = `${b.y}px`;
  };
  if (poly) {
    if (spec.labels) poly.vertices.forEach((v, i) => add(poly.labels[i]!, v));
    if (spec.section) spec.section.forEach((ep, i) => add(SEC_NAMES[i]!, edgePointPos(poly, ep), 'is-sec'));
  }
  if (spec.unfold === 0) for (const t of spec.tochki) add(t.imya, t.p, 'is-tochka');
  // Буква прямой — у её конца, ближе к краю рамки
  if (spec.unfold === 0) for (const o of c.otrezki) if (o.imya) add(o.imya, add3(o.a, mul3(sub3(o.b, o.a), 0.9)), 'is-liniya');
  // Буква плоскости — у угла её куска, цветом плоскости
  if (spec.unfold === 0)
    for (const k of c.kuski) {
      const cc = mul3(k.pts.reduce((m, q) => add3(m, q), [0, 0, 0] as V3), 1 / k.pts.length);
      add(k.imya, add3(cc, mul3(sub3(k.pts[0]!, cc), 0.85)), 'is-ploskost', k.cvet);
    }
  // Точки шагов сечения: следы — серым
  if (spec.unfold === 0 && spec.shagi) for (const t of spec.shagi.tochki) add(t.imya, t.p, t.sled ? 'is-tochka is-sled' : 'is-tochka');
  // Измерения — число у метки
  if (spec.unfold === 0) for (const iz of spec.izmereniya) add(iz.ch.znachenie, iz.ch.metka, iz.id === spec.vydelenoIzm ? 'is-izm is-vybrano' : 'is-izm');
  if (osi) {
    ['x', 'y', 'z'].forEach((b, a) => add(b, os(a, osi.plus), `is-os is-os-${b}`));
    // Числа — только на положительных полуосях: иначе чертёж в цифрах
    for (const v of deleniya(osi).filter((x) => x > 0))
      for (let a = 0; a < 3; a++) add(String(Math.round(v * 1000) / 1000).replace('.', ',').replace('-', '−'), os(a, v), 'is-del');
  }
}
