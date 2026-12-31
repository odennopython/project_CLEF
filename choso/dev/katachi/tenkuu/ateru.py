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
nao(O, "if(vZb.w>.4&&vZb.w<.6){ /* 葦：", "if(vZb.w>.4&&vZb.w<.6){ if(vZb.z>.02&&vZb.z<.045){ /* 太束：筋は束の流れに沿う。y がまわりの位置 */ m8=vec3(vZb.y*3.2,0.,dot(vLp,vec3(.45,.75,.45))); g4=n9d(m8*vec3(9.,9.,.4)); b4=n9d(m8*vec3(26.,26.,.9)); g=g4.x; b=b4.x; wa=smoothstep(.10,.0,abs(g-.47))*fi; gG=vec3(0.); } /* 葦：") # 太束の筋（ashi.mjs の NAGA）
nao(O, "gG+=(t4.yzw*vec3(1.15,1.15,.05)*.34+u4.yzw*vec3(3.1,3.1,.12)*.10);", "if(vZb.z>.045) gG+=(t4.yzw*vec3(1.15,1.15,.05)*.34+u4.yzw*vec3(3.1,3.1,.12)*.10);")
nao(O, "gG+=v4.yzw*vec3(12.,12.,.55)*.022*f4;", "if(vZb.z>.045) gG+=v4.yzw*vec3(12.,12.,.55)*.022*f4;")
nao(O, "if(vZb.x<1.5&&vZb.x>.5){ float h=zb.z;", "if(vZb.x>5.5&&vZb.x<6.5&&zb.w>.2&&zb.w<.3){ /* 奉納の耳：紐の長さの分だけ、風で揺れる */ float w9=dot(position.xz,vec2(2.3,3.1)), g9=.35+.65*smoothstep(-.2,1.,sin(t8*.37-position.x*.12)); transformed.xz+=zb.z*g9*.13*vec2(sin(t8*2.1+w9),cos(t8*1.7+w9*1.3)); } if(vZb.x<1.5&&vZb.x>.5){ float h=zb.z;") # 奉納の耳（ashi_ookii.js の _mimi）
nao(O, "gH=sin(atan(vLp.x*7.,vLp.z*7.)*8.)*.001;", "gH=sin(atan(vLp.x*7.,vLp.z*7.)*8.)*.001; if(vZb.w>.2&&vZb.w<.3){ /* 奉納の耳：貝でなく、なめらかな蜜蝋。古い物は煤ける */ c8=mix(vec3(.74,.67,.54),vec3(.50,.42,.31),smoothstep(.35,.75,n1*.4+n2*.6)*.8)*(.88+.2*n3); gRo=.92; gH=0.; }") # 奉納の耳の蝋
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
