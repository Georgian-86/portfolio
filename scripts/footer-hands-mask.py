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
# No closing filter: it would fill the dark gaps between the fingers.
m = Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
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
# Light, not shadow: on the night footer the hands are drawn in light pixels, so the dark gaps between
# the fingers stay empty. Unsharp-mask the luminance to pull the finger edges apart, then normalise.
lim = Image.fromarray((lum * 255).astype(np.uint8))
soft = np.asarray(lim.filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
sharp = lum + 1.6 * (lum - soft)
v = sharp[keep]; lo, hi = np.percentile(v, 4), np.percentile(v, 98)
shade = np.clip((sharp - lo) / (hi - lo), 0, 1) ** 1.25
# The shadows between the fingers are not hand: drop them from the mask so no pixel lands there.
keep = keep & (shade > 0.16)
# R = light (0..255), G = which hand (0 left, 255 right), A = mask
split = 289
rgba = np.zeros((H, W, 4), np.uint8)
rgba[..., 0] = (shade * 255).astype(np.uint8)
rgba[..., 1] = np.where(np.arange(W)[None, :] > split, 255, 0)
rgba[..., 3] = keep * 255
Image.fromarray(rgba, 'RGBA').save(out, optimize=True)
print(W, H)
