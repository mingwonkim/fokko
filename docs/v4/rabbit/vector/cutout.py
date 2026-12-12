# 원화 PNG에서 바깥 흰 배경과 왼쪽 위 생성기 표시만 지워 투명 PNG로 만든다. 그림 자체는 손대지 않는다.
# 사용: python3 cutout.py <원화.png> <출력.png>
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

im = Image.open(sys.argv[1]).convert('RGB')
a = np.asarray(im).astype(float)
lum = 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]
line = lum < 200
# 바깥 = 가장자리에서 이어진 '바탕색'(거의 흰 무채색) 영역. 털은 살짝 노래서(R-B ≥ 8) 바탕과 갈린다.
# 선이 끊긴 곳(속도선·바퀴 잔상)으로도 털 안쪽이 새지 않는다. 선 가장자리 번짐 3px은 바깥에 넣어 알파로 처리.
R, G, B = a[..., 0], a[..., 1], a[..., 2]
bgc = (lum > 240) & ((R - B) < 6)
lab, _ = ndi.label(bgc)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
outside = ndi.binary_dilation(np.isin(lab, list(edge)), iterations=3) & ~line
# 바깥 쪽 선 가장자리 번짐은 밝기로 알파를 주고 색은 선 색으로 둔다(테두리 손실 없이)
bg = np.median(np.concatenate([lum[:40, -200:].ravel(), lum[-40:, :200].ravel(), lum[-40:, -200:].ravel()])) - 4  # 바탕 밝기(그림마다 조금씩 다름)
alpha = np.where(outside, np.clip((bg - lum) / (bg - 73), 0, 1), 1.0)
rgb = np.where(outside[..., None], np.array([73, 56, 47], float), a)
out = np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8)
out[:100, :100, 3] = 0  # 왼쪽 위 생성기 표시
Image.fromarray(out).save(sys.argv[2])
