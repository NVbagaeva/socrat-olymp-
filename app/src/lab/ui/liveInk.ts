import type { P2 } from '../math/vec';
import type { Brush } from './strokes';

/**
 * Штрих, пока его ведут, — на отдельном <canvas> поверх холста: каждое
 * движение дорисовывает один отрезок, а не пересчитывает весь контур и
 * не перерисовывает SVG. Чернила кладутся непрозрачными, прозрачность —
 * у самого canvas, поэтому наложения отрезков не темнят линию. Когда
 * перо отпустили, штрих становится обычным объектом доски (StrokeArt),
 * а canvas очищается.
 */
export interface InkStyle {
  brush: Brush;
  color: string;
  width: number;
  opacity: number;
  zoom: number;
}

const ALPHA: Record<Brush, number> = { gel: 1, ballpoint: 1, fountain: 1, pencil: 0.72, pastel: 0.66, highlighter: 0.38 };

/** Ширина линии кисти на экране — те же формулы, что у контуров в strokes.ts. */
function widthAt(s: InkStyle, pressure: number, dx: number, dy: number): number {
  const w = s.width * s.zoom;
  switch (s.brush) {
    case 'highlighter':
      return w * 4;
    case 'pastel':
      return w * 3;
    case 'pencil':
      return Math.max(1, w * 0.8);
    case 'ballpoint':
      return w * 0.75 * (0.85 + 0.3 * pressure);
    case 'fountain': {
      const n = Math.SQRT1_2;
      return w * 1.4 * (0.25 + 1.6 * Math.abs(dx * -n - dy * n)) * (0.7 + 0.6 * pressure);
    }
    default:
      return w * (0.35 + pressure * 1.1);
  }
}

export class LiveInk {
  private ctx: CanvasRenderingContext2D | null;
  private style: InkStyle | null = null;
  private last: (P2 & { w: number }) | null = null;
  private mid: P2 | null = null;
  private dirty = false;

  constructor(private el: HTMLCanvasElement) {
    // desynchronized: где браузер умеет, штрих рисуется в обход общей очереди кадров — линия ближе к перу
    this.ctx = el.getContext('2d', { desynchronized: true });
  }

  begin(style: InkStyle) {
    const { el, ctx } = this;
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(el.clientWidth * dpr);
    const h = Math.round(el.clientHeight * dpr);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    } else if (this.dirty) ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = style.color;
    ctx.fillStyle = style.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    el.style.opacity = String(ALPHA[style.brush] * style.opacity);
    el.style.mixBlendMode = style.brush === 'highlighter' ? 'multiply' : '';
    this.style = style;
    this.last = null;
    this.mid = null;
    this.dirty = false;
  }

  /** Следующая точка штриха (координаты экрана холста). */
  add(p: P2, pressure: number) {
    const { ctx, style, last } = this;
    if (!ctx || !style) return;
    this.dirty = true;
    if (!last) {
      const w = widthAt(style, pressure, 1, 0);
      ctx.beginPath();
      ctx.arc(p.x, p.y, w / 2, 0, 2 * Math.PI);
      ctx.fill();
      this.last = { ...p, w };
      this.mid = p;
      return;
    }
    const dx = p.x - last.x;
    const dy = p.y - last.y;
    const l = Math.hypot(dx, dy) || 1;
    const w = widthAt(style, pressure, dx / l, dy / l);
    const m = { x: (last.x + p.x) / 2, y: (last.y + p.y) / 2 };
    ctx.lineWidth = (last.w + w) / 2;
    ctx.beginPath();
    ctx.moveTo(this.mid!.x, this.mid!.y);
    ctx.quadraticCurveTo(last.x, last.y, m.x, m.y);
    // Хвост до самого пера: следующая кривая ляжет поверх тем же цветом
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    this.mid = m;
    this.last = { ...p, w };
  }

  /** Прямая (перо идёт вдоль линейки): перерисовывается целиком. */
  line(a: P2, b: P2) {
    const { ctx, style, el } = this;
    if (!ctx || !style) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.restore();
    ctx.lineWidth = style.width * style.zoom;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    this.dirty = true;
  }

  clear() {
    const { ctx, el } = this;
    if (ctx && this.dirty) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.restore();
    }
    this.dirty = false;
    this.last = null;
    this.mid = null;
    this.style = null;
  }
}
