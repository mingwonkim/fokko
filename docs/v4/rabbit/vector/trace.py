# 원화 PNG를 그대로 따라 그린 평면 벡터(SVG)로 바꾼다. 새로 해석하지 않는다.
# 색을 선·털·크림·분홍·입안으로 나누고 칸마다 potrace로 윤곽을 딴 뒤 겹쳐 쌓는다.
# 사용: python3 trace.py <원화.png> <출력.svg>
import re, subprocess, sys, tempfile, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

COLORS = {'fur': '#FFFAF3', 'cream': '#F5E4D4', 'pink': '#F2B3AA', 'mouth': '#D9756C', 'line': '#49382F', 'spark': '#F2B84B'}
CANVAS = 1024


def masks(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(int)
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    lum = 0.3 * R + 0.59 * G + 0.11 * B
    line = lum < 150
    line = ndi.binary_opening(line, iterations=1)
    # 바깥 = 가장자리에서 선을 건너지 않고 닿는 곳
    lab, _ = ndi.label(~line)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(edge))
    inside = ~outside & ~line
    sil = ndi.binary_fill_holes(~outside)
    mouth = inside & (G < 150) & (R > 150)
    pink = inside & ~mouth & (R - G > 32) & (R > 200)
    spark = inside & (R > 200) & (B < 140) & (G > 150)
    cream = inside & ~pink & ~mouth & ~spark & ((R - B) > 22) & (G < 240)
    clean = lambda m, n=1: ndi.binary_closing(ndi.binary_opening(m, iterations=n), iterations=n)
    return im.shape, {'fur': sil, 'cream': clean(cream, 2), 'pink': clean(pink), 'mouth': clean(mouth), 'spark': clean(spark), 'line': line}


def potrace(mask, h, w):
    with tempfile.TemporaryDirectory() as d:
        pbm = os.path.join(d, 'm.pbm')
        Image.fromarray(np.where(mask, 0, 255).astype(np.uint8)).convert('1').save(pbm)
        out = os.path.join(d, 'm.svg')
        subprocess.run(['potrace', pbm, '-s', '-o', out, '-t', '6', '-a', '1.1', '-O', '0.3', '--flat'], check=True)
        svg = open(out).read()
    tr = re.search(r'<g transform="([^"]+)"', svg).group(1)
    ds = re.findall(r'<path d="([^"]+)"', svg, re.S)
    return tr, ' '.join(x.replace('\n', ' ') for x in ds)


def main(src, dst):
    (h, w, _), ms = masks(src)
    k = CANVAS / w
    parts = []
    for name in ['fur', 'cream', 'pink', 'mouth', 'spark', 'line']:
        m = ms[name]
        if m.sum() < 40:
            continue
        tr, d = potrace(m, h, w)
        parts.append(f'<g id="{name}" transform="scale({k:.5f}) {tr}"><path d="{d}" fill="{COLORS[name]}" fill-rule="evenodd"/></g>')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS} {CANVAS}" width="{CANVAS}" height="{CANVAS}">\n' + '\n'.join(parts) + '\n</svg>\n'
    open(dst, 'w').write(svg)
    print('ok', dst, {n: int(m.sum()) for n, m in ms.items()})


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
