// 終わりの骨組み（docs/27 §5、docs/28 §2）。六つの主を葬ると、最後の鐘が打てる → 潮が全部引く → 始まりの船へ帰れる
//  S.owari：無し → 1 最後の鐘が待っている → 2 打った。海が引いて戻らない → 3 船に乗った（題へ戻り、世界はそのまま続く）
//  最後の鐘は、大聖堂の台地の鐘（shima_1）。高い所なので、引いていく海と、葬ってきた所の緑が、そこから見える。画は movie/hon_owari.js の表（ow_kane・ow_fune）。流せない時は、ここの暗転と三行の文だけで終わる
//  船の浜には、葬られずに残した者が全員で立つ（27 §5）。襲っては来ないが、斬れば襲ってくる
import { THREE } from './engine.js';
import { GOALS } from './guide.js';
import { SHIMA } from './michishirube.js';
// 浜に立つ時に持つ、その人の仕事の道具（無い人は金槌）
const MOCHI = { hama_hori: 'spade', hama_chichi: 'mallet', hama_ami: 'gutknife', hama_ita: 'saw', mura_gyofu: 'gutknife', mura_hata: '', mura_azukari: 'tag', mura_hitsugi: 'saw', mura_kagi: 'lantern', mura_hosu: 'fish', mura_kaji: 'mallet', mura_nuu: 'kimono', mura_osa: 'lots', mura_funadaiku: 'mallet', mura_ido: 'bucket', mura_tsuna: 'gutknife', mura_yado: 'futon', mura_gonin: 'bucket' };
const V3 = THREE.Vector3;
export const HIKU = -30, KANE = 'shima_1', FUNE = [-1165.5, 2196.5], BIDS = GOALS.map(g => g[1]);
// 文は docs/108 §9。葬らずに残した数で、二行目と三行目が変わる
export const BUN = (left, all) => ['海は引いて、戻らなかった', left === 0 ? '浜では、だれも起きてこなかった' : left >= all ? 'みんな起きて、こちらを見ていた' : '何人かが、浜で朝を待っていた', left === 0 ? '朝になった。船を出した' : '名を聞かないまま、船を出した'];
export const ready = S => BIDS.length > 0 && BIDS.every(b => S.slain.includes(b));
export class Owari {
  constructor(x) { this.x = x; this.men = []; this.t = 0; }
  get S() { return this.x.S; }
  get stage() { return this.S.owari ?? 0; }
  /** 海が引いたままの間は、ほかの鐘で潮は動かない */
  get lock() { return this.stage === 2; }
  // 葬られずに残した者：世界に居る、who を持つ者のうち
  who() { return this.W8 ??= (this.x.W.sites ?? []).flatMap(s => [...(s.foes ?? []), ...(s.doors ?? [])].filter(d => d.who?.id && !d.who.kazu0 /* 名は在るが、二十二人に数えない人（終わりの並び・分かれ道・地図の数に入れない） */).map(d => ({ ...d.who, prop: d.prop ?? MOCHI[d.who.id] }))); }
  left() { const { S } = this; return this.who().filter(w => (S.who[w.id] ?? 0) < 2); }
  /** 前に船を出した時より、葬った人が増えたか。増えていれば、もう一度だけ最後の鐘を鳴らして船に乗れる（人が減った終わりを見られる。増えていない時は、同じ終わりを繰り返さない） */
  mata() { const { S } = this; return this.stage === 3 && this.left().length < (S.end?.[0] ?? this.who().length); }
  goal() {
    const { W, GD } = this.x, st = this.stage; if (!GD) return; let q = null; if (!st && ready(this.S) && !this.S.slain.includes('boss_saigo')) { const s = W.sites.find(s => s.id === 'shima_cathedral'); q = s && { id: 'saigo', bid: 'boss_saigo', reg: '弔鐘の島', name: '弔われぬ王ドラウン', x: s.x, z: s.z - 18, y: s.y ?? W.raw(s.x, s.z - 18) }; } else if (st === 1) { const b = W.bells.find(b => b.id === KANE); q = b && { id: 'owari', bid: '', reg: '弔鐘の島', name: '最後の鐘', x: b.x, z: b.z, y: b.y }; } else if (st === 2) q = { id: 'owari', bid: '', reg: '弔鐘の島', name: '船', x: FUNE[0], z: FUNE[1], y: W.raw(...FUNE) }; if (GD.last?.name !== q?.name) GD.setLast?.(q);
  }
  use(u) { const C = this.x.ctx; if (u && !C.uses?.includes(u)) C.uses = [...(C.uses ?? []), u]; }
  tick(dt) {
    const { S, x } = this, { W, P } = x; if (!W?.sites || (this.t -= dt) > 0) return; this.t = .3; const st = this.stage; if (st === 3 || !st && !ready(S)) { if (st === 3) { this.goal(); /* 鐘のそばの札は「休む」が先。その下に、もう一つの手として「最後の鐘を鳴らす」 */ const b = this.mata() && W.bells.find(b => b.id === KANE); if (b) this.use(this.u3 ??= { x: b.x, z: b.z, r: 2.6, s: '休む', f: () => x.rest(b.id), s2: '最後の鐘を鳴らす', f2: () => this.ring(b), ok: () => this.mata() && !this.now && Math.abs(P.pos.y - b.y) < 3 }); } return; }
    if (!st && !S.slain.includes('boss_saigo')) { if (!this.o9 && x.calm() && x.T - (this.w0 ??= x.T) > 9) { this.o9 = 1; this.w0 = undefined; if (!S.saigo) { S.saigo = 1; x.save(); x.big('王が起きた', '大聖堂'); x.A.bell?.(1); } } this.goal(); return; }
    if (!st) { if (x.calm() && x.T - (this.w0 ??= x.T) > 9) { S.owari = 1; x.save(); x.big('最後の鐘', '大聖堂'); this.goal(); } return; } this.goal();
    if (st === 1) { const b = W.bells.find(b => b.id === KANE); if (b) this.use(this.u1 ??= { x: b.x, z: b.z, r: 3, s: '最後の鐘を鳴らす', ok: () => this.stage === 1 && Math.abs(P.pos.y - b.y) < 3, f: () => this.ring(b) }); return; }
    if (W.tideTo !== HIKU) { W.tideTo = HIKU; if (!this.now) W.tide = HIKU; } this.use(this.u2 ??= { x: FUNE[0], z: FUNE[1], r: 7, s: '船に乗る', ok: () => this.stage === 2, f: () => this.end() }); this.beach();
  }
  // 三つ打つ。一つ目で海が動き出し、45秒ほどで見えなくなるまで引く
  ring(b) { const { S, x } = this, { W, P } = x; if (this.now) return; this.now = 1; P.face = Math.atan2(b.x - P.pos.x, b.z - P.pos.z); for (let i = 0; i < 3; i++) x.after(.2 + i * 3.4, () => { b.sw = .5 + i * .2; x.A.bell?.(1); x.vib(40); x.ctx.ring(new V3(b.x, P.pos.y + .2, b.z), 4 + i * 2, 30, 0); x.ctx.shake(.2 + .1 * i); if (!i) { S.owari = 2; S.tide = 0; W.tideTo = HIKU; x.A.play?.('amb/tide_fall', { p: P.pos.clone(), dB: 4, max: 400 }); x.save(); } }); x.eiga?.('ow_kane'); }
  // 船への道の両側に、残した者が向かい合って立つ
  beach() {
    const { x } = this, { W, P, ctx } = x, d = Math.hypot(P.pos.x - FUNE[0], P.pos.z - FUNE[1]), R = x.FOES?.resident; if (d > 200) { if (this.men.length) this.clear(); return; } if (d > 160 || this.men.length || !R) return; if (!R.ready()) { R.load?.(); return; }
    // michi8：浜の鐘から船の口までの、歩く道（導きと同じ点を逆に）。船の側へ詰めて、2.5m おきに二人ずつ
    const K = SHIMA.findIndex(q => q[0] === -1142 && q[1] === 2160), michi8 = SHIMA.slice(1, K + 1).reverse(), len = i => Math.hypot(michi8[i + 1][0] - michi8[i][0], michi8[i + 1][1] - michi8[i][1]), all = michi8.slice(1).reduce((a, _, i) => a + len(i), 0), L = this.left(), n = Math.ceil(L.length / 2), gap = Math.min(2.5, (all - 10) / Math.max(1, n)), at = u => { let i = 0; while (i < michi8.length - 2 && u > len(i)) u -= len(i++); const a = michi8[i], b = michi8[i + 1], l = len(i) || 1, k = Math.min(1, u / l); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    L.forEach((w, i) => { const sd = i % 2 ? 1 : -1, [cx, cz, fx, fz] = at(all - 3.5 - (i >> 1) * gap), y = W.raw(cx, cz), of = [2.3, 1.9, 1.6, 1.3].find(o => Math.abs(W.raw(cx - fz * sd * o, cz + fx * sd * o) - y) < .7) ?? 1.3, px = cx - fz * sd * of, pz = cz + fx * sd * of; try { const f = R.make(ctx, { k: 'resident', x: px, z: pz, a: Math.atan2(cx - px, cz - pz), who: w, prop: w.prop, site: { id: 'owari', x: 0, z: 0, r: 60 } }); f.ext = R; f.site = { id: 'owari' }; f.who = w; f.at8 = 1; f.stand8 = 1; x.fuse(f); ctx.foes.push(f); this.men.push(f); } catch (e) { console.error('浜に立てない', w.id, e.message); } });
  }
  clear() { const F = this.x.ctx.foes; for (const f of this.men) { const i = F.indexOf(f); if (i >= 0) F.splice(i, 1); f.body.dispose(); f.dispose?.(); } this.men = []; }
  end() {
    const { S, x } = this; if (this.done) return; this.done = 1; S.owari = 3; S.end = [this.left().length, this.who().length, Date.now()]; S.at = null; S.bell = 'shima_0'; S.tide = 0; x.save(); /* 画より先に進める */ const back = () => (this.x.back ?? (() => location.reload()))(); if (x.eiga?.('ow_fune', back, this)) return; const L = this.left().length, n = this.who().length, T = BUN(L, n), e = document.createElement('div'); e.id = 'owari'; e.style.cssText = 'position:fixed;inset:0;z-index:90;background:#000;opacity:0;transition:opacity 4s;display:flex;align-items:center;justify-content:center;color:#d8d2c4;font:500 clamp(15px,2.6vw,24px)/2.2 "Hiragino Mincho ProN","Yu Mincho",serif;letter-spacing:.24em;text-align:center'; const p = document.createElement('p'); p.style.cssText = 'opacity:0;transition:opacity 1.6s;margin:0;padding:0 8vw'; e.append(p); (document.getElementById('stage') ?? document.body).append(e); x.setMode('wait'); requestAnimationFrame(() => requestAnimationFrame(() => e.style.opacity = 1)); x.A.music?.(false); x.A.bell?.(.5);
    const say = i => { if (i >= T.length) { p.style.opacity = 0; setTimeout(() => { p.innerHTML = '<div class="drv">' + (document.querySelector('#dai')?.innerHTML ?? 'DROVVN').replace(/clip-path="[^"]*"/, '') + '</div>'; p.style.fontSize = '2.2em'; p.style.opacity = 1; setTimeout(back, 6000); }, 1900); return; } p.style.opacity = 0; setTimeout(() => { p.textContent = T[i]; p.style.opacity = 1; setTimeout(() => say(i + 1), 4600); }, 1700); }; setTimeout(() => say(0), 4200);
  }
}
