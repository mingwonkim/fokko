# 원화 v6-1 위에서 얼굴만 바꾸고(눈·입), 녹는 단계는 원화를 아래로 눌러 퍼뜨린 뒤 trace.py로 다시 따라 그린다.
# 머리·귀·몸 윤곽은 원화 그대로다. 새로 그리는 것은 눈·입·눈썹·반짝이·녹은 웅덩이뿐.
# 사용: python3 states.py <rabbit-v6-1.png> <출력 폴더>   → <폴더>/rabbit-<상태>.png(1080 원본 크기) 와 .svg
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(__file__))
import trace

LINE = (73, 56, 47)
FUR = (254, 250, 242)
MOUTH = (226, 140, 130)  # 선(밝기 150 미만)으로 읽히지 않게 원화 입안보다 살짝 밝게
PINK = (240, 180, 171)
SPARK = (242, 184, 75)
LEYE, REYE = (423, 507), (678, 532)  # 원화 눈 가운데(얼굴이 살짝 기울어 오른눈이 낮다)
NOSE = (535, 517)
BASE = 1045  # 발바닥 줄


def bez(p0, p1, p2, n=60):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def brush(d, pts, w):
    # 붓끝처럼 가운데 굵고 끝이 가는 선(원화의 초승달 눈과 같은 손맛)
    n = len(pts) - 1
    for i, (x, y) in enumerate(pts):
        r = w / 2 * (0.5 + 0.5 * math.sin(math.pi * i / n))
        d.ellipse([x - r, y - r, x + r, y + r], fill=LINE)


def erase_face(d):
    d.ellipse([336, 464, 498, 536], fill=FUR)   # 왼눈
    d.ellipse([592, 494, 752, 562], fill=FUR)   # 오른눈
    d.ellipse([492, 538, 576, 634], fill=FUR)   # 하품 입


# 눈
def eye_open(d, c, big=1.0):
    x, y = c
    rx, ry = 17 * big, 23 * big
    d.ellipse([x - rx, y - ry + 4, x + rx, y + ry + 4], fill=LINE)
    d.ellipse([x - 11 * big, y - 13 * big, x - 1 * big, y - 3 * big], fill=FUR)


def eye_happy(d, c):  # ^
    x, y = c
    brush(d, bez((x - 32, y + 12), (x, y - 28), (x + 32, y + 12)), 16)


def eye_closed(d, c):  # ∪ (원화와 같은 감은 눈)
    x, y = c
    brush(d, bez((x - 36, y - 8), (x, y + 28), (x + 36, y - 8)), 16)


def eye_droop(d, c):  # 살짝 처진 눈: 뜬 눈 윗부분을 눈꺼풀이 덮는다
    x, y = c
    eye_open(d, c)
    d.rectangle([x - 22, y - 26, x + 22, y - 5], fill=FUR)
    brush(d, bez((x - 26, y - 6), (x, y - 12), (x + 26, y - 6)), 14)
    d.ellipse([x - 10, y - 2, x - 2, y + 6], fill=FUR)


def eye_sag(d, c, s):  # 감고 바깥쪽이 처진 눈(s: 왼눈 1, 오른눈 -1)
    x, y = c
    brush(d, bez((x + 28 * s, y - 2), (x - 2 * s, y + 18), (x - 36 * s, y + 18)), 16)


def eye_lidded(d, c):  # 반쯤 감은 눈: 윗눈꺼풀 선 + 아래 반달
    x, y = c
    d.chord([x - 18, y - 14, x + 18, y + 26], 0, 180, fill=LINE)
    brush(d, bez((x - 32, y + 4), (x, y - 3), (x + 32, y + 6)), 15)


def brows_worry(d):
    for (x, y), s in ((LEYE, 1), (REYE, -1)):
        brush(d, bez((x - 24 * s, y - 34), (x - 4 * s, y - 38), (x + 18 * s, y - 54)), 13)


def brows_focus(d):
    for (x, y), s in ((LEYE, 1), (REYE, -1)):
        brush(d, bez((x - 24 * s, y - 46), (x, y - 44), (x + 20 * s, y - 40)), 13)


# 입 (코 아래)
MX, MY = 534, 548


def mouth_w(d):  # 토끼 입 ω
    brush(d, bez((MX - 24, MY - 4), (MX - 12, MY + 18), (MX, MY - 2)), 12)
    brush(d, bez((MX, MY - 2), (MX + 12, MY + 18), (MX + 24, MY - 4)), 12)


def mouth_open_smile(d):
    box = [MX - 26, MY - 22, MX + 26, MY + 26]
    d.chord(box, 0, 180, fill=LINE)
    d.chord([box[0] + 8, box[1] + 8, box[2] - 8, box[3] - 8], 0, 180, fill=MOUTH)
    d.chord([MX - 12, MY + 4, MX + 12, MY + 18], 180, 360, fill=PINK)


def mouth_o(d):
    d.ellipse([MX - 13, MY + 2, MX + 13, MY + 34], fill=LINE)
    d.ellipse([MX - 6, MY + 9, MX + 6, MY + 27], fill=MOUTH)


def mouth_flat(d):
    brush(d, bez((MX - 16, MY + 6), (MX, MY + 10), (MX + 16, MY + 6)), 12)


def mouth_wave(d):
    pts = [(MX - 24 + i, MY + 8 + 5 * math.sin(i / 48 * 2 * math.pi)) for i in range(49)]
    brush(d, pts, 12)


def sweat(d, c):  # 걱정 땀방울(털색 + 테두리)
    x, y = c
    pts = [(x + 22 * math.cos(a / 40 * math.pi), y + 22 * math.sin(a / 40 * math.pi)) for a in range(-6, 47)]
    d.polygon([(x, y - 52)] + pts, fill=FUR, outline=LINE, width=11)


def star(d, c, r):
    x, y = c
    pts = []
    for i in range(8):
        a = math.pi / 4 * i - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.38
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    d.polygon(pts, fill=PINK, outline=LINE, width=8)


def warp(im, sy, sx):
    a = np.asarray(im).astype(float)
    out = np.stack([ndi.map_coordinates(a[..., c], [sy, sx], order=1, cval=253) for c in range(3)], -1)
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def melt(im, m):
    # m 0..1: 발바닥을 기준으로 아래로 눌리고, 아래쪽일수록 옆으로 퍼진다. 위(귀)는 거의 그대로 폭.
    h, w = im.size[1], im.size[0]
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    sy = BASE - (BASE - yy) / (1 - 0.32 * m)
    t = np.clip((sy - 200) / (BASE - 200), 0, 1) ** 2
    return warp(im, sy, 540 + (xx - 540) / (1 + 0.55 * m * t))


def body_mask(im):
    a = np.asarray(im).astype(int)
    line = 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2] < 150
    lab, _ = ndi.label(~line)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return ndi.binary_fill_holes(~np.isin(lab, list(edge)))


def puddle(im, rx, ry):
    # 몸이 녹아 고인 둥근 방울. 몸 안쪽에는 테두리를 긋지 않아 몸이 웅덩이로 이어진다.
    body = ndi.binary_erosion(body_mask(im), iterations=9)
    cy = BASE - ry * 0.40
    pts = []
    for i in range(240):
        t = 2 * math.pi * i / 240
        x = 540 + rx * math.cos(t) * (1 + 0.05 * math.sin(3 * t + 0.7))
        dy = ry * math.sin(t) * (1 + 0.12 * math.sin(4 * t + 1))
        pts.append((x, cy + (dy * 0.5 if dy > 0 else dy)))
    fill = Image.new('L', im.size, 0)
    ring = Image.new('L', im.size, 0)
    ImageDraw.Draw(fill).polygon(pts, fill=255)
    ImageDraw.Draw(ring).line(pts + pts[:2], fill=255, width=13, joint='curve')
    f = np.asarray(fill) > 0
    r = (np.asarray(ring) > 0) & ~(body & (np.arange(im.size[1])[:, None] < cy + ry * 0.3))
    a = np.asarray(im).copy()
    a[f] = FUR
    a[r] = LINE
    return Image.fromarray(a)


def state(src, name):
    im = Image.open(src).convert('RGB')
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 90, 90], fill=(253, 253, 253))  # 왼쪽 위 생성기 표시 지움
    erase_face(d)
    # 녹는 5단계: 눈은 또렷 → 살짝 처짐 → 반감김 → 감김 → 감김+처짐, 한 방향으로만 변한다
    if name == 'clear':      # 탱탱
        eye_open(d, LEYE, 1.05); eye_open(d, REYE, 1.05); mouth_w(d)
    elif name == 'calm':     # 말랑
        eye_droop(d, LEYE); eye_droop(d, REYE); mouth_w(d)
    elif name == 'sleepy':   # 쭈글
        eye_lidded(d, LEYE); eye_lidded(d, REYE); mouth_flat(d)
    elif name == 'tired':    # 흐물
        eye_closed(d, LEYE); eye_closed(d, REYE); mouth_wave(d)
    elif name == 'asleep':   # 녹음
        eye_sag(d, LEYE, 1); eye_sag(d, REYE, -1); mouth_flat(d)
    elif name == 'focus':
        eye_open(d, LEYE); eye_open(d, REYE); brows_focus(d); mouth_flat(d)
    elif name == 'praise':
        eye_happy(d, LEYE); eye_happy(d, REYE); mouth_open_smile(d)
        star(d, (900, 420), 46); star(d, (195, 620), 34)
    elif name == 'ask':
        eye_open(d, LEYE, 1.1); eye_open(d, REYE, 1.1); mouth_o(d)
    elif name == 'worry':
        eye_open(d, LEYE, 0.9); eye_open(d, REYE, 0.9); brows_worry(d); mouth_wave(d)
        sweat(d, (868, 450))
    m = {'calm': 0.25, 'sleepy': 0.5, 'tired': 0.75, 'asleep': 1.0}.get(name, 0)
    if m:
        im = melt(im, m)
    if name == 'tired':
        im = puddle(im, 310, 80)
    if name == 'asleep':
        im = puddle(im, 440, 120)
    if name == 'ask':  # 두 배로 키워 기울인 뒤 줄인다(선 가장자리 울퉁불퉁 방지)
        big = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
        big = big.rotate(-5, center=(1080, BASE * 2), resample=Image.BICUBIC, fillcolor=(253, 253, 253))
        im = big.resize(im.size, Image.LANCZOS)
    return im


NAMES = ['clear', 'calm', 'sleepy', 'tired', 'asleep', 'focus', 'praise', 'ask', 'worry']

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    for n in (sys.argv[3:] or NAMES):
        p = os.path.join(out, f'rabbit-{n}.png')
        state(src, n).save(p)
        trace.main(p, os.path.join(out, f'rabbit-{n}.svg'))
