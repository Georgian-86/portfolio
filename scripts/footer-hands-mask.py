import sys, numpy as np
from PIL import Image, ImageFilter
from collections import deque
# Builds public/footer/hands.png from a Creation of Adam photo. See docs/research/footer-hands.md.
src, out = sys.argv[1], sys.argv[2]
X0, Y0, X1, Y1 = 196, 222, 616, 302
im = Image.open(src).convert('RGB').crop((X0, Y0, X1, Y1))
a = np.asarray(im).astype(np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
mx, mn = a.max(-1), a.min(-1)
sat = (mx - mn) / (mx + 1e-6)
d = mx - mn + 1e-6
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
skin = (sat > 0.23) & (hue > 6) & (hue < 50) & (mx > 0.36)
m = Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
M = np.asarray(m) > 127
H, W = M.shape
lab = np.zeros((H, W), int); keep = np.zeros_like(M)
n = 0
for y in range(H):
    for x in range(W):
        if M[y, x] and not lab[y, x]:
            n += 1; q = deque([(y, x)]); lab[y, x] = n; pts = []
            while q:
                cy, cx = q.popleft(); pts.append((cy, cx))
                for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                    ny, nx = cy+dy, cx+dx
                    if 0 <= ny < H and 0 <= nx < W and M[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = n; q.append((ny, nx))
            if len(pts) > 600:
                for p in pts: keep[p] = True
lum = (0.3 * r + 0.59 * g + 0.11 * b)
# shade: darker skin = denser pixels. Normalise inside the mask.
v = lum[keep]; lo, hi = np.percentile(v, 3), np.percentile(v, 97)
shade = np.clip((hi - lum) / (hi - lo), 0, 1)
# R = shade (0..255), G = which hand (0 left, 255 right), A = mask
split = 289
rgba = np.zeros((H, W, 4), np.uint8)
rgba[..., 0] = (shade * 255).astype(np.uint8)
rgba[..., 1] = np.where(np.arange(W)[None, :] > split, 255, 0)
rgba[..., 3] = keep * 255
Image.fromarray(rgba, 'RGBA').save(out, optimize=True)
print(W, H)
