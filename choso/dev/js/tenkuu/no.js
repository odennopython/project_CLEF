// 天空の大陸の野（都の外）の中身：場面・敵・品・仕掛け。空に居る間だけ在り、地上へ戻れば全部手放す（docs/86）
//  置き場は no_basho.js（katachi/tenkuu_no/okiba.mjs が、地面の式を測って書く）、並びは no_bamen.js・no_na.js、描くのは no_egaku.js、敵は no_teki.js、仕掛けは no_shikake.js、地上に落ちた岩は no_ochi.js
import { THREE } from '../engine.js';
import { O } from './kazu.js';
import { modosu9 } from '../gear.js';
import { ue, kita, hinataNo, michi } from './riku.js';
import { okosu, mabiku, BA } from './no_bamen.js';
import { BASHO, NAO } from './no_basho.js';
import { NA } from './no_na.js';
import { HINATA, KAE } from './no_hinata.js';
import { Egaku } from './no_egaku.js';
import { Teki } from './no_teki.js';
import { KATA9, SUN9 } from './no_shikake.js';
import { Ochi, OCHI } from './no_ochi.js';
import { ichimai, hidamari, HATA } from './no_ichimai.js';
const V3 = THREE.Vector3, { hypot: H, floor: F, abs, max, min, sin: S, cos: C } = Math, h9 = (a, b) => { let n = Math.imul(Math.round(a * 10), 374761393) + Math.imul(Math.round(b * 10), 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const NB = Object.fromEntries(NA.map(q => [q.id, q])), NAGO = new Set(['yane', 'hikaeshi']);
/** 名のある所の褒美：[箱の番ごとの中身]。武器と具足は no_shina（③で足す） */
import { HOUBI, OCHIH } from './no_shina.js';
export class No {
  static OCHIH = OCHIH;
  hinata9 = { HINATA, KAE };
  constructor(t) { this.t = t; this.c = t.c; this.W = t.W; this.R = t.R; this.on = 0; this.uses = []; this.oc = new Ochi(this); }
  get s() { const S9 = this.c.S.tk ??= {}; return S9.no ??= {}; }
  ue(x, z) { return ue(x, z); }
  michi9(x, z) { return michi(x, z); }
  // ---- 空へ入る時に一度：場面を起こし、拠点の一覧へ足す
  hairu() {
    if (this.on) return; this.on = 1; const L = [], U = [], ST = []; this.te = new Teki(this); const moto = (b, id, na, kind, r) => { const y0 = ue(b.x, b.z) ?? 0, X = b.x, Z = b.z, take = (x, z) => ue(X + x, Z + z) ?? y0; for (const o of b.L) L.push(o); b.U.forEach(([k, x, z, v], i) => { const [px, pz] = b.w(x, z); U.push({ k, x: px, z: pz, v: v ?? 0, a: b.a, id: id + '_u' + i, st: 'tk_n_' + id }); });
      const F9 = b.F.map(([k, dx, dz, role, a]) => ({ k, x: +dx.toFixed(2), z: +dz.toFixed(2), a, ...(role === 'shizuka' ? { role } : {}), y: +(take(dx, dz) - y0 + .03).toFixed(2) })), I9 = b.I.map(([dx, dz, hako], i) => { const v = this.nakami(id, i, hako, X, Z); return { id: `tk_no_${id}_${i}`, kind: v[0], name: v[2] ?? '', x: +dx.toFixed(2), z: +dz.toFixed(2), y: +(take(dx, dz) - y0 + .05).toFixed(2), ...(v[0] === 'echo' ? { value: v[1] } : { gear: v[1] }), ...(hako ? { hako: 1, a: b.a } : {}) }; });
      /* 日なたに置かれた影の者：近くの影へ移すか、同じ強さの日に焼けた者に替える */ for (const [i, x, z] of HINATA[id] ?? []) { const f = F9[i]; if (!f || !KAE[f.k] && x === undefined) continue; f.moto9 = f.k; f.mx9 = f.x; f.mz9 = f.z; if (x === undefined) f.k = KAE[f.k]; else { f.x = x; f.z = z; f.y = +(take(x, z) - y0 + .03).toFixed(2); } }
      ST.push({ id: 'tk_n_' + id, no9: 1, ...(na ? { name: na } : {}), kind, x: X + O.x, z: Z + O.z, r, level: 5, region: F9.length < 2 ? 'tenkuu.' + id : 'tenkuu', hk9: 0, no9n: 1, doors: [], life: [], foes: F9, items: I9 }); };
    const na9 = NAO.filter(q => NB[q[0]]).map(q => [q, okosu(['', q[1], q[2], q[3], F(h9(q[1], q[2]) * 9999), NB[q[0]]])]), ba9 = BASHO.map(q => [q, okosu(q)]); mabiku([...na9, ...ba9].map(q => q[1])); for (const [q, b] of ba9) moto(b, `${q[0]}_${Math.round(q[1])}_${Math.round(q[2])}`, '', 'camp', BA[q[0]].r + 8);
    for (const [[id], b] of na9) { const q = NB[id]; moto(b, id, q.na, q.kind, q.r); }
    this.ato(L); ichimai(L); this.U = U; this.sites = ST; for (const s of ST) this.W.sites.push(s); modosu9(ST); this.c.yobi(); this.E = new Egaku(this.t, ue, L); this.ug = new Map(); this.R.scene.add(this.E.root); this.E.root.add(this.hd = hidamari(ue)); for (const b of this.W.bells) { const q = HATA[b.id]; if (q) b.hata = { ok: true, up: false, p: [0, q[0] + O.x, (ue(q[0], q[1]) ?? 0) + O.y, q[1] + O.z] }; } this.kageU = U.filter(u => NAGO.has(u.k)); return this.E.load();
  }
  /** 品の中身。[種, 中身, 名]：場所から決まるので、いつ来ても同じ */
  nakami(id, i, hako, x, z) { const H9 = HOUBI[id]?.[i]; if (H9) return ['weapon', H9, '']; const r = h9(x + i * 31, z - i * 17); if (hako) return r < .52 ? ['weapon', ['stone', 3]] : r < .68 ? ['charm', [r < .60 ? 'hp' : 'st', 1]] : r < .84 ? ['weapon', ['f', 1], '回復薬'] : ['echo', 2200 + 100 * F(r * 97 % 12), '名残']; return r < .50 ? ['echo', 900 + 100 * F(r * 83 % 14), '名残'] : r < .84 ? ['weapon', ['stone', 2]] : ['weapon', ['f', 1], '回復薬']; }
  /** 主を倒した後の変わり目：影の谷の底に、日が一筋だけ射す */
  ato(L) { if (!this.c.S.slain?.includes('boss_tk_no')) { this.hs = null; return; } const q = NAO.find(q => q[0] === 'narihora'); if (!q) return; const [, x, z] = q; this.hs = { x: x - 60, z: z + 24, w: 9, l: 60 }; for (let i = 0; i < 46; i++) { const u = (h9(i, 1) - .5) * 2, v = (h9(i, 2) - .5) * 2, X = this.hs.x + u * 46 + v * 3, Z = this.hs.z + u * -34 + v * 5; L.push({ k: i % 3 ? 'hinata' : 'mugi', x: X, z: Z, a: 2.356 + (h9(i, 3) - .5) * .3, s: .8 + h9(i, 4) * .5 }); } }
  // ---- 日と影
  /** 山と崖の影（1＝影）。地形の係の影の図を引く */
  yamakage(x, z) { return hinataNo(x, z) < .5 ? 1 : 0; }
  /** 日が当たるか 0〜1（世界の座標） */
  hi(x, y, z, h = 1.2) { const X = x - O.x, Z = z - O.z; if (this.kaeshi(x, z)) return 1; if (this.hs && this.suji(X, Z)) return 1; if (hinataNo(X, Z, y - O.y + .4) < .5) return 0; for (const f of this.c.foes) { const k = f.kage9s; if (k && !f.dead && H(k.x - x, k.z - z) < k.r) return 0; } /* 影を負う者の、背の影の中（世界の座標） */ for (const u of this.ug?.values() ?? []) if (u.kage && u.ita && u.kage(X, y - O.y + h, Z)) return 0; const a = this.v1 ??= new V3(), b = this.v2 ??= new V3(); a.set(x, y + h, z); b.set(x + SUN9[0] * 62, y + h + SUN9[1] * 62, z + SUN9[2] * 62); return this.W.ray(a, b, .1) > .985 ? 1 : 0; }
  suji(X, Z) { const h = this.hs, u = ((X - h.x) * 46 - (Z - h.z) * 34) / 3272, v = ((X - h.x) * 34 + (Z - h.z) * 46) / 57.2; return abs(u) < 1 && abs(v) < 7; }
  /** 日返しの光の中か（世界の座標） */
  kaeshi(x, z) { for (const u of this.ug?.values() ?? []) if (u.naka?.(x - O.x, z - O.z)) return 1; return 0; }
  /** 影の者の置き場までの近さ（日返しの狙いを決める） */
  kageban(x, z) { const o = []; for (const s of this.sites) if (H(s.x - O.x - x, s.z - O.z - z) < 90) for (const f of s.foes) if (/(kage|menashi|ooguchi)$/.test(f.k)) o.push(H(s.x - O.x + f.x - x, s.z - O.z + f.z - z)); return o; }
  // ---- 毎コマ
  tick(dt, T) {
    this.oc.tick(dt, T); if (!this.on || !this.t.on) return; if (!this.E?.ok) { /* 読めなかった時は、八秒ごとに読み直す（読んでいる途中は同じ約束が返る） */ if (this.E && (this.yt = (this.yt ?? 8) - dt) < 0) { this.yt = 8; const E = this.E; E.load().catch(e => console.warn('野の中身を読み直せない', e.message)); } return; } const p = this.c.P.pos, x = p.x - O.x, z = p.z - O.z; this.E.tick(p, T); this.hd?.tick(T); if ((this.ut = (this.ut ?? 0) - dt) < 0) { this.ut = .3; if (!this.hs && this.c.S.slain?.includes('boss_tk_no')) this.ato([]); /* 倒したその時から筋が射す。花は、次に空へ来た時に咲いている */ for (const u of this.U) { const d = H(u.x - x, u.z - z), g = this.ug.get(u.id), R = u.k === 'yane' || u.k === 'yaki' || u.k === 'kusari' || u.k === 'shimo' ? 420 : 150; if (d < R && !g) { const K = KATA9[u.k], o = Object.create(K.prototype); this.now9 = u; const m = new K(this, u.x, u.z, u.v, u.a); m.id9 = u.st; this.ug.set(u.id, m); break; } if (d > R + 60 && g) { g.sute(); this.ug.delete(u.id); } } const U = this.c.ctx.uses ??= []; for (const u of this.uses) if (!U.includes(u)) U.push(u); this.hikariKeshi(); }
    for (const g of this.ug.values()) { if (H(g.x - x, g.z - z) > 260) continue; try { g.tick(dt, T); } catch (e) { if (!this.ng) { this.ng = 1; console.error('野の仕掛け', e); } } } this.te.tick(dt, T); if (this.hs) this.sujiKaku(x, z);
  }
  /** 幕の間に、まわりを一度に作る。残りがあれば 1 */
  matsu(p) { return this.on && this.E?.ok ? this.E.tick(p, this.c.T, 60) : 0; }
  hikariKeshi() { const p = this.c.P.pos; for (const g of this.ug.values()) for (const f of g.fx) if (f.o && H(g.x + O.x - p.x, g.z + O.z - p.z) > 250) f.o.visible = false; }
  /** 変わり目の日の筋を描く */
  sujiKaku(x, z) { const h = this.hs, d = H(h.x - x, h.z - z); if (!this.hk) { if (d > 700) return; const n = 40, P = [], R = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 6; j++) { const u = i / n * 2 - 1, v = (j / 6 * 2 - 1) * 7.5, X = u * 46 + v * .594, Z = u * -34 + v * .804; P.push(X, (ue(h.x + X, h.z + Z) ?? 0) + .14, Z); R.push(max(abs(u), abs(v) / 7.5)); if (i && j) { const a = i * 7 + j; I.push(a - 8, a - 7, a - 1, a - 7, a, a - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('uv', new THREE.Float32BufferAttribute(R.flatMap(v => [v, 0]), 2)); this.hk = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, fog: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'varying float r; void main(){ r=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float r; void main(){ gl_FragColor=vec4(vec3(.62,.44,.24)*smoothstep(1.,.75,r),1.); }' })); this.hk.position.set(h.x, 0, h.z); this.hk.frustumCulled = false; this.hk.renderOrder = 5; this.E.root.add(this.hk); } this.hk.visible = d < 520; }
  /** 仕掛けを解いた褒美を、拠点の品へ足す */
  shina(st) { const s = this.sites.find(s => s.id === st), g = HOUBI[st.slice(5) + '_u']; if (!s || !g || s.items.some(i => i.id === st + '_u') || this.c.S.got.includes(st + '_u')) return; s.items.push({ id: st + '_u', kind: 'weapon', name: '', gear: g, x: 2.4, z: 6.4, y: .2, hako: 1, a: 0 }); this.c.yobi(); }
  shinaOku(st, x, y, z) { st ??= this.now9?.st; const s = this.sites.find(s => s.id === st), id = st + '_u'; if (!s || s.items.some(i => i.id === id)) return; s.items.push({ id, kind: 'weapon', name: '', gear: HOUBI[st.slice(5) + '_u'] ?? ['stone', 3], x: x - s.x + O.x, z: z - s.z + O.z, y: y - ((this.ue(s.x - O.x, s.z - O.z)) ?? 0), hako: 1, a: 0 }); this.c.yobi(); }
  /** 屋根の布が焼けた：下に居る者がみな気づく。焼け落ちた後に、梁の上に隠してあった箱が残る */
  yaketa(st) { const s = this.sites.find(s => s.id === st); for (const f of this.c.foes) if (f.site === s && !f.dead) f.aggro = 1; this.c.after(6.5, () => this.on && this.shina(st)); }
  ochi(v) { this.oc.kitta(v); }
  /** 検査のため：全部の当たり */
  zenbu(v = 1) { this.E?.zenbu(v); }
  // ---- 地上へ戻る
  deru() { if (!this.on) return; this.on = 0; for (const g of this.ug?.values() ?? []) g.sute(); this.ug = new Map(); this.te?.katazuke(); this.te = null; this.hk?.geometry.dispose(); this.hk?.material.dispose(); this.hk = null; this.uses = []; this.hd?.sute(); this.hd = null; this.E?.hanatsu(); this.E = null; const D = new Set(this.sites); this.W.sites = this.W.sites.filter(s => !D.has(s)); this.sites = null; this.U = null; this.c.yobi(); }
}
