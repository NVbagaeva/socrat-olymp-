import { opisanie, type Obj, type Ref } from './tochki.ts';
import { cherezDve, opisanieLinii, type Opora } from './pryamye.ts';
import { opisaniePl, type Mir3 } from './ploskosti.ts';
import { imyaCeli, izmerit, type Cel, type Izmerenie, type Masshtab } from './izmereniya.ts';

/**
 * Протокол построения 3D-фигуры — как в GeoGebra: все построенные точки,
 * прямые, плоскости и измерения по порядку, каждое словами
 * («K — середина AB», «α = (KLM)»). Порядок — в каком строили
 * (poryadok на доске), но опоры всегда раньше того, что на них держится.
 */

export type VidZapisi = 'tochka' | 'liniya' | 'ploskost' | 'izmerenie';

export interface Zapis {
  id: string;
  vid: VidZapisi;
  text: string;
  /** На чём держится: id точек, прямых, плоскостей. */
  opory: string[];
}

const izRef = (r: Ref) => ('p' in r ? [r.p] : []);
const izObj = (x: Obj | Cel) => ('p' in x ? [x.p] : 'l' in x ? [x.l] : 'pl' in x ? [x.pl] : []);
const izOpory = (k: Opora) => ('l' in k ? [k.l] : []);

export function protokol(mir: Mir3, izmereniya: readonly Izmerenie[] = [], poryadok: readonly string[] = [], m?: Masshtab): Zapis[] {
  const ext = { linii: mir.linii, ploskosti: mir.ploskosti };
  const vse: Zapis[] = [
    ...mir.tochki.map((t): Zapis => {
      const g = t.gde;
      const opory = g.t === 'seredina' ? [...izRef(g.a), ...izRef(g.b)] : g.t === 'peresech' ? [...izObj(g.a), ...izObj(g.b)] : [];
      return { id: t.id, vid: 'tochka', text: opisanie(t, mir.poly, mir.tochki, ext), opory };
    }),
    ...mir.linii.map((l): Zapis => {
      const opory = cherezDve(l) ? [...izRef(l.a), ...izRef(l.b)] : l.vid === 'peresech' ? [...izObj(l.p1), ...izObj(l.p2)] : [...izRef(l.a), ...izOpory(l.k)];
      return { id: l.id, vid: 'liniya', text: opisanieLinii(l, mir), opory };
    }),
    ...mir.ploskosti.map((p): Zapis => {
      const opory =
        p.vid === 'tri'
          ? [...izRef(p.a), ...izRef(p.b), ...izRef(p.c)]
          : p.vid === 'dve'
            ? [...izOpory(p.k1), ...izOpory(p.k2)]
            : p.vid === 'parallel'
              ? [...izRef(p.a), ...izObj(p.k)]
              : [...izRef(p.a), ...izOpory(p.k)];
      return { id: p.id, vid: 'ploskost', text: opisaniePl(p, mir), opory };
    }),
    ...izmereniya.map((iz): Zapis => {
      const ch = izmerit(iz, mir, m);
      return { id: iz.id, vid: 'izmerenie', text: 'net' in ch ? `Измерение: ${imyaCeli(iz.a, mir)} и ${imyaCeli(iz.b, mir)}` : ch.text, opory: [...izObj(iz.a), ...izObj(iz.b)] };
    }),
  ];
  const est = new Set(vse.map((z) => z.id));
  // Сначала — в каком порядке строили; чего в порядке нет (старые доски) — следом, по видам
  const mesto = new Map<string, number>();
  for (const id of poryadok) if (est.has(id) && !mesto.has(id)) mesto.set(id, mesto.size);
  const nachalo = vse
    .map((z, i) => ({ z, k: mesto.get(z.id) ?? mesto.size + i }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.z);
  // Опоры — раньше: берём первую запись, все опоры которой уже в протоколе
  const out: Zapis[] = [];
  const gotovo = new Set<string>();
  const ostalos = [...nachalo];
  while (ostalos.length) {
    let i = ostalos.findIndex((z) => z.opory.every((o) => gotovo.has(o) || !est.has(o)));
    if (i < 0) i = 0; // Круг зависимостей — не бывает, но не зависаем
    const z = ostalos.splice(i, 1)[0]!;
    out.push(z);
    gotovo.add(z.id);
  }
  return out;
}

/**
 * Порядок построения после изменения доски: прежний без удалённого и
 * новое в конце — в том порядке, в каком оно пришло (точка раньше
 * прямой через неё). Ничего не изменилось — тот же массив.
 */
export function noviyPoryadok(bylo: readonly string[], ids: readonly string[]): string[] {
  const est = new Set(ids);
  const ostalos = bylo.filter((id) => est.has(id));
  const znaem = new Set(ostalos);
  const novye = ids.filter((id) => !znaem.has(id));
  if (!novye.length && ostalos.length === bylo.length) return bylo as string[];
  return [...ostalos, ...novye];
}
