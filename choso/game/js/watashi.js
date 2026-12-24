// 渡し銭（docs/38 決め3）：鐘に一度だけ残響を沈めると、その土地の一つが、その場で変わる。変わる物は、鐘ごとに違う。
// 見た目の変化は ato.js の種（灯・霧・水の筋・現れる物）を使い、その場でしか無い働き（汲む井戸・敵を向く案山子・流れ着く物・滝）だけをここに書く
// S.watashi[鐘] = 沈めた時刻。x, z は、鐘からの位置
import { THREE } from './engine.js';
const { sin, cos, min, max, atan2, hypot } = Math, lin = (x, a, b) => min(1, max(0, (x - a) / (b - a)));
/** na 板の見出し、kiki 変わる物、ne 値、me 沈めた時に一度だけ見る所 */
export const WATASHI = {
  shio_bell_fork: { ne: 6000, na: '社の灯', kiki: '舳先に灯がともり、貝の風鈴が鳴る。灯は、原の南からも見える', me: [3, -8],
    ato: [{ k: 'hi', do: 'on', c: [1.25, .74, .34], add: [[7.6, -8, 7.4, 30], [-3.6, -4.2, 3.0, 10], [3.4, -4.4, 2.1, 7]] }, { k: 'mono', add: [{ m: 'wind_chimes_shell', x: 3.4, z: -4.6, a: .5 }, { m: 'wind_chimes_shell', x: -.6, z: -7.4, a: .2 }, { m: 'wind_chimes_shell', x: 7.2, z: -2.6, a: 1.0 }] }, { k: 'hikari', c: [1, .74, .42], add: [{ x: 7.6, z: -8, y0: 6, y1: 46, w: 5, tooi: 1 }] }, { k: 'oto', add: [{ x: 3.4, z: -4.6, y: 1.8, play: [['nushi/zeni', 1.7], ['nushi/zeni', 2.1], ['nushi/zeni', 1.5]], every: [1.2, 4.5], r: 34, dB: -13, ref: 3 }] }] },
  shio_bell_well: { ne: 6000, na: '真水の井戸', kiki: '井戸が湧き、草が広がる。休むたび、瓶を一本余分に汲める', me: [-9, -3],
    ato: [{ k: 'inochi', add: [{ k: 'flow', x: 0, z: 0, pts: [[-4.2, 2.0], [-4.4, -.8], [-2.8, -3.2], [.6, -4.0], [4.4, -2.2], [8, -1.2], [12, -.8], [14, -.7]], w: 1.4, deep: .1 }] }, { k: 'oto', add: [{ x: -3.2, z: 3.4, y: .6, play: [['water/bubble', 1.2], ['water/drip', .9]], every: [.6, 2.2], r: 22, dB: -6, ref: 3 }] }], ido: [-3.2, 3.4] },
  ashi_bell3: { ne: 20000, na: '霧の底', kiki: 'この辺りの霧が引いて日が差し、沈んでいた窪地が見える', me: [1.5, -14],
    ato: [{ k: 'kiri', v: .06, R: 95 }, { k: 'hikari', add: [{ x: 2, z: -13.5, y0: -1.6, y1: 15, w: 2.6, hi: 1 }, { x: -3.4, z: -17, y0: -1.8, y1: 17, w: 1.7, hi: 1 }, { x: 7.5, z: -19, y0: -1.6, y1: 18, w: 2.1, hi: 1 }] }], mono: [{ id: 'watashi_kiri_1', kind: 'flask', name: '杯の欠片', text: '霧の下で、口を上に向けて待っていた。', x: 2, z: -13.5 }] },
  ashi_k_kakashi: { ne: 20000, na: '畑の番', kiki: '案山子が立ち、いつも一番近い敵の方を向く', me: [-4, -12],
    ato: [{ k: 'mono', add: [[3, -4], [-6, -1], [-8, -4.4], [1, -9], [-4, -9]].map(([x, z], i) => ({ m: 'scarecrow_net', x, z, a: 3.1 + i * .5, s: [1.35, 1.3, 1.4, 1.35, 1.25][i], w: .36, H: 2.6 })) }] },
  kuro_bell_nami: { ne: 20000, na: '潮の届け物', kiki: '灯の点いた舟が浜に寄る。潮が満ちるたび、そばに物が一つ流れ着く（10分に一つまで）', me: [8.7, 4.2], nami: [[7.0, 4.4], [6.9, 1.0], [6.6, 3.2]],
    ato: [{ k: 'mono', add: [{ m: 'boat', x: 9.4, z: 6.2, a: 2.4, w: 1.4, H: 1 }, { m: 'driftwood_a', x: 9.6, z: 2.6, a: .4 }, { m: 'crate_open', x: 7.8, z: 2.6, a: 1.9 }] }, { k: 'hi', do: 'on', c: [1.25, .74, .34], add: [[9.2, 5.8, 1.5, 10]] }] },
  oto_b_c5: { ne: 20000, na: '水道の水', kiki: '涸れた水道に水が通り、途切れた所から、町へ落ちる', me: [-15, 4.6],
    ato: [{ k: 'inochi', add: [{ k: 'fall', x: -15, z: -4.1, a: Math.PI, y: 16.3, h: 16.3, w: 1.3 }, { k: 'flow', x: 0, z: 0, pts: [[-15, -5.6], [-17.8, -3.4], [-18.6, 2], [-18.8, 10], [-18.4, 18], [-18, 27]], w: 1.3, deep: .06 }] }, { k: 'oto', add: [{ x: -15, z: -5.4, y: 1, play: [['work/fall', 1]], every: [2, 3.5], r: 70, dB: 0, ref: 7 }] }] },
};
export const aru = id => Object.hasOwn(WATASHI, id), sunda = (S, id) => !!S.watashi?.[id];
/** 鐘の板に札を出すか */
export const mada = (S, id) => aru(id) && !sunda(S, id);
export const ban = (S, id) => { const w = WATASHI[id], t = w.ne.toLocaleString(); return { name: '渡し銭', note: `残響 ${(S.echo ?? 0).toLocaleString()}`, mono: '渡し銭', ok: `${t} を沈める`, items: [{ id, t: w.na, kiki: w.kiki, kake: `残響 ${t} は、戻らない`, sub: 'この鐘では一度だけ', off: S.echo >= w.ne ? undefined : '残響が足りない' }] }; };
/** 沈める。足りなければ・もう沈めてあれば false */
export function shizumeru(S, id, T = Date.now()) { if (!mada(S, id) || !(S.echo >= WATASHI[id].ne)) return false; S.echo -= WATASHI[id].ne; (S.watashi ??= {})[id] = T; return true; }
const WAIT = 3200, NAMI = 6e5; // 沈めてから変わり始めるまで（ato.js の got と同じ）／流れ着く間（ミリ秒）
export class Watashi {
  /** x：{ S, save, ctx, A, hud, flasks, get W, get P, get AT } */
  constructor(x) {
    this.x = x; this.t = 0; const W = x.W; for (const id in WATASHI) { const w = WATASHI[id], b = W.bells.find(b => b.id === id), s = b && W.sites?.find(s => s.id === (b.site ?? id)); if (!s) continue; const X = b.x - s.x, Z = b.z - s.z, mv = q => ({ ...q, ...(q.pts ? { pts: q.pts.map(([a, c]) => [a + X, c + Z]) } : { x: q.x + X, z: q.z + Z }) });
      (s.ato ??= []).push(...(w.ato ?? []).map(d => { const o = { ...d, when: 'watashi:' + id, at: [X, Z] }; if (d.add) o.add = d.k === 'hi' ? d.add.map(([a, c, ...r]) => [a + X, c + Z, ...r]) : d.add.map(mv); if (d.k === 'mono') w.kd = o; if (d.add?.[0].k === 'fall') w.fd = o.add[0]; return o; })); for (const m of w.mono ?? []) if (!s.items?.some(i => i.id === m.id)) (s.items ??= []).push({ ...m, x: m.x + X, z: m.z + Z, when: 'watashi:' + id }); w.b = b; w.s = s; if (w.ido) this._ido(id, w); }
    const n = x.S.nami; if (n?.aru) this._oku(n); this.hi = W.tideTo > 1;
  }
  /** 沈めた直後に一度だけ見る所（世界の位置） */
  me(id) { const { b, me } = WATASHI[id]; return new THREE.Vector3(b.x + me[0], b.y, b.z + me[1]); }
  /** 休んだ・目を覚ました */
  yasumi() { this.x.S.kunda = 0; }
  // 真水：休むたびに一度、瓶を一本余分に持って出られる
  _ido(id, w) { const { x } = this, u = { x: w.b.x + w.ido[0], z: w.b.z + w.ido[1], r: 2.3, s: '水を汲む', ok: () => this.ato(id) > 0 && !x.S.kunda && x.P.flask <= x.flasks(), f: () => { x.S.kunda = 1; x.P.flask++; x.P.face = atan2(u.x - x.P.pos.x, u.z - x.P.pos.z); x.A.play?.('water/plunge', { p: x.P.pos.clone(), dB: -8, r: 1.35 }); x.hud(); x.ctx.vib?.(16); x.ctx.tip('一本、余分に汲んだ', 2.4); x.save(); } }; x.ctx.uses = [...(x.ctx.uses ?? []), u]; }
  /** 変わり始めてからの秒。まだなら 0 以下 */
  ato(id) { const t = this.x.S.watashi?.[id]; return t ? (Date.now() - t - WAIT) / 1000 : -1; }
  // 波数え：残響二つに、石一つ
  _oku(n) { const w = WATASHI.kuro_bell_nami, p = w.nami[n.n % 3], X = w.b.x - w.s.x + p[0], Z = w.b.z - w.s.z + p[1], id = 'nami_' + n.n; if ((w.s.items ??= []).some(i => i.id === id)) return; w.s.items.push(n.n % 3 === 2 ? { id, kind: 'weapon', gear: ['stone', 1], name: '波の届け物', x: X, z: Z } : { id, kind: 'echo', value: 1200, name: '波の届け物', text: '誰の物だったかは、もう読めない。', x: X, z: Z }); }
  _nami() { const { S, W } = this.x, w = WATASHI.kuro_bell_nami, hi = W.tideTo > 1, up = hi && !this.hi; this.hi = hi; if (!w.b || !(this.ato('kuro_bell_nami') > 0)) return; const n = S.nami ??= { n: -1, t: 0, aru: 0 }; if (n.aru && S.got.includes('nami_' + n.n)) { n.aru = 0; w.s.items = w.s.items.filter(i => i.id !== 'nami_' + n.n); this.x.save(); } if (n.n < 0 || up && !n.aru && Date.now() - n.t > NAMI) { n.n++; n.t = Date.now(); n.aru = 1; this._oku(n); this.x.save(); this.x.A.play?.('water/wave', { p: new THREE.Vector3(w.b.x + 9, w.b.y - 3, w.b.z + 4), dB: 2 }); } }
  // 出方：案山子は、寝ていたのが一本ずつ起きる。舟は、沖から波に押されて着く。読み込み直した時は、もう出ている形から
  _deru(id, dt) { const w = WATASHI[id], o = w.kd && this.x.AT?.all?.find(o => o.d === w.kd); if (!o?.M?.length || !o.G || o.deta) return; const a = this.ato(id); o.de ??= a > 25 ? 99 : 0; o.de += dt; let n = 0; for (const [i, m] of o.M.entries()) { const u = lin(o.de, i * .45, i * .45 + (id === 'kuro_bell_nami' ? 2.6 : 1.1)), e = 1 - (1 - u) ** 3; m.p0 ??= m.position.clone(); if (id === 'kuro_bell_nami') { m.position.set(m.p0.x + 9 * (1 - e), m.p0.y + .22 * sin(o.de * 3) * (1 - e), m.p0.z - 1.5 * (1 - e)); m.rotation.z = .16 * sin(o.de * 2.3 + i) * (1 - e); if (u > 0 && u < .9 && (m.st = (m.st ?? 0) - dt) < 0) { m.st = .16; this.x.ctx.splash?.(m.position.clone(), 12, 1.5); } } else { const k = u < 1 ? 1 - (1 - u) ** 2 * cos(u * 5) : 1; m.rotation.x = 1.5 * (1 - k); if (u > 0 && !m.oto) { m.oto = 1; if (o.de < 20) this.x.A.play?.('world/creak', { p: m.position, dB: -4, r: 1 + i * .07 }); } } if (u < 1) n++; } if (!n) o.deta = 1; }
  // 弁当場：一番近い敵の方へ、ゆっくり回る。居なければ、そのまま
  _kakashi(dt) { const w = WATASHI.ashi_k_kakashi, o = w.kd && this.x.AT?.all?.find(o => o.d === w.kd); if (!o?.M || !o.G?.visible) return; for (const m of o.M) { let f = null, bd = 160; for (const q of this.x.ctx.foes) { if (q.dead || q.hid) continue; const d = hypot(q.pos.x - m.position.x, q.pos.z - m.position.z); if (d < bd) bd = d, f = q; } const g = f ? atan2(f.pos.x - m.position.x, f.pos.z - m.position.z) : m.rotation.y; let e = g - m.rotation.y; e = atan2(sin(e), cos(e)); const v = max(-1.1 * dt, min(1.1 * dt, e * dt * 2.2)); m.rotation.y += v; m.rotation.z = (m.rotation.z ?? 0) * .9 + v * .5; if (Math.abs(e) > .5 && (m.kt = (m.kt ?? 0) - dt) < 0) { m.kt = 1.3; this.x.A.play?.('world/creak', { p: m.position, dB: -12, r: 1.4 }); } } }
  tick(dt) {
    const { x } = this, { W, S } = x; if (!S.watashi) return; if (sunda(S, 'ashi_k_kakashi')) { this._deru('ashi_k_kakashi', dt); this._kakashi(dt); } if (sunda(S, 'kuro_bell_nami')) this._deru('kuro_bell_nami', dt); if ((this.t -= dt) > 0) return; this.t = .25; if (sunda(S, 'kuro_bell_nami')) this._nami();
    { const a = this.ato('shio_bell_well'), w = WATASHI.shio_bell_well; if (a > 0 && w.b) W.bury?.('wa_ido', w.b.x + w.ido[0], w.b.z + w.ido[1], 1.6 + 12 * lin(a, 0, 9) ** .7 + 22 * lin(a, 9, 600), .35 + .65 * lin(a, 0, 6)); }
    { const L = W.life; if (!this.taki && this.ato('oto_b_c5') > 0 && L?.src.some(s => s.d === WATASHI.oto_b_c5.fd)) { this.taki = 1; if (L.fall) { L.fall.removeFromParent(); L.fall.geometry.dispose(); L.fall.material.dispose?.(); } L._falls?.(); } } /* 滝は始めに一度だけ組む形なので、増えた時に組み直す */
  }
}
