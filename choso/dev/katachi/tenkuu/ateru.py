#!/usr/bin/env python3
"""天空の都を本体につなぐ当て布。使い方：ateru.py <js の入った所（組み立て前の choso/dev の写し）>
決まった文字列を一度だけ置き換える。見つからない・二つ以上ある時は止まる。中身の説明は js/tenkuu/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1]); F = {}
def nao(f, a, b, n=1):
    s = F.get(f) or (D / f).read_text()
    if s.count(a) == 0 and s.count(b) == n: return  # もう本体に入っている
    if s.count(a) != n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f] = s.replace(a, b)
# ここまでの当て布は、すべて本体（claude/new-game の r65 の後）に入った。新しい直しだけを、この下へ足す
E = 'js/engine.js'; G = 'js/game.js'
O = 'js/ookina.js'
nao(O, "if(vZb.w>.4&&vZb.w<.6){ /* 葦：", "if(vZb.w>.4&&vZb.w<.6){ if(vZb.z>.02&&vZb.z<.045){ /* 太束：筋は束の流れに沿う。y がまわりの位置 */ m8=vec3(vZb.y*3.2,0.,dot(vLp,vec3(.45,.75,.45))); g4=n9d(m8*vec3(9.,9.,.4)); b4=n9d(m8*vec3(26.,26.,.9)); g=g4.x; b=b4.x; wa=smoothstep(.10,.0,abs(g-.47))*fi; { /* 茎の凹凸：画面の傾きから、流れに沿った筋の高さで面を起こす */ float h9=g*.10; vec3 x9=dFdx(vFogW), y9=dFdy(vFogW), n9=normalize(cross(x9,y9)), r1=cross(y9,n9), r2=cross(n9,x9); float e9=dot(x9,r1); gG=clamp((r1*dFdx(h9)+r2*dFdy(h9))/(abs(e9)>1e-7?e9:1e-7),-1.4,1.4)*(1.-smoothstep(6.,22.,d8)); } } /* 葦：") # 太束の筋（ashi.mjs の NAGA）
nao(O, "gG+=(t4.yzw*vec3(1.15,1.15,.05)*.34+u4.yzw*vec3(3.1,3.1,.12)*.10);", "if(vZb.z>.045) gG+=(t4.yzw*vec3(1.15,1.15,.05)*.34+u4.yzw*vec3(3.1,3.1,.12)*.10);")
nao(O, "gG+=v4.yzw*vec3(12.,12.,.55)*.022*f4;", "if(vZb.z>.045) gG+=v4.yzw*vec3(12.,12.,.55)*.022*f4;")
nao(O, "if(vZb.x<1.5&&vZb.x>.5){ float h=zb.z;", "if(zb.w>.2&&zb.w<.3&&abs(modelMatrix[3].x+2060.)+abs(modelMatrix[3].y)<.5){ /* 葦の格子に吊る鐘と紙：紐の長さの分だけ、風で揺れる（ashi_ookii.js の _tsuru） */ float w9=dot(position.xz,vec2(2.3,3.1)), g9=.35+.65*smoothstep(-.2,1.,sin(t8*.37-position.x*.12)); transformed.xz+=zb.z*g9*.12*vec2(sin(t8*2.1+w9),cos(t8*1.7+w9*1.3)); } if(vZb.x<1.5&&vZb.x>.5){ float h=zb.z;")
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
