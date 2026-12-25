# 地面の絵を貼る向きの替わり目（岩の縦の線・横の線・砂の丸い水玉）と、砂と岩の境をつなぐ。python3 sakai_ban.py <js>
import sys,pathlib
L=[
# 粒：境を決める細かい揺らぎ（2〜4cm。遠くは 16cm の目へ移る）。-.5〜.5
("vec2 nq=wn.y>.72?vW.xz:abs(wn.x)>abs(wn.z)?vW.zy+vec2(0.,31.):vW.xy+vec2(57.,0.); float mac=vn(nq*.045)*.6+vn(nq*.17)*.4, mic=vn(nq*1.7), big=",
 "/* 絵を上から貼るか横から貼るか、横は東西か南北か。前は画素ごとに片方へ決め、境が刃物で切ったように出ていた。境では細かい粒（tsu）で混ざり合わせ、明るさのむら（mac・mic）は続けてつなぐ */ float tsu; { float p9=max(length(dFdx(-vViewPosition)),length(dFdy(-vViewPosition))), a9=smoothstep(.010,.035,p9), s9=0.; if(a9<1.) s9+=(1.-a9)*(vn(vW.xz*29.)+vn(vW.zy*43.+3.)+vn(vW.xy*37.+9.)); if(a9>0.) s9+=a9*(vn(vW.xz*6.3)+vn(vW.zy*7.1+3.)+vn(vW.xy*6.7+9.)); tsu=clamp((s9/3.-.5)*2.6,-.5,.5); } /* 三つの面で測って足すので、どの向きの斜面でも縦に伸びない */ float wz9=abs(wn.x)/(abs(wn.x)+abs(wn.z)+1e-3), t9=smoothstep(.62,.82,wn.y), x9=smoothstep(.35,.65,wz9); bool ue9=wn.y+tsu*.16>.72, zs=wz9+tsu*.30>.5; /* 岩でない材だけが使う */ vec2 nq=ue9?vW.xz:zs?vW.zy+vec2(0.,31.):vW.xy+vec2(57.,0.); float mac=0., mic=0.; if(t9>0.){ mac+=t9*(vn(vW.xz*.045)*.6+vn(vW.xz*.17)*.4); mic+=t9*vn(vW.xz*1.7); } if(t9<1.){ vec2 a9=vW.zy+vec2(0.,31.), b9=vW.xy+vec2(57.,0.); if(x9>0.){ float w9=(1.-t9)*x9; mac+=w9*(vn(a9*.045)*.6+vn(a9*.17)*.4); mic+=w9*vn(a9*1.7); } if(x9<1.){ float w9=(1.-t9)*(1.-x9); mac+=w9*(vn(b9*.045)*.6+vn(b9*.17)*.4); mic+=w9*vn(b9*1.7); } } float big="),
("bool st=wn.y<=.72, zs=abs(wn.x)>abs(wn.z);","bool st=!ue9;"),
("float wx=abs(wn.x)/(abs(wn.x)+abs(wn.z)+1e-3); bool px=wx+(mic-.5)*.25>.5;","bool px=wz9>.5; float xz9=abs(2.*x9-1.); /* xz9：東西と南北の替わり目で 0 */"),
# 岩：東西から貼った絵と南北から貼った絵を、替わり目では両方読んで、明るい所どうしを継ぐ
("lay2(uk,s,.06,cd==1?0.:smoothstep(55.,80.,dist),ck,.25,cc,nn);","lay2(uk,s,.06,cd==1?0.:smoothstep(55.,80.,dist),ck,.25,cc,nn); vec3 c4=vec3(0.); float wq=0.; if(cd!=1&&xz9<.97){ vec2 u2=px?vW.xy:vW.zy, sX=gX, sY=gY; gX=px?dX.xy:dX.zy; gY=px?dY.xy:dY.zy; gK=vn(u2*.09+3.)*.7+vn(u2*.027)*.3; vec3 c3,n3; lay2(u2,s,.06,smoothstep(55.,80.,dist),ck,.25,c3,n3); wq=px?1.-x9:x9; wq=smoothstep(.22,.78,wq+clamp(dot(c3-cc,vec3(.3,.6,.1))*6.,-.6,.6)*4.*wq*(1.-wq)); cc=mix(cc,c3,wq); nn=mix(nn,n3,wq); nn.r=mix(.5,nn.r,xz9); c4=textureGrad(tC,vec3(u2.yx*.029+.3,ck),gX.yx*.029,gY.yx*.029).rgb; gX=sX; gY=sY; }"),
("gX.yx*.029,gY.yx*.029).rgb; cc=mix(cc,cc*c2*3.6,","gX.yx*.029,gY.yx*.029).rgb; c2=mix(c2,c4,wq); cc=mix(cc,cc*c2*3.6,"),
("float nw=(1.-smoothstep(8.,20.,dist))*k;","float nw=(1.-smoothstep(8.,20.,dist))*k*smoothstep(0.,.5,xz9);"),
("bool cl=k>.5, ro=pv>.5;","bool cl=k>.5, ro=pv>.5; if(cl) dw*=smoothstep(0.,.5,xz9);"),
# 砂や土の流れの筋：向きは45度ごとにそろえてある。前は向きの替わり目が丸い島になって出ていた。替わり目では筋を消す
("vec2 dir8(vec2 n){","float ten8(vec2 n){ float a=atan(n.y,n.x)/.7854; return smoothstep(0.,.34,1.-2.*abs(a-floor(a+.5))); } /* dir8 の向きの替わり目で 0 */ vec2 dir8(vec2 n){"),
("vec2 n8=dir8(nh+(vn(vW.xz*2.3)-.5)*vec2(-nh.y,nh.x)*.5);","vec2 n8=dir8(nh); float e8=ten8(nh);"),
("rill=r1*.6+r2*.4,","rill=mix(.5,r1*.6+r2*.4,e8),"),("bp=smoothstep(.48,.72,vn(vec2(u*.16+5.,y*.55))),","bp=smoothstep(.48,.72,vn(vec2(u*.16+5.,y*.55)))*e8,"),
("b2=vn(vec2(y*.9-u*.05,11.)),","b2=mix(.5,vn(vec2(y*.9-u*.05,11.)),e8),"),
("float dl=1.9+1.3*vn(vec2(u*.30,2.))+.35*vn(vec2(u*1.1,5.))+","r1=mix(.5,r1,e8); r2=mix(.5,r2,e8); float dl=1.9+1.3*mix(.5,vn(vec2(u*.30,2.)),e8)+.35*mix(.5,vn(vec2(u*1.1,5.)),e8)+"),
("*.35*bp*fi)*sw; }","*.35*bp*fi)*sw*e8; }"),
("dir8(normalize(wn.xz+1e-5)+(mic-.5)*.4*vec2(-wn.z,wn.x)/max(length(wn.xz),1e-4))","dir8(normalize(wn.xz+1e-5))"),
("float sl=cw*smoothstep(.93,.80,wg.y)","float sl=ten8(wn.xz)*cw*smoothstep(.93,.80,wg.y)"),
("ch=(1.-smoothstep(.0,.075,a))*rv; hh-=","ch=(1.-smoothstep(.0,.075,a))*rv*ten8(wn.xz); hh-="),
("vec2 d=(tn.rg*2.-1.)*mix(2.,.11,pud)","if(st&&k<=.5) tn.r=mix(.5,tn.r,smoothstep(0.,.6,xz9)); /* 横の向きの替わり目で、凹凸の左右が裏返らないように */ vec2 d=(tn.rg*2.-1.)*mix(2.,.11,pud)"),
# 砂と岩：重みを、岩の絵の明るさ（くぼみ＝暗い）と粒で選ぶ
("k=clamp(k+(dot(cc,vec3(.3,.6,.1))*8.-1.)*k*(1.-k)*1.2,0.,1.); /* 雪は岩の暗い窪みに残る */ c=mix(c,cc,k); tn=mix(tn,nn,k); }",
 "k=clamp(k+(dot(cc,vec3(.3,.6,.1))*8.-1.)*k*(1.-k)*1.2,0.,1.); /* 雪は岩の暗い窪みに残る */ float k9=k; if(r!=5&&k>.02&&k<.98){ /* 砂や土は、岩の暗いくぼみから先に溜まる */ float h9=dot(cc,vec3(.3,.6,.1))/max(dot(textureLod(tC,vec3(uk*s,ck),7.).rgb*TK[r],vec3(.3,.6,.1)),.004)-1., z9=4.*k*(1.-k); k9=smoothstep(.22,.78,k+(clamp(h9,-.8,.8)*.55+tsu*.55)*z9); } c=mix(c,cc,k9); tn=mix(tn,nn,k9); }"),
]
p=pathlib.Path(sys.argv[1])/'terrain.js'; s=p.read_text()
for a,b in L:
    n=2 if a.startswith('dir8(normalize') else 1
    if s.count(a)!=n: sys.exit(f'{s.count(a)} 個 {a[:80]}')
    s=s.replace(a,b)
p.write_text(s); print('できた 境')
