#!/usr/bin/env python3
"""Плашки заданий базовой математики: иллюстрации через GPT.

Тот же конвейер и стиль, что у картинок к задачам
(tools/kartinki_zadach.py): OpenAI Images API, /v1/images/edits,
образцы стиля сайта в image[], прозрачный фон, проверка краёв,
выравнивание в квадрат. Ключ API скрипт не читает и не печатает:
запросы идут через прокси окружения, он подставляет ключ сам.

    python3 tools/plashki_bazy.py gen 01 02 [...]     # новая попытка (готовое без --force не трогаем)
    python3 tools/plashki_bazy.py gen --force 03      # ещё одна попытка, даже если есть
    python3 tools/plashki_bazy.py export 01 [--n 2]   # проверить и выгрузить попытку (по умолчанию последнюю)
    python3 tools/plashki_bazy.py lenta out.html 01 … # контактный лист: светлый и тёмный фон, 96 px и крупно

Выход:
  design-reference/plashki-bazy/raw/<NN>-<n>.png   — попытки как пришли из API
  design-reference/plashki-bazy/<NN>.png           — выбранная, выровненная, 1024
  app/public/images/task-baza-<NN>.webp            — плашка 288×288 (96 px при 3x)
  design-reference/plashki-bazy/zhurnal.jsonl      — журнал запросов (usage, без ключа)
"""

from __future__ import annotations

import base64
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kartinki_zadach as kz  # noqa: E402  — стиль, образцы, проверка фона, выравнивание

KOREN = kz.KOREN
REF = KOREN / 'design-reference' / 'plashki-bazy'
RAW = REF / 'raw'
ZHURNAL = REF / 'zhurnal.jsonl'
PUBLIC = KOREN / 'app' / 'public' / 'images'
STORONA = 288

# Сюжет на каждое задание базы: узнаётся с первого взгляда в 96 px.
# Одна-две крупные вещи, без мелочи. По-английски — для модели.
SCENY: dict[str, str] = {
    '01': 'a small wicker shopping basket with a milk carton, a loaf of bread and a wrapped cheese '
          'snack bar, two coins lying in front of it.',
    '02': 'a compact kitchen scale with a red apple on its pan, a wooden folding ruler and a '
          'glass measuring jug with water beside it.',
    '03': 'a standing glass board showing a line chart: bold round dots connected by straight '
          'segments over a square grid, with a small realistic thermometer leaning on the board.',
    '04': 'a modern calculator with blank keys (no symbols) next to a small brass stopwatch and a '
          'little toy taxi car.',
    '05': 'two realistic white dice with black pips and a shiny gold coin standing on its edge.'
          ' Only these objects on a simple round glass base, large and centered; nothing else: no figurines, no buildings, no vehicles, no extra props.',
    '06': 'three different realistic smartphones standing side by side, the middle one slightly '
          'raised and marked by a glowing glass checkmark above it.',
    '07': 'a glass coordinate plane with a smooth wavy curve, and a straight glowing tangent line '
          'touching the curve at a single point marked by a bead.',
    '08': 'two glass speech bubbles, one holding a green checkmark and the other a red cross mark.'
          ' Only these objects on a simple round glass base, large and centered; nothing else: no figurines, no buildings, no vehicles, no extra props.',
    '09': 'a sheet of squared graph paper slightly curled, with a colored triangle and a trapezoid '
          'drawn exactly along the grid lines, a pencil lying beside.',
    '10': 'a small garden plot seen from above at an angle: a rectangular lawn with a low wooden '
          'fence, a tiny house and a stone path.',
    '11': 'a stepped figure built from small wooden cubes, with one cube lifted out of the stack.',
    '12': 'a glass triangle and a glass circle lying flat, with a metal drawing compass standing '
          'over them.',
    '13': 'a glass cylinder, a glass cone and a wooden rectangular box standing together.',
    '14': 'a round pie cut into equal slices, with one slice pulled slightly out.',
    '15': 'a shopping bag with a large paper price tag tied to it by a string, the tag with a red '
          'discount ribbon corner (no text).',
    '16': 'a wooden abacus with colorful beads.',
    '17': 'a classic balance scale in equilibrium, with brass weights on one pan and colored boxes '
          'on the other.',
    '18': 'a long glass number line arrow with small tick marks lying across the platform, two '
          'amber bead markers on it and the segment between them glowing amber, a realistic '
          'magnifying glass with a wooden handle leaning over the segment. Large and centered, '
          'no food, no baskets, no buildings, no vehicles.',
    '19': 'colorful glass marbles arranged in several neat rows of equal groups on a tray.'
          ' Only these objects on a simple round glass base, large and centered; nothing else: no figurines, no buildings, no vehicles, no extra props.',
    '20': 'a small motorboat on a strip of river water with a glass arrow showing the current, '
          'and a toy cyclist on the riverside road.',
    '21': 'a realistic puzzle cube and a jigsaw puzzle piece, with a small glowing lightbulb above '
          'them.',
}

ALT: dict[str, str] = {}  # плашка декоративная (alt=""), подписи — для журнала и листа


def popytki(nn: str) -> list[Path]:
    return sorted(RAW.glob(f'{nn}-*.png'), key=lambda p: int(p.stem.rsplit('-', 1)[1]))


# Для «строгих» сцен образцом служат уже принятые плашки базы: на них нет
# фигурок, и модель не дорисовывает лишнего.
STROGIE = {'18'}
OBRAZCY_BAZY = ['02', '05', '08']


def obrazcy(tmp: Path, nn: str) -> list[Path]:
    if nn not in STROGIE:
        return kz.obrazcy_png(tmp)
    out = []
    for i, o in enumerate(OBRAZCY_BAZY):
        im = Image.open(REF / f'{o}.png').convert('RGBA')
        im.thumbnail((768, 768))
        p = tmp / f'baza-{i}.png'
        im.save(p)
        out.append(p)
    return out


def gen(nn: str) -> Path:
    n = len(popytki(nn)) + 1
    RAW.mkdir(parents=True, exist_ok=True)
    out = RAW / f'{nn}-{n}.png'
    prompt = kz.STIL + kz.STIL_PREDMETY + SCENY[nn]
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        cmd = ['curl', '-sS', '--max-time', '600', 'https://api.openai.com/v1/images/edits',
               '--form-string', f'model={kz.MODEL}', '--form-string', f'prompt={prompt}']
        for p in obrazcy(tmp, nn):
            cmd += ['-F', f'image[]=@{p};type=image/png']
        for k, v in [('size', '1024x1024'), ('quality', 'high'), ('background', 'transparent'),
                     ('output_format', 'png'), ('n', '1')]:
            cmd += ['--form-string', f'{k}={v}']
        t0 = time.time()
        r = subprocess.run(cmd, capture_output=True, text=True)
    try:
        d = json.loads(r.stdout)
    except json.JSONDecodeError:
        raise SystemExit(f'{nn}: не JSON: {r.stdout[:300]} {r.stderr[:300]}')
    if 'data' not in d:
        raise SystemExit(f"{nn}: ошибка API: {json.dumps(d.get('error'), ensure_ascii=False)}")
    out.write_bytes(base64.b64decode(d['data'][0]['b64_json']))
    with ZHURNAL.open('a') as f:
        f.write(json.dumps({'nomer': nn, 'popytka': n, 'fayl': str(out.relative_to(KOREN)),
                            'model': kz.MODEL, 'sek': round(time.time() - t0),
                            'usage': d.get('usage'), 'scene': SCENY[nn]}, ensure_ascii=False) + '\n')
    print(f'{nn}: попытка {n} → {out.relative_to(KOREN)}  usage={d.get("usage")}', flush=True)
    return out


def export(nn: str, n: int | None = None) -> list[str]:
    ps = popytki(nn)
    p = ps[-1] if n is None else RAW / f'{nn}-{n}.png'
    im = Image.open(p).convert('RGBA')
    bad = kz.proverka(im)
    kv = kz.vyrovnyat(im)
    kv.save(REF / f'{nn}.png', optimize=True)
    kv.resize((STORONA, STORONA), Image.LANCZOS).save(
        PUBLIC / f'task-baza-{nn}.webp', 'WEBP', quality=84, method=6)
    razmer = (PUBLIC / f'task-baza-{nn}.webp').stat().st_size
    print(f'{nn}: {p.name} → app/public/images/task-baza-{nn}.webp ({razmer // 1024} КБ)'
          + (f'  ПРОБЛЕМЫ: {bad}' if bad else '  ок'))
    return bad


def lenta(html: Path, nomera: list[str]) -> None:
    kart = []
    for nn in nomera:
        for p in popytki(nn):
            kart.append(f'<figure><img class=big src="{p}"><img class=small src="{p}">'
                        f'<figcaption>№{int(nn)} · {p.stem}</figcaption></figure>')
    css = ('body{margin:0;font:14px system-ui}section{display:flex;flex-wrap:wrap;gap:16px;padding:20px}'
           'figure{margin:0;width:220px}img.big{width:220px;height:220px;object-fit:contain;border-radius:12px;'
           'outline:1px dashed rgba(127,127,127,.3)}img.small{width:96px;height:96px;object-fit:contain}'
           'figcaption{font-size:12px;margin-top:6px}'
           '.svet{background:#f6f8fb;color:#123}.tma{background:#0e1420;color:#dfe8f5}h2{margin:0;padding:16px 20px 0}')
    html.write_text(f'<!doctype html><meta charset=utf-8><style>{css}</style>'
                    f'<div class=svet><h2>Светлый фон</h2><section>{"".join(kart)}</section></div>'
                    f'<div class=tma><h2>Тёмный фон</h2><section>{"".join(kart)}</section></div>')


def main(argv: list[str]) -> None:
    if not argv:
        raise SystemExit(__doc__)
    cmd, rest = argv[0], argv[1:]
    force = '--force' in rest
    rest = [a for a in rest if a != '--force']
    REF.mkdir(parents=True, exist_ok=True)
    if cmd == 'gen':
        for nn in rest:
            if popytki(nn) and not force:
                print(f'{nn}: уже есть {len(popytki(nn))} попыт., пропускаю (--force — ещё одна)')
                continue
            gen(nn)
    elif cmd == 'export':
        n = None
        if '--n' in rest:
            i = rest.index('--n')
            n = int(rest[i + 1])
            rest = rest[:i] + rest[i + 2:]
        for nn in rest:
            export(nn, n)
    elif cmd == 'lenta':
        lenta(Path(rest[0]), rest[1:])
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
