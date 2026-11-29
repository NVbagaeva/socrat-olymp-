'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NaDosku } from '@/components/lab/NaDosku';
import '@/components/lab/na-dosku.css';
import { clsx } from 'clsx';
import { Badge, Button, Input } from '@/components/ui';
import type { Parametry } from '@/lib/veroyatnost/model';
import type { PoolModel } from '@/lib/veroyatnost/pool';
import { otkrytPodskazku, otkrytRazbor, type Razbor } from '@/lib/veroyatnost/razbor';
import { answerMatches } from '@/lib/veroyatnost/secret';
import { RightIcon, WrongIcon } from '../prep/PrepIcons';
import { VykladkaKlient } from '../veroyatnost/VykladkaKlient';
import { HintFlow } from './HintFlow';
import { Vizualizatsiya, podpisRisunka } from './Vizualizatsiya';

import { assetUrl } from '@/lib/assetUrl';
/**
 * Карточка задачи — раздел 05 референса: условие · визуализация · решение.
 *
 * Общий компонент, не привязанный к заданию №4: ему нужны условие,
 * ключ и отпечаток ответа, закрытый разбор и, если есть, метод
 * с картинкой. Правильного ответа в разметке нет: разбор лежит
 * зашифрованным и открывается только по действию ученика или после
 * верного ответа. Параметры рисунка — количества за плитками,
 * клетки, вероятности на ветвях — лежат там же: по ним ответ
 * читается прямо с рисунка, поэтому до ответа рисунка нет, он
 * появляется вместе с решением.
 *
 * Состояния (раздел 06 и 07):
 *   before    — условие и поле ответа; рисунка и решения нет;
 *   correct   — поле зелёное, рисунок подсвечивает благоприятное, «Следующая»;
 *   incorrect — поле оранжевое, предлагается открыть решение;
 *   revealed  — шаги появляются по одному, рисунок в режиме ответа.
 *
 * variant="condition" — только условие и место под иллюстрацию: для
 * режима «Узнай метод», где спрашивают не число, а метод.
 */

export type CardState = 'before' | 'correct' | 'incorrect' | 'revealed';

/** Что внутри карточки меняется по действиям ученика: для сохранения тренировки. */
export interface ProblemCardSnapshot {
  value: string;
  state: CardState;
  /** Чем кончилась проверка: туда возвращает «Скрыть решение». */
  itog: 'correct' | 'incorrect' | null;
  shagov: number;
}

export interface ProblemCardZadacha {
  id: string;
  /** Условие — готовая вёрстка: формулы набраны KaTeX на сборке. */
  uslovie: string;
  /** Ключ задачи, с которым считан отпечаток (secret.ts). */
  klyuch: string;
  /** Отпечаток верного ответа. */
  seal: string;
  /** Закрытый разбор (JSON формы Razbor, зашифрованный отпечатком). */
  steps: string;
  /**
   * Закрытая подсказка-вопросы (JSON PodskazkaShag[], тем же
   * отпечатком). Нет поля — кнопки «Подсказка» нет.
   */
  podskazka?: string;
  /** Метод и картинка — открытая часть модели. */
  model?: PoolModel;
  /**
   * Иллюстрация задачи без модели: у варианта condition и у задач
   * подготовки №5, где методики пока нет. Только если файл
   * существует. У задачи с моделью картинка идёт через модель.
   */
  illustration?: { path: string; alt: string };
  /**
   * Чертёж готовой разметкой — у задачи без модели, где без картинки
   * условие не читается (лабиринт). Встаёт в колонку рисунка.
   */
  risunok?: string;
}

export interface ProblemCardProps {
  variant?: 'full' | 'condition';
  zadacha: ProblemCardZadacha;
  /** Название метода в шапке. В смешанном режиме не передаётся. */
  metodLabel?: string;
  /** Подпись справа в шапке: «Прототип задания 4». */
  istochnik?: string;
  /**
   * Начальное состояние. Нужно витрине, чтобы показать раскрытое
   * решение без кликов; в тренажёре карточка начинается с before, а при
   * возвращении в сохранённую тренировку — с того, что отдал onChange:
   * введённый ответ (value) и чем кончилась проверка (itog).
   */
  initial?: {
    state: CardState;
    shagov?: number;
    value?: string;
    itog?: 'correct' | 'incorrect' | null;
  };
  /** Сообщает состояние карточки при каждом его изменении. */
  onChange?: (snapshot: ProblemCardSnapshot) => void;
  /** Ответ проверен: верно или нет. Открытие решения — не результат. */
  onResult?: (right: boolean) => void;
  onNext?: () => void;
  nextLabel?: string;
  /** Раскрыто решение — задача не засчитывается; сообщается один раз. */
  onReveal?: () => void;
  /** Открыта подсказка по шагам — учитывается как раскрытое решение; сообщается один раз. */
  onHint?: () => void;
  disabled?: boolean;
  /**
   * Подсказки включены (по умолчанию). Выключены — кнопки «Показать
   * решение» до первой проверки нет: ученик сначала отвечает сам, а
   * решение открывается после верного или неверного ответа.
   */
  podskazki?: boolean;
  className?: string;
}

const VERDICT = {
  correct: 'Верно',
  incorrect: 'Неверно',
};

/** Дерево, у которого листьев больше четырёх. */
function shirokoeDerevo(parametry: Parametry): boolean {
  if (parametry.method !== 'probability-tree') {
    return false;
  }
  const roditeli = new Set(parametry.branches.map((b) => b.parent));
  return parametry.branches.filter((b) => !roditeli.has(b.id)).length > 4;
}

export function ProblemCard({
  variant = 'full',
  zadacha,
  metodLabel,
  istochnik,
  initial,
  onChange,
  onResult,
  onNext,
  nextLabel = 'Следующая',
  onReveal,
  onHint,
  disabled = false,
  podskazki = true,
  className,
}: ProblemCardProps) {
  const [value, setValue] = useState(initial?.value ?? '');
  const [state, setState] = useState<CardState>(initial?.state ?? 'before');
  /* Чем кончилась проверка — чтобы «Скрыть решение» вернуло туда же. */
  const [itog, setItog] = useState<'correct' | 'incorrect' | null>(
    initial?.itog !== undefined
      ? initial.itog
      : initial?.state === 'correct' || initial?.state === 'incorrect'
        ? initial.state
        : null,
  );
  const [shagov, setShagov] = useState(initial?.shagov ?? 0);
  const [otkryt, setOtkryt] = useState(
    initial?.state === 'revealed' || initial?.state === 'correct',
  );

  const [podskazkaOtkryta, setPodskazkaOtkryta] = useState(false);
  /* Подсказка открывается так же лениво, как разбор. */
  const podskazka = useMemo(
    () =>
      podskazkaOtkryta && zadacha.podskazka !== undefined
        ? otkrytPodskazku(zadacha.podskazka, zadacha.seal)
        : null,
    [podskazkaOtkryta, zadacha.podskazka, zadacha.seal],
  );

  /* Отчёт наружу: последняя функция в ref, чтобы новая ссылка на
     onChange не вызывала повторных сообщений. */
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  useEffect(() => {
    onChangeRef.current?.({ value, state, itog, shagov });
  }, [value, state, itog, shagov]);

  /* Разбор открывается лениво и один раз: до этого в памяти его нет. */
  const razbor = useMemo<Razbor | null>(
    () => (otkryt ? otkrytRazbor(zadacha.steps, zadacha.seal) : null),
    [otkryt, zadacha.steps, zadacha.seal],
  );

  const proverit = useCallback((): void => {
    if (value.trim() === '') {
      return;
    }
    const right = answerMatches(value, zadacha.seal, zadacha.klyuch);
    setState(right ? 'correct' : 'incorrect');
    setItog(right ? 'correct' : 'incorrect');
    if (right) {
      setOtkryt(true);
    }
    onResult?.(right);
  }, [value, zadacha.seal, zadacha.klyuch, onResult]);

  const raskryt = useCallback((): void => {
    setOtkryt(true);
    setState('revealed');
    setShagov(1);
    onReveal?.();
  }, [onReveal]);

  const otkrytPodskazkuKnopkoy = useCallback((): void => {
    setPodskazkaOtkryta(true);
    onHint?.();
  }, [onHint]);

  const skryt = useCallback((): void => {
    setState(itog ?? 'before');
    setShagov(0);
  }, [itog]);

  const vseShagi = razbor?.shagi.length ?? 0;
  const resheniyeVidno = state === 'revealed';
  /* Ответ — отдельным нажатием после последнего шага: «Шаг 1 → 2 → 3 → Ответ». */
  const otvetViden = resheniyeVidno && shagov > vseShagi;
  const risunokState =
    state === 'correct' ? 'correct' : state === 'incorrect' ? 'incorrect' : 'default';
  const model = zadacha.model;
  /* У метода «Формула» рисунка нет: задача решается шагами, и колонка
     под рисунок не нужна — условие и решение делят ширину пополам.
     Так же у задачи без модели, если у неё нет чертежа. */
  const bezRisunka =
    model === undefined ? zadacha.risunok === undefined : model.method === 'formula';

  /* Рисунок и подсветка благоприятного — только когда разбор уже
     открыт: параметры рисунка лежат в нём, до ответа их нет. После
     неверного ответа разбор ещё закрыт, и рисунка тоже нет. */
  const otvetOtkryt = razbor !== null && state !== 'incorrect' && state !== 'before';
  const parametry = otvetOtkryt ? razbor.parametry : undefined;
  const podsvetka = otvetOtkryt ? razbor.podsvetka : undefined;
  /* Дерево на много листьев в узкой средней колонке не прочесть:
     такой рисунок занимает всю ширину карточки под условием и
     решением. Порог — больше четырёх листьев, то есть больше дерева
     двух испытаний по два исхода из референса. */
  const shirokiyRisunok = parametry !== undefined && shirokoeDerevo(parametry);

  /* Номера в шапке нет: он уже стоит в ряду кружков над карточкой,
     и второй раз называть задачу незачем. Шапка рисуется, только
     когда в ней что-то осталось, — иначе она давала бы пустой отступ. */
  const head =
    metodLabel === undefined && istochnik === undefined ? null : (
      <header className="pc__head">
        {metodLabel === undefined ? null : <Badge tone="info">{metodLabel}</Badge>}
        {istochnik === undefined ? null : <span className="pc__istochnik">{istochnik}</span>}
      </header>
    );

  /* Иллюстрация: есть файл — картинка справа от условия, нет файла —
     ничего: ни рамки, ни места под неё, условие занимает всю ширину.
     У задачи с моделью картинка приходит с моделью варианта (свой
     файл у варианта, а не у прототипа), у задачи без модели и у
     условия «Узнай метод» — полем задачи. */
  const kartinka = zadacha.illustration ?? model?.illustration;

  const illyustratsiya =
    kartinka === undefined ? null : (
      <figure className="pc__ill">
        <img src={assetUrl(kartinka.path)} alt={kartinka.alt} loading="lazy" />
      </figure>
    );

  if (variant === 'condition') {
    return (
      <article className={clsx('pc', 'pc--condition', className)} data-na-dosku>
        {head}
        <div className="pc__uslovie">
          <p className="pc__text" data-na-dosku-chast dangerouslySetInnerHTML={{ __html: zadacha.uslovie }} />
          {illyustratsiya}
        </div>
      </article>
    );
  }

  /* Рисунок метода: собирается движком по параметрам из открытого
     разбора, а у задачи без модели может быть готовый чертёж
     (лабиринт). Пока разбор закрыт, рисунка метода нет. */
  const risunok = bezRisunka ? null : parametry !== undefined && podsvetka !== undefined ? (
    <figure className="pc__risunok">
      <figcaption className="pc__risunok-podpis">{podpisRisunka(parametry, podsvetka)}</figcaption>
      <Vizualizatsiya parametry={parametry} podsvetka={podsvetka} state={risunokState} />
    </figure>
  ) : model !== undefined ? null : zadacha.risunok === undefined ? null : (
    /* Чертёж нарисован на сборке готовой разметкой: движка в браузере
       нет, вставляем как есть. */
    <figure className="pc__chertezh" dangerouslySetInnerHTML={{ __html: zadacha.risunok }} />
  );

  /* Справа стоит одна картинка — иллюстрация задачи. Рисунок метода
     попадает в колонку, только когда иллюстрации нет: две картинки
     одна под другой перерастают условие, и слева под кнопками
     оставалась бы пустая зона. Широкое дерево и готовый чертёж
     (лабиринт) в колонку шириной 320 px не читаются и тоже уходят
     вниз, на всю ширину карточки. */
  const spravaRisunok =
    illyustratsiya === null && !shirokiyRisunok && parametry !== undefined && !bezRisunka;
  const kolonka = spravaRisunok ? risunok : illyustratsiya;
  /* Рисунок метода на всю ширину — под условием и ответом. */
  const risunokVnizu = spravaRisunok ? null : risunok;

  return (
    <article
      data-na-dosku
      className={clsx(
        'pc',
        `pc--${state}`,
        resheniyeVidno && 'pc--solution-revealed',
        kolonka === null && 'pc--bez-kolonki',
        disabled && 'pc--disabled',
        className,
      )}
    >
      {head}

      <div className="pc__grid">
        <div className="pc__part pc__part--uslovie">
          <p className="pc__text" data-na-dosku-chast dangerouslySetInnerHTML={{ __html: zadacha.uslovie }} />
          {/* «Метод:» — часть решения: до ответа его нет, иначе он
              подсказывал бы структуру в смешанном режиме. */}
          {razbor !== null && (state === 'correct' || resheniyeVidno) && razbor.metod !== '' ? (
            <p className="pc__metod">
              <b>Метод:</b> {razbor.metod}
            </p>
          ) : null}
        </div>

        {kolonka === null ? null : <div className="pc__part pc__part--kartinki">{kolonka}</div>}

        {/* Ответ стоит сразу под условием: это продолжение чтения
            задачи, а не отдельный блок в другом конце карточки.
            Кнопки — строкой под полем, по левому краю. */}
        <div className="pc__part pc__part--otvet">
          {resheniyeVidno && razbor !== null ? null : (
            <div className="pc__answer">
              <label className="pc__answer-label" htmlFor={`pc-${zadacha.id}`}>
                Ответ:
              </label>
              <Input
                id={`pc-${zadacha.id}`}
                className="pc__input"
                value={value}
                state={
                  state === 'correct' ? 'success' : state === 'incorrect' ? 'error' : 'default'
                }
                inputMode="decimal"
                autoComplete="off"
                readOnly={state === 'correct' || disabled}
                onChange={(event) => {
                  setValue(event.target.value);
                  if (state === 'incorrect') {
                    setState('before');
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && state !== 'correct') {
                    proverit();
                  }
                }}
              />
              {state === 'correct' || state === 'incorrect' ? (
                <p className={clsx('pc__verdict', `pc__verdict--${state}`)} role="status">
                  <span className="pc__verdict-ico">
                    {state === 'correct' ? <RightIcon /> : <WrongIcon />}
                  </span>
                  {VERDICT[state]}
                  {state === 'correct' && razbor !== null ? ` · ${razbor.otvet}` : null}
                </p>
              ) : null}
            </div>
          )}

          <footer className="pc__actions">
            <NaDosku />
            {resheniyeVidno ? (
              <Button variant="ghost" onClick={skryt}>
                Скрыть решение
              </Button>
            ) : state === 'correct' ? (
              <Button variant="ghost" onClick={raskryt}>
                Показать решение
              </Button>
            ) : (
              <>
                <Button onClick={proverit} disabled={disabled || value.trim() === ''}>
                  Проверить
                </Button>
                {podskazki && zadacha.podskazka !== undefined && !podskazkaOtkryta ? (
                  <Button variant="ghost" onClick={otkrytPodskazkuKnopkoy} disabled={disabled}>
                    Подсказка
                  </Button>
                ) : null}
                {podskazki || state === 'incorrect' ? (
                  <Button variant="ghost" onClick={raskryt} disabled={disabled}>
                    {state === 'incorrect' ? 'Открыть решение' : 'Показать решение'}
                  </Button>
                ) : null}
              </>
            )}
            {onNext === undefined ? null : (
              <Button
                variant={state === 'correct' || resheniyeVidno ? 'primary' : 'secondary'}
                onClick={onNext}
                disabled={disabled || state === 'before'}
              >
                {nextLabel}
              </Button>
            )}
          </footer>

          {podskazka !== null && !resheniyeVidno && state !== 'correct' ? (
            <HintFlow shagi={podskazka} />
          ) : null}
        </div>

        {risunokVnizu === null ? null : (
          <div className="pc__part pc__part--risunok" data-na-dosku-chast>{risunokVnizu}</div>
        )}

        {/* Решение — на всю ширину под условием и картинками: шаги
            длинные, в узкой колонке они рвутся. */}
        {resheniyeVidno && razbor !== null ? (
          <section className="pc__part pc__part--reshenie" aria-live="polite">
            <h3 className="pc__reshenie-title">Решение</h3>
            <ol className="pc-steps">
              {razbor.shagi.slice(0, shagov).map((shag, i) => (
                <li key={i} className="pc-step">
                  <span className="pc-step__no" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="pc-step__body">
                    <p className="pc-step__etap">{shag.etap}</p>
                    <p className="pc-step__text">{shag.text}</p>
                    {shag.vykladka === undefined ? null : (
                      <VykladkaKlient className="pc-step__formula" vykladka={shag.vykladka} />
                    )}
                  </div>
                </li>
              ))}
            </ol>
            {otvetViden ? (
              <p className="pc__otvet">
                <span className="pc__otvet-label">Ответ:</span>
                <b className="pc__otvet-value">{razbor.otvet}</b>
              </p>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => setShagov((s) => s + 1)}>
                {shagov < vseShagi ? `Шаг ${shagov + 1}` : 'Ответ'}
              </Button>
            )}
          </section>
        ) : null}
      </div>
    </article>
  );
}
