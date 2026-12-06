# Builds public/footer/hands.png from a Creation of Adam photo. See docs/research/footer-hands.md.
# Needs: pip install opencv-python-headless numpy
# Usage: python3 scripts/footer-hands-mask.py creation-of-adam.jpg public/footer/hands.png
#
# The hands are drawn as a line drawing: the silhouette of each hand plus the strongest inner edges
# (the gaps and overlaps between the fingers), with the light kept only as a soft fill.
# Output channels: R = light (0..255), G = which hand (0 left, 255 right), B = line, A = hand mask.
import sys, numpy as np, cv2

src, out = sys.argv[1], sys.argv[2]
S = 4                                   # work at 4x the crop so the lines are smooth
X0, Y0, X1, Y1 = 196, 222, 616, 302     # the two hands in the 1280x580 source
SPLIT = 289                             # x of the fingertip gap in the crop

im = cv2.imread(src)[Y0:Y1, X0:X1]
im = cv2.resize(im, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
im = cv2.bilateralFilter(im, 9, 40, 9)  # smooth the plaster, keep the edges

# Silhouette: skin is warm and saturated, the plaster behind it is pale and grey. Shadowed fingers
# are dark but still saturated, so they stay in.
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
h, s, v = [hsv[..., i] for i in range(3)]
skin = ((s > 60) & (h >= 2) & (h <= 24) & (v > 45)).astype(np.uint8) * 255
skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
n, lab, st, _ = cv2.connectedComponentsWithStats(skin, 8)
keep = np.zeros_like(skin)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 600 * S * S:
        keep[lab == i] = 255
keep = (cv2.GaussianBlur(keep, (0, 0), 2.5) > 127).astype(np.uint8) * 255
# Fill small holes (a highlight on a knuckle or a nail), which would draw as stray rings.
n, lab, st, _ = cv2.connectedComponentsWithStats(255 - keep, 4)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] < 2500:
        keep[lab == i] = 255

# Inner lines: the strongest luminance edges inside the hand, short specks and fresco cracks dropped.
lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
can = cv2.Canny(cv2.GaussianBlur(lum, (0, 0), 1.6), 30, 70)
can = cv2.bitwise_and(can, cv2.erode(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))))
n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(can, np.ones((3, 3), np.uint8)), 8)
lines = np.zeros_like(can)
for i in range(1, n):
    if max(st[i, cv2.CC_STAT_WIDTH], st[i, cv2.CC_STAT_HEIGHT]) > 50:
        lines[lab == i] = 255
lines = cv2.dilate(cv2.bitwise_and(lines, can), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))

# Outline: the silhouette's contour, about one screen cell thick.
cnts, _ = cv2.findContours(keep, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
sil = np.zeros_like(keep)
cv2.drawContours(sil, cnts, -1, 255, 5, lineType=cv2.LINE_AA)
line = cv2.max(cv2.bitwise_and(sil, keep), lines)

L = lum.astype(np.float32) / 255
vals = L[keep > 0]
lo, hi = np.percentile(vals, 3), np.percentile(vals, 99)
shade = np.clip((L - lo) / (hi - lo), 0, 1)

rgba = np.zeros(im.shape[:2] + (4,), np.uint8)
# 8 light levels and nothing outside the hand: the fill is dithered anyway, and the PNG stays small.
rgba[..., 0] = np.where(keep > 0, np.round(shade * 7) * 36, 0).astype(np.uint8)
rgba[..., 1] = 0
rgba[..., 1] = np.where((np.arange(im.shape[1])[None, :] > SPLIT * S) & (keep > 0), 255, 0)
rgba[..., 2] = line
rgba[..., 3] = keep
cv2.imwrite(out, cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_PNG_COMPRESSION, 9])
print(im.shape[1], im.shape[0])
