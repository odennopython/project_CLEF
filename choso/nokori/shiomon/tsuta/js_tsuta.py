"""蔦と垂れる蔓の形を作り直す。 python3 js_tsuta.py <game/js>   flora.js の Geo に葉の形 ha を足し、vine と climb の二つの形だけを入れ替える。二度回しても同じ"""
import sys,os,re
f=sys.argv[1]+'/flora.js';s=open(f,encoding='utf-8').read()
if '  kabu: [0, 1]' in s: print('もう入っている');sys.exit(0)
HA=r"""  // 裂けた葉一枚：中の脈で折れ、縁が巻く。脈は明るく縁は枯れ色（部位の色の揺れ k.w で分ける。立ち枯れの間引きの境 .72 はまたがない）。lo=1 は遠い方の粗い形
  ha(b, d, l, w, rk, hue, t, up, cu = .2, ro = .3, lo = 0) {
    const L = Math.hypot(...d) || 1, e = d.map(v => v / L); let s = [e[1] * up[2] - e[2] * up[1], e[2] * up[0] - e[0] * up[2], e[0] * up[1] - e[1] * up[0]]; const q = Math.hypot(...s); s = q < .05 ? [1, 0, 0] : s.map(v => v / q); let n = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]]; if (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0) n = n.map(v => -v);
    const M = lo ? [0, .45, 1] : [0, .22, .46, .72, 1], E = lo ? [[.14, .46], [.36, 1], [.70, .40]] : [[.02, .20], [.10, .70], [.36, 1.10], [.38, .46], [.62, .70], [.70, .26]], hi = hue > .72 ? [.75, 1] : [Math.max(.02, hue - .24), Math.min(.70, hue + .16)], o = this.p.length / 3, j = () => .86 + .28 * this.r(), tw = (this.r() - .5) * .5, at = u => b.map((v, i) => v + e[i] * l * (u - cu * .35 * u * u) + n[i] * l * cu * u * u + s[i] * l * tw * u * u * .3);
    const put = (u, W, h) => { const a = Math.abs(W), g = Math.sign(W); this.p.push(...at(u)); this.s.push(...s.map((v, i) => w * (v * W * (1 - ro * .25 * a) + n[i] * ro * a * a))); this.n.push(...n.map((v, i) => v + s[i] * g * (.35 - ro * 1.1))); this.k.push(t, rk, 0, h); };
    for (const u of M) put(u, 0, hi[1]); const m = M.length, c = E.length; for (const g of [-1, 1]) for (const [u, W] of E) put(Math.min(1, u * (.94 + .12 * this.r())), g * W * j(), hi[0]);
    for (const g of [0, 1]) { const q = o + m + g * c; let i = 0, a = 0; while (i < c - 1 || a < m - 1) { const nx = i < c - 1 && (a >= m - 1 || E[i + 1][0] < M[a + 1] + .10); const T = nx ? [o + a, q + i, q + i + 1] : [o + a, q + i, o + a + 1]; g ? this.i.push(T[0], T[2], T[1]) : this.i.push(...T); nx ? i++ : a++; } }
  }
"""
VINE=r"""  vine: [() => { const g = new Geo(), r = g.r; for (let s = 0; s < 5; s++) { const x = (s / 4 - .5) * .9 + (r() - .5) * .16, L = (.30 + .70 * r()) * (s & 1 ? .62 : 1), sw = (r() - .5) * .22, p1 = r() * 6, f = t => [x + sw * S(t * 2.2) + .016 * S(t * 11 + p1) * t, .03 - L * t * (.12 + .88 * Math.min(1, t * 2.4 + .10)), .09 * S(Math.min(1, t * 3.2) * 1.57) + .022 * S(t * 7 + s)], rk = s / 6;
      g.strip(f, 11, t => .0068 * (1.15 - t * .95), [1, 0, 0], [0, 1, 0], rk, 1, r(), 0, 1, 1); /* 先へ細る茎 */
      for (let i = 0; i < 4; i++) { const t = .24 + i * .18 + .07 * r(), q = f(t), e = i * 2.4 + s * 1.3 + r(), l = (.07 + .11 * r()) * (1.2 - t * .6), h = u => [q[0] + C(e) * l * u, q[1] - l * (.25 * u + .75 * u * u), q[2] + Math.abs(S(e)) * l * u * .7]; g.strip(h, 4, u => .0034 * (1.1 - u * .8), [1, 0, 0], [C(e), -.6, S(e)], rk + .02, 1, r(), t, t + .1, 1); for (let k = 0; k < 2; k++) { const b = h(.55 + k * .42), a = e + (k ? .9 : -.9) + (r() - .5); g.ha(b, [C(a) * .8, -.75 - .3 * r(), Math.abs(S(a)) * .5 + .12], .062 + .050 * r(), .026 + .014 * r(), rk, r(), t, [C(a) * .2, .35, 1], .15 + .45 * r(), .2 + .6 * r()); } }
      { const b = f(.96); g.ha(b, [r() - .5, -1, .15], .060, .024, rk, r(), .9, [0, .2, 1], .4, .7); } } return g.done(); }],
"""
CLIMB=r"""  // 壁に貼る約50cm の一枚：這う茎が枝分かれして細り、小枝の先に葉が束で付く。茎の後ろの壁には、濃い影と跡（k.x=0 の暗さ）が残る。葉は 3〜7cm
  climb: [0, 1].map(F => () => { const g = new Geo(), r = g.r, W3 = [0, .12, 1];
    const ato = (f, a, b, w, rk) => g.strip(t => { const q = f(a + (b - a) * t); return [q[0] + .005, q[1] - .008, .0025]; }, F ? 3 : 7, t => w * (.75 + .5 * S(t * 9 + rk * 20) ** 2) * (1.1 - .5 * t), [1, 0, 0], W3, rk, 0, .80, 0, 0, 1);
    for (let s = 0; s < 3; s++) { const x0 = [-.27, .04, .31][s], A = .045 + .05 * r(), ph = s * 2.1 + r(), top = .5 - .22 * r() * (s === 1 ? 0 : 1), f = t => [x0 + A * S(t * TAU * .8 + ph) - A * S(ph) + .012 * S(t * 23 + ph), t * (top + .5) - .5, .009 + .004 * S(t * 17)], rk = s / 4;
      g.strip(f, F ? 6 : 12, t => (F ? .0066 : .0060) * (1.15 - t * .85) * (s === 1 ? 1.1 : .8), [1, 0, 0], [0, 1, 0], rk, 1, r(), .3, .75, 1); ato(f, 0, 1, .012, rk);
      const nb = F ? 3 : 4; for (let i = 0; i < nb; i++) { const t0 = .10 + (i + .6 * r()) * (.84 / nb), q = f(t0), sd = (i + s) & 1 ? 1 : -1, l = (.10 + .13 * r()) * (1.15 - t0 * .45), up = .35 + .75 * r(), h = u => [q[0] + sd * l * (u - .15 * u * u) + .006 * S(u * 9 + i), q[1] + l * up * u * (.5 + .5 * u), .010 + .010 * u];
        if (!F) { g.strip(h, 5, u => .0034 * (1.15 - u * .85), [0, 1, 0], [sd, up, 0], rk + .03, 1, r(), .4, .8, 1); ato(h, .05, .95, .007, rk + .03); }
        const nl = F ? 2 : 2 + (r() * 2 | 0); for (let k = 0; k < nl; k++) { const u = F ? .5 + k * .5 : .35 + .65 * k / (nl - 1), b = h(u), a = (sd > 0 ? 0 : Math.PI) + (r() - .5) * 2.2 - .5 * sd, L = (F ? .105 : .070) + .055 * r(); g.ha([b[0], b[1], b[2] + .006 + .010 * k * r()], [C(a) * .9, -.55 + .7 * S(a), .10 + .12 * r()], L, L * (.40 + .12 * r()), rk + .03, r(), .35 + .65 * r(), W3, .08 + .30 * r(), .10 + .55 * r(), F); } }
      if (!F && s !== 1) for (let i = 0; i < 2; i++) { const q = f(.25 + i * .4), o = [q[0] + .10 * (r() - .5), q[1], .040]; for (let k = 0; k < 2; k++) g.leaf([o[0] - .024 * C(k * 1.57), o[1] - .024 * S(k * 1.57), o[2]], [C(k * 1.57), S(k * 1.57), .02], .048, .013, rk, 2, r(), 1, [0, .1, 1]); } } return g.done(); }),
"""
def cut(a,b,new,keep_b=True):
    global s
    assert s.count(a)==1,(a,s.count(a));i=s.index(a);j=s.index(b,i+1);s=s[:i]+new+s[j:]
# 枯れた蔦は数を減らす（形が付いた分、少なくて足りる）。梁や屋根の縁から垂れる蔓も半分に
for a,b in(("if (old && hi < a * (.7 + 2.2 * v) && e.k < .75) go(.7, 0, 1);","if (old && u < .62 && hi < a * (.7 + 2.2 * v) && e.k < .75) go(.7, 0, 1);"),("if (z1 < .62) put('vine', x, y, z,","if (z1 < .62 && u > .5) continue; if (z1 < .62) put('vine', x, y, z,")):
    if b not in s: assert s.count(a)==1,a;s=s.replace(a,b)
if '  ha(b, d, l, w' in s: cut('  // 裂けた葉一枚','  done() {',HA)
else: s=s.replace('  done() { const g = new THREE.InstancedBufferGeometry()',HA+'  done() { const g = new THREE.InstancedBufferGeometry()',1);assert '  ha(b, d, l, w' in s
cut('  vine: [() =>','  // 砂の縁から出る根',VINE)
cut('  // 壁に貼る約50cm の一枚','  sprout: [() =>',CLIMB)
open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f);print('蔦と蔓を入れ替えた')
