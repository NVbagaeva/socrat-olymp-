/**
 * События воронки (docs/voronka-analitika.md): визит, генератор, окно
 * ограничения, вход. Уходят на свой сервер (функция базы track) всем
 * посетителям с первого визита: данные остаются на сервере в Москве и
 * никому не передаются, почты в событиях нет.
 *
 * Посетитель — anon_id в cookie сайта (год). Первое касание — метки UTM
 * и адрес, с которого пришли, — в cookie на 90 дней: с ним уходит каждое
 * событие, а при регистрации оно записывается к аккаунту
 * (istochnikDlyaRegistracii). Так ссылка из Telegram или письма
 * доезжает до оплаты.
 *
 * Регистрацию, счёт, оплату и выдачу ДЗ пишет сама база (триггеры):
 * с сайта их прислать нельзя.
 *
 * Те же события уходят целями в Яндекс Метрику — но только если
 * посетитель разрешил аналитику и счётчик загружен (lib/metrika).
 *
 * Модуль без SDK и без React. В первую загрузку страниц он не входит:
 * страницы зовут лёгкую заглушку lib/voronka/track.ts, а она подгружает
 * этот кусок при первом событии (бюджет — scripts/check-first-load.mjs).
 * Напрямую его импортирует только форма регистрации — ей источник нужен
 * сразу. Ошибки глотаются — аналитика не должна ломать сайт.
 */

import { SESSION_KEY, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/auth/config';
import { METRIKA_ID } from '@/content/legal/metrika';

import type { Sobytie, Svoystva } from './track';

export const ANON_COOKIE = 'bn_aid';
export const ISTOCHNIK_COOKIE = 'bn_ft';
const ANON_DNEY = 365;
export const ISTOCHNIK_DNEY = 90;
/** Код личной ссылки-приглашения (docs/referaly.md): 90 дней, до регистрации. */
export const REF_COOKIE = 'bn_ref';
const REF_KOD = /^[a-z2-9]{8}$/;

export interface Istochnik {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  referrer?: string;
}

function chitatCookie(imya: string): string | null {
  const m = new RegExp(`(?:^|; )${imya}=([^;]*)`).exec(document.cookie);
  if (m === null) return null;
  try {
    return decodeURIComponent(m[1]!);
  } catch {
    return null;
  }
}

function pisatCookie(imya: string, znachenie: string, dney: number): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${imya}=${encodeURIComponent(znachenie)}; Max-Age=${dney * 86400}; Path=/; SameSite=Lax${secure}`;
}

/* Cookie закрыты (приватный режим) — посетитель живёт, пока открыта вкладка. */
let anonVPamyati: string | null = null;

function novyyAnon(): string {
  const bukvy = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const sluch = new Uint8Array(20);
  crypto.getRandomValues(sluch);
  return [...sluch].map((b) => bukvy[b % bukvy.length]).join('');
}

/** Идентификатор посетителя: 20 строчных букв и цифр. */
export function anonId(): string {
  const est = chitatCookie(ANON_COOKIE);
  if (est !== null && /^[a-z0-9]{16,40}$/.test(est)) return est;
  anonVPamyati ??= novyyAnon();
  pisatCookie(ANON_COOKIE, anonVPamyati, ANON_DNEY);
  return anonVPamyati;
}

const rezat = (s: string | null, n: number): string | undefined => {
  const t = (s ?? '').trim().slice(0, n);
  return t === '' ? undefined : t;
};

/** Откуда пришли: чужой сайт без параметров адреса; свой — не источник. */
function vneshniyReferrer(): string | undefined {
  try {
    if (document.referrer === '') return undefined;
    const u = new URL(document.referrer);
    if (u.hostname === window.location.hostname) return undefined;
    return rezat(`${u.hostname}${u.pathname}`, 200);
  } catch {
    return undefined;
  }
}

let istochnikVPamyati: Istochnik | null = null;

/**
 * Первое касание. Записывается один раз на 90 дней. Исключение: в
 * cookie нет метки utm_source, а человек пришёл по ссылке с меткой —
 * тогда метка записывается (первый визит «с улицы» не должен прятать
 * пост, который привёл человека обратно).
 */
export function istochnik(): Istochnik {
  let est: Istochnik | null = istochnikVPamyati;
  if (est === null) {
    try {
      const raw = chitatCookie(ISTOCHNIK_COOKIE);
      est = raw === null ? null : (JSON.parse(raw) as Istochnik);
    } catch {
      est = null;
    }
  }
  const q = new URLSearchParams(window.location.search);
  const source = rezat(q.get('utm_source'), 80);
  if (
    est !== null &&
    typeof est === 'object' &&
    (est.source !== undefined || source === undefined)
  ) {
    istochnikVPamyati = est;
    return est;
  }
  const novyy: Istochnik = {
    source,
    medium: rezat(q.get('utm_medium'), 80),
    campaign: rezat(q.get('utm_campaign'), 120),
    content: rezat(q.get('utm_content'), 120),
    referrer: est?.referrer ?? vneshniyReferrer(),
  };
  istochnikVPamyati = novyy;
  pisatCookie(ISTOCHNIK_COOKIE, JSON.stringify(novyy), ISTOCHNIK_DNEY);
  return novyy;
}

let refVPamyati: string | null = null;

/**
 * Пришли по личной ссылке /druzyam/?k=<код>: код запоминается на 90 дней
 * и уходит с формой регистрации. Последняя ссылка важнее прежней.
 */
export function zapomnitRef(kod: string): boolean {
  const k = kod.trim().toLowerCase();
  if (!REF_KOD.test(k)) return false;
  refVPamyati = k;
  pisatCookie(REF_COOKIE, k, ISTOCHNIK_DNEY);
  return true;
}

function refKod(): string | undefined {
  const k = refVPamyati ?? chitatCookie(REF_COOKIE);
  return k !== null && REF_KOD.test(k) ? k : undefined;
}

/** Источник для формы регистрации: база запишет его к аккаунту. */
export function istochnikDlyaRegistracii(): Istochnik & { anon_id: string; ref?: string } {
  const ref = refKod();
  return { ...istochnik(), anon_id: anonId(), ...(ref !== undefined ? { ref } : {}) };
}

function ustroystvo(): 'mobile' | 'tablet' | 'desktop' {
  const w = Math.min(window.innerWidth, window.screen?.width ?? window.innerWidth);
  return w < 640 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
}

/** Токен вошедшего, если он ещё действует; иначе событие уйдёт от гостя. */
function tokenVoshedshego(): string | null {
  try {
    const raw =
      window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY);
    if (raw === null) return null;
    const s = JSON.parse(raw) as { access_token?: unknown; expires_at?: unknown };
    if (typeof s.access_token !== 'string' || typeof s.expires_at !== 'number') return null;
    return s.expires_at * 1000 > Date.now() + 15000 ? s.access_token : null;
  } catch {
    return null;
  }
}

function vMetriku(sobytie: Sobytie, svoystva: Svoystva): void {
  /* page_view Метрика считает сама (lib/metrika/zagruzka.ts). */
  if (sobytie === 'page_view') return;
  const ym = (window as { ym?: (...args: unknown[]) => void }).ym;
  if (typeof ym !== 'function') return;
  try {
    ym(METRIKA_ID, 'reachGoal', sobytie, svoystva);
  } catch {
    /* Счётчик не должен ломать сайт. */
  }
}

/** Ключ проверок: localStorage['budetege:voronka:proverka'] = '1'. */
export const PROVERKA_KEY = 'budetege:voronka:proverka';

/**
 * Локальная разработка и проверки сайта (127.0.0.1) в статистику не
 * пишут. Проверке самой воронки запись включает ключ PROVERKA_KEY.
 */
function lokalno(): boolean {
  const host = window.location.hostname;
  if (host !== '127.0.0.1' && host !== 'localhost') return false;
  try {
    return window.localStorage.getItem(PROVERKA_KEY) !== '1';
  } catch {
    return true;
  }
}

function otpravit(telo: string, token: string | null): Promise<Response> {
  return fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/track`, {
    method: 'POST',
    keepalive: true,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: telo,
  });
}

/** Записать событие. Без сервера (нет адреса в сборке) — только цель Метрики. */
export function track(sobytie: Sobytie, svoystva: Svoystva = {}): void {
  if (typeof window === 'undefined') return;
  try {
    vMetriku(sobytie, svoystva);
    if (SUPABASE_URL === '' || SUPABASE_ANON_KEY === '') return;
    if (lokalno()) return;
    const { referrer, ...utm } = istochnik();
    const telo = JSON.stringify({
      p_event: sobytie,
      p_anon: anonId(),
      p_props: svoystva,
      p_utm: utm,
      p_referrer: referrer ?? null,
      p_device: ustroystvo(),
      p_url: window.location.pathname.slice(0, 200),
    });
    const token = tokenVoshedshego();
    otpravit(telo, token)
      .then((r) => {
        /* Токен отозван или истёк — событие всё равно нужно: от гостя. */
        if (r.status === 401 && token !== null) return otpravit(telo, null);
        return undefined;
      })
      .catch(() => {});
  } catch {
    /* см. шапку файла */
  }
}
