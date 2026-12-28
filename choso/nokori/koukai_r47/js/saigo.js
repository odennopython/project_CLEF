// 最後の主：弔われぬ王ドラウン（docs/56）。六つの地の主を全て討つと、大聖堂に立つ
//  読み：王は剣の柄で鐘を打つ。鳴った数で、次の手が決まる。数え終わりの前に、立つ場所を選ぶ
//   一つ＝正面の波（横へ）　二つ＝足もとの光（動き続ける）　三つ＝王を囲む火（懐か、外）　四つ＝床を走る輪（くぐる）　五つ＝広間を渡る潮（切れ目へ。後半だけ）
//  打ち終えると、剣に体を預けて動けなくなる（1.7秒）。鐘の間に懐へ入って崩しても止まる
//  体は、主人公と同じ体。同じ鐘を先に打った者
import { THREE } from './engine.js';
import { pose, clip, ZERO, PCAPE } from './char.js';
import { MF, STF, COMBOS, rest, stag, die, mark } from './moves_foes.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), S = Math.sin, C = Math.cos, rnd = (a, b) => a + Math.random() * (b - a), P = o => pose(ZERO, o);
const Z = STF.boss_saigo = P({ yaw: -.40, tw: -.18, ln: .12, hy: -.08, R: [-.30, -.30, .16], B: [-.35, -.42, .84], L: [.26, -.26, .28], fL: [.14, 0, .24, 0], fR: [-.18, 0, -.20, .10], hh: .30 }), z = (k, o) => clip(Z, k, o);
const HANA = [{ t: .34, ln: -.16, hp: -.25, R: [-.10, .50, .10], B: [.02, .98, -.15], two: 1, L: [.06, .44, .14], e: 'out' }, { t: .56, ln: -.20, e: 'lin' }, { t: .70, ln: .46, hy: -.22, hp: .2, R: [-.05, -.26, .48], B: [.02, -.70, .70], fL: [.15, 0, .40, 0], fR: [-.17, .02, -.28, .5], e: 'in' }, { t: 1.10 }], hana = o => z(HANA, { len: 1.26, hold: 0, chain: 1.10, track: .50, voice: .3, st: null, ...o });
// len は chain より .1 秒以上長く取る：毎秒30枚の時、一コマで chain と len を同時に越えると、次の手へつながらずに組が消える
Object.assign(MF, {
  sg_nagi: z([{ t: .58, yaw: -.75, tw: -.75, ln: .10, hy: -.12, two: .8, R: [-.46, -.02, -.08], B: [-.80, .10, -.58], hh: .9, e: 'out' }, { t: .80, tw: -.84, e: 'lin' }, { t: .95, yaw: -.02, tw: 0, ln: .22, R: [-.12, -.06, .52], B: [-.30, 0, .95], hh: 0, fL: [.14, 0, .46, 0], e: 'q' }, { t: 1.08, yaw: .80, tw: .86, R: [.34, -.12, .20], B: [.88, .02, -.25], hh: -.5, fR: [-.16, .02, -.22, .4], e: 'lin' }, { t: 1.40, tw: .94 }, rest(Z, 2.15)], { hit: [.87, 1.08, 26, 46], rad: .22, mv: [.76, 1.02, 2.6], track: .66, chain: 1.16, parry: 1, voice: .3 }),
  sg_kaeshi: z([{ t: .32, yaw: .75, tw: .86, ln: .12, two: .8, R: [.32, .06, .08], B: [.76, .40, -.50], hh: -.5, e: 'out' }, { t: .48, tw: .92, e: 'lin' }, { t: .62, yaw: -.05, tw: 0, ln: .24, R: [-.02, 0, .54], B: [.2, 0, 1], hh: 0, fR: [-.14, 0, .44, 0], fL: [.13, 0, .02, 0], e: 'q' }, { t: .74, yaw: -.68, tw: -.76, R: [-.46, -.04, .28], B: [-.92, .1, .3], e: 'lin' }, { t: 1.05 }, rest(Z, 1.80)], { hit: [.56, .74, 26, 46], rad: .22, mv: [.44, .70, 2.2], track: .36, chain: .86, parry: 1, follow: 1 }),
  sg_otoshi: z([{ t: .46, yaw: -.20, tw: -.15, ln: -.18, R: [-.12, .54, .06], B: [.02, 1, -.20], two: 1, hh: .2, e: 'out' }, { t: .98, ln: -.27, hy: -.02, R: [-.12, .60, 0], e: 'lin' }, { t: 1.12, ln: .28, yaw: .05, tw: .05, R: [-.05, .10, .52], B: [.06, .4, .9], hh: 0, fL: [.14, 0, .50, 0], e: 'q' }, { t: 1.22, ln: .62, hy: -.22, R: [-.03, -.36, .46], B: [.08, -.55, .83], fR: [-.16, .02, -.32, .5], e: 'lin' }, { t: 1.70 }, rest(Z, 2.60)], { hit: [1.09, 1.25, 34, 62], boom: [1.22, 3.1, 1.7, 20, 50], mv: [1.00, 1.20, 2.4], track: .92, voice: .4 }),
  sg_tsuki: z([{ t: .50, yaw: -.85, tw: -.55, ln: .16, hy: -.18, R: [-.42, .02, -.18], B: [.10, .04, .99], L: [.20, .06, .44], hh: .8, e: 'out' }, { t: .74, hy: -.24, ln: .20, e: 'lin' }, { t: .88, yaw: .30, tw: .35, ln: .52, hy: -.20, R: [-.05, .02, .66], B: [.05, -.03, 1], hh: 0, fL: [.12, 0, .56, 0], fR: [-.15, .02, -.42, .5], e: 'q' }, { t: 1.24 }, rest(Z, 2.10)], { hit: [.82, .98, 30, 50], mv: [.74, .94, 5.4], track: .70, chain: 1.26, kui: 1, voice: .3 }),
  sg_tobu: z([{ t: .52, hy: -.40, ln: .52, R: [-.34, -.20, .04], B: [-.30, .40, -.86], two: 0, L: [.40, -.10, -.10], fL: [.18, 0, .18, 0], fR: [-.20, 0, -.22, .2], e: 'out' }, { t: .78, hy: -.44, e: 'lin' }, { t: 1.10, hy: .02, ln: .10, R: [-.14, .52, .06], B: [0, .90, -.42], two: 1, fL: [.18, .14, .10, .5], fR: [-.18, .22, -.24, .8], e: 'out' }, { t: 1.46, ln: .18, e: 'lin' }, { t: 1.62, ln: .70, hy: -.32, R: [-.06, -.18, .54], B: [0, -.40, .92], fL: [.20, 0, .42, 0], fR: [-.20, .02, -.32, .5], e: 'in' }, { t: 2.20 }, rest(Z, 2.90)], { boom: [1.62, 1.6, 2.7, 34, 62], jump: [.80, 1.62, 3.4], track: 1.30, chain: 1.95, voice: .5 }),
  // 鐘：柄で床を打つ。一打ちが一つ
  sg_kamae: z([{ t: .44, yaw: -.10, tw: 0, ln: .04, hy: -.06, R: [-.06, .16, .38], B: [0, -1, .05], two: 1, L: [.06, .22, .36], hh: 0, e: 'out' }, { t: .60 }], { len: .76, hold: 0, chain: .58, track: .50, st: null }),
  sg_ne: z([{ t: .16, ln: 0, R: [-.06, .30, .36], B: [0, -1, .05], two: 1, L: [.06, .36, .34], e: 'out' }, { t: .28, ln: .16, hy: -.10, R: [-.06, .02, .40], B: [0, -1, .05], two: 1, L: [.06, .08, .38], e: 'in' }, { t: .42, ln: .08, R: [-.06, .16, .38] }], { len: .60, hold: 0, chain: .44, kane: .28, track: .40, st: null }),
  sg_hana1: hana({ cast: [.70, 'wave', .40], boom: [.70, 2.2, 1.6, 26, 55] }),
  sg_hana2: hana({ cast: [.70, 'judge', 1.05] }),
  sg_hana3: hana({ sg3: .70 }),
  sg_hana4: hana({ ring: [.70, 17, 7.5, 24] }),
  sg_hana5: hana({ cast: [.70, 'tide', 1.1] }),
  sg_yasumi: z([{ t: .30, yaw: -.05, tw: 0, ln: .40, hy: -.42, hp: .35, R: [-.05, -.02, .40], B: [0, -1, .08], two: 1, L: [.05, .04, .38], fL: [.16, 0, .26, 0], fR: [-.16, .03, -.34, 1.], e: 'q' }, { t: 1.70, ln: .44 }, rest(Z, 2.40)], { open: [.05, 1.75], uke: 2 }),
  sg_hoeru: z([{ t: .40, ln: .30, hy: -.16, R: [-.30, -.30, .24], L: [.30, -.30, .24], e: 'out' }, { t: .80, ln: -.30, hp: -.55, R: [-.62, .16, .02], B: [-.7, .7, .1], L: [.62, .16, .02], e: 'out' }, { t: 2.0, ln: -.34 }, rest(Z, 2.6)], { roar: .80, voice: .3 }),
  sg_stag: stag(Z, 3.4), sg_die: die(Z),
});
mark({ sg_nagi: 'h', sg_kaeshi: 'h', sg_otoshi: 'v', sg_tsuki: 't' });
const kane = n => ['sg_kamae', ...Array(n).fill('sg_ne'), 'sg_hana' + n, 'sg_yasumi'];
COMBOS.boss_saigo = [{ w: 3, near: 0, far: 3.6, c: ['sg_nagi', 'sg_kaeshi', 'sg_otoshi'] }, { w: 2, near: 0, far: 3.2, c: ['sg_nagi', 'sg_otoshi'], p: 1 }, { w: 3, near: 2.6, far: 8.5, c: ['sg_tsuki', 'sg_kaeshi'] }, { w: 3, near: 6, far: 26, c: ['sg_tobu'], p: 1 },
  { w: 3, near: 6, far: 26, c: ['sg_tobu', 'sg_nagi', 'sg_kaeshi'], p: 2 }, { w: 2.4, near: 0, far: 3.4, c: ['sg_kaeshi', 'sg_nagi', 'sg_kaeshi', 'sg_tsuki', 'sg_otoshi'], p: 2 }, { w: 1.6, near: 2, far: 22, c: kane(1) }, { w: 1.4, near: 2, far: 24, c: kane(2) }, { w: 1.6, near: 0, far: 16, c: kane(3) }, { w: 1.4, near: 0, far: 14, c: kane(4) }, { w: 2.4, near: 0, far: 30, c: kane(5), p: 2 }];
// 冠：割れた鐘の縁を、そのまま頭に載せた輪
const kanmuri = () => { const n = 40, p = [], ix = [], h = i => (i % 5 === 0 ? .088 : i % 5 === 2 || i % 5 === 3 ? .036 : .050) * (i > 24 && i < 31 ? .45 : 1); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, s = S(a), c = C(a); for (const [r, y] of [[.112, 0], [.120, h(i % n)], [.110, h(i % n)], [.102, 0]]) p.push(s * r, y, c * r * 1.14); if (i < n) for (let k = 0; k < 4; k++) { const q = i * 4 + k, w = i * 4 + (k + 1) % 4; ix.push(q, q + 4, w, w, q + 4, w + 4); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const f = g.toNonIndexed(); f.computeVertexNormals(); f.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2)); return f; };
export function saigo({ E, lord, ctxA }) {
  const { shot, glow } = E;
  lord('boss_saigo', { p: 'sg', v8: ['v_knight/alert', .60], mesh: 'player', name: '弔われぬ王ドラウン', say: '鐘の数で、次の手が決まる', end: '', tint: [.40, .43, .50], tr: 3.6, cd: [.55, .55], gap: { lo: 1.2, hi: 3.4, walk: 2.0, run: 4.6, side: .7 },
    body: { sc: 2.05, r: .36, h: 1.95, hp: 1, pz: 210, echo: 1, step: 1.2 },
    arm(f, ctx) { const W = ctx.W; f.body.arm(W?.env?.sword?.g ?? E.G.mast, W?.mats?.metal ?? E.MT.prop, 1.22, 1.62); },
    make(f, ctx) {
      f.max = f.hp = 11000; f.echo = 60000; f.dmg = 3.0;
      const h = f.body.b.head, m = f.kan = new THREE.Mesh(kanmuri(), new THREE.MeshStandardMaterial({ color: new THREE.Color(.20, .155, .085), metalness: .92, roughness: .42, side: 2 })); m.position.set(0, .150, .012); m.rotation.set(-.12, 0, .05); m.castShadow = true; h?.add(m);
      f.me8 = [-1, 1].map(i => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: new THREE.Color(.9, 1.5, 2.4), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0 })); q.scale.setScalar(.055); q.position.set(i * .034, .052, .118); h?.add(q); return q; });
      if (ctx.Cape && ctx.R?.scene) try { f.cape = new ctx.Cape(f.body, ctx.R.scene, { ...PCAPE, len: 1.12, w1: 1.16, color: [.012, .014, .018] }); } catch (e) { console.warn('王の背の布', e.message); }
      if (ctx.Trail) f.trail = new ctx.Trail(ctx.R.scene, [.72, .82, .95]);
    },
    free(f) { f.kan?.geometry.dispose(); f.kan?.material.dispose(); f.me8?.forEach(q => q.material.dispose()); },
    wake(f, ctx) { ctx.A.bell?.(1.2); },
    half(f, ctx) { f.comb = []; f.play('sg_hoeru'); f.mizu8 = ctx.T + 1; },
    think(f, dt, ctx) {
      const { T, A, P } = ctx, c = f.c;
      if (c?.kane && f.t > c.kane && !f.fl.kn) { f.fl.kn = 1; const p = f.pos.clone(), i = f.kazu = (f.kazu ?? 0) + 1; A.bell?.(.55); ctxA(ctx, 'impact/wood_hammer', p, { dB: 2, r: .5, ref: 10, max: 90 }); ctx.ring(p, 1.8 + i * .5, 6, 0); ctx.shake(.14 + i * .04); }
      if (f.cn === 'sg_kamae') f.kazu = 0; for (const q of f.me8) { q.material.opacity = (f.phase === 2 ? .95 : .45) * (.9 + .1 * S(T * 5)); q.scale.setScalar(f.phase === 2 ? .085 : .055); }
      if (f.mizu8 && T > f.mizu8) { const ar = f.arena; f.mizu8 = 0; A.bell?.(1.2); if (ar?.pool && ctx.W.setPool) { ctx.W.setPool(ar); ctx.W.poolTo = ar.y + .26; } }
      // 三つ：王を囲む火。輪は二重で、間（懐 2.4m の内と、8m の外）は燃えない
      if (c?.sg3 && f.t > c.sg3 && !f.fl.s3) { f.fl.s3 = 1; A.slam?.(.7); ctx.shake(.45); const n = f.phase === 2 ? 10 : 8, a0 = rnd(0, 6.3); for (let k = 0; k < 2; k++) for (let i = 0; i < n + k * 3; i++) { const a = a0 + i / (n + k * 3) * 6.2832, r = 3.9 + k * 2.6, p = f.pos.clone().add(v(S(a) * r, .5, C(a) * r)), ar = f.arena; if (ar && (Math.abs(p.x - ar.x) > ar.w || Math.abs(p.z - ar.z) > ar.l)) continue; shot({ k: 'zone', kind: 'fire', p, r: 1.42, tell: .85 + k * .28, dm: 26 * f.dmg, ps: 50 }); } }
      if (f.phase === 2 && Math.random() < dt * 16) ctx.FX.add(f.body.wp('chest', v()).add(v(rnd(-.6, .6), rnd(-1, .8), rnd(-.6, .6))), { x: rnd(-.3, .3), y: rnd(.4, 1.4), z: rnd(-.3, .3) }, [.55, .72, .95, .7], rnd(.012, .03), rnd(.6, 1.3), -1, 1, -.01);
      return null;
    } });
  // 背の布は、眠っている間も揺れる
  const F = E.FOES.boss_saigo, ai = F.ai; F.ai = (f, dt, ctx) => { ai(f, dt, ctx); if (f.cape) { const s = f.body.root.visible; if (f.cape.m) f.cape.m.visible = s; if (s) f.cape.step(dt, ctx.T, () => f.arena?.y ?? f.pos.y); } };
}
