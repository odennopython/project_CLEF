// 導き（docs/30 §4）：六つの地の大きな主。光の筋が世界のどこからでも見え、鐘のもとと、立ち止まった時に、光の粒が一番近い主の方へ流れる
// 昇り（§3）：煙の柱と風穴。帆を広げると昇る。見える煙と、昇れる煙は、必ず同じ物（far.js の柱）
import { THREE } from './engine.js'; import { G as E } from './engine.js';
import { michishirube, hashira } from './michishirube.js';
const V3 = THREE.Vector3;
export const GOALS = [['shio_lighthouse', 'boss_salt', '白塩の原', '倒れ灯台の主'], ['ashi_miya', 'boss_ashi_orusu', '葦の沈み森', '聴き女 オルス'], ['oto_naien', 'boss_oto_mizukagami', '段々の王都', '水鏡の縁を守る二人'], ['kuro_tatara', 'boss_kuro_kagura', '黒砂の炉浜', '炉の乳母 カグラ'], ['sake_tei', 'boss_sake_uro', '大裂け目', '底荷の番 ウロ'], ['shimo_fleet', 'boss_shimo_shigure', '霜鳴きの嶺', '帰らぬ船長 シグレ']];
// 土地ごとの、風が運ぶ物：[明るい粒, 暗い粒, [粒の長さ, 太さ(m), 暗い粒の割合]]。白塩 葦 王都 炉浜 裂け目 霜 島
const CHAFF = [[.74, .58, .29], [.17, .12, .05], [.11, .012, .35]], SALT = [[.80, .77, .70], [.14, .12, .09], [.07, .009, .45]], ASH = [[.26, .24, .22], [.05, .045, .04], [.085, .011, .25]], DUST = [SALT, CHAFF, CHAFF, ASH, ASH, [[1.02, 1.06, 1.14], [.17, .22, .30], [.07, .009, .4]], CHAFF];
export class Guide {
  constructor(W, scene, time, S) {
    this.W = W; this.S = S; this.t = time; this.goals = GOALS.map(([id, bid, reg, name]) => { const s = W.sites.find(s => s.id === id); const f = s?.foes?.find(f => f.k === bid), x = s && s.x + (f?.x ?? 0), z = s && s.z + (f?.z ?? 0); return s && { id, bid, reg, name, x, z, y: W.raw(x, z) }; /* 拠点の真ん中でなく、主の居る所 */ }).filter(Boolean); this.k = 0; this.idle = 0; this._pillars(scene); this._stream(scene); this._up(scene);
  }
  done(g) { return this.S.slain.includes(g.bid); }
  left() { return this.goals.filter(g => !this.done(g)); }
  // いちばん近い、まだ葬っていない主
  next(p) { const m = p.y !== undefined && michishirube(this, p); if (m) return m; return this.left().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] ?? this.last ?? null; }
  /** 六つとも葬った後の行き先（owari.js）：最後の鐘、次に始まりの船。光の筋を一本、そこへ立てる */
  setLast(q) { this.last = q; const i = this.goals.length * 4, a = this.pa.array; a[i + 3] = q ? 1 : 0; if (q) { a[i] = q.x; a[i + 1] = q.y; a[i + 2] = q.z; } this.pa.needsUpdate = true; }
  _pillars(scene) {
    const n = this.goals.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); this.pa = new THREE.InstancedBufferAttribute(new Float32Array([...this.goals.flatMap(q => [q.x, q.y, q.z, 1]), 0, 0, 0, 0]), 4); g.setAttribute('A', this.pa); g.instanceCount = n + 1;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: this.t }, vertexShader: `attribute vec4 A; varying vec3 q; void main(){ float D=distance(A.xz,cameraPosition.xz); vec3 r=normalize(vec3(cameraPosition.z-A.z,0.,A.x-cameraPosition.x)); float w=max(3.4,D*.0072)*(1.+.25*position.y); q=vec3(position.x,position.y,A.w*smoothstep(70.,320.,D)); vec3 p=A.xyz+vec3(0.,-20.+position.y*760.,0.)+r*position.x*w; gl_Position=q.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float t; varying vec3 q; void main(){ float e=exp(-q.x*q.x*7.)+.25*exp(-q.x*q.x*1.8); float a=e*pow(1.-q.y,1.35)*smoothstep(0.,.03,q.y)*(.82+.18*sin(q.y*34.-t*.9)); gl_FragColor=vec4(vec3(1.,.80,.46)*a*q.z*.62,1.); }` });
    const o = this.pil = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; scene.add(o);
  }
  _stream(scene) {
    // 主の方へ吹く風。この土地の物（灰・雪煙・草の穂・塩の粉）が、足もとの後ろの地面から巻き上がり、体の横を通り過ぎて 12m 先へ流れる。線は描かない：粒の集まりが筋に見えるだけで、先は粒にほどける
    const N = 9, M = 44, g = new THREE.InstancedBufferGeometry(), A = [], I = []; for (let i = 0; i <= M; i++) A.push(i / M, -1, 0, i / M, 1, 0); for (let i = 0; i < M; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => [i / (N - 1) * 2 - 1, (i * .618) % 1, (i * .382 + .2) % 1, i]).flat()), 4)); g.instanceCount = N;
    this.su = { t: this.t, o: { value: new V3() }, d: { value: new V3(0, 0, 1) }, h: { value: new THREE.Vector4() }, k: { value: 0 }, cA: { value: new V3(1, 1, 1) }, cB: { value: new V3() }, gz: { value: new V3(.085, .011, .3) } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, uniforms: this.su, vertexShader: `attribute vec4 s; uniform float t,k; uniform vec3 o,d; uniform vec4 h; varying vec4 q; varying vec3 w;
      vec3 at(float m){ float e=max(m,0.), sg=s.x<0.?-1.:1., y=mix(mix(mix(mix(0.,h.x,smoothstep(0.,2.6,e)),h.y,smoothstep(1.6,6.,e)),h.z,smoothstep(4.,10.,e)),h.w,smoothstep(8.,14.,e));   /* 2・5・9・13m 先の地面に沿う。折れ目を作らない */
        return o+d*m+vec3(0.,y+.03+(.10+.42*s.y)*smoothstep(-1.5,2.2,m)+.03*sin(m*.9+s.z*6.3-t*1.1),0.)+vec3(-d.z,0.,d.x)*(mix(sg*(.42+.75*abs(s.x)),s.x*.55,smoothstep(-.5,6.,m))+.06*sin(m*.7+s.y*6.3-t*.8)); }
      void main(){ float u=position.x, m=u*13.5-1.5, f=fract(m*.19+s.y-t*.684), b=smoothstep(0.,.62,f)*(1.-smoothstep(.66,1.,f)), D; vec3 p=at(m), T=at(m+.25)-p, c=cameraPosition-p, n=cross(T,c); D=length(c); n/=max(length(n),1e-4);
        float W=max(.15*(.5+.5*b+.9*smoothstep(.5,1.,f)*b),D*.006); w=vec3(W,s.w,0.); q=vec4(position.y,m,b,k*smoothstep(0.,.12,u)*smoothstep(1.,.62,u)*smoothstep(u-.02,u+.12,k*1.15)); gl_Position=projectionMatrix*viewMatrix*vec4(p+n*position.y*W,1.); }`,
      fragmentShader: `varying vec4 q; varying vec3 w; uniform float t; uniform vec3 cA,cB,gz; float hs(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
      void main(){ if(q.w*q.z<.004) discard; float gy=q.x*w.x/gz.y, la=floor(gy), hh=hs(vec2(la+w.y*17.+40.,3.)), gx=(q.y-mod(t,512.)*3.6*(.85+.3*hh))/gz.x+hh*31., ix=floor(gx), h=hs(vec2(ix+7.*w.y,la+60.)), hb=hs(vec2(ix+90.,la+5.*w.y+30.));
        float dn=q.z*.50*exp(-q.x*q.x*2.2), hc=fract(h*17.3+hb*5.1), ex=(gx-ix-.5+(hb-.5)*.4)/(.16+.24*hc), ey=(gy-la-.5)/(.26+.18*hb), fw=1./max(fwidth(q.x*w.x)/gz.y,1e-3), bl=smoothstep(1.4,.5,fw), gr=mix(exp(-(ex*ex+ey*ey)*1.6)*step(h,dn)*(.42+.58*hc),dn*.20,bl);   /* 粒が画素より細かくなる遠くでは、平均の濃さへ */
        float a=(gr*.85+q.z*exp(-q.x*q.x*3.)*.07)*q.w; if(a<.004) discard; gl_FragColor=vec4(mix(cA,cB,mix(step(hb,gz.z),gz.z,bl)),a); }` });
    const o = this.str = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 9; /* 粉と薄い煙は kemuri.js の kaze が出す。ここは向きと強さだけ */
  }
  // 昇れる所：煙の柱（半径3.6m・高さ28m）と、拠点の wind:[{x,z,r,h}]
  _up(scene) {
    const W = this.W, C = this.cells = new Map(), add = (x, z, y, r, h, v) => { const o = { x, z, y, r, h, v }; for (let j = Math.floor((z - r) / 32); j <= Math.floor((z + r) / 32); j++) for (let i = Math.floor((x - r) / 32); i <= Math.floor((x + r) / 32); i++) { const k = j * 4096 + i; (C.get(k) ?? C.set(k, []).get(k)).push(o); } return o; };
    const A = W.farLife?.at ?? []; W.upSmoke = []; for (let i = 0; i < A.length; i += 4) W.upSmoke.push(add(A[i], A[i + 2], A[i + 1] - 1.2, 3.6, 28, 5.6)); const V = []; for (const s of W.sites) for (const w of s.wind ?? []) { const x = s.x + w.x, z = s.z + w.z, y = W.raw(x, z); add(x, z, y, w.r ?? 4, w.h ?? 24, 7.2); V.push(x, y, z, w.r ?? 4, w.h ?? 24); } this.vents = V.length / 5; W.updraft = p => { const L = C.get(Math.floor(p.z / 32) * 4096 + Math.floor(p.x / 32)); if (!L) return 0; let b = 0; for (const o of L) { const d = Math.hypot(p.x - o.x, p.z - o.z), q = p.y - o.y; if (d < o.r && q > -2 && q < o.h) b = Math.max(b, o.v * Math.min(1, (o.h - q) / 5) * (1 - .35 * d / o.r)); } return b; };
    if (!this.vents) return; const M = 22, n = this.vents * M, a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let v = 0; v < this.vents; v++) for (let i = 0; i < M; i++) { const k = (v * M + i) * 4; a.set(V.slice(v * 5, v * 5 + 4), k); b.set([V[v * 5 + 4], Math.random(), Math.random(), Math.random()], k); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -.45, 0, 0, .45, 0, 1, 0, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('A', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('B', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, uniforms: { t: this.t }, vertexShader: `attribute vec4 A,B; uniform float t; varying vec2 q; void main(){ float D=distance(A.xz,cameraPosition.xz); if(D>260.){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=fract(B.y+t*(.16+.10*B.z)), an=B.w*6.283+t*(1.5+B.z)+u*7., R=A.w*(.25+.7*B.z)*(.7+.5*u); vec3 p=A.xyz+vec3(cos(an)*R,u*B.x,sin(an)*R); bool st=B.z>.62; vec4 v=viewMatrix*vec4(p,1.); float s=st?.035:.16; float r=t*(3.+4.*B.w)+B.y*30.; vec2 e=st?vec2(position.x*s,position.y*60.*s*.4+position.x*1.1):vec2(position.x*cos(r)-position.y*sin(r),position.x*sin(r)+position.y*cos(r))*s; v.xy+=e*(1.+D*.006); q=vec2(st?1.:0.,smoothstep(0.,.08,u)*smoothstep(1.,.75,u)*smoothstep(260.,180.,D)); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `varying vec2 q; void main(){ gl_FragColor=q.x>.5?vec4(vec3(.80,.84,.86),q.y*.22):vec4(vec3(.30,.27,.15),q.y*.9); }` }); const o = this.leaf = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o);
  }
  // near：鐘が 14m 以内。still：立ち止まって4秒。戦いの間は出さない
  tick(p, dt, moving, calm, bell) {
    this.idle = moving ? 0 : this.idle + dt; const g = this.next(p), on = g && calm && (bell || this.idle > 1.2) ? 1 : 0; this.k += (on - this.k) * (1 - Math.exp(-dt * (on ? 2.4 : 4))); this.str.visible = this.k > .01; this.su.k.value = this.k; if (g && this.str.visible) { const o = this.su.o.value; if (this.k < .05) o.set(p.x, p.y, p.z); else o.lerp(p, Math.min(1, dt * 4)); const d = this.su.d.value.set((g.via?.[0] ?? g.x) - p.x, 0, (g.via?.[1] ?? g.z) - p.z).normalize(), y = m => Math.max(-.7 * m, Math.min(.9 * m, this.W.raw(o.x + d.x * m, o.z + d.z * m) - o.y)); this.su.h.value.set(y(2), y(5), y(9), y(13)); { const q = DUST[this.W.region(p.x, p.z)] ?? DUST[0]; if (q !== this.dr) { this.dr = q; this.su.cA.value.set(...q[0]); this.su.cB.value.set(...q[1]); this.su.gz.value.set(...q[2]); } } }
    // 同じ風を、草（flora.js）とマント（char.js の gw、m/s）へ。息をするように強弱を付ける
    { const d = this.su.d.value, o = this.su.o.value, k = this.k, b = .72 + .28 * Math.sin(this.t.value * 2.3), a = E.uGa.value; a.set(o.x, o.z, d.x * k * b, d.z * k * b); (this.gw ??= { x: 0, z: 0 }).x = d.x * k * b * 2.3; this.gw.z = d.z * k * b * 2.3; }
    if ((this.pt = (this.pt ?? 0) - dt) < 0) { this.pt = 1; this.goals.forEach((q, i) => { const v = this.done(q) ? 0 : 1; if (this.pa.array[i * 4 + 3] !== v) { this.pa.array[i * 4 + 3] = v; this.pa.needsUpdate = true; } }); hashira(this, p); }
  }
}
