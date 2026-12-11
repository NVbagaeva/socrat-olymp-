import { vseFaylyProverki, zadachiFaylaProverki } from '@/lib/teoriya/proverka-fayly';

/* Полные наборы блоков «Проверь себя»: все экземпляры задач для кнопки
   «Ещё такое же» (lib/teoriya/proverka-fayly.ts). */
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return vseFaylyProverki().map((id) => ({ file: `${id}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const z = zadachiFaylaProverki((await params).file.replace(/\.json$/, ''));
  return z === null ? new Response('Not found', { status: 404 }) : Response.json(z);
}
