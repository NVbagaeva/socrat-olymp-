import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { Breadcrumbs } from '@/components/ui';
import { ZAGLUSHKA_ROBOTS } from '@/lib/seo';
import { DiagnostikaLoader } from './DiagnostikaLoader';
import './diagnostika.css';

const TITLE = 'Диагностика устройства';

export const metadata: Metadata = {
  title: `${TITLE} — Будет на ЕГЭ`,
  robots: ZAGLUSHKA_ROBOTS,
};

/* Ошибки и потерю WebGL ловим с самого начала страницы — ещё до кода
   диагностики (Diagnostika.tsx читает window.__diag). */
const RANNIY_PEREHVAT = `(function(){var d=window.__diag={errors:[],lost:[]};
function t(){return Math.round(performance.now())+' мс: '}
window.addEventListener('error',function(e){d.errors.push(t()+(e.message||'ошибка')+(e.filename?' ('+e.filename.split('/').pop()+':'+e.lineno+')':''))},true);
window.addEventListener('unhandledrejection',function(e){var r=e.reason;d.errors.push(t()+'промис: '+(r&&r.message?r.name+': '+r.message:String(r)))});
window.addEventListener('webglcontextlost',function(e){d.lost.push(t()+'потерян контекст '+(e.target&&e.target.width)+'×'+(e.target&&e.target.height))},true);
})();`;

/**
 * Техническая страница: что умеет браузер устройства (iPad, iPhone),
 * поднимается ли WebGL, грузятся ли модули чертежей и доски, как
 * быстро отвечает перо. Отчёт копируется одной кнопкой. В меню нет,
 * в поиске нет: ссылку дают тому, у кого что-то не работает.
 */
export default function Page() {
  return (
    <AppShell active="tasks">
      <script dangerouslySetInnerHTML={{ __html: RANNIY_PEREHVAT }} />
      <main className="app-main">
        <Breadcrumbs items={[{ label: 'Главная', href: '/' }, { label: TITLE }]} />
        <h1 className="t-h1">{TITLE}</h1>
        <DiagnostikaLoader />
      </main>
    </AppShell>
  );
}
