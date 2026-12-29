# 本体への当て布（docs/77）：python3 ateru.py <dev の写し>。決まった文字列を置き換える。見つからなければ止まる。何を何にするかの説明は tsunagi.md
import sys, os
R = sys.argv[1] + '/js/'
def kae(f, a, b, n=1):
    s = open(R + f).read(); c = s.count(a)
    if b in s and a not in s.replace(b, ''): print('済', f); return
    if c != n: sys.exit(f'{f}：「{a[:60]}」が {c} か所（{n} か所のはず）')
    open(R + f, 'w').write(s.replace(a, b)); print('当', f, a[:40])
# 敵・主・武器・絵の道・ほどき・裾の引き上げは、もう本体に入っている。ここにあるのは、まだ入っていない直しだけ
# 大きい敵（f.hiki）と近い間は、カメラを引く。振り上げた腕が画面に入る。主と同じ式の、主でない相手への広げ
kae('game.js', ': -.4 + clamp(((boss.h ?? 3) - 2) * .45, 0, boss.oo ? 3.6 : 1.6) : 0) - (cam.bd ?? 0))', ': -.4 + clamp(((boss.h ?? 3) - 2) * .45, 0, boss.oo ? 3.6 : 1.6) : cam.hk0 = foes.reduce((m, f) => f.hiki && f.aggro && !f.dead && near(f, P) < 15 ? Math.max(m, f.hiki) : m, 0)) - (cam.bd ?? 0))')
kae('game.js', 'const pc = cam.pitch + (cam.up ?? 0),', 'cam.hg9 = (cam.hg9 ?? 0) + ((lock === boss && boss ? 0 : cam.hk0 ?? 0) - (cam.hg9 ?? 0)) * damp(1.6, dt); const pc = cam.pitch + (cam.up ?? 0) - cam.hk * .050 * clamp((cam.pitch + .25) / .3, 0, 1),')
# 画面に写っているかの判定：f.h は生まれる時に sc を掛けた後の高さなのに、もう一度 sc を掛けている。9m の空守は 43m と数えられ、近くでは「写っていない」になって攻めない
kae('rule.js', 'H = (f.h ?? 1.7) * ((f.sc ?? 1) > 1.6 ? f.sc : 1);', 'H = f.h ?? 1.7 * (f.sc ?? 1);')
# 石と金と光の質（16〜18）が yoroi.js に二度入っている。先に在る古い方（光る割れ目を止める step(yP.w,.5) が無い方）を外す
f = R + 'yoroi.js'; L = open(f).read().split('\n'); k = [i for i, l in enumerate(L) if 'else if(id==16)' in l]
if len(k) == 2 and 'step(yP.w,.5)' not in L[k[0]] and 'step(yP.w,.5)' in L[k[1]] and 'id==17' in L[k[0] + 1] and 'id==18' in L[k[0] + 2]: del L[k[0]:k[0] + 3]; open(f, 'w').write('\n'.join(L)); print('当 yoroi.js 二重の質を外す')
elif len(k) == 1 and 'step(yP.w,.5)' in L[k[0]]: print('済 yoroi.js')
else: sys.exit('yoroi.js：質 16 の並びが、思っている形と違う')
