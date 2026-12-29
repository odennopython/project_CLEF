# 野の具足：python3 gusoku.py <project_soul の写し> [名…]　→ shisan/assets/tenkuu_no/yo。造形の道具は ../kami/kata.py・sets.py を借りる。質：4 布 9 煤けた石 16 p の色 17 c の色
import sys, os, json
HERE9 = os.path.dirname(os.path.abspath(__file__)); K9 = os.path.join(HERE9, '../kami'); sys.path.insert(0, K9); MINE = os.path.join(HERE9, '../../shisan/assets/tenkuu_no/'); NAMES = sys.argv[2:]; sys.argv = [sys.argv[0], sys.argv[1]]
G9 = globals(); G9['__file__'] = os.path.join(K9, 'kata.py'); G9['__name__'] = 'kata9'; exec(compile(open(os.path.join(K9, 'kata.py')).read(), 'kata.py', 'exec'), G9); exec(compile(open(os.path.join(K9, 'sets.py')).read(), 'sets.py', 'exec'), G9)
DST = MINE; os.makedirs(MINE + 'yo', exist_ok=True)
KATAW = lambda P: (lambda k: bone(chest=1) * (1 - k) + (bone(clavL=.6, armL=.4) * (P[:, :1] > 0) + bone(clavR=.6, armR=.4) * (P[:, :1] <= 0)) * k)(np.clip((np.abs(P[:, :1]) - .08) / .10, 0, 1))
def eri9(m, prof, n=44): suri(m, prof, 4, KATAW, n=n, c=(0, .030))  # 肩掛け：胸の厚みに隠れないよう、少し前へ寄せる
def fuse(m, y, r, z=.030, n=40, t=.0085, mat=17): m.tube(np.stack([sin(np.arange(n) / n * 2 * pi) * r, 0 * np.arange(n) + y, cos(np.arange(n) / n * 2 * pi) * r + z], -1), t, mat, KATAW, k=6, closed=True)
def y_kasa(m):  # 日除けの旅衣：つばの広い編み笠と、首の後ろの垂れ布。肩に水の瓢
    dou(m, mat=4, rows=2, off=.024, step=.005, trim=None); obi(m, 1.015, .013, mat=17); obi(m, .985, .010, mat=17); koromo(m, 8, l=.66, flare=.10, off=.028, trim=17); nuno(m, 0, mat=16, l=.46, w=.12, a0=.55, off=.046)
    eri9(m, [(.074, 1.575), (.118, 1.548), (.190, 1.500), (.252, 1.430), (.284, 1.330)]); fuse(m, 1.332, .285, t=.0070); eri(m, [(.082, 1.602), (.112, 1.580), (.120, 1.548), (.098, 1.524)], 16)
    k_(m, mat=4, off=.012, trim=17); s_(m, mat=4, rows=3, off=.013, trim=17, knee=0)
    def kasa(p): x, y, z = p; r = hyp(x, z - .010); a = np.arctan2(x, z - .010); yy = 1.905 - .150 * clip(r / .29, 0, 2) ** .82 - .012 * sin(a * 2 + .7) * (r / .29) ** 2; yare = .050 * clip(1 - ab(((a - 2.3 + pi) % (2 * pi)) - pi) / .16, 0, 1); return mx(ab(y - yy - .0016 * sin(r * 260)) * .86 - .0085, r - .292 + yare + .004 * sin(a * 23)) * .8
    m.sdf(kasa, (-.32, 1.68, -.31), (.32, 1.94, .33), .0098, 16, HEAD, 4600); [m.tube(np.stack([sin(a := np.linspace(0, 2 * pi, 34)[:-1]) * r, 0 * a + 1.905 - .150 * (r / .29) ** .82 + .009, cos(a) * r + .010], -1), .0052, 17, HEAD, k=5, closed=True) for r in (.085, .175)]
    def tare(p): x, y, z = p; a = np.arctan2(x, -(z - .010)); r = hyp(x, z - .010); R = .150 + .050 * clip((1.77 - y) / .28, 0, 1) + .008 * sin(a * 9) * clip((1.77 - y) / .2, 0, 1); return mx(mx(ab(r - R) - .0070, ab(a) - 1.75), mx(1.485 + .022 * sin(a * 5) - y, y - 1.795)) * .75
    m.sdf(tare, (-.24, 1.45, -.24), (.24, 1.81, .16), .0098, 4, lambda P: (lambda k: bone(head=1) * k + bone(chest=.7, neck=.3) * (1 - k))(np.clip((P[:, 1:2] - 1.52) / .14, 0, 1)), 3000)
    def men(p): return mx(mx(ab(tama_kabuto(p, (.098, .140, .122), (0, 1.700, .012), .022) + .004) - .0060, mx(1.585 - p[1], p[1] - 1.700 + .010 * cos(p[0] * 40))), .01 - p[2]) * .85
    m.sdf(men, (-.13, 1.56, -.02), (.13, 1.73, .19), .0085, 4, HEAD, 1600)
    m.sdf(lambda p: mn(ell(p, (-.150, 1.035, -.110), (.050, .062, .048)), mn(ell(p, (-.150, 1.115, -.108), (.032, .038, .031)), cap(p, (-.150, 1.140, -.108), (-.150, 1.168, -.108), .012))), (-.22, .95, -.18), (-.08, 1.20, -.04), .0095, 16, bone(hips=1), 900)
    m.tube([[-.150, 1.150, -.115], [-.06, 1.30, -.165], [.09, 1.46, -.150], [.150, 1.525, -.02], [.09, 1.44, .130], [-.05, 1.22, .165], [-.150, 1.08, .06]], .0080, 17, bone(chest=.8, spine=.2), k=6)
def y_kuro(m):  # 黒布の装束：谷の者の重ね布。面は板一枚で、目の穴を開けていない
    dou(m, mat=4, rows=2, off=.026, step=.005, trim=None); obi(m, 1.02, .015, mat=17); koromo(m, 13, l=.86, flare=.12, off=.024); koromo(m, 7, l=.52, flare=.10, off=.040, hiroi=.8)
    for a0, l in ((2.75, .62), (3.45, .52), (-.35, .40)): nuno(m, 0, mat=4, l=l, w=.11, a0=a0, off=.058)
    def zukin(p): x, y, z = p; f = ell(p, (0, 1.735, -.012), (.150, .182, .172)); f = sm(f, cap(p, (0, 1.80, -.11), (0, 1.66, -.205), .060, .020), .05) + .0045 * sin(np.arctan2(x, z) * 11 + y * 14); f = mx(f, -(f + .015)); f = mx(f, -ell(p, (0, 1.695, .175), (.092, .128, .130))); return mx(f, 1.535 - y) * .75
    m.sdf(zukin, (-.18, 1.52, -.25), (.18, 1.95, .19), .0098, 4, lambda P: (lambda k: bone(head=1) * k + bone(chest=.7, neck=.3) * (1 - k))(np.clip((P[:, 1:2] - 1.54) / .10, 0, 1)), 5200)
    def ita9(p): x, y, z = p; zz = .150 - 1.1 * x * x; h = clip((y - 1.60) / .24, 0, 1); w = .072 + .012 * sin(h * 3); d = mx(ab(z - zz) - .0085, mx(ab(x) - w, ab(y - 1.712) - .118 + .020 * clip(ab(x) / .07, 0, 1) ** 2)); d = mx(d, -(ab(x - .012 - .010 * sin(y * 34)) - .0026) if 0 else -(cap(p, (.030, 1.835, .150), (.018, 1.745, .158), .0042))); return d + .0014 * sin(x * 210 + 3 * sin(y * 17)) + .0045 * clip(1 - hyp(ab(x) - .034, (y - 1.735) * 1.6) / .026, 0, 1)
    m.sdf(ita9, (-.10, 1.57, .10), (.10, 1.85, .18), .0066, 16, HEAD, 2600); m.sdf(lambda p: ell(p, (0, 1.715, .02), (.098, .135, .105)), (-.12, 1.57, -.10), (.12, 1.86, .14), .014, 9, HEAD, 400)
    eri9(m, [(.090, 1.560), (.150, 1.535), (.215, 1.485), (.270, 1.405), (.300, 1.300), (.292, 1.215)]); eri9(m, [(.086, 1.575), (.140, 1.552), (.200, 1.505), (.244, 1.440)]); k_(m, mat=4, off=.013, trim=None); s_(m, mat=4, rows=2, off=.014, trim=None, knee=0)
    for i, (x, z, r) in enumerate(((.205, -.040, .040), (.165, -.085, .030), (.232, .015, .024), (.120, -.110, .022))):  # 左の肩に根付いた白い茸
        y = 1.515 - i * .006; m.sdf(lambda p, x=x, y=y, z=z, r=r: mn(mx(ell(p, (x, y + r * .9, z), (r, r * .62, r)), y + r * .72 - p[1]), cap(p, (x, y - .02, z), (x, y + r * .9, z), r * .24, r * .18)), (x - r - .012, y - .035, z - r - .012), (x + r + .012, y + r * 1.7 + .01, z + r + .012), .0062, 17, SH('L'), 420)
    m.sdf(lambda p: mn(mx(L3(p, (.115, .905, .175)) - .030, -(L3(p, (.115, .888, .175)) - .021)), tor(p, (.115, .940, .175), .012, .0042, 2)), (.07, .86, .13), (.16, .97, .22), .0072, 17, bone(hips=1), 500)
SETS9 = {'no_y_kasa': y_kasa, 'no_y_kuro': y_kuro}
if G9['__name__'] == 'kata9':
    import tsume
    for k in NAMES or SETS9: kaku(k, SETS9[k]); f = MINE + 'yo/' + k; b = open(f + '.bin', 'rb').read(); j = json.load(open(f + '.json')); q, v2 = tsume.tsumeru(b, j['v'], j['i'], True); j['v'] = v2; open(f + '.bin', 'wb').write(q); json.dump(j, open(f + '.json', 'w')); print(k, v2, j['i'] // 3, len(q) // 1024, 'KB')
