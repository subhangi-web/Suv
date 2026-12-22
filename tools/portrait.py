# Makes the two portrait files that the About cover uses, from photos/portrait.jpg:
#   photos/portrait-cut.webp   the photo without its background
#   photos/portrait-tone.webp  light and dark values that set how thick each drawn line is
# Run from the site folder: python3 tools/portrait.py   (needs opencv-python and numpy)
import cv2, numpy as np
im = cv2.imread('photos/portrait.jpg'); H, W = im.shape[:2]
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
# 1. Cut out the person. These starting areas fit the current photo; adjust them for a new one.
m = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
m[(lab[..., 0] > 205) & (hsv[..., 1] < 28)] = cv2.GC_PR_BGD
m[:50] = cv2.GC_BGD; m[:480, :90] = cv2.GC_BGD; m[:420, 545:] = cv2.GC_BGD
m[lab[..., 0] < 120] = cv2.GC_FGD
cv2.ellipse(m, (320, 300), (110, 150), 0, 0, 360, cv2.GC_FGD, -1)
cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
a = ((m == 1) | (m == 3)).astype(np.uint8) * 255
_, l, s, _ = cv2.connectedComponentsWithStats(a); a = ((l == 1 + np.argmax(s[1:, 4])) * 255).astype(np.uint8)
n, l, s, _ = cv2.connectedComponentsWithStats(255 - a)
for i in range(1, n):
    if s[i, 4] < 900: a[l == i] = 255
# pull the edge in slightly so no light background shows around the hair
soft = cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)), (0, 0), 1.2)
cv2.imwrite('photos/portrait-cut.webp', np.dstack([im, soft]), [cv2.IMWRITE_WEBP_QUALITY, 84])
# 2. Tone: sharpen features a little and lift the shadows so hair and blazer keep detail
L = lab[..., 0].astype(np.float32) / 255; on = a > 127
F = np.where(on, L, .25); T = L + .38 * (F - cv2.GaussianBlur(F, (0, 0), 16)) + .5 * (F - cv2.GaussianBlur(F, (0, 0), 4))
T = np.where(T < .42, T + .10 * np.sin(np.clip(T, 0, .42) / .42 * np.pi), T)
T = np.where(on, np.clip(T, 0, 1), .3)
t = cv2.resize(T.astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_AREA); b = cv2.resize(a, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
g = (t * 255).astype(np.uint8); cv2.imwrite('photos/portrait-tone.webp', np.dstack([g, b, g]), [cv2.IMWRITE_WEBP_QUALITY, 90])
