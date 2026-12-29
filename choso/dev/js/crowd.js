// 描く回数を減らす、裏方のまとめ役。物を作る側は何も変えなくてよい
//  1. 同じ形・同じ材の動く小物（釘、同じ武器、道具）が3つ以上あれば、1回で描く
//  2. 人の体は、遠いほど粗い形へ替える（頂点は同じ。索引だけ）。大きな体は、大きいぶん遠くまで細かいまま（誤差は体の寸法に掛かるので、距離を体の倍率で割る）。影は粗い形で落とし、影の届かない人は落とさない
//  3. 拾い物の光は、全部を1回で描く
import * as THREE from 'three';
import { geoJob, dropFree } from './engine.js';
const M4 = THREE.Matrix4, V3 = THREE.Vector3, SH = 25, EVERY = 14;   // SH：影の地図の届く距離、EVERY：何コマごとに顔ぶれを見直すか
const FAR = [9, 21, 44], ERR = [.012, .030, .065];                       // 体の形を替える距離（m）と、その形の誤差（m）
const lods = new WeakMap(), cuts = new Map(), CUTS = 48, out = o => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q.isScene) return true; } return false; };
const ix16 = (a, n) => { const q = new THREE.BufferAttribute(n < 65536 && a instanceof Uint32Array ? Uint16Array.from(a) : a, 1); q.onUpload(dropFree); return q; }; // 番号は 16bit に収め、GPU へ送ったら手元の写しを手放す（描く時しか使わない。前は 32bit のまま二重に持ち、三周で 40MB 余りあった）
const mkLod = (g, I, L) => { const P = g.attributes.position?.array, n = g.attributes.normal; if (!P?.length || !n || n.itemSize !== 4 || !I || I.length < 9000 || g.groups.length || P.length / 3 > 65535) return L;
  const u = g.attributes.uv?.array, U = !u ? undefined : u instanceof Uint16Array ? u.slice() : Uint16Array.from(u, x => Math.min(65535, Math.max(0, Math.round(x * 65535)))); // 絵の座標も渡す。渡さないと、絵の縫い目を跨いで点がつながり、9mより遠い体の鎧や顔に、別の所の絵が三角に貼り付く
  geoJob({ P: P.slice(), N: n.array.slice(), U, body: 1, I: Uint32Array.from(I), err: ERR }).then(d => { if (d.err || !d.out || L.dead) return; for (const ix of d.out) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(ix16(ix, P.length / 3)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; L.push(q); }
    for (let k = 1; d.kata && k < L.length; k++) { const q = L[k], { pu, nn, ix } = d.kata[k - 1], n = pu.length / 2; for (const m in g.attributes) { const a = g.attributes[m], s = a.itemSize, t = a.array, o = new t.constructor(n * s), h = m === 'uv' ? 1 : 0; for (let i = 0; i < n; i++) { const j = pu[i * 2 + h] * s; for (let c = 0; c < s; c++) o[i * s + c] = t[j + c]; if (m === 'normal') { o[i * s] = nn[i * 3]; o[i * s + 1] = nn[i * 3 + 1]; o[i * s + 2] = nn[i * 3 + 2]; } } { const A = new a.constructor(o, s, a.normalized); A.onUpload(dropFree); q.setAttribute(m, A); } } q.kage = q.index; q.setIndex(ix16(ix, n)); } /* 粗い形は、自分の点（場所・絵の座標・向き）を持つ。元の形の影だけは、点を分け合う索引 kage で落とす */ }); return L; };
/** 形 g を手放す前に、その粗い形も捨てる。g と分け合っている点は残す（g の側で捨てる） */
export function wasureru(g) { const L = lods.get(g); if (!L) return; L.dead = 1; lods.delete(g); const M = new Set(Object.values(g.attributes)); for (const e of L) if (e !== g) { for (const k of Object.keys(e.attributes)) if (M.has(e.attributes[k])) e.deleteAttribute(k); e.dispose(); } }
const KATA9 = new Set(); let tabi9 = 0; /* 粗い形を作った体（弱い参照） */
/** 鐘を渡る時に呼ぶ：二つ前の旅から場面に居ない体の、粗い形と GPU の写しを手放す。体の形は手元に残るので、次に出た時に送り直し、粗い形は裏で作り直す。S は場面に在る点の集まり */
export function kataSeiri(S, ma = 2) { tabi9++; let n = 0; for (const w of KATA9) { const g = w.deref(), L = g && lods.get(g); if (!L) { KATA9.delete(w); continue; } if (S.has(g.attributes.position)) { L.tabi = tabi9; continue; } if (tabi9 - (L.tabi ?? tabi9) < ma) { L.tabi ??= tabi9; continue; } wasureru(g); KATA9.delete(w); if (g.index?.array?.length && Object.values(g.attributes).every(a => (a.array ?? a.data?.array)?.length)) g.dispose(); n++; } return n; }
function bodyLod(g) { let L = lods.get(g); if (L) L.tabi = tabi9; if (!L) { KATA9.add(new WeakRef(g)); lods.set(g, L = [g]); L.tabi = tabi9; mkLod(g, g.index?.array, L); } return L; }
// 殻や釘を外した体：索引が一体ずつ違うので、残っている部品の組み合わせごとに粗い形を作り、同じ組み合わせの体で分け合う。使っていない物から捨てる
function cutLod(g, o, now) {
  const x = g.index, c = g.drawRange.count, u = o.userData; if (u.cutV !== x.version || u.cutG !== g) { u.cutV = x.version; u.cutG = g; const a = x.array; let h = c; for (let i = 0; i < c; i += 61) h = (h * 31 + a[i]) % 4294967291; const p = g.attributes.position; u.cutK = (p.uuid ??= THREE.MathUtils.generateUUID()) + ':' + c + ':' + h; }
  let L = cuts.get(u.cutK); if (!L) { cuts.set(u.cutK, L = [null]); mkLod(g, x.array.slice(0, c), L); for (const [k, q] of cuts) if (cuts.size > CUTS && now - (q.t ?? now) > 5000) { q.dead = 1; for (const e of q) if (e) { for (const a in e.attributes) e.deleteAttribute(a); e.dispose(); } cuts.delete(k); } } L.t = now; return L;
}
// 体の入る球（画面の外の体を描かないため）。骨の位置から毎コマ作る。肉や角のはみ出しは、骨の広がりの 0.35 倍＋0.4m
const wv = new V3(), box = new THREE.Box3(), im = new M4();
function bodySphere(o, n) { const K = o.skeleton; if (K.cn !== n) { K.cn = n; box.makeEmpty(); for (const b of K.bones) { const e = b.matrixWorld.elements; box.expandByPoint(wv.set(e[12], e[13], e[14])); } const s = K.cs ??= new THREE.Sphere(); box.getCenter(s.center); s.radius = box.getSize(wv).length() * .85 + .4; } const s = o.boundingSphere ??= new THREE.Sphere(); s.copy(K.cs).applyMatrix4(im.copy(o.matrixWorld).invert()); o.frustumCulled = s.radius > 0 && s.radius < 1e4; }
// 影だけ軽い形で落とす（輪の中で閉包を作ると、人の数だけ毎コマごみが出るので、別の関数にする）
function kagemi(o) { let keep; o.onBeforeShadow = () => { const g = o.geometry, L = o.userData.lods, l = L?.length > 1 && !(o.userData.lv > 0) ? L[Math.min(L.length - 1, 2)] : null; /* 元の形の体は、軽い形で影を落とす。粗い形の体は、自分の形で落とす */ if (l && l !== g) { keep = g.index; g.index = l.kage ?? l.index; } }; o.onAfterShadow = () => { if (keep) { o.geometry.index = keep; keep = null; } }; }
export class Crowd {
  constructor(R) { this.R = R; this.n = 0; this.G = new Map(); this.P = new Set(); this.fr = new THREE.Frustum(); this.m = new M4(); this.sp = new THREE.Sphere(); this.v = new V3(); this.f = R.sun.target.position; this.sw = []; }
  scan() {
    const S = this.R.scene, K = new Map(), P = new Set(), glow = []; for (const c of S.children) { if (c.isInstancedMesh || !c.matrixAutoUpdate || c.userData.crowd || c.isLight) continue; c.traverse(o => {
      if (o.isSkinnedMesh) { P.add(o); return; } if (!o.isMesh || o.isInstancedMesh) return; const m = o.material; if (Array.isArray(m)) return; if (o.layers.mask === 0 && !o.userData.held) return;
      if (m.isShaderMaterial) { if (m.uniforms.c?.value?.isColor && /r\*2\.1/.test(m.fragmentShader) && o.renderOrder === 9) glow.push(o); return; }
      if (!m.isMeshStandardMaterial || m.transparent || o.customDepthMaterial || Object.hasOwn(o, 'onBeforeRender') || o.geometry.attributes.aDet) return; if (m.U && m.depth) return; // 弦や鞭のように、形が動く武器はまとめない
      const k = o.geometry.uuid + m.uuid; let L = K.get(k); if (!L) K.set(k, L = []); L.push(o); }); }
    for (const [k, g] of this.G) { const L = K.get(k); if (L && L.length > 2) continue; for (const o of g.L) this.free(o); g.I.removeFromParent(); g.I.dispose(); this.G.delete(k); }
    for (const [k, L] of K) { if (L.length < 3) continue; let g = this.G.get(k); if (!g) this.G.set(k, g = { L: [], I: null, machi: 1 }); const now = new Set(L); for (const o of g.L) if (!now.has(o)) this.free(o); g.L = L; if (!g.machi) this.kakusu(L);
      if (!g.I || g.I.instanceMatrix.count < L.length) { g.I?.removeFromParent(); g.I?.dispose(); const I = g.I = new THREE.InstancedMesh(L[0].geometry, L[0].material, Math.ceil(L.length * 1.5)); I.frustumCulled = false; I.matrixAutoUpdate = false; I.receiveShadow = true; I.userData.crowd = 1; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (g.machi) I.userData.machi = 1, I.onAfterRender = r => { /* まとめ描きの式が組み上がるまでは、一つずつの方を描き続ける。先に隠すと、三人目が並んだ途端に、皆の武器や飛んでいる矢が 0.4 秒ほど消える */ if (r.matazu === true && r.properties.get(I.material).currentProgram?.sunda9() !== true) return; g.machi = I.userData.machi = 0; I.onAfterRender = () => { }; if (this.G.get(k) === g) this.kakusu(g.L); }; S.add(I); } }
    this.S = [...K.values()].filter(L => L.length < 3).flat(); this.P = P; this.glows(glow);
  }
  // 描き終えたら、体の形を元へ戻す（ほかの処理が形を書き換えるため）
  done() { const w = this.sw; for (let i = 0; i < w.length; i += 2) w[i].geometry = w[i + 1]; w.length = 0; }
  kakusu(L) { for (const o of L) if (!o.userData.held) { o.userData.held = o.layers.mask || 1; o.layers.mask = 0; } }
  free(o) { if (o.userData.held) { o.layers.mask = o.userData.held; delete o.userData.held; } }
  // 光：形は1枚の板、色と場所だけが違う
  glows(L) {
    const now = new Set(L); for (const o of this.gl ?? []) if (!now.has(o)) this.free(o); this.gl = L; for (const o of L) if (!o.userData.held) { o.userData.held = o.layers.mask || 1; o.layers.mask = 0; } if (!L.length) { if (this.gm) this.gm.visible = false; return; }
    if (!this.gm || this.gc < L.length) { this.gm?.removeFromParent(); const m0 = L[0].material, cap = this.gc = Math.ceil(L.length * 1.5) + 8, g = new THREE.InstancedBufferGeometry(), b = L[0].geometry; g.setIndex(b.index); g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); for (const n of ['gp', 'gc']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: m0.blending, blendSrc: m0.blendSrc, blendDst: m0.blendDst, blendSrcAlpha: m0.blendSrcAlpha, blendDstAlpha: m0.blendDstAlpha, uniforms: { t: m0.uniforms.t }, vertexShader: 'attribute vec3 gp,gc; varying vec2 v; varying vec3 c; varying float k; void main(){ v=uv*2.-1.; c=gc; vec4 m=viewMatrix*vec4(gp,1.); k=smoothstep(1.2,3.,length(m.xyz)); /* 近い時に薄くするのは game.js の glow と同じ */ m.xy+=position.xy; gl_Position=projectionMatrix*m; }', fragmentShader: m0.fragmentShader.replace('uniform vec3 c;', 'varying vec3 c;') }); const o = this.gm = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 9; o.userData.crowd = 1; o.matrixAutoUpdate = false; this.R.scene.add(o); }
  }
  // 描く直前に呼ぶ。場面の行列はここで一度だけ更新する
  tick(cam) {
    const S = this.R.scene, c = cam.position, f = this.f; if (this.n++ % EVERY === 0) this.scan(); S.updateMatrix(); S.matrixWorld.copy(S.matrix); for (const c of S.children) if (c.visible) c.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const v = this.v, sp = this.sp;
    for (const g of this.G.values()) { const I = g.I, a = I.instanceMatrix.array, r = (g.r ??= (I.geometry.boundingSphere ?? (I.geometry.computeBoundingSphere(), I.geometry.boundingSphere)).radius + I.geometry.boundingSphere.center.length()); let n = 0, cast = false; for (const o of g.L) { if (!out(o)) continue; const e = o.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]); sp.center.set(e[12], e[13], e[14]); sp.radius = r * s; const d = v.copy(sp.center).distanceTo(c); if (r * s < d * .0011) continue; const near = o.castShadow && Math.hypot(e[12] - f.x, e[14] - f.z) < SH - 6 && r * s > d * .006; if (!near && !this.fr.intersectsSphere(sp)) continue; cast ||= near; a.set(e, n++ * 16); } I.count = n; I.visible = n > 0; I.castShadow = cast; if (n) { I.instanceMatrix.clearUpdateRanges(); I.instanceMatrix.addUpdateRange(0, n * 16); I.instanceMatrix.needsUpdate = true; } }
    // まとまらない小物（一つずつ違う武器など）の影は、影が見分けられる大きさの間だけ
    for (const o of this.S ?? []) { const e = o.matrixWorld.elements, b = o.geometry.boundingSphere; if (!b) { o.geometry.computeBoundingSphere(); continue; } const far = (b.radius * Math.hypot(e[0], e[1], e[2])) / Math.max(.5, Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z)) < .045 || Math.hypot(e[12] - f.x, e[14] - f.z) > SH + 4; if (far) { if (o.castShadow) { o.castShadow = false; o.userData.noSh = 1; } } else if (o.userData.noSh) { o.castShadow = true; delete o.userData.noSh; } }
    if (this.gl?.length && this.gm) { const g = this.gm.geometry, p = g.attributes.gp.array, q = g.attributes.gc.array; let n = 0; for (const o of this.gl) { if (!out(o)) continue; const e = o.matrixWorld.elements; if (Math.hypot(e[12] - c.x, e[14] - c.z) > 150) continue; const i = n++ * 3, k = o.material.uniforms.c.value; p[i] = e[12]; p[i + 1] = e[13]; p[i + 2] = e[14]; q[i] = k.r; q[i + 1] = k.g; q[i + 2] = k.b; } g.instanceCount = n; this.gm.visible = n > 0; for (let j = 0; j < 2; j++) { const at = j ? g.attributes.gc : g.attributes.gp; at.clearUpdateRanges(); at.addUpdateRange(0, n * 3); at.needsUpdate = true; } }
    const now = performance.now(); for (const o of this.P) { const e = o.matrixWorld.elements, sc = Math.max(1, Math.hypot(e[0], e[1], e[2])), d = Math.hypot(e[12] - c.x, e[13] + sc - c.y, e[14] - c.z) / sc, df = Math.hypot(e[12] - f.x, e[14] - f.z), g0 = o.geometry; if (!out(o)) continue; const cut = g0.drawRange.count !== Infinity, L = cut ? cutLod(g0, o, now) : bodyLod(g0),
        h = o.userData.lv ?? 0; o.userData.lods = L; bodySphere(o, this.n); let k = d < FAR[0] ? 0 : d < FAR[1] ? 1 : d < FAR[2] ? 2 : 3; if (k < h && d > FAR[k] * .92) k = h; o.userData.lv = k; if (L.length > 1 && k) { o.geometry = L[Math.min(k, L.length - 1)]; this.sw.push(o, g0); }
      if (!Object.hasOwn(o, 'onBeforeShadow')) kagemi(o);
      if (df > SH + 2) { if (o.castShadow) { o.castShadow = false; o.userData.noSh = 1; } } else if (o.userData.noSh) { o.castShadow = true; delete o.userData.noSh; } }
  }
}
