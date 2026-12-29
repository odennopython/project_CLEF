# 本体への当て布（docs/77）：python3 ateru.py <dev の写し>。決まった文字列を置き換える。見つからなければ止まる。何を何にするかの説明は tsunagi.md
import sys, os
R = sys.argv[1] + '/js/'
def kae(f, a, b, n=1):
    s = open(R + f).read(); c = s.count(a)
    if b in s and a not in s.replace(b, ''): print('済', f); return
    if c != n: sys.exit(f'{f}：「{a[:60]}」が {c} か所（{n} か所のはず）')
    open(R + f, 'w').write(s.replace(a, b)); print('当', f, a[:40])
# 敵・主・石と金の質・武器の一覧は、もう本体に入っている（c9edb66）。ここにあるのは、その後の直しだけ
kae('yoroi.js', "*smoothstep(.50,.70,n1)*step(.01,yG.r+yG.b);", "*smoothstep(.50,.70,n1)*step(.01,yG.r+yG.b)*step(yP.w,.5);")
# 5 装備の画面の絵：武器と具足の絵の道を、一つの関数から引く
kae('gear.js', "import * as A from './arms.js';", "import * as A from './arms.js'; import { e9 } from './tenkuu/kami_mono.js';")
kae('gear.js', "W ? I + i + '.webp' : `assets/yoroi/i/${x.yo}.webp`", "W ? e9('w', i) : e9('y', x.yo)")
kae('gear.js', "img: w ? I + S.hand + '.webp' : null", "img: w ? e9('w', S.hand) : null")
kae('gear.js', "img: y?.yo ? `assets/yoroi/i/${y.yo}.webp` : null", "img: y?.yo ? e9('y', y.yo) : null")
kae('gear.js', "m.src = I + o.id + '.webp';", "m.src = e9('w', o.id);")
# 6 詰めた形をほどく（そのままの形なら、何もせず通す）
kae('arms.js', "throw Error('武器の形 ' + id); return r.arrayBuffer(); }", "throw Error('武器の形 ' + id); return hodoku(r); }")
kae('arms.js', "import { kamiW } from './tenkuu/kami_mono.js';", "import { kamiW } from './tenkuu/kami_mono.js'; import { hodoku } from './tenkuu/kami_hodoku.js';")
kae('yoroi.js', "throw Error('防具の形 ' + id); return r.arrayBuffer(); }", "throw Error('防具の形 ' + id); return hodoku(r); }")
kae('yoroi.js', "import { hitSkin } from './kizu.js';", "import { hitSkin } from './kizu.js'; import { hodoku } from './tenkuu/kami_hodoku.js';")
# 7 具足の下の体：腿に付いて脛まで垂れる元の衣の裾を、膝の中へ引き上げる（膝を曲げると、すね当ての前へ破片のように出ていた）。いままでの具足にも効く
kae('char.js', "*smoothstep(1.,.90,p8.y)*smoothstep(.24,.36,p8.y)); }`", "*smoothstep(1.,.90,p8.y)*smoothstep(.24,.36,p8.y)); } if(uSita.w>.5&&position.y<.62&&position.y>.24&&abs(position.x)<.36){ float th9=0.; for(int i9=0;i9<4;i9++){ float b9=skinIndex[i9]; if(abs(b9-9.)<.5||abs(b9-17.)<.5) th9+=skinWeight[i9]; } if(th9>.5){ vec3 k9=vec3(position.x>=0.?.112:-.112,.575,.006); transformed=mix(transformed,k9+(transformed-k9)*vec3(.35,.05,.35),smoothstep(.62,.55,position.y)); } }`")
