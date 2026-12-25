import os, sys
C = sys.argv[1]; T = {}
def sub(f, a, b, n=1):
    p = os.path.join(C, f); t = T.get(p) or open(p, encoding='utf-8').read(); c = t.count(a)
    if c != n: sys.exit(f'止まりました：{f} に {c} 箇所（{n} のはず）: {a[:110]}')
    T[p] = t.replace(a, b)
G = 'game/js/game.js'
# ---- 目を地面に入れない
sub(G, "function camera(dt) {", """// 目と地面。目は、いつも地面から TU.m 以上あける（前は崖や段を背にすると、目を土の中へ入れ、手前を写さずに済ませていた。土が透け、上の草と屋根だけが宙に浮いて見えた）
//  低い出っ張り（TU.o まで）は、寄らずに目を持ち上げて越える（持ち上げる量は途切れないので、跳ねない）。それより高い物の前では寄る
//  suki：目の線の上で、地面に触れずに引ける長さ。左右 26cm と、奥 26cm も空いている所まで。suku：今の向きの左右と、歩いて行く先も調べ、「いずれ寄る所」へは先に少しずつ寄る。角を回った途端に跳ねない
const TU = globalThis.TUX ?? { m: .36, r: .26, k: 4.5, v: 1.5, l: 1.3, L: 2.1, o: .7, a: 100, pl: .45 };
const yuka = (x, z, a, b, r = TU.r) => Math.max(W.raw(x, z), W.raw(x + a * r, z + b * r), W.raw(x - a * r, z - b * r));
// 肩の点（見る点）が崖に入らない横ずれ
function kataA(o, yaw) { const A = o.A, k = Math.cos(yaw), s = Math.sin(yaw), g = Math.sign(A) * .4, ng = a => Math.max(yuka(o.x + k * a, o.z - s * a, k, -s), W.raw(o.x + k * (a + g), o.z - s * (a + g))) + TU.m > o.y; for (let i = 1; i <= 4; i++) if (ng(A * i / 4)) { let a = (i - 1) / 4, b = i / 4; for (let j = 0; j < 4; j++) { const m = (a + b) / 2; if (ng(A * m)) b = m; else a = m; } return A * a; } return A; }
function suki(o, yaw, pc, lf, ox, oz, max) {
  const s = Math.sin(yaw), k = Math.cos(yaw), cp = Math.cos(pc), sp = Math.sin(pc), ax = o.x + k * o.a + ox, az = o.z - s * o.a + oz, ng = d => o.y + sp * d + lf * Math.min(1, d / TU.l) < yuka(ax - s * cp * d, az - k * cp * d, k, -s, Math.min(TU.r, .04 + .16 * d)) /* 見る点の近くでは、横の空きを求めない（壁ぎわを歩くだけで寄ってしまう） */ + TU.m - TU.o; let a = 0; const e = max + TU.r;
  for (let d = .3; ; d += .3) { d = Math.min(d, e); if (ng(d)) { let b = d; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (ng(m)) b = m; else a = m; } return Math.max(0, a - TU.r); } a = d; if (d >= e) return max; }
}
function suku(o, yaw, pc, lf, max) {
  const kk = TU.k * (cam.kk ?? 1); let r = suki(o, yaw, pc, lf, 0, 0, max); for (const q of [.05, .11, .18, .27, .37, .48, .60, .73, .87]) for (const g of [q, -q]) if (kk * q < r) r = Math.min(r, suki({ x: o.x, y: o.y, z: o.z, a: kataA(o, yaw + g) }, yaw + g, pc, lf, 0, 0, max) + kk * q);
  for (const q of [.12, .26]) if (kk * q < r) r = Math.min(r, suki(o, yaw, pc - q, lf, 0, 0, max) + kk * q); const v = P.sp ?? 0; if (v > .3) for (const t of [.2, .4]) { const l = v * t; const x = Math.sin(P.face) * l, z = Math.cos(P.face) * l; if (TU.v * l < r && W.raw(o.x + x, o.z + z) < o.y - .4) r = Math.min(r, suki(o, yaw, pc, lf, x, z, max) + TU.v * l); } return r;
}
function camera(dt) {""")
sub(G, "if (!P.gl && !P.cl && !mount?.riding && Math.abs(y - P.pos.y) < 4 && h > lim) { cam.cf = 1; cam.ct = T; } else if (T - (cam.ct ?? -9) > .8) cam.cf = 0; }", "if (P.pos.y < y - 1.2 /* 地面の下の部屋に居る時だけ、前のやり方（引いたまま手前を写さない） */ && !P.gl && !P.cl && !mount?.riding && h > lim) { cam.cf = 1; cam.ct = T; } else if (T - (cam.ct ?? -9) > .8) cam.cf = 0; }")
a = "    const d = (!cam.cf && dp(cam.ed ?? t) > UP.in"
p = os.path.join(C, G); t = T[p]; i = t.index(a); assert t.count(a) == 1; T[p] = t[:i] + """    if (P.pos.y > W.raw(P.pos.x, P.pos.z) - 1.2) { // 地面の上に居る間：目は土に入らない
      const pc0 = cam.pitch + (cam.up ?? 0), o = { x: cam.f.x, y: at.y, z: cam.f.z, a: (at.x - cam.f.x) * Math.cos(cam.yaw) - (at.z - cam.f.z) * Math.sin(cam.yaw) }, k = Math.cos(cam.yaw), s = Math.sin(cam.yaw); { const ng = u => W.raw(cam.f.x + (P.pos.x - cam.f.x) * u, cam.f.z + (P.pos.z - cam.f.z) * u) + TU.m > o.y; if (ng(0)) { let a = 0, b = 1; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (ng(m)) a = m; else b = m; } o.x += (P.pos.x - cam.f.x) * b; o.z += (P.pos.z - cam.f.z) * b; } } /* 遅れて追う見る点が崖の中なら、主人公の真上へ寄せる */ o.A = o.a; o.A *= 1 - .55 * clamp((cam.pk ?? 0) / .6, 0, 1); /* 見下ろす時は、主人公を真ん中へ */ o.a = kataA(o, cam.yaw); at.x = o.x + k * o.a; at.z = o.z - s * o.a;
      // 背中がすぐ崖の時：引けない分、頭の上から見下ろす。後ろの空き hs に、長さ TU.L の竿が収まる角まで上げ、見る点を少し前へ出す
      { const w = Math.abs(wrap(cam.yaw - (cam.y8 ?? cam.yaw))) / dt; cam.y8 = cam.yaw; const g = 1 + 3 * clamp(1 - w / .5, 0, 1); cam.kk = (cam.kk ?? 1) + (g - (cam.kk ?? 1)) * damp(g < (cam.kk ?? 1) ? 9 : 2, dt); } /* 向きを回していない間は、左右の崖を気にせず引く */
      const hs = P.gl || P.cl ? 9 : suku(o, cam.yaw, .12, 0, 2.4), th = cam.th = Math.max(Math.min(lock ? TU.pl : .86 /* 注視中に見下ろし過ぎると、相手が画の上へ外れる */, Math.acos(clamp(hs / TU.L, 0, 1))), (cam.th ?? 0) - .4 * dt) /* 下げる時はゆっくり。上げ下げを繰り返さない */; glide(cam, 'pk', Math.max(0, th - pc0), .34, 2.4, dt); glide(cam, 'mz', .22 * clamp(1 - hs / 1.2, 0, 1), .34, 1.5, dt); const pc = pc0 + cam.pk; if (cam.pk > .001 || cam.mz > .001) { dir.set(s * Math.cos(pc), -Math.sin(pc), k * Math.cos(pc)); const m = Math.min(cam.mz, suki({ x: o.x, y: at.y, z: o.z, a: -o.a }, cam.yaw + Math.PI, 0, 0, 0, 0, .6)); o.x += s * m; o.z += k * m; at.x += s * m; at.z += k * m; }
      let up = 0; for (let d = .6; d <= cam.d; d += .4) up = Math.max(up, yuka(at.x - s * Math.cos(pc) * d, at.z - k * Math.cos(pc) * d, k, -s) + TU.m + .06 - at.y - Math.sin(pc) * d); if (up > (lock ? .9 : 1.3) || cam.pk > .1) up = 0; /* 持ち上げて越えられる高さだけ */ glide(cam, 'lf', clamp(up, 0, lock ? .6 : UP.lc), UP.ls, UP.lv, dt); cam.un = 0;
      const mx = Math.max(cam.d, cam.ed ?? 0), tl = suku(o, cam.yaw, pc, cam.lf, mx), kata = suki(o, cam.yaw, pc, cam.lf, 0, 0, mx), lim = Math.min(tl, cam.d); if (cam.ed === undefined) cam.ed = lim; if (tl < cam.ed - .01) glide(cam, 'ed', lim, .11, 11, dt); /* 土に寄る時だけ速い。塀や家で寄る時は、前と同じ速さ */ else if (cam.d < cam.ed) glide(cam, 'ed', cam.d, UP.es, UP.ev, dt); else if (T - (cam.et ?? -9) > .3 || cam.ed < 1) glide(cam, 'ed', lim, UP.es, 2.6, dt); else cam.edV = 0; if (tl < cam.ed + .02) cam.et = T; if (cam.ed > kata) { cam.ed = kata; cam.edV = Math.min(0, cam.edV ?? 0); } if (cam.ed < Math.min(lim, .2)) { cam.ed = Math.min(lim, .2); cam.edV = 0; } t = cam.ed;
      c.position.copy(at).addScaledVector(dir, -t); c.position.y += cam.lf * Math.min(1, t / TU.l); { const E = c.position, y0 = yuka(E.x, E.z, k, -s, Math.min(TU.r, .04 + .16 * t)); let y = y0; for (const q of [.35, .7]) for (const [a, b] of [[s, k], [-s, -k], [k, -s], [-k, s]]) { const h = W.raw(E.x + a * q, E.z + b * q); if (h < y + .5 + q) y = Math.max(y, h - q * .7); } /* 段の手前から先に上げておく。高い壁は数えない */ const h = Math.min(.8, y + TU.m - E.y); cam.hl = Math.min(.8, Math.max(0, h, (cam.hl ?? 0) - .5 * dt)); E.y += Math.max(cam.hl, Math.min(1.2, y0 + TU.m - E.y)); }
      { // 行き先が跳ねても、目は跳ねない：主人公と向きに付いて回る座標で見て、動き出しの速さに上限を付ける。途中の所が土に触れる時だけ、触れない所まで行き先へ進める
        const E = c.position, X = E.x - cam.f.x, Y8 = E.y - cam.f.y, Z = E.z - cam.f.z, r = [X * k - Z * s, Y8, X * s + Z * k], q = cam.pe && cam.qr; if (q) { const a = r.map((v, i) => v - q[i]), l = Math.hypot(...a), m = Math.min(l, (cam.qs ?? 0) + TU.a * dt * dt), to = n => { const g = l > 1e-6 ? n / l : 1, u = q.map((v, i) => v + a[i] * g); E.set(cam.f.x + u[0] * k + u[2] * s, cam.f.y + u[1], cam.f.z - u[0] * s + u[2] * k); }, ng = () => { const y = yuka(E.x, E.z, k, -s, .16) + .32 - E.y; if (y > 0 && y < .6) E.y += y; return y >= .6; }; let n = m; to(m); if (m < l && ng()) { /* 向きを回した先が土なら、前のコマの場所（必ず空いている）から、行き先へ進める所まで */ const E1 = [cam.f.x + r[0] * k + r[2] * s, cam.f.y + r[1], cam.f.z - r[0] * s + r[2] * k], w = cam.qw, e = E1.map((v, i) => v - w[i]), L = Math.hypot(...e), h = Math.min(1, m / Math.max(L, 1e-4)); let ok = 0; if (L < .9) for (const g of [1, .5, .2, 0]) { E.set(w[0] + e[0] * h * g, w[1] + e[1] * h * g, w[2] + e[2] * h * g); if (!ng()) { ok = 1; n = L * h * g; break; } } if (!ok) { let a0 = m, b = l; for (let i = 0; i < 6; i++) { const h = (a0 + b) / 2; to(h); if (ng()) a0 = h; else b = h; } n = b; to(b); ng(); } } { const x = E.x - cam.f.x, z = E.z - cam.f.z; cam.qr = [x * k - z * s, E.y - cam.f.y, x * s + z * k]; } cam.qs = Math.min(n, .2); } else { cam.qr = r; cam.qs = 0; } cam.qw = [E.x, E.y, E.z];
      } const n0 = cam.n0 ??= c.near; if (Math.abs(c.near - n0) > .001) { c.near = n0; c.updateProjectionMatrix(); }
    } else {
""" + t[i:]
sub(G, "nr = cam.un ? Math.max(n0, d - 1.1) : n0; if (Math.abs(c.near - nr) > .01) { c.near = nr; c.updateProjectionMatrix(); } }", "nr = cam.un ? Math.max(n0, d - 1.1) : n0; if (Math.abs(c.near - nr) > .01) { c.near = nr; c.updateProjectionMatrix(); } } }")
# 最後の守り（1コマ .45m）で遅れた目が、土の中に残らないように
sub(G, "p.lerpVectors(cam.pe, p, m / d); o.subVectors(p, o); }", "p.lerpVectors(cam.pe, p, m / d); if (P.pos.y > W.raw(P.pos.x, P.pos.z) - 1.2) { const y = W.raw(p.x, p.z) + TU.m - .02 - p.y; if (y > .6) p.copy(o); else if (y > 0) p.y += y; } /* 遅れた目が土に入るなら、上を越えさせる。越えられなければ、遅らせない */ o.subVectors(p, o); }")
# ---- 目から 1.5m までの物（竿・柱・板・像）と草は、網目でなく丸ごと抜く
sub('game/js/engine.js', "float a=max(smoothstep(1.3,.55,n)*smoothstep(.70,.84,t/n), uHero.w*smoothstep(1.9,1.45,n))", "float a=max(smoothstep(1.58,1.48,n)*smoothstep(.58,.62,t/n), uHero.w*smoothstep(1.75,1.60,n))")
sub('game/js/flora.js', "if(smoothstep(1.05,2.1,distance(vFogW,cameraPosition))<=fract(", "if(smoothstep(1.45,1.6,distance(vFogW,cameraPosition))<=fract(")
# ---- 体が触れ合うと、近い技まで選べず、壁ぎわでずっと手を出さなかった（主 5・棺屋・匙の坑夫）。いちばん近い技より近くに居る時は、その技の間合いに居ると見なす
NR = "L0.reduce((m, q) => (!q.p || f.phase === q.p) && (!(q.ok ?? q.if) || (q.ok ?? q.if)(f, ctx)) ? Math.min(m, q.near) : m, 9)"
for f in ('game/js/foes.js', 'game/js/creatures.js'): sub(f, "g = Math.max(0, near(f, P) - f.r - P.r) / REL(f), bh", "g0 = (near(f, P) - f.r - P.r) / REL(f), n0 = " + NR.replace('L0', 'L') + ", g = n0 < 9 ? Math.max(n0, g0) : g0, bh")
sub('game/js/lords.js', "const g = d - f.r - P.r, L = COMBOS[k]", "const g0 = d - f.r - P.r, n0 = " + NR.replace('L0', 'COMBOS[k]') + ", g = n0 < 9 ? Math.max(n0, g0) : g0, L = COMBOS[k]")
sub(G, "const lk = at.clone().addScaledVector(dir, 6);", "const lk = at.clone().addScaledVector(dir, 6); lk.y -= (cam.pk ?? 0) * 2; /* 見下ろす間は、主人公が画の下へ切れないように、もう少し下を見る */")
if '--tameshi' in sys.argv: print('全部の文が合う', len(T), 'ファイル'); sys.exit(0)
for p, t in T.items():
    q = p + '.tmp8'; open(q, 'w', encoding='utf-8').write(t); os.replace(q, p)
print('書いた', *[os.path.relpath(p, C) for p in T])
