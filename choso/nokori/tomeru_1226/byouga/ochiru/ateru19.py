# r42k：カメラ（狭い所・主）、倒れた時の演出、馬。 python3 ateru19.py <js>
import sys
d=sys.argv[1]
def r(fn,L):
    p=d+'/'+fn; s=open(p,encoding='utf8').read()
    for a,b in L:
        if s.count(a)!=1: print('×',fn,s.count(a),a[:110]); continue
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
# ---- 倒れた時・渡る時：波の幕をやめ、黒く落とすだけ ----
s=open(d+'/game.js',encoding='utf8').read(); i=s.index("const maku = { n: 0,"); j=s.index("const JI = ",i)
s=s[:i]+"""const maku = { nakaba() { }, mitsu(s = .5) { const o = $('fade').style; o.transition = `opacity ${s}s`; o.opacity = 1; }, hiku(s = .7) { const o = $('fade').style; o.transition = `opacity ${s}s`; o.opacity = 0; } }; // 倒れた時・渡る時は、黒く落として、すぐ戻す（前は潮の幕と「溺没」の字。オーナー、2026-12-27「いらない」）
"""+s[j:]; open(d+'/game.js','w',encoding='utf8').write(s)
r('game.js',[
 ("for (const n of ['dekibotsu', 'dekibotsu_t', 'chinkon', 'chinkon_t', 'shina'])","for (const n of ['shina'])"),
 # ---- 馬をやめる（読み込みもしない） ----
 ("const m = await get('./mount.js'); if (m) { mount = new m.Mount(ctx); /* 馬の絵（3.6MB）は題名の後に読む。mount.js */ }","/* 馬は出さない（オーナー、2026-12-27「馬もいらない」）。mount は null のまま */"),
 ("P.umaT = 0; }\nconst yane","P.umaT = 0; }\nconst yane"),
 # ---- カメラ ----
 ("function camera(dt) {\n","""// 狭さ 0〜1：左右（向かい合う二方向）の空きの和が一番小さい所で測る。片側だけの壁では狭いと数えない
function semasa(dt) {
  if (T - (cam.tt ?? -9) > .2) { cam.tt = T; const e = new V3(P.pos.x, P.pos.y + 1.35, P.pos.z), q = [], t = new V3(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; q.push(6 * W.ray(e, t.set(e.x + Math.sin(a) * 6, e.y, e.z + Math.cos(a) * 6), .1, 1)); } let w = 12; for (let i = 0; i < 6; i++) w = Math.min(w, q[i] + q[i + 6]); cam.tw = P.gl || P.cl || P.swim ? 0 : clamp((6.2 - w) / 3, 0, 1) * (lock && lock === boss ? .35 : 1); }
  cam.tg = (cam.tg ?? 0) + ((cam.tw ?? 0) - (cam.tg ?? 0)) * damp((cam.tw ?? 0) > (cam.tg ?? 0) ? 3.2 : 1.6, dt); return cam.tg;
}
function camera(dt) {
  semasa(dt);
"""),
 ("damp(3, dt), 6.4) + cam.gl * 1.8","damp(3, dt), 6.4 - 2.9 * cam.tg /* 狭い所では、壁の手前へ寄る */) + cam.gl * 1.8"),
 ("(por ? 66 : 54) + cam.rn * 1.2","(por ? 66 : 54) + cam.tg * 7 + cam.rn * 1.2"),
 ("-(.50 + cam.cb * .30 + (cam.nr ?? 0) * .34)","-((.50 + cam.cb * .30 + (cam.nr ?? 0) * .34) * (1 - .6 * cam.tg))"),
 ("for (const u of [.12, .24, .36, .50, .66, .84, 1.02]) { if (","for (const u of [.12, .24, .36, .50, .66, .84, 1.02]) { if (cam.tg > .45 && u > .36) break; /* 狭い道で真上から見下ろさない */ if ("),
 ("const fl = P.cl || P.gl || solid ? 0 : Math.min(3.4,","const fl = P.cl || P.gl || solid ? 0 : Math.min(cam.tg > .4 ? 2.7 : 3.4, /* 狭い所でも 2.7m より寄らない（手前の壁は透かす） */"),
 ("else if (miru(dt)) { }","else if (miru(dt)) { } else if (d && cam.tg > .35 && T - (cam.man ?? -9) > .6 && P.ma !== undefined && Math.abs(wrap(P.ma - cam.yaw)) < 2) cam.yaw = wrap(cam.yaw + clamp(wrap(P.ma - cam.yaw), -1, 1) * damp(2.4 * cam.tg * O_('follow'), dt)); /* 狭い道では、道の向きへ目が付いて行く */"),
 # 主：主人公を画から出さない。回す速さを抑える
 ("if (!cam.pick || T - cam.pt > .12) pickView(a, dd);","if (lock === boss) { cam.pick = .15 * (cam.sg < 0 ? -1 : 1); cam.pt = T; } else if (!cam.pick || T - cam.pt > .12) pickView(a, dd); /* 主は大きいので、目の位置を選び直さない（回り込みで画が振れていた） */"),
 ("mx = LK.m0 + (2.6 - LK.m0) * clamp((ae - .55) / .5, 0, 1), wv = clamp(Math.sign(e) * Math.max(0, ae - LK.dz) * (dd < 2 ? 2.5 : LK.g), -mx, mx);","bs = lock === boss, mx = bs ? 1.15 + 1.1 * clamp((ae - .7) / .8, 0, 1) : LK.m0 + (2.6 - LK.m0) * clamp((ae - .55) / .5, 0, 1), wv = clamp(Math.sign(e) * Math.max(0, ae - (bs ? .13 : LK.dz)) * (bs ? 1.6 + 1.6 * clamp((dd - 2) / 5, 0, 1) : dd < 2 ? 2.5 : LK.g), -mx, mx);"),
 ("cam.pitch += ((lock === boss ? .06 : .20)","cam.pitch += ((lock === boss ? .17 : .20)"),
 ("const bd = lock === boss && boss ? 1.5 : 0,","const bd = cam.bd = (cam.bd ?? 0) + ((lock === boss && boss ? .9 + clamp(((boss.h ?? 3) - 2) * .45, 0, 1.6) : 0) - (cam.bd ?? 0)) * damp(1.6, dt),"),
 ("tp = clamp(tp, 0, .6) > 0","if (lock === boss) { ty = clamp(ty, -.16, .16); tp = clamp(tp, -.05, .16); } tp = clamp(tp, 0, .6) > 0"),
 ("lim = Math.atan(h * .86);","lim = lock === boss ? Math.atan(h * .50) : Math.atan(h * .86);"),
 ("lk.addScaledVector(cam.kd, cam.ks); if (lock === boss && boss) lk.y += .7;","lk.addScaledVector(cam.kd, cam.ks); if (lock === boss && boss) lk.y += .25;"),
])
r('game.js',[
 # 20枚を切る重い所でも、遊びの速さを落とさない（前は .05秒で頭打ちで、重いと全部が遅くなり、操作が鈍く感じた）
 ("let dt = Math.min(.05, (now - last) / 1000 || .016); const raw = now - last;","let dt = Math.min(mode === 'play' ? .1 : .05, (now - last) / 1000 || .016); const raw = now - last;"),
 ("} else step(dt); R.render(P.pos, dt);","} else if (dt > .05) { step(dt / 2); step(dt / 2); } else step(dt); R.render(P.pos, dt);"),
])
