# 地面の材の境：0.5m の目の番号を、一番近い目で切らず、四隅の割合から移り変わらせる。境は砂粒・草の根の大きさで不揃いに。python3 sakai.py <js>
import sys
p=sys.argv[1]+'/terrain.js';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
r("int cd=0; float wf=0.;","int cd=0, cB=0; float wB=0., wf=0.; /* cd：ここの材の番号、cB・wB：境の向こうの材とその割合（0〜.5） */")
# 四角い揺らぎ（11cm の升）をやめ、なめらかな揺らぎだけで輪郭を曲げる
r("ivec2 t=fAt(vW.xz+(vec2(h21(floor(vW.xz*9.)),h21(floor(vW.xz*9.)+7.))-.5)*.35+vec2(","ivec2 t=fAt(vW.xz+vec2(")
r("cd=int(mod(texelFetch(gF,ivec3(t+ivec2(q+.5),1),0).r*255.+.5,64.)); int c0=cd;","""ivec2 qi=ivec2(min(q,vec2(63.9999))); vec2 qf=q-vec2(qi); vec4 rc=vec4(texelFetch(gF,ivec3(t+qi,1),0).r,texelFetch(gF,ivec3(t+qi+ivec2(1,0),1),0).r,texelFetch(gF,ivec3(t+qi+ivec2(0,1),1),0).r,texelFetch(gF,ivec3(t+qi+1,1),0).r); ivec4 cc4=ivec4(mod(rc*255.+.5,64.)); cd=cB=cc4.x; float pf=max(length(dFdx(-vViewPosition)),length(dFdy(-vViewPosition))); if(any(notEqual(cc4,cc4.xxxx))){ /* 四隅が同じ所（ほとんど）は、ここで終わり */ qf=clamp(qf+(vec2(vn(vW.xz*9.7),vn(vW.xz*9.7+23.))-.5)*3.6*qf*(1.-qf),0.,1.); vec4 bw=vec4((1.-qf.x)*(1.-qf.y),qf.x*(1.-qf.y),(1.-qf.x)*qf.y,qf.x*qf.y); float wA=0., w2=0.; for(int i=0;i<4;i++){ float w=dot(bw,vec4(equal(cc4,ivec4(cc4[i])))); if(w>wA){ wA=w; cd=cc4[i]; } } for(int i=0;i<4;i++) if(cc4[i]!=cd){ float w=dot(bw,vec4(equal(cc4,ivec4(cc4[i])))); if(w>w2){ w2=w; cB=cc4[i]; } }
          if(w2>.02){ int hi=max(cd,cB), lo1=min(cd,cB); float gn=vn(vW.xz*7.3)*.45+mix(vn(vW.xz*19.)*.33+vn(vW.xz*47.)*.22,.275,smoothstep(.012,.05,pf)), bH=smoothstep(.10,.90,(cd==hi?wA:w2)/(wA+w2)+(gn-.5)*.9); cd=bH>.5?hi:lo1; cB=bH>.5?lo1:hi; wB=min(bH,1.-bH); } else cB=cd; }
          int c0=cd;""")
r("/* 道・庭・畑の縁が落ちる面は、石積みで受けてある */","if(cd!=c0){ cB=cd; wB=0.; } /* 道・庭・畑の縁が落ちる面は、石積みで受けてある */")
r("const vec4 PR[7]=${v4(PR)};","const vec4 PR[7]=${v4(PR)}; vec4 cdM(int c,float mic){ return c==1?vec4(.8,.76,.68,${L('mud')}.):c==2?vec4(mix(vec3(1.02,.94,.80),vec3(.80,.74,.64),smoothstep(.35,.65,mic)),${L('mud')}.):c==3?vec4(.72,.68,.58,${L('mud')}.):c==4?vec4(.72,.60,.46,${L('peat')}.):c==5?vec4(.50,.50,.42,${L('mud')}.):c==8?vec4(1.05,.94,.82,${L('salt')}.):c==9?vec4(.75,.74,.76,${L('blacksand')}.):c==11?vec4(vec3(6.1,5.6,4.7)*mix(.86,1.1,mic),${L('blacksand')}.):vec4(.92,.80,.66,${L('mud')}.); } // 番号ごとの色と材（下の cd の並びと同じ）\n       ")
r("        if(cd>0){ lw=0.; l2=0.; k=0.; g=0.;","        float cw=1.-2.*wB, bl=0., g0=g, k0b=k; vec4 m0=lw>.5?vec4(t2,l2):vec4(tl,ll); bool pl=lw<.02||lw>.98; if(cd==0) g4.a*=cw;\n        if(cd>0){ lw=0.; l2=0.; k=0.; g=0.;")
r("tl=vec3(.50,.50,.42); wf=max(wf,.62); }","tl=vec3(.50,.50,.42); }")
r("        float rd=smoothstep(.40,.8,g4.a+(mic-.5)*.5-.10)","""        // 境：向こうの材を、割合 wB で重ねる。cw は、番号ごとの細工（波の跡・畝・足跡）を境で消すための重み
        wf=max(wf,.62*(cd==5?1.-wB:cB==5?wB:0.)); if(wB>.004){ float k7=1.-led*.9; g=mix(g,cB==6?1.:cB==7?led:cB==0?g0:0.,wB); if(cd==6||cd==7||cB==6||cB==7) g=.25+.6*g; /* この後の濃淡の継ぎ（.3〜.7）で、境が細くならないように */ if(cB==7) k=mix(k,k7,wB); else if(cd==7) k=mix(k,cB==0?k0b:0.,wB); if(cB!=6&&cB!=7&&(cB!=0||pl)){ vec4 mb=cB==0?m0:cdM(cB,mic); if(cd==6||cd==7){ ll=mb.w; tl=mb.rgb; } else if(cd!=0||pl){ if(lw>.5){ ll=l2; tl=t2; } l2=mb.w; t2=mb.rgb; lw=wB; bl=1.; } } }
        float rd=smoothstep(.40,.8,g4.a+(mic-.5)*.5-.10)""")
r("if(r==0) lw=mix(lw,1.,hiS); vec3 lm=vec3(.33); float lo2=smoothstep(.2,.8,lw*1.5-.25+(.30-dot(c,lm))*2.2*(1.-abs(lw*2.-1.))); if(r==0) c*=mix(1.,.62,smoothstep(.0,.7,lw)); c=mix(c,cc,lo2); tn=mix(tn,nn,lo2); if(r==0) tn.b*=mix(1.,.62,lo2); }",
  "bool r0=r==0&&bl<.5; if(r0) lw=mix(lw,1.,hiS); vec3 lm=vec3(.33); float lo2=bl>.5?lw:smoothstep(.2,.8,lw*1.5-.25+(.30-dot(c,lm))*2.2*(1.-abs(lw*2.-1.))); if(r0) c*=mix(1.,.62,smoothstep(.0,.7,lw)); c=mix(c,cc,lo2); tn=mix(tn,nn,lo2); if(r0) tn.b*=mix(1.,.62,lo2); }")
r("float sw=smoothstep(.90,.72,wn.y);","float sw=smoothstep(.90,.72,wn.y)*cw;")
r("(cd==3||cd==11||r==5||r==3?0.:1.)*(1.-smoothstep(.35,.8,pv)), px4","(cd==3||cd==11||r==5||r==3?0.:1.)*(cB==3||cB==11?cw:1.)*(1.-smoothstep(.35,.8,pv)), px4")
r("(cd==11||cd==3||r==3||r==5?0.:1.); if(mo>.01)","(cd==11||cd==3||r==3||r==5?0.:1.)*(cB==11||cB==3?cw:1.); if(mo>.01)")
r("*(cd==0?1.:cd==3||cd==10?.15:.4)*","*mix(cd==0?1.:cd==3||cd==10?.15:.4,cB==0?1.:cB==3||cB==10?.15:.4,wB)*")
# 濡れ：色と照りを一緒に薄れさせる
r("if(cd>0){ pud=max(pud*step(2.5,float(cd)),","pud*=cB==1||cB==2?cw:1.; if(cd>0){ pud=max(pud*step(2.5,float(cd)),")
r("wet=max(wet,wf*(1.-k*.5)); }","wet=max(wet,wf*(1.-k*.5)*mix(.8,1.,cB==0?cw:1.)); }")
r("if(pud>.5) gR=.07;","gR=mix(gR,.07,smoothstep(.25,.75,pud));")
r("hh+=fu*.05; diffuseColor.rgb*=.72+.4*fu; bare=0.; }","hh+=fu*.05*cw; diffuseColor.rgb*=mix(1.,.72+.4*fu,cw); bare=0.; }")
r("if(cd==9||cd==5||cd==1||cd==11) bare=0.;","if(cd==9||cd==5||cd==1||cd==11) bare=0.; if(cB==9||cB==5||cB==1||cB==11||cB==4) bare*=cw;")
r("if(fm>.03&&ar<.1)","fm*=cw; if(fm>.03&&ar<.1)")
r("*smoothstep(.30,.5,vn(q*.16+3.))*.8);","*smoothstep(.30,.5,vn(q*.16+3.))*.8*cw);")
open(p,'w').write(s)
