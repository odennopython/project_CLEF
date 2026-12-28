// 世界のデータの受け取りと、近くだけを「生きた」状態にする区画（256m）。
// 実測で全域の置き物が約0.4MBしかないため、通信で流すのではなく最初に全部受け取り、当たり判定だけを近くで組み立てる
import { orosu } from './orosu.js';
import { THREE, compOK, FIRST } from './engine.js';
import { ATARI } from './atari.js';
// 見た目の形から作った当たりの直しを、部品の表に一度だけ重ねる
const naosu9 = (d, q) => { d.at9 = 1; if (!q) return; d.col = (d.col ?? []).map(c => ({ ...c })); for (const [i, x, z, w, l] of q.t ?? []) if (d.col[i]) Object.assign(d.col[i], { x, z, w, l }); for (const [x, z, w, l, h] of q.a ?? []) d.col.push({ x, z, w, l, h, b: -3, m9: 1 }); };
export const TILE = 256, HALF = 2560, NT = 20, CELL = 8;
export async function loadWorld(base = 'assets/world/') {
  let p = null; try { p = JSON.parse(localStorage.getItem('choso.v2'))?.at; } catch { } const at0 = p?.length > 2 ? [p[0], p[2]] : null; // 前にいた所。無ければ始まりの拠点（lo.bin の頭にも書いてある）
  let w = new Worker(new URL('./stream-worker.js' + FIRST, import.meta.url)), me = null, left = null; const abs = new URL(base, location.href).href;
  const [idx, d] = await Promise.all([fetch(base + 'index.json').then(r => { if (!r.ok) throw Error('世界の索引'); return r.json(); }), new Promise((ok, ng) => { let far, farF, eco, gi, d1 = null; const later = { eco: new Promise(r => eco = r), gi: new Promise(r => gi = r) }, link = () => ({ ...later, // 約束は、ここでは名を付けて持たない。持つと、届いた大きな配列（遠景 30MB・焼いた光 16MB）が、下の口が生きている間ずっと残る
      /* 遠景：16区画ずつ f へ渡し、f が済んだら次を頼む */ far: f => { farF = f; return new Promise(r => { far = r; w.postMessage({ go: 1 }); }); },
      ack: () => w?.postMessage({ ack: 1 }),
      /* 全体の本物を届け始める（遠景の後）。世界を組んで膨らんだ一つ目の裏方は閉じ、新しい裏方で作る。真：届けきった */ whole: () => new Promise(r => { const v = new Worker(new URL('./stream-worker.js' + FIRST, import.meta.url), { name: 'ato' }); w?.terminate(); w = v; const end = ok => { v.terminate(); if (w === v) w = null; r(ok); }; v.onmessage = ({ data: e }) => { if (e.all) d1.all?.(e); else if ('end' in e) end(e.ok); }; v.onerror = e => { console.warn('世界の本物', e.message ?? ''); end(0); }; v.postMessage({ all: 1, base: abs }); }),
      at: (x, z) => { me = [x, z]; w?.postMessage({ at: me }); },
      /* 焼いた光の残り（遠い区画）を届け始める。10区画ごとに裏方を作り直す */ rest: async () => { while (left?.length) { const v = new Worker(new URL('./stream-worker.js' + FIRST, import.meta.url), { name: 'ato' }); w?.terminate(); w = v; await new Promise(r => { v.onmessage = ({ data: e }) => { if (e.gp) d1.part?.(e); else if ('end' in e) { left = e.left; r(); } }; v.onerror = () => { left = null; r(); }; v.postMessage({ at: me }); v.postMessage({ rest: left, base: abs }); }); v.terminate(); if (w === v) w = null; } } });
    w.onmessage = ({ data: e }) => { if ('eco' in e) { eco?.(e.eco ? e : null); eco = null; } else if ('gi' in e) { if (e.err2) console.warn('焼いた光が読めない', e.err2); left = e.left ?? null; gi?.(e.gi); gi = null; /* 決める口も約束を握っているので、手放す */ } else if (e.gp) d1?.part?.(e); else if ('hg' in e) { if (!e.hg) { farF = null; far?.(); } else Promise.resolve(farF?.(e.hg)).catch(x => console.warn('遠景の区画', x.message)).then(() => w?.postMessage({ next: 1 })); } else if ('end' in e) { w.terminate(); w = null; } else if (e.err) { w.terminate(); far?.(); eco?.(null); gi?.(null); ng(Error(e.err)); } else { ok(d1 = Object.assign(e, link())); later.eco = later.gi = null; } }; w.onerror = e => ng(Error('世界の展開 ' + (e.message ?? ''))); w.postMessage({ base: abs, comp: compOK(), me: at0 }); (async () => { const N = globalThis.NET, L = await N?.list?.(/^assets\/world\/(lo|region|inst2|fine|gi_lo|gi\/|q\/)/) ?? []; w.postMessage({ names: L.map(k => k.slice(7)) }); for (const k of L) N.take(k).then(b => w.postMessage({ by: k.slice(7), b }, b ? [b] : [])); })(); })]);
  // 始まる所：前にいた所、無ければ始まりの拠点。焼いた光は、その周りから届く
  const s = idx.sites?.find(q => q.start); d.at(...(at0 ? at0 : s ? [s.x + s.start.x, s.z + s.start.z] : idx.origin)); return Object.assign(d, { idx });
}
// 当たりと歩ける面を 8m の格子に入れる。区画ごとにまとめて消せる
export class Grid {
  constructor() { this.m = new Map(); }
  at(x, z) { return this.m.get(Math.floor((z + 4096) / CELL) * 1024 + Math.floor((x + 4096) / CELL)); }
  add(kind, o, r, tag) { const g = 1.25, x0 = Math.floor((o.x - r - g + 4096) / CELL), x1 = Math.floor((o.x + r + g + 4096) / CELL), z0 = Math.floor((o.z - r - g + 4096) / CELL), z1 = Math.floor((o.z + r + g + 4096) / CELL); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const k = j * 1024 + i; let c = this.m.get(k); if (!c) this.m.set(k, c = { c: [], p: [] }); c[kind].push(o); tag?.push(k); } return o; }
  drop(keys, own) { for (const k of new Set(keys)) { const c = this.m.get(k); if (!c) continue; c.c = c.c.filter(o => o.own !== own); c.p = c.p.filter(o => o.own !== own); if (!c.c.length && !c.p.length) this.m.delete(k); } }
}
// 人の周りの正方形（±R）へ敷き詰めた物（草・落とし物）。種を 7×7 のます目に分け、視界に入るますの分だけを GPU へ送る
export class Field {
  // grow(x, z, 半径)：そのますに一つでも生える所があるか。世界のどのますかで覚えておく
  constructor(at, R, B = 7, grow = null) { this.grow = grow; this.gm = new Map(); this.at = at; this.R = R; this.B = B; const s = at.array, n = this.n = s.length / 4, L = Array.from({ length: B * B }, () => []); for (let i = 0; i < n; i++) L[Math.min(B - 1, s[i * 4 + 1] * B | 0) * B + Math.min(B - 1, s[i * 4] * B | 0)].push(i); const q = this.src = new Float32Array(n * 4); this.off = [0]; let o = 0; for (const l of L) { for (const i of l) q.set(s.subarray(i * 4, i * 4 + 4), o++ * 4); this.off.push(o); } at.setUsage(THREE.DynamicDrawUsage); this.sp = new THREE.Sphere(); this.key = ''; }
  see(fr, p, y) { const { R, B, sp, off } = this, w = 2 * R, V = []; sp.radius = R / B * 1.45 + 1.6; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const wr = (u, c) => { let d = ((u + .5) / B - .5) * w - c + R; d -= Math.floor(d / w) * w; return d - R; }, dx = wr(i, p.x), dz = wr(j, p.z); if (Math.hypot(dx, dz) > R + sp.radius) continue; let ok = 0; for (const ax of Math.abs(dx) > R - R / B ? [dx, dx - Math.sign(dx) * w] : [dx]) for (const az of Math.abs(dz) > R - R / B ? [dz, dz - Math.sign(dz) * w] : [dz]) { sp.center.set(p.x + ax, y(p.x + ax, p.z + az) + .5, p.z + az); if (!ok && fr.intersectsSphere(sp)) { if (this.grow) { const X = Math.round(sp.center.x * 4), Z = Math.round(sp.center.z * 4), q = X * 40000 + Z; let g = this.gm.get(q); if (g === undefined) { if (this.gm.size > 900) this.gm.clear(); this.gm.set(q, g = this.grow(sp.center.x, sp.center.z, R / B)); } if (!g) continue; } ok = 1; } } if (ok) V.push(j * B + i); }
    const k = V.join(); if (k === this.key) return this.c; this.key = k; let o = 0; const d = this.at.array; for (const b of V) { d.set(this.src.subarray(off[b] * 4, off[b + 1] * 4), o * 4); o += off[b + 1] - off[b]; } this.at.clearUpdateRanges(); this.at.addUpdateRange(0, o * 4); this.at.needsUpdate = true; return this.c = o; }
}
// 聖堂の板戸2枚は、内側へ開いたまま（表の釘と帯が通り道を向く）。置き場所の一覧の向きに依らず、ここで決める。足の下は 2.3m の段なので、当たりは戸の裾から上だけ
export const HIRAKU = { iwa_tobira_l: 1.63, iwa_tobira_r: -1.63 };
// 後から足した鐘（id が kane_）の枠。一つ 20B の並びを、その区画の終わりへ足す
function waku(inst, idx) {
  const K = idx.kinds.indexOf('shrine'), L = K < 0 ? [] : idx.bells.filter(b => b.id.startsWith('kane_')), n = NT * NT; if (!L.length) return inst; const o = new Uint32Array(inst, 0, n + 1), h = o.byteLength, B = new Uint8Array(inst), O = new Uint8Array(inst.byteLength + L.length * 20), P = new Uint32Array(O.buffer, 0, n + 1), dv = new DataView(O.buffer), M = new Map(); for (const b of L) { const t = Math.floor((b.z + HALF) / TILE) * NT + Math.floor((b.x + HALF) / TILE); (M.get(t) ?? M.set(t, []).get(t)).push(b); }
  let p = h; for (let t = 0; t < n; t++) { P[t] = (p - h) / 20; const q = B.subarray(h + o[t] * 20, h + o[t + 1] * 20); O.set(q, p); p += q.length; for (const b of M.get(t) ?? []) { const x = b.x + HALF - (t % NT) * TILE, z = b.z + HALF - (t / NT | 0) * TILE; dv.setUint16(p, x / TILE * 65535, true); dv.setUint16(p + 2, z / TILE * 65535, true); dv.setUint16(p + 4, (b.y - idx.yb) / idx.yr * 65535, true); dv.setUint16(p + 6, 8192, true); dv.setInt16(p + 10, Math.sin(b.a / 2) * 32767, true); dv.setInt16(p + 14, Math.cos(b.a / 2) * 32767, true); dv.setUint16(p + 16, K, true); p += 20; } } P[n] = (p - h) / 20; return O.buffer;
}
export class Tiles {
  constructor(data, grid) {
    const { idx } = data, inst = data.inst = waku(data.inst, idx); this.idx = idx; this.grid = grid; this.kit = idx.kit; this.live = new Map(); for (const n in HIRAKU) for (const c of idx.kit[n]?.col ?? []) c.b = 0; for (const n of ['timber_grey', 'timber_tar', 'timber', 'bronze']) if (idx.materials[n]) idx.materials['tobira_' + n] = { ...idx.materials[n], toki: 1 }; const off = this.off = new Uint32Array(inst, 0, NT * NT + 1), n = this.n = off[NT * NT], dv = new DataView(inst, off.byteLength); this.kinds = idx.kinds; this.count = new Uint32Array(idx.kinds.length);
    const mat = this.mat = new Float32Array(n * 16), m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); this.kd = new Uint16Array(n); this.fl = new Uint8Array(n); this.tiles = [];
    for (let t = 0; t < NT * NT; t++) {
      const T = { t, x: (t % NT) * TILE - HALF, z: (t / NT | 0) * TILE - HALF, B: [], see: 0, y0: 1e9, y1: -1e9 }; this.tiles.push(T); let b = null;
      for (let i = off[t]; i < off[t + 1]; i++) {
        const o = i * 20, x = dv.getUint16(o, true) / 65535 * TILE, z = dv.getUint16(o + 2, true) / 65535 * TILE, y = dv.getUint16(o + 4, true) / 65535 * idx.yr + idx.yb + (data.lift ? data.lift(T.x + x, T.z + z, dv.getUint16(o + 16, true), dv.getUint16(o + 6, true) / 8192) : 0) - orosu(T.x + x, T.z + z, dv.getUint16(o + 16, true)), sc = dv.getUint16(o + 6, true) / 8192, k = dv.getUint16(o + 16, true), fl = dv.getUint8(o + 19); q.set(dv.getInt16(o + 8, true), dv.getInt16(o + 10, true), dv.getInt16(o + 12, true), dv.getInt16(o + 14, true)).normalize(); const hk = HIRAKU[idx.kinds[k]]; if (hk) q.set(0, Math.sin(hk / 2), 0, Math.cos(hk / 2)); m.compose(p.set(x, y, z), q, s.set(sc, sc, sc)); m.toArray(mat, i * 16); this.kd[i] = k; this.fl[i] = fl;
        this.count[k]++; const e = this.kit[this.kinds[k]] ?? {}, r = (e.r ?? 1.5) * sc, off2 = (e.cl ?? 1) * sc, cell = (z >> 5) * 8 + (x >> 5), tide = fl & 12;
        if (!b || b.k !== k || b.cell !== cell || b.tide !== tide || b.end !== i) { b = { k, cell, tide, a: i, end: i, r: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }; T.B.push(b); } b.end = i + 1; b.r = Math.max(b.r, r + off2); b.x0 = Math.min(b.x0, T.x + x); b.x1 = Math.max(b.x1, T.x + x); b.z0 = Math.min(b.z0, T.z + z); b.z1 = Math.max(b.z1, T.z + z); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); b.sz = Math.max(b.sz ?? 0, r);
      }
      for (const b of T.B) { b.x = (b.x0 + b.x1) / 2; b.y = (b.y0 + b.y1) / 2; b.z = (b.z0 + b.z1) / 2; b.R = Math.hypot(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) / 2 + b.r; b.see = see(this.kinds[b.k], b.sz); T.see = Math.max(T.see, b.see); T.y0 = Math.min(T.y0, b.y0 - b.r); T.y1 = Math.max(T.y1, b.y1 + b.r); }
    }
  }
  // i 番目の置き物（行列から起こす。1個ずつの記録は持たない）
  at(i, t) { const o = i * 16, m = this.mat, s = Math.hypot(m[o], m[o + 1], m[o + 2]); return { x: (t % NT) * TILE - HALF + m[o + 12], y: m[o + 13], z: (t / NT | 0) * TILE - HALF + m[o + 14], s, k: this.kd[i], fl: this.fl[i], m: m.subarray(o, o + 12) }; }
  get rec() { const L = []; for (let t = 0; t < NT * NT; t++) for (let i = this.off[t]; i < this.off[t + 1]; i++) L.push(this.at(i, t)); return L; }
  // 当たりを組み立てる
  // 1つの区画を途中で区切れるようにして、1コマの時間を守る。終わるまで loaded は false
  wake(t, until) { let L = this.live.get(t); if (!L) this.live.set(t, L = { t, keys: [], i: this.off[t], ok: false }); const end = this.off[t + 1]; while (L.i < end) { for (let n = 0; n < 12 && L.i < end; n++) { const i = L.i++; if (!(this.fl[i] & 2)) { const r = this.at(i, t); this.solid(this.kinds[r.k], r, t, L.keys); } } if (performance.now() > until) break; } return L.ok = L.i >= end; }
  solid(name, r, own, keys) {
    const d = this.kit[name]; if (!d) return; if (!d.at9) naosu9(d, ATARI[name]); const nt = d.nt ??= NAT.test(name) ? 1 : 0 /* 野の岩や木。カメラは、小さい物では寄らない */, U = nt && (d.taba ??= d.col.map(q => { if (q.thin) return 0; let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const k of d.col) { if (k.thin || k !== q && (k.h ?? 9) < (q.h ?? 9) * .5) continue; const A = Math.abs(Math.cos(k.a ?? 0)), B = Math.abs(Math.sin(k.a ?? 0)), X = k.r ?? k.w * A + k.l * B, Z = k.r ?? k.w * B + k.l * A; a = Math.min(a, (k.x ?? 0) - X); b = Math.max(b, (k.x ?? 0) + X); e = Math.min(e, (k.z ?? 0) - Z); f = Math.max(f, (k.z ?? 0) + Z); } return Math.min(Math.max(b - a, f - e), Math.min(b - a, f - e) * 2); })) /* その板の高さの半分より上まである板を合わせた差し渡し（倒れた丸太のように細長い物は、短い方の二倍まで）。細い板の束（玄武岩・珊瑚・氷の柱）も、束の大きさで見る */, m = r.m, S = r.s, C = m[0] / S, D = m[8] / S, l = Math.hypot(C, D) || 1, c = C / l, s = D / l, tide = r.fl & 12;
    for (const [j, q] of d.col.entries()) { if (q.min && S < q.min) continue; if (q.m9 && this.michi?.(r.x, r.z)) continue; /* 道の上の物には、足さない（道をふさがない） */ const cx = (q.x ?? 0) * S, cz = (q.z ?? 0) * S, o = { x: r.x + cx * c + cz * s, z: r.z - cx * s + cz * c, top: r.y + (q.h ?? 9) * S, bot: r.y + (q.b ?? -3) * S, thin: q.thin, tide, own, n: name, nt: nt && !(d.col.length > 1 && U[j] * S >= 3.6) ? 1 : 0 }; let R; if (q.r) R = o.r = q.r * S; else { const a = q.a ?? 0, ca = Math.cos(a), sa = Math.sin(a); o.w = q.w * S; o.l = q.l * S; o.c = c * ca - s * sa; o.s = s * ca + c * sa; R = Math.hypot(o.w, o.l); o.R2 = (R + 2) ** 2; } this.grid.add('c', o, R, keys); }
    for (const q of d.plat ?? []) { const cx = (q.x ?? 0) * S, cz = (q.z ?? 0) * S, a = q.a ?? 0, ca = Math.cos(a), sa = Math.sin(a), o = { x: r.x + cx * c + cz * s, z: r.z - cx * s + cz * c, w: q.w * S, l: q.l * S, c: c * ca - s * sa, s: s * ca + c * sa, y0: r.y + q.y0 * S, y1: r.y + (q.y1 ?? q.y0) * S, tide, own, n: name, t: q.t }; this.grid.add('p', o, Math.hypot(o.w, o.l), keys); }
  }
  id(x, z) { const i = Math.floor((x + HALF) / TILE), j = Math.floor((z + HALF) / TILE); return i < 0 || j < 0 || i >= NT || j >= NT ? -1 : j * NT + i; }
  loaded(x, z) { const t = this.id(x, z); return t < 0 || !!this.live.get(t)?.ok; }
  // 近い順に起こし、離れたら畳む。1フレームの時間を超えたら次へ回す
  tick(x, z, vx = 0, vz = 0, ms = 1.2, R = 190) {
    const t0 = performance.now(), want = []; let out = 0; for (const T of this.tiles) { const dx = Math.max(T.x - x, 0, x - T.x - TILE), dz = Math.max(T.z - z, 0, z - T.z - TILE), d = Math.hypot(dx, dz); if (this.live.has(T.t)) { if (d > R + 110) { if (!out) { out = 1; const L = this.live.get(T.t); this.live.delete(T.t); this.grid.drop(L.keys, T.t); } continue; } /* 畳むのは1回に1つ。ただし残りの土地は必ず見る（ここで止めると、遠くへ渡った直後に「そろった」と答え、床も壁も無いまま始まる） */ if (this.live.get(T.t).ok) continue; } if (d < R) want.push([d - ((T.x + 128 - x) * vx + (T.z + 128 - z) * vz) * .01, T.t]); }
    if (!want.length) return 0; want.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, t] of want) { if (!this.wake(t, t0 + ms)) break; n++; if (performance.now() - t0 > ms) break; } return want.length - n;
  }
}
const NAT = /^(mangrove|willow|pine_dead|salt_pillar|basalt|slag|coral_[ab]|ice_spire|mangrove_b|willow_b|pine_dead_[bc]|salt_pillar_[bc]|coral_[ab]_b|ice_spire_b|grave|bones|(rock|boulder|slab|mossrock|greyrock|tree|log|stump|roots|branch)(_?[0-9a-z])?)$/;
export const see = (k, r) => NAT.test(k) ? Math.min(620, Math.max(48, r * 85)) : Math.min(6500, Math.max(55, r * 95));
