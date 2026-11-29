'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { encodeBoard } from '../core/share';
import { boardStore, type BoardMeta } from '../core/storage';
import { useLab, useStore } from '../core/useLab';
import { labEmbedHref, labHref } from '../paths';
import { track } from '../core/analytics';
import { Icon } from './icons';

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
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const url = code ? `${origin}${labHref()}?board=${code}${mode === 'view' ? '&view=1' : ''}` : '';
  const embed = code ? `<iframe src="${origin}${labEmbedHref()}?board=${code}" width="720" height="480" style="border:0;border-radius:12px" title="Чертёж" loading="lazy" allowfullscreen></iframe>` : '';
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
          {url.length > 8000 && <p className="lab-warn">Ссылка длинная ({Math.round(url.length / 1000)} тыс. знаков): некоторые мессенджеры её обрежут. Уберите картинки или отправьте файл JSON.</p>}
          <CopyField label="Встроить на страницу (iframe)" value={embed} multiline />
        </>
      )}
    </Dialog>
  );
}

export function BoardsDialog({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const [list, setList] = useState<BoardMeta[] | null>(null);
  useEffect(() => {
    boardStore.list().then(setList);
  }, []);
  return (
    <Dialog title="Мои доски" onClose={onClose}>
      <p className="lab-muted">Доски хранятся в этом браузере.</p>
      {!list ? null : list.length === 0 ? (
        <p>Сохранённых досок пока нет — нажмите «Сохранить».</p>
      ) : (
        <ul className="lab-boards">
          {list.map((b) => (
            <li key={b.id}>
              <button type="button" className="lab-boards__open" onClick={() => onOpen(b.id)}>
                <strong>{b.title}</strong>
                <span>
                  {new Date(b.updated).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })} · объектов: {b.count}
                </span>
              </button>
              <button
                type="button"
                className="lab-ibtn"
                aria-label={`Удалить доску «${b.title}»`}
                onClick={async () => {
                  await boardStore.remove(b.id);
                  setList(await boardStore.list());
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
