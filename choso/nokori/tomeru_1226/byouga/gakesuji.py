# 崖の水と塩の筋。ぼけた灰色の帯が、途中で始まり途中で切れて、煙に見えていた。筋は地層の棚の下の縁から始まり、下へ細く薄れ、縁は岩の凹凸で欠ける。色は塗らず、岩の色の濡れと、その脇の細い塩の殻で見せる。python3 gakesuji.py <js> [T]
import sys,pathlib
D=pathlib.Path(sys.argv[1]); T=len(sys.argv)>2
def ed(f,L):
    p=D/f; s=p.read_text()
    for a,b in L:
        if s.count(a)!=1: sys.exit(f'{f} {s.count(a)} 個 {a[:80]}')
        s=s.replace(a,b)
    p.write_text(s)
s=(D/'engine.js').read_text(); i=s.index("  float ub=u+(vn(vec2(w.y*.21+u*.07,k+3.))"); j=s.index("o=vec3(sign(e)*j,bk,sa); return a; }",i); old=s[i:j]
new="""  float bk=0., sa=0.; { /* 水の筋：棚の下の縁（t=1）から始まる。dn は縁からの下がり（0〜1 で約 11.5m） */ float dn=1.-t, q2=u/2.3+h21(vec2(k,31.))*7., i2=floor(q2), d2=mod(i2,256.), ln=.16+.70*h21(vec2(d2,k+61.)); if(dn<ln&&h21(vec2(d2,k+60.))<.62){
      float ho=dn/ln, wd=mix(.17,.02,ho)*(.55+.9*h21(vec2(d2,k+63.))), e2=abs((fract(q2)-.30-.40*h21(vec2(d2,k+62.)))*2.3-(vn(vec2(w.y*.55,d2*3.+k))-.5)*.34)+(vn(vec2(u*6.5,w.y*2.1))-.5)*.15*(.4+ho)+(vn(vec2(u*17.,w.y*6.3))-.5)*.07, m2=px*.8+.018, gp=smoothstep(.40,.58,vn(vec2(u*.075,k*9.+2.)))/(1.+px*5.)*(1.-smoothstep(.55,1.,ho)), wa=1.-smoothstep(wd-m2,wd+m2,e2);
      bk=wa*gp; sa=(1.-smoothstep(wd+.035-m2,wd+.075+m2,e2))*(1.-wa)*gp*smoothstep(34.,5.,w.y)*smoothstep(.35,.65,vn(vec2(u*9.,w.y*3.))); } }
  a*=mix(vec3(1.),vec3(.40,.40,.41),bk*.9); """
if T: new=new+"if(uSj<.5){ bk=sa=0.; "+old.replace("float ub","float ub",1).replace(", bk=smoothstep",", bk0=smoothstep").replace("bk*.85","bk0*.85").replace("float sa=","sa=").replace("(1.-bk)","(1.-bk0)")+" bk=bk0; } "
L=[(old,new)]
c0="diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.55,.50)*(.7+.5*st),o.z*v*.45);"; c1="diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+vec3(.05,.047,.042),o.z*v*.6);"
t0="c=mix(c,vec3(.58,.55,.50)*(.7+.5*mic),o.z*k*.5);"; t1="c=mix(c,c*1.7+vec3(.05,.047,.042),o.z*k*.6);"
if T:
    c1="if(uSj>.5) "+c1+" else "+c0; t1="if(uSj>.5) "+t1+" else "+t0
    L+=[("export const G = { ","export const G = { uSj: { value: 1 }, "),("export const ATMOS = /* glsl */`","export const ATMOS = /* glsl */`uniform float uSj;")]
ed('engine.js',L+[(c0,c1)]); ed('terrain.js',[(t0,t1)]); print('できた 筋')
