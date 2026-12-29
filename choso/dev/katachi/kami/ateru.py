# 本体への当て布（docs/77）：python3 ateru.py <dev の写し>。決まった文字列を置き換える。見つからなければ止まる。何を何にするかの説明は tsunagi.md
import sys, os
R = sys.argv[1] + '/js/'
def kae(f, a, b, n=1):
    s = open(R + f).read(); c = s.count(a)
    if b in s and a not in s.replace(b, ''): print('済', f); return
    if c != n: sys.exit(f'{f}：「{a[:60]}」が {c} か所（{n} か所のはず）')
    open(R + f, 'w').write(s.replace(a, b)); print('当', f, a[:40])
# 敵・主・武器・絵の道・ほどき・裾の引き上げは、もう本体に入っている。ここにあるのは、まだ入っていない直しだけ
# 道しるべ：升目の外（都・影の庭）に居ると始まりの升が見つからず、例外でコマが止まる。見つからない時は「道は無い」と返す
kae('michishirube.js', 'let [i, j, a0] = hajimari(x, z, y);', 'const h9 = hajimari(x, z, y); if (!h9) return null; let [i, j, a0] = h9;')
kae('michishirube.js', 'const [I, J, a0] = hajimari(p.x, p.z, p.y),', 'const h9 = hajimari(p.x, p.z, p.y); if (!h9) return null; const [I, J, a0] = h9,')
# 石と金と光の質（16〜18）が yoroi.js に二度入っている。先に在る古い方（光る割れ目を止める step(yP.w,.5) が無い方）を外す
f = R + 'yoroi.js'; L = open(f).read().split('\n'); k = [i for i, l in enumerate(L) if 'else if(id==16)' in l]
if len(k) == 2 and 'step(yP.w,.5)' not in L[k[0]] and 'step(yP.w,.5)' in L[k[1]] and 'id==17' in L[k[0] + 1] and 'id==18' in L[k[0] + 2]: del L[k[0]:k[0] + 3]; open(f, 'w').write('\n'.join(L)); print('当 yoroi.js 二重の質を外す')
elif len(k) == 1 and 'step(yP.w,.5)' in L[k[0]]: print('済 yoroi.js')
else: sys.exit('yoroi.js：質 16 の並びが、思っている形と違う')
