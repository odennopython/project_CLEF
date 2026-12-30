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
nao(O, "gRo=.90; gMe=0.; if(vZb.w>.99){", "gRo=.90; gMe=0.; if(vZb.w>.4&&vZb.w<.6){ /* 葦：同じ縦の目で、枯れた藁の色。束の奥は暗く、所々が黒く朽ちる */ c8=mix(vec3(.088,.074,.050),vec3(.285,.245,.165),g*.6+n4*.4)*(.60+.7*b)*(1.-.55*wa); c8=mix(c8,c8*vec3(.42,.40,.38),smoothstep(.50,.72,n1*.6+n2*.4)*.6); { /* 太束の中の、細い束の溝：離れても束に見える */ vec4 t4=n9d(m8*vec3(1.15,1.15,.05)), u4=n9d(m8*vec3(3.1,3.1,.12)); c8*=.40+.95*smoothstep(.28,.58,t4.x*.62+u4.x*.38); gG+=(t4.yzw*vec3(1.15,1.15,.05)*.34+u4.yzw*vec3(3.1,3.1,.12)*.10); float f4=1.-smoothstep(16.,46.,d8); if(f4>.01){ /* 近くでは、茎の一本ずつ */ vec4 v4=n9d(m8*vec3(12.,12.,.55)); c8*=mix(1.,.50+1.05*smoothstep(.30,.66,v4.x),f4); gG+=v4.yzw*vec3(12.,12.,.55)*.022*f4; } } } if(vZb.w>.99){") # 葦（ashi_ookii.js）
nao('js/kib_oku.js', '["te",-2146.9,1013.1,1.1,1.62,"ashi",2],', '') if '-2146.9,1013.1' in (D / 'js/kib_oku.js').read_text() else None  # 葦の石の手を退ける（チーフの決め）
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
