# qa_lum.py（QA、docs/154 K1）：同じコマを「出す・消す・出す・消す」の 4 回描いた画から、出し消しに揃って変わる画素だけを選び、出した画の輝度（0〜255、Rec.709）を測る。
#   同じコマを描き直しても時刻で揺れる物（約 800 画素）があるので、2 枚の差だけでは数えない。出した 2 枚どうしが揃い（差 ≤ 閾値/2）、出した・消したの 4 組がどれも閾値を越える画素
#   python3 tools/qa_lum.py on1.png off1.png on2.png off2.png [閾値=24]  → JSON {n, p50, p90, p99, max}
import sys, json
from PIL import Image
im = [Image.open(f).convert('RGB').load() for f in sys.argv[1:5]]; th = int(sys.argv[5]) if len(sys.argv) > 5 else 24
w, h = Image.open(sys.argv[1]).size; v = []
dd = lambda p, q: max(abs(p[0] - q[0]), abs(p[1] - q[1]), abs(p[2] - q[2]))
for y in range(h):
    for x in range(w):
        a1, b1, a2, b2 = im[0][x, y], im[1][x, y], im[2][x, y], im[3][x, y]
        if dd(a1, a2) <= th // 2 and min(dd(a1, b1), dd(a2, b2), dd(a1, b2), dd(a2, b1)) > th:
            v.append(0.2126 * a1[0] + 0.7152 * a1[1] + 0.0722 * a1[2])
v.sort(); q = lambda f: round(v[min(len(v) - 1, int(len(v) * f))], 1) if v else None
print(json.dumps({'n': len(v), 'p50': q(0.5), 'p90': q(0.9), 'p99': q(0.99), 'max': round(v[-1], 1) if v else None}))
