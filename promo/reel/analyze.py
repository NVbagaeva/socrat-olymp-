"""Ритм референса: сильные удары в звуке reference.mp4 → beats.json.

    python3 analyze.py

Нужны ffmpeg и numpy. Ровного темпа в этой дорожке нет (перебор темпов от 60
до 180 ударов в минуту не даёт устойчивой сетки), поэтому берём не сетку, а
сами удары: резкие всплески энергии во всём спектре и отдельно в басу.
"""
import json
import subprocess
import numpy as np

SR, N, H = 22050, 2048, 128
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'reference.mp4', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                     capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32)
win = np.hanning(N)
spec = np.abs(np.array([np.fft.rfft(x[i:i + N] * win) for i in range(0, len(x) - N, H)]))
flux = np.maximum(np.log1p(200 * spec)[2:] - np.log1p(200 * spec)[:-2], 0)   # рост громкости по частотам
freq = np.fft.rfftfreq(N, 1 / SR)
t = (np.arange(len(flux)) + 1) * H / SR + N / 2 / SR
fps = SR / H


def envelope(mask):
    v = flux[:, mask].sum(1)
    k = int(fps * 0.4)
    v = np.maximum(v - np.convolve(v, np.ones(k) / k, 'same'), 0)             # минус локальный фон
    return v / np.percentile(v, 99.5)


def peaks(v, threshold, gap=12):
    return [(round(float(t[i]), 2), round(float(v[i]), 2)) for i in range(gap, len(v) - gap)
            if v[i] > threshold and v[i] == v[i - gap:i + gap + 1].max()]


bass, full = envelope(freq < 120), envelope(freq > 0)
out = {
    'duration': round(len(x) / SR, 3),
    'note': 'time — секунды от начала, strength — сила удара относительно типичного максимума',
    'bass': [{'time': a, 'strength': b} for a, b in peaks(bass, 0.45)],
    'full': [{'time': a, 'strength': b} for a, b in peaks(full, 0.5)],
}
json.dump(out, open('beats.json', 'w'), ensure_ascii=False, indent=1)
strong = sorted(out['bass'], key=lambda p: -p['strength'])[:4]
print('длительность', out['duration'], 'с; ударов в басу', len(out['bass']), ', во всём спектре', len(out['full']))
print('самые сильные удары в басу:', ', '.join(f"{p['time']} с (×{p['strength']})" for p in strong))
