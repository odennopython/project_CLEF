"""低い木（shrub）と若木（sap）の近くの形：枝を、目へ向く平たい帯から、断面のある先細りの筒へ。二、三回枝分かれする。遠い方の形（24m・28m より先）は今のまま。 python js_teiboku.py <game/js>   二度回しても同じ"""
import sys,os
f=sys.argv[1]+'/flora.js';s=open(f,encoding='utf-8').read()
if '  kuda(f, n' in s: print('もう入っている');sys.exit(0)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a));s=s.replace(a,b)
KUDA=r"""  // 細い筒：f(t)=中心線、w(t)=半径、m 角。部位6＝目へ向けない枝（色と茎の決まりは部位1と同じ）。先は一点で閉じる
  kuda(f, n, w, rk, hue, t0 = 0, t1 = 1, m = 3, ph = 0) { let u = [1, 0, 0], o0 = 0; for (let i = 0; i <= n; i++) { const t = i / n, c = f(t), a = f(Math.max(0, t - .02)), b = f(Math.min(1, t + .02)); let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...T) || 1; T = T.map(v => v / L); let d = u[0] * T[0] + u[1] * T[1] + u[2] * T[2]; if (Math.abs(d) > .97) { u = [0, 0, 1]; d = T[2]; } let e = u.map((v, k) => v - T[k] * d); const q = Math.hypot(...e) || 1; e = e.map(v => v / q); u = e; const g = [T[1] * e[2] - T[2] * e[1], T[2] * e[0] - T[0] * e[2], T[0] * e[1] - T[1] * e[0]], last = i === n, W = w(t), o = this.p.length / 3; for (let j = 0; j < (last ? 1 : m); j++) { const A = ph + j / m * TAU, D = last ? T : e.map((v, k) => v * C(A) + g[k] * S(A)); this.p.push(...c); this.s.push(...(last ? [0, 0, 0] : D.map(v => v * W))); this.n.push(...D); this.k.push(t0 + (t1 - t0) * t, rk, 6, hue); } if (i) for (let j = 0; j < m; j++) { const j1 = (j + 1) % m; if (last) this.i.push(o0 + j, o0 + j1, o); else this.i.push(o0 + j, o0 + j1, o + j, o0 + j1, o + j1, o + j); } o0 = o; } }
"""
rep('  // 葉一枚（菱形。根もと・いちばん広い所・先）\n',KUDA+'  // 葉一枚（菱形。根もと・いちばん広い所・先）\n')
NEAR=r"""  // 低い木の近くの形：根もとの一か所から五本。曲がりながら細り、二度枝分かれする
  shrub0() { const g = new Geo(), r = g.r, tip = []; const eda = (p, d0, L, w, k, rk, t0, t1, n) => { const c1 = (r() - .5) * 1.1, c2 = (r() - .5) * 1.1, p1 = r() * 6, up = k ? .30 : .16, l = Math.hypot(...d0), d = d0.map(v => v / l), f = t => [p[0] + (d[0] * t + c1 * .16 * t * t + .030 * S(t * 7 + p1) * t) * L, p[1] + (d[1] * t + up * t * t) * L, p[2] + (d[2] * t + c2 * .16 * t * t + .030 * C(t * 6 + p1) * t) * L]; g.kuda(f, n, t => w * (1.12 - t * (k === 2 ? .85 : .66)) * (1 + (k ? 0 : .10) * S(t * 13 + p1)), rk, r(), t0, t1, 3, p1); return [f, d]; };
    for (let s = 0; s < 5; s++) { const a = s * 2.4 + r() * .6, sp = .42 + .44 * r(), rk = s / 8, [f, d] = eda([C(a) * .02, -.02, S(a) * .02], [C(a) * sp, .80 + .2 * r(), S(a) * sp], .66 + .26 * r(), .0155 * (1 - s * .06), 0, rk, 0, .72, 4);
      for (let i = 0; i < 3; i++) { const t = .26 + i * .27 + .08 * r(), q = f(t), e = a + (i & 1 ? 1 : -1) * (.55 + 1.0 * r()), [h, d2] = eda(q, [C(e) * .9 + d[0] * .4, .55 + .45 * r(), S(e) * .9 + d[2] * .4], (.42 - t * .16) * (.8 + .4 * r()), .0080 * (1.15 - t * .45), 1, rk + .02, t * .72, .92, 2);
        for (let j = 0; j < 2; j++) { const u = .42 + j * .40 + .10 * r(), b = e + (j ? -1 : 1) * (.5 + .8 * r()), [w, d3] = eda(h(u), [C(b) + d2[0] * .7, .35 + .7 * r(), S(b) + d2[2] * .7], (.20 + .10 * r()) * (1.1 - u * .3), .0043, 2, rk + .04, .8, 1, 1); if (tip.length < 30) tip.push([w, d3, rk + .04]); } } }
    for (const [w, d, rk] of tip) { for (let i = 0; i < 5; i++) { const e = r() * TAU, b = w(.12 + i * .20); g.leaf(b, [C(e) + d[0], .3 + r(), S(e) + d[2]], .105 + .04 * r(), .033, rk, 0, r(), .6 + .08 * i, [r() - .5, 1, r() - .5]); } const b = w(.6), e = r() * TAU; g.leaf([b[0] - C(e) * .12, b[1] - .05, b[2] - S(e) * .12], [C(e), .35, S(e)], .27, .085, rk, 4, r(), .8, [S(e) * .8, .6, r() - .5]); } return g.done(); }
  // 若木の近くの形：幹は四角の筒、枝は先細りで、一度枝分かれする
  sap0() { const g = new Geo(), r = g.r, f = t => [.07 * S(t * 4) + .04 * t, t * .95 - .02, .05 * S(t * 5.3 + 1) - .04 * t], tip = []; g.kuda(f, 6, t => .0135 * (1.18 - t * .95), 0, .3, 0, 1, 4);
    for (let s = 0; s < 11; s++) { const t = .30 + s * .062, q = f(t), a = s * 2.4, L = .34 * (1.15 - t * .75) * (.8 + .4 * r()), up = .35 + .5 * t, c1 = (r() - .5) * .3, d = u => [q[0] + C(a) * L * u - S(a) * c1 * L * u * u, q[1] + L * (up * u + .25 * u * u) + .012 * S(u * 8 + s), q[2] + S(a) * L * u + C(a) * c1 * L * u * u], rk = .1 + s / 13; g.kuda(d, 3, u => .0058 * (1.15 - t * .5) * (1.15 - u * .8), rk, r(), t, 1, 3, s); tip.push([d, a, t, rk]);
      for (let i = 0; i < 2; i++) { const b = d(.38 + i * .30), e = a + (i ? -1 : 1) * (.7 + .5 * r()), l = L * (.42 - i * .10); g.kuda(u => [b[0] + C(e) * l * u, b[1] + l * (.35 + .4 * r() * 0 + .3 * u) * u, b[2] + S(e) * l * u], 1, () => .0030, rk, r(), t + .1, 1, 3, i); } } tip.push([u => f(.9 + u * .1), 0, 1, .05]);
    for (const [d, a, t, rk] of tip) { for (let i = 0; i < 8; i++) { const e = a + (r() - .5) * 3.6, b = d(.3 + i * .095); g.leaf(b, [C(e), .1 + .8 * r(), S(e)], .072 + .025 * r(), .024, rk, 0, r(), t, [r() - .5, 1, r() - .5]); } for (let i = 0; i < 2; i++) { const e = a + i * 2 + r(), b = d(.45 + i * .4); g.leaf([b[0] - C(e) * .07, b[1] - .02, b[2] - S(e) * .07], [C(e), .3, S(e)], .18, .055, rk, 4, r(), t, [S(e) * .7, .7, r() - .5]); } } return g.done(); }
"""
rep('  shrub: [0, 1].map(F => () => { const g = new Geo()','  shrub: [0, 1].map(F => () => { if (!F) return KINJO.shrub0(); const g = new Geo()');rep('  sap: [0, 1].map(F => () => { const g = new Geo()','  sap: [0, 1].map(F => () => { if (!F) return KINJO.sap0(); const g = new Geo()')
i=s.index('// ---- 種類。形, 届く距離');s=s[:i]+'const KINJO = {\n'+NEAR.replace('return g.done(); }\n  // 若木','return g.done(); },\n  // 若木')+'};\n'+s[i:]
rep('int pt=int(k.z+.5);','int pt=int(k.z+.5); bool tb=pt==6; if(tb) pt=1; /* 6＝断面のある枝 */')
rep('if(pt==1||pt==3&&sp!=2||pt==5){ vec3 ax','if(!tb&&(pt==1||pt==3&&sp!=2||pt==5)){ vec3 ax')
# 近くの草の葉：目の前で幅 6〜8cm の帯に見えていた。葉を半分の細さにし、枚数を増やす（近くの形だけ。7.5〜8m より先は今のまま）
rep("long: [() => blades(15, 3, .021, .55, { r: .3, head: 5 })","long: [() => blades(23, 3, .0092, .55, { r: .3, head: 5 })");rep("turf: [() => blades(12, 2, .021, .34)","turf: [() => blades(18, 2, .0115, .34)")
open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f);print('低い木の枝を筒にした')
