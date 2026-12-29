// 都の材質：石・金・屋根・水・硝子を一つの式で描く。どの材かは点の番号（kou.mjs の MAT と同じ順）で表を引く
import { THREE, G, TEX, layerOf, layerNeed } from '../engine.js';
// [質感の層, 一枚の幅 m, 荒さの掛け, 金属（1＝絵の金の色の所だけ金属。2＝全部金属）, [色], 凹凸, 枠が足りない時の代わり]
export const HYOU = [
  ['tk_ishi', 2.5, 1, 0, [.80, .76, .70], 1, 'stone'], ['tk_tsumi', 4, 1, 0, [.82, .78, .72], 1, 'masonry'], ['tk_yuka', 6, .95, 0, [.78, .75, .70], 1, 'stone'], ['tk_kin', 2, 1, 2, [.95, .86, .70], .8, 'iron'], ['tk_hori', 2, 1, 1, [.80, .76, .70], 1, 'stone'],
  ['tk_kawara', 2, 1, 0, [.40, .27, .21], 1, 'slate'], ['tk_garasu', 1.5, .8, 0, [.05, .05, .06], .5, 'ice'], ['wood', 1.8, .8, 0, [.62, .42, .28], .9, 'wood'], ['tk_moza', 2, 1, 1, [1, 1, 1], .8, 'stone'], ['iron', 1.2, .6, 2, [.42, .42, .45], .6, 'iron'],
  ['cloth', 1, .9, 0, [.55, .07, .05], .5, 'cloth'], ['tk_hon', 2.2, 1, 1, [1, .95, .9], 1, 'wood'], ['tk_ishi', 9, .04, 0, [.02, .06, .07], .1, 'ice'], ['turf', 2, .9, 0, [1.5, 1.05, .34], .8, 'turf'], ['tk_tsumi', 4, 1, 0, [.60, .56, .52], 1, 'masonry'],
  ['tk_ishi', 2.5, .6, 0, [.62, .34, .29], .7, 'stone'], ['tk_yuka2', 3, 1, 1, [.80, .77, .72], 1, 'masonry'], ['mud', 2.5, .95, 0, [1, .9, .8], 1, 'mud'], ['tk_kawara', 2, .9, 0, [.20, .36, .42], 1, 'slate'], ['stone', 1, 1, 0, [1, .6, .25], 0, 'stone'], ['rock', 8, .9, 0, [1.0, .93, .84], 1.2, 'rock'], ['tk_kin', 3, 1.3, 2, [.62, .50, .38], .8, 'iron'], ['tk_garasu', 1.5, 1, 0, [1, 1, 1], .3, 'ice'], ['tk_ishi', 4, .5, 0, [.8, .85, .9], .2, 'ice'], ['turf', 2.4, .95, 0, [.62, .86, .30], 1, 'turf'], ['turf', 1.4, .9, 0, [1.35, 1.0, .36], .3, 'turf']];
export const SOU = [...new Set(HYOU.map(h => h[0]))];
const DAME = new Set(); export const yobu = pri => Promise.all(SOU.map(k => layerNeed(k, pri).catch(e => { DAME.add(k); console.warn('都の質感', k, e.message); })));
const N = HYOU.length, T0 = { value: HYOU.map(h => new THREE.Vector4(0, 1 / h[1], h[2], h[3])) }, T1 = { value: HYOU.map(h => new THREE.Vector4(...h[4], h[5])) };
/** 毎コマ：質感の入った層の番号を写す */
export const awase = () => { HYOU.forEach((h, i) => { T0.value[i].x = layerOf(DAME.has(h[0]) ? h[6] : h[0]).value; }); };
export function ishi({ inst = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), u = { tC: TEX.tC, tN: TEX.tN, tR: TEX.tR, uT0: T0, uT1: T1, gt: G.gt9 ?? (G.gt9 = { value: 0 }) }; m.world = 1;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float mw; attribute vec2 tuv; attribute float sk; ${inst ? 'attribute vec4 isk;' : ''} varying vec2 vU; flat varying int vM; varying vec2 vK; varying vec3 vWN; uniform float gt;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n { float e=floor(mw/128.); vM=int(mw-e*128.+.5); vK=vec2(max(sk,0.),e/63.); vU=tuv/64.; ${inst ? 'vK*=vec2(isk.x,1.); vK.y=max(vK.y*.8,isk.y*(.55+.45*vK.x)); vU*=1.;' : ''} if(vM==10){ vec3 w0=(modelMatrix*${inst ? 'instanceMatrix*' : ''}vec4(position,1.)).xyz; float a=tuv.y/64.; a=clamp(a,0.,1.); transformed.z+=(sin(gt*1.7+w0.x*.7+w0.y*.5)*.10+sin(gt*3.1+w0.y*1.1+w0.z)*.05)*a*a/${inst ? 'max(length(instanceMatrix[0].xyz),1e-4)' : 'length(modelMatrix[0].xyz)'}; } }`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vWN=inverseTransformDirection(transformedNormal,viewMatrix);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform highp sampler2DArray tC,tN,tR; uniform vec4 uT0[${N}],uT1[${N}]; uniform float gt; varying vec2 vU; flat varying int vM; varying vec2 vK; varying vec3 vWN; float gR,gM; vec3 gE=vec3(0.);`)
      .replace('#include <map_fragment>', `vec4 t0=uT0[vM], t1=uT1[vM]; vec3 wN=normalize(vWN); gTk=vK; vec3 tu=vec3(vU.x*t0.y,-vU.y*t0.y,t0.x); vec2 du=dFdx(tu.xy), dv=dFdy(tu.xy); if(vM==20||vM==24){ vec3 q=vFogW; vec2 g=abs(wN.y)>.7?q.xz:abs(wN.x)>abs(wN.z)?q.zy:q.xy; tu.xy=g*t0.y; du=dFdx(q.xy+q.zz)*t0.y; dv=dFdy(q.xy+q.zz)*t0.y; } /* 岩と芝は、部品の継ぎ目が出ないように世界の座標で貼る */ vec4 kc4=textureGrad(tC,tu,du,dv); vec3 kc=kc4.rgb; gR=clamp(textureGrad(tR,tu,du,dv).r*t0.z,.04,1.); gM=t0.w>1.5?1.:t0.w>.5?smoothstep(.38,.52,kc4.r-kc4.b):0.; vec2 tn=(textureGrad(tN,tu,du,dv).rg*2.-1.)*t1.w; tn.y=-tn.y; float dist=distance(vFogW,cameraPosition);
        kc*=t1.rgb; bool ishi9=vM!=6&&vM!=12&&vM!=19&&vM!=22&&vM!=23; float up=wN.y;
        if(ishi9){ float n1=vn(vFogW.xz*.075+vFogW.y*.05+3.), n2=vn(vec2(vFogW.x+vFogW.z,vFogW.y*.8)*.33), n3=vn(vFogW.xz*1.7+vFogW.y*1.1); kc*=.80+.26*n1+.16*n2; /* 大きなむら */
          if(abs(up)<.5&&gM<.5){ float s1=vn(vec2(vU.x*1.6,vU.y*.07)), s2=vn(vec2(vU.x*6.,vU.y*.22)); kc*=1.-.30*smoothstep(.52,.86,s1*.7+s2*.3)*(.5+.5*(1.-vK.x)); /* 雨だれ */ }
          kc=mix(kc,kc*vec3(.62,.56,.50),(1.-vK.x)*(1.-vK.x)*.55); /* 隅のくすみ */
          if(gM>.5){ float w=smoothstep(.50,.85,n2*.5+n3*.5); gR=mix(gR,gR*1.3+.08,w); kc*=1.-.25*w; } }
        if(vM==2&&up>.9){ vec2 o9=vFogW.xz-vec2(0.,-3120.); float s9=o9.y<-130.&&o9.x<-120.?8.:12.; vec2 g9=abs(mod(o9,s9)-s9*.5), f9=fwidth(vFogW.xz)+.012; float b9=min(g9.x,g9.y), fa=max(f9.x,f9.y), l9=1.-smoothstep(.40-fa,.40+fa,b9), h9=(1.-smoothstep(.035,.035+fa*1.5,abs(b9-.47)))*smoothstep(.5,.1,fa), d9=1.-smoothstep(1.25-fa*1.4,1.25+fa*1.4,g9.x+g9.y), k9=1.-smoothstep(.42-fa,.42+fa,length(g9)); vec3 lu=vec3(dot(kc,vec3(.33))); kc=mix(kc,lu*vec3(1.02,.70,.60),l9*.85); kc=mix(kc,lu*vec3(.34,.38,.46),d9*.9); kc=mix(kc,vec3(.80,.58,.26),max(h9*(1.-d9),k9)); gM=max(gM,max(h9*(1.-d9),k9)); gR=mix(gR,.42,max(max(l9,d9),h9)); } /* 床の象嵌：軸に合わせた石の帯と、交わる所の菱。形を増やさずに、広い床に寸法を与える */
        if(vM==2||vM==16){ float w=smoothstep(.35,.75,vn(vFogW.xz*.16+9.)); gR*=mix(1.,.62,w); }
        if(vM==12){ vec2 q=vFogW.xz; float t=gt; tn=vec2(vn(q*1.3+t*.3)-vn(q*1.2-t*.27+5.),vn(q.yx*1.3+t*.26+9.)-vn(q.yx*1.25-t*.31+3.))*.10+vec2(vn(q*4.1+t*.7)-.5,vn(q*4.3-t*.6)-.5)*.05; kc=vec3(.20,.27,.33); gM=.55; }
        if(vM==6){ kc=vec3(.02)+kc*.6; gE=kc4.rgb*vec3(.10,.075,.05)*(1.-vK.x*.5); }
        if(vM==22){ vec3 L=normalize(SUN); float s=max(dot(L,-wN),0.); gE=kc4.rgb*kc4.rgb*(vec3(3.6,2.5,1.5)*s*mix(.35,1.,sunVis(vFogW-wN*1.6,-wN))+vec3(.34,.37,.46)); kc*=.05; gR=.5; }
        if(vM==23){ float t=gt; vec2 q=vU; float a=vn(vec2(q.x*2.6,q.y*.22+t*1.5))*.55+vn(vec2(q.x*8.,q.y*.7+t*3.1))*.45, e=smoothstep(.25,.75,a); kc=mix(vec3(.16,.24,.27),vec3(.86,.90,.92),e); gR=.35; tn=vec2(a-.5,0.)*.8; gM=0.; }
        if(vM==24){ float b=vn(vFogW.xz*21.)*.6+vn(vFogW.xz*57.)*.4; kc*=.72+.62*b; tn=vec2(vn(vFogW.xz*31.)-.5,vn(vFogW.zx*33.+7.)-.5)*.9; }
        if(vM==25){ vec2 p=vec2(mod(vU.x+8.,16.)-8.,vU.y)/4.; float ma=0., lf=0.; for(int L9=0;L9<2;L9++){ vec2 q=p*(L9==0?5.2:6.4)+float(L9)*3.7+floor((vU.x+8.)/16.)*vec2(7.,3.), c=floor(q), f=q-c-.5; float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453), a9=h*6.283, r9=fract(h*17.3); f-=vec2(r9-.5,fract(h*31.7)-.5)*.35; vec2 g=vec2(f.x*cos(a9)+f.y*sin(a9),f.y*cos(a9)-f.x*sin(a9)); float e=abs(g.y)-.235*(1.-pow(abs(g.x)/.50,1.6)); if(e<0.&&r9>.16){ ma=1.; lf=h; } } ma*=step(dot(p,p*vec2(1.,1.5)),.86+.25*vn(p*4.+vU.x)); if(abs(p.y+.04*sin(p.x*6.))<.012&&p.x<.7) ma=max(ma,.6); float far9=smoothstep(40.,110.,dist); if(ma<.5-far9*.6&&dot(p,p)>.15*far9) discard; kc=mix(kc,vec3(dot(kc,vec3(.33)))*t1.rgb*1.1,.7)*(.72+.62*lf)*mix(vec3(.62,.96,.60),vec3(1.),smoothstep(.34,.58,vn(vFogW.xz*.011+3.))); if(ma>.55&&ma<.7) kc=vec3(.10,.07,.045); tn=vec2(lf-.5,.5-lf)*.5; }
        if(vM==19){ gE=vec3(5.5,2.7,.8)*(.7+.5*vn(vFogW.xz*3.+gt*4.)); }
        diffuseColor.rgb=kc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', `if(vM==12) normal=normalize((viewMatrix*vec4(tn.x,1.,tn.y,0.)).xyz); else { vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU),s1=dFdy(vU); vec3 a=cross(q1,normal),b=cross(normal,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float dt=max(dot(T,T),dot(B,B)), k=dt==0.?0.:inversesqrt(dt); normal=normalize(normal*sqrt(max(.05,1.-dot(tn,tn)))+T*k*tn.x+B*k*tn.y); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=mix(.25,1.,vK.x);'); };
  m.customProgramCacheKey = () => 'tkishi' + inst; return m;
}
