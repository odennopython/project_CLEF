// 拾い物の目印（docs/120）：光の玉と絡む筋をやめ、その物そのものが、濡れた地面に在る。貝は口を開けた二枚貝、瓶は瓶、ほかは布の包み。箱と武具は、まわりの濡れだけ
//  一つに mesh 一つ・材は皆で一つ（前の光の板と同じ数）。光らせない：貝の内の真珠の照りと、濡れの映りだけ。遠くでは、画の上で 5 点を下らない大きさまで太らせる（世界では縮めない）
import { THREE, G } from './engine.js';
const GEO = {}, N3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let MAT = null;
/** 形：[x, y, z, 組]。組 0 濡れ・1 貝の外・2 貝の内・3 瓶・4 布・5 紐。原点は地面 */
function katachi(k) {
  const P = [], K = [], I = [], men = (n, m, f, kumi, ura = 0) => { const b = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { P.push(...f(i / n, j / m)); K.push(kumi, i / n); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * (m + 1) + j, q = [a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1]; if (ura) q.reverse(); I.push(...q); } }, mawasu = (L, kumi, n = 10, yure = 0) => men(L.length - 1, n, (i, j) => { const t = i * (L.length - 1), a = Math.min(L.length - 2, t | 0), u = t - a, r = L[a][0] + (L[a + 1][0] - L[a][0]) * u, y = L[a][1] + (L[a + 1][1] - L[a][1]) * u, h = j * 6.2832, e = 1 + yure * Math.sin(h * 3 + y * 9) * (r > .03 ? 1 : 0); return [Math.sin(h) * r * e, y, Math.cos(h) * r * e]; }, kumi);
  const W = k === 'hako' ? 1.25 : .62; men(2, 20, (i, j) => { const h = j * 6.2832; return [Math.sin(h) * i * W, .03, Math.cos(h) * i * W]; }, 0);
  if (k === 'kai') for (const s of [0, 1]) { /* 二枚の殻：蝶番（z = -.17）から扇に開く。上の殻は 55 度起きる */ const c = s ? Math.cos(.96) : 1, q = s ? Math.sin(.96) : 0, f = naka => (i, j) => { const h = (j - .5) * 2.5, r = i * (.40 - .045 * h * h), x = Math.sin(h) * r, z = Math.cos(h) * r, d = .10 * Math.sin(Math.min(1, i * 1.02) * 3.14) * (1 - .30 * h * h) * (naka ? .72 : 1) + .006 * Math.cos(h * 15) * i, y = s ? d : -d; return [x, .13 + y * c + z * q, -.17 + z * c - y * q]; }; men(6, 14, f(0), 1, s); men(6, 14, f(1), 2, 1 - s); }
  if (k === 'bin') { mawasu([[0, .02], [.085, .03], [.10, .10], [.095, .22], [.045, .29], [.038, .35], [.052, .36], [.052, .39], [0, .395]], 3); }
  if (k === 'nuno') { mawasu([[0, .01], [.19, .02], [.23, .10], [.17, .21], [.05, .27]], 4, 12, .07); mawasu([[.05, .262], [.062, .275], [.05, .29]], 5, 8); mawasu([[.045, .285], [.11, .36], [.13, .35]], 4, 10, .16); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .3, 0), 2.2); return g;
}
const zai = R => MAT ??= new THREE.ShaderMaterial({ name: 'hiroimono', transparent: true, side: 2, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: R.time, fogDensity: { value: R.scene.fog?.density ?? .0011 }, uLow: G.uLow, uAir: G.uAir },
  vertexShader: `attribute vec2 k; varying vec3 w,vFogW,vN; varying vec2 q; varying vec3 l; void main(){ q=k; l=position; vec3 o=modelMatrix[3].xyz; float d=distance(o,cameraPosition), s=k.x<.5?1.:clamp(d*.030/projectionMatrix[1][1]/.17,1.,3.2); /* 遠くでは 5 点を下らない */ vec3 p=position*s; w=(modelMatrix*vec4(p,1.)).xyz; vFogW=w; vN=normalize(mat3(modelMatrix)*normal); vec4 v=viewMatrix*vec4(w,1.); float e=max(.5,-v.z); v.xyz*=1.-min(1.2,.05+.10*e)/e*(k.x<.5?.8:1.); /* 低い草に隠れない分 */ gl_Position=projectionMatrix*v; }`,
  fragmentShader: `#define USE_FOG\n#define STANDARD\nvarying vec3 w,vN,l; varying vec2 q; uniform float t;
${THREE.ShaderChunk.fog_pars_fragment}
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
  void main(){ vec3 V=normalize(cameraPosition-w), N=normalize(vN); if(!gl_FrontFacing) N=-N; if(dot(N,V)<0.) N=-N; float sv=sunVis(w,vec3(0.,1.,0.)); vec3 c; float a=1.;
    if(q.x<.5){ float n=ns(w.xz*4.)*.6+ns(w.xz*13.)*.4, r=q.y+(n-.5)*.42; a=smoothstep(.92,.55,r)*.82; if(a<.02) discard; vec2 f=w.xz*7.; float g1=ns(f+vec2(t*.35,0.)),g2=ns(f.yx-vec2(t*.3,3.)); vec3 m=normalize(vec3((g1-.5)*.14,1.,(g2-.5)*.14)), rr=reflect(-V,m); rr.y=abs(rr.y)+.02; vec3 E=(giLight(w,vec3(0.,1.,0.),rr)+hiFx()*SUN.y*sv)*.3183; float fr=.06+.94*pow(1.-max(dot(m,V),0.),5.), mz=smoothstep(.62,.40,r)*clamp(fr*1.3,0.,.75); c=mix(vec3(.014,.014,.013)*E,min(atmos(rr),vec3(1.15))*.72*mix(1.,giOcc,.7),mz); a=max(a,mz); c=applyFog(c,w)*a; }
    else { vec3 rr=reflect(-V,N); vec3 E=(giLight(w,N,rr)+hiFx()*sv*max(0.,dot(N,SUN)))*.3183; vec3 al; float sp=.04, ko=.35;
      if(q.x<1.5){ float s=.5+.5*sin(q.y*46.+ns(l.xz*20.)*2.); al=mix(vec3(.17,.14,.115),vec3(.42,.37,.31),s*.6+.3*ns(l.xz*30.)); }
      else if(q.x<2.5){ /* 真珠の内：見る角で、桃と青緑が移る */ float f=dot(N,V); vec3 iro=.5+.5*cos(6.2832*(f*1.15+q.y*.35+vec3(0.,.33,.67))); al=mix(vec3(.74,.72,.69),iro,.20); sp=.16; ko=1.; }
      else if(q.x<3.5){ al=vec3(.05,.085,.075); sp=.10; ko=1.; } else if(q.x<4.5) al=vec3(.20,.165,.125)*(.75+.5*ns(l.xy*38.+l.z*21.)); else al=vec3(.30,.07,.04);
      float fr=sp+(1.-sp)*pow(1.-max(dot(N,V),0.),5.); c=al*E+min(atmos(rr),vec3(1.2))*.7*fr*ko*mix(1.,giOcc,.6)+hiFx()*sv*ko*.25*pow(max(dot(rr,SUN),0.),40.); c=applyFog(c,w); }
    gl_FragColor=vec4(c,a); }` });
/** 置く。k は 'kai'（貝）・'bin'（瓶）・'nuno'（布の包み）・'hako'（箱や武具のまわりの濡れ） */
export function hiroimono(R, k) { const s = new THREE.Mesh(GEO[k] ??= katachi(k), zai(R)); s.renderOrder = 8; s.hi9 = k; return s; }
/** 地面に置く。o.position は、前の光と同じ「地面から dy 上」。傾きに寝かせる */
export function suwaru(W, o, y, a = 0) { const p = o.position, h = W.raw(p.x, p.z); if (Math.abs(h - y) < .4) W.normal(p.x, p.z, N3); else N3.copy(UP); o.quaternion.setFromUnitVectors(UP, N3); o.rotateY(a); }
