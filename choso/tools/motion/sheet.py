"""動きの一覧画像：python sheet.py 入力.json 出力.png [--views side,front,back] [--n 24] [--h 230]
入力は rig.mjs の dump（{frames:[{t,m:[21*12],pos,face,grip,tip,hit}],title}）。右の手足は赤、左は青、刃は黄（当たりの間は白）。床の線は50cmごと。"""
import sys, json, ctypes, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); G = HERE + '/../../game/assets/chars/player'; SO = os.environ.get('RASTER', '/tmp/claude-0/s/678062605581/scratchpad/motion/raster.so'); L = ctypes.CDLL(SO)
J = json.load(open(G + '.json')); N = J['verts']; B = open(G + '.bin', 'rb').read(); o = 0
def at(t, s):
    global o; a = np.frombuffer(B, t, N * s, o).reshape(N, s).copy(); o += a.nbytes; return a
V = at(np.float32, 3); UV = at(np.float32, 2); at(np.int8, 4); SI = at(np.uint8, 4); SW = at(np.uint8, 4); IDX = np.frombuffer(B, np.uint32, J['index'], o).astype(np.int32).copy()
BN = J['bones']; main = SI[np.arange(N), SW.argmax(1)]
def tone(b): return [.80, .42, .36] if b[-1] == 'R' and b not in ('R',) else [.38, .52, .82] if b[-1] == 'L' else [.66, .64, .60]
COL = np.array([tone(BN[i]) for i in main], np.float32); COL *= (.86 + .14 * np.array([BN[i][:4] in ('foot', 'hand', 'toeL', 'toeR', 'head') for i in main]))[:, None]
P_ = lambda a: a.ctypes.data_as(ctypes.c_void_p)
def box(a, b, w, t, side):  # 刃：a→b の板
    d = b - a; d = d / np.linalg.norm(d); s = side - d * (side @ d); s /= np.linalg.norm(s) + 1e-9; n = np.cross(d, s); q = [p + s * x * w + n * y * t for p, e in ((a, 1), (b, .25)) for x, y in ((-e, -1), (e, -1), (e, 1), (-e, 1))]; f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (0, 1, 2, 3), (4, 5, 6, 7)]; return np.array(q, np.float32), np.array([i for a in f for i in (a[0], a[1], a[2], a[0], a[2], a[3])], np.int32)
VIEWS = {'side': (90, 0), 'left': (-90, 0), 'front': (0, 0), 'back': (180, 0), 'cam': (180 + 28, 14), 'q': (40, 10), 'top': (180, 80)}
def draw(D, views, h, n, follow=1):
    F = D['frames']; F = [F[i] for i in np.unique(np.linspace(0, len(F) - 1, n).round().astype(int))]; w = int(h * D.get('ar', .80)); top = 16; W, H = w * len(F), (h + top) * len(views); im = np.full((H, W, 3), 34, np.uint8); Z = np.full((H, W), -1e9, np.float32); face0 = D.get('view', F[0]['face']); s = h / D.get('span', 2.35); tags = []
    for r, vn in enumerate(views):
        yaw, pit = VIEWS[vn]
        for c, f in enumerate(F):
            a = np.radians(yaw) + (f['face'] if D.get('turn') else face0); p = np.radians(pit); ez = np.array([np.sin(a) * np.cos(p), np.sin(p), np.cos(a) * np.cos(p)], np.float32); ex = np.array([np.cos(a), 0, -np.sin(a)], np.float32); ey = np.cross(ez, ex).astype(np.float32); pos = np.array(f['pos'], np.float32); C = pos.copy(); C[1] = f.get('base', pos[1]); x0, y0 = c * w + w / 2, (r + 1) * (h + top) - h * .13; cl = (c * w, r * (h + top) + top, (c + 1) * w, (r + 1) * (h + top))
            # 床の升目
            fl = [];
            for k in np.arange(-6, 7):
                for q in (0, 1):
                    g = (np.floor(C[[0, 2]] / .5) + k) * .5; A = np.array([g[0], C[1], C[2] - 3]) if q == 0 else np.array([C[0] - 3, C[1], g[1]]); E = np.array([g[0], C[1], C[2] + 3]) if q == 0 else np.array([C[0] + 3, C[1], g[1]]); sd = np.array([1, 0, 0]) if q == 0 else np.array([0, 0, 1]); fl.append(box(A.astype(np.float32), E.astype(np.float32), .006, .002, sd.astype(np.float32)))
            Lt = (ez * .5 + ey * .75 + ex * -.45); Lt = (Lt / np.linalg.norm(Lt)).astype(np.float32)
            def T(P, I, col): P = np.ascontiguousarray(P, np.float32); CC = np.ascontiguousarray(np.broadcast_to(np.array(col, np.float32), P.shape)); L.tris(len(I), P_(I), P_(P), P_(CC), P_(C), P_(ex), P_(ey), P_(ez), ctypes.c_float(s), ctypes.c_float(x0), ctypes.c_float(y0), *cl, W, P_(Z), P_(im), P_(Lt))
            for P, I in fl: T(P, I, (.42, .42, .42))
            if D.get('slab') and vn != 'front':  # 崖：z=slab[0] の面と上の面
                z0, yt = D['slab']; lo = C[1] - .3; hi = min(yt, C[1] + 2.3)
                if hi > lo: hw = .5 if vn == 'side' else 1.3; q = np.array([[pos[0] + sx * hw, y, z0 + zz] for y in (lo, hi) for sx, zz in ((-1, 0), (1, 0), (1, 1.2), (-1, 1.2))], np.float32); T(q, np.array([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7], np.int32), (.24, .25, .27))
            M = np.array(f['m'], np.float32).reshape(21, 12); M = np.ascontiguousarray(M); O = np.zeros((N, 3), np.float32); L.skin(N, P_(V), P_(SI), P_(SW), P_(M), P_(O)); T(O, IDX, COL)
            if f.get('cape'):  # マント
                cp = np.array(f['cape'], np.float32).reshape(-1, 3); rw = f['cw']; rh = len(cp) // rw; q = (np.arange(rh - 1)[:, None] * rw + np.arange(rw - 1)[None]).ravel(); T(cp, np.stack([q, q + rw, q + 1, q + 1, q + rw, q + rw + 1], 1).ravel().astype(np.int32), (.62, .30, .26))
            if f.get('tip'):
                g, t = np.array(f['grip'], np.float32), np.array(f['tip'], np.float32); d = (t - g); sd = np.array(f.get('edge', [0, 0, 1]), np.float32); T(*box(g - d * .16, t, .026, .005, sd), (1, 1, 1) if f.get('hit') else (.95, .82, .30)); T(*box(g + d * .06 - sd * .09, g + d * .06 + sd * .09, .015, .015, d), (.6, .5, .3))
            tags.append((c * w + 4, r * (h + top) + 2, f"{f['t']:.2f}" + (' ●' if f.get('hit') else '') + (' ' + f['tag'] if f.get('tag') else '')))
    I = Image.fromarray(im); d = ImageDraw.Draw(I)
    for x, y, t in tags: d.text((x, y), t, fill=(230, 220, 170))
    d.text((W - 8 * len(D.get('title', '')), 2), D.get('title', ''), fill=(255, 255, 255)); return I
if __name__ == '__main__':
    a = sys.argv; opt = lambda k, v: a[a.index(k) + 1] if k in a else v; D = json.load(open(a[1])); draw(D, opt('--views', 'side,front,cam').split(','), int(opt('--h', 230)), int(opt('--n', 24))).save(a[2])
