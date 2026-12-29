// 触覚。音と同じ出来事の名前で呼ぶ。hap('hit', 強さ0..1)
// iPhone の Safari は振動を出せない（docs/20 の2）。アプリで包んだとき webkit.messageHandlers.haptic へ { name, k, events } を渡し、
// 受け側は events をそのまま CHHapticEvent にする。t 秒、i 強さ、s 鋭さ、d 長さ（無ければ transient、あれば continuous）、a 立ち上がり、r 余韻
// 時刻0は音の立ち上がりと同じ。音の頂点と触覚の頂点が 10ms 以内に揃うように組んである
// 強さ・鋭さ・長さは docs/19 §7 の表のとおり
const T_ = (i, s, t = 0) => ({ t, i, s }), C_ = (i, s, ms, t = 0, a = 0, r = 0) => ({ t, i, s, d: ms / 1000, a, r });
export const PATTERNS = {
  hit:     [T_(.55, .55)],                                   // 軽い一撃
  hit3:    [T_(.7, .45), C_(.25, .2, 60, .01)],              // 三段目
  heavy:   [T_(.95, .35), C_(.45, .15, 120, .01)],           // 溜め斬り
  charged: [T_(.35, .9)],                                    // 溜めが満ちた
  clang:   [T_(.8, 1), T_(.35, .9, .04)],                    // 弾かれた
  stone:   [T_(.8, 1), T_(.35, .9, .04)], wood: [T_(.7, .35), C_(.3, .2, 50, .02)],
  stagger: [C_(.5, .1, 220)],                                // 体勢を崩した
  crit:    [T_(1, .3), T_(.6, .2, .32)],                     // 致命
  kill:    [C_(.3, .05, 400, 0, 0, .3)], bosskill: [C_(.6, .05, 1200, 0, 0, 1)],
  nearmiss: [T_(.3, .8)], dodge: [T_(.2, .2, .34)],          // 前転は着地で
  hurt:    [T_(.9, .25), C_(.4, .1, 140, .01)], down: [T_(1, .1), C_(.7, .05, 260, .01)],
  death:   [T_(1, .05), C_(.5, 0, 900, .6, 0, .6)],
  slam:    [T_(.9, .05)],
  drink:   [T_(.2, .6), C_(.35, .1, 300, .62)], pickup: [T_(.4, .7)],
  bell:    [T_(1, .2), C_(.7, .05, 1800, .02, 0, 1.4)], bell_hold: [C_(.1, 0, 450, 0, .45)],
  tide:    [C_(.25, 0, 5300, 0, 1.2, 2)],
  deny:    [T_(.25, .2), T_(.25, .2, .09)],
  gallop:  [T_(.15, .2)],
  // 表に無い物（受けと弾きは戦闘班の仕様待ち。三つが手で分かれるように：斬る＝点＋短い沈み、受ける＝鈍い沈みだけ、弾く＝鋭い点が減っていく）
  guard:   [T_(.6, .1), C_(.55, .05, 120, .008, 0, .06)],
  parry:   [T_(1, 1), T_(.4, 1, .045), T_(.26, 1, .09), T_(.16, 1, .135), T_(.09, 1, .18)],
  guardbreak: [T_(1, .3), C_(1, .02, 380, .01, 0, .25), T_(.5, .6, .16), T_(.3, .5, .27)],
  heart:   [T_(.45, .05), T_(.3, .02, .19)], gate: [C_(.5, .05, 3600, 0, .3, .3), T_(1, .1, 4.05)]
};
// Android などの navigator.vibrate：[振動, 休み, …] ms。強さは出せないので長さに置き換える
const seq = p => { const o = []; let t = 0; for (const e of p) { const a = e.t * 1000, len = Math.max(6, Math.round((e.d ? e.d * 1000 * e.i : 26 * e.i))); if (a > t && o.length) { o.push(Math.round(a - t)); t = a; } else if (!o.length) t = a; if (o.length % 2) o[o.length - 1] = Math.max(o[o.length - 1], len); else o.push(len); t += len; if (t > 1200) break; } return o; };
const fam = n => /hit3?$|heavy$/.test(n) ? 'hit' : /swing$/.test(n) ? 'swing' : /hurt|down/.test(n) ? 'hurt' : n;
let lf = '', last = 0, lv = 0, on = true; export const setHaptics = v => { on = v; };
const RANK = { gallop: 0, nearmiss: 1, dodge: 1, pickup: 1, bell_hold: 1, heart: 1, charged: 1 };
let LB = null; const pon = () => { try { if (!LB) { LB = document.createElement('label'); LB.setAttribute('aria-hidden', 'true'); LB.style.display = 'none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); LB.append(i); LB.addEventListener('click', e => e.stopPropagation()); document.head.append(LB); } LB.click(); } catch { } };
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent ?? '') || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
function iosu(p, k) { if (!IOS || typeof document === 'undefined') return; const L = []; for (const e of p) { if (e.i * k < .18) continue; const t = e.t * 1000, n = e.d ? Math.min(5, Math.max(1, Math.round(e.d * 1000 * e.i / 45))) : e.i * k > .85 ? 2 : 1; for (let j = 0; j < n; j++) L.push(t + j * 38); } L.sort((a, b) => a - b); let q = -99; for (const t of L) { if (t - q < 28) continue; q = t; t < 5 ? pon() : setTimeout(pon, t); } }
export function hap(name, k = 1) {
  if (!on) return false; const p = PATTERNS[name]; if (!p) return false; const now = performance.now(), r = /_swing$/.test(name) ? 1 : RANK[name] ?? 3; if (now - last < 90 && r < lv || now - last < 45 && fam(name) === lf) return false; last = now; lv = r; lf = fam(name); // 強い出来事の直後に弱い物で上書きしない。音と game.js の両方から同じ瞬間に呼ばれても一度だけ
  const h = globalThis.webkit?.messageHandlers?.haptic; if (h) { h.postMessage({ name, k, events: p }); return true; }
  if (r > 0 && !navigator.vibrate) { iosu(p, k); return true; } if (r === 0 || !navigator.vibrate) return false; try { return navigator.vibrate(seq(p.map(e => ({ ...e, i: e.i * k })))); } catch { return false; }
}
