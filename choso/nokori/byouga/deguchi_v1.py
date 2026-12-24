# 画の出口：縁ならしと、縁の向きに沿う拡げ方を、本当の縁（奥行きの段）だけに効かせる。質感の中の細かい模様は、向きを決めずにそのまま拡げる。python3 deguchi.py <js>
import sys
p=sys.argv[1]+'/engine.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:90],s.count(a)); s=s.replace(a,b)
r("this.mFx = mk(`uniform sampler2D a; vec4 T(","this.mFx = mk(`uniform sampler2D a; uniform highp sampler2D dz; uniform float uEd; float Z(ivec2 o){ return texelFetch(dz,clamp(ivec2(gl_FragCoord.xy)+o,ivec2(0),textureSize(dz,0)-1),0).r; } vec4 T(")
r("void main(){ vec2 px=1./vec2(textureSize(a,0)); vec4 m=T(v); float M=Y(m.rgb),",
  "void main(){ vec2 px=1./vec2(textureSize(a,0)); vec4 m=T(v); /* 奥行きの二階の差は、平らな面では0、物の縁で大きい。縁でない所は触らない（石や土の細かい目を、縁と取り違えて溶かしていた） */ float z=Z(ivec2(0)), ed=smoothstep(.008,.025,max(abs(Z(ivec2(1,0))+Z(ivec2(-1,0))-2.*z),abs(Z(ivec2(0,1))+Z(ivec2(0,-1))-2.*z))/max(1.-z,1e-6)); ed=mix(1.,ed,uEd); m.a=ed; if(ed<.01){ gl_FragColor=m; return; } float M=Y(m.rgb),")
r("gl_FragColor=vec4(T(v+(H?vec2(0.,o*st):vec2(o*st,0.))).rgb,m.a); }`, { a: T() });","gl_FragColor=vec4(mix(m.rgb,T(v+(H?vec2(0.,o*st):vec2(o*st,0.))).rgb,ed),ed); }`, { a: T(), dz: { value: null }, uEd: { value: 1 } });")
r("len*=.5; len*=len;","len*=.5; len*=len; { vec4 q=vec4(texelFetch(a,clamp(fp,ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(1,0),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(0,1),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+1,ivec2(0),mx),0).a); len*=max(max(q.x,q.y),max(q.z,q.w)); } /* 縁の向きに沿わせるのは、縁だけ。質感に効くと、筆で流したような筋になる */")
r("this.mFx.uniforms.a.value = this.ld[0].texture;","this.mFx.uniforms.a.value = this.ld[0].texture; this.mFx.uniforms.dz.value = this.rt.depthTexture;")
open(p,'w').write(s)
