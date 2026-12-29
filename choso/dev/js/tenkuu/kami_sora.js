// 空守（docs/77 §10）：都を守る、頭の無い機械の兵。主の居なくなった後も、日の間だけ務めを続ける
//   見えない人の骨は、間合いと当たりのためだけに在る。見える体は、割れた輪・宙の芯・輪の縁を滑る腕・盤の手・後ろへ折れる脚を、ここで別に動かす
//   日の当たる所では速く硬い。陰に入ると芯の灯が落ち、動きが半分になり、刃が通る
import { THREE } from '../engine.js';
import { pose, clip, ZERO } from '../char.js';
import { MF, STF, COMBOS, rest, stag, hurt, die, mark } from '../moves_foes.js';
import { v, rnd, cl, kata, aru, junbi, EK } from './kami_kata.js';
import * as HI from './kami_fx.js';
import { ZAN } from './kami_zan.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI, atan2, random, exp } = Math, V3 = THREE.Vector3, UP = v(0, 1, 0);
export const SC = 3.3; // 体の背は 6.3m
// ================= 材：金属とも石とも骨とも言えない、一つの材 =================
const NZ = 'uniform mediump sampler3D tN9; float sn(vec3 p){ return texture(tN9,p*.03125).r; } float sf(vec3 p){ return sn(p)*.55+sn(p*2.1+3.7)*.29+sn(p*4.3+9.1)*.16; }'; // 雑音は、小さな立体の絵から引く（式で作ると、携帯には重い）
let nz9 = null; const nz = () => nz9 ??= (() => { const n = 32, a = new Uint8Array(n * n * n); let q = 7; for (let i = 0; i < a.length; i++) { q = q * 16807 % 2147483647; a[i] = q / 2147483647 * 255; } const t = new THREE.Data3DTexture(a, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
/** fu：風化の段。0 生きている 1 欠け 2 錆びと苔 3 塩と砂に埋もれ。u：灯の強さなどを共有したい時に渡す */
export function hada(fu = 0, u = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2 }), U = m.userData.U = { uHi: { value: 0 }, uFl: { value: 0 }, uKi: { value: 0 }, tN9: { value: nz() }, ...u }; m.envMapIntensity = 1.1;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nw,am; varying vec4 vK; varying vec3 vP9,vW9,vN9;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vK=vec4(am.x,am.y/255.,nw.w,position.y); vP9=position;').replace('#include <project_vertex>', `#include <project_vertex>
 { vec4 w9=vec4(transformed,1.); vec3 n9=objectNormal;
 #ifdef USE_INSTANCING
  w9=instanceMatrix*w9; n9=mat3(instanceMatrix)*n9;
 #endif
  vW9=(modelMatrix*w9).xyz; vN9=normalize(mat3(modelMatrix)*n9); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define FU ${fu}\nuniform float uHi,uFl,uKi; varying vec4 vK; varying vec3 vP9,vW9,vN9; float hR,hM; ${NZ}`).replace('#include <map_fragment>', `
 bool hk=vK.x>14.5; float a9=clamp(vK.z*1.25-.12,0.,1.), n1=sf(vP9*1.7), n2=sn(vP9*11.), n3=sf(vP9*5.+7.);
 float w1=length(vP9.xz)*6.5+vP9.y*1.6+n1*3.2, l1=abs(fract(w1)-.5), li=smoothstep(.10,.02,l1)*(.45+.55*n3);  /* 木の年輪とも貝の筋とも付かない線 */
 vec3 c9=mix(vec3(.225,.226,.200),vec3(.088,.112,.112),smoothstep(.30,.72,n1)); c9=mix(c9,vec3(.36,.33,.29),smoothstep(.60,.80,n3)*.55); c9*=1.-.62*li; c9*=.88+.24*n2; c9=mix(c9,vec3(.52,.50,.45),smoothstep(.62,1.,vK.y)*.55);
 c9*=.30+.70*a9; hR=.40+.26*n2+.18*li; hM=.42*(1.-li);
 #if FU>0
  float k1=smoothstep(.56,.60,sf(vP9*2.6+21.)), hb=smoothstep(.010,.002,abs(sf(vP9*1.9+5.)-.5))+smoothstep(.008,.002,abs(sf(vP9*3.7+15.)-.52)); c9=mix(c9,vec3(.105,.098,.088)*(.7+.6*n2),k1*.85); c9*=1.-.75*min(1.,hb); hR=mix(hR,.92,max(k1,.35)); hM*=1.-max(k1,.55);
 #endif
 #if FU>1
  float sj=sf(vec3(vW9.xz*2.6,vW9.y*.45)), sa=smoothstep(.50,.72,sj+(1.-a9)*.22); c9=mix(c9,mix(vec3(.150,.058,.020),vec3(.060,.026,.014),n2),sa*.8); hM*=1.-sa; hR=mix(hR,.95,sa);
  #if FU==2
   float ko=smoothstep(.10,.55,vN9.y+(sf(vW9*2.2)-.5)*1.5+(1.-a9)*.35); vec3 kc=mix(vec3(.024,.032,.013),vec3(.078,.084,.032),sn(vW9*17.)*.6+n3*.4); c9=mix(c9,kc,ko*.92); hR=mix(hR,1.,ko); hM*=1.-ko; float ji=smoothstep(.66,.70,sn(vW9*7.+3.))*smoothstep(.45,.6,n1)*(1.-ko); c9=mix(c9,vec3(.34,.33,.22),ji*.8);
  #else
   float yo=smoothstep(1.6,.1,vK.w+sf(vW9*2.)*1.4-.3), su=smoothstep(.30,.66,vN9.y+(sf(vW9*3.)-.5)*.9); c9=mix(c9,vec3(.30,.285,.25),.35); c9=mix(c9,vec3(.62,.60,.56)*(.8+.3*n2),clamp(yo*(.45+.7*sn(vW9*9.)),0.,1.)*.85); c9=mix(c9,vec3(.42,.325,.205)*(.85+.3*sn(vW9*30.)),su*.9); hR=mix(hR,.97,max(yo,su)); hM*=1.-max(yo,su);
  #endif
 #endif
 if(hk){ c9=vec3(.030,.034,.036); hR=.3; hM=0.; } diffuseColor.rgb=c9;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(hR,.2,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(hM,0.,1.);').replace('#include <emissivemap_fragment>', `if(hk) totalEmissiveRadiance+=vec3(1.55,2.05,2.30)*uHi*(.75+.5*sn(vP9*6.)); totalEmissiveRadiance+=vec3(1.,.9,.75)*uFl*.6; if(uKi>0.){ float d9=sf(vP9*5.); if(d9<uKi) discard; totalEmissiveRadiance+=vec3(1.5,2.,2.3)*smoothstep(.05,.0,d9-uKi)*.6; }`); };
  m.customProgramCacheKey = () => 'sora' + fu; return m;
}
const geo9 = id => { const q = aru(id), g = q.geo; if (!q.s9) { const n = q.s9 = new THREE.BufferGeometry(); n.setAttribute('position', g.attributes.position); n.setAttribute('normal', g.attributes.nao); n.setAttribute('nw', g.attributes.nao); n.setAttribute('am', g.attributes.am); n.setIndex(g.index); n.computeBoundingSphere(); n.computeBoundingBox(); } return q.s9; };
// ================= 残骸 =================
export { ZAN };
const zm = {};
/** 残骸を一つ作る。k は ZAN の名、fu は風化の段（1〜3）。Mesh が返る。形と材は使い回す（材は段ごとに一つ） */
export async function zangai(k, fu = 2) { if (!ZAN[k]) throw Error('空守の残骸：' + k); await kata('zan_' + k); const m = new THREE.Mesh(geo9('zan_' + k), zm[fu] ??= hada(fu)); m.castShadow = m.receiveShadow = true; m.name = 'zan_' + k; return m; }
/** 同じ残骸を n 個まとめて描く時：InstancedMesh を返す */
export async function zangaiN(k, n, fu = 2) { await kata('zan_' + k); const m = new THREE.InstancedMesh(geo9('zan_' + k), zm[fu] ??= hada(fu), n); m.castShadow = m.receiveShadow = true; m.name = 'zan_' + k; return m; }
// ================= 体 =================
const BU = ['sora_wa', 'sora_shin', 'sora_koshi', 'sora_el', 'sora_el', 'sora_te', 'sora_es', 'sora_es', 'sora_tes', 'sora_ea', 'sora_ea', 'sora_ashi', 'sora_ea', 'sora_ea', 'sora_ashi'], [WA, SHIN, KOSHI, R1, R2, RT, L1, L2, LT, A1, A2, AF, B1, B2, BF] = BU.keys();
let gou = null; const gatai = () => gou ??= (() => { const g = new THREE.BufferGeometry(), P = [], N = [], A = [], X = [], I = []; let o = 0; BU.forEach((id, b) => { const q = aru(id).geo, p = q.attributes.position, n = p.count; P.push(p.array); N.push(q.attributes.nao.array); A.push(q.attributes.am.array); const x = new Uint8Array(n * 4); for (let i = 0; i < n; i++) x[i * 4] = b; X.push(x); for (const i of q.index.array) I.push(i + o); o += n; });
  const J = (L, T) => { const r = new T(L.reduce((a, q) => a + q.length, 0)); let k = 0; for (const q of L) { r.set(q, k); k += q.length; } return r; }, w = new Uint8Array(o * 4); for (let i = 0; i < o; i++) w[i * 4] = 255; const na = new THREE.BufferAttribute(J(N, Int8Array), 4, true); g.setAttribute('position', new THREE.BufferAttribute(J(P, Float32Array), 3)); g.setAttribute('normal', na); g.setAttribute('nw', na); g.setAttribute('am', new THREE.BufferAttribute(J(A, Uint8Array), 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J(X, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.setIndex(o < 65536 ? new THREE.BufferAttribute(new Uint16Array(I), 1) : I); return g; })();
const m4 = new THREE.Matrix4(), X = v(), Y = v(), Z = v(), T1 = v(), T2 = v(), T3 = v(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const muke = (q, y, z) => { Y.copy(y).normalize(); Z.copy(z).addScaledVector(Y, -Y.dot(z)); if (Z.lengthSq() < 1e-6) Z.set(.01, .02, 1).addScaledVector(Y, -Y.dot(Z)); Z.normalize(); X.crossVectors(Y, Z); return q.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); };
/** 二節の腕：a から b へ。l は一節の長さ、p は肘の向く方。b1 b2 の二つの骨を据える */
function hiji(b1, b2, a, b, l, p) { const d = T1.copy(b).sub(a); let n = d.length(); const D = min(n, l * 1.995); d.multiplyScalar(1 / max(1e-4, n)); const h = Math.sqrt(max(0, l * l - D * D / 4)), e = T2.copy(p).addScaledVector(d, -p.dot(d)).normalize(), k = T3.copy(a).addScaledVector(d, D / 2).addScaledVector(e, h), z = v().crossVectors(d, e).normalize(); b1.position.copy(a); muke(b1.quaternion, v().copy(k).sub(a), z); b2.position.copy(k); muke(b2.quaternion, v().copy(a).addScaledVector(d, D).sub(k), z); return n > D ? d.multiplyScalar(D).add(a) : b; }
/** 見える体を付ける。f.so に入る。毎コマ f.after から動かす */
function karada(f, ctx, o = {}) {
  const G = new THREE.Group(), bs = BU.map(() => new THREE.Bone()), U = { uHi: { value: 1 }, uFl: { value: 0 }, uKi: { value: 0 } }, mat = hada(o.fu ?? 0, U); G.scale.setScalar(1 / SC); for (const b of bs) G.add(b); const m = new THREE.SkinnedMesh(gatai(), mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bind(new THREE.Skeleton(bs, bs.map(() => new THREE.Matrix4())), new THREE.Matrix4()); G.add(m); f.body.root.add(G);
  const so = f.so = { G, bs, m, U, hi: 1, hiT: 0, yaw: 0, roll: random() * 6, spin: 0, c: v(0, 4.55, 0), thR: -2.0, thL: 1.7, pR: v(-.7, .8, -.3), pL: v(.6, -.3, -.8), ty: v(0, -1, 0), pt: v(), kaeri: 1, ot: null, te: null };
  const lo = (n, t) => { const p = typeof n === 'string' ? f.body.wp(n, t) : t.copy(n), x = p.x - f.pos.x, y = p.y - f.pos.y, z = p.z - f.pos.z, s = S(f.face), c = C(f.face); return t.set(x * c - z * s, y, x * s + z * c); }, q1 = v(), q2 = v(), q3 = v(), q4 = v(), hp = v(), ch = v(), A = v(), pole = v();
  so.ugoku = dt => { const ue = r => 1 - exp(-r * dt), W = f.c; U.uFl.value = f.body.uf?.value ?? 0; if (f.dead) return ochiru(dt);
    lo('chest', ch); lo('hips', hp); so.c.x += (ch.x * .35 - so.c.x) * ue(3); so.c.z += (ch.z * .35 - .1 - so.c.z) * ue(3); so.c.y += (4.62 + (hp.y - 3.3) * .85 - so.c.y) * ue(5);
    const tip = so.te ? q1.copy(so.te) : lo(f.body.tip, q1), hl = lo('handL', q2), ka = W && W.hit && f.t < W.hit[1] + .2 ? 1 : 0, ty = ka ? cl(atan2(tip.x, max(.6, tip.z + 1)) * .45, -.7, .7) : 0; so.yaw += (ty - so.yaw) * ue(ka ? 9 : 3); so.spin += ((W?.tame && f.t < W.tame[1] ? 9 : .22 + (ka ? 2.2 : 0)) * (.25 + .75 * so.hi) - so.spin) * ue(4); so.roll += so.spin * dt;
    const c = so.c, b = bs, cy = C(so.yaw), sy = S(so.yaw), en = (th, t) => { const r = 1.24; return t.set(S(th) * r * cy, C(th) * r, -S(th) * r * sy).add(c); };
    b[WA].position.copy(c); b[WA].quaternion.setFromAxisAngle(UP, so.yaw).multiply(Q1.setFromAxisAngle(Z.set(0, 0, 1), -so.roll)); b[SHIN].position.copy(c).y += .05 * S(ctx.T * .8) - (1 - so.hi) * .28; b[SHIN].quaternion.setFromAxisAngle(X.set(.3, .9, .3).normalize(), ctx.T * .5 * (.2 + .8 * so.hi) + so.roll * 1.7); b[SHIN].scale.setScalar(1 + .10 * so.tm);
    b[KOSHI].position.set(hp.x * .6, hp.y - .28, hp.z * .6); b[KOSHI].quaternion.setFromAxisAngle(UP, so.yaw * .3);
    // 腕の付け根は、手に近い側へ輪の縁を滑る
    for (const [k, h, r] of [['thR', tip, 7], ['thL', hl, 6]]) { const x = (h.x - c.x) * cy - (h.z - c.z) * sy, t = atan2(k === 'thR' ? min(-.35, x) : max(.35, x), cl(h.y - c.y, -1.5, 1.8) * .7), d = t - so[k]; so[k] += (k === 'thR' && so.te ? atan2(x, .4) - so[k] : d) * ue(r); }
    if (W !== so.w9) { so.w9 = W; if (W?.hit || W?.boom) so.kaeri = -so.kaeri; } const k = so.kaeri; so.pR.lerp(pole.set(-.55, k * .85, -.35), ue(5)); so.pL.lerp(pole.set(.45, -k * .7, -.5), ue(5));
    en(so.thR, A); const e1 = hiji(b[R1], b[R2], A, tip, 2.05, so.pR); b[RT].position.copy(e1); q3.copy(tip).sub(so.pt).divideScalar(max(.004, dt)); so.pt.copy(tip); const hv = q3.length(), fo = q4.set(0, 1, 0).applyQuaternion(b[R2].quaternion); (hv > 7 && !W?.tate ? q3.multiplyScalar(1 / hv).addScaledVector(fo, .35) : q3.set(0, -1, 0).addScaledVector(fo, .30)).normalize(); so.ty.lerp(q3, ue(hv > 7 ? 14 : 5)).normalize(); muke(b[RT].quaternion, so.ty, fo);
    en(so.thL, A); const e2 = hiji(b[L1], b[L2], A, hl, 1.2, so.pL); b[LT].position.copy(e2); q4.set(0, 1, 0).applyQuaternion(b[L2].quaternion); muke(b[LT].quaternion, q3.set(0, -.7, .1).addScaledVector(q4, W?.osu ? 2 : .5), v(0, 0, 1));
    for (const [n, i, sg] of [['footL', A1, 1], ['footR', B1, -1]]) { const t = lo(n, q3), y0 = max(0, t.y - .30); b[i + 2].position.set(t.x * 1.15, y0, t.z); b[i + 2].quaternion.setFromAxisAngle(UP, sg * .2); A.copy(b[KOSHI].position); A.x += sg * .40; A.y -= .10; hiji(b[i], b[i + 1], A, q3.set(t.x * 1.15, y0 + .26, t.z), 1.72, pole.set(sg * .28, .15, -1)); }
    U.uHi.value = (.05 + .95 * so.hi ** 1.5) * (.82 + .18 * S(ctx.T * 1.7)) * (1 + 2.6 * so.tm) * (f.sleep9 ?? 1); };
  // 倒れる：糸が切れたように、部品が別々に落ちる
  function ochiru(dt) { if (!so.ot) { so.ot = bs.map((b, i) => ({ v: v(b.position.x * .5 + rnd(-.6, .6), i === SHIN ? 1.5 : rnd(-.5, .6), b.position.z * .4 + rnd(-.6, .6)), w: v(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(i === WA ? .8 : 2), d: i === SHIN ? 1.1 : i === WA ? .35 : random() * .5, r: [.30, .45, .30, .12, .12, .10, .12, .12, .10, .12, .12, .06, .12, .12, .06][i], n: 0 })); so.t9 = 0; } so.t9 += dt; U.uHi.value *= exp(-dt * (so.t9 < 1.2 ? .8 : 4)); U.uKi.value = cl((so.t9 - 4.6) / 1.6, 0, 1) * .95; bs.forEach((b, i) => { const o = so.ot[i]; if (so.t9 < o.d) return; o.v.y -= 11 * dt; b.position.addScaledVector(o.v, dt); const y = b.position.y - o.r; if (y < 0) { b.position.y = o.r; if (o.v.y < -2.5 && o.n++ < 2) { ctx.dust?.(b.getWorldPosition(v()), i < 3 ? 14 : 5, 1); i === WA && (ctx.A.slam?.(.7), ctx.shake(.3)); o.v.y *= -.22; o.v.x *= .5; o.v.z *= .5; } else { o.v.set(0, 0, 0); o.w.multiplyScalar(exp(-dt * 9)); if (i !== SHIN) { q1.set(0, 1, 0).applyQuaternion(b.quaternion); const t = i === WA ? q2.set(0, 0, 1).applyQuaternion(b.quaternion) : q1; if (i === WA || i > 2 && ![RT, LT, AF, BF].includes(i)) { if (i !== WA) { const y1 = abs(t.y); if (y1 > .05) { Q2.setFromUnitVectors(t, q3.set(t.x, 0, t.z).normalize()); Q1.identity().slerp(Q2, min(1, dt * 4)); b.quaternion.premultiply(Q1); } } else { Q2.setFromUnitVectors(t, q3.set(0, t.y < 0 ? -1 : 1, 0)); Q1.identity().slerp(Q2, min(1, dt * 3)); b.quaternion.premultiply(Q1); } } } } } const l = o.w.length(); if (l > .01) b.quaternion.premultiply(Q1.setFromAxisAngle(q1.copy(o.w).divideScalar(l), l * dt)); }); }
  so.tm = 0; return so;
}
// ================= 日 =================
const sd = v(), pa = v(), pb = v();
/** 日が当たっているか（0 か 1）。日の向きへ、当たりの形と地形を探る */
export function hinata(ctx, x, y, z, h = 3) { const s = ctx.R.sun; sd.copy(s.position).sub(s.target.position).normalize(); if (sd.y < .02) return 0; pa.set(x, y + h, z); pb.copy(pa).addScaledVector(sd, 60); if (ctx.W.ray && ctx.W.ray(pa, pb, .12) < .985) return 0; for (let i = 1; i < 9; i++) { const d = i * i * 1.6, g = ctx.W.raw?.(x + sd.x * d, z + sd.z * d); if (g !== undefined && g > y + h + sd.y * d) return 0; } return 1; }
// ================= 構えと技 =================
const P = o => pose(ZERO, o), ST = { tk_soramori: P({ yaw: 0, tw: 0, ln: 0, hy: 0, R: [-.44, -.34, .16], B: [-.10, -.92, .30], L: [.40, -.30, .16], fL: [.17, 0, .06, 0], fR: [-.17, 0, -.06, 0] }) };
const M = {}, z = (n, ks, o) => { M[n] = clip(ST.tk_soramori, [...ks, rest(ST.tk_soramori, o.len)], o); };
M.so_hurt = hurt(ST.tk_soramori, .5, -.2); M.so_stag = stag(ST.tk_soramori, 4.0); M.so_die = die(ST.tk_soramori);
// 薙ぎ：長く止まり、一息に払う
z('so_nagi', [{ t: .50, yaw: -.70, tw: -.5, R: [-.62, .02, -.18], B: [-.86, -.10, -.48], e: 'out' }, { t: 1.12, yaw: -.74, tw: -.55, e: 'lin' }, { t: 1.24, yaw: 0, tw: 0, hy: -.08, R: [-.10, -.22, .56], B: [-.10, -.42, .90], e: 'q' }, { t: 1.36, yaw: .72, tw: .6, R: [.40, -.20, .32], B: [.88, -.38, .26], e: 'lin' }, { t: 2.0 }], { len: 2.8, hit: [1.14, 1.38, 34, 64], rad: .34, track: .98 });
z('so_kaesu', [{ t: .30, yaw: .74, tw: .62, R: [.44, -.10, .20], B: [.92, -.10, -.1], e: 'out' }, { t: .72, e: 'lin' }, { t: .84, yaw: 0, tw: 0, R: [-.10, -.16, .56], B: [.10, -.30, .95], e: 'q' }, { t: .96, yaw: -.7, tw: -.55, R: [-.58, -.10, .10], B: [-.90, -.24, .3], e: 'lin' }, { t: 1.5 }], { len: 2.3, hit: [.74, .98, 30, 58], rad: .34, track: .62, follow: 1 });
// 掌：盤を真上に掲げ、落とす
z('so_tataku', [{ t: .55, ln: -.06, R: [-.18, .56, .16], B: [-.05, .98, .12], e: 'out' }, { t: 1.18, R: [-.16, .60, .18], e: 'lin' }, { t: 1.32, ln: .16, hy: -.16, R: [-.08, -.18, .58], B: [0, -.86, .50], e: 'q' }, { t: 2.1 }], { len: 3.0, hit: [1.22, 1.36, 38, 66], boom: [1.33, 4.2, 2.7, 30, 64], track: 1.0, tate: 1 });
// 短い腕で突き放す
z('so_osu', [{ t: .40, yaw: -.3, L: [.46, -.06, -.06], e: 'out' }, { t: .84, e: 'lin' }, { t: .94, yaw: .2, L: [.10, -.24, .62], e: 'q' }, { t: 1.3 }], { len: 2.0, boom: [.93, 2.4, 1.9, 20, 70], track: .70, osu: 1 });
// 背に回っても、長い腕が輪の縁を回って来る。体は向きを変えない
z('so_ushiro', [{ t: 1.9 }], { len: 2.6, boom: [1.10, -3.4, 2.6, 28, 62], ushiro: [.15, .98, 1.10, 1.8], tate: 1 });
// 芯に光を溜め、光の幕を立てて横へ払う
z('so_hikari', [{ t: .50, R: [-.60, -.10, .02], B: [-.6, -.75, .1], L: [.58, -.10, .02], e: 'out' }, { t: 3.2 }], { len: 4.1, tame: [.2, 1.55], maku: [1.55, 2.75], track: 1.05, open: [2.9, 3.9], uke: 0 });
const KUMI = { tk_soramori: [{ w: 3, near: 0, far: 6.2, c: ['so_nagi'] }, { w: 2, near: 0, far: 6.2, c: ['so_nagi', 'so_kaesu'] }, { w: 2.6, near: 1.2, far: 6.4, c: ['so_tataku'] }, { w: 2.2, near: 0, far: 2.6, c: ['so_osu'] }, { w: 2.6, near: 4, far: 24, c: ['so_hikari'], ok: f => f.so?.hi > .6 && f.T9 > (f.mkT ?? 0) }] };
const ireru = ctx => { Object.assign(MF, M); Object.assign(STF, ST); Object.assign(COMBOS, KUMI); mark({ so_nagi: 'h', so_kaesu: 'h', so_tataku: 'v' }); if (ctx) { Object.assign(ctx.M, M); Object.assign(ctx.ST, STF); } };
const MAKU = 'void main(){ float n=fb(vec2(u.x*14.-t*3.,u.y*3.)), r=smoothstep(0.,.04,u.x), e=pow(1.-u.y,1.6)*.8+smoothstep(.07,.0,u.y)*1.6, s=smoothstep(.45,.75,n); float al=clamp(r*(e*.8+.18*s)+.05,0.,1.)*a*smoothstep(1.,.82,u.x); gl_FragColor=vec4(c*al,al); }', SEN = 'void main(){ float e=smoothstep(1.,.2,abs(u.y*2.-1.)); gl_FragColor=vec4(c*e,e*a*smoothstep(1.,.7,u.x)); }';
let made = 0;
export function install3(E, ctx0) {
  ireru(ctx0); if (made) return; made = 1; const { FOES, spawn, rig, brain } = E, R9 = 17, once = (f, k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1); let ok = 0;
  const fxm = (frag, add) => { const m = E.fx('disc', frag, { c: { value: new THREE.Color(1.5, 2.0, 2.3) }, a: { value: 0 }, k: { value: 0 } }, add); m.geometry = new THREE.PlaneGeometry(1, 1, 24, 1).translate(.5, .5, 0); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; E.ctx.R.scene.add(m); return m; };
  FOES.tk_soramori = { ready: () => ok, load: () => Promise.all([(E.load9 ?? EK.load9)('player'), ...new Set(BU)].map(q => typeof q === 'string' ? kata(q) : q)).then(() => { ok = 1; }), state: 'candidate',
    make(c, d) {
      const f = spawn(c, d, { kind: 'tk_soramori', mesh: 'player', sc: SC, r: .30, h: 1.9, hp: 980, pz: 230, echo: 1400, tough: 1, metal: 1, br: 0, step: 1.7, quake: .10, view: 30, clips: { hurt: 'so_hurt', stag: 'so_stag', die: 'so_die' } });
      f.tr = 2.2; f.kami = 1; f.body.arm(E.G.none, E.MT.string, 1, .58); rig(f, c); f.body.mesh.visible = false; const so = karada(f, c); f.shizuka = d.role === 'shizuka' ? 1 : 0; so.hi = hinata(c, f.pos.x, f.pos.y, f.pos.z); f.trail = new c.Trail(c.R.scene, [.5, .62, .68]); so.mk = null;
      f.after = () => { f.body.mesh.visible = false; so.ugoku(min(.05, f.hdt ?? .016)); };
      f.onHit = h => { if (f.dead) return h; f.shizuka = 0; f.aggro = 1; const hi = so.hi; if (hi > .5 && !f.open) { c.A.clang?.(.7); c.spark(h.at ?? f.pos, 9); return { ...h, dm: h.dm * (1 - .62 * hi), ps: h.ps * (1 - .5 * hi) }; } return { ...h, dm: h.dm * (f.open ? 1.2 : 1.25) }; };
      const ds = f.dispose; f.dispose = () => { ds?.(); f.trail?.dispose?.(); so.m.material.dispose(); for (const m of so.mk ?? []) { m.removeFromParent(); m.material.dispose(); } }; return f; },
    ai(f, dt, c) {
      const so = f.so, PP = c.P; f.T9 = c.T; if ((so.hiT -= dt) <= 0) { so.hiT = .22; so.hg = hinata(c, f.pos.x, f.pos.y, f.pos.z); if (so.hg !== so.h0) { if (so.h0 !== undefined && f.aggro && !f.dead) c.A.bell?.(so.hg ? .25 : .12); so.h0 = so.hg; } } so.hi += ((so.hg ?? 1) - so.hi) * min(1, dt * 2.4);
      const k9 = .5 + .5 * so.hi, q = f.c; f.hdt = dt; dt *= f.dead ? 1 : k9;
      so.tm += ((q?.tame && f.t > q.tame[0] && f.t < (q.maku?.[1] ?? 9) ? 1 : 0) - so.tm) * min(1, dt * 3);
      if (q?.ushiro && !f.dead) { const [a, b, h, e] = q.ushiro, t = f.t, u = cl((t - a) / (b - a), 0, 1), th = PI + 2.2 * (1 - u) ** 2, y = t < b ? 1.2 + 4.6 * S(u * PI * .5) : t < h ? 5.8 * (1 - (t - b) / (h - b)) + .2 : .2; so.te = t > a && t < e ? (so.te ?? v()).set(S(-th) * 3.1, y, C(th) * 3.4) : null; } else so.te = null;
      if (q === M.so_hikari && !f.dead) maku(f, dt, c); else if (so.mk) for (const m of so.mk) m.visible = false;
      if (f.shizuka && !f.dead) { if (!E.gate(f, c)) return; f.aggro = 0; sd.copy(c.R.sun.position).sub(c.R.sun.target.position); f.turn(atan2(sd.x, sd.z), .5, dt); E.finish(f, dt, c, 0, 0); return; }
      if (!f.c && f.aggro && !f.dead && f.cd < .4 && !PP.dead) { const d = c.near(f, PP); if (d < 6.4 && abs(c.wrap(c.angTo(f, PP) - f.face)) > 2.0 && c.T > (f.usT ?? 0)) { f.usT = c.T + 5; f.comb = []; f.play('so_ushiro'); f.cd = rnd(1.2, 2.2); } }
      brain(f, dt, c, { lo: 1.6, hi: 4.6, walk: 1.7, run: 4.4, dash: 4, side: .12, bk: .3, face: .5, cd: [1.1, 2.3] }); } };
  // 光の幕：芯から地面まで落ちる一枚の光が、灯台のように横へ回る。柱と壁は越えない。床の線が先に回る道を見せる
  function maku(f, dt, c) { const so = f.so, q = f.c, [t0, t1] = q.maku, [mk, sen, sen2] = so.mk ??= [fxm(MAKU, 1), fxm(SEN, 1), fxm(SEN, 1)], U9 = m => m.material.uniforms; if (!f.fl.mu) { f.fl.mu = 1; so.sg = random() < .5 ? 1 : -1; f.mkT = c.T + 9; c.A.bell?.(.35); } const w = 1.05, a0 = f.face - so.sg * w, a1 = f.face + so.sg * w, u = cl((f.t - t0) / (t1 - t0), 0, 1), a = a0 + (a1 - a0) * u, x = f.pos.x, z = f.pos.z, y = f.pos.y, len = (a, m) => { pa.set(x, y + 1.3, z); pb.set(x + S(a) * R9, y + 1.3, z + C(a) * R9); const k = c.W.ray ? c.W.ray(pa, pb, .08) : 1; return max(1.5, R9 * k); };
    const pre = cl((f.t - .35) / 1.0, 0, 1), g = E.gy(x, z, y + 1.5) + .12; [sen, sen2].forEach((m, i) => { m.visible = f.t < t1; const b = i ? a1 : a0; m.position.set(x, g, z); m.rotation.set(-PI / 2, 0, b - PI / 2, 'XYZ'); m.scale.set(len(b), .30, 1); U9(m).a.value = pre * (i ? .35 : .9) * (f.t < t0 ? 1 : 1 - u); });
    mk.visible = f.t > t0 && f.t < t1 + .25; if (!mk.visible) return; const L = len(a); mk.position.set(x, g, z); mk.rotation.set(0, a - PI / 2, 0); mk.scale.set(L, 4.6, 1); U9(mk).a.value = min(1, (f.t - t0) * 8) * cl((t1 + .25 - f.t) * 5, 0, 1); if (!f.fl.mo) { f.fl.mo = 1; c.A.slam?.(.5); c.shake(.25); }
    if (random() < .8) { const r = rnd(1, L); c.FX.add({ x: x + S(a) * r, y: g, z: z + C(a) * r }, { x: rnd(-1, 1), y: rnd(1, 4), z: rnd(-1, 1) }, [2.4, 3.2, 3.6, 1], rnd(.02, .05), rnd(.2, .5), 1.5); }
    if (!f.fl.mh && f.t < t1) { const d = c.near(f, c.P), aa = c.wrap(c.angTo(f, c.P) - a); if (d < L && d > .8 && abs(aa) * d < .55 && c.P.pos.y < y + 3) { if (c.hurtMe(36, 60, f.pos, 1) !== 0) f.fl.mh = 1; } } }
}
globalThis.ZAN9 = { ZAN, zangai, zangaiN }; // 撮影の道具（katachi/kami/zan.cjs）から呼ぶ口
