# 四つ足の番獣（docs/77）：骨と一枚の形を起こす。python3 shishi.py <project_soul の写し>
#  骨は狼と同じ名（rigs/quads.js の解き方をそのまま使う）。体は assets/kami/c_tk_shishi.*（形は空、骨だけ）と yo/tk_shishi.*（着る形）に分ける
import sys, os, json; A9 = sys.argv; sys.argv = [A9[0], A9[1]]; __name__ = 'x'; exec(open(os.path.join(os.path.dirname(os.path.abspath(A9[0])), 'kata.py')).read()); from PIL import Image
wolf = json.load(open(MOTO9 + '/assets/chars/c_frostwolf.json')); BN9 = [b for b in wolf['bones'] if b not in ('rp1', 'rp2')]; J9, T9_ = {}, {}
for b in BN9:
    for S9, D9 in ((wolf['joints'], J9), (wolf['tails'], T9_)): x, y, z = S9[b]; D9[b] = [x * (1.42 if b[0] in 'FH' and b[1] in 'LR' else 1.), y, z]
IX9 = {b: i for i, b in enumerate(BN9)}; PV, PN, PA, PM, PW, PI9 = [], [], [], [], [], []; n9 = 0
def seg(b): return np.array(J9[b]), np.array(T9_[b])
def omomi(V, bones, pw=5.): # 近い骨ほど重い
    D = []
    for b in bones: a, t = seg(b); d = t - a; k = clip(((V - a) @ d) / max(1e-6, d @ d), 0, 1); D.append(np.linalg.norm(V - a - k[:, None] * d, axis=1) + .012)
    w = 1 / np.stack(D, 1) ** pw; w /= w.sum(1, keepdims=True); W = np.zeros((len(V), len(BN9)))
    for i, b in enumerate(bones): W[:, IX9[b]] = w[:, i]
    return W
def tasu(f, lo, hi, h, mat, bones, cap9, am3=1, pw=5., wear=70):
    global n9; V, I, n = mesh(f, lo, hi, h, max(90, int(cap9 * globals().get('GEN', .56)))); ao = 0  # 遠目に見える凹凸だけを残す
    for t in (.014, .035, .07): ao = ao + clip(np.asarray(f([V[:, i] + n[:, i] * t for i in range(3)])) / (t * .8), 0, 1)
    ao = .28 + .72 * ao / 3; u = np.where(ab(n[:, 2]) >= ab(n[:, 0]), V[:, 0], V[:, 2]); PV.append(np.concatenate([V, np.stack([u, 0 * u + .35], 1)], 1)); PN.append(np.concatenate([n, ao[:, None]], 1)); PA.append(np.stack([0 * u + mat, 0 * u + wear, 0 * u + 100, 0 * u + am3], 1)); W = omomi(V, bones, pw) if len(bones) > 1 else np.eye(len(BN9))[[IX9[bones[0]]]].repeat(len(V), 0); PW.append(W); PI9.append(I + n9); n9 += len(V)
SHI, KIN, HIK = 16, 17, 18; P3 = lambda b, q=0: (J9 if not q else T9_)[b]
def ashi(p, b, r):  # 脚の一続き
    q = [np.array(P3(b + c)) for c in 'abcd']; d = cap(p, q[0], q[1], r[0], r[1]); d = sm(d, cap(p, q[1], q[2], r[1], r[2]), .03); d = sm(d, cap(p, q[2], q[3], r[2], r[3]), .025); mae = b[0] == 'F'; k0 = q[0] + (q[1] - q[0]) * .30; d = sm(d, ell(p, tuple(k0 + [0, 0, .012 if mae else -.020]), (r[0] * .92, r[0] * 1.45, r[0] * (1.35 if mae else 1.75))), .035)  # 肩と腿の張り
    k1 = q[1] + [0, 0, .030 if not mae else -.034]; d = sm(d, ell(p, tuple(k1), (r[1] * .62, r[1] * .62, r[1] * .85)), .014)  # 膝と肘の角
    k2 = q[2] + [0, .010, -.040]; return sm(d, ell(p, tuple(k2), (r[2] * .55, r[2] * .62, r[2] * .85)), .012)
def te(p, c, s=1.):  # 前足：指が四つ
    x, y, z = p[0] - c[0], p[1] - c[1], p[2] - c[2]; d = ell([x, y, z], (0, .004, .022), (.070 * s, .046 * s, .078 * s))
    for i in range(4): d = sm(d, ell([x, y, z], ((i - 1.5) * .032 * s, -.006, .082 * s), (.0185 * s, .026 * s, .036 * s)), .010)
    return mx(d, -.036 - y)
def karada(p):
    d = ell(p, (0, .765, .24), (.225, .285, .285)); d = sm(d, ell(p, (0, .740, -.27), (.180, .205, .250)), .10); d = sm(d, cap(p, (0, .735, .1), (0, .77, -.22), .172, .132), .08); d = sm(d, cap(p, (0, .80, .32), (0, .955, .58), .195, .160), .08)
    for s in (1, -1): d = sm(d, ell(p, (s * .140, .74, .32), (.090, .165, .125)), .04); d = sm(d, ell(p, (s * .125, .70, -.32), (.085, .155, .145)), .05)
    maki9 = ell(p, (0, .800, .40), (.204, .232, .180)); a9 = np.arctan2(p[0], p[1] - .80); maki9 = maki9 - .016 * ab(sin(a9 * 9 + 5 * sin((p[2]) * 18))) * clip((p[2] - .25) / .10, 0, 1); d = sm(d, maki9, .05)
    x, y, z = p; return d - .006 * ab(sin(z * 34 + y * 9)) ** .6 * clip((.66 - y) / .10, 0, 1) * (ab(z + .02) < .22)
tasu(karada, (-.33, .42, -.62), (.33, 1.20, .82), .0125, SHI, ['chest', 'hips', 'neck1', 'neck2', 'FLa', 'FRa', 'HLa', 'HRa', 'body'], 6500, pw=4.)
for b, r in (('FL', (.100, .070, .050, .050)), ('FR', (.100, .070, .050, .050)), ('HL', (.118, .068, .044, .048)), ('HR', (.118, .068, .044, .048))):
    q = P3(b + 'd'); lo = [min(P3(b + c)[i] for c in 'abcd') - .13 for i in range(3)]; hi = [max(P3(b + c)[i] for c in 'abcd') + .15 for i in range(3)]; lo[1] = -.02
    tasu(lambda p: ashi(p, b, r), lo, hi, .0105, SHI, [b + 'a', b + 'b', b + 'c'], 1700, pw=7.); tasu(lambda p: te(p, q, 1.26 if b[0] == 'F' else 1.10), (q[0] - .13, -.04, q[2] - .12), (q[0] + .13, .13, q[2] + .20), .0072, SHI, [b + 'd'], 1300)
    c = np.array(P3(b + 'c')); e = np.array(P3(b + 'd')); k = c + (e - c) * .42; h9 = np.array(P3(b + 'b')) if b[0] == 'F' else c  # 肘と踵から後ろへ出る石の刃。輪を外し、管に見えた脚の輪郭を割る
    for j9, (dy, L9_) in enumerate(((.03, .15), (-.045, .105), (-.11, .07))): s9 = h9 + np.array([0, dy, -.02]); tasu(lambda p: curve(p, [tuple(s9), tuple(s9 + [0, .030, -L9_ * .55]), tuple(s9 + [0, .085, -L9_])], [.026, .019, .002]), s9 - [.05, .05, L9_ + .04], s9 + [.05, .13, .05], .0085, KIN if j9 == 0 else SHI, [b + ('b' if b[0] == 'F' else 'c')], 230)
KO = 1.44; KC = np.array([0, .975, .70])
def oo(f): return lambda p: f([KC[i] + (p[i] - KC[i]) / KO for i in range(3)]) * KO
def tasu2(f, lo, hi, h, mat, bones, cap9, **k): lo, hi = [KC + (np.array(q) - KC) * KO for q in (lo, hi)]; tasu(oo(f), lo, hi, h * 1.1, mat, bones, cap9, **k)
def atama(p):
    x, y, z = p; X = ab(x); d = ell(p, (0, 1.005, .765), (.098, .100, .115)); d = sm(d, box(p, (0, .985, .885), (.052, .034, .070), .026), .035); d = sm(d, ell([X, y, z], (.040, 1.052, .835), (.040, .020, .035)), .016); d = sm(d, ell([X, y, z], (.075, .975, .800), (.034, .048, .045)), .02); d = sm(d, ell(p, (0, 1.012, .958), (.028, .019, .020)), .012)
    d = d + .012 * np.exp(-(((X - .045) / .018) ** 2 + ((y - 1.022) / .012) ** 2 + ((z - .865) / .04) ** 2)); d = d - .004 * ab(sin(y * 130)) ** 3 * (z > .90) * (y < 1.0) * (X > .02); return mx(d, .948 - y - .25 * (.95 - z) * 0)
tasu2(atama, (-.14, .90, .62), (.14, 1.13, 1.0), .0068, SHI, ['head'], 5200, am3=2)
tasu2(lambda p: mx(sm(box(p, (0, .930, .865), (.044, .016, .078), .014), ell(p, (0, .938, .775), (.070, .030, .060)), .02), p[1] - .950), (-.09, .88, .70), (.09, .97, .97), .0068, SHI, ['jaw'], 1200, am3=2)
kiba = lambda s, y0, y1, z: (lambda p: cap(p, (s * .036, y0, z), (s * .034, y1, z + .004), .0085, .001))
for s in (1, -1):
    tasu2(kiba(s, .952, .912, .925), (s * .036 - .02, .90, .90), (s * .036 + .02, .97, .95), .0048, KIN, ['head'], 160); tasu2(kiba(s, .945, .985, .905), (s * .036 - .02, .93, .88), (s * .036 + .02, 1.0, .93), .0048, KIN, ['jaw'], 160)
    tasu2(lambda p: ell(p, (s * .046, 1.022, .862), (.0125, .0085, .012)), (s * .046 - .02, 1.0, .84), (s * .046 + .02, 1.04, .885), .0042, HIK, ['head'], 160)
    tasu2(lambda p: curve(p, [(s * .055, 1.075, .74), (s * .085, 1.150, .69), (s * .075, 1.245, .60), (s * .045, 1.300, .50)], [.028, .024, .016, .002]), (s * .07 - .08, 1.04, .46), (s * .07 + .08, 1.33, .79), .0088, KIN, ['head'], 700)   # 二本の角
tasu2(lambda p: ell(p, (0, .96, .84), (.040, .016, .05)), (-.06, .93, .77), (.06, .99, .91), .0085, HIK, ['head'], 200)
def o9(p): return curve(p, [tuple(P3('tail' + str(i))) for i in range(1, 6)] + [tuple(P3('tail5', 1))], [.040, .030, .026, .023, .021, .020])
tasu(o9, (-.06, .45, -.92), (.06, .86, -.40), .0085, SHI, ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'], 900, pw=8.)
e = np.array(P3('tail5', 1)); d9 = nz((e - np.array(P3('tail5')))[None])[0]
for i in range(6): a = i / 6 * 2 * pi; u = nz(np.cross(d9, [1, .2, 0])[None])[0]; w = np.cross(d9, u); o = (u * cos(a) + w * sin(a)); L9 = [e - d9 * .03, e + d9 * .05 + o * .050, e + d9 * .13 + o * .045, e + d9 * (.21 + .03 * (i % 2)) + o * .012]; tasu(lambda p: curve(p, L9, [.018, .024, .018, .002]), np.min(L9, 0) - .03, np.max(L9, 0) + .03, .0082, KIN if i % 2 else SHI, ['tail5'], 260)
# 肩と腰の金の丸板、背の並び板、胸飾り
for s in (1, -1):
    for c, r, b in (((s * .206, .81, .315), .092, 'chest'), ((s * .180, .775, -.325), .082, 'hips')): tasu(lambda p: (lambda y, z, x: mn(mn(mx(ab(x) - .014, hyp(y, z) - r), hyp(hyp(y, z) - r, x - .010) - .010), mn(mx(ab(x - .012) - .012, (lambda a: ab(((a / (pi / 5)) % 1) - .5) * (pi / 5) * hyp(y, z) - .006)(np.arctan2(y, z))) + 0 * y + 9. * (hyp(y, z) > r * .9) + 9. * (hyp(y, z) < r * .42), np.sqrt(y * y + z * z + (x - .010) ** 2) - r * .34)))(p[1] - c[1], p[2] - c[2], (p[0] - c[0]) * s), (c[0] - .05, c[1] - .11, c[2] - .11), (c[0] + .05, c[1] + .11, c[2] + .11), .0072, KIN, [b], 1400)
tasu2(lambda p: (lambda x, y, z: ell(p, (0, 1.005, .690), (.150, .165, .080)) - .014 * ab(sin(np.arctan2(x, y - 1.005) * 8 + 26 * hyp(x, y - 1.005))) * clip((.71 - z) / .04, 0, 1))(*p), (-.19, .80, .57), (.19, 1.20, .79), .0088, SHI, ['head'], 2200, am3=2)   # 後ろ頭：渦を巻く毛
for i in range(7): z = .22 - .10 * i; y = 1.000 - .012 * i - .035 * (i > 3) * (i - 3) * .4; tasu(lambda p: mx(mx(ab(p[0]) - .010, ab(p[2] - z + .55 * (p[1] - y)) - .040 * clip((y + .085 - p[1]) / .08, 0, 1)), y - .05 - p[1]) * .8, (-.03, y - .06, z - .12), (.03, y + .10, z + .07), .0078, KIN if i % 2 else SHI, ['chest' if i < 3 else 'hips' if i > 4 else 'body'], 260)
V = np.concatenate(PV); N9 = np.concatenate(PN); A = np.concatenate(PA); W = np.concatenate(PW); I = np.concatenate(PI9); k = len(V); ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w /= w.sum(1, keepdims=True); wb = np.round(w * 255).astype(int); wb[:, 0] += 255 - wb.sum(1)
open(DST + 'yo/tk_shishi.bin', 'wb').write(V[:, :3].astype(np.float32).tobytes() + V[:, 3:].astype(np.float32).tobytes() + np.round(N9 * 127).astype(np.int8).tobytes() + A.clip(0, 255).astype(np.uint8).tobytes() + ix.astype(np.uint8).tobytes() + wb.astype(np.uint8).tobytes() + I.astype(np.uint16).tobytes()); json.dump({'v': k, 'i': int(I.size), 'parts': {}}, open(DST + 'yo/tk_shishi.json', 'w')); print('tk_shishi 点', k, '三角', len(I))
j = {'verts': 3, 'index': 3, 'bones': BN9, 'joints': J9, 'tails': T9_, 'par': {b: q for b, q in wolf['par'].items() if b in IX9}, 'alias': wolf['alias'], 'info': {'kind': 'quad'}}; json.dump(j, open(DST + 'c_tk_shishi.json', 'w'))
open(DST + 'c_tk_shishi.bin', 'wb').write(np.zeros(9, np.float32).tobytes() + np.zeros(6, np.float32).tobytes() + np.tile(np.array([0, 127, 0, 0], np.int8), 3).tobytes() + np.zeros(12, np.uint8).tobytes() + np.tile(np.array([255, 0, 0, 0], np.uint8), 3).tobytes() + np.arange(3, dtype=np.uint32).tobytes())
for n, c in (('color', (128, 128, 128)), ('orm', (255, 128, 0)), ('normal', (128, 128, 255))): Image.new('RGB', (4, 4), c).save(DST + f'c_tk_shishi_{n}.webp', quality=80)
