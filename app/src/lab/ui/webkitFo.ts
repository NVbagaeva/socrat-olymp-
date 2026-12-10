/**
 * HTML-объекты доски в Safari (WebKit: iPad, iPhone, Safari на Mac).
 *
 * Объекты с HTML (формулы KaTeX, задачи из банка, 3D-фигуры, панели
 * графиков) лежат в <foreignObject> внутри <g transform> доски: сдвиг
 * камеры, зум, положение и поворот объекта. WebKit рисует обычный текст
 * в foreignObject с этими transform, а слои (position: relative/absolute,
 * transform, will-change, ускоренный canvas) — без них, от начала холста:
 * у KaTeX слои почти в каждой формуле, поэтому формулы, стрелки
 * векторов, чертежи и кнопки пропадали из окон (уезжали за край).
 *
 * Поправка: корень содержимого foreignObject сам становится слоем
 * с CSS-transform, равным transform родителей (в координатах от точки
 * foreignObject). Тогда WebKit рисует всё содержимое этим слоем — на
 * месте, с зумом и поворотом. Попадание пальцем WebKit считает по
 * нарисованному, как надо. В других браузерах ошибки нет — поправка
 * не включается.
 */

/** Движок WebKit: Safari и любые браузеры на iOS/iPadOS. */
export function nuzhnaPopravkaFo(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean {
  /* Chrome, Edge и прочие на Blink пишут AppleWebKit тоже, но и своё имя;
     Chrome на iPad (CriOS) — WebKit, имени «Chrome/» в нём нет. */
  return /AppleWebKit/.test(ua) && !/(Chrome|Chromium|Edg|OPR|SamsungBrowser)\/|Android/.test(ua);
}

let proverka: boolean | null = null;

/**
 * Рисует ли этот WebKit слои внутри foreignObject мимо места. Новые Safari
 * ошибку исправили: там поправка сдвигает и масштабирует содержимое второй
 * раз — окно 3D-фигуры уезжает из своей рамки, заголовок двоится. Поэтому
 * не верим версии, а проверяем один раз: слой в сдвинутом foreignObject и
 * попадание в него (WebKit считает попадание по нарисованному). Попали на
 * своё место — поправка не нужна; нет — нужна, как в старых Safari.
 */
export function oshibkaFoEst(): boolean {
  if (proverka !== null) return proverka;
  if (typeof document === 'undefined' || !document.body || typeof document.elementFromPoint !== 'function') return true;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '120');
  svg.setAttribute('height', '120');
  svg.setAttribute('style', 'position:fixed;left:0;top:0;z-index:2147483647;opacity:0;pointer-events:auto;overflow:visible');
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('transform', 'translate(60 60)');
  const fo = document.createElementNS(NS, 'foreignObject');
  fo.setAttribute('width', '40');
  fo.setAttribute('height', '40');
  const sloy = document.createElement('div');
  sloy.setAttribute('style', 'position:relative;width:40px;height:40px;will-change:transform;transform:translateZ(0)');
  fo.appendChild(sloy);
  g.appendChild(fo);
  svg.appendChild(g);
  document.body.appendChild(svg);
  try {
    void sloy.offsetWidth;
    const naMeste = document.elementFromPoint(80, 80) === sloy;
    proverka = !naMeste;
  } catch {
    proverka = true;
  } finally {
    svg.remove();
  }
  return proverka;
}

/** Метка корня содержимого, которому выставлен transform поправки. */
export const METKA = 'data-fo-webkit';

const proshlye = new WeakMap<Element, string>();

/** Выставить transform корням содержимого всех foreignObject холста. */
export function podpravitFo(svg: SVGSVGElement): void {
  svg.querySelectorAll('foreignObject').forEach((fo) => {
    const kor = fo.firstElementChild;
    const roditel = fo.parentNode;
    if (!(kor instanceof HTMLElement) || !(roditel instanceof SVGGraphicsElement)) return;
    const m = roditel.getCTM();
    if (!m) return;
    const x = fo.x.baseVal.value;
    const y = fo.y.baseVal.value;
    /* Слой рисуется от (x, y) холста без transform родителей:
       translate(−x, −y) · CTM · translate(x, y). */
    const t = new DOMMatrix().translate(-x, -y).multiply(DOMMatrix.fromMatrix(m)).translate(x, y);
    const css = t.isIdentity ? '' : t.toString();
    if (proshlye.get(kor) === css && kor.style.transform === css) return;
    proshlye.set(kor, css);
    kor.style.transformOrigin = css ? '0 0' : '';
    kor.style.transform = css;
    if (css) kor.setAttribute(METKA, '');
    else kor.removeAttribute(METKA);
  });
}

/** Следить за холстом: transform камеры и объектов меняются и в React, и напрямую при перетаскивании. */
export function sleditZaFo(svg: SVGSVGElement): () => void {
  let kadr = 0;
  const pozzhe = () => {
    if (kadr) return;
    kadr = requestAnimationFrame(() => {
      kadr = 0;
      podpravitFo(svg);
    });
  };
  const mo = new MutationObserver(pozzhe);
  mo.observe(svg, { subtree: true, childList: true, attributes: true, attributeFilter: ['transform', 'x', 'y', 'width', 'height'] });
  podpravitFo(svg);
  return () => {
    mo.disconnect();
    cancelAnimationFrame(kadr);
  };
}

/** Снять поправку с копии (картинка доски рисуется без WebKit-слоёв). */
export function snyatPopravku(root: Element): void {
  root.querySelectorAll<HTMLElement>(`[${METKA}]`).forEach((el) => {
    el.style.transform = '';
    el.style.transformOrigin = '';
    el.removeAttribute(METKA);
  });
}

/**
 * Точка указателя в CSS-пикселях элемента внутри foreignObject (без зума
 * доски). getBoundingClientRect для этого не годится: с поправкой WebKit
 * считает в нём transform дважды.
 */
export function tochkaVElemente(el: HTMLElement, clientX: number, clientY: number): { x: number; y: number } {
  const fo = el.closest('foreignObject');
  const roditel = fo?.parentNode;
  const m = roditel instanceof SVGGraphicsElement ? roditel.getScreenCTM() : null;
  if (!fo || !m) {
    const r = el.getBoundingClientRect();
    const k = el.offsetWidth / (r.width || 1);
    return { x: (clientX - r.left) * k, y: (clientY - r.top) * k };
  }
  const p = new DOMPoint(clientX, clientY).matrixTransform(DOMMatrix.fromMatrix(m).inverse());
  /* Сдвиг элемента от угла foreignObject: разница прямоугольников
     элемента и корня содержимого, делённая на их общий масштаб (оба
     посчитаны с одним и тем же transform; поворот объекта не учтён). */
  const kor = fo.firstElementChild as HTMLElement | null;
  const rk = kor?.getBoundingClientRect();
  const re = el.getBoundingClientRect();
  const s = kor && rk && kor.offsetWidth > 0 ? rk.width / kor.offsetWidth : 1;
  const dx = rk ? (re.left - rk.left) / s : 0;
  const dy = rk ? (re.top - rk.top) / s : 0;
  return { x: p.x - fo.x.baseVal.value - dx, y: p.y - fo.y.baseVal.value - dy };
}
