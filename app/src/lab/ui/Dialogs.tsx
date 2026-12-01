'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { encodeBoard } from '../core/share';
import { AUTH_ENABLED, AUTH_HREF } from '@/lib/auth/config';
import { cloudUser, newCloudId, shareCreate } from '../core/cloud';
import { boardStore, type BoardMeta } from '../core/storage';
import { useLab, useStore } from '../core/useLab';
import { labEmbedHref, labHref } from '../paths';
import { track } from '../core/analytics';
import { Icon } from './icons';
import type { Check } from '../tasks/types';

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="lab-dialog" aria-label={title} onClose={onClose} onCancel={onClose}>
      <div className="lab-dialog__head">
        <h2>{title}</h2>
        <button type="button" className="lab-ibtn" aria-label="Закрыть" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="lab-dialog__body">{children}</div>
    </dialog>
  );
}

function CopyField({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="lab-copy">
      <label>
        <span>{label}</span>
        {multiline ? <textarea readOnly value={value} rows={3} onFocus={(e) => e.target.select()} /> : <input readOnly value={value} onFocus={(e) => e.target.select()} />}
      </label>
      <button
        type="button"
        className="lab-btn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
          } catch {
            setDone(false);
          }
        }}
      >
        {done ? 'Скопировано' : 'Копировать'}
      </button>
    </div>
  );
}

export function ShareDialog({ onClose }: { onClose: () => void }) {
  const store = useStore();
  const [code, setCode] = useState<string | null>(null);
  const [mode, setMode] = useState<'copy' | 'view'>('copy');
  useEffect(() => {
    let alive = true;
    encodeBoard(store.getState().board).then((c) => alive && setCode(c));
    track('share');
    return () => {
      alive = false;
    };
  }, [store]);
  /* Короткая ссылка: снимок доски на сервере, для вошедших. */
  const account = !!cloudUser();
  const [short, setShort] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const makeShort = () => {
    setBusy(true);
    setError(null);
    shareCreate(store.getState().board)
      .then(setShort)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Не получилось сделать короткую ссылку'))
      .finally(() => setBusy(false));
  };
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const query = short ? `s=${short}` : `board=${code}`;
  const url = code ? `${origin}${labHref()}?${query}${mode === 'view' ? '&view=1' : ''}` : '';
  const embed = code ? `<iframe src="${origin}${labEmbedHref()}?${query}" width="720" height="480" style="border:0;border-radius:12px" title="Чертёж" loading="lazy" allowfullscreen></iframe>` : '';
  return (
    <Dialog title="Поделиться доской" onClose={onClose}>
      {!code ? (
        <p>Собираю ссылку…</p>
      ) : (
        <>
          <fieldset className="lab-radio">
            <legend>Кто откроет ссылку</legend>
            <label>
              <input type="radio" checked={mode === 'copy'} onChange={() => setMode('copy')} /> получит свою копию и сможет менять
            </label>
            <label>
              <input type="radio" checked={mode === 'view'} onChange={() => setMode('view')} /> только посмотрит
            </label>
          </fieldset>
          <CopyField label="Ссылка" value={url} />
          {short ? (
            <p className="lab-hint">Короткая ссылка — снимок доски на эту минуту: что нарисуете позже, в неё не попадёт. Откроет любой, у кого она есть.</p>
          ) : (
            <>
              {url.length > 8000 && (
                <p className="lab-warn">
                  Ссылка длинная ({Math.round(url.length / 1000)} тыс. знаков): некоторые мессенджеры её обрежут. {account ? 'Сделайте короткую.' : 'Войдите в аккаунт, чтобы сделать короткую, уберите картинки или отправьте файл JSON.'}
                </p>
              )}
              {account && (
                <button type="button" className="lab-btn" disabled={busy} onClick={makeShort}>
                  {busy ? 'Делаю…' : 'Сделать короткую ссылку'}
                </button>
              )}
              {error && <p className="lab-warn">{error}</p>}
            </>
          )}
          <CopyField label="Встроить на страницу (iframe)" value={embed} multiline />
        </>
      )}
    </Dialog>
  );
}

export function BoardsDialog({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const store = useStore();
  const [list, setList] = useState<BoardMeta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const account = !!cloudUser();
  const reload = () =>
    boardStore
      .list()
      .then((l) => {
        setList(l);
        setError(null);
      })
      .catch(async (e: unknown) => {
        // Аккаунт недоступен — доски этого браузера всё равно показываем
        setList((await boardStore.listLocal?.().catch(() => [])) ?? []);
        setError(e instanceof Error ? e.message : 'Не получилось прочитать доски');
      });
  useEffect(() => {
    void reload();
  }, []);
  /** Доску из браузера — в аккаунт: сохранить там и убрать здесь. */
  const toAccount = async (b: BoardMeta) => {
    setBusy(b.id);
    try {
      const board = await boardStore.load(b.id);
      if (board) {
        await boardStore.save(newCloudId(), board);
        await boardStore.remove(b.id);
        store.toast('Доска теперь в аккаунте');
      }
    } catch (e) {
      store.toast(e instanceof Error ? e.message : 'Не получилось перенести доску');
    }
    setBusy(null);
    void reload();
  };
  return (
    <Dialog title="Мои доски" onClose={onClose}>
      <p className="lab-muted">
        {account ? (
          'Доски из аккаунта открываются на любом устройстве. Доски «в этом браузере» можно перенести в аккаунт.'
        ) : AUTH_ENABLED ? (
          <>
            Доски хранятся в этом браузере. <a href={AUTH_HREF.voyti}>Войдите</a> — и они будут открываться на всех ваших устройствах.
          </>
        ) : (
          'Доски хранятся в этом браузере.'
        )}
      </p>
      {error && <p className="lab-error">{error}</p>}
      {!list ? null : list.length === 0 ? (
        <p>Сохранённых досок пока нет — нажмите «Сохранить».</p>
      ) : (
        <ul className="lab-boards">
          {list.map((b) => (
            <li key={b.id}>
              <button type="button" className="lab-boards__open" onClick={() => onOpen(b.id)}>
                {b.thumb ? <img className="lab-boards__thumb" src={b.thumb} alt="" /> : <span className="lab-boards__thumb lab-boards__thumb--empty" aria-hidden="true" />}
                <strong>{b.title || 'Без названия'}</strong>
                <span>
                  {new Date(b.updated).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })} · объектов: {b.count}
                  {account || b.where === 'account' ? ` · ${b.where === 'account' ? 'в аккаунте' : 'в этом браузере'}` : ''}
                </span>
              </button>
              {account && b.where === 'browser' && (
                <button type="button" className="lab-chip" disabled={busy === b.id} onClick={() => void toAccount(b)}>
                  В аккаунт
                </button>
              )}
              <button
                type="button"
                className="lab-ibtn"
                aria-label={`Удалить доску «${b.title}»`}
                onClick={async () => {
                  try {
                    await boardStore.remove(b.id);
                  } catch (e) {
                    store.toast(e instanceof Error ? e.message : 'Не получилось удалить');
                  }
                  void reload();
                }}
              >
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}

export function Toast() {
  const store = useStore();
  const msg = useLab((s) => s.toast);
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => store.toast(null), 2600);
    return () => window.clearTimeout(t);
  }, [msg, store]);
  return (
    <div className="lab-toast" role="status" aria-live="polite">
      {msg}
    </div>
  );
}

/** Учитель: текущая доска → задание со ссылкой (без бэкенда — всё в адресе). */
export function SaveTaskDialog({ onClose }: { onClose: () => void }) {
  const store = useStore();
  const [title, setTitle] = useState(store.getState().board.title);
  const [statement, setStatement] = useState('');
  const [answer, setAnswer] = useState('');
  const [hints, setHints] = useState('');
  const [solution, setSolution] = useState('');
  const [url, setUrl] = useState<string | null>(null);
  const make = async () => {
    const { encodeTask, addMyTask } = await import('../tasks/share');
    const { labTasksHref } = await import('../paths');
    const a = answer.trim();
    const num = Number(a.replace(',', '.'));
    const check: Check = !a
      ? ({ kind: 'count', type: 'stroke', min: 0 } )
      : Number.isFinite(num)
        ? ({ kind: 'answer', number: num, tolerance: 1e-6 } )
        : /^[[(]|^\{/.test(a)
          ? ({ kind: 'answer', intervals: a } )
          : ({ kind: 'answer', text: [a] } );
    const code = await encodeTask({
      id: 'my',
      title: title || 'Задание',
      topic: 'Задание учителя',
      statement,
      board: store.getState().board,
      check,
      hints: hints.split('\n').map((h) => h.trim()).filter(Boolean),
      solution,
    });
    addMyTask({ title, code, created: Date.now() });
    setUrl(`${location.origin}${labTasksHref()}?t=${code}`);
  };
  return (
    <Dialog title="Сохранить как задание" onClose={onClose}>
      <label className="lab-form">
        <span>Название</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="lab-form">
        <span>Условие</span>
        <textarea rows={3} value={statement} onChange={(e) => setStatement(e.target.value)} />
      </label>
      <label className="lab-form">
        <span>Ответ (число, промежутки вида (-∞;2]∪{'{5}'} или слово; пусто — без проверки)</span>
        <input value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </label>
      <label className="lab-form">
        <span>Подсказки — каждая с новой строки</span>
        <textarea rows={2} value={hints} onChange={(e) => setHints(e.target.value)} />
      </label>
      <label className="lab-form">
        <span>Разбор (показывается после решения)</span>
        <textarea rows={2} value={solution} onChange={(e) => setSolution(e.target.value)} />
      </label>
      <button type="button" className="lab-btn" onClick={make}>
        Получить ссылку на задание
      </button>
      {url && <CopyField label="Ссылка для учеников" value={url} />}
    </Dialog>
  );
}
