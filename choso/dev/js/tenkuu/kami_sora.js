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
const JI = { value: 0 }, toki = () => { JI.value = performance.now() / 1000 % 3600; };
/** fu：風化の段。0 生きている 1 欠け 2 錆びと苔 3 塩と砂に埋もれ。u：灯の強さなどを共有したい時に渡す */
export function hada(fu = 0, u = {}, ugo = 0) { // ugo：動く体（骨で動く）
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2 }), U = m.userData.U = { uHi: { value: 0 }, uFl: { value: 0 }, uKi: { value: 0 }, tN9: { value: nz() }, uT: JI, ...u }; m.envMapIntensity = 1.1;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 nw,am; varying vec4 vK; varying vec3 vP9,vW9,vN9; varying vec3 vQ9; varying float vHb;${ugo > 1 ? ' uniform float uHb[17];' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vK=vec4(am.x,am.y/255.,nw.w,am.z/255.); vHb=${ugo > 1 ? 'uHb[int(skinIndex.x+.5)]' : '1.'};`).replace('#include <project_vertex>', `#include <project_vertex>
 { mat4 M9=modelMatrix;
 #ifdef USE_INSTANCING
  M9=modelMatrix*instanceMatrix;
 #endif
  float s9=length(M9[0].xyz);  /* 大きく置いても、目の細かさは実寸のまま */
 #ifdef USE_SKINNING
  vP9=position*${(ugo || 1).toFixed(2)}; vW9=vP9; vN9=normal.xyz; vQ9=vec3(9.,1.,0.);
 #else
  vP9=position*s9; vW9=(M9*vec4(position,1.)).xyz; vN9=normalize(mat3(M9)*normal.xyz); vQ9=vec3(position.y*s9,s9,fract(sin(dot(floor(M9[3].xz*4.),vec2(12.9898,78.233)))*43758.5453));
 #endif
 }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define FU ${fu}\n${ugo ? '#define UGO\n' : ''}uniform float uHi,uFl,uKi,uT; varying float vHb; varying vec4 vK; varying vec3 vP9,vW9,vN9,vQ9; float hR,hM,hB; ${NZ}
 float su9(float v,float w){ return smoothstep(w,w*.25,abs(v-.5)); }`).replace('#include <map_fragment>', `
 bool hk=vK.x>14.5; float a9=clamp(vK.z*1.25-.12,0.,1.), fw=length(fwidth(vP9)), d1=smoothstep(.055,.010,fw), d2=smoothstep(.30,.06,fw), n1=sf(vP9*1.7), n2=sn(vP9*11.), n3=sf(vP9*5.+7.), f1=sn(vP9*27.+3.), f2=sn(vP9*71.);
 float w1=length(vP9.xz)*6.5+vP9.y*1.6+n1*3.2, l1=abs(fract(w1)-.5), li=smoothstep(.10,.02,l1)*(.45+.55*n3)*d2;  /* 木の年輪とも貝の筋とも付かない線 */
 vec3 pj=vP9+vec3(n1,n3,n2)*.05; float mi=max(max(su9(fract(pj.y*.83+.31),.011)*step(.42,sn(vP9*vec3(.7,.35,.7)+3.)),su9(fract((pj.x*.8+pj.y*.5)*.71),.009)*step(.55,sn(vP9*.6+13.))),su9(fract((pj.z*.9-pj.y*.42)*.77+.2),.009)*step(.56,sn(vP9*.6+23.)))*d2, su=smoothstep(.70,.92,sn(vP9*vec3(5.,46.,5.)+11.))*d1;  /* 継ぎ目の溝、横の擦れ */
 vec3 c9=mix(vec3(.112,.132,.140),vec3(.052,.062,.065),smoothstep(.30,.72,n1)); c9=mix(c9,vec3(.205,.222,.228),smoothstep(.60,.80,n3)*.50); c9*=1.-.62*li; c9*=.84+.20*n2+.20*mix(.5,f1,d1); c9=mix(c9,vec3(.37,.40,.41),smoothstep(.62,1.,vK.y)*.60+su*.34); c9*=1.-.72*mi;
 c9*=.30+.70*a9; hR=.40+.26*n2+.18*li+.12*(f2-.5)*d1; hM=.42*(1.-li); hB=(f1*.0045+f2*.0022)*d1-mi*.016-li*.004;
 #if FU>0
  float k1=smoothstep(.56,.60,sf(vP9*2.6+21.)+.05*(f1-.5)), hj=smoothstep(.44,.66,sn(vP9*.8+41.)), hb=max(su9(sn(vP9*1.7+5.+vec3(f1,n2,f2)*.34),.004+.030*hj*n3),su9(sn(vP9*3.9+15.+vec3(n2,f2,f1)*.30),.003+.022*hj*n2)*.8)*d2*smoothstep(.2,.5,hj); c9=mix(c9,vec3(.105,.098,.088)*(.6+.5*n2+.35*f1*d1),k1*.85); c9*=1.-.78*hb; hR=mix(hR,.92,max(k1,.35)); hM*=1.-max(k1,.55); hB+=k1*(f1*.012-.010)-hb*.022;
  float tr=sn(vec3(vW9.xz*6.5,vW9.y*.55)+4.), te=smoothstep(.60,.80,tr)*smoothstep(.75,.0,vN9.y); c9=mix(c9,vec3(.120,.048,.018)*(.7+.6*f1),te*.62);  /* 垂れた錆 */
 #endif
 #if FU>1
  float sj=sn(vec3(vW9.xz*2.6,vW9.y*.45))*.62+sn(vW9*7.)*.38, sa=smoothstep(.50,.72,sj+(1.-a9)*.22); c9=mix(c9,mix(vec3(.150,.058,.020),vec3(.060,.026,.014),n2)*(.75+.5*f1),sa*.8); hM*=1.-sa; hR=mix(hR,.95,sa); hB+=sa*f2*.006*d1;
  #if FU==2
   float ko=smoothstep(.16,.62,vN9.y+(sf(vW9*2.2)-.5)*2.5+(1.-a9)*.35); vec3 kc=mix(vec3(.024,.032,.013),vec3(.078,.084,.032),sn(vW9*17.)*.35+f2*.35+n3*.3); c9=mix(c9,kc,ko*.92); hR=mix(hR,1.,ko); hM*=1.-ko; float ji=.55*smoothstep(.62,.86,sn(vW9*7.+3.)+(f1-.5)*.3)*smoothstep(.45,.6,n1)*(1.-ko); c9=mix(c9,vec3(.34,.33,.22),ji*.8); hB+=ko*(.010+f1*.016+f2*.010)*d1;
   float ne=max(su9(sn(vW9*vec3(1.5,.62,1.5)+80.),.030),su9(sn(vW9*vec3(3.1,1.2,3.1)+47.),.034)*.8)*smoothstep(vQ9.y*2.6,.0,vQ9.x+n1)*step(vQ9.x,8.5)*d2; c9=mix(c9,vec3(.072,.052,.030)*(.6+.8*f1),ne*.95); hB+=ne*.040; hR=mix(hR,.95,ne); hM*=1.-ne;  /* 這い上がる根と蔦 */
  #else
   float yo=smoothstep(1.6,.1,vQ9.x+sf(vW9*2.)*1.4-.3), sq=smoothstep(.30,.66,vN9.y+(sf(vW9*3.)-.5)*.9); c9=mix(c9,vec3(.30,.285,.25),.25); c9=mix(c9,vec3(.62,.60,.56)*(.72+.3*n2+.2*f2*d1),clamp(yo*(.45+.7*sn(vW9*9.)),0.,1.)*.85); c9=mix(c9,vec3(.42,.325,.205)*(.80+.3*f1),sq*.9); hR=mix(hR,.97,max(yo,sq)); hM*=1.-max(yo,sq); hB+=(yo*f2*.012+sq*f1*.006)*d1;
  #endif
 #endif
 #if FU>0
 #ifndef UGO
  float tf=smoothstep(.74,.98,sn(vW9*vec3(5.2,.60,5.2)+61.)+.30*(f1-.5)+.16*(f2-.5))*smoothstep(-.15,.45,vN9.y)*step(vQ9.x,90.)*step(1.2,vQ9.x); c9=mix(c9,vec3(.54,.52,.44)*(.75+.35*f2),tf*.60*d2);  /* 鳥の跡 */
 #endif
  float ut=max(vK.w,smoothstep(.50,.16,a9)*.8), hd=smoothstep(.30,.62,sn(vec3(vP9.xy*2.3,vP9.z*1.1)+17.)); vec3 uc=mix(vec3(.036,.016,.009),vec3(.016,.062,.054),hd)*(.7+.7*f1*d1+.35*n2); c9=mix(c9,uc,ut*.90); c9=mix(c9,mix(vec3(.040,.018,.010),vec3(.018,.070,.060),n3),hb*.65); hR=mix(hR,.80,ut); hM*=1.-.7*ut;  /* 輪の内側と割れ目は、白い土地でも溶けない暗い錆と青緑 */
 #endif
 if(hk){ float ve=su9(sf(vP9*3.1+2.),.05); c9=mix(vec3(.030,.036,.040),vec3(.105,.125,.130),n3*.6+ve*.7)*(.7+.6*f1); hR=.24+.3*n2; hM=.1; hB=ve*.006; }  /* 灯の消えた芯：曇った硝子に、白い筋 */ diffuseColor.rgb*=c9;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(hR,.2,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(hM,0.,1.);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt9=dot(px,r1); vec2 dh=clamp(vec2(dFdx(hB),dFdy(hB)),-.03,.03); vec3 gr=sign(dt9)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt9)*normal+gr); }`).replace('#include <emissivemap_fragment>', `if(hk){
 #if FU>0 && !defined(UGO)
  float my=step(.55,vQ9.z)*pow(max(0.,sin(uT*.62+vQ9.z*40.)),14.); totalEmissiveRadiance+=vec3(.34,.45,.50)*my*(.55+.6*sn(vP9*3.+uT*.2));  /* 半分ほどの芯は、忘れた頃に一度だけ灯る */
 #else
  totalEmissiveRadiance+=vec3(1.55,2.05,2.30)*uHi*vHb*(.75+.5*sn(vP9*6.));
 #endif
 } totalEmissiveRadiance+=vec3(1.,.9,.75)*uFl*.6; if(uKi>0.){ float d9=sf(vP9*5.); if(d9<uKi) discard; totalEmissiveRadiance+=vec3(1.5,2.,2.3)*smoothstep(.05,.0,d9-uKi)*.6; }`); };
  m.customProgramCacheKey = () => 'sora' + fu + (ugo ? 'u' + ugo : ''); return m;
}
const geo9 = id => { const q = aru(id), g = q.geo; if (!q.s9) { const n = q.s9 = new THREE.BufferGeometry(); n.setAttribute('position', g.attributes.position); n.setAttribute('normal', g.attributes.nao); n.setAttribute('nw', g.attributes.nao); n.setAttribute('am', new THREE.BufferAttribute(g.attributes.am.array, 4, false)); /* 番号のまま渡す */ n.setIndex(g.index); n.computeBoundingSphere(); n.computeBoundingBox(); } return q.s9; };
// ================= 残骸 =================
export { ZAN };
const zm = {};
/** 残骸を一つ作る。k は ZAN の名、fu は風化の段（1〜3）。Mesh が返る。形と材は使い回す（材は段ごとに一つ） */
export async function zangai(k, fu = 2) { if (!ZAN[k]) throw Error('空守の残骸：' + k); await kata('zan_' + k); const m = new THREE.Mesh(geo9('zan_' + k), zm[fu] ??= hada(fu)); m.castShadow = m.receiveShadow = true; m.name = 'zan_' + k; m.onBeforeRender = toki; return m; }
/** 同じ残骸を n 個まとめて描く時：InstancedMesh を返す */
export async function zangaiN(k, n, fu = 2) { await kata('zan_' + k); const m = new THREE.InstancedMesh(geo9('zan_' + k), zm[fu] ??= hada(fu), n); m.castShadow = m.receiveShadow = true; m.onBeforeRender = toki; m.name = 'zan_' + k; return m; }
// ================= 体 =================
const BU = ['sora_wa', 'sora_shin', 'sora_koshi', 'sora_el', 'sora_el', 'sora_te', 'sora_es', 'sora_es', 'sora_tes', 'sora_ea', 'sora_ea', 'sora_ashi', 'sora_ea', 'sora_ea', 'sora_ashi'], [WA, SHIN, KOSHI, R1, R2, RT, L1, L2, LT, A1, A2, AF, B1, B2, BF] = BU.keys();
/** 野の主の部品：番号は BU と同じで、後ろに外の輪と影針が付く */
export const NB = BU.map(k => ({ sora_wa: 'no_wa', sora_te: 'no_te', sora_tes: 'no_tes' })[k] ?? k).concat('no_soto', 'no_hari'), NK = 2.85;
const TB = ['sora_wa', 'sora_shin', ...Array(6).fill('sora_tes')], gou = {}; const gatai = (nm, BU) => gou[nm] ??= (() => { const g = new THREE.BufferGeometry(), P = [], N = [], A = [], X = [], I = []; let o = 0; BU.forEach((id, b) => { const q = aru(id).geo, p = q.attributes.position, n = p.count; P.push(p.array); N.push(q.attributes.nao.array); A.push(q.attributes.am.array); const x = new Uint8Array(n * 4); for (let i = 0; i < n; i++) x[i * 4] = b; X.push(x); for (const i of q.index.array) I.push(i + o); o += n; });
  const J = (L, T) => { const r = new T(L.reduce((a, q) => a + q.length, 0)); let k = 0; for (const q of L) { r.set(q, k); k += q.length; } return r; }, w = new Uint8Array(o * 4); for (let i = 0; i < o; i++) w[i * 4] = 255; const na = new THREE.BufferAttribute(J(N, Int8Array), 4, true); g.setAttribute('position', new THREE.BufferAttribute(J(P, Float32Array), 3)); g.setAttribute('normal', na); g.setAttribute('nw', na); g.setAttribute('am', new THREE.BufferAttribute(J(A, Uint8Array), 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J(X, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.setIndex(o < 65536 ? new THREE.BufferAttribute(new Uint16Array(I), 1) : I); return g; })();
const m4 = new THREE.Matrix4(), X = v(), Y = v(), Z = v(), T1 = v(), T2 = v(), T3 = v(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const muke = (q, y, z) => { Y.copy(y).normalize(); Z.copy(z).addScaledVector(Y, -Y.dot(z)); if (Z.lengthSq() < 1e-6) Z.set(.01, .02, 1).addScaledVector(Y, -Y.dot(Z)); Z.normalize(); X.crossVectors(Y, Z); return q.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); };
/** 二節の腕：a から b へ。l は一節の長さ、p は肘の向く方。b1 b2 の二つの骨を据える */
function hiji(b1, b2, a, b, l, p) { const d = T1.copy(b).sub(a); let n = d.length(); const D = min(n, l * 1.995); d.multiplyScalar(1 / max(1e-4, n)); const h = Math.sqrt(max(0, l * l - D * D / 4)), e = T2.copy(p).addScaledVector(d, -p.dot(d)).normalize(), k = T3.copy(a).addScaledVector(d, D / 2).addScaledVector(e, h), z = v().crossVectors(d, e).normalize(); b1.position.copy(a); muke(b1.quaternion, v().copy(k).sub(a), z); b2.position.copy(k); muke(b2.quaternion, v().copy(a).addScaledVector(d, D).sub(k), z); return n > D ? d.multiplyScalar(D).add(a) : b; }
/** 見える体を付ける。f.so に入る。毎コマ f.after から動かす */
export function karada(f, ctx, o = {}) {
  const K9 = o.no ? NK : 1, wp0 = f.body.wp.bind(f.body), L9 = o.tobu ? TB : o.no ? NB : BU, sc = f.sc / K9, G = new THREE.Group(), bs = L9.map(() => new THREE.Bone()), U = { uHi: { value: 1 }, uFl: { value: 0 }, uKi: { value: 0 }, ...(o.no && { uHb: { value: Array(17).fill(1) } }) }, mat = hada(o.fu ?? 1, U, K9); G.scale.setScalar(1 / sc); for (const b of bs) G.add(b); const m = new THREE.SkinnedMesh(gatai(o.tobu ? 'tb' : o.no ? 'no' : 'so', L9), mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bind(new THREE.Skeleton(bs, bs.map(() => new THREE.Matrix4())), new THREE.Matrix4()); G.add(m); f.body.root.add(G);
  const so = f.so = { G, bs, m, U, hi: 1, hiT: 0, yaw: 0, roll: random() * 6, spin: 0, c: v(0, 4.55, 0), thR: -2.0, thL: 1.7, pR: v(-.7, .8, -.3), pL: v(.6, -.3, -.8), ty: v(0, -1, 0), pt: v(), kaeri: 1, ot: null, te: null, tl: null, ph: 0, me: 1, sc };
  const lo = (n, t) => { const p = typeof n === 'string' ? wp0(n, t) : t.copy(n), x = (p.x - f.pos.x) / K9, y = (p.y - f.pos.y) / K9, z = (p.z - f.pos.z) / K9, s = S(f.face), c = C(f.face); return t.set(x * c - z * s, y, x * s + z * c); }, q1 = v(), q2 = v(), q3 = v(), q4 = v(), hp = v(), ch = v(), A = v(), pole = v();
  // 芯の口（+y）は、相手を見つけると一息で向き、離さない。見つけていない間は、ゆっくり辺りを撫でる
  const mq = new THREE.Quaternion(), md = v(); function miru(B, c, ue, dt) { const P = ctx.P; if (f.aggro && !f.dead && !(f.c?.tame && f.t < f.c.tame[1])) { lo(P.pos, md); md.y += 1.2; md.sub(c); if (ctx.T > (so.mT ?? 0)) { so.mT = ctx.T + rnd(.10, .30); (so.mv ??= v(0, 0, 1)).copy(md).normalize(); } mq.setFromUnitVectors(UP, so.mv ?? md.normalize()); B.quaternion.slerp(mq, ue(20)); } else { mq.setFromUnitVectors(UP, md.set(S(ctx.T * .23 + f.ph0) * .9, .25, 1).normalize()); if (f.c?.tame) mq.multiply(Q1.setFromAxisAngle(UP, so.roll * 2)); B.quaternion.slerp(mq, ue(f.c?.tame ? 12 : 1.2)); } }
  so.miru = miru; so.kz = so.kg = 0; so.lo = lo;
  if (o.tobu) { so.ugoku = dt => { U.uFl.value = f.body.uf?.value ?? 0; f.dead ? ochiru(dt) : o.tobu(dt, so); }; so.tm = 0; return so; }
  so.ugoku = dt => { const ue = r => 1 - exp(-r * dt), W = f.c; U.uFl.value = f.body.uf?.value ?? 0; if (f.dead && !o.no) return ochiru(dt);
    lo('chest', ch); lo('hips', hp); so.c.x += (ch.x * .35 - so.c.x) * ue(3); so.c.z += (ch.z * .35 - .1 - so.c.z) * ue(3); so.c.y += ((o.hau ? .52 + so.me * .85 + (ch.y - 1.32 * sc) * .5 : (4.62 + (hp.y - 3.3) * .85 - so.kg * 1.95) * (1 - so.kz) + 1.72 * so.kz) - so.c.y) * ue(o.hau ? 3 : o.no ? 4 : 5);
    const tip = so.te ? q1.copy(so.te) : lo(f.body.tip, q1), hl = so.tl ? q2.copy(so.tl) : lo('handL', q2), ka = W && W.hit && f.t < W.hit[1] + .2 ? 1 : 0, ty = ka ? cl(atan2(tip.x, max(.6, tip.z + 1)) * .45, -.7, .7) : 0; so.yaw += (ty - so.yaw) * ue(ka ? 9 : 3); so.spin += ((W?.tame && f.t < W.tame[1] ? 9 : .22 + (ka ? 2.2 : 0)) * (.25 + .75 * so.hi) - so.spin) * ue(4); so.roll += so.spin * dt;
    const c = so.c, b = bs, cy = C(so.yaw), sy = S(so.yaw), kt = o.hau ? 1.15 - so.me * .60 : so.kz * 1.45 + so.kg * .42 * (1 - so.kz), en = (th, t) => { const r = 1.24, y = C(th) * r * C(kt), z = C(th) * r * S(kt), x = S(th) * r; return t.set(x * cy + z * sy, y, z * cy - x * sy).add(c); };
    b[WA].position.copy(c); b[WA].quaternion.setFromAxisAngle(UP, so.yaw).multiply(Q2.setFromAxisAngle(X.set(1, 0, 0), kt)).multiply(Q1.setFromAxisAngle(Z.set(0, 0, 1), -so.roll)); b[SHIN].position.copy(c).y += .05 * S(ctx.T * .8) - (1 - so.hi) * .28; miru(b[SHIN], c, ue, dt); b[SHIN].scale.setScalar(1 + .10 * so.tm);
    b[KOSHI].position.set(hp.x * .6, (hp.y - .28 - so.kg * 1.05) * (1 - so.kz) + .62 * so.kz, hp.z * .6 - .55 * so.kg * (1 - so.kz) - .2 * so.kz); b[KOSHI].quaternion.setFromAxisAngle(UP, so.yaw * .3);
    // 腕の付け根は、手に近い側へ輪の縁を滑る
    for (const [k, h, r] of [['thR', tip, 7], ['thL', hl, 6]]) { const x = (h.x - c.x) * cy - (h.z - c.z) * sy, t = atan2(k === 'thR' ? min(-.35, x) : max(.35, x), so.kz > .4 ? (h.z - c.z) * cy + (h.x - c.x) * sy : cl(h.y - c.y, -1.5, 1.8) * .7), d = t - so[k]; so[k] += (k === 'thR' && so.te && !o.hau && !o.no ? atan2(x, .4) - so[k] : d) * ue(r); }
    if (W !== so.w9) { so.w9 = W; if (W?.hit || W?.boom) so.kaeri = -so.kaeri; } const k = so.kaeri; so.pR.lerp(pole.set(-.50, k * .55, -1.0), ue(5)); so.pL.lerp(pole.set(.45, -k * .5, -.9), ue(5));
    en(so.thR, A); const e1 = hiji(b[R1], b[R2], A, tip, 2.05, so.pR); b[RT].position.copy(e1); if (o.hau) { b[RT].position.y = max(.42, b[RT].position.y); if (W?.hit && f.t > W.hit[0] - .04 && f.t < W.hit[1] && random() < .8) ctx.dust?.(b[RT].getWorldPosition(v()).setY(f.pos.y + .1), 4, 1.3); } q3.copy(tip).sub(so.pt).divideScalar(max(.004, dt)); so.pt.copy(tip); const hv = q3.length(), fo = q4.set(0, 1, 0).applyQuaternion(b[R2].quaternion); (hv > 7 && !W?.tate ? q3.multiplyScalar(1 / hv).addScaledVector(fo, .35) : q3.set(0, -1, 0).addScaledVector(fo, .30)).normalize(); so.ty.lerp(q3, ue(hv > 7 ? 14 : 5)).normalize(); muke(b[RT].quaternion, so.ty, fo);
    en(so.thL, A); const e2 = hiji(b[L1], b[L2], A, hl, 1.2, so.pL); b[LT].position.copy(e2); q4.set(0, 1, 0).applyQuaternion(b[L2].quaternion); muke(b[LT].quaternion, q3.set(0, -.7, .1).addScaledVector(q4, W?.osu ? 2 : .5), v(0, 0, 1));
    if (o.hau) for (const i of [KOSHI, A1, A2, AF, B1, B2, BF]) b[i].scale.setScalar(0); else for (const [n, i, sg] of [['footL', A1, 1], ['footR', B1, -1]]) { const t = lo(n, q3), y0 = o.no ? max(0, t.y - .44) * 1.5 * (1 - so.kz) + (so.fu9?.i === sg ? so.fu9.y : 0) : max(0, t.y - .40) * 1.25; b[i + 2].position.set(t.x * 1.1 + sg * .30, y0, t.z); b[i + 2].quaternion.setFromAxisAngle(UP, sg * .2); A.copy(b[KOSHI].position); A.x += sg * .40; A.y -= .10; hiji(b[i], b[i + 1], A, q3.set(t.x * 1.1 + sg * .30, y0 + .36, t.z), 1.72, pole.set(sg * (.28 + so.kz), .15, -1 + so.kz * .8)); }
    if (o.no) { const s9 = L9.length - 2; so.r2 = (so.r2 ?? 0) + dt * (.05 + (f.phase === 2 ? .30 : 0)) * (.2 + .8 * so.hi) * (f.dead ? 0 : 1); b[s9].position.copy(c); b[s9].quaternion.setFromAxisAngle(UP, so.yaw).multiply(Q2.setFromAxisAngle(X.set(1, 0, 0), kt * .93 + .06)).multiply(Q1.setFromAxisAngle(Z.set(0, 0, 1), so.r2)); b[s9 + 1].quaternion.setFromAxisAngle(UP, so.yaw).multiply(Q2.setFromAxisAngle(X.set(1, 0, 0), kt * .72 - .10)); b[s9 + 1].position.set(0, 0, -.50).applyQuaternion(b[s9 + 1].quaternion).add(c); }
    U.uHi.value = (.05 + .95 * so.hi ** 1.5) * (.82 + .18 * S(ctx.T * 1.7)) * (1 + 2.6 * so.tm) * so.me; };
  // 倒れる：糸が切れたように、部品が別々に落ちる
  function ochiru(dt) { if (!so.ot) { so.ot = bs.map((b, i) => ({ v: v(b.position.x * .5 + rnd(-.6, .6), i === SHIN ? 1.5 : rnd(-.5, .6), b.position.z * .4 + rnd(-.6, .6)), w: v(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(i === WA ? .8 : 2), d: o.tobu ? random() * .3 : i === SHIN ? 1.1 : i === WA ? .35 : random() * .5, r: { sora_wa: .30, sora_shin: .45, sora_koshi: .30, sora_te: .10, sora_tes: .10, sora_ashi: .06 }[L9[i]] ?? .14, n: 0 })); so.t9 = 0; } so.t9 += dt; U.uHi.value *= exp(-dt * (so.t9 < 1.2 ? .8 : 4)); U.uKi.value = cl((so.t9 - 4.6) / 1.6, 0, 1) * .95; bs.forEach((b, i) => { const o = so.ot[i]; if (so.t9 < o.d) return; o.v.y -= 11 * dt; b.position.addScaledVector(o.v, dt); const y = b.position.y - o.r; if (y < 0) { b.position.y = o.r; if (o.v.y < -2.5 && o.n++ < 2) { ctx.dust?.(b.getWorldPosition(v()), i < 3 ? 14 : 5, 1); i === WA && (ctx.A.slam?.(.7), ctx.shake(.3)); o.v.y *= -.22; o.v.x *= .5; o.v.z *= .5; } else { o.v.set(0, 0, 0); o.w.multiplyScalar(exp(-dt * 9)); if (i !== SHIN) { q1.set(0, 1, 0).applyQuaternion(b.quaternion); const t = i === WA ? q2.set(0, 0, 1).applyQuaternion(b.quaternion) : q1; if (i === WA || i > 2 && !/te|ashi/.test(L9[i])) { if (i !== WA) { const y1 = abs(t.y); if (y1 > .05) { Q2.setFromUnitVectors(t, q3.set(t.x, 0, t.z).normalize()); Q1.identity().slerp(Q2, min(1, dt * 4)); b.quaternion.premultiply(Q1); } } else { Q2.setFromUnitVectors(t, q3.set(0, t.y < 0 ? -1 : 1, 0)); Q1.identity().slerp(Q2, min(1, dt * 3)); b.quaternion.premultiply(Q1); } } } } } const l = o.w.length(); if (l > .01) b.quaternion.premultiply(Q1.setFromAxisAngle(q1.copy(o.w).divideScalar(l), l * dt)); }); }
  so.tm = 0; return so;
}
// ================= 日 =================
const sd = v(), pa = v(), pb = v();
/** 日が当たっているか（0 か 1）。日の向きへ、当たりの形と地形を探る */
export function hinata(ctx, x, y, z, h = 3) { const s = ctx.R.sun; sd.copy(s.position).sub(s.target.position).normalize(); if (sd.y < .02) return 0; pa.set(x, y + h, z); pb.copy(pa).addScaledVector(sd, 60); if (ctx.W.ray && ctx.W.ray(pa, pb, .12) < .985) return 0; for (let i = 1; i < 9; i++) { const d = i * i * 1.6, g = ctx.W.raw?.(x + sd.x * d, z + sd.z * d); if (g !== undefined && g > y + h + sd.y * d) return 0; } return 1; }
// ================= 構えと技 =================
const P = o => pose(ZERO, o), ST = { tk_soramori: P({ yaw: 0, tw: 0, ln: 0, hy: 0, R: [-.44, -.34, .16], B: [-.10, -.92, .30], L: [.48, -.36, .10], fL: [.17, 0, .06, 0], fR: [-.17, 0, -.06, 0] }) };
const M = {}, z = (n, ks, o) => { M[n] = clip(ST.tk_soramori, [...ks, rest(ST.tk_soramori, o.len)], o); };
M.so_hurt = hurt(ST.tk_soramori, .5, -.2); M.so_stag = stag(ST.tk_soramori, 4.0); M.so_die = die(ST.tk_soramori);
// 薙ぎ：長く止まり、一息に払う
z('so_nagi', [{ t: .50, yaw: -.22, tw: -.16, R: [-.68, .12, .02], B: [-.98, .16, -.06], L: [.56, -.30, .0], e: 'out' }, { t: 1.12, yaw: -.26, tw: -.2, e: 'lin' }, { t: 1.24, yaw: 0, tw: 0, hy: -.08, R: [-.10, -.22, .56], B: [-.10, -.42, .90], e: 'q' }, { t: 1.36, yaw: .72, tw: .6, R: [.40, -.20, .32], B: [.88, -.38, .26], e: 'lin' }, { t: 2.0 }], { len: 2.8, hit: [1.14, 1.38, 34, 64], rad: .34, track: .98 });
z('so_kaesu', [{ t: .30, yaw: .74, tw: .62, R: [.44, -.10, .20], B: [.92, -.10, -.1], e: 'out' }, { t: .72, e: 'lin' }, { t: .84, yaw: 0, tw: 0, R: [-.10, -.16, .56], B: [.10, -.30, .95], e: 'q' }, { t: .96, yaw: -.7, tw: -.55, R: [-.58, -.10, .10], B: [-.90, -.24, .3], e: 'lin' }, { t: 1.5 }], { len: 2.3, hit: [.74, .98, 30, 58], rad: .34, track: .62, follow: 1 });
// 掌：盤を真上に掲げ、落とす
z('so_tataku', [{ t: .55, ln: -.06, R: [-.18, .56, .16], B: [-.05, .98, .12], e: 'out' }, { t: 1.18, R: [-.16, .60, .18], e: 'lin' }, { t: 1.32, ln: .16, hy: -.16, R: [-.08, -.18, .58], B: [0, -.86, .50], e: 'q' }, { t: 2.1 }], { len: 3.0, hit: [1.22, 1.36, 38, 66], boom: [1.33, 4.2, 2.7, 30, 64], track: 1.0, tate: 1 });
// 短い腕で突き放す
z('so_osu', [{ t: .40, yaw: -.3, L: [.46, -.06, -.06], e: 'out' }, { t: .84, e: 'lin' }, { t: .94, yaw: .2, L: [.10, -.24, .62], e: 'q' }, { t: 1.3 }], { len: 2.0, boom: [.93, 2.4, 1.9, 20, 70], track: .70, osu: 1 });
// 背に回っても、長い腕が輪の縁を回って来る。体は向きを変えない
z('so_ushiro', [{ t: 1.9 }], { len: 2.6, boom: [1.10, -3.4, 2.6, 28, 62], ushiro: [.15, .98, 1.10, 1.8], tate: 1 });
// 芯に光を溜め、光の幕を立てて横へ払う
z('so_hikari', [{ t: .50, R: [-.60, -.10, .02], B: [-.6, -.75, .1], L: [.58, -.10, .02], e: 'out' }, { t: 3.2 }], { len: 4.1, tame: [.2, 1.55], maku: [1.55, 2.75], track: 1.05, open: [2.9, 3.9], uke: 0 });
// ---- 這う者：低く構え、長い腕で払い、二本の腕で輪ごと跳ぶ
ST.tk_soramori_hau = P({ yaw: 0, tw: 0, ln: .30, hy: -.42, R: [-.42, -.34, .40], B: [-.1, -.40, .9], L: [.40, -.40, .34], fL: [.2, 0, .1, 0], fR: [-.2, 0, -.2, .4] });
const zh = (n, ks, o) => { M[n] = clip(ST.tk_soramori_hau, [...ks, rest(ST.tk_soramori_hau, o.len)], o); }; M.sr_hurt = hurt(ST.tk_soramori_hau, .5, -.2); M.sr_stag = stag(ST.tk_soramori_hau, 3.6); M.sr_die = die(ST.tk_soramori_hau);
zh('sr_nagi', [{ t: .45, yaw: -.7, tw: -.5, R: [-.60, -.16, -.10], B: [-.92, -.1, -.3], e: 'out' }, { t: 1.00, e: 'lin' }, { t: 1.12, yaw: 0, tw: 0, R: [-.10, -.30, .56], B: [-.1, -.12, .98], e: 'q' }, { t: 1.24, yaw: .7, tw: .5, R: [.40, -.28, .30], B: [.94, -.12, .2], e: 'lin' }, { t: 1.8 }], { len: 2.5, hit: [1.02, 1.26, 27, 54], rad: .40, track: .86 });
zh('sr_tataku', [{ t: .50, ln: .05, R: [-.16, .56, .20], B: [0, .95, .3], e: 'out' }, { t: 1.02, e: 'lin' }, { t: 1.16, ln: .5, R: [-.08, -.30, .58], B: [0, -.5, .86], e: 'q' }, { t: 1.8 }], { len: 2.6, hit: [1.06, 1.20, 30, 56], boom: [1.17, 3.6, 2.1, 24, 56], track: .90, tate: 1 });
zh('sr_tobi', [{ t: .60, ln: .5, hy: -.50, e: 'out' }, { t: 1.10, hy: -.52, e: 'lin' }, { t: 1.30, ln: .1, hy: .1, e: 'q' }, { t: 1.62, ln: .6, hy: -.5, e: 'in' }, { t: 3.0 }], { len: 3.7, mv: [1.12, 1.62, 6.2], hane: [.35, 1.10, 1.62], boom: [1.62, .4, 2.5, 34, 66], track: 1.0, open: [1.75, 3.3], uke: 0 });
// ---- 滞空する者：盤を頭の上へ送り、落とす。輪ごと低く滑って薙ぐ
ST.tk_soramori_tobu = P({}); const zt = (n, o) => { M[n] = clip(ST.tk_soramori_tobu, [{ t: o.len * .5 }, rest(ST.tk_soramori_tobu, o.len)], o); }; M.st_hurt = hurt(ST.tk_soramori_tobu, .4, -.1); M.st_stag = stag(ST.tk_soramori_tobu, 3.2); M.st_die = die(ST.tk_soramori_tobu);
zt('st_otosu', { len: 3.0, ban: [.20, .62, 1.04], track: 2 }); zt('st_suberu', { len: 3.4, sube: [1.05, 1.75], track: 1.0, open: [1.95, 3.1], uke: 0 });
const KUMI = { tk_soramori_hau: [{ w: 3, near: 0, far: 4.4, c: ['sr_nagi'] }, { w: 2.6, near: .8, far: 4.8, c: ['sr_tataku'] }, { w: 2.4, near: 4, far: 9, c: ['sr_tobi'] }], tk_soramori_tobu: [{ w: 3, near: 0, far: 20, c: ['st_otosu'], ok: f => f.so.nk >= 3 }, { w: 2.2, near: 2, far: 13, c: ['st_suberu'] }], tk_soramori: [{ w: 3, near: 0, far: 6.2, c: ['so_nagi'] }, { w: 2, near: 0, far: 6.2, c: ['so_nagi', 'so_kaesu'] }, { w: 2.6, near: 1.2, far: 6.4, c: ['so_tataku'] }, { w: 2.2, near: 0, far: 2.6, c: ['so_osu'] }, { w: 2.6, near: 4, far: 24, c: ['so_hikari'], ok: f => f.so?.hi > .6 && f.T9 > (f.mkT ?? 0) }] };
const ireru = ctx => { Object.assign(MF, M); Object.assign(STF, ST); Object.assign(COMBOS, KUMI); mark({ so_nagi: 'h', so_kaesu: 'h', so_tataku: 'v', sr_nagi: 'h', sr_tataku: 'v' }); if (ctx) { Object.assign(ctx.M, M); Object.assign(ctx.ST, STF); } };
const MAKU = 'void main(){ float n=fb(vec2(u.x*14.-t*3.,u.y*3.)), r=smoothstep(0.,.04,u.x), e=pow(1.-u.y,1.6)*.8+smoothstep(.07,.0,u.y)*1.6, s=smoothstep(.45,.75,n); float al=clamp(r*(e*.8+.18*s)+.05,0.,1.)*a*smoothstep(1.,.82,u.x); gl_FragColor=vec4(c*al,al); }', SEN = 'void main(){ float e=smoothstep(1.,.2,abs(u.y*2.-1.)); gl_FragColor=vec4(c*e,e*a*smoothstep(1.,.7,u.x)); }';
let made = 0;
export function install3(E, ctx0) {
  ireru(ctx0); if (made) return; made = 1; const { FOES, spawn, rig, brain } = E, R9 = 17, once = (f, k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1); let ok = 0;
  const fxm = (frag, add) => { const m = E.fx('disc', frag, { c: { value: new THREE.Color(1.5, 2.0, 2.3) }, a: { value: 0 }, k: { value: 0 } }, add); m.geometry = new THREE.PlaneGeometry(1, 1, 24, 1).translate(.5, .5, 0); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; E.ctx.R.scene.add(m); return m; };
  /** 日と陰：so.hi を動かし、遅くなった時の刻みを返す */
  const hi9 = (f, dt, c) => { const so = f.so; f.T9 = c.T; if ((so.hiT -= dt) <= 0) { so.hiT = .22; so.hg = hinata(c, f.pos.x, f.pos.y, f.pos.z); if (so.hg !== so.h0) { if (so.h0 !== undefined && f.aggro && !f.dead) c.A.bell?.(so.hg ? .25 : .12); so.h0 = so.hg; } } so.hi += ((so.hg ?? 1) - so.hi) * min(1, dt * 2.4); f.hdt = dt; return dt * (f.dead ? 1 : .5 + .5 * so.hi); };
  const load9 = L => Promise.all([(E.load9 ?? EK.load9)('player'), ...[...new Set(L)].map(kata)]);
  const kiso = (f, c, o) => { f.kami = 1; f.body.arm(E.G.none, E.MT.string, 1, o.len ?? .58); rig(f, c); f.body.mesh.visible = false; const so = karada(f, c, o); so.hi = so.hg = hinata(c, f.pos.x, f.pos.y, f.pos.z); f.trail = new c.Trail(c.R.scene, [.5, .62, .68]); f.after = () => { f.body.mesh.visible = false; so.ugoku(min(.05, f.hdt ?? .016)); }; const ds = f.dispose; f.dispose = () => { ds?.(); f.trail?.dispose?.(); so.m.material.dispose(); for (const m of so.mk ?? []) { m.removeFromParent(); m.material.dispose(); } }; return so; };
  FOES.tk_soramori = { ready: () => ok, load: () => load9(BU).then(() => { ok = 1; }), state: 'candidate',
    make(c, d) {
      const f = spawn(c, d, { kind: 'tk_soramori', mesh: 'player', sc: SC, r: .30, h: 1.9, hp: 980, pz: 230, echo: 1400, tough: 1, metal: 1, br: 0, step: 1.7, quake: .10, view: 30, clips: { hurt: 'so_hurt', stag: 'so_stag', die: 'so_die' } });
      f.tr = 2.2; const so = kiso(f, c, {}); f.shizuka = d.role === 'shizuka' ? 1 : 0;
      f.onHit = h => { if (f.dead) return h; f.shizuka = 0; f.aggro = 1; const hi = so.hi; if (hi > .5 && !f.open) { c.A.clang?.(.7); c.spark(h.at ?? f.pos, 9); return { ...h, dm: h.dm * (1 - .62 * hi), ps: h.ps * (1 - .5 * hi) }; } return { ...h, dm: h.dm * (f.open ? 1.2 : 1.25) }; }; return f; },
    ai(f, dt, c) {
      const so = f.so, PP = c.P, q = f.c; dt = hi9(f, dt, c);
      so.tm += ((q?.tame && f.t > q.tame[0] && f.t < (q.maku?.[1] ?? 9) ? 1 : 0) - so.tm) * min(1, dt * 3);
      if (q?.ushiro && !f.dead) { const [a, b, h, e] = q.ushiro, t = f.t, u = cl((t - a) / (b - a), 0, 1), th = PI + 2.2 * (1 - u) ** 2, y = t < b ? 1.2 + 4.6 * S(u * PI * .5) : t < h ? 5.8 * (1 - (t - b) / (h - b)) + .2 : .2; so.te = t > a && t < e ? (so.te ?? v()).set(S(-th) * 3.1, y, C(th) * 3.4) : null; } else so.te = null;
      if (q === M.so_hikari && !f.dead) maku(f, dt, c); else if (so.mk) for (const m of so.mk) m.visible = false;
      if (f.shizuka && !f.dead) { if (!E.gate(f, c)) return; f.aggro = 0; sd.copy(c.R.sun.position).sub(c.R.sun.target.position); f.turn(atan2(sd.x, sd.z), .5, dt); E.finish(f, dt, c, 0, 0); return; }
      if (!f.c && f.aggro && !f.dead && f.cd < .4 && !PP.dead) { const d = c.near(f, PP); if (d < 6.4 && abs(c.wrap(c.angTo(f, PP) - f.face)) > 2.0 && c.T > (f.usT ?? 0)) { f.usT = c.T + 5; f.comb = []; f.play('so_ushiro'); f.cd = rnd(1.2, 2.2); } }
      brain(f, dt, c, { lo: 1.6, hi: 4.6, walk: 1.7, run: 4.4, dash: 4, side: .12, bk: .3, face: .5, cd: [1.1, 2.3] }); } };
  // ---------- 這う者 ----------
  //  下半身を失い、苔むして残骸に紛れる。日の下で近づくと灯が入る。陰へ引き込んで 5秒で、また眠る
  let ok2 = 0; FOES.tk_soramori_hau = { ready: () => ok2, load: () => load9(BU).then(() => { ok2 = 1; }), state: 'candidate',
    make(c, d) { const f = spawn(c, d, { kind: 'tk_soramori_hau', mesh: 'player', sc: 2.0, r: .62, h: 1.2, hp: 420, pz: 120, echo: 620, tough: 1, metal: 1, br: 0, step: 9, view: 9, clips: { hurt: 'sr_hurt', stag: 'sr_stag', die: 'sr_die' } }); f.tr = 1.9; f.onStep = () => { }; const so = kiso(f, c, { hau: 1, fu: 2, len: .95 }); so.me = so.me0 = 0; f.nemu = 1; so.x9 = f.pos.x; so.z9 = f.pos.z;
      f.onHit = h => { if (f.dead) return h; if (f.nemu) { okiru(f, c); f.kage9 = -3; return { ...h, dm: h.dm * 1.5, ps: h.ps * .5 }; } const hi = so.hi; if (hi > .5 && !f.open) { c.A.clang?.(.6); c.spark(h.at ?? f.pos, 7); return { ...h, dm: h.dm * (1 - .5 * hi) }; } return { ...h, dm: h.dm * 1.25 }; }; return f; },
    ai(f, dt, c) { const so = f.so, q = f.c; dt = hi9(f, dt, c); so.me += ((f.nemu ? 0 : 1) - so.me) * min(1, dt * (f.nemu ? 1.4 : 2.2));
      if (f.nemu && !f.dead) { if (!E.gate(f, c)) return; f.aggro = 0; if (so.hg && !c.P.dead && c.near(f, c.P) < 7.5 && abs(c.P.pos.y - f.pos.y) < 4) okiru(f, c); ayumu(f, 0, 1); E.finish(f, dt, c, 0, 0); return; }
      f.kage9 = so.hg ? min(0, f.kage9 ?? 0) : (f.kage9 ?? 0) + f.hdt; if (f.kage9 > 5 && !f.c && !f.dead) { f.nemu = 1; f.kage9 = 0; f.comb = []; c.A.bell?.(.10); return; }
      const x = f.pos.x, zz = f.pos.z; brain(f, dt, c, { lo: 1.2, hi: 3.6, walk: 1.5, run: 3.3, dash: 3, side: .3, bk: .4, face: .5, cd: [.9, 1.9] }); ayumu(f, H(f.pos.x - x, f.pos.z - zz), 0);
      if (q?.hane && !f.dead) { const [a, b, e] = q.hane, t = f.t; so.te = (so.te ?? v()).set(-1.3, .1, t < b ? 1.6 - 1.0 * cl((t - a) / (b - a), 0, 1) : t < e ? .2 : 2.4); so.tl = (so.tl ?? v()).set(1.3, .1, t < b ? 1.4 - .8 * cl((t - a) / (b - a), 0, 1) : t < e ? .1 : 1.5); so.c.y += t > b && t < e ? S((t - b) / (e - b) * PI) * 6 * f.hdt : 0; } } };
  const okiru = (f, c) => { f.nemu = 0; f.aggro = 1; f.cd = 1.3; f.kage9 = 0; c.A.bell?.(.4); c.dust(f.pos, 22, 1.6); for (let i = 0; i < 14; i++) c.FX.add({ x: f.pos.x + rnd(-1.4, 1.4), y: f.pos.y + rnd(.3, 1.6), z: f.pos.z + rnd(-1.4, 1.4) }, { x: rnd(-.6, .6), y: rnd(0, 1.4), z: rnd(-.6, .6) }, [.07, .08, .03, .9], .06, 1.4, 1.2); };
  // 這う足取り：盤を前に据え、そこへ体を引き寄せる。二本は半分ずれる
  function ayumu(f, d, nemu) { const so = f.so, a = f.c; if (a && (a.hit || a.boom || a.open) || f.open) { so.te = so.tl = null; return; } so.ph += d / 2.2; const g = (ph, x, z0, z1, t) => { const u = ((ph % 1) + 1) % 1, s = u < .72 ? u / .72 : 1 - (u - .72) / .28; return t.set(x, .06 + (u > .72 ? .7 * S((u - .72) / .28 * PI) : 0), z0 + (z1 - z0) * s); }; so.te = g(so.ph, -1.35, nemu ? 2.9 : 3.1, nemu ? 2.9 : 1.0, so.te ?? v()); so.tl = g(so.ph + .5, 1.45, nemu ? 1.0 : 1.7, nemu ? 1.0 : .3, so.tl ?? v()); }
  // ---------- 滞空する者 ----------
  //  輪が寝て浮き、六枚の盤が周りを回る。日の下では刃の届かない高さ。陰に入ると、腰の高さまで沈む
  let ok3 = 0; const TK = 3.3, MARU = 'void main(){ vec2 q=u*2.-1.; float r=length(q); if(r>1.) discard; float e=smoothstep(.06,.0,abs(r-.95))+smoothstep(.05,.0,abs(r-k*.95))*.8+.16*step(r,k*.95); gl_FragColor=vec4(c*e,clamp(e,0.,1.)*a); }';
  FOES.tk_soramori_tobu = { ready: () => ok3, load: () => load9(TB).then(() => { ok3 = 1; }), state: 'candidate',
    make(c, d) { const f = spawn(c, d, { kind: 'tk_soramori_tobu', mesh: 'player', sc: 1.0, r: 1.05, h: 1.3, hp: 260, pz: 70, echo: 520, metal: 1, br: 0, step: 9, view: 32, clips: { hurt: 'st_hurt', stag: 'st_stag', die: 'st_die' } }); f.tr = 3; f.air = 1; f.alt = TK; f.pos.y += TK; f.home.y = f.pos.y; f.onStep = () => { };
      const bn = [...Array(6)].map((_, i) => ({ i, m: 0, t: 0, p: v(), q: v(), mk: null })), q1 = v(), lc = (p, t) => { const x = p.x - f.pos.x, z = p.z - f.pos.z, s = S(f.face), k = C(f.face); return t.set(x * k - z * s, p.y - f.pos.y, x * s + z * k); };
      const so = kiso(f, c, { tobu(dt, so) { const b = so.bs, q = f.c, su = q?.sube ? cl(f.t / q.sube[0], 0, 1) : 0, sk = f.open ? .15 : 1; so.spin += ((.5 + su * 12) * (.25 + .75 * so.hi) * sk - so.spin) * min(1, dt * 3); so.roll += so.spin * dt; so.kt = (so.kt ?? 0) + ((f.open ? .55 : 0) - (so.kt ?? 0)) * min(1, dt * 4); const vf = cl((f.vz ?? 0) * .04, -.2, .2); b[0].position.set(0, .55, 0); b[0].quaternion.setFromAxisAngle(X.set(1, 0, .4).normalize(), so.kt + vf).multiply(Q1.setFromAxisAngle(X.set(1, 0, 0), -PI / 2)).multiply(Q2.setFromAxisAngle(Z.set(0, 0, 1), so.roll)); b[1].position.set(0, .50 - (1 - so.hi) * .15 + .06 * S(c.T * .9), 0); so.miru(b[1], b[1].position, r => 1 - exp(-r * dt), dt); b[1].scale.setScalar(1.05);
        for (const o of bn) { const B = b[2 + o.i], a = so.roll * .7 + o.i * PI / 3, R = 2.12 + .16 * (o.i % 2) - su * .10; if (o.m === 0) { q1.set(S(a) * R, .62 + .34 * (o.i % 2) * (1 - su) + .14 * S(c.T * .8 + o.i * 2), C(a) * R); B.position.lerp(q1, min(1, dt * 9)); Y.set(S(a) * (1.25 - su * 1.0), -1, C(a) * (1.25 - su * 1.0)); muke(B.quaternion, Y, Z.set(0, 0, 1)); } else { lc(o.p, q1); B.position.copy(q1); muke(B.quaternion, Y.set(0, -1, 0), Z.set(0, 0, 1)); } } so.U.uHi.value = (.05 + .95 * so.hi) * (1 + 1.6 * su); } }); so.bn = bn; so.nk = 6; for (const o of bn) o.fx = () => o.mk ??= (() => { const m = E.fx('disc', MARU, { c: { value: new THREE.Color(1.2, 1.7, 2.0) }, a: { value: 0 }, k: { value: 0 } }, 1); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; c.R.scene.add(m); (so.mk ??= []).push(m); return m; })();
      f.onHit = h => { if (f.dead) return h; const hi = so.hi; if (f.air && c.near(f, c.P) > 4 && !f.open) { f.ochi = (f.ochi ?? 0) + 1; if (h.hv || f.ochi >= 3) { f.ochi = 0; f.comb = []; f.open = 1; f.play('st_stag'); c.A.bell?.(.3); return { ...h, dm: h.dm * 1.25, ps: 0 }; } } if (hi > .5 && !f.open) return { ...h, dm: h.dm * (1 - .35 * hi) }; return { ...h, dm: h.dm * 1.25 }; }; return f; },
    ai(f, dt, c) { const so = f.so, q = f.c, PP = c.P; dt = hi9(f, dt, c); if (f.dead) { f.air = 0; return; } const g0 = E.gy(f.pos.x, f.pos.z, PP.pos.y + 1.5), g = isFinite(g0) ? g0 : f.pos.y - f.alt, su = q?.sube && f.t > q.sube[0] - .45 && f.t < q.sube[1] + .1;
      const w = f.open ? .15 : su ? .45 : so.hi < .5 ? .55 : TK + .15 * S(c.T * .9 + f.ph0); f.alt += (w - f.alt) * min(1, dt * (f.open || su ? 5 : 2)); f.pos.y += (g + f.alt - f.pos.y) * min(1, dt * 8);
      if (q?.ban) q.ban.forEach((t, i) => { if (f.t >= t && !f.fl['b' + i]) { f.fl['b' + i] = 1; const o = so.bn.find(o => o.m === 0); if (o) { o.m = 1; o.t = 0; f.so.bs[2 + o.i].getWorldPosition(o.p); o.q.copy(PP.pos); const k = i * .32; o.q.x += (PP.vx ?? 0) * k + rnd(-.4, .4); o.q.z += (PP.vz ?? 0) * k + rnd(-.4, .4); const y = E.gy(o.q.x, o.q.z, PP.pos.y + 1.5); o.q.y = isFinite(y) ? y : PP.pos.y; o.s = o.p.clone(); c.A.swing?.(1.3, .6); } } });
      so.nk = 0; for (const o of so.bn) { if (o.m === 0) { so.nk++; continue; } o.t += f.hdt; const m = o.fx(), U9 = m.material.uniforms; if (o.m === 1) { const u = cl(o.t / .5, 0, 1), e = u * u * (3 - 2 * u); o.p.set(o.s.x + (o.q.x - o.s.x) * e, o.s.y + (o.q.y + 4.4 - o.s.y) * e, o.s.z + (o.q.z - o.s.z) * e); m.visible = true; m.position.set(o.q.x, o.q.y + .10, o.q.z); m.scale.set(1.5, 1, 1.5); U9.a.value = min(1, o.t * 4); U9.k.value = cl(o.t / 1.05, 0, 1); if (o.t > 1.05) { o.m = 2; o.t = 0; } } else if (o.m === 2) { o.p.y = o.q.y + 4.4 - 4.3 * cl(o.t / .11, 0, 1) ** 2; if (o.t > .11) { o.m = 3; o.t = 0; m.visible = false; c.A.slam?.(.5); c.dust(o.q, 14, 1.4); const l = H(PP.pos.x - o.q.x, PP.pos.z - o.q.z); c.shake(.2 * max(0, 1 - l / 12)); if (l < 1.5 && abs(PP.pos.y - o.q.y) < 1.8) c.hurtMe(24 * f.dmg, 46, o.q, 0); } } else if (o.m === 3) { if (o.t > 3) { o.m = 4; o.t = 0; o.s = o.p.clone(); } } else { const u = cl(o.t / .9, 0, 1), e = u * u * (3 - 2 * u); o.p.set(o.s.x + (f.pos.x - o.s.x) * e, o.s.y + (f.pos.y + .5 - o.s.y) * e, o.s.z + (f.pos.z - o.s.z) * e); if (u >= 1) o.m = 0; } }
      if (q?.sube) { const [a, b] = q.sube; if (f.t > a && !f.fl.sk) { f.fl.sk = 1; f.sa = f.face; c.A.swing?.(1.8, 1); } if (f.t > a && f.t < b) { c.W.move(f.pos, S(f.sa) * 15 * dt, C(f.sa) * 15 * dt, .6); if (!f.fl.sh && c.near(f, PP) < 1.75 && abs(PP.pos.y - f.pos.y) < 1.5) { f.fl.sh = 1; c.hurtMe(28 * f.dmg, 56, f.pos, 0); } } }
      brain(f, dt, c, { lo: 4, hi: 7.5, bk: .8, walk: 2.0, run: 4.6, dash: 5, side: 1.0, face: .9, cd: [1.0, 1.9] }); } };
  // 光の幕：芯から地面まで落ちる一枚の光が、灯台のように横へ回る。柱と壁は越えない。床の線が先に回る道を見せる
  function maku(f, dt, c) { const so = f.so, q = f.c, [t0, t1] = q.maku, [mk, sen, sen2] = so.mk ??= [fxm(MAKU, 1), fxm(SEN, 1), fxm(SEN, 1)], U9 = m => m.material.uniforms; if (!f.fl.mu) { f.fl.mu = 1; so.sg = random() < .5 ? 1 : -1; f.mkT = c.T + 9; c.A.bell?.(.35); } const w = 1.05, a0 = f.face - so.sg * w, a1 = f.face + so.sg * w, u = cl((f.t - t0) / (t1 - t0), 0, 1), a = a0 + (a1 - a0) * u, x = f.pos.x, z = f.pos.z, y = f.pos.y, len = (a, m) => { pa.set(x, y + 1.3, z); pb.set(x + S(a) * R9, y + 1.3, z + C(a) * R9); const k = c.W.ray ? c.W.ray(pa, pb, .08) : 1; return max(1.5, R9 * k); };
    const pre = cl((f.t - .35) / 1.0, 0, 1), g = E.gy(x, z, y + 1.5) + .12; [sen, sen2].forEach((m, i) => { m.visible = f.t < t1; const b = i ? a1 : a0; m.position.set(x, g, z); m.rotation.set(-PI / 2, 0, b - PI / 2, 'XYZ'); m.scale.set(len(b), .30, 1); U9(m).a.value = pre * (i ? .35 : .9) * (f.t < t0 ? 1 : 1 - u); });
    mk.visible = f.t > t0 && f.t < t1 + .25; if (!mk.visible) return; const L = len(a); mk.position.set(x, g, z); mk.rotation.set(0, a - PI / 2, 0); mk.scale.set(L, 4.6, 1); U9(mk).a.value = min(1, (f.t - t0) * 8) * cl((t1 + .25 - f.t) * 5, 0, 1); if (!f.fl.mo) { f.fl.mo = 1; c.A.slam?.(.5); c.shake(.25); }
    if (random() < .8) { const r = rnd(1, L); c.FX.add({ x: x + S(a) * r, y: g, z: z + C(a) * r }, { x: rnd(-1, 1), y: rnd(1, 4), z: rnd(-1, 1) }, [2.4, 3.2, 3.6, 1], rnd(.02, .05), rnd(.2, .5), 1.5); }
    if (!f.fl.mh && f.t < t1) { const d = c.near(f, c.P), aa = c.wrap(c.angTo(f, c.P) - a); if (d < L && d > .8 && abs(aa) * d < .55 && c.P.pos.y < y + 3) { if (c.hurtMe(36, 60, f.pos, 1) !== 0) f.fl.mh = 1; } } }
}
globalThis.ZAN9 = { ZAN, zangai, zangaiN }; // 撮影の道具（katachi/kami/zan.cjs）から呼ぶ口
