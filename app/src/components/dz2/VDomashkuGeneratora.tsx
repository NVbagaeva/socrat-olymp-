'use client';

/**
 * «В домашку» на экране генератора листов (components/generator/Generator.tsx):
 * собранный лист идёт в корзину ДЗ задачами с ответами (lib/dz2/generator.ts).
 * Видна только учителю при включённой выдаче и в разделах выдачи (у базы —
 * при DZ2_ON). При нескольких вариантах — «Вариант N» или «каждому свой».
 * До добавления видно, сколько задач в ДЗ не пойдёт и почему.
 */

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DZ2 } from '@/content/dz2';
import { GENERATOR_BAZY } from '@/content/baza/generator';
import {
  elementIzLista,
  klyuchElementa,
  razdelGeneratora,
  zadachiVarianta,
  type PrichinaVypada,
} from '@/lib/dz2/generator';
import { korzina, useKorzina } from '@/lib/dz2/korzina';
import { DZ2_HREF } from '@/lib/dz2/links';
import { vidRabotyText } from '@/lib/generator/obshchiy/state';
import type { GenConfig, GenEngine, GenSheet, GenState } from '@/lib/generator/obshchiy/types';
import { nomerDlyaPodpisi } from '@/lib/tarify/config';
import { useUchitelDz2 } from './VDomashku';
import './dz2.css';

const t = DZ2.generatorKnopka;
const PRICHINY: readonly PrichinaVypada[] = ['vybor', 'tip', 'ne_chislo', 'net'];

export function VDomashkuGeneratora(props: {
  config: GenConfig;
  engine: GenEngine;
  /** Набор с кодом (после «Сгенерировать»). */
  state: GenState & { seed: string };
  /** Ссылка на набор (hrefs.link): spec хранит её параметры. */
  link: string;
  /** Собранный лист — для счёта задач до добавления. */
  sheet: GenSheet | null;
}) {
  const r = razdelGeneratora(props.config.scope);
  const vidno = useUchitelDz2(r?.taskNo ?? 0, r?.baza ?? false);
  if (r === null || !vidno) return null;
  return <Knopka {...props} r={r} />;
}

function Knopka({
  config,
  engine,
  state,
  link,
  sheet,
  r,
}: {
  config: GenConfig;
  engine: GenEngine;
  state: GenState & { seed: string };
  link: string;
  sheet: GenSheet | null;
  r: { taskNo: number; baza: boolean };
}) {
  const k = useKorzina();
  const [vybor, setVybor] = useState(1);
  const [idet, setIdet] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const variantov = sheet?.variants.length ?? state.variants;
  /* 0 — каждому ученику свой вариант. */
  const variant = vybor === 0 && variantov > 1 ? 0 : Math.min(Math.max(1, vybor), variantov);
  const uzhe = k.elementy.some((e) => e.key === klyuchElementa(config.scope, state.seed, variant));

  const schet = useMemo(() => {
    const tasks = sheet?.variants[Math.max(0, variant - 1)] ?? [];
    return zadachiVarianta(tasks, { config, taskNo: r.taskNo, baza: r.baza, seed: state.seed });
  }, [sheet, variant, config, r.taskNo, r.baza, state.seed]);
  const vypali = PRICHINY.filter((p) => (schet.vypali[p] ?? 0) > 0).map((p) =>
    (t.vypali[p] as (n: number) => string)(schet.vypali[p] ?? 0),
  );
  const pusto = sheet !== null && schet.zadachi.length === 0;

  const nomer = r.baza ? GENERATOR_BAZY.nomer(r.taskNo) : nomerDlyaPodpisi(config.scope);
  const vid = vidRabotyText(config, state.extras);
  const nazvanie = (n: number) =>
    t.nazvanie(nomer, vid === '' ? null : vid.charAt(0).toLowerCase() + vid.slice(1), n).slice(0, 120);

  async function dobavit() {
    setIdet(true);
    setOshibka(null);
    try {
      /* Лист — заново по тому же набору: предпросмотр мог не успеть за правкой. */
      const svezhiy = await engine.build(state);
      const e = elementIzLista({ config, state, link, variants: svezhiy.variants, variant, nazvanie });
      if (e === null) setOshibka(t.pusto);
      else korzina.dobavit(e);
    } catch {
      setOshibka(DZ2.knopka.oshibka);
    } finally {
      setIdet(false);
    }
  }

  return (
    <div className="dz2-variant dz2-gen" data-dz2-generator="">
      <div>
        <p className="dz2-variant__zag">{t.zagolovok}</p>
        <p className="dz2-variant__tekst">{t.tekst}</p>
        {pusto ? (
          <p className="dz2-variant__tekst dz2-gen__vypali">{t.pusto}</p>
        ) : (
          vypali.map((x) => (
            <p key={x} className="dz2-variant__tekst dz2-gen__vypali">
              {x}
            </p>
          ))
        )}
      </div>
      <div className="dz2-variant__deystviya">
        {variantov > 1 ? (
          <select
            className="dz2-select"
            value={variant}
            onChange={(ev) => setVybor(Number(ev.target.value))}
            aria-label={t.vybor}
          >
            {Array.from({ length: variantov }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {t.variantN(i + 1)}
              </option>
            ))}
            <option value={0}>{t.kazhdomu}</option>
          </select>
        ) : null}
        <button
          type="button"
          className={`btn btn--sm ${uzhe ? 'btn--ghost' : 'btn--primary'}`}
          title={DZ2.knopka.podskazka}
          onClick={() => void dobavit()}
          disabled={idet || pusto}
          aria-pressed={uzhe}
        >
          {idet ? t.sobiraem : uzhe ? `✓ ${DZ2.knopka.dobavleno}` : `+ ${DZ2.knopka.dobavit}`}
        </button>
        {k.elementy.length > 0 ? (
          <Link className="dz2-knopka__korzina" href={DZ2_HREF.vydat} target="_top">
            {DZ2.knopka.otkryt} ({k.elementy.length})
          </Link>
        ) : null}
      </div>
      {oshibka === null ? null : (
        <p className="dz2-knopka__oshibka" role="alert">
          {oshibka}
        </p>
      )}
    </div>
  );
}
