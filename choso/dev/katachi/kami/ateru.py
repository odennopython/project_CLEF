# 本体への当て布（docs/77）：python3 ateru.py <dev の写し>。決まった文字列を置き換える。見つからなければ止まる。何を何にするかの説明は tsunagi.md
import sys, os
R = sys.argv[1] + '/js/'
def kae(f, a, b, n=1):
    s = open(R + f).read(); c = s.count(a)
    if b in s and a not in s.replace(b, ''): print('済', f); return
    if c != n: sys.exit(f'{f}：「{a[:60]}」が {c} か所（{n} か所のはず）')
    open(R + f, 'w').write(s.replace(a, b)); print('当', f, a[:40])
# 1 敵八種
kae('foes.js', "import { install as heishu } from './heishu.js';", "import { install as heishu } from './heishu.js'; import { install as kami } from './tenkuu/kami.js';")
kae('foes.js', "get G() { return G; }, get MT() { return MT; } }, ctx); Object.assign(ctx.M, MF);", "get G() { return G; }, get MT() { return MT; } }, ctx); kami({ hito: HITO, SHOOT, FOES, spawn, strap, child, rig, brain, run, space, finish, act, gate, FACE, gy, load9: load, shot: addProjectile, pillars: () => pillars, fx: (g, frag, uni, add) => new THREE.Mesh(G[g], fxMat(frag === 'col' ? COL : frag, uni, add)), get G() { return G; }, get MT() { return MT; } }, ctx); Object.assign(ctx.M, MF);")
# 2 主三体
kae('lords.js', "import { yotsume } from './yotsume.js';", "import { yotsume } from './yotsume.js'; import { nushi as kaminushi } from './tenkuu/kami_nushi.js';")
kae('lords.js', "  yotsume({ E, lord, ctxA }); // 四ツ銘", "  yotsume({ E, lord, ctxA }); // 四ツ銘\n  kaminushi({ E, lord, ctxA }); // 天空の都の三体（docs/77）")
# 3 着る物の質を三つ足す（16 白い石 17 金 18 光）。防具六揃いも使う
kae('yoroi.js', " else if(id==15){ K=vec3(.55,.26,.07);", """ else if(id==16){ float v1=vn(vRP.xy*7.+vRP.z*5.3), v2=vn(vRP.zy*19.+vRP.x*11.), ve=smoothstep(.050,.0,abs(v1*.7+v2*.3-.5)); K=yP.rgb*(.84+.26*n1); K=mix(K,K*vec3(.60,.61,.66),ve*.55); R9=.34+.18*n2; K=mix(K,vec3(.80,.77,.70),smoothstep(.45,1.,wr)*.35); K=mix(K,yP.rgb*vec3(.34,.29,.22),smoothstep(.30,.85,(1.-vAo)+n2*.25)*.75); if(vA.w<.5){ float gl=smoothstep(.022,.010,abs(f-.86))*fine; K=mix(K,yC,gl); M9=gl; R9=mix(R9,.26,gl); } hh=n2*.0003-ve*.0004; float c=abs(vn(vRP.xy*13.+vRP.z*11.)*.75+vn(vRP.yz*39.+vRP.x*17.)*.25-.5); yCr=smoothstep(.026,.006,c)*smoothstep(.50,.70,n1)*step(.01,yG.r+yG.b)*step(yP.w,.5); K*=1.-.6*yCr; }
 else if(id==17){ K=yC*(.80+.34*n1)+vec3(.05,.032,.010); M9=1.; R9=.25+.20*n2; float gd=smoothstep(.40,.90,(1.-vAo)+n2*.30); K=mix(K,yC*vec3(.26,.19,.12),gd*.8); R9=mix(R9,.65,gd); K=mix(K,yC*1.35+.04,smoothstep(.55,1.,wr)*.5*(1.-gd)); hh=n2*.0004+vn(vRP.xy*29.+vRP.z*23.)*.0009; }
 else if(id==18){ K=yG*.10; yCr=.55+.45*n1; R9=1.; }
 else if(id==15){ K=vec3(.55,.26,.07);""")
# 4 武器の形を別の置き場から読めるようにし、一覧に足せるようにする
kae('arms.js', "fetch(`${B}w/${id}.bin`)", "fetch(`${w.at ?? B + 'w/'}${id}.bin`)")
kae('arms.js', "for (const n of NAMES) DATA[ONE[n]] = j[ONE[n]] ?? {};", "for (const n of NAMES) DATA[ONE[n]] = j[ONE[n]] ?? {}; kamiW(DATA);")
kae('arms.js', "import { GAITOU } from './gaitou.js';", "import { GAITOU } from './gaitou.js'; import { kamiW } from './tenkuu/kami_mono.js';")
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
