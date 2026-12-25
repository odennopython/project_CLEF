# 地面の凹凸の戻し。shikaku2.py の後に当てる。python3 jimen.py <js> [T]
#  1) 凹凸の絵を、画素の3倍の幅で均して読み、そのぶん強くする（読む回数は同じ。細かい揺れを増やさずに起伏が見える）
#  2) 凹凸で面が日の裏へ回り過ぎないよう、日の当たりに下限を付ける（泥に黒い斑が出るのを止める）
import sys,pathlib,re
D=pathlib.Path(sys.argv[1]); T=len(sys.argv)>2; p=D/'terrain.js'; s=p.read_text()
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'入れる所が {s.count(a)} 個 {a[:80]}')
    s=s.replace(a,b)
nb='uNb' if T else '3.'
r('n.rg=mix(textureGrad(tN,vec3(uv+oa,l),dx,dy).rg,textureGrad(tN,vec3(uv+ob,l),dx,dy).rg,w);',f'n.rg=mix(textureGrad(tN,vec3(uv+oa,l),dx*{nb},dy*{nb}).rg,textureGrad(tN,vec3(uv+ob,l),dx*{nb},dy*{nb}).rg,w); /* 凹凸は3画素の幅で均して読む。細かいままだと、強くした時にちらつく */')
r('void lay(vec2 uv,float s,float l,float cut',('uniform float uNb,uHou; uniform vec4 uJi; ' if T else '')+'void lay(vec2 uv,float s,float l,float cut')
old="vec2 d=(tn.rg*2.-1.)*mix(.9,.05,pud)/((1.+dist*.018)*(1.+max(length(dX.xz),length(dY.xz))*18.))+nf;"
new="gR=clamp(sqrt(gR*gR+.12*(1.-pud)*(1.-1./(1.+max(length(dX.xz),length(dY.xz))*90.))),.05,1.); vec2 d=(tn.rg*2.-1.)*mix(2.,.11,pud)/(1.+dist*.010)+nf;"
if T: new="float hn=.9/((1.+dist*.018)*(1.+max(length(dX.xz),length(dY.xz))*18.)); if(uHou<0.){ hn=0.; nf=vec2(0.); } if(uHou>0.){ hn=uHou/(1.+dist*.010); gR=clamp(sqrt(gR*gR+.12*(1.-pud)*(1.-1./(1.+max(length(dX.xz),length(dY.xz))*90.))),.05,1.); } vec2 d=(tn.rg*2.-1.)*mix(1.,.055,pud)*hn+nf;"
r(old,new); bk='uJi.x' if T else '.4'
S='float b0=max(dot(wn,SUN),0.)*%s, nl=dot(gN,SUN); if(nl<b0) gN=normalize(gN+SUN*(b0-nl));'%bk
M='if(gWt>.35&&!st&&k<.6&&pv<.5){ float hw=smoothstep(.35,.75,gWt)*(1.-g*.7)*(1.-pv), hm=smoothstep(.40,.66,vn(vW.xz*.83+9.)*.55+vn(vW.xz*3.7)*.25+(1.-namiato(vW.xz))*.30); hm=max(hm*(1.-smoothstep(.02,.10,fpx)*.5),pud); gFm=mix(1.,hm,hw); gR=max(gR,mix(gR,mix(.52,.24,hm),hw)); }'
if T: M='if(uJi.z>.5) '+M
r('// 火口の底の熾き','/* 日の当たりの下限 */ { '+S+' }\n        // 火口の底の熾き')
a='reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.1));'
b='{ float hw=smoothstep(.35,.75,gWt); vec3 s0=min(reflectedLight.directSpecular,vec3(1.1)), s1=reflectedLight.directSpecular*mix(KFM,.9,gFm); s1/=1.+dot(s1,vec3(.3,.6,.1))/%s; reflectedLight.directSpecular=mix(s0,s1,hw); }'.replace('KFM','uJi.w' if T else '.3')%('uJi.y' if T else 'CAP')
if len(sys.argv)>3 or T: r(a,('if(uJi.y<=0.) '+a+' else '+b) if T else b.replace('CAP',sys.argv[3] if len(sys.argv)>3 else '.7'))
if T:
    r('totalEmissiveRadiance+=gE;','totalEmissiveRadiance+=gE;')
    f=D/'engine.js'; t=f.read_text(); t=t.replace('export const G = { ','export const G = { uNb: { value: 3 }, uHou: { value: 2 }, uJi: { value: new THREE.Vector4(.65, .7, 1, 0) }, ',1); f.write_text(t)
p.write_text(s); print('できた 地面')
