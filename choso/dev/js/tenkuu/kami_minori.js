// 実りを守る者（影の境の麦）：大きな箕を甲羅のように負い、櫛鎌で麦を刈って歩く。近づくと手を止め、屈んで麦の中から低く薙ぐ（docs/77 §25）
//  屈むと箕だけが麦の上に出る。日なたの者なので、陰の中では鈍る
import { MF, STF, COMBOS, rest, stag, hurt, die } from '../moves_foes.js';
import { pose, clip, ZERO } from '../char.js';
import { hinata } from './kami_sora.js';
import { v, rnd, cl, motsu } from './kami_kata.js';
import { THREE } from '../engine.js';
import { mugi } from './no_ga.js'; import { aizuFx } from '../aizu.js';
import { O } from './kazu.js';
// 刃の通り道：麦の穂の高さに、伏せて行く弧。溜めの間に端から伏せて行き、伏せ切った時に刃が光って走る。通った後は刈り跡として残る
const MICHI = 'uniform float h; void main(){ vec2 q=p.xz; float r=length(q); if(r>1.||r<.34) discard; float b=atan(q.x,q.y), W=1.42; if(abs(b)>W) discard; float s=(b+W)/(2.*W), n=n2(vec2(b*16.,r*3.))*.10+n2(vec2(b*52.,r*7.))*.06; float on=smoothstep(k+.02,k-.05,s+n-.08), he=smoothstep(.13,.0,abs(s-h))*step(0.,h), e=smoothstep(.34,.42,r)*smoothstep(1.,.90,r+n*1.1-.09)*smoothstep(W,W-.16,abs(b)+n-.08); vec3 g=mix(vec3(.022,.013,.004),vec3(.115,.070,.022),.4+.3*sin(b*70.+r*9.)); gl_FragColor=vec4(mix(g,c,he),e*a*max(on*.90,max(he*.95,.26))); }';
aizuFx(MICHI);
const { sin: S, cos: C, hypot: H, min, max, abs, PI } = Math, K = 'tk_minori', P = o => pose(ZERO, o);
const ST = P({ yaw: -.30, tw: -.16, ln: .98, hy: -.36, R: [-.36, -.30, .22], B: [-.52, -.30, .80], L: [.10, -.34, .40], fL: [.20, 0, .26, 0], fR: [-.24, 0, -.26, .25], two: .8, hh: .30, hp: -.62 });
const z = (n, ks, o) => { MF[n] = clip(ST, [...ks, rest(ST, o.len)], o); };
function ireru() {
  STF[K] = ST; MF.mr_hurt = hurt(ST, .55, -.5); MF.mr_stag = stag(ST, 3.0); MF.mr_die = die(ST);
  // 仕事：ゆっくり刈る。当たらない
  z('mr_shigoto', [{ t: .9, yaw: -.62, tw: -.50, R: [-.46, -.24, .02], B: [-.88, -.42, .10], e: 'io' }, { t: 1.7, yaw: .42, tw: .46, R: [.06, -.36, .40], B: [.62, -.42, .60], e: 'io' }, { t: 2.0, tw: .50 }], { len: 2.9, mv: [.9, 1.8, .5] });
  // 気づく：手を止め、腰を伸ばして見る。それから沈む
  z('mr_miru', [{ t: .35, yaw: 0, tw: 0, ln: .10, hy: -.02, R: [-.30, -.18, .26], B: [-.10, .94, .20], hh: 0, hp: 0, e: 'out' }, { t: 1.05, ln: .08, e: 'lin' }], { len: 1.55, voice: .3 });
  // 低い薙ぎ：体をひねり、刃を背の後ろまで回してから、膝の高さを大きく払う
  z('mr_karu', [{ t: .55, yaw: -.85, tw: -.86, ln: 1.02, hy: -.42, R: [-.48, -.10, .10], B: [-.40, .52, .75], hh: .8, e: 'out' }, { t: .92, yaw: -.92, tw: -.98, e: 'lin' }, { t: 1.08, yaw: 0, tw: 0, R: [-.12, -.04, .55], B: [-.28, .22, .92], hh: 0, e: 'q' }, { t: 1.24, yaw: .80, tw: .88, R: [.34, -.04, .32], B: [.80, -.40, .34], hh: -.5, e: 'lin' }, { t: 1.60, tw: 1.0 }], { len: 2.7, hit: [.98, 1.24, 24, 46], rad: .36, mv: [.88, 1.18, 2.2], track: .80, chain: 1.40, voice: .4 });
  z('mr_kaesu', [{ t: .42, yaw: .86, tw: 1.02, ln: 1.02, hy: -.40, R: [.34, -.30, .02], B: [.80, -.36, -.46], hh: -.6, e: 'out' }, { t: .74, tw: 1.08, e: 'lin' }, { t: .90, yaw: 0, tw: .06, R: [0, -.04, .55], B: [.28, .22, .92], hh: 0, e: 'q' }, { t: 1.06, yaw: -.84, tw: -.90, R: [-.47, -.04, .30], B: [-.80, -.38, .36], hh: .7, e: 'lin' }, { t: 2.0, tw: -.98 }], { len: 3.1, hit: [.80, 1.06, 26, 50], rad: .36, mv: [.72, 1.02, 2.4], track: .56, open: [1.15, 2.2] });
  // 掻き寄せる：腕いっぱいに刃を差し出し、相手の後ろへ落としてから引く。退がる者に効く。前へ踏み込めば当たらない
  z('mr_hiku', [{ t: .50, yaw: -.30, tw: -.30, ln: .30, hy: -.12, R: [-.30, .12, .04], B: [-.10, .72, .60], hh: .2, e: 'out' }, { t: .86, yaw: 0, tw: .10, ln: .74, hy: -.14, R: [-.05, .16, .60], B: [.04, .50, .86], hh: 0, fL: [.16, 0, .46, 0], e: 'q' }, { t: 1.10, ln: .80, R: [-.05, -.02, .60], B: [.04, .22, .96], e: 'lin' }, { t: 1.34, yaw: -.62, tw: -.60, ln: .16, hy: -.34, R: [-.44, -.26, .04], B: [.84, -.40, .40], hh: .5, fL: [.18, 0, .34, 0], fR: [-.20, 0, -.40, .1], e: 'in' }, { t: 1.9 }], { len: 2.9, boom: [1.24, 3.1, 1.15, 22, 60], track: .74, open: [1.4, 2.0], voice: .3 });
  // 立ち上がって打ち下ろす：麦の中から背を伸ばし、頭の上から
  z('mr_tatsu', [{ t: .60, yaw: -.10, tw: -.16, ln: -.14, hy: .02, R: [-.20, .34, .02], B: [-.10, .92, -.36], L: [.06, .20, .12], hh: 0, hp: -.2, e: 'out' }, { t: 1.02, ln: -.20, B: [-.06, .80, -.60], e: 'lin' }, { t: 1.20, ln: .82, hy: -.32, R: [-.05, -.38, .52], B: [.02, -.46, .88], fL: [.18, 0, .46, 0], fR: [-.18, .02, -.40, .8], hp: .1, e: 'q' }, { t: 2.2, e: 'lin' }], { len: 3.3, hit: [1.08, 1.24, 32, 62], rad: .34, mv: [.96, 1.20, 3.6], track: .84, open: [1.30, 2.3], voice: .5 });
  COMBOS[K] = [{ w: 3, near: 0, far: 4.6, c: ['mr_karu', 'mr_kaesu'] }, { w: 1.4, near: 0, far: 4.6, c: ['mr_karu'] }, { w: 2, near: 1.8, far: 5.0, c: ['mr_hiku'] }, { w: 1.8, near: 2.6, far: 7.0, c: ['mr_tatsu'] }];
}
export function minori(E, tane) {
  ireru(); const Q = v();
  /** 薙ぎの通り道を描く。右から左（薙ぎ）、左から右（返し） */
  const michi = (f, c) => { const h = f.c?.hit, on = h && !f.dead && (f.cn === 'mr_karu' || f.cn === 'mr_kaesu'); if (!f.mi8) { if (!on && !(f.aggro && c.near(f, c.P) < 14)) return; const m = f.mi8 = E.fx('disc', MICHI, { c: { value: new THREE.Color(1.9, 1.5, .8) }, a: { value: 0 }, k: { value: 0 }, h: { value: -1 } }, 0); m.frustumCulled = false; m.renderOrder = 8; c.R.scene.add(m); const ds = f.dispose; f.dispose = () => { ds?.(); m.removeFromParent(); }; }
    const m = f.mi8, U = m.material.uniforms; if (on) { const t = f.t; if (t < h[0] || !f.mi7) { f.mi7 = 1; const g = E.gy(f.pos.x, f.pos.z, f.pos.y + 1.5), w = mugi(f.pos.x - O.x, f.pos.z - O.z) > .3; m.position.set(f.pos.x, g + (w ? .66 : .14), f.pos.z); m.rotation.y = f.face; m.scale.set(f.cn === 'mr_karu' ? 4.3 : -4.3, 1, 4.3); } U.k.value = cl(t / h[0], 0, 1) * 1.12; U.h.value = t >= h[0] - .02 && t < h[1] + .03 ? cl((t - h[0]) / (h[1] - h[0]), 0, 1) : -1; /* 光るのは、本当の刃が通る間だけ */ U.a.value = min(1, t * 3); f.mi6 = c.T; } else { f.mi7 = 0; U.h.value = -1; U.a.value = max(0, 1 - (c.T - (f.mi6 ?? -9)) / 1.1) * .8; } m.visible = U.a.value > .01 || (f.mi5 = (f.mi5 ?? 0) + 1) < 60; if (!f.mi7 && f.mi5 < 60) m.position.copy(f.pos); /* 初めの薙ぎで遅れて出ないよう、見えない濃さで先に描く */ };
  /** 刃の通る低い所から、麦の屑が立つ */
  const kuzu = (f, c, n) => { const y = E.gy(f.pos.x, f.pos.z, f.pos.y + 1.5), b = f.body; for (let i = 0; i < n; i++) { Q.lerpVectors(b.grip, b.tip, rnd(.45, 1.05)); if (Q.y > y + 1.6) continue; c.FX.add({ x: Q.x, y: max(Q.y, y + 1.1), z: Q.z }, { x: rnd(-.7, .7), y: rnd(1.6, 3.4), z: rnd(-.7, .7) }, [1.0, .78, .36, 1], rnd(.07, .13), .9, 5); } };   // 刃の居る所から穂が跳ねる。麦に沈んだ刃の在りかを見せる
  tane(K, 'mr', { W: ['kushigama'], tr: 3.4, gap: { lo: 2.4, hi: 4.4, bk: .8, walk: 2.0, run: 4.8, dash: 3, side: 1.3, face: .6, cd: [.9, 1.7] }, sp: { sc: 1.52, r: .38, h: 1.75, hp: 470, pz: 95, echo: 480, tough: 1, br: .8, step: .9, view: 0 },
    arm(f) { motsu(f, 'kushigama', 1); },
    make(f, c) {
      f.trail = new c.Trail(c.R.scene, [.62, .58, .46]); f.after = () => michi(f, c); f.odayaka = 1; f.sg9 = rnd(.4, 2); f.mk9 = rnd(0, 6.28); f.hi9 = 1; f.ht9 = 0; const ds = f.dispose; f.dispose = () => { ds?.(); f.trail?.dispose?.(); };
      const h0 = f.onHit; f.onHit = h => { const r = h0?.(h) ?? h; if (f.dead) return r; if (f.odayaka) { f.odayaka = 0; f.aggro = 1; f.cd = .6; } if (abs(c.wrap(c.angTo(f, c.P) - f.face)) > 2.1 && !f.open) { c.A.play?.('impact/wood_hammer', { p: f.pos, dB: -4 }); return { ...r, dm: r.dm * .5, ps: r.ps * .5 }; } return r; };   // 背は箕が受ける
    },
    think(f, dt, c) {
      if (f.dead) return; if ((f.ht9 -= dt) < 0) { f.ht9 = .3; f.hg9 = hinata(c, f.pos.x, f.pos.y, f.pos.z, 2.2); } f.hi9 += ((f.hg9 ?? 1) - f.hi9) * min(1, dt * 2); if (f.c && f.cn !== 'mr_miru') f.t = max(0, f.t - dt * .28 * (1 - f.hi9));   // 陰では鈍る
      const h = f.c?.hit; if (h && f.t > h[0] - .05 && f.t < h[1] && f.cn !== 'mr_tatsu') kuzu(f, c, 11); if (f.cn === 'mr_shigoto' && f.t > 1.0 && f.t < 1.6 && Math.random() < .3) kuzu(f, c, 1);
      if (!f.odayaka) { if (!f.aggro && !f.c) f.odayaka = 1; else return; }
      if (!E.gate(f, c)) return 1; const d = c.near(f, c.P); if (!c.P.dead && d < 6.5 && abs(c.P.pos.y - f.pos.y) < 2.5) { f.odayaka = 0; f.aggro = 1; f.comb = []; f.play('mr_miru'); f.cd = .3; c.A.growl?.(1.2, .4); return; }
      f.aggro = 0; if (f.c) { E.finish(f, dt, c, 0, 0); return 1; } if ((f.sg9 -= dt) < 0) { f.sg9 = rnd(.5, 1.4); f.play('mr_shigoto'); E.finish(f, dt, c, 0, 0); return 1; }
      f.mk9 += dt * .16; const dx = f.home.x + S(f.mk9) * 5 - f.pos.x, dz = f.home.z + C(f.mk9) * 5 - f.pos.z, l = H(dx, dz); let x = 0, y = 0; if (l > .4) { f.turn(Math.atan2(dx, dz), .9, dt); const s = min(.8, l); x = S(f.face) * s; y = C(f.face) * s; } E.finish(f, dt, c, x, y); return 1; } });
}
