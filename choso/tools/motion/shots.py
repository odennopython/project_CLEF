"""一度きりの動作（走り出し・止まり・切り返しなど）を切り出し、進む道（根）と体に分ける"""
import sys; from clip import *
# 名: dict(src, t0, t1, vmax, post, 向きの基準の区間 or None, yaw=True なら根も回る)
SHOT = {
  'start': dict(src='127_03', t0=1.28, t1=2.42, vmax=1.0, dirt=(1.8, 2.4)),
  'stopR': dict(src='127_05', t0=.25, t1=2.75, vmax=.8, dirt=(.0, .45), on={'R': [(.45, 2.2)]}),
  'stopJ': dict(src='127_17', t0=.22, t1=1.5, vmax=.8, dirt=(.1, .5)),
  'pivot': dict(src='143_42', t0=3.40, t1=6.20, vmax=.5, dirt=(3.0, 3.7), yaw=True, post={'spine': (3, 0, 0), 'chest': (3, 0, 0)}),
}
def shot(src, t0, t1, vmax=.8, dirt=None, yaw=False, post=None, sig=.10, on=None, meta=None):
    a = retarget(src); rot, hip, fps = a['rot'], a['hip'], a['fps']; rot = posture(rot, post or {}); C = contacts(rot, hip, fps, vmax); i0, i1 = int(t0 * fps), min(len(rot), int(t1 * fps) + 1)
    d0, d1 = [int(x * fps) for x in (dirt or (t0, t1))]; v = hip[min(d1, len(hip) - 1)] - hip[d0]; r, h = turn(rot, hip, -np.arctan2(v[0], v[2])); r, h, C = r[i0:i1], h[i0:i1], C[i0:i1]; h = h - np.array([h[0, 0], 0, h[0, 2]])
    r, h, C = lock(r, h, C, clear=.040); F = len(r)
    for s, L in (on or {}).items():  # 滑りながら踏ん張る足：高さは元のまま、本番の側で地面に止める
        for x, y in L: C[int(x * fps):int(y * fps), 'LR'.index(s)] = True
    yw = heading(r, h, fps) if yaw else np.zeros(F)
    if yaw: yw = yw - yw[0]
    root = np.stack([gf(h[:, 0], sig * fps, mode='nearest') if yaw else np.zeros(F), gf(h[:, 2], sig * fps, mode='nearest')], 1)
    lo = r.copy(); hh = h.copy(); hh[:, [0, 2]] -= root; m = np.transpose(yawm(yw), (0, 2, 1)) if F else None; lo = np.einsum('fij,fbjk->fbik', m, r); hh = np.einsum('fij,fj->fi', m, hh)
    return {'rot': lo, 'hip': hh, 'C': C, 'fps': fps, 'root': np.c_[root, yw], 'wrot': r, 'whip': h}
if __name__ == '__main__':
    import look, sheet; from PIL import Image; ims = []
    for n in (sys.argv[2:] or SHOT):
        c = shot(**SHOT[n]); P = fk(c['wrot'], c['whip']); f = c['fps']; sp = np.hypot(*np.gradient(c['root'][:, :2], axis=0).T) * f; print(n, len(c['rot']), '速さ', ' '.join(f'{x:.1f}' for x in sp[::6]), '| 道', ' '.join(f'{x:.2f}' for x in c['root'][::6, 1]), '| 向き', ' '.join(f'{np.degrees(x):.0f}' for x in c['root'][::6, 2])); print('  接地', [[(round(x / f, 2), round(y / f, 2)) for x, y in runs(c['C'][:, k])] for k in (0, 1)])
        D = look.dump(c['wrot'], c['whip'], f, 0, n)
        for i, q in enumerate(D['frames']): q['tag'] = ('L' if c['C'][i, 0] else '-') + ('R' if c['C'][i, 1] else '-')
        ims.append(sheet.draw(D, ['side', 'cam'], 180, 16))
    W = max(i.width for i in ims); I = Image.new('RGB', (W, sum(i.height for i in ims))); y = 0
    for i in ims: I.paste(i, (0, y)); y += i.height
    I.save(sys.argv[1])
