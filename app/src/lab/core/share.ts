import { ensureBoardImages, migrateBoard, serializeBoard } from './board';
import type { Board } from './types';

/**
 * Доска в адресе (D4): JSON → deflate-raw → base64url, префикс «d1.».
 * Без CompressionStream — «j1.» и просто base64url.
 */

function toB64url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const r = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(r).arrayBuffer());
}

export async function encodeBoard(b: Board): Promise<string> {
  await ensureBoardImages(b);
  const json = new TextEncoder().encode(JSON.stringify(serializeBoard(b)));
  if (typeof CompressionStream !== 'undefined') {
    return 'd1.' + toB64url(await pipe(json, new CompressionStream('deflate-raw')));
  }
  return 'j1.' + toB64url(json);
}

export async function decodeBoard(code: string): Promise<Board> {
  const [prefix, data] = [code.slice(0, 3), code.slice(3)];
  let bytes: Uint8Array;
  if (prefix === 'd1.') bytes = await pipe(fromB64url(data), new DecompressionStream('deflate-raw'));
  else if (prefix === 'j1.') bytes = fromB64url(data);
  else throw new Error('Ссылка повреждена');
  return migrateBoard(JSON.parse(new TextDecoder().decode(bytes)));
}

export type ShareMode = 'view' | 'copy';
