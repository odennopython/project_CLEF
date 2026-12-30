// 揺れの骨（docs/96）：腰布・草摺・藁・垂れ・大袖・背の荷を、体に一拍遅れて揺らす。腰のまわりに八筋×二節、左右の袖・背・胸の前に一節ずつ、合わせて 20 本。
//   点の重みは katachi/gusoku/omomi.py が決める（番号 21〜40、置き方 SUJI は両方で同じ）。体の動き・当たりには触らない。描く命令も増えない
import { THREE } from './engine.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), PI = Math.PI;
// 腰の筋 k（0 が前、左回り 45 度おき）：付け根 A、節 J、先 E。体の休めの置き方（m）
export const SUJI = [...Array(8)].map((_, k) => { const a = k * PI / 4, s = Math.sin(a), c = Math.cos(a); return { p: 'hips', P: [[s * .165, .965, c * .135], [s * .225, .715, c * .190], [s * .275, .440, c * .240]], o: [s, 0, c] }; });
export const HOKA = [{ p: 'armL', P: [[.205, 1.47, -.005], [.335, 1.19, 0]], o: [1, 0, 0] }, { p: 'armR', P: [[-.205, 1.47, -.005], [-.335, 1.19, 0]], o: [-1, 0, 0] }, { p: 'chest', P: [[0, 1.46, -.15], [0, 1.05, -.21]], o: [0, 0, -1] }, { p: 'chest', P: [[0, 1.32, .19], [0, .98, .21]], o: [0, 0, 1] }];
const ASI = [[.120, .108], [.102, .070]], KATA = 1 / 90;
const ap = V(), ax = V(), u1 = V(), u2 = V(), q1 = Q(), q2 = Q(), q3 = Q(), s1 = V(), im = new THREE.Matrix4();
// 点が芯 a-b の太さの内なら、外へ出す
const dasu = (p, a, b, ra, rb) => { ax.subVectors(b, a); const l = ax.lengthSq(), t = Math.max(0, Math.min(1, ap.subVectors(p, a).dot(ax) / l)); ap.copy(p).addScaledVector(ax, -t).sub(a); const d = ap.length(), r = ra + (rb - ra) * t; if (d < r && d > 1e-5) p.addScaledVector(ap, (r - d) / d); };
// 腿：筋ごとに居るべき側（前の筋は前、腿を上げたら上）を決め、反対側へ抜けた布も戻す
const fw = V(), UP = V();
const dasuM = (p, a, b, ra, rb, ow, up) => { ax.subVectors(b, a); const l = ax.length(); ax.multiplyScalar(1 / l); ap.subVectors(p, a); const h = ap.dot(ax), t = Math.max(0, Math.min(1, h / l)), r = ra + (rb - ra) * t; if (h < -.02 * l || h > l * 1.12) return; ap.addScaledVector(ax, -h); const k = ow.dot(ax); fw.copy(ow).addScaledVector(up, k * .9); fw.addScaledVector(ax, -fw.dot(ax)); const f = fw.length(); if (f < .15) { const d = ap.length(); if (d < r && d > 1e-5) p.addScaledVector(ap, (r - d) / d); return; } fw.multiplyScalar(1 / f); const g = ap.dot(fw), la2 = ap.lengthSq() - g * g; if (la2 >= r * r) return; const m = Math.sqrt(r * r - la2); if (g < m) p.addScaledVector(fw, g > 0 || g < -.30 ? (g > 0 ? m - g : 0) : m - g); };
export class Yure {
  constructor(B) { this.B = B; const K = B.mesh.skeleton, J0 = {}; this.L = []; this.U = { value: [...Array(6)].map(V) }; this.S = B.scale; // J0：体つきを変える前の関節
    for (const c of [...SUJI, ...HOKA]) { const P = c.P.map(q => V().set(...q)), par = B.b[c.p], pj = J0[c.p] ??= V().setFromMatrixPosition(im.copy(K.boneInverses[K.bones.indexOf(par)]).invert()), n = { par, A: P[0].clone().sub(pj), o: V().set(...c.o), hip: c.p === 'hips', N: [] }; let up = par, u = pj; for (let i = 0; i < P.length - 1; i++) { const b = new THREE.Bone(); b.name = 'yure' + (K.bones.length); b.position.copy(P[i]).sub(u); up.add(b); K.bones.push(b); K.boneInverses.push(new THREE.Matrix4().makeTranslation(-P[i].x, -P[i].y, -P[i].z)); n.N.push({ b, d: P[i + 1].clone().sub(P[i]), l: P[i + 1].distanceTo(P[i]), p: V(), v: V(), r: V() }); up = b; u = P[i]; } n.a = V(); n.a0 = V(); this.L.push(n); }
    for (let k = 0; k < 8; k++) { const a = this.L[k], b = this.L[(k + 1) % 8]; a.t = b; a.tl = [0, 1].map(i => V().set(...SUJI[k].P[i + 1]).distanceTo(V().set(...SUJI[(k + 1) % 8].P[i + 1]))); }
    K.boneTexture?.dispose(); K.boneTexture = null; K.previousBoneTexture?.dispose?.(); K.previousBoneTexture = K.previousBoneMatrices = null; K.init(); K.d9 = 1; this.first = true; this.w = [V(), V(), V(), V(), V(), V()]; this.w0 = this.w.map(V); }
  /** 体の姿勢が決まった後、描く前に。t は風のゆれ */
  step(dt, t = 0) { const { B, L, S, w, w0 } = this; if (!(dt > 0)) return; this.pd = Math.min(.1, (this.pd ?? 0) + dt); if (!this.first && this.pd < .004) return; dt = this.pd; this.pd = 0; const b = B.b; let far = 0;
    ['thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'].forEach((n, i) => { w0[i].copy(w[i]); w[i].setFromMatrixPosition(b[n].matrixWorld); }); for (const c of L) { c.a0.copy(c.a); c.a.copy(c.A).applyMatrix4(c.par.matrixWorld); far = Math.max(far, c.a.distanceToSquared(c.a0)); c.q = (c.q ??= Q()); c.par.getWorldQuaternion(c.q); u1.copy(c.a); for (const n of c.N) { s1.copy(n.d).applyQuaternion(c.q).multiplyScalar(S); (n.r0 ??= V()).copy(n.r); n.r.copy(u1).add(s1); u1.copy(n.r); } }
    if (this.first || far > 4) { this.first = false; for (const c of L) { c.a0.copy(c.a); for (const n of c.N) { n.p.copy(n.r); n.r0.copy(n.r); n.v.set(0, 0, 0); } } w.forEach((q, i) => w0[i].copy(q)); }
    const N = Math.max(1, Math.min(6, Math.round(dt / KATA))), h = dt / N, wi = this.wi ??= w.map(V);
    for (let s = 1; s <= N; s++) { const f = s / N; for (let i = 0; i < 6; i++) wi[i].lerpVectors(w0[i], w[i], f);
      const gx = .5 * Math.sin(t * 1.7) + .35 * Math.sin(t * 4.1), gz = .45 * Math.sin(t * 1.3 + 2);
      for (const c of L) { c.ai = (c.ai ??= V()).lerpVectors(c.a0, c.a, f); let k = 0; for (const n of c.N) { const p = n.p, v = n.v, hk = c.hip, ks = hk ? (k ? 16 : 34) : 60, cd = hk ? 2.1 : 3.2; n.o9 = (n.o9 ??= V()).copy(p); s1.lerpVectors(n.r0, n.r, f).sub(p); // 休めの形へ戻る弱い力、重さ、空気
          v.x += (s1.x * ks - (v.x - gx) * cd) * h; v.y += (s1.y * ks - v.y * cd - 9.8 * (hk ? 1 : .35)) * h; v.z += (s1.z * ks - (v.z - gz) * cd) * h; const m = v.length(); if (m > 12) v.multiplyScalar(12 / m); p.addScaledVector(v, h); k++; } }
      for (let it = 0; it < 3; it++) { for (let k = 0; k < 8; k++) { const c = L[k]; for (let i = 0; i < 2; i++) { const a = c.N[i].p, e = c.t.N[i].p, l = c.tl[i] * S; u1.subVectors(e, a); const d = u1.length(), g = d > l * 1.30 ? d - l * 1.30 : d < l * .45 ? d - l * .45 : 0; if (g) { u1.multiplyScalar(.5 * g / (d || 1)); a.add(u1); e.sub(u1); } } }
        for (let k = 0; k < 8; k++) { const c = L[k], l = L[(k + 7) % 8], r = c.t; u2.copy(c.o).applyQuaternion(c.q); for (let i = 0; i < 2; i++) { const p = c.N[i].p, g = (l.N[i].p.dot(u2) + r.N[i].p.dot(u2)) * .5 - .012 * S - p.dot(u2); if (g > 0) p.addScaledVector(u2, Math.min(g, .25 * S) * .75); } } // 布は両隣から渡る（両腿の間へ落ち込んで、ズボンに見えない）
        for (const c of L) { let o = c.ai; u2.copy(c.o).applyQuaternion(c.q); UP.set(0, 1, 0).applyQuaternion(c.q); for (let i = 0; i < c.N.length; i++) { const n = c.N[i], p = n.p, l = n.l * S; if (c.hip) { for (const j of [0, 3]) { dasuM(p, wi[j], wi[j + 1], (ASI[0][0] + .016) * S, (ASI[0][1] + .022) * S, u2, UP); dasu(p, wi[j + 1], wi[j + 2], (ASI[1][0] + .030) * S, (ASI[1][1] + .030) * S); } } u1.subVectors(p, c.ai); const g = u1.dot(u2), mi = (c.hip ? (i ? -.02 : .0) : .02) * S; if (g < mi) p.addScaledVector(u2, (mi - g) * (c.hip ? .6 : 1));
            u1.subVectors(p, o); s1.copy(n.d).applyQuaternion(c.q).normalize(); let d = u1.length() || 1; u1.multiplyScalar(1 / d); const cs = u1.dot(s1), mx = c.hip ? -.10 : .50; /* 付け根から、腰に対して寝すぎない */ if (cs < mx) { u1.addScaledVector(s1, -cs); const e = u1.length() || 1; u1.multiplyScalar(Math.sqrt(1 - mx * mx) / e).addScaledVector(s1, mx); } p.copy(o).addScaledVector(u1, l); o = p; } } }
      for (const c of L) for (const n of c.N) n.v.subVectors(n.p, n.o9).multiplyScalar(1 / h); }
    this.oku(); }
  /** 節の向きを骨へ書く */
  oku() { const { B, L, w, U } = this; for (const c of L) { q1.copy(c.q).invert(); let o = c.a; q3.identity(); for (const n of c.N) { u1.subVectors(n.p, o).applyQuaternion(q1).normalize(); u2.copy(n.d).normalize(); q2.setFromUnitVectors(u2, u1); n.b.quaternion.copy(q3.invert()).multiply(q2); q3.copy(q2); o = n.p; } c.N[0].b.updateMatrixWorld(true); } B.mesh.skeleton.d9 = 1; im.copy(B.root.matrixWorld).invert(); for (let i = 0; i < 6; i++) U.value[i].copy(w[i]).applyMatrix4(im); }
}
export const yureru = B => B.yu ??= new Yure(B);
const KARA6 = [...Array(6)].map(() => V());
/** 揺れる点だけを、脚の太さの外へ押し出す（重なりの順は保つ）。skinning_vertex の後に置く */
export const YU_V = 'uniform vec3 uAsi[6]; vec3 yuDasu(vec3 p,vec3 a,vec3 b,float ra,float rb,float w){ vec3 d=b-a; float t=dot(p-a,d)/max(1e-5,dot(d,d)); vec3 q=a+d*clamp(t,0.,1.),e=p-q; float r=length(e),R=mix(ra,rb,clamp(t,0.,1.)),R1=R+.060; w*=smoothstep(.04,.26,r/R); if(r<R1&&t<1.12) p=q+e*(mix(1.,mix(R,R1,r/R1)/max(r,.004),w*smoothstep(.20,.55,t+step(ra,.11)*.6))); return p; }';
export const YU_S = 'if(dot(uAsi[0]-uAsi[1],uAsi[0]-uAsi[1])>.0001){ float yw=0.; for(int i=0;i<4;i++) yw+=step(20.5,skinIndex[i])*step(skinIndex[i],36.5)*skinWeight[i]; if(yw>.01&&skinWeight.x<.988/* 一枚一骨の板は曲げない */){ for(int k=0;k<6;k+=3){ transformed=yuDasu(transformed,uAsi[k],uAsi[k+1],.120,.108,yw); transformed=yuDasu(transformed,uAsi[k+1],uAsi[k+2],.102,.070,yw); } } }';
export const yuU = B => B.yuU ??= { get value() { return B.yu?.U.value ?? KARA6; } };
