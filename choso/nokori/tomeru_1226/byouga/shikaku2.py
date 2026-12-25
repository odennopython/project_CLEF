# 続き：足跡と波の跡の凹凸を、画面の隣の画素との差（2×2画素で一つの向き＝縁が階段になる）でなく、地面の上の傾きを直に求めて起こす。python3 shikaku2.py <js> [T]
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'terrain.js'; s=p.read_text(); T=len(sys.argv)>2
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'入れる所が {s.count(a)} 個 {a[:70]}')
    s=s.replace(a,b)
# 傾きの入れ物
r('float near=1.-smoothstep(7.,13.,dist), hh=crH,','vec2 gH=vec2(0.); /* 地面の上の傾き（足跡・波の跡） */ float near=1.-smoothstep(7.,13.,dist), hh=crH,')
# 足跡：同じ一歩の中で、横と縦に少しずらした所の深さとの差
r('vec2 dir8(vec2 n){','float vn(vec2 p); float fumi(vec2 u){ float s=min(length((u-vec2(.006,.05))/vec2(.052,.098)),length((u-vec2(.0,-.092))/vec2(.038,.048))), a=1.-smoothstep(.72,1.05,s); return -.022*a+.007*smoothstep(1.35,1.05,s)*(1.-a); } float namiato(vec2 q){ float w=sin(dot(q,vec2(.93,.37))*17.+vn(q*.55)*9.+vn(q*1.9)*2.2)*.5+.5; return w*w; }\n        vec2 dir8(vec2 n){')
a='hh+=(-.022*pr2+.007*rim)*(r==5?1.8:1.);'
b='{ float e=max(.0015,fpx*.5), a=(r==5?1.8:1.)*w8; vec2 gu=vec2(fumi(u+vec2(e,0.))-fumi(u-vec2(e,0.)),fumi(u+vec2(0.,e))-fumi(u-vec2(0.,e)))/(2.*e); gu.x*=row>.5?1.:-1.; gH+=gu*rm*a*near*(1.-.92*pud)/(1.+fpx*fpx*7000.); }'
r(a, ('if(uYon==8.) %s else %s'%(a,b)) if T else b)
# 波の跡
a='hb+=wv2*.016*sh*md*fl2;'
b='{ float e=max(.004,fpx*.5); gH+=vec2(namiato(q+vec2(e,0.))-namiato(q-vec2(e,0.)),namiato(q+vec2(0.,e))-namiato(q-vec2(0.,e)))/(2.*e)*.016*sh*md*fl2; }'
r(a, ('if(uYon==8.) %s else %s'%(a,b)) if T else b)
r('vec3 G=(hx*R1+hz*R2)/dt;','vec3 G=(hx*R1+hz*R2)/dt; G+=vec3(gH.x,0.,gH.y)-wn*dot(wn.xz,gH);')
if T:
    r('vec3 G=(hx*R1+hz*R2)/dt;','if(uYon==1.) gH=vec2(0.); if(uYon==2.) hx=hz=0.; if(uYon==3.){ hx=hz=0.; gH=vec2(0.); } vec3 G=(hx*R1+hz*R2)/dt;')
    f=pathlib.Path(sys.argv[1])/'engine.js'; t=f.read_text(); t=t.replace('export const G = { ','export const G = { uYon: { value: 0 }, ',1).replace('uniform vec2 uWet;','uniform vec2 uWet; uniform float uYon;',1); f.write_text(t)
p.write_text(s); print('できた2')
