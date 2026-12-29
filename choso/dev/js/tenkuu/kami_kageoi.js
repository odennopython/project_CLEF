// 影を負う者（焼け野）：焼けた石の板を背負い、日の裏側へ影を引いて歩く。殴られるまで襲わない（docs/77 §21）
//  影は f.kage9s = {x, z, r}（世界の座標、毎コマ）。読むのは js/tenkuu/no.js の hi()。倒れると影も消える
import { THREE } from '../engine.js';
import { aizuFx } from '../aizu.js';
import { FUMU } from './kami_sora.js';
import { MF, STF, COMBOS, rest, stag, hurt, die } from '../moves_foes.js';
import { pose, clip, ZERO } from '../char.js';
import { v, rnd, cl, mono } from './kami_kata.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI } = Math, K = 'tk_kageoi', P = o => pose(ZERO, o);
// 両の手は、肩の上で板の縄を引いている
const ST = P({ yaw: 0, tw: 0, ln: .46, hy: -.12, R: [-.20, .10, .20], B: [0, 1, 0], L: [.20, .10, .20], fL: [.16, 0, .16, 0], fR: [-.17, 0, -.16, .06], hp: -.20 });
const z = (n, ks, o) => { MF[n] = clip(ST, [...ks, rest(ST, o.len)], o); };
const KAGE = 'void main(){ vec2 q=p.xz; float n=n2(q*5.+3.)*.06, w=.70+.05*q.y+n, y1=.93+n-.22*smoothstep(.15,.7,q.x), e=.045+.05*(q.y+1.)*.5; float s=smoothstep(w,w-e,abs(q.x))*smoothstep(y1,y1-e*1.6,q.y)*smoothstep(-1.,-.97,q.y); if(s<.01) discard; gl_FragColor=vec4(c,a*s); }'   // 板の形の影。足元から伸び、先の片角が欠ける;
aizuFx(KAGE);
export function ireruKageoi() {
  STF[K] = ST; MF.ko_hurt = hurt(ST, .6, -.3); MF.ko_stag = stag(ST, 3.6); MF.ko_die = die(ST);
  // 前へ倒す：背伸びして板を頭の上へ立て、体ごと伏せる。伏せている間は動けない
  z('ko_fuse', [{ t: .80, ln: -.16, hy: .02, R: [-.24, .40, .04], L: [.24, .40, .04], hp: -.3, e: 'out' }, { t: 1.08, ln: -.22, e: 'lin' }, { t: 1.24, ln: 1.05, hy: -.42, R: [-.28, -.26, .46], L: [.28, -.26, .46], fL: [.17, 0, .34, 0], fR: [-.18, .02, -.34, .8], hp: .2, e: 'q' }, { t: 2.7, ln: 1.0, e: 'io' }], { len: 3.9, boom: [1.26, 2.3, 1.75, 38, 66], track: .92, open: [1.5, 2.9], voice: .4 });
  // 後ろへ座る：影に隠れている相手を、影の元で潰す。先に膝が落ち、板が後ろへ傾く
  z('ko_ushiro', [{ t: .60, ln: 1.02, hy: -.30, R: [-.42, .06, .20], L: [.42, .06, .20], hp: .3, e: 'out' }, { t: .92, ln: 1.06, hy: -.32, e: 'lin' }, { t: 1.12, ln: -.10, hy: -.20, R: [-.44, .22, -.04], L: [.44, .22, -.04], fL: [.18, 0, .24, 0], fR: [-.18, 0, .20, 0], e: 'in' }, { t: 1.24, ln: -.62, hy: -.50, fL: [.18, 0, .44, 0], fR: [-.18, 0, .40, 0], hp: .3, e: 'q' }, { t: 2.3, ln: -.56, e: 'io' }], { len: 3.5, boom: [1.22, -2.1, 1.65, 34, 62], track: 0, open: [1.4, 2.5], voice: .4 });
  // 振り向きざまに板の縁で払う
  z('ko_harau', [{ t: .72, yaw: -.70, tw: -.70, ln: .56, hy: -.18, hh: .5, e: 'out' }, { t: 1.00, yaw: -.78, tw: -.80, e: 'lin' }, { t: 1.26, yaw: .95, tw: .95, ln: .60, hy: -.20, hh: -.4, e: 'q' }, { t: 1.7 }], { len: 2.7, boom: [1.14, .3, 2.5, 28, 58], track: .70, voice: .3 });
  COMBOS[K] = [{ w: 3, near: 0, far: 4.4, c: ['ko_fuse'] }, { w: 2.4, near: 0, far: 2.8, c: ['ko_harau'] }];
}
export function kageoi(E, tane) {
  ireruKageoi(); const Q = v(), D = v();
  /** 板を前へ倒し切る：手もとの端は胸の高さ、向こうの端は地に着く。体の傾きに頼らず、世界の向きで置く */
  const X9 = v(), Y9 = v(), Z9 = v(), M9 = new THREE.Matrix4(), q8 = new THREE.Quaternion(), q9 = new THREE.Quaternion(); const taosu = (f, m, q) => { const s = S(f.face), c = C(f.face), k = f.sc; Y9.set(s * .97, -.24, c * .97).normalize(); X9.set(c, 0, -s); Z9.crossVectors(X9, Y9); X9.crossVectors(Y9, Z9); const p = m.parent; p.updateWorldMatrix(true, false); q8.setFromRotationMatrix(M9.makeBasis(X9, Y9, Z9)); p.getWorldQuaternion(q9); m.quaternion.slerp(q9.invert().multiply(q8), q); D.set(f.pos.x + s * .82 * k, f.pos.y + .30 * k, f.pos.z + c * .82 * k); p.worldToLocal(D); m.position.lerp(D, q); if (q < 1) m.position.y += .55 * S(q * PI); };
  /** 板の影が地に落ちる所 */
  const kage = (f, c) => { const s = c.R.sun; if (!s || f.dead) { f.kage9s = null; return; } f.ita.localToWorld(Q.set(0, .30, 0)); D.copy(s.position).sub(s.target.position).normalize(); const t = min(2.6, max(0, Q.y - f.pos.y) / max(.25, D.y)), k = f.kage9s ??= { x: 0, z: 0, r: 1.7, th: 0 }; k.x = Q.x - D.x * t; k.z = Q.z - D.z * t; k.th = Math.atan2(-D.x, -D.z); };
  /** 影の輪と、板の落ちる所の輪（内の輪が縁へ届いた時に当たる。巨人兵と同じ約束） */
  const wa = (f, c) => { if (!f.kg9) { f.kg9 = E.fx('disc', KAGE, { c: { value: new THREE.Color(.006, .008, .016) }, a: { value: 0 }, k: { value: 0 } }, 0); f.fm9 = E.fx('disc', FUMU, { c: { value: new THREE.Color(.42, .060, .020) }, a: { value: 0 }, k: { value: 0 } }, 0); for (const m of [f.kg9, f.fm9]) { m.frustumCulled = false; m.renderOrder = 8; c.R.scene.add(m); } const ds = f.dispose; f.dispose = () => { ds?.(); f.kg9.removeFromParent(); f.fm9.removeFromParent(); }; }
    const k = f.kage9s, m = f.kg9, q = f.fm9, b = f.c?.boom, u = m.material.uniforms.a, near = c.near(f, c.P) < 60 && f.body.root.visible !== false; u.value += ((k && near ? .74 : 0) - u.value) * .08; m.visible = u.value > .02; if (k) { m.position.set(k.x, E.gy(k.x, k.z, f.pos.y + 1.5) + .10, k.z); m.rotation.y = k.th; m.scale.set(2.45, 1, 2.45); }
    q.visible = !!b && !f.dead && f.t < b[0]; if (q.visible) { const x = f.pos.x + S(f.face) * b[1], z9 = f.pos.z + C(f.face) * b[1]; q.position.set(x, E.gy(x, z9, f.pos.y + 1.5) + .16, z9); q.scale.set(b[2], 1, b[2]); q.material.uniforms.a.value = min(.9, f.t * 2.2); q.material.uniforms.k.value = f.t / b[0]; } };
  tane(K, 'ko', { W: ['oishi'], tr: .95, gap: { lo: 1.0, hi: 3.0, walk: 1.1, run: 1.8, dash: 5, side: .2, face: .6, cd: [1.1, 2.0] }, sp: { sc: 2.05, r: .40, h: 1.95, hp: 640, pz: 170, echo: 420, tough: 1, br: .7, step: 1.7, quake: .10, view: 0 },
    make(f, c) {
      const m = f.ita = mono(f.body.b.chest, 'oishi', 1); m.position.set(0, .27, -.27); m.rotation.x = -.18; f.odayaka = 1; f.mi9 = rnd(0, 6.28); f.ya9 = 0; f.after = () => { const n = f.cn, t = f.t, q = f.c && n === 'ko_fuse' ? cl((t - 1.08) / .15, 0, 1) * cl((3.3 - t) / .7, 0, 1) : 0, u = f.c && n === 'ko_ushiro' ? cl((t - .98) / .24, 0, 1) * cl((3.0 - t) / .7, 0, 1) : 0; m.rotation.set(-.18 - 1.12 * u, 0, 0); m.position.set(0, .27 - .22 * u, -.27 - .58 * u); if (q > 0) taosu(f, m, q); /* 縄をゆるめ、板だけが先に倒れる */ kage(f, c); wa(f, c); if (!f.dead && random9() < .05) c.FX.add(Q.set(f.pos.x + rnd(-.9, .9), f.pos.y + rnd(2, 3.6), f.pos.z + rnd(-.9, .9)), v(rnd(-.1, .1), -.35, rnd(-.1, .1)), [.05, .045, .04, .8], .05, 2.4, 0); };
      const h0 = f.onHit; f.onHit = h => { let r = h0?.(h) ?? h; if (f.dead) return r; if (f.odayaka) { f.odayaka = 0; f.aggro = 1; f.cd = 1.0; c.A.growl?.(.6, .6); }
        const a = abs(c.wrap(c.angTo(f, c.P) - f.face)); if (a > 2.0 && !f.open) { c.A.clang?.(.7); c.spark(h.at ?? f.pos, 9); return { ...r, dm: r.dm * .25, ps: r.ps * .5, blocked: 1 }; } return r; };   // 背の板は斬れない。前へ回るか、伏せた所を
    },
    think(f, dt, c) {
      if (f.dead) return; if (f.c?.boom && once9(f, 'dc', f.c.boom[0])) { const b = f.c.boom; Q.set(f.pos.x + S(f.face) * b[1], 0, f.pos.z + C(f.face) * b[1]); Q.y = E.gy(Q.x, Q.z, f.pos.y + 1.5) + .1; c.dust(Q, 30, 2.2); c.shake(.5); } if (!f.odayaka) { if (!f.aggro && !f.c) { f.odayaka = 1; } else { const d = c.near(f, c.P), a = abs(c.wrap(c.angTo(f, c.P) - f.face)); if (!f.c && a > 1.9 && d < 3.6 && c.T > (f.usT ?? 0) && f.cd < 1.2 && !c.P.dead) { f.comb = []; f.play('ko_ushiro'); f.usT = c.T + 5.5; f.cd = 1.6; } return; } }
      if (!E.gate(f, c)) return 1; f.aggro = 0; if (f.c) { E.finish(f, dt, c, 0, 0); return 1; }
      // 平時：居場所のまわりを、板の重さで歩く。時々止まって担ぎ直す
      f.ya9 -= dt; if (f.ya9 < -9) f.ya9 = rnd(4, 7); let x = 0, y = 0; if (f.ya9 < 0) { f.mi9 += dt * .075; const gx = f.home.x + S(f.mi9) * 8, gz = f.home.z + C(f.mi9) * 8, dx = gx - f.pos.x, dz = gz - f.pos.z, l = H(dx, dz); if (l > .5) { f.turn(Math.atan2(dx, dz), .7, dt); const sp = min(.85, l); x = S(f.face) * sp; y = C(f.face) * sp; } }
      E.finish(f, dt, c, x, y); return 1; } });
}
const random9 = Math.random, once9 = (f, k, t) => f.t >= t && !f.fl[k] && (f.fl[k] = 1);
