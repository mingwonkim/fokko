# 앱 아이콘 3차 시안(12/13): 확정 토끼가 앞발로 귀를 막고 책 앞에서 집중 + '주위 공기가 바뀌는' 연출.
# 그림: rabbit-study2.png(1차 rabbit-study.png는 Fable '귀 늘어진 강아지, 정면 시선'으로 다시 그림. 드리미나 GPT Image, 탱탱을 참고 이미지로, 배경만 지운 투명 PNG). 토끼는 줄이기만 한다.
# 공기 연출은 코드로 그린다(2배 크기로 그려 줄여서 부드럽게): 바깥은 자잘한 소음 선·점, 토끼 둘레 원 안은 한 단계 밝고 조용함.
# 사용: python3 docs/v4/icon/make_icons3.py
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

O = 'docs/v4/icon/'
S = 1024
X = 2  # 그릴 때 배율
C = (512, 512)
R = 318  # 고요한 원 반지름: 안드로이드에서 보이는 원(반지름 341) 안에 소음 띠가 조금 남게


def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


art = Image.open(O + 'rabbit-study2.png').convert('RGBA')
al = np.asarray(art)[..., 3]
ys, xs = np.where(al > 128)
art = art.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
k = 540 / max(art.width, art.height)  # 원 안에 조용한 여백이 남게
art = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS)
AX, AY = C[0] - art.width // 2, C[1] - art.height // 2 + 10


def noise(d, bg, seed, kind):
    """원 바깥에만 자잘한 소음. kind: 'squiggle'(꼬불 선) / 'zigzag'(지그재그) / 'dots'(점)."""
    rnd = random.Random(seed)
    col = mix(bg, (245, 240, 228), 0.6)
    n = 0
    placed = []
    while n < 40:
        # 원 바로 바깥 띠(R+22 ~ R+150)에 몰아 둔다. 모서리는 비운다.
        a0 = rnd.uniform(0, 2 * math.pi)
        dist = R + 22 + abs(rnd.gauss(0, 55))
        if dist > R + 170:
            continue
        x, y = C[0] + math.cos(a0) * dist, C[1] + math.sin(a0) * dist
        if dist < R + 40 or any(math.hypot(x - px, y - py) < 62 for px, py in placed):
            continue  # 원 경계에 걸치거나 서로 뭉치지 않게
        placed.append((x, y))
        n += 1
        a = rnd.uniform(0, math.pi)
        L = rnd.uniform(30, 52)
        if kind == 'dots' and rnd.random() < 0.6:
            r = rnd.uniform(6, 11)
            d.ellipse([(x - r) * X, (y - r) * X, (x + r) * X, (y + r) * X], fill=col)
            continue
        pts = []
        steps = 12
        for i in range(steps + 1):
            t = i / steps - 0.5
            off = (math.sin(t * math.pi * 4) * 7) if kind != 'zigzag' else ((i % 2) * 2 - 1) * 7
            px = x + math.cos(a) * L * t - math.sin(a) * off
            py = y + math.sin(a) * L * t + math.cos(a) * off
            pts.append((px * X, py * X))
        d.line(pts, fill=col, width=8 * X, joint='curve')


def icon(bg_hex, style):
    bg = hexrgb(bg_hex)
    big = Image.new('RGB', (S * X, S * X), bg)
    d = ImageDraw.Draw(big)
    if style == 'cut':  # 원 경계에 걸치는 선들(원이 덮어 잘림)
        rnd = random.Random(3); col = mix(bg, (245, 240, 228), 0.6)
        for j in range(26):
            a0 = j / 26 * 2 * math.pi + rnd.uniform(-0.08, 0.08)
            r0, r1 = R - 40, R + rnd.uniform(45, 110)
            d.line([((C[0] + math.cos(a0) * r0) * X, (C[1] + math.sin(a0) * r0) * X), ((C[0] + math.cos(a0) * r1) * X, (C[1] + math.sin(a0) * r1) * X)], fill=col, width=7 * X)
    else:
        noise(d, bg, 7, {'circle': 'squiggle', 'glow': 'dots'}[style])
    cx, cy, r = C[0] * X, C[1] * X, R * X
    inner = mix(bg, (255, 255, 255), 0.26)
    if style == 'circle':
        # 원 안은 한 단계 밝은 같은 색, 경계는 깔끔하게(선 없음)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=inner)
    elif style == 'glow':
        # 부드러운 빛의 막: 가운데가 조금 밝고 가장자리로 갈수록 바탕색, 경계에 아주 옅은 선
        g = Image.new('L', big.size, 0)
        gd = ImageDraw.Draw(g)
        for i in range(60):
            rr = r * (1 - i / 60)
            gd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=int(255 * (i / 60) ** 0.6))
        light = Image.new('RGB', big.size, mix(bg, (255, 255, 255), 0.3))
        base = big.copy()
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=bg)
        big = Image.composite(light, big, g)
        d = ImageDraw.Draw(big)
    elif style == 'cut':
        # 소음이 원 경계에 부딪혀 잘린다: 원 경계까지 들어온 선을 원이 덮어 끊어 낸다
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=inner)
    im = big.resize((S, S), Image.LANCZOS).convert('RGBA')
    im.alpha_composite(art, (AX, AY))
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


TEAL, NAVY = '#134A4C', '#27325C'
cands = [('G', '고요한 원 · 청록', icon(TEAL, 'circle')), ('H', '빛의 막 · 청록', icon(TEAL, 'glow')),
         ('I', '소음이 원에서 끊김 · 청록', icon(TEAL, 'cut')), ('G2', '고요한 원 · 남색', icon(NAVY, 'circle'))]
for key, _, im in cands:
    im.convert('RGB').save(f'{O}icon3-{key}.png')

F = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 28)
f2 = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 20)
N = len(cands)
sheet = Image.new('RGB', (N * 420 + 20, 600), 'white')
d = ImageDraw.Draw(sheet)
for i, (key, label, im) in enumerate(cands):
    x = 20 + i * 420
    big = ios(im, 380); sheet.paste(big, (x, 56), big)
    g = im.resize((380, 380), Image.LANCZOS)
    od = ImageDraw.Draw(g)
    v = 380 * 72 / 108; s = 380 * 66 / 108
    od.ellipse(((380 - v) / 2, (380 - v) / 2, (380 + v) / 2, (380 + v) / 2), outline=(255, 255, 255), width=2)
    od.ellipse(((380 - s) / 2, (380 - s) / 2, (380 + s) / 2, (380 + s) / 2), outline=(255, 60, 60), width=3)
    sheet.paste(g.resize((110, 110), Image.LANCZOS), (x + 270, 460))
    d.text((x, 12), f'{key}  {label}', fill=(30, 30, 30), font=F)
    d.text((x, 470), '오른쪽: 안드로이드 안전 영역\n흰 원 = 보이는 곳\n빨간 원 = 꼭 안에 둘 곳', fill=(90, 90, 90), font=f2)
sheet.save(O + 'icon3-drafts.png')

W = N * 300 + 40
hs = Image.new('RGB', (W, 600), 'white')
d = ImageDraw.Draw(hs)
for r_, (bgc, name) in enumerate([((236, 230, 245), '밝은 바탕화면'), ((28, 30, 40), '어두운 바탕화면')]):
    y0 = 20 + r_ * 290
    d.rectangle((0, y0, W, y0 + 270), fill=bgc)
    tc = (40, 40, 40) if r_ == 0 else (230, 230, 230)
    d.text((16, y0 + 8), name, fill=tc, font=f2)
    for i, (key, _, im) in enumerate(cands):
        x = 30 + i * 300
        for img, pos in [(ios(im, 60), (x, y0 + 60)), (ios(im, 48), (x + 75, y0 + 66)), (android(im, 60), (x + 140, y0 + 60)), (ios(im, 90), (x + 205, y0 + 45))]:
            hs.paste(img, pos, img)
        d.text((x, y0 + 170), key, fill=tc, font=F)
        d.text((x, y0 + 210), '60 · 48 · 안드로이드 60 · 90', fill=tc, font=f2)
hs.save(O + 'icon3-homescreen.png')
