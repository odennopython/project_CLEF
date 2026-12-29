// 溺れ都の材質（天空の都の ishi.js の考えの写し）。質感は、地上がいつも持っている層だけを使う（絵の記憶を増やさない）。濡れ・藻・塩・藍・錆は、水の高さから式で描く
import { THREE, TEX, layerOf, layerNeed, G } from '../engine.js';
// [質感の層, 一枚の幅 m, 荒さの掛け, 金属, [色], 凹凸]。順は katachi/miyako/kou.mjs の MAT
export const HYOU = [
  ['stone', 2.2, 1, 0, [.76, .86, .84], 1], ['masonry', 3.4, 1, 0, [.78, .92, .94], 1.15], ['cobble', 2.6, .95, 0, [.74, .82, .80], 1], ['iron', 1.3, .9, .7, [.42, .66, .54], .5], ['stone', 1.6, 1, 0, [.72, .80, .74], 1.3],
  ['slate', 2.4, .9, 0, [.62, .72, .78], 1], ['ice', 1.5, .5, 0, [.05, .08, .09], .4], ['wood', 1.8, 1, 0, [.50, .50, .46], .9], ['stone', 2, .8, 0, [.40, .58, .62], .8], ['iron', 1.2, .8, .8, [.40, .36, .32], .6],
  ['cloth', 1, .95, 0, [.12, .20, .34], .5], ['wood', 2, 1, 0, [.5, .45, .4], 1], ['ice', 6, .04, 0, [.02, .06, .07], .1], ['turf', 2, 1, 0, [.6, .8, .5], .8], ['masonry', 3.4, 1, 0, [.20, .26, .27], 1],
  ['cloth', 1.1, .95, 0, [.62, .66, .62], .5], ['cobble', 2.2, .9, 0, [.70, .80, .78], 1], ['mud', 2.5, 1, 0, [.8, .8, .74], 1], ['iron', 2.2, 1, .25, [.62, 1.12, .96], .5], ['stone', 1, 1, 0, [1, .6, .25], 0], ['rock', 8, .95, 0, [.8, .86, .84], 1.2], ['iron', 2, .9, .7, [.50, .74, .60], .6], ['ice', 1.5, 1, 0, [.3, .4, .4], .3], ['ice', 4, .5, 0, [.8, .85, .9], .2], ['turf', 2.4, 1, 0, [.6, .8, .5], 1], ['turf', 1.4, 1, 0, [.6, .8, .5], .3]];
export const SOU = [...new Set(HYOU.map(h => h[0]))]; export const yobu = pri => Promise.all(SOU.map(k => layerNeed(k, pri).catch(e => console.warn('溺れ都の質感', k, e.message))));
const N = HYOU.length, T0 = { value: HYOU.map(h => new THREE.Vector4(0, 1 / h[1], h[2], h[3])) }, T1 = { value: HYOU.map(h => new THREE.Vector4(...h[4], h[5])) }; export const gt = { value: 0 };
export const awase = () => { HYOU.forEach((h, i) => { T0.value[i].x = layerOf(h[0]).value; }); };
const GI = /* glsl */`
vec2 gMy; vec3 giMy(vec3 w,vec3 n,vec3 r){ float s=gMy.x, b=gMy.y, k=s*s; giOcc=clamp(s*1.05,0.,1.); return 3.14159*(SKYL*vec3(.94,1.02,1.)*(k*(.66+.34*n.y)*1.05+.055)+vec3(.78,.62,.42)*b*b*1.5*(1.-.2*n.y)); }`;
export function ishi({ inst = 0, tooi = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), u = { tC: TEX.tC, tN: TEX.tN, tR: TEX.tR, uT0: T0, uT1: T1, gt }; m.world = 1;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float mw; attribute vec2 tuv; attribute float sk; ${inst ? 'attribute vec4 isk;' : ''} varying vec2 vU; flat varying int vM; varying vec2 vK; varying vec3 vWN; uniform float gt;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n { float e=floor(mw/128.); vM=int(mw-e*128.+.5); vK=vec2(max(sk,0.),e/63.); vU=tuv/64.; ${inst ? 'vK*=vec2(isk.x,1.); vK.y=max(vK.y*.8,isk.y*(.55+.45*vK.x));' : ''} }`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vWN=inverseTransformDirection(transformedNormal,viewMatrix);');
    const lm = THREE.ShaderChunk.lights_fragment_maps; if (!lm.includes('irradiance=giLight(')) throw Error('空の光の式が変わった');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform highp sampler2DArray tC,tN,tR; uniform vec4 uT0[${N}],uT1[${N}]; uniform float gt; varying vec2 vU; flat varying int vM; varying vec2 vK; varying vec3 vWN; float gR,gM; vec3 gE=vec3(0.);`)
      .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GI)
      .replace('#include <map_fragment>', `float dist0=distance(vFogW,cameraPosition); vec4 t0=uT0[vM], t1=uT1[vM]; vec3 wN=normalize(vWN), w9=vFogW; gMy=vK; vec3 tu=vec3(vU.x*t0.y,-vU.y*t0.y,t0.x); vec2 du=dFdx(tu.xy), dv=dFdy(tu.xy); vec4 kc4=textureGrad(tC,tu,du,dv); vec3 kc=kc4.rgb; if((vM==1||vM==0)&&dist0>14.){ vec3 t2=vec3(tu.xy*.371+vec2(.31,.17),tu.z); float k2=smoothstep(14.,60.,dist0)*.62; kc=mix(kc,textureGrad(tC,t2,du*.371,dv*.371).rgb,k2); } gR=clamp(textureGrad(tR,tu,du,dv).r*t0.z,.04,1.); gM=t0.w; vec2 tn=(textureGrad(tN,tu,du,dv).rg*2.-1.)*t1.w; tn.y=-tn.y; float dist=distance(w9,cameraPosition);
        kc*=t1.rgb; bool su=vM==6||vM==12||vM==23; float up=wN.y, wl=wetLine(w9.y), h9=w9.y-wl;
        if(!su){ float n1=vn(w9.xz*.06+w9.y*.045+3.), n2=vn(vec2(w9.x+w9.z,w9.y*.8)*.31), n3=vn(w9.xz*1.7+w9.y*1.1), g=dot(kc,vec3(.33)); kc*=.72+.34*n1+.18*n2; kc=mix(kc,g*vec3(.96,.95,.86)*1.02,smoothstep(.55,.85,n1)*.45); /* 乾いて日に焼けた石と、湿った青い石のむら */
          float s1=vn(vec2(vU.x*1.3,vU.y*.055)), s2=vn(vec2(vU.x*5.,vU.y*.2)), s3=vn(vec2(vU.x*2.1+9.,vU.y*.03)), s4=smoothstep(.42,.68,vn(vec2((w9.x+w9.z)*.13,w9.y*.10+5.))*.7+n3*.3);
          if(abs(up)<.5){ kc*=1.-.42*smoothstep(.48,.82,s1*.7+s2*.3)*(.55+.45*(1.-vK.x)); /* 雨だれ */
            kc=mix(kc,g*vec3(.42,.86,.72)*1.1,smoothstep(.62,.82,s3+n3*.08)*.36*s4*.8*step(gM,.2)); /* 緑青の流れ */ kc=mix(kc,g*vec3(1.15,.58,.30),smoothstep(.68,.86,s2*.45+s1*.55)*.34*(1.-s4)); /* 錆 */ }
          else kc=mix(kc,g*vec3(.50,.66,.36),smoothstep(.42,.75,n2*.6+n3*.4)*.55); /* 上の面の苔 */
          { float g9=w9.y-texture2D(uShade,((w9.xz+2560.)*.25+.5)/1281.).b, j9=(vn(vec2((w9.x+w9.z)*.09,1.7))-.5)*1.3+(vn(vec2((w9.x-w9.z)*.6,w9.y*.4))-.5)*.35, k9=g9-2.7-j9; if(abs(up)<.6&&g9>-2.&&k9<1.2){ float m9=1.-smoothstep(-.18,.03,k9); kc=mix(kc,g*vec3(.50,.47,.35)*(.62+.5*n3),m9*.62); gR=mix(gR,.95,m9*.5); kc=mix(kc,vec3(.42,.43,.39)*(.7+.6*n3),smoothstep(-.05,.03,k9)*(1.-smoothstep(.05,.30,k9))*.5*smoothstep(.25,.55,n2)); kc=mix(kc,kc*vec3(.72,.70,.60),smoothstep(-1.05,-.98,k9)*(1.-smoothstep(-.95,-.78,k9))*.6); } }
          if(h9<9.&&h9>-30.){ float j=(vn(vec2((w9.x+w9.z)*.5,3.))-.5)*1.1+(vn(vec2((w9.x+w9.z)*2.7,w9.y*.6))-.5)*.5, k=h9+j; float a=1.-smoothstep(.5,1.5,k); kc=mix(kc,kc*vec3(.20,.30,.22)+vec3(.002,.006,.003),a); gR=mix(gR,.32,a*.8); /* 藻：いつもの満ち引きの間 */ float b=smoothstep(.9,1.5,k)*(1.-smoothstep(1.7,2.5,k)); kc=mix(kc,vec3(.44,.46,.43)*(.6+.8*n3),b*.42*smoothstep(.3,.6,n2)); /* 塩の白い線 */ float c=smoothstep(1.6,2.6,k)*(1.-smoothstep(3.6,7.5,k)); kc=mix(kc,g*vec3(.34,.52,1.05),c*.5*smoothstep(.25,.6,n1)); /* 藍の染み：昔の水の高さ */ }
          { float a9=smoothstep(-430.,-600.,w9.x)*step(-60.,w9.z), h2=smoothstep(330.,520.,w9.x), o9=smoothstep(168.,200.,w9.y); kc=mix(kc,kc*vec3(.56,.74,1.18),a9*(.35+.5*n1)); /* 藍溜まり：石まで青い */ kc=mix(kc,kc*vec3(1.10,.88,.72),h2*(.12+.5*smoothstep(.45,.8,n2))); /* 都の腸：錆 */ kc=mix(kc,kc*vec3(1.20,1.12,.96),o9*.8); /* 王の段：昔の白さが残る */ }
          kc=mix(kc,kc*vec3(.50,.56,.54),(1.-vK.x)*(1.-vK.x)*.7);
          if(vM==3||vM==21){ float w=smoothstep(.42,.70,n2*.55+n3*.45); kc=mix(vec3(.62,.44,.18)*(.55+.6*kc4.g),kc,.25+.75*w); gR=mix(.42,gR,w); gM=mix(.9,.25,w); } /* 日輪：金の地が、緑青の間から残る */
          if(vM==18){ kc*=.75+.5*n3; } }
        if(vM==2||vM==16){ gR*=mix(1.,.55,smoothstep(.35,.7,vn(w9.xz*.16+9.))); }
        if(vM==12){ vec2 q9=w9.xz*.8+vec2(gt*.45,gt*.30); float f9=vn(q9)*.5+vn(q9*2.7+3.)*.3+vn(q9*6.1)*.2, m9=vn(w9.xz*.55+vec2(gt*.03,7.)), e9=smoothstep(.62,.78,f9); tn=vec2(vn(q9*2.+gt*.6)-.5,vn(q9*2.3+9.)-.5)*.34; kc=mix(vec3(.030,.036,.024)*(.5+1.1*vn(w9.xz*1.9)),vec3(.020,.030,.010),smoothstep(.45,.65,m9)); kc=mix(kc,vec3(.30,.33,.30),e9*.5); gM=0.; gR=mix(.07,.5,e9); }
        if(vM==14){ kc=vec3(.010,.012,.012)*(.6+.8*vn(w9.xz*.9+w9.y)); gR=1.; tn*=.15; } /* 窓と戸口の奥：暗い室内 */
        if(vM==6){ kc=vec3(.006,.010,.011)+kc*.10; gR=.30; tn*=.4; }
        if(vM==23){ float a=vn(vec2(vU.x*1.6,vU.y*.5+gt*1.7))*.5+vn(vec2(vU.x*5.,vU.y*1.1+gt*3.3))*.5, e=smoothstep(.30,.72,a); kc=mix(vec3(.10,.18,.18),vec3(.74,.82,.82),e); if(vn(vec2(vU.x*2.3,vU.y*.35+gt*1.9))<.26&&dist<160.) discard; gR=.4; tn=vec2(a-.5,0.)*.8; gM=0.; }
${tooi ? `if(vM==1&&abs(up)<.3){ vec2 q9=vec2(vU.x/3.7,w9.y/3.9), c9=floor(q9), f9=fract(q9); float r9=fract(sin(dot(c9,vec2(12.99,78.23)))*4375.5), fw=max(fwidth(q9.x),fwidth(q9.y)), a9=smoothstep(.34-fw,.34+fw,f9.x)*smoothstep(.66+fw,.66-fw,f9.x)*smoothstep(.26-fw,.26+fw,f9.y)*smoothstep(.80+fw,.80-fw,f9.y); kc=mix(kc,vec3(.012,.016,.017),a9*step(.30,r9)*.92*(1.-smoothstep(.35,.9,fw))); kc*=1.-.22*(1.-smoothstep(.0,.05+fw,abs(f9.y-.04))); }` : ''}
        diffuseColor.rgb=kc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', `if(vM==12) normal=normalize((viewMatrix*vec4(tn.x,1.,tn.y,0.)).xyz); else { vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU),s1=dFdy(vU); vec3 a=cross(q1,normal),b=cross(normal,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float dt=max(dot(T,T),dot(B,B)), k=dt==0.?0.:inversesqrt(dt); normal=normalize(normal*sqrt(max(.05,1.-dot(tn,tn)))+T*k*tn.x+B*k*tn.y); }`)
      .replace('#include <lights_fragment_maps>', lm.replace('irradiance=giLight(', 'irradiance=giMy('))
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=mix(.25,1.,vK.x); if(vM==6||vM==14){ reflectedLight.directSpecular*=.08; reflectedLight.indirectSpecular*=.5; }'); };
  m.customProgramCacheKey = () => 'miyako' + inst + tooi; return m;
}
