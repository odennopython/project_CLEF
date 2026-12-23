"""捕った動作を技の時間へ合わせる：前転・後ろ受け身・倒れ・起き上がり・目覚め。時刻の対応 keys=[(技の秒, 元の秒)…]。
体の一番低い所が床に触れ続けるよう、毎コマの高さを体の面（鎧と衣）から直す"""
import sys; from author import *; import sheet as SH, ctypes
V_, SI_, SW_ = SH.V, SH.SI, SH.SW; HARD = ~np.isin(SH.main, [BI['thighL'], BI['thighR'], BI['shinL'], BI['shinR'], BI['handR'], BI['handL']]) | (np.abs(V_[:, 1] - .5) < .1)  # 裾の布は除く
def lowest(rot, hip):
    P = fk(rot, hip); rest = np.array([J[b] for b in BONES]); o = np.zeros(len(rot)); sel = np.where(HARD)[0][::5]; v = V_[sel]; w = SW_[sel] / SW_[sel].sum(1, keepdims=True); si = SI_[sel]
    for i in range(len(rot)): y = np.zeros(len(sel)); [y.__iadd__(w[:, k] * (np.einsum('ij,ij->i', rot[i, si[:, k]][:, 1], v - rest[si[:, k]]) + P[i, si[:, k], 1])) for k in range(4)]; o[i] = np.partition(y, 6)[6]
    return o
def cap(src, keys, mv=(), face=(0, .3), yaw0=0, floor=1, dist=None, post=None, blade=None, lift=0, center=None, mirror_=False, hz=None, shift=None, tail=None, wrist=.75):
    a = retarget(src); rot, hip, f = a['rot'], a['hip'], a['fps']; rot = posture(rot, post or {})
    if mirror_: rot, hip = mirror(rot, hip)
    i0, i1 = [min(len(hip) - 1, int(x * f)) for x in face]; d = hip[i1] - hip[i0]; rot, hip = turn(rot, hip, -np.arctan2(d[0], d[2]) + yaw0)
    n = int(round(keys[-1][0] * FPS)) + 1; t = np.arange(n) / FPS; ts = curve(keys, t)[:, 0]; r, h, _ = resample(rot, hip, None, ts * f); path = np.zeros(n)
    for x, y, m in mv: path += np.clip((t - x) / (y - x), 0, 1) * m
    if dist is not None: s = h[-1, 2] - h[0, 2]; h[:, 2] = (h[:, 2] - h[0, 2]) * dist / s
    else: h[:, 2] -= h[0, 2]
    h[:, 0] -= h[0, 0]
    if center: h[:, [0, 2]] -= np.linspace(0, 1, n)[:, None] * (h[-1, [0, 2]] - h[0, [0, 2]]) * 0
    if shift: h[:, 2] += -h[-1, 2] + curve(shift, t)[:, 0]
    if hz is not None: h[:, 2] = curve(hz, t)[:, 0]
    if floor: lw = gf(lowest(r, h), 1.6, mode='nearest'); h[:, 1] -= lw * (floor if np.isscalar(floor) else curve(floor, t)[:, 0]) - (lift if np.isscalar(lift) else -curve(lift, t)[:, 0])
    if blade:  # 刃の向き：胸から見た向き [(秒,(x,y,z))]。手首は前腕に沿わせる
        B = dirs(blade, t); P = fk(r, h); k = BI['handR']
        for i in range(n): lo = P[i, k] - P[i, BI['foreR']]; r[i, k] = basis(r[i, 2] @ B[i], lo / np.linalg.norm(lo)) @ RH['R']
    if blade is None:  # 剣は前腕にゆるく沿わせる（手首の曲がりだけで決め、無理なねじれを作らない）
        ax = np.cross([0, 0, 1.], rdn['R']); ax /= np.linalg.norm(ax); L = local(r); L[:, BI['handR']] = R.from_rotvec(ax * wrist).as_matrix(); r = world(L)
    if tail:  # 終わりは構えの形へなめらかに移す
        g = bake(dict(len=.1, tr={}, B=[(0, SB)])); u = np.clip((t - tail[0]) / (tail[1] - tail[0]), 0, 1); u = u * u * (3 - 2 * u); La, Lg = local(r), local(g['rot'][:1])[0]
        for b in range(21): qa = R.from_matrix(La[:, b]); La[:, b] = (qa * R.from_rotvec((qa.inv() * R.from_matrix(Lg[b])).as_rotvec() * u[:, None])).as_matrix()
        r = world(La); h = h * (1 - u[:, None]) + (g['hip'][0] + np.array([0, 0, path[-1]])) * u[:, None]
    wh = h.copy(); h = h.copy(); h[:, 2] -= path; return {'rot': r, 'hip': h, 'whip': wh, 'C': np.zeros((n, 2), bool), 'fps': FPS, 't': t, 'path': path}
def mix(a, b, t0, t1, lift):  # a から b へ移し、床に合わせ直す
    n = len(b['t']); t = b['t']; m = min(n, len(a['t'])); u = np.clip((t - t0) / (t1 - t0), 0, 1); u = u * u * (3 - 2 * u); La, Lb = local(b['rot']), local(a['rot'][np.minimum(np.arange(n), m - 1)]); wa = a['whip'][np.minimum(np.arange(n), m - 1)]
    for k in range(21): qa = R.from_matrix(Lb[:, k]); La[:, k] = (qa * R.from_rotvec((qa.inv() * R.from_matrix(La[:, k])).as_rotvec() * u[:, None])).as_matrix()
    r = world(La); h = wa * (1 - u[:, None]) + b['whip'] * u[:, None]; h[:, 1] += curve(lift, t)[:, 0] - gf(lowest(r, h), 1.6, mode='nearest'); wh = h.copy(); h = h.copy(); h[:, 2] -= b['path']; return {**b, 'rot': r, 'hip': h, 'whip': wh}
TUCK = [(0, (-.25, -.10, 1)), (.10, (-.55, -.55, .55)), (.42, (-.55, -.60, .45)), (.66, (-.15, .10, 1))]
CAPS = {}
CAPS['rollR'] = lambda: CAPS['roll'](True)
CAPS['roll'] = lambda m=False: cap('128_11', [(0, .46), (.10, .72), (.22, .95), (.34, 1.18), (.46, 1.42), (.56, 1.66), (.66, 1.86)], mv=[(0, .50, 3.9)], face=(.4, 1.0), dist=3.75, floor=1, tail=(.57, .66), mirror_=m)
OUTB = (-.80, -.30, .50)
# 吹き飛び：背から落ち、勢いのまま後ろへ肩で返って膝立ちから起きる（前転を逆に回した物。人の後ろ受け身は前転の時間を返した動きに近い）
HZ = [(0, 0), (.12, -.45), (.30, -1.65), (.42, -2.22), (.58, -2.62), (.74, -2.86), (.90, -2.84), (1.08, -2.66), (1.55, -2.6)]
CAPS['down'] = lambda: mix(cap('90_18', [(0, .58), (.10, .74), (.30, 1.00), (.55, 1.20)], face=(1.3, .6), yaw0=np.pi, hz=HZ), cap('128_11', [(0, 1.62), (.12, 1.52), (.30, 1.32), (.42, 1.16), (.58, .98), (.74, .78), (.90, .60), (1.05, .46), (1.55, .30)], tail=(1.0, 1.5), mv=[(0, .40, -2.6)], face=(.4, 1.0), hz=[(0, 0), (.12, -.45), (.30, -1.65), (.42, -2.22), (.58, -2.62), (.74, -2.86), (.90, -2.84), (1.08, -2.66), (1.55, -2.6)], lift=[(0, 0), (.13, .20), (.24, .20), (.37, 0), (1.55, 0)]), .27, .43, [(0, 0), (.13, .26), (.24, .22), (.38, 0), (1.55, 0)])
# 死に方：前へ崩れる（うつ伏せから起きる動作の逆）、後ろへ倒れる、膝から座り込んで倒れる
CAPS['dieF'] = lambda: cap('140_01', [(0, 4.35), (.22, 4.05), (.55, 3.45), (.95, 2.75), (1.35, 2.05), (1.70, 1.45), (2.05, .60)], face=(4.0, 1.6))
CAPS['dieB'] = lambda: cap('90_18', [(0, .50), (.14, .66), (.34, .84), (.55, 1.02), (.78, 1.22), (1.05, 1.50), (1.6, 2.2)], face=(1.3, .6), yaw0=np.pi)
CAPS['dieS'] = lambda: cap('140_08', [(0, 5.25), (.25, 4.95), (.55, 4.45), (.95, 3.45), (1.40, 2.55), (1.80, 1.75), (2.30, .9)], face=(0, 5.4))
# 目覚め：うつ伏せ→肘→手と膝→片膝→立つ
CAPS['wake'] = lambda: cap('140_01', [(0, .2), (1.5, .95), (2.3, 1.75), (3.05, 2.55), (3.8, 3.35), (4.6, 4.05), (5.7, 4.75)], face=(4.0, 1.6), shift=[(0, -.50), (2.4, -.50), (3.7, 0), (5.7, 0)], tail=(4.7, 5.6))
def build(add):
    for n, f in CAPS.items(): c = f(); add(n, c['rot'], c['hip'], c['C'], FPS)
if __name__ == '__main__':
    from PIL import Image; ims = []
    for n in sys.argv[2:] or CAPS:
        c = CAPS[n](); D = show(c); D['title'] = n; D['ar'] = 1.0; lw = lowest(c['rot'], c['whip']); print(n, len(c['t']), '低い所', np.round(lw[::4], 2).tolist(), '腰', np.round(c['hip'][::4, 1], 2).tolist(), 'ずれz', np.round(c['hip'][::4, 2], 2).tolist()); ims.append(SH.draw(D, ['side', 'cam'], 190, 18))
    W = max(i.width for i in ims); I = Image.new('RGB', (W, sum(i.height for i in ims))); y = 0
    for i in ims: I.paste(i, (0, y)); y += i.height
    I.save(sys.argv[1])
