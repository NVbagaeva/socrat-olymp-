'use client';

import { useId, useState } from 'react';
import { Button, Checkbox, FieldLabel } from '@/components/ui';
import { DZ2 } from '@/content/dz2';
import { USTNYY } from '@/content/ustnyySchet';
import { korzina } from '@/lib/dz2/korzina';
import {
  elementUstnyy,
  specUstnyy,
  specUstnyyDlyaBazy,
  USTNYY_MINUT,
  USTNYY_N,
  type ElementKorziny,
  type SpecUstnyy,
} from '@/lib/dz2/model';
import { GRUPPY, priyomyGruppy } from '@/lib/ustnyySchet/registry';
import { randomSeed } from '@/lib/randomSeed';

const t = DZ2.ustnyy;

/** Элемент «Устный счёт» — в корзину; приёмы учитель отмечает в мастере. */
export function dobavitUstnyy(): void {
  korzina.dobavit(elementUstnyy(`ustnyy:${randomSeed()}`, t.nazvanie));
}

/** Мастер выдачи: «+ Устный счёт» — ещё один элемент. */
export function DobavitUstnyy() {
  return (
    <div className="dz2-dobavit dz2-dobavit--ustnyy">
      <Button variant="secondary" onClick={dobavitUstnyy}>
        {t.dobavit}
      </Button>
      <span className="t-caption">{t.dobavitLead}</span>
    </div>
  );
}

/** Краткая подпись элемента в корзине: сколько приёмов и цель. */
export function kratkoUstnyy(e: ElementKorziny): string {
  const s = specUstnyy(e.spec);
  return t.kratko(s.priyomy.length, s.cel, s.n, s.minut);
}

/** Настройки элемента «Устный счёт»: приёмы по группам, уровень, цель. */
export function NastroykaUstnogo({ e }: { e: ElementKorziny }) {
  const id = useId();
  const s = specUstnyy(e.spec);
  /* Список раскрыт, пока приёмы не выбраны; дальше — как оставил учитель. */
  const [otkryt, setOtkryt] = useState(() => s.priyomy.length === 0);
  const izmenit = (patch: Partial<SpecUstnyy>) =>
    korzina.izmenit(e.key, { spec: specUstnyyDlyaBazy({ ...s, ...patch }) });
  const otmetit = (ids: string[], vkl: boolean) => {
    const set = new Set(s.priyomy);
    for (const p of ids) {
      if (vkl) set.add(p);
      else set.delete(p);
    }
    /* Порядок — как в витрине устного счёта. */
    izmenit({
      priyomy: GRUPPY.flatMap((g) => priyomyGruppy(g).map((p) => p.id)).filter((p) => set.has(p)),
    });
  };
  return (
    <div className="dz2-ustnyy">
      <details
        className="dz2-vybor"
        open={otkryt}
        onToggle={(ev) => setOtkryt(ev.currentTarget.open)}
      >
        <summary>
          {t.priyomy} · <span className="t-caption">{t.vybranoPriyomov(s.priyomy.length)}</span>
        </summary>
        {GRUPPY.map((g) => {
          const ids = priyomyGruppy(g).map((p) => p.id);
          if (ids.length === 0) return null;
          const vse = ids.every((p) => s.priyomy.includes(p));
          return (
            <fieldset key={g} className="dz2-vybor__gruppa">
              <legend>{USTNYY.gruppy[g].nazvanie}</legend>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => otmetit(ids, !vse)}
              >
                {vse ? t.snyatGruppy : t.vseGruppy}
              </button>
              {ids.map((p) => (
                <Checkbox
                  key={p}
                  checked={s.priyomy.includes(p)}
                  onChange={(ev) => otmetit([p], ev.target.checked)}
                >
                  {USTNYY.priyomy[p].nazvanie}
                </Checkbox>
              ))}
            </fieldset>
          );
        })}
      </details>
      <div className="dz2-polya">
        <div>
          <FieldLabel htmlFor={`${id}-u`}>{t.uroven}</FieldLabel>
          <select
            id={`${id}-u`}
            className="dz2-vvod"
            value={s.uroven}
            onChange={(ev) => izmenit({ uroven: Number(ev.target.value) as 1 | 2 | 3 })}
          >
            {([1, 2, 3] as const).map((u) => (
              <option key={u} value={u}>
                {t.urovni[u]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor={`${id}-c`}>{t.cel}</FieldLabel>
          <select
            id={`${id}-c`}
            className="dz2-vvod"
            value={s.cel}
            onChange={(ev) => izmenit({ cel: ev.target.value === 'vremya' ? 'vremya' : 'verno' })}
          >
            <option value="verno">{t.celi.verno}</option>
            <option value="vremya">{t.celi.vremya}</option>
          </select>
        </div>
        {s.cel === 'verno' ? (
          <div>
            <FieldLabel htmlFor={`${id}-n`}>{t.n}</FieldLabel>
            <input
              id={`${id}-n`}
              className="dz2-vvod dz2-vvod--chislo"
              type="number"
              inputMode="numeric"
              min={USTNYY_N.min}
              max={USTNYY_N.max}
              key={s.n}
              defaultValue={s.n}
              onBlur={(ev) => izmenit({ n: Number(ev.target.value) })}
            />
          </div>
        ) : (
          <div>
            <FieldLabel htmlFor={`${id}-m`}>{t.minut}</FieldLabel>
            <input
              id={`${id}-m`}
              className="dz2-vvod dz2-vvod--chislo"
              type="number"
              inputMode="numeric"
              min={USTNYY_MINUT.min}
              max={USTNYY_MINUT.max}
              key={s.minut}
              defaultValue={s.minut}
              onBlur={(ev) => izmenit({ minut: Number(ev.target.value) })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
