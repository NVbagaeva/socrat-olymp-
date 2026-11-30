'use client';

import { LC } from '../core/colors';

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Collab, randomRoom, type Peer } from '../core/collab';
import { useStore } from '../core/useLab';
import { labHref } from '../paths';
import { Dialog } from './Dialogs';
import { StrokeArt } from './StrokeArt';

export const CollabContext = createContext<{ collab: Collab | null; start: (room?: string) => Promise<void>; stop: () => void } | null>(null);

const NAME_KEY = 'lab:name';
function savedName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Комната из ?room=… и кнопка «Вместе». */
export function useCollabProvider() {
  const store = useStore();
  const [collab, setCollab] = useState<Collab | null>(null);
  /** Текущее подключение — и вне рендера: повторный вызов start (двойной эффект, второй тап) не плодит второе. */
  const cur = useRef<Collab | null>(null);
  const start = async (room?: string) => {
    const id = room ?? randomRoom();
    if (cur.current?.room === id) return;
    cur.current?.disconnect();
    const c = new Collab(store, id, savedName() || 'Участник');
    cur.current = c;
    store.setLive((m) => c.sendLive(m));
    setCollab(c);
    const u = new URL(location.href);
    u.searchParams.set('room', id);
    u.searchParams.delete('board');
    history.replaceState(null, '', u);
    try {
      await c.connect();
    } catch (e) {
      store.toast(e instanceof Error ? e.message : 'Не удалось подключиться');
    }
  };
  const stop = () => {
    cur.current?.disconnect();
    cur.current = null;
    store.setLive(null);
    setCollab(null);
    const u = new URL(location.href);
    u.searchParams.delete('room');
    history.replaceState(null, '', u);
  };
  useEffect(() => {
    const room = new URLSearchParams(location.search).get('room');
     
    if (room && /^[a-z0-9]{4,32}$/i.test(room)) void start(room);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- один раз при открытии
  }, []);
  // Вкладку закрывают — уйти из комнаты сразу, а не ждать, пока сервер заметит обрыв
  useEffect(() => {
    const bye = () => cur.current?.disconnect();
    window.addEventListener('pagehide', bye);
    return () => window.removeEventListener('pagehide', bye);
  }, []);
  return { collab, start, stop };
}

function useCollabState(c: Collab | null) {
  return useSyncExternalStore(
    (l) => (c ? c.onChange(l) : () => {}),
    () => (c ? `${c.status}|${[...c.peers.values()].map((p) => p.id + (p.cursor?.x ?? '') + (p.cursor?.y ?? '') + (p.ink?.pts.length ?? 0)).join(',')}` : 'none'),
    () => 'none',
  );
}

/** Курсоры и недорисованные штрихи других участников (мировые координаты). */
export function PeersLayer() {
  const ctx = useContext(CollabContext);
  const c = ctx?.collab ?? null;
  useCollabState(c);
  if (!c) return null;
  return (
    <g data-ui="peers" pointerEvents="none">
      {[...c.peers.values()].map((p: Peer) => (
        <g key={p.id}>
          {p.ink && <StrokeArt pts={p.ink.pts} color={p.ink.color} width={p.ink.width} brush={p.ink.marker ? 'highlighter' : 'gel'} />}
          {p.cursor && (
            <g transform={`translate(${p.cursor.x} ${p.cursor.y})`}>
              <path d="M0 0l0 16l4.5 -4l3.5 7l2.5 -1.2l-3.5 -6.8l6 0z" fill={p.color} stroke={LC.white} strokeWidth={1} />
              <text x={14} y={24} fontSize={12} fill={p.color} className="lab-peer-name">
                {p.name}
              </text>
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

export function CollabBadge({ onOpen }: { onOpen: () => void }) {
  const ctx = useContext(CollabContext);
  const c = ctx?.collab ?? null;
  useCollabState(c);
  if (!c) return null;
  return (
    <button type="button" className="lab-collab-badge" data-status={c.status} onClick={onOpen}>
      <span className="lab-collab-dot" aria-hidden="true" />
      {c.status === 'online' ? `Вместе: ${c.peers.size + 1}` : c.status === 'connecting' ? 'Подключаюсь…' : 'Нет связи'}
    </button>
  );
}

export function CollabDialog({ onClose }: { onClose: () => void }) {
  const ctx = useContext(CollabContext)!;
  const c = ctx.collab;
  useCollabState(c);
  const [name, setName] = useState(savedName());
  const link = c ? `${location.origin}${labHref()}?room=${c.room}` : '';
  return (
    <Dialog title="Совместная доска" onClose={onClose}>
      <label className="lab-form">
        <span>Как вас подписать на доске</span>
        <input
          value={name}
          maxLength={30}
          onChange={(e) => {
            setName(e.target.value);
            try {
              localStorage.setItem(NAME_KEY, e.target.value);
            } catch {
              /* не сохранится — не беда */
            }
          }}
          placeholder="Например, Наталья Викторовна"
        />
      </label>
      {!c ? (
        <>
          <p>Отправьте ученику ссылку — вы оба будете писать и двигать объекты на одной доске одновременно, видя курсоры друг друга.</p>
          <button type="button" className="lab-btn" onClick={() => void ctx.start()}>
            Начать совместную работу
          </button>
        </>
      ) : (
        <>
          <div className="lab-copy">
            <label>
              <span>Ссылка для ученика</span>
              <input readOnly value={link} onFocus={(e) => e.target.select()} />
            </label>
            <button type="button" className="lab-btn" onClick={() => void navigator.clipboard?.writeText(link)}>
              Копировать
            </button>
          </div>
          <p>
            {c.status === 'online' ? 'Подключено.' : c.status === 'connecting' ? 'Подключаюсь…' : 'Нет связи с сервером.'} На доске:{' '}
            {[name || 'вы', ...[...c.peers.values()].map((p) => p.name)].join(', ')}
          </p>
          <button type="button" className="lab-btn lab-btn--ghost" onClick={() => { ctx.stop(); onClose(); }}>
            Выйти из совместной работы
          </button>
        </>
      )}
    </Dialog>
  );
}
