// 絵に音を付ける（docs/16「絵と音」）。土煙・しぶき・蹴り・輪・火花・欠片を描く口（FX と KZ）と、体の動き、仕掛けの噴き出しを見て、鳴らす物を決める。
//  描く側は音を知らなくてよい：新しい技が dust() を呼べば、足もとの材の音が鳴る。同じ時・同じ所で、もう似た音が鳴っていれば、粒だけを薄く足す
//  出来事はその場で鳴らさず、コマの終わりに一度に決める（絵を先に出す所と、音を先に出す所の両方があるため）
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
const GO = { // 絵の種類 → もう鳴っていれば重ねない音
  dust: /rockfall|slam|scuff|koka\/(keri|ochi|suberu|kuda|wa)|step\/land|work\/dig|gate_/, splash: /^water\/(?!drip|bubble)|wade|_mizu/, ashi: /^step\/(?!land)/, spark: /^guard|impact\/metal|haji_|uke_/ };
const NAGA = { steam: ['steam', 1], hot: ['hot', 1.1], fire: ['fire', 1], smoke: ['ash', .6], ash: ['ash', .9], wind: ['wind', .8], sand: ['sand', 1], snow: ['snow', 1], water: ['water', .9], gas: ['gas', 1.1], bubble: ['bubble', .8] }; // 塵・火の粉・霧は鳴らない
const TAI = { tetsu: 'metal', ki: 'wood', shio: 'stone', koori: 'stone', kara: 'stone' }; // 体の中身 → 刃の当たる音
const KI = /yaso|uro$|shigure|monk|haha|kagi|laundress|root|reed/, HITO = /^(axe|spear|elite|knight|archer|resident|mura_|soldier|icehusk|chamberknight|boss_(oldrek|salt|oto|kuro))/, KITOOL = { hammer: 1, mallet: 1, spade: 1, lantern: 1, bucket: 1 };
export class Hibiki {
  constructor(A, FX, KZ, mech, naka = f => f.metal ? 'tetsu' : 'niku') {
    this.A = A; this.mech = mech; this.ev = []; this.done = []; this.nari = []; this.wa = new WeakMap(); this.nv = new Map(); this.nt = 0;
    const W = (o, k, f) => { const g = o?.[k]; if (typeof g !== 'function') return 0; o[k] = function (...a) { const r = g.apply(this, a); try { f(...a); } catch (e) { if (!A.hbE) { A.hbE = 1; console.warn('絵の音', k, e); } } return r; }; return 1; };
    const dust = (p, n = 16, s = 1) => this.put('dust', p, n * s), splash = (p, n = 8, s = 1) => this.put('splash', p, n * s);
    if (!W(FX, 'dust', dust)) W(FX, 'burst', (p, n, sp, c) => { if (!c || c[0] > 1.5) return; c[0] === .20 && c[1] === .18 ? dust(p, n, sp / 3) : c[0] === .55 && c[2] === .62 && splash(p, n, sp / 2.2); }); // 前の粒の仕組みでは、色で見分ける
    W(FX, 'splash', splash); W(FX, 'keri', (p, a, k = 1) => this.put('ashi', p, k)); W(FX, 'wa', (p, r, sp, dt, dm) => this.ring(p, r, dm));
    let inn = 0; const hold = k => { const g = KZ?.[k]; if (typeof g === 'function') KZ[k] = function (...a) { inn++; try { return g.apply(this, a); } finally { inn--; } }; }; hold('hit'); hold('wall');
    W(KZ, 'spark', (p, n = 14) => p && this.put('spark', p, n)); W(KZ, 'wall', (p, d, k = 'ishi', n = 14) => this.put('kuda', p, n, k)); W(KZ, 'hit', (f, p, d, n, lv = 0) => { const k = naka(f); A.naka8 = { k, t: this.now() }; if (k !== 'niku') this.put('kuda', p, 14 + lv * 8, k); }); W(KZ, 'burst', (p, d, n, num, k) => { if (!inn && k && k !== 'niku') this.put('kuda', p, num, k); });
  }
  now() { return this.A.c?.currentTime ?? 0; }
  put(k, p, e, m) { if (this.ev.length < 40 && p) this.ev.push({ k, x: p.x, y: p.y, z: p.z, e, m }); }
  /** 鳴った音の控え（A.play から） */
  kita(n, o) { if (n.startsWith('foley') || n.startsWith('amb') || n.startsWith('breath')) return; const L = this.nari, t = this.now(), p = o?.p ?? this.A.P?.pos; if (!p) return; if (L.length > 40) L.splice(0, 20); L.push({ n, t: t + (o?.delay ?? 0), x: p.x, z: p.z }); }
  mae(re, e, dt = .13, r = 4) { const t = this.now(); for (let i = this.nari.length - 1; i >= 0; i--) { const q = this.nari[i]; if (Math.abs(t - q.t) < dt && hyp(q.x - e.x, q.z - e.z) < r && re.test(q.n)) return true; } return false; }
  /** 足もとの材：水があれば水。鉄の床は石で代える */
  zai(p) { if ((this.A.wDepth?.(p) ?? -9) > .04) return 'mizu'; const s = this.A.surf(p); return s === 'iron' ? 'stone' : s; }
  me(p) { const P = this.A.P?.pos; return P && hyp(p.x - P.x, p.z - P.z) < .7 && Math.abs(p.y - P.y) < 2.2; }
  /** 蹴り上げ：v 強さ 0..1.3。o: delay・dB・r・big */
  keri(p, v = 1, o = {}) { const A = this.A, q = p ?? A.P.pos, me = !p || this.me(p); return A.play('koka/keri_' + this.zai(q), { p: me ? null : { x: q.x, y: q.y, z: q.z }, self: me, dB: lerp(-13, 2, cl(v / 1.3)) + (o.dB ?? 0), r: o.r ?? 1.05 - .1 * cl(v), j: .08, pri: o.pri ?? (me ? 4 : 2), ref: o.big ? 9 : 3.5, max: o.big ? 60 : 30, occ: 0, late: .14, delay: o.delay, w: .8 }); }
  ochi(p, v = 1, S = 1, me = false, o = {}) { const A = this.A, big = S > 1.5; return A.play('koka/ochi_' + this.zai(p), { p: me ? null : { x: p.x, y: p.y, z: p.z }, self: me, dB: lerp(-7, 3, cl(v)) + (big ? 5 : 0) + (o.dB ?? 0), r: big ? .64 : 1.06 - .1 * S, j: .06, pri: o.pri ?? (me ? 7 : 5), ref: big ? 12 : 5, max: big ? 110 : 40, occ: 0, late: .14, w: 1 }); }
  /** コマの終わり：たまった絵の出来事を、まとめて音にする */
  owari(x, dt) {
    const A = this.A, t = this.now(), L = this.ev; this.x = x; let n = 0; if (L.length) { L.sort((a, b) => b.e - a.e);
      for (const e of L) { if (n > 5) break; if (this.done.some(q => q.k === e.k && t - q.t < .11 && hyp(q.x - e.x, q.z - e.z) < 1.6)) continue; this.done.push({ ...e, t }); n++; const p = { x: e.x, y: e.y, z: e.z };
        if (e.k === 'dust') { if (e.e < 1.2) continue; const s = cl(Math.log2(e.e / 2) / 5), h = this.mae(GO.dust, e); if (e.e < 14 && this.done.filter(q => q.k === 'dust' && t - q.t < .7 && hyp(q.x - e.x, q.z - e.z) < 6).length > 3) { if (t > (this.zT ?? 0)) { this.zT = t + 1.1; this.zuru(p, 3 + s * 3); } continue; } /* 走り続ける土煙は、一つずつでなく、長く擦る音に */ if (h && e.e < 14) continue; this.keri(p, .35 + s, { dB: h ? -7 : 0, r: lerp(1.06, .74, s), big: e.e > 18, pri: e.e >= 14 ? 8 : undefined }); if (e.e > 22 && !h) this.ochi(p, s * .6, 1.6, false, { dB: -6 }); }
        else if (e.k === 'splash') { if (this.mae(GO.splash, e)) continue; const s = cl(e.e / 30), me = this.me(p); A.play(e.e < 6 ? 'step/wet' : e.e < 22 ? 'koka/keri_mizu' : 'water/splash', { p: me ? null : p, self: me, dB: lerp(-7, 3, s), r: lerp(1.15, .8, s), pri: 3, ref: 4 + 5 * s, max: 34 + 40 * s, occ: 0, late: .14 }); }
        else if (e.k === 'ashi') { if (e.e < .9 && this.mae(GO.ashi, e, .12, 1.8)) continue; /* ふだんの足は、材ごとの足音が鳴っている */ this.keri(p, e.e); }
        else if (e.k === 'spark') A.play('koka/hibana', { p, dB: lerp(-6, 6, cl(e.e / 30)), pri: e.e >= 14 ? 8 : e.e >= 6 ? 7 : 3, ref: 3.5, max: e.e >= 6 ? 36 : 24, occ: 0, j: .1, late: .12, delay: .015 });
        else if (e.k === 'kuda') A.play('koka/kuda_' + e.m, { p, dB: lerp(-7, 1, cl(e.e / 30)), pri: 4, ref: 4, max: 32, occ: 0, j: .09, late: .12, delay: .01 }); }
      L.length = 0; if (this.done.length > 24) this.done.splice(0, 12); }
    for (const f of x.foes) this.suberu(f, t); if ((this.nt += dt) > .15) { this.nt = 0; this.naga(t); }
  }
  // 広がる輪：出た時に低く唸り、足もとを抜ける時に風が通る。傷つけない小さな輪は鳴らさない
  ring(p, r, dm) { let q = this.wa.get(p); if (!q) this.wa.set(p, q = { r0: r }); const A = this.A; if (!q.a && r > (dm ? .7 : 4.5)) { q.a = 1; A.play('koka/wa', { p, dB: dm ? 3 : -6, r: dm ? 1 : 1.25, pri: 6, ref: 10, max: 90, occ: 0, late: .2 }); } if (dm && !q.b && A.P) { const d = hyp(A.P.pos.x - p.x, A.P.pos.z - p.z); if (d < 1) q.b = 1; else if (r >= d - .4) { q.b = 1; const k = .8 / d; A.play('koka/wa_by', { p: { x: A.P.pos.x + (p.x - A.P.pos.x) * k, y: A.P.pos.y, z: A.P.pos.z + (p.z - A.P.pos.z) * k }, dB: 2, pri: 7, ref: 5, occ: 0, late: .1 }); } } }
  // 体：胸が落ちて止まった瞬間。低ければ倒れた音、半ばなら膝の音。動きの名を知らなくても、どの骨組みでも鳴る
  karada(f, a, c, me) {
    const A = this.A, W = A.W, S = f.sc ?? 1, g = W?.ground?.(c.x, c.z, c.y); if (g === undefined || f.under) return; const h = c.y - g, vy = a.cv[1]; if (me && (f.cl || f.gl || f.swim || f.inAir) || !me && f.air) { a.hbF = 0; return; } if (!f.dead && !a.hbD) a.hbH = Math.max((a.hbH ?? h) * .9995, h); const u = h / (a.hbH || h || 1), cn = f.cn ?? '', t = this.now();
    if (vy < (f.dead ? -.5 : -.85) * Math.sqrt(S)) a.hbF = Math.max(a.hbF ?? 0, -vy); else if (a.hbF && vy > -.3 * a.hbF) {
      const v = a.hbF; a.hbF = 0; if (t - (a.hbT ?? -9) < .22 || me && /^(roll|back|hc)/.test(cn)) return; const down = f.dead || f.open || f.c?.open || /stag|down|hurt|break|crack|die|kneel|lay|wall/.test(cn); if (!down) return; const p = { x: c.x, y: g + .1, z: c.z };
      if (u < (f.dead ? .46 : .38)) { a.hbT = t; this.ochi(p, v / 3.6 / Math.sqrt(S), S, me, { dB: a.hbO && t - a.hbO < 1.5 ? -6 : 0, pri: f.dead && !(a.hbO && t - a.hbO < 1.5) ? 9 : undefined }); a.hbO = t; if (f.metal || me) A.play('foley/plate_big', { p: me ? null : p, self: me, dB: 5, r: S > 1.5 ? .7 : 1, pri: 4, ref: S > 1.5 ? 10 : 4, occ: 0, delay: .02 }); }
      else if (u < .72) { a.hbT = t; const m = this.zai(p); A.play(/wood|stone|gravel/.test(m) ? 'koka/hiza_hard' : 'koka/hiza_soft', { p: me ? null : p, self: me, dB: lerp(-4, 3, cl(v / 3)) + (S > 1.5 ? 7 : 0), r: S > 1.5 ? .66 : 1, j: .06, pri: 5, ref: S > 1.5 ? 12 : 4, max: S > 1.5 ? 100 : 32, occ: 0, late: .14 }); this.keri(p, .5, { r: S > 1.5 ? .7 : 1, dB: -3, big: S > 1.5 }); if (f.metal) A.play('foley/plate', { p, dB: 6, r: S > 1.5 ? .7 : 1, ref: 6, pri: 3, occ: 0 }); } }
  }
  zuru(p, v) { const m = this.zai(p); return this.A.play('koka/suberu_' + ({ stone: 'stone', gravel: 'stone', wood: 'wood', snow: 'snow' }[m] ?? 'sand'), { p, dB: lerp(-5, 5, cl(v / 6)), r: lerp(.9, 1.15, cl(v / 7)), pri: 4, ref: 5, max: 45, occ: 0, late: .3 }); }
  // 坂を滑り落ちる・押されて滑る
  suberu(f, t) { const s = f.sb, A = this.A; if (s?.v > 1) { if (t > (f.hbS ?? 0)) { f.hbS = t + 1.02; this.zuru(f.pos, s.v); } } const q = f.pushed, l = q ? hyp(q.x, q.z) : 0; if (l > .3 && !(f.hbP > .3)) this.keri(f.pos, cl(l * .7, .5, 1.3), { big: (f.sc ?? 1) > 1.5, r: (f.sc ?? 1) > 1.5 ? .72 : .95 }); f.hbP = l; }
  // 噴き出し：近い三つだけを、吹いている間だけ
  naga(t) {
    const A = this.A, P = A.P?.pos, L = this.mech?.() ?? [], C = []; if (!P) return; for (const M of L) if (M.pl && hyp(M.x - P.x, M.z - P.z) < 42 + (M.r ?? 0)) for (const q of M.pl) { const K = NAGA[q.kind], k = q.u?.k?.value ?? 0; if (!K) continue; const up = k > .5 && (q.hb ?? 0) < .15 && q.hb !== undefined; q.hb = k < .15 ? k : up ? 1 : q.hb ?? 1; if (k < .22) continue; const dx = P.x - M.x, dz = P.z - M.z, d0 = hyp(dx, dz) || 1, R = Math.min(d0, (M.r || Math.min(M.w, M.l) || 0) * .8), p = { x: M.x + dx / d0 * R, y: M.y + (q.position?.y ?? 0) + .8, z: M.z + dz / d0 * R }, d = hyp(P.x - p.x, P.y - p.y, P.z - p.z); if (d > 38) continue; if (up && /steam|hot|water|fire/.test(q.kind)) A.play('koka/jet', { p, dB: this.mae(/steam|fire|wave/, p, .3, 6) ? -5 : 0, r: q.kind === 'hot' ? .8 : 1, pri: 6, ref: 7, max: 60, occ: 0, late: .2 }); C.push({ q, p, n: 'naga/' + K[0], v: K[1] * cl(k), s: K[1] * k / (3 + d) }); }
    C.sort((a, b) => b.s - a.s); const on = new Set(), kn = {}; for (const c of C) { if (on.size >= 3) break; if ((kn[c.n] = (kn[c.n] ?? 0) + 1) > 1) continue; on.add(c.q); let e = this.nv.get(c.q); if (!e) this.nv.set(c.q, e = { t: 0 }); if (t >= e.t) { const r = A.play(c.n, { p: c.p, v: c.v, pri: 3.5, ref: 4.5, max: 40, occ: 1, j: .03, w: .7 }); e.t = t + (r ? 2.33 : .3); e.r = r; } }
    for (const [q, e] of this.nv) if (!on.has(q)) { e.r?.a.gain.setTargetAtTime(0, t, .22); this.nv.delete(q); }
  }
  /** いま打ってきた相手：武器の材と重さ。弾き・受けの音を選ぶ */
  aite() { const P = this.A.P?.pos; let b = null, m = 8; for (const f of this.x?.foes ?? []) { const c = f.c, h = c?.hit; if (!h || f.dead || f.t < h[0] - .15 || f.t > (c.hit2?.[1] ?? h[1]) + .2) continue; const d = hyp(f.pos.x - P.x, f.pos.z - P.z) - (f.r ?? .4); if (d < m) { m = d; b = f; } } if (!b) return null; const k = b.kind ?? '', h = b.c.hit; return { f: b, tsuyo: !!b.boss || (b.sc ?? 1) > 1.5 || (h[3] ?? 0) >= 45, m: b.tool !== undefined ? KITOOL[b.tool] ? 'ki' : 'tetsu' : KI.test(k) ? 'ki' : HITO.test(k) ? 'tetsu' : 'kara' }; }
  /** 当てた体の中身から、当たりの素材を選ぶ（A.hit から。同じコマの KZ.hit が先に呼ばれている） */
  taiZai(m) { const q = this.A.naka8; return q && this.now() - q.t < .03 ? TAI[q.k] ?? 'flesh' : m; }
}
