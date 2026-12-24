// 敵ぜんたいに効く、共通の決まり。種類ごとの頭は変えずに、外から同じに掛ける。
//  1. 見える距離：近い 26体までは 165m から姿が見え、ゆっくりした間隔で暮らしを続ける。それより多い者は 64m から
//  2. 主（f.chief）：ひるまない／一組終えると、間を置かずもう一組／残り半分で一度吠え、技の後の隙が短く、足が速くなる。予兆の長さは変えない（見てから避けられる約束は、主でも守る）
//  4. 画面の外から殴らない：カメラに体が入っていない者は、攻めを始めない（見られないまま間近に2.5秒居た時だけ、始めてよい）。種類も主も同じ。始めた続きの技は止めない
//  5. 瓶へ踏み込む：遊び手が飲み始めて0.12〜0.46秒、2〜7m に居て見えている者のうち一人だけが、間を詰めて襲う（0.8秒に一人）
//  3. 装い：同じ体でも、色・背負い物・塩の付き方で別人に見せる（置いた所と名で決まり、会い直しても同じ）
import { THREE } from './engine.js';
import { step, struck } from './mure.js';
import { NOMI } from './nomi.js';
const V3 = THREE.Vector3, FARN = 26, FAR = 165; let t0 = -9;
const HALF = f => f.hp < f.max * .5;
export function rules(dt, ctx) {
  const { foes, P, T, near } = ctx; if (T - t0 > .5 || T < t0) { t0 = T; const L = foes.filter(f => !f.dead && !f.boss).sort((a, b) => near(a, P) - near(b, P)); L.forEach((f, i) => f.far8 = i < FARN ? FAR : 0); }
  view(dt, ctx); sip(ctx);
  for (const f of foes) { if (f.ext && !f.wrap8) wrap(f, ctx); if (f.chief && !f.dead) chief(f, dt, ctx); }
}
// ---- 画面の外 ----
const e0 = new V3(), q0 = new THREE.Quaternion(); // 体の三つの高さのどれかが画に入っていれば、見えている（間近の大きな主は、頭が画の上へ出る）
export function inView(f, ctx) { const c = ctx.R?.cam; if (!c?.quaternion || !c.fov) return true; const ty = Math.tan(c.fov * Math.PI / 360) / (c.zoom || 1), H = (f.h ?? 1.7) * ((f.sc ?? 1) > 1.6 ? f.sc : 1); q0.copy(c.quaternion).invert(); for (const k of [.3, .6, .95]) { e0.set(f.pos.x, f.pos.y + H * k, f.pos.z).sub(c.position).applyQuaternion(q0); const z = -e0.z; if (z > .1 && Math.abs(e0.x) < z * ty * c.aspect * .90 && Math.abs(e0.y) < z * ty * .96) return true; } return false; }
const REACH = c => c && (c.hit || c.shoot || c.cast || c.boom || c.touch || c.ring);
function view(dt, ctx) {
  const { foes, P, near } = ctx; for (const f of foes) { if (f.dead || !f.aggro) { f.off8 = 0; continue; } if (inView(f, ctx)) { f.off8 = 0; continue; } f.off8 = (f.off8 ?? 0) + dt; if (REACH(f.c)) continue; if (!(near(f, P) - (f.r ?? .4) - P.r < 1.6 && f.off8 > 2.5)) f.cd = Math.max(f.cd ?? 0, .12); }
}
/** 見えていない者が回り込む向き（横の速さ）。見えていれば undefined */
export const intoView = (f, ctx) => f.off8 > .25 && ctx.cam && ctx.near(f, ctx.P) < 8 ? 2.1 * (Math.sign(ctx.wrap(ctx.angTo(ctx.P, f) - ctx.cam.yaw)) || 1) : undefined;
// ---- 瓶 ----
let sipT = -9, lag8 = .2, pt8 = 9;
function sip(ctx) {
  const { foes, P, T, near, W } = ctx; if (sipT > T) sipT = -9; if (P.cn !== 'drink') { pt8 = 9; return; } if (P.t < pt8) lag8 = .12 + Math.random() * .34; pt8 = P.t; /* 手の動きを見てから。いつも同じ速さでは反応しない */ if (P.t < lag8 || P.t > .6 || P.dead || T - sipT < .8) return; let b = null, bd = 9; for (const f of foes) { if (f.dead || !f.aggro || f.boss || f.kuse === 2 || f.kind === 'archer' || f.kind === 'monk' /* 臆病な者と、離れて撃つ者は来ない */ || f.under || f.hid || f.passive || f.fleeing || f.br8 || f.hi?.role || f.off8 || REACH(f.c) || f.c?.open || f.open) continue; const d = near(f, P) - (f.r ?? .4) - P.r; const N = NOMI[f.kind], dy = f.fly ? 6 : 1.6; if (d < (N ? .3 : 1.4) || d > 6.3 || d > bd || Math.abs(f.pos.y - P.pos.y) > dy) continue; if (W.ray && W.ray(e0.copy(f.pos).setY(f.pos.y + 1.3).clone(), P.pos.clone().setY(P.pos.y + 1.2), .15) < .97) continue; b = f; bd = d; } // 物陰で飲めば来ない
  if (b) { sipT = T; b.rush8 = T + (NOMI[b.kind] ? 2 : 1.5); b.cd = 0; }
}
// 64m より先では、体だけを描く（影なし・道具なし。要の幟・旗・灯だけは残す）（背負い物・塩・灯の一つずつが、描く回数を増やすため）
function thin(q, d) {
  const far = d > 66 ? 1 : d < 62 ? 0 : q.thin8 ?? 0, B = q.body; if (!far && !q.thin8 || !B?.mesh) return; const roots = [B.root, B.r?.root, B.h?.root].filter(o => typeof o?.traverse === 'function'); if (!roots.length) return; // 馬に乗る者は、人と馬で体が二つ
  q.thin8 = far; if (!far) { for (const o of q.hid8 ?? []) o.visible = true; q.hid8 = null; if (q.flag8) q.flag8.castShadow = true; for (const R of roots) R.traverse(o => { if (o.isSkinnedMesh && !q.shade8) o.castShadow = true; }); return; }
  B.mesh.castShadow = false; if (q.flag8) q.flag8.castShadow = false; const H = q.hid8 ??= new Set(); for (const R of roots) R.traverse(o => { if (o.isSkinnedMesh) o.castShadow = false; else if ((o.isMesh || o.isSprite) && o !== B.mesh && o !== q.flag8 && !q.keep8?.has(o) && o.visible) { o.visible = false; H.add(o); } }); // 技が出し直した道具も、そのつど隠す
}
// 遠くで気づいていない者は、間を空けて動かす（34m から二コマに一度、70m から四コマに一度。間引きは見えない）
function wrap(f, ctx) { const E = f.ext, ai = E.ai; f.wrap8 = 1; if (!f.who && f.kind !== 'boss_oldrek') { const h0 = f.onHit; f.onHit = h => { h = struck(f, h, ctx); const r = (h0 ? h0.call(f, h) : h) ?? h; return h.fall && !f.boss && (r.blocked || r.ps < h.ps) ? { ...h, dm: Math.max(r.dm ?? 0, h.dm * .6) } : r; /* 落ちながらの一撃は、盾も殻も止められない */ }; } let n = Math.random() * 4 | 0, acc = 0; f.ext = { ...E, ai: (q, dt, c) => { const d = c.near(q, c.P); thin(q, d); if (!q.boss && !q.aggro && d > 34) { acc += dt; if (++n % (d > 70 ? 4 : 2)) return; dt = Math.min(.12, acc); } acc = 0; if (step(q, dt, c)) return; ai(q, dt, c); } }; }
function chief(f, dt, ctx) {
  if (!f.ch8) { f.ch8 = { on: 0, more: 0, half: 0 }; f.tough = 1; } const q = f.ch8, c = f.c, hit = c && (c.hit || c.boom || c.cast || c.shoot || c.touch), end = hit && f.t > Math.max(c.hit2?.[1] ?? 0, c.hit?.[1] ?? 0, c.boom?.[0] ?? 0, c.shoot?.[0] ?? 0, c.cast?.[0] ?? 0);
  if (hit) q.on = 1; else if (q.on && !c) { q.on = 0; if (!q.more) { q.more = 1; f.cd = Math.min(f.cd, .12); } else q.more = 0; } // 一組多い
  if (!q.half && HALF(f) && f.aggro) { q.half = 1; ctx.A.roar?.(); ctx.shake(.5); ctx.ring?.(f.pos, 5, 8, 0); ctx.dust(f.pos, 26, 1.6); f.br = (f.br ?? 1.3) * 1.5; }
  if (q.half) { if (end && !f.comb?.length && !c.open && !c.shoot && !c.cast) f.t += dt * .55; if (!c && f.cd > 0) f.cd -= dt * .7; if (!c && f.aggro && !ctx.P.dead) { const v = Math.hypot(f.vx ?? 0, f.vz ?? 0); if (v > .6) { const s = Math.sin(f.face), k = Math.cos(f.face); ctx.W.move(f.pos, (f.vx * k + f.vz * s) * .28 * dt, (-f.vx * s + f.vz * k) * .28 * dt, f.r); } } }
}
// ---- 装い ----
const PAL = [[1, 1, 1], [1.12, .98, .80], [.78, .86, 1.02], [1.10, .80, .70], [.84, .94, .80], [.70, .70, .74], [1.18, 1.12, 1.02], [.92, .82, .96]];
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17);
/** 雑兵の体に、色と背負い物と塩を付ける。G は道具の形、prop は道具の材、salt は塩の材 */
export function dress(f, d, G, prop, salt) {
  const h = hash(`${d.site?.id ?? ''}${Math.round(d.x * 3)},${Math.round(d.z * 3)}${d.own ?? ''}`), r = i => ((h >>> (i * 3)) & 7), m = f.body.mat; if (!m || !G) return; const c = PAL[r(0)], j = .94 + .02 * r(1); m.color.r *= c[0] * j; m.color.g *= c[1] * j; m.color.b *= c[2] * j;
  const on = (bone, g, mat, p, e, s) => { if (!g) return; const o = new THREE.Mesh(g, mat); o.position.set(...p); o.rotation.set(...e); o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; (f.body.b[bone] ?? f.body.root).add(o); };
  // 背：何も無い者が半分。荷・棺板・釣り籠の代わりの桶・束ねた布・円匙
  [null, () => on('chest', G.load, prop, [0, -.05, -.20], [0, 0, 0], .8), null, () => on('chest', G.spade, prop, [.06, .02, -.19], [0, .3, 2.5], .9), () => on('hips', G.bucket, prop, [.20, -.02, -.06], [0, .4, .1], .62), null, () => on('chest', G.futon, prop, [0, .10, -.20], [1.5, 0, 1.57], .62), null][r(2)]?.();
  // 塩：片方の肩、兜の上、背。大きい者ほど多い
  const k = (r(3) < 3 ? 0 : r(3) < 6 ? 1 : 2) + (d.sc > 1.3 || d.chief ? 3 : 0), at = [['clavR', [-.10, .06, 0]], ['head', [.03, .17, -.02]], ['chest', [.07, .16, -.13]], ['clavL', [.11, .05, -.01]], ['chest', [-.08, .02, -.15]]]; for (let i = 0; i < k && i < 5; i++) { const [b, p] = at[(i + r(4)) % 5]; on(b, G.rock, salt, p, [i * 1.7 + r(5), r(1), i], (.20 + .03 * r(i % 5)) * (d.sc > 1.3 ? 1.25 : 1)); }
}
