'use client';

/**
 * «В домашку» у листа генератора (components/generator/Generator.tsx):
 * задачи выбранного варианта идут в корзину ДЗ набором задач с ответами
 * (lib/dz2/generator.ts). Видна учителю при включённой выдаче — в разделах
 * выдачи, у базы — при флаге. До добавления — сколько задач листа в ДЗ
 * не пойдёт и почему.
 */

import Link from 'next/link';
import { useState } from 'react';
import { clsx } from 'clsx';
import { DZ2 } from '@/content/dz2';
import { generatorDz, elementIzLista, schetVarianta, skolkoVypalo } from '@/lib/dz2/generator';
import { korzina, useKorzina } from '@/lib/dz2/korzina';
import { DZ2_HREF } from '@/lib/dz2/links';
import { vidRabotyText } from '@/lib/generator/obshchiy/state';
import type { GenConfig, GenEngine, GenSheet, GenState } from '@/lib/generator/obshchiy/types';
import { useUchitelDz2 } from './VDomashku';
import './dz2.css';

const t = DZ2.generator;

/** Вид работы листа строчными: «Самостоятельная работа» → «самостоятельная работа». */
function vidLista(config: GenConfig, engine: GenEngine, st: GenState): string {
  const v = (vidRabotyText(config, st.extras) || engine.subtitle(st)).trim();
  return v === '' ? '' : v.charAt(0).toLowerCase() + v.slice(1);
}

export function VDomashkuGenerator({
  config,
  engine,
  state,
  sheet,
  link,
}: {
  config: GenConfig;
  engine: GenEngine;
  /** Собранный набор; null — лист ещё не собирали («Сгенерировать»). */
  state: (GenState & { seed: string }) | null;
  sheet: GenSheet | null;
  /** Ссылка на набор (GenHrefs.link). */
  link: string | null;
}) {
  const g = generatorDz(config.scope);
  const vidno = useUchitelDz2(g?.taskNo ?? 0, g?.baza ?? false);
  const k = useKorzina();
  const [nomer, setNomer] = useState(1);
  const [idet, setIdet] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  if (g === null || !vidno) return null;

  const gotov = state !== null && sheet !== null && link !== null && sheet.variants.length > 0;
  const variantov = sheet?.variants.length ?? 1;
  /* 0 — каждому свой вариант; вариантов стало меньше — первый. */
  const n = nomer > variantov || (nomer === 0 && variantov < 2) ? 1 : nomer;
  const schet = gotov ? schetVarianta(sheet, n === 0 ? 1 : n, g.baza) : null;
  const klyuch = state === null ? null : `generator:${g.istochnik}:${state.seed}:${n}`;
  const uzhe = klyuch !== null && k.elementy.some((e) => e.key === klyuch);
  const nechego = schet !== null && schet.idut === 0;

  async function dobavit() {
    if (!gotov) return;
    setIdet(true);
    setOshibka(null);
    try {
      /* Лист — заново по тому же набору: те же задачи, что на экране. */
      const sh = await engine.build(state);
      const { element } = elementIzLista(g as NonNullable<typeof g>, sh, state, link, n, vidLista(config, engine, state));
      if (element === null) setOshibka(t.nechego);
      else korzina.dobavit(element);
    } catch {
      setOshibka(DZ2.knopka.oshibka);
    } finally {
      setIdet(false);
    }
  }

  const neIdut = schet === null || skolkoVypalo(schet.vypali) === 0 ? '' : t.neIdut(schet.vypali);

  return (
    <div className="dz2-variant dz2-generator" data-dz2-generator={g.istochnik}>
      <div>
        <p className="dz2-variant__zag">{t.zagolovok}</p>
        <p className="dz2-variant__tekst">{gotov ? t.tekst : t.snachala}</p>
      </div>
      <div className="dz2-variant__deystviya">
        {gotov && variantov > 1 ? (
          <select
            className="dz2-select"
            value={n}
            onChange={(e) => setNomer(Number(e.target.value))}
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
          className={clsx('btn btn--sm', uzhe ? 'btn--ghost' : 'btn--primary')}
          title={DZ2.knopka.podskazka}
          onClick={() => void dobavit()}
          disabled={!gotov || idet || nechego}
          aria-pressed={uzhe}
        >
          {idet ? DZ2.knopka.sobiraem : uzhe ? `✓ ${DZ2.knopka.dobavleno}` : `+ ${DZ2.knopka.dobavit}`}
        </button>
        {k.elementy.length > 0 ? (
          <Link className="dz2-knopka__korzina" href={DZ2_HREF.vydat} target="_top">
            {DZ2.knopka.otkryt} ({k.elementy.length})
          </Link>
        ) : null}
      </div>
      {nechego ? (
        <p className="dz2-generator__note" role="status">
          {t.nechego}
        </p>
      ) : neIdut !== '' ? (
        <p className="dz2-generator__note" role="status">
          {neIdut}
        </p>
      ) : null}
      {gotov && n === 0 ? <p className="dz2-generator__note">{t.kazhdomuPodskazka}</p> : null}
      {oshibka === null ? null : (
        <p className="dz2-knopka__oshibka" role="alert">
          {oshibka}
        </p>
      )}
    </div>
  );
}
