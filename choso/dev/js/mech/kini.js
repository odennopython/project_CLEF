// 気になる物（docs/39b）の共通の道具：形の読み込み・塩の付いた材・遠くの姿・起こす距離
//  形   katachi('ki') → { near, far, j }（tools/kini/ が焼いた assets/kini/<名>.bin と .json）
//  材   zai('bark', { scale, tint, bump, hone:数 }) … 頂点の kz（番号・塩・色）で塩を乗せる。hone を付けると、番号ごとに動く（uHo[番号] の行列）
//  遠く 拠点に kini:{ a:'ki', far:700, near:200, a_:向き } と書くと、近くの仕掛けが出来るまでと、離れた後は、粗い形を立てておく
import { THREE, C, W, X, rot } from './base.js';
import { triMat } from '../engine.js';
const B = 'assets/kini/', got = new Map();
const geo = (b, q) => { const n = q.v, U = q.u ?? 1500, P0 = new Int16Array(b, 0, n * 4), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = P0[i * 4] / U; P[i * 3 + 1] = P0[i * 4 + 1] / U; P[i * 3 + 2] = P0[i * 4 + 2] / U; } const g = new THREE.BufferGeometry(), N = new Int8Array(b, n * 8, n * 4), I = q.w === 4 ? new Uint32Array(b, n * 16, q.i) : new Uint16Array(b, n * 16, q.i); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('nao', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('kz', new THREE.BufferAttribute(new Uint8Array(b, n * 12, n * 4), 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; };
const js = n => got.get(n + '.json') ?? got.set(n + '.json', fetch(`${B}${n}.json`, { pri: 0 }).then(r => { if (!r.ok) throw Error(n); return r.json(); })).get(n + '.json'), bin = f => fetch(B + f, { pri: /_far/.test(f) ? 0 : .4 }) /* 遠い形（約10KB）は、渡る幕の間にも読む。遠くからの目印なので、景色の部品（1）と人の体（.5）より先に。付けないと、渡った直後は何百もの部品の後ろに並ぶ */.then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer(); });
const hodoku = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
/** 形を一つ読む。part は 'near' か 'far' か、json にある名 */
export const katachi = (n, part = 'near') => { const k = n + '/' + part; if (!got.has(k)) { const b = bin(part === 'near' ? n + '.bin' : `${n}_${part}.bin`); b.catch(() => { }); got.set(k, js(n).then(async j => ({ j, g: geo(await hodoku(await b), j[part]) }))); } return got.get(k); };
export const sura = (n, f) => { const k = n + '#' + f; if (!got.has(k)) got.set(k, Promise.all([js(n), bin(f)]).then(([j, b]) => ({ j, a: new Float32Array(b) }))); return got.get(k); };
/** 塩の付いた材。色（kz.z）は iro の表。hone は動く部分の数 */
export function zai(tex, o = {}) {
  const m = triMat(tex, o.scale ?? .5, { tint: o.tint ?? [1, 1, 1], bump: o.bump ?? 1 }), f0 = m.onBeforeCompile, n = o.hone ?? 0, u = m.kini = { uHo: { value: Array.from({ length: n || 1 }, () => new THREE.Matrix4()) }, uIro: { value: (o.iro ?? [[1, 1, 1]]).concat(Array(4).fill([1, 1, 1])).slice(0, 4).map(c => new THREE.Color(...c)) }, uSh: { value: new THREE.Color(...(o.shio ?? [.70, .685, .64])) }, uSuke: { value: new THREE.Color(...(o.suke ?? [0, 0, 0])) } };
  const sw = (s, a, b) => { if (!s.includes(a)) throw Error('材の式の形が変わった ' + a.slice(0, 40)); return s.replace(a, b); }, HV = n ? `uniform mat4 uHo[${n}];` : '';
  m.onBeforeCompile = (s, r) => { f0.call(m, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = sw(s.vertexShader, '#include <common>', `#include <common>\nattribute vec4 kz; varying vec2 vKz; ${HV}`); if (n) { s.vertexShader = sw(sw(s.vertexShader, 'vec3 objectNormal=normalize(nao.xyz);', 'mat4 hM=uHo[int(kz.x+.5)]; vec3 objectNormal=normalize(mat3(hM)*nao.xyz);'), '#include <begin_vertex>', 'vec3 transformed=(hM*vec4(position,1.)).xyz;'); s.vertexShader = sw(s.vertexShader, 'vNM=mat3(modelViewMatrix)*mat3(iM)/sc;', 'vNM=mat3(modelViewMatrix)*mat3(hM);'); }
    s.vertexShader = sw(s.vertexShader, '#include <fog_vertex>', '#include <fog_vertex>\n vKz=kz.yz;');
    s.fragmentShader = sw(sw(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec2 vKz; uniform vec3 uIro[4],uSh,uSuke;'), 'gSn=soil*', 'diffuseColor.rgb*=uIro[int(vKz.y+.5)]; { float sk=vKz.x/255.; float sn=vn(vOP.xz*5.+vOP.y*3.1)*.6+vn(vOP.zy*13.)*.4; diffuseColor.rgb=mix(diffuseColor.rgb,uSh*(.72+.5*sn),smoothstep(.30,.72,sk*.95+(sn-.5)*.55)*(1.-wt*.6)); } gSn=soil*'); if (o.suke) s.fragmentShader = sw(s.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=uSuke*(1.-smoothstep(.25,.75,vKz.x/255.))*step(.5,vKz.y)*step(vKz.y,1.5)*(.6+.8*vn(vOP.xy*2.)); /* 薄い塩を、日が透ける */'); };
  m.customProgramCacheKey = () => 'kini' + n + (o.suke ? 's' : ''); if (o.two) m.side = THREE.DoubleSide;
  if (n) { const d = m.depthM = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uHo = u.uHo; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 kz; ${HV}`).replace('#include <begin_vertex>', 'vec3 transformed=(uHo[int(kz.x+.5)]*vec4(position,1.)).xyz;'); }; d.customProgramCacheKey = () => 'kinid' + n; } return m;
}
export const utsuwa = (M, g, m, o = {}) => { const q = new THREE.Mesh(g, m); if (m.depthM) q.customDepthMaterial = m.depthM; q.castShadow = q.receiveShadow = true; q.frustumCulled = o.cull ?? true; (o.to ?? M.g).add(q); return q; };
// ---- 遠くの姿。仕掛けが眠っている間も立っている
const TOKU = new Map(), CHIKA = new Map(); /* 近い形が在るか。遠い形より先に報せが来ても、捨てない（粗い塔が、倒れた後も宙に残って見えた） */ let MT = null, ck = -9; export const FAR = { ki: { tex: 'bark', o: { scale: .5, tint: [1.5, 1.42, 1.3], two: 1, iro: [[1, 1, 1], [.72, .66, .6], [.075, .155, .042]] } } };
/** 起きていても、100mより遠く、まだ何も起きていない間は、粗い姿だけを描く。L は隠す物。仕掛けの update から毎コマ呼ぶ */
export const tooi = (M, L, ok) => { const D = Math.hypot(C.P.pos.x - M.x, C.P.pos.z - M.z), on = ok && !!TOKU.get(M.site.id)?.m && D > (M.tooi8 ? 96 : 104); if (on === !!M.tooi8) return; M.tooi8 = on; for (const o of L) if (o) o.visible = !on; chikaku(M.site, on ? 0 : 1); };
/** 検査：遠い形がいま見えているか */
export const tooku9 = id => !!TOKU.get(id)?.m?.visible;
/** 近くの形が出来た（1）／片づけた（0） */
export const chikaku = (s, on) => { CHIKA.set(s.id, on); const q = TOKU.get(s.id); if (q) { q.near = on; if (q.m) q.m.visible = !on; } };
// 一つを立てる（輪の中で閉包を作ると、拠点の数だけ毎回ごみが出るので、別の関数にする）
function tateru(s, k) { const e = { near: CHIKA.get(s.id) ?? 0 }; TOKU.set(s.id, e); if (FAR[k.a]?.make) { e.m = FAR[k.a].make(s); e.m.visible = !e.near; W.scene.add(e.m); } else katachi(k.a, 'far').then(({ g }) => { if (TOKU.get(s.id) !== e) return; const F = FAR[k.a] ?? { tex: 'rock', o: {} }, m = e.m = new THREE.Mesh(g, (MT ??= {})[k.a] ??= zai(F.tex, F.o)); m.position.set(s.x + (k.ox ?? 0), W.raw(s.x + (k.ox ?? 0), s.z + (k.oz ?? 0)) + (k.y ?? 0), s.z + (k.oz ?? 0)); m.rotation.y = k.r ?? 0; m.castShadow = false; m.receiveShadow = false; m.visible = !e.near; W.scene.add(m); }, () => { }); }
export function tick() {
  if (X.T - ck < .5 && X.T >= ck) return; ck = X.T; const p = C.P.pos, S = W.sites; for (let i = 0; i < S.length; i++) { const s = S[i], k = s.kini; if (!k) continue; const D = Math.hypot(p.x - s.x, p.z - s.z), q = TOKU.get(s.id); if (D < (k.far ?? 700) && !q) tateru(s, k); else if (D > (k.far ?? 700) + 80 && q) { q.m?.removeFromParent(); TOKU.delete(s.id); } }
}
/** 当たりを、静かな置き物と同じ升へ入れる（数が多い時。dyn に入れると、全員が毎コマ全部を見る）。返り値を呼ぶと外す。c 壁の箱、p 歩ける面 */
export const kabe = (M, L) => { const own = {}, keys = []; for (const q of L.c ?? []) W.grid.add('c', Object.assign(q, { own, off: false }), Math.hypot(q.w ?? q.r, q.l ?? q.r), keys); for (const q of L.p ?? []) W.grid.add('p', Object.assign(q, { own, off: false }), Math.hypot(q.w, q.l), keys); return () => W.grid.drop(keys, own); };
