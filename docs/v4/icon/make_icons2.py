# 앱 아이콘 2차 시안(12/13): '귀로 소음을 덮은 토끼'. 진한 단색 배경 하나 + 흰 토끼 + 귀 안쪽 분홍.
# 그림: rabbit-earmuff.png(드리미나 GPT Image, 탱탱을 참고 이미지로, 배경만 지운 투명 PNG). 줄이기만 한다.
# 몸 아래가 그림에서 평평하게 잘려 있어, 맨 아래 줄을 아래로 늘려 아이콘 아래 가장자리까지 이어 붙인다(선 두 줄이 곧게 내려감).
# 사용: python3 docs/v4/icon/make_icons2.py <그림> <늘릴 줄(0=맨 아래-30)> <배율> <얼굴 x> <얼굴 y> <이름표>
#   1안: rabbit-earmuff.png 0 0.82 540 530 2a   2안: rabbit-earmuff2.png 880 0.76 540 600 2b
import numpy as np
from PIL import Image, ImageDraw, ImageFont

O = 'docs/v4/icon/'
S = 1024
import sys
SRC, CUTROW, K, FX, FY, TAG = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
BGS = [('D', '밤 남색', '#27325C'), ('E', '짙은 먹색', '#24272C'), ('F', '짙은 청록', '#134A4C')]

src = Image.open(O + SRC).convert('RGBA')
a = np.asarray(src).copy()
alpha = a[..., 3]
ys = np.where(alpha.max(1) > 128)[0]
bottom = ys.max()  # 몸 아래 잘린 줄
cut = CUTROW if CUTROW > 0 else bottom - 30  # 이 줄부터 아래로 늘림
a = np.concatenate([a[:cut], np.repeat(a[cut:cut + 1], 700, 0)])  # 아래로 길게 이어 붙이기(아이콘 밖까지)
art = Image.fromarray(a)
k = K
art = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS)
# 얼굴(두 눈 사이, 원본 약 (540, 570))이 아이콘 가운데 조금 아래로
ox, oy = 512 - round(FX * k), 512 - round(FY * k)


def icon(bg):
    c = Image.new('RGBA', (S, S), bg)
    c.alpha_composite(art.crop((0, 0, art.width, S - oy)), (ox, oy))
    return c


def ios(im, n):
    r = im.resize((n, n), Image.LANCZOS)
    m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.225), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(r, (0, 0), m)
    return out


def android(im, n):
    v = int(S * 72 / 108); off = (S - v) // 2
    r = im.crop((off, off, off + v, off + v)).resize((n, n), Image.LANCZOS)
    m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).ellipse((0, 0, n - 1, n - 1), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(r, (0, 0), m)
    return out


cands = []
for key, label, bg in BGS:
    im = icon(bg)
    im.convert('RGB').save(f'{O}icon{TAG}-{key}.png')
    cands.append((key, f'{label} {bg}', im))

F = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 30)
f2 = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 22)
sheet = Image.new('RGB', (3 * 520 + 40, 720), 'white')
d = ImageDraw.Draw(sheet)
for i, (key, label, im) in enumerate(cands):
    x = 20 + i * 520
    big = ios(im, 480); sheet.paste(big, (x, 60), big)
    g = im.resize((480, 480), Image.LANCZOS)
    od = ImageDraw.Draw(g)
    v = 480 * 72 / 108; s = 480 * 66 / 108
    od.ellipse(((480 - v) / 2, (480 - v) / 2, (480 + v) / 2, (480 + v) / 2), outline=(255, 255, 255), width=2)
    od.ellipse(((480 - s) / 2, (480 - s) / 2, (480 + s) / 2, (480 + s) / 2), outline=(255, 60, 60), width=3)
    sheet.paste(g.resize((120, 120), Image.LANCZOS), (x + 360, 570))
    d.text((x, 12), f'{key}  {label}', fill=(30, 30, 30), font=F)
    d.text((x, 580), '오른쪽: 안드로이드 안전 영역\n흰 원 = 보이는 곳\n빨간 원 = 꼭 안에 둘 곳', fill=(90, 90, 90), font=f2)
sheet.save(O + f'icon{TAG}-drafts.png')

W = 1200
hs = Image.new('RGB', (W, 600), 'white')
d = ImageDraw.Draw(hs)
for r, (bg, name) in enumerate([((236, 230, 245), '밝은 바탕화면'), ((28, 30, 40), '어두운 바탕화면')]):
    y0 = 20 + r * 290
    d.rectangle((0, y0, W, y0 + 270), fill=bg)
    tc = (40, 40, 40) if r == 0 else (230, 230, 230)
    d.text((16, y0 + 8), name, fill=tc, font=f2)
    for i, (key, _, im) in enumerate(cands):
        x = 30 + i * 390
        for img, pos in [(ios(im, 60), (x, y0 + 60)), (ios(im, 48), (x + 90, y0 + 66)), (android(im, 60), (x + 170, y0 + 60)), (ios(im, 120), (x + 250, y0 + 40))]:
            hs.paste(img, pos, img)
        d.text((x, y0 + 180), key, fill=tc, font=F)
        d.text((x, y0 + 220), '아이폰 60 · 48 · 안드로이드 60 · 크게 120', fill=tc, font=f2)
hs.save(O + f'icon{TAG}-homescreen.png')
print('k', k, 'offset', ox, oy)
