module.exports=({FX,BIG,SH})=>{
 const r=(s,a,b)=>{if(!s.includes(a))throw Error('無い '+a.slice(0,60));return s.replace(a,b)};
 // 奥行きの縁だけの縁ならし（d＝二階の差の平方根。r=.008〜.025 → sqrt(4r)=.179〜.316）
 const FXD=r(r(r(FX,'uniform sampler2D a;','uniform sampler2D a,d;'),'vec4 m=T(v);','vec4 m=T(v); float ed=smoothstep(.179,.316,texture(d,v).r); m.a=ed; if(ed<.01){ gl_FragColor=m; return; }'),/gl_FragColor=vec4\(T\(v\+\(H\?vec2\(0\.,o\*st\):vec2\(o\*st,0\.\)\)\)\.rgb,m\.a\);/.exec(FX)[0],'gl_FragColor=vec4(mix(m.rgb,T(v+(H?vec2(0.,o*st):vec2(o*st,0.))).rgb,ed),ed);');
 const ALP='vec4 q4=vec4(texelFetch(a,clamp(fp,ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(1,0),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(0,1),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+1,ivec2(0),mx),0).a); float ed=max(max(q4.x,q4.y),max(q4.z,q4.w));';
 const BD=r(BIG,'len*=.5; len*=len;','len*=.5; len*=len; { '+ALP+' len*=ed; }');
 // 近くの16画素から、向きを決めずに拡げる（Mitchell–Netravali の式。B・C で柔らかさ）
 const CUB=(B,C)=>`float kc(float x){ x=abs(x); return x<1.?((12.-9.*${B}-6.*${C})*x*x*x+(-18.+12.*${B}+6.*${C})*x*x+(6.-2.*${B}))/6.:x<2.?((-${B}-6.*${C})*x*x*x+(6.*${B}+30.*${C})*x*x+(-12.*${B}-48.*${C})*x+(8.*${B}+24.*${C}))/6.:0.; } `;
 const iso=`vec3 Is=vec3(0.); { vec4 kx=vec4(kc(1.+pp.x),kc(pp.x),kc(1.-pp.x),kc(2.-pp.x)), ky=vec4(kc(1.+pp.y),kc(pp.y),kc(1.-pp.y),kc(2.-pp.y)); Is=(F(-1,-1)*kx.x+b*kx.y+c*kx.z+F(2,-1)*kx.w)*ky.x+(e*kx.x+f*kx.y+g*kx.z+h*kx.w)*ky.y+(i*kx.x+j*kx.y+k*kx.z+l*kx.w)*ky.z+(F(-1,2)*kx.x+n*kx.y+o*kx.z+F(2,2)*kx.w)*ky.w; Is=clamp(Is,0.,1.); }`;
 const G4=`float coh,mag; { float A=fL-eL+gL-fL,Ay=jL-bL; vec2 g0=vec2(gL-eL,jL-bL),g1=vec2(hL-fL,kL-cL),g2=vec2(kL-iL,nL-fL),g3=vec2(lL-jL,oL-gL); vec3 t=vec3(g0.x*g0.x+g1.x*g1.x+g2.x*g2.x+g3.x*g3.x,g0.y*g0.y+g1.y*g1.y+g2.y*g2.y+g3.y*g3.y,g0.x*g0.y+g1.x*g1.y+g2.x*g2.y+g3.x*g3.y); float s=t.x+t.y; coh=sqrt((t.x-t.y)*(t.x-t.y)+4.*t.z*t.z)/max(s,1e-6); mag=sqrt(s*.25); }`;
 const MIX=(B,C,e)=>{let s=r(BIG,'void K(',CUB(B,C)+'void K(');s=r(s,'vec2 dir=vec2(0.);',iso+' vec2 dir=vec2(0.);');const m=/gl_FragColor=vec4\((clamp\(C\/W.*?\)\)\)),1\.\);/.exec(s);if(!m)throw Error('末尾');return s.replace(m[0],`${G4} ${ALP} float E=${e}; gl_FragColor=vec4(mix(Is,${m[1]},E),1.);`)};
 const G5=`float coh,mag; { vec2 g0=vec2(cL+gL-bL-fL,fL+gL-bL-cL),g1=vec2(fL+jL-eL-iL,iL+jL-eL-fL),g2=vec2(gL+kL-fL-jL,jL+kL-fL-gL),g3=vec2(hL+lL-gL-kL,kL+lL-gL-hL),g4=vec2(kL+oL-jL-nL,nL+oL-jL-kL); vec3 t=vec3(g0.x*g0.x+g1.x*g1.x+2.*g2.x*g2.x+g3.x*g3.x+g4.x*g4.x,g0.y*g0.y+g1.y*g1.y+2.*g2.y*g2.y+g3.y*g3.y+g4.y*g4.y,g0.x*g0.y+g1.x*g1.y+2.*g2.x*g2.y+g3.x*g3.y+g4.x*g4.y); float s=t.x+t.y; coh=sqrt((t.x-t.y)*(t.x-t.y)+4.*t.z*t.z)/max(s,1e-6); mag=sqrt(s/6.); }`;
 const RT='smoothstep(.52,.62,float(textureSize(a,0).x)/os.x)';
 const FXR=r(FXD,'float ed=smoothstep(.179,.316,texture(d,v).r);','float ed=mix(1.,smoothstep(.179,.316,texture(d,v).r),smoothstep(.52,.62,float(textureSize(a,0).x)/768.));');
 const MIX5=(B,C,m0,m1)=>MIX(B,C,'§').replace(G4,G5).replace('§',`mix(1.,max(ed,smoothstep(.78,.94,coh)*smoothstep(${m0},${m1},mag)),${RT})`);
 const now={fx:FX,big:BIG,sh:SH,k:.55};
 return {
  今:now, 今片:{...now,ka:1}, 無FX:{...now,fx:0},
  奥行:{...now,fx:FXD,big:BD}, 奥行片:{...now,fx:FXD,big:BD,ka:1},
  立方:{...now,fx:FXD,big:MIX('0.','.5','0.')}, 立方柔:{...now,fx:FXD,big:MIX('.33','.33','0.'),k:.9},
  混ぜ:{...now,fx:FXD,big:MIX('0.','.5','ed')},
  向き:{...now,fx:FXD,big:MIX('0.','.5','max(ed,smoothstep(.80,.96,coh)*smoothstep(.10,.30,mag))')}, 向き片:{...now,ka:1,fx:FXD,big:MIX('0.','.5','max(ed,smoothstep(.80,.96,coh)*smoothstep(.10,.30,mag))')},
  甲二:{...now,fx:FXR,big:MIX5('.10','.45','.10','.30')}, 甲三:{...now,fx:FXR,big:MIX5('.20','.40','.10','.30')}, 甲:{...now,fx:FXR,big:MIX5('0.','.5','.10','.30')}, 乙:{...now,ka:1,fx:FXR,big:MIX5('0.','.5','.10','.30')}, 甲線:{...now,fx:FXR,big:MIX5('0.','.5','.05','.16')},
  向き柔:{...now,fx:FXD,big:MIX('.2','.4','max(ed,smoothstep(.80,.96,coh)*smoothstep(.10,.30,mag))'),k:.8},
 }};
