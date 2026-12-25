# 戦いの間のカメラ（docs/33 §18-8）：地面が目を遮る時、上へ逃がさず、寄る・横へ回る。python3 kasane.py <choso> [--tameshi]
import sys
C = sys.argv[1]; p = f'{C}/game/js/game.js'; t = open(p).read(); bad = 0
if 'const IKC =' in t: print('もう当たっている'); sys.exit(1)
def kae(a, b):
    global t, bad
    if t.count(a) != 1: print(f'× 文が {t.count(a)} 個：{a[:80]}'); bad = 1; return
    t = t.replace(a, b)
kae("function camera(dt) {\n", '''// 戦いの間の決まり。坂や谷で地面が目を遮る時：見下ろしは 35度まで。先に寄る（2.8m まで。寄った分は画角を広げ、体が画を塞がないように）。それでも足りなければ、遮る斜面と反対へ、毎秒30度まででゆっくり回る（向きを触っている間は回らない）
const IKC = { cap: .56, near: 2.8, go: 3.1, r: 14, w: .52, w2: .78, fov: 9 };
const ikusaCam = () => { if (lock || !P.dead && !mount?.riding && foes.some(f => !f.dead && !f.hid && near(P, f) < IKC.r && Math.abs(f.pos.y - P.pos.y) < 6)) cam.ikT = T; return T - (cam.ikT ?? -9) < 1.5 && !P.cl && !P.gl; };
function camera(dt) {
''')
kae("const GO = Math.min(4.2, D), pos =", "const ik = cam.ik = ikusaCam(), GO = Math.min(ik ? IKC.near : 4.2, D), pos =")
kae("for (const u of [.12, .24, .36, .50, .66, .84, 1.02]) { if (", "for (const u of [.12, .24, .36, .50, .66, .84, 1.02]) { if (ik && cam.pitch + u > IKC.cap + .02) break; if (")
kae("cam.kf = see(cam.uw); }", '''if (ik && !cam.cf) cam.uw = Math.min(cam.uw, Math.max(0, IKC.cap - cam.pitch));
    cam.kf = see(cam.uw); { let to = 0; if (ik && !lock && !cam.cf && T - (cam.man ?? -9) > .8) { // 回る先：取れる距離と、近い相手の頭が見えるか
      const y0 = cam.yaw, e = foes.filter(f => !f.dead && !f.hid && near(P, f) < 8).sort((a, b) => near(P, a) - near(P, b))[0], hd = e ? new V3(e.pos.x, e.pos.y + (e.h ?? 1.8) * .9, e.pos.z) : null, ten = s => { const w = y0 + s, c2 = Math.cos(w), s2 = Math.sin(w), o = .5 * (cam.sg ?? 1) + (cam.tn ?? 0), ax = new V3(cam.f.x - c2 * o, cam.f.y, cam.f.z + s2 * o), q = cam.pitch + cam.uw, cp = Math.cos(q), ey = v => new V3(ax.x - s2 * cp * v, ax.y + Math.sin(q) * v, ax.z - c2 * cp * v), v = W.ray(ax, ey(D), .28, 1) * D, e8 = ey(Math.max(.6, v - .1)), ji = [.7, 1.3].every(h => W.ray(e8, new V3(P.pos.x, P.pos.y + h, P.pos.z), .02) > .93); return [v, !hd || W.ray(e8, hd, .02) > .93, ji]; }, n = ten(0), ten2 = (q, s) => Math.min(q[0], 4.2) + (q[1] ? 1 : 0) + (q[2] ? 2 : 0) - Math.abs(s) * .5; cam.mk = n[1] && n[2] ? 0 : (cam.mk ?? 0) + (n[2] ? 1 : 3); cam.mh = n[2] ? 0 : 1; /* 主人公が見えない時は、すぐ回る */
      if (cam.kf < (cam.mw ? 3.8 : IKC.go) || cam.mk > (cam.mw ? 0 : 2)) { let b = 0, bk = ten2(n, 0) + .4; for (const s of [.35, -.35, .7, -.7, 1.1, -1.1]) { const v = ten2(ten(s), s) - (cam.mw && Math.sign(s) !== Math.sign(cam.mw) ? .8 : 0); if (v > bk) { bk = v; b = s; } } to = Math.sign(b); } } cam.mw = to; } }''')
kae("  glide(cam, 'up', cam.uw ?? 0,", "  { cam.mv = (cam.mv ?? 0) + (((T - (cam.man ?? -9) > .8 ? cam.mw ?? 0 : 0) * (cam.mh ? IKC.w2 : IKC.w)) - (cam.mv ?? 0)) * damp(cam.mh ? 9 : 4, dt); if (Math.abs(cam.mv) > .004) cam.yaw = wrap(cam.yaw + cam.mv * dt); }\n  glide(cam, 'up', cam.uw ?? 0,")
kae("- it * 14 + (mount ? mount.cam.fov * mount.cam.w : 0);", "- it * 14 + (cam.yo = (cam.yo ?? 0) + ((cam.ik ? IKC.fov * clamp((4.6 - (cam.ed ?? 5)) / 1.8, 0, 1.7) : 0) - (cam.yo ?? 0)) * damp(3, dt)) + (mount ? mount.cam.fov * mount.cam.w : 0);")
# 遮るのが地面の時は、2.7m より寄らない。目は段の土の中に入ったままで良い（主人公の 1.1m 手前までを写さず、上に立つ草や板は ura が消す）
kae("w = cam.cf ? 3 : Math.max(.9,", "w = cam.cf ? 3 : Math.max(cam.ik && !P.inAir && W.ray(at, to, .28, 2) * D < D * k + .3 ? 2.7 : .9,")
kae("if (!cam.cf) while (t > .6 && dp(t) > .6) t -= .1;", "if (!cam.cf) while (t > (cam.ik ? 2.7 : .6) && dp(t) > .6) t -= .1;")
kae("T - (cam.man ?? -9) > 1.1 && IN.my > -.3)", "T - (cam.man ?? -9) > 1.1 && IN.my > -.3 && !(Math.abs(cam.mv ?? 0) > .05))")
kae("return W.raw(e.x, e.z) + .3 - e.y; }", "let y = W.raw(e.x, e.z); if (cam.ik) { const sx = Math.cos(cam.yaw) * .5, sz = -Math.sin(cam.yaw) * .5; y = Math.max(y, W.raw(e.x + sx, e.z + sz), W.raw(e.x - sx, e.z - sz)); } /* 斜面すれすれでは、画の左右の角が土へ入って抜けて見えるので、目の左右 0.5m の地面も見る。砂の壁の部品は地面より少し高いので、0.5m あける */ return y + (cam.ik ? .5 : .3) - e.y; }")
# 谷や坂の片側が高い時：肩の点を、低い側（谷の真ん中寄り）へ 0.6m まで寄せる
kae("+ cam.kn * 2.9), at = cam.f.clone().add(side);", "+ cam.kn * 2.9), at = cam.f.clone().add(side.addScaledVector(tani8(dt), 1));")
kae("function camera(dt) {\n", '''const T8 = new V3();
function tani8(dt) { let to = 0; if (cam.ik && !cam.cf) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), y = P.pos.y + 1.1, h = q => { let m = -9; for (let r = .6; r < 5.4; r += .8) m = Math.max(m, W.raw(P.pos.x - s * r - c * q * 1.1, P.pos.z - c * r + s * q * 1.1) - y); return m; }, R = h(1), L = h(-1), d = L - R; if (Math.max(L, R) > -.7 && Math.abs(d) > .35) to = Math.sign(d) * clamp(Math.abs(d) * .7, .3, .6); } glide(cam, 'tn', to, .7, 1.2, dt); return T8.set(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)).multiplyScalar(cam.tn); }
function camera(dt) {
''')
# 目が小さな部品（半径 1.6m まで。岩・籠・桶）の中へ入る時は、その部品を丸ごと描かない（近い所だけ抜くと、破片が散って見えた）。影は残す
q = f'{C}/game/js/world.js'; w = open(q).read(); a1 = "(f.intersectsSphere(sp) ? P.L : P.S)[d < 15 * q ? 0 : 1].push(b);"
if w.count(a1) != 1: print('× world.js：文が', w.count(a1), '個'); bad = 1
w = w.replace(a1, "(f.intersectsSphere(sp) && !(d < 2 && b.R < 1.6 && Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) < b.R + .7) ? P.L : P.S)[d < 15 * q ? 0 : 1].push(b);")
kae("clamp(up, 0, lock ? .6 : UP.lc)", "clamp(up, 0, lock || cam.ik ? .6 : UP.lc)")
# 手前を切るのは、目が本当に土の中に居る時だけ。切る長さは、視線が土から出る所まで
kae("cam.un = cam.cf || up - cam.lf > .12 ? 1 : 0;", "cam.un = cam.cf || (cam.ik ? W.raw(e.x, e.z) + .06 > e.y + cam.lf : up - cam.lf > .12) ? 1 : 0;")
kae("nr = cam.un ? Math.max(n0, d - 1.1) : n0;", "nr = cam.un ? Math.max(n0, cam.ik && !cam.cf ? tsuchi8(c.position, dir, d - 1.1) : d - 1.1) : n0;")
kae("const T8 = new V3();\n", '''const T8 = new V3();
const tsuchi8 = (p, dir, mx) => { let q = .1; for (; q < mx; q += .15) if (W.raw(p.x + dir.x * q, p.z + dir.z * q) < p.y + dir.y * q) break; return Math.min(mx, q + .15); };
''')
if bad: print('何も書いていない'); sys.exit(1)
if '--tameshi' not in sys.argv: open(p, 'w').write(t); open(q, 'w').write(w)
print('文は全部合う' if '--tameshi' in sys.argv else '書いた')
