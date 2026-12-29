// 都の材質：石・金・屋根・水・硝子を一つの式で描く。どの材かは点の番号（kou.mjs の MAT と同じ順）で表を引く
import { THREE, G, TEX, layerOf, layerNeed } from '../engine.js';
// [質感の層, 1m あたりの繰り返し, 荒さの掛け, 金属, [色], 凹凸]
export const HYOU = [
  ['stone', .42, .80, 0, [1.30, 1.20, 1.04], .8], ['masonry', .34, .92, 0, [1.42, 1.30, 1.10], 1.1], ['cobble', .30, .72, 0, [1.18, 1.10, .98], .9], ['iron', .5, .42, 1, [2.6, 1.62, .62], .35], ['stone', .5, .8, 0, [1.25, 1.12, .92], 1],
  ['slate', .42, .62, .25, [.90, .86, .78], 1], ['ice', .2, .14, 0, [.10, .12, .17], .25], ['wood', .55, .7, 0, [.72, .50, .34], .9], ['stone', .5, .35, .15, [.16, .22, .42], .4], ['iron', .8, .6, .8, [.5, .5, .52], .6],
  ['cloth', 1, .9, 0, [.62, .10, .07], .5], ['wood', .8, .8, 0, [.62, .42, .28], .8], ['ice', .1, .04, 0, [.02, .05, .06], .1], ['turf', .5, .9, 0, [1.5, 1.15, .42], .8], ['masonry', .34, 1, 0, [.34, .31, .29], .8],
  ['stone', .4, .5, 0, [1.1, .52, .42], .5], ['masonry', .2, .5, 0, [1.36, 1.28, 1.16], .35], ['mud', .4, .95, 0, [1, .9, .8], 1], ['slate', .42, .5, .3, [.42, .66, .82], .9], ['stone', 1, 1, 0, [1, .6, .25], 0], ['rock', .12, .9, 0, [1.1, 1.0, .9], 1.2], ['iron', .4, .5, .9, [1.5, 1.05, .62], .8]];
export const SOU = [...new Set(HYOU.map(h => h[0]))];
export const yobu = pri => Promise.all(SOU.map(k => layerNeed(k, pri).catch(e => console.warn('都の質感', k, e.message))));
const N = HYOU.length, T0 = { value: HYOU.map(h => new THREE.Vector4(0, h[1], h[2], h[3])) }, T1 = { value: HYOU.map(h => new THREE.Vector4(...h[4], h[5])) };
/** 毎コマ：質感の入った層の番号を写す */
export const awase = () => { HYOU.forEach((h, i) => { T0.value[i].x = layerOf(h[0]).value; }); };
export function ishi({ inst = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), u = { tC: TEX.tC, tN: TEX.tN, tR: TEX.tR, uT0: T0, uT1: T1, gt: G.gt9 ?? (G.gt9 = { value: 0 }) }; m.world = 1;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float mw; attribute vec2 tuv; attribute float sk; ${inst ? 'attribute vec4 isk;' : ''} varying vec2 vU; flat varying int vM; varying vec2 vK; varying vec3 vWN; uniform float gt;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n { float e=floor(mw/128.); vM=int(mw-e*128.+.5); vK=vec2(max(sk,0.),e/63.); vU=tuv/64.; ${inst ? 'vK*=vec2(isk.x,1.); vK.y=max(vK.y*.8,isk.y*(.55+.45*vK.x)); vU*=1.;' : ''} if(vM==10){ vec3 w0=(modelMatrix*${inst ? 'instanceMatrix*' : ''}vec4(position,1.)).xyz; float a=tuv.y/64.; a=clamp(a,0.,1.); transformed.z+=(sin(gt*1.7+w0.x*.7+w0.y*.5)*.10+sin(gt*3.1+w0.y*1.1+w0.z)*.05)*a*a/${inst ? 'max(length(instanceMatrix[0].xyz),1e-4)' : 'length(modelMatrix[0].xyz)'}; } }`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vWN=inverseTransformDirection(transformedNormal,viewMatrix);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform highp sampler2DArray tC,tN,tR; uniform vec4 uT0[${N}],uT1[${N}]; uniform float gt; varying vec2 vU; flat varying int vM; varying vec2 vK; varying vec3 vWN; float gR,gM; vec3 gE=vec3(0.);`)
      .replace('#include <map_fragment>', `vec4 t0=uT0[vM], t1=uT1[vM]; vec3 wN=normalize(vWN); gTk=vK; vec3 tu=vec3(vU*t0.y,t0.x); vec3 kc=texture(tC,tu).rgb; gR=clamp(texture(tR,tu).r*t0.z,.04,1.); gM=t0.w; vec2 tn=(texture(tN,tu).rg*2.-1.)*t1.w; float dist=distance(vFogW,cameraPosition);
        float n1=vn(vFogW.xz*.21+vFogW.y*.13), n2=vn(vFogW.zy*vec2(.9,.31)+vFogW.x*.4), n3=vn(vFogW.xz*1.7+vFogW.y*1.1); kc*=t1.rgb; if(vM!=6&&vM!=12&&vM!=19){ kc*=.74+.34*n1+.26*n2*.8; if(abs(wN.y)<.5&&gM<.5) kc*=mix(1.,.72,smoothstep(.55,.85,vn(vec2(vU.x*1.9,vU.y*.09)))*.8); }
        if(gM>.5){ float w=smoothstep(.52,.80,n2*.5+n3*.5); kc*=mix(1.,.55,w); gR=mix(gR,.62,w); }
        if(vM==12){ vec2 q=vFogW.xz; float t=gt; tn=vec2(vn(q*1.3+t*.3)-vn(q*1.2-t*.27+5.),vn(q.yx*1.3+t*.26+9.)-vn(q.yx*1.25-t*.31+3.))*.10+vec2(vn(q*4.1+t*.7)-.5,vn(q*4.3-t*.6)-.5)*.05; }
        if(vM==19){ gE=vec3(5.5,2.7,.8)*(.7+.5*vn(vFogW.xz*3.+gt*4.)); }
        diffuseColor.rgb=kc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', `if(vM==12) normal=normalize((viewMatrix*vec4(tn.x,1.,tn.y,0.)).xyz); else { vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU),s1=dFdy(vU); vec3 a=cross(q1,normal),b=cross(normal,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float dt=max(dot(T,T),dot(B,B)), k=dt==0.?0.:inversesqrt(dt); normal=normalize(normal*sqrt(max(.05,1.-dot(tn,tn)))+T*k*tn.x+B*k*tn.y); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=mix(.25,1.,vK.x);'); };
  m.customProgramCacheKey = () => 'tkishi' + inst; return m;
}
