import { Tekst, TablicaUsloviya, TekstVoprosa } from '@/components/oge/Razbor';
import type { Karta } from '@/lib/oge/plan-mestnosti/tipy';
import {
  tekstUsloviya,
  type Nomera,
  type Skorosti,
  type Vopros,
} from '@/lib/oge/plan-mestnosti/zadachi';
import { KartaMestnosti } from './KartaMestnosti';
import './plan-mestnosti.css';

/** Карта и текст условия — шапка пяти вопросов. */
export function UsloviePlana({
  karta,
  nomera,
  skorosti,
}: {
  karta: Karta;
  nomera: Nomera;
  skorosti: Skorosti;
}) {
  return (
    <div className="oge-uslovie stk-glass">
      <figure className="oge-risunok">
        <KartaMestnosti karta={karta} nomera={nomera} podpis={`План местности: ${karta.imya}`} />
      </figure>
      <p className="oge-uslovie__tekst">
        <Tekst s={tekstUsloviya(karta, nomera, skorosti)} />
      </p>
    </div>
  );
}

/** Вопрос: текст и таблица (пункты задания 1 или цены в магазинах). */
export function VoprosPlana({ v }: { v: Vopros }) {
  if (v.tablica !== undefined) {
    const t = v.tablica;
    return (
      <>
        <TekstVoprosa s={t.uslovie} />
        <TablicaUsloviya kolonki={t.kolonki} stroki={t.stroki} />
        <TekstVoprosa s={v.tekst} />
      </>
    );
  }
  return (
    <>
      <TekstVoprosa s={v.tekst} />
      {v.obekty !== undefined ? (
        <TablicaUsloviya
          zapolnit
          stroki={[
            ['Насел. пункты', ...v.obekty],
            ['Цифры', ...v.obekty.map(() => '')],
          ]}
        />
      ) : null}
    </>
  );
}
