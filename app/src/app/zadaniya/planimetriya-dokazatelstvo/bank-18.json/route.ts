import { typeset } from '@/lib/tex';
import { bank18 } from '@/lib/zadanie18/trenazher/bank';

/* Банк задач №18 для тренажёра и генератора — отдельным файлом
   (components/zadanie18/useBank18.ts). В HTML вкладок он весил 8 МБ.
   Ответы, подсказки и разборы — те же отпечатки и запечатанный текст,
   что раньше уходили в страницу. */
export const dynamic = 'force-static';

export function GET(): Response {
  return Response.json(bank18(typeset));
}
