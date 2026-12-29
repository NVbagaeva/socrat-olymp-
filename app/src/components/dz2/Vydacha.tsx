'use client';

/**
 * Мастер выдачи /kabinet/dz2/vydat/ (docs/kabinet-dz2.md): корзина «В
 * домашку» → настройки → кому → «Выдать». Черновик и шаблон хранят рабочую
 * копию мастера (dz2_chernovik), поэтому их можно открыть и доделать:
 * ?id= — открыть черновик или шаблон.
 *
 * Задачи тренажёра собираются здесь, при выдаче: при «индивидуальных
 * числах» — у каждого ученика свой набор.
 */

import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import type React from 'react';
import { DobavitUstnyy, dobavitUstnyy, kratkoUstnyy, NastroykaUstnogo } from './UstnyyMaster';
import { Button, Card, Checkbox, EmptyState, FieldLabel, Input } from '@/components/ui';
import { NeedLogin } from '@/components/dz/common';
import { DZ2 } from '@/content/dz2';
import { kodOshibki, prichinaOshibki } from '@/lib/dz2/oshibka';
import { sanitizeHtml } from '@/lib/dz/sanitize';
import { useSessionUser } from '@/lib/auth/session';
import type { TutorClass } from '@/lib/dz/api';
import { specIzElementa } from '@/lib/dz2/generator';
import { korzina, useKorzina } from '@/lib/dz2/korzina';
import { vydatSProverkoy } from '@/lib/dz2/publikaciya';
import { DZ2_HREF, dz2VydatHref } from '@/lib/dz2/links';
import { VyborVKabinete, type RezhimVybora } from './VyborVKabinete';
import { PochtaPlashka } from '@/components/auth/PochtaPlashka';
import {
  NASTROYKI_PO_UMOLCHANIYU,
  kontrolnaya,
  proverit,
  razobrat,
  otmechennyeTipy,
  utcVMsk,
  vybrannye,
  zapros,
  type ElementKorziny,
  type Nastroyki,
  type ZadachiElementa,
} from '@/lib/dz2/model';
import { dataRu, nomerEgeRazdela } from '@/lib/zhurnal/vid';
import 'katex/dist/katex.min.css';
import './dz2.css';

const t = DZ2.master;
const ZAPASY = [5, 10, 15, 20, 30, 40, 60];

function param(name: string): string | null {
  return typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(name);
}

export function Vydacha() {
  const user = useSessionUser();
  const k = useKorzina();
  const [n, setN] = useState<Nastroyki>(NASTROYKI_PO_UMOLCHANIYU);
  const [klassy, setKlassy] = useState<TutorClass[] | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [etap, setEtap] = useState<string | null>(null);
  const busy = etap !== null;
  const [otkrytie, setOtkrytie] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pokazatOshibki, setPokazatOshibki] = useState(false);
  const [vybor, setVybor] = useState<RezhimVybora | null>(null);
  const ids = { title: useId(), note: useId(), pub: useId(), due: useId(), att: useId(), sol: useId() };

  useEffect(() => {
    if (user === null || user.role !== 'tutor') return;
    let alive = true;
    void (async () => {
      const draft = param('id');
      if (draft === null) setOtkrytie(false);
      const dzApi = await import('@/lib/dz/api');
      const list = await dzApi.loadTutorClasses().catch(() => []);
      if (alive) setKlassy(list);
      if (draft === null || !alive) return;
      try {
        const api = await import('@/lib/dz2/api');
        const { dz, chernovik } = await api.dz2ProchestChernovik(draft);
        if (!alive) return;
        if (dz.status === 'published' || dz.status === 'closed') {
          setNote(t.uzheVydano);
          return;
        }
        setOtkrytie(false);
        setId(dz.id);
        const saved = (chernovik?.nastroyki ?? {}) as Partial<Nastroyki>;
        setN({
          ...NASTROYKI_PO_UMOLCHANIYU,
          ...saved,
          title: dz.title,
          note: dz.note ?? '',
          publish_msk: dz.publish_at === null ? '' : utcVMsk(dz.publish_at),
          due_msk: dz.due_at === null ? '' : utcVMsk(dz.due_at),
        });
        if (chernovik?.korzina !== undefined) korzina.zamenit(razobrat(chernovik.korzina));
      } catch (e) {
        if (alive) setError(DZ2.master.oshibkaBazy(kodOshibki(e)));
      }
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  if (user === null) return <NeedLogin text="Войдите в кабинет учителя." />;
  if (user.role !== 'tutor') return <EmptyState title={DZ2.tolkoUchitel} description={DZ2.tolkoUchitelLead} />;

  const oshibki = proverit(k, n);
  const ucheniki = new Map<string, string>();
  for (const c of klassy ?? []) for (const m of c.members) ucheniki.set(m.userId, m.alias ?? m.name);
  const poluchateli = (): string[] => {
    const set = new Set(n.ucheniki);
    for (const c of klassy ?? []) if (n.klassy.includes(c.id)) for (const m of c.members) set.add(m.userId);
    return [...set];
  };

  async function zadachi(): Promise<Record<string, ZadachiElementa>> {
    const out: Record<string, ZadachiElementa> = {};
    const { sobratZapas } = await import('@/lib/dz2/sborka');
    // При индивидуальной генерации даём браузеру время на отрисовку и ввод.
    let start = performance.now();
    const pauza = async () => {
      if (performance.now() - start < 50) return;
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      start = performance.now();
    };
    const seed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    for (const e of k.elementy) {
      await pauza();
      if (e.vid === 'opornye' && specIzElementa(e) !== null) {
        /* Лист генератора — заново из spec: тот же лист, у ученика свой
           вариант или свои числа (lib/dz2/generatorSborka.ts). */
        const { zadachiGeneratora } = await import('@/lib/dz2/generatorSborka');
        out[e.key] = await zadachiGeneratora(e, { individual: n.individual, poluchateli: poluchateli(), seed, pauza });
        continue;
      }
      if (e.vid === 'opornye' && e.tasks !== undefined) {
        /* С индивидуальными числами база ждёт свои задачи у каждого
           получателя (dz2_publish, иначе no_tasks): у опорных задачи одни
           на всех — каждому своя копия выбранных. */
        const vybor = vybrannye(e);
        out[e.key] = n.individual ? { poUchenikam: Object.fromEntries(poluchateli().map((s) => [s, vybor])) } : { obshchie: vybor };
      }
      if (e.vid === 'trenazher') {
        const tipy = e.tipy ?? [];
        const zapas = e.zapas ?? 10;
        const baza = e.uroven === 'base';
        if (n.individual) {
          const po: Record<string, Awaited<ReturnType<typeof sobratZapas>>> = {};
          for (const s of poluchateli()) {
            await pauza();
            po[s] = await sobratZapas(e.task_no, tipy, zapas, `${seed}|${s}`, baza);
          }
          out[e.key] = { poUchenikam: po };
        } else {
          out[e.key] = { obshchie: await sobratZapas(e.task_no, tipy, zapas, seed, baza) };
        }
      }
    }
    return out;
  }

  async function sohranit(chto: 'draft' | 'template' | 'vydat') {
    setPokazatOshibki(true);
    setError(null);
    setNote(null);
    if (busy || (chto === 'vydat' && oshibki.length > 0)) return;
    if (n.title.trim() === '') return;
    setEtap(t.sobirayu);
    let publikaciya = false;
    try {
      const api = await import('@/lib/dz2/api');
      const status = chto === 'template' ? 'template' : 'draft';
      const zadaniya = await zadachi();
      setEtap(t.sohranyayu);
      const { p, chernovik } = await api.podgotovitDz(
        zapros(k, n, zadaniya, status, chto === 'template' ? undefined : (id ?? undefined)),
        { korzina: k, nastroyki: n },
      );
      const novyy = await api.dz2Save(p);
      if (chto !== 'template') setId(novyy);
      await api.dz2SaveChernovik(novyy, chernovik);
      if (chto === 'vydat') {
        // При перезагрузке возвращаемся к этой же работе.
        window.history.replaceState(null, '', dz2VydatHref(novyy));
        publikaciya = true;
        setEtap(t.vydaetsya);
        const r = await vydatSProverkoy(novyy, api, () => setEtap(t.proveryayu));
        window.history.replaceState(null, '', dz2VydatHref());
        korzina.ochistit();
        setN(NASTROYKI_PO_UMOLCHANIYU);
        setId(null);
        setNote(t.vydano(r.recipients, n.publish_msk === '' ? null : dataRu(`${n.publish_msk}:00+03:00`, true)));
      } else {
        setNote(chto === 'template' ? t.shablonSohranen : t.sohraneno);
      }
    } catch (e) {
      const kod = kodOshibki(e);
      if (publikaciya && (kod === 'unknown' || kod === 'set')) {
        setError(t.netOtveta);
        return;
      }
      const prichina = kod === 'unknown' ? prichinaOshibki(e) : null;
      /* Неизвестную ошибку — с причиной: учитель сможет её переслать. */
      setError(prichina === null ? t.oshibkaBazy(kod) : `${t.oshibkaBazy(kod)} ${t.prichina(prichina)}`);
    } finally {
      setEtap(null);
    }
  }

  const ust = (patch: Partial<Nastroyki>) => setN({ ...n, ...patch });

  return (
    <div className="dz2 kab-stack">
      <div className="kab-title-row">
        <div>
          <Link className="dz2-nazad" href={DZ2_HREF.spisok}>
            ← {t.kSpisku}
          </Link>
          <h1 className="t-h2">{id === null ? t.zagolovok : t.chernovikZag}</h1>
        </div>
      </div>
      <PochtaPlashka dlya="dz" />

      {note === null ? null : (
        <p className="dz2-uspeh" role="status">
          {note}
        </p>
      )}
      {error === null || !otkrytie ? null : (
        <p className="dz2-oshibka" role="alert">
          {error}
        </p>
      )}

      {otkrytie && !error && !note ? <p role="status">{t.zagruzka}</p> : null}
      {otkrytie ? null : vybor !== null ? (
        <VyborVKabinete rezhim={vybor} onGotovo={() => setVybor(null)} />
      ) : k.elementy.length === 0 && id === null ? (
        <VyborVida onVybor={setVybor} />
      ) : (
        <>
      <div className="dz2-dobavit">
        <Button variant="secondary" onClick={() => setVybor('zadaniya')}>
          {DZ2.vyborVKabinete.dobavitEshche}
        </Button>
      </div>
      <DobavitUstnyy />
      <Card title={t.korzina}>
        {k.elementy.length === 0 ? (
          <p>{t.korzinaPusto}</p>
        ) : (
          <ol className="dz2-elementy">
            {k.elementy.map((e, i) => (
              <Element key={e.key} e={e} pervyy={i === 0} posledniy={i === k.elementy.length - 1} />
            ))}
          </ol>
        )}
      </Card>

      <Card title={t.nazvanie}>
        <FieldLabel htmlFor={ids.title}>{t.nazvanie}</FieldLabel>
        <Input
          id={ids.title}
          value={n.title}
          maxLength={120}
          placeholder={t.nazvaniePlaceholder}
          onChange={(e) => ust({ title: e.target.value })}
        />
        <FieldLabel htmlFor={ids.note}>{t.poyasnenie}</FieldLabel>
        <textarea
          id={ids.note}
          className="dz2-textarea"
          value={n.note}
          maxLength={2000}
          rows={3}
          onChange={(e) => ust({ note: e.target.value })}
        />
      </Card>

      <Card title={t.kogo}>
        {klassy === null ? null : klassy.length === 0 ? (
          <p>{t.netKlassov}</p>
        ) : (
          <>
            <p className="dz2-podzag">{t.klassy}</p>
            <div className="dz2-galki">
              {klassy.map((c) => (
                <Galka
                  key={c.id}
                  label={`${c.name} (${c.members.length})`}
                  checked={n.klassy.includes(c.id)}
                  onChange={(e) =>
                    ust({ klassy: e.target.checked ? [...n.klassy, c.id] : n.klassy.filter((x) => x !== c.id) })
                  }
                />
              ))}
            </div>
            {ucheniki.size === 0 ? null : (
              <details className="dz2-details">
                <summary>{t.ucheniki}</summary>
                <div className="dz2-galki">
                  {[...ucheniki.entries()].map(([sid, imya]) => (
                    <Galka
                      key={sid}
                      label={imya}
                      checked={n.ucheniki.includes(sid)}
                      onChange={(e) =>
                        ust({ ucheniki: e.target.checked ? [...n.ucheniki, sid] : n.ucheniki.filter((x) => x !== sid) })
                      }
                    />
                  ))}
                </div>
              </details>
            )}
          </>
        )}
      </Card>

      <Card title={t.srok}>
        <div className="dz2-polya">
          <div>
            <FieldLabel htmlFor={ids.pub}>{t.publikaciya}</FieldLabel>
            <input
              id={ids.pub}
              className="dz2-vvod"
              type="datetime-local"
              value={n.publish_msk}
              onChange={(e) => ust({ publish_msk: e.target.value })}
            />
            <p className="t-caption">{t.publikaciyaSrazu}</p>
          </div>
          <div>
            <FieldLabel htmlFor={ids.due}>{t.srok}</FieldLabel>
            <input
              id={ids.due}
              className="dz2-vvod"
              type="datetime-local"
              value={n.due_msk}
              onChange={(e) => ust({ due_msk: e.target.value })}
            />
            <p className="t-caption">{t.srokPodskazka}</p>
          </div>
        </div>
        <fieldset className="dz2-fieldset">
          <legend>{t.posleSroka}</legend>
          {(['late_ok', 'closed'] as const).map((v) => (
            <label key={v} className="dz2-radio">
              <input type="radio" checked={n.after_due === v} onChange={() => ust({ after_due: v })} />
              {t.posleSrokaVarianty[v]}
            </label>
          ))}
        </fieldset>
      </Card>

      <Card title="Правила">
        <Galka
          label={t.kontrol}
          description={t.kontrolPodskazka}
          checked={n.kontrol}
          onChange={(e) => setN(kontrolnaya(n, e.target.checked))}
        />
        <Galka
          label={t.podskazki}
          checked={n.hints_allowed && !n.kontrol}
          disabled={n.kontrol}
          onChange={(e) => ust({ hints_allowed: e.target.checked })}
        />
        <Galka
          label={t.individual}
          description={t.individualPodskazka}
          checked={n.individual}
          onChange={(e) => ust({ individual: e.target.checked })}
        />
        <div className="dz2-polya">
          <div>
            <FieldLabel htmlFor={ids.att}>{t.popytki}</FieldLabel>
            <select
              id={ids.att}
              className="dz2-vvod"
              value={n.attempts_limit ?? ''}
              onChange={(e) => ust({ attempts_limit: e.target.value === '' ? null : (Number(e.target.value) as 1 | 2 | 3) })}
            >
              <option value="">{t.popytkiBez}</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </div>
          <div>
            <FieldLabel htmlFor={ids.sol}>{t.resheniya}</FieldLabel>
            <select
              id={ids.sol}
              className="dz2-vvod"
              value={n.solutions_when}
              onChange={(e) => ust({ solutions_when: e.target.value as Nastroyki['solutions_when'] })}
            >
              {(['instant', 'after_due', 'never'] as const).map((v) => (
                <option key={v} value={v}>
                  {t.resheniyaVarianty[v]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {pokazatOshibki && oshibki.length > 0 ? (
        <ul className="dz2-oshibki" role="alert">
          {oshibki.map((o) => (
            <li key={o}>{t.oshibki[o]}</li>
          ))}
        </ul>
      ) : null}

      {error && <p className="dz2-oshibka" role="alert">{error}</p>}
      <div className="kab-actions dz2-deystviya">
        <Button onClick={() => void sohranit('vydat')} disabled={busy}>
          {etap ?? t.vydat}
        </Button>
        <Button variant="secondary" onClick={() => void sohranit('draft')} disabled={busy}>
          {t.sohranit}
        </Button>
        <Button variant="ghost" onClick={() => void sohranit('template')} disabled={busy}>
          {t.shablon}
        </Button>
      </div>
        </>
      )}
    </div>
  );
}

/** Вход в выдачу, пока корзина пуста: вариант целиком или отдельные задания. */
function VyborVida({ onVybor }: { onVybor: (r: RezhimVybora) => void }) {
  const v = DZ2.vybor;
  return (
    <section className="dz2-vybor" aria-label={v.lid}>
      <h2 className="dz2-vybor__lid">{v.lid}</h2>
      <div className="dz2-vybor__ryad">
        <button type="button" className="dz2-vybor__plashka dz2-vybor__plashka--variant" onClick={() => onVybor('variant')}>
          <span className="dz2-vybor__znak" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 3h7l5 5v13H7z" />
              <path d="M14 3v5h5M10 12h6M10 16h6" />
            </svg>
          </span>
          <span className="dz2-vybor__nazvanie">{v.variant.nazvanie}</span>
          <span className="dz2-vybor__tekst">{v.variant.tekst}</span>
          <span className="dz2-vybor__knopka">{v.variant.knopka} →</span>
        </button>
        <button type="button" className="dz2-vybor__plashka dz2-vybor__plashka--zadaniya" onClick={() => onVybor('zadaniya')}>
          <span className="dz2-vybor__znak" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6h11M4 11h11M4 16h7" />
              <path d="M18 13v8M14 17h8" />
            </svg>
          </span>
          <span className="dz2-vybor__nazvanie">{v.zadaniya.nazvanie}</span>
          <span className="dz2-vybor__tekst">{v.zadaniya.tekst}</span>
          <span className="dz2-vybor__knopka">{v.zadaniya.knopka} →</span>
        </button>
        <button type="button" className="dz2-vybor__plashka dz2-vybor__plashka--ustnyy" onClick={dobavitUstnyy}>
          <span className="dz2-vybor__znak" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2.5 2.5M10 2h4" />
            </svg>
          </span>
          <span className="dz2-vybor__nazvanie">{v.ustnyy.nazvanie}</span>
          <span className="dz2-vybor__tekst">{v.ustnyy.tekst}</span>
          <span className="dz2-vybor__knopka">{v.ustnyy.knopka} →</span>
        </button>
      </div>
    </section>
  );
}

/** Галочка с подписью и пояснением под ней. */
function Galka({
  label,
  description,
  ...rest
}: Omit<React.ComponentProps<typeof Checkbox>, 'children'> & { label: string; description?: string }) {
  return (
    <Checkbox {...rest}>
      {label}
      {description === undefined ? null : <span className="dz2-galka__poyasnenie">{description}</span>}
    </Checkbox>
  );
}

/**
 * Выбор задач опорного блока: условие каждой задачи (та же вёрстка, что
 * увидит ученик) и галочка. В ДЗ идут отмеченные, в порядке блока.
 */
function VyborZadach({ e }: { e: ElementKorziny }) {
  const tasks = e.tasks ?? [];
  const otmecheny = new Set(vybrannye(e).map((z) => z.task_ref));
  return (
    <details className="dz2-vybor">
      <summary className="dz2-vybor__zag">{t.vybratZadachi}</summary>
      <div className="dz2-vybor__vse">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => korzina.otmetitVse(e.key, true)}>
          {t.vybratVse}
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => korzina.otmetitVse(e.key, false)}>
          {t.snyatVse}
        </button>
      </div>
      <ol className="dz2-vybor__spisok">
        {tasks.map((z, i) => (
          <li key={z.task_ref} className="dz2-vybor__zadacha">
            <Checkbox
              checked={otmecheny.has(z.task_ref)}
              onChange={(ev) => korzina.otmetit(e.key, z.task_ref, ev.target.checked)}
            >
              <span className="dz2-vybor__nomer">{t.zadachaN(i + 1)}</span>
            </Checkbox>
            <div className="dz2-vybor__uslovie" dangerouslySetInnerHTML={{ __html: sanitizeHtml(z.question_html) }} />
            <span className="t-caption">{t.otvet(z.answer)}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}

/**
 * Выбор типов тренажёра: все типы раздела для ДЗ по группам, как на
 * экране «Выбрать темы». Запас собирается при выдаче из отмеченных.
 */
function VyborTipov({ e }: { e: ElementKorziny }) {
  const katalog = e.katalog ?? [];
  const otmecheny = new Set(otmechennyeTipy(e));
  const nazvanie = (n: number, vse: boolean) =>
    e.uroven === 'base'
      ? DZ2.elementy.trenazherBazy(e.task_no, vse ? 0 : n)
      : DZ2.elementy.trenazher(nomerEgeRazdela(e.task_no), vse ? 0 : n);
  const vybrat = (ids: Iterable<string>) => korzina.vybratTipy(e.key, [...ids], nazvanie);
  const gruppy: { gruppa: string; tipy: typeof katalog }[] = [];
  for (const t of katalog) {
    const g = gruppy.at(-1);
    if (g !== undefined && g.gruppa === t.gruppa) g.tipy.push(t);
    else gruppy.push({ gruppa: t.gruppa, tipy: [t] });
  }
  return (
    <details className="dz2-vybor">
      <summary className="dz2-vybor__zag">
        {t.vybratTipy} <span className="t-caption">({t.tipovIz(otmecheny.size, katalog.length)})</span>
      </summary>
      <div className="dz2-vybor__vse">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => vybrat(katalog.map((x) => x.id))}>
          {t.vybratVse}
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => vybrat([])}>
          {t.snyatVse}
        </button>
      </div>
      {gruppy.map((g) => (
        <fieldset key={g.gruppa} className="dz2-vybor__gruppa">
          <legend className="dz2-vybor__nomer">{g.gruppa}</legend>
          {g.tipy.map((x) => (
            <Checkbox
              key={x.id}
              checked={otmecheny.has(x.id)}
              onChange={(ev) => {
                const next = new Set(otmecheny);
                if (ev.target.checked) next.add(x.id);
                else next.delete(x.id);
                vybrat(next);
              }}
            >
              <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(x.html) }} />
            </Checkbox>
          ))}
        </fieldset>
      ))}
    </details>
  );
}

function Element({ e, pervyy, posledniy }: { e: ElementKorziny; pervyy: boolean; posledniy: boolean }) {
  const celId = useId();
  const zapasId = useId();
  return (
    <li className="dz2-element">
      <div className="dz2-element__verh">
        <span className="dz2-element__vid">
          {typeof e.spec.variant === 'string'
            ? DZ2.vidy.variant
            : specIzElementa(e) !== null
              ? DZ2.vidy.generator
              : (DZ2.vidy[e.vid] ?? e.vid)}
        </span>
        <span className="dz2-element__nazvanie">{e.title}</span>
        {e.vid === 'ustnyy' ? <span className="t-caption">{kratkoUstnyy(e)}</span> : null}
        {e.tasks === undefined ? null : (
          <span className="t-caption">
            {e.vybrany === undefined ? t.zadach(e.tasks.length) : t.zadachIz(vybrannye(e).length, e.tasks.length)}
          </span>
        )}
      </div>
      {e.vid === 'opornye' && e.tasks !== undefined && e.tasks.length > 1 ? <VyborZadach e={e} /> : null}
      {e.vid === 'trenazher' && e.katalog !== undefined && e.katalog.length > 1 ? <VyborTipov e={e} /> : null}
      {e.vid === 'ustnyy' ? <NastroykaUstnogo e={e} /> : null}
      {e.vid === 'trenazher' ? (
        <div className="dz2-polya">
          <div>
            <FieldLabel htmlFor={zapasId}>{t.zapas}</FieldLabel>
            <select
              id={zapasId}
              className="dz2-vvod"
              value={e.zapas ?? 10}
              onChange={(ev) => korzina.izmenit(e.key, { zapas: Number(ev.target.value) })}
            >
              {ZAPASY.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor={celId}>{t.cel}</FieldLabel>
            <select
              id={celId}
              className="dz2-vvod"
              value={e.goal_kind ?? 'all'}
              onChange={(ev) => {
                const goal_kind = ev.target.value as 'all' | 'count' | 'streak';
                korzina.izmenit(e.key, {
                  goal_kind,
                  ...(goal_kind === 'all' ? { goal_n: undefined } : { goal_n: e.goal_n ?? (goal_kind === 'streak' ? 3 : 5) }),
                });
              }}
            >
              {(['all', 'count', 'streak'] as const).map((g) => (
                <option key={g} value={g}>
                  {t.celi[g]}
                </option>
              ))}
            </select>
          </div>
          {(e.goal_kind ?? 'all') === 'all' ? null : (
            <div>
              <FieldLabel htmlFor={`${celId}-n`}>{t.celN}</FieldLabel>
              <input
                id={`${celId}-n`}
                className="dz2-vvod dz2-vvod--chislo"
                type="number"
                min={1}
                max={60}
                value={e.goal_n ?? 1}
                onChange={(ev) => korzina.izmenit(e.key, { goal_n: Math.max(1, Math.min(60, Number(ev.target.value))) })}
              />
            </div>
          )}
        </div>
      ) : null}
      <div className="dz2-element__knopki">
        <button type="button" className="btn btn--ghost btn--sm" disabled={pervyy} onClick={() => korzina.sdvinut(e.key, -1)}>
          ↑ {t.vverh}
        </button>
        <button type="button" className="btn btn--ghost btn--sm" disabled={posledniy} onClick={() => korzina.sdvinut(e.key, 1)}>
          ↓ {t.vniz}
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => korzina.ubrat(e.key)}>
          {t.ubrat}
        </button>
      </div>
    </li>
  );
}
