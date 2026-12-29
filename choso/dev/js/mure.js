// 群れの要（docs/30 §2「先に見つけ、観察し、攻め方を考える」）
//  人の敵が三人以上で居れば、そのうち一人が要。遠くから見て分かる印を持つ
//   鐘の者：腰に手鐘と琥珀の灯。気づくと手鐘を三つ振る。振り終えると、群れの全員が起きる。振り終える前に打てば、誰も起きない
//   指図の者：背に長い幟。生きている間、囲む者が順に、間を置かず攻めてくる
//   射手：弓。高い所から狙う
//   旗持ち・灯持ち：背より高い印（shirushi.js）。kaname で置いた時だけ。二人からの組でも、一人でも印は立つ
//  要が倒れると、戦っている残りが崩れる：近い二人は膝を崩し、ほかは走って離れ、戻っても一人ずつしか攻めない
//  音：刃で石を打つと、一人だけが確かめに来る。ほかは手を止めて耳を澄ます
import { THREE } from './engine.js';
import { MF } from './moves_foes.js';
import { brink } from './high.js';
import * as MARK from './shirushi.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), S = Math.sin, C = Math.cos;
const HUMAN = new Set(['axe', 'spear', 'elite', 'resident', 'archer', 'knight', 'icehusk']); let E, groups = [], t0 = -9, fallT = -9, lastFl = null, clothT = { value: 0 };
let W8 = null; export const setup = e => { E = e; MARK.setup(e); }; export const reset = () => { MARK.reset({ W: W8 ?? {} }); groups = []; t0 = -9; lastFl = null; };
const own = f => f.def?.k ?? f.kind, awake = f => f.aggro && !f.dead;
const mates = g => g.list.filter(f => !f.dead && f !== g.key);
/** 今この者が、同時に何人まで攻めてよい群れに居るか。要を失った群れは一人ずつ */
export const limit = (f, n) => f.mu8?.broke || f.dis8 ? 1 : n;
export const label = f => f.mu8?.key === f ? f.mu8.type : null;

// 印を付ける
const banner = () => { const g = new THREE.PlaneGeometry(.46, 1.75, 5, 16).translate(.25, -.875, 0), m = new THREE.MeshStandardMaterial({ color: 0x4a2019, roughness: .95, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.t8 = clothT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t8; varying vec2 q8;').replace('#include <begin_vertex>', 'q8=uv; vec3 transformed=position; { float k=uv.x*.65+(1.-uv.y)*.55; transformed.z+=k*(.11*sin(t8*2.6+uv.y*5.)+.05*sin(t8*5.3+uv.x*6.+uv.y*9.)); transformed.x-=.05*k*(1.+sin(t8*1.7)); }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 q8; float h8(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n8(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h8(i),h8(i+vec2(1,0)),f.x),mix(h8(i+vec2(0,1)),h8(i+1.),f.x),f.y); }').replace('#include <color_fragment>', `#include <color_fragment>
 { vec2 p=q8*vec2(1.,3.8); float e=n8(p*vec2(9.,5.))*.6+n8(p*24.)*.4; float edge=min(min(q8.x,1.-q8.x)*2.6,q8.y*1.5); if(edge<.16*e||q8.y<.16*e+.05*n8(vec2(q8.x*14.,3.))) discard; float w=n8(p*3.)*.6+n8(p*11.)*.4; diffuseColor.rgb*=.55+.75*w; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.40,.36),smoothstep(.62,.9,w)*.55); vec2 c=(q8-vec2(.5,.66))*vec2(1.,3.8); float r=length(c); float ring=smoothstep(.055,.03,abs(r-.27))+smoothstep(.04,.02,abs(c.x))*step(abs(c.y),.27); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.64,.52),clamp(ring,0.,1.)*(.55+.4*w)); }`); }; return new THREE.Mesh(g, m); };
let glowM; const amber = () => { const s = new THREE.Sprite(glowM ??= new THREE.SpriteMaterial({ map: E.glow(), color: new THREE.Color(2.8, 1.5, .5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: .8 })); s.scale.setScalar(.6); return s; };
function mark(f, type) {
  const b = f.body.b, G = E.G, M = E.MT.prop, put = (bone, g, p, e, s) => { if (!g || !b[bone]) return null; const m = new THREE.Mesh(g, M); m.position.set(...p); m.rotation.set(...e); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; b[bone].add(m); return m; };
  if (type === 'kane') { f.bell8 = put('hips', G.handbell, [.20, -.10, .06], [0, 0, 0], 1.25); const l = put('hips', G.lantern, [-.20, -.06, .04], [0, 0, 0], .7); if (l) { const s = amber(); s.position.y = -.24; l.add(s); } }
  if (type === 'sashizu') { put('chest', G.staff, [.07, .42, -.20], [-.06, 0, -.05], 1.25); const fl = banner(); fl.castShadow = true; fl.frustumCulled = false; fl.position.set(.07, 1.62, -.24); fl.rotation.set(0, .2, 0); b.chest.add(fl); f.flag8 = fl; }
}
// ---- 旗・灯が倒れた：近くで戦っている者が立ちすくむ。その後も、間が揃わない ----
function fell(k, o, ctx) {
  const { T, P, near, foes } = ctx, g = k.mu8; if (g?.key === k) g.broke = T; const L = foes.filter(f => f !== k && !f.dead && !f.boss && !f.chief && !f.under && !f.def?.who && !MARK.TALL[f.def?.kaname] && HUMAN.has(own(f)) && Math.hypot(f.pos.x - k.pos.x, f.pos.z - k.pos.z) < 18 && Math.abs(f.pos.y - k.pos.y) < 8).sort((a, b) => near(a, P) - near(b, P)); let n = 0;
  for (const f of L) { f.dis8 = o.kind; f.fell9 = { t: T, at: k.pos.clone() }; const c = f.c, w = c?.hit2 && f.t > c.hit[1] ? c.hit2[0] : c?.hit?.[0] ?? c?.shoot?.[0], wind = w !== undefined && f.t < w - .03; f.comb = []; /* 振りかぶり・狙いの途中：その場で止まる。倒した直後に、理由の分からない一撃を出さない（刃がもう届いている時だけは、そのまま振り抜く） */
    f.cd = Math.max(f.cd ?? 0, 1); if (f.aggro && !f.hi?.role) f.br8 = { t: T, how: 'daze', n, d: (wind ? 0 : o.kind === 'akari' ? .50 : .15) + (wind ? n++ * 0 : Math.min(4, n++) * .13), /* 灯は、落ちて燃え上がるのに合わせてのけぞる */ len: 2.3 + Math.random() * .7, at: k.pos.clone(), lost: o.kind === 'akari', p: P.pos.clone() }; } 
}
// ---- 組分け：同じ所に置かれた人の敵を、要を中心にまとめる ----
function gather(ctx) {
  const L = ctx.foes.filter(f => !f.dead && !f.boss && !f.chief && !f.mu8 && HUMAN.has(own(f)) && !f.def?.who && !f.def?.perch && f.def?.site?.id !== 'shima_mura' && (f.born8 ??= ctx.T) + 1.6 < ctx.T); 
  for (const f of L) if (MARK.TALL[f.def.kaname] && !f.mark9) MARK.put(f, f.def.kaname, ctx);
  for (const f of L) { if (MARK.TALL[f.def.kaname]) continue; const g = groups.find(g => !g.broke && !g.key.dead && Math.hypot(f.home.x - g.key.home.x, f.home.z - g.key.home.z) < 14 && Math.abs(f.home.y - g.key.home.y) < 7); if (g) { g.list.push(f); f.mu8 = g; } } const big = f => MARK.TALL[f.def.kaname]; if (L.filter(f => !f.mu8).length < 3 && !L.some(big)) return; // 遅れて作られた者は、近くの群れへ入る
  const score = f => f.def.kaname ? 99 : own(f) === 'elite' ? 6 : f.def.job?.id && own(f) === 'resident' ? 5 : f.J && /watch|guard/.test(f.def.job?.k ?? '') ? 5 : own(f) === 'archer' ? 4 : own(f) === 'spear' ? 2 : own(f) === 'axe' ? 1 : .5;
  for (const key of L.sort((a, b) => score(b) - score(a))) { if (key.mu8 || key.mark8) continue; const m = L.filter(f => !f.mu8 && (f === key || !big(f)) && Math.hypot(f.home.x - key.home.x, f.home.z - key.home.z) < 14 && Math.abs(f.home.y - key.home.y) < 7); if (m.length < (big(key) ? 1 : 3)) continue; const type = key.def.kaname ?? (own(key) === 'elite' ? 'sashizu' : own(key) === 'archer' ? 'yumi' : 'kane'), g = { key, type, list: m, broke: 0, rung: 0, t: ctx.T }; m.forEach(f => f.mu8 = g); mark(key, type); key.mark8 = 1; if (type === 'sashizu') { key.max = Math.round(key.max * 1.15); key.hp = Math.round(key.hp * 1.15); } groups.push(g); }
}
export function tick(dt, ctx) {
  const { T, P, foes, near } = ctx; clothT.value = T; W8 = ctx.W; MARK.tick(dt, ctx, fell); if (T - t0 > .5 || T < t0) { t0 = T; const on = new Set(foes); groups = groups.filter(g => { g.list = g.list.filter(f => on.has(f)); if (g.list.length && (g.broke || g.list.includes(g.key))) return true; g.list.forEach(f => f.mu8 = null); return false; }); gather(ctx); }
  if (P.plunge) fallT = T; // 落ちながらの斬り
  // 刃が石を打った
  if (P.fl?.wall && P.fl !== lastFl) { lastFl = P.fl; call(ctx, P.pos.clone().add(v(S(P.face) * 1.1, 0, C(P.face) * 1.1)), 20); }
  for (const g of groups) {
    if (!g.broke && g.key.dead && !MARK.TALL[g.type]) { g.broke = T; const L = mates(g).filter(awake).sort((a, b) => near(a, P) - near(b, P)); L.forEach((f, i) => f.br8 = { t: T, how: i < 2 ? 'stag' : 'flee', d: i * .12, len: 4 + Math.random() * 1.6 }); if (L.length) ctx.A.play?.('v_soldier/alert', { p: g.key.pos.clone(), dB: 2, r: .8 }); }
    if (g.broke) continue; const k = g.key;
    if (g.type === 'kane' && !g.rung && !k.aggro) { const up = mates(g).find(f => awake(f) && near(f, k) < 24); if (up) { g.up ??= T; if (T - g.up > 1.1) { k.aggro = 1; k.sus = 1.2; k.seen ??= { x: P.pos.x, y: P.pos.y, z: P.pos.z }; k.seenT = T; } } else g.up = undefined; }
    if ((g.type === 'sashizu' || g.type === 'hata') && awake(k) && T > (g.next ?? 0) && !k.c && near(k, P) < 18) { const L = mates(g).filter(awake); if (L.length) { g.next = T + 7 + Math.random() * 4; k.play('mu_point'); L.sort((a, b) => near(a, P) - near(b, P)).slice(0, 2).forEach((f, i) => f.cd = Math.min(f.cd, .9 + i * .7)); } }
  }
}
/** 音がした。いちばん近い一人だけが確かめに来る。ほかは手を止める */
export function call(ctx, p, r) {
  const D = f => Math.hypot(f.pos.x - p.x, f.pos.z - p.z), L = ctx.foes.filter(f => !f.dead && !f.aggro && !f.boss && !f.under && !f.hid && !f.sleep && !f.passive && !f.def?.who && !f.def?.perch && !f.still && !/sleep/.test(f.def?.job?.k ?? '') && (HUMAN.has(own(f))) && D(f) < r && Math.abs(f.pos.y - p.y) < 6).sort((a, b) => D(a) - D(b)); if (!L.length || L.some(f => f.inv8)) return null;
  const f = L.find(f => !label(f)) ?? L[0]; f.inv8 = { p: p.clone(), t: 0, x: f.pos.x, z: f.pos.z, gone: 0 }; f.halt = 0; ctx.A.play?.('v_soldier/idle', { p: f.pos.clone().setY(f.pos.y + 1.6), dB: -4 }); for (const o of L) if (o !== f && o.sus !== undefined) { o.sus = Math.max(o.sus, .42); o.seenT = ctx.T; o.seen ??= { x: p.x, y: p.y, z: p.z }; } return f;
}
/** 音の所まで歩き、見回し、戻る。まだ気づいていない者の足（jobs.js と foes.js の「暮らし」から呼ぶ） */
export function probe(f, dt, ctx) {
  const q = f.inv8; if (!q) return null; if (f.aggro || f.dead) { f.inv8 = null; return null; } q.t += dt; const x = q.p.x - f.pos.x, z = q.p.z - f.pos.z, l = Math.hypot(x, z);
  if (q.look) { if (f.cn !== 'mu_look') { f.inv8 = null; if (f.J) { f.home_ = 1; f.J.step = null; } else f.back = 1; } return [0, 0]; }
  if (q.t < .7) { f.turn(Math.atan2(x, z), 3, dt); if (f.c && !f.c.hit) { f.c = null; f.cn = ''; } return [0, 0]; } // まず振り向く
  if (q.t - q.gone > 1.2) { if (Math.hypot(f.pos.x - q.x, f.pos.z - q.z) < .35 && q.t > 2) q.look = 1; q.gone = q.t; q.x = f.pos.x; q.z = f.pos.z; } if (l < 1.5 || q.t > 14) q.look = 1;
  if (f.J) f.st = E.stand(f); f.turn(Math.atan2(x, z), 4, dt); const sp = 1.45 * Math.max(.2, C(Math.atan2(x, z) - f.face)), vx = S(f.face) * sp, vz = C(f.face) * sp; if (brink(ctx.W, f, vx, vz, 1.5)) q.look = 1; if (q.look) { f.play('mu_look'); return [0, 0]; } return [vx, vz];
}
/** 頭の前に入る。1 を返したら、この一コマは終わり */
export function step(f, dt, ctx) {
  const g = f.mu8; if (!g && !f.dis8 || f.dead || f.chief) return 0; const { T, P, A, near, angTo } = ctx;
  if (f.dis8 && f.c?.hit && f.t > .05 && f.t < f.c.hit[0]) f.t -= dt * .28; // 合図を失い、振りかぶりが間延びする（予兆が約三割長い）
  if (g && f === g.key && g.type === 'kane') {
    if (!g.broke && f.aggro && !g.rung && !f.c && T > (g.again ?? 0) && near(f, P) > 1.2) { if (mates(g).some(q => !q.aggro)) { f.comb = []; f.play('mu_ring'); } else g.rung = T; }
    if (f.bell8) { const on = f.cn === 'mu_ring', h = f.body.b.handL; if (on && f.bell8.parent !== h) { h.add(f.bell8); f.bell8.position.set(0, -.10, .02); } else if (!on && f.bell8.parent === h) { f.body.b.hips.add(f.bell8); f.bell8.position.set(.20, -.10, .06); if (!g.rung) g.again = T + 1.8; } }
    if (f.cn === 'mu_ring') { f.turn(angTo(f, P), 2, dt); f.c.bells.forEach((t, i) => { if (f.t >= t && !f.fl['b' + i]) { f.fl['b' + i] = 1; A.bell?.(i === 2 ? .7 : .35); ctx.ring(f.pos.clone().setY(f.pos.y + .1), i === 2 ? 9 : 3, 12, 0); if (i === 2) { g.rung = T; const near8 = o => (o.mu8 === g ? 0 : 40) + near(o, f); for (const o of ctx.foes.filter(o => o !== f && !o.dead && !o.boss && !o.aggro && !o.under && !o.def?.who && !o.sleep && near(o, f) < 30 && Math.abs(o.pos.y - f.pos.y) < 9).sort((p, q) => near8(p) - near8(q)).slice(0, 7)) { // 起きるのは近い七人まで。周りに二十人居ても、囲みは読める数に収める
          o.aggro = 1; o.sus = 1.2; o.seenT = T; o.passive = 0; o.inv8 = null; o.cd = Math.max(o.cd ?? 0, .8 + Math.random()); } } } }); }
  }
  // 倒れた直後に起きた者も、まず倒れた印を見て立ちすくむ（起き抜けにすぐ斬りかからない）
  if (f.fell9) { const q = f.fell9; if (T - q.t > 3) f.fell9 = null; else if (f.br8) f.fell9 = null; else if (f.aggro && !f.hi?.role) { f.fell9 = null; f.br8 = { t: T, how: 'daze', n: 9, d: 0, len: 2.0 + Math.random() * .5, at: q.at, lost: 0, p: P.pos.clone() }; } }
  const b = f.br8; if (b) {
    if (T - b.t < b.d) return 0; if (b.how === 'daze') return daze(f, b, dt, ctx); if (b.how === 'stag') { f.br8 = null; if (f.clips && MF[f.clips.stag] && !f.under) { f.comb = []; f.open = 1; f.poise = f.pz; f.play(f.clips.stag); } return 0; }
    if (T - b.t > b.len || P.dead || P.cl || P.gl) { f.br8 = null; f.fleeing = 0; f.cd = 1 + Math.random(); return 0; } if (f.c || f.hi?.role) return 0; f.fleeing = 1; // 走って離れる。縁では止まり、向き直る
    let a = angTo(P, f) + .5 * S(f.ph0 * 9), ok = 0; for (const o of [0, .7, -.7, 1.4, -1.4]) { const x = S(a + o), z = C(a + o); if (!brink(ctx.W, f, x * 3, z * 3, 1.5) && (!ctx.W.ray || ctx.W.ray(f.pos.clone().setY(f.pos.y + .9), f.pos.clone().add(v(x * 1.6, .9, z * 1.6)), .2) > .9)) { a += o; ok = 1; break; } }
    if (!ok || near(f, P) > 12) { f.turn(angTo(f, P), 5, dt); E.finish(f, dt, ctx, 0, 0); return 1; } f.turn(a, 7, dt); E.finish(f, dt, ctx, S(f.face) * 4.3, C(f.face) * 4.3); return 1;
  } return 0;
}
// 立ちすくむ：のけぞり、倒れた印の方へ向き直って声を漏らし、手が止まる。灯を失った者のうち、遠い者は遊び手を見失い、一人だけが最後に見た所を探る
const VOX = { knight: 'v_knight/', archer: 'v_archer/' }, cry = (f, ctx, n, dB, r, delay) => ctx.A.play?.((VOX[own(f)] ?? 'v_soldier/') + n, { p: f.pos.clone().setY(f.pos.y + 1.6), dB, r: r * (f.vo ?? 1), ref: 11, max: 90, pri: 7, delay, late: .5 });
function daze(f, b, dt, ctx) {
  const { T, P, near } = ctx, u = T - b.t - b.d; if (f.hi?.role || P.dead) { f.br8 = null; f.open = 0; return 0; } if (!b.on) { if (f.c && f.cn === f.clips?.hurt) return 0; b.on = 1; f.comb = []; f.play('mu_lost'); f.cd = Math.max(f.cd ?? 0, .4);
    if (b.n === 0) cry(f, ctx, 'alert', 10, 1.14); else if (b.n === 1) cry(f, ctx, 'hurt', 7, 1.06, .22); else if (b.n === 2) cry(f, ctx, 'idle', 6, .96, .80); } // 叫び・息を呑む・呻き。三人まで
  if (u > b.len) { f.br8 = null; f.open = 0; if (f.cn === 'mu_lost') { f.c = null; f.cn = ''; } if (f.J) f.gaze = null; f.cd = .6 + Math.random() * 1.2; if (b.lost && near(f, P) > 8) { f.aggro = 0; f.sus = .3; if (!ctx.foes.some(o => o.inv8)) { f.inv8 = { p: b.p, t: 0, x: f.pos.x, z: f.pos.z, gone: 0 }; f.halt = 0; } else f.back = 1; } else if (b.n === 0) cry(f, ctx, 'alert', 4, .86); /* 立ち直った。隙の終わりも、声で分かる */ return 0; }
  if (f.c && f.cn !== 'mu_lost') return 0; /* 打たれた・膝を崩した：そちらを先に */ const back = u > Math.min(1.9, b.len - .6), t = back ? P.pos : b.at; if (f.J) f.gaze = { x: t.x, y: back ? t.y : t.y - .6, z: t.z }; f.turn(Math.atan2(t.x - f.pos.x, t.z - f.pos.z), back ? 3 : 6.5, dt); let vx = 0, vz = 0; if (u < .34) { const x = f.pos.x - b.at.x, z = f.pos.z - b.at.z, l = Math.hypot(x, z) || 1, s = 1.7 * (1 - u / .34); if (!brink(ctx.W, f, x / l * 3, z / l * 3, 1.2)) { vx = x / l * s; vz = z / l * s; } } /* 半歩、退く */ E.finish(f, dt, ctx, vx, vz); f.open = 1; return 1;
}
/** 受けた一撃：背から気づかれずに斬れば深く入る／頭の上から落ちて斬れば、どんな重い者も一度は膝を折る */
export function struck(f, h, ctx) {
  const { P } = ctx; if (f.dead || !h) return h; const o = { ...h };
  if (o.hv && o.ps >= 60 && ctx.T - fallT < .15) { o.fall = 1; if (!f.boss && !f.chief) o.ps = Math.max(o.ps, (f.pz ?? 30) * 1.05); else o.ps *= 1.25; }
  else if (!f.boss && !f.aggro && !f.under && Math.abs(ctx.wrap(ctx.angTo(f, P) - f.face)) > 1.9) { o.dm *= 1.9; o.ps = Math.max(o.ps, (f.pz ?? 30) * 1.05); }
  return o;
}
/** 名のある住人：殻が割れて人の顔が出るまでは、半分より下へは削れない。葬る機会に会う前に、斬り急いで終わらせない */
export const keep = (f, r) => r && !f.bare && !f.dead && f.hp - r.dm < f.max * .5 ? { ...r, dm: Math.max(0, f.hp - f.max * .5) } : r;
/** 気づく近さ：背から静かに寄れば体が触れるほどまで、上に居る者は見上げるまで気づかれにくい */
export function nearR(f, ctx, base) { const { P } = ctx, off = Math.abs(ctx.wrap(ctx.angTo(f, P) - f.face)), sp = Math.hypot(P.vx ?? 0, P.vz ?? 0); return off > 1.9 && sp < 2.6 && !P.c?.hit ? Math.min(base, f.r + 1.3) : base; }
/** 灯があれば 1.25倍遠くまで見え、消えれば半分。仕事のある者（jobs.js）も使う */
export const litK = f => f.dis8 === 'akari' ? .5 : f.mu8?.type === 'akari' && !f.mu8.broke ? 1.25 : 1;
export const viewK = (f, P) => (P.pos.y - f.pos.y > 2.4 && !P.gl ? .5 : 1) * litK(f);
