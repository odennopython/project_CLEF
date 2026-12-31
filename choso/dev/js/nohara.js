// 野の草：足もとから 40m 先まで、膝に届く草が風に波打つ。株の草（flora.js）の間を埋め、野を「絵の付いた床」に見せない
//  生える所・背丈・枯れ具合は、flora.js と同じ土地の量（水・塩・土・人・日）から 2m の升ごとに出す。塩で死んだ所は骨の色で立ち、葬ると根もとから緑へ替わる
//  升は輪のように使い回す（96m 四方。焼けた草の地図と同じ考え）。株の点は、まわりの同じ株が繰り返し満たす。描くのは一回だけ
import { THREE, G } from './engine.js';
import { HATD as HAT } from './terrain.js';
import { HALF } from './stream.js';
import { WIND, NICHE, CK, gcol } from './flora.js';
import { uYk } from './yaki.js';
import { fumu } from './kurashi.js';
const N = 48, C = 2, R = 25, ZEN = 17, { min, max, abs, floor, hypot, sqrt, round } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, md = i => ((i % N) + N) % N, h1 = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s); };
//  地方ごと：背丈の下と上, 枯れの地, 濃さ（海の骸, 息止めの森, 溺れ都, 火葬の浜, 千尋の喉, 座礁の嶺, 弔鐘の島）
const CHI = [[.24, .62, .78, .80], [.28, .72, .62, .90], [.36, .98, .46, 1.25], [.22, .56, .92, .66], [.30, .80, .52, 1.10], [.22, .55, .88, .70], [.28, .78, .55, 1.05]];
export class Nohara {
  constructor(F, n = 13000) {
    this.F = F; this.W = F.W; this.id = new Int32Array(N * N).fill(1 << 30); this.q = []; this.rr = 0; this.at = [1e9, 0]; this.e = {}; this.c3 = [0, 0, 0]; this.a = new Uint8Array(N * N * 4); this.b = new Uint8Array(N * N * 4);
    const tex = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }; this.ta = tex(this.a); this.tb = tex(this.b); this.go = 0;
    const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let b = 0; b < 6; b++) { const o = P.length / 4; for (const [q, v] of [[-1, 0], [1, 0], [-.82, .5], [.82, .5], [0, 1]]) P.push(q, v, b, h1(b, 3)); I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); }
    const nv = P.length / 4; g.setAttribute('q', new THREE.Float32BufferAttribute(P, 4)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(nv * 3), 3)); g.setIndex(I); const A = new Float32Array(n * 3); for (let i = 0; i < n; i++) A.set([h1(i, 11) * R * 2, h1(i, 23) * R * 2, h1(i, 37)], i * 3); g.setAttribute('ka', new THREE.InstancedBufferAttribute(A, 3)); g.instanceCount = this.n = n;
    this.u = { ...F.U, nA: { value: this.ta }, nB: { value: this.tb }, nC: { value: new THREE.Vector2() } };
    const m = new THREE.MeshStandardMaterial({ roughness: .86, side: THREE.DoubleSide }); m.world = 1; m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 q; attribute vec3 ka; uniform sampler2D nA,nB,uYk; uniform vec2 nC; uniform vec3 uEye; uniform float uPx; uniform vec4 uAir; uniform vec4 uStep[8]; varying vec4 vCo; varying vec3 vT;
${HAT} ${WIND}
vec3 fP,fN; void ueru(){ fP=vec3(0.,-9999.,0.); fN=vec3(0.,1.,0.); vCo=vec4(0.); vT=vec3(0.); vec2 w=mod(ka.xy-nC,${(R * 2).toFixed(1)})-${R.toFixed(1)}+nC, uv=w/${(N * C).toFixed(1)}; vec4 A=texture2D(nA,uv), B=texture2D(nB,uv); float r0=ka.z, r1=fract(r0*57.3), r2=fract(r0*131.7), r3=fract(r0*313.1), d=distance(w,uEye.xz), fu=1.-smoothstep(${(R * .66).toFixed(1)},${R.toFixed(1)},max(abs(w.x-nC.x),abs(w.y-nC.y)));
  if(A.a*fu<=r0) return; float b=q.z, rb=fract(q.w*7.+r0*23.), on=step(b,(d<11.?3.2:2.0)+3.2*r2); if(on<.5) return; float y=hAt(w); vec4 cp=projectionMatrix*viewMatrix*vec4(w.x,y+.2,w.y,1.); if(cp.w>1.5&&abs(cp.x)>cp.w*1.12+1.2) return; if(cp.w<-1.) return;
  float yk=texelFetch(uYk,ivec2(mod(floor(w/1.5),96.)),0).r, a=b*2.399+r0*97., H=B.r*(.55+.75*r1*r1)*(.60+.55*rb)*smoothstep(0.,.10,A.a*fu-r0+.02)*(1.-.88*yk), le=.26+.70*rb, t=q.y; H*=smoothstep(.55,1.25,distance(vec3(w.x,y+H*.6,w.y),uEye)); vec2 dr=vec2(cos(a),sin(a)), sd=vec2(-dr.y,dr.x);
  vec2 o9=dr*(.015+.085*rb)*(1.+r1); float D=distance(vec3(w.x,y,w.y),uEye), px=D*uPx, wi=max(.0062+.0044*rb,px*.60), cv=clamp((.0062+.0044*rb)/(px*.60),.30,1.); float ou=le*t*t*H; fP=vec3(w.x+o9.x+dr.x*ou+sd.x*q.x*wi*(1.-.2*t),y-.012+H*(t-.40*le*t*t*t),w.y+o9.y+dr.y*ou+sd.y*q.x*wi*(1.-.2*t));
  float gu=gust(w); vec2 wv=WD*(.10+.95*gu)+vec2(-WD.y,WD.x)*.12*sin(uAir.w*2.6+r0*60.+b)*(.3+gu); for(int i=0;i<8;i++){ vec2 e=w-uStep[i].xz; float k=(1.-smoothstep(.15,.70,length(e)))*uStep[i].w*step(abs(y-uStep[i].y),1.1); wv=mix(wv,normalize(e+vec2(.001,.002))*1.5,k); } fP.xz+=wv*t*t*H*.80; fP.y-=min(dot(wv,wv)*.24,.80)*t*t*H;
  fN=normalize(vec3(dr.x*.30+wv.x*.25*t+sd.x*q.x*.25,1.,dr.y*.30+wv.y*.25*t+sd.y*q.x*.25)); vec3 gd=A.rgb*A.rgb*.6; float dry=clamp(B.g+(r2-.5)*.34,0.,1.), dd=B.b;
  vec3 l3=vec3(.3,.6,.1), mi=mix(vec3(.098,.128,.036),vec3(.165,.190,.050),r3), ka2=mix(vec3(.30,.215,.085),vec3(.36,.285,.150),r3), ho=vec3(.40,.345,.255); vec3 c=mix(mi,ka2,smoothstep(.30,.72,dry+.18*t)); c=mix(c,ho,dd*.85); float lg=max(dot(gd,l3),.03), lc=dot(c,l3), q1=min(lc/lg,2.9); c*=q1*lg/lc; c*=(.82+.36*rb)*(1.+.55*gu*t);
  c=mix(gd*.62,c,smoothstep(.02,.72,t)*(1.-.45*smoothstep(10.,30.,D))*mix(1.,cv,.55)); c=mix(c,vec3(.016,.013,.011),yk*.92); vCo=vec4(c,mix(.46,1.,smoothstep(0.,.70,t))); vT=vec3(1.-.6*dd,t,D); }`).replace('#include <beginnormal_vertex>', 'ueru(); vec3 objectNormal=fN;').replace('#include <begin_vertex>', 'vec3 transformed=fP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCo; varying vec3 vT;').replace('#include <map_fragment>', 'vec3 gc=myIro(vCo.rgb,vFogW); diffuseColor.rgb=gc;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=.22;').replace('#include <aomap_fragment>', 'reflectedLight.directSpecular*=.5; reflectedLight.indirectDiffuse*=vCo.a; reflectedLight.directDiffuse*=.35+.65*vCo.a; vec3 vd=normalize(vFogW-cameraPosition); reflectedLight.directDiffuse+=gc*vec3(4.2,3.1,1.5)*pow(max(dot(vd,SUN),0.),3.)*vT.x*vCo.a*.40*sunVis(vFogW,vec3(0.,1.,0.));'); };
    m.customProgramCacheKey = () => 'nohara1'; const o = this.o = new THREE.Mesh(g, m); o.name = 'nohara'; o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; o.visible = false; F.root.add(o);
  }
  // 一升（2m）の、色・濃さ・背丈・枯れ・塩に死んだ割合
  _masu(i, j) {
    const { W, F, e, a, b, c3 } = this, k = (md(j) * N + md(i)) * 4, x = (i + .5) * C, z = (j + .5) * C; if (a[k + 3]) this.hz = (this.hz ?? 0) - 1; a[k + 3] = 0; if (abs(x) > HALF - 12 || abs(z) > HALF - 12) return; const y = W.rawK(x, z), r = W.region(x, z), cd = W.t.code(x, z), [h0, h9, d0, ko] = CHI[r] ?? CHI[6]; gcol(W, x, z, y, c3); a[k] = 255 * sqrt(cl(c3[0] / .6)); a[k + 1] = 255 * sqrt(cl(c3[1] / .6)); a[k + 2] = 255 * sqrt(cl(c3[2] / .6));
    if (F._in(x, z) || fumu(x, z)) return; F.env(x, z, e); e.y = y - (y < -4.5 ? W.riftY : F.sea); const gk = e.k, ft = F._foot(x, z); if (ft === 1) return;
    const sl = hypot(W.rawK(x + 1, z) - W.rawK(x - 1, z), W.rawK(x, z + 1) - W.rawK(x, z - 1)) * .5, pa = W.path.at(cl(round((z + HALF) / 2), 0, 2560) * 2561 + cl(round((x + HALF) / 2), 0, 2560)) / 255, dn = F._dens(x, z, y, e);
    let p = max(NICHE.turf(e), NICHE.long(e), .8 * NICHE.reed(e)) * (.10 + .90 * dn) * ko * min(1, (CK[cd] ?? 1) * (1 + 1.4 * gk)) * (1 - sm(.12, .46, pa)) * (1 - sm(.55, 1.0, sl)) * (1 - sm(.70, .93, e.s0) * (1 - gk)) * (1 + .5 * gk);
    const rf = min(F._roof(x, z), F._bare(x, z, gk)); if (rf < .12) p = 0; const Sd = sm(.26, .46, e.S), hh = min(rf * .8, (h0 + (h9 - h0) * (.25 + .75 * dn) * (.55 + .45 * sm(.2, .6, e.W))) * (1 - .45 * e.H) * (1 - .28 * e.F) * (1 - .12 * Sd));
    a[k + 3] = 255 * cl(p); if (a[k + 3]) this.hz = (this.hz ?? 0) + 1; b[k] = 255 * cl(hh); b[k + 1] = 255 * cl(d0 + .34 * (.5 - e.W) + .35 * sm(.10, .34, e.S) - .75 * gk + .16 * (h1(i >> 2, j >> 2) - .5)); b[k + 2] = 255 * Sd * (1 - gk);
  }
  tick(p, jump) {
    const X = floor(p.x / C), Z = floor(p.z / C), t0 = performance.now(), at = this.at; if (!this.F.E || p.z < -2590) return; if (abs(X - at[0]) > 1 || abs(Z - at[1]) > 1) { at[0] = X; at[1] = Z; const L = []; for (let j = Z - N / 2 + 1; j < Z + N / 2; j++) for (let i = X - N / 2 + 1; i < X + N / 2; i++) if (this.id[md(j) * N + md(i)] !== i * 8192 + j) L.push([i, j, (i - X) ** 2 + (j - Z) ** 2]); this.q = L.sort((a, b) => b[2] - a[2]); /* 近い升は末尾 */ }
    const Q = this.q, to = t0 + (jump ? 260 : Q.length > 160 ? .9 : .35); let n = 0; while (Q.length && (n & 3 || performance.now() < to)) { const [i, j] = Q.pop(); if (abs(i - X) < N / 2 && abs(j - Z) < N / 2) { this._masu(i, j); this.id[md(j) * N + md(i)] = i * 8192 + j; } n++; }
    if (!Q.length && !n && ((this.fr = (this.fr ?? 0) + 1) & 3) === 0) { const k = this.rr = (this.rr + 1) % (N * N), v = this.id[k]; if (v !== 1 << 30) { const i = round(v / 8192), j = v - i * 8192; this._masu(i, j); n++; } } /* 葬った後の緑や、後から読めた家の跡に、少しずつ合わせる */
    if (n) this.ki = 1; if (this.ki && ((this.kf = (this.kf ?? 0) + 1) % 4 === 0 || jump)) { this.ki = 0; this.ta.needsUpdate = this.tb.needsUpdate = true; }
  }
  see(cam) { const o = this.o; o.visible = this.hz > 0 /* 周りに一升も生えていなければ、描かない */ && this.id[0] !== 1 << 30 && cam.position.z > -2590 && cam.position.y < 400; if (!o.visible) return; const e = cam.matrixWorld.elements, l = hypot(e[8], e[10]) || 1; this.u.nC.value.set(cam.position.x - e[8] / l * ZEN, cam.position.z - e[10] / l * ZEN); o.geometry.instanceCount = round(this.n * cl(this.F.dn ?? 1, .45, 1) * [1, .85, .7, .55][this.W.R.karu ?? 0]); }
}
