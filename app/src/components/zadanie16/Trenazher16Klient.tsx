'use client';

import { zhurnalBanka } from '@/lib/trening/zhurnalBanka';
import { idIz } from '@/lib/zhurnal/model';
import { useZapisZadachi } from '@/lib/zhurnal/zapis';
import { useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Badge, Button, Input } from '@/components/ui';
import { Note, Option, OptionGroup, StepHead } from '@/components/tasks/configurator';
import { HintIcon, RightIcon, WrongIcon } from '@/components/tasks/prep/PrepIcons';
import { TrainerSessionHost, type ConfiguratorApi } from '@/components/tasks/session';
import { useSessionReport } from '@/components/tasks/session/useSessionReport';
import { peremeshat } from '@/components/zadanie19/trenazher19Sessiya';
import { trainerPage } from '@/content/trainerModes';
import { nomerRazdela } from '@/content/struktura';
import { TRENAZHER_16 } from '@/content/zadanie16';
import { counted } from '@/lib/plural';
import { scopeOfPath } from '@/lib/trainerSession/scope';
import type { TaskMark } from '@/lib/trainerSession/types';
import { proverit16 } from '@/lib/zadanie16/otvet';
import { kind16, log16 } from '@/lib/zadanie16/progress';
import type { LogOutcome } from '@/lib/progressLog';
import { Razbor16 } from './Razbor16';
import { isPayload16, readUi16, type Payload16, type Ui16 } from './trenazher16Sessiya';

/** Задание банка: условие и ответ набраны на сервере, глава — для выбора и подсказки. */
export interface Zadanie16Bank {
  id: string;
  /** Номер главы теории. */
  glava: number;
  /** «9. Показательные». */
  glavaTitle: string;
  uslovieHtml: string;
  /** Ответ из данных: TeX-запись множества, по ней идёт проверка. */
  otvet: string;
  /** «x ∈ …», набранное KaTeX. */
  otvetHtml: string;
  /** Подсказка — вступление главы. */
  podskazkaHtml: string;
  /** Теория главы. */
  teoriyaHref: string;
  /** Есть разбор (content/razbory16): после проверки — «Показать разбор». */
  razbor: boolean;
}

/** Кнопки знаков: набрать «∞» и «∪» с телефона иначе нечем. */
const ZNAKI = ['(', ')', '[', ']', ';', '−∞', '+∞', '∪', '√', '{', '}', '/'] as const;
const COUNTS: (number | null)[] = [5, 10, null];

/**
 * Тренажёр задания №16 на общей оболочке сессии: выбор тренировки
 * (глава, число заданий) → задания по одному с панелью, паузой и
 * сохранением → общий экран итогов («Прорешать ошибки», «Похожие
 * задачи» — другие задания тех же глав).
 */
export function Trenazher16Klient({ base, bank }: { base: string; bank: Zadanie16Bank[] }) {
  const poId = useMemo(() => new Map(bank.map((z) => [z.id, z])), [bank]);
  const known = useMemo(() => new Set(poId.keys()), [poId]);
  const zadacha = (id: string | undefined): Zadanie16Bank => {
    const z = id === undefined ? undefined : poId.get(id);
    if (z === undefined) throw new Error(`Нет задания ${id ?? ''}`);
    return z;
  };

  return (
    <TrainerSessionHost<Payload16, Ui16>
      scope={scopeOfPath(base) ?? '16'}
      what="тренажёр"
      backHref={base}
      isPayload={(v): v is Payload16 => isPayload16(v, known)}
      count={(p) => p.ids.length}
      describe={(p, at) => {
        const z = zadacha(p.ids[at]);
        return {
          kind: z.glavaTitle,
          html: z.uslovieHtml,
          review: () => (
            <>
              <p className="z16-ttask__otvet">
                {TRENAZHER_16.otvet} <span dangerouslySetInnerHTML={{ __html: z.otvetHtml }} />
              </p>
              {z.razbor ? (
                <details className="z16-ttask__razbor-svernut">
                  <summary>{TRENAZHER_16.razbor}</summary>
                  <div className="z16-zad__razbor">
                    <Razbor16 id={z.id} otvet={z.otvet} />
                  </div>
                </details>
              ) : null}
            </>
          ),
        };
      }}
      subset={(p, idx) => ({ ids: idx.flatMap((i) => p.ids[i] ?? []) })}
      similar={(p, idx) => {
        /* Другое задание той же главы, которого не было в тренировке. */
        const zanyato = new Set(p.ids);
        const ids: string[] = [];
        for (const i of idx) {
          const z = zadacha(p.ids[i]);
          const drugaya = peremeshat(bank).find((d) => d.glava === z.glava && !zanyato.has(d.id));
          if (drugaya !== undefined) {
            ids.push(drugaya.id);
            zanyato.add(drugaya.id);
          }
        }
        return ids.length === 0 ? null : { ids };
      }}
      summary={{ hintedLabel: 'Решено после показанного ответа' }}
      configurator={(api) => <Konfigurator16 bank={bank} api={api} />}
      screen={({ payload, sessionId, restored, report, elapsed, finish }) => (
        <Ekran16
          key={sessionId}
          zadaniya={payload.ids.map(zadacha)}
          restored={restored === null ? null : readUi16(restored, payload.ids.length)}
          report={report}
          elapsed={elapsed}
          onFinish={finish}
        />
      )}
    />
  );
}

function Konfigurator16({ bank, api }: { bank: Zadanie16Bank[]; api: ConfiguratorApi<Payload16> }) {
  const glavy = useMemo(
    () =>
      [...new Map(bank.map((z) => [z.glava, z.glavaTitle])).entries()].sort((a, b) => a[0] - b[0]),
    [bank],
  );
  const [glava, setGlava] = useState<number>(0);
  const [count, setCount] = useState<number | null>(5);

  const podhodyat = bank.filter((z) => glava === 0 || z.glava === glava);
  const skolko = count === null ? podhodyat.length : Math.min(count, podhodyat.length);
  const glavaTitle =
    glava === 0 ? TRENAZHER_16.vse : (glavy.find((g) => g[0] === glava)?.[1] ?? '');

  function start() {
    /* Вразброс, но по порядку глав: от простых к комбинированным. */
    const vybor = peremeshat(podhodyat).slice(0, skolko);
    vybor.sort((a, b) => a.glava - b.glava);
    if (vybor.length > 0) api.start({ ids: vybor.map((z) => z.id) });
  }

  return (
    <div className="cfg">
      <h3 className="t-h3 cfg__title">{trainerPage.builder}</h3>
      <div className="cfg__layout">
        <div className="cfg__steps">
          <section className="cfg-step" aria-labelledby="z16-step-glava">
            <StepHead id="z16-step-glava" no="1" title="Выбери главу" lead={TRENAZHER_16.lead} />
            <OptionGroup id="z16-param-glava" label={TRENAZHER_16.glava}>
              <Option checked={glava === 0} onSelect={() => setGlava(0)} title={TRENAZHER_16.vse} />
              {glavy.map(([no, title]) => (
                <Option
                  key={no}
                  checked={glava === no}
                  onSelect={() => setGlava(no)}
                  title={title}
                />
              ))}
            </OptionGroup>
          </section>
          <section className="cfg-step" aria-labelledby="z16-step-params">
            <StepHead
              id="z16-step-params"
              no={trainerPage.params.step}
              title={trainerPage.params.title}
              lead="Выбери количество заданий"
            />
            <div className="cfg-params">
              <OptionGroup id="z16-param-count" label={trainerPage.params.count} compact>
                {COUNTS.map((c) => (
                  <Option
                    key={c ?? 'all'}
                    checked={count === c}
                    onSelect={() => setCount(c)}
                    title={c === null ? `${trainerPage.params.all} (${podhodyat.length})` : c}
                  />
                ))}
              </OptionGroup>
            </div>
          </section>
        </div>
        <aside className="cfg-summary" aria-labelledby="z16-summary-title">
          <h3 className="cfg-summary__title" id="z16-summary-title">
            {trainerPage.summary.title}
          </h3>
          <Badge tone="info">Неравенства</Badge>
          <p className="cfg-summary__skill">{glavaTitle}</p>
          <p className="cfg-summary__count">{counted(skolko, 'задание', 'задания', 'заданий')}</p>
          {skolko === 0 ? (
            <Note tone="warning">{TRENAZHER_16.pusto}</Note>
          ) : (
            <Note>{TRENAZHER_16.note}</Note>
          )}
        </aside>
      </div>
      <div className="cfg-bar">
        <Button className="cfg-bar__start" size="lg" onClick={start} disabled={skolko === 0}>
          {trainerPage.start}
        </Button>
        <p className="cfg-bar__summary">
          №{nomerRazdela('neravenstvo')} · {glavaTitle} ·{' '}
          {counted(skolko, 'задание', 'задания', 'заданий')}
        </p>
      </div>
    </div>
  );
}

/**
 * Экран заданий: условие, поле ответа со знаками, проверка множества
 * (lib/zadanie16/otvet.ts), бесплатная подсказка по главе и показ ответа.
 * Ответ, показанный до верного, — задача не засчитана.
 */
function Ekran16({
  zadaniya,
  restored,
  report,
  elapsed,
  onFinish,
}: {
  zadaniya: Zadanie16Bank[];
  restored: Ui16 | null;
  report: (ui: Ui16) => void;
  elapsed: () => number;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(restored?.index ?? 0);
  /* Когда открыта текущая задача (мс активного времени) — для журнала. */
  const nachalo = useRef(elapsed());
  const [value, setValue] = useState(restored?.value ?? '');
  const [checked, setChecked] = useState<'right' | 'wrong' | null>(restored?.checked ?? null);
  const [marks, setMarks] = useState<Record<number, TaskMark>>(restored?.marks ?? {});
  const [tried, setTried] = useState<Record<number, true>>(restored?.tried ?? {});
  const [hintOpen, setHintOpen] = useState(restored?.hintOpen ?? false);
  const [answerOpen, setAnswerOpen] = useState(restored?.answerOpen ?? false);
  /* Разбор — только на экране, в сессию не пишется. */
  const [razborOpen, setRazborOpen] = useState(false);
  const [failed, setFailed] = useState(restored?.failed ?? false);
  const [misses, setMisses] = useState(restored?.misses ?? 0);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const pole = useRef<HTMLInputElement>(null);

  useSessionReport<Ui16>(report, {
    index,
    marks,
    tried,
    order: null,
    value,
    checked,
    hintOpen,
    answerOpen,
    failed,
    misses,
  });

  const z = zadaniya[index];
  /* Журнал решения задач (lib/zhurnal): тип — глава теории. */
  const zapis = useZapisZadachi(
    z === undefined
      ? null
      : zhurnalBanka(
          '16',
          { id: z.id, p: kind16(z.glava), text: z.uslovieHtml },
          'trenazher',
          idIz(zadaniya.map((x) => x.id).join(',')),
          String(index),
        ),
  );
  if (z === undefined) return null;
  const last = index === zadaniya.length - 1;

  function vstavit(znak: string) {
    const el = pole.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    setValue(value.slice(0, start) + znak + value.slice(end));
    if (checked === 'wrong') setChecked(null);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + znak.length, start + znak.length);
    });
  }

  /* Журнал попыток (lib/progressLog): задача пишется один раз — верным
     ответом или ответом, показанным до него. Тип попытки — глава. */
  function remember(outcome: LogOutcome) {
    if (z === undefined) return;
    log16.record({
      task: z.id,
      kind: kind16(z.glava),
      outcome,
      seconds: Math.round(Math.max(0, (elapsed() - nachalo.current) / 1000)),
    });
  }

  function check() {
    if (z === undefined) return;
    const r = proverit16(value, z.otvet);
    if (typeof r === 'object') {
      /* Запись не разобралась: это не ошибка в решении, попытку не считаем. */
      zapis?.popytka(value, false, 'format');
      setOshibka(r.oshibka);
      return;
    }
    setOshibka(null);
    setChecked(r === 'verno' ? 'right' : 'wrong');
    zapis?.popytka(value, r === 'verno');
    if (r === 'verno') {
      zapis?.zakryt(true);
      if (marks[index] === undefined) {
        remember(failed ? 'wrong' : hintOpen ? 'hinted' : 'right');
      }
      setMarks({ ...marks, [index]: answerOpen ? 'hinted' : 'right' });
    } else {
      setFailed(true);
      setMisses(misses + 1);
      setTried({ ...tried, [index]: true });
    }
  }

  function reveal() {
    zapis?.reshenie();
    setAnswerOpen(true);
    if (checked !== 'right' && marks[index] === undefined) remember('revealed');
    if (checked !== 'right') setMarks({ ...marks, [index]: 'hinted' });
  }

  function next() {
    if (checked !== 'right') {
      if (answerOpen) zapis?.zakrytKak('revealed');
      else if (checked === 'wrong') zapis?.zakryt(false);
      else zapis?.propustit();
    }
    nachalo.current = elapsed();
    setIndex(index + 1);
    setValue('');
    setChecked(null);
    setHintOpen(false);
    setRazborOpen(false);
    setAnswerOpen(false);
    setFailed(false);
    setOshibka(null);
  }

  const done = checked === 'right' || answerOpen;

  return (
    <section className="ttask z16-ttask">
      <ol className="ttask__dots" aria-hidden="true">
        {zadaniya.map((item, i) => (
          <li
            key={`${i}-${item.id}`}
            className={clsx(
              'ttask__dot',
              marks[i] === 'right' && 'is-done',
              marks[i] === 'hinted' && 'is-hinted',
              i === index && 'is-current',
            )}
          >
            {marks[i] === undefined ? i + 1 : <RightIcon />}
          </li>
        ))}
      </ol>

      <article className="ptask__card z16-ttask__card">
        <div className="z16-ttask__head">
          <Badge tone="info">{z.glavaTitle}</Badge>
        </div>
        <div
          className="z16-zad__uslovie ptask__question"
          dangerouslySetInnerHTML={{ __html: z.uslovieHtml }}
        />
      </article>

      <div className="ttask__answer">
        <p className="ptask__label" id="z16-ttask-label">
          {TRENAZHER_16.pole}
        </p>
        <Input
          ref={pole}
          className="ttask__input"
          value={value}
          placeholder={TRENAZHER_16.polePodskazka}
          state={checked === null ? 'default' : checked === 'right' ? 'success' : 'error'}
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          aria-labelledby="z16-ttask-label"
          readOnly={checked === 'right'}
          onChange={(e) => {
            setValue(e.target.value);
            setOshibka(null);
            if (checked === 'wrong') setChecked(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && checked !== 'right' && value.trim() !== '') check();
          }}
        />
        {checked === 'right' ? null : (
          <div className="z16-zad__znaki" role="group" aria-label="Знаки для ответа">
            {ZNAKI.map((zn) => (
              <button type="button" key={zn} className="z16-zad__znak" onClick={() => vstavit(zn)}>
                {zn}
              </button>
            ))}
          </div>
        )}
        {oshibka === null ? null : <p className="z16-zad__neverno">{oshibka}</p>}

        {checked === null ? null : (
          <div className={clsx('tverdict', `tverdict--${checked}`)} role="status">
            <p className="tverdict__title">
              <span className="tverdict__ico">
                {checked === 'right' ? <RightIcon /> : <WrongIcon />}
              </span>
              {checked === 'right' ? TRENAZHER_16.verno : 'Есть ошибка'}
            </p>
            <p className="tverdict__text">
              {checked === 'right'
                ? answerOpen
                  ? 'Ответ верный, но он был показан заранее — задача не засчитана.'
                  : TRENAZHER_16.vernoText
                : TRENAZHER_16.neverno}
            </p>
          </div>
        )}

        {hintOpen ? (
          <aside className="ptask__hint">
            <p className="ptask__hint-head">
              <HintIcon />
              {TRENAZHER_16.podskazka}
            </p>
            <div className="ptask__hint-text">
              <span dangerouslySetInnerHTML={{ __html: z.podskazkaHtml }} />{' '}
              <a href={z.teoriyaHref}>{TRENAZHER_16.kTeorii} →</a>
            </div>
          </aside>
        ) : null}

        {answerOpen ? (
          <p className="z16-ttask__otvet" role="region" aria-label="Ответ">
            {TRENAZHER_16.otvet} <span dangerouslySetInnerHTML={{ __html: z.otvetHtml }} />
          </p>
        ) : null}

        {done && razborOpen && z.razbor ? (
          <div className="z16-zad__razbor" id={`z16-razbor-${z.id}`}>
            <Razbor16 id={z.id} otvet={z.otvet} />
          </div>
        ) : null}

        <div className="ttask__actions">
          {done && z.razbor ? (
            <Button
              variant="ghost"
              aria-expanded={razborOpen}
              onClick={() => setRazborOpen((o) => !o)}
            >
              {razborOpen ? TRENAZHER_16.skrytRazbor : TRENAZHER_16.razbor}
            </Button>
          ) : null}
          {done ? (
            <Button onClick={last ? onFinish : next}>
              {last ? 'Смотреть результат →' : 'Следующее задание →'}
            </Button>
          ) : (
            <Button onClick={check} disabled={value.trim() === ''}>
              {TRENAZHER_16.proverit}
            </Button>
          )}
          {hintOpen || done ? null : (
            <Button
              variant="ghost"
              onClick={() => {
                setHintOpen(true);
                zapis?.shagPodskazki(1);
              }}
            >
              {TRENAZHER_16.podskazka}
            </Button>
          )}
          {answerOpen ? null : (
            <span className="thint__offer">
              <Button variant="ghost" onClick={reveal}>
                {TRENAZHER_16.pokazat}
              </Button>
              {checked === 'right' ? null : (
                <span className="thint__warn">Задача не будет засчитана.</span>
              )}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
