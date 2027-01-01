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
# 平らに積んだ石（溺れ都の大聖堂。zb.w が .9）：円い塔の目地の式を、平らな壁にも使う。都がいちど沈んだ跡（泥の帯と塩の線）も
nao(O, "float R9=length(vLp.xz), al=atan(vLp.z,vLp.x), ue9=step(.75,abs(oN.y)), row=ue9>.5?floor((R9-5.)/.95):floor(vLp.y/.74), v9=ue9>.5?fract((R9-5.)/.95):fract(vLp.y/.74), nb9=ue9>.5?34.:22.+6.*fract(row*.618), u9=al/6.2832*nb9+fract(row*.381)*.9+(a-.5)*.05, uf=fract(u9), h9=fract(sin((floor(u9)+row*17.)*12.9898)*43758.5453), bw9=6.2832*R9/nb9,", "bool hr9=vZb.w>.7, yo9=abs(oN.x)>abs(oN.z); float R9=hr9?vLp.z+5.:length(vLp.xz), al=hr9?(yo9?vLp.z:vLp.x):atan(vLp.z,vLp.x), ue9=step(.75,abs(oN.y)), row=ue9>.5?floor((R9-5.)/.95):floor(vLp.y/.74), v9=ue9>.5?fract((R9-5.)/.95):fract(vLp.y/.74), nb9=ue9>.5?34.:22.+6.*fract(row*.618), u9=(hr9?(ue9>.5?vLp.x:al)/1.62:al/6.2832*nb9)+fract(row*.381)*.9+(a-.5)*.05, uf=fract(u9), h9=fract(sin((floor(u9)+row*17.)*12.9898)*43758.5453), bw9=hr9?1.62:6.2832*R9/nb9,")
nao(O, "me9=smoothstep(.075,.020,ed9)*(.35+.65*fi); c8*=(.72+.56*h9)*mix(1.,.30,me9); vec3 ra=normalize(vec3(vLp.x,0.,vLp.z)+1e-4),", "me9=smoothstep(.075,.020,ed9)*(hr9?fi:.35+.65*fi); c8*=(hr9?mix(1.,.72+.56*h9,.25+.75*fi):.72+.56*h9)*mix(1.,.30,me9); vec3 ra=hr9?(ue9>.5?vec3(0.,0.,1.):yo9?vec3(1.,0.,0.):vec3(0.,0.,-1.)):normalize(vec3(vLp.x,0.,vLp.z)+1e-4),")
nao(O, "vec3(0.,v9<.5?1.:-1.,0.))*s8*.9; } }", "vec3(0.,v9<.5?1.:-1.,0.))*s8*.9; if(hr9){ float y9=vLp.y+(n2-.5)*.7+(nb-.5)*.5; c8=mix(c8,c8*vec3(.40,.41,.35),smoothstep(3.5,2.9,y9)*.85); c8=mix(c8,vec3(.30,.295,.27)*(.8+.4*n3),smoothstep(.42,.0,abs(y9-3.55))*smoothstep(.35,.6,n4*.5+n2*.5)*.55); /* 昔の水面：塔の高い所の線（61m）。下は藻と泥で黒く、上は晒されて白い */ float y8=vLp.y-61.+(n1-.5)*1.6+(na-.5)*.9; c8*=mix(vec3(.62,.63,.56),vec3(1.34,1.30,1.20),smoothstep(-.3,.3,y8)); c8=mix(c8,vec3(.46,.45,.41)*(.8+.4*n3),smoothstep(.75,.15,abs(y8+.2))*.75); } } }")
M = 'js/mejirushi.js' # 大聖堂が見えている間は、主の青い柱を消す（葦・塩と同じ表へ一行）
nao(M, "export const MEJIRUSHI = {\n", "export const MEJIRUSHI = {\n  boss_oto_mizukagami: { o: W => W.oboreDou, k: 'hon', x: -72, z: 171, soko: 210, ue: 309, tooi: 900 },\n")
B = 'js/kibutsu.js' # 風の輪の浮く石：玉の並びから、風に剥がされた地面の欠片へ（docs/122。数も命令も同じ）
nao(B, '    const ishi = (w, N, r, t) => { for (let i = 0; i < N && n < 120; i++) { const u = i / N, h = 2.4 + u * (w.h - 7) + sin(T * .5 + i * 2.1) * .5, a = u * 9.4 + T * (.16 + .05 * (i % 3)), R = r + sin(i * 4.7) * 1.1, k = .42 + .62 * abs(sin(i * 12.99)); M.compose(v.set(w.x + sin(a) * R, w.y + h, w.z + cos(a) * R), Q.setFromEuler(E.set(T * .13 + i, i * 2 + T * .1, i * 1.3)), s.setScalar(k)); this.fu.setMatrixAt(n++, M); } };\n', '    /* 風に持ち上げられた地面の欠片：根もとに剥がれた板が寝て、上ほど小さく、輪が広がる。同じ大きさの丸い石を等しく並べると、宙に浮く玉に見えた（docs/122） */\n    const ishi = (w, N, r, t) => { for (let i = 0; i < N && n < 120; i++) { const e = abs(sin(i * 12.99 + w.x)), ne = i < N * .25; if (ne) { const a = i * 2.3 + w.z, k = .46 + .3 * e; M.compose(v.set(w.x + sin(a) * (r - 1.2), w.y + .12, w.z + cos(a) * (r - 1.2)), Q.setFromEuler(E.set(.30 * cos(a), a, -.30 * sin(a))), s.set(k * 1.3, k * .22, k)); this.fu.setMatrixAt(n++, M); continue; }\n      const u = (i - N * .25 + e * .8) / (N * .78), h = 2.6 + u ** 1.5 * (w.h - 7) + sin(T * .5 + i * 2.1) * .5, a = i * 2.4 + T * (.20 + .22 * u), R = r * (.62 + .55 * u) + sin(i * 4.7) * .9, k = (.72 - .50 * u) * (.55 + .75 * e); M.compose(v.set(w.x + sin(a) * R, w.y + h, w.z + cos(a) * R), Q.setFromEuler(E.set(.5 * sin(T * .7 + i), a + i, .55 + .35 * sin(T * .5 + i * 1.3))), s.set(k * 1.45, k * .42, k * .9)); this.fu.setMatrixAt(n++, M); } };\n')
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
