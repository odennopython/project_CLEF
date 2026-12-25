"""枯れた蔦を、壁の根もとから立ち上がる一本の株にする（50cm の切れ端を並べない）。 js_tsuta.py の後に回す。 python tsuta2.py <game/js>"""
import sys,os
f=sys.argv[1]+'/flora.js';s=open(f,encoding='utf-8').read()
KABU=r"""  // 枯れた蔦の一株（高さ1に対する形）：根もとの一か所から二、三本の太い蔓が出て、曲がりながら壁を登り、枝分かれして細る。葉は落ち、枝の先と陰に、巻いた葉が少し残る。根もとの跡は濃い
  kabu: [0, 1].map(F => () => { const g = new Geo(), r = g.r, W3 = [0, .12, 1], LV = [];
    const ato = (f, n, w, rk, a = 0, b = 1) => g.strip(t => { const q = f(a + (b - a) * t); return [q[0] + .004, q[1] - .005, .002]; }, n, t => w * (.8 + .4 * S(t * 11 + rk * 20) ** 2) * (1.15 - t * .75), [1, 0, 0], W3, rk, 0, .80, 0, 0, 1);
    const eda = (p, a0, L, w, d, rk) => { const b1 = (r() - .5) * 1.1, p1 = r() * 6, m = .028 * L * 3; /* 上へ向かって起き直りながら伸びる */
      const pt = [p]; let x = p[0], y = p[1]; const N = d ? 13 : 7; for (let i = 1; i <= N; i++) { const t = i / N, a = a0 * (1 - .80 * t) + b1 * t * t * .4 + .62 * S(t * 9.5 + p1) * (.5 + .4 * t) + .30 * S(t * 23 + p1 * 3); x += S(a) * L / N; y += C(a) * L / N; pt.push([x, y, .007 + .012 * (d === 2 ? .4 : 1) * t + .003 * S(t * 19 + p1)]); }
      const f = t => { const q = Math.max(0, Math.min(.9999, t)) * N, i = q | 0, u = q - i; return pt[i].map((v, j) => v + (pt[i + 1][j] - v) * u); };
      g.strip(f, F ? (d === 2 ? 7 : 3) : d === 2 ? 13 : d ? 8 : 4, t => w * (1.15 - t * .80) * (1 + .16 * S(t * 31 + p1)), [1, 0, 0], [0, 1, 0], rk, 1, .2 + .6 * r(), d === 2 ? .16 : .34, d === 2 ? .62 : .72, 1); if (!F || d === 2) ato(f, F ? 4 : 8, w * 2.2 + .0035, rk);
      if (d) { const n = d === 2 ? (F ? 4 : 5) : (F ? 0 : 2); for (let i = 0; i < n; i++) { const t = (d === 2 ? .14 : .22) + (i + .7 * r()) * ((d === 2 ? .80 : .70) / n), sd = (i & 1) ^ (rk > .3 ? 1 : 0) ? 1 : -1; eda(f(t), sd * (.60 + .70 * r()), L * (d === 2 ? .34 + .24 * r() : .30 + .2 * r()) * (1.15 - t * .60), w * (.58 - .14 * t), d - 1, rk); } }
      if (d < 2) for (let i = 0; i < (F ? 1 : d ? 1 : 2); i++) if (r() < (d ? .55 : .62)) LV.push([f(d ? .55 + .4 * r() : .45 + .5 * (i + r()) / 2), rk]); };
    for (const [x, a, L, w, rk] of (F ? [[-.02, -.42, .98, .0062, .05], [.02, .30, 1.05, .0055, .3], [.05, .95, .80, .0046, .55]] : [[-.03, -.50, 1.02, .0062, .05], [.02, .34, 1.08, .0056, .3], [.05, 1.05, .86, .0044, .55], [0, -.05, .84, .0040, .2], [-.05, -1.15, .70, .0036, .7]])) eda([x, -.02, .006], a, L, w, 2, rk);
    for (const [q, rk] of LV) { const n = F ? 1 : 1 + (r() * 2.2 | 0); for (let k = 0; k < n; k++) { const a = r() * TAU, L = (F ? .058 : .030) + .026 * r(), hang = .55 + .6 * r(); g.ha([q[0], q[1], q[2] + .004 + .006 * k], [C(a) * .8, -hang, .10 + .5 * r()], L, L * (.36 + .16 * r()), rk, .74 + .26 * r(), .12 + .40 * r() ** 1.5, W3, .25 + .55 * r(), .25 + .65 * r(), F); } }
    return g.done(); }),
"""
if "  kabu: [0, 1]" not in s:
    a='  sprout: [() =>';assert s.count(a)==1;s=s.replace(a,KABU+a)
    a='climb: [110, 8, .99, .05, 2, .12], root:';assert s.count(a)==1;s=s.replace(a,'climb: [110, 8, .99, .05, 2, .12], kabu: [90, 9, .99, .03, 2, .12], root:')
    a='gi !== GI.climb && gi !== GI.vine';assert s.count(a)==1;s=s.replace(a,'gi !== GI.climb && gi !== GI.kabu && gi !== GI.vine')
    a="if (old && u < .62 && hi < a * (.7 + 2.2 * v) && e.k < .75) go(.7, 0, 1);";assert s.count(a)==1
    s=s.replace(a,"if (old && e.k < .75) { const kx = Math.round(q / .42), id = pl.toFixed(2) + '|' + kx, o = c.kb.get(id); if (!o) c.kb.set(id, [x, z, foot, hi, hi, a, nx, ny, nz, rg, kx, pl]); else { if (hi < o[3]) { o[0] = x; o[1] = z; o[2] = foot; o[3] = hi; } if (hi > o[4]) o[4] = hi; if (a > o[5]) o[5] = a; } }")
    a="  _wall(c, x, y, z, nx, ny, nz, e, foot, u, v, rg) {";assert s.count(a)==1
    s=s.replace(a,"""  // 枯れた蔦の株を置く：一枚の壁の点を 42cm の列に分け、根もとが地面に近い列だけに、壁の高さを越えない株を。隣の列には続けて置かない。壁の端では細い株
  _kabu(c) { const K = c.kb; let last = -9, lp = ''; for (const [id, o] of [...K].sort((a, b) => a[1][11] - b[1][11] || a[1][10] - b[1][10])) { const [x, z, foot, lo, top, a, nx, ny, nz, rg, kx, pl] = o; if (lp !== pl) { lp = pl; last = -9; } if (lo > .55 || top < .55 || kx - last < 2) continue; const h1 = wh(kx * 31 + 7, Math.round(pl * 100)) % 1, h2 = (h1 * 57.3) % 1; if (h1 > .24 + .72 * a) continue; const s0 = pl.toFixed(2) + '|', L = K.has(s0 + (kx - 1)), R = K.has(s0 + (kx + 1)), H = Math.min(top + .10, (.75 + 1.5 * h2) * (.55 + .7 * a)); if (H < .5) continue; last = kx; (c.L[GI.kabu] ??= []).push([x + nx * .012, foot - .03, z + nz * .012, Math.atan2(nx, nz), H, H * (L && R ? .85 + .3 * h1 : .42), .5, wh(kx * 997, Math.round(pl * 991)), SP.vine + rg + 128, 0, clamp(ny * .5 + .5, 0, 1) * 255, 128]); } K.clear(); }
"""+a)
    a="        if (pc) for (let j = 0; j < pc.length; j += 7) {";assert s.count(a)==1
    s=s.replace(a,"        if (c.kb.size) this._kabu(c);\n"+a)
    a="c.L = []; c.t = performance.now();";assert s.count(a)==1;s=s.replace(a,'c.L = []; c.kb = new Map(); c.t = performance.now();')
    a='else yield* this._parts(c); yield* this._pack(c); }';assert s.count(a)==1;s=s.replace(a,'else yield* this._parts(c); if (c.kb.size) this._kabu(c); c.kb = null; yield* this._pack(c); }')
    open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f)
print('株にした')
