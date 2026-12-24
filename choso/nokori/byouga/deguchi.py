# 画の出口：縁ならし（mFx）と、縁の向きに沿う拡げ方（mBig）を、本当の縁だけに効かせる。質感は、近くの16画素のなめらかな式で拡げる。
# 本当の縁＝奥行きの段がある所、または、まわりの5升で向きのそろった強い縁。描く大きさが落ちた時（比 .52 以下）は、今までの式のまま。python3 deguchi.py <js>
import sys
p=sys.argv[1]+'/engine.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:90],s.count(a)); s=s.replace(a,b)
r("this.mFx = mk(`uniform sampler2D a; vec4 T(","this.mFx = mk(`uniform sampler2D a; uniform highp sampler2D dz; uniform float rt; float Z(ivec2 o){ return texelFetch(dz,clamp(ivec2(gl_FragCoord.xy)+o,ivec2(0),textureSize(dz,0)-1),0).r; } vec4 T(")
r("void main(){ vec2 px=1./vec2(textureSize(a,0)); vec4 m=T(v); float M=Y(m.rgb),",
  "void main(){ vec2 px=1./vec2(textureSize(a,0)); vec4 m=T(v); /* 奥行きの二階の差は、平らな面では0、物の縁で大きい。縁でない所は触らない（石や土の細かい目を、縁と取り違えて溶かしていた）。rt：描く大きさ÷出す大きさ */ float z=Z(ivec2(0)), ed=mix(1.,smoothstep(.008,.025,max(abs(Z(ivec2(1,0))+Z(ivec2(-1,0))-2.*z),abs(Z(ivec2(0,1))+Z(ivec2(0,-1))-2.*z))/max(1.-z,1e-6)),smoothstep(.52,.62,rt)); m.a=ed; if(ed<.01){ gl_FragColor=m; return; } float M=Y(m.rgb),")
r("gl_FragColor=vec4(T(v+(H?vec2(0.,o*st):vec2(o*st,0.))).rgb,m.a); }`, { a: T() });","gl_FragColor=vec4(mix(m.rgb,T(v+(H?vec2(0.,o*st):vec2(o*st,0.))).rgb,ed),ed); }`, { a: T(), dz: { value: null }, rt: { value: 1 } });")
r("      void K(inout vec3 c,inout float W,","""      float kc(float x){ x=abs(x); return x<1.?(1.5*x-2.5)*x*x+1.:x<2.?((-.5*x+2.5)*x-4.)*x+2.:0.; } // Catmull–Rom
      void K(inout vec3 c,inout float W,""")
r("oL=Q(o); vec2 dir=vec2(0.);","""oL=Q(o);
        // 縁かどうか：まわりの5升の傾きの向きが、どれだけそろっているか（coh）と、強さ（mag）。質感は向きがばらばら
        vec2 g0=vec2(cL+gL-bL-fL,fL+gL-bL-cL),g1=vec2(fL+jL-eL-iL,iL+jL-eL-fL),g2=vec2(gL+kL-fL-jL,jL+kL-fL-gL),g3=vec2(hL+lL-gL-kL,kL+lL-gL-hL),g4=vec2(kL+oL-jL-nL,nL+oL-jL-kL); vec3 t=vec3(g0.x*g0.x+g1.x*g1.x+2.*g2.x*g2.x+g3.x*g3.x+g4.x*g4.x,g0.y*g0.y+g1.y*g1.y+2.*g2.y*g2.y+g3.y*g3.y+g4.y*g4.y,g0.x*g0.y+g1.x*g1.y+2.*g2.x*g2.y+g3.x*g3.y+g4.x*g4.y); float ss=t.x+t.y, coh=sqrt((t.x-t.y)*(t.x-t.y)+4.*t.z*t.z)/max(ss,1e-6), mag=sqrt(ss/6.); vec4 q4=vec4(texelFetch(a,clamp(fp,ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(1,0),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(0,1),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+1,ivec2(0),mx),0).a);
        float E=mix(1.,max(max(max(q4.x,q4.y),max(q4.z,q4.w)),smoothstep(.78,.94,coh)*smoothstep(MAG0,MAG1,mag)),smoothstep(.52,.62,float(sz.x)/os.x));
        vec3 Is=vec3(0.); if(E<.99){ vec4 kx=vec4(kc(1.+pp.x),kc(pp.x),kc(1.-pp.x),kc(2.-pp.x)), ky=vec4(kc(1.+pp.y),kc(pp.y),kc(1.-pp.y),kc(2.-pp.y)); Is=clamp((F(-1,-1)*kx.x+b*kx.y+c*kx.z+F(2,-1)*kx.w)*ky.x+(e*kx.x+f*kx.y+g*kx.z+h*kx.w)*ky.y+(i*kx.x+j*kx.y+k*kx.z+l*kx.w)*ky.z+(F(-1,2)*kx.x+n*kx.y+o*kx.z+F(2,2)*kx.w)*ky.w,0.,1.); if(E<.01){ gl_FragColor=vec4(Is,1.); return; } }
        vec2 dir=vec2(0.);""".replace('MAG0','.10').replace('MAG1','.30'))
r("gl_FragColor=vec4(clamp(C/W,min(min(f,g),min(j,k)),max(max(f,g),max(j,k))),1.); }`","gl_FragColor=vec4(mix(Is,clamp(C/W,min(min(f,g),min(j,k)),max(max(f,g),max(j,k))),E),1.); }`")
r("this.mFx.uniforms.a.value = this.ld[0].texture;","this.mFx.uniforms.a.value = this.ld[0].texture; this.mFx.uniforms.dz.value = this.rt.depthTexture; this.mFx.uniforms.rt.value = this.rt.width / this.oW;")
open(p,'w').write(s)
