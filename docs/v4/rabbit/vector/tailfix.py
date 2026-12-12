# 꼬리 분홍을 귀 안쪽보다 한 단계 연한 TAIL 색으로 바꾼다(주인님: 꼬리가 진해 보여 튐). 모양·선·다른 색은 그대로.
# 아래쪽 절반에 있는 분홍 덩어리(꼬리)를 찾고, 선 가장자리 번짐은 선 색과의 비율을 지켜 다시 칠한다.
# 사용: python3 tailfix.py <입력.png> <출력.png>   (RGBA 유지)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

LINE = np.array([73, 56, 47], float)
TAIL = np.array([248, 204, 196], float)


def fix(img):
    rgba = np.asarray(img.convert('RGBA')).astype(float)
    a = rgba[..., :3]
    h = a.shape[0]
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    pink = (R - G > 40) & (R > 170) & (rgba[..., 3] > 200)
    lab, n = ndi.label(pink)
    comps = [(i, a[lab == i].mean(0), ndi.center_of_mass(lab == i)) for i in range(1, n + 1) if (lab == i).sum() > 300]
    low = [(cx, i, m) for i, m, (cy, cx) in comps if cy > h * 0.45]
    tails = [max(low, key=lambda t: t[0])[1:]] if low else []  # 꼬리 = 아래쪽 분홍 중 가장 오른쪽 하나(볼은 건드리지 않음)
    if not tails:
        return img, None
    out = rgba.copy()
    for i, m in tails:
        reg = ndi.binary_dilation(lab == i, iterations=4)
        lum = a @ [0.3, 0.59, 0.11]
        mlum = m @ [0.3, 0.59, 0.11]
        llum = LINE @ [0.3, 0.59, 0.11]
        w = np.clip((lum - llum) / (mlum - llum), 0, 1)[..., None]
        near = reg & (np.abs(a - (LINE + w[..., 0:1] * (m - LINE))).sum(-1) < 40)
        new = LINE + w * (TAIL - LINE)
        out[..., :3] = np.where(near[..., None], new, out[..., :3])
    return Image.fromarray(out.clip(0, 255).astype(np.uint8)), [(round(c), m.round()) for c, i2, m in [max(low, key=lambda t: t[0])]]


if __name__ == '__main__':
    im, info = fix(Image.open(sys.argv[1]))
    im.save(sys.argv[2])
    print(info)
