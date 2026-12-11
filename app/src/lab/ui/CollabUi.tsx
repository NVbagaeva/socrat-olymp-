'use client';

import { LC } from '../core/colors';

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore , type ReactNode } from 'react';
import { Collab, markHost, randomRoom, type Peer, type Role } from '../core/collab';
import { Icon } from './icons';
import { useLab, useStore } from '../core/useLab';
import { pageId } from '../core/pages';
import { labHref } from '../paths';
import { Dialog } from './Dialogs';
import { StrokeArt } from './StrokeArt';

export const CollabContext = createContext<{ collab: Collab | null; start: (room?: string) => Promise<void>; stop: () => void } | null>(null);

const NAME_KEY = 'lab:name';

/** Комната из адреса (?room=…); null — нет или код не похож на код комнаты. */
export function roomFromUrl(): string | null {
  const room = new URLSearchParams(location.search).get('room');
  return room && /^[a-z0-9]{4,32}$/i.test(room) ? room : null;
}
function savedName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * Комната из ?room=… и кнопка «Вместе». В комнату входим, когда доска
 * загружена (ready): иначе своя доска из браузера, догрузившись позже,
 * затёрла бы доску, которую прислала комната.
 */
export function useCollabProvider(ready: boolean) {
  const store = useStore();
  const [collab, setCollab] = useState<Collab | null>(null);
  /** Текущее подключение — и вне рендера: повторный вызов start (двойной эффект, второй тап) не плодит второе. */
  const cur = useRef<Collab | null>(null);
  const start = async (room?: string) => {
    const id = room ?? randomRoom();
    if (cur.current?.room === id) return;
    // Кто начал совместную работу — ведущий: решает, кто пишет, и может вести всех за собой
    if (!room) markHost(id);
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
  const entered = useRef(false);
  useEffect(() => {
    if (!ready || entered.current) return;
    entered.current = true;
    const room = roomFromUrl();
    if (room) void start(room);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- один раз, когда доска загружена
  }, [ready]);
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
    () =>
      c
        ? `${c.status}|${c.myRole}|${JSON.stringify(c.policy)}|${c.following}|${[...c.peers.values()].map((p) => p.id + (p.host ? '*' : '') + p.name + (p.cursor?.x ?? '') + (p.cursor?.y ?? '') + (p.ink?.pts.length ?? 0)).join(',')}`
        : 'none',
    () => 'none',
  );
}

/** Курсоры и недорисованные штрихи других участников (мировые координаты). */
export function PeersLayer() {
  const ctx = useContext(CollabContext);
  const c = ctx?.collab ?? null;
  const page = useLab((s) => pageId(s.board));
  useCollabState(c);
  if (!c) return null;
  return (
    <g data-ui="peers" pointerEvents="none">
      {[...c.peers.values()].filter((p) => !p.page || p.page === page).map((p: Peer) => (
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

/** Верхняя строка над холстом: значок совместной работы, «Вернуться к учителю» и то, что передали (children). */
export function CollabBadge({ onOpen, children }: { onOpen: () => void; children?: ReactNode }) {
  const ctx = useContext(CollabContext);
  const c = ctx?.collab ?? null;
  useCollabState(c);
  if (!c) return <div className="lab-collab-top">{children}</div>;
  const host = c.hostPeer;
  return (
    <div className="lab-collab-top">
      <button type="button" className="lab-collab-badge" data-status={c.status} onClick={onOpen}>
        <span className="lab-collab-dot" aria-hidden="true" />
        {c.status === 'online' ? `Вместе: ${c.peers.size + 1}` : c.status === 'connecting' ? 'Подключаюсь…' : 'Нет связи'}
        {c.status === 'online' && c.myRole === 'view' && <span className="lab-collab-role"> · смотрю</span>}
      </button>
      {c.detached && host && (
        <button type="button" className="lab-collab-follow" onClick={() => c.follow()}>
          <Icon name="follow" size={16} />
          Вернуться к учителю
        </button>
      )}
      {children}
    </div>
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
          <p>Отправьте ученику ссылку — вы оба будете писать и двигать объекты на одной доске одновременно, видя курсоры друг друга. Вы — ведущий: можете разрешить ученикам только смотреть и вести их за собой по доске.</p>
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
          {c.host ? <HostControls c={c} /> : <GuestInfo c={c} />}
          <button type="button" className="lab-btn lab-btn--ghost" onClick={() => { ctx.stop(); onClose(); }}>
            Выйти из совместной работы
          </button>
        </>
      )}
    </Dialog>
  );
}

function RoleSwitch({ value, onChange, label }: { value: Role; onChange: (r: Role) => void; label: string }) {
  return (
    <span className="lab-roleseg" role="group" aria-label={label}>
      <button type="button" aria-pressed={value === 'write'} onClick={() => onChange('write')}>
        пишет
      </button>
      <button type="button" aria-pressed={value === 'view'} onClick={() => onChange('view')}>
        смотрит
      </button>
    </span>
  );
}

/** Ведущий: кто пишет, кто смотрит; «все за мной». */
function HostControls({ c }: { c: Collab }) {
  const peers = [...c.peers.values()];
  return (
    <>
      <fieldset className="lab-radio">
        <legend>Ученики на доске</legend>
        <label>
          <input type="radio" checked={c.policy.all === 'write'} onChange={() => c.setPolicy({ all: 'write' })} /> могут писать
        </label>
        <label>
          <input type="radio" checked={c.policy.all === 'view'} onChange={() => c.setPolicy({ all: 'view' })} /> только смотрят (указкой показывать можно)
        </label>
      </fieldset>
      {peers.length > 0 && (
        <ul className="lab-roles" aria-label="Участники">
          {peers.map((p) => (
            <li key={p.id}>
              <span className="lab-roles__who">
                <span className="lab-roles__dot" style={{ background: p.color }} aria-hidden="true" />
                {p.name}
              </span>
              <RoleSwitch label={`Роль: ${p.name}`} value={c.roleOf(p.id)} onChange={(r) => c.setPolicy({ per: { [p.id]: r } })} />
            </li>
          ))}
        </ul>
      )}
      <label className="lab-check">
        <input type="checkbox" checked={c.policy.follow} onChange={(e) => c.setPolicy({ follow: e.target.checked })} />
        <span>Все смотрят туда же, куда я: ученики видят ту часть доски, что у вас на экране</span>
      </label>
      <label className="lab-check">
        <input type="checkbox" checked={c.policy.zoomLock} onChange={(e) => c.setPolicy({ zoomLock: e.target.checked })} />
        <span>Закрепить масштаб всем: у учеников щипок только двигает доску, масштаб не сбивается при письме</span>
      </label>
      <label className="lab-check">
        <input type="checkbox" checked={c.policy.rotate} onChange={(e) => c.setPolicy({ rotate: e.target.checked })} />
        <span>Ученики вращают 3D-фигуры для всех. Выключено — ученик крутит фигуру только у себя, а у всех она стоит так, как повернули вы</span>
      </label>
    </>
  );
}

function GuestInfo({ c }: { c: Collab }) {
  const host = c.hostPeer;
  if (!host) return null;
  return (
    <p>
      Ведущий — {host.name}. {c.myRole === 'view' ? 'Сейчас вы только смотрите; указкой показывать можно.' : 'Вы можете писать на доске.'}
      {c.policy.follow && (c.following ? ' Вы видите то же, что учитель.' : ' Вы смотрите доску сами.')}
    </p>
  );
}
