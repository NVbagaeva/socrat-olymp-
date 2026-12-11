'use client';

import { LC } from './colors';

import type { RealtimeChannel } from '@supabase/supabase-js';
import { getClient } from '@/lib/auth/client';
import { migrateItem, serializeBoard } from './board';
import { getTool } from './registry';
import { isImageRef } from './images';
import { newId } from './ids';
import type { LabStore } from './store';
import type { Item, Viewport } from './types';
import { lasers } from './laser';
import { pageId, pageList } from './pages';
import { zadatVrashchenie } from './vrashchenie';
import type { P2 } from '../math/vec';

/**
 * Совместная доска через Supabase Realtime (канал broadcast + presence).
 * Комната — ?room=… в адресе. Каждый участник рассылает изменённые
 * объекты (последняя запись побеждает), новичку доску присылает тот,
 * кто в комнате дольше всех. Штрих, который ещё рисуют, и курсоры
 * идут отдельными лёгкими событиями.
 *
 * Роли. Кто начал совместную работу — ведущий (учитель): это помнит его
 * браузер (lab:host:<комната>). Ведущий решает, кто пишет, а кто только
 * смотрит, и может вести всех за собой по доске. Правила (Policy) он
 * рассылает всем; изменения от «смотрящих» участники не принимают, даже
 * если чужой браузер их всё-таки прислал. Защиты от подделки ведущего нет:
 * комната — случайный код, а доска не секретная.
 */
export type Role = 'write' | 'view';
export interface Policy {
  /** Роль по умолчанию для всех, кроме ведущего. */
  all: Role;
  /** Роли отдельных участников (по id подключения). */
  per: Record<string, Role>;
  /** Все смотрят туда же, куда ведущий. */
  follow: boolean;
  /** Ведущий закрепил масштаб всем: щипок у учеников только двигает доску. */
  zoomLock: boolean;
  /** Ученики вращают 3D-фигуры для всех. Выключено — каждый крутит у себя (core/vrashchenie.ts). */
  rotate: boolean;
}
export const OPEN_POLICY: Policy = { all: 'write', per: {}, follow: false, zoomLock: false, rotate: false };

const hostKey = (room: string) => `lab:host:${room}`;
/** Этот браузер — ведущий комнаты (и правила, которые он задал). */
export function savedHost(room: string): Policy | null {
  try {
    const raw = localStorage.getItem(hostKey(room));
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Policy>;
    return { all: p.all === 'view' ? 'view' : 'write', per: {}, follow: p.follow === true, zoomLock: p.zoomLock === true, rotate: p.rotate === true };
  } catch {
    return null;
  }
}
function saveHost(room: string, p: Policy) {
  try {
    // Роли отдельных участников не храним: после перезагрузки у них новые id
    localStorage.setItem(hostKey(room), JSON.stringify({ all: p.all, follow: p.follow, zoomLock: p.zoomLock, rotate: p.rotate }));
  } catch {
    /* не сохранится — не беда */
  }
}
/**
 * Комната, в которой сделано автосохранение доски браузера (нет — доска
 * не из комнаты). Ученик открыл ссылку на другую комнату — его прошлая
 * доска туда не загружается: иначе он увидел бы её вместо доски учителя,
 * а придя в комнату первым, разослал бы её всем.
 */
const AUTOSAVE_ROOM_KEY = 'lab:autosave:room';
export function autosaveRoom(): string | null {
  try {
    return localStorage.getItem(AUTOSAVE_ROOM_KEY);
  } catch {
    return null;
  }
}
export function setAutosaveRoom(room: string | null) {
  try {
    if (room) localStorage.setItem(AUTOSAVE_ROOM_KEY, room);
    else localStorage.removeItem(AUTOSAVE_ROOM_KEY);
  } catch {
    /* приватный режим */
  }
}
/** Своя доска из браузера годится для этой комнаты: ведущий, та же комната или комнаты нет. */
export function autosaveFitsRoom(room: string | null): boolean {
  return room === null || savedHost(room) !== null || autosaveRoom() === room;
}

export function markHost(room: string) {
  saveHost(room, OPEN_POLICY);
}

export interface Peer {
  id: string;
  name: string;
  color: string;
  host?: boolean;
  cursor?: P2;
  /** На какой странице участник (курсор и штрих видны только на той же). */
  page?: string;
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
  /** Я ведущий этой комнаты. */
  readonly host: boolean;
  /** Правила комнаты: у ведущего — свои, у остальных — присланные ведущим. */
  policy: Policy = OPEN_POLICY;
  /** От кого пришли правила (id ведущего). */
  private policyFrom: string | null = null;
  /** Правила, пришедшие раньше, чем стало видно, что отправитель — ведущий. */
  private pendingPolicy: { from: string; policy: Policy } | null = null;
  /** Ведущий включил «за мной», а я сам сдвинул доску — больше не веду. */
  following = true;
  /** Вид, который поставили мы сами по ведущему (свой сдвиг от него отличаем). */
  private appliedVp: Viewport | null = null;
  /** Последний вид ведущего: «Вернуться к учителю» ставит его сразу. */
  private hostView: ViewMsg | null = null;
  /** readOnly поставили мы (роль «смотрит»), а не ссылка «только посмотреть». */
  private lockedByUs = false;
  private channel: RealtimeChannel | null = null;
  private synced = new Map<string, string>(); // id → JSON последней разосланной версии
  /** id → страница объекта: пропажу объекта считаем удалением только на открытой странице. */
  private syncedPage = new Map<string, string>();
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
  ) {
    const mine = savedHost(room);
    this.host = !!mine;
    if (mine) this.policy = mine;
    this.syncRotate();
  }

  /** Кто вращает 3D-фигуры для всех — по правилам комнаты и моей роли. */
  private syncRotate() {
    zadatVrashchenie({ vKomnate: true, vedushchiy: this.host, uchenikiVrashchayut: this.policy.rotate });
  }

  /* ── Роли ── */

  roleOf(id: string): Role {
    if (id === this.me) return this.myRole;
    if (this.peers.get(id)?.host) return 'write';
    return this.policy.per[id] ?? this.policy.all;
  }
  get myRole(): Role {
    if (this.host) return 'write';
    return this.policy.per[this.me] ?? this.policy.all;
  }
  /** Ведущий в комнате (не я). */
  get hostPeer(): Peer | null {
    for (const p of this.peers.values()) if (p.host) return p;
    return null;
  }

  /** Ведущий меняет правила — и рассылает их. */
  setPolicy(patch: Partial<Policy>) {
    if (!this.host) return;
    this.policy = { ...this.policy, ...patch, per: { ...this.policy.per, ...(patch.per ?? {}) } };
    // «Всем писать/смотреть» снимает отдельные исключения: иначе переключатель «для всех» ничего бы не менял
    if (patch.all && !patch.per) this.policy.per = {};
    saveHost(this.room, this.policy);
    this.syncRotate();
    this.sendPolicy();
    if (patch.follow) this.sendView(true);
    this.emit();
  }
  private sendPolicy() {
    if (this.host) void this.channel?.send({ type: 'broadcast', event: 'policy', payload: { from: this.me, policy: this.policy } satisfies PolicyMsg });
  }
  private onPolicy(m: PolicyMsg) {
    if (this.host) return;
    if (!this.peers.get(m.from)?.host) {
      // Отправитель ещё не появился в списке участников — разберёмся при следующем обновлении списка
      this.pendingPolicy = { from: m.from, policy: m.policy };
      return;
    }
    this.applyPolicy(m.from, m.policy);
  }
  private applyPolicy(from: string, policy: Policy) {
    const was = this.myRole;
    const wasFollow = this.policy.follow;
    const wasLock = this.policy.zoomLock;
    this.policy = { all: policy.all === 'view' ? 'view' : 'write', per: policy.per && typeof policy.per === 'object' ? policy.per : {}, follow: policy.follow === true, zoomLock: policy.zoomLock === true, rotate: policy.rotate === true };
    this.store.setZoomLockHost(this.policy.zoomLock);
    this.syncRotate();
    if (this.policy.zoomLock !== wasLock) this.store.toast(this.policy.zoomLock ? 'Учитель закрепил масштаб: двумя пальцами доска только двигается' : 'Масштаб снова меняется щипком');
    this.policyFrom = from;
    const now = this.myRole;
    if (now !== was || (now === 'view' && !this.store.getState().readOnly)) this.lockRole(now, was !== now);
    if (this.policy.follow && !wasFollow) {
      this.following = true;
      if (this.hostView) this.applyView(this.hostView);
      this.store.toast('Учитель ведёт доску: вы видите то же, что он');
    }
    this.emit();
  }
  private lockRole(role: Role, say: boolean) {
    const s = this.store.getState();
    if (role === 'view') {
      if (!s.readOnly) {
        this.lockedByUs = true;
        this.store.setReadOnly(true);
        this.store.setMode(s.mode === 'laser' ? 'laser' : 'select');
      }
      if (say) this.store.toast('Учитель включил режим «только смотреть». Указка работает');
    } else {
      if (this.lockedByUs) this.store.setReadOnly(false);
      this.lockedByUs = false;
      if (say) this.store.toast('Можно писать на доске');
    }
  }

  /* ── «Все смотрят туда же, куда я» ── */

  private lastView = 0;
  private viewTimer: number | null = null;
  /** Ведущий рассылает видимую часть доски (мировые координаты). */
  private sendView(now = false) {
    // Идёт выгрузка PDF по страницам — листание не для учеников
    if (!this.host || !this.policy.follow || this.store.getState().renderAll) return;
    const wait = 80 - (performance.now() - this.lastView);
    if (!now && wait > 0) {
      if (this.viewTimer === null) this.viewTimer = window.setTimeout(() => {
        this.viewTimer = null;
        this.sendView(true);
      }, wait);
      return;
    }
    this.lastView = performance.now();
    const { board, screen } = this.store.getState();
    const vp = board.viewport;
    const w = screen.w / vp.zoom;
    const h = screen.h / vp.zoom;
    void this.channel?.send({ type: 'broadcast', event: 'view', payload: { from: this.me, page: pageId(board), cx: -vp.x / vp.zoom + w / 2, cy: -vp.y / vp.zoom + h / 2, w, h } satisfies ViewMsg });
  }
  private onView(m: ViewMsg) {
    if (this.host || m.from !== this.policyFrom) return;
    this.hostView = m;
    if (!this.policy.follow || !this.following) return;
    // Ученик пишет — вид учителя ждёт конца штриха: иначе доска уезжает из-под пера
    if (this.store.inking) {
      this.viewLater = m;
      return;
    }
    this.applyView(m);
  }
  /** Вид учителя, пришедший посреди штриха. */
  private viewLater: ViewMsg | null = null;
  private offInk: (() => void) | null = null;
  /** Показать у себя то же, что видит ведущий: его видимая часть целиком влезает в мой экран. */
  private applyView(m: ViewMsg) {
    // Учитель на другой странице — сначала туда
    if (m.page && m.page !== pageId(this.store.getState().board)) {
      if (!pageList(this.store.getState().board).some((p) => p.id === m.page)) this.store.remotePage(m.page, pageId(this.store.getState().board));
      this.store.goPage(m.page);
    }
    const { screen } = this.store.getState();
    if (!(m.w > 0 && m.h > 0)) return;
    const zoom = Math.min(8, Math.max(0.05, Math.min(screen.w / m.w, screen.h / m.h)));
    const vp = { x: screen.w / 2 - m.cx * zoom, y: screen.h / 2 - m.cy * zoom, zoom };
    this.appliedVp = vp;
    this.store.setViewport(vp);
  }
  /** «Вернуться к учителю». */
  follow() {
    this.following = true;
    if (this.hostView) this.applyView(this.hostView);
    this.emit();
  }
  /** Учитель ведёт, а я смотрю сам — показать кнопку «Вернуться». */
  get detached() {
    return !this.host && this.policy.follow && !this.following && !!this.policyFrom;
  }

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
    ch.on('broadcast', { event: 'policy' }, ({ payload }) => this.onPolicy(payload as PolicyMsg));
    ch.on('broadcast', { event: 'view' }, ({ payload }) => this.onView(payload as ViewMsg));
    ch.on('broadcast', { event: 'page' }, ({ payload }) => this.onPage(payload as PageMsg));
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState<{ name: string; color: string; host?: boolean }>();
      const next = new Map<string, Peer>();
      for (const [id, metas] of Object.entries(st)) {
        if (id === this.me) continue;
        const m = metas[0];
        if (m) next.set(id, { ...(this.peers.get(id) ?? {}), id, name: m.name, color: m.color, host: m.host === true });
      }
      this.peers = next;
      const pend = this.pendingPolicy;
      if (pend && next.get(pend.from)?.host) {
        this.pendingPolicy = null;
        this.applyPolicy(pend.from, pend.policy);
      }
      // Ведущий ушёл — правила остаются, но вести за собой больше некому
      if (this.policyFrom && !next.has(this.policyFrom) && (this.policy.follow || this.policy.zoomLock)) {
        this.policy = { ...this.policy, follow: false, zoomLock: false };
        this.store.setZoomLockHost(false);
      }
      this.emit();
    });
    ch.subscribe(async (s) => {
      if (s === 'SUBSCRIBED') {
        this.status = 'online';
        await ch.track({ name: this.name, color: this.color, host: this.host });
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
        } else if (this.host) {
          // Ведущий пришёл в комнату, где уже кто-то есть (ученик открыл ссылку раньше, учитель обновил
          // страницу): его доска не заменяется присланной, а сливается с ней (onState, как после обрыва),
          // и своё он рассылает целиком — ученики получают доску учителя.
          this.rejoined = true;
          this.synced.clear();
          this.seen.clear();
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
    for (const p of pageList(this.store.getState().board)) this.markSynced(p.items, p.id);
    let last = this.store.getState().board.items;
    let lastVp = this.store.getState().board.viewport;
    let lastScreen = this.store.getState().screen;
    let lastPage = pageId(this.store.getState().board);
    // Страницу добавили или убрали у себя — сообщить остальным
    this.store.pageOp = (op) => {
      if (this.myRole === 'view') return;
      void this.channel?.send({ type: 'broadcast', event: 'page', payload: { from: this.me, ...op } satisfies PageMsg });
    };
    // Штрих закончился — показать вид учителя, пришедший, пока ученик писал
    this.offInk?.();
    this.offInk = this.store.onInkEnd(() => {
      const m = this.viewLater;
      this.viewLater = null;
      if (m && this.policy.follow && this.following) this.applyView(m);
    });
    this.unsub = this.store.subscribe(() => {
      const st = this.store.getState();
      const vp = st.board.viewport;
      const page = pageId(st.board);
      if (vp !== lastVp || st.screen !== lastScreen || page !== lastPage) {
        const resized = st.screen !== lastScreen || page !== lastPage;
        lastVp = vp;
        lastScreen = st.screen;
        lastPage = page;
        if (this.host) this.sendView();
        else if (this.policy.follow && this.following && this.appliedVp && !st.renderAll) {
          // Повернули телефон — заново вписать вид учителя; сам сдвинул или приблизил доску — дальше смотрю сам
          if (resized) {
            if (this.hostView) this.applyView(this.hostView);
          } else if (vp !== this.appliedVp) {
            this.following = false;
            this.emit();
          }
        }
      }
      const items = st.board.items;
      if (items === last) return;
      last = items;
      if (this.timer === null) this.timer = window.setTimeout(() => this.flush(), 40);
    });
  }

  disconnect() {
    this.unsub?.();
    this.offInk?.();
    this.offInk = null;
    this.viewLater = null;
    this.store.setZoomLockHost(false);
    zadatVrashchenie({ vKomnate: false, vedushchiy: false, uchenikiVrashchayut: true });
    this.store.pageOp = null;
    if (this.timer !== null) window.clearTimeout(this.timer);
    if (this.viewTimer !== null) window.clearTimeout(this.viewTimer);
    // Вышли из комнаты — запрет «только смотреть» больше не действует
    if (this.lockedByUs) this.store.setReadOnly(false);
    this.lockedByUs = false;
    void this.channel?.unsubscribe();
    this.channel = null;
    this.status = 'offline';
    this.emit();
  }

  private markSynced(items: readonly Item[], page = pageId(this.store.getState().board)) {
    for (const i of items) {
      this.synced.set(i.id, JSON.stringify(i));
      this.syncedPage.set(i.id, page);
    }
  }

  /** Разослать то, что изменилось с последней рассылки. */
  private flush() {
    this.timer = null;
    // «Смотрящий» ничего не рассылает (и остальные его изменения всё равно не примут)
    if (this.myRole === 'view') return;
    const board = this.store.getState().board;
    const page = pageId(board);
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
          this.syncedPage.set(i.id, page);
        }
      }
    }
    // Удалены — только объекты открытой страницы: объекты других страниц просто не на экране
    const remove = [...this.synced.keys()].filter((id) => !ids.has(id) && (this.syncedPage.get(id) ?? page) === page);
    remove.forEach((id) => {
      this.synced.delete(id);
      this.syncedPage.delete(id);
      this.seen.delete(id);
    });
    // Большое изменение (вставили много объектов, вернулась связь) — несколькими сообщениями: у сервера есть потолок размера
    const parts = batches(upsert);
    if (!parts.length && remove.length) parts.push([]);
    parts.forEach((part, k) => void this.channel?.send({ type: 'broadcast', event: 'ops', payload: { from: this.me, page, upsert: part, remove: k === 0 ? remove : [] } satisfies Ops }));
  }

  private applyOps(ops: Ops) {
    if (this.roleOf(ops.from) === 'view') return;
    let items = ops.upsert.map(migrateItem).filter((i): i is Item => i !== null);
    // Не от ведущего — объекты сами решают, что из изменения принять (ToolDef.fromGuest)
    if (this.peers.get(ops.from)?.host !== true) {
      const mine = new Map(this.store.getState().board.items.map((i) => [i.id, i]));
      items = items.map((i) => getTool(i.type)?.fromGuest?.(i, mine.get(i.id)) ?? i);
    }
    const page = ops.page ?? pageId(this.store.getState().board);
    this.markSynced(items, page);
    ops.remove.forEach((id) => {
      this.synced.delete(id);
      this.syncedPage.delete(id);
    });
    this.store.applyRemote(items, ops.remove, undefined, page);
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
    // Новичку — правила комнаты и вид ведущего
    if (this.host) {
      this.sendPolicy();
      this.sendView(true);
    }
    if (m.since < this.joinedAt) return; // новичок — я, а не он
    const older = [...this.peers.keys()].filter((id) => id !== m.from);
    // Отвечает тот, у кого id меньше среди старожилов: без договорённостей, детерминированно
    if (older.some((id) => id < this.me)) return;
    // Доска новичку — частями: большая доска или доска с картинками одним сообщением не пролезет
    const live = this.store.getState().board;
    const board = serializeBoard(live);
    const pages = pageList(board);
    const order = pages.map((p) => p.id);
    const parts: { page: string; items: unknown[] }[] = [];
    for (const p of pages) {
      const chunks = batches(p.items);
      if (!chunks.length) chunks.push([]);
      for (const items of chunks) parts.push({ page: p.id, items });
    }
    parts.forEach(({ page, items }, k) => void this.channel?.send({ type: 'broadcast', event: 'state', payload: { to: m.from, title: board.title, part: k, parts: parts.length, items, page, order } satisfies StateMsg }));
  }

  private rejoined = false;
  /** Части доски от старожила: собираем все и только потом применяем. */
  private stateParts: { from: number; got: Map<number, StateMsg> } | null = null;
  private onState(m: StateMsg) {
    if (m.to !== this.me || this.hadState) return;
    if (!this.stateParts || this.stateParts.from !== m.parts) this.stateParts = { from: m.parts, got: new Map() };
    this.stateParts.got.set(m.part, m);
    if (this.stateParts.got.size < m.parts) return;
    const msgs = [...this.stateParts.got.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    this.stateParts = null;
    this.hadState = true;
    // Объекты по страницам; старые клиенты страниц не шлют — всё на открытую
    const here = pageId(this.store.getState().board);
    const order = msgs[0]?.order?.length ? msgs[0].order : [here];
    const byPage = new Map<string, Item[]>(order.map((id) => [id, []]));
    for (const msg of msgs) {
      const id = msg.page ?? order[0]!;
      if (!byPage.has(id)) byPage.set(id, []);
      byPage.get(id)!.push(...msg.items.map(migrateItem).filter((i): i is Item => i !== null));
    }
    if (this.rejoined) {
      // После обрыва: чужое добавляем к своему, своё не теряем (оно уйдёт остальным обычной рассылкой)
      this.rejoined = false;
      const mine = new Set(pageList(this.store.getState().board).flatMap((p) => p.items.map((i) => i.id)));
      for (const [id, items] of byPage) {
        const fresh = items.filter((i) => !mine.has(i.id));
        if (fresh.length || !pageList(this.store.getState().board).some((p) => p.id === id)) this.store.applyRemote(fresh, [], undefined, id);
      }
      return;
    }
    this.store.loadRemote(m.title, [...byPage.entries()].map(([id, items]) => ({ id, items })));
    for (const [id, items] of byPage) this.markSynced(items, id);
  }

  /** Страницу добавили или убрали у кого-то. */
  private onPage(m: PageMsg) {
    if (this.roleOf(m.from) === 'view') return;
    if (m.add) this.store.remotePage(m.add, m.after ?? pageId(this.store.getState().board));
    if (m.remove) this.store.dropPage(m.remove, true);
  }

  /* ── Курсоры и штрих в процессе ── */
  private lastLive = 0;
  sendLive(msg: Omit<LiveMsg, 'from'>) {
    const now = performance.now();
    if (now - this.lastLive < 33 && !msg.end) return;
    this.lastLive = now;
    void this.channel?.send({ type: 'broadcast', event: 'live', payload: { ...msg, page: pageId(this.store.getState().board), from: this.me } });
  }
  private onLive(m: LiveMsg) {
    const p = this.peers.get(m.from);
    if (!p) return;
    if (m.cursor) p.cursor = m.cursor;
    p.page = m.page;
    const here = !m.page || m.page === pageId(this.store.getState().board);
    if (m.laser && here) lasers.add(m.from, m.laser.x, m.laser.y, p.color);
    // Недорисованный штрих «смотрящего» не показываем: он всё равно не появится
    p.ink = m.end || this.roleOf(m.from) === 'view' ? undefined : (m.ink ?? p.ink);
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
  /** Страница этих объектов и порядок всех страниц. */
  page?: string;
  order?: string[];
}
interface Ops {
  from: string;
  /** Страница, на которой изменились объекты. */
  page?: string;
  upsert: Item[];
  remove: string[];
}
export interface LiveMsg {
  from: string;
  page?: string;
  cursor?: P2;
  ink?: Peer['ink'];
  /** Точка лазерной указки. */
  laser?: P2;
  end?: boolean;
}
interface PolicyMsg {
  from: string;
  policy: Policy;
}
interface PageMsg {
  from: string;
  add?: string;
  after?: string;
  remove?: string;
}
interface ViewMsg {
  from: string;
  page?: string;
  /** Центр и размер видимой части доски у ведущего (мировые координаты). */
  cx: number;
  cy: number;
  w: number;
  h: number;
}
