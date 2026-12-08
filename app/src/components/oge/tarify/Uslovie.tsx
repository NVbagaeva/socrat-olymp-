import { Tekst, TablicaUsloviya, TekstVoprosa } from '@/components/oge/Razbor';
import type { Blok, Syuzhet, Vopros } from '@/lib/oge/tarify/tipy';
import { uslovie } from '@/lib/oge/tarify/uslovie';
import { GrafikRashoda } from './GrafikRashoda';
import './tarify.css';

/** Общее условие: абзац, график, тариф с пакетами и ценами сверх пакета. */
export function UslovieTarifov({ s }: { s: Syuzhet }) {
  const u = uslovie(s);
  return (
    <div className="oge-uslovie stk-glass">
      <p className="oge-uslovie__tekst">
        <Tekst s={u.doRisunka} />
      </p>
      <figure className="oge-risunok">
        <GrafikRashoda s={s} />
      </figure>
      <p className="oge-uslovie__tekst">
        <Tekst s={u.tarif} />
      </p>
      <ul className="tarify-pakety">
        {u.pakety.map((p) => (
          <li key={p}>
            <Tekst s={p} />
          </li>
        ))}
      </ul>
      <p className="oge-uslovie__tekst">
        <Tekst s={u.doTablicy} />
      </p>
      <TablicaUsloviya stroki={u.tsenySverkh} />
      <p className="oge-uslovie__tekst">
        <Tekst s={u.posle} />
      </p>
    </div>
  );
}

/**
 * Таблица с подзаголовками на всю ширину (условия нового тарифа). Общая
 * TablicaUsloviya объединять ячейки не умеет — здесь те же классы.
 */
function TablicaSRazdelami({ stroki }: { stroki: readonly (readonly string[])[] }) {
  const shir = Math.max(...stroki.map((r) => r.length));
  return (
    <div className="oge-tablica-obertka">
      <table className="oge-tablica tarify-tablica-razdely">
        <tbody>
          {stroki.map((r, j) =>
            r.length === 1 ? (
              <tr key={j} className="tarify-tablica-razdely__razdel">
                <th scope="colgroup" colSpan={shir}>
                  <Tekst s={r[0]!} />
                </th>
              </tr>
            ) : (
              <tr key={j}>
                {r.map((c, i) =>
                  i === 0 ? (
                    <th key={i} scope="row">
                      <Tekst s={c} />
                    </th>
                  ) : (
                    <td key={i}>
                      <Tekst s={c} />
                    </td>
                  ),
                )}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Пустая таблица «А Б В Г» для ответа — как в бланке задания. */
function TablicaBukv({ bukvy }: { bukvy: readonly string[] }) {
  return (
    <div className="oge-tablica-obertka">
      <table className="oge-tablica oge-tablica--zapolnit">
        <thead>
          <tr>
            {bukvy.map((b) => (
              <th key={b} scope="col">
                {b}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {bukvy.map((b) => (
              <td key={b} />
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function BlokVoprosa({ b }: { b: Blok }) {
  switch (b.tip) {
    case 'tekst':
      return <TekstVoprosa s={b.s} />;
    case 'bukvy':
      return <TablicaBukv bukvy={b.bukvy} />;
    case 'tablica':
      return b.stroki.some((r) => r.length === 1) ? (
        <TablicaSRazdelami stroki={b.stroki} />
      ) : (
        <TablicaUsloviya
          {...(b.kolonki === undefined ? {} : { kolonki: b.kolonki })}
          stroki={b.stroki}
          zapolnit={b.zapolnit ?? false}
        />
      );
  }
}

/** Вопрос «Тарифов»: абзацы и таблицы по порядку. */
export function VoprosTarifov({ v }: { v: Vopros }) {
  return (
    <>
      {v.bloki.map((b, i) => (
        <BlokVoprosa key={i} b={b} />
      ))}
    </>
  );
}
