// 小物の束：半径2.6m 未満の部品は1つずつ描かず、32m の区画ごとに1つの形へまとめる。区画1つ＝命令1回。種類がいくつ増えても命令は増えない
import { susumu } from './retsu9.js';
import { THREE, kitMat, geoJob, dropCopy, matId, feetOf, SHELL, setSmall, heroHit } from './engine.js';
import { KukakuOki } from './kukaku_oki.js'; import { STEP } from './rock.js';
import { gcol } from './flora.js';
const SM = [[.135, .109, .074], [.08, .055, .029], [.135, .109, .074], [.049, .043, .039], [.135, .109, .074], [.537, .546, .573], [.135, .109, .074]], g5 = (v, n) => Math.min(n, Math.round(Math.sqrt(Math.max(0, v) / 9) * n));
// 寄せた土の色：その場の地面の色 ÷ 土の絵の平均。5・6・5 で 16bit に詰める（engine.js の kitMat が解く）
const soilC = (W, x, z) => { const y = W.raw(x, z), c = gcol(W, x, z, y), r = W.region(x, z), m = SM[r]; { const t = Math.min(1, Math.max(0, ((y < -4.5 ? W.riftY : -.55) + 1.3 - y) / 1.25)), w = 1 / (1 - .55 * t * t * (3 - 2 * t)); for (let i = 0; i < 3; i++) c[i] *= w; } /* 濡れの暗さは、描く式（wetLine）の側で掛かる。二重に掛けない */ if (r === 5) for (let i = 0; i < 3; i++) c[i] *= 7.2; return Math.max(1, (g5(c[0] / m[0], 31) * 64 + g5(c[1] / m[1], 63)) * 32 + g5(c[2] / m[2], 31)); };
const OMOI = 1500 /* これより点の多い物は、束から分ける */, CELL = 32, PAD = 16, HY = 5, MID = 1.1; // 段の替わる距離（区画の縁まで）、見える限り、行き来で点滅しない幅
export class Cells {
  // one：世界に数個しか無い大きな部品（家、塀、段）の束。一つずつ描くと種類の数だけ命令が要るので、同じ仕組みで区画ごとに1つの形へ。影は粗い形で落とす
  constructor(W, one = 0) {
    this.W = W; this.one = one; this.D = one ? [14, 52] : [18, 62]; this.FAR = one === 2 ? 440 : one ? 470 : 250; this.key = one === 2 ? 'cells3' : one ? 'cells2' : 'cells'; if (one === 2) { this._mids(); return; } if (one) { this._one(); return; } this.feet = feetOf(); geoJob({ feet: this.feet }); this.soil = [0, 1, 2, 3, 4, 5, 6].map(r => ({ s: matId('_soil' + r), t: matId('_tuft' + r), m: matId('_chip' + r), g: [.12, .7, .55, 0, .08, .15, .7][r], gh: [.7, 1.3, 1, 1, .8, .8, 1.1][r], c: [.5, .2, .5, .6, .5, .25, .5][r], k: [1.05, 1.1, 1, 1.1, 1, 1.7, 1.15][r] })); const T = W.tiles, K = W.idx.kit, sm = this.small = T.kinds.map(k => (K[k]?.r ?? 9) < 2.6); this.list = []; this.ver = 0; this.busy = 0; this.done = [];
    for (const t of T.tiles) { const m = new Map(); for (const b of t.B) { const nm = T.kinds[b.k], ft = this.feet[nm] && !/^(cliff|face|coast|stack|branch|greyrock|iwa_dan_kake)/.test(nm); if (sm[b.k]) b.small = 1; else if (!ft) continue; let c = m.get(b.cell); if (!c) { m.set(b.cell, c = { t, w: CELL, x: t.x + (b.cell & 7) * CELL, z: t.z + (b.cell >> 3) * CELL, B: [], y0: 1e9, y1: -1e9, r: 0, S: [], lod: -1, mesh: null, fk: 1, tide: 0 }); this.list.push(c); } if (ft) c.S.push(b); if (b.small) c.B.push(b); else { c.y0 = Math.min(c.y0, b.y0 - 6); c.y1 = Math.max(c.y1, b.y1 + 2); c.r = Math.max(c.r, .6); continue; } c.tide |= b.tide; c.y0 = Math.min(c.y0, b.y0 - b.r); c.y1 = Math.max(c.y1, b.y1 + b.r); c.r = Math.max(c.r, b.sz); } t.cells = []; for (const c of m.values()) { t.cells.push(c); const om = c.B.length < 8 ? [] : c.B.filter(b => (W.env.lazy?.ten?.(T.kinds[b.k]) ?? 0) * (b.end - b.a) > OMOI); if (!om.length || om.length === c.B.length) continue; /* 点の多い物。近い間（段 0・1）は、一種ずつ別に組む（_miru の wakeru） */ c.om = om; } }
    this._mat();
  }
  _mat() {
    this.mat = this.W.cells?.mat ?? kitMat({ cell: 1, tsuchi: 0 }); this.matT = this.W.cells?.matT ?? kitMat({ cell: 1 }); /* 寄せた土を含む区画だけ matT（docs/88 §61） */ /* 三つの束で一つの材。一つの置き場から一度に描く（kukaku_oki.js） */ this.fs = []; this.hero = kitMat({ cell: 1, hero: 1 }); this.old = []; this.mid = new THREE.Group(); this.mm = null; this.sp = new THREE.Box3(); this.near = new Set();
  }
  _one() {
    const T = this.W.tiles, K = this.W.idx.kit, mx = []; for (const t of T.tiles) for (const b of t.B) mx[b.k] = Math.max(mx[b.k] ?? 0, b.sz); /* 拡大して束に入らない置き方が一つでもある種類は、束にしない（束の種類は一つずつ描く形を持たないので、混ざると描く所で落ちる） */ const big = T.kinds.map((k, i) => { const r = K[k]?.r ?? 99; return r >= 2.6 && !(mx[i] > 15.4) && T.count[i] <= 4 && r < 15 && !SHELL.test(k) && this.W.env.lazy?.has(k) && !this.W.env[k]; }), nm = new Set(T.kinds.filter((k, i) => big[i])); setSmall(k => (K[k]?.r ?? 9) < 2.6 || nm.has(k)); this.big = big; this.list = []; this.ver = 0; this.busy = 0; this.done = [];
    for (const t of T.tiles) { const m = new Map(); /* 升 → 置き物 */ for (const b of t.B) { if (!big[b.k] || b.sz > 15.4) continue; b.small = b.one = 1; const L9 = m.get(b.cell); L9 ? L9.push(b) : m.set(b.cell, [b]); } const C9 = [], mk9 = (x, z, w, L) => { const c = { t, w, x, z, B: L, y0: 1e9, y1: -1e9, r: 0, S: [], lod: -1, mesh: null, fk: 1, tide: 0 }; for (const b of L) { c.tide |= b.tide; c.y0 = Math.min(c.y0, b.y0 - b.r); c.y1 = Math.max(c.y1, b.y1 + b.r); c.r = Math.max(c.r, b.sz); } C9.push(c); this.list.push(c); };
      /* 家が多い所は、一軒を一つの区画にする：前は、どれか一軒の細かさが替わるたびに、32m 四方の 15〜32 軒を丸ごと組み直して送っていた（村で 10 秒に 216MB。docs/81 §61） */ for (const [k, L] of m) { if (L.length < 4) { mk9(t.x + (k & 7) * CELL, t.z + (k >> 3) * CELL, CELL, L); continue; } for (const b of L) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = b.a; i < b.end; i++) { const x = t.x + T.mat[i * 16 + 12], z = t.z + T.mat[i * 16 + 14]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const w = Math.max(x1 - x0, z1 - z0) + 2 * Math.min(b.sz, 15.4); mk9((x0 + x1 - w) / 2, (z0 + z1 - w) / 2, w, [b]); } } t.cells2 = C9; }
    this._mat();
  }
  // 中くらいの物（半径 1.1〜2.6m）の遠い形。32m ごとの束は 62m より先を同じ粗さで描いているので、128m 四方の縁が 62m を越えたら、その大きい束でも描いて 440m まで残す。そこから先は遠景の合成形
  _mids() {
    this.list = []; this.ver = 0; this.busy = 0; this.done = []; for (const t of this.W.tiles.tiles) { const m = new Map(); for (const b of t.B) { if (!b.small || b.one || b.sz < MID) continue; const q = (b.cell & 7) >> 2 | (b.cell >> 5) << 1; let c = m.get(q); if (!c) { m.set(q, c = { t, w: 128, x: t.x + (q & 1) * 128, z: t.z + (q >> 1) * 128, B: [], y0: 1e9, y1: -1e9, r: 0, S: [], lod: -1, mesh: null, fk: 1, tide: 0 }); this.list.push(c); } c.B.push(b); c.tide |= b.tide; c.y0 = Math.min(c.y0, b.y0 - b.r); c.y1 = Math.max(c.y1, b.y1 + b.r); c.r = Math.max(c.r, b.sz); } t.cells3 = [...m.values()]; } this._mat();
  }
  ready(k) { for (const c of this.list) if ((c.mesh || c.bu) && c.B.some(b => b.k === k)) { c.dirty = 1; c.kh9 = 0; for (const q of c.bu ?? []) { q.dirty = 1; q.kh9 = 0; } } this.miss = 1; }
  // どの区画をどの細かさで持つか。0.15秒に一度だけ見直す
  tick(p, t, now) { this.uketoru(now); if (!now && this.lt !== undefined && Math.abs(t - this.lt) < .15) return; if (this.it9) { while (!this.it9.next().done); this.it9 = null; } /* 途中の組み立ては終わらせる。捨てると、その区画の job が立ったままになり、二度と作られない */ const it = this._miru(p, t, now); for (;;) { const r = it.next(); if (r.done) return r.value; } }
  /** 裏方で出来た束を受け取る。送り終えるまで、前の形を出しておく。一コマに送る量は kukaku_oki.js（OKU）が決める */
  uketoru(now) { while (this.done.length || this.ok9) { if (!this.ok9 && !(this.ok9 = this.hajimeru(...this.done.shift()))) { if (now) continue; break; } if (this.ok9.q && !this.W.oki9.susumu(this.ok9.q, now)) break; const a = this.ok9; this.ok9 = null; this.put(...a.a, a.q, a.id); if (!now) break; } }
  /** 遊んでいる間は、同じ仕事を途中で止めながら進める（retsu9.js の列） */
  retsu(A, na, W) {
    A.ireru(na + 'の受け取り', { iru: () => !!this.ok9 || this.done.length > 0, f: () => this.uketoru(0), jun: () => (this.ok9?.a[0] ?? this.done[0][0]).d ?? 0, osoku: () => ((this.ok9?.a[0] ?? this.done[0][0]).d ?? 0) < 60 ? 0 : 6 });
    A.ireru(na + 'の見直し', { iru: () => !!this.it9 || this.lt === undefined || Math.abs(W.uT - this.lt) >= .15, f: u => { this.it9 ??= this._miru(W.uP, W.uT, 0); if (susumu(this.it9, u)) this.it9 = null; }, jun: () => this.it9 ? this.jd9 : 20, osoku: () => this.it9 && this.jd9 >= 60 ? 8 : 0 });
  }
  *_miru(p, t, now) {
    this.lt = t; this.jd9 = 20; const Q = [], T = this.W.tiles.tiles, half = this.W.kOf(this.W.tideTo) > .5 ? 1 : 0;
    this.pp = p; this.py = p.y ?? this.W.raw(p.x, p.z); /* 起動の前は高さの無い位置が来る */ const miru = (c, l, d) => { if (c.job || (l === c.lod && !c.dirty && (!c.tide || c.half === half) && !(l < 2 && Math.hypot(p.x - c.px, this.py - c.py, p.z - c.pz) > c.mv))) return; if (c.B.length && !c.B.some(b => this.W.pools[b.k].ok === 2)) return; if (c.B.some(b => { const o = this.W.pools[b.k].ok; return o === 0 || o === 1; })) { if (now) return; c.t0 ??= t; if (t - c.t0 < 4) return; } c.t0 = undefined; /* 区画の部品がそろうまで待つ（一つ届くたびに作り直すと、同じ区画を何十回も作る）。4秒待っても来ない時は、ある物だけで作る */ Q.push([d + (c.lod < 0 ? 0 : 40), c, l, half]); }; const D = this.D, FAR = this.FAR; for (const T0 of T) { if (T0.x > p.x + FAR + 20 || T0.x + 276 < p.x - FAR || T0.z > p.z + FAR + 20 || T0.z + 276 < p.z - FAR) continue; yield; for (const c of T0[this.key]) { const d = Math.hypot(Math.max(c.x - p.x, 0, p.x - c.x - c.w), Math.max(c.z - p.z, 0, p.z - c.z - c.w)); c.d = d; const l = this.one === 2 ? (d > D[1] + (c.lod < 0 ? HY : 0) && d < FAR ? 2 : -1) : d < D[0] + (c.lod === 0 ? HY : 0) ? 0 : d < D[1] + (c.lod === 1 ? HY : 0) ? 1 : d < (c.r >= MID ? FAR : Math.min(210, c.r * 95 + 20)) ? 2 : -1; if (l < 0) { if (c.bu) this.hagu(c, 0); if (c.lod >= 0) this.drop(c); continue; } if (now && (this.one && d > 130 || !this.one && d > 210)) continue; this.near.add(c); if (c.om && l < 2) { this.wakeru(c, l, half, d); for (const q of c.bu) miru(q, l, d); continue; } if (c.bu && c.mesh && c.lod === 2 && !c.job) this.hagu(c, 1); miru(c, l, d); } }
    for (const c of this.near) if (!c.oya && Math.hypot(c.x + c.w / 2 - p.x, c.z + c.w / 2 - p.z) > this.FAR + 60 + c.w) { if (c.bu && !this.hagu(c, 0)) continue; this.drop(c); this.near.delete(c); }
    Q.sort((a, b) => a[0] - b[0]); let nb9 = 0; for (const [, c, l, h] of Q) { if (this.busy >= (now ? 24 : 5)) break; this.jd9 = c.d; yield* this.build(c, l, h); if (!now && (nb9 += c.B.length < 3 ? .34 : 1) >= 1) break; /* 遊んでいる間は、一度に一束だけ（一つずつに分けた軽い区画は三つまで） */ } return this.pend = Q.length + this.busy + (this.ok9 ? 1 : 0);
  }
  /** 近い区画を、点の多い物と残りに分けて持つ（docs/81 §61）。前は、どれか一つの細かさが替わるたびに、区画を丸ごと組み直して送っていた。枠・基準の高さ・段の決まりは元の区画のままなので、形は同じ。分けた物が全部そろうまで、元の束を出しておく（deru） */
  wakeru(c, l, half, d) {
    if (!c.bu) { const mk = (B, S) => ({ t: c.t, w: c.w, x: c.x, z: c.z, B, S, y0: c.y0, y1: c.y1, r: c.r, lod: -1, mesh: null, fk: 1, tide: c.tide, oya: c, d }), om = new Set(c.om); c.bu = [mk(c.B.filter(b => !om.has(b)), c.S.filter(b => !om.has(b))), ...c.om.map(b => mk([b], c.S.includes(b) ? [b] : []))].filter(q => q.B.length || q.S.length); c.deru = c.mesh ? 0 : 1; if (!c.mesh) c.lod = -1; }
    let ok = !c.job; for (const q of c.bu) { q.d = d; q.occ = c.occ; this.near.add(q); if (q.lod < 0) ok = false; } if (!ok) return; if (c.mesh) { const m = c.mesh; c.mesh = null; if (this.snap) this.kill(m); else { m.fk = -1e-3; m.c = c; this.old.push(m); } } c.deru = 1; c.lod = l; c.half = half; c.sig = 0;
  }
  /** 分けた物を片づける。組みかけが在れば、まだ片づけない（偽） */
  hagu(c, usu) { for (const q of c.bu) if (q.job) return false; for (const q of c.bu) { const m = q.mesh; if (m) { q.mesh = null; if (usu && !this.snap) { m.fk = -1e-3; m.c = q; this.old.push(m); } else this.kill(m); } this.near.delete(q); } c.bu = null; c.deru = 0; if (!c.mesh) c.lod = -1; return true; }
  *build(c, l, half) {
    c.job = 1; /* 組んでいる途中で、もう一度頼まない */ const W = this.W, T = W.tiles, kinds = []; let n = 0, k9 = 0; const kawari = c.dirty; c.dirty = 0; const B = c.B.filter(b => W.pools[b.k].ok === 2 && !W.hid(b.tide)); for (const b of B) n += b.end - b.a; const M = new Float32Array(n * 16); let o = 0; const ox = c.x - PAD - 16 - c.t.x, oz = c.z - PAD - 16 - c.t.z, y0 = c.y0 - 2;
    for (const b of B) for (let i = b.a; i < b.end; i++) { M.set(T.mat.subarray(i * 16, i * 16 + 16), o); M[o + 12] -= ox; M[o + 14] -= oz; o += 16; kinds.push(W.pools[b.k].key); if ((++k9 & 63) === 0) yield; }
    // 接地：区画の地面の高さと、物ごとの土の種類を添える
    let foot, gr, ck, cm; if (l < 2) { foot = []; /* 地面の色は動かないので、物ごとに一度だけ計る（区画を作り直すたびに計ると、そのコマが延びる） */ const SQ = c.sq ??= new Map(), tone = (i, x, z, q) => { let t = SQ.get(i); if (!t) SQ.set(i, t = { c16: soilC(W, x, z), c5: 0 }); if (q && !t.c5) t.c5 = [soilC(W, x + q, z), soilC(W, x - q, z), soilC(W, x, z + q), soilC(W, x, z - q), q]; return q ? t : { c16: t.c16, c5: 0 }; }; for (const b of c.S) if (!W.hid(b.tide)) for (let i = b.a; i < b.end; i++) { yield; const m = T.mat.slice(i * 16, i * 16 + 16), x = m[12] + c.t.x, z = m[14] + c.t.z, cd = W.t.code(x, z); if (W.inside(x, z)) continue; const r9 = W.region(x, z), so0 = r9 === 6 && (cd === 0 || cd === 11) ? { ...this.soil[6], k: 2.1, w: 2.2 } /* 島の砂浜：置いた物は風の砂に埋まる。前は「置いただけ」に見えた */ : this.soil[r9], so = W.flora ? { ...so0, g: 0, ...tone(i, x, z, l < 1 ? (W.idx.kit[T.kinds[b.k]]?.r ?? 1) * Math.hypot(m[0], m[1], m[2]) * .9 + .2 : 0) } : so0; /* 草木の班の草が入ったら、根もとの草の束は出さない */ m[12] -= ox; m[14] -= oz; foot.push({ k: T.kinds[b.k], key: W.pools[b.k].key, m, mt: cd === 3 || cd === 10 ? { ...so, k: so.k * .4, g: so.g * .35 } : cd === 4 || cd === 5 || cd === 9 ? { ...so, g: 0 } : so }); } const O = c.oya; if (O && O.fo === undefined) O.fo = O.S.some(b => { for (let i = b.a; i < b.end; i++) if (!W.inside(T.mat[i * 16 + 12] + c.t.x, T.mat[i * 16 + 14] + c.t.z)) return true; return false; }); if (foot.length && O) { /* 帯が隣の物の上に乗らないよう、元の区画の物を全部渡す */ const L = [], in9 = new Set(); for (const b of O.B) if (W.pools[b.k].ok === 2 && !W.hid(b.tide)) for (let i = b.a; i < b.end; i++) { in9.add(i); L.push(i, b.k); } for (const b of O.S) if (!W.hid(b.tide)) for (let i = b.a; i < b.end; i++) if (!in9.has(i) && !W.inside(T.mat[i * 16 + 12] + c.t.x, T.mat[i * 16 + 14] + c.t.z)) L.push(i, b.k); cm = new Float32Array(L.length * 8); ck = []; for (let e = 0, m = 0; e < L.length; e += 2, m += 16) { cm.set(T.mat.subarray(L[e] * 16, L[e] * 16 + 16), m); cm[m + 12] -= ox; cm[m + 14] -= oz; ck.push(W.pools[L[e + 1]].key); } } if (foot.length || O?.fo) { const n = 129, X = c.x - PAD - 16, Z = c.z - PAD - 16; let h = c.gh ?? O?.gh; if (!h) { h = new Float32Array(n * n); for (let j = 0; j < n; j++) { if ((j & 3) === 0) yield; for (let i = 0; i < n; i++) h[j * n + i] = W.raw(X + i * .5, Z + j * .5); } c.gh = h; if (O) O.gh = h; } /* 地面は動かないので、区画ごとに一度だけ読む（1.7万点。作り直すたびに読むと、そのコマが止まる） */ gr = { n, h }; } }
    c.px = this.pp.x; c.pz = this.pp.z; c.py = this.py; this.busy++; const span = Math.max(c.w + 96, c.y1 - y0 + 4); geoJob({ mae: kawari || l !== c.lod || half !== c.half ? 0 : c.sig ?? 0, kinds, mats: M, ck, cm, lod: l, span, y0, min: this.one === 2 ? MID : l < 1 ? 0 : (l === 1 ? this.D[0] : this.D[1]) / 170, foot, gr, sh: this.one === 1 && l < 2 ? 1 : 0, pl: [this.pp.x - c.x + PAD + 16, this.py + 1, this.pp.z - c.z + PAD + 16], D: this.D, ki: this.ki ??= Object.keys(W.idx.materials).filter(m => W.idx.materials[m].uvtex === 'wood').map(matId) }, [M.buffer]).then(r => { this.busy--; this.done.push([c, l, half, r, span, y0]); });
  }
  // 送り始める。中身が前と同じ・誤り・もう要らない時は、ここで終わる（null）
  hajimeru(c, l, half, r, span, y0) {
    if (r.err) { c.job = 0; console.warn('小物の束', r.err); return null; } if (r.same) { c.job = 0; c.mv = r.mv; return null; } if (!r.J.length) return { a: [c, l, half, r, span, y0] };
    const K = this.W.oki9 ??= new KukakuOki(this.W, this.mat, this.matT, new Set([0, 1, 2, 3, 4, 5, 6].map(r => matId('_soil' + r)))), id = K.bango(c.x - PAD - 16, y0, c.z - PAD - 16, span); if (id < 0) { c.job = 0; console.warn('小物の区画の番号が足りない'); return null; } return { a: [c, l, half, r, span, y0], id, q: K.hajimeru(r, id) };
  }
  put(c, l, half, r, span, y0, q) {
    c.job = 0; c.sig = r.sig; const was = c.mesh; c.lod = l; c.half = half; c.mv = r.mv; c.mesh = null;
    if (r.J.length) {
      const K = this.W.oki9, ni = r.J.length, n = r.sh || ni, mid = l < 2 || this.one === 1, ks = r.sh ? [r.sh, (r.sm || ni) - r.sh] : [0, Math.min(ni, r.big ?? ni)] /* 影に落とす番号の範囲：家は粗い形、小物は大きい物だけ */; if (!K.mid.parent) this.W.mid.scene.add(K.mid);
      const m = c.mesh = K.ireru(q, new THREE.Vector3(c.x + c.w / 2, (c.y0 + c.y1) / 2, c.z + c.w / 2), c.w * .72 + (c.y1 - c.y0) / 2 + Math.min(c.r, 16), n, ks, mid && r.sm ? [r.sm, ni - r.sm] : mid); m.tris = n / 3; m.seen = true; m.fk = this.snap ? 1 : 0;
      if (m.dai9) { const g = m.geometry; m.customDepthMaterial = K.dm; m.onBeforeShadow = () => g.setDrawRange(...ks); m.onAfterShadow = () => g.setDrawRange(0, n); m.onAfterRender = () => { if (m.cut) { m.cut = 0; g.setDrawRange(0, n); } }; m.onBeforeRender = () => { if (!m.seen) { m.cut = 1; g.setDrawRange(0, 0); } /* 背中側：影だけ */ }; if (mid) { const r9 = r.sm, q = m.twin = K._oku(new THREE.Mesh(g, K.mm)); if (r.sm) { q.onBeforeRender = () => g.setDrawRange(r9, ni - r9); q.onAfterRender = () => g.setDrawRange(0, n); } this.mid.add(q); } }
      this.W.scene.add(m);
    }
    if (was) { if (this.snap) this.kill(was); else { was.fk = -1e-3; was.c = c; this.old.push(was); } } if (!this.verT || performance.now() - this.verT > 900) { this.verT = performance.now(); this.ver++; } else this.late = 1;
  }
  // 溶かす途中の材質は、一つの形に一つ。同じ材質を続けて描くと three は値を送り直さないので、分け合うと、消える形と現れる形が同じ網点になり、家ごと透けて見える（2026-12-24 まで、そうなっていた）
  fadeOf(m) { const f = m.fm ??= this.fs.pop() ?? kitMat({ cell: 1, fade: 1 }); f.fd.value = m.fk; return f; }
  clear(m) { if (m.fm) { this.fs.push(m.fm); m.fm = null; } return true; }
  kill(m) { this.clear(m); m.removeFromParent(); m.twin?.removeFromParent(); this.W.oki9.suteru(m); }
  drop(c) { c.gh = null; c.sq = null; c.kh9 = 0; if (c.mesh) { this.kill(c.mesh); c.mesh = null; } c.lod = -1; c.sig = 0; }
  // 見通しの筒（engine.js の HERO）に触れる物がある束だけ、抜ける材質にする。全部を抜ける材質にすると、隠れた面を先に捨てる端末の働きが止まる
  hits(c, p) {
    if (performance.now() - (c.nr ?? -1e9) < 350) return true; // カメラのすぐ前の柱や枝（world.js の _hidden）
    if (!heroHit(p, c.x + c.w / 2, (c.y0 + c.y1) / 2, c.z + c.w / 2, c.w * .72 + (c.y1 - c.y0) / 2)) return false; const n = performance.now(); if (n - (c.ht ?? 0) < 60) return c.hh; c.ht = n; const T = this.W.tiles, K = this.W.idx.kit, m = T.mat;
    for (const b of c.B) { const r = K[T.kinds[b.k]]?.r ?? 1.5; for (let i = b.a, o = i * 16; i < b.end; i++, o += 16) if (heroHit(p, c.t.x + m[o + 12], m[o + 13], c.t.z + m[o + 14], r * Math.hypot(m[o], m[o + 1], m[o + 2]))) return c.hh = true; } return c.hh = false;
  }
  // 映す区画を選ぶ（描く直前）。新しい形は網点で現れ、古い形は同じ網点の裏で消える
  see(fr, p, dt) {
    if (this.late && performance.now() - this.verT > 900) { this.late = 0; this.verT = performance.now(); this.ver++; } let n = 0, tr = 0; const s = this.sp, one = (m, c) => {
      const e = Math.min(c.r, 16), sh = c.d < 27; s.min.set(c.x - e, c.y0, c.z - e); s.max.set(c.x + c.w + e, c.y1, c.z + c.w + e); let v = !(this.one && c.t.far?.k >= 1) && !(c.occ && !sh) && fr.intersectsBox(s) && !this.W.R.mie?.hako(s.min.x, s.min.y, s.min.z, s.max.x, s.max.y, s.max.z) /* 手前の物に丸ごと隠れている（mienai.js） */; // 縦に長い区画が多いので、球でなく箱で見る
      if (v && this.one === 2) { const X = Math.max(p.x - c.x, c.x + c.w - p.x), Z = Math.max(p.z - c.z, c.z + c.w - p.z); v = Math.hypot(X, Z) > 200; } // 32m の束だけで足りる所では描かない
      if (this.one === 2) c.show = v && m.fk >= 1; else if (v && !this.one && c.d > 124 && (c.q ??= c.t.cells3?.find(q => c.x >= q.x && c.x < q.x + 128 && c.z >= q.z && c.z < q.z + 128) ?? 0) && c.q.mesh && c.q.show) v = false; // 大きい束が同じ物を描いている
      const kt = this.W.kt9, ks = sh && !(this.one && c.t.far?.k >= 1); m.seen = v; if (kt && ks && !c.kh9 && m.oki9?.ks[1]) { c.kh9 = 1; kt.yogosu(m.c9.x, m.c9.y, m.c9.z, m.r9); } /* 影の溜めが描いた後に届いた束 */ if (v) { n++; tr += m.tris; } if (m.oki9) { m.oki9.kg = ks; m.visible = v && !(m.fk >= 1 && (m.material === this.mat || m.material === this.matT) && oki.kaku(m, c.d)); } else { m.visible = v || ks; m.castShadow = sh; } };
    const oki = this.W.oki9; if (!this.one) oki?.hajime(p); /* 描く順：束（one 0）→ 一つずつ → 中くらい（one 2） */
    for (const c of this.near) { const m = c.mesh; if (!m) continue; if (c.oya ? !c.oya.deru : c.bu && c.deru) { m.seen = m.visible = false; if (m.oki9) m.oki9.kg = false; continue; } if (!this.warm) { this.warm = 1; m.fk = .99 - dt * 3; } if (m.fk < 1) m.fk = Math.min(1, m.fk + dt * 3); m.material = m.fk < 1 ? this.fadeOf(m) : this.clear(m) && this.hits(c, p) ? this.hero : m.tsu9 ? this.matT : this.mat; one(m, c); }
    this.old = this.old.filter(m => { m.fk -= dt * 3; if (m.fk <= -1) { this.kill(m); return false; } m.material = this.fadeOf(m); one(m, m.c); return true; }); if (this.one === 2) oki?.owari(); this.n = n; this.tris = tr;
  }
  // 移動や起動の前に、近くを全部作り終える
  async settle(p) { this.snap = 1; const t0 = performance.now(); while (performance.now() - t0 < 12000) { this.lt = undefined; const q = this.tick(p, 0, 1); if (!q && !this.done.length) break; await new Promise(r => setTimeout(r, 4)); } this.snap = 0; }
}
// 崖に貼った岩の当たり。人の周り 40m の 32m 四方ごとに、見えている形から箱と歩ける面を作る（rock.js）。形が届くまでは待ち、届いたら作る
const RN = CELL / STEP, NEAR = 40, OFF = 78;
export class Rocks {
  constructor(W) { this.W = W; this.m = new Map(); this.busy = 0; this.by = new Map(); this.n = 0; this.got = []; const G = W.tiles; for (const T of G.tiles) for (const b of T.B) if (SHELL.test(G.kinds[b.k])) for (let i = b.a; i < b.end; i++) { if (!(G.fl[i] & 2)) continue; const m = G.mat, o = i * 16, x = T.x + m[o + 12], z = T.z + m[o + 14], r = Math.hypot(m[o], m[o + 1], m[o + 2]) * ((W.idx.kit[G.kinds[b.k]]?.r ?? 8) + 4); for (let v = Math.floor((z - r) / CELL); v <= Math.floor((z + r) / CELL); v++) for (let u = Math.floor((x - r) / CELL); u <= Math.floor((x + r) / CELL); u++) { const k = v * 4096 + u; let L = this.by.get(k); if (!L) this.by.set(k, L = []); L.push(i, T.x, T.z); } } }
  tick(p, all) {
    if (this.got.length) this.put(all ? 1e9 : 160);
    if (!all && this.lt && Math.hypot(p.x - this.lt.x, p.z - this.lt.z) < 3 && !this.late) return 0; this.lt = { x: p.x, z: p.z }; this.late = 0; let left = 0; const d = (u, v) => Math.hypot(Math.max(u * CELL - p.x, 0, p.x - u * CELL - CELL), Math.max(v * CELL - p.z, 0, p.z - v * CELL - CELL));
    for (const [k, e] of this.m) if (d(e.u, e.v) > OFF) { this.W.grid.drop(e.keys, e); this.n -= e.n; this.m.delete(k); }
    const Q = []; for (let v = Math.floor((p.z - NEAR) / CELL); v <= Math.floor((p.z + NEAR) / CELL); v++) for (let u = Math.floor((p.x - NEAR) / CELL); u <= Math.floor((p.x + NEAR) / CELL); u++) { const k = v * 4096 + u; if (this.by.has(k) && !this.m.has(k) && d(u, v) < NEAR) Q.push([d(u, v), k, u, v]); } Q.sort((a, b) => a[0] - b[0]);
    for (const [, k, u, v] of Q) { left++; if (this.busy >= (all ? 8 : 2)) { this.late = 1; continue; } if (this.build(k, u, v) === 0) left--; /* 部品がまだ無い岩は、届いた後に作る。ここで残りに数えると、幕が 6 秒の打ち切りまで待つ */ } return left + this.busy + this.got.length;
  }
  build(k, u, v) {
    const W = this.W, G = W.tiles, L = this.by.get(k), n = L.length / 3, mats = new Float32Array(n * 16), parts = [], X = u * CELL, Z = v * CELL; for (let q = 0; q < n; q++) { const i = L[q * 3]; parts.push(G.kinds[G.kd[i]]); if (!W.env[parts[q]]) { this.late = 1; return 0; } mats.set(G.mat.subarray(i * 16, i * 16 + 16), q * 16); mats[q * 16 + 12] += L[q * 3 + 1] - X; mats[q * 16 + 14] += L[q * 3 + 2] - Z; }
    const h = new Float32Array(RN * RN); for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) h[j * RN + i] = W.raw(X + (i + .5) * STEP, Z + (j + .5) * STEP); const e = { u, v, keys: [], n: 0 }; this.m.set(k, e); this.busy++;
    geoJob({ parts, mats, n: RN, h }, [mats.buffer, h.buffer]).then(r => { this.busy--; if (this.m.get(k) !== e) return; if (r.err) { this.m.delete(k); this.late = 1; return; } this.got.push([e, X, Z, r.b, 0]); });
  }
  // その場所の r m 以内の岩の当たりに要る部品（種類の番号）。幕を上げる前に、必ずそろえる
  need(x, z, r) { const S = new Set(), G = this.W.tiles; for (let v = Math.floor((z - r) / CELL); v <= Math.floor((z + r) / CELL); v++) for (let u = Math.floor((x - r) / CELL); u <= Math.floor((x + r) / CELL); u++) { const L = this.by.get(v * 4096 + u); if (L) for (let q = 0; q < L.length; q += 3) S.add(G.kd[L[q]]); } return S; }
  // 届いた箱を格子へ。1コマに 160 個まで（一度に入れると、数ミリ秒の跳ねになる）
  put(most) {
    const W = this.W; while (this.got.length && most > 0) { const q = this.got[0], [e, X, Z, b] = q; if (this.m.get(e.v * 4096 + e.u) !== e) { this.got.shift(); continue; } let i = q[4]; for (; i < b.length && most > 0; i += 6, most--) { const x = X + b[i], z = Z + b[i + 1], w = b[i + 2], l = b[i + 3], R = Math.hypot(w, l), g = { x, z, w, l, c: 1, s: 0, own: e }; W.grid.add('c', { ...g, top: b[i + 5] - .05, bot: b[i + 4], R2: (R + 2) ** 2, rock: 1 }, R, e.keys); W.grid.add('p', { ...g, y0: b[i + 5], y1: b[i + 5] }, R, e.keys); e.n++; this.n++; } q[4] = i; if (i >= b.length) this.got.shift(); }
  }
}
