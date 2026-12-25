# 境の続き：自然の地面と砂の境を広く。砂の山の三角の面。sakai.py が入った terrain.js に当てる。python3 sakai_b.py <js>
import sys
p=sys.argv[1]+'/terrain.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:80],s.count(a)); s=s.replace(a,b)
r("if(cd==6||cd==7||cB==6||cB==7) g=.25+.6*g;","g=mix(g,.25+.6*g,smoothstep(0.,.12,wB));")
r("if(cB==7) k=mix(k,k7,wB); else if(cd==7) k=mix(k,cB==0?k0b:0.,wB);","k=mix(k,cB==7?k7:cB==0?k0b:cB==1||cB==11?0.:smoothstep(.62,.50,wn.y),wB);")
r("float sl=smoothstep(.93,.80,wg.y)*","float sl=cw*smoothstep(.93,.80,wg.y)*")
# 実際の三角の向きを使うのは、切り立った面だけ。砂の山のゆるい面では、三角が面のまま見えていた
r("float ga=max(smoothstep(.06,.18,wn.y-gn.y),","float ga=smoothstep(.80,.68,gn.y)*max(smoothstep(.06,.18,wn.y-gn.y),")
# 遠い所（22m から先）：0.5m の幅では画の数画素しか無く、ギザギザに見えた。まわり 4×4 の目を、2m の山形の重みで均す（目は区画をまたいで読む）。輪郭の細かい揺らぎも消す
r("const vec4 PR[7]=${v4(PR)};","const vec4 PR[7]=${v4(PR)}; int cAt(vec2 p){ vec2 n; ivec2 o=fAt(p,n); return o.x<0?0:int(mod(texelFetch(gF,ivec3(o+ivec2(n+.5),1),0).r*255.+.5,64.)); }")
r("{ vec2 q; ivec2 t=fAt(vW.xz+vec2(vn(vW.xz*1.15)-.5,","{ float pf=max(length(dFdx(-vViewPosition)),length(dFdy(-vViewPosition))); vec2 q, wp=vW.xz+vec2(vn(vW.xz*1.15)-.5,")
r("vn(vW.xz*3.9+47.)-.5)*.5,q); if(t.x>=0){","vn(vW.xz*3.9+47.)-.5)*.5*(1.-smoothstep(.02,.06,pf)); ivec2 t=fAt(wp,q); if(t.x>=0){")
r("cd=cB=cc4.x; float pf=max(length(dFdx(-vViewPosition)),length(dFdy(-vViewPosition))); if(any(","""cd=cB=cc4.x; if(dist>22.){ vec2 pw=wp-qf*.5; ivec4 co=ivec4(cAt(pw+vec2(-.5)),cAt(pw+vec2(1.,-.5)),cAt(pw+vec2(-.5,1.)),cAt(pw+vec2(1.))); if(any(notEqual(co,cc4.xxxx))||any(notEqual(cc4,cc4.xxxx))){ float ws[16]; for(int i=0;i<16;i++) ws[i]=0.; for(int b=-1;b<3;b++) for(int a=-1;a<3;a++) ws[cAt(pw+vec2(a,b)*.5)&15]+=(2.-abs(qf.x-float(a)))*(2.-abs(qf.y-float(b)))/16.; float wA=0., w2=0.; for(int i=0;i<16;i++) if(ws[i]>wA){ w2=wA; cB=cd; wA=ws[i]; cd=i; } else if(ws[i]>w2){ w2=ws[i]; cB=i; }
            if(w2>.02){ int hi=max(cd,cB), lo1=min(cd,cB); float bH=(cd==hi?wA:w2)/(wA+w2); bH=mix(bH,smoothstep(0.,1.,bH),.6); cd=bH>.5?hi:lo1; cB=bH>.5?lo1:hi; wB=min(bH,1.-bH); } else cB=cd; } } else if(any(""")
# 自然の地面が2つの材の混ざりの途中（lw が 0 でも 1 でもない）の所だけ、砂との境が切れたままだった
r("if(cB!=6&&cB!=7&&(cB!=0||pl)){","ex=cd==0&&!pl&&cB!=6&&cB!=7; if(cB!=6&&cB!=7){")
r("float cw=1.-2.*wB, bl=0.,","bool ex=false; float cw=1.-2.*wB, bl=0.,")
r("        if(covOn){ lay2(","        if(ex&&lowOn){ vec4 mb=cdM(cB,mic); lay2(nq,.27,.0729,bt,mb.w,.30,cc,nn); c=mix(c,cc*mb.rgb*mix(.78,1.15,mac),wB); tn=mix(tn,nn,wB); }\n        if(covOn){ lay2(")
# 砂（番号11）は、なだらかな物なので、本当に立っている所（法線の y が .55 より小さい）でだけ三角の向きを使う
r("vec3 wg=wn; { vec3 gn=","vec3 wg=wn, wS=wn; float gnY=1.; { vec3 gn=")
r("if(gn.y<0.) gn=-gn;","if(gn.y<0.) gn=-gn; gnY=gn.y;")
r("float cobj=float(cd==3);","if(cd==11){ wn=normalize(mix(wS,wn,smoothstep(.55,.40,gnY))); wn.x*=1.05; wn=normalize(wn); } float cobj=float(cd==3);")
open(p,'w').write(s)
