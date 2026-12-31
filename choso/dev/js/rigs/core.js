// 獣の体の土台：骨は全部「体の座標」に直に置く（親子の掛け算をしない）。解き方だけを共有し、形と動きは獣ごと
import { THREE, loadTex, ban16 } from '../engine.js';
import { hitSkin } from '../kizu.js';
import { Kura } from '../tebanashi.js';
import { ueru } from './ueru.js';
export const V3 = THREE.Vector3, Q = THREE.Quaternion, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), PI = Math.PI, TAU = PI * 2;
export const cl = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, dmp = (k, dt) => 1 - Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), fr = x => x - Math.floor(x);
export const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1);
const m4 = new THREE.Matrix4(), t1 = v(), t2 = v(), t3 = v();
/** 向き d と、蝶番の軸 h から姿勢を作る */
export const basis = (d, h, o = new Q()) => { t1.copy(d).normalize(); t3.copy(h).addScaledVector(t1, -h.dot(t1)); if (t3.lengthSq() < 1e-7) t3.set(.013, .021, 1).addScaledVector(t1, -t1.z); t3.normalize(); t2.crossVectors(t3, t1); return o.setFromRotationMatrix(m4.makeBasis(t1, t2, t3)); };
const E = new THREE.Euler(); export const eul = (x, y, z, o = new Q()) => o.setFromEuler(E.set(x, y, z, 'YXZ')); export const axa = (a, r, o = new Q()) => o.setFromAxisAngle(a, r);

// ---------- 姿勢の言葉（獣ごとに欄が違う） ----------
const EASE = { io: t => t * t * (3 - 2 * t), in: t => t * t * t, out: t => 1 - (1 - t) ** 3, lin: t => t, q: t => t * t, back: t => { const c = 1.4; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; } };
export class Lang {
  constructor(K, G = {}) { this.K = K; this.I = Object.fromEntries(K.map((k, i) => [k, i])); this.G = G; this.zero = new Float32Array(K.length); }
  pose(base, o) { const a = Float32Array.from(base ?? this.zero); for (const k in o) { const g = this.G[k]; if (g) o[k].forEach((x, i) => a[this.I[g[i]]] = x); else if (k in this.I) a[this.I[k]] = o[k]; else if (k !== 't' && k !== 'e' && k !== 'st') throw Error('姿勢の欄が無い ' + k); } return a; }
  /** keys の中の {t, st:1} は「構えに戻る」 */
  clip(base, keys, o = {}) { let p = base; const ks = keys.map(k => { p = this.pose(k.st ? base : p, k); return { t: k.t, e: EASE[k.e ?? 'io'], p }; }); return { ks, len: o.len ?? ks[ks.length - 1].t, ...o }; }
}
export function evalClip(c, t, from, out) { const k = c.ks; let i = 0; while (i < k.length && k[i].t < t) i++; if (i >= k.length) { out.set(k[k.length - 1].p); return; } const a = i ? k[i - 1].p : from, t0 = i ? k[i - 1].t : 0, f = k[i].e(Math.min(1, (t - t0) / Math.max(1e-4, k[i].t - t0))), b = k[i].p; for (let j = 0; j < out.length; j++) out[j] = a[j] + (b[j] - a[j]) * f; }

// ---------- 素材 ----------
const assets = {}, wait = {}; let grain = null;
/** 獣の肌の粒。どの獣も同じ一枚。空へ渡る幕の裏で先に送っておける（初めの獣が見えた一コマで 4MB を送らないように） */
export const arabi = () => grain ??= loadTex('assets/tex/rock_c.webp', 'l', { keep: 1 }).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; /* 中身は送り直さない */ return t; }); // 肌の細かい目。圧縮して持つ（5.3 → 1.3MB）
const kura = new Kura(n => assets[n] && { ...assets[n], T: [assets[n].c, assets[n].r, assets[n].nn] }, n => { delete assets[n]; delete wait[n]; });
/** 尋ねられた種は、いま使う物とみなす */
export const hasRig = n => !!assets[n] && (kura.tsukau(n), true);
export function loadRig(n) {
  kura.tsukau(n); return wait[n] ??= (async () => {
    const at = (typeof document !== 'undefined' && window.CHOSO_BEASTS) || 'assets/chars/', [j, b] = await Promise.all([fetch(`${at}${n}.json`).then(r => { if (!r.ok) throw Error(n + ' の素材が無い'); return r.json(); }), fetch(`${at}${n}.bin`).then(r => r.arrayBuffer())]), N = j.verts, g = new THREE.BufferGeometry(); let o = 0; const A = (T, k, s, nm) => { g.setAttribute(k, new THREE.BufferAttribute(new T(b, o, N * s), s, nm)); o += N * s * T.BYTES_PER_ELEMENT; };
    A(Float32Array, 'position', 3); A(Float32Array, 'uv', 2); A(Int8Array, 'normal', 4, true); A(Uint8Array, 'skinIndex', 4); A(Uint8Array, 'skinWeight', 4, true); g.setIndex(new THREE.BufferAttribute(ban16(b, o, j.index, g.attributes.position.count), 1)); g.computeBoundingSphere();
    arabi();
    const [c, r, nn, gr] = await Promise.all([loadTex(`${at}${n}_color.webp`, 'c'), loadTex(`${at}${n}_orm.webp`, 'l'), loadTex(`${at}${n}_normal.webp`, 'n'), grain]); const A9 = { j, g, c, r, nn, gr }; try { await ueru(n, A9, at); } catch (e) { console.warn('植え足し', n, e.message); } assets[n] = A9;
  })();
}
/** 焼いた絵の上に、0.6m まで寄っても溶けない細かなざらつき（体に貼りつく写真の凹凸）を足す。濡れ・閃き・消え際もここ */
function skinMat(A, B, o) {
  const m = new THREE.MeshStandardMaterial({ map: A.c, roughnessMap: A.r, metalnessMap: A.r, aoMap: A.r, normalMap: A.nn, roughness: 1, metalness: 1, color: new THREE.Color(o.tint ?? 1, o.tint ?? 1, o.tint ?? 1), side: o.two ? THREE.DoubleSide : THREE.FrontSide }); const gs = o.grain ?? 5, ga = o.gamt ?? .0016, sss = o.sss ?? 0;
  m.onBeforeCompile = s => {
    s.uniforms.uFlash = B.uf; s.uniforms.uDis = B.dis; s.uniforms.uGrain = { value: A.gr }; s.uniforms.uGlow = B.glow; s.uniforms.uGa = { value: new THREE.Vector3(gs / B.scale0, ga, sss) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP, vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP=position; vRN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uFlash,uDis; uniform sampler2D uGrain; uniform vec3 uGlow,uGa; varying vec3 vRP, vRN; float gH;
float grn(vec3 p){ vec3 w=pow(abs(normalize(vRN)),vec3(5.)); w/=w.x+w.y+w.z; vec3 k=vec3(.35,.45,.2); return dot(texture2D(uGrain,p.zy).rgb,k)*w.x+dot(texture2D(uGrain,p.xz).rgb,k)*w.y+dot(texture2D(uGrain,p.xy).rgb,k)*w.z; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n float dz=0.; if(uDis>1.5){ /* 倒れた体：灰に変わり、細かく崩れる。裏の面は先に消す（穴から暗い内側を見せない） */ float D9=uDis-2., n=vn(vRP.xy*17.+vRP.z*11.)*.42+vn(vRP.zy*47.+vRP.x*29.)*.34+vn(vRP.xy*113.+vRP.z*71.)*.24, q9=D9*1.12-.06; if(n<(gl_FrontFacing?q9:D9*4.5-.02)) discard; float h9=max(smoothstep(.30,0.,n-q9),smoothstep(0.,.55,D9)*.75); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.112,.104)*(.65+.7*n),h9*.92); } else if(uDis>0.){ float n=vn(vRP.xy*13.+vRP.z*7.)*.6+vn(vRP.zy*31.)*.4; if(n<uDis*1.15-.08) discard; dz=smoothstep(.10,0.,n-uDis*1.15+.08); }\n gH=grn(vRP*uGa.x); float gB=grn(vRP*uGa.x*4.3+.31); diffuseColor.rgb*=(.66+.95*gH)*(.78+.6*gB);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(gH-.35)*.28,.05,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float dt=dot(sx,R1); float gf=gH+.5*grn(vRP*uGa.x*3.7); vec2 dh=vec2(dFdx(gf),dFdy(gf))*uGa.y*smoothstep(6.,1.5,length(vViewPosition)); vec3 gg=sign(dt)*(dh.x*R1+dh.y*R2); normal=normalize(abs(dt)*normal-clamp(gg,-abs(dt)*.9,abs(dt)*.9)); }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n vec3 vd=normalize(vViewPosition); float nv=dot(normal,vd); float fr=pow(1.-clamp(nv,0.,1.),3.5)*smoothstep(.0,.16,nv); vec3 sv=normalize((viewMatrix*vec4(SUN,0.)).xyz); reflectedLight.directSpecular+=vec3(1.,.66,.4)*fr*max(0.,-dot(sv,vd)*.5+.5)*.5*step(.05,1.-uDis); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.42,.28)*uGa.z*(pow(max(0.,dot(-sv,vd)),2.)*.8+.25)*fr;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.7,.85,.9)*dz*1.3+uGlow*smoothstep(.55,1.,dc0.r-dc0.b*.6);'); hitSkin(s, B); };
  if (o.bug) { const f = m.onBeforeCompile, t = m.userData.t = { value: 0 }; m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uT = t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('vRP=position;', 'vRP=position; { float lx=abs(position.x)-.20; float ph=dot(instanceMatrix[3].xyz,vec3(7.,0.,5.)); if(lx>0.&&position.z<.5){ float w=sin(uT*38.+position.z*22.+sign(position.x)*1.57+ph*3.); transformed.y+=max(0.,w)*lx*.32; transformed.z+=cos(uT*38.+position.z*22.+sign(position.x)*1.57+ph*3.)*lx*.28; } if(position.z>.6) transformed.x+=sin(uT*9.+ph)*.10*(position.z-.6); }'); }; }
  if (A.ke) { m.side = THREE.DoubleSide; const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uKe = { value: A.ke }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKe; attribute vec2 aKu; varying vec4 vKe; varying vec2 vKu;').replace('vRP=position;', 'vRP=position; vKe=aKe; vKu=aKu;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uKe; varying vec4 vKe; varying vec2 vKu;')
    .replace('#include <map_fragment>', '#include <map_fragment>\n vec4 k9=texture2D(uKe,vKu); if(vKu.x>0.){ if(k9.a<.42) discard; diffuseColor.rgb=diffuse*textureLod(map,vMapUv,4.).rgb; k9.rgb*=2.; } else k9.rgb=vec3(1.); if(vKe.a>.75) diffuseColor.rgb=diffuse*vKe.rgb*vKe.rgb*k9.rgb; else if(vKe.a>.1) diffuseColor.rgb*=vKe.rgb*vKe.rgb*2.*k9.rgb;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(vKu.x>0.||vKe.a>.75) normal=normalize(vNormal);').replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('float ambientOcclusion =', 'float ambientOcclusion = vKe.a>.75 ? .9 :')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if(vKu.x>0.){ metalnessFactor=0.; roughnessFactor=max(roughnessFactor,.55); }'); }; } /* 植え足した羽と毛の札（ueru.js）。裏からも見える */
  m.customProgramCacheKey = () => 'beast' + (o.bug ? 'bug' : '') + (A.ke ? 'ke' : ''); return m;
}
/** 体。Body（char.js）と同じ口を持つ：b root mesh uf dis grip tip mid wp apply dispose */
export class Rig {
  constructor(name, scene, scale = 1, o = {}) {
    const A = assets[name]; if (!A) throw Error(name + ' を先に loadRig する'); this.name = name; this.A = A; this.info = A.j.info ?? {}; this.scale = this.scale0 = scale; this.scene = scene; const vec = a => new V3(...a); this.J = {}; this.T = {}; for (const k of A.j.bones) { this.J[k] = vec(A.j.joints[k]); this.T[k] = vec(A.j.tails[k]); }
    this.par = A.j.par; this.al = A.j.alias ?? {}; this.b = {}; this.root = new THREE.Group(); const list = A.j.bones.map(n => { const b = new THREE.Bone(); b.name = n; b.position.copy(this.J[n]); this.b[n] = b; this.root.add(b); return b; });
    this.uf = { value: 0 }; this.dis = { value: 0 }; this.glow = { value: new V3() }; this.mat = skinMat(A, this, o); this.mesh = new THREE.SkinnedMesh(A.g, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; if (A.near) { const n9 = A.near, S9 = this; this.mesh.onBeforeRender = (r, sc, cam, g) => { const e = cam.matrixWorld.elements, p = S9.root.position; g.setDrawRange(0, (e[12] - p.x) ** 2 + (e[13] - p.y) ** 2 + (e[14] - p.z) ** 2 > 484 ? n9 : Infinity); }; this.mesh.onBeforeShadow = (r, o, c, sc, g) => g.setDrawRange(0, n9); } /* 房と藤壺は 22m まで。影には描かない */ this.root.add(this.mesh); this.root.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(list), this.root.matrixWorld); this.root.scale.setScalar(scale); scene.add(this.root);
    this.w = {}; for (const n of A.j.bones) this.w[n] = { p: this.J[n].clone(), q: new Q() }; for (const k in this.al) if (!this.b[k]) Object.defineProperty(this.b, k, { get: () => this.b[this.al[k]], enumerable: false });
    this.grip = v(); this.tip = v(); this.mid = v(); this.pos = v(); this.face = 0; this.dt = 1 / 60; this.first = true; this.T0 = Math.random() * 50;
  }
  /** 部位を消す・戻す（割れた壺、投げた網、外れた荷）。子の骨も一緒に渡す */
  hide(ns, on = true) { this.off ??= {}; for (const n of [].concat(ns)) this.off[n] = on; }
  set(n, p, q) { const w = this.w[n]; w.p.copy(p); w.q.copy(q); }
  /** 親についた骨：姿勢 q（体の座標）だけを与える */
  fk(n, q, off) { const w = this.w[n], p = this.par[n], P = this.w[p]; w.q.copy(q); w.p.copy(this.J[n]).sub(this.J[p]).applyQuaternion(P.q).add(P.p); if (off) w.p.add(off); return w; }
  /** 親に固定（親の姿勢に回転 r を足す） */
  rel(n, r) { const P = this.w[this.par[n]]; return this.fk(n, tq.copy(P.q).multiply(r ?? I0)); }
  at(n, l, o = v()) { const w = this.w[n]; return o.copy(l).sub(this.J[n]).applyQuaternion(w.q).add(w.p); }
  toWorld(l, o = v()) { const c = Math.cos(this.face), s = Math.sin(this.face), S = this.scale; return o.set(this.pos.x + (l.x * c + l.z * s) * S, this.pos.y + l.y * S, this.pos.z + (-l.x * s + l.z * c) * S); }
  toLocal(w, o = v()) { const c = Math.cos(this.face), s = Math.sin(this.face), S = this.scale, x = (w.x - this.pos.x) / S, z = (w.z - this.pos.z) / S; return o.set(x * c - z * s, (w.y - this.pos.y) / S, x * s + z * c); }
  begin(pos, face, dt) { this.dt = cl(dt || 1 / 60, 1e-4, .06); const f = this.first || this.pos.distanceTo(pos) > 6; if (f) { this.pp = pos.clone(); this.pf = face; this.vel = v(); this.av = 0; } const k = dmp(16, this.dt); this.vel.x += ((pos.x - this.pp.x) / this.dt - this.vel.x) * k; this.vel.z += ((pos.z - this.pp.z) / this.dt - this.vel.z) * k; this.av += (wrap(face - this.pf) / this.dt - this.av) * dmp(9, this.dt); this.pp.copy(pos); this.pf = face; this.pos.copy(pos); this.face = face; this.first = false; return f; }
  /** 骨へ書き込み、打つ部位を世界の座標に直す。seg は [骨, 先の骨か点] */
  end(seg) { for (const n in this.w) { const w = this.w[n], b = this.b[n]; b.position.copy(w.p); b.quaternion.copy(w.q); if (this.off) { const k = this.off[n]; if (k !== undefined) { b.scale.setScalar(k ? .0001 : 1); if (k) { let q = n; while (this.off[this.par[q]]) q = this.par[q]; b.position.copy(this.w[q].p); } } /* 隠した節は一点に集める（節の間に糸が残らないように） */ } } this.root.position.copy(this.pos); this.root.rotation.set(0, this.face, 0); this.root.updateMatrixWorld(true); if (seg) { this.toWorld(seg[0], this.grip); this.toWorld(seg[1], this.tip); this.mid.lerpVectors(this.grip, this.tip, .5); } }
  wp(n, o = v()) { return o.setFromMatrixPosition((this.b[n] ?? this.b[this.al[n]] ?? this.root).matrixWorld); }
  dispose() { this.scene.remove(this.root); this.mat.dispose(); this.mesh.skeleton.dispose(); }
}
const tq = new Q(), I0 = new Q();
/** 獣の式を、始めの幕の裏で先に組むための見本（毛の無い体・有る体、骨の無い部品）。初めて湧いた獣が、式を組む間 0.5 秒ほど見えないのを防ぐ。絵は主人公の体の物を借りる（式は、絵の中身でなく形式で決まる）。B は主人公の体 */
let MI9 = 0; export function mihonKemono(B) { const t = B?.mat; if (MI9 || !t?.normalMap) return null; MI9 = 1; const G = new THREE.Group(), g = new THREE.BufferGeometry(), at = (n, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k)), P = { uf: { value: 0 }, dis: { value: 0 }, glow: { value: new V3() }, scale0: 1 }; at('position', 3); at('uv', 2); at('normal', 4); at('skinIndex', 4); at('skinWeight', 4); at('aKe', 4); for (const ke of [0, 1]) G.add(new THREE.SkinnedMesh(g, skinMat({ c: t.map, r: t.roughnessMap, nn: t.normalMap, gr: t.roughnessMap, ke }, P, {}))); G.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.roughnessMap, metalnessMap: t.metalnessMap, aoMap: t.aoMap, normalMap: t.normalMap, transparent: true }))); for (const m of G.children) m.castShadow = m.receiveShadow = true; return G; }
/** 二節の蝶番。根もと o、的 tg、曲がる向き pole。rest は restLimb の戻り値。肘の位置を返す */
export function restLimb(J, a, b, c, pole) { const d1 = J[b].clone().sub(J[a]), d2 = (c.isVector3 ? c : J[c]).clone().sub(J[b]), h = v().crossVectors(d1, d2); if (h.lengthSq() < 1e-6) h.crossVectors(d1, pole).negate(); const r = { A: d1.length(), B: d2.length(), h: h.normalize() }; const s = v().crossVectors(d1, pole).dot(h) > 0 ? -1 : 1; r.sg = s; r.qa = basis(d1, h).invert(); r.qb = basis(d2, h).invert(); return r; }
const s1 = v(), s2 = v(), s3 = v(), s4 = v(), s5 = v();
export function solve2(rig, a, b, r, o, tg, pole, st = .998) {
  const d = s1.subVectors(tg, o); let L = d.length(); const mx = (r.A + r.B) * st; L = cl(L, Math.abs(r.A - r.B) + .01, mx); d.normalize(); const c = cl((r.A * r.A + L * L - r.B * r.B) / (2 * r.A * L), -1, 1); s2.copy(pole).addScaledVector(d, -pole.dot(d)); if (s2.lengthSq() < 1e-8) s2.set(0, 1, .01); s2.normalize(); s3.copy(d).multiplyScalar(c).addScaledVector(s2, Math.sqrt(1 - c * c)); s4.copy(o).addScaledVector(s3, r.A); s5.copy(o).addScaledVector(d, L).sub(s4); const h = v().crossVectors(s3, s5); if (h.lengthSq() < 1e-9) h.crossVectors(s3, pole).negate(); h.normalize();
  const w = rig.w[a], e = rig.w[b]; w.p.copy(o); basis(s3, h, w.q).multiply(r.qa); e.p.copy(s4); basis(s5, h, e.q).multiply(r.qb); return s4;
}

// ---------- 足取り：足先は世界に留め、離れたら一歩出す ----------
/** 組 g ごとに交代で上げる。体の速さから歩幅と歩数が決まる（滑りは常に0） */
export class Steps {
  constructor(rig, feet, o = {}) { this.r = rig; this.o = { lift: .16, time: .22, reach: .20, lead: .55, groups: 2, ...o }; this.f = feet.map((l, i) => ({ l: l.home.clone(), g: l.g ?? i % 2, w: v(), n: v(), from: v(), on: true, t: 1, T: .2, y: 0, i, free: 0, p: v() })); this.turn = 0; this.on = null; }
  reset(ground) { for (const f of this.f) { this.r.toWorld(f.l, f.w); f.w.y = ground(f.w.x, f.w.z, this.r.pos.y + 1); f.on = true; f.t = 1; } }
  /** free(i) が点を返したら、その足は宙に浮いて技に使われる */
  step(ground, free) {
    const r = this.r, dt = r.dt, S = r.scale, o = this.o, sp = Math.hypot(r.vel.x, r.vel.z), eff = sp + Math.abs(r.av) * o.reach * S * 2.2, T = cl(o.time * Math.sqrt(S) / (1 + eff / (S * 1.4)), .085, .5); let air = 0; for (const f of this.f) if (!f.on) air |= 1 << f.g;
    const max = this.f.length, lim = Math.max(1, Math.floor(max / this.o.groups)); let need = null, worst = 0;
    for (const f of this.f) {
      const F = free?.(f.i); if (F) { r.toWorld(F, f.n); if (!f.free) { f.free = 1; f.p.copy(f.w); } f.p.lerp(f.n, dmp(26, dt)); f.w.copy(f.p); f.on = false; f.t = 0; f.T = T; f.from.copy(f.w); f.y = 0; f.usr = 1; continue; } if (f.usr) { f.usr = 0; f.free = 0; f.on = false; f.t = 0; f.T = T * 1.1; f.from.copy(f.w); }
      const lead = T * o.lead + (sp > .1 ? o.reach * S * .5 / Math.max(sp, .5) : 0), a = r.face + r.av * lead, c = Math.cos(a), s = Math.sin(a), x = f.l.x * S, z = f.l.z * S; f.n.set(r.pos.x + x * c + z * s + r.vel.x * lead, 0, r.pos.z - x * s + z * c + r.vel.z * lead); f.n.y = ground(f.n.x, f.n.z, r.pos.y + .9 * S); if (Math.abs(f.n.y - r.pos.y) > .8 * S) f.n.y = r.pos.y;
      if (f.on) { r.toWorld(f.l, s1); const e = Math.hypot(f.w.x - s1.x, f.w.z - s1.z) / S; let q = e / (o.reach * (sp + Math.abs(r.av) > .15 ? 1 : .35)); if (o.yaw) { f.fa ??= r.face; q = Math.max(q, Math.abs(wrap(r.face - f.fa)) / o.yaw); } /* その場で向きを変える時も、足を踏み替える */ f.e = q; if (q > worst) { worst = q; need = f; } }
      else { f.fa = null; f.t += dt / f.T; const u = Math.min(1, f.t), k = u * u * (3 - 2 * u); f.w.x = lerp(f.from.x, f.n.x, k); f.w.z = lerp(f.from.z, f.n.z, k); f.w.y = lerp(f.from.y, f.n.y, k) + Math.sin(u * PI) * o.lift * S * cl(.35 + Math.hypot(f.n.x - f.from.x, f.n.z - f.from.z) / (o.reach * S * 1.6), .3, 1); if (u >= 1) { f.on = true; f.w.copy(f.n); this.on?.(f); } }
    }
    if (need && worst > 1) { let ag = 0; for (const f of this.f) if (!f.on && !f.usr) ag = 1 + f.g; const g = ag ? ag - 1 : need.g; if (!ag || worst > 2.2) for (const f of this.f) if (f.on && f.g === (ag ? need.g : g) && f.e > .45) { f.on = false; f.t = 0; f.T = T; f.from.copy(f.w); } }
    return this.f;
  }
  /** 立っている足の平均の高さと傾き（体を地面に沿わせる） */
  plane() { let y = 0, n = 0, px = 0, pz = 0, k = 0; for (const f of this.f) if (!f.usr) { const h = (Math.min(f.w.y, f.on ? 9e9 : f.from.y) - this.r.pos.y) / this.r.scale; y += h; n++; px += h * f.l.z; pz += h * f.l.x; k += f.l.z * f.l.z + f.l.x * f.l.x; } return n ? { y: y / n, pit: -px / k * 2, rol: pz / k * 2 } : { y: 0, pit: 0, rol: 0 }; }
}
/** ばね：速さの角を丸め、重い物ほど遅れて付いて来る */
export class Spring { constructor(n, k = 90, d = .9) { this.x = new Float32Array(n); this.u = new Float32Array(n); this.k = k; this.d = 2 * Math.sqrt(k) * d; this.ok = false; } step(t, dt) { if (!this.ok) { this.x.set(t); this.ok = true; return this.x; } const N = Math.ceil(dt / .008), h = dt / N; for (let s = 0; s < N; s++) for (let i = 0; i < this.x.length; i++) { this.u[i] += ((t[i] - this.x[i]) * this.k - this.u[i] * this.d) * h; this.x[i] += this.u[i] * h; } return this.x; } }
/** 垂れる物：点の列。頭は体に留まり、残りは重さと遅れで揺れる */
export class Dangle { constructor(n, seg, o = {}) { this.p = [...Array(n)].map(() => v()); this.q = [...Array(n)].map(() => v()); this.s = seg; this.g = o.g ?? 7; this.d = o.d ?? .97; this.first = true; } step(head, dir, dt, ground, stiff = 0) { const P = this.p, Q_ = this.q; if (this.first || P[0].distanceTo(head) > 4) { P.forEach((p, i) => { p.copy(head).addScaledVector(dir, i * this.s); Q_[i].copy(p); }); this.first = false; } const h = Math.min(dt, .033); P[0].copy(head); for (let i = 1; i < P.length; i++) { const p = P[i], q = Q_[i]; s1.copy(p).sub(q).multiplyScalar(this.d); q.copy(p); p.add(s1); p.y -= this.g * h * h; if (stiff) { s2.copy(head).addScaledVector(dir, i * this.s); p.lerp(s2, stiff); } } for (let k = 0; k < 4; k++) for (let i = 1; i < P.length; i++) { s1.subVectors(P[i], P[i - 1]); const L = s1.length() || 1e-6, f = (L - this.s) / L; if (i === 1) P[i].addScaledVector(s1, -f); else { P[i].addScaledVector(s1, -f * .5); P[i - 1].addScaledVector(s1, f * .5); } P[0].copy(head); } if (ground) for (let i = 1; i < P.length; i++) { const y = ground(P[i].x, P[i].z, P[i].y + 1) + .02; if (P[i].y < y) { P[i].y = y; Q_[i].x = lerp(Q_[i].x, P[i].x, .5); Q_[i].z = lerp(Q_[i].z, P[i].z, .5); } } return P; } }
/** 垂れ物（info.soft の骨の列）と、手や頭に付いた固い物（info.held）。どの体からも使う */
const f1 = v(), f2 = v(), f3 = v(), f4 = v(), f5 = v(), f6 = v(), fq = new Q();
export function softInit(r, o) { r.soft = {}; const J = r.J, T = r.T; for (const b of r.info.soft ?? []) (r.soft[b.replace(/\d+$/, '')] ??= []).push(b); for (const k in r.soft) { const L = r.soft[k], end = T[L[L.length - 1]]; let len = 0; L.forEach((b, i) => len += J[b].distanceTo(i < L.length - 1 ? J[L[i + 1]] : end)); r.soft[k] = { L, d: new Dangle(L.length + 1, len / L.length * r.scale, o ?? { g: 9, d: .97 }), dir: L.map((b, i) => (i < L.length - 1 ? J[L[i + 1]] : end).clone().sub(J[b]).normalize()) }; } }
export function softStep(r, g, stiff = .03) { const W = r.w, J = r.J, c = Math.cos(r.face), s = Math.sin(r.face); for (const n of r.info.held ?? []) r.rel(n, r.hrot?.[n]); for (const k in r.soft) { const s0 = r.soft[k], L = s0.L, par = r.par[L[0]], hd = r.at(par, J[L[0]], f1); r.toWorld(hd, f2); f3.copy(s0.dir[0]).applyQuaternion(W[par].q); f3.set(f3.x * c + f3.z * s, f3.y, -f3.x * s + f3.z * c); const pts = s0.d.step(f2, f3, r.dt, g, stiff); let pv = W[par].q; L.forEach((b, i) => { r.toLocal(pts[i], f4); r.toLocal(pts[i + 1], f5); f5.sub(f4).normalize(); fq.setFromUnitVectors(f6.copy(s0.dir[i]).applyQuaternion(pv), f5).multiply(pv); W[b].p.copy(f4); W[b].q.copy(fq); pv = W[b].q; }); } }
/** 二点を結ぶ向きへ回した姿勢（元の向き d0 から d へ、最短で） */
export const aim = (d0, d, base, o = new Q()) => { s1.copy(d0); if (base) s1.applyQuaternion(base); s1.normalize(); s2.copy(d).normalize(); o.setFromUnitVectors(s1, s2); return base ? o.multiply(base) : o; };
