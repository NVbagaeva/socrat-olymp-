'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useId, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { TaskGrid } from '@/components/tasks';
import { VariantEntry } from '@/components/variant/VariantEntry';
import type { TaskPart } from '@/content/tasks';
import { bankPageOf, partRange, taskHref, taskParts, tasksOf } from '@/content/tasks';
import { LevelTabs } from '@/components/level/LevelTabs';
import { levelInfo, type Level } from '@/lib/level';

import { assetUrl } from '@/lib/assetUrl';
import { useProgressBanka } from '@/lib/karta/progressBanka';
import { href } from '@/lib/paths';
/** Номер без ведущего нуля: чтобы «7» находило задание «07». */
function matches(query: string, no: string, name: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') {
    return true;
  }
  return (
    name.toLowerCase().includes(q) ||
    no.includes(q) ||
    no.replace(/^0+/, '').startsWith(q.replace(/^0+/, ''))
  );
}

/** «13 заданий», «1 задание», «2 задания». */
function countLabel(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? 'задание'
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? 'задания'
        : 'заданий';
  return `${n} ${word}`;
}

/** Часть из адреса: ?part=2 — вторая, всё остальное — первая. */
function partFromUrl(): TaskPart {
  return new URLSearchParams(window.location.search).get('part') === '2' ? 2 : 1;
}

/* replaceState событий не шлёт: о смене части сообщаем своим. */
const PART_EVENT = 'bank-part-change';

function subscribePart(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  window.addEventListener(PART_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(PART_EVENT, onChange);
  };
}

function choosePart(next: TaskPart) {
  const url = new URL(window.location.href);
  if (next === 1) {
    url.searchParams.delete('part');
  } else {
    url.searchParams.set('part', String(next));
  }
  window.history.replaceState(window.history.state, '', url);
  window.dispatchEvent(new Event(PART_EVENT));
}

/** Строка поиска из адреса: /zadaniya/?q=логарифм. */
function queryFromUrl(): string {
  return new URLSearchParams(window.location.search).get('q') ?? '';
}

/* Адрес с ?q= меняется только при загрузке страницы — подписка не нужна. */
const bezPodpiski = () => () => {};

export function TaskBank({
  level = 'profile',
  children,
}: {
  level?: Level;
  /** Конец основной области: серверный текст для поиска (app/zadaniya/page.tsx). */
  children?: ReactNode;
}) {
  const tasks = tasksOf(level);
  const tasksPage = bankPageOf(level);
  /* В базе частей нет: все задания — с кратким ответом. */
  const parts = level === 'profile';
  /* Запрос из адреса (?q=…): так в банк ведёт поиск по сайту из выдачи
     (SearchAction, lib/jsonLd.ts). Страница собрана статически — адрес
     читается после загрузки, как ?part. Набранное в поле его перекрывает. */
  const izAdresa = useSyncExternalStore(bezPodpiski, queryFromUrl, () => '');
  const [nabrano, setQuery] = useState<string | null>(null);
  const query = nabrano ?? izAdresa;
  const searchId = useId();
  /* Открытая часть живёт в адресе (?part=2), чтобы ссылка открывала
     нужную. Страница собрана статически: на сборке параметра нет,
     поэтому в готовом HTML первая часть, а адрес читается сразу после
     загрузки. useSearchParams здесь не годится — он требует границы
     ожидания, и сетка не попала бы в готовый HTML. */
  const part = useSyncExternalStore<TaskPart>(subscribePart, partFromUrl, () => 1);

  /* Поиск идёт по обеим частям: пока строка не пуста, сетка
     показывает найденное во всём банке. */
  const searching = query.trim() !== '';
  const shown = useMemo(
    () =>
      searching
        ? tasks.filter((t) => matches(query, t.no, t.name))
        : tasks.filter((t) => t.part === (parts ? part : 1)),
    [query, searching, part, parts, tasks],
  );
  /* Прогресс по разделам — из журналов браузера, как на «Карте ЕГЭ». */
  const progress = useProgressBanka();
  const current = taskParts.find((item) => item.part === part) ?? taskParts[0];
  /* «С чего начать» — первое открытое задание уровня. */
  const pervoe = tasks.find((task) => task.status === 'ready') ?? tasks[0];

  return (
    <main className="app-main">
      {/* Шапка: тёплое и синее свечение за текстом — как у «Собрать
          вариант». Поиск стоит в одной строке с лидом. */}
      <header className="bank-head">
        <span className="bank-aura" aria-hidden="true">
          <span className="bank-aura__siniy" />
          <span className="bank-aura__oranzh" />
        </span>
        <p className="bank-head__eyebrow">{tasksPage.eyebrow}</p>
        <h1 className="t-h1 bank-head__title">{tasksPage.title}</h1>
        <div className="bank-head__row">
          <p className="bank-head__lead">{tasksPage.lead}</p>
          <div className="bank-search">
            <label className="sr-only" htmlFor={searchId}>
              Поиск по заданиям
            </label>
            <svg
              className="bank-search__icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M16.5 16.5 L 21 21" />
            </svg>
            <input
              id={searchId}
              className="input bank-search__input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск по заданиям…"
              autoComplete="off"
            />
          </div>
        </div>
      </header>

      {/* Вход в «Собрать вариант» — рядом с выбором заданий. */}
      <VariantEntry className="bank-variant" level={level} />

      {/* Уровень экзамена — над списком заданий. */}
      <LevelTabs level={level} to="bank" range />

      {/* Переключатель частей. Сегменты — ссылки: часть можно открыть
          в новой вкладке, а без скрипта они просто перезагрузят страницу
          с нужным ?part. */}
      {parts ? (
        <nav className="part-switch" aria-label="Части экзамена">
          {taskParts.map((item) => {
            const active = !searching && item.part === part;
            return (
              <a
                key={item.part}
                className={active ? 'part-switch__seg is-active' : 'part-switch__seg'}
                href={item.part === 1 ? tasksPage.href : href(tasksPage.href, `?part=${item.part}`)}
                aria-current={active ? 'true' : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                    return;
                  }
                  event.preventDefault();
                  setQuery('');
                  choosePart(item.part);
                }}
              >
                <span className="part-switch__range">{partRange(item.part)}</span>
                <span className="part-switch__text">
                  <span className="part-switch__title">{item.title}</span>
                  <span className="part-switch__caption">{item.caption}</span>
                </span>
              </a>
            );
          })}
        </nav>
      ) : null}

      <div className="bank-part-head">
        <h2 className="t-h4 bank-part-head__title">
          {searching
            ? 'Результаты поиска'
            : parts
              ? `${current.title} · ${current.heading}`
              : `Задания ${levelInfo(level).range} · ${current.heading}`}
        </h2>
        <span className="bank-part-head__count">{countLabel(shown.length)}</span>
      </div>

      {shown.length === 0 ? (
        <p className="bank-empty">Ничего не найдено</p>
      ) : (
        <TaskGrid bank tasks={shown} progress={progress} />
      )}

      <section className="bank-start">
        <div className="bank-start__plate">
          {/* Книга и пирамида — декор: alt пустой, рядом свой текст. */}
          <Image
            className="bank-start__book"
            src={assetUrl('/images/open-book.webp')}
            alt=""
            width={700}
            height={445}
          />
          <div className="bank-start__text">
            <h2 className="t-h4">{tasksPage.start.title}</h2>
            <p className="bank-start__lead">{tasksPage.start.lead}</p>
          </div>
          {pervoe !== undefined ? (
            <Link className="btn btn--primary bank-start__cta" href={taskHref(pervoe)}>
              {tasksPage.start.action(String(Number(pervoe.no)))}
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M5 12h13M12 6l6 6-6 6" />
              </svg>
            </Link>
          ) : null}
        </div>

        <div className="bank-start__decor" aria-hidden="true">
          <Image
            className="bank-start__pyramid"
            src={assetUrl('/images/pyramid-network.webp')}
            alt=""
            width={1400}
            height={504}
          />
        </div>
      </section>
      {children}
    </main>
  );
}
