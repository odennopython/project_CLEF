// 敵ぜんたいに効く、共通の決まり。種類ごとの頭は変えずに、外から同じに掛ける。
//  1. 見える距離：近い 26体までは 165m から姿が見え、ゆっくりした間隔で暮らしを続ける。それより多い者は 64m から
//  2. 主（f.chief）：ひるまない／一組終えると、間を置かずもう一組／残り半分で一度吠え、技の後の隙が短く、足が速くなる。予兆の長さは変えない（見てから避けられる約束は、主でも守る）
//  3. 装い：同じ体でも、色・背負い物・塩の付き方で別人に見せる（置いた所と名で決まり、会い直しても同じ）
import { THREE } from './engine.js';
import { step, struck } from './mure.js';
const V3 = THREE.Vector3, FARN = 26, FAR = 165; let t0 = -9;
const HALF = f => f.hp < f.max * .5;
export function rules(dt, ctx) {
  const { foes, P, T, near } = ctx; if (T - t0 > .5 || T < t0) { t0 = T; const L = foes.filter(f => !f.dead && !f.boss).sort((a, b) => near(a, P) - near(b, P)); L.forEach((f, i) => f.far8 = i < FARN ? FAR : 0); }
  for (const f of foes) { if (f.ext && !f.wrap8) wrap(f, ctx); if (f.chief && !f.dead) chief(f, dt, ctx); }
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
