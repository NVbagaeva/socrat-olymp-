import { ensureBoardImages, migrateBoard, serializeBoard } from '../core/board';
import type { Board } from '../core/types';
import type { Task } from './types';

/** Задание учителя в ссылке: тот же формат сжатия, что у досок (D4). */
export async function encodeTask(task: Task): Promise<string> {
  await ensureBoardImages(task.board as Board);
  const json = new TextEncoder().encode(JSON.stringify({ ...task, board: serializeBoard(task.board as Board) }));
  if (typeof CompressionStream !== 'undefined') {
    const r = new Blob([json as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const bytes = new Uint8Array(await new Response(r).arrayBuffer());
    return 't1.' + b64(bytes);
  }
  return 'u1.' + b64(json);
}

export async function decodeTask(code: string): Promise<Task> {
  const prefix = code.slice(0, 3);
  let bytes = unb64(code.slice(3));
  if (prefix === 't1.') {
    const r = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    bytes = new Uint8Array(await new Response(r).arrayBuffer());
  } else if (prefix !== 'u1.') throw new Error('Ссылка на задание повреждена');
  const t = JSON.parse(new TextDecoder().decode(bytes)) as Task;
  if (typeof t.title !== 'string' || !t.board || !t.check) throw new Error('Это не задание лаборатории');
  // Доска пройдёт миграции, как любая доска из ссылки
  const b = migrateBoard(t.board);
  return { ...t, hints: Array.isArray(t.hints) ? t.hints.map(String) : [], solution: String(t.solution ?? ''), board: b };
}

function b64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

const KEY = 'lab:my-tasks';
export interface MyTask {
  title: string;
  code: string;
  created: number;
}
export function myTasks(): MyTask[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as MyTask[];
  } catch {
    return [];
  }
}
export function addMyTask(t: MyTask) {
  try {
    localStorage.setItem(KEY, JSON.stringify([t, ...myTasks()].slice(0, 50)));
  } catch {
    /* нет места — ссылка всё равно у учителя */
  }
}
