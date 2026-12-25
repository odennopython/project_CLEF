# 小さな四角い点を消す。python3 shikaku.py <js の置き場> [T：試し用の切り替え uAto・uIta を付ける]
#  1) 地面の足跡（terrain.js）：向きを場所ごとに続けて変え、原点から測った座標（約2300m）を回していたので、1m で数百 m ずれ、足跡でなく画素ごとの砂嵐になっていた。向きを一帯ごとに一つに決める
#  2) 仕掛けの板の床（mech/base.js）：板の番号（1〜数百）を面の中で補間した値のまま乱数の種にしていた。丸めの差で種が変わり、2×2画素ごとに別の板の絵の、いちばん粗い段を読んでいた。番号は補間しない
import sys,pathlib
d=pathlib.Path(sys.argv[1]); T=len(sys.argv)>2 and sys.argv[2]=='T'
def rep(f,prs):
    p=d/f; s=p.read_text()
    for a,b in prs:
        if s.count(a)!=1: sys.exit(f'{f}：入れる所が {s.count(a)} 個 {a[:60]}')
        s=s.replace(a,b)
    p.write_text(s)
old='float an=vn(q*.05)*6.283; mat2 rm=mat2(cos(an),sin(an),-sin(an),cos(an)); vec2 p=rm*q/vec2(.34,.72);'
new='/* 向きは一帯に一つ（続けて変えると、原点から遠い所では足跡が砂嵐になる）。帯の境では浅くして消す */ float n8=vn(q*.05)*9., e8=fract(n8), w8=smoothstep(.02,.09,min(e8,1.-e8)), an=floor(n8)*2.4; mat2 rm=mat2(cos(an),sin(an),-sin(an),cos(an)); vec2 p=rm*q/vec2(.34,.72);'
if T: new=new.replace('an=floor(n8)*2.4;','an=floor(n8)*2.4; if(uAto<.5){ w8=1.; an=vn(q*.05)*6.283; }')
rep('terrain.js',[(old,new),('rim=smoothstep(1.35,1.05,sh)*(1.-pr2); hh+=','rim=smoothstep(1.35,1.05,sh)*(1.-pr2); pr2*=w8; rim*=w8; hh+=')])
rep('mech/base.js',[
 ("attribute vec3 bu; varying vec3 vB;'), 'vOP=position*sc*scl;', 'vOP=position*sc*scl; vB=bu;'","attribute vec3 bu; varying vec3 vB; flat varying float vId;'), 'vOP=position*sc*scl;', 'vOP=position*sc*scl; vB=bu; vId=bu.z;'"),
 ("'#include <common>\\nvarying vec3 vB;'","'#include <common>\\nvarying vec3 vB; flat varying float vId; /* 板の番号。補間すると丸めの差で乱数の種が変わり、小さな黒い四角になる */'"),
 ("float iH=fract(sin(vB.z*12.9898)*43758.5453)","float iH=fract(sin(%s*12.9898)*43758.5453)"%('(uIta<.5?vB.z:vId)' if T else 'vId')),
 ("diffuseColor.rgb*=vB.z>0.?","diffuseColor.rgb*=vId>0.?")])
if T: rep('engine.js',[('export const G = { ','export const G = { uAto: { value: 1 }, uIta: { value: 1 }, '),('uniform vec2 uWet;','uniform vec2 uWet; uniform float uAto,uIta;')])
print('できた')
