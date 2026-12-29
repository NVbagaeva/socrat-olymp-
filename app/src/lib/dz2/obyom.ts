/** Caddy принимает до 1 МБ за запрос. Условия и шаги KaTeX хорошо
 * сжимаются. Каждое поле отдельно: условия, ответы и подсказки сервер
 * по-прежнему отдаёт по своим правилам. Старые строки читаются как есть. */
import { PREDEL_ELEMENTOV, type zapros } from './model';
import type { Reshenie } from './uchenik';

const METKA = 'dz2:gzip:1:';
const LIMIT = 1_000_000;
const LIMIT_KOPII = 10_000_000;
const LIMIT_HTML = 800_000;
const bayty = (s: string) => new Blob([s]).size;

function oshibka(code: string): never {
  throw Object.assign(new Error(code), { code });
}

async function szhat(s: string): Promise<string> {
  const stream = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let raw = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return METKA + btoa(raw);
}

async function raspakovat(s: string, limit: number): Promise<string> {
  if (!s.startsWith(METKA)) return s;
  try {
    const bytes = Uint8Array.from(atob(s.slice(METKA.length)), (c) => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const reader = stream.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let text = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      limit -= value.byteLength;
      if (limit < 0) {
        await reader.cancel();
        break;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    // Не показываем ученику повреждённую строку вместо условия.
  }
  return oshibka('dz_unpack');
}

export const htmlDz = (s: string) => raspakovat(s, LIMIT_HTML);

export async function otkrytReshenie(solution?: Reshenie | null) {
  for (const step of solution?.razbor?.shagi ?? []) step.chto = await htmlDz(step.chto);
}

export async function otkrytKopiyu(copy: Record<string, unknown> | null) {
  if (typeof copy?.dz2_gzip !== 'string') return copy;
  const raw = await raspakovat(copy.dz2_gzip, LIMIT_KOPII);
  return JSON.parse(raw) as Record<string, unknown>;
}

async function upakovatHtml(s: string) {
  if (s.length < 512) return s;
  const compressed = await szhat(s);
  return compressed.length < s.length ? compressed : s;
}

type Zapros = ReturnType<typeof zapros>;
type Element = Zapros['items'][number];

/** В базе позиция задачи от 1 до 60 для каждого ученика.
 * Делим только запрос, в черновике сохраняется исходный лист. */
function bloki(e: Element): Element[] {
  const max = e.tasks.reduce((n, t) => Math.max(n, t.position), 0);
  if (max <= 60 || e.kind !== 'opornye' || typeof e.spec.generator !== 'string') return [e];
  return Array.from({ length: Math.ceil(max / 60) }, (_, i) => ({
    ...e,
    title: `${e.title} · ${i * 60 + 1}–${Math.min(max, i * 60 + 60)}`,
    tasks: e.tasks.filter((t) => Math.floor((t.position - 1) / 60) === i)
      .map((t) => ({ ...t, position: t.position - i * 60 })),
  }));
}

/** Проверяем обе записи до первого запроса. Корзину не изменяем. */
export async function podgotovitDz(request: Zapros, copy: Record<string, unknown>) {
  const items = request.items.flatMap(bloki).map((e, i) => ({ ...e, position: i + 1 }));
  if (items.length > PREDEL_ELEMENTOV) oshibka('dz_blocks');
  const p = { ...request, items };
  const raw = JSON.stringify(copy);
  const size = bayty(raw);
  if (size > LIMIT_KOPII) oshibka('dz_size');
  const compress = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
  const chernovik = size > 900_000 && compress ? { dz2_gzip: await szhat(raw) } : copy;
  if (bayty(JSON.stringify(chernovik)) > 999_900) oshibka('dz_size');
  if (bayty(JSON.stringify({ p })) > 900_000 && compress) {
    for (const e of items) {
      // Не меняем общие с корзиной ссылки на разборы.
      for (const task of e.tasks) {
        task.question_html = await upakovatHtml(task.question_html);
        if (task.razbor) {
          const shagi = [];
          for (const step of task.razbor.shagi) {
            shagi.push({ ...step, chto: await upakovatHtml(step.chto) });
          }
          task.razbor = { ...task.razbor, shagi };
        }
      }
    }
  }
  if (bayty(JSON.stringify({ p })) > LIMIT) oshibka('dz_size');
  return { p, chernovik };
}
