"""Сборка: запись сайта (60 к/с) → экран ноутбука → видео 30 к/с.

python3 compose.py main      → out/site-tour-1920x1080.mp4
python3 compose.py vertical  → out/site-tour-1080x1920.mp4
python3 compose.py cover     → out/cover.jpg
python3 compose.py still N   → qa/still-N.jpg (кадр N основной версии)
"""
import glob, json, subprocess, sys
import numpy as np, cv2

G = json.load(open('assets/geometry.json'))
W, H = G['W'], G['H']
F = G['FLAT']
FPS_IN, FPS = 60, 30
XF = 12  # кроссфейд между сценами, кадров при 30 к/с (0,4 с)

# Сцены и обрезка (секунды записи от начала сцены). Длины подогнаны
# так, чтобы ничего не стояло без движения дольше полсекунды.
TIMELINE = [
    ('s1', 0.4, None),
    ('s2', 0.1, None),
    ('s3', 0.2, None),
    ('s4', 0.2, None),
    ('s5', 0.2, None),
    ('s6', 0.1, None),
    ('s6b', 0.2, None),
    ('s7', 0.1, None),
    ('s8', 0.0, None),
]
PULL = 2.0  # отъезд камеры в последние 2 с


def load_rgba(p):
    im = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    return im  # BGRA


laptop = load_rgba('assets/laptop.png')
glare = load_rgba('assets/glare.png')
shadow = load_rgba('assets/shadow.png')
text = load_rgba('assets/text.png')

# Перспектива: плоская крышка → трапеция; экран — её часть.
flat = np.float32([[0, 0], [F['w'], 0], [F['w'], F['h']], [0, F['h']]])
Hm = cv2.getPerspectiveTransform(flat, np.float32(G['lidQuad']))
scr_flat = np.float32([[F['sx'], F['sy']], [F['sx'] + F['sw'], F['sy']],
                       [F['sx'] + F['sw'], F['sy'] + F['sh']], [F['sx'], F['sy'] + F['sh']]])
scr_quad = cv2.perspectiveTransform(scr_flat[None], Hm)[0]
x0, y0 = np.floor(scr_quad.min(0)).astype(int) - 2
x1, y1 = np.ceil(scr_quad.max(0)).astype(int) + 2


def screen_warp(src_h, src_w):
    s = np.float32([[0, 0], [src_w, 0], [src_w, src_h], [0, src_h]])
    M = cv2.getPerspectiveTransform(s, scr_quad - np.float32([x0, y0]))
    return M


# Мир без экрана: тень + ноутбук (премультиплицированные).
def over(dst_rgb, dst_a, src):
    a = src[..., 3:4]
    return dst_rgb * (1 - a) + src[..., :3] * a, dst_a * (1 - a) + a


world_rgb = np.zeros((H, W, 3), np.float32)
world_a = np.zeros((H, W, 1), np.float32)
world_rgb, world_a = over(world_rgb, world_a, shadow)
world_rgb, world_a = over(world_rgb, world_a, laptop)

SRC_H, SRC_W = 1800, 2880
Msc = screen_warp(SRC_H, SRC_W)
mask_src = np.ones((SRC_H, SRC_W), np.float32)
scr_mask = cv2.warpPerspective(mask_src, Msc, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)[..., None]
glare_roi = glare[y0:y1, x0:x1]


def world_with_screen(scr_bgr):
    """scr_bgr: float32 1800×2880×3 → (rgb, a) мира 3840×2160."""
    w = cv2.warpPerspective(scr_bgr, Msc, (x1 - x0, y1 - y0), flags=cv2.INTER_AREA)
    rgb = world_rgb.copy(); a = world_a.copy()
    roi = rgb[y0:y1, x0:x1]
    roi[:] = roi * (1 - scr_mask) + w * scr_mask
    ga = glare_roi[..., 3:4] * scr_mask
    roi[:] = roi * (1 - ga) + glare_roi[..., :3] * ga
    return rgb, a


# ── кадры экрана ───────────────────────────────────────────────────
def scene_frames(name, t0, t1):
    fs = sorted(glob.glob(f'frames/{name}/*.jpg'))
    a = int(t0 * FPS_IN); b = len(fs) if t1 is None else int(t1 * FPS_IN)
    fs = fs[a:b]
    return [fs[i:i + 1] for i in range(0, len(fs) - 1, 2)]  # каждый второй кадр → 30 к/с (без смешивания: на скролле не двоится)


def build_sequence():
    """Список элементов: [(пары_A, вес_A), (пары_B, вес_B)] на кадр."""
    seq = []
    scenes = [scene_frames(*s) for s in TIMELINE]
    for k, fr in enumerate(scenes):
        items = [[(fr[i], 1.0)] for i in range(len(fr))]
        if k == 0:
            seq.extend(items); continue
        # кроссфейд: последние XF кадров seq смешиваются с первыми XF новой
        for i in range(XF):
            w = (i + 1) / (XF + 1)
            w = w * w * (3 - 2 * w)
            j = len(seq) - XF + i
            seq[j] = [(p, wt * (1 - w)) for p, wt in seq[j]] + [(fr[i], w)]
        seq.extend(items[XF:])
    return seq


_cache = {}
def read(p):
    if p not in _cache:
        if len(_cache) > 8: _cache.clear()
        _cache[p] = cv2.imread(p).astype(np.float32) / 255
    return _cache[p]


def screen_at(item):
    acc = None
    for pair, wt in item:
        im = sum(read(p) for p in pair) / len(pair)  # смешивание 2 кадров 60→30
        acc = im * wt if acc is None else acc + im * wt
    return acc


# ── фон ────────────────────────────────────────────────────────────
def bg_main(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w * 0.5) / (w * 0.75)) ** 2 + ((yy - h * 0.42) / (h * 0.9)) ** 2)
    c0 = np.array([248, 248, 250], np.float32) / 255  # BGR ~ светло-серый
    c1 = np.array([214, 211, 208], np.float32) / 255
    t = np.clip(r, 0, 1)[..., None] ** 1.4
    out = c0 * (1 - t) + c1 * t
    out += (np.random.RandomState(1).rand(h, w, 1).astype(np.float32) - 0.5) / 255  # против полос
    return out


def bg_vertical(w, h):
    # «Голубое стекло» сайта: первый экран главной, сильно размытый.
    src = cv2.imread(sorted(glob.glob('frames/s1/*.jpg'))[0]).astype(np.float32) / 255
    src = src[0:1800, 1500:2880]  # правая, «стеклянная» часть героя с кристаллом
    s = max(w / src.shape[1], h / src.shape[0])
    src = cv2.resize(src, (int(src.shape[1] * s) + 2, int(src.shape[0] * s) + 2))
    src = src[:h, :w]
    src = cv2.GaussianBlur(src, (0, 0), 60)
    tint = np.array([250, 232, 214], np.float32) / 255  # голубой (BGR)
    return src * 0.55 + tint * 0.45


def place(dst, rgb, a, scale, cx, cy, rot=False):
    """Вставить мир (W×H) в кадр dst с масштабом scale, центр мира → (cx, cy).
    rot — повернуть на 90° по часовой (основание ноутбука слева)."""
    if rot:
        M = np.float32([[0, -scale, cx + H / 2 * scale], [scale, 0, cy - W / 2 * scale]])
    else:
        M = np.float32([[scale, 0, cx - W / 2 * scale], [0, scale, cy - H / 2 * scale]])
    h, w = dst.shape[:2]
    pre = rgb * a
    p = cv2.warpAffine(pre, M, (w, h), flags=cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR)
    al = cv2.warpAffine(a, M, (w, h), flags=cv2.INTER_LINEAR)[..., None]
    return dst * (1 - al) + p


def put_text(dst, alpha, scale, cx, cy):
    if alpha <= 0: return dst
    t = cv2.resize(text, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    th, tw = t.shape[:2]
    x = int(cx - tw / 2); y = int(cy - th / 2)
    roi = dst[y:y + th, x:x + tw]
    a = t[..., 3:4] * alpha
    roi[:] = roi * (1 - a) + t[..., :3] * a
    return dst


ease = lambda t: t * t * (3 - 2 * t)


def render(mode, seq):
    if mode == 'main':
        w, h = 1920, 1080; bg = bg_main(w, h)
        s0, s1 = 0.486, 0.43; cy0, cy1 = 544, 498
        ty, tscale = 1004, 0.42
    elif mode == 'rotated':
        w, h = 1080, 1920; bg = bg_main(w, h)
        s0, s1 = 0.5, 0.40; cy0, cy1 = 960, 860
        ty, tscale = 1690, 0.46
    else:
        w, h = 1080, 1920; bg = bg_vertical(w, h)
        s0, s1 = 0.292, 0.262; cy0, cy1 = 900, 860
        ty, tscale = 1300, 0.40
    n = len(seq); npull = int(PULL * FPS)
    for i, item in enumerate(seq):
        t = ease(max(0.0, (i - (n - npull)) / npull))
        rgb, a = world_with_screen(screen_at(item))
        s = s0 + (s1 - s0) * t; cy = cy0 + (cy1 - cy0) * t
        fr = place(bg.copy(), rgb, a, s, w / 2 + (30 if mode == 'rotated' else 0), cy, rot=(mode == 'rotated'))
        fr = put_text(fr, ease(min(1, max(0, (t - 0.25) / 0.75))), tscale, w / 2, ty)
        if mode == 'vertical':
            fr = put_text(fr, 0.75, 0.22, w / 2, h - 90)
        yield (np.clip(fr, 0, 1) * 255 + 0.5).astype(np.uint8)


def encode(mode, path):
    seq = build_sequence()
    w, h = (1920, 1080) if mode == 'main' else (1080, 1920)
    print(mode, len(seq), 'кадров =', len(seq) / FPS, 'с')
    ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}',
                           '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
                           '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-an', path],
                          stdin=subprocess.PIPE)
    for k, fr in enumerate(render(mode, seq)):
        ff.stdin.write(fr.tobytes())
        if k % 100 == 0: print(k, flush=True)
    ff.stdin.close(); ff.wait()


if __name__ == '__main__':
    import os; os.makedirs('out', exist_ok=True)
    m = sys.argv[1]
    if m == 'main': encode('main', 'out/site-tour-1920x1080.mp4')
    elif m == 'vertical': encode('vertical', 'out/site-tour-1080x1920.mp4')
    elif m == 'rotated': encode('rotated', 'out/site-tour-1080x1920-povorot.mp4')
    elif m == 'cover':
        seq = build_sequence()
        fr = next(render('main', seq[40:41] + [seq[40]] * 200))  # главная, без отъезда
        cv2.imwrite('out/cover.jpg', fr, [cv2.IMWRITE_JPEG_QUALITY, 94])
    elif m == 'test':
        # проверка геометрии на кадре s1
        seq = [[([sorted(glob.glob('frames/s1/*.jpg'))[100]], 1.0)]] * 70
        for k, fr in enumerate(render(sys.argv[2] if len(sys.argv) > 2 else 'main', seq)):
            if k in (0, 69): cv2.imwrite(f'qa/test-{k}.jpg', fr)
