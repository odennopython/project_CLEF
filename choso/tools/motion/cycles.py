"""周期の動作（歩き・走り・横・後ろ）を切り出す"""
import sys; from clip import *
N = 48  # 1周期の標本の数
# 名: (元, 元の何番目の左接地から, 向き deg（正面=0, 左=90, 右=-90, 後ろ=180), 接地の速さの上限, 姿勢の直し)
STAND = {'35': {}, '07': {}, '127': {}, '143': {'spine': (6, 0, 0), 'chest': (4, 0, 0), 'neck': (4, 0, 0), 'head': (6, 0, 0)}, '09': {}, '141': {}, '16': {}}
CYC = {'walk': ('35_01', 1, 0, .8), 'brisk': ('132_20', 1, 0, .8), 'jog': ('35_24', 0, 0, .7), 'run': ('127_08', 0, 0, .9), 'backJ': ('132_20', 1, 0, .8, 1, {}, 1), 'backW': ('143_39', 2, 180, .55, 1, {'neck': (-6, 0, 0)}), 'sideL': ('143_40', 2, 90, .55, 0, {'neck': (-8, 0, 0), 'chest': (-4, 0, 0)}), 'sideR': ('143_40', 6, -90, .55, 0, {'neck': (-8, 0, 0), 'chest': (-4, 0, 0)})}
def cycle(src, idx, deg, vmax, sym=True, post=None, rev=0):
    a = retarget(src); rot, hip, fps = a['rot'], a['hip'], a['fps']; rot = posture(rot, post if post is not None else STAND.get(src.split('_')[0], {})); C = contacts(rot, hip, fps, vmax); st = [x for x, y in runs(C[:, 0]) if x > 2]
    i0, i1 = st[idx], st[idx + 1]; T = (i1 - i0) / fps; v = (hip[i1] - hip[i0])[[0, 2]] / (i1 - i0); sp = np.hypot(*v) * fps
    # 進む向きを基準に、体の正面を deg だけずらした座標へ
    ang = np.arctan2(v[0], v[1]) - np.radians(deg); r, h = turn(rot, hip, -ang); d = np.array([np.sin(np.radians(deg)), np.cos(np.radians(deg))]) * sp / fps
    n = i1 - i0; seg = np.arange(i0, i1 + 1); rr = r[seg]; hh = h[seg].copy(); k = np.arange(n + 1); hh[:, 0] -= d[0] * k; hh[:, 2] -= d[1] * k; cc = C[seg]
    # 継ぎ目の差を周期全体へ割り振る
    L = local(rr); u = k / n
    for b in range(21):
        q = (R.from_matrix(L[0, b]).inv() * R.from_matrix(L[-1, b])).as_rotvec()  # 終わり=始まり*q
        L[:, b] = L[:, b] @ np.transpose(R.from_rotvec(np.outer(u - .5, q)).as_matrix(), (0, 2, 1))
    hh -= np.outer(u - .5, hh[-1] - hh[0]); rr = world(L); t = np.arange(N) / N * n; rr, hh, cc = resample(rr, hh, cc, t); vel = -d * n / N; vel = np.tile(vel, (N, 1))
    if sym and deg in (0, 180):  # 左右の癖をならす（片方を半周期ずらして反転したものと平均）
        m, hm = mirror(rr, hh); m = np.roll(m, N // 2, 0); hm = np.roll(hm, N // 2, 0); La, Lb = local(rr), local(m); O = np.zeros_like(La)
        for b in range(21): qa, qb = R.from_matrix(La[:, b]), R.from_matrix(Lb[:, b]); O[:, b] = (qa * R.from_rotvec((qa.inv() * qb).as_rotvec() * .5)).as_matrix()
        rr = world(O); hh = (hh + hm) / 2; cc = cc | np.roll(cc[:, ::-1], N // 2, 0) if False else cc; c0 = cc[:, 0]; cc = np.stack([c0, np.roll(c0, N // 2)], 1)
    if rev: rr, hh, cc, vel, deg = rr[::-1].copy(), hh[::-1].copy(), cc[::-1].copy(), -vel, 180  # 逆回し：後ろ歩きは前歩きの時間を返した動きに近い
    if rev: k0 = next(i for i in range(N) if cc[i, 0] and not cc[i - 1, 0]); rr, hh, cc = np.roll(rr, -k0, 0), np.roll(hh, -k0, 0), np.roll(cc, -k0, 0)
    hh[:, 0] -= hh[:, 0].mean(); hh[:, 2] -= hh[:, 2].mean()
    # 周期を3つ並べて足を止め、真ん中を取る
    r3 = np.concatenate([rr] * 3); h3 = np.concatenate([hh] * 3); r3, h3, c3 = lock(r3, h3, np.concatenate([cc] * 3), np.concatenate([vel] * 3)); return {'rot': r3[N:2 * N], 'hip': h3[N:2 * N], 'C': c3[N:2 * N], 'v': sp, 'T': T, 'dir': deg, 'vel': vel[0]}
if __name__ == '__main__':
    import look, sheet
    from PIL import Image
    ims = []
    for n in (sys.argv[2:] or CYC):
        c = cycle(*CYC[n]); d = c['C'].mean(0); P = fk(c['rot'], c['hip']); print(n, f"v {c['v']:.2f} m/s T {c['T']:.2f}s 歩幅(2歩) {c['v']*c['T']:.2f}m 接地 {d[0]:.2f}/{d[1]:.2f} 腰 {c['hip'][:,1].min():.3f}-{c['hip'][:,1].max():.3f} 頭 {P[:,4,1].min():.2f}-{P[:,4,1].max():.2f}")
        D = look.dump(c['rot'], c['hip'], N / c['T'], 0, n); vv = -c['vel'] ; 
        for i, f in enumerate(D['frames']): f['pos'] = [0, 0, 0]
        ims.append(sheet.draw(D, ['side', 'cam'], 170, 12))
    W = max(i.width for i in ims); I = Image.new('RGB', (W, sum(i.height for i in ims))); y = 0
    for i in ims: I.paste(i, (0, y)); y += i.height
    I.save(sys.argv[1])
