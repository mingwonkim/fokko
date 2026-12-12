# 앱 아이콘 4차 시안(12/13): 확정 '집중' 그림(states/rabbit-focus.png) 그대로 + '초집중' 연출. 새로 그리지 않는다.
# 배경: 어두운 단색 위에 흐린 빛 번짐·색 덩어리를 두고 가우시안 블러(카메라 얕은 심도). 토끼만 또렷.
# 오라: 토끼 윤곽을 조금 부풀린 모양을 크게 흐려 붉은빛으로, 몸 바로 바깥에서 시작해 부드럽게 옅어짐(채도 낮게).
# 속도선: 그림 왼쪽의 갈색 가는 선만 크림색으로 바꾸고 가로로 살짝 흐려 블러와 어울리게.
# 사용: python3 docs/v4/icon/make_icons4.py
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

O = 'docs/v4/icon/'
S = 1024


def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


src = Image.open('docs/v4/rabbit/states/rabbit-focus.png').convert('RGBA')
al = np.asarray(src)[..., 3]
ys, xs = np.where(al > 128)
src = src.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

# 속도선만 따로 떼어 낸다: 어두운 선 픽셀을 이어진 덩어리로 나눠, 몸 외곽선(가장 큰 덩어리)과 떨어진
# 왼쪽의 가로로 긴 작은 덩어리만 속도선으로 본다. 토끼 몸 픽셀은 손대지 않는다.
from scipy import ndimage as ndi
a = np.asarray(src).astype(float)
h, w = a.shape[:2]
lum = a[..., :3] @ [0.3, 0.59, 0.11]
dark = (lum < 200) & (a[..., 3] > 0)
lab, n = ndi.label(dark)
lines = np.zeros((h, w), bool)
for i, sl_ in enumerate(ndi.find_objects(lab), 1):
    hh, ww = sl_[0].stop - sl_[0].start, sl_[1].stop - sl_[1].start
    if sl_[1].stop < w * 0.36 and ww > 3 * hh and ww > 30:
        lines |= lab == i
lines = ndi.binary_dilation(lines, iterations=2) & (a[..., 3] > 0) & (lum < 235)
sl = np.zeros_like(a)
sl[lines, :3] = [250, 240, 220]
sl[lines, 3] = a[lines, 3] * 0.9
body = a.copy(); body[lines, 3] = 0
# 원본 가장자리의 반투명 밝은 번짐(흰 바탕 흔적)이 어두운 배경에서 흰 테두리로 보이지 않게, 반투명 가장자리는 선 색으로
edge = (body[..., 3] > 0) & (body[..., 3] < 200)
body[edge, :3] = [73, 56, 47]
# 몸과 떨어진 작은 점(원본의 티끌) 지우기
solid, nn = ndi.label(body[..., 3] > 20)
sizes = ndi.sum(np.ones_like(solid), solid, range(1, nn + 1))
for i, sz in enumerate(sizes, 1):
    if sz < 400:
        body[solid == i, 3] = 0
sp = sl
k = 9  # 가로 방향 흐림(움직임 흐림 느낌)
sp = sum(np.roll(sp, s_, axis=1) for s_ in range(-k, k + 1)) / (2 * k + 1)
speed = Image.fromarray(sp.clip(0, 255).astype(np.uint8))
body = Image.fromarray(body.clip(0, 255).astype(np.uint8))

SCALE = 620 / max(src.width, src.height)  # 토끼+오라가 안드로이드 안전 원(지름 626) 안에
size = (round(src.width * SCALE), round(src.height * SCALE))
body = body.resize(size, Image.LANCZOS)
speed = speed.resize(size, Image.LANCZOS)
PX, PY = (S - size[0]) // 2 + 10, (S - size[1]) // 2


def clean(layer, min_px):
    """흰 바탕 흔적인 아주 옅은 가루와 몸에서 떨어진 작은 티끌 점을 지운다."""
    a = np.array(layer)
    a[a[..., 3] < 12, 3] = 0
    lab, n = ndi.label(a[..., 3] > 0)
    sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
    for i, sz in enumerate(sizes, 1):
        if sz < min_px:
            a[lab == i, 3] = 0
    return Image.fromarray(a)


body = clean(body, 300)
speed = clean(speed, 60)


def background(bg_hex, seed):
    bg = hexrgb(bg_hex)
    im = Image.new('RGB', (S, S), bg)
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    # 흐린 주변: 큰 색 덩어리(책상·창문 같은 형태가 멀리 흐려진 느낌) + 작은 빛 번짐 몇 개
    for _ in range(6):
        x, y = rnd.uniform(0, S), rnd.uniform(0, S)
        rw, rh = rnd.uniform(180, 380), rnd.uniform(120, 300)
        d.ellipse([x - rw / 2, y - rh / 2, x + rw / 2, y + rh / 2], fill=mix(bg, (255, 255, 255), rnd.uniform(0.07, 0.15)))
    im = im.filter(ImageFilter.GaussianBlur(40))
    d = ImageDraw.Draw(im)
    for _ in range(9):
        x, y = rnd.uniform(0, S), rnd.uniform(0, S)
        if (x - 512) ** 2 + (y - 512) ** 2 < 400 ** 2:
            continue  # 토끼 둘레는 비움(귀 옆 얼룩처럼 보이지 않게)
        r = rnd.uniform(40, 80)
        tint = rnd.choice([(255, 214, 170), (255, 236, 214), (200, 220, 255)])
        d.ellipse([x - r, y - r, x + r, y + r], fill=mix(bg, tint, rnd.uniform(0.32, 0.5)))
    return im.filter(ImageFilter.GaussianBlur(16))


def aura_old(color_hex, strength):
    m = Image.new('L', (S, S), 0)
    m.paste(body.split()[3].point(lambda v: 255 if v > 40 else 0), (PX, PY))
    near = m.filter(ImageFilter.MaxFilter(27)).filter(ImageFilter.GaussianBlur(34))  # 몸 윤곽을 따라 붙는 빛
    far = m.filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(70))   # 멀리 옅게 퍼지는 빛
    m = Image.fromarray(np.maximum(np.asarray(near) * strength, np.asarray(far) * strength * 0.75).astype(np.uint8))
    col = Image.new('RGB', (S, S), hexrgb(color_hex))
    return col, m


def icon(bg_hex, aura_hex, strength, seed=5):
    im = background(bg_hex, seed).convert('RGBA')
    col, m = aura(aura_hex, strength)
    im = Image.composite(col.convert('RGBA'), im, m)
    im.alpha_composite(speed, (PX, PY))
    im.alpha_composite(body, (PX, PY))
    return im


def ios(im, n):
    r = im.resize((n, n), Image.LANCZOS)
    m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.225), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0)); out.paste(r, (0, 0), m); return out


def android(im, n):
    v = int(S * 72 / 108); off = (S - v) // 2
    r = im.crop((off, off, off + v, off + v)).resize((n, n), Image.LANCZOS)
    m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).ellipse((0, 0, n - 1, n - 1), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0)); out.paste(r, (0, 0), m); return out



BG = '#1B2342'  # 주인님 확정 (12/13)


def place(k):
    """확정 그림 그대로, 크기만 k배로 줄여 가운데 배치 (안드로이드 원형용)."""
    if k == 1:
        return body, speed, PX, PY
    sz = (round(body.width * k), round(body.height * k))
    return clean(body.resize(sz, Image.LANCZOS), 200), clean(speed.resize(sz, Image.LANCZOS), 40), PX + (body.width - sz[0]) // 2, PY + (body.height - sz[1]) // 2


def red_aura(b, px, py, reach, outer_op):
    """윤곽에서의 거리로 두 층: 안쪽은 진한 번짐, 바깥은 같은 빨강이 reach 만큼 부드럽게 퍼짐."""
    m = np.zeros((S, S), bool)
    al = np.asarray(b.split()[3]) > 40
    m[py:py + al.shape[0], px:px + al.shape[1]] = al
    m = ndi.binary_fill_holes(m)
    d = ndi.distance_transform_edt(~m)
    inner = 0.5 * np.exp(-(d / 55) ** 2)  # 테처럼 보이지 않게 넓고 옅게
    outer = outer_op * np.exp(-(d / (reach / 1.9)) ** 1.5)  # 윤곽 근처는 평평하게 진하고(테 없음) 바깥으로 부드럽게
    yy, xx = np.mgrid[0:S, 0:S]
    r = np.hypot(xx - S / 2, yy - S / 2)
    fade = np.clip((360 - r) / 70, 0.15, 1)  # 안드로이드 원 가장자리에서 옅게
    return np.maximum(inner, outer * fade)


def layers(reach, outer_op, color='#D81E2C', k=1.0, seed=5):
    """배경 레이어(남색+흐린 빛+빨간 오라)와 전경 레이어(속도선+토끼, 투명 바탕)."""
    b, sp, px, py = place(k)
    a = np.asarray(background(BG, seed).convert('RGB'), float)
    w = red_aura(b, px, py, reach * k, outer_op)[..., None]
    a = a * (1 - w) + np.array(hexrgb(color), float) * w
    bg = Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert('RGBA')
    fg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    fg.alpha_composite(sp, (px, py))
    fg.alpha_composite(b, (px, py))
    return bg, fg


def icon5(reach, outer_op, color='#D81E2C', k=1.0):
    bg, fg = layers(reach, outer_op, color, k)
    bg.alpha_composite(fg)
    return bg


LEVELS = {'M': (140, 0.65), 'S': (170, 0.85),
          # 주인님 12/13 '너무 쨍함' → 화면에 찍히는 가장 진한 곳이 C1 #A82C38·C2 #942F3B 근처가 되게(남색과 섞이는 것 감안한 원색)
          'C1': (165, 0.80, '#CB2E36'), 'C2': (160, 0.78, '#B23239')}
ANDROID_K = 0.8


def android_preview(key):
    reach, op, *c = LEVELS[key]
    bg, fg = layers(reach * (0.8 if key != 'M' else 1), op, *c, k=ANDROID_K)
    bg.alpha_composite(fg)
    return bg
cands = [('M', '조금 더 빨갛게', icon5(*LEVELS['M'])),
         ('S', '확실히 더 빨갛게', icon5(*LEVELS['S']))]
for key, _, im in cands:
    im.convert('RGB').save(f'{O}icon5-{key}.png')

F = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 28)
f2 = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 20)
N = len(cands)
sheet = Image.new('RGB', (N * 520 + 20, 700), 'white')
d = ImageDraw.Draw(sheet)
for i, (key, label, im) in enumerate(cands):
    x = 20 + i * 520
    big = ios(im, 480); sheet.paste(big, (x, 56), big)
    g = android_preview(key).resize((480, 480), Image.LANCZOS).convert('RGB')
    od = ImageDraw.Draw(g)
    v = 480 * 72 / 108; s = 480 * 66 / 108
    od.ellipse(((480 - v) / 2, (480 - v) / 2, (480 + v) / 2, (480 + v) / 2), outline=(255, 255, 255), width=2)
    od.ellipse(((480 - s) / 2, (480 - s) / 2, (480 + s) / 2, (480 + s) / 2), outline=(255, 60, 60), width=3)
    sheet.paste(g.resize((120, 120), Image.LANCZOS), (x + 360, 560))
    d.text((x, 12), f'{key}  {label}', fill=(30, 30, 30), font=F)
    d.text((x, 570), '오른쪽: 안드로이드 안전 영역\n흰 원 = 보이는 곳\n빨간 원 = 꼭 안에 둘 곳', fill=(90, 90, 90), font=f2)
sheet.save(O + 'icon5-drafts.png')

W = N * 390 + 40
hs = Image.new('RGB', (W, 600), 'white')
d = ImageDraw.Draw(hs)
for r_, (bgc, name) in enumerate([((236, 230, 245), '밝은 바탕화면'), ((28, 30, 40), '어두운 바탕화면')]):
    y0 = 20 + r_ * 290
    d.rectangle((0, y0, W, y0 + 270), fill=bgc)
    tc = (40, 40, 40) if r_ == 0 else (230, 230, 230)
    d.text((16, y0 + 8), name, fill=tc, font=f2)
    for i, (key, _, im) in enumerate(cands):
        x = 30 + i * 390
        for img, pos in [(ios(im, 60), (x, y0 + 60)), (ios(im, 48), (x + 90, y0 + 66)), (android(android_preview(key), 60), (x + 170, y0 + 60)), (ios(im, 120), (x + 250, y0 + 40))]:
            hs.paste(img, pos, img)
        d.text((x, y0 + 180), key, fill=tc, font=F)
        d.text((x, y0 + 220), '아이폰 60 · 48 · 안드로이드 60 · 크게 120', fill=tc, font=f2)
hs.save(O + 'icon5-homescreen.png')

# 고르면 바로 넣을 수 있게 두 단계 모두 내보내기: export/<M|S>/
import os
for key, (reach, op, *c) in LEVELS.items():
    out = f'{O}export/{key}/'
    os.makedirs(out, exist_ok=True)
    full = icon5(reach, op, *c).convert('RGB')
    full.save(out + 'icon-1024.png')                       # iOS·스토어(사각, 모서리는 OS가 깎음)
    full.resize((512, 512), Image.LANCZOS).save(out + 'icon-512.png')  # 구글 플레이 스토어
    bg, fg = layers(reach * (0.8 if key != 'M' else 1), op, *c, k=ANDROID_K)  # 안드로이드 적응형: 토끼 80%, S·S2는 남색 바탕이 보이게 퍼짐만 줄임
    bg.convert('RGB').save(out + 'android-icon-background.png')
    fg.save(out + 'android-icon-foreground.png')
    mono = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    mono.putalpha(fg.split()[3].point(lambda v: 255 if v > 100 else 0))
    mono.save(out + 'android-icon-monochrome.png')          # 테마 아이콘용 실루엣
    full.resize((48, 48), Image.LANCZOS).save(out + 'favicon.png')

# S와 차분 1·2 나란히 비교 (큰 아이콘·안드로이드 원형·홈 화면 60·48)
for key in ('C1', 'C2'):
    icon5(*LEVELS[key]).convert('RGB').save(f'{O}icon5-{key}.png')
cmp_ = Image.new('RGB', (3 * 560 + 20, 760), (236, 230, 245))
d = ImageDraw.Draw(cmp_)
for i, (key, label) in enumerate([('S', 'S (지금 앱)'), ('C1', '차분 1'), ('C2', '차분 2')]):
    x = 20 + i * 560
    im = icon5(*LEVELS[key])
    big = ios(im, 480); cmp_.paste(big, (x, 60), big)
    d.text((x, 14), label, fill=(30, 30, 30), font=F)
    for img, pos in [(ios(im, 60), (x, 580)), (ios(im, 48), (x + 90, 586)), (android(android_preview(key), 60), (x + 170, 580)), (ios(im, 120), (x + 260, 560))]:
        cmp_.paste(img, pos, img)
    d.text((x, 690), '아이폰 60 · 48 · 안드로이드 60 · 120', fill=(60, 60, 60), font=f2)
cmp_.save(O + 'icon5-S-vs-calm.png')
