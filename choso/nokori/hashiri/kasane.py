# 走りの重さ（docs/40 §10）：踏み止まる足・返す足に、音とカメラを同じコマで付ける。python3 kasane.py <choso> [--tameshi]
import sys
C = sys.argv[1]; p = f'{C}/game/js/game.js'; t = open(p).read(); bad = 0
if 'function omoiAshi' in t: print('もう当たっている'); sys.exit(1)
def kae(a, b):
    global t, bad
    if t.count(a) != 1: print(f'× 文が {t.count(a)} 個：{a[:70]}'); bad = 1; return
    t = t.replace(a, b)
kae("else { player(pd); mount?.update(dt); }", "else { player(pd); omoiAshi(rd); mount?.update(dt); }")
kae("// ---------- 主人公 ----------\n", '''// ---------- 主人公 ----------
// 重い一歩：着いた足ごとに、直前 0.35秒の一番の速さから、どれだけ失ったかを見る。失った分だけ、床が鳴り、カメラが進んでいた側へ押される（土は suberu8 が飛ばす）。走っている間の普通の一歩は、カメラだけがごく小さく沈む
const OA = { v: [], on: [1, 1], t: -9, x: 0, z: 0 };
function omoiAshi(dt) {
  if (!(dt > 0)) return; const o = OA, vx = (P.pos.x - o.x) / dt, vz = (P.pos.z - o.z) / dt, v = Math.hypot(vx, vz); o.x = P.pos.x; o.z = P.pos.z; const F = P.mo?.F; if (v > 14 || !F || P.dead || P.cl || P.gl || P.inAir || P.c) { o.v.length = 0; o.on = [1, 1]; return; }
  o.v.push([T, v, vx, vz]); while (o.v.length && T - o.v[0][0] > .35) o.v.shift(); let b = o.v[0]; for (const q of o.v) if (q[1] > b[1]) b = q; const l = b[1] || 1, dx = b[2] / l, dz = b[3] / l, kos = vx * dx + vz * dz /* 元の向きに残っている速さ。返しも、これで失った分が出る */;
  for (const i of [0, 1]) { const g = F[i], on = !!g.on; if (on && !o.on[i] && T - o.t > .1) { o.t = T; const u = b[1] - kos; if (u > 1.8 && b[1] > 3) { const k = clamp(u / 5.5, .35, 1.2); A.P && A.hibi?.keri?.(null, k * 1.1); A.play?.('step/land', { self: 1, pri: 6, dB: -10 + 7 * k, r: 1.08 - .1 * k, late: .1 }); kick(0, new V3(dx, -.35, dz), .030 * k); o.v.length = 0; o.v.push([T, v, vx, vz]); } else if (v > 4.6) kick(0, null, .010); } o.on[i] = on; }
}
''')
# 小走り：走りと同じだけ長く足を地に残し（着くのを早め、離れるのを少し遅らせる）、沈みを戻す
q = f'{C}/game/js/anim/motion.js'; m = open(q).read()
for a, b in (("ss(5, 5.8, v0()) > .5", "ss(3, 3.8, v0()) > .5"), ("const a = .05, b = .06;", "const u5 = ss(4.6, 5.4, v0()), a = lerp(.09, .05, u5), b = lerp(.02, .06, u5);"), ("lerp(-.006, .010, ss(4.6, 5.8, sp))", "lerp(.003, .010, ss(4.6, 5.8, sp))")):
    if m.count(a) != 1: print(f'× motion.js：文が {m.count(a)} 個：{a}'); bad = 1
    m = m.replace(a, b)
if bad: print('何も書いていない'); sys.exit(1)
if '--tameshi' not in sys.argv: open(p, 'w').write(t); open(q, 'w').write(m)
print('文は全部合う' if '--tameshi' in sys.argv else '書いた')
