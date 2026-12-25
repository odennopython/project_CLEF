# 水から出ている石・木の、水の線：細い泡の縁と、その上の濡れた暗い帯。python3 migiwa.py <js>
import sys
T=len(sys.argv)>2;p=sys.argv[1]+'/engine.js';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:80],s.count(a)); s=s.replace(a,b)
i=s.index("float wetLine(float y){");j=s.index("\n",i)
s=s[:j]+"\n// 水ぎわ：x＝泡の縁（太さ 1〜8cm、細かく途切れ、ゆっくり上下する）、y＝濡れた暗い帯（水の上 45cm まで、上の端は不揃い）。wy は wetLine の値（その場の水面の高さ。水の無い所は -99）\nvec2 migiwa(vec3 w,vec3 n,float wy,float px){ float h=w.y-wy; if(h>.8||h<-.3) return vec2(0.); float u=(abs(n.x)>abs(n.z)?w.z:w.x)+w.y*.2, q=uAir.x*31., b=(vn(vec2(u*1.3,q*.7))-.5)*.05+(vn(vec2(u*4.1,q*1.1+7.))-.5)*.03, d=h-.01-b, sd=1.-smoothstep(.75,.95,n.y); return vec2(smoothstep(-.012-px,.006,d)*(1.-smoothstep(.006+.026*vn(vec2(u*3.7,q*.6+2.)),.020+px+.070*vn(vec2(u*1.9,q*.4)),d))*smoothstep(.34,.56,vn(vec2(u*1.7+3.,q*.5))*.5+vn(vec2(u*9.,h*30.+q*.9))*.3+vn(vec2(u*27.,h*70.-q*1.3))*.2)*sd/(1.+px*4.),(1.-smoothstep(.10,.30+.30*vn(vec2(u*.9,5.)),d))*sd); }"+s[j:]
a=",gSn);`)"; assert s.count(a)==3,s.count(a)
P=s.split(a); add=lambda n,g:",gSn); { vec2 mg=migiwa(vFogW,"+n+",wy,length(fwidth(vFogW))*.5); diffuseColor.rgb*=1.-.45*mg.y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.80,.76),mg.x*.78); "+g+"}`)"
s=P[0]+a+P[1]+add("up3","")+P[2]+add("wN","gR=mix(gR,.8,mg.x); ")+P[3]
if T:
    s=s.replace(",wy,length(fwidth(vFogW))*.5);",",wy,length(fwidth(vFogW))*.5)*uNa;").replace('export const G = { ','export const G = { uNa: { value: 1 }, ',1).replace('uniform vec2 uWet;','uniform vec2 uWet; uniform float uNa;',1)
i=s.index('uGa: { value: new THREE.Vector4() },'); s=s[:i]+'uNg: { value: 1 }, /* カメラの所の波：0＝溜まり水、1＝海 */ '+s[i:]
i=s.index('uniform vec2 uWet;'); s=s[:i]+'uniform float uNg; '+s[i:]
a='*sd/(1.+px*4.),(1.'; assert s.count(a)==1; s=s.replace(a,'*sd*uNg/(1.+px*4.),(1.')
open(p,'w').write(s)
q=sys.argv[1]+'/world.js'; w=open(q).read(); a='G.uWet.value.set(this.tide, ry);'; assert w.count(a)==1; w=w.replace(a,a+' G.uNg.value = this.nami9(c.x, c.z);'); open(q,'w').write(w); print('できた 水ぎわの石')
