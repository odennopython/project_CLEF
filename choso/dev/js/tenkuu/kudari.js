// 大陸の外へ落ちたら（docs/92 の 2、docs/95 §3）：雲を抜けて、真下の地上の空へ出て、帆で好きな所へ降りる。命も名残も減らさない
//  幕は黒でなく雲の白。地上の図を読み直す（tenkuu.js の deru → world の ready）間は、その白の中を落ち続ける
import { O } from './kazu.js';
let el = null, URL9 = null;
/** 雲の切れ端：縦に継ぎ目無く繰り返す、横長にほぐれた霧（一度だけ作る。128×256） */
function kire() {
  if (URL9) return URL9; const w = 128, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h), F = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }, ss = t => t * t * (3 - 2 * t);
  const no = (u, v, W, H) => { const a = Math.floor(u), b = Math.floor(v), p = ss(u - a), q = ss(v - b), g = (i, j) => F(((a + i) % W + W) % W, ((b + j) % H + H) % H); return (g(0, 0) * (1 - p) + g(1, 0) * p) * (1 - q) + (g(0, 1) * (1 - p) + g(1, 1) * p) * q; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = 0, a = .5, s = 0; for (let o = 0; o < 5; o++) { const W = 2 << o, H = 5 << o; v += a * no(i / w * W + o * 3, j / h * H, W, H); s += a; a *= .55; } v /= s; const k = (j * w + i) * 4, t = Math.max(0, Math.min(1, (v - .34) / .34)); d.data[k] = 214 + 41 * t; d.data[k + 1] = 221 + 34 * t; d.data[k + 2] = 230 + 25 * t; d.data[k + 3] = 255 * ss(t); }
  x.putImageData(d, 0, 0); return URL9 = c.toDataURL();
}
/** 雲の白を掛ける・晴らす。切れ端が下から上へ流れ、落ちている事が分かる */
export function kumo(v) {
  if (typeof document === 'undefined') return; if (v) { if (el) return; el = document.createElement('div'); el.id = 'kumomaku'; el.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;opacity:0;transition:opacity .55s ease-in;background:linear-gradient(#dfe6ee,#c4cfdb 60%,#aebccb)';
    for (const [sz, by, op] of [[70, 2.6, .55], [130, 1.5, .85], [260, .8, .6]]) { const i = document.createElement('i'), H = sz * 2; i.style.cssText = `position:absolute;left:0;right:0;top:0;height:calc(100% + ${H}vw);background:url(${kire()}) ${Math.random() * 100 | 0}vw 0/${sz}vw ${H}vw repeat;opacity:${op};will-change:transform`; el.append(i); i.animate?.([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(0,-${H}vw,0)` }], { duration: by * 1000, iterations: Infinity }); }
    (document.getElementById('stage') ?? document.body).append(el); void el.offsetWidth; el.style.opacity = 1; } else if (el) { const e = el; el = null; e.style.transition = 'opacity 1.6s ease-out'; e.style.opacity = 0; setTimeout(() => e.remove(), 1700); } }
/** 出る所：都と野は地上の絵の北に続いているので、真下は北の岸の空になる。東西はそのまま。まわり 420m の一番高い山より 190m 上 */
export function deguchi(W, p) { const x = Math.max(-1750, Math.min(1750, p.x - O.x)), z = -2330; let h = 0; for (let i = -3; i <= 3; i++) for (let j = 0; j <= 4; j++) h = Math.max(h, W.raw(x + i * 110, z + j * 105)); return [x, h + 190, z]; }
/** 落ちる。c は tenkuu.js の c、dame() は、地上を読めなかった時に元の所へ戻す手 */
export async function kudaru(c, W, dame) {
  const P = c.P, p = P.pos, t0 = performance.now(), wait = ms => new Promise(r => setTimeout(r, ms)), moto = p.clone(); kumo(1); c.A.play?.('amb/gust', { self: 1, dB: 6, r: .8 }); await wait(600); c.mode = 'wait'; c.clearFoes(); c.tojiru(); P.cl = null; P.c = null; P.cn = ''; P.hop = 0; P.yv = 0; P.fy = undefined;
  try { const [x, , z] = deguchi(W, moto); p.set(x, 400, z); await W.ready(x, z); const [x1, y1, z1] = deguchi(W, moto); p.set(x1, y1, z1); } catch (e) { console.error('地上へ出られない', e.message); p.copy(moto); await dame(); kumo(0); c.tip('通信切断', 5); return; }
  c.A.play?.('amb/gust', { self: 1, dB: 4, r: .9 }); if (performance.now() - t0 < 2200) await wait(2200 - (performance.now() - t0)); // 早く読めても、雲の中は 2 秒ほど
  P.face = c.cam.yaw = 0; c.cam.pitch = -.1; c.cam.f = null; P.cape.first = true; P.inAir = 1; P.yv = -6; P.safe = 2; c.mode = 'play'; c.yobi(); c.ho(); const q = p.clone(); await c.shitami(3000); p.copy(q); P.yv = 0; P.fy = undefined; if (!P.gl) c.ho(); c.cam.f = null; { const m = c.ctx?.maxSt?.(); if (m > 0) { P.stm = m; P.stW = 0; if (P.gl) P.gl.tare = 0; } } /* 雲に包まれている間に、息が満ちる。押しっぱなしの人は、眺めが開いて 3 秒で沈み始めていた（docs/94 §54） */ c.save(); kumo(0);
}
