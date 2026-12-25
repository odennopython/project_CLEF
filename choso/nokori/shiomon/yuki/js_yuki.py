"""雪の地方の、大きな物（鐘の台・家・塔）の根もとの雪。頂点ごとの勝手な高さと裏の無い縁で、破れた紙に見えていたのを、内へ巻き込む丸い吹きだまりにする。
python js_yuki.py <game/js>   geo-worker.js の band だけ。二度回しても同じ"""
import sys,os
f=sys.argv[1]+'/geo-worker.js';s=open(f,encoding='utf-8').read()
D=r"""  // 雪の吹きだまり：物の縁の内側から立ち上がり、丸い背を越えて、地面の下 4cm へ薄れて消える。厚みと幅は 1m あまりのゆるい揺らぎ（隣の点と勝手に違わないので、尖った板にならない）
  const vn2 = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hs(i, j, k) * (1 - u) + hs(i + 1, j, k) * u) * (1 - v) + (hs(i, j + 1, k) * (1 - u) + hs(i + 1, j + 1, k) * u) * v; };
  const DR = [[-1, -.55, -.75], [-.45, .66, -.42], [.10, 1, .02], [.34, .88, .30], [.60, .52, .46], [.86, .16, .34], [1.08, 0, .10]]; /* [内（-1＝いちばん内）から外（1＝幅）、高さの割合、外への傾き] */
  const drift = (ring, closed, size, m, mt, cx, cz) => { const n = ring.length, rw = DR.length, inn = Math.min(.30, .06 + size * .12), o = P.length / 3, bad = []; let N0 = ring.map((p, i) => { const e = ring[(i + n - 1) % n], x = p[2] + e[2], z = p[3] + e[3], q = Math.hypot(x, z) || 1; return [x / q, z / q]; });
    for (let t = 0; t < 2; t++) N0 = N0.map((p, i) => { const a = N0[(i + n - 1) % n], b = N0[(i + 1) % n], x = a[0] + 2 * p[0] + b[0], z = a[1] + 2 * p[1] + b[1], q = Math.hypot(x, z) || 1; return [x / q, z / q]; });
    ring.forEach(([x, z], i) => { const [nx, nz] = N0[i], X = x + m[12] % 7, r1 = vn2(X * .9, z * .9, 1), r2 = vn2(X * .7, z * .7, 2), sl = cl((at(x + nx * .5, z + nz * .5) - at(x - nx * .2, z - nz * .2)) / .7, -1, 1), up = Math.min(.24, .07 + size * .05) * (.45 + 1.1 * r1) * (1 + .55 * sl), wd = Math.min(1.05, .34 + size * .16) * (.7 + .65 * r2) * (1 + .3 * sl); let lo = 1e9, hi = -1e9;
      for (const [d, h, t] of DR) { const s = d < 0 ? d * inn : d * wd, px = x + nx * s, pz = z + nz * s, g = at(px, pz); if (d > -.5) { lo = Math.min(lo, g); hi = Math.max(hi, g); } gn(px, pz); V(px, g + (h ? h * up : -.04), pz, gX + nx * t, gY, gZ + nz * t, d < -.5 ? .5 : d < 0 ? .82 : 1, cx, cz, mt.s); } bad.push(hi - lo > .30 + wd * 1.2); });
    for (let i = 0; i < n - !closed; i++) { const j = (i + 1) % n; if (bad[i] || bad[j]) continue; for (let q = 0; q < rw - 1; q++) { const a = o + i * rw + q, b = o + j * rw + q; I.push(a, b, a + 1, b, b + 1, a + 1); } } };
"""
if 'const drift = ' in s: print('もう入っている')
else:
    a="  const band = (ring, closed, size, m, mt, l, st, cx, cz, hug) => {";assert s.count(a)==1;s=s.replace(a,D+a)
    b="band(ring, 1, size, m, mt, l, st, cx, cz, 0); } }";assert s.count(b)==1
    s=s.replace(b,"if (mt.k > 1.5) drift(ring, 1, size, m, mt, cx, cz); else band(ring, 1, size, m, mt, l, st, cx, cz, 0); } }")
    open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f);print('書いた',f)
# 寄せた雪は、上を向いた面へ積もる白を足さない（周りの地面の色のまま。足すと、紙を敷いたように白く浮く）
f=sys.argv[1]+'/engine.js';s=open(f,encoding='utf-8').read();a="['_soil' + r, { tex, scale, tint, bump: 1 }]"
if a in s: s=s.replace(a,"['_soil' + r, { tex, scale, tint, bump: 1, ...(r === 5 ? { soil: 0 } : {}) }]");open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f);print('書いた',f)
# 寄せた雪の色：5・6・5 の粗い刻みでは、暗い雪が段になり、緑に転ぶ（赤と青だけが一段落ちる）。雪だけ、幅を九分の一にして刻みを細かくする。明るさは、風紋と足跡のある地面の見えに合わせて八分に
def kae(p,L):
    s=open(p,encoding='utf-8').read()
    if L[0][1] in s: return
    for a,b in L: assert s.count(a)==1,(p,a,s.count(a));s=s.replace(a,b)
    open(p+'.t','w',encoding='utf-8').write(s);os.replace(p+'.t',p);print('書いた',p)
kae(sys.argv[1]+'/engine.js',[("/^_soil/.test(n) ? -2","n === '_soil5' ? -3 : /^_soil/.test(n) ? -2"),("m1.rgb=g*g*9.;","m1.rgb=g*g*(m2.w<-2.5?1.:9.);")])
kae(sys.argv[1]+'/props.js',[("const c = gcol(W, x, z, W.raw(x, z)), m = SM[W.region(x, z)]; return","const c = gcol(W, x, z, W.raw(x, z)), r = W.region(x, z), m = SM[r]; if (r === 5) for (let i = 0; i < 3; i++) c[i] *= 7.2; return")])
# 物に載った雪：むらの無い一色で、地面の雪（.32,.35,.40）より六割明るく、紙を敷いたように見えていた。地面と同じ明るさへ寄せ、風のむらを付ける
p=sys.argv[1]+'/engine.js';s=open(p,encoding='utf-8').read();a='vec3(.52,.56,.61),gSn);';b='vec3(.52,.56,.61)*mix(.58,.90,st),gSn);'
if b not in s: assert s.count(a)==3,s.count(a);s=s.replace(a,b);open(p+'.t','w',encoding='utf-8').write(s);os.replace(p+'.t',p);print('書いた',p)

# 台の板の角：下り坂の側と角で、板の縁が雪から出ていた。物の底（m[13]）が地面より高い所では、その分だけ雪を厚く広く。角（隣と向きの違う所）も厚く   kado9
p=sys.argv[1]+'/geo-worker.js';s=open(p,encoding='utf-8').read()
if ', kd = Math.max' not in s:
    for a,b in (("let lo = 1e9, hi = -1e9;\n      for (const [d, h, t] of DR)","const e0 = ring[(i + n - 1) % n], kd = Math.max(0, .9 - (e0[2] * ring[i][2] + e0[3] * ring[i][3])), nd = m[13] - Math.min(at(x, z), at(x + nx * .25, z + nz * .25)) + .10, up = Math.min(.46, Math.max(up0 * (1 + .5 * Math.min(1, kd)), nd)), wd = Math.max(wd0 * (1 + .35 * Math.min(1, kd)), Math.min(1.3, nd * 2.4)); let lo = 1e9, hi = -1e9;\n      for (const [d, h, t] of DR)"),("(at(x - nx * .2, z - nz * .2)) / .7, -1, 1), up = ","(at(x - nx * .2, z - nz * .2)) / .7, -1, 1), up0 = ")):
        if s.count(a)!=1: a2=a.replace('(at(x - nx * .2, z - nz * .2))','at(x - nx * .2, z - nz * .2))');b2=b.replace('(at(x - nx * .2, z - nz * .2))','at(x - nx * .2, z - nz * .2))');assert s.count(a2)==1,(a2,s.count(a2));a,b=a2,b2
        s=s.replace(a,b)
    a="(1 + .55 * sl), wd = Math.min(1.05";assert s.count(a)==1;s=s.replace(a,"(1 + .55 * sl), wd0 = Math.min(1.05");open(p+'.t','w',encoding='utf-8').write(s);os.replace(p+'.t',p);print('書いた',p)
