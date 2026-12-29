# 目の無い獣（docs/77 §16）：影の谷の底で、地の響きを聴く獣。python3 menashi.py <project_soul の写し>
#  骨の名は狼と同じ（rigs/quads.js）。肩を高く、頭を低く、前足を長くする。耳の骨（earL/earR）に、首の左右の襞を付ける
import sys, os; IE_S = os.path.dirname(os.path.abspath(sys.argv[0])); MOTO_S = open(os.path.join(IE_S, 'shishi.py')).read(); KIRE_S = MOTO_S.index('IX9 = {b'); exec(MOTO_S[:KIRE_S])
def oku(b, x, y, z):
    J9[b] = [x, y, z]
for q, s in (('L', 1), ('R', -1)):
    oku('F' + q + 'a', s * .130, .830, .330); oku('F' + q + 'b', s * .170, .500, .215); oku('F' + q + 'c', s * .165, .200, .350); oku('F' + q + 'd', s * .165, .040, .385)
    oku('H' + q + 'a', s * .095, .640, -.330); oku('H' + q + 'b', s * .135, .430, -.200); oku('H' + q + 'c', s * .125, .200, -.420); oku('H' + q + 'd', s * .125, .040, -.350)
    oku('ear' + q, s * .040, .705, .735); T9_['ear' + q] = [s * .20, .88, .70]
for b, y, z in (('body', .720, -.02), ('chest', .770, .130), ('hips', .670, -.170), ('neck1', .800, .380), ('neck2', .745, .540), ('head', .665, .690), ('jaw', .625, .735), ('tail1', .690, -.440), ('tail2', .640, -.520), ('tail3', .590, -.590), ('tail4', .545, -.650), ('tail5', .505, -.700)): oku(b, 0, y, z)
for a, b in [('neck1', 'neck2'), ('neck2', 'head')] + [('tail%d' % i, 'tail%d' % (i + 1)) for i in range(1, 5)] + [(l + q + a, l + q + b) for l in 'FH' for q in 'LR' for a, b in ('ab', 'bc', 'cd')]: T9_[a] = list(J9[b])
T9_['head'] = [0, .640, .960]; T9_['jaw'] = [0, .585, .960]; T9_['tail5'] = [0, .47, -.75]
for l in 'FH':
    for q in 'LR': x, y, z = J9[l + q + 'd']; T9_[l + q + 'd'] = [x, .01, z + .12]
GEN = 1.  # 番獣の間引きを、こちらへは効かせない
exec(MOTO_S[KIRE_S:MOTO_S.index('def karada(p):')])
def karada(p):  # 深い胸、抉れた腹、高い肩。背骨と肋が皮の下に浮く
    x, y, z = p; X = ab(x); d = ell(p, (0, .720, .200), (.155, .215, .260)); d = sm(d, cap(p, (0, .700, .05), (0, .672, -.24), .114, .108), .09); d = sm(d, ell(p, (0, .640, -.320), (.098, .108, .165)), .08); d = sm(d, ell([X, y, z], (.105, .850, .265), (.050, .115, .115)), .05); d = sm(d, ell([X, y, z], (.096, .600, -.312), (.044, .120, .088)), .05); d = sm(d, cap([X, y, z], (.040, .770, -.215), (.112, .712, -.335), .020, .015), .022); d = sm(d, cap([X, y, z], (.112, .712, -.335), (.060, .640, -.455), .015, .012), .022)  # 骨盤の角。尻を玉にしない
    d = sm(d, cap(p, (0, .820, .30), (0, .770, .500), .128, .100), .07); d = sm(d, cap(p, (0, .770, .500), (0, .686, .735), .100, .084), .05); d = d - .008 * sin(np.arctan2(x, y - .69) * 7) * clip((z - .66) / .05, 0, 1) * (z < .84); d = sm(d, cap(p, (0, .690, -.42), (0, .56, -.63), .042, .012), .05)
    d = d - .0075 * (.5 + .5 * sin((z + y * .40) * 88)) * clip((z + .12) / .08, 0, 1) * clip((.40 - z) / .08, 0, 1) * clip((X - .055) / .05, 0, 1) * clip((.88 - y) / .08, 0, 1) * clip((y - .54) / .06, 0, 1)
    se = np.interp(z, [-.40, -.20, .05, .28, .50, .64], [.748, .772, .815, .925, .868, .765]); return mn(d, L3([x, y - se + .010, ((z / .066) % 1 - .5) * .066], (0, 0, 0)) - .021 + 9. * (z < -.42) + 9. * (z > .60))
ASI = {'FL': (.074, .046, .034, .030), 'FR': (.074, .046, .034, .030), 'HL': (.088, .048, .030, .030), 'HR': (.088, .048, .030, .030)}
def zen(p):
    d = karada(p)
    for b, r in ASI.items(): d = sm(d, ashi(p, b, r), .045)
    return d
def omomi2(V, bones, pw=5.):  # 脚の重みは、その脚の側の点だけに
    W = OMO(V, bones, pw)
    for l in 'FH':
        for q, s in (('L', 1), ('R', -1)):
            for c in 'abc': W[:, IX9[l + q + c]] *= clip(V[:, 0] * s / .05, 0, 1) * (clip((V[:, 2] + .02) / .08, 0, 1) if l == 'F' else clip((.02 - V[:, 2]) / .08, 0, 1))
    W[:, IX9['chest']] += 1e-4; return W / W.sum(1, keepdims=True)
OMO, omomi = omomi, omomi2
tasu(zen, (-.26, .01, -.70), (.26, 1.02, .77), .0125, SHI, ['chest', 'hips', 'neck1', 'neck2', 'body', 'tail1', 'tail3', 'head'] + [l + q + c for l in 'FH' for q in 'LR' for c in 'abc'], 6200, pw=3.6); omomi = OMO
for b, r in (('FL', (.066, .044, .034, .030)), ('FR', (.066, .044, .034, .030)), ('HL', (.076, .044, .030, .030)), ('HR', (.076, .044, .030, .030))):
    q = P3(b + 'd')
    n = 5 if b[0] == 'F' else 3; L = .190 if b[0] == 'F' else .115   # 前の指は長く、扇に開いて地に着く
    def yubi(p, n=n, L=L, q=q):
        d = ell(p, (q[0], .045, q[2] + .01), (.044, .034, .050))
        for i in range(n): a = (i - (n - 1) / 2) * (.40 if n == 5 else .42); u = np.array([sin(a), 0, cos(a)]); l = L * (1 - .10 * ab(i - (n - 1) / 2)); o = np.array([q[0], 0, q[2] + .01]); d = sm(d, curve(p, [tuple(o + u * .02 + [0, .045, 0]), tuple(o + u * l * .5 + [0, .062, 0]), tuple(o + u * l * .86 + [0, .022, 0]), tuple(o + u * l * 1.1 + [0, .004, 0])], [.018, .0145, .0125, .003]), .010)
        return mx(d, -p[1])
    tasu(yubi, (q[0] - .20, -.01, q[2] - .07), (q[0] + .20, .10, q[2] + .24), .0088, SHI, [b + 'd'], 560 if n == 5 else 340)
def atama(p):  # 目のあるべき所は、つるりとした骨の板。継ぎ目が一筋、額から鼻へ走る
    x, y, z = p; X = ab(x); d = ell(p, (0, .665, .770), (.082, .068, .125)); d = sm(d, cap(p, (0, .652, .80), (0, .632, .955), .058, .036), .05); d = sm(d, ell(p, (0, .712, .775), (.066, .034, .125)), .02); d = d + .0055 * np.exp(-(x / .0055) ** 2) * (y > .67); d = d - .010 * np.exp(-(((X - .052) / .020) ** 2 + ((z - .835) / .05) ** 2 + ((y - .690) / .018) ** 2))
    d = d + .012 * np.exp(-(((X - .018) / .007) ** 2 + ((z - .980) / .018) ** 2 + ((y - .648) / .010) ** 2)); return mx(d, .612 - y)
tasu(atama, (-.11, .58, .62), (.11, .78, 1.02), .0078, 4, ['head'], 1250, am3=2)
def ago(p): x, y, z = p; w = .074 + .030 * clip((z - .78) / .14, 0, 1) - .06 * clip((z - .93) / .05, 0, 1) ** 2; return mx(mx(ab(y - .592 + .06 * (z - .74) + .25 * x * x) - .024, ab(x) - w), ab(z - .845) - .130) * .8   # 地に擦る、平たい顎
tasu(ago, (-.13, .55, .69), (.13, .64, 1.0), .0078, 4, ['jaw'], 460, am3=2)
def ha(p):
    d = 9.
    for i in range(6): zz = .80 + .031 * i; xx = .074 + .030 * clip((zz - .78) / .14, 0, 1) - .012; d = mn(d, cap([ab(p[0]), p[1], p[2]], (xx, .592, zz), (xx + .004, .640 - .003 * (i % 2) * 4, zz + .006), .0062, .0008))
    return d
tasu(ha, (-.12, .57, .78), (.12, .66, .98), .0052, 4, ['jaw'], 420, am3=2)
# 骨の耳：頭蓋の後ろが伸び、喇叭の形に開いた物。左が大きく、右は小さく口が割れている。中は暗い
def mimi(P9, R0, R1, wa, hibi):
    P9 = np.array(P9, float); n = 24; t = np.linspace(0, 1, n); B = lambda u: (1 - u) ** 2 * P9[0][:, None] + 2 * u * (1 - u) * P9[1][:, None] + u * u * P9[2][:, None]; C = B(t).T; rad = R0 + (R1 - R0) * (.25 * t + .75 * t ** 2.6); ax = nz((P9[2] - P9[1])[None])[0]
    def f(p):
        best = 9. + 0 * p[0]; T = 0 * p[0]
        for i in range(n - 1):
            a, d = C[i], C[i + 1] - C[i]; k = clip(sum((p[j] - a[j]) * d[j] for j in range(3)) / (d @ d), 0, 1); q = np.sqrt(sum((p[j] - a[j] - k * d[j]) ** 2 for j in range(3))); e = q < best; best = np.where(e, q, best); T = np.where(e, (i + k) / (n - 1), T)
        r = R0 + (R1 - R0) * (.25 * T + .75 * T ** 2.6); h = sum((p[j] - P9[2][j]) * ax[j] for j in range(3)); u = nz(np.cross(ax, [0, 1, .2])[None])[0]; w = np.cross(ax, u); th = np.arctan2(sum((p[j] - P9[2][j]) * w[j] for j in range(3)), sum((p[j] - P9[2][j]) * u[j] for j in range(3)))
        r = r * (1 + .055 * T * sin(th * 5 + wa)) - .0035 * (.5 + .5 * sin(T * 40)) * (best > r); d = ab(best - r) - .0085 - .004 * T; d = mx(d, h - .012 * sin(th * 7 + wa) - .018 * sin(th * 3))
        for c, l in hibi: d = mx(d, -mx(ab(((th - c + pi) % (2 * pi)) - pi) * R1 - .016 * clip((h + l) / l, 0, 1), -l - h))   # 縁の割れ
        return d * .7
    return f
for q, P9, R1, wa, hibi, cap in (('L', ((.030, .690, .745), (.120, .835, .640), (.200, .890, .745)), .145, .4, ((2.1, .09),), 1500), ('R', ((-.030, .690, .745), (-.095, .790, .655), (-.150, .815, .735)), .090, 2., ((.3, .07), (3.6, .05)), 800)):
    A9 = np.array(P9); tasu(mimi(P9, .034, R1, wa, hibi), A9.min(0) - R1 * 1.25, A9.max(0) + R1 * 1.25, .0098 if q == 'L' else .0088, 4, ['ear' + q], cap, am3=2)
    s9 = 1 if q == 'L' else -1; tasu(lambda p: ell(p, (s9 * .052, .718, .712), (.046, .044, .055)), (s9 * .052 - .08, .65, .62), (s9 * .052 + .08, .80, .80), .0100, SHI, ['head'], 220)   # 根もとを抱く皮
wr = MOTO_S[MOTO_S.index('V = np.concatenate(PV)'):].replace('tk_shishi', 'tk_menashi'); exec(wr)
