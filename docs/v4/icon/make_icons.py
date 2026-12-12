# 앱 아이콘 1차 시안 3안(12/13). 확정 토끼 그림(1080 투명)에서 줄이기만 한다(확대 금지, 샤프닝 금지).
# 1024 정사각 원본 + 안드로이드 적응형 안전 영역(가운데 지름 61%) 확인판 + 홈 화면 크기 비교판.
# 사용: python3 docs/v4/icon/make_icons.py
import numpy as np
from PIL import Image, ImageDraw, ImageFont

R = 'docs/v4/rabbit/'
O = 'docs/v4/icon/'
S = 1024


def art(name):
    im = Image.open(R + name).convert('RGBA')
    a = np.asarray(im)[..., 3]
    ys, xs = np.where(a > 128)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def place(bg, im, box):
    """im을 box(x0,y0,x1,y1) 안에 비율 유지로 맞춰 가운데 놓는다. 키우지 않는다."""
    c = Image.new('RGBA', (S, S), bg)
    bw, bh = box[2] - box[0], box[3] - box[1]
    k = min(bw / im.width, bh / im.height, 1.0)
    r = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c.alpha_composite(r, (box[0] + (bw - r.width) // 2, box[1] + (bh - r.height) // 2))
    return c, k


clear = art('states/rabbit-clear.png')
focus = art('states/rabbit-focus.png')
main = art('rabbit-main.png')

# A 전신 크게 · 노랑: 귀 끝이 안드로이드 안전 원 안에 들게 81%, 발은 아래 가장자리로 살짝 빠짐
ka = 0.81
hr = clear.resize((round(clear.width * ka), round(clear.height * ka)), Image.LANCZOS)
A = Image.new('RGBA', (S, S), '#F7C948')
A.alpha_composite(hr, ((S - hr.width) // 2 - 5, 185))

# B 집중 달리기 · 진한 민트(앱 강조색): 크게, 속도선(어두운 갈색 가는 선)은 밝은 크림색으로 바꿔 바탕에 묻히지 않게
fb = np.asarray(focus).astype(float)
lum = fb[..., :3] @ [0.3, 0.59, 0.11]
lines = (lum < 120) & (fb[..., 3] > 0)
speed = np.zeros(lines.shape, bool)
w = focus.width
h2 = focus.height
speed[int(h2 * 0.33): int(h2 * 0.62), : int(w * 0.30)] = True  # 속도선 자리만(귀·손 외곽선은 이 칸 밖)
speed[int(h2 * 0.62): int(h2 * 0.68), : int(w * 0.16)] = True  # 맨 아래 속도선(바로 오른쪽은 손)
mask = lines & speed
fb[mask, :3] = [236, 226, 206]
focus2 = Image.fromarray(fb.clip(0, 255).astype(np.uint8))
B, kb = place('#246454', focus2, (150, 150, 874, 874))

# C 원본 메인(하품) 전신 · 밤 남색: 다른 두 안과 표정·자세·색이 다르게(잠·쉬는 느낌)
C, kc = place('#2E3A66', main, (190, 130, 834, 894))

cands = [('A', '전신 크게 · 노랑', A, ka), ('B', '집중 달리기 · 진한 민트', B, kb), ('C', '원본 하품 · 밤 남색', C, kc)]
for key, _, im, k in cands:
    im.convert('RGB').save(f'{O}icon-{key}.png')
    print(key, '축소 배율', round(k, 3))


def ios(im, n):
    r = im.resize((n, n), Image.LANCZOS)
    m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.225), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(r, (0, 0), m)
    return out


def android(im, n):
    # 적응형: 108dp 캔버스 중 72dp가 보이고, 원형 마스크에서는 지름 72dp 원. 여기서는 1024 전체를 108dp로 보고 가운데 72/108을 원으로 자른다.
    v = int(S * 72 / 108)
    off = (S - v) // 2
    r = im.crop((off, off, off + v, off + v)).resize((n, n), Image.LANCZOS)
    m = Image.new('L', (n, n), 0)
    ImageDraw.Draw(m).ellipse((0, 0, n - 1, n - 1), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(r, (0, 0), m)
    return out


F = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 30)
f2 = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 22)

# 1) 3안 큰 그림 + 안전 영역 표시
sheet = Image.new('RGB', (3 * 520 + 40, 720), 'white')
d = ImageDraw.Draw(sheet)
for i, (key, label, im, _) in enumerate(cands):
    x = 20 + i * 520
    sheet.paste(ios(im, 480), (x, 60), ios(im, 480))
    g = im.resize((480, 480), Image.LANCZOS).convert('RGBA')
    ov = Image.new('RGBA', g.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    v = 480 * 72 / 108; s = 480 * 66 / 108
    od.ellipse(((480 - v) / 2, (480 - v) / 2, (480 + v) / 2, (480 + v) / 2), outline=(255, 255, 255, 200), width=2)
    od.ellipse(((480 - s) / 2, (480 - s) / 2, (480 + s) / 2, (480 + s) / 2), outline=(255, 60, 60, 230), width=3)
    d.text((x, 12), f'{key}  {label}', fill=(30, 30, 30), font=F)
    sm = Image.alpha_composite(g, ov).resize((120, 120), Image.LANCZOS)
    sheet.paste(sm, (x + 360, 570))
    d.text((x, 580), '오른쪽: 안드로이드 안전 영역\n흰 원 = 보이는 곳\n빨간 원 = 꼭 안에 둘 곳', fill=(90, 90, 90), font=f2)
sheet.save(O + 'icon-drafts.png')

# 2) 홈 화면 크기 비교: 60px(아이폰 실제 크기 감각), 48px, 안드로이드 원형 60px, 밝은·어두운 바탕
W = 1200
hs = Image.new('RGB', (W, 600), 'white')
d = ImageDraw.Draw(hs)
for row, (bg, name) in enumerate([((236, 230, 245), '밝은 바탕화면'), ((28, 30, 40), '어두운 바탕화면')]):
    y0 = 20 + row * 290
    d.rectangle((0, y0, W, y0 + 270), fill=bg)
    tc = (40, 40, 40) if row == 0 else (230, 230, 230)
    d.text((16, y0 + 8), name, fill=tc, font=f2)
    for i, (key, _, im, _) in enumerate(cands):
        x = 30 + i * 390
        a = ios(im, 60); hs.paste(a, (x, y0 + 60), a)
        b = ios(im, 48); hs.paste(b, (x + 90, y0 + 66), b)
        c = android(im, 60); hs.paste(c, (x + 170, y0 + 60), c)
        e = ios(im, 120); hs.paste(e, (x + 250, y0 + 40), e)
        d.text((x, y0 + 180), f'{key}', fill=tc, font=F)
        d.text((x, y0 + 220), '아이폰 60 · 48 · 안드로이드 60 · 크게 120', fill=tc, font=f2)
hs.save(O + 'icon-homescreen.png')
