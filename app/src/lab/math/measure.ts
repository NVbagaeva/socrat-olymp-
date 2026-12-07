import type { V3 } from './vec.ts';
import { angleLinePlane, angleLines, anglePlanes, distLines, distPointPlane, distPoints } from './dist3d.ts';

/**
 * Мини-язык измерений по подписям вершин: «AC₁» — расстояние, «A, BCD» —
 * от точки до плоскости, «AC₁, ABC» — угол прямой с плоскостью,
 * «AB, CD₁» — угол и расстояние между прямыми, «ABC, ABD» — угол между плоскостями.
 * Цифры можно писать обычными: «C1» = «C₁».
 */
export interface MeasureResult {
  text: string;
  /** Отрезки для подсветки (пары точек). */
  segments: [V3, V3][];
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';

export function splitLabels(s: string): string[] {
  const t = s.replace(/[0-9]/g, (d) => SUB[Number(d)]!).replace(/\s+/g, '');
  return t.match(/[A-ZА-Я][₀-₉]*/gu) ?? [];
}

export function measure(input: string, labels: readonly string[], vertices: readonly V3[]): MeasureResult | { error: string } {
  const groups = input
    .split(/[,;]/)
    .map((g) => g.trim())
    .filter(Boolean)
    .map((g) => splitLabels(g.toUpperCase().replace(/S/g, 'S')));
  if (!groups.length) return { error: 'Введите подписи, например «AC1» или «A, BCD»' };
  const pts: V3[][] = [];
  for (const g of groups) {
    const row: V3[] = [];
    for (const l of g) {
      const i = labels.indexOf(l);
      if (i < 0) return { error: `Нет вершины или точки ${l}` };
      row.push(vertices[i]!);
    }
    pts.push(row);
  }
  const f = (x: number) => (Math.round(x * 1000) / 1000).toString().replace('.', ',');
  const shape = pts.map((g) => g.length).join(',');
  const [g0, g1] = pts as [V3[], V3[] | undefined];
  switch (shape) {
    case '2':
      return { text: `${groups[0]!.join('')} = ${f(distPoints(g0[0]!, g0[1]!))}`, segments: [[g0[0]!, g0[1]!]] };
    case '1,3':
      return { text: `ρ(${groups[0]![0]}, ${groups[1]!.join('')}) = ${f(distPointPlane(g0[0]!, g1![0]!, g1![1]!, g1![2]!))}`, segments: [] };
    case '2,3':
      return { text: `∠(${groups[0]!.join('')}, ${groups[1]!.join('')}) = ${f(angleLinePlane(g0[0]!, g0[1]!, g1![0]!, g1![1]!, g1![2]!))}°`, segments: [[g0[0]!, g0[1]!]] };
    case '2,2':
      return {
        text: `∠(${groups[0]!.join('')}, ${groups[1]!.join('')}) = ${f(angleLines(g0[0]!, g0[1]!, g1![0]!, g1![1]!))}°, ρ = ${f(distLines(g0[0]!, g0[1]!, g1![0]!, g1![1]!))}`,
        segments: [
          [g0[0]!, g0[1]!],
          [g1![0]!, g1![1]!],
        ],
      };
    case '3,3':
      return { text: `∠(${groups[0]!.join('')}, ${groups[1]!.join('')}) = ${f(anglePlanes(g0[0]!, g0[1]!, g0[2]!, g1![0]!, g1![1]!, g1![2]!))}°`, segments: [] };
    default:
      return { error: 'Не понял: «AC1» — отрезок, «A, BCD» — точка и плоскость, «AC1, ABC» — прямая и плоскость' };
  }
}
