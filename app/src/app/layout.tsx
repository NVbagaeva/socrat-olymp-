import type { Metadata, Viewport } from 'next';
import { ChunkReloadGuard } from '@/components/ChunkReloadGuard';
import { CookieNotice } from '@/components/CookieNotice';
import { V_KABINETE_SCRIPT } from '@/lib/dz2/vKabinete';
import { SEZON_SCRIPT } from '@/config/sezon';
import { YandexMetrika } from '@/components/YandexMetrika';
import { Voronka } from '@/components/Voronka';
import { FormulyPoShirine } from '@/components/FormulyPoShirine';
import { MotionLevel } from '@/components/MotionLevel';
import { NavigationGuard } from '@/components/NavigationGuard';
import { OnboardingLazy } from '@/components/onboarding/OnboardingLazy';
import { PodpisiChertezhey } from '@/components/PodpisiChertezhey';
import { VodyanoyZnak } from '@/components/vodyanoy/VodyanoyZnak';
import { caveat, inter, interGreek, ptSerif } from '@/lib/fonts';
import { COOKIE_NOTICE_SCRIPT } from '@/lib/legal/cookieScript';
import { MOTION_LEVEL_SCRIPT } from '@/lib/motion';
import { TEMA_SCRIPT } from '@/lib/tema';
import { ogStranicy, SITE_URL } from '@/lib/og';
import { UVEDOMLENIYA_PUSH_ON } from '@/lib/uvedomleniya/config';
import '@/styles/globals.css';

export const metadata: Metadata = {
  /* Абсолютные адреса картинок превью: мессенджеры относительные не берут. */
  metadataBase: new URL(SITE_URL),
  title: 'Будет на ЕГЭ',
  description: 'Подготовка к ЕГЭ по профильной математике.',
  /* Превью ссылки на всех страницах. Заголовка здесь нет: без него
     мессенджер берёт <title> и описание самой страницы. */
  openGraph: ogStranicy(),
  /* Картинку для X не повторяем (images: []): иначе Next.js
     продублирует её тегами twitter:image, а X берёт og:image. */
  twitter: { card: 'summary_large_image', images: [] },
  /* Подтверждение прав в Яндекс.Вебмастере и Google Search Console:
     коды — переменные GitHub (Settings → Variables), см. SEO-REPORT.md.
     Нет переменной — нет и метатега. */
  verification: {
    ...(process.env.NEXT_PUBLIC_YANDEX_VERIFICATION
      ? { yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION }
      : {}),
    ...(process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION }
      : {}),
  },
  icons: {
    icon: '/favicon.ico',
    /* Иконка на экране «Домой». Размер — явно; копия
       apple-touch-icon-precomposed.png в public — для браузеров на iPhone
       (Chrome, Яндекс), которые ищут её по адресу, а не по ссылке: без неё
       iOS рисует вместо иконки букву «Б». */
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  /* Push (PR 3г): на iPhone push работает только у сайта, добавленного на
     экран «Домой», — для этого нужен manifest. Без флага его нет. */
  ...(UVEDOMLENIYA_PUSH_ON ? { manifest: '/manifest.webmanifest' } : {}),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  /* То же, что color-scheme в base.css, но до загрузки CSS. Тёмную тему
     скрипт TEMA_SCRIPT меняет на «only dark» (lib/tema.ts). */
  colorScheme: 'only light',
  /* Цвет панели браузера на телефоне — фон сайта (--ice); в тёмной теме
     его меняет TEMA_SCRIPT. */
  themeColor: '#f5f9ff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      className={`${inter.variable} ${interGreek.variable} ${caveat.variable} ${ptSerif.variable}`}
      /* Атрибут data-motion-level ставит скрипт в <head> до гидратации —
         React о нём не знает. */
      suppressHydrationWarning
    >
      <head>
        {/* Уровень движения до первой отрисовки (lib/motion.ts). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_LEVEL_SCRIPT }} />
        {/* Тема до первой отрисовки — без белой вспышки (lib/tema.ts). */}
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
        {/* Баннер cookie в HTML: уже ответившим — спрятан до отрисовки. */}
        <script dangerouslySetInnerHTML={{ __html: COOKIE_NOTICE_SCRIPT }} />
        {/* Банк во фрейме мастера выдачи ДЗ — без шапки и меню (lib/dz2/vKabinete.ts). */}
        <script dangerouslySetInnerHTML={{ __html: V_KABINETE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SEZON_SCRIPT }} />
      </head>
      <body>
        <ChunkReloadGuard />
        <MotionLevel />
        <NavigationGuard />
        <FormulyPoShirine />
        <PodpisiChertezhey />
        {/* Водяной знак бесплатных листов — только на печатных страницах. */}
        <VodyanoyZnak />
        {children}
        <CookieNotice />
        {/* Яндекс Метрика — только с согласия в баннере cookie. */}
        <YandexMetrika />
        <Voronka />
        <OnboardingLazy />
      </body>
    </html>
  );
}
