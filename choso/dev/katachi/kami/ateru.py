# 本体への当て布（docs/77）：python3 ateru.py <dev の写し>。決まった文字列を置き換える。見つからなければ止まる。何を何にするかの説明は tsunagi.md
import sys, os
R = sys.argv[1] + '/js/'
def kae(f, a, b, n=1):
    s = open(R + f).read(); c = s.count(a)
    if b in s and a not in s.replace(b, ''): print('済', f); return
    if c != n: sys.exit(f'{f}：「{a[:60]}」が {c} か所（{n} か所のはず）')
    open(R + f, 'w').write(s.replace(a, b)); print('当', f, a[:40])
# 敵・主・武器・絵の道・ほどき・裾の引き上げは、もう本体に入っている。ここにあるのは、まだ入っていない直しだけ
# 石と金と光の質（16〜18）が yoroi.js に二度入っている。先に在る古い方（光る割れ目を止める step(yP.w,.5) が無い方）を外す
f = R + 'yoroi.js'; L = open(f).read().split('\n'); k = [i for i, l in enumerate(L) if 'else if(id==16)' in l]
if len(k) == 2 and 'step(yP.w,.5)' not in L[k[0]] and 'step(yP.w,.5)' in L[k[1]] and 'id==17' in L[k[0] + 1] and 'id==18' in L[k[0] + 2]: del L[k[0]:k[0] + 3]; open(f, 'w').write('\n'.join(L)); print('当 yoroi.js 二重の質を外す')
elif len(k) == 1 and 'step(yP.w,.5)' in L[k[0]]: print('済 yoroi.js')
else: sys.exit('yoroi.js：質 16 の並びが、思っている形と違う')
# 検査だけの口（本体へは入れない）：oku9 で大きさを変えて置く。window.SC9 = 倍
kae('game.js', 'foes: [{ k, x: 0, z: 0 }] }, L = []', 'foes: [{ k, x: 0, z: 0, sc: window.SC9 }] }, L = []')
# 竜の空からの息（docs/77 §22）：口から人へ毎こま真っすぐ向き、どこへ走っても当たっていた。足元の 7m 手前から始まり、走りより遅く（4.4m/s）追う。予告 .3 → .8秒。威力は変えない
kae('oogata.js', 't0 = m === 1 ? 1.15 : .3,', 't0 = m === 1 ? 1.15 : .8,')
kae('oogata.js', "} else q.hot = 1;\n    if (u < t0 || u > t0 + L) return;", "} else { q.hot = sm(0, .7, u); if (!q.fl.ne) { q.fl.ne = 1; const l = H(P.pos.x - f.pos.x, P.pos.z - f.pos.z) || 1, k = min(7, l * .6) / l; q.ne = P.pos.clone(); q.ne.x -= (P.pos.x - f.pos.x) * k; q.ne.z -= (P.pos.z - f.pos.z) * k; } if (u > t0) { const x = P.pos.x - q.ne.x, z = P.pos.z - q.ne.z, l = H(x, z) || 1, s = min(l, 4.4 * dt); q.ne.x += x / l * s; q.ne.z += z / l * s; q.ne.y = P.pos.y; } }\n    if (u < t0 || u > t0 + L) return;")
kae('oogata.js', ': t2.copy(P.pos).sub(o).normalize(); if (m === 1)', ': t2.copy(q.ne).sub(o).normalize(); if (m === 1)')
kae('oogata.js', 'if (l < R && c > (l < 5 ? .70 : .965) &&', 'if (l < R && (m === 2 ? c > 0 && l * Math.sqrt(max(0, 1 - c * c)) < 1.9 : c > (l < 5 ? .70 : .965)) &&')
