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
nao(O, "wa=smoothstep(.10,.0,abs(g-.47))*fi; gG=vec3(0.); }", "wa=smoothstep(.10,.0,abs(g-.47))*fi; { /* 茎の凹凸：画面の傾きから、流れに沿った筋の高さで面を起こす */ float h9=g*.10; vec3 x9=dFdx(vFogW), y9=dFdy(vFogW), n9=normalize(cross(x9,y9)), r1=cross(y9,n9), r2=cross(n9,x9); float e9=dot(x9,r1); gG=clamp((r1*dFdx(h9)+r2*dFdy(h9))/(abs(e9)>1e-7?e9:1e-7),-1.4,1.4)*(1.-smoothstep(6.,22.,d8)); } }") # 太束の茎の凹凸
nao(O, "if(vZb.x>5.5&&vZb.x<6.5&&zb.w>.2&&zb.w<.3){ /* 奉納の耳：紐の長さの分だけ、風で揺れる */", "if(zb.w>.2&&zb.w<.3&&abs(modelMatrix[3].x+2060.)+abs(modelMatrix[3].y)<.5){ /* 葦の格子に吊る鐘と紙：紐の長さの分だけ、風で揺れる（ashi_ookii.js の _tsuru） */")
nao(O, "/* 奉納の耳：貝でなく、なめらかな蜜蝋。古い物は煤ける */", "/* 告解の紙（葦の格子）：貝でなく、蝋を引いた紙。古い物は煤ける */")
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
