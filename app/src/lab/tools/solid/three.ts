import type * as THREE from 'three';
import type { LineSegments2 as LS2 } from 'three/examples/jsm/lines/LineSegments2.js';
import type { LineSegmentsGeometry as LSG } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import type { LineMaterial as LM } from 'three/examples/jsm/lines/LineMaterial.js';

export type Three = typeof THREE;
export type Lines = {
  LineSegments2: typeof LS2;
  LineSegmentsGeometry: typeof LSG;
  LineMaterial: typeof LM;
};

let threePromise: Promise<{ T: Three; L: Lines }> | null = null;

/**
 * three.js — отдельным куском, только для тел. Отдельный модуль, чтобы
 * панель инструментов могла начать загрузку заранее (ui/ToolPanel.tsx),
 * не таща за собой код самого тела: на телефоне по LTE кусок грузится
 * секунды, и куб иначе «долго вставляется».
 */
export function loadThree() {
  threePromise ??= Promise.all([
    import('three'),
    import('three/examples/jsm/lines/LineSegments2.js'),
    import('three/examples/jsm/lines/LineSegmentsGeometry.js'),
    import('three/examples/jsm/lines/LineMaterial.js'),
  ]).then(([T, a, b, c]) => ({ T, L: { LineSegments2: a.LineSegments2, LineSegmentsGeometry: b.LineSegmentsGeometry, LineMaterial: c.LineMaterial } }));
  // Не загрузилось (связь пропала) — в следующий раз пробуем снова
  threePromise.catch(() => {
    threePromise = null;
  });
  return threePromise;
}
