/**
 * Смена тела в той же системе координат (панель «Фигура» у 3D-фигуры):
 * в «Пространство» ставится куб, пирамида…, у тела — другое тело или
 * никакого. Построения на осях, сетке, свободные точки и всё, что на них,
 * остаются. Что держалось за вершины, рёбра и грани прежнего тела и с
 * новым не строится, убирается вместе со всем, что стояло на нём, — а не
 * висит в доске невидимым до следующей смены тела.
 */
import type { Polyhedron } from './polyhedra.ts';
import { polozhenie, type Tochka } from './tochki.ts';
import { geometriya, type Liniya } from './pryamye.ts';
import { geometriyaPl, udalitVse, type Ploskost } from './ploskosti.ts';
import { zhivye, type Izmerenie } from './izmereniya.ts';

export interface Postroenie {
  tochki: readonly Tochka[];
  linii: readonly Liniya[];
  ploskosti: readonly Ploskost[];
  izmereniya: readonly Izmerenie[];
  poryadok: readonly string[];
  skryto: readonly string[];
  poShagam: { pl: string; i: number } | null;
}

export function postroenieDlyaTela(b: Postroenie, staroe: Polyhedron | null, novoe: Polyhedron | null): Postroenie {
  let mir = { tochki: [...b.tochki], linii: [...b.linii], ploskosti: [...b.ploskosti] };
  /* Убирается только то, что строилось с прежним телом и не строится с
     новым: точка пересечения параллельных прямых не строилась и раньше. */
  for (let i = 0; i < 1000; i += 1) {
    const ext = { linii: mir.linii, ploskosti: mir.ploskosti };
    const t = mir.tochki.find((x) => polozhenie(x, staroe, mir.tochki, undefined, ext) && !polozhenie(x, novoe, mir.tochki, undefined, ext));
    if (t) {
      mir = udalitVse(mir, { tochka: t.id });
      continue;
    }
    const l = mir.linii.find((x) => geometriya(x, { ...mir, poly: staroe }) && !geometriya(x, { ...mir, poly: novoe }));
    if (l) {
      mir = udalitVse(mir, { liniya: l.id });
      continue;
    }
    const q = mir.ploskosti.find((x) => geometriyaPl(x, { ...mir, poly: staroe }) && !geometriyaPl(x, { ...mir, poly: novoe }));
    if (q) {
      mir = udalitVse(mir, { ploskost: q.id });
      continue;
    }
    break;
  }
  const izmereniya = zhivye(b.izmereniya, mir);
  const ids = new Set([...mir.tochki, ...mir.linii, ...mir.ploskosti, ...izmereniya].map((x) => x.id));
  return {
    ...mir,
    izmereniya,
    poryadok: b.poryadok.filter((id) => ids.has(id)),
    skryto: b.skryto.filter((id) => ids.has(id)),
    poShagam: b.poShagam && ids.has(b.poShagam.pl) ? b.poShagam : null,
  };
}
