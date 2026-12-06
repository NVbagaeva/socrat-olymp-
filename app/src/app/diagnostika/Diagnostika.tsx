'use client';

import { useEffect, useRef, useState } from 'react';
import { LC } from '@/lab/core/colors';

/**
 * Техническая диагностика устройства: что умеет браузер, поднимается ли
 * WebGL, грузятся ли модули чертежей и доски, как быстро отвечает перо.
 * Открывают на iPad или iPhone и присылают отчёт одной кнопкой — без
 * отладчика. Ничего никуда не отправляет.
 *
 * Ранние ошибки страницы ловит встроенный скрипт в page.tsx
 * (window.__diag), ещё до загрузки этого кода.
 */

type Row = [string, string];
type Section = { title: string; rows: Row[] };

declare global {
  interface Window {
    __diag?: { errors: string[]; lost: string[] };
  }
}

const yesNo = (v: unknown) => (v ? 'да' : 'нет');

function iosVersion(ua: string): string {
  const m = /OS (\d+)[_.](\d+)(?:[_.](\d+))? like Mac OS X/.exec(ua);
  if (m) return `${m[1]}.${m[2]}${m[3] ? '.' + m[3] : ''}`;
  // С «Версией для компьютера» и iPad, и iPhone называют себя Mac: версия Safari вместо версии
  // системы, а что за устройство — по экрану (у iPhone короткая сторона меньше 600 точек)
  const s = /Version\/(\d+(?:\.\d+)*)/.exec(ua);
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1 && s) {
    const phone = Math.min(screen.width, screen.height) < 600;
    return `${phone ? 'iPhone, iOS' : 'iPad, iPadOS'} (Safari ${s[1]}, включена «Версия для компьютера»)`;
  }
  return '—';
}

function regexSupport(src: string, flags = ''): string {
  try {
    new RegExp(src, flags);
    return 'да';
  } catch (e) {
    return `нет (${e instanceof Error ? e.message : String(e)})`;
  }
}

function device(): Section {
  const ua = navigator.userAgent;
  const vv = window.visualViewport;
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    title: 'Устройство',
    rows: [
      ['userAgent', ua],
      ['Версия iOS / iPadOS', iosVersion(ua)],
      ['devicePixelRatio', String(window.devicePixelRatio)],
      ['Окно (innerWidth × innerHeight)', `${innerWidth} × ${innerHeight}`],
      ['Видимая область (visualViewport)', vv ? `${Math.round(vv.width)} × ${Math.round(vv.height)}, масштаб ${vv.scale}` : 'нет'],
      ['Экран', `${screen.width} × ${screen.height}`],
      ['Касание (maxTouchPoints)', String(navigator.maxTouchPoints)],
      ['Указатель «грубый» (палец)', yesNo(matchMedia('(pointer: coarse)').matches)],
      ['Есть точный указатель (перо, мышь)', yesNo(matchMedia('(any-pointer: fine)').matches)],
      ['Ядер процессора', String(navigator.hardwareConcurrency ?? '—')],
      ['Память (deviceMemory)', nav.deviceMemory ? `${nav.deviceMemory} ГБ` : '—'],
      ['Язык', navigator.language],
    ],
  };
}

function features(): Section {
  const w = window as unknown as Record<string, unknown>;
  const pe = typeof PointerEvent !== 'undefined' ? PointerEvent.prototype : null;
  return {
    title: 'Возможности JavaScript и CSS',
    rows: [
      ['Регулярки: просмотр назад (?<=…) — нужен Safari 16.4+', regexSupport('(?<=a)b')],
      ['Регулярки: \\p{L} с флагом u', regexSupport('\\p{L}', 'u')],
      ['Регулярки: флаг d', regexSupport('a', 'd')],
      ['Регулярки: флаг v', regexSupport('[a]', 'v')],
      ['structuredClone', yesNo(typeof structuredClone === 'function')],
      ['Array.prototype.at', yesNo(typeof Array.prototype.at === 'function')],
      ['Object.hasOwn', yesNo(typeof (Object as unknown as { hasOwn?: unknown }).hasOwn === 'function')],
      ['Promise.withResolvers', yesNo(typeof (Promise as unknown as { withResolvers?: unknown }).withResolvers === 'function')],
      ['requestIdleCallback', yesNo(typeof w.requestIdleCallback === 'function')],
      ['PointerEvent', yesNo(typeof PointerEvent !== 'undefined')],
      ['getCoalescedEvents', yesNo(!!pe && 'getCoalescedEvents' in pe)],
      ['getPredictedEvents', yesNo(!!pe && 'getPredictedEvents' in pe)],
      ['OffscreenCanvas', yesNo(typeof w.OffscreenCanvas === 'function')],
      ['createImageBitmap', yesNo(typeof w.createImageBitmap === 'function')],
      ['CompressionStream', yesNo(typeof w.CompressionStream === 'function')],
      ['crypto.randomUUID', yesNo(typeof crypto?.randomUUID === 'function')],
      ['<dialog>.showModal', yesNo(typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype)],
      ['ResizeObserver', yesNo(typeof w.ResizeObserver === 'function')],
      ['IntersectionObserver', yesNo(typeof w.IntersectionObserver === 'function')],
      ['CSS backdrop-filter', yesNo(CSS.supports('backdrop-filter', 'blur(2px)') || CSS.supports('-webkit-backdrop-filter', 'blur(2px)'))],
      ['CSS container queries', yesNo(CSS.supports('container-type', 'inline-size'))],
      ['CSS color-mix()', yesNo(CSS.supports('color', 'color-mix(in srgb, red 50%, blue)'))],
      ['IndexedDB', yesNo(typeof indexedDB !== 'undefined')],
    ],
  };
}

function webgl(): Section {
  const rows: Row[] = [];
  for (const kind of ['webgl', 'webgl2'] as const) {
    const c = document.createElement('canvas');
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      gl = c.getContext(kind) as WebGLRenderingContext | null;
    } catch (e) {
      rows.push([kind.toUpperCase(), `ошибка: ${String(e)}`]);
      continue;
    }
    if (!gl) {
      rows.push([kind.toUpperCase(), 'нет']);
      continue;
    }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    rows.push([kind.toUpperCase(), 'да']);
    if (kind === 'webgl') {
      rows.push(['  видеокарта', dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER))]);
      rows.push(['  MAX_TEXTURE_SIZE', String(gl.getParameter(gl.MAX_TEXTURE_SIZE))]);
      rows.push(['  MAX_RENDERBUFFER_SIZE', String(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))]);
      rows.push(['  MAX_VIEWPORT_DIMS', String(Array.from(gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array))]);
      rows.push(['  сглаживание (antialias)', yesNo(gl.getContextAttributes()?.antialias)]);
      rows.push(['  float-текстуры (OES_texture_float)', yesNo(gl.getExtension('OES_texture_float'))]);
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  const live = [...document.querySelectorAll('canvas')].filter((c) => !c.closest('[data-diag-own]')).length;
  rows.push(['Холстов на странице (кроме тестовых)', String(live)]);
  return { title: 'WebGL', rows };
}

/** Сколько WebGL-контекстов браузер держит одновременно: создаём, пока не откажет (не больше 32), потом освобождаем. */
async function contextLimit(): Promise<Row[]> {
  const made: WebGLRenderingContext[] = [];
  let lost = 0;
  let first = '';
  for (let k = 0; k < 32; k++) {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    c.addEventListener('webglcontextlost', () => lost++);
    const gl = c.getContext('webgl');
    if (!gl) {
      first = `на ${k + 1}-м getContext вернул null`;
      break;
    }
    gl.clearColor(0, 0, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    made.push(gl);
  }
  await new Promise((r) => setTimeout(r, 300));
  const alive = made.filter((gl) => !gl.isContextLost()).length;
  for (const gl of made) gl.getExtension('WEBGL_lose_context')?.loseContext();
  return [
    ['Создано контекстов', String(made.length) + (first ? ` (${first})` : '')],
    ['Живыми осталось через 0,3 с', String(alive)],
    ['Событий webglcontextlost', String(lost)],
  ];
}

/** Маленький куб через three.js: поднялся ли рендер и есть ли пиксели. */
async function cube(host: HTMLElement): Promise<Row[]> {
  const t0 = performance.now();
  try {
    const THREE = await import('three');
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setSize(160, 160);
    host.replaceChildren(renderer.domElement);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    cam.position.set(2.2, 1.8, 2.6);
    cam.lookAt(0, 0, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshNormalMaterial());
    scene.add(box);
    let frames = 0;
    await new Promise<void>((done) => {
      const tick = () => {
        box.rotation.y += 0.03;
        renderer.render(scene, cam);
        if (++frames < 30) requestAnimationFrame(tick);
        else done();
      };
      requestAnimationFrame(tick);
    });
    const gl = renderer.getContext();
    const px = new Uint8Array(4);
    const w = gl.drawingBufferWidth;
    gl.readPixels(Math.floor(w / 2), Math.floor(gl.drawingBufferHeight / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return [
      ['Куб three.js', px[3]! > 0 ? 'нарисован' : 'холст пустой'],
      ['  пиксель в центре (RGBA)', Array.from(px).join(', ')],
      ['  WebGL версия у three.js', renderer.capabilities.isWebGL2 ? '2' : '1'],
      ['  время до 30 кадров', `${Math.round(performance.now() - t0)} мс`],
    ];
  } catch (e) {
    return [['Куб three.js', `ошибка: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`]];
  }
}

/** Грузятся ли модули сайта, на которых держатся чертежи и доска. */
async function modules(): Promise<Row[]> {
  const list: [string, () => Promise<unknown>][] = [
    ['lib/tex (формулы в тексте задач)', () => import('@/lib/tex')],
    ['чертёж стереометрии (components/stereo/Chertezh3d)', () => import('@/components/stereo/Chertezh3d')],
    ['модель тел (lib/solid/render)', () => import('@/lib/solid/render')],
    ['3D-движок стереометрии с доказательством (zadanie15/chertezh/dvizhok)', () => import('@/components/zadanie15/chertezh/dvizhok')],
    ['доска лаборатории (lab/ui/LabApp)', () => import('@/lab/ui/LabApp')],
  ];
  const rows: Row[] = [];
  for (const [name, load] of list) {
    const t0 = performance.now();
    try {
      await load();
      rows.push([name, `загружен, ${Math.round(performance.now() - t0)} мс`]);
    } catch (e) {
      rows.push([name, `ОШИБКА: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`]);
    }
  }
  return rows;
}

/** Экспорт картинки, как на доске: SVG (с формулой внутри и без) → canvas → PNG. */
async function exportTest(): Promise<Row[]> {
  const one = async (withHtml: boolean): Promise<string> => {
    const ns = 'http://www.w3.org/2000/svg';
    const inner = withHtml
      ? `<foreignObject x="10" y="10" width="120" height="40"><div xmlns="http://www.w3.org/1999/xhtml" style="font:16px sans-serif">x² + 1</div></foreignObject>`
      : `<circle cx="70" cy="30" r="20" fill="${LC.blue}"/>`;
    const xml = `<svg xmlns="${ns}" width="140" height="60" viewBox="0 0 140 60"><rect width="140" height="60" fill="${LC.white}"/>${inner}</svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    try {
      await img.decode();
    } catch (e) {
      return `картинка не декодировалась (${String(e)})`;
    }
    const c = document.createElement('canvas');
    c.width = 140;
    c.height = 60;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    try {
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
      return blob ? `PNG собран, ${blob.size} байт` : 'toBlob вернул пусто';
    } catch (e) {
      return `ОШИБКА: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`;
    }
  };
  const dl = document.createElement('a');
  return [
    ['SVG без HTML → PNG', await one(false)],
    ['SVG с формулой (foreignObject) → PNG', await one(true)],
    ['Скачивание по ссылке (a[download])', yesNo('download' in dl)],
    ['Буфер обмена: запись картинки (ClipboardItem)', yesNo(typeof (window as unknown as { ClipboardItem?: unknown }).ClipboardItem === 'function')],
    ['Поделиться файлом (navigator.canShare)', yesNo(typeof navigator.canShare === 'function')],
  ];
}

/** Частота кадров в покое: 2 секунды requestAnimationFrame. */
function idleFps(): Promise<Row[]> {
  return new Promise((res) => {
    let n = 0;
    let worst = 0;
    let last = performance.now();
    const t0 = last;
    const tick = (t: number) => {
      worst = Math.max(worst, t - last);
      last = t;
      n++;
      if (t - t0 < 2000) requestAnimationFrame(tick);
      else res([['Кадров в секунду в покое', (n / ((t - t0) / 1000)).toFixed(1)], ['Самый долгий кадр', `${Math.round(worst)} мс`]]);
    };
    requestAnimationFrame(tick);
  });
}

interface InkStats {
  events: number;
  points: number;
  maxBatch: number;
  lat: number[];
  frames: number;
  /** Кадры и время, пока палец или перо на экране: паузы между линиями в частоту не входят. */
  liveFrames: number;
  liveMs: number;
  t0: number;
  t1: number;
  types: Set<string>;
  pressure: boolean;
}

/** Тестовый холст: рисуем пальцем или пером, считаем задержку «событие → кадр» и частоту кадров. */
function InkTest({ onStats }: { onStats: (rows: Row[]) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const fit = () => {
      const r = c.getBoundingClientRect();
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
    };
    fit();
    const ctx = c.getContext('2d')!;
    const s: InkStats = { events: 0, points: 0, maxBatch: 0, lat: [], frames: 0, liveFrames: 0, liveMs: 0, t0: 0, t1: 0, types: new Set(), pressure: false };
    let pending: { x: number; y: number; t: number }[] = [];
    let last: { x: number; y: number } | null = null;
    let raf = 0;
    let down = false;
    /** Счётчик кадров, пока палец или перо на экране. */
    let live = 0;
    let downAt = 0;
    const count = () => {
      s.liveFrames++;
      live = requestAnimationFrame(count);
    };
    const draw = (now: number) => {
      raf = 0;
      s.frames++;
      ctx.lineWidth = 2.5 * dpr;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = LC.navy;
      ctx.beginPath();
      for (const p of pending) {
        if (last) {
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(p.x, p.y);
        }
        last = p;
        s.lat.push(now - p.t);
      }
      ctx.stroke();
      pending = [];
    };
    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr, t: e.timeStamp };
    };
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      c.setPointerCapture(e.pointerId);
      down = true;
      last = null;
      downAt = performance.now();
      cancelAnimationFrame(live);
      live = requestAnimationFrame(count);
      if (!s.t0) s.t0 = performance.now();
      s.types.add(e.pointerType);
      pending.push(at(e));
      raf ||= requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      e.preventDefault();
      const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
      const pts = list.length ? list : [e];
      s.events++;
      s.points += pts.length;
      s.maxBatch = Math.max(s.maxBatch, pts.length);
      if (e.pressure > 0 && e.pressure !== 0.5) s.pressure = true;
      for (const p of pts) pending.push(at(p));
      raf ||= requestAnimationFrame(draw);
    };
    const onUp = () => {
      if (down) s.liveMs += performance.now() - downAt;
      cancelAnimationFrame(live);
      down = false;
      s.t1 = performance.now();
      const lat = [...s.lat].sort((a, b) => a - b);
      const q = (k: number) => (lat.length ? Math.round(lat[Math.min(lat.length - 1, Math.floor(lat.length * k))]!) : 0);
      const dur = Math.max(1, s.t1 - s.t0);
      onStats([
        ['Чем рисовали', [...s.types].join(', ') || '—'],
        ['Событий pointermove', String(s.events)],
        ['Точек (с getCoalescedEvents)', `${s.points}, в одной пачке до ${s.maxBatch}`],
        ['Сила нажатия (pressure)', s.pressure ? 'приходит' : 'не меняется'],
        ['Задержка «точка → кадр»: медиана / 95% / макс', `${q(0.5)} / ${q(0.95)} / ${q(1)} мс`],
        ['Кадров в секунду при рисовании (пока палец или перо на экране)', s.liveMs > 0 ? ((s.liveFrames / s.liveMs) * 1000).toFixed(1) : '—'],
        ['Время рисования', `${(s.liveMs / 1000).toFixed(1)} с из ${(dur / 1000).toFixed(1)} с`],
        ['Размер тестового холста', `${c.width} × ${c.height} (DPR ${dpr})`],
      ]);
    };
    // Нативно и не пассивно: иначе Safari ждёт, не прокрутка ли это
    c.addEventListener('pointerdown', onDown, { passive: false });
    c.addEventListener('pointermove', onMove, { passive: false });
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);
    c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      cancelAnimationFrame(live);
    };
  }, [onStats]);
  return <canvas ref={ref} className="diag-ink" aria-label="Тестовый холст: проведите по нему пальцем или пером" />;
}

export function Diagnostika() {
  const [sections, setSections] = useState<Section[]>([]);
  // Два замера рисования: без стекла и со стеклянной панелью поверх (как на доске)
  const [ink, setInk] = useState<Row[] | null>(null);
  const [inkGlass, setInkGlass] = useState<Row[] | null>(null);
  const [glass, setGlass] = useState(false);
  const [limit, setLimit] = useState<Row[] | null>(null);
  const [copied, setCopied] = useState('');
  const cubeHost = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const base = [device(), features(), webgl()];
      if (alive) setSections(base);
      const cubeRows = cubeHost.current ? await cube(cubeHost.current) : [];
      const mods = await modules();
      const exp = await exportTest();
      const fps = await idleFps();
      if (!alive) return;
      setSections([...base, { title: 'Тестовый рендер', rows: cubeRows }, { title: 'Модули сайта', rows: mods }, { title: 'Экспорт картинки', rows: exp }, { title: 'Кадры', rows: fps }]);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const errors = typeof window !== 'undefined' ? window.__diag : undefined;
  const all: Section[] = [
    ...sections,
    ...(limit ? [{ title: 'Лимит WebGL-контекстов', rows: limit }] : []),
    ...(ink ? [{ title: 'Рисование на тестовом холсте', rows: ink }] : []),
    ...(inkGlass ? [{ title: 'Рисование со стеклянной панелью поверх (как на доске)', rows: inkGlass }] : []),
    {
      title: 'Ошибки страницы',
      rows: [
        ['window.onerror и unhandledrejection', errors?.errors.length ? errors.errors.join('\n') : 'нет'],
        ['webglcontextlost', errors?.lost.length ? errors.lost.join('\n') : 'не было'],
      ],
    },
  ];
  const text = () =>
    [`Отчёт диагностики budetege.ru, ${new Date().toISOString()}`, ...all.map((s) => [`\n## ${s.title}`, ...s.rows.map(([k, v]) => `${k}: ${v}`)].join('\n'))].join('\n');

  const copy = async () => {
    const t = text();
    try {
      await navigator.clipboard.writeText(t);
      setCopied('Отчёт скопирован — вставьте его в сообщение');
      return;
    } catch {
      /* старый Safari — через выделение */
    }
    const ta = document.createElement('textarea');
    ta.value = t;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    ta.setSelectionRange(0, t.length);
    const ok = document.execCommand('copy');
    ta.remove();
    setCopied(ok ? 'Отчёт скопирован — вставьте его в сообщение' : 'Не получилось скопировать: выделите текст отчёта ниже вручную');
  };

  return (
    <div className="diag" data-diag-own="">
      <p className="diag__lead">
        Откройте эту страницу на iPad или iPhone, проведите пальцем и пером по холсту ниже, нажмите «Проверить лимит WebGL» и затем «Скопировать отчёт». Страница ничего никуда не отправляет.
      </p>
      <div className="diag__actions">
        <button type="button" className="btn btn--primary" onClick={() => void copy()}>
          Скопировать отчёт
        </button>
        <button type="button" className="btn btn--secondary" title="Создаёт до 32 контекстов; старые, в том числе тестовый куб, браузер при этом гасит" onClick={() => void contextLimit().then(setLimit)}>
          Проверить лимит WebGL
        </button>
        {copied && (
          <span className="diag__done" role="status">
            {copied}
          </span>
        )}
      </div>
      <div className="diag__tests">
        <figure>
          <div className="diag-ink-wrap">
            <InkTest onStats={glass ? setInkGlass : setInk} />
            {glass && <div className="diag-glass" aria-hidden="true" />}
          </div>
          <figcaption>
            Проведите пальцем, затем пером — быстро и долго.{' '}
            <label className="diag-check">
              <input type="checkbox" checked={glass} onChange={(e) => setGlass(e.target.checked)} /> стеклянная панель поверх холста — порисуйте и так
            </label>
          </figcaption>
        </figure>
        <figure>
          <div ref={cubeHost} className="diag-cube" />
          <figcaption>Тестовый куб WebGL</figcaption>
        </figure>
      </div>
      {all.map((s) => (
        <section key={s.title} className="diag__section">
          <h2 className="t-h3">{s.title}</h2>
          <dl>
            {s.rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <details className="diag__raw">
        <summary>Текст отчёта</summary>
        <pre>{text()}</pre>
      </details>
    </div>
  );
}
