'use client';

/**
 * «Работа над ошибками» после сдачи ДЗ (docs/kabinet-dz2.md).
 *
 * Два шага на каждую ошибку — в таком порядке:
 *   1. Разобраться: подсказки-вопросы раздела (dz2_voprosy) ведут к
 *      решению шаг за шагом. У разделов без своих подсказок кнопки нет —
 *      суррогатов (кусков решения вместо вопросов) не подставляем.
 *   2. Закрепить: похожие задачи того же типа с другими числами. Их
 *      собирает браузер адаптером раздела (как тренажёр ДЗ), ответ
 *      сверяется здесь же; ошибся — подсказка-вопросы этой задачи.
 *
 * Задачи базовой математики: похожие — тот же прототип банка базы с
 * другими числами (lib/variant/baza/sborka.ts), ответ — по типу ключа
 * (цифры, номера, любое из списка).
 *
 * Решённые похожие профиля пишутся в журнал (тренажёр, place_ref
 * «oshibki:…»): учитель видит работу над ошибками в статистике ученика.
 * Журнал ведётся по разделам профиля, задачи базы туда не идут. Что уже
 * закреплено, помнит браузер — после перезагрузки не надо решать снова.
 */

import { clsx } from 'clsx';
import { useMemo, useState } from 'react';
import { Badge, Button, FieldMessage } from '@/components/ui';
import { HintFlow } from '@/components/tasks/card/HintFlow';
import { AnswerInput, FormatHint } from '@/components/tasks/otvet/AnswerInput';
import { DZ2 } from '@/content/dz2';
import { dz2Voprosy } from '@/lib/dz2/api';
import { sanitizeHtml } from '@/lib/dz/sanitize';
import {
  oshibkiDz,
  POHOZHIH_NA_OSHIBKU,
  solPohozhey,
  zadachiDz,
  type Oshibka,
} from '@/lib/dz2/oshibki';
import type { DomashkaUchenika } from '@/lib/dz2/uchenik';
import { sChertezhom, svgFigury } from '@/lib/dz2/zadachi';
import { formatHint, fractionRightHint } from '@/lib/otvet';
import { proverit as proveritTip } from '@/lib/otvet/tipy';
import { verdictOf } from '@/lib/variant/online/proverka';
import { loadAdapters } from '@/lib/variant/load';
import type { EgeNo, HintStep, VariantTask } from '@/lib/variant/types';
import { rngOf } from '@/lib/vychisleniya/rng';
import { nomerEgeRazdela } from '@/lib/zhurnal/vid';
import { useZapisZadachi } from '@/lib/zhurnal/zapis';
import '@/components/tasks/card/problem-card.css';

const t = DZ2.uchenik.oshibki;

/* ── Что уже закреплено: в браузере, по ДЗ ──────────────────────── */

const klyuchHranilishcha = (dzId: string) => `budetege:dz2-oshibki:${dzId}`;

function prochest(dzId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(klyuchHranilishcha(dzId));
    const list: unknown = raw === null ? [] : JSON.parse(raw);
    return new Set(
      Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

function zapisat(dzId: string, s: ReadonlySet<string>): void {
  try {
    window.localStorage.setItem(klyuchHranilishcha(dzId), JSON.stringify([...s]));
  } catch {
    /* Хранилище недоступно — после перезагрузки решать заново. */
  }
}

/* ── Экран ──────────────────────────────────────────────────────── */

export function RabotaNadOshibkami({ dz }: { dz: DomashkaUchenika }) {
  const oshibki = useMemo(() => oshibkiDz(dz), [dz]);
  /* Экран открывается в браузере после загрузки ДЗ — хранилище доступно. */
  const [resheno, setResheno] = useState<Set<string>>(() => prochest(dz.id));

  if (oshibki.length === 0) return null;

  const otmetit = (klyuch: string) => {
    setResheno((s) => {
      const next = new Set(s);
      next.add(klyuch);
      zapisat(dz.id, next);
      return next;
    });
  };
  const vsego = oshibki.filter((o) => o.prototip !== null).length * POHOZHIH_NA_OSHIBKU;
  const sdelano = [...resheno].filter((k) => k.startsWith(`${dz.id}|`)).length;

  return (
    <section className="dz2-oshibki" aria-labelledby="dz2-oshibki-zag" data-block="oshibki">
      <header className="dz2-oshibki__shapka">
        <h2 id="dz2-oshibki-zag" className="dz2-oshibki__zag">
          {t.zagolovok}
        </h2>
        <p className="dz2-oshibki__lead">{t.lead(oshibki.length)}</p>
        {vsego > 0 ? (
          <p className="dz2-oshibki__itog" role="status">
            {sdelano >= vsego ? t.vseGotovo : t.gotovo(Math.min(sdelano, vsego), vsego)}
          </p>
        ) : null}
      </header>
      <ol className="dz2-oshibki__spisok">
        {oshibki.map((o, i) => (
          <OshibkaKartochka
            key={o.zadacha.id}
            dz={dz}
            o={o}
            nomer={i + 1}
            resheno={resheno}
            otmetit={otmetit}
          />
        ))}
      </ol>
    </section>
  );
}

function OshibkaKartochka({
  dz,
  o,
  nomer,
  resheno,
  otmetit,
}: {
  dz: DomashkaUchenika;
  o: Oshibka;
  nomer: number;
  resheno: ReadonlySet<string>;
  otmetit: (klyuch: string) => void;
}) {
  const [voprosy, setVoprosy] = useState<HintStep[] | null | 'gruzim' | 'net'>(null);
  const [pohozhie, setPohozhie] = useState<VariantTask[] | 'gruzim' | 'oshibka' | null>(null);
  const egeNomer =
    o.baza === true
      ? t.nomerBazy(o.razdel)
      : o.element.task_no === null
        ? nomer
        : nomerEgeRazdela(o.element.task_no);
  const poslednyaya = o.zadacha.answers?.at(-1)?.a;

  const razobrat = async () => {
    setVoprosy('gruzim');
    try {
      const r = await dz2Voprosy(o.zadacha.id);
      setVoprosy(r.voprosy !== null && r.voprosy.length > 0 ? r.voprosy : 'net');
    } catch {
      setVoprosy('net');
    }
  };

  const zakrepit = async () => {
    if (o.prototip === null) return;
    setPohozhie('gruzim');
    try {
      if (o.baza === true) {
        setPohozhie(await pohozhieBazy(dz, o));
        return;
      }
      const no = o.razdel as EgeNo;
      const { adapters } = await loadAdapters([no]);
      const adapter = adapters.get(no);
      if (adapter === undefined) throw new Error('adapter');
      const uzhe = zadachiDz(dz);
      const out: VariantTask[] = [];
      for (let k = 1; k <= POHOZHIH_NA_OSHIBKU; k += 1) {
        const z = adapter.getRandomTask(
          { subtypes: null, source: 'mix', stars: null, prototype: o.prototip, exclude: uzhe },
          rngOf(solPohozhey(dz.id, o, k)),
        );
        if (z === null) break;
        uzhe.add(z.taskId);
        out.push(z);
      }
      setPohozhie(out);
    } catch {
      setPohozhie('oshibka');
    }
  };

  return (
    <li className="dz2-oshibka" data-task={o.zadacha.id}>
      <p className="dz2-oshibka__nomer">
        {t.zadacha(egeNomer, o.zadacha.position)}
        {o.zadacha.state === 'revealed' ? (
          <Badge tone="neutral">{t.otvetPokazan}</Badge>
        ) : poslednyaya !== undefined ? (
          <Badge tone="error">{poslednyaya}</Badge>
        ) : null}
      </p>
      <div
        className="dz2-oshibka__uslovie"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(o.zadacha.question_html) }}
      />

      <div className="dz2-oshibka__shag" data-shag="ponyat">
        {voprosy === null ? (
          <Button variant="secondary" onClick={() => void razobrat()}>
            {t.ponyat}
          </Button>
        ) : voprosy === 'gruzim' ? (
          <p className="t-caption">…</p>
        ) : voprosy === 'net' ? (
          <p className="t-caption">{t.netVoprosov}</p>
        ) : (
          <HintFlow shagi={voprosy} />
        )}
      </div>

      {o.prototip === null ? null : (
        <div className="dz2-oshibka__shag" data-shag="zakrepit">
          {pohozhie === null ? (
            <Button onClick={() => void zakrepit()}>{t.zakrepit}</Button>
          ) : pohozhie === 'gruzim' ? (
            <p className="t-caption" role="status">
              {t.gruzim}
            </p>
          ) : pohozhie === 'oshibka' ? (
            <FieldMessage tone="error">{t.oshibkaZagruzki}</FieldMessage>
          ) : pohozhie.length === 0 ? (
            <p className="t-caption">{t.netPohozhih}</p>
          ) : (
            <ol className="dz2-oshibka__pohozhie">
              {pohozhie.map((z, i) => {
                const klyuch = `${dz.id}|${o.zadacha.id}|${i + 1}`;
                return (
                  <Pohozhaya
                    key={z.taskId}
                    z={z}
                    k={i + 1}
                    n={pohozhie.length}
                    dzId={dz.id}
                    razdel={o.baza === true ? null : o.razdel}
                    resheno={resheno.has(klyuch)}
                    onVerno={() => otmetit(klyuch)}
                  />
                );
              })}
            </ol>
          )}
        </div>
      )}
    </li>
  );
}

/** Похожие на ошибку в задаче базы: тот же прототип банка базы, не из ДЗ. */
async function pohozhieBazy(dz: DomashkaUchenika, o: Oshibka): Promise<VariantTask[]> {
  if (o.prototip === null) return [];
  const { zadachaZapasaBazy } = await import('@/lib/variant/baza/sborka');
  const uzhe = zadachiDz(dz);
  const out: VariantTask[] = [];
  for (let k = 1; k <= POHOZHIH_NA_OSHIBKU; k += 1) {
    const z = await zadachaZapasaBazy(o.razdel, o.prototip, solPohozhey(dz.id, o, k), uzhe);
    if (z === null) break;
    uzhe.add(z.taskId);
    out.push(z);
  }
  return out;
}

function Pohozhaya({
  z,
  k,
  n,
  dzId,
  razdel,
  resheno,
  onVerno,
}: {
  z: VariantTask;
  k: number;
  n: number;
  dzId: string;
  /** Раздел профиля для журнала; null — задача базы, в журнал не пишется. */
  razdel: number | null;
  resheno: boolean;
  onVerno: () => void;
}) {
  const [value, setValue] = useState('');
  const [itog, setItog] = useState<'verno' | 'neverno' | null>(resheno ? 'verno' : null);
  const [format, setFormat] = useState<string | null>(null);
  const [podskazka, setPodskazka] = useState(false);
  const [reshenie, setReshenie] = useState(false);
  const zapis = useZapisZadachi(
    resheno || razdel === null
      ? null
      : {
          id: `oshibki-${dzId}-${z.taskId}`.slice(0, 64),
          task_no: razdel,
          kind: z.prototypeId,
          task_ref: z.taskId,
          place: 'trenazher',
          place_ref: `oshibki:${dzId}`,
        },
  );
  const html = useMemo(
    () => sChertezhom(z.statement, svgFigury((z as { figure?: unknown }).figure)),
    [z],
  );
  const hints = z.hints ?? [];

  const proverit = () => {
    let verno: boolean;
    if (z.klyuch !== undefined) {
      /* Задача базы: проверка по типу ответа, подсказка о записи — своя. */
      const p = proveritTip(value, z.klyuch);
      if (p.kind === 'format' || p.kind === 'fractionRight') {
        setFormat(p.kind === 'format' ? p.hint : fractionRightHint(p.decimal));
        return;
      }
      verno = p.kind === 'right';
    } else {
      const v = verdictOf(value, z.answer);
      if (v.kind === 'format') {
        setFormat(formatHint(v.problem, null));
        return;
      }
      verno = v.kind === 'right';
    }
    setFormat(null);
    zapis?.popytka(value, verno);
    if (verno) {
      setItog('verno');
      zapis?.zakryt(true, z.answer);
      onVerno();
    } else {
      setItog('neverno');
    }
  };

  return (
    <li className={clsx('dz2-pohozhaya', itog === 'verno' && 'is-verno')}>
      <p className="dz2-pohozhaya__nomer">{t.pohozhaya(k, n)}</p>
      <div className="dz2-pohozhaya__uslovie" dangerouslySetInnerHTML={{ __html: html }} />
      {itog === 'verno' ? (
        <p className="dz2-pohozhaya__verno" role="status">
          {t.verno}
        </p>
      ) : (
        <form
          className="dz2-pohozhaya__otvet"
          onSubmit={(e) => {
            e.preventDefault();
            proverit();
          }}
        >
          <AnswerInput
            value={value}
            state={itog === 'neverno' ? 'error' : 'default'}
            tip={z.klyuch?.tip ?? 'chislo'}
            aria-label={t.proverit}
            onChange={(next) => {
              setValue(next);
              setFormat(null);
              if (itog === 'neverno') setItog(null);
            }}
          />
          {format === null ? null : <FormatHint text={format} />}
          <div className="dz2-element__knopki">
            <Button type="submit" disabled={value.trim() === ''}>
              {t.proverit}
            </Button>
            {itog === 'neverno' && hints.length > 0 && !podskazka ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setPodskazka(true);
                  zapis?.shagPodskazki(1);
                }}
              >
                {t.podskazka}
              </Button>
            ) : null}
            {itog === 'neverno' && z.solutionStudent !== null && !reshenie ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setReshenie(true);
                  zapis?.reshenie();
                }}
              >
                {t.reshenie}
              </Button>
            ) : null}
          </div>
          {itog === 'neverno' ? (
            <p className="t-caption" role="status">
              {t.neverno}
            </p>
          ) : null}
          {podskazka ? <HintFlow shagi={hints} /> : null}
          {reshenie && z.solutionStudent !== null ? (
            <div
              className="dz2-pohozhaya__reshenie"
              dangerouslySetInnerHTML={{ __html: z.solutionStudent }}
            />
          ) : null}
        </form>
      )}
    </li>
  );
}
