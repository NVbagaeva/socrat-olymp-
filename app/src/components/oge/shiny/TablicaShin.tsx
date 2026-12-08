import { Tekst } from '@/components/oge/Razbor';
import { f } from '@/lib/oge/shiny/raschet';
import type { Model } from '@/lib/oge/shiny/tipy';
import './shiny.css';

/**
 * Таблица разрешённых размеров шин — как у ФИПИ: строки — ширина шины,
 * столбцы — диаметр диска, в клетке — «205/55; 205/60» или прочерк.
 * Шапка в две строки (общий заголовок «Диаметр диска»), поэтому своя, а
 * не TablicaUsloviya; классы и вид — общие (.oge-tablica).
 * `disk` — подсветить столбец (разбор задания 1).
 */
export function TablicaShin({ model, disk }: { model: Model; disk?: number }) {
  const vyd = (d: number) => (d === disk ? 'shiny-tablica__stolbec' : undefined);
  return (
    <div className="oge-tablica-obertka">
      <table className="oge-tablica shiny-tablica">
        <thead>
          <tr>
            <th scope="col" rowSpan={2}>
              Ширина шины (мм)
            </th>
            <th scope="colgroup" colSpan={model.diski.length}>
              Диаметр диска (дюймы)
            </th>
          </tr>
          <tr>
            {model.diski.map((d) => (
              <th key={d} scope="col" className={vyd(d)}>
                <Tekst s={String(d)} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.stroki.map((r) => (
            <tr key={r.b}>
              <th scope="row">
                <Tekst s={String(r.b)} />
              </th>
              {r.profili.map((ps, i) => (
                <td key={i} className={vyd(model.diski[i]!)}>
                  {ps.length === 0 ? '–' : <Tekst s={ps.map((p) => f(`${r.b}/${p}`)).join('; ')} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
