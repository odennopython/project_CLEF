// 「姿だけ」の敵（docs/98）：35m より遠く、気づいていない者は、骨も頭も動かさず、前もって焼いた形と動きを、種ごとに一命令でまとめて描く
//  焼いた物：assets/sugata/（sugata.json と <種>.bin。dev/sugata/yaku.cjs が、本物を立たせて焼く）。形は 2200 三角、動きは骨の行列の絵（一コマが横一列）
//  三つの居方：'kara' 本物がまだ無い（48m より遠い。体も絵も読まない）／'neru' 本物は在るが隠れて止まっている（34〜48m）／'kawaru' 入れ替わりの途中（点で溶かす）
//  使い方（game.js）：SG = new Sugata({ scene, live, CR, W, get foes, get P, get lock, ok(s, d, i), unmake, teki(f) })、毎コマ SG.tick(dt)、敵を動かす前に if (SG.nemuru(f, dt)) continue;
//  敵の置き方の側（資料 d）で書ける事：path [[x, z]…]（拠点からの差。輪に歩く）、okure m（同じ path を行く先頭から遅れる道のり。隊列になる）、waza '名'（焼いた仕事の動きを、立っている間に時々する）、honmono 1（姿だけにしない）
import { THREE, G } from './engine.js';
import { BAYER } from './char.js'; import { shiraseru } from './katachi_mamori.js';
import { iro6 } from './yoroi.js';
import { ookisa } from './ookisa.js';
import { arakuSuru, arakuMachi } from './crowd.js';
const DIR = 'assets/sugata/', H = Math.hypot, cl = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const CHIKA = 34, NEMU = 38, TATE = 48, HANASU = 64, MIERU = 160, MOST = 64;   // 起きる・眠る・本物を作り始める・本物を手放す・見える限り（m）、一種の数
// 地上の者は、仕事を持つ（jobs.js が、書いてある仕事か役目の言葉から選ぶ）。眠る・座る・掘る者を姿にすると棒立ちに見えるので、立って見張る者と歩いて回る者だけを姿にする。資料に sugata: 1 と書けば、必ず姿にする
const SORA = /^t[kn]_/, SHIGOTO = /眠|寝|伏せ|うずくま|倒れ|座|しゃが|火|鍋|温|膝|酒|飯|掘|埋|耕|灰の中|割|切|彫|打|砕|削|叩|研|磨|斧を|石を|像を|大工|木工|鍛|探|拾|漁|集|数|剥|洗|拭|量|籠|荷|並べ|練|餌|名を|祈|繕|釣|引く|掲げ/;
const shigoto = d => d.job && d.job.k !== 'march' && d.job.k !== 'watch' || d.pose && d.pose !== 'idle' || d.perch || d.room || d.when || d.koto || d.under || SHIGOTO.test(d.role ?? '');
// 土地の染め（game.js の place と同じ色。斧・槍・大男だけ）
const SHIRO = [1, 1, 1], TOCHI = { shio: [1.10, 1.02, .90], ashi: [1.02, .92, .62], oto: [1.30, .98, .70], kuro: [.92, .70, .60], sake: [.80, .92, 1.02], shimo: [1.22, 1.18, 1.20] };
let J = null, jp = null; const K = new Map();
const mokuji = () => jp ??= fetch(DIR + 'sugata.json').then(r => r.ok ? r.json() : {}).then(j => J = j).catch(() => J = {});
async function yomu(k) { // 並びは dev/sugata/yaku.js と同じ
  const j = J[k], r = await fetch(DIR + k + '.bin'); if (!r.ok) throw Error('姿 ' + k); const b = await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), n = j.v; if (b.byteLength !== n * 28 + j.nb * 24 * j.nf + j.i * 2) { shiraseru('姿 ' + k, `長さ ${b.byteLength}（目録と違う）`); throw Error('姿 ' + k + ' の目録と素材が違う'); } /* 点の数がずれると、骨でない所を骨として読み、画を塞ぐ板になる（docs/88 §44）。姿は出さず、本物の体で出す */ let o = 0; const at = (T, c) => { const a = new T(b, o, c); o += a.byteLength; return a; };
  const g = new THREE.InstancedBufferGeometry(), put = (na, T, nm) => g.setAttribute(na, new THREE.BufferAttribute(at(T, n * 4), 4, nm)); put('position', Int16Array, true); put('normal', Int8Array, true); put('sC', Uint8Array, true); put('sM', Uint8Array, true); put('sB', Uint8Array, false); put('sW', Uint8Array, true);
  const t = new THREE.DataTexture(at(Uint16Array, j.nb * 3 * 4 * j.nf), j.nb * 3, j.nf, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; g.setIndex(new THREE.BufferAttribute(at(Uint16Array, j.i), 1)); g.instanceCount = 0;
  for (const na of ['iA', 'iB', 'iC', 'iD']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(na, a); }
  const m = shitsu({ kH: { value: t }, kX: { value: new THREE.Vector2(j.mx, j.em) } }), o9 = new THREE.Mesh(g, m); o9.name = 'sugata_' + k; o9.frustumCulled = false; o9.matrixAutoUpdate = false; o9.userData.crowd = 1; o9.visible = false; return { j, o: o9, g, m, L: [] };
}
/** 姿の材：全部の種で式は一つ。色・粗さ・鉄は点が持つ */
function shitsu(u) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, metalness: 1, envMapIntensity: .5 }); m.name = 'sugata'; m.customProgramCacheKey = () => 'sugata';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.uniforms.uTb = G.uTa;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 sC,sM,sB,sW,iA,iB,iC,iD; uniform highp sampler2D kH; uniform vec2 kX; varying vec4 vSC,vSM; varying vec2 vSF;
mat4x3 hone9(){ int f=int(iB.y), g=int(iB.z); vec4 a=vec4(0.),b=a,c=a; for(int i=0;i<4;i++){ float w=sW[i]; if(w<.002) continue; int x=int(sB[i]+.5)*3; a+=w*mix(texelFetch(kH,ivec2(x,f),0),texelFetch(kH,ivec2(x,g),0),iB.w); b+=w*mix(texelFetch(kH,ivec2(x+1,f),0),texelFetch(kH,ivec2(x+1,g),0),iB.w); c+=w*mix(texelFetch(kH,ivec2(x+2,f),0),texelFetch(kH,ivec2(x+2,g),0),iB.w); } return transpose(mat3x4(a,b,c)); }`)
      .replace('#include <beginnormal_vertex>', 'mat4x3 H9=hone9(); vec2 y9=vec2(cos(iA.w),sin(iA.w)); vec3 objectNormal=normalize(mat3(H9)*normal); objectNormal.xz=vec2(objectNormal.x*y9.x+objectNormal.z*y9.y,objectNormal.z*y9.x-objectNormal.x*y9.y);')
      .replace('#include <begin_vertex>', 'vec3 transformed=H9*vec4(position*kX.x,1.)*iB.x; transformed.xz=vec2(transformed.x*y9.x+transformed.z*y9.y,transformed.z*y9.x-transformed.x*y9.y); transformed+=iA.xyz; vSC=vec4(sC.rgb*sC.rgb*iC.y*iD.rgb,sC.a*sC.a*kX.y); vSM=sM; vSF=iC.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSC,vSM; varying vec2 vSF;' + BAYER).replace('#include <map_fragment>', '{ float b9=bayer(gl_FragCoord.xy); if(vSF.y>.5?b9<1.-vSF.x:b9>=vSF.x) discard; } /* 本物は b<濃さ の画素に出る。入れ替わりの間は、その残りの画素に出る */ diffuseColor.rgb=vSC.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vSM.r*.5+.45,.10,1.); /* 細かい凹凸を持たないので、照りを散らす */').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSM.g;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vSC.a*vec3(1.,vSM.ba);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=1.25; reflectedLight.indirectSpecular*=.6;'); }; return m;
}
// 地上の人は、同じ体に一人ずつ違う色を掛けている。無地で焼いた種（目録の iro）は、色を一人ずつ決め、本物が出来た時に同じ色を渡す：入れ替わる所で服の色が変わらない
const FUKU = [[.72, .72, .76], [.80, .90, .76], [.76, .85, 1.0], [.97, .86, 1.01], [1.10, .96, .79], [1, 1, 1]];
const some = (k, s, q) => { if (!q.j.iro) return iro6(k, s?.region) ?? SHIRO; /* 装いを着た六種：塩の色で焼いてあるので、土地の色との比を掛ける */ const c = FUKU[Math.random() * FUKU.length | 0], t = /^(axe|spear|elite)$/.test(k) && TOCHI[s?.region] || SHIRO; return c.map((v, i) => v * t[i]); };
export class Sugata {
  constructor(o) { this.o = o; this.L = new Set(); this.n = 0; this.ng = new Set(); mokuji(); }
  /** 種 k を姿だけにできるか。初めて尋ねた時に読み始める */
  aru(k) { if (!J || !J[k] || this.ng.has(k)) return null; const q = K.get(k); if (q) return q.o ? q : null; K.set(k, {}); yomu(k).then(e => { K.set(k, e); this.o.scene.add(e.o); }, e => { this.ng.add(k); K.delete(k); console.warn('姿だけ', e.message); }); return null; }
  _tane(d) { return !SORA.test(d.k) && !d.sugata && shigoto(d) || d.honmono || d.yosooi || d.who || d.named || d.kaname || d.tide || /^boss/.test(d.k) ? null : this.aru(d.k); }
  _hajime(k, q, x, y, z, face, sc) { const g = { k, q, x, y, z, yt: y, face, sc, t: Math.random(), cl: 'tatsu', pc: null, tr: 1, ko: 1, u: 0, de: 0, path: null, pi: 0, ir: .92 + Math.random() * .14, m: 'kara', iro: SHIRO, st: Math.random() * 9 }; this.L.add(g); return g; }
  _michi(g, d, s) { if (!d.path?.length) return; g.path = d.path.map(p => [s.x + p[0], s.z + p[1]]); if (d.path.length < 2) return; const P = g.path, n = P.length, Q = P.map((p, i) => H(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1])), all = Q.reduce((a, b) => a + b, 0); if (d.okure === undefined || !(all > 1)) return; /* 隊列：同じ道・同じ時計から、遅れの分だけ手前に置く */ let r = ((((this.o.T() - (this.yasu ?? 0)) * 1.1 * Math.sqrt(g.sc) - d.okure) % all) + all) % all, i = 0; while (r > Q[i]) { r -= Q[i]; i = (i + 1) % n; } const a = P[i], b = P[(i + 1) % n], u = r / (Q[i] || 1); g.x = a[0] + (b[0] - a[0]) * u; g.z = a[1] + (b[1] - a[1]) * u; g.pi = (i + 1) % n; g.face = Math.atan2(b[0] - a[0], b[1] - a[1]); }
  sute(g) { this.L.delete(g); }
  /** 待っている者（本物がまだ無い）を姿だけで出す。seki.js が毎コマ呼ぶ。真を返す者は、48m まで本物を作らない */
  matsu(e, d) {
    const q = this._tane(e.d); if (!q) return false; if (e.sg) { e.sg.mk = this.n; return true; } if (d > MIERU) return true; if (e.sgT > this.n) return !!e.sgO; e.sgT = this.n + 60 + (Math.random() * 30 | 0); e.sgO = this.o.ok(e.s, e.d, e.i); if (!e.sgO) return false; if (this.L.size > 160) return true;
    const W = this.o.W, y = e.d.y !== undefined ? Math.max(W.raw(e.s.x, e.s.z) + e.d.y, W.raw(e.x, e.z)) : W.ground(e.x, e.z, W.raw(e.x, e.z) + 1), u9 = q.j.uki ?? 0, g = e.sg = this._hajime(e.d.k, q, e.x, y + u9, e.z, e.d.a ?? (e.d.a = Math.random() * 6 - 3), q.j.sc * (e.d.sc ?? 1) * ookisa(e.d)); this._michi(g, e.d, e.s); g.waza = e.d.waza; g.iro = some(e.d.k, e.s, q); g.mk = this.n; g.e = e; if (H(g.x - e.x, g.z - e.z) > .5) g.yt = g.y = W.ground(g.x, g.z, y + 3) + u9; return true;
  }
  /** 本物が出来た：居場所と歩みを引き継ぎ、近づくまで隠しておく */
  tatsu(e, f) { const g = e.sg; if (!g) return; e.sg = null; g.e = null; if (!f) return this.sute(g); if (f.body.mesh?.geometry?.index) arakuSuru(f.body.mesh.geometry); /* 隠れている間に、体の粗い形も作っておく */ f.body.fade ??= { value: 1 }; /* 別の骨組みの体（netter など）は濃さの口を持たない。無いと、次の見直しから毎コマ誤り、遊びの計算が止まったままになる */ f.pos.set(g.x, g.y, g.z); f.face = g.face; if (g.path && f.path) { f.path = g.path; f.pi = g.pi; } if (g.q.j.iro) f.body.mat.color.setRGB(...g.iro); g.sc = f.sc; g.f = f; f.sdk9 = g; this._neru(f, g); }
  _neru(f, g) { g.m = 'neru'; g.hp = f.hp; f.body.root.visible = false; if (f.body.fade) f.body.fade.value = 0; if (f.akari) f.akari.visible = false; if (f.cape) f.cape.m.visible = false; }
  _ok(f) { return !f.aggro && !f.dead && !f.c && !f.back && !f.boss && !f.chief && !f.under && !f.teki8 && !f.hop && (!f.air || K.get(f.def?.k)?.j?.uki) && f !== this.o.lock; }
  /** 敵を動かす前に尋ねる。真なら、この者は今コマ何もしなくてよい */
  nemuru(f, dt) {
    const P = this.o.P.pos, g = f.sdk9, d = H(f.pos.x - P.x, f.pos.z - P.z); if (!g) { if (d < NEMU || !this._ok(f) || f.hp < f.max || !f.def || !f.body.fade) { f.sdt9 = 0; return false; } const q = this._tane(f.def); if (!q || !q.kumi || (f.sdt9 = (f.sdt9 ?? 0) + dt) < 1.2) return false; const n = f.sdk9 = this._hajime(f.def.k, q, f.pos.x, f.pos.y, f.pos.z, f.face, f.sc); n.f = f; n.de = 1; n.m = 'kawaru'; n.muki = 0; if (f.path) { n.path = f.path; n.pi = f.pi ?? 0; } n.waza = f.def.waza; if (q.j.iro) n.iro = f.body.mat.color.toArray(); else n.iro = iro6(f.def.k, f.def.site?.region) ?? SHIRO; /* 掛け色も引き継ぐ */ this._utsusu(f, n); return false; }
    if (g.m === 'neru') {
      if (d < CHIKA || !this._ok(f) || f.hp !== g.hp) { const b = f.body, ok = (b.yo || b.mesh.visible && !b.yoId) && !arakuMachi(b.yo?.geometry) && !arakuMachi(b.mesh.geometry); if (!ok && d > 12 && !f.aggro) return true; /* 具足がまだ着いていない間・粗い形がまだ出来ていない間は、姿のまま待つ（出来る前に替わると、34m 先の一人を三万八千三角で描く） */ g.m = 'kawaru'; g.muki = 1; f.ph = g.cl === 'aruku' ? g.t % 1 : f.ph; f.bp = g.cl === 'tatsu' ? g.t % 1 * 6.283 : f.bp; f.w = g.cl === 'aruku' ? 1 : 0; if (f.w) f.vz = 1.1 * Math.sqrt(f.sc); f.root9 = 0; b.root.visible = true; if (g.cl === 'hiza') { f.play('hiza9_' + f.kind, .01); f.t = 1.5; } /* 膝をついたまま入れ替わる */ for (let i = 0; i < 3; i++) f.anim(.12); b.fade.value = 0; if (f.akari) f.akari.visible = true; if (f.cape) f.cape.m.visible = true; return false; }
      f.pos.set(g.x, g.y, g.z); f.face = g.face; if (g.path) f.pi = g.pi; if (d > HANASU && f.key && f.site && (this.n + (g.st * 7 | 0)) % 4 === 0 && !this.te) { this.te = 1; const s = f.site, i = +f.key.split('#').at(-1), L = this.o.live.get(s.id); if (L && s.foes[i]) { f.sdk9 = null; g.f = null; g.m = 'kara'; this.o.unmake(f); const e = { s, d: s.foes[i], i, L, x: s.x + s.foes[i].x, z: s.z + s.foes[i].z, q: d, sg: g }; g.e = e; g.mk = this.n; this.o.CR.wait.push(e); } } return true;
    }
    if (g.muki === 0 && (d < CHIKA || !this._ok(f))) g.muki = 1; this._utsusu(f, g); const u = f.body.fade.value; if (g.muki ? u > .97 : u < .03) { if (g.muki) { this.sute(g); f.sdk9 = null; f.sdt9 = 0; } else { this._neru(f, g); return true; } } return false;
  }
  _utsusu(f, g) { g.x = f.pos.x; g.y = g.yt = f.pos.y; g.z = f.pos.z; g.face = f.face; if (g.cl === 'hiza' && /^hiza9/.test(f.cn ?? '')) return; const a = f.w > .5; this._uta(g, a ? 'aruku' : 'tatsu'); g.t = a ? f.ph : ((f.bp ?? 0) / 6.2832) % 1; g.pi = f.pi ?? 0; }
  /** 本物の濃さの的（game.js の、目の近くで薄くする所が掛ける） */
  kosa(f) { const g = f.sdk9; return !g ? 1 : g.m === 'kawaru' && g.muki ? 1 : 0; }
  _uta(g, na) { if (g.cl === na || !g.q.j.clips[na]) return; const c = g.q.j.clips[g.cl]; g.pc = c.a + (g.t % 1) * c.n % c.n | 0; g.cl = na; g.tr = 0; g.t = 0; }
  tick(dt, cam) {
    this.n++; this.te = 0; if (this.inori && this.inori.t < this.inori.owari) this.yasu = (this.yasu ?? 0) + dt; /* 祈りで止まった分だけ、列の時計も遅らせる */ const W = this.o.W, c = cam.position, e = cam.matrixWorld.elements, tx = 1 / cam.projectionMatrix.elements[0] + .15; for (const q of K.values()) if (q.L) q.L.length = 0;
    for (const g of this.L) {
      if (g.m === 'kara' && g.e && this.n - g.mk > 40 || g.f && (g.f.sdk9 !== g || g.f.dead || !g.f.body.root.parent)) { if (g.e) g.e.sg = null; if (g.f?.sg === g) g.f.sdk9 = null; g.u -= dt * 3; if (g.u <= 0) this.sute(g); g.e = g.e ?? null; continue; } /* 待ちの列から消えた（拠点が眠った・片づいた） */
      const J9 = g.q.j; g.tr = Math.min(1, g.tr + dt / .35); if (g.m !== 'kawaru') {
        /* 都の鐘の祈り（tenkuu/inori.js）：音の届く順に止まり、大聖堂へ向いて膝をつく */ const I9 = this.inori; if (I9 && J9.clips.hiza && I9.t < I9.owari + I9.okure(g.x, g.z)) { const mi9 = I9.t < I9.okure(g.x, g.z); /* 膝をつく前の一拍は、立ち止まって鐘楼を見る */ this._uta(g, mi9 ? 'tatsu' : 'hiza'); const a = Math.atan2(I9.x - g.x, I9.z - g.z); g.face = wrap(g.face + cl(wrap(a - g.face), -3 * dt, 3 * dt)); g.t = mi9 ? (g.t + dt / J9.clips.tatsu.sec) % 1 : Math.min(.9999, g.t + dt / J9.clips.hiza.sec); g.hz9 = 1; } else { if (g.hz9) { g.hz9 = 0; this._uta(g, 'tatsu'); }
        const v = 1.1 * Math.sqrt(g.sc); if (g.path?.length) { const p = g.path[g.pi % g.path.length], x = p[0] - g.x, z = p[1] - g.z, l = H(x, z); if (l < .8) g.pi = (g.pi + 1) % g.path.length; else { g.face = wrap(g.face + cl(wrap(Math.atan2(x, z) - g.face), -3.5 * dt, 3.5 * dt)); const s = Math.min(l, v * dt) / l; g.x += x * s; g.z += z * s; } this._uta(g, g.path.length > 1 || l >= .8 ? 'aruku' : 'tatsu'); if ((this.n + (g.st * 9 | 0)) % 6 === 0) g.yt = W.ground(g.x, g.z, g.y - (J9.uki ?? 0) + 1.2) + (J9.uki ?? 0); g.y += (g.yt - g.y) * Math.min(1, dt * 9); }
        else if (g.waza && J9.clips[g.waza]) { g.st -= dt; if (g.cl === g.waza ? g.t >= 1 : g.st < 0) { this._uta(g, g.cl === g.waza ? 'tatsu' : g.waza); g.st = 2 + Math.random() * 6; } }
        const k = J9.clips[g.cl]; g.t += dt / (g.cl === 'aruku' ? k.sec * Math.sqrt(g.sc / J9.sc) : k.sec); if (g.cl !== g.waza) g.t %= 1; } }
      g.u = Math.min(1, g.u + dt * 2.5); const dx = g.x - c.x, dy = g.y + 1 - c.y, dz = g.z - c.z, d = H(dx, dz), f = -(dx * e[8] + dy * e[9] + dz * e[10]), r = dx * e[0] + dy * e[1] + dz * e[2]; if (f < -2 || Math.abs(r) > f * tx + 3 || d > MIERU) continue; g.d = d; g.q.L.push(g); }
    for (const q of K.values()) { if (!q.L) continue; const L = q.L; if (!q.kumi) { const p = this.o.kumu?.(q.o); if (p) q.kumi = 1; } if (L.length > MOST) { L.sort((a, b) => a.d - b.d); L.length = MOST; } const { iA, iB, iC, iD } = q.g.attributes, A = iA.array, B = iB.array, C = iC.array, D = iD.array; let n = 0; for (const g of L) {
      const k = q.j.clips[g.cl], i = n++ * 4, w = g.m === 'kawaru'; A[i] = g.x; A[i + 1] = g.y; A[i + 2] = g.z; A[i + 3] = g.face; B[i] = g.sc; if (g.tr < 1 && g.pc !== null) { B[i + 1] = g.pc; B[i + 2] = k.a + Math.min(k.n - 1, g.t * k.n | 0); B[i + 3] = g.tr; } else { const x = Math.min(g.t, .99999) * k.n, a = x | 0, mw = g.cl === g.waza || g.cl === 'hiza'; B[i + 1] = k.a + a; B[i + 2] = k.a + (mw ? Math.min(k.n - 1, a + 1) : (a + 1) % k.n); B[i + 3] = x - a; }
      C[i] = w ? 1 - g.f.body.fade.value : g.u * cl((MIERU - g.d) / 14, 0, 1); C[i + 1] = g.ir; C[i + 2] = w ? 1 : 0; D[i] = g.iro[0]; D[i + 1] = g.iro[1]; D[i + 2] = g.iro[2]; }
      q.g.instanceCount = n; q.o.visible = n > 0 || !q.kumi; if (n) for (const a of [iA, iB, iC, iD]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  }
  /** 全部消す（鐘を渡る時） */
  kesu() { for (const g of this.L) { if (g.e) g.e.sg = null; if (g.f) g.f.sdk9 = null; } this.L.clear(); }
}
