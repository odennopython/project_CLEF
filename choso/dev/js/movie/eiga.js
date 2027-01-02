// ゲームの中のムービー（docs/78-movie.md）。録った画は使わない。いまの体・土地・光を、時間の表のとおりに動かして写す
//  表（daihon）の形：
//   { len, mijikai: 二度目に始める秒, wa: 向きの取り方,
//     cut:  [{ t, wa, me: [[横,上,前]…], mi: 見る所, fov: [始,終], e, yure, roll }]   … 目の道。me は二点以上なら滑らかに通る。次の cut の t で切り替わる
//     sei:  [[t, 技の名, なじませ秒]]                                               … 主の体。MF にある clip を、そのまま使う
//     hito: [[t, 技の名]]                                                          … 主人公の体
//     koto: [[t, E => …]]                                                          … 音・揺れ・土煙・明かり。飛ばした時は鳴らさない（tobu: 1 を付けた物だけは必ず行う）
//     nagare: (E, t, dt) => …                                                      … 毎コマ（灯の筋・水の輪など、その主だけの物）
//     moji: [[t, 秒, 文]], na: [t, 秒] 名, yami: [[t, 0〜1]] 黒の濃さ, kiri: [[t, 倍]] 低い霧の濃さ, fuchi: 縁の太さ }
//  目の置き場は、始まる前と切り替わる前に確かめる（_sagasu）：見る相手まで見通せて、地面・水・壁の中に居ない置き方を、左右の裏返し→回す→寄せるの順で探す
import { THREE } from '../engine.js';
import { hajimeru } from './hon_hirosa.js';
const V3 = THREE.Vector3, { sin: S, cos: C, PI, hypot: H, min: MIN, max: MAX, abs: ABS } = Math;
const cl = (x, a = 0, b = 1) => MIN(b, MAX(a, x)), mix = (a, b, k) => a + (b - a) * k;
const EASE = { lin: u => u, io: u => u * u * (3 - 2 * u), out: u => 1 - (1 - u) ** 2.4, in: u => u ** 2.2, tome: u => 1 - (1 - u) ** 5 };
// 折れ線の値：[[t, v]…]
export const ori = (L, t, d = 0) => { if (!L?.length) return d; let a = L[0]; if (t <= a[0]) return a[1]; for (const b of L) { if (t < b[0]) return mix(a[1], b[1], (t - a[0]) / MAX(1e-4, b[0] - a[0])); a = b; } return a[1]; };
const CSS = `#eiga{position:fixed;inset:0;z-index:50;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none;opacity:1}
#eiga>i{position:absolute;left:0;right:0;height:0;background:#000}#eiga .u{top:0}#eiga .s{bottom:0}#eiga .y{inset:0;height:auto;opacity:0}
#eiga p,#eiga b,#eiga small{position:absolute;left:0;right:0;margin:0;text-align:center;color:#e9e2d2;opacity:0;font-weight:400;text-shadow:0 0 10px #000c,0 1px 3px #000}
#eiga p{bottom:calc(var(--f) + 9px);padding:14px 0;margin-bottom:-9px;color:#f7f1e3;text-shadow:0 0 2px #000,0 1px 2px #000,0 0 8px #000d,0 0 18px #000b;background:linear-gradient(90deg,#080b0d00 18%,#080b0d3d 38% 62%,#080b0d00 82%);-webkit-mask:linear-gradient(#0000,#000 32% 68%,#0000);mask:linear-gradient(#0000,#000 32% 68%,#0000);font-size:clamp(15px,2.5vmax,21px);letter-spacing:.14em}
#eiga b{bottom:calc(var(--f) + 16px);font-size:clamp(21px,3.7vmax,33px);letter-spacing:.22em;text-indent:.22em}
#eiga small{left:auto;right:calc(18px + env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom));font-size:13px;letter-spacing:.1em;transition:opacity .25s}
#eiga>button{position:absolute;right:calc(24px + var(--sr,env(safe-area-inset-right)));bottom:calc(20px + var(--sb,env(safe-area-inset-bottom)));min-width:104px;min-height:52px;margin:0;padding:0 16px;border:0;border-left:1px solid #8a7546;border-radius:0;background:linear-gradient(90deg,#080b0d73,#080b0d00);color:#e9e2d2;font:inherit;font-size:calc(15px*var(--tz,1));letter-spacing:.1em;text-align:left;text-shadow:0 0 2px #000,0 0 8px #000c;opacity:0;pointer-events:none;transition:opacity .25s;touch-action:none}#eiga>button.on{opacity:1;pointer-events:auto} /* スキップ：TIPS の札と同じ右下・同じ金の線。出ている間だけ押せる */
#eiga .dai9{position:absolute;right:6%;top:47%;width:min(48%,740px);transform:translateY(-50%);opacity:0;transition:opacity .6s;--k:var(--k9,1)}#eiga .dai9.on{opacity:1;transition:opacity 1s}#eiga .dai9 svg{position:relative;display:block;width:100%;overflow:visible;fill:#f6f0e0;filter:drop-shadow(0 1px 3px #05080c99) drop-shadow(0 0 16px #05080c99)}#eiga .dai9 .v path{stroke:#f6f0e0}#eiga .dai9 .kn{display:none}#eiga .dai9 .sen{opacity:0}#eiga .dai9 .sek{opacity:0;transition:opacity .8s .9s}#eiga .dai9.on .sek{opacity:.85}#eiga .dai9 .v{transform:none;transition:transform 2.2s cubic-bezier(.5,0,.15,1) .3s}#eiga .dai9.on .v{transform:scaleY(var(--k))}
body.held #eiga{display:none}
body.eiga>:not(#c,#eiga,#fade,#held,#menu,script,style){opacity:0!important;pointer-events:none!important;transition:none!important}`;
export class Eiga {
  /** X：本体の側の口（tsunagi.md）。{ P, W, R, A, S, T, cam, foes, ctx（どれも getter）, save, setMode(v), oshieru(文, 秒) } */
  constructor(X, hon) { this.X = X; this.hon = hon; this.on = 0; this.aim = null; this.v = new V3(); this.w = new V3(); }

  // ---------- 始める ----------
  _kumu() { const k = this.kumu; if (!k) return; this.kumu = null; try { k(); } catch (e) { console.error('ムービーの表', e); } } // 組めなければ、ムービー無しで遊べる
  /** 主の番。毎コマ、眠っている主の頭（ai）の代わりに呼ばれる。1 を返す間は、頭を動かさない */
  kakaru(f) {
    if (this.on) return 1; this._kumu(); const D = this.hon[f.kind] ?? this.hon[f.bid]; if (!D || !f.sleep || f.dead) return 0;
    const { P, X } = { P: this.X.P, X: this.X }, d = H(P.pos.x - f.pos.x, P.pos.z - f.pos.z); if (d > 70) { if (this.aim === f.body?.root) this.aim = null; return 0; }
    this.aim = f.body?.root; /* 近づいたら、この体の本物の絵を先に読む */ if (P.dead) return 0; const ar = f.arena ??= X.ctx.arena ?? { x: f.home.x, z: f.home.z, w: 18, l: 18, y: f.home.y };
    if (!(ABS(P.pos.x - ar.x) < ar.w - .8 && ABS(P.pos.z - ar.z) < ar.l - .8 && ABS(P.pos.y - ar.y) < 6.2 && d < (D.toi ?? 60))) return 0;
    if (P.inAir || P.gl || P.cl) return this.mts = 1; /* 足が着くまでは、主も起こさない */
    if (f.body?.root?.userData?.mada || D.sorou && !D.sorou(f) || f.h8 && D.kara !== 0 && (!f.kara8 || f.kara8.some(m => m && !m.layers.mask))) { if (this.mf !== f || !this.mt || performance.now() - this.mt > 30000) { this.mf = f; this.mt = performance.now(); } if (performance.now() - this.mt < 5000) return 1; return 0; } /* 体の式と絵、体に付いた殻（mochimono.js の kara8。少しずつ作られる）、着る物（sorou）が揃うまで起こさない。5秒待っても揃わなければ、ムービー無しで始める */ this.mt = undefined;
    X.ctx.mount && X.oriru?.(); const mita = X.S.eiga?.[f.bid ?? f.kind]; this._hajimeru(D, f, mita ? D.mijikai?.[0] ?? 0 : 0); return 1;
  }
  /** 冒頭。done は、終わりか飛ばした時に一度だけ */
  /** 録った冒頭（js/roku9.js）の続き：終わりの画（目が退いて、遊ぶ目へ重なる所）だけを本物で流す */
  tsuzuki(done) { this._kumu(); const D = this.hon.hajime; if (!D || this.on) return 0; this.done = done; this._hajimeru(D, null, 49.4); this._mita('hajime', 1); return 1; }
  hajime(done) { this._kumu(); const D = this.hon.hajime; if (!D || this.on) return 0; this.done = done; const m = this._mita('hajime'); this._hajimeru(D, null, m ? D.mijikai?.[0] ?? 0 : 0); this._mita('hajime', 1); return 1; }

  /** 遊びの毎コマ：都へ渡る場面の番。一度だけ流れる物を、条件がそろった所で始める */
  mi() {
    { const X = this.X; if (X.P.dead || !(X.T - this.mi9 < .5)) this.oki9 = X.T; this.mi9 = X.T; } /* 起きた時刻：倒れて起きた・渡った・始めた */
    if (this.on) return; const X = this.X, W = X.W, P = X.P, tk = W.tk; if (!P.dead && !P.inAir && !P.gl && !P.cl && X.T - this.oki9 > 2 && hajimeru(X)) return this._ichido('hirosa'); if (!tk || P.dead || P.inAir || P.gl || P.cl || X.ctx.boss) return; const mita = X.S.eiga ??= {};
    if (P.pos.z < -2590) { if (!mita.tk_miyako && tk.on && X.T > (this.tk9 ??= X.T + .1)) this._ichido('tk_miyako'); else if (tk.K?.hi4) { if (mita.tk_tomo) tk.K.hi4 = 0; else if (!X.foes.some(f => f.aggro && !f.dead && H(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 30)) { tk.K.hi4 = 0; this._ichido('tk_tomo'); } } return; } this.tk9 = undefined;
    { const h = tk.HK; if (h?.zouMichi && !X.foes.some(f => f.aggro && !f.dead && H(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 30)) { const m = mita.tk_mizu; this._kumu(); mita.tk_mizu = 1; const D = this.hon.tk_mizu; if (D) this._hajimeru(D, null, m ? .25 : 0); return; } } /* 巨像の頂：水が空へ昇り始める（docs/121） */
    const h = tk.HK; if (h && !mita.tk_michi && h.s?.hi?.length >= 6 && h.dan && h.near) { if (X.foes.some(f => f.aggro && !f.dead && H(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 30)) return; this._ichido('tk_michi'); }
  }
  // 端末に残す「見た」印：最初から遊び直しても、冒頭と終わりは短い形になる
  _mita(k, v) { try { const L = JSON.parse(localStorage.getItem('choso.mita') ?? '{}'); if (!v) return L[k]; L[k] = 1; localStorage.setItem('choso.mita', JSON.stringify(L)); } catch { } return 0; }
  /** 名で流す（終わりの二つ）。done は、終わりか飛ばした時に一度だけ。流せなければ 0 */
  nagasu(k, done) { this._kumu(); const D = this.hon[k]; if (!D || this.on) return 0; this.done = done; const m = this._mita(k); this._hajimeru(D, null, m ? D.mijikai?.[0] ?? 0 : 0); this._mita(k, 1); return 1; }
  /** 主を葬った後（hon_hana.js）。一つの主に一度だけ。広げる分は、画が始まる前に保存する（飛ばしても、頁が落ちても、土地は同じ） */
  houmuru(f) { this._kumu(); const X = this.X, chikara = f.who && !f.laid, k = (chikara ? 'ma_' /* 力で倒した：対の画 */ : 'ha_') + f.bid, D = this.hon[k], G = X.S, L = G.laid?.[f.bid], m = G.eiga ??= {}; if (!D || this.on || X.P.dead || !L && !chikara || m[k]) { if (X.W.tk) X.W.tk.matsu = null; return 0; } m[k] = 1; if (!chikara) L[4] = D.hana; X.save(); this.g = f; this._hajimeru(D, null, 0); return 1; }
  /** 都の主を倒した瞬間に呼ぶ：残る変化（shikake.js の nochi）を、場面が見せる所まで待たせる */
  matsu(k) { this._kumu(); const tk = this.X.W.tk; if (tk && this.hon['ha_' + k] && !this.X.S.eiga?.['ha_' + k]) tk.matsu = k; }
  /** 「葬」の字と音は、場面が終わってから。預かったら 1 */
  nochi(fn) { if (!this.on || this.D.hana === undefined) return 0; this.nc = fn; return 1; }
  _ichido(k) { this._kumu(); const D = this.hon[k], m = this.X.S.eiga ??= {}; if (D?.ato1 && !m[k + '_n']) m[k + '_n'] = 1; /* 印は、終わりか飛ばした時に付ける（_owari）。途中で閉じた人は、もう一度だけ始めから。二度目は始まりで付ける：重くて頁が落ちる端末で、開くたびに落ち続けないように */ else m[k] = 1; this.X.save(); if (D) this._hajimeru(D, null, 0); }

  _hajimeru(D, f, t0) {
    const { P, W, R, cam, S: G } = this.X; Object.assign(this, { on: 1, D, f, t: t0, t0, i: -1, si: 0, hi: 0, ki: 0, oki: 0, mie: 0, nuke: 0, kake: 0 });
    this.X.setMode('eiga'); P.sp = P.vx = P.vz = 0; P.w = 0; P.q = null; P.run = 0; if (P.c && f) { P.c = null; P.cn = ''; }
    this.hid = []; if (f) { P.face = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z); for (const q of this.X.foes) if (q !== f && q.aggro && !q.dead && q.body?.root?.visible) { q.body.root.visible = false; this.hid.push(q); } /* 追って来た雑兵は、映っている間だけ消す */ }
    if (f) this._tatasu(f, D);
    this.p0 = f ? f.pos.clone() : P.pos.clone(); this.a0 = f ? f.face : P.face; this.aP = f ? Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z) : P.face; this.dP = f ? H(P.pos.x - f.pos.x, P.pos.z - f.pos.z) : 0;
    const hb = f ?? (D.hana !== undefined ? this.g : null); this.haco = hb ? R.scene.children.filter(o => o.isGroup && o.visible && o.children.length === 4 && o.children[3].isGroup && o.children[3].children.length === 3 && H(o.position.x - hb.pos.x, o.position.z - hb.pos.z) < 7) : []; for (const o of this.haco) o.visible = false; /* 主と同じ所に置かれた宝箱（hako.js）は、映っている間だけ消す */
    this.near0 = cam.n0 ?? R.cam.near; this.kiri0 = W.fogK; this._dom(); document.body.classList.add('eiga'); D.junbi?.(this);
    if (f) { const K = globalThis.__g?.KK9; if (K?.cur && K.cur.n !== 'ikusa') K.stop?.(1.4); }
    if (t0) { let q = null; for (const s of D.sei ?? []) if (s[0] <= t0) { q = s; this.si++; } if (q && f) { f.play(q[1], 0); f.t = t0 - q[0]; } for (const k of D.koto ?? []) if (k[0] < t0) { this.ki++; k[2] && k[1](this); } for (const s of D.hito ?? []) if (s[0] < t0) this.hi++; }
    this._cut(0);
  }
  // 主人公を立たせる所：主から D.tatsu m（書かなければ 12）。入って来た向きに近く、足もとが平らで、主まで見通せて、背に目を置ける所。画が切り替わる裏で移す。元の所から 12.5m より遠くへは動かさない
  _tatasu(f, D) {
    const { P, W, cam } = this.X, ar = f.arena, R = D.tatsu ?? 12, a0 = Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z), e = new V3(f.pos.x, f.pos.y + 1.5, f.pos.z), p = new V3(), q = new V3(); let best = null, bs = -1;
    for (const r of [R, R - 1.5, R + 1.5, R - 3]) for (const a of [0, .15, -.15, .3, -.3, .45, -.45, .65, -.65, .9, -.9]) { const x = f.pos.x + S(a0 + a) * r, z = f.pos.z + C(a0 + a) * r; if (H(x - P.pos.x, z - P.pos.z) > 12.5 || ar && (ABS(x - ar.x) > ar.w - 1.2 || ABS(z - ar.z) > ar.l - 1.2)) continue; const y = W.ground(x, z, f.pos.y + 1.6); if (!isFinite(y) || ABS(y - f.pos.y) > 1.4) continue;
      p.set(x, y + 1.3, z); let s = W.ray(p, e, .3); if (s < .97) continue; for (const w of [0, .7, -.7]) s += W.ray(p, q.set(x + S(a0 + a + w) * 5, y + 2, z + C(a0 + a + w) * 5), .3, 1); for (let i = 0; i < 6; i++) if (W.ray(p, q.set(x + S(i * 1.047) * .9, y + 1, z + C(i * 1.047) * .9), .1) < .95) s -= .8; s -= ABS(a) * .5 + ABS(r - R) * .1; if (s > bs) { bs = s; best = [x, y, z]; } }
    if (best) { P.pos.set(...best); P.vy = 0; P.fy = undefined; P.cape && (P.cape.first = true); } P.face = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z); cam.yaw = P.face; cam.pitch = .1; cam.f = null; cam.fy = undefined;
  }
  // ---------- 画の外の物：縁・黒・字 ----------
  _dom() {
    if (!this.css) { this.css = document.createElement('style'); this.css.textContent = CSS; document.head.append(this.css); }
    const e = this.e = document.createElement('div'); e.id = 'eiga'; e.innerHTML = '<i class="y"></i><i class="u"></i><i class="s"></i><p></p><b></b><small></small><button type="button">スキップ</button>'; [this.ey, this.eu, this.es, this.ep, this.eb, this.eo, this.ej] = e.children; const t9 = performance.now(); this.eo.textContent = 'もう一度触れるとスキップ'; document.body.append(e);
    const go = ev => { ev.preventDefault?.(); ev.stopPropagation?.(); if (!this.on) return; const n9 = performance.now() - t9; /* 始めの触れは数えない：棒が急に効かなくなった人が握り直すだけで飛び、二度と見られなかった（docs/94 §61） */ if (this.D.osu) { /* 画のどこに触れても飛ばない。触れると右下に字が出て、その字を押した時だけ飛ぶ */ const j = this.ej; if (n9 < 2500) return; if (j.classList.contains('on') && (ev.target === j || ev.key === 'Enter' || ev.key === 'Escape')) { this.tobasu(); return; } j.classList.add('on'); clearTimeout(this.to); this.to = setTimeout(() => j.classList.remove('on'), 3500); return; } if (n9 < 1000) return; if (this.t0 || performance.now() - (this.o9 ?? -1e9) < 3200) { this.tobasu(); return; } this.o9 = performance.now(); this.eo.style.opacity = .85; clearTimeout(this.to); this.to = setTimeout(() => this.eo && (this.eo.style.opacity = 0), 3000); };
    this.o9 = undefined; e.addEventListener('pointerdown', go); for (const n of ['touchstart', 'touchmove', 'click']) e.addEventListener(n, v => { v.preventDefault(); v.stopPropagation(); }, { passive: false }); this.kd = v => { if (document.body.classList.contains('held')) return; /* 止めた時の画は、いつもどおり触れる */ if (!v.repeat && !/^(F\d+|Meta|Alt|Control|Shift)/.test(v.key)) go(v); else v.stopPropagation(); }; addEventListener('keydown', this.kd, true);
  }
  _ji(t) {
    const D = this.D, f = MAX(0, MIN(cl((t - this.t0) / .5), cl((D.len - t) / .7))), hi = this.e.clientHeight, h = Math.round((this.e.clientWidth > hi ? /* 縦持ちでは画ごと横へ回るので、窓でなく、画の寸法で */ .085 : .17) * hi * (D.fuchi ?? 1) * EASE.io(f)); if (h !== this.h9) { this.h9 = h; this.eu.style.height = this.es.style.height = h + 'px'; this.e.style.setProperty('--f', h + 'px'); }
    { const w = cl(ori(D.siro, t, 0)); if (w !== this.w8) { this.w8 = w; this.e.style.background = w > .001 ? `radial-gradient(120% 110% at 50% 60%,rgba(196,206,218,${(w * .55).toFixed(3)}),rgba(196,206,218,${w.toFixed(3)}))` : 'none'; } } /* 吹雪の白 */
    const y = cl(ori(D.yami, t, 0)); if (y !== this.y9) { this.y9 = y; this.ey.style.opacity = y; }
    const m = D.moji?.find(q => t >= q[0] && t < q[0] + q[1]), k = m ? MIN(cl((t - m[0]) / .7), cl((m[0] + m[1] - t) / .7)) : 0; if (m && this.m9 !== m) { this.m9 = m; this.ep.textContent = m[2]; } if (k !== this.k9) { this.k9 = k; this.ep.style.opacity = k; }
    const n = D.na, u = n && (this.f || D.nafuda) ? MIN(cl((t - n[0]) / .5), cl((n[0] + n[1] - t) / .45)) : 0; if (u !== this.u9) { this.u9 = u; this.eb.textContent = D.nafuda ?? this.f?.name ?? ''; this.eb.style.opacity = u; }
  }
  // ---------- 目の置き場 ----------
  // 向きの輪：men＝主の正面、ma＝主から主人公へ、hito＝主人公の正面、yo＝世の向き
  _wa(n) { const { P } = this.X, f = this.f; if (typeof n === 'function') { const [p, a] = n(this); return [p.clone(), a]; } return n === 'hito' ? [P.pos, P.face] : n === 'ma' ? [this.p0, this.aP] : n === 'yo' ? [this.p0, 0] : n === 'ima' ? [f.pos, f.face] : [this.p0, this.a0]; }
  _oku(q, c, o) { const [p, a0] = c.org ??= (w => [w[0].clone(), w[1]])(this._wa(c.wa ?? this.D.wa ?? 'men')), a = a0 + (c.dA ?? 0), x = q[0] * (c.ura ?? 1) * (c.yo ?? 1), z = q[2] * (c.yo ?? 1); return o.set(p.x + S(a) * z + C(a) * x, p.y + q[1], p.z + C(a) * z - S(a) * x); }
  _me(c, u, o) { const L = c.me, n = L.length - 1; if (!n) return this._oku(L[0], c, o); const x = u * n, i = MIN(n - 1, x | 0), k = x - i, g = j => L[cl(j, 0, n)], q = [0, 1, 2].map(j => { const a = g(i - 1)[j], b = g(i)[j], d = g(i + 1)[j], e = g(i + 2)[j]; return n < 2 ? mix(b, d, k) : .5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k); }); return this._oku(q, c, o); }
  // 見る所：'head' など骨の名（['head', 横, 上, 前] でずらす）、[x,y,z] は向きの輪の中の点（二つ並べると動く）、関数も可
  _mi(c, u, o) {
    const m = c.mi ?? 'chest'; if (typeof m === 'function') return m(this, u, o) ?? o; const b = typeof m === 'string' ? m : typeof m[0] === 'string' ? m[0] : null;
    if (b) { const q = c.dare === 'hito' ? this.X.P : this.f ?? this.X.P; q.body.wp(b, o); if (m !== b) { const [, x, y, z] = m, a = q.face; o.x += S(a) * z + C(a) * x * (c.ura ?? 1); o.y += y; o.z += C(a) * z - S(a) * x * (c.ura ?? 1); } return o; }
    if (Array.isArray(m[0])) { const p = this._oku(m[0], c, new V3()); return o.copy(p).lerp(this._oku(m.at(-1), c, new V3()), EASE[c.me9 ?? 'io'](u)); } return this._oku(m, c, o);
  }
  _kiku(c, at) { // この置き方が使えるか。0〜1
    const { W } = this.X, p = new V3(), q = new V3(); let r = 1; for (const u of [0, .33, .66, 1]) { this._me(c, u, p); const g = W.raw(p.x, p.z), wl = W.waterLevel ? W.waterLevel(p.x, p.z) : W.tide; if (p.y < g + .16 || p.y < wl + .12) return 0;
      if (at) { this._mi(c, u, q); r = MIN(r, W.ray(q, p, .14, 1)); } if (c.futari) { const h = this.X.P.pos; r = MIN(r, W.ray(q.set(h.x, h.y + 1.2, h.z), p, .3)); /* 主人公も写す画 */ } for (const [x, y, z] of [[.4, 0, 0], [-.4, 0, 0], [0, 0, .4], [0, 0, -.4]]) if (W.ray(p, q.set(p.x + x, p.y + y, p.z + z), .05) < .9) r = MIN(r, .3); } return r; }
  _sagasu(c) {
    if (c.kimeta) return c; c.dA = 0; c.ura = 1; c.yo = 1; const at = c.miru !== 0; let b = this._kiku(c, at), B = [0, 1, 1]; if (b < .97 && !c.ugokazu) out: for (const y of [1, .78, .6]) for (const a of [0, .3, -.3, .6, -.6, .95, -.95, 1.4, -1.4, 2, -2, 2.7]) for (const m of [1, -1]) { c.dA = a; c.ura = m; c.yo = y; const r = this._kiku(c, at); if (r > b + .02) { b = r; B = [a, m, y]; } if (b >= .97) break out; }
    [c.dA, c.ura, c.yo] = B; c.yoi = b; (this.log ??= []).push([this.D.id ?? this.f?.kind, c.t, +b.toFixed(2), ...B]); return c;
  }
  _cut(j) { const L = this.D.cut; let i = 0; while (i + 1 < L.length && L[i + 1].t <= this.t + 1e-4) i++; if (i === this.i) return; this.i = i; const c = this.c = { ...L[i] }; if (typeof c.me === 'function') c.me = c.me(this); if (!c.ato) this._sagasu(c); c.end = L[i + 1]?.t ?? this.D.len; c.hajime?.(this); this.lk = null; }

  // ---------- 毎コマ ----------
  /** 体と合図。step の中、カメラより前 */
  step(dt) {
    if (!this.on) return; const { P, W, ctx, T } = this.X, D = this.D, f = this.f; this.t += dt; if (this.t0 && D.mijikai && this.t > D.mijikai[1] && !this.c.ato) { const q = D.cut.find(q => q.ato); if (q) this.t = Math.max(this.t, q.t); } const t = this.t;
    if (f && f.dead) return this._owari(); if (t >= D.len) return this._owari();
    while (this.ki < (D.koto?.length ?? 0) && D.koto[this.ki][0] <= t) { const k = D.koto[this.ki++]; this._yaru(k[1]); }
    while (this.si < (D.sei?.length ?? 0) && D.sei[this.si][0] <= t) { const s = D.sei[this.si++]; f?.play(s[1], s[2] ?? .1); }
    while (this.hi < (D.hito?.length ?? 0) && D.hito[this.hi][0] <= t) P.play(D.hito[this.hi++][1]);
    if (f) { const hon = D.jitsu?.find(q => t >= q[0] && t < q[1]); if (hon) this._yaru(() => D.atama ? D.atama(this, dt) : this.atama(1, null, dt)); else { const m = D.muku?.find(q => t >= q[0] && t < q[1]); if (m) f.turn(m[3] === undefined ? this.aPima() : this.a0 + m[3], m[2], dt); const s = f.c ? f.mvs(dt) : 0; f.go(dt, S(f.face) * s, C(f.face) * s); f.anim(f.c || this.oki ? dt : 0); if (f.cape && !f.cape.jibun) f.cape.step(dt, T, () => f.arena?.y ?? f.pos.y); } }
    if (D.neru) this._yaru(D.neru); else P.anim(dt); if (P.cape?.m.material.visible !== false) P.cape.step(MAX(dt, .008), T, (x, z, y) => W.ground(x, z, y));
    if (D.terasu && f?.body?.mat) { const m = f.body.yo?.material ?? f.body.mat; if (this.iro0?.[0] !== m) { this.iro0?.[0].color.copy(this.iro0[1]); this.iro0 = [m, m.color.clone()]; } m.color.copy(this.iro0[1]).multiplyScalar(ori(D.terasu, t, 1)); } /* 逆光の寄りで、体の色を持ち上げる（灯りを足さずに、暗つぶれを避ける） */
    W.fogK = (this.kiri0 ?? 1) * ori(D.kiri, t, 1); if (D.nagare) this._yaru(() => D.nagare(this, t, dt)); this._cut();
  }
  aPima() { const { P } = this.X, f = this.f; return Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z); }
  _yaru(fn) { try { fn(this); } catch (e) { if (!this.ng) { this.ng = 1; console.error('ムービー', this.f?.kind ?? '冒頭', this.t.toFixed(2), e); } } }
  /** 目。camera() が普段の目を決めた後に上書きする（普段の目は裏で動き続けるので、終わりにそのまま渡せる） */
  ato(dt) {
    if (!this.on) return; const { R, W, P, cam, T } = this.X, D = this.D, c = this.c, q = R.cam, t = this.t; const u0 = cl((t - c.t) / MAX(.01, c.end - c.t)), u = EASE[c.e ?? 'io'](u0), por = q.aspect < 1;
    R.hid = 0; if (D.michi) this._yaru(() => D.michi(this, t, q)); /* 目の道を、その映像が自分で決める（hon_hirosa.js） */ else if (c.ato) { // 終わりの画：普段の目より主人公に寄った所を出て、退きながら普段の目へ重なる（外へは出さない。船べりの板のような、目を止めない薄い物の裏へ回るため）
      const k = 1 - EASE.io(u0), [x, y, z] = c.ato, a = q.getWorldDirection(this.w), l = H(a.x, a.z) || 1, rx = -a.z / l, rz = a.x / l; this.v.copy(q.position); const e = new V3(this.v.x + (rx * x - a.x / l * z) * k, this.v.y + y * k, this.v.z + (rz * x - a.z / l * z) * k), g = W.ray(this.v, e, .2, 1); q.position.lerp(e, MAX(0, g - .06)); const gy = W.raw(q.position.x, q.position.z) + .2; if (q.position.y < gy) q.position.y = gy; if (this.f) { this.f.body.wp('chest', this.w); (this.qk ??= new THREE.Object3D()).position.copy(q.position); const m = this.m4 ??= new THREE.Matrix4(); m.lookAt(q.position, this.w, q.up); this.qk.quaternion.setFromRotationMatrix(m); q.quaternion.slerp(this.qk.quaternion, k * .92); } /* 主から目を離さずに渡す */ const fv = q.fov; q.fov = mix(fv, c.fov?.[0] ?? fv, k); this.fv0 = fv;
    } else {
      if (c.tsuku) c.org = null; /* 動く物に付いて行く画 */ this._me(c, u, q.position); const l = this._mi(c, u, this.w); if (!this.lk || c.tsuku) this.lk = l.clone(); else this.lk.lerp(l, 1 - Math.exp(-(c.oi ?? 14) * dt)); const fv = c.fov ?? [40]; q.fov = MIN(80, mix(fv[0], fv.at(-1), u) * (por ? c.tate ?? 1.42 : 1));
      if (c.yure !== 0) { const n = (c.yure ?? 1) * .006 * q.position.distanceTo(this.lk); this.lk.x += n * (S(T * .9) + .5 * S(T * 2.3 + 1)); this.lk.y += n * .7 * (S(T * 1.1 + 2) + .5 * S(T * 2.7)); }
      const s = this.furue ?? 0; if (s > .002) { q.position.y += S(T * 71) * s * .06; q.position.x += S(T * 57 + 1) * s * .05; }
      const g = W.raw(q.position.x, q.position.z) + .14; if (q.position.y < g && !c.uchi) q.position.y = g; q.up.set(0, 1, 0); q.lookAt(this.lk); if (c.roll) q.rotateZ(typeof c.roll === 'function' ? c.roll(t) : mix(c.roll[0], c.roll.at(-1), u));
    }
    this.furue = (this.furue ?? 0) * Math.exp(-5 * dt); q.near = c.near ?? MIN(this.near0, .1); q.updateProjectionMatrix(); q.updateMatrixWorld(); cam.f9 = 1;
    P.body.fade.value = this._tikai(P) ? .0 : 1; for (const f of this.X.foes) if (f.body?.fade) f.body.fade.value = 1; this._ji(t);
  }
  _tikai(P) { const p = this.X.R.cam.position; return p.y < P.pos.y + 2.1 && p.y > P.pos.y - .3 && H(p.x - P.pos.x, p.z - P.pos.z) < .42; }

  // ---------- 主を起こす・終わる ----------
  /** 本物の「起きる」を、この瞬間に行う（名の帯・戦いの曲・その主だけの支度は、いつもの頭に任せる）。教えの言葉は、終わってから出す */
  okosu(koe = 1) { const f = this.f, { ctx, P } = this.X; if (!f || this.oki) return; this.oki = 1; const tip = ctx.tip, t0 = ctx.shake; ctx.tip = (s, d) => { this.iu = [s, d]; }; if (!koe) { this.damaru = 1; } const p = P.pos.clone(), ar = f.arena; if (ar) { P.pos.x = cl(P.pos.x, ar.x - ar.w + 2.4, ar.x + ar.w - 2.4); P.pos.z = cl(P.pos.z, ar.z - ar.l + 2.4, ar.z + ar.l - 2.4); } const [c, cn, t, buf] = [f.c, f.cn, f.t, Float32Array.from(f.buf)], pl = ctx.A.play; if (!koe) ctx.A.play = () => null; try { this._yaru(() => f.ext.ai(f, 1e-4, ctx)); } finally { ctx.tip = tip; if (!koe) delete ctx.A.play; P.pos.copy(p); } if (c) { f.c = c; f.cn = cn; f.t = t; f.buf.set(buf); } }
  /** 本物の頭を n 回動かす。q を渡すと、主人公がそこに居ると思わせる（本物の技を、主人公に当てずに見せる） */
  atama(n = 1, q = null, dt = 0) { const f = this.f, { ctx, P } = this.X; if (!f || !this.oki) return; const c = q ? Object.create(ctx, { P: { value: Object.create(P, { pos: { value: q } }) } }) : ctx, k = [f.c, f.cn, f.t]; f.cd = 9; for (let i = 0; i < n; i++) f.ext.ai(f, dt || 1e-4, c); if (!dt) [f.c, f.cn, f.t] = k; }
  /** 途中を飛ばして t へ。間の合図は鳴らさない */
  tobi(t) { this.t = t; for (const [k, L] of [['ki', this.D.koto], ['si', this.D.sei], ['hi', this.D.hito]]) while (L && this[k] < L.length && L[this[k]][0] < t) this[k]++; }
  tobasu() { if (!this.on || this.nuke) return; this.nuke = 1; const o = document.getElementById('fade'), D = this.D; if (this.t0) return this._owari(); o.style.transition = 'opacity .16s'; o.style.opacity = 1; setTimeout(() => { this._owari(); setTimeout(() => { o.style.opacity = 0; setTimeout(() => o.style.transition = '', 400); }, 90); }, 190); }
  _owari() {
    if (!this.on) return; const { P, W, R, cam, S: G, ctx } = this.X, f = this.f, D = this.D; for (; this.ki < (D.koto?.length ?? 0); this.ki++) if (D.koto[this.ki][2]) this._yaru(D.koto[this.ki][1]);
    if (f && !f.dead) { this.okosu(0); f.cd = D.ma ?? 1.1; f.comb = []; if (this.nuke || this.t0 || f.c?.hold) { f.from.set(f.buf); f.c = null; f.cn = ''; f.bl = .3; } /* 止まったままの芝居を、戦いへ持ち込まない */ } D.owari?.(this); if (D.ato1) { const m = this.X.S.eiga ??= {}; m[D.ato1] = 1; delete m[D.ato1 + '_n']; this.X.save(); } if (this.iro0) { this.iro0[0].color.copy(this.iro0[1]); this.iro0 = null; } this.on = 0; W.fogK = this.kiri0;
    for (const o of this.haco ?? []) o.visible = true; this.kyoku(1); for (const q of this.hid) if (q.body?.root) q.body.root.visible = true; const q = R.cam; q.near = this.near0; if (this.fv0) { q.fov = this.fv0; } q.updateProjectionMatrix(); if (f) { P.face = this.aPima() + PI; cam.show = null; if (this.nuke) { cam.yaw = P.face; cam.pitch = .12; cam.f = null; } if (P.c?.hold) { P.c = null; P.cn = ''; } P.safe = MAX(P.safe ?? 0, .5); (G.eiga ??= {})[f.bid ?? f.kind] = 1; this.X.save(); }
    removeEventListener('keydown', this.kd, true); clearTimeout(this.to); this.e.remove(); this.e = this.eo = null; this.w8 = this.h9 = this.y9 = this.k9 = this.u9 = this.m9 = undefined; document.body.classList.remove('eiga'); this.aim = null; this.X.setMode(D === this.hon.ow_fune ? 'wait' : 'play'); /* 終わりの船の後は読み直しになる。play へ戻すと、船に乗った所が「続き」に書き戻される */ this.X.nuku?.(); if (this.iu) { this.X.oshieru(...this.iu); this.iu = null; } const d = this.done, nc = this.nc; this.done = this.nc = null; d?.(this.nuke); nc?.();
  }
  /** 終わりの画に入る時、普段の目を主へ向けておく */
  mukeru() { const { P, cam } = this.X; P.face = this.aPima() + PI; cam.yaw = P.face; cam.pitch = .10; cam.f = null; cam.fy = undefined; cam.show = null; }

  // ---------- 合図の道具（koto の中で使う） ----------
  basho(p) { const f = this.f, { P } = this.X; return p === 'hito' ? P.pos.clone() : p === 'te' ? f.body.wp('handR', new V3()) : p === 'saki' ? f.body.tip.clone() : typeof p === 'string' && f ? f.body.wp(p, new V3()) : p ?? (f ?? P).pos.clone(); }
  oto(n, p, o = {}) { this.X.A.play?.(n, { p: this.basho(p), ref: 14, max: 160, pri: 8, late: .5, occ: 0, ...o }); }
  /** 戦いの曲を待たせる（0）・許す（1） */
  kyoku(v) { const K = globalThis.__g?.KK9; if (!K || !!this.kz === !v) return; this.kz = !v; K.busy = v ? 0 : 1; }
  yure(v) { this.furue = MAX(this.furue ?? 0, v); }
  tsuchi(p, n = 20, s = 1.4) { this.X.ctx.dust(this.basho(p), n, s); }
}
