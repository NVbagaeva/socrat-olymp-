'use client';

/**
 * Домашние задания учителя /kabinet/dz2/: черновики, шаблоны, выданные
 * (docs/kabinet-dz2.md). Действия: открыть черновик или шаблон в мастере,
 * «Повторить» (копия в черновик — выдать другому классу), «В шаблоны»,
 * удалить черновик или шаблон, закрыть или открыть приём.
 *
 * Комплекты разложены по двум папкам: «Варианты» (есть элемент-вариант)
 * и «Задания» (подборки по разделам); внутри — группы по статусу и
 * фильтр. Сверху попугайчик с короткой сводкой.
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Popugaj } from '@/components/landing/Popugaj';
import '@/components/landing/zherdochka.css';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { Confirm, NeedLogin } from '@/components/dz/common';
import { DZ2 } from '@/content/dz2';
import { tasksOf } from '@/content/tasks';
import { useSessionUser } from '@/lib/auth/session';
import type { Dz2Kratko, Dz2Sostav } from '@/lib/dz2/api';
import type * as Dz2ApiModule from '@/lib/dz2/api';
import { useKorzina } from '@/lib/dz2/korzina';
import { DZ2_HREF, dz2ItogiHref, dz2VydatHref } from '@/lib/dz2/links';
import { dataRu } from '@/lib/zhurnal/vid';
import './dz2.css';

const t = DZ2.spisok;
type Dz2Api = typeof Dz2ApiModule;
type Papka = 'variant' | 'zadaniya';
type Status = Dz2Kratko['status'];
const PORYADOK: Status[] = ['published', 'draft', 'template', 'closed'];

/** Номер раздела хранения → «№8 Производная». */
const RAZDEL = new Map(
  tasksOf('profile').flatMap((x) =>
    x.hranenie === undefined ? [] : [[x.hranenie, `№${Number(x.no)}${x.shortTitle === undefined ? '' : ` ${x.shortTitle}`}`] as const],
  ),
);

async function sostavDlya(list: Dz2Kratko[]): Promise<Record<string, Dz2Sostav>> {
  try {
    return await (await import('@/lib/dz2/api')).dz2SostavSpiska(list.map((d) => d.id));
  } catch {
    return {};
  }
}

function PapkaIkonka({ papka }: { papka: Papka }) {
  return (
    <svg className="dz2-papka__ikonka" viewBox="0 0 64 52" aria-hidden="true" focusable="false">
      <path d="M4 8a4 4 0 0 1 4-4h16l6 6h26a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" className="dz2-papka__zad" />
      <rect x="10" y="12" width="40" height="22" rx="2" className="dz2-papka__list" />
      <path d="M15 19h22M15 25h28" className="dz2-papka__stroki" />
      <path d="M2 20a4 4 0 0 1 4-4h52a4 4 0 0 1 4 4l-2 24a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" className="dz2-papka__pered" />
      {papka === 'variant' ? (
        <text x="32" y="38" textAnchor="middle" className="dz2-papka__znak">
          ЕГЭ
        </text>
      ) : (
        <path d="M24 33l5 5 11-11" className="dz2-papka__galka" />
      )}
    </svg>
  );
}

export function SpisokDz2() {
  const user = useSessionUser();
  const router = useRouter();
  const k = useKorzina();
  const [list, setList] = useState<Dz2Kratko[] | null>(null);
  const [error, setError] = useState(false);
  const [udalit, setUdalit] = useState<Dz2Kratko | null>(null);
  /* «Сейчас» — на момент загрузки списка: отрисовка остаётся чистой. */
  const [seychas, setSeychas] = useState(0);
  const [sostav, setSostav] = useState<Record<string, Dz2Sostav>>({});
  const [papka, setPapka] = useState<Papka>('zadaniya');
  const [filtr, setFiltr] = useState<Status | null>(null);

  const load = useCallback(async () => {
    try {
      const got = await (await import('@/lib/dz2/api')).dz2Spisok();
      setSostav(await sostavDlya(got));
      setList(got);
      setSeychas(Date.now());
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    if (user === null || user.role !== 'tutor') return;
    let alive = true;
    void (async () => {
      try {
        const got = await (await import('@/lib/dz2/api')).dz2Spisok();
        const sos = await sostavDlya(got);
        if (alive) {
          setSostav(sos);
          if (got.some((d) => sos[d.id]?.variant === true) && !got.some((d) => sos[d.id]?.variant !== true)) setPapka('variant');
          setList(got);
          setSeychas(Date.now());
        }
      } catch {
        if (alive) setError(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  if (user === null) return <NeedLogin text="Войдите в кабинет учителя." />;
  if (user.role !== 'tutor') return <EmptyState title={DZ2.tolkoUchitel} description={DZ2.tolkoUchitelLead} />;

  async function act(run: (api: Dz2Api) => Promise<unknown>) {
    try {
      await run(await import('@/lib/dz2/api'));
      await load();
    } catch {
      setError(true);
    }
  }

  async function kopiya(id: string, status: 'draft' | 'template') {
    try {
      const novyy = await (await import('@/lib/dz2/api')).dz2Copy(id, status);
      if (status === 'draft') router.push(dz2VydatHref(novyy));
      else await load();
    } catch {
      setError(true);
    }
  }

  const vPapke = (d: Dz2Kratko, p: Papka) => (sostav[d.id]?.variant === true) === (p === 'variant');

  function ptica(list: Dz2Kratko[]) {
    const vydany = list.filter((d) => d.status === 'published');
    const chernoviki = list.filter((d) => d.status === 'draft').length;
    const tekst =
      list.length === 0
        ? t.ptica.pusto
        : vydany.length > 0
          ? t.ptica.sdali(
              vydany.reduce((a, d) => a + d.submitted, 0),
              vydany.reduce((a, d) => a + d.recipients, 0),
            )
          : chernoviki > 0
            ? t.ptica.chernoviki(chernoviki)
            : t.ptica.vsyoOk;
    return (
      <div className="dz2-ptica">
        <div className="dz2-ptica__ptica">
          <Popugaj />
        </div>
        <p className="dz2-ptica__oblako">{tekst}</p>
      </div>
    );
  }

  function soderzhimoe(list: Dz2Kratko[]) {
    const vPapkeList = list.filter((d) => vPapke(d, papka));
    if (vPapkeList.length === 0) return <p className="dz2-papka-pusto">{t.papkaPusto[papka]}</p>;
    const est = PORYADOK.filter((st) => vPapkeList.some((d) => d.status === st));
    const pokaz = filtr === null || !est.includes(filtr) ? est : [filtr];
    return (
      <div className={clsx('dz2-soderzhimoe', `dz2-soderzhimoe--${papka}`)} role="tabpanel">
        {est.length > 1 ? (
          <div className="dz2-filtr">
            <button type="button" className={clsx('dz2-chip', pokaz.length > 1 && 'dz2-chip--on')} onClick={() => setFiltr(null)}>
              {t.filtrVse} <span>{vPapkeList.length}</span>
            </button>
            {est.map((st) => (
              <button
                key={st}
                type="button"
                className={clsx('dz2-chip', pokaz.length === 1 && pokaz[0] === st && 'dz2-chip--on')}
                onClick={() => setFiltr(st)}
              >
                {t.gruppy[st]} <span>{vPapkeList.filter((d) => d.status === st).length}</span>
              </button>
            ))}
          </div>
        ) : null}
        {pokaz.map((st) => (
          <section key={st} className="dz2-gruppa">
            <h2 className="dz2-gruppa__zag">{t.gruppy[st]}</h2>
            <div className="dz2-spisok">{vPapkeList.filter((d) => d.status === st).map(kartochka)}</div>
          </section>
        ))}
      </div>
    );
  }

  function kartochka(d: Dz2Kratko) {
    const razdely = sostav[d.id]?.razdely ?? [];
    const vydano = d.status === 'published' || d.status === 'closed';
    return (
      <Card key={d.id} className={clsx('dz2-kartochka', `dz2-kartochka--${d.status}`)}>
        <div className="dz2-kartochka__verh">
          <Badge tone={d.status === 'published' ? 'success' : d.status === 'closed' ? 'neutral' : 'info'}>
            {t.statusy[d.status]}
          </Badge>
          <h3 className="dz2-kartochka__nazvanie">{d.title}</h3>
        </div>
        {razdely.length > 0 ? (
          <ul className="dz2-razdely">
            {razdely.map((r) => (
              <li key={r}>{RAZDEL.get(r) ?? `№${r}`}</li>
            ))}
          </ul>
        ) : null}
        <p className="t-caption">
          {[
            t.elementov(d.items),
            d.due_at === undefined ? null : t.srok(dataRu(d.due_at, true)),
            d.publish_at !== undefined && Date.parse(d.publish_at) > seychas ? t.otlozheno(dataRu(d.publish_at, true)) : null,
            vydano ? t.sdali(d.submitted, d.recipients) : null,
          ]
            .filter((x): x is string => x !== null)
            .join(' · ')}
        </p>
        {vydano && d.recipients > 0 ? (
          <div className="dz2-polosa" aria-hidden="true">
            <span style={{ width: `${Math.round((100 * d.submitted) / d.recipients)}%` }} />
          </div>
        ) : null}
        <div className="kab-actions">
          {d.status === 'draft' ? (
            <Link className="btn btn--secondary btn--sm" href={dz2VydatHref(d.id)}>
              {t.otkryt}
            </Link>
          ) : null}
          {d.status === 'template' ? (
            <Button size="sm" variant="secondary" onClick={() => void kopiya(d.id, 'draft')}>
              {t.izShablona}
            </Button>
          ) : null}
          {vydano ? (
            <Link className="btn btn--primary btn--sm" href={dz2ItogiHref(d.id)}>
              {t.itogi}
            </Link>
          ) : null}
          {vydano ? (
            <Button size="sm" variant="secondary" onClick={() => void kopiya(d.id, 'draft')} title={t.povtoritPodskazka}>
              {t.povtorit}
            </Button>
          ) : null}
          {d.status !== 'template' ? (
            <Button size="sm" variant="ghost" onClick={() => void kopiya(d.id, 'template')}>
              {t.vShablon}
            </Button>
          ) : null}
          {d.status === 'published' ? (
            <Button size="sm" variant="ghost" onClick={() => void act((api) => api.dz2Edit(d.id, { closed: true }))}>
              {t.zakryt}
            </Button>
          ) : null}
          {d.status === 'closed' ? (
            <Button size="sm" variant="ghost" onClick={() => void act((api) => api.dz2Edit(d.id, { closed: false }))}>
              {t.otkrytPriem}
            </Button>
          ) : null}
          {d.status === 'draft' || d.status === 'template' ? (
            <Button size="sm" variant="ghost" onClick={() => setUdalit(d)}>
              {t.udalit}
            </Button>
          ) : null}
        </div>
      </Card>
    );
  }

  return (
    <div className="dz2 kab-stack">
      <div className="kab-title-row">
        <div>
          <h1 className="t-h2">{t.zagolovok}</h1>
          <p className="t-caption">{t.lead}</p>
        </div>
        <Link className="btn btn--primary" href={DZ2_HREF.vydat}>
          {t.novoe}
          {k.elementy.length > 0 ? ` (${k.elementy.length})` : ''}
        </Link>
      </div>
      {error ? (
        <p className="dz2-oshibka" role="alert">
          {DZ2.master.oshibkaBazy('unknown')}
        </p>
      ) : null}
      {list === null ? null : (
        <>
          {ptica(list)}
          {list.length === 0 ? null : (
            <div className="dz2-papki" role="tablist" aria-label={t.zagolovok}>
              {(['variant', 'zadaniya'] as const).map((p) => {
                const n = list.filter((d) => vPapke(d, p)).length;
                return (
                  <button
                    key={p}
                    type="button"
                    role="tab"
                    aria-selected={papka === p}
                    className={clsx('dz2-papka', `dz2-papka--${p}`, papka === p && 'dz2-papka--otkryta')}
                    onClick={() => {
                      setPapka(p);
                      setFiltr(null);
                    }}
                  >
                    <PapkaIkonka papka={p} />
                    <span className="dz2-papka__tekst">
                      <span className="dz2-papka__nazvanie">{t.papki[p].nazvanie}</span>
                      <span className="dz2-papka__lead">{t.papki[p].lead}</span>
                      <span className="dz2-papka__schet">{t.shtuk(n)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {list.length === 0 ? null : soderzhimoe(list)}
        </>
      )}
      <Confirm
        open={udalit !== null}
        title={t.udalitVopros}
        text={udalit?.title}
        action={t.udalit}
        danger
        onCancel={() => setUdalit(null)}
        onConfirm={() => {
          const d = udalit;
          setUdalit(null);
          if (d !== null) void act((api) => api.dz2Delete(d.id));
        }}
      />
    </div>
  );
}
