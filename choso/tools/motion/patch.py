"""game.js への差分を作る：python patch.py → build/motion/game.patch と、差分を当てた写し build/motion/game.js（rig.mjs の src に使う）
game.js は他の班が書き換えるので、行番号でなく文で探して置き換える。見つからなければ止まる。"""
import os, difflib; H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../..'; src = open(R + '/game/js/game.js').read(); s = src
def sub(a, b, n=1):
    global s; assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
sub("import { M, ST } from './moves.js';", "import { M, ST } from './moves.js';\nimport { loadMotion, motion } from './anim/motion.js';\nimport { step as goStep } from './anim/move.js';")
i = s.index("if (d) { const run = IN.run && P.stm > 0;"); j = s.index("} else if (c) P.sp = c === M.roll ? 3", i); old = s[i:j]
new = "const run = d && IN.run && P.stm > 0; if (run) { P.stm -= 11 * dt; P.stW = .35; if (P.stm <= 0) IN.run = 0; } [vx, vz] = goStep(P, d, run, sl, lock ? angTo(P, lock) : null, dt); "
s = s[:i] + new + s[j:]
# 受けた時に相手の方へ瞬時に向き直らない（向きは体の反応で見せる）
sub("P.kb = Math.atan2(d.x, d.z);", "P.kb = Math.atan2(d.x, d.z); P.hurtPs = ps;"); sub("P.face = P.kb + Math.PI; P.play(ps >= 60 ? 'down' : 'hurt');", "if (ps >= 60) P.face = P.kb + Math.PI; P.play(ps >= 60 ? 'down' : 'hurt');")
# 直前の技の踏み込みの倍率が残り、近い敵を斬った後の前転が3.9mから0.2mに縮んでいた
sub("if (d) { P.face = d.a; P.play('roll');", "P.mk = 1; if (d) { P.face = d.a; P.play('roll');")
# 走りからの一撃と、前転からの突き上げ
sub("const n = P.c?.next && P.t < P.c.len ? P.c.next : 'l1';", "const n = P.c === M.roll || P.c === M.back ? 'rl' : !P.c && (P.sp ?? 0) > 5 ? 'ra' : P.c?.next && P.t < P.c.len ? P.c.next : 'l1';")
sub("P.onStep = steps(1); P.stW = 0; }", "P.onStep = steps(1); P.stW = 0; P.mo = motion(P, { ground: (x, z, y) => W.ground(x, z, y), water: wetAt, lock: () => lock, hp: () => P.hp / maxHp() }); }")
sub(".map(c => loadChar(c).then(tick))]", ".map(c => loadChar(c).then(tick)), loadMotion()]")
O = R + '/build/motion'; os.makedirs(O, exist_ok=True); open(O + '/game.js', 'w').write(s); d = ''.join(difflib.unified_diff(src.splitlines(1), s.splitlines(1), 'a/choso/game/js/game.js', 'b/choso/game/js/game.js')); open(O + '/game.patch', 'w').write(d); print(len(d), '字の差分')
