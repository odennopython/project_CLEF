# 壁を掴む決まり（docs/33 §19）：python3 kasane.py <choso> [--tameshi]
import sys
C = sys.argv[1]; p = f'{C}/game/js/climb.js'; t = open(p).read(); bad = 0
if 'waitYoko' in t: print('もう当たっている'); sys.exit(1)
def kae(a, b):
    global t, bad
    if t.count(a) != 1: print(f'× 文が {t.count(a)} 個：{a[:80]}'); bad = 1; return
    t = t.replace(a, b)
HA = ".18"
kae("wait: .16, waitFoe: .5, waitHama: .6 };", f"wait: .16, waitRun: {HA}, waitYoko: .45, waitFoe: .5, waitHama: .6 }};")
kae("if (P.hama && fw > 1.2) { P.clT = 0; return false; } P.clT = (P.clT ?? 0) + dt; if (P.clT < (foe ? C.waitFoe : P.hama ? C.waitHama : (P.sp ?? 0) > 3.4 ? .02 : C.wait)) return false;",
    "const f0 = this.face(p, p.y + 1.1, a), sa = Math.abs(wrap(f0 - a)), yoko = !P.inAir && sa > .61, kado = yoko && sa <= .81 && !P.hama; /* 棒が壁の正面から 35度より外れている。45度までは、押し続けていれば体が壁へ向き直り、0.45秒で掴む */ if (!foe && (yoko && !kado || P.hama) && fw > 1.2) { P.clT = 0; return false; } /* もっと斜めに触れて、まだ前へ進めている（壁をこすって走っている）間は掴まない */ if (kado && !foe && (P.clT ?? 0) > .14) P.kabe8 = f0; P.clT = (P.clT ?? 0) + dt; if (P.clT < (foe ? C.waitFoe : P.hama ? C.waitHama : P.inAir ? .02 : yoko ? C.waitYoko : (P.sp ?? 0) > 3.4 ? C.waitRun : C.wait)) return false;")
kae("if (h > 1.45 || !clear(p.x, p.z, p.y + h - .3)) return null;", "if (h > 1.55 || !clear(p.x, p.z, p.y + h - .3)) return null; /* 1.35〜1.45m の段で、乗れも掴めもせず止まっていた */")
q = f'{C}/game/js/anim/move.js'; m = open(q).read(); a1 = "else P.face = turn(P.face, d.a, (13 - Math.min(6, v0) * .9) * dt);"
if m.count(a1) != 1: print('× move.js：文が', m.count(a1), '個'); bad = 1
m = m.replace(a1, "else P.face = turn(P.face, P.kabe8 ?? d.a, (13 - Math.min(6, v0) * .9) * dt); P.kabe8 = undefined; /* 壁へ押し付けている時は、掴む前に体が壁へ向き直る（climb.js） */")
if bad: print('何も書いていない'); sys.exit(1)
if '--tameshi' not in sys.argv: open(p, 'w').write(t); open(q, 'w').write(m)
print('文は全部合う' if '--tameshi' in sys.argv else '書いた')
