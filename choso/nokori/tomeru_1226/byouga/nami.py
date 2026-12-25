# 水面の波：値の揺らぎ4段（一番長い 1.8m の波の傾きが主で、映り込みが丸い塊になる）を、長さ 5m〜12cm の波14本の重ねへ。python3 nami.py <js> [切り替え口]
import sys
p=sys.argv[1]+'/world.js';s=open(p).read();T=len(sys.argv)>2
def r(a,b):
    global s
    assert s.count(a)==1,(a[:80],s.count(a)); s=s.replace(a,b)
r("      void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; bool inn=","""      // 波の傾き：長さを 0.76 倍ずつ縮めた14本。山はとがり、谷は平ら（exp(sin-1)）。前の波の傾きの分だけ場所をずらすので、短い波は長い波の背に寄る。画の2画素より短い波は描かず、傾きのばらつき（z）として返す。向きは風のまわりに散り、短いほど広く散る。波の山は横にも途切れる（長い筋が並ぶと、筆の跡に見える）
      vec3 nami(vec2 p,float px){ vec2 g=vec2(0.); float k=1.26, z=0., ga=smoothstep(.30,.70,vn(p*.045+t*.03)*.65+vn(p*.13-t*.05)*.35); if(px<.35) p+=(vec2(vn(p*.7+t*.10),vn(p*.7+vec2(19.,7.)-t*.08))-.5)*.42+(vec2(vn(p*2.3-t*.16),vn(p*2.3+vec2(5.,31.)+t*.13))-.5)*.13*(1.-smoothstep(.08,.35,px)); /* 山の線を曲げる。まっすぐな波だけだと、織り目に見える */ for(int i=0;i<14;i++){ float f=float(i), L=6.2832/k, a=2.2+(fract(f*.618)*2.-1.)*(.5+f*.115), v=smoothstep(2.2,5.5,L/px), s=(i<5?.085:mix(.045,.125,ga)); vec2 d=vec2(cos(a),sin(a)); z+=s*s*.092*(1.-v*v); if(v>0.){ float x=dot(p,d)*k+t*sqrt(9.8*k)*(.85-f*.03)+f*4.7, e=exp(sin(x)-1.)*cos(x)*s*v*(.8+.65*sin(dot(p,vec2(-d.y,d.x))*k*.31+x*.13+f*1.9)); g+=d*e; p+=d*e*1.6/k; } k*=1.315; } return vec3(g,z); }
      void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 fx=dFdx(w.xz), fz=dFdy(w.xz); bool inn=""")
old="vec3 n=vec3(0.,1.,0.); if(D<900.){ float e=.06+D*.004; vec2 p=w.xz*.55; float a=wv(p),b=wv(p+vec2(e,0.)),c=wv(p+vec2(0.,e)); float am=mix(.55,.20,max(arena,basin*.6))*smoothstep(.0,.5,dep+.05)/(1.+D*.012); n=normalize(vec3((a-b)/e*am,1.,(a-c)/e*am)); }"
new="float am=mix(1.,.40,max(arena,basin*.6))*smoothstep(.0,.5,dep+.05), va=0.; { vec3 g=nami(w.xz,max(length(fx),length(fz))); g.xy*=am; va=g.z*am*am; n=normalize(vec3(-g.x,1.,-g.y)); }"
if T: r(old,"vec3 n=vec3(0.,1.,0.); float va=0.; if(uNa<.5){ "+old[len("vec3 n=vec3(0.,1.,0.); "):]+" } else { "+new.replace(", va=0.; {",";{",1)+" }"); r("uniform float t,arena,basin;","uniform float t,arena,basin,uNa;"); r("arena: { value: 0 }, basin: { value: 0 }, ...THREE.UniformsUtils","arena: { value: 0 }, basin: { value: 0 }, uNa: G.uNa, ...THREE.UniformsUtils")
else: r(old,"vec3 n=vec3(0.,1.,0.); "+new)
# 描かなかった短い波の分だけ、映り込みを上へ寄せ、日の照り返しの道を広く弱くする
r("vec3 r=reflect(-V,n); r.y=abs(r.y); vec3 sk=atmos(r);","vec3 r=reflect(-V,n); r.y=abs(r.y); r=normalize(r+vec3(0.,sqrt(va)*.9,0.)); vec3 sk=atmos(r);")
r("(vec3(9.,5.8,3.3)*pow(gl,420.)*1.2+vec3(1.4,.9,.5)*pow(gl,40.)*.35)*cs;","(vec3(9.,5.8,3.3)*pow(gl,420./(1.+1680.*va))*1.2/(1.+1680.*va)*(1.+8.*sqrt(va))+vec3(1.4,.9,.5)*pow(gl,40./(1.+160.*va))*.35/(1.+80.*va))*cs;")
if T==False: r("      float wv(vec2 p){ return vn(p+vec2(t*.5,t*.2))*.5+vn(p*2.3-vec2(t*.6,-t*.3))*.27+vn(p*5.1+vec2(-t*.7,t*.9))*.14+vn(p*11.+t)*.06; }\n","")
open(p,'w').write(s)
if T:
    p=sys.argv[1]+'/engine.js';s=open(p).read();r("export const G = { ","export const G = { uNa: { value: 1 }, ");open(p,'w').write(s)
