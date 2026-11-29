'use client';

import { LC } from './colors';

import type { RealtimeChannel } from '@supabase/supabase-js';
import { getClient } from '@/lib/auth/client';
import { migrateItem, serializeBoard } from './board';
import { newId } from './ids';
import type { LabStore } from './store';
import type { Board, Item } from './types';
import type { P2 } from '../math/vec';

/**
 * Совместная доска через Supabase Realtime (канал broadcast + presence).
 * Комната — ?room=… в адресе. Каждый участник рассылает изменённые
 * объекты (последняя запись побеждает), новичку доску присылает тот,
 * кто в комнате дольше всех. Штрих, который ещё рисуют, и курсоры
 * идут отдельными лёгкими событиями.
 */
export interface Peer {
  id: string;
  name: string;
  color: string;
  cursor?: P2;
  /** Штрих в процессе (мировые координаты). */
  ink?: { pts: [number, number, number][]; color: string; width: number; marker: boolean };
}

const COLORS = [LC.red, LC.green, LC.violet, LC.amber, LC.teal, LC.pink];
export const randomRoom = () => newId().slice(-10);

export class Collab {
  readonly me = newId();
  readonly color = COLORS[Math.floor(Math.random() * COLORS.length)]!;
  peers = new Map<string, Peer>();
  status: 'connecting' | 'online' | 'offline' = 'connecting';
  private channel: RealtimeChannel | null = null;
  private synced = new Map<string, string>(); // id → JSON последней разосланной версии
  /** id → объект, уже сверенный с synced: неизменившиеся объекты (в том числе картинки на мегабайты) заново в JSON не переводятся. */
  private seen = new Map<string, Item>();
  private joinedAt = Date.now();
  private unsub: (() => void) | null = null;
  private timer: number | null = null;
  private listeners = new Set<() => void>();
  private hadState = false;

  constructor(
    private store: LabStore,
    readonly room: string,
    readonly name: string,
  ) {}

  onChange(l: () => void) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
  private emit() {
    this.listeners.forEach((l) => l());
  }

  async connect() {
    let sb;
    try {
      sb = await getClient();
    } catch {
      this.status = 'offline';
      this.emit();
      throw new Error('Совместная работа на этой сборке сайта выключена');
    }
    const ch = sb.channel(`lab:${this.room}`, { config: { broadcast: { self: false, ack: false }, presence: { key: this.me } } });
    this.channel = ch;
    ch.on('broadcast', { event: 'ops' }, ({ payload }) => this.applyOps(payload as Ops));
    ch.on('broadcast', { event: 'hello' }, ({ payload }) => this.onHello(payload as { from: string; since: number }));
    ch.on('broadcast', { event: 'state' }, ({ payload }) => this.onState(payload as { to: string; board: Board }));
    ch.on('broadcast', { event: 'live' }, ({ payload }) => this.onLive(payload as LiveMsg));
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState<{ name: string; color: string }>();
      const next = new Map<string, Peer>();
      for (const [id, metas] of Object.entries(st)) {
        if (id === this.me) continue;
        const m = metas[0];
        if (m) next.set(id, { ...(this.peers.get(id) ?? {}), id, name: m.name, color: m.color });
      }
      this.peers = next;
      this.emit();
    });
    ch.subscribe(async (s) => {
      if (s === 'SUBSCRIBED') {
        this.status = 'online';
        await ch.track({ name: this.name, color: this.color });
        void ch.send({ type: 'broadcast', event: 'hello', payload: { from: this.me, since: this.joinedAt } });
        this.emit();
      } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
        this.status = 'offline';
        this.emit();
      }
    });
    // Все текущие объекты считаются разосланными; дальше рассылаем изменения.
    this.markSynced(this.store.getState().board.items);
    let last = this.store.getState().board.items;
    this.unsub = this.store.subscribe(() => {
      const items = this.store.getState().board.items;
      if (items === last) return;
      last = items;
      if (this.timer === null) this.timer = window.setTimeout(() => this.flush(), 40);
    });
  }

  disconnect() {
    this.unsub?.();
    if (this.timer !== null) window.clearTimeout(this.timer);
    void this.channel?.unsubscribe();
    this.channel = null;
    this.status = 'offline';
    this.emit();
  }

  private markSynced(items: readonly Item[]) {
    for (const i of items) this.synced.set(i.id, JSON.stringify(i));
  }

  /** Разослать то, что изменилось с последней рассылки. */
  private flush() {
    this.timer = null;
    const board = this.store.getState().board;
    const upsert: Item[] = [];
    const ids = new Set<string>();
    let changed: Item[] | null = null;
    for (const i of board.items) {
      ids.add(i.id);
      if (this.seen.get(i.id) === i) continue;
      this.seen.set(i.id, i);
      (changed ??= []).push(i);
    }
    if (changed)
      for (const i of serializeBoard({ ...board, items: changed }).items) {
        const j = JSON.stringify(i);
        if (this.synced.get(i.id) !== j) {
          upsert.push(i);
          this.synced.set(i.id, j);
        }
      }
    const remove = [...this.synced.keys()].filter((id) => !ids.has(id));
    remove.forEach((id) => {
      this.synced.delete(id);
      this.seen.delete(id);
    });
    if (upsert.length || remove.length) void this.channel?.send({ type: 'broadcast', event: 'ops', payload: { from: this.me, upsert, remove } satisfies Ops });
  }

  private applyOps(ops: Ops) {
    const items = ops.upsert.map(migrateItem).filter((i): i is Item => i !== null);
    this.markSynced(items);
    ops.remove.forEach((id) => this.synced.delete(id));
    this.store.applyRemote(items, ops.remove);
    const p = this.peers.get(ops.from);
    if (p?.ink) {
      p.ink = undefined;
      this.emit();
    }
  }

  /** Новичок здоровается — доску присылает самый «старый» участник. */
  private onHello(m: { from: string; since: number }) {
    if (m.since < this.joinedAt) return; // новичок — я, а не он
    const older = [...this.peers.keys()].filter((id) => id !== m.from);
    // Отвечает тот, у кого id меньше среди старожилов: без договорённостей, детерминированно
    if (older.some((id) => id < this.me)) return;
    void this.channel?.send({ type: 'broadcast', event: 'state', payload: { to: m.from, board: serializeBoard(this.store.getState().board) } });
  }

  private onState(m: { to: string; board: Board }) {
    if (m.to !== this.me || this.hadState) return;
    this.hadState = true;
    const items = m.board.items.map(migrateItem).filter((i): i is Item => i !== null);
    this.store.applyRemote(items, this.store.getState().board.items.map((i) => i.id).filter((id) => !items.some((x) => x.id === id)), m.board.title);
    this.markSynced(items);
  }

  /* ── Курсоры и штрих в процессе ── */
  private lastLive = 0;
  sendLive(msg: Omit<LiveMsg, 'from'>) {
    const now = performance.now();
    if (now - this.lastLive < 33 && !msg.end) return;
    this.lastLive = now;
    void this.channel?.send({ type: 'broadcast', event: 'live', payload: { ...msg, from: this.me } });
  }
  private onLive(m: LiveMsg) {
    const p = this.peers.get(m.from);
    if (!p) return;
    if (m.cursor) p.cursor = m.cursor;
    p.ink = m.end ? undefined : (m.ink ?? p.ink);
    this.emit();
  }
}

interface Ops {
  from: string;
  upsert: Item[];
  remove: string[];
}
export interface LiveMsg {
  from: string;
  cursor?: P2;
  ink?: Peer['ink'];
  end?: boolean;
}
