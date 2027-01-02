// 裏の道（docs/126、決めは docs/125 §7）：道を外れた人だけが見つける、一度きりの名残。満ち腹（喰い過ぎて動けない者）と、置いて行かれた貝
//  印・字・光は付けない。手掛かりは、水の粒が震えて昇る事だけ。割った・拾った印は S.got に残るので、休んでも、死んでも、開き直しても戻らない
//  形は katachi/ura/michibara.py が彫る。一つの体（骨 7 本）・一枚の皮。腹の中の水は、皮の色の中で昇って見えるだけで、光らせない
import { THREE } from './engine.js';
import { Lang, Rig, v, cl, dmp, eul, Q } from './rigs/core.js';
const { sin: S, cos: C, hypot: H, max, min, PI } = Math, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), GRAIN = 5, SPRAY = 4;
/** 満ち腹 [名, x, z, 向き（道の方へ、斜めに。後ろ姿だけだと岩に見えた）, 土地, 段, 渡す数, 皮の色] */
export const HARA = [
  ['ura_h1', -1093, 1557, -1.34, 'ashi', 1, 2600, [.86, .81, .73]], ['ura_h2', -1660, 910, 0.22, 'ashi', 2, 7800, [.60, .59, .46]], ['ura_h3', -476, 341, 2.41, 'oto', 3, 31200, [.60, .61, .53]],
  ['ura_h4', 482, -620, -1.07, 'sake', 3, 71800, [.58, .54, .49]], ['ura_h5', 1589, -364, -1.13, 'kuro', 4, 94800, [.50, .46, .44]]];
/** 置いて行かれた貝 [名, x, z, 土地, 段, 渡す数] */
export const KAI = [
  ['ura_k1', -1123, 605, 'ashi', 2, 2500], ['ura_k2', -365, 291, 'oto', 3, 10200], ['ura_k3', -392, 462, 'oto', 3, 17800], ['ura_k4', 1645, -142, 'kuro', 4, 40900],
  ['ura_k5', 1380, -1230, 'kuro', 4, 40900], ['ura_k6', 547, 1874, 'shio', 4, 40900], ['ura_k8', -260, -1801, 'shimo', 5, 53900]];
/** 地上の置き場を足す（game.js が一覧を組む時に一度だけ）。拠点の種類は ura：制圧・地図・埋め草の、どの数にも入らない */
export function narabeUra(W) {
  const oku = (id, x, z, region, level, foes, items) => { if (!W.sites.some(s => s.id === id)) W.sites.push({ id, kind: 'ura', x, z, r: 6, level, region, kumi: 1, foes, items, mech: [], life: [], doors: [] }); };
  for (const [id, x, z, a, r, lv, n, iro] of HARA) oku(id, x, z, r, lv, [{ k: 'michibara', x: 0, z: 0, a, ichi9: id, nokori: n, iro }], []);
  for (const [id, x, z, r, lv, n] of KAI) oku(id, x, z, r, lv, [], [{ id, kind: 'echo', value: n, x: 0, z: 0, ura9: 1 }]);
}

// ---------- 体 ----------
const HL = new Lang(['yure', 'hesu', 'kao', 'te', 'hara'], {}), I = HL.I, q1 = new Q(), q2 = new Q(), t1 = v(), t2 = v();
const MIZU = `
 { /* 腹の中の水：皮の薄い所ほど暗く透け、濃い筋が下から上へ昇る。光は足さない */
  float y9=vRP.y, m9=smoothstep(.16,.42,y9)*smoothstep(.62,.40,vRP.z)*smoothstep(1.16,1.0,abs(vRP.x)*1.25)*(1.-uMz.y); vec2 a9=vec2(atan(vRP.x,vRP.z+.16)*2.2,y9);
  vec3 e9=normalize(vViewPosition); a9+=vec2(e9.x,e9.y)*.16; float t9=uMz.x;
  float n9=vn(vec2(a9.x*2.1+sin(a9.y*5.+t9*.7)*.30,a9.y*2.6-t9*.42))*.62+vn(vec2(a9.x*5.3+7.,a9.y*5.2-t9*.80))*.38;
  float s9=smoothstep(.46,.66,n9), u9=smoothstep(.86,1.02,y9+.03*sin(a9.x*3.+t9*1.3)+.02*sin(a9.x*7.-t9*2.1)); /* 水の面：上の端は空いている */
  vec3 k9=mix(vec3(.58,.61,.59),vec3(1.02,1.05,1.02),s9); diffuseColor.rgb*=mix(vec3(1.),mix(k9,vec3(1.08,1.06,1.02),u9),m9*.86); }
`;
export class HaraBody extends Rig {
  constructor(scene, sc, o = {}) {
    super('c_michibara', scene, sc, { grain: 4.2, gamt: .0010, sss: .25, ...o }); this.lang = HL; this.mz = { value: new THREE.Vector2(rnd(0, 40), 0) }; const m = this.mat, f = m.onBeforeCompile, M = this.mz;
    m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uMz = M; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uMz;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.44,smoothstep(.30,.60,vRP.y)*smoothstep(.62,.40,vRP.z)*(1.-uMz.y)*.7);').replace(' gH=grn(vRP*uGh9.x);', MIZU + ' gH=grn(vRP*uGh9.x);'); };
    m.customProgramCacheKey = () => 'beasthara'; if (o.iro) m.color.setRGB(...o.iro); this.iki = rnd(0, 6); this.ya = this.yv = 0; this.kd = this.he9 = 0;
  }
  apply(p, pos, face, ground, dt, st = {}) {
    this.begin(pos, face, dt); const h = this.dt, W = this.w, J = this.J, he = max(p[I.hesu], this.he9 += ((this.ware9 ?? 0) * .15 - this.he9) * dmp(4, h)); this.mz.value.x += h * (1 + 2.2 * Math.abs(this.ya)); this.mz.value.y = min(1, he * 1.3);
    // 息：吸う時だけ大きく、吐く所で一度つかえる
    this.iki += h * 1.02 * (1 - he); const u = S(this.iki), br = (u > 0 ? u : u * .55) * .030 * (1 - he) + .010 * S(this.iki * 3.1) * max(0, -u) * (1 - he);
    /* 打たれた揺れ：水の袋として、二度三度返す */ this.yv += (-this.ya * 62 - this.yv * 3.4) * h; this.ya += this.yv * h; const yu = this.ya + p[I.yure] * .1, k0 = 1 - p[I.hara], sy = (k0 + br - yu * .16) * (1 - .78 * he), sx = (1 + (1 - k0) * .2 - br * .4 + yu * .09) * (1 + .10 * he), b = this.b.hara;
    for (const n of ['body', 'hara', 'ashi']) { W[n].p.copy(J[n]); W[n].q.identity(); } W.hara.p.y = J.hara.y * sy; b.scale.set(sx, sy, sx); eul(yu * .05, 0, yu * .06, W.hara.q);
    W.mune.p.copy(J.mune); W.mune.p.y += br * .25 - .07 * he; eul(br * .6 + .10 * he, 0, 0, W.mune.q);
    // 頭：近づいた人の方へ、地に付けたまま、少しだけ転がる
    this.kd += (cl(st.look ?? 0, -.55, .55) * (1 - he) - this.kd) * dmp(1.4, h); this.fk('atama', q1.copy(W.mune.q).multiply(eul(-.06 * Math.abs(this.kd) - p[I.kao], this.kd * .55, this.kd * .20, q2)));
    // 左の腕：手は腹に乗って、息と一緒に上下する。割れると落ちる
{ const y = (sy - 1) * .62 + p[I.te] * .04, a = Math.atan2(y, .62); this.fk('udeL', eul(-a * .5 + .20 * he, -yu * .05, a * .9 - .25 * he, q1)); W.udeL.p.addScaledVector(t1.set(1, 0, 0), (sx - 1) * .3); this.fk('udeR', eul(0, yu * .03, -br * .3, q1)); /* 落ちた腕は、肩が息に引かれる分だけ */ }
    this.end(); this.grip.copy(this.tip.copy(this.wp('atama', t2))); this.mid.copy(this.grip);
  }
  /** 打たれた：袋が揺れる */
  utare(k = 1) { this.yv += 5.2 * k; }
}

// ---------- 満ち腹 ----------
/** creatures.js の def と spawn を借りて、種を一つ足す */
export function install({ def, spawn, finish, STC, MC, CC, gy }) {
  const s = STC.michibara = HL.pose(null, {}); CC.michibara = [];
  MC.michibara = { hurt: HL.clip(s, [{ t: .14, kao: .22, te: 1, e: 'out' }, { t: 1.5, st: 1 }], {}), stag: HL.clip(s, [{ t: .14, kao: .22, te: 1, e: 'out' }, { t: 1.5, st: 1 }], {}), die: HL.clip(s, [{ t: .10, yure: 1.5, hara: -.05, kao: .3, e: 'out' }, { t: .85, hesu: .80, kao: .1, hara: 0, e: 'q' }, { t: 2.2, hesu: 1, kao: 0 }], { hold: 1, len: 99 }) };
  def('michibara', {
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'michibara', sc: 1.30, exact: 1, r: .74, h: .92, hp: 300, pz: 1e5, echo: 1, tough: 0, tr: .2, step: 9, view: 0, br: .5, swims: 1, body: (sn, sc) => new HaraBody(sn, sc, { iro: d.iro }) });
      f.naka = 'mizu'; f.passive = 1; f.ysh9 = 1; f.echo = d.nokori ?? 120; f.n9 = 0; f.ut9 = -9; f.life = 1e9;
      // 育った人の一太刀でも、着いたばかりの人の一太刀でも、三度で割れる
      f.onHit = h => {
        if (f.dead) return h; if (ctx.T - f.ut9 < .22) return { ...h, dm: 0, ps: 0 }; f.ut9 = ctx.T; f.n9++; f.body.utare(h.hv ? 1.4 : 1); f.body.ware9 = Math.min(2, f.n9); /* 打つたびに、少し萎む */ hane(ctx, f.body.wp('hara', v()).setY(f.pos.y + .9), 7 + f.n9 * 5, .8);
        if (f.n9 < 3) return { ...h, dm: f.max / 3, ps: 0 }; if (d.ichi9 && !ctx.S.got.includes(d.ichi9)) ctx.S.got.push(d.ichi9); ware(ctx, f); return { ...h, dm: f.hp + 1, ps: 0 };
      };
      kumu(ctx, f); return f;
    },
    ai(f, dt, ctx) { const d = ctx.near(f, ctx.P); f.aggro = 0; f.lookY = d < 9 && !f.dead ? cl(ctx.wrap(ctx.angTo(f, ctx.P) - f.face), -1.1, 1.1) : 0; f.pos.y = gy(f.pos.x, f.pos.z, f.pos.y + 1); if (!f.body.root.visible && !f.dead) return; finish(f, dt, ctx, 0, 0); }
  });
}
/** 皮の描き方を、幕の裏と同じく、画に出る前に組む（初めて見えた一コマで止まらないように） */
function kumu({ R }, f) { if (!(R.hold >= 0) || !R.r?.compileAsync) return; const m = f.body.mesh, L = m.layers.mask, end = () => { m.layers.mask = L; }; try { const t = R.r.getRenderTarget(); R.r.setRenderTarget(R.rt); R.r.compileAsync(m, R.cam, R.scene).then(end, end); m.layers.mask = 0; R.r.setRenderTarget(t); setTimeout(end, 4000); } catch { end(); } }
/** 皮の下から、水が少し跳ねて、そのまま昇る */
function hane({ FX }, p, n, k) { if (!FX?.put) return; for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), u = rnd(.2, 1) * k; FX.put(GRAIN, { x: p.x + S(a) * .3, y: p.y + rnd(-.3, .1), z: p.z + C(a) * .3 }, { x: S(a) * u, y: rnd(.3, 1.3), z: C(a) * u }, rnd(.007, .015), [.44, .52, .54], .95, rnd(.9, 1.7), { g: 1.1, d: 1.2, tu: 1.3, wi: .1, st: .02, em: 1 }); } }
/** 地面に濡れた跡を残す（kizu.js の跡。血と同じ仕組みで、色は水） */
function nurasu({ KZ }, c) { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .35 + Math.sqrt(i / 16) * 1.5; KZ?.drop?.({ x: c.x + S(a) * r, z: c.z + C(a) * r, r: rnd(.05, .10), u: S(a), w: C(a), dr: [.44, .50, .51] }, c.y + .02); } }
/** 割れる：溜めた水が空へ昇り切り、その後、残りの筋が主人公へ来る */
function ware(ctx, f) {
  const { FX, P } = ctx, c = f.pos.clone(); ctx.A.play?.('amb/tide_rise', { p: c.clone(), dB: 1, r: 1.25 }); ctx.A.splash?.(.7); nurasu(ctx, c); let t = 0; if (!FX?.put) return;
  const me = { o: f.body.root, tick(dt) { t += min(dt, .05); if (t > 2.6) { FX.src.delete(me); return; }
    /* 昇る水：腹の広さから、震えながら、だんだん速く */ if (t < 1.5) for (let i = 0, n = Math.round(330 * dt * (1 - t / 1.5) + .5); i < n; i++) { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * .85 * (1 - t * .35); FX.put(GRAIN, { x: c.x + S(a) * r, y: c.y + rnd(.1, .9), z: c.z + C(a) * r }, { x: -S(a) * r * .3, y: rnd(.6, 2.4), z: -C(a) * r * .3 }, rnd(.008, .018), Math.random() < .5 ? [.13, .17, .18] : [.58, .66, .68], .95, rnd(1.3, 2.6), { g: 2.6, d: .25, tu: 1.1, wi: .12, st: .030, em: 1 }); }
    /* 破れた所から、水の束が上へ裂けて立つ。煙は使わない（青い綿に見えた） */ if (t < .32) for (let i = 0, n = Math.round(70 * dt + .5); i < n; i++) { const a = rnd(0, 6.283), r = rnd(.1, .6); FX.put(SPRAY, { x: c.x + S(a) * r, y: c.y + rnd(.35, .75), z: c.z + C(a) * r }, { x: S(a) * rnd(.3, 1.3), y: rnd(2.2, 4.4), z: C(a) * rnd(.3, 1.3) }, rnd(.34, .60), [.25, .255, .25], .85, rnd(.42, .62), { d: 1.6, g: -1.2, gw: .5, fr: .62, in: .01, em: -3, ro: rnd(-.5, .5) }); }
    /* 残響：細い筋が、低く弧を描いて主人公の胸へ */ if (t > .55 && t < 2.1 && !P.dead) for (let i = 0, n = Math.round(110 * dt + .4); i < n; i++) { const L = rnd(.55, .85), x = c.x + rnd(-.35, .35), y = c.y + rnd(.2, .5), z = c.z + rnd(-.35, .35); FX.put(GRAIN, { x, y, z }, { x: (P.pos.x - x) / L, y: (P.pos.y + 1.15 - y) / L + 1.1 * L, z: (P.pos.z - z) / L }, rnd(.006, .012), [.62, .70, .72], .9, L, { g: -2.2, d: 0, tu: .35, st: .034, em: 1 }); } } }; FX.src.add(me);
}

// ---------- 手掛かり：水の粒が震えて昇る ----------
/** W.sites の ura の拠点を回り、まだ残っている所だけに出す。近くでは足もとの粒、遠くでは細い筋。毎コマの計算は、近い一つの分だけ */
export function tsubu(ctx) {
  const { FX, W, S: Sv } = ctx; if (!FX?.src) return; let L = null, n9 = -1, t = 0, K = [], e = 0; const me = { o: { parent: 1 }, tick(dt) {
    if ((t -= dt) < 0) { t = .5; if (n9 !== W.sites.length) { n9 = W.sites.length; L = W.sites.filter(s => s.kind === 'ura' || s.foes?.some(f => f.k === 'michibara') || s.items?.some(i => i.ura9)).flatMap(s => [...(s.foes ?? []).filter(f => f.ichi9).map(f => ({ id: f.ichi9, x: s.x + f.x, z: s.z + f.z, r: .95, h: .9, s })), ...(s.items ?? []).filter(i => i.ura9).map(i => ({ id: i.id, x: s.x + i.x, z: s.z + i.z, r: .45, h: .1, s }))]); } const c = ctx.R.cam.position; K = []; for (const q of L) { const d = H(q.x - c.x, q.z - c.z); if (d < 130 && !Sv.got.includes(q.id)) { q.d = d; q.y = W.ground(q.x, q.z, (q.s.region === 'tenkuu' ? ctx.P.pos.y : W.raw(q.x, q.z)) + 2); K.push(q); } } }
    for (const q of K) { const w = 1 + max(0, q.d - 12) * .075; for (e += dt * (q.h > .5 ? 15 : 11); e > 1; e--) { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * q.r, k = Math.random() < .6; FX.put(GRAIN, { x: q.x + S(a) * r, y: q.y + rnd(.02, q.h), z: q.z + C(a) * r }, { x: 0, y: rnd(.18, .5), z: 0 }, rnd(.006, .012) * w, k ? [.10, .13, .14] : [.60, .68, .70], .9, rnd(2.6, 4.6), { g: .26, d: .25, tu: .75, wi: .05, st: .016, em: k ? 0 : .6 }); } } } };
  FX.src.add(me); return me;
}
