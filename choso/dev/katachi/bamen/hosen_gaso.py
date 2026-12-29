#!/usr/bin/env python3
"""画素で法線の向きを測るための組み立てに変える（docs/81 §13）：hosen_gaso.py <組み立てた形>（写しに使う事。all.js を書き換える）
地面：世界の x の 1m ごとの帯で、効かせる物を一つに絞る（0 全部、1 土台の絵だけ、2 近くの細かい目だけ、3 遠くの大きなむらだけ、4 足もとの割れ目だけ）。部品：0 全部、1 近くの細かい目だけ
画には、赤＝世界の法線 x、緑＝世界の法線 z、青＝その絵の明るさ、を描く"""
import sys; p=sys.argv[1]+'/js/all.js'; s=open(p).read()
def r(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:90]); s=s.replace(a,b)
B='int(mod(floor(vFogW.x),5.))'; LUM='dot(%s.rgb,vec3(.33))'
r("tn.rg+=(textureGrad(tN,vec3(q,dl),ex,ey).rg-.5)*dw*","if(S9==2){ tn.rg=vec2(.5); L9="+LUM%"textureGrad(tC,vec3(q,dl),ex,ey)"+"; } if(S9==0||S9==2) tn.rg+=(textureGrad(tN,vec3(q,dl),ex,ey).rg-.5)*(S9==2?1.:dw)*")
r("vec2 nf=vec2(0.); if(fa>.01){","vec2 nf=vec2(0.); if(S9==3){ float fl=k>.5?float(CK[r]):g>.45?lc:ll; vec2 fx=dX.xz, fy=dY.xz; tn.rg=vec2(.5); nf=(textureGrad(tN,vec3(nq*.33,fl),fx*.33,fy*.33).rg*2.-1.); L9="+LUM%"textureGrad(tC,vec3(nq*.33,fl),fx*.33,fy*.33)"+"; } if(S9==0&&fa>.01){")
r("if(near>.01&&!st&&k<.6){","if(S9==4){ gN=wn; } if((S9==0||S9==4)&&near>.01&&!st&&k<.6){")
i=s.index("vec2 dn=textureGrad(tN,vec3(q*1.83,fl)"); s=s[:i]+"if(S9==4) L9="+LUM%"textureGrad(tC,vec3(q*1.83,fl),dX.xz*1.83,dY.xz*1.83)"+"; "+s[i:]
r("vec3 vW=vFogW; float dist=distance(vW,cameraPosition), fa=","S9="+B+"; L9=-1.; vec3 vW=vFogW; float dist=distance(vW,cameraPosition), fa=")
r("gN=normalize(gN-G);","if(S9==0) gN=normalize(gN-G);"); r("if(nl<b0) gN=normalize(gN+SUN*(b0-nl));","if(S9==0&&nl<b0) gN=normalize(gN+SUN*(b0-nl));")
# 測る帯では、貼る絵を石畳（4 番。明暗と凹凸の結びつきが一番強い）に替える。向きは式の性質なので、絵には依らない
r("gP9=vW; gDX=dX;","if(S9==1){ ll=l2=lc=4.; } gP9=vW; gDX=dX;")
r('c=mix(c,cc,lowOn?g:1.); tn=mix(tn,nn,lowOn?g:1.); }','c=mix(c,cc,lowOn?g:1.); tn=mix(tn,nn,lowOn?g:1.); } vec3 tn1=tn; if(S9==1){ L9=dot(c,vec3(1.)); }')
r('gR=clamp(tn.b*mix(1.,.42,wet),.05,1.);','if(S9==1&&pv<.02&&k<.02) tn=tn1; else if(S9==1) L9=-1.; gR=clamp(tn.b*mix(1.,.42,wet),.05,1.);')
i=s.index("vec2 q=(cl?(px?vW.zy:vW.xy):vW.xz)*ds"); s=s[:i]+"if(S9==2) dl=4.; "+s[i:]
r("float fl=k>.5?float(CK[r]):g>.45?lc:ll; vec2 fx=dX.xz, fy=dY.xz;","float fl=4.; vec2 fx=dX.xz, fy=dY.xz;")
i=s.index("float v=dot(textureGrad(tC,vec3(q*1.83,fl)"); s=s[:i]+"if(S9==4) fl=4.; "+s[i:]
O='reflectedLight.directDiffuse=reflectedLight.directSpecular=reflectedLight.indirectDiffuse=reflectedLight.indirectSpecular=vec3(0.); { vec3 n9=(vec4(normal,0.)*viewMatrix).xyz; totalEmissiveRadiance=vec3(n9.x*.35+.4,n9.z*.35+.4,(L9<0.?dot(diffuseColor.rgb,vec3(.4)):L9*.6)+.1); }'
r("reflectedLight.indirectSpecular*=gA;","reflectedLight.indirectSpecular*=gA;"+O)
# 部品（三方向・画像の座標）：帯 1・3 は近くの細かい目だけ、2・4 は絵だけ
K="reflectedLight.directDiffuse*=mix(.72,1.,vAO);"; print('部品の口',s.count(K)); s=s.replace(K,K+O)
s=s.replace("float gR,gSn; vec3 gNm;","float gR,gSn; int S9=0; float L9=-1.; vec3 gNm;")
s=s.replace("varying mat3 vNM; float gR,gSn;`","varying mat3 vNM; float gR,gSn; float L9=-1.;`")
s=s.replace("float dw=(1.-smoothstep(4.,9.,dist))*step(m0.w,.5)*step(-1.5,m2.w);","S9="+B+"; float dw=(1.-smoothstep(4.,9.,dist))*step(m0.w,.5)*step(-1.5,m2.w); if(S9==1||S9==3){ dn=vec3(0.); dw=1.; } else if(S9!=0) dw=0.;")
s=s.replace("vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*1.;","vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*1.; if(S9==1||S9==3) L9="+LUM%"textureGrad(tC,vec3(q,dl),dx,dy)"+";")
s=s.replace("vec3 dn=vec3(0.); float dw=1.-smoothstep(5.,16.,dist);","S9="+B+"; vec3 dn=vec3(0.); float dw=1.-smoothstep(5.,16.,dist); if(S9==1||S9==3) nm=vec2(0.); else if(S9!=0) dw=0.;")
s=s.replace("vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*.55*soil;","vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*.55*soil; if(S9==1||S9==3){ e*=2.; L9="+LUM%"textureGrad(tC,vec3(q,dl),dx,dy)"+"; }")
n=s.count("float ds=max(m2.y,m0.y*2.6),dl=m2.x;"); print('部品 三方向の細かい目',n); s=s.replace("float ds=max(m2.y,m0.y*2.6),dl=m2.x;","float ds=max(m2.y,m0.y*2.6),dl=m2.x; if(S9==1||S9==3) dl=4.;")
n=s.count("float ds=m2.y,dl=m2.x;"); print('部品 画像の座標の細かい目',n); s=s.replace("float ds=m2.y,dl=m2.x;","float ds=m2.y,dl=m2.x; if(S9==1||S9==3) dl=4.;")
r("gNm=normalize(vNM*(oN+dn*nb)+mat3(viewMatrix)*dv);","gNm=normalize(vNM*(oN+dn*nb)+mat3(viewMatrix)*dv); if(S9==1||S9==3) gNm=normalize(mat3(viewMatrix)*(vec3(0.,1.,0.)+dv)); /* 段の角の形を抜いて、細かい目の分だけ */")
r("+mat3(viewMatrix)*dn);","+mat3(viewMatrix)*dn); if(S9==1||S9==3) gNm=normalize(mat3(viewMatrix)*(vec3(0.,1.,0.)+dn));")
h="uniform highp sampler2DArray tC,tN,tR;"; print('宣言',s.count("vec3 gP9,gDX,gDY,gBW; int gFP;")); s=s.replace("vec3 gP9,gDX,gDY,gBW; int gFP;","int S9; float L9; vec3 gP9,gDX,gDY,gBW; int gFP;",1)
open(p,'w').write(s)
