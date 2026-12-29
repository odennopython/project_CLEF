#!/usr/bin/env python3
"""溺れ都が本体につながっているかを確かめる。使い方：ateru.py <js の入った所>
つなぎ（game.js・stream.js）は統合の係が本体へ入れた（?miyako の時だけ有効）ので、在るかだけを見る。
まだ本体に無い分（下の nao）は、決まった文字列を一度だけ置き換える。もう入っていれば何もしない。中身の説明は js/miyako/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1])
def aru(f, a):
    n = (D / f).read_text().count(a)
    if n != 1: raise SystemExit(f'{f}：{n} か所（決まりは 1）：{a[:90]}')
aru('js/game.js', "from './miyako/miyako.js'")
aru('js/game.js', "if (MIYA) W.my = new Miyako({ W, R });")
aru('js/stream.js', "export const MIYA = ")
aru('js/stream.js', "from './miyako/kie.js'")
aru('js/stream.js', "const ki = MIYA && kie(T.x + x, T.z + z, k); if (ki) s.set(0, 0, 0);")
aru('js/stream.js', "m.compose(p.set(x, y, z), q, ki ? s : s.set(sc, sc, sc))")
def nao(f, a, b):
    s = (D / f).read_text()
    if s.count(b) == 1: return 0
    if s.count(a) != 1: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは 1）：{a[:90]}')
    (D / f).write_text(s.replace(a, b)); return 1
# 水が引いた泥：uShade の a が負の升は「水面」でなく「濡れた土」。四つの升をなめらかに混ぜ、道は沈めず、平らな所に水たまりを置く（負の升は溺れ都だけが書く）
n = nao('js/engine.js', 'float wetLine(float y){ if(uTk.x>.5) return -99.;', 'float gMd=0.;\nfloat wetLine(float y){ gMd=0.; if(uTk.x>.5) return -99.; { vec2 u=clamp((vFogW.xz+2560.)*.25,vec2(0.),vec2(1279.)); if(texelFetch(uShade,ivec2(u+.5),0).a<-.75){ vec2 b=floor(u), f=u-b; f=f*f*(3.-2.*f); float s=0., w=0.; for(int i=0;i<4;i++){ ivec2 o=ivec2(i&1,i>>1); float q=texelFetch(uShade,ivec2(b)+o,0).a, k=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y); if(q<-.75){ s-=q*k; w+=k; } } gMd=1.; return s/max(w,.001)-20.; } }')
n += nao('js/terrain.js', '*smoothstep(wy+1.2,wy+2.4,y)*', '*smoothstep(wy+1.2-3.*gMd,wy+2.4-3.*gMd,y)*')
n += nao('js/terrain.js', 'pud=(r==3||r==2||r==5)?0.:smoothstep(.56,.70,vn(vW.xz*.23+4.)+mic*.05)*smoothstep(wy+3.2,wy+2.1,y)', 'pud=(r==3||r==2||r==5)&&gMd<.5?0.:smoothstep(.56-.12*gMd,.70-.16*gMd,vn(vW.xz*(.23-.09*gMd)+4.)+mic*.05)*(gMd>.5?smoothstep(wy+1.,wy+.4,y):smoothstep(wy+3.2,wy+2.1,y))')
n += nao('js/litter.js', 'wy=pw>.75?pw-20.:', 'wy=pw<-.75?-pw-20.:pw>.75?pw-20.:')
print('つながっている', '当てた', n)
