# カメラの追い（オーナー、2026-12-27「カメラの自動追いが追いついていない」）。測りは camo.mjs・camb.mjs
import sys
p=sys.argv[1]+'/game.js'; s=open(p,encoding='utf8').read()
def r(a,b):
    global s; assert s.count(a)==1,(a[:70],s.count(a)); s=s.replace(a,b)
# 1 守りの速さ：見回した分・主人公が動いた分は止めない（前は、引いた距離で向きを変えると最大 7〜12m 遅れた）。止めるのは、寄り引きの跳ねだけ
r("const l = Math.min(.45, 13.5 * dt), m = mount?.riding || P.gl ?","const y0 = cam.qy ?? cam.yaw, p0 = cam.qp ?? 0, p1 = cam.pitch + (cam.up ?? 0), D9 = (cam.ed ?? 8) + 1, mawasu = Math.abs(wrap(cam.yaw - y0)) * D9 * Math.cos(Math.min(p0, p1)) + Math.abs(cam.pitch - (cam.qq ?? cam.pitch)) * D9; cam.qy = cam.yaw; cam.qp = p1; cam.qq = cam.pitch; const l = Math.min(.45, 13.5 * dt) + mawasu + s, m = mount?.riding || P.gl ?")
# 2 注視：相手の回る速さを先読みして足す。ずれが大きいほど速く（最大 毎秒4.2）。小さなずれは、ゆっくりのまま
a=s.index("{ const e = wrap(a + cam.off - cam.yaw), ae = Math.abs(e), bs = lock === boss"); b=s.index("cam.wv = (cam.wv ?? 0) + (wv - (cam.wv ?? 0)) * damp(14, dt);",a)
s=s[:a]+"""{ const g9 = a + cam.off, e = wrap(g9 - cam.yaw), ae = Math.abs(e), bs = lock === boss, tv = cam.go9 === undefined || cam.lo9 !== lock ? 0 : clamp(wrap(g9 - cam.go9) / Math.max(dt, .004), -4.5, 4.5); cam.go9 = g9; cam.lo9 = lock; cam.tv9 = (cam.tv9 ?? 0) + (tv - (cam.tv9 ?? 0)) * damp(9, dt); const u = clamp((ae - .14) / .34, 0, 1), chikai = clamp((dd - .9) / 1.6, .25, 1), mx = 1.5 + 2.7 * clamp((ae - .30) / .55, 0, 1), wv = clamp((Math.sign(e) * Math.max(0, ae - (bs ? .10 : LK.dz)) * (bs ? 3.4 : LK.g) + (Math.sign(cam.tv9) === Math.sign(e) ? cam.tv9 * u * .9 : 0)) * chikai, -mx, mx); """+s[b:]
# 3 普段：走る向きへ付いて行くのを速く。指を離してから戻り始めるまでを短く
r("T - (cam.man ?? -9) > (P.tt ? 1.1 : .8) && IN.my > -.3) cam.yaw = wrap(cam.yaw + clamp(wrap(P.face - cam.yaw), -1, 1) * damp((P.tt ? .75 : IN.run ? 1.5 : .9) * Math.abs(IN.mx) * O_('follow'), dt));","T - (cam.man ?? -9) > (P.tt ? 1.1 : .55) && IN.my > -.3) { const e = wrap(P.face - cam.yaw), w = clamp(e, -1.25, 1.25) * (P.tt ? .75 : IN.run ? 2.3 : 1.3) * Math.min(1, Math.abs(IN.mx) * 1.25) * O_('follow'); cam.fw9 = (cam.fw9 ?? 0) + (w - (cam.fw9 ?? 0)) * damp(9, dt); cam.yaw = wrap(cam.yaw + cam.fw9 * dt); } else cam.fw9 = (cam.fw9 ?? 0) * Math.exp(-9 * dt);")
# 4 主でない相手：画の端へ出た時に、間に合う速さで向ける
r("w = ok ? Math.sign(e) * Math.min(d8 ? 1.1 : 1.9, Math.max(0, Math.abs(e) - .52) * 2) : 0;","w = ok ? Math.sign(e) * Math.min(d8 ? 1.9 : 3.0, Math.max(0, Math.abs(e) - .46) * 3.2) : 0;")
open(p,'w',encoding='utf8').write(s)
