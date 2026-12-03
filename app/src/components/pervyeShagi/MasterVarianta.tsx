'use client';

/**
 * Мастер «Соберите первый вариант» — учитель сразу после регистрации
 * (docs/pervye-minuty.md). Три шага с выбранными ответами: можно просто
 * трижды нажать «Дальше». Выбор уходит в настройки «Собрать вариант»
 * (lib/variant/handoff.ts), и экран варианта сам собирает лист
 * (?sobrat=1). Не вошёл — на вход.
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { PochtaPlashka } from '@/components/auth/PochtaPlashka';
import { MASTER as T } from '@/content/pervyyShag';
import { VARIANT_HREF } from '@/content/variant';
import { AUTH_HREF } from '@/lib/auth/config';
import { currentUser, useSessionUser } from '@/lib/auth/session';
import { saveConfig, saveMeta } from '@/lib/variant/handoff';
import { defaultConfig, defaultMeta } from '@/lib/variant/session';
import { VARIANT_NUMBERS, podpis1 } from '@/lib/variant/struktura';
import type { EgeNo, VariantMeta } from '@/lib/variant/types';
import './pervye-shagi.css';

type Zadaniya = 'vse' | 'nachalo' | 'konec';
type Rabota = (typeof T.rabota.vidy)[number]['id'];

const VSEGO = 3;

/** Задания по выбору: вся первая часть или её половина. */
export function zadaniyaMastera(z: Zadaniya): EgeNo[] {
  const vse = [...VARIANT_NUMBERS];
  const pol = Math.ceil(vse.length / 2);
  if (z === 'nachalo') return vse.slice(0, pol);
  if (z === 'konec') return vse.slice(pol);
  return vse;
}

function otDo(nomera: readonly EgeNo[]): [string, string] {
  return [podpis1(nomera[0] ?? 1), podpis1(nomera[nomera.length - 1] ?? 1)];
}

function Vybor<I extends string | number>({
  name,
  value,
  options,
  onPick,
}: {
  name: string;
  value: I;
  options: readonly { id: I; label: string; note: string }[];
  onPick: (id: I) => void;
}) {
  return (
    <div className="ms__vybor" role="radiogroup">
      {options.map((o) => (
        <label key={String(o.id)} className="ms__variant" data-vybran={o.id === value || undefined}>
          <input type="radio" name={name} checked={o.id === value} onChange={() => onPick(o.id)} />
          <span className="ms__variant-tekst">
            <span className="ms__variant-label">{o.label}</span>
            <span className="ms__variant-note">{o.note}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export function MasterVarianta() {
  const user = useSessionUser();
  const router = useRouter();
  const id = useId();
  const [shag, setShag] = useState(1);
  const [zadaniya, setZadaniya] = useState<Zadaniya>('vse');
  const [skolko, setSkolko] = useState<number>(1);
  const [rabota, setRabota] = useState<Rabota>('ege');
  const [klass, setKlass] = useState('');

  useEffect(() => {
    /* При гидратации хук ещё отдаёт null — смотрим само хранилище, иначе
       прямой заход или обновление страницы уводили бы на вход. */
    if (user === null && currentUser() === null) router.replace(AUTH_HREF.voyti);
  }, [user, router]);
  if (user === null) return null;

  function sobrat() {
    const tasks = zadaniyaMastera(zadaniya);
    saveConfig({ ...defaultConfig(), tasks, count: skolko });
    const meta: VariantMeta = { ...defaultMeta(), kind: rabota, group: klass.trim() };
    saveMeta(meta);
    /* Без прокрутки наверх: экран варианта сам прокрутит к листу. */
    router.push(`${VARIANT_HREF}?sobrat=1`, { scroll: false });
  }

  const [s1, po1] = otDo(zadaniyaMastera('vse'));
  const [s2, po2] = otDo(zadaniyaMastera('nachalo'));
  const [s3, po3] = otDo(zadaniyaMastera('konec'));

  return (
    <div className="ps ms" data-section="pervyy-variant">
      <h1 className="ps__zagolovok">{T.zagolovok}</h1>
      <p className="ps__lid">{T.lid}</p>

      <form
        className="ms__karta"
        onSubmit={(e) => {
          e.preventDefault();
          if (shag < VSEGO) setShag(shag + 1);
          else sobrat();
        }}
      >
        <p className="ms__shag" aria-live="polite" data-testid="master-shag">
          {T.shag(shag, VSEGO)}
        </p>
        <div className="ms__polosa" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className="ms__chast" data-gotovo={n <= shag || undefined} />
          ))}
        </div>

        {shag === 1 ? (
          <fieldset className="ms__vopros">
            <legend>{T.zadaniya.vopros}</legend>
            <Vybor
              name={`${id}-z`}
              value={zadaniya}
              onPick={setZadaniya}
              options={[
                { id: 'vse', label: T.zadaniya.vse(s1, po1), note: T.zadaniya.vseNote },
                {
                  id: 'nachalo',
                  label: T.zadaniya.nachalo(s2, po2),
                  note: T.zadaniya.polovinaNote,
                },
                { id: 'konec', label: T.zadaniya.konec(s3, po3), note: T.zadaniya.polovinaNote },
              ]}
            />
          </fieldset>
        ) : null}

        {shag === 2 ? (
          <fieldset className="ms__vopros">
            <legend>{T.skolko.vopros}</legend>
            <Vybor
              name={`${id}-n`}
              value={skolko}
              onPick={setSkolko}
              options={T.skolko.varianty.map((v) => ({ id: v.n, label: v.label, note: v.note }))}
            />
          </fieldset>
        ) : null}

        {shag === 3 ? (
          <fieldset className="ms__vopros">
            <legend>{T.rabota.vopros}</legend>
            <Vybor name={`${id}-r`} value={rabota} onPick={setRabota} options={T.rabota.vidy} />
            <label className="ms__klass">
              <span>{T.rabota.klass}</span>
              <input
                className="input"
                value={klass}
                maxLength={40}
                placeholder={T.rabota.klassPrimer}
                onChange={(e) => setKlass(e.target.value)}
              />
            </label>
          </fieldset>
        ) : null}

        <div className="ms__knopki">
          {shag > 1 ? (
            <button type="button" className="btn btn--secondary" onClick={() => setShag(shag - 1)}>
              {T.nazad}
            </button>
          ) : null}
          <button type="submit" className="btn btn--primary btn--lg" data-testid="master-dalshe">
            {shag < VSEGO ? T.dalshe : T.sobrat}
          </button>
        </div>
      </form>

      <p className="ps__dalshe">
        <Link href={AUTH_HREF.kabinet}>{T.propustit}</Link>
      </p>

      {/* Плашка о почте — под мастером: первый экран занят тремя вопросами. */}
      <PochtaPlashka />
    </div>
  );
}
