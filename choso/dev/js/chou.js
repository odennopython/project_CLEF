// 時間の超解像（TAAU）。毎コマ、画素の中の違う所を描き、動いた分だけ前のコマの画をずらして重ねる。描く画素は端末の画素の 5〜6分の1で、重ねた画は端末の画素と同じ細かさになる
//  ・縁ならし（MSAA 4倍）と、拡大の式（mFx・mBig）の代わり。描く面の置き場が4分の1で済む
//  ・動き：地面や物は奥行きとカメラの動きから、体と布は一点ずつ、前のコマの骨と置き方から出す（Ugoki）
//  ・残像止め：一コマ前の奥行きと比べ、物の陰から出て来た所は数え直す。前の画の色が、いまのコマのまわり9画素の色の幅から外れたら、幅の中へ寄せる。大きく外れたら、重ねた数を数え直す
//  ・重ねた数は、履歴の透明度 2bit に 0〜3 で持つ
import * as THREE from 'three';
import { G } from './engine.js';
const hal = (i, b) => { let f = 1, o = 0; while (i > 0) { f /= b; o += f * (i % b); i = i / b | 0; } return o; };
const v = new THREE.Vector3(), cp = new THREE.Vector3(), PC = new THREE.Matrix4();
// 体・布・持ち物の、画の上の動き。いまの骨と一コマ前の骨の両方で同じ点を置き、差を画素ごとに書く（曲がる腕も、なびく外套も、点ごとに正しい）
class Ugoki {
  constructor(R) { this.R = R; this.S = new THREE.Scene(); this.S.matrixWorldAutoUpdate = false; this.K = new Map(); this.L = []; this.t = 0; this.U = { cV: { value: null }, pV: { value: null }, dz: { value: null }, P: { value: null } }; }
  size(W, H) { if (this.T && this.T.width === W && this.T.height === H) { const q = this.T; this.T = this.T0; this.T0 = q; return; } this.T?.dispose(); this.T0?.dispose(); [this.T, this.T0] = [0, 1].map(() => new THREE.WebGLRenderTarget(W, H, { format: THREE.RGFormat, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); }
  mat() { return new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false, uniforms: { ...this.U, pB: { value: null }, pM: { value: new THREE.Matrix4() }, md: { value: 0 } }, vertexShader: `#include <common>
#include <skinning_pars_vertex>
uniform highp sampler2D pB; uniform highp mat4 pV,cV,pM; uniform float md; attribute vec3 pp; varying vec4 vC,vP;
#ifdef USE_SKINNING
mat4 gP(float i){ int s=textureSize(pB,0).x, j=int(i)*4, x=j%s, y=j/s; return mat4(texelFetch(pB,ivec2(x,y),0),texelFetch(pB,ivec2(x+1,y),0),texelFetch(pB,ivec2(x+2,y),0),texelFetch(pB,ivec2(x+3,y),0)); }
#endif
void main(){ vec4 w,p;
#ifdef USE_SKINNING
 vec4 b=bindMatrix*vec4(position,1.); w=(getBoneMatrix(skinIndex.x)*b)*skinWeight.x+(getBoneMatrix(skinIndex.y)*b)*skinWeight.y+(getBoneMatrix(skinIndex.z)*b)*skinWeight.z+(getBoneMatrix(skinIndex.w)*b)*skinWeight.w; p=(gP(skinIndex.x)*b)*skinWeight.x+(gP(skinIndex.y)*b)*skinWeight.y+(gP(skinIndex.z)*b)*skinWeight.z+(gP(skinIndex.w)*b)*skinWeight.w;
#else
 w=modelMatrix*vec4(position,1.); p=pM*vec4(md>.5?pp:position,1.);
#endif
 vC=cV*w; vP=pV*p; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec4 vC,vP; uniform highp sampler2D dz; uniform vec4 P;
void main(){ float sd=abs(P.x/(texelFetch(dz,ivec2(gl_FragCoord.xy),0).r-P.y)); if(vC.w>sd*1.01+.10||vC.w<sd*.985-.06||vP.w<.05) discard; /* 手前過ぎる所＝毛や布の、切り抜かれて見えない所。書くと、後ろの景色が毛と一緒にずれて、縁がざらついた */ gl_FragColor=vec4((vP.xy/vP.w-vC.xy/vC.w)*.5,0.,1.); }` }); }
  /** 式の見本（骨あり・骨なし。潰れた三角一枚）。初めのコマから描いて、幕の裏で組み終え、ずっと手放さない。前は、人が出てから組み始め、会わなくなると式ごと捨てていた */
  mihon() {
    if (this.mhok) return KARA9; const r = this.R.r; if (!this.mh) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), 4)); g.boundingSphere = KYU; const b = new THREE.Bone(), k = new THREE.Skeleton([b]), a = new THREE.SkinnedMesh(g, this.mat()), c = new THREE.Mesh(g, this.mat()), t = this.mt = new THREE.DataTexture(new Float32Array(64), 4, 4, THREE.RGBAFormat, THREE.FloatType); a.add(b); a.bind(k, new THREE.Matrix4()); a.boundingSphere = KYU; t.needsUpdate = true; a.material.uniforms.pB.value = t; this.mh = [a, c]; for (const q of this.mh) { q.frustumCulled = false; q.matrixAutoUpdate = false; } }
    if (this.mh.every(q => { const p = r.properties.get(q.material).currentProgram; return p && (!p.isReady || p.isReady()); })) { this.mhok = 1; return KARA9; } return this.mh;
  }
  /** 描く要があるか：画の外の物と、一コマの動きが .2 画素に満たない物（立っている人の息など）は描かない。跡の無い画素は、止まっている物として前のコマを引くので、違いは .2 画素まで */
  miru(o, k, ppm) {
    const B = o.isSkinnedMesh ? o.skeleton.bones : null, s = o.matrixWorld.elements, sc = Math.hypot(s[0], s[1], s[2]), gs = o.geometry.boundingSphere; let mv = 0; if (B) { const n = B.length, a = k.h9?.length === n * 3 ? k.h9 : (mv = 1e9, k.h9 = new Float32Array(n * 3)); for (let i = 0; i < n; i++) { const e = B[i].matrixWorld.elements, j = i * 3, x = e[12] - a[j], y = e[13] - a[j + 1], z = e[14] - a[j + 2]; mv = Math.max(mv, x * x + y * y + z * z); a[j] = e[12]; a[j + 1] = e[13]; a[j + 2] = e[14]; } mv = Math.sqrt(mv); SP.center.setFromMatrixPosition(B[0].matrixWorld); SP.radius = Math.max(2.4, (gs?.radius ?? 2) * 1.6) * Math.max(1, sc); }
    else { if (!gs) return true; SP.copy(gs).applyMatrix4(o.matrixWorld); const e = k.M.elements, r = gs.radius + gs.center.length(); let q = 0; for (let i = 0; i < 12; i++) if (i % 4 < 3) q = Math.max(q, Math.abs(s[i] - e[i])); mv = Math.hypot(s[12] - e[12], s[13] - e[13], s[14] - e[14]) + q * 2 * r; }
    if (!FR.intersectsSphere(SP)) return false; if (mv * ppm > .2 * Math.max(.5, SP.center.distanceTo(cp) - SP.radius)) k.ug = 24; return (k.ug = (k.ug ?? 0) - 1) > 0; /* 動き終えてから 24 コマは描く。描く・描かないを行き来すると、そのたびに重ねた画が捨てられて、縁がざらつく */
  }
  /** 骨のある体の跡を、まとめて一命令で（hito.js）。式は mat() と同じで、骨の引き方だけが違う */
  gumi() { return this.gu9 ??= { U: this.U, v: `#include <common>
#include <skinning_pars_vertex>
uniform highp mat4 pV,cV; varying vec4 vC,vP; void main(){ vec4 b=bindMatrix*vec4(position,1.), w=(getBoneMatrix(skinIndex.x)*b)*skinWeight.x+(getBoneMatrix(skinIndex.y)*b)*skinWeight.y+(getBoneMatrix(skinIndex.z)*b)*skinWeight.z+(getBoneMatrix(skinIndex.w)*b)*skinWeight.w, p=(mae9(skinIndex.x)*b)*skinWeight.x+(mae9(skinIndex.y)*b)*skinWeight.y+(mae9(skinIndex.z)*b)*skinWeight.z+(mae9(skinIndex.w)*b)*skinWeight.w; vC=cV*w; vP=pV*p; gl_Position=projectionMatrix*viewMatrix*w; }`, f: this.mat().fragmentShader }; }
  // 近くの体と、体の持ち物を拾う（0.25秒に一度）
  kata(n) { for (const [o, k] of this.K) if (k.n < n - 180) { this.K.delete(o); k.m.dispose(); if (k.pp) k.q.geometry.dispose(); const s = o.skeleton; if (s?.pv9 && (s.pn9 < n - 180 || k.n < -1e8)) { s.pv9.dispose(); s.pv9 = null; } } }
  /** 場面から外れた物の跡を、すぐ手放す。体の形と粗い形を掴んでいる */
  wasureru() { const S = this.R.scene; for (const [o, k] of this.K) { let q = o; while (q.parent) q = q.parent; if (q !== S) k.n = -1e9; } this.L = (this.L ?? []).filter(o => { const k = this.K.get(o); return !k || k.n > -1e9; }); this.kata(this.n ?? 0); }
  scan(c, now) { if (now - this.t < 250) return; this.t = now; this.kata(this.n ?? 0); const L = []; this.R.scene.traverseVisible(o => { const m = Array.isArray(o.material) ? o.material.find(q => q?.isMeshStandardMaterial && !q.transparent && q.visible !== false) : o.material; /* 材が二つ以上の体（獣の皮と毛など）も拾う。前は外していて、動く獣の脚が消え、輪郭が砂のように崩れた（docs/81 §48） */ if (!o.isMesh || o.isInstancedMesh || o.userData.crowd /* まとめ描きの入れ物（tanpin.js）。中の物は、一つずつの方で拾う */ || !m?.isMeshStandardMaterial || m.visible === false || m.world && !o.userData.oo || m.transparent || !(o.layers.mask || o.userData.held)) return; let q = o; while (q.parent && q.parent !== this.R.scene) q = q.parent; const d = v.setFromMatrixPosition(o.isSkinnedMesh && o.skeleton ? o.skeleton.bones[0].matrixWorld : o.matrixWorld).distanceTo(c); if (d < [45, 30, 22, 16][this.R.karu ?? 0] || o.userData.oo && d < 260 || o.geometry.attributes.position?.version > 1 && !o.isSkinnedMesh) L.push([o.userData.oo ? 0 : d, o]); }); L.sort((a, b) => a[0] - b[0]); this.L = L.slice(0, 48).map(q => q[1]); }
  kaku(c, VP, pVP, rt, P, ok) {
    const { R, S } = this, now = performance.now(); this.size(rt.width, rt.height); this.scan(cp.setFromMatrixPosition(c.matrixWorld), now); S.children.length = 0; const HI = R.crowd?.H, Lh = [];  FR.setFromProjectionMatrix(VP); const ppm = rt.height / 2 * c.projectionMatrix.elements[5]; const A = []; const n = this.n = (this.n ?? 0) + 1;
    for (const o of this.L) { const g = o.geometry, pa = g.attributes.position; if (!pa || o.isSkinnedMesh && !o.skeleton?.boneMatrices) continue; let k = this.K.get(o); if (!k) { const m = this.mat(), q = o.isSkinnedMesh ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m); q.matrixAutoUpdate = false; q.frustumCulled = false; if (o.isSkinnedMesh) q.bind(o.skeleton, o.bindMatrix); this.K.set(o, k = { q, m, M: new THREE.Matrix4(), n: 0 }); }
      const q = k.q, U = k.m.uniforms, mi = pa.version > 1 && !o.isSkinnedMesh || this.miru(o, k, ppm) /* 布は点が動くので、いつも描く */, on = ok && k.n === n - 1 && mi; q.matrixWorld.copy(o.matrixWorld); const he = o.isSkinnedMesh && HI?.ato(o); if (he) { if (ok && mi && k.n === n - 1) Lh.push(he); k.n = n; continue; } if (o.isSkinnedMesh) { q.boundingSphere = o.boundingSphere ?? KYU; /* 元の体の球を借りる。無いと three が、並べ替えのために全部の点を画面側の計算で骨に沿って動かす（敵が一体現れるたびに 1〜3万点） */ q.geometry = g; const K = o.skeleton; if (!K.pv9 || K.pv9.image.width !== K.boneTexture?.image.width) { if (!K.boneTexture) continue; const w = K.boneTexture.image.width; K.pv9 = new THREE.DataTexture(new Float32Array(w * w * 4), w, w, THREE.RGBAFormat, THREE.FloatType); K.pn9 = 0; } U.pB.value = K.pv9; k.on = on && K.pn9 === n - 1; if (k.on) S.children.push(q); A.push(K); }
      else { U.pM.value.copy(k.M); if (k.v !== undefined && k.v !== pa.version || k.pp) { if (!k.pp) { const G = new THREE.BufferGeometry(); G.setAttribute('position', pa); if (g.index) G.setIndex(g.index); G.setAttribute('pp', k.pp = new THREE.BufferAttribute(new Float32Array(pa.array), 3)); q.geometry = G; k.new = 1; } U.md.value = 1; } else q.geometry = g; if (on && !k.new) S.children.push(q); k.new = 0; k.v = pa.version; }
      k.n = n; }
    S.children.push(...this.mihon()); if (HI?.E.size) HI.atoKaku(S, Lh, this.gumi());
    const U = this.U; U.cV.value = VP; U.pV.value = pVP; U.dz.value = rt.depthTexture; U.P.value = P; const r = R.r, ac = r.autoClear; r.getClearColor(CC); const ca = r.getClearAlpha(); r.setRenderTarget(this.T); r.setClearColor(0xffffff, 1); r.autoClear = false; const gl = r.getContext(); r.state.buffers.color.setMask(true); gl.clearBufferfv(gl.COLOR, 0, NAI); if (S.children.length) { const sm = r.shadowMap.enabled; r.shadowMap.enabled = false; const mz = r.matazu; r.matazu = true; /* 式が組み上がるまで待たない */ r.honeTome = true; /* 骨は、いま場面を描いた時のまま。二度計算して二度送らない */ try { r.render(S, c); } finally { r.honeTome = false; r.matazu = mz; r.shadowMap.enabled = sm; r.autoClear = ac; /* 途中で誤っても、影を切ったままにしない（切れたままだと、全部の材質がもう一組、組み直される） */ } } r.autoClear = ac; r.setClearColor(CC, ca);
    for (const o of this.L) { const k = this.K.get(o); if (!k || k.n !== n) continue; k.M.copy(o.matrixWorld); if (k.pp) { k.pp.array.set(o.geometry.attributes.position.array); k.pp.needsUpdate = true; } } for (const K of new Set(A)) { K.pv9.image.data.set(K.boneMatrices.subarray(0, K.pv9.image.data.length)); K.pv9.needsUpdate = true; K.pn9 = n; r.initTexture(K.pv9); /* いま送る。次のコマの跡を描く合間に送ると、そこで描く先が切れる */ } S.children.length = 0;
  }
}
const KARA9 = [], FR = new THREE.Frustum(), SP = new THREE.Sphere(), KYU = new THREE.Sphere(new THREE.Vector3(), 3), CC = new THREE.Color(), NAI = new Float32Array([9, 9, 9, 9]);
export class Chou {
  constructor(R) {
    this.R = R; this.i = 0; this.N = 32; this.J = [0, 0]; this.ok = 0; this.VP = new THREE.Matrix4(); this.pVP = new THREE.Matrix4(); this.ug = new Ugoki(R); this.P9 = new THREE.Vector4(); this.pp = new THREE.Vector3(1e9, 0, 0);
    const U = this.U = { a: { value: null }, dz: { value: null }, h: { value: null }, j: { value: new THREE.Vector2() }, rs: { value: new THREE.Vector2() }, os: { value: new THREE.Vector2() }, P: { value: new THREE.Vector4() }, M: { value: new THREE.Matrix4() }, vl: { value: null }, pv: { value: null }, pj: { value: new THREE.Vector2() }, fst: { value: 1 }, t: { value: 0 }, pk: { value: 0 }, pd: { value: null } };
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v;
uniform sampler2D a,h; uniform highp sampler2D dz; uniform vec2 j,rs,os; uniform vec4 P; uniform highp mat4 M; uniform highp sampler2D vl; uniform float fst,t,pk; uniform sampler2D pd; uniform highp sampler2D pv; uniform vec2 pj;
vec3 Yc(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 Rg(vec3 c){ return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); }
float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec4 cr(vec2 u){ vec2 p=u*os-.5, i=floor(p), f=p-i, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w12=w1+w2, o=w2/w12, A=(i-.5)/os, B=(i+.5+o)/os, C=(i+2.5)/os; vec4 a=textureLod(h,vec2(B.x,A.y),0.), b=textureLod(h,vec2(A.x,B.y),0.), c=textureLod(h,B,0.), d=textureLod(h,vec2(C.x,B.y),0.), e=textureLod(h,vec2(B.x,C.y),0.); float na=w12.x*w0.y, nb=w0.x*w12.y, nc=w12.x*w12.y, nd=w3.x*w12.y, ne=w12.x*w3.y; vec4 s=(a*na+b*nb+c*nc+d*nd+e*ne)/(na+nb+nc+nd+ne); return clamp(s,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e)))); /* 行き過ぎ（縁の白い縁取り）を止める */ }
void main(){ vec2 p=v*rs+j-.5; ivec2 ip=ivec2(floor(p+.5)), mx=ivec2(rs)-1; vec2 f=p-vec2(ip); float U0=os.x/rs.x;
 vec3 m2=vec3(0.),cs=vec3(0.),cw=vec3(0.); float ws=0.,ww=0.,zb=2.,best=9.; ivec2 zo=ivec2(0);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ ivec2 q=clamp(ip+ivec2(x,y),ivec2(0),mx); vec3 c=Yc(texelFetch(a,q,0).rgb); vec2 d=vec2(x,y)-f; float l=dot(d,d); float w=exp(-l*1.2), s=exp(-l*5.); cw+=c*w; m2+=c*c*w; ww+=w; cs+=c*s; ws+=s; best=min(best,l); float z=texelFetch(dz,q,0).r; if(z<zb){ zb=z; zo=q; } }
 cw/=ww; cs/=ws; m2=sqrt(max(m2/ww-cw*cw,0.)); /* 幅は、出す画素の位置で重みを付けて量る。升ごとに量ると、寄せた所が四角く見える */
 vec2 uc=(vec2(zo)+.5-j)/rs; float d=min(abs(P.x/(zb-P.y)),9000.); vec3 q=vec3((uc*2.-1.)*P.zw*d,-d); vec4 pc=M*vec4(q,1.); vec2 ve=texelFetch(vl,zo,0).rg; bool fig=ve.x<5.;
 vec2 mv=fig?ve:(pc.xy/pc.w*.5+.5)-uc, hu=v+mv; float vel=length(mv*os);
 float n=0.,kc=0.; vec3 H=cw; bool ok=fst<.5&&hu.x>0.&&hu.y>0.&&hu.x<1.&&hu.y<1.&&pc.w>0.;
 if(ok){ vec4 q4=cr(hu); n=floor(textureLod(h,hu,0.).a*3.+.5); H=Yc(clamp(q4.rgb,0.,1.)); float still=1.-smoothstep(.0,1.5,vel); /* 前のコマの奥行き（隅の陰の絵の b）より奥に居たはずの所は、物の陰から出て来た所 */ float loose=0.; if(pk>.5){ ivec2 ps=textureSize(pd,0), p0=ivec2(floor(hu*vec2(ps)-.5)); vec4 pz=vec4(texelFetch(pd,clamp(p0,ivec2(0),ps-1),0).b,texelFetch(pd,clamp(p0+ivec2(1,0),ivec2(0),ps-1),0).b,texelFetch(pd,clamp(p0+ivec2(0,1),ivec2(0),ps-1),0).b,texelFetch(pd,clamp(p0+1,ivec2(0),ps-1),0).b)*300.; float zx=max(max(pz.x,pz.y),max(pz.z,pz.w)), zn=min(min(pz.x,pz.y),min(pz.z,pz.w)); bool wa=false; if(!fig){ ivec2 pi=ivec2(floor(hu*rs+pj)); for(int i=0;i<5;i++){ vec2 e=texelFetch(pv,clamp(pi+(i<1?ivec2(0):i<3?ivec2(i*2-3,0):ivec2(0,i*2-7)),ivec2(0),mx),0).rg; if(e.x<5.&&length((e-mv)*os)>.7) wa=true; } } /* 前のコマで、体がそこに居た */ bool ar=false; if(!fig) for(int i=0;i<4;i++) zn=min(zn,texelFetch(pd,clamp(p0+ivec2((i&1)*3-1,(i>>1)*3-1),ivec2(0),ps-1),0).b*300.); if(!fig&&zn<290.&&pc.w>zn*1.05+.25){ vec4 o4=M*vec4(q*(zn/max(d,.01)),1.); /* 手前の物と自分とで、画の上の動きが違う＝視差で現れた所。動きが同じ（止まっている・その場で見回す）なら、縁の画をそのまま重ねる */ ar=length((o4.xy/o4.w*.5+.5-uc-mv)*os)>.5; } if(ar||wa) n=0.; else loose=fig?0.:1.-.6*smoothstep(.0,.08,(zx-zn)/max(zx,1.)); } float ga=mix(mix(1.5,2.4,still),mix(1.9,3.2,still),loose); vec3 e=m2*ga+.004, lo=cw-e, hi=cw+e; vec3 c=(lo+hi)*.5, x=(hi-lo)*.5+1e-4, o=H-c, k=abs(o)/x; float mm=max(k.x,max(k.y,k.z)); if(mm>1.){ H=c+o/mm; kc=smoothstep(1.3,3.,mm)*.45; if(mm>3.) n=min(n,1.); } }
 float cf=exp(-best*U0*U0*.9), rn=hh(gl_FragCoord.xy*.731+t*7.), al=n<.5?1.:n<1.5?.45*mix(.6,1.,cf):n<2.5?.20*mix(.4,1.,cf):mix(.06,.085,smoothstep(0.,6.,vel))*mix(.15,1.,cf);
 al=max(al,kc); vec3 cur=mix(mix(cw,cs,n<.5?0.:n<1.5?.25:n<2.5?.6:1.),cw,min(1.,kc*2.)); vec3 o=Rg(mix(H,cur,al)); gl_FragColor=vec4(o+(hh(gl_FragCoord.xy+t)-.5)/1023.,(n<.5?1.:n<1.5?(rn<.5?2.:1.):n<2.5?(rn<.22?3.:2.):3.)/3.); }` });
  }
  // 描く直前：カメラの写し方を、画素の中で少しずらす。描いた後に戻す
  yure(c, W, H, oW) { const E = c.projectionMatrix.elements, k = this.i++ % this.N + 1; this.VP.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.e8 = E[8]; this.e9 = E[9]; const x = this.J[0] = hal(k, 2) - .5, y = this.J[1] = hal(k, 3) - .5; E[8] -= 2 * x / W; E[9] -= 2 * y / H; G.uLb.value = Math.min(1, W / oW * LBK.k); G.uTa.value = this.i % 64; }
  kiru(v) { if (v) { G.uLb.value = 1; G.uTa.value = -1; } }
  modosu(c) { const E = c.projectionMatrix.elements; E[8] = this.e8; E[9] = this.e9; }
  size(w, h) { if (this.h && this.h[0].width === w && this.h[0].height === h) return; this.h?.forEach(x => x.dispose()); this.h = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { format: THREE.RGBAFormat, type: 33640 /* 10bit×3＋2bit（vendor/three.module.js に足した口） */, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); this.ok = 0; }
  // 描いた直後（粗い形に替えた体を戻す前）に、体の動きを書く
  ugoki(rt, P) { const c = this.R.cam; cp.setFromMatrixPosition(c.matrixWorld); if (cp.distanceTo(this.pp) > 6) this.ok = 0; this.pp.copy(cp); this.P9.copy(P); const E = c.projectionMatrix.elements; E[8] = this.e8 - 2 * this.J[0] / rt.width; E[9] = this.e9 - 2 * this.J[1] / rt.height; try { this.ug.kaku(c, this.VP, this.pVP, rt, this.P9, this.ok); } finally { this.modosu(c); } }
  // 重ねる。返すのは、端末の画素の大きさの画
  kasaneru(src, rt, P, time) {
    const { R, U: u } = this, c = R.cam; this.size(R.oW, R.oH); 
    u.a.value = src.texture; u.vl.value = this.ug.T.texture; u.pv.value = this.ug.T0.texture; u.pj.value.set(this.J0?.[0] ?? 0, this.J0?.[1] ?? 0); this.J0 = [...this.J]; u.dz.value = rt.depthTexture; u.h.value = this.h[0].texture; u.j.value.set(this.J[0], this.J[1]); u.rs.value.set(rt.width, rt.height); u.os.value.set(R.oW, R.oH); u.P.value.copy(P); u.t.value = time % 10; u.fst.value = this.ok ? 0 : 1; u.pk.value = R.tier > 1 && this.az ? 1 : 0; u.pd.value = R.aoT[2].texture; this.az = R.tier > 1; const V = this.ok ? this.pVP : this.VP; PC.multiplyMatrices(V, c.matrixWorld); u.M.value.copy(PC);
    R.pass(this.m, this.h[1]); this.h.reverse(); { const A = R.aoT, q = A[1]; A[1] = A[2]; A[2] = q; } this.pVP.copy(this.VP); this.ok = 1; return this.h[0];
  }
}
export const LBK = { k: 1.2 };
