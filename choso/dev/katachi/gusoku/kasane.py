"""主人公のもとの姿を、体（shujin）と装い（honuno）の一つの体に焼く（docs/93 §9）。描く命令 5.5 → 4.0、式 7 → 5（頭巾の頃と同じ）。
 1) python3 kasane.py kumu <作業の置き場>      形を合わせ、装いの絵の置き場を、隠した頭巾と腰布の跡へ詰める → moto.npz・yaki.json
 2) node katachi/tenkuu/yaru.cjs katachi/gusoku/kasane_yaku.js <口> …   具足の式（yoroi.js）の色・粗さ・鉄・影・向き・場所を、その置き場へ焼く
 3) python3 kasane.py nuru <作業の置き場>      体の絵へ重ね、裾の濡れ・擦り切れ・脛の傷を描く → shisan/assets/chars/shujin_k*"""
import sys, os, json, zlib, base64, numpy as np
from PIL import Image, ImageDraw
from scipy.signal import fftconvolve
from scipy.ndimage import distance_transform_edt, gaussian_filter
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shisan/assets/'); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); KAKU = [(51351, 8448), (60759, 6872)]; S = 2048
area = lambda P, T: np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
def ras(uv, T, R, M=None):
    m = Image.new('L', (R, R)); d = ImageDraw.Draw(m); [d.polygon([(uv[i][0] * R, uv[i][1] * R) for i in t], fill=255, outline=255) for t in T]; return np.asarray(m) > 0
def yomu():
    j = json.load(open(A + 'chars/shujin.json')); b = open(A + 'chars/shujin.bin', 'rb').read(); n = j['verts']; f = lambda T, k, o: np.frombuffer(b, T, n * k, n * o).reshape(-1, k)
    B = dict(p=np.array(j['lo']) + f(np.uint16, 4, 0)[:, :3] / 65535 * np.array(j['sz']), uv=f(np.uint16, 2, 8) / 65535, N=f(np.int8, 4, 12).copy(), si=f(np.uint8, 4, 16).copy(), sw=f(np.uint8, 4, 20).copy(), I=np.frombuffer(b, np.uint16, j['index'], n * 24).astype(int).reshape(-1, 3)); B['uv'][:, 1] = 1 - B['uv'][:, 1]
    h = json.load(open(A + 'yoroi/honuno.json')); z = zlib.decompress(open(A + 'yoroi/honuno.bin', 'rb').read(), -15); v = h['v']; f = lambda T, k, o: np.frombuffer(z, T, v * k, v * o).reshape(-1, k)
    return j, B, dict(p=np.array(h['lo']) + f(np.uint16, 4, 0)[:, :3] / 65535 * np.array(h['sz']), U=f(np.float16, 2, 8).astype(np.float32), N=f(np.int8, 4, 12).copy(), am=f(np.uint8, 4, 16).copy(), si=f(np.uint8, 4, 20).copy(), sw=f(np.uint8, 4, 24).copy(), I=np.frombuffer(z, np.uint16, h['i'], v * 28).astype(int).reshape(-1, 3))
def nari(p, si, sw, kata=None):   # 姿の直し：兜を一割小さく、肩を広く（正面が頭でっかちに見えた）
    p = p.copy(); w = (sw * (si == 4)).sum(1) / 255.; c = np.array([0, 1.600, .020]); p += w[:, None] * (p - c) * -.10
    if kata is not None: s = np.sign(p[kata, 0]); q = np.stack([s * .235, 0 * s + 1.41, 0 * s], 1); p[kata] = q + (p[kata] - q) * [1.10, 1.06, 1.08]; p[kata, 0] += s * .016
    return p
def kumu(D):
    import xatlas
    j, B, H = yomu(); K = np.ones(len(B['I']), bool)
    for a, c in KAKU: K[a:a + c] = False
    T = B['I'][K]; kt = np.unique(np.concatenate([B['I'][46495:51351]])); pb = nari(B['p'], B['si'], B['sw'], kt); ph = nari(H['p'], H['si'], H['sw']); k = ss(.12, .20, np.abs(ph[:, 0])) * ss(1.25, 1.33, ph[:, 1]) * (H['am'][:, 0] != 1); ph[:, 0] += np.sign(ph[:, 0]) * .018 * k; ph[:, 1] += .006 * k
    at = xatlas.Atlas(); at.add_mesh(ph.astype(np.float32), H['I'].astype(np.uint32), H['N'][:, :3].astype(np.float32) / 127); co = xatlas.ChartOptions(); co.max_iterations = 4; co.max_cost = 4.; co.normal_deviation_weight = 1.2; po = xatlas.PackOptions(); po.create_image = False; po.bruteForce = False; at.generate(co, po); vm, I, uv = at[0]; I = I.astype(int); uv = uv.astype(float)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    m = len(vm); _, cl = cc(coo_matrix((np.ones(len(I) * 2), (np.r_[I[:, 0], I[:, 1]], np.r_[I[:, 1], I[:, 2]])), (m, m)), False); ph2 = ph[vm]; u3 = np.c_[uv, 0 * uv[:, 0]]; a3, a2 = area(ph2, I), area(u3, I); L = []
    for c in np.unique(cl[I[:, 0]]):
        t = np.flatnonzero(cl[I[:, 0]] == c); v = np.unique(I[t]); q = uv[v] * np.sqrt(a3[t].sum() / max(a2[t].sum(), 1e-12)); q -= q.min(0)   # m の単位へ
        an = [(np.ptp((q @ np.array([[np.cos(x), -np.sin(x)], [np.sin(x), np.cos(x)]])), axis=0).prod(), x) for x in np.linspace(0, np.pi / 2, 19)]; x = min(an)[1]; q = q @ np.array([[np.cos(x), -np.sin(x)], [np.sin(x), np.cos(x)]]); q -= q.min(0); q = q if q[:, 0].max() >= q[:, 1].max() else q[:, ::-1]; L.append((q[:, 0].max() * q[:, 1].max(), v, t, q))
    L.sort(key=lambda x: -x[0]); print('絵の片', len(L), '点', len(H['p']), '→', m); R = 1024; tk = ras(B['uv'], T, R); aki0 = distance_transform_edt(~tk) > 1.5; aki0[:2] = aki0[-2:] = False; aki0[:, :2] = aki0[:, -2:] = False
    def tsumeru(k):
        aki = aki0.copy(); O = np.zeros((m, 2))
        for _, v, t, q in L:
            w, h = np.ceil(q.max(0) * k * R).astype(int) + 3; ok = None
            for rt in (0, 1):
                ww, hh = (h, w) if rt else (w, h); s = np.zeros((R + 1, R + 1)); s[1:, 1:] = (~aki).cumsum(0).cumsum(1)
                if ww >= R or hh >= R: continue
                z = s[hh:, ww:] - s[:-hh, ww:] - s[hh:, :-ww] + s[:-hh, :-ww]; y, x = np.unravel_index(np.argmin(z > .5), z.shape)
                if z[y, x] < .5 and (ok is None or y + hh < ok[0] + ok[3]): ok = (y, x, ww, hh, rt)
            if ok is None: return None
            y, x, ww, hh, rt = ok; aki[y:y + hh, x:x + ww] = False; qq = q[:, ::-1] if rt else q; O[v] = (qq * k * R + [x + 1.5, y + 1.5]) / R
        return O
    lo, hi, best = .08, .40, None
    for _ in range(9):
        md = (lo + hi) / 2; o = tsumeru(md)
        if o is None: hi = md
        else: lo, best = md, o
    print('細かさ', round(lo, 3), '（体は .337）'); nb = len(B['p']); use = np.unique(T); re = np.full(nb, -1); re[use] = np.arange(len(use)); print('点の計', len(use) + m, '三角', len(T) + len(I))
    # 細かい目の番号：体と同じ三種（0 布の目 1 粗い布 2 鉄）。絵の細かさの比で、目の大きさを揃える
    am = H['am'][vm]; dk = np.where(np.isin(am[:, 0], [1, 7]), 2 * 32 + 31, np.where(am[:, 0] == 3, 0 * 32 + 29, 1 * 32 + 25)); N = np.concatenate([H['N'][vm][:, :3], dk[:, None]], 1).astype(np.int8)
    np.savez(D + '/moto.npz', p=np.r_[pb[use], ph2], uv=np.r_[B['uv'][use], best], N=np.r_[B['N'][use], N], si=np.r_[B['si'][use], H['si'][vm]], sw=np.r_[B['sw'][use], H['sw'][vm]], I=np.r_[re[T], I + len(use)], nb=len(use), nt=len(T))
    e = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); json.dump(dict(p=e(H['p'][vm].astype(np.float32)), nao=e((H['N'][vm] / 127.).astype(np.float32)), aU=e(H['U'][vm].astype(np.float32)), am=e(am.astype(np.float32)), bk=e(best.astype(np.float32)), I=e(I.astype(np.uint32))), open(D + '/yaki.json', 'w'))
    M = np.zeros((R, R, 3), np.uint8); M[..., 1] = tk * 200; M[..., 0] = ras(best, I, R) * 255; Image.fromarray(M).save(D + '/okiba.png')
def nuru(D):
    z = np.load(D + '/moto.npz'); p, uv, N, si, sw, I, nb, nt = (z[k] for k in ('p', 'uv', 'N', 'si', 'sw', 'I', 'nb', 'nt')); y = lambda n: np.asarray(Image.open(f'{D}/y_{n}.png').convert('RGB'))[::-1].astype(np.float32) / 255.
    iro, orm, mu, ba = (y(n) for n in ('iro', 'orm', 'muki', 'basho')); idn = np.round(y('shitsu')[..., 0] * 255).astype(int); M = ba[..., 1] > .01; C, O, Nm = (np.asarray(Image.open(A + f'chars/shujin_{k}.webp').convert('RGB')).astype(np.float32) / 255. for k in ('color', 'orm', 'normal')); C, O, Nm = C.copy(), O.copy(), Nm.copy(); r9 = np.random.RandomState(9)
    ns = lambda s, k=0: (lambda g: (g - g.mean()) / g.std())(gaussian_filter(np.random.RandomState(int(s * 7) + k).randn(S, S).astype(np.float32), s)); mm = .238 * S / 1000.   # 1mm の画素
    P = np.stack([ba[..., 0] * 2 - 1, ba[..., 1] * 2, ba[..., 2] * 2 - 1], -1); H = P[..., 1]; nu = M & np.isin(idn, [4, 43]); lin = iro ** 2
    te = np.isin(idn, [1, 7])[..., None]; mu = mu * 2 - 1; Hy = (ba[..., 1] * 2)[..., None]; mu[..., :2] *= np.where(te, .20, np.where(Hy > 1.2, .09, .20)); mu /= np.linalg.norm(mu, axis=-1, keepdims=True) + 1e-9; mu = mu * .5 + .5   # 具足の式の凹凸は、絵の細かさでは強すぎる（布が砂に、兜が石に見えた）
    lin = np.where(te, np.clip(lin * 2.4, 0, .50), lin); print('鉄の明るさ', lin[M & te[..., 0]].mean(0).round(3), '粗さ', orm[M & te[..., 0]].mean(0).round(2))   # 鉄：具足の式は暗い地の色を別に照らしている。体の鉄に揃える
    # 兜と首当て：ぼけた斑を静め、槌の浅い窪み・擦り傷・縁の黒ずみを描く（胸板と同じ細かさへ）
    tm = M & te[..., 0]; q = np.argwhere(tm); kb = Image.new('L', (S * 2, S * 2)); g = ImageDraw.Draw(kb); gm = lin.mean(-1, keepdims=True); lin = np.where(te, lin * (.55 + .45 * gm[tm].mean() / np.maximum(gm, .02)), lin)
    for _ in range(1300): a, l, (v0, u0) = r9.uniform(0, np.pi), r9.gamma(2., 5.) * 2, q[r9.randint(len(q))] * 2; g.line([(u0, v0), (u0 + np.cos(a) * l, v0 + np.sin(a) * l)], fill=int(r9.uniform(50, 210)), width=1)
    kb = (np.asarray(kb.resize((S, S), Image.BOX)) / 255. * tm)[..., None]; tu = ns(5.5, 1); gy, gx = np.gradient(tu); mu = mu * 2 - 1; mu[..., 0] += np.where(tm, gx * .28, 0); mu[..., 1] -= np.where(tm, gy * .28, 0); mu /= np.linalg.norm(mu, axis=-1, keepdims=True) + 1e-9; mu = mu * .5 + .5
    fc = (tm * ss(.92, .55, orm[..., 0] + .10 * ns(3)))[..., None]   # 黒ずみは影の溜まる所だけ（絵の片の縁に描くと、ひび割れに見えた）
    lin = lin * (1 + .07 * np.clip(tu, -2, 2)[..., None] * te) * (1 - .62 * fc) + np.array([.030, .017, .010]) * fc; lin = lin * (1 + 1.3 * kb) + .02 * kb; orm[..., 1:2] = np.where(te, np.clip(orm[..., 1:2] * .5 + .20 + .05 * ns(3)[..., None] + .28 * fc - .10 * kb, .1, 1), orm[..., 1:2])
    # 裾：下を向いた縁を探し、縁は糸がほつれて明るく、その上 9cm は水を吸って暗い帯。境は波打つ
    e, ix = distance_transform_edt(nu, return_indices=True); gy, gx = np.gradient(gaussian_filter(e, 1.5)); Hf = H.copy(); dH = np.stack(np.gradient(gaussian_filter(Hf, 2.)), 0); dH /= np.linalg.norm(dH, axis=0) + 1e-9; ge = np.hypot(gy, gx) + 1e-6; mukai = gaussian_filter(np.clip((gy * dH[0] + gx * dH[1]) / ge, 0, 1) * nu, 3.); sita = nu & (H < .93); fu = ss(.18, .5, mukai) * sita; d = e / mm
    su = fu * ss(115, 45, d + 22 * ns(14) + 8 * ns(4)) + .75 * sita * ss(.60, .30, H + .05 * ns(20)); su = np.clip(su, 0, 1)[..., None]; lin = lin * (1 - .62 * su) + np.array([.004, .003, .001]) * su; orm[..., 1:2] = orm[..., 1:2] * (1 - su) + (.62 + .06 * ns(5)[..., None]) * su
    ho = (fu * ss(6, 1, d + 2.5 * ns(1.6)))[..., None]; lin = lin * (1 - .8 * ho) + np.array([.105, .090, .066]) * (.8 + .35 * ns(1.2)[..., None] * .4) * ho; sio = (sita * ss(.75, 1.5, ns(9)) * ss(.45, .70, H))[..., None]; lin = lin * (1 + .55 * sio)   # 乾いた塩の染み
    li = (nu * ss(1.0, 2.2, ns(1.1, 3)))[..., None]; lin *= 1 - .30 * li; mura = (nu * ns(30))[..., None]; lin *= 1 + .10 * np.clip(mura, -2, 2)
    # 脛と靴：胴の板と同じ細かさの、斜めの擦り傷と、窪みの錆
    t9 = np.r_[I[:nt]]; c = p[t9].mean(1); fe = np.arange(nt); fe = (fe < 3400) | (fe >= 4300); kaw = ras(uv, t9[(c[:, 1] < .60) & fe], S); ks = kaw & (O[..., 2] > .30)   # 質は鉄の絵で選ぶ（靴の三角には、細かい目の番号が無い）
    kz = Image.new('L', (S * 2, S * 2)); g = ImageDraw.Draw(kz); q = np.argwhere(ks)
    for _ in range(1500): a, l, (v0, u0) = r9.normal(.9, .5) * r9.choice([-1, 1]), r9.gamma(2., 7.) * 2, q[r9.randint(len(q))] * 2; g.line([(u0, v0), (u0 + np.cos(a) * l, v0 + np.sin(a) * l)], fill=int(r9.uniform(60, 220)), width=1)
    kz = (np.asarray(kz.resize((S, S), Image.BOX)) / 255. * ks)[..., None]; cl = np.where(C <= .04045, C / 12.92, ((C + .055) / 1.055) ** 2.4); sb = (ks * ss(.3, 1.3, ns(7) + (1 - O[..., 0]) * 1.6 - .3))[..., None]
    cl = cl * (1 - .55 * sb) + np.array([.070, .038, .020]) * .55 * sb; cl = cl * (1 + 2.2 * kz) + .04 * kz
    yh = Image.new('F', (S, S)); g = ImageDraw.Draw(yh); [g.polygon([(uv[i][0] * S, uv[i][1] * S) for i in tr], fill=float(yy), outline=float(yy)) for tr, yy in zip(t9, c[:, 1])]; yh = gaussian_filter(np.asarray(yh), 2.)   # 絵の画素の、体の上の高さ
    kf = kaw[..., None]; cl = np.where(kf, cl * np.where(ks[..., None], .62, .34) * (1 + .16 * np.clip(ns(16)[..., None], -2, 2)), cl); do = (kaw * np.clip(ss(.30, .03, yh + .035 * ns(9) + .012 * ns(2.5)) * .85, 0, 1))[..., None]; cl = cl * (1 - do) + np.array([.052, .040, .027]) * (1 + .30 * ns(1.6)[..., None]) * do; O[..., 1:2] = O[..., 1:2] * (1 - do) + .88 * do; O[..., 2:3] *= 1 - .92 * do   # 靴から脛へ、乾いた泥が登る
    tk9 = ns(5, 2); gy, gx = np.gradient(tk9); N2 = Nm * 2 - 1; N2[..., 0] += gx * .30 * ks; N2[..., 1] -= gy * .30 * ks; Nm = N2 / (np.linalg.norm(N2, axis=-1, keepdims=True) + 1e-9) * .5 + .5   # 槌の浅い窪み
    O[..., 1:2] = np.clip(O[..., 1:2] + .16 * sb * 1 + .06 * ns(5)[..., None] * ks[..., None] - .12 * kz, .05, 1); O[..., 2:3] *= 1 - .45 * sb
    # 重ねる。縁は外へ 6 画素にじませる（遠くの小さい写しで、隣の色が混ざらないように）
    tk = ras(uv, I[:nt], S); w, ix = distance_transform_edt(~M, return_indices=True); L = (w < 7) & ~(tk & ~M); f = lambda a: a[ix[0], ix[1]][L]; cl[L] = f(np.clip(lin, 0, 1)); O[L] = f(np.clip(orm, 0, 1)); Nm[L] = f(mu); C = np.where(cl <= .0031308, cl * 12.92, 1.055 * np.clip(cl, 0, 1) ** (1 / 2.4) - .055)
    os.makedirs(A + 'chars/h', exist_ok=True)
    for a, k, ql in ((C, 'color', 90), (O, 'orm', 90), (Nm, 'normal', 92)): m = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255 + .5)); m.save(A + f'chars/shujin_k_{k}.webp', quality=ql, method=6); m.resize((1024, 1024), Image.BOX).save(A + f'chars/h/shujin_k_{k}.webp', quality=ql, method=6)
    j = json.load(open(A + 'chars/shujin.json')); n = len(p); lo = p.min(0); sz = p.max(0) - lo; q = np.zeros((n, 4), np.uint16); q[:, :3] = np.round((p - lo) / sz * 65535); u = uv.copy(); u[:, 1] = 1 - u[:, 1]
    open(A + 'chars/shujin_k.bin', 'wb').write(q.tobytes() + np.round(np.clip(u, 0, 1) * 65535).astype(np.uint16).tobytes() + N.astype(np.int8).tobytes() + si.astype(np.uint8).tobytes() + sw.astype(np.uint8).tobytes() + I.astype(np.uint16).tobytes()); j.update(verts=n, index=int(I.size), lo=[round(float(x), 6) for x in lo], sz=[round(float(x), 6) for x in sz]); json.dump(j, open(A + 'chars/shujin_k.json', 'w')); print('shujin_k 点', n, '三角', len(I))
if __name__ == '__main__': globals()[sys.argv[1]](sys.argv[2])
