"""動きの映像を、本番の体の画像つきで軽く描く（ブラウザ無し・一コマ0.1秒ほど）。
 python film.py 入力.json 出力の頭 [--view play|side|front] [--w 480] → 出力の頭_00.jpg …（入力は rig.mjs の場面の記録。30コマ/秒に間引く）
 play：本番と同じ遊ぶカメラ（5.2m、54度、少し上から、遅れて付いてくる）"""
import sys, json, ctypes, os, numpy as np; from PIL import Image, ImageFilter
H_ = os.path.dirname(os.path.abspath(__file__)); G = H_ + '/../../../game/assets'; L = ctypes.CDLL(os.environ.get('RAS', '/tmp/claude-0/s/678062605581/scratchpad/motion/ras.so')); F = np.float32
J = json.load(open(G + '/chars/player.json')); N = J['verts']; B = open(G + '/chars/player.bin', 'rb').read(); o = 0
def at(t, s):
    global o; a = np.frombuffer(B, t, N * s, o).reshape(N, s).copy(); o += a.nbytes; return a
FM = J.get('fmt'); V = np.ascontiguousarray((np.array(J['lo'], F) + at(np.uint16, 4)[:, :3] / 65535 * np.array(J['sz'], F)).astype(F)) if FM == 2 else at(F, 3); UV = np.ascontiguousarray((at(np.uint16, 2) / 65535).astype(F)) if FM == 2 else at(F, 2); NR = np.ascontiguousarray(at(np.int8, 4)[:, :3].astype(F) / 127); SI = at(np.uint8, 4); SW = at(np.uint8, 4); IDX = np.frombuffer(B, np.uint16 if FM == 2 else np.uint32, J['index'], o).astype(np.int32).copy()
TEX = np.ascontiguousarray(np.array(Image.open(G + '/chars/player_color.webp').convert('RGB').resize((1024, 1024)))); rs = np.random.RandomState(3)
gt = Image.fromarray((np.clip(.42 + .10 * np.array(Image.fromarray((rs.rand(16, 16) * 255).astype('u1')).resize((512, 512), 3)) / 255 + .06 * rs.rand(512, 512) + .05 * np.array(Image.fromarray((rs.rand(90, 90) * 255).astype('u1')).resize((512, 512), 2)) / 255, 0, 1)[..., None] * [214, 200, 180]).astype('u1')); GT = np.ascontiguousarray(np.array(gt)); cl = np.ascontiguousarray(np.array(Image.open(G + '/tex/cloth_c.webp').convert('RGB').resize((256, 256)))) if os.path.exists(G + '/tex/cloth_c.webp') else GT
p_ = lambda a: a.ctypes.data_as(ctypes.c_void_p); f_ = ctypes.c_float; SUN = np.array([.55, .62, -.56], F); SUN /= np.linalg.norm(SUN)
def nrm(P, I): n = np.zeros_like(P); t = I.reshape(-1, 3); c = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); [np.add.at(n, t[:, k], c) for k in range(3)]; return np.ascontiguousarray((n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)).astype(F))
def blade(g, t, e):  # 両刃の剣：菱形の断面、鍔、柄
    d = t - g; Ln = np.linalg.norm(d); d /= Ln; s = e - d * (e @ d); s /= np.linalg.norm(s) + 1e-9; n = np.cross(d, s); P, I, C = [], [], []
    def bar(a, b, w0, w1, th, c): k = len(P); [P.append(q) for m, w in ((a, w0), (b, w1)) for q in (m + s * w, m + n * th, m - s * w, m - n * th)]; I.extend([(k + i, k + (i + 1) % 4, k + 4 + (i + 1) % 4) for i in range(4)] + [(k + i, k + 4 + (i + 1) % 4, k + 4 + i) for i in range(4)] + [(k + 4, k + 5, k + 6), (k + 4, k + 6, k + 7)]); C.extend([c] * 10)
    bar(g + d * .09, g + d * (Ln - .10), .030, .024, .006, 0); bar(g + d * (Ln - .10), t, .024, .001, .005, 0); bar(g - d * .16, g + d * .08, .013, .013, .013, 1); k = len(P); a, b = g + d * .085 - s * .10, g + d * .085 + s * .10
    for m in (a, b): P.extend([m + d * .013, m + n * .013, m - d * .013, m - n * .013])
    I.extend([(k + i, k + (i + 1) % 4, k + 4 + (i + 1) % 4) for i in range(4)] + [(k + i, k + 4 + (i + 1) % 4, k + 4 + i) for i in range(4)]); C.extend([1] * 8); P = np.array(P, F); I = np.array(I, np.int32); C = np.array(C); q = P[I].reshape(-1, 3); return np.ascontiguousarray(q), np.arange(len(q), dtype=np.int32).reshape(-1, 3), C
class Cam:
    def __init__(s): s.f = None; s.air = 0; s.gy = 0
    def get(s, o, view, yaw, W, H, dt=1 / 30):
        if view == 'play':
            f = np.array([o[0], o[1] + 1.42, o[2]]); s.f = f if s.f is None else s.f + (f - s.f) * (1 - np.exp(-np.array([16, 8, 16]) * dt)); t = s.f; a, pi, D = yaw, .20, 5.2
        else: t = np.array([o[0], (o[1] if s.air else s.gy) + .95, o[2]]); a, pi, D = yaw + {'side': np.pi / 2 - .12, 'front': np.pi - .5, 'q': .9, 'back': .15}[view], .05 if view != 'back' else .24, 3.5
        ez = np.array([-np.sin(a) * np.cos(pi), np.sin(pi), -np.cos(a) * np.cos(pi)]); ex = np.cross([0, 1, 0], ez); ex /= np.linalg.norm(ex); ey = np.cross(ez, ex); eye = t + ez * D; return np.r_[ex, ey, ez, eye, H / 2 / np.tan(np.radians(54 / 2 if view == 'play' else 21)), W / 2, H / 2].astype(F)
def shot(f, cam, W, H, SS=2):
    w, h = W * SS, H * SS; c = cam.copy(); c[12:] *= SS; Z = np.full(w * h, 1e9, F); im = np.zeros((w * h, 3), F); O, On = np.zeros((N, 3), F), np.zeros((N, 3), F); M = np.ascontiguousarray(np.array(f['m'], F)); L.skin(N, p_(V), p_(NR), p_(SI), p_(SW), p_(M), p_(O), p_(On)); gy = float(f.get('gy', f['base'])); S = 220; sh = np.zeros((S, S), F); cx, cz, e = f['pos'][0] - .5, f['pos'][2] + .5, 5.2
    def D(P, I, Nn, col, tex=None, uv=None, two=1, sp=.0): L.tris(len(I) // 3 if I.ndim == 1 else len(I), p_(I), p_(P), p_(Nn), p_(uv) if uv is not None else None, p_(tex) if tex is not None else None, tex.shape[1] if tex is not None else 0, tex.shape[0] if tex is not None else 0, p_(np.array(col, F)), p_(c), p_(SUN), w, h, p_(Z), p_(im), two, f_(sp)); L.shade(len(I) // 3 if I.ndim == 1 else len(I), p_(I), p_(P), p_(SUN), f_(gy), p_(sh), S, f_(cx), f_(cz), f_(e))
    D(O, IDX, On, (.80, .80, .82), TEX, UV, 1, .25)
    if f.get('cape'):
        P = np.ascontiguousarray(np.array(f['cape'], F).reshape(-1, 3)); rw = f['cw']; rh = len(P) // rw; q = (np.arange(rh - 1)[:, None] * rw + np.arange(rw - 1)[None]).ravel(); I = np.stack([q, q + rw, q + 1, q + 1, q + rw, q + rw + 1], 1).ravel().astype(np.int32); uv = np.ascontiguousarray(np.stack([np.tile(np.arange(rw) / (rw - 1) * 3.2, rh), np.repeat(np.arange(rh) / (rh - 1) * 4.6, rw)], 1).astype(F)); D(P, I, nrm(P, I), (.62, .26, .21), cl, uv, 1, .03)
    if f.get('sail'):
        P = np.ascontiguousarray(np.array(f['sail'], F).reshape(-1, 3)); n = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; D(P, np.arange(len(P), dtype=np.int32), np.ascontiguousarray(np.repeat(n, 3, 0).astype(F)), (.40, .36, .28))
    if f.get('tip'):
        q, I, C = blade(np.array(f['grip'], F), np.array(f['tip'], F), np.array(f.get('edge', [0, 0, 1]), F)); n = np.cross(q[1::3] - q[::3], q[2::3] - q[::3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; Nn = np.ascontiguousarray(np.repeat(n, 3, 0).astype(F))
        for k, col, sp in ((0, (.42, .44, .47), 1.6), (1, (.10, .07, .05), .2)): D(q, np.ascontiguousarray(I[C == k]), Nn, col, sp=sp)
    if os.environ.get('SIL'): return Image.fromarray(np.where(Z.reshape(h, w) < 1e8, 0, 255).astype('u1')).convert('RGB').resize((W, H), Image.LANCZOS)  # 影絵（黒一色）
    s2 = np.array(Image.fromarray((sh * 255).astype('u1')).filter(ImageFilter.GaussianBlur(1.2)), F) / 255; s2 = np.ascontiguousarray(s2); L.ground(p_(c), f_(gy), w, h, p_(Z), p_(im), p_(s2), S, f_(cx), f_(cz), f_(e), p_(GT), 512, 512); a = im * 1.05; a = np.clip(a * (2.51 * a + .03) / (a * (2.43 * a + .59) + .14), 0, 1) ** (1 / 2.2); return Image.fromarray((a.reshape(h, w, 3) * 255).astype('u1')).resize((W, H), Image.LANCZOS)
def film(D, view='play', W=480, H=270, step=2, yaw=None):
    global CAMS; CAMS = []; c = Cam(); out = []; F_ = D['frames']; y = F_[0]['face'] if yaw is None else yaw
    for f in F_[::step]: c.air = f.get('air'); c.gy = f.get('gy', f['base']); CAMS.append(c.get(np.array(f['pos']), view, y, W, H)); out.append(shot(f, CAMS[-1], W, H))
    return out
if __name__ == '__main__':
    a = sys.argv; opt = lambda k, v: a[a.index(k) + 1] if k in a else v; D = json.load(open(a[1]))
    for v in opt('--view', 'play,side').split(','):
        for i, im in enumerate(film(D, v, int(opt('--w', 480)), int(opt('--h', 270)))): im.save(f'{a[2]}_{v}_{i:02d}.jpg', quality=92)
