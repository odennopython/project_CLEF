"""働く人々。体の姿勢・仕事着・頭の物・道具を組んで、一人ずつ別の影にする。人体は human.py（CC0 の実物に近い体）から起こす"""
from human import *
rX = lambda d: (lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]))(np.radians(d)); rY = lambda d: (lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]))(np.radians(d)); rZ = lambda d: (lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]))(np.radians(d))
SD = dict(L=1, R=-1)
class Person:
    """pitch 背の曲がり(度) hip 腰の高さ feet=((x,z)左,(x,z)右) h 目の細かさ hem 裾の低さ（彫る箱の下端）"""
    def __init__(s, pitch=8, hip=.955, hz=None, k=1., fat=(1, 1, 1), belly=0., neck=0, head=0, turn=0, feet=((.15, .05), (-.15, -.05)), toe=.28, legth=1.02, legk=1., bare=True, h=.0058, box=None, hem=.60, shoe=None):
        s.J, s.T, s.par, s.soft, s.arms, s.legs = {}, {}, {}, [], [], []; s.k = k; R = rX(pitch) @ rY(turn); hz = -.10 * np.sin(np.radians(pitch)) if hz is None else hz; H_ = A(0, hip, hz); t = H_ + R @ ((A(*SRC['chest']) - A(*SRC['hips'])) * A(*fat) * k); v, f, Jn, hf = trunk(R, t, k, fat, rX(neck), rX(head), belly=belly); s.Jn, s.hf, s.R = Jn, hf, R; lo = np.minimum(v.min(0), A(-.44, hem, -.36)) - .05; hi = np.maximum(v.max(0), A(.44, 1, .36)) + (.05, .13, .06); lo[1] = hem - .03
        if box: lo = np.minimum(lo, box[0]); hi = np.maximum(hi, box[1])
        g = s.g = Sculpt(lo, hi, h); s.tr = g.part('trunk', SKIN, ['hips', 'body', 'chest', 'neck', 'head']); s.F = mesh_add(g, s.tr, v, f); J, T, par = s.J, s.T, s.par
        J.update(body=tuple(Jn['spine']), hips=tuple(Jn['hips'] + A(0, .03, 0)), chest=tuple((Jn['spine'] + Jn['chest']) / 2), neck=tuple(Jn['neck']), head=tuple(Jn['head'])); T.update(body=J['chest'], hips=tuple(Jn['hips'] - A(0, .1, 0)), chest=tuple(Jn['neck']), neck=tuple(Jn['head']), head=tuple(Jn['htop'])); par.update(hips='body', chest='body', neck='chest', head='neck'); s.LG = {}; s.AG = {}
        for n, (x, z) in zip('LR', feet):
            sd = SD[n]; nm = 'G0' + n; lg, FF, q = arm_part(g, J, T, par, nm, 'hips', n, A(*Jn['thigh' + n]), A(x, .092 * k ** .5, z), (sd * toe, -.02, 1), (0, -1, 0), k * legk, legth, (sd * .22, 0, 1), leg=True, h=h, host=g); s.legs.append(nm); s.LG[n] = (lg, FF, q, nm)
            if shoe == 'straw': p = lg.part('shoe' + n, 'straw', [nm + 'c']); a0, a1 = A(*q['c']) + A(0, -.084, -.07) * k, A(*q['tip']) + A(0, -.034, 0); lg.add(p, lambda p: rcone(p, a0, a1, .050, .055, .25, (0, 1, 0)) + .0025 * np.sin(p[2] * 220), *bb(a0, a1, r=.09), k=.004); rope(lg, lg.part('thong' + n, ROPE, [nm + 'c']), on(FF, lg, ringpts(A(*q['c']) + A(0, .02, 0), (0, 1, .3), .05, 12), .004), .0048, 100)
            elif shoe: p = lg.part('shoe' + n, shoe, [nm + 'c', nm + 'b']); shell(lg, p, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda p: .008 + .002 * np.sin(p[1] * 150), .0055, lambda p: p[1] - .26 * k)
    def arm(s, n, W, hd=None, palm=None, curl=1.2, thick=1., k=1., pole=None, spread=0, root='chest', nm=None, S=None):
        sd = SD[n]; nm = nm or 'A0' + n; hd = nrm(A(0, -.35, 1)) if hd is None else nrm(A(*hd)); palm = A(-sd, 0, 0) if palm is None else A(*palm); W = A(sd * abs(W[0]), W[1], W[2]) if W[0] >= 0 else A(W[0] * sd, W[1], W[2]); S = A(*s.Jn['arm' + n]) if S is None else S
        lg, FF, q = arm_part(s.g, s.J, s.T, s.par, nm, root, n, S, W, hd, palm, s.k * k, thick, pole or (sd * .8, -.7, -.5), curl, spread, h=s.g.h * .9, host=s.g); s.arms.append(nm); s.AG[nm] = (lg, FF, q, nm); s.palms = getattr(s, 'palms', {}); s.palms[nm] = [float(x) for x in nrm(palm)]; up = -sd * np.cross(hd, palm); G = A(*q['c']) + (hd * .088 + nrm(palm) * .025) * s.k * k; return dict(lg=lg, FF=FF, q=q, nm=nm, hd=hd, palm=palm, up=up, G=G, side=np.cross(hd, up), M=np.stack([hd, up, np.cross(hd, up)]))
    def tool(s, a, *pts, r=.08, h=None): return s.g.sub(*pts, r=r, h=h or s.g.h * .85)
    # ---- 着る物 ----
    def skin(s):
        if not hasattr(s, 'F1'): s.F1 = s.g.d.copy()
        return s.F1
    def hide_legs(s, y1, y0):
        """長い裾の中の脚は彫らない（歩いて裾から飛び出さないように）。骨は残り、裾を押す"""
        g = s.g; s.skin(); g.cut(lambda q: np.maximum(q[1] - y1, .0 * q[0] - 1), g.lo, A(g.lo[0] + g.h * g.n[0], y1 + .03, g.lo[2] + g.h * g.n[2]))
        for lg, FF, q, nm in s.LG.values():
            if y0 < lg.lo[1] + lg.h * lg.n[1]: lg.cut(lambda q: y0 + .012 * np.sin(q[0] * 60) - q[1], A(lg.lo[0], y0 - .03, lg.lo[2]), lg.lo + lg.h * (lg.n - 1))
    def robe(s, hem=.22, top=None, mat='cloth_a', flare=.30, folds=11, off=.013, waist=None, ragged=.03, open_=0., sleeve=None, hipr=.205, back=0., amp=1.):
        """上は体に沿い、腰から下は筒の裾。open_ は前の割れ"""
        g = s.g; Jn = s.Jn; wy = Jn['spine'][1] if waist is None else waist; top = Jn['neck'][1] + .01 if top is None else top; p = g.part('robe', mat, ['chest', 'body', 'hips', 'G0La', 'G0Ra', 'G0Lb', 'G0Rb']); hz = Jn['hips'][2]; wz = Jn['spine'][2]
        s.hide_legs(wy - .10, hem + .13); shell(g, p, s.skin(), g.lo, g.lo + g.h * (g.n - 1), lambda q: off + .006 * np.sin(q[1] * 34 + q[0] * 26 + 3 * noise(q, 3)) * amp + .004 * noise(q, 12), .0065, lambda q: np.maximum(q[1] - top, wy - .05 - q[1]), .004)
        def sk(q):
            y = q[1]; t = np.clip((wy - y) / max(wy - hem, .01), 0, 1); zc = wz + (hz * .6 + .02 - wz) * ss(0, .5, t) - back * t; rx_ = np.interp(t, [0, .22, 1], [hipr * .86, hipr, flare]); rz_ = np.interp(t, [0, .22, 1], [hipr * .74, hipr * .86, flare * .92]); a = np.arctan2(q[0] / rx_, (q[2] - zc) / rz_); fo = np.sin(a * folds + 1.3 * np.sin(a * 3 + 1) + t * 1.4) * (.006 + .034 * t) * amp + .010 * noise([a * 2.4, y * 3, a * 0], 1.7) * t; e = (L(q[0] / rx_, (q[2] - zc) / rz_) - 1) * np.minimum(rx_, rz_) - fo * .8; d = np.maximum(np.abs(e) * .85 - .0068, np.maximum(y - wy, hem + ragged * noise([a * 3, a * 0, a * 0], 2.1) + ragged * .4 * np.sin(a * 23) - y)); 
            return np.maximum(d, open_ * (.6 + t) - np.abs(a)) if open_ else d
        g.add(p, sk, (-flare - .06, max(hem - .05, g.lo[1]), hz - flare - .10 - back), (flare + .06, wy + .01, hz + flare + .14), k=.012); s.robe_ = p
        # 前合わせの襟
        c = g.part('collar', mat + '2' if 0 else 'cloth_c', ['chest', 'body']); n0 = Jn['neck']
        for sd in (1, -1): P = [n0 + s.R @ A(sd * .062, .035, -.045), n0 + s.R @ A(sd * .070, -.01, .045), Jn['chest'] + s.R @ A(sd * .03, .06, .13), Jn['spine'] + s.R @ A(-sd * .055, .0, .13)]; Q = on(s.skin(), g, np.concatenate([bez(P[0], P[1], P[2], 9), [P[3]]]), off + .008); g.add(c, lambda q: path(q, Q, np.full(10, .021), .004, .42, tuple(s.R @ A(0, .2, 1))), *bb(*Q, r=.05), k=.003)
        return p
    def sleeves(s, ns=('L', 'R'), mat='cloth_a', end=.86, wide=.05, off=.012):
        for n in ns:
            if 'A0' + n not in s.AG: continue
            lg, FF, q, nm = s.AG['A0' + n]; a, b, c = A(*q['a']), A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); ua = nrm(b - a); La = np.linalg.norm(b - a); p = lg.part('sleeve' + n, mat, [nm + 'a', nm + 'b']); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); au = lambda z: sum((z[i] - a[i]) * ua[i] for i in range(3))
            def up_(z): t0 = np.clip(au(z), 0, La); t1 = np.clip(al(z), 0, Ln); return L(*[z[i] - a[i] - ua[i] * t0 for i in range(3)]) < L(*[z[i] - b[i] - u[i] * t1 for i in range(3)])  # 肘が深く曲がっても、二の腕と前腕を取り違えない
            wav = lambda z: .014 * np.sin(np.arctan2(z[0] - b[0], z[2] - b[2]) * 5); mk = (lambda z: np.where(up_(z), au(z) - La * (1 + end) + wav(z), .05)) if end <= 0 else (lambda z: np.where(up_(z), -.05, al(z) - Ln * end + wav(z)))
            shell(lg, p, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: off + np.clip((al(z) / Ln + .3) if end > 0 else (au(z) / La - .2), 0, 1.2) ** 1.5 * wide * .55 + .005 * np.sin(al(z) * 52 + z[0] * 20) + .004 * noise(z, 14), .0060, mk, .003)
            if wide > .06: g2 = lg.sub(b + u * Ln * end, r=wide + .16); g2.lo = g2.lo - A(0, wide, 0) # 袂
    def wraps(s, where, mat='cloth_b', t0=.35, t1=.85, off=.007, turns=9):
        for w in where: lg, FF, q, nm = (s.LG if w[0] == 'G' else {'L': s.AG.get('A0L'), 'R': s.AG.get('A0R')})[w[1]]; b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); p = lg.part('wrap' + w, mat, [nm + 'b']); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); shell(lg, p, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: off + .0035 * np.sin(al(z) / Ln * turns * 6.28 + np.arctan2(z[0] - b[0], z[2] - b[2])), .0050, lambda z: np.abs(al(z) - Ln * (t0 + t1) / 2) - Ln * (t1 - t0) / 2)
    def trousers(s, mat='cloth_b', off=.016, end=.80, amp=1.):
        for n in 'LR': lg, FF, q, nm = s.LG[n]; b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); p = lg.part('trous' + n, mat, [nm + 'a', nm + 'b']); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); shell(lg, p, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: off + .007 * amp * np.sin(z[1] * 46 + z[0] * 25 + 3 * noise(z, 4)) + .012 * amp * np.exp(-(al(z) / .09) ** 2), .0062, lambda z: al(z) - Ln * end, .003)
        g = s.g; p = g.part('trousT', mat, ['hips', 'G0La', 'G0Ra']); hy = s.Jn['hips'][1]; shell(g, p, s.skin(), g.lo, g.lo + g.h * (g.n - 1), lambda z: off + .006 * np.sin(z[1] * 40 + z[0] * 30), .0065, lambda z: np.maximum(z[1] - hy - .10, hy - .16 - z[1]), .004)
    def shirt(s, mat='cloth_a', off=.012, y0=None, amp=1.): g = s.g; p = g.part('shirt', mat, ['hips', 'body', 'chest']); y0 = s.Jn['hips'][1] - .06 if y0 is None else y0; shell(g, p, s.skin(), g.lo, g.lo + g.h * (g.n - 1), lambda z: off + amp * .006 * np.sin(z[1] * 40 + z[0] * 28 + 3 * noise(z, 4)) + .004 * noise(z, 14), .0062, lambda z: np.maximum(z[1] - s.Jn['neck'][1] - .005, y0 + .015 * np.sin(z[0] * 30) - z[1]), .003); return p
    def belt(s, y=None, n=2, r=.0095, mat=ROPE, off=.02, tilt=.12, R=.25): g = s.g; y = s.Jn['spine'][1] - .03 if y is None else y; b = g.part('belt', mat, ['hips', 'body']); F0 = g.d.copy(); [rope(g, b, on(F0, g, ringpts(A(0, y + i * r * 1.8, s.Jn['spine'][2]), (0, 1, tilt), R, 30, 1., wob=.002, seed=i), r * .6), r, 66) for i in range(n)]; s.beltF = g.d.copy(); return y
    def flap(s, nm, z=1, x=0, w=.11, L_=.42, y=None, mat=None):
        y = s.Jn['spine'][1] - .05 if y is None else y; top = on(s.g.d.copy(), s.g, [A(x, y, s.Jn['spine'][2] + z * .22)], .010)[0]; s.soft += flap(s.g, s.J, s.T, s.par, nm, 'hips', top, (0, -1, z * .08), w, L_, h=s.g.h)
        if mat: g = s.g.layers[-1]; i = [i for i, p in enumerate(g.parts) if p[0] == nm][-1]; g.parts[i] = (nm, mat, g.parts[i][2])
    def sash(s, n='R', mat=ROPE, r=.013, z=1, tw=52): g = s.g; sd = SD[n]; Jn = s.Jn; P = [Jn['arm' + n] * .55 + Jn['neck'] * .45 + s.R @ A(0, .04, z * .04), Jn['chest'] + s.R @ A(sd * .03, .05, z * .15), Jn['spine'] + s.R @ A(-sd * .11, .0, z * .13), Jn['hips'] + A(-sd * .19, .10, z * .04)]; rope(g, g.part('sash' + n + str(z > 0), mat, ['chest', 'body']), on(g.d.copy(), g, np.concatenate([bez(P[0], P[1], P[2], 10), [P[3]]]), r * .8), r, tw)
    # ---- 頭 ----
    def hu(s): hf = s.hf; h0 = hf((0, 1.6, 0)); return h0, [nrm(hf(q) - h0) for q in ((1, 1.6, 0), (0, 2.6, 0), (0, 1.6, 1))]
    def hl(s, p): h0, u = s.hu(); return [sum((p[i] - h0[i]) * w[i] for i in range(3)) / s.k for w in u]
    def hair(s, mat=HAIR, line=.0, thick=.006, bun=True, rough=0.):
        g = s.g; p = g.part('hair', mat, ['head']); h0, u = s.hu(); shell(g, p, s.F, h0 - .24, h0 + .24, lambda z: thick + .003 * np.sin(np.arctan2(z[0] - h0[0], z[2] - h0[2]) * 40 + fbm(z, 20, 2) * 6) + rough * noise(z, 24), .006, lambda z: (lambda q: (.036 + line + .050 * ss(-.02, .085, q[2]) - .090 * ss(.02, -.07, q[2]) + .008 * np.sin(q[0] * 110)) - q[1])(s.hl(z)), .002)
        if bun: kn = s.hf((0, 1.655, -.085)); g.add(p, lambda z: ell(z, kn, A(.036, .032, .036) * s.k) + .003 * np.sin(z[0] * 300 + z[1] * 120), *bb(kn, r=.07), k=.008)
    def longhair(s, L_=.5, n=80, mat=HAIR, face=.45, bone=True):
        """垂れる長い髪。三節の骨で揺れる"""
        hf = s.hf; k = s.k; h0, u = s.hu(); cap = s.g.part('scalp', mat, ['head']); s.hair(mat, .0, .008, False) if 0 else None; hr = s.g.sub(hf((0, 1.70, .02)), hf((0, 1.62, 0)) - A(0, L_ + .05, 0), r=.19 * k, h=s.g.h * .8); hr.dens = 1.5; b = ['lh1', 'lh2', 'lh3'] if bone else ['head']; p = hr.part('longhair', mat, b); R = np.random.default_rng(5)
        shell(s.g, cap, s.F, h0 - .24, h0 + .24, lambda z: .007 + .003 * np.sin(np.arctan2(z[0] - h0[0], z[2] - h0[2]) * 38 + fbm(z, 18, 2) * 5), .006, lambda z: (lambda q: (.034 + .052 * ss(-.02, .085, q[2]) - .080 * ss(.02, -.07, q[2])) - q[1])(s.hl(z)), .002)
        for i in range(n): a = R.uniform(face, pi) * R.choice([-1, 1]); st = hf((np.sin(a) * .03, 1.69, .01 + np.cos(a) * .03)); p0 = hf((np.sin(a) * .084, 1.632 + .02 * R.random(), .010 + np.cos(a) * .090)); ou = nrm(p0 - hf((0, 1.61, .01))); Lh = L_ * R.uniform(.6, 1.05) * k; wv = A(R.normal(0, .014), 0, R.normal(0, .014)); Q = np.concatenate([bez(st, st * .4 + p0 * .6 + ou * .03, p0 + ou * .012, 5), bez(p0 + ou * .013, p0 + ou * .030 + wv - A(0, Lh * .4, 0), p0 + ou * .014 - wv - A(0, Lh, 0), 6)[1:]]); r0 = R.uniform(.0055, .0095) * k; hr.add(p, lambda z: path(z, Q, np.r_[np.linspace(r0 * .7, r0, 4), np.linspace(r0, r0 * .3, 6)], .002), *bb(*Q, r=.03), k=.004)
        if bone: o = hf((0, 1.62, -.06)); d = L_ * k / 3; [s.J.update({f'lh{i+1}': tuple(o - A(0, d * i, 0))}) or s.T.update({f'lh{i+1}': tuple(o - A(0, d * (i + 1), 0))}) or s.par.update({f'lh{i+1}': f'lh{i}' if i else 'head'}) for i in range(3)]; s.soft += ['lh1', 'lh2', 'lh3']
    def cowl(s, mat='cloth_b', off=.010, face=(.052, .070), drape=.10, amp=1.):
        """頬かむり・頭巾：顔だけ開く"""
        g = s.g; p = g.part('cowl', mat, ['head', 'neck', 'chest']); h0, u = s.hu(); n0 = s.Jn['neck']; m = lambda z: (lambda q: np.maximum(-(np.sqrt((q[0] / face[0]) ** 2 + ((q[1] + .012) / face[1]) ** 2) - 1) * .05, 0) * (q[2] > .02) * 50 - .01)(s.hl(z)); shell(g, p, s.F, h0 - .38, h0 + .26, lambda z: off + amp * .007 * np.sin(np.arctan2(z[0] - h0[0], z[2] - h0[2]) * 9 + z[1] * 30 + 2 * noise(z, 6)) + .003 * noise(z, 22), .0058, lambda z: np.maximum(m(z), n0[1] - drape + .02 * np.sin(np.arctan2(z[0], z[2]) * 5) - z[1]), .003)
    def mask(s, y=1.545, w=.036, mat='cloth_c', off=.007): g = s.g; e = s.hf((0, y, .1)); h0, u = s.hu(); p = g.part('mask', mat, ['head']); shell(g, p, s.F, e - .2, e + .2, lambda z: off + .003 * np.sin(z[1] * 200 + z[0] * 30), .0048, lambda z: np.abs(sum((z[i] - e[i]) * u[1][i] for i in range(3))) - w * s.k)
    def band(s, y=1.625, w=.024, mat='cloth_c', knot=(0, -.085)): s.mask(y, w, mat, .009); g = s.g; kn = s.hf((knot[0], y + .005, knot[1])); p = [i for i, q in enumerate(g.parts) if q[0] == 'mask'][-1]; [g.add(p, lambda z: rcone(z, kn, kn + A(x * .055, .015 * x - .02, -.02 if knot[1] < 0 else .012), .014, .019, .5), *bb(kn, r=.1), k=.006) for x in (1, -1)]
    def kasa(s, r=.29, high=.055, slope=.50, mat='straw', y=1.735, deep=0.):
        ks = s.g.sub(s.hf((0, y, .01)), r=r + .06, h=s.g.h * .9); p = ks.part('kasa', mat, ['head']); top = s.hf((0, y, .01)); h0, u = s.hu(); M = axes(u[1], (0, 0, 1)); ks.add(p, lambda z: (lambda q: (lambda rr, a: np.maximum(np.abs(q[1] - (high - slope * rr + (.10 - deep * 6) * rr * rr) - .0030 * np.sin(rr * 520) - .003 * np.cos(a * 24)) - .0078, rr - r + .012 * np.sin(a * 5 + 1) + .05 * np.exp(-((a - 1.9) / .13) ** 2)) * .8)(L(q[0], q[2]), np.arctan2(q[0], q[2])))(loc(z, top, M)), ks.lo, ks.lo + ks.h * (ks.n - 1))
    def beard(s, L_=.2, n=50, mat='hairw'):
        bd = s.g.sub(s.hf((0, 1.50, .11)), s.hf((0, 1.50, .11)) - A(0, L_, 0), r=.13, h=s.g.h * .78); p = bd.part('beard', mat, ['head']); R = np.random.default_rng(6)
        for i in range(n): a = R.uniform(-1.25, 1.25); o = s.hf((np.sin(a) * .060, 1.505 + .025 * abs(np.sin(a)), .035 + np.cos(a) * .070)); ln = L_ * R.uniform(.45, 1.1) * (1.1 - .5 * abs(a) / 1.25); e1 = o + A(R.normal(0, .016), -ln, R.normal(.012, .014)); bd.add(p, lambda z: path(z, bez(o, (o + e1) / 2 + A(0, 0, .018), e1, 6), [.0062, .0074, .0068, .0055, .0040, .0016], .002), *bb(o, e1, r=.03), k=.003)
    def out(s, paint, tris=22000, tex=1536, info=None, alias=None, **k):
        i = dict(kind='person', palms=getattr(s, 'palms', {}), legs=s.legs, arms=[n for n in ('A0R', 'A0L') if n in s.arms] + [n for n in s.arms if n not in ('A0R', 'A0L')], soft=s.soft); i.update(info or {}); return dict(g=s.g, J=s.J, par=s.par, tails=s.T, paint=paint, tris=tris, tex=tex, sharp=8, smooth=4, alias={**dict(handR='A0Rc', handL='A0Lc'), **(alias or {})}, info=i, **k)
    def gaunt(s, a=1.): rb = lambda q: a * (.0042 * np.sin((q[1] - np.abs(q[0]) * .55) * 2 * pi / .042) * ss(.03, .08, np.abs(q[0])) * ss(s.Jn['spine'][1], s.Jn['spine'][1] + .06, q[1]) * ss(s.Jn['chest'][1] + .14, s.Jn['chest'][1] + .06, q[1])); s.g.bump(rb, s.g.lo, s.g.lo + s.g.h * (s.g.n - 1), [s.tr])
# ---------- 材 ----------
MATS = { # 写真, 目の細かさ, 粗さ, 金属, 凹凸
 'rope': ('hessian_230', 8.5, .88, 0, .0012), 'straw': ('thatch', 2.8, .88, 0, .0022), 'wood': ('wood', 5., .58, 0, .0014), 'iron': ('rusty_metal_04', 4.5, .46, .75, .0007), 'bronze': ('rusty_metal_04', 3.5, .42, .8, .0007), 'stone': ('seaside_rock', 1.9, .84, 0, .004), 'clay': ('worn_rock_natural_01', 2.4, .78, 0, .0014), 'leather': ('brown_leather', 3.4, .66, 0, .0014), 'paper': ('hessian_230', 14., .8, 0, .0004), 'sack': ('hessian_230', 4.4, .9, 0, .0024), 'net': ('hessian_230', 12., .85, 0, .0008), 'reed': ('thatch', 1.8, .8, 0, .0018), 'charwood': ('bark_willow_02', 2.4, .8, 0, .003), 'basket': ('thatch', 4., .82, 0, .0016)}
COL = dict(rope=(.19, .15, .095), straw=(.165, .130, .078), wood=(.13, .088, .054), iron=(.13, .108, .096), bronze=(.26, .175, .072), stone=(.15, .145, .138), clay=(.21, .125, .080), leather=(.050, .032, .022), paper=(.50, .46, .37), sack=(.25, .215, .155), net=(.15, .135, .105), reed=(.125, .112, .062), charwood=(.030, .026, .024), basket=(.21, .155, .085))
def dress(t, tone=(.27, .285, .27), livid=(.125, .105, .135), cloth_=None, col=None, seed=0, wet=.3, hairc=(.022, .018, .016), dirt=(.085, .072, .055), mud=.45, extra=None):
    """人の体と仕事着を塗る。cloth_ は {材の名: 色}、col は道具の色の差し替え"""
    n1, n2, n3 = t.noise(5, 4, 8), t.noise(20, 4, 9), t.noise(58, 3, 7); flesh(t, t.m(SKIN), tone, livid, seed, wet)
    for i, (k, c) in enumerate((cloth_ or {}).items()): w = t.m(k); cloth(t, w, c, 5. + i * .7, .5, i * 3 + seed); t.lay(w * ss(.05, .35, t.noise(3, 4, 60 + i)) * .4, np.array(c) * .45, .85)
    C = {**COL, **(col or {})}
    for k, (tx, sc, ro, me, hk) in MATS.items():
        w = t.m(k)
        if not w.any(): continue
        c, h, r = t.tex(tx, sc, C[k], .6, 1.1); t.lay(w, c * (.5 + .5 * t.ao)[:, None] * (1 + .35 * n1[:, None]), np.clip(ro + .35 * (r - .55), .12, 1), me, h * hk + n3 * hk * .2)
        if k == 'iron': t.lay(w * np.clip(-t.cav * 2.4 - .1, 0, 1), (.42, .41, .39), .26, .95); t.lay(w * ss(.0, .3, n1) * .5, (.17, .070, .034), .85, .1)
        if k == 'bronze': t.lay(w * np.clip(.2 + n1 + 1.4 * t.cav2, 0, 1), np.array([.07, .165, .125]) * (.7 + .6 * h[:, None]), .8, .08)
        if k in ('wood', 'stone', 'clay'): t.lay(w * np.clip(-t.cav * 1.8 - .1, 0, 1) * .5, np.array(C[k]) * 2.0, ro)
    hw = t.m(HAIR); st = np.sin(t.P[:, 0] * 850 + t.P[:, 1] * 50 + t.noise(30, 2) * 14); t.lay(hw, np.array(hairc) * (1 + .5 * st[:, None]), .40, 0, st * .0004); hw = t.m('hairw'); t.lay(hw, np.array([.30, .285, .255]) * (1 + .4 * st[:, None]), .7, 0, st * .0005)
    if extra: extra(t, n1, n2, n3)
    md = ss(mud, .0, t.P[:, 1] + n1 * .18) * .75 if mud > 0 else t.P[:, 1] * 0; cm_, hm, _ = t.tex('mud', 1.8, dirt); t.lay(md, cm_, .62, None, hm * .0016); t.lay(np.clip(t.cav2 * 2 - .25, 0, 1) * .55, np.array(dirt) * .2, .75); t.col *= (.48 + .52 * t.ao)[:, None]
def bag(g, p, c, r, seed=0, tie=True): g.add(p, lambda q: ell(q, c, r) + .05 * min(r) * np.sin(np.arctan2(q[0] - c[0], q[2] - c[2]) * 7 + seed) + .07 * min(r) * noise(q, 9), c - A(*r) * 1.3, c + A(*r) * 1.3, k=.01)
def bellshape(g, p, c, H_, R, th=.004, up=(0, 1, 0), k=0.):
    """小さな鐘・鈴。c は口の中心"""
    M = axes(up, (0, 0, 1)); g.add(p, lambda q: (lambda z: (lambda t, r: np.maximum(np.abs(r - R * np.interp(t, [0, .06, .2, .5, .8, .95, 1.], [1.04, 1.0, .88, .76, .66, .40, .05])) - th, np.maximum(-t * H_, (t - 1.02) * H_)) * .85)(z[1] / H_, L(z[0], z[2])))(loc(q, c, M)), *bb(c, c + M[1] * H_, r=R * 1.4), k=k)
