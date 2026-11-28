import { IRRACIONALNYE_7 } from '@/content/teoriya7-irr';
import { renderGraph, THEME } from '@/lib/graph/renderer.js';
import '@/lib/graph/families/sqrt.js';
import { typeset } from '@/lib/tex';
import { GrafikIrr7Klient } from './GrafikIrr7Klient';

const G = IRRACIONALNYE_7.grafik;

/* Фиолетовый — цвет вида 2 «корень равен выражению»: прямая y = x.
   Движок берёт цвета по ключу из THEME; ключ добавляется один раз. */
const COLORS = THEME.colors as unknown as Record<string, string | null>;
COLORS['violet'] ??= 'var(--violet-600, #7c4ddb)';

/**
 * Живой рисунок к виду 2 (теория №7): на одних осях y = √(x + 2),
 * прямая y = x и пунктиром y = −x. После возведения в квадрат
 * x + 2 = x² получаем 2 и −1: корень 2 — пересечение с y = x (наш),
 * корень −1 — пересечение с y = −x, он из «чужого» уравнения
 * √(x + 2) = −x и отмечен оранжевым крестиком. Кнопка прячет и
 * показывает «чужое» уравнение. Чисел на осях нет — только координаты
 * двух точек. Рисует движок графиков (renderGraph), как все чертежи.
 */
function scene(chuzhoe: boolean) {
  const krest = (x: number, y: number, r: number) => [
    { type: 'segment', from: [x - r, y - r], to: [x + r, y + r], color: 'accent', width: 4.5 },
    { type: 'segment', from: [x - r, y + r], to: [x + r, y - r], color: 'accent', width: 4.5 },
  ];
  const curves: unknown[] = [
    { type: 'sqrt', a: 1, c: -2, color: 'lineA' },
    { type: 'line', k: 1, b: 0, color: 'violet' },
  ];
  const shapes: unknown[] = [
    { type: 'dot', at: [2, 2], color: 'violet', radius: 7 },
    { type: 'label', at: [2.15, 2.55], text: '(2; 2)', color: 'violet', size: 16, anchor: 'start' },
  ];
  if (chuzhoe) {
    curves.push({ type: 'line', k: -1, b: 0, color: 'violet', style: 'dashed' });
    shapes.push(...krest(-1, 1, 0.24), {
      type: 'label',
      at: [-1.25, 1.5],
      text: '(−1; 1)',
      color: 'accent',
      size: 16,
      anchor: 'end',
    });
  }
  return {
    window: { xmin: -3.5, xmax: 4.5, ymin: -1.5, ymax: 4 },
    cell: 52,
    grid: { step: 1, show: true },
    axes: { labelX: 'x', labelY: 'y', origin: '' },
    axisLabels: 'none',
    curves,
    points: [],
    shapes,
    alt: chuzhoe
      ? 'График квадратного корня, прямая «игрек равно икс» и пунктиром прямая «игрек равно минус икс»: наш корень — точка с абсциссой 2, посторонний — точка с абсциссой минус 1'
      : 'График квадратного корня и прямая «игрек равно икс» пересекаются в точке с абсциссой 2',
  };
}

/**
 * Оба состояния рисунка и формулы набираются на сборке: в браузер
 * уходит только переключатель (GrafikIrr7Klient), без KaTeX и движка
 * графиков. Раньше этот клиентский компонент тянул katex.js в первую
 * загрузку вкладки «О задании» №7, хотя рисунок стоит только в теории.
 */
export function GrafikIrr7() {
  return (
    <GrafikIrr7Klient
      title={G.title}
      legenda={G.legenda.map((l) => ({ ton: l.ton, html: typeset(`$${l.tex}$`) }))}
      svgS={renderGraph(scene(true)) as string}
      svgBez={renderGraph(scene(false)) as string}
      skryt={G.skryt}
      pokazat={G.pokazat}
      podpisHtml={typeset(G.podpis)}
    />
  );
}
