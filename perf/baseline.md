# Базовые замеры (до правок)

Дата: 2026-11-28. Коммит: `dc00dcea` (main после #546).

## Стек (этап 0)

| Что | Факт |
|---|---|
| Фреймворк | Next.js 15.5.29, App Router, React 19 |
| Сборка | `output: 'export'` — чистая статика (SSG), `trailingSlash: true`. SSR/ISR нет: `cookies()/headers()` невозможны, TTFB = отдача файла |
| Хостинг | обычный хостинг: nginx/1.30.7 спереди, Apache (`.htaccess`) сзади; выкладка — `.github/workflows/deploy.yml`, lftp по FTP |
| Протокол | HTTP/2; HTTP/3 нет (нет `alt-svc`); CDN нет |
| Сжатие | gzip — да; **brotli — нет** (на `Accept-Encoding: br` сервер отдаёт несжатый HTML) |
| Кеш | `/_next/static/*`, картинки, шрифты: `max-age=31536000` (год); HTML: `no-cache, must-revalidate` + ETag (304) — правильно |
| Формулы | KaTeX на сборке (`katex.renderToString`, `lib/tex`), output по умолчанию `htmlAndMathml` |
| 3D | на разборах — свой SVG-движок (`lib/solid`), код вращения грузится по первому касанию; three.js — только в «живой картинке» шапки №3 (куб с шаром) |
| Вкладки | каждая вкладка — отдельная статическая страница (ссылки), скрытых вкладок в DOM нет |
| Сторонние скрипты | нет (CSP `script-src 'self'`, Метрики нет) |
| Данные разборов | `src/lib/stereo/razbory*.ts`, `content/*`, банки задач в `src/content`; всё набирается на сборке |

## Замеряемые URL

- `/zadaniya/stereometriya-dokazatelstvo/razbor/ploshchad-secheniya/`
- `/zadaniya/grafiki-funkciy/exponential/razbor/exp-value/`
- `/zadaniya/stereometriya-dokazatelstvo/`
- `/zadaniya/stereometriya/`
- `/zadaniya/uravneniya/`
- `/zadaniya/stereometriya/trenazher/`
- `/zadaniya/`

(`/zadaniya/uravneniya/razbor/P01/` — заглушка-редирект на `/zadaniya/uravneniya/#tip-P01`, поэтому вместо неё — сам раздел.)

## Lighthouse 12.8.2, mobile, троттлинг по умолчанию — медиана 3 прогонов

Отчёты: `perf/reports/base-local/`, `perf/reports/base-prod/` (JSON, сжаты gzip). Скрипты: `perf/scripts/lh.sh`, `perf/scripts/lh-summary.py`.
Байты — transferSize всех запросов за прогон, **включая префетч ссылок** (Next.js грузит RSC и JS страниц, на которые есть ссылки в видимой части экрана).

### Локальный прод-билд (`perf/scripts/serve.mjs`: gzip, те же кеш-заголовки; HTTP/1.1)

| URL | Perf | FCP s | LCP s | TBT ms | CLS | SI s | Main thread ms | DOM | HTML KB | JS KB | CSS KB | Fonts KB | Img KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| zadaniya | 76 | 1.35 | 4.35 | 430 | 0.000 | 1.35 | 2145 | 387 | 11 | 691 | 112 | 94 | 54 |  (n=3)
| zadaniya/grafiki-funkciy/exponential/razbor/exp-value | 86 | 1.65 | 3.60 | 209 | 0.019 | 1.65 | 1616 | 922 | 24 | 317 | 75 | 142 | 0 |  (n=3)
| zadaniya/stereometriya-dokazatelstvo | 84 | 1.95 | 3.90 | 176 | 0.000 | 1.95 | 1695 | 665 | 22 | 344 | 97 | 120 | 15 |  (n=3)
| zadaniya/stereometriya-dokazatelstvo/razbor/ploshchad-secheniya | 85 | 1.95 | 3.76 | 145 | 0.018 | 1.95 | 1989 | 1801 | 25 | 350 | 98 | 136 | 15 |  (n=3)
| zadaniya/stereometriya | 67 | 2.40 | 5.71 | 391 | 0.000 | 2.40 | 3278 | 4446 | 62 | 653 | 146 | 178 | 48 |  (n=3)
| zadaniya/stereometriya/trenazher | 72 | 1.95 | 5.41 | 301 | 0.000 | 1.95 | 2260 | 450 | 24 | 686 | 144 | 94 | 48 |  (n=3)
| zadaniya/uravneniya | 65 | 2.41 | 5.11 | 526 | 0.000 | 2.41 | 3590 | 10464 | 81 | 519 | 141 | 147 | 25 |  (n=3)

### Прод budetege.ru (из облачного контейнера, далеко от РФ: TLS-рукопожатие через прокси 0,3–1 с)

| URL | Perf | FCP s | LCP s | TBT ms | CLS | SI s | Main thread ms | DOM | HTML KB | JS KB | CSS KB | Fonts KB | Img KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| zadaniya | 82 | 1.08 | 3.04 | 456 | 0.002 | 2.47 | 3298 | 393 | 11 | 700 | 114 | 94 | 53 |  (n=3)
| zadaniya/grafiki-funkciy/exponential/razbor/exp-value | 97 | 1.38 | 1.83 | 158 | 0.000 | 2.67 | 1614 | 928 | 24 | 330 | 77 | 142 | 1 |  (n=3)
| zadaniya/stereometriya-dokazatelstvo | 94 | 1.53 | 1.98 | 232 | 0.002 | 2.78 | 2783 | 671 | 22 | 357 | 99 | 120 | 15 |  (n=3)
| zadaniya/stereometriya-dokazatelstvo/razbor/ploshchad-secheniya | 92 | 1.38 | 3.21 | 142 | 0.000 | 2.91 | 2229 | 1807 | 25 | 363 | 99 | 137 | 15 |  (n=3)
| zadaniya/stereometriya | 72 | 1.53 | 3.93 | 534 | 0.000 | 3.42 | 3610 | 4452 | 61 | 662 | 148 | 178 | 48 |  (n=3)
| zadaniya/stereometriya/trenazher | 82 | 1.53 | 3.73 | 298 | 0.002 | 3.04 | 3496 | 456 | 24 | 694 | 146 | 94 | 48 |  (n=3)
| zadaniya/uravneniya | 82 | 1.83 | 2.73 | 522 | 0.002 | 3.16 | 4335 | 10470 | 76 | 529 | 144 | 147 | 25 |  (n=3)

Прод местами выше локального по Performance: у прода HTTP/2 (Lighthouse моделирует 6 соединений для HTTP/1.1 локального сервера). Поэтому «до/после» сравниваю **локально с локальным**.

## Элемент LCP

| Страница | Элемент LCP | Фаза |
|---|---|---|
| /zadaniya/ | плашка cookie `p.cookie-notice__t` | render delay 3,5 с |
| /zadaniya/stereometriya/ | плашка cookie | render delay 5,3 с |
| /zadaniya/stereometriya/trenazher/ | плашка cookie | render delay 5,0 с |
| разбор №14 (стерео) | `p.rich-example__condition` (Lighthouse), плашка cookie (Playwright, реальный троттлинг) | render delay 3,3 с |
| разбор графиков | `p.rich-p` | render delay 3,2 с |
| /zadaniya/uravneniya/ | картинка обложки `.kz-shapka__oblozhka img` | load delay 1,0 с |

Плашка cookie рисуется **только после гидрации** (`useSyncExternalStore` со снимком сервера `false`) — на телефоне это самый крупный текст первого экрана, и LCP ждёт весь JS.

## TTFB и размер HTML на проде (curl, медиана 3)

```
/zadaniya/stereometriya-dokazatelstvo/razbor/ploshchad-secheniya/ tls=0.80 ttfb=1.07 ttfb_minus_tls=0.27 raw=225825 gzip=24608 br_request=225825
/zadaniya/grafiki-funkciy/exponential/razbor/exp-value/ tls=0.48 ttfb=0.75 ttfb_minus_tls=0.27 raw=138144 gzip=0 br_request=138144
/zadaniya/stereometriya-dokazatelstvo/ tls=0.29 ttfb=0.55 ttfb_minus_tls=0.27 raw=127028 gzip=21895 br_request=127028
/zadaniya/stereometriya/ tls=0.40 ttfb=0.69 ttfb_minus_tls=0.29 raw=0 gzip=62012 br_request=628838
/zadaniya/uravneniya/ tls=0.67 ttfb=0.95 ttfb_minus_tls=0.27 raw=1249729 gzip=77075 br_request=0
/zadaniya/stereometriya/trenazher/ tls=0.47 ttfb=0.74 ttfb_minus_tls=0.26 raw=0 gzip=0 br_request=134537
/zadaniya/ tls=0.32 ttfb=0.62 ttfb_minus_tls=0.30 raw=61098 gzip=10428 br_request=61098
```

`ttfb_minus_tls` ≈ 0,27 с стабильно — это один круг до сервера в РФ из контейнера плюс отдача файла. Нули в размерах — сброс соединения прокси/сервером на отдельных запросах. Из РФ замерить не могу — см. REPORT.md, что сделать вне кода.

## Размеры HTML (локальная сборка)

```
/zadaniya/stereometriya-dokazatelstvo/razbor/ploshchad-secheniya/index.html: raw=225734 gz=25093 rsc_payload=135287 (59%) tags~1776 katex=51 mathml_bytes=12762 svg_bytes=12288
/zadaniya/grafiki-funkciy/exponential/razbor/exp-value/index.html: raw=138061 gz=23660 rsc_payload=87594 (63%) tags~889 katex=27 mathml_bytes=7338 svg_bytes=11348
/zadaniya/stereometriya-dokazatelstvo/index.html: raw=126935 gz=22068 rsc_payload=77718 (61%) tags~645 katex=2 mathml_bytes=530 svg_bytes=12800
/zadaniya/stereometriya/index.html: raw=628747 gz=63380 rsc_payload=367178 (58%) tags~4310 katex=75 mathml_bytes=20977 svg_bytes=99024
/zadaniya/uravneniya/index.html: raw=1249642 gz=82027 rsc_payload=843533 (67%) tags~10136 katex=196 mathml_bytes=63754 svg_bytes=25438
/zadaniya/stereometriya/trenazher/index.html: raw=134446 gz=24276 rsc_payload=97994 (72%) tags~436 katex=0 mathml_bytes=0 svg_bytes=10443
/zadaniya/index.html: raw=61013 gz=10461 rsc_payload=33017 (54%) tags~379 katex=0 mathml_bytes=0 svg_bytes=3739
```

`rsc_payload` — скрипты `self.__next_f.push` (данные для гидрации App Router): 54–72 % HTML. Это свойство App Router — всё дерево серверных компонентов повторяется в payload; убрать без смены архитектуры нельзя, но gzip сжимает повтор (уравнения: 1,25 МБ → 82 КБ).

## First Load JS (вывод `next build`, gzip)

| Маршрут | First Load JS |
|---|---|
| общий для всех | 110 kB |
| разбор №14 `/zadaniya/stereometriya-dokazatelstvo/razbor/[tip]` | 119 kB |
| разбор графиков `/zadaniya/grafiki-funkciy/[type]/razbor/[id]` | 150 kB |
| разбор планиметрии / уравнений / прикладных (`…/razbor/[…]`) | 156 kB |
| /zadaniya/stereometriya-dokazatelstvo | 114 kB |
| /zadaniya/stereometriya | 145 kB |
| /zadaniya/stereometriya/trenazher | 214 kB |
| /zadaniya/uravneniya | **227 kB** |
| /zadaniya | **256 kB** |
| / | 190 kB |

Самый тяжёлый модуль, которого там быть не должно: **katex.js — 74 КБ gzip** (чанк `cdfede43`) в первой загрузке `/zadaniya/`, `/zadaniya/uravneniya/` и главной. Полный вывод — `perf/reports/build-base.log`.

## Шрифты

Inter variable (94 КБ, preload) + на страницах с формулами KaTeX_Main-Regular (26 КБ) и KaTeX_Math-Italic (16 КБ), на некоторых ещё Main-Bold и Math-BoldItalic. PT Serif и Caveat без preload. KaTeX подключён с `font-display: block`.

## Профиль Playwright/CDP (CPU ×4, 1,6 Мбит/с, RTT 150 мс)

`perf/scripts/profile.mjs`, локальный билд, медиана 3:

| Страница | FCP | LCP | элемент LCP | long tasks Σ | блокировка (>50 мс) | последний long task | DOM | WebGL | КБ за загрузку |
|---|---|---|---|---|---|---|---|---|---|
| разбор №14 | 1,4 с | 2,9 с | плашка cookie | 575 мс | 151 мс | 4,0 с | 1863 | 0 | 667 |
| разбор графиков | 0,9 с | 0,9 с | `p.rich-p` | 353 мс | 109 мс | 3,9 с | 974 | 0 | 588 |
| /zadaniya/stereometriya/ | 1,9 с | 3,8 с | плашка cookie | 1289 мс | 407 мс | 7,0 с | 4534 | 0 | 1128 |

WebGL-контекстов при загрузке — 0: на разборах чертёж — SVG, движок вращения приезжает по первому касанию. На /zadaniya/stereometriya/ three.js (≈135 КБ gzip, чанки `cd2bc502` + `40f94348`) **скачивается и исполняется сразу после загрузки** (requestIdleCallback), сцена создаётся только по нажатию.
