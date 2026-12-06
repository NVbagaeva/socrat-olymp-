import { Shell20 } from '@/components/zadanie20/Shell20';
import 'katex/dist/katex.min.css';
import '../../zadaniya.css';
import '../../[task]/section.css';
/* Оболочка теории с содержанием рядом и карточки глав №16 (z16-*) —
   общие слои, как у раздела «Параметр». Экраны тренажёра и опорных — слои
   №8 и №12. Своё — zadanie20.css. */
import '../../grafiki-funkciy/[type]/topic.css';
import '../../grafiki-funkciy/[type]/configurator.css';
import '../../grafiki-funkciy/[type]/trainer.css';
import '../../grafiki-funkciy/[type]/prep.css';
import '../../veroyatnost.css';
import '../../neravenstvo/zadanie16.css';
import '../../parametr/zadanie19.css';
import '../zadanie20.css';

/** Оболочка задания 19 «Задачи на числа»: шапка и лента вкладок. */
export default function Zadanie20Layout({ children }: { children: React.ReactNode }) {
  return <Shell20>{children}</Shell20>;
}
