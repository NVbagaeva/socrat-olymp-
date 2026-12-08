import { Tekst } from '@/components/oge/Razbor';
import { abzacyUsloviya, PERED_TABLICEY, PRIMER } from '@/lib/oge/shiny/zadachi';
import type { Model } from '@/lib/oge/shiny/tipy';
import { RisunkiShin } from './KolesoShiny';
import { TablicaShin } from './TablicaShin';

/**
 * Условие сюжета «Шины» — шапка пяти вопросов: рисунки (рис. 1 —
 * маркировка из примера, рис. 2 — колесо в разрезе с пропорциями
 * заводской шины), текст ФИПИ и таблица разрешённых размеров.
 * `id` — для дуги надписи на рис. 1: на странице два условия.
 */
export function UslovieShin({ model, id }: { model: Model; id: string }) {
  return (
    <div className="oge-uslovie stk-glass">
      <div className="oge-risunok">
        <RisunkiShin primer={PRIMER} shina={model.zavod} id={id} />
      </div>
      {abzacyUsloviya(model).map((a, i) => (
        <p key={i} className="oge-uslovie__tekst">
          <Tekst s={a} />
        </p>
      ))}
      <div className="shiny-uslovie__tablica">
        <p className="oge-uslovie__tekst">{PERED_TABLICEY}</p>
        <TablicaShin model={model} />
      </div>
    </div>
  );
}
