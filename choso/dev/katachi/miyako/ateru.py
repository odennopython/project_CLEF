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
aru('js/stream.js', "const ki = MIYA && kie(T.x + x, T.z + z, k)")
aru('js/stream.js', "m.compose(p.set(x, y, z), q, ki ? s : s.set(sc, sc, sc))")
def nao(f, a, b):
    s = (D / f).read_text()
    if s.count(b): return 0
    if s.count(a) != 1: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは 1）：{a[:90]}')
    (D / f).write_text(s.replace(a, b)); return 1
# 溺れ都の土：uShade の a が負の升（溺れ都だけが書く）で、色を灰緑の泥へ、低い所に空の映る水たまり
n = 0
n += nao('js/engine.js', '// 水ぎわ：x＝泡の縁', '// 溺れ都の土と草：日に焼けた黄を、泥をかぶった灰緑へ。縁（真ん中から 560〜690m、海の近く）でもとの色へ戻る\nfloat gPl=0.;\nvec3 myIro(vec3 c,vec3 w){ wetLine(w.y); gPl=0.; if(gMd<.5&&(uTk.x>.5||texelFetch(uShade,ivec2(clamp((w.xz+2560.)*.25+.5,vec2(0.),vec2(1280.))),0).a<21.)) return c; gPl=1.-gMd; float l=dot(c,vec3(.30,.59,.11)); return mix(c,l*vec3(.93,1.04,.90),.74*smoothstep(690.,560.,length(w.xz-vec2(-10.,200.)))*smoothstep(7.,13.,w.y)); }\n// 水ぎわ：x＝泡の縁')
n += nao('js/terrain.js', 'c*=mix(.72,1.,occ);\n', "c*=mix(.72,1.,occ); float mdL=0.; c=myIro(c,vW); if(gMd+gPl>.5){ vec3 m8=textureGrad(tC,vec3(vW.xz*.31,${L('mud')}.),dX.xz*.31,dY.xz*.31).rgb, m9=textureGrad(tC,vec3(vW.zx*.043+.4,${L('mud')}.),dX.zx*.043,dY.zx*.043).rgb; vec3 l3=vec3(.33); mdL=dot(m9,l3)/max(dot(textureLod(tC,vec3(vW.xz,${L('mud')}.),9.).rgb,l3),.01)-1.; float dq=smoothstep(wy+1.15,wy+.35,y+mdL*.9)*(1.-k)*(1.-pv)*smoothstep(.80,.93,wn.y); c=mix(c,m8*vec3(.66,.69,.62)*(1.+.5*mdL),dq*.80); } /* 泥：実写の泥を、土の低い所から。境は同じ実写の濃淡で崩す */\n")
n += nao('js/terrain.js', 'pud=(r==3||r==2||r==5)&&gMd<.5?0.:smoothstep(.56-.12*gMd,.70-.16*gMd,vn(vW.xz*(.23-.09*gMd)+4.)+mic*.05)*(gMd>.5?smoothstep(wy+1.,wy+.4,y):smoothstep(wy+3.2,wy+2.1,y))*(1.-k)*(1.-pv)*smoothstep(.97,.99,wn.y);', 'pud=gMd>.5?smoothstep(.50,.60,vn(vW.xz*.085+4.)*.8+mdL*.26+.09)*smoothstep(wy+.75,wy+.25,y)*(1.-k)*(1.-.55*pv)*smoothstep(.980,.994,wn.y):(r==3||r==2||r==5)?0.:smoothstep(.56,.70,vn(vW.xz*.23+4.)+mic*.05)*smoothstep(wy+3.2,wy+2.1,y)*(1.-k)*(1.-pv)*smoothstep(.97,.99,wn.y);')
n += nao('js/terrain.js', 'gE=vec3(0.); if(r==3){ float cr=', 'gE=vec3(0.); if(gMd>.5&&pud>.05){ float p8=smoothstep(.30,.62,pud), f8=.03+.60*pow(1.-clamp(dot(normalize(cameraPosition-vW),vec3(0.,1.,0.)),0.,1.),5.); f8*=.45+.55*smoothstep(.25,.75,vn(vW.xz*vec2(.045,.12)+31.)*.7+vn(vW.xz*vec2(.31,.7)+7.)*.3); diffuseColor.rgb*=1.-.62*p8; gE=SKYL*vec3(.34,.40,.38)*f8*p8*mix(.45,1.,gA); } /* 溺れ都の水たまり：空を映す */ if(r==3){ float cr=')
n += nao('js/flora.js', 'vec3 gc=vCo.rgb*(.88+.24*vn(vFogW.xz*160.+vFogW.y*130.)*step(vT.z,14.));', 'vec3 gc=vCo.rgb*(.88+.24*vn(vFogW.xz*160.+vFogW.y*130.)*step(vT.z,14.)); gc=myIro(gc,vFogW);')
n += nao('js/nohara.js', 'vec3 gc=vCo.rgb; diffuseColor.rgb=gc;', 'vec3 gc=myIro(vCo.rgb,vFogW); diffuseColor.rgb=gc;')
n += nao('js/litter.js', "'diffuseColor.rgb=vCo*(.82+.36*vn(", "'diffuseColor.rgb=myIro(vCo,vFogW)*(.82+.36*vn(")
print('つながっている', '当てた', n)
