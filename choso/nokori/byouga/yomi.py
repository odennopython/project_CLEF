# ② 壁の走査の材にも細かい目 ③ 足もとの地面に高さ。yose.py の後に当てる。python3 yomi.py <js>
import sys
d=sys.argv[1]
def ed(f,L):
    p=f'{d}/{f}';s=open(p).read()
    for a,b,n in L:
        assert s.count(a)==n,(f,a[:80],s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
ed('engine.js',[
 ("export const G = { ","export const G = { uTaka: { value: 1 }, ",1),
 ("uniform float uKa;","uniform float uKa,uTaka;",1),
 ("float v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l3)/max(dot(textureLod(tC,vec3(q,dl),8.).rgb,l3),.01); kc*=mix(1.,clamp(v,.82,1.2),dw*.4); vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*.55*soil;",
  "float nr=1.-smoothstep(4.,9.,dist), v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l3)/max(dot(textureLod(tC,vec3(q,dl),mix(8.,6.,nr)).rgb,l3),.01); kc*=mix(1.,clamp(v,mix(.82,.55,nr),mix(1.2,1.5,nr))/mix(1.,.988,nr),dw*mix(.4,.8,nr)); vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*mix(.55*soil,.9,nr);",1)])
ed('terrain.js',[
 ("vec3 dX=uKa*dFdx(","vec3 pE=normalize(cameraPosition-vW); pE=wn-pE/max(dot(pE,wn),.28); gP=vec3(0.,0.,uTaka*(1.-smoothstep(9.,14.,dist))); vec3 dX=uKa*dFdx(",1),
 ("vec2 gX,gY; float gK,gB;","vec2 gX,gY,gQ=vec2(0.); vec3 gP=vec3(0.); float gK,gB; // gP：目の筋が、深さ1mごとに絵の上をずれる向き。z は効き",1),
 # 高さ：絵の明るい所を高い所とみなし、目の筋を下へ8歩たどって、当たった所の絵を読む（深さ5cm）
 ("ob=sin(vec2(3.,7.)*(i+1.))*.5+.5; vec3 a=","ob=sin(vec2(3.,7.)*(i+1.))*.5+.5; if(gP.z>.01){ vec3 q3=vec3(.3,.6,.1); vec2 o=f>.5?ob:oa, h=gP.xy*.05*s; float mu=.5/max(dot(textureLod(tC,vec3(uv,l),10.).rgb,q3),.004), lo=max(0.,log2(1024.*min(length(dx),length(dy)))+.7), t=-.125*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), p=1.; for(int j=0;j<9;j++){ t+=.125; float d=1.-min(1.,dot(textureLod(tC,vec3(uv+o+h*(t-.5),l),lo).rgb,q3)*mu); if(t>=d){ t-=.125*(t-d)/max(t-d+p,1e-3); break; } p=d-t; } gQ=gP.xy*.05*(clamp(t,0.,1.)-.5)*gP.z; uv+=gQ*s; } vec3 a=",1),
 ("float g=smoothstep(pr.x,pr.x+pr.y,y+mac*1.6-.8)","gP.xy=st?(zs?pE.zy:pE.xy):pE.xz; float g=smoothstep(pr.x,pr.x+pr.y,y+mac*1.6-.8)",1),
 ("if(k>.004&&pv<.995){ vec2 uk=px?vW.zy:vW.xy;","if(k>.004&&pv<.995){ gP.xy=px?pE.zy:pE.xy; vec2 uk=px?vW.zy:vW.xy;",1),
 ("if(pv>.004){ gX=dX.xz; gY=dY.xz;","if(pv>.004){ gP.xy=pE.xz; gX=dX.xz; gY=dY.xz;",1),
 ("vec2 q=(cl?(px?vW.zy:vW.xy):vW.xz)*ds,","vec2 q=((cl?(px?vW.zy:vW.xy):vW.xz)+gQ)*ds,",1)])
