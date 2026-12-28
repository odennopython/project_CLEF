# 地面の絵の貼り方（docs/61）：斜面は二方向から貼って混ぜる／凹凸を均さない
import sys
D=sys.argv[1]
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
R('terrain.js',[
("dx*3.,dy*3.).rg","dx*1.25,dy*1.25).rg",4),
("c=mix(c1,c,t); n=mix(n1,n,t); } } }`)","""c=mix(c1,c,t); n=mix(n1,n,t); } } }
        // 三方向のうち、効いている面だけから貼って混ぜる。一方向だけだと、45度あたりで絵が何倍にも伸びて流れる。凹凸は世界の向きに直してから、最後に使う面（gFP：0 上、1 東西、2 南北）の成分へ移す
        vec3 gP9,gDX,gDY,gBW; int gFP; void layT(float a,float b,float t,float l,float cut,out vec3 c,out vec3 n){ c=vec3(0.); vec3 w9=vec3(0.); float ro=0., gb=0.;
          for(int i=0;i<3;i++){ float w=gBW[i]; if(w<.004) continue; vec3 ci,ni; vec2 q; if(i==1){ q=gP9.xz; gX=gDX.xz; gY=gDY.xz; } else if(i==0){ q=gP9.zy+vec2(0.,31.); gX=gDX.zy; gY=gDY.zy; } else { q=gP9.xy+vec2(57.,0.); gX=gDX.xy; gY=gDY.xy; } lay2(q,a,b,t,l,cut,ci,ni); vec2 e=ni.rg*2.-1.; c+=ci*w; ro+=ni.b*w; gb+=gB*w; w9+=(i==1?vec3(e.x,0.,-e.y):i==0?vec3(0.,e.y,e.x):vec3(e.x,e.y,0.))*w; }
          vec2 o=gFP==0?vec2(w9.x,-w9.z):gFP==1?vec2(w9.z,w9.y):w9.xy; n=vec3(o*.5+.5,ro); gB=gb; }`)"""),
("bool lowOn=g<.995","gP9=vW; gDX=dX; gDY=dY; gFP=st?(zs?1:2):0; gBW=pow(abs(wg),vec3(5.)); gBW/=gBW.x+gBW.y+gBW.z; gBW=max(gBW-.10,vec3(0.)); gBW/=gBW.x+gBW.y+gBW.z; bool lowOn=g<.995"),
("lay2(nq,.27,.0729,bt,","layT(.27,.0729,bt,",3),
("lay2(nq,.31,.0837,bt,","layT(.31,.0837,bt,"),
("lay2(uk,s,.06,cd==1?0.:smoothstep(55.,80.,dist),ck,.25,cc,nn);","if(cd==1) lay2(uk,s,.06,0.,ck,.25,cc,nn); else { gFP=k>.5?(px?1:2):gFP; layT(s,.06,smoothstep(55.,80.,dist),ck,.25,cc,nn); gX=px?dX.zy:dX.xy; gY=px?dY.zy:dY.xy; }"),
("vec2 d=(tn.rg*2.-1.)*mix(2.,.11,pud)","vec2 d=(tn.rg*2.-1.)*mix(2.5,.11,pud)"),
])
R('world.js',[("  update(p, cam, dt, t) {\n","  layers() { return layerStat(); }\n  update(p, cam, dt, t) {\n")])
R('engine.js',[("export const layerStat = () => ({","export const layerStat = () => ({ 足もと: [...LS.half].filter(k => layD(k) < NEARL).join(), ")])
