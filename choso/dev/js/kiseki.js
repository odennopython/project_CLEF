// 剣の軌跡：刃が速く走る間だけ、刃先側に残る細い像。明るさは、その場の光を受けた鋼の色（景色に掛け算しないので、明るい壁の前で白い板にならない）
//   出すかどうかは刃先の速さで決める。溜め・引き・戻りでは出ない。コマの間は、握りを中心に刃の向きを回してつなぐ（二コマしか無くても弧になる）
import { THREE, G } from './engine.js';
import { LIT, TOKI } from './kemuri.js';
const V3 = THREE.Vector3, st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, N = 10, K = 8, M = (N - 1) * K + 1;
const cr = (u, a, b, x, y) => .5 * (2 * b + (x - a) * u + (2 * a - 5 * b + 4 * x - y) * u * u + (3 * b - a - 3 * x + y) * u * u * u);
export class Trail {
  /** v0・v1：出始める刃先の速さと、一番濃くなる速さ（m/秒）。L：残る長さ（秒） */
  constructor(scene, col = [1, 1, 1], { v0 = 9, v1 = 22, L = .055 } = {}) {
    Object.assign(this, { v0, v1, L, h: [], t0: 0, k: 1, omo: 0 }); /* omo：重い一撃 0〜1。幅と濃さが増す */ this.p = new Float32Array(M * 6); this.al = new Float32Array(M * 6); const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', this.a = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('al', this.b = new THREE.BufferAttribute(this.al, 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < M - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
    this.m = new THREE.Mesh(g, kisekiMat(scene, col)); this.m.frustumCulled = false; this.m.renderOrder = 9; this.m.visible = false; scene.add(this.m);
  }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); }
  /** 毎コマ呼ぶ。on：技の、刃が走ってよい間。base・tip：刃の中ほど（柄から 0.45）と先 */
  push(on, base, tip) {
    const h = this.h, now = TOKI.t, d = now ? now - this.t0 : 1 / 60; this.t0 = now; if (d < 1e-4) return; if (d > .2) h.length = 0; for (const q of h) q.a += d;
    const o = h[0], s9 = h.length >= N ? h.pop() : { g: new V3(), d: new V3() } /* 捨てる一つを使い回す */, dir = s9.d.subVectors(tip, base), g = s9.g.copy(base).addScaledVector(dir, -.818), len = dir.length() * 1.818, v = o ? Math.hypot(tip.x - o.x, tip.y - o.y, tip.z - o.z) / d : 0; this.v = v; dir.normalize(); /* 握りの点を、中ほどと先から戻して求める */
    s9.l = len; s9.x = tip.x; s9.y = tip.y; s9.z = tip.z; s9.a = 0; s9.k = on ? st(this.v0, this.v1, v) * this.k : 0; h.unshift(s9); { let k9 = 0; for (const q of h) if (q.k > .01) { k9 = 1; break; } if (!k9) { this.m.visible = false; return; } } /* 振っていない間は、弧の 73 点を計算しない。前は、見えない跡を毎コマ作っていた */ /* 走り出しは、前のコマの濃さ0から弧に沿って濃くなる（縁をまっすぐ切らない） */
    const { p, al, L } = this; let any = 0, w = 0; const q = this.q9 ??= new V3(), e = this.e9 ??= new V3(), f = this.f9 ??= new V3();
    for (let r = 0; r < M; r++) {
      const i = Math.min(Math.max(0, h.length - 2), r / K | 0), u = Math.min(1, r / K - i), A = h[i], B = h[i + 1] ?? A, Z = h[i - 1] ?? A, D = h[i + 2] ?? B, c = Math.min(1, Math.max(-1, A.d.dot(B.d))), th = Math.acos(c), sn = Math.sin(th);
      if (sn > 1e-3) e.copy(A.d).multiplyScalar(Math.sin((1 - u) * th) / sn).addScaledVector(B.d, Math.sin(u * th) / sn); else e.copy(A.d).lerp(B.d, u); f.set(cr(u, Z.g.x, A.g.x, B.g.x, D.g.x), cr(u, Z.g.y, A.g.y, B.g.y, D.g.y), cr(u, Z.g.z, A.g.z, B.g.z, D.g.z));
      const l = A.l + (B.l - A.l) * u, a = (A.a + (B.a - A.a) * u) / L, k = (A.k + (B.k - A.k) * u) * Math.max(0, 1 - a) ** 1.4, n = .52 - .30 * this.omo + (.34 + .08 * this.omo) * Math.min(1, a); any = Math.max(any, k); const j = r * 6; q.copy(f).addScaledVector(e, l * n).toArray(p, j); q.copy(f).addScaledVector(e, l).toArray(p, j + 3);
      al[j] = al[j + 3] = k; al[j + 1] = 0; al[j + 4] = 1; al[j + 2] = al[j + 5] = a;
    }
    this.m.material.uniforms.o.value = this.omo; this.m.visible = any > .01; if (this.m.visible) this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
export const kisekiMat = (scene, col) => new THREE.ShaderMaterial({ name: 'kiseki', defines: { STANDARD: 1, USE_FOG: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, fogDensity: { value: scene?.fog?.density ?? .0011 }, fogColor: { value: new THREE.Color() }, c: { value: new THREE.Color(...col) }, o: { value: 0 } }, vertexShader: `attribute vec3 al; varying vec3 a,w,l;
${LIT()}
  void main(){ a=al; w=position; vec3 u=vec3(0.,1.,0.); l=hiFx()*sunVis(w,u)*.20+giLight(w,u,u)*.318*1.05+lampLight(w,u)*.45; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
  fragmentShader: `uniform vec3 c; uniform float o; varying vec3 a,w,l;
${LIT()}
  void main(){ float s=a.y, su=.62+.38*vn(vec2(s*31.,a.z*.8+3.))*1.6, e=pow(s,2.4-1.1*o)*(.34+.30*o)*su+smoothstep(.80-.10*o,.965,s)*smoothstep(1.,.972,s)*(.46+.26*o), A=min(.62+.20*o,e*a.x*smoothstep(1.,.985,s)); vec3 n=cross(dFdx(w),dFdy(w)); A*=mix(.30,1.,smoothstep(.04,.42,abs(dot(normalize(n+1e-9),normalize(cameraPosition-w))))); /* 真横から見て重なる所は薄く */ if(A<.004) discard; vFogW=w; /* 刃先ほど濃く、いちばん外に細い筋。中は、振りの向きに流れるむら */ vec3 q=l*vec3(.60,.62,.64)*c*(1.+.75*smoothstep(.86,.97,s)); gl_FragColor=vec4(applyFog(q,w)*A,A); }` });
