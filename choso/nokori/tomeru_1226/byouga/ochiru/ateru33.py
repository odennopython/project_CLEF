# 操作感：選べない瞬間を減らす（docs/52）
import sys; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
R('game.js',[
("const deny = () =>","""// 逃げられる時：動きの途中でも、回避と跳ぶはここから効く（選べない瞬間を減らす）。斬りは、刃が抜けたらすぐ。飲む・倒れる・受け身も、終わりまで待たせない
const NIGE = { drink: .72, down: .82, landroll: .34, empty: .18, hurt: .28, fumi: .2 }, nige = P => { const c = P.c; return !c ? 0 : c.esc ?? (c.hit && c.hit[1] < 9 ? c.hit[1] + (c.heavy ? .10 : .03) : NIGE[P.cn] ?? 99); };
const deny = () =>"""),
("P.t >= (P.c?.esc ?? 99)","P.t >= nige(P)",2),
("  if (!free()) return;\n  if (q.k === 'atk')","  if (!free() && !(q.k === 'atk' && P.c === M.roll && P.t >= .44)) return; /* 前転の終わりかけから、もう斬れる */\n  if (q.k === 'atk')"),
])
# 走り出し：指を倒してから、狙いの速さの9割に着くまで .38→.23秒（歩き .26→.17秒）
R('anim/move.js',[("damp(run ? 6 : 9, dt)","damp(run ? 10 : 13.5, dt)")])
