// 煙・炎・土煙・水しぶき・粒（docs/36）。流れを解いて焼いた 8×8 の動く絵を、日・空・灯で照らして描く
//   描く命令は一つ。奥から並べ、前掛けの透明度で、煙（隠す）と火の粉（足す）を同じ束で混ぜる
//   絵は 濃さ・右からの光・左からの光・上からの光 の4成分。日の向きで配り直すので、日なた・日陰・夜の灯のどれでも立体に見える
import { THREE, G, SUN, fxSheets } from './engine.js';
const V3 = THREE.Vector3, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x)), N = 560;
export const SMOKE = 0, FIRE = 1, TSUCHI = 2, CROWN = 3, SPRAY = 4, GRAIN = 5, EMBER = 6;
// 土地の粉の色（物の色。光は別に掛かる）。world.region の並び：白塩・葦・苔・炉浜・裂け嶺・霜・漂着の島
const TSUCHI_C = [[.58, .55, .50], [.33, .275, .195], [.33, .29, .215], [.19, .175, .165], [.225, .205, .185], [.74, .78, .84], [.37, .315, .235]], SHIO_C = [.62, .60, .56];

// 動く絵。life.js の煙と焚き火も同じ物を使う。ok は、届いたら 1
const blank = new THREE.DataArrayTexture(new Uint8Array(4 * 8), 1, 1, 8); blank.needsUpdate = true; export const SHEET = { value: blank }, SHEETOK = { value: 0 };
export const CELL = `vec4 cell(vec2 u,float s,float f){ vec2 c=vec2(mod(f,8.),floor(f/8.)); vec3 p=vec3((c.x+u.x)/8.,1.-(c.y+1.-u.y)/8.,s*2.); return vec4(texture(uK,p).rg,texture(uK,p+vec3(0.,0.,1.)).rg); }
`, FOUR = `// 四方の絵を、光の向きで混ぜる。後ろから来る光は、薄い所ほど通る
float four(vec4 t,vec3 l){ vec3 w=l*l; float m=max(t.a,max(t.g,t.b)); return w.x*(l.x>0.?t.g:t.b)+w.y*(l.y>0.?t.a:.10+.30*(1.-t.a))+w.z*(l.z>0.?.35+.65*m:mix(1.25,.16,t.r)); }
`, HI = `vec3 hiC(float h){ return vec3(h*(1.1+1.5*h),h*h*(.55+.75*h),h*h*h*h*.55); }\n`;

const LIT = () => THREE.ShaderChunk.fog_pars_fragment.replace('varying vec3 vFogW;', 'vec3 vFogW;');
const VS = () => `
attribute vec4 aP,aV,aC,aT,aG; uniform float uPx;
varying vec2 q; varying vec3 vW; flat varying vec4 vC,vK,vG,vL,vM; flat varying vec3 vS,vU,vD,vA,vT; flat varying vec2 vF;
${LIT()}
void main(){ float ty=floor(aV.w+.001), sd=aT.z; vec4 m=viewMatrix*vec4(aP.xyz,1.); vec3 U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz, s=(viewMatrix*vec4(aV.xyz,0.)).xyz; vec2 p=position.xy, ax=vec2(1.,0.); float px=-m.z*2./(projectionMatrix[1][1]*uPx), w=aP.w, al=aC.a, fl=ty==4.?(s.x<0.?-1.:1.):sd>.5?-1.:1.;
 vec3 L=aP.xyz; q=p; vK=vec4(ty,sd,1.,aG.w);
 if(ty<4.5){ // 絵。土煙と冠は地面から立つ：板の下に地面の線がある
  L.y+=w*.45; vec3 X=vec3(1.,0.,0.), Y=vec3(0.,1.,0.);
  if(ty==2.||ty==3.){ Y=normalize(mix(Y,U,.55)); m.xyz+=Y*w*(ty==2.?.50:.80); } else { float r=aT.y; if(ty==4.) r=atan(s.y*fl,s.x*fl); ax=vec2(cos(r),sin(r)); X=vec3(ax,0.); Y=vec3(-ax.y,ax.x,0.); if(ty==4.) m.xyz+=X*fl*w*.82; }
  m.xyz+=(X*p.x*fl+Y*p.y)*w; al*=smoothstep(.15,.9,-m.z-w*.25);
  vF=vec2(ty==4.?3.:ty,aT.x);
 } else { // 粒。速さの向きへ伸びる
  float ls=length(s.xy); if(ls>1e-4) ax=s.xy/ls; w=max(w,px*.60); al*=clamp(aP.w/w,.35,1.); float hl=max(w,ls*aT.x*.5); vK.z=hl/w; m.xy+=ax*p.x*hl+vec2(-ax.y,ax.x)*p.y*w; if(ty==6.) m.xy-=ax*(hl-w); vF=vec2(0.); }
 vW=cameraPosition+m.xyz*mat3(viewMatrix); vG=vec4(aG.xyz,ty<4.5?max(.05,aP.w*.22):-1.);
 gl_Position=projectionMatrix*m; if(ty<4.5){ vec4 z=projectionMatrix*vec4(m.xy,m.z+min(aP.w*.45,-m.z*.3),1.); gl_Position.z=z.z/z.w*gl_Position.w; } // 奥行きだけ手前へ寄せ、体や岩との切り口を見せない
 // 光は板の中心で一度だけ
 vec3 dL=vec3(0.); float bw=1e-4; for(int i=0;i<4;i++){ vec3 d=uLP[i].xyz-L; float k=max(0.,1.-dot(d,d)/(uLP[i].w*uLP[i].w))*dot(uLC[i],vec3(.4)); dL+=normalize(d+1e-3)*k; bw+=k; } dL=bw>.001?normalize(dL+vec3(0.,1e-3,0.)):vec3(0.,1.,0.);
 if(ty==6.||ty==1.){ vS=vU=vD=vA=vec3(0.); } else { vS=vec3(4.7,2.8,1.5)*sunVis(L,vec3(0.,1.,0.)); vU=giLight(L,vec3(0.,1.,0.),vec3(0.,1.,0.))*.318; vD=giLight(L,vec3(0.,-1.,0.),vec3(0.,1.,0.))*.318; vA=lampLight(L,dL); }
 mat3 V=mat3(viewMatrix); vec3 a=V*SUN, b=V*dL; mat2 R=mat2(ax.x,-ax.y,ax.y,ax.x); a.xy=R*a.xy; b.xy=R*b.xy; if(ty<4.5){ a.x*=fl; b.x*=fl; } vL=vec4(a,0.); vM=vec4(b,0.);
 vec3 f0=applyFog(vec3(0.),L); vT=max(applyFog(vec3(1.),L)-f0,vec3(0.)); if(ty<5.5&&ty!=1.) vA*=1.; vC=aC; vC.a=al; vG.xyz=vec3(aG.x-aG.y*aP.x-aG.z*aP.z,aG.y,aG.z); vFogW=f0; vD=ty==6.||ty==1.?vec3(0.):vD; vFa=f0; }`.replace('flat varying vec2 vF;', 'flat varying vec2 vF; flat varying vec3 vFa;');
const FS = `
varying vec2 q; varying vec3 vW; flat varying vec4 vC,vK,vG,vL,vM; flat varying vec3 vS,vU,vD,vA,vT; flat varying vec2 vF; flat varying vec3 vFa; uniform highp sampler2DArray uK;
${CELL}float h1(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
${FOUR}${HI}void main(){ float ty=vK.x, a; vec3 c; float g=1.;
 if(vG.w>0.){ float h=vW.y-(vG.x+vG.y*vW.x+vG.z*vW.z); g=smoothstep(0.,1.,h/vG.w+.12); }
 if(ty<4.5){ vec2 u=q*.5+.5; float f=vF.y, f0=floor(f); float top=ty==3.?31.:63.; vec4 t0=cell(u,vF.x,min(f0,top)), t1=cell(u,vF.x,ty==1.?mod(f0+1.,64.):min(f0+1.,top)), t=mix(t0,t1,f-f0);
  if(t.r<.004) discard;
  if(ty==1.){ float h=t.g*t.r; c=hiC(h)*vC.rgb; a=t.r*.42; gl_FragColor=vec4(c*vC.a*vT,a*vC.a*g); return; }
  a=clamp(t.r*vC.a,0.,1.); vec3 S=vS*four(t,vL.xyz)*.40+vA*four(t,vM.xyz)*.42+mix(vD,vU,.18+.82*t.a)*(.50+.50*max(t.a,max(t.g,t.b)));
  c=vC.rgb*(S+vK.w); if(ty>2.5) c+=vS*.05*smoothstep(.62,.95,max(t.a,max(t.g,t.b)));
 } else if(ty<5.5){ float r=vK.z<1.4?1.+.35*(h1(vec2(floor(atan(q.y,q.x)*1.6+vK.y*9.),vK.y*31.))-.5):1.; vec2 e=vec2(max(0.,abs(q.x)*vK.z-(vK.z-1.)),q.y); a=smoothstep(1.,.55,length(e)*r); if(a<.01) discard; vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q)))); c=vC.rgb*(vS*(.10+.26*max(0.,dot(n,vL.xyz)))+vA*.3+mix(vD,vU,.5+.5*n.y)); if(vK.w>.5) c=c*.55+vS*.55*pow(max(0.,dot(n,normalize(vL.xyz+vec3(0.,0.,1.)))),24.); a*=vC.a;
 } else { float k=mix(.12,1.,smoothstep(-1.,.8,q.x)); a=smoothstep(1.,.15,abs(q.y)/k)*smoothstep(-1.,.1,q.x)*(1.-smoothstep(.8,1.,q.x)*.7); if(a<.01) discard; gl_FragColor=vec4(vC.rgb*a*vC.a*vT,0.); return; }
 a*=g; gl_FragColor=vec4((c*vT+vFa)*a,a); }`;

export class Particles {
  constructor(R, W, wet) {
    this.R = R; this.W = W; this.wet = wet; this.p = []; this.free = [...Array(N)].map(() => ({})); this.t = 0; this.src = new Set(); this.wind = { x: .45, z: .22 }; this.ord = new Uint16Array(N); this.dep = new Float32Array(N);
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; this.A = ['aP', 'aV', 'aC', 'aT', 'aG'].map(k => { const t = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); return t; });
    const m = this.m = new THREE.ShaderMaterial({ name: 'kemuri', defines: { STANDARD: 1 }, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...G, uPx: { value: 800 }, uK: SHEET }, vertexShader: VS(), fragmentShader: FS });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; R.scene.add(this.mesh);
  }
  /** 動く絵を読む。届くまでは粒と火の粉だけを描く */
  load() { return this.ld ??= fxSheets(['kemuri', 'honoo', 'tsuchi', 'shibuki']).then(t => { blank.dispose(); SHEET.value = t; SHEETOK.value = 1; this.ok = 1; }, e => { console.warn('煙の絵を読めない', e.message ?? e); this.ld = null; this.rt = this.t + 8; }); }
  ground(x, y, z) { const W = this.W, g = W.ground?.(x, z, y + .3); return g > y - 2.5 ? g : -1e4; }
  /** 粉の色：立っている所の土から */
  iro(p) { const W = this.W, c = TSUCHI_C[W.region?.(p.x, p.z) ?? 6] ?? TSUCHI_C[6], A = W.ecoA?.[1]; if (!A) return c; const i = cl(Math.round((p.x + 2560) / 4), 0, 1280), j = cl(Math.round((p.z + 2560) / 4), 0, 1280), k = cl(A[j * 1281 + i] / 255 * 1.2, 0, 1); return [0, 1, 2].map(n => c[n] + (SHIO_C[n] - c[n]) * k); }
  /** 一つ出す。ty 種類、w 半分の幅 m、L 寿命、o: g 重さ d 抵抗 gw 広がり em 自分の明るさ st 伸び（秒） wi 風に乗る割合 tu 乱れ fr 速さの緩み fps くり返し */
  put(ty, p, v, w, col, al, L, o = {}) {
    let q = this.free.pop(); if (q) this.p.push(q); else q = this.p[this.k = ((this.k ?? 0) + 7) % this.p.length];
    q.ty = ty; q.x = p.x; q.y = p.y; q.z = p.z; q.u = v?.x ?? 0; q.v = v?.y ?? 0; q.w = v?.z ?? 0; q.r = w; q.c = col; q.al = al; q.l = q.L = L; q.g = o.g ?? 0; q.d = o.d ?? 1; q.gw = o.gw ?? 0; q.em = o.em ?? 0; q.st = o.st ?? .02; q.wi = o.wi ?? 0; q.tu = o.tu ?? 0; q.fr = o.fr ?? .75; q.fps = o.fps ?? 0; q.s = Math.random(); q.ro = o.ro ?? 0; q.rs = o.rs ?? 0; q.y0 = o.y0 ?? -1e4; q.gx = o.gx ?? 0; q.gz = o.gz ?? 0; q.bo = o.bo ?? 0; q.in = o.in ?? .1; q.nw = 1; q.own = null; return q;
  }
  // ---- 前からの呼び方（約50か所）。色と大きさから種類を選ぶ
  add(p, v, col, sz, l, g = -9, dr = 1, gr = 0) {
    const m = Math.max(col[0], col[1], col[2]), a = col[3] ?? 1;
    if (m > 1.5) return this.put(EMBER, p, v, Math.min(.022, sz * .42), col, a, l, { g: g * .6, d: dr + .6, st: .024, tu: 2.4, wi: .8 });
    if (sz < .075) return this.put(GRAIN, p, v, sz * .42, col, a, l, { g, d: dr, st: .018, em: col[2] > col[0] * 1.04 && col[1] > .28 ? 1 : 0 });
    return this.put(SMOKE, p, v, sz * .95, col, Math.min(1, a * 1.5), l * 1.15, { g: g > -2 ? g : g * .25, d: dr + .5, gw: gr * .8 + sz * .5, ro: rnd(0, 6.28), rs: rnd(-.5, .5), wi: .7, tu: .5 });
  }
  burst(p, n, sp, col, sz, l, o = {}) { for (let i = 0; i < n; i++) { const v = new V3(rnd(-1, 1), rnd(-.6, 1), rnd(-1, 1)).normalize().multiplyScalar(sp * rnd(.3, 1)); if (o.d) v.addScaledVector(o.d, sp * .8); v.y += o.up ?? 0; this.add(o.r ? { x: p.x + rnd(-o.r, o.r), y: p.y, z: p.z + rnd(-o.r, o.r) } : p, v, col, sz * rnd(.5, 1.4), l * rnd(.5, 1.2), o.g ?? -9, o.dr ?? 1, o.gr ?? 0); } }
  plane(p) { const y = this.ground(p.x, p.y, p.z); if (y < -9e3) return { y0: -1e4 }; const e = .5, W = this.W, f = (x, z) => W.ground(x, z, p.y + .5), k = q => cl(Number.isFinite(q) ? q : 0, -.9, .9); return { y0: y, gx: k((f(p.x + e, p.z) - f(p.x - e, p.z)) / (2 * e)), gz: k((f(p.x, p.z + e) - f(p.x, p.z - e)) / (2 * e)) }; }
  /** 土煙。n 量、s 大きさ。足もとの小さな物から、主が地面を打つ物まで */
  dust(p, n = 16, s = 1, col = null) {
    if (this.wet?.(p) > .03) return this.splash(p, Math.max(3, n >> 1), s * .8);
    const c = col ?? this.iro(p), P = this.plane(p), k = Math.pow(n / 16, .4), w = 1.15 * s * k, y = P.y0 > -9e3 && p.y - P.y0 < .8 ? P.y0 : p.y, big = n >= 22 ? 1 : 0; if (P.y0 < -9e3) P.y0 = -1e4;
    this.put(TSUCHI, { x: p.x, y, z: p.z }, { x: 0, y: 0, z: 0 }, Math.max(.22, w), c, cl(.62 * Math.sqrt(k), .3, .85), rnd(1.25, 1.55) * Math.pow(Math.max(.4, s), .35), { ...P, gw: w * .14, wi: .25, fr: .62, in: .03 });
    const m = big ? 6 : n > 8 ? 2 : n > 3 ? 1 : 0; for (let i = 0; i < m; i++) { const a = rnd(0, 6.283), r = big ? .75 * w : .3 * w, u = big ? 2.6 * s : 1.1 * s; this.put(i & 1 ? SMOKE : TSUCHI, { x: p.x + Math.cos(a) * r, y: y + (i & 1 ? .16 * w : 0), z: p.z + Math.sin(a) * r }, { x: Math.cos(a) * u, y: i & 1 ? .5 * s : 0, z: Math.sin(a) * u }, w * rnd(.42, .7), c, rnd(.25, .42), rnd(1.4, 2.3), { ...P, y0: P.y0, gw: w * .30, d: 2.6, wi: .5, tu: .3, ro: i & 1 ? rnd(-.6, .6) : 0, rs: i & 1 ? rnd(-.3, .3) : 0, fr: .7 }); }
    if (n >= 24) this.yugami({ x: p.x, y: y + .3, z: p.z }, .4, 1.6 * w + 1, .010, .30);
    const t = Math.min(14, n > 4 ? Math.round(n * .5) : 0), e = c.map(x => x * .62); for (let i = 0; i < t; i++) { const a = rnd(0, 6.283), u = rnd(.6, 2.6) * Math.sqrt(s); this.put(GRAIN, { x: p.x, y: y + .04, z: p.z }, { x: Math.cos(a) * u, y: rnd(1, 3.4) * Math.sqrt(s), z: Math.sin(a) * u }, rnd(.006, .020) * Math.sqrt(s), e, 1, rnd(.5, .9), { g: -9.8, d: .6, bo: 1, y0: P.y0 }); }
  }
  /** 水しぶき。冠が立ち、ちぎれて粒になって落ちる */
  splash(p, n = 8, s = 1) {
    const w0 = this.wet?.(p) ?? 0, y = p.y + (w0 > 0 && w0 < 3 ? w0 : 0), k = Math.pow(n / 14, .45), w = .62 * s * k, c = [.60, .64, .66], P = { y0: y };
    this.put(CROWN, { x: p.x, y, z: p.z }, { x: 0, y: 0, z: 0 }, Math.max(.10, w), c, .85, cl(.48 + w * .22, .42, 1.1), { ...P, gw: w * .25, fr: 1, in: .02 });
    if (n >= 20) { for (let i = 0; i < 3; i++) { const a = rnd(0, 6.283); this.put(CROWN, { x: p.x + Math.cos(a) * w * .45, y, z: p.z + Math.sin(a) * w * .45 }, { x: 0, y: 0, z: 0 }, w * rnd(.5, .8), c, .7, rnd(.5, .85), { ...P, gw: w * .3, fr: 1, in: .02 }); } this.put(SMOKE, { x: p.x, y: y + w * .4, z: p.z }, { x: 0, y: .8 * s, z: 0 }, w * .8, c, .20, 1.3, { ...P, gw: w * .8, d: 2, wi: .8, ro: rnd(0, 6) }); }
    const t = Math.min(16, Math.round(n * .7)); for (let i = 0; i < t; i++) { const a = rnd(0, 6.283), u = rnd(.5, 2.2) * Math.sqrt(s); this.put(GRAIN, { x: p.x, y: y + .03, z: p.z }, { x: Math.cos(a) * u, y: rnd(1.4, 3.6) * Math.sqrt(s), z: Math.sin(a) * u }, rnd(.004, .013) * Math.sqrt(s), [.62, .68, .70], .8, rnd(.4, .8), { g: -9.8, d: .5, st: .026, em: 1, y0: y }); }
  }
  /** 燃え続ける火。me は持ち主（毎コマ呼ぶ。呼ばなくなれば消える）。w 半分の幅 m、p は火の根もと。lean は横への倒れ */
  hi(me, p, w, col, al = 1, lean = 0) { let q = me.hiq; if (!q || q.own !== me) { q = me.hiq = this.put(FIRE, p, null, w, col, al, .25, { fps: 27, d: 0 }); q.own = me; } q.l = q.L = .25; q.r = w; q.c = col; q.al = al; q.ro = lean; const c = Math.cos(lean); q.x = p.x; q.y = p.y + w * .62 * c; q.z = p.z; return q; }
  /** 残響（死んだ所に残る物）と、落ちている品。光の玉は置かない：地面の灰と塩が寄り集まり、細く立ちのぼる。返す物は場面に置いて使い、外せば止まる */
  tama(k = 'shina') {
    const o = new THREE.Object3D(), me = { tick: dt => this.tamaStep(me, dt), o, k, a: rnd(0, 6.28), n: 0, m: 0, e: rnd(0, 1.5), far: 0 }; this.R.scene.add(o); this.src.add(me); return o;
  }
  tamaStep(q, dt) {
    const o = q.o; if (!o.parent) { this.src.delete(q); return; } if (!o.visible) return; const c = this.R.cam.position, p = o.position, d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); if (d > 220) return; dt = Math.min(dt, .1); q.a += dt * 1.1;
    if (d < 45 && (q.y === undefined || (q.yt = (q.yt ?? 0) - dt) < 0)) { q.yt = 3; const g = this.ground(p.x, p.y, p.z); q.y = g > -9e3 && p.y - g < 2.6 ? g : p.y - .65; } const y = q.y ?? p.y - .65;
    if (q.k === 'soul') {
      if (d < 45) { for (q.n += dt * 26; q.n > 1; q.n--) { const a = rnd(0, 6.283), r = rnd(.7, 1.9), s = rnd(.7, 1.3), al = Math.random() < .3; this.put(GRAIN, { x: p.x + Math.cos(a) * r, y: y + .03, z: p.z + Math.sin(a) * r }, { x: -Math.cos(a) * r * .95 * s - Math.sin(a) * .8, y: rnd(.05, .35), z: -Math.sin(a) * r * .95 * s + Math.cos(a) * .8 }, rnd(.004, .010), al ? [.62, .78, .80] : [.56, .55, .52], .9, rnd(1, 1.7), { g: .55, d: .45, tu: .5, st: .03 }); } // 地面の粉が、回りながら寄って昇る
        for (q.m += dt * 3.2; q.m > 1; q.m--) { const a = q.a * 2.1 + rnd(-.4, .4); this.put(SMOKE, { x: p.x + Math.cos(a) * .22, y: y + rnd(.05, .3), z: p.z + Math.sin(a) * .22 }, { x: -Math.sin(a) * .35, y: .55, z: Math.cos(a) * .35 }, rnd(.20, .30), [.52, .62, .64], .34, rnd(2.2, 3.2), { d: .35, gw: .13, em: .16, wi: .25, tu: .35, ro: rnd(-.5, .5), fr: .85, in: .2 }); }
        for (q.e += dt * 5; q.e > 1; q.e--) this.put(EMBER, { x: p.x + rnd(-.3, .3), y: y + rnd(.05, .5), z: p.z + rnd(-.3, .3) }, { x: 0, y: rnd(.3, .8), z: 0 }, rnd(.0035, .007), [1.0, 2.5, 2.8], .9, rnd(1, 2), { g: .15, d: .6, tu: 1.1, wi: .15, st: .02 }); }
      else for (q.far += dt * .9; q.far > 1; q.far--) this.put(SMOKE, { x: p.x, y: y + .5, z: p.z }, { x: 0, y: 2.2, z: 0 }, d * .012, [.55, .66, .68], .42, 5, { d: .1, gw: d * .004, em: .22, wi: .1, tu: .2, ro: rnd(-.4, .4), fr: .9, in: .15 }); // 遠くからは、細い灰の柱で場所が分かる
    } else if (d < 42) { const k = 1 - Math.max(0, d - 22) / 20, w = 1 + d * .05; for (q.e += dt * 2.4 * k; q.e > 1; q.e--) this.put(EMBER, { x: p.x + rnd(-.28, .28), y: y + rnd(.02, .5), z: p.z + rnd(-.28, .28) }, { x: 0, y: rnd(.08, .3), z: 0 }, rnd(.003, .006) * w, q.k === 'echo' ? [2.4, 2.2, 1.6] : [3.2, 2.2, .9], .9, rnd(.8, 1.8), { g: .1, d: .8, tu: .6, wi: .2, st: .02 }); }
  }
  /** 導きの風に乗る、土地の粉の薄い煙。足もとの後ろの地面から出て、体の横を通り過ぎる */
  kaze(p, d, k, dt) {
    if (k < .15 || !this.ok) return; const c = this.kc && this.t - this.kt < 1 ? this.kc : (this.kt = this.t, this.kc = this.iro(p)); for (this.kn = (this.kn ?? 0) + dt * 5 * k; this.kn > 1; this.kn--) { const s = (Math.random() < .5 ? -1 : 1) * rnd(.45, 1.7), b = rnd(-2.2, 5), x = p.x + d.x * b - d.z * s, z = p.z + d.z * b + d.x * s, y = this.ground(x, p.y + .5, z); if (y < -9e3) continue; this.put(SMOKE, { x, y: y + rnd(.05, .2), z }, { x: d.x * 3.4, y: rnd(.05, .28), z: d.z * 3.4 }, rnd(.20, .42), c, rnd(.10, .2) * k, rnd(1.3, 2.1), { d: .25, gw: .26, tu: .35, ro: rnd(-.5, .5), y0: y, fr: .8, in: .25 }); }
  }
  /** 地を走る衝撃の輪の、先頭の土煙と水。r いまの半径、sp 速さ、dm 当たる輪は濃く（避ける物だと分かるように） */
  wa(p, r, sp, dt, dm) {
    if (!this.ok) return; const k = dm ? 1 : .6; this.wn = (this.wn ?? 0) + dt * Math.min(150, 34 + r * 9) * k; const c = this.iro(p); for (; this.wn > 1; this.wn--) { const a = rnd(0, 6.283), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, q = { x, y: p.y, z }, w = this.wet?.(q) ?? 0, y = w > .02 ? p.y + w : this.ground(x, p.y + .6, z); if (y < -9e3) continue; const u = sp * .55, h = rnd(.42, .72) * (dm ? 1.15 : .85); q.y = y; this.put(w > .02 ? CROWN : TSUCHI, q, { x: Math.sin(a) * u, y: 0, z: Math.cos(a) * u }, h, w > .02 ? [.60, .64, .66] : c, dm ? .72 : .42, rnd(.42, .70), { y0: y, d: 2.4, gw: .7, fr: .7, in: .06 }); if (Math.random() < .35) this.put(GRAIN, { x, y: y + .05, z }, { x: Math.sin(a) * u, y: rnd(1.6, 3.6), z: Math.cos(a) * u }, rnd(.006, .018), w > .02 ? [.62, .68, .70] : c.map(v => v * .6), 1, .6, { g: -9.8, d: .5, bo: 1, y0: y }); }
  }
  /** 当たった瞬間の光。体・床・煙を、灯の仕組みで本当に照らす。t 秒で消える */
  hikari(p, c = [1, .60, .26], k = 9, r = 3.2, t = .10) { const h = this.hk; if (h && h.k * (h.t / h.L) > k) return; this.hk = { p: { x: p.x, y: p.y, z: p.z }, c, k, r, t, L: t }; }
  /** 画のゆがみの輪。r0→r1（m）へ広がり、t 秒で消える。w は強さ（画の高さの割合） */
  yugami(p, r0, r1, w, t) { const L = this.yu ??= []; if (L.length > 2) L.shift(); L.push({ x: p.x, y: p.y, z: p.z, r0, r1, w, t, L: t }); }
  /** 刃と体の当たり：液の飛沫（向き d）と薄いもや */
  chi(p, d, c, k = 1, wet = 1) {
    if (!this.ok) return; const v = { x: d.x * 1.6, y: d.y * 1.6 + .25, z: d.z * 1.6 }; this.put(SPRAY, p, v, .44 * k * rnd(.85, 1.15), c, .95, rnd(.40, .52), { d: 2.2, g: -2.4, gw: .30 * k, fr: .62, in: .01 }); if (k > 1.1) this.put(SPRAY, p, { x: v.x * .7 + rnd(-.5, .5), y: v.y + rnd(.2, .8), z: v.z * .7 + rnd(-.5, .5) }, .32 * k, c, .85, rnd(.38, .5), { d: 2, g: -2.4, gw: .25, fr: .7, in: .01 });
    if (wet) this.put(SMOKE, p, { x: d.x * .9, y: d.y * .5, z: d.z * .9 }, .13 * k, c, .30, .42, { d: 4, gw: .5, ro: rnd(0, 6), fr: .6, in: .02 });
  }
  /** 石・塩・氷・木に当たった粉 */
  kona(p, d, c, k = 1) { if (this.ok) for (let i = 0; i < 2; i++) this.put(SMOKE, p, { x: d.x * rnd(.5, 1.4) + rnd(-.3, .3), y: d.y * .8 + rnd(.1, .5), z: d.z * rnd(.5, 1.4) + rnd(-.3, .3) }, rnd(.10, .17) * k, c, rnd(.38, .55), rnd(.7, 1.1), { d: 3.2, gw: .42 * k, g: -.3, ro: rnd(-1, 1), tu: .3, wi: .4, fr: .62, in: .02 }); }
  /** カメラが決まった後に呼ぶ：光とゆがみ */
  ato(dt) {
    const C = this.R.cam, H = this.hk; if (H) { H.t -= dt; if (H.t <= 0) this.hk = null; else { const u = H.t / H.L; G.uLP.value[3].set(H.p.x, H.p.y, H.p.z, H.r * 1.6); G.uLA.value[3].set(0, 0, 0, 1); G.uLC.value[3].set(...H.c).multiplyScalar(H.k * u * u); } }
    const U = this.R.mEnd?.uniforms.uWarp?.value; if (!U) return; let n = 0; const L = this.yu ??= [], f = 1 / Math.tan(C.fov * Math.PI / 360) / 2, a = this.q9 ??= new V3(), put = (x, y, z, r, w) => { a.set(x, y, z).applyMatrix4(C.matrixWorldInverse); const d = -a.z; if (d < .4 || n > 3) return; a.applyMatrix4(C.projectionMatrix); const h = r * f / d; if (Math.abs(a.x) > 1 + h * 2 || Math.abs(a.y) > 1 + h * 2) return; U[n++].set(a.x * .5 + .5, a.y * .5 + .5, Math.min(h, .7), w); };
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= dt; if (q.t <= 0) { L.splice(i, 1); continue; } const u = 1 - q.t / q.L, e = 1 - (1 - u) * (1 - u); put(q.x, q.y, q.z, q.r0 + (q.r1 - q.r0) * e, q.w * (1 - u)); }
    for (const q of this.p) if (n < 4 && q.ty === FIRE) put(q.x, q.y + q.r * .9, q.z, q.r * 1.25, -.0024 * q.al); for (const o of this.W.life?.src ?? []) if (n < 4 && o.k === 'fire' && Math.hypot(o.x - C.position.x, o.z - C.position.z) < 14) { const z = o.d.s ?? .5; put(o.x, (o.y ?? o.g) + z * 1.9, o.z, z * 1.9, -.0026); }
    for (; n < 4; n++) U[n].set(0, 0, 0, 0);
  }
  step(dt) {
    const L = this.p, R = this.R, W = this.wind; this.t += dt; if (!this.ok && !this.ld && this.on && this.t > (this.rt ?? 0)) this.load();
    for (const s of this.src) s.tick(dt, this);
    const T = this.t, C = R.cam, cx = C.position.x, cy = C.position.y, cz = C.position.z, E = C.matrixWorldInverse.elements;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i], e = q.nw ? 0 : dt; q.nw = 0; q.l -= e; if (q.l <= 0) { this.free.push(q); L[i] = L[L.length - 1]; L.pop(); continue; }
      if (!e) continue; q.v += q.g * e; const f = Math.exp(-q.d * e), h = q.wi * (1 - f) * 2; if (q.tu) { const a = q.tu * e, s = q.s * 40; q.u += a * Math.sin(q.y * 3.1 + T * 2.7 + s); q.v += a * .5 * Math.sin(q.x * 2.7 + T * 3.3 + s * 1.7); q.w += a * Math.sin(q.y * 2.6 - T * 2.2 + s * 2.3); } q.u = q.u * f + W.x * h; q.v *= f; q.w = q.w * f + W.z * h; q.x += q.u * e; q.y += q.v * e; q.z += q.w * e; q.r = Math.max(.001, q.r + q.gw * e); q.ro += q.rs * e;
      if (q.ty === GRAIN && q.y < q.y0 + q.r && q.v < 0) { if (q.bo && q.v < -1) { q.v *= -.3; q.u *= .5; q.w *= .5; } else if (q.bo) { q.u = q.v = q.w = q.g = 0; q.y = q.y0 + q.r * .5; } else q.l = 0; } }
    // 奥から並べる
    let n = 0; const O = this.ord, D = this.dep; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.ty < GRAIN && !this.ok) continue; const z = E[2] * q.x + E[6] * q.y + E[10] * q.z + E[14]; if (z > q.r) continue; D[i] = z + (q.ty === EMBER ? .3 : 0); O[n++] = i; }
    O.subarray(0, n).sort((a, b) => D[a] - D[b]);
    const [aP, aV, aC, aT, aG] = this.A.map(a => a.array);
    for (let k = 0; k < n; k++) { const q = L[O[k]], j = k * 4, u = 1 - q.l / q.L, pic = q.ty < GRAIN; let al = q.al, c = q.c, fr = q.st;
      if (pic) { const t = q.ty === CROWN || q.ty === SPRAY ? 31 : 63; fr = q.fps ? (T * q.fps + q.s * 64) % 64 : Math.pow(u, q.fr) * t; if (q.ty === SPRAY) fr += 32; al *= (q.fps ? 1 : Math.min(1, u / q.in)) * Math.min(1, (1 - u) * 4); } else al *= Math.min(1, (1 - u) * (q.ty === EMBER ? 2.2 : 5));
      let h = 1, h2 = 1; if (q.ty === EMBER) { const b = .75 + .25 * Math.sin(T * 31 + q.s * 90); h = (1 - u * .55) * b; h2 = h * (1 - u * .5); } // 冷えるほど赤く沈む
      aP[j] = q.x; aP[j + 1] = q.y; aP[j + 2] = q.z; aP[j + 3] = q.r; aV[j] = q.u; aV[j + 1] = q.v; aV[j + 2] = q.w; aV[j + 3] = q.ty; aC[j] = c[0] * h; aC[j + 1] = c[1] * h2; aC[j + 2] = c[2] * h2 * h2; aC[j + 3] = al; aT[j] = fr; aT[j + 1] = q.ro; aT[j + 2] = q.s; aT[j + 3] = 0; aG[j] = q.y0; aG[j + 1] = q.gx; aG[j + 2] = q.gz; aG[j + 3] = q.em; }
    if (n || this.g.instanceCount) for (const a of this.A) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(4, n * 4)); a.needsUpdate = true; } this.g.instanceCount = n; this.mesh.visible = n > 0; this.m.uniforms.uPx.value = R.rt?.height ?? 800;
  }
}
