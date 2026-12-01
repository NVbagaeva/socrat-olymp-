import { AUTH_ENABLED } from '@/lib/auth/config';
import { getClient } from '@/lib/auth/client';
import { currentUser } from '@/lib/auth/session';
import { ensureBoardImages, migrateBoard, serializeBoard } from './board';
import { totalItems } from './pages';
import type { Board } from './types';

/**
 * Доски в аккаунте (таблица lab_boards, supabase/migrations/…_lab_doski.sql).
 * Вошедший пользователь сохраняет доску на сервер и открывает её с любого
 * устройства; гость работает с хранилищем браузера (storage.ts). Доска
 * уезжает целиком, вместе с картинками, — тем же JSON, что файл .lab.json.
 *
 * id таких досок в списке «Мои доски» начинается с «cloud:» — по нему
 * storage.ts понимает, куда идти за доской.
 */
export const CLOUD = 'cloud:';
export const isCloudId = (id: string) => id.startsWith(CLOUD);
export const newCloudId = () => CLOUD + crypto.randomUUID();

/** Кто вошёл; null — гость или сборка без входа. */
export const cloudUser = () => (AUTH_ENABLED ? currentUser() : null);

export interface CloudMeta {
  id: string;
  title: string;
  updated: number;
  count: number;
  thumb?: string;
}

interface Row {
  id: string;
  title: string;
  items_count: number;
  updated_at: string;
  thumb: string | null;
}

const fail = (what: string) => new Error(`${what}. Проверьте интернет и попробуйте ещё раз`);

export async function cloudList(): Promise<CloudMeta[]> {
  const sb = await getClient();
  const { data, error } = await sb.from('lab_boards').select('id, title, items_count, updated_at, thumb:board->>thumb').order('updated_at', { ascending: false }).limit(200).returns<Row[]>();
  if (error || !data) throw fail('Не получилось прочитать доски из аккаунта');
  return data.map((r) => ({ id: CLOUD + r.id, title: r.title, updated: Date.parse(r.updated_at), count: r.items_count, ...(r.thumb ? { thumb: r.thumb } : {}) }));
}

export async function cloudLoad(id: string): Promise<Board | null> {
  const sb = await getClient();
  const { data, error } = await sb.from('lab_boards').select('board').eq('id', id.slice(CLOUD.length)).maybeSingle<{ board: unknown }>();
  if (error) throw fail('Не получилось открыть доску из аккаунта');
  if (!data) return null;
  try {
    return migrateBoard(data.board);
  } catch {
    return null;
  }
}

export async function cloudSave(id: string, board: Board): Promise<void> {
  await ensureBoardImages(board);
  const sb = await getClient();
  const { error } = await sb.from('lab_boards').upsert({ id: id.slice(CLOUD.length), title: board.title.slice(0, 120), items_count: totalItems(board), board: serializeBoard(board) }, { onConflict: 'id' });
  if (!error) return;
  if (/lab_boards_full/.test(error.message)) throw new Error('В аккаунте уже 200 досок — удалите ненужные');
  if (/lab_boards_board_check|violates check/.test(error.message)) throw new Error('Доска слишком большая для аккаунта (больше 6 МБ) — уберите часть картинок или скачайте файл');
  throw fail('Не получилось сохранить доску в аккаунт');
}

export async function cloudRemove(id: string): Promise<void> {
  const sb = await getClient();
  const { error } = await sb.from('lab_boards').delete().eq('id', id.slice(CLOUD.length));
  if (error) throw fail('Не получилось удалить доску из аккаунта');
}

/* ── Короткие ссылки (таблица lab_shares, …_lab_ssylki.sql) ──────────── */

/** Код короткой ссылки: 16 знаков, выдаёт база. */
export const isShareCode = (s: string) => /^[0-9a-f]{16}$/.test(s);

/** Снимок доски на сервер; возвращает код для ссылки /lab/?s=код. Только вошедшему. */
export async function shareCreate(board: Board): Promise<string> {
  await ensureBoardImages(board);
  const sb = await getClient();
  const { data, error } = await sb.from('lab_shares').insert({ title: board.title.slice(0, 120), board: serializeBoard(board) }).select('code').single<{ code: string }>();
  if (!error && data) return data.code;
  if (error && /violates check/.test(error.message)) throw new Error('Доска слишком большая для короткой ссылки (больше 6 МБ) — уберите часть картинок или отправьте файл');
  throw fail('Не получилось сделать короткую ссылку');
}

/** Доска по коду короткой ссылки — и гостю тоже. null — такой ссылки нет. */
export async function shareLoad(code: string): Promise<Board | null> {
  if (!AUTH_ENABLED || !isShareCode(code)) return null;
  const sb = await getClient();
  const { data, error } = await sb.rpc('lab_share_get', { p_code: code });
  if (error) throw fail('Не получилось открыть доску по ссылке');
  if (!data) return null;
  try {
    return migrateBoard(data);
  } catch {
    return null;
  }
}
