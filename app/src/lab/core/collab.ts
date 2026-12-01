'use client';

import { LC } from './colors';

import type { RealtimeChannel } from '@supabase/supabase-js';
import { getClient } from '@/lib/auth/client';
import { migrateItem, serializeBoard } from './board';
import { isImageRef } from './images';
import { newId } from './ids';
import type { LabStore } from './store';
import type { Item } from './types';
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
  /** Картинки, чьи байты уже разосланы: дальше (перенос, поворот) уходит только короткая ссылка. */
  private sentImages = new Set<string>();
  /** Уже были на связи: повторное подключение сливает доски, а не заменяет свою чужой. */
  private wasOnline = false;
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
    ch.on('broadcast', { event: 'state' }, ({ payload }) => this.onState(payload as StateMsg));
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
        // Связь вернулась после обрыва (телефон уснул, пропала сеть): за это время изменения терялись в обе
        // стороны. Просим доску заново и сливаем её со своей (onState), а своё — рассылаем целиком.
        if (this.wasOnline) {
          this.hadState = false;
          this.rejoined = true;
          this.synced.clear();
          this.seen.clear();
          this.sentImages.clear();
          this.joinedAt = Date.now();
          if (this.timer === null) this.timer = window.setTimeout(() => this.flush(), 400);
        }
        this.wasOnline = true;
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
    if (changed) {
      const out = serializeBoard({ ...board, items: changed }).items;
      for (let k = 0; k < out.length; k++) {
        let i = out[k]!;
        // Байты картинки — один раз; при следующих изменениях того же объекта хватит ссылки
        const ref = changed[k]!.type === 'image' ? changed[k]!.props.src : null;
        if (isImageRef(ref)) {
          if (this.sentImages.has(ref)) i = { ...i, props: { ...i.props, src: ref } };
          else this.sentImages.add(ref);
        }
        const j = JSON.stringify(i);
        if (this.synced.get(i.id) !== j) {
          upsert.push(i);
          this.synced.set(i.id, j);
        }
      }
    }
    const remove = [...this.synced.keys()].filter((id) => !ids.has(id));
    remove.forEach((id) => {
      this.synced.delete(id);
      this.seen.delete(id);
    });
    // Большое изменение (вставили много объектов, вернулась связь) — несколькими сообщениями: у сервера есть потолок размера
    const parts = batches(upsert);
    if (!parts.length && remove.length) parts.push([]);
    parts.forEach((part, k) => void this.channel?.send({ type: 'broadcast', event: 'ops', payload: { from: this.me, upsert: part, remove: k === 0 ? remove : [] } satisfies Ops }));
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
    // У новичка наших картинок нет: следующие изменения снова повезут байты
    this.sentImages.clear();
    if (m.since < this.joinedAt) return; // новичок — я, а не он
    const older = [...this.peers.keys()].filter((id) => id !== m.from);
    // Отвечает тот, у кого id меньше среди старожилов: без договорённостей, детерминированно
    if (older.some((id) => id < this.me)) return;
    // Доска новичку — частями: большая доска или доска с картинками одним сообщением не пролезет
    const board = serializeBoard(this.store.getState().board);
    const parts = batches(board.items);
    if (!parts.length) parts.push([]);
    parts.forEach((items, k) => void this.channel?.send({ type: 'broadcast', event: 'state', payload: { to: m.from, title: board.title, part: k, parts: parts.length, items } satisfies StateMsg }));
  }

  private rejoined = false;
  /** Части доски от старожила: собираем все и только потом применяем. */
  private stateParts: { from: number; got: Map<number, unknown[]> } | null = null;
  private onState(m: StateMsg) {
    if (m.to !== this.me || this.hadState) return;
    if (!this.stateParts || this.stateParts.from !== m.parts) this.stateParts = { from: m.parts, got: new Map() };
    this.stateParts.got.set(m.part, m.items);
    if (this.stateParts.got.size < m.parts) return;
    const raw = [...this.stateParts.got.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, v]) => v);
    this.stateParts = null;
    this.hadState = true;
    const items = raw.map(migrateItem).filter((i): i is Item => i !== null);
    if (this.rejoined) {
      // После обрыва: чужое добавляем к своему, своё не теряем (оно уйдёт остальным обычной рассылкой)
      this.rejoined = false;
      const mine = new Set(this.store.getState().board.items.map((i) => i.id));
      this.store.applyRemote(items.filter((i) => !mine.has(i.id)), []);
      return;
    }
    const got = new Set(items.map((i) => i.id));
    this.store.applyRemote(items, this.store.getState().board.items.map((i) => i.id).filter((id) => !got.has(id)), m.title);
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

/** Не больше ~180 тыс. знаков JSON на сообщение; один большой объект (картинка) едет отдельным сообщением. */
const LIMIT = 180_000;
function batches<T>(items: readonly T[]): T[][] {
  const out: T[][] = [];
  let cur: T[] = [];
  let size = 0;
  for (const i of items) {
    const n = JSON.stringify(i).length;
    if (cur.length && size + n > LIMIT) {
      out.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(i);
    size += n;
  }
  if (cur.length) out.push(cur);
  return out;
}

interface StateMsg {
  to: string;
  title: string;
  part: number;
  parts: number;
  items: unknown[];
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
