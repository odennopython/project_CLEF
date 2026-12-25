# 斜面の材と絵の向きが、三角の一枚ごとに飛ぶのを直す（束24）。python3 men_b.py <js>
import sys,pathlib,re
F="uniform highp sampler2DArray tC,tN,tR; uniform vec2 uO; float gR,gA; vec3 gN,gE;"
FN="""uniform highp usampler2D hT; vec2 hq9; /* ますの目（0.5m。細かい目の無い所は 2m）の一つずつの本当の傾きを、隣のますへなめらかにつないだ向き。焼いた法線は頂点の両どなりで均すので、一ますで落ちる崖では傾きが半分に出る。三角ごとの向き（dFdx）は、辺で材が飛ぶ */ vec3 men9(vec2 p){ vec2 q,z,f; ivec2 t=fAt(p,q); float h[9], sc; if(t.x<0){ vec2 g=clamp((p+2559.)*.5,vec2(0.),vec2(2557.99)); ivec2 B=ivec2(g); f=g-vec2(B); for(int k=0;k<9;k++) h[k]=float(texelFetch(hT,B+ivec2(k%3,k/3),0).r); sc=.25; } else { vec2 g=q-.5, o=p-q*.5; ivec2 B=ivec2(floor(g)); f=g-vec2(B); if(B.x<0&&fAt(p-vec2(16.,0.),z).x<0) f.x=1.; if(B.x>62&&fAt(p+vec2(16.,0.),z).x<0) f.x=0.; if(B.y<0&&fAt(p-vec2(0.,16.),z).x<0) f.y=1.; if(B.y>62&&fAt(p+vec2(0.,16.),z).x<0) f.y=0.; for(int k=0;k<9;k++){ ivec2 i=B+ivec2(k%3,k/3), c=clamp(i,ivec2(0),ivec2(64)), u=t+c; if(i!=c){ ivec2 v=fAt(o+vec2(i)*.5,z); if(v.x>=0) u=v+ivec2(z+.5); } h[k]=float(texelFetch(hF,u,0).r); } sc=1.; } vec2 v=vec2(0.); float m=0.; sc*=2.*640./65535.; /* 向きは傾きの平均、急さは一枚ずつの急さの平均（平均した傾きの急さだと、谷や尾根で左右が打ち消し合い、崖が緩く出て落ち葉が登る） */ for(int k=0;k<4;k++){ int a=(k&1)+(k>>1)*3; vec2 d1=vec2(h[a+1]-h[a],h[a+3]-h[a])*sc+vDn.xy, d2=vec2(h[a+4]-h[a+3],h[a+4]-h[a+1])*sc+vDn.xy; float w=((k&1)==1?f.x:1.-f.x)*((k>>1)==1?f.y:1.-f.y)*.5; v+=(d1+d2)*w; m+=(length(d1)+length(d2))*w; } v*=m/max(length(v),1e-4); return normalize(vec3(-v.x,1.,-v.y)); } /* vDn：段と溝の傾き */ """
OLD="gnY=gn.y; float ga=smoothstep(.80,.68,gn.y)*max(smoothstep(.06,.18,wn.y-gn.y),smoothstep(.70,.60,gn.y)*smoothstep(.80,.45,dot(normalize(wn.xz+1e-4),normalize(gn.xz+1e-4))));"
NEW="gnY=gn.y; hq9=wn.xz; float ga=0.; if(wn.y<.95){ vec3 gs=men9(vW.xz); vec2 hf=normalize(gn.xz+1e-4), hw=normalize(wn.xz+1e-4); hq9=mix(normalize(gs.xz+1e-4),hf,smoothstep(.95,.82,gn.y)); /* 絵を東西・南北のどちらから貼るかは、実際の面で */ float gf=smoothstep(.74,.55,gs.y)*smoothstep(.85,.70,gn.y); /* 岩と土を分ける急さは、なめらかな gs で決める。急な岩の面だけは、絵を貼る向きを実際の面に合わせる（合わせないと横に伸びる。岩の稜で向きが替わるのは自然） */ gs.xz=normalize(mix(normalize(gs.xz+1e-4),hf,gf)+1e-4)*length(gs.xz); ga=max(smoothstep(.80,.68,gs.y)*max(smoothstep(.06,.18,wn.y-gs.y),smoothstep(.70,.60,gs.y)*smoothstep(.80,.45,dot(hw,normalize(gs.xz+1e-4)))),gf*smoothstep(.95,.80,dot(hw,hf))); gn=gs; }"
L=[
(F,F+" "+FN),
(OLD,NEW),
("実際の面の向きを使う */","実際の地面の傾きを、なめらかにつないで使う */"),
# 崖の足もとで岩の色が届いた緩い面：横から貼ると伸びるので、岩の絵を上から貼る
("float wz9=abs(wn.x)/(abs(wn.x)+abs(wn.z)+1e-3)","float wz9=abs(hq9.x)*1.05/(abs(hq9.x)*1.05+abs(hq9.y)+1e-3)"),
("bool px=wz9>.5;","bool px=wz9>.5, ut=cd!=1&&gnY>.82;"),
("vec2 uk=px?vW.zy:vW.xy; float s=.17; gX=px?dX.zy:dX.xy; gY=px?dY.zy:dY.xy;","vec2 uk=ut?vW.xz:px?vW.zy:vW.xy; float s=.17; gX=ut?dX.xz:px?dX.zy:dX.xy; gY=ut?dY.xz:px?dY.zy:dY.xy;"),
("if(cd!=1&&xz9<.97){","if(cd!=1&&xz9<.97&&!ut){"),
("vec2 q=(cl?(px?vW.zy:vW.xy):vW.xz)*ds, ex=(cl?(px?dX.zy:dX.xy):dX.xz)*ds, ey=(cl?(px?dY.zy:dY.xy):dY.xz)*ds;","bool cy=cl&&!ut; vec2 q=(cy?(px?vW.zy:vW.xy):vW.xz)*ds, ex=(cy?(px?dX.zy:dX.xy):dX.xz)*ds, ey=(cy?(px?dY.zy:dY.xy):dY.xz)*ds;"),
("*k*smoothstep(0.,.5,xz9);","*k*smoothstep(0.,.5,xz9)*float(!ut);"),
("gN=(k>.5||st)?","gN=(!ut&&(k>.5||st))?"),
]
if __name__=='__main__':
    p=pathlib.Path(sys.argv[1])/'terrain.js'; s=p.read_text()
    for a,b in L:
        if s.count(a)!=1: sys.exit(f'{s.count(a)} 個 {a[:80]}')
        s=s.replace(a,b)
    p.write_text(s); print('できた 面')
