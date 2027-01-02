// 登る・ぶら下がる・跳び上がる・縁へ乗り上げる・滑る・落ちる・着地、と剣の納めと抜き。
//  手足は世界の「掴み」に止まり、体だけが動く。体の芯の姿勢を作る → 慣性でつなぐ → 手足を掴みへ逆算、の順。
//  仕組み（登れるか・速さ・息）は ../climb.js。ここは P.cl・P.inAir・P.slv を読むだけで、体の位置は変えない
import { THREE } from '../engine.js';
import { Climb, C as CC } from '../climb.js';
import { pose as glidePose } from './glide.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), q = () => new Q(), E = new THREE.Euler(), M4 = new THREE.Matrix4();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dmp = (hl, dt) => 1 - 2 ** (-dt / hl);
const STRIDE = .90, SIDE = .70, SW = .25; // 上下は0.9m、横は0.7m で左右が一度ずつ（横は歩幅を詰め、手足を交差させない。../climb.js の ph と同じ数）。一つの手足が動くのは周期の四分の一（いつも三点で支える）
// 手足：始まりの位相は、右手が着く時を 0 とする（足音の時計と合う）。右手→左足→左手→右足
const LIMB = [{ k: 'RH', s: 'R', g: -1, hand: 1, w: .75, x: .23, y: 1.58 }, { k: 'LF', s: 'L', g: 1, hand: 0, w: 0, x: .125, y: .21 }, { k: 'LH', s: 'L', g: 1, hand: 1, w: .25, x: .23, y: 1.58 }, { k: 'RF', s: 'R', g: -1, hand: 0, w: .5, x: .125, y: .21 }];
export function climber(f, S, A) {
  const { b, B, WP, WQ, LQ, off, fk, N } = A, sp1 = () => ({ x: 0, v: 0 }), H = LIMB.map(l => ({ ...l, p: v(), ofs: v(), n: v(0, 0, -1), st: null, cur: v(), a: B[(l.hand ? 'arm' : 'thigh') + l.s], m: B[(l.hand ? 'fore' : 'shin') + l.s], e: B[(l.hand ? 'hand' : 'foot') + l.s], to: B['toe' + l.s], r: b.rest[l.s], fw: 0, fgr: v(), rest: 0 }));
  const X = { was: '', t: 0, x: sp1(), y: sp1(), z: sp1(), rol: sp1(), yaw: sp1(), pit: sp1(), stow: 0, hs: 0, air: 0, top: 0, vy: 0, vx: 0, py: 0, idle: 0, ld: null, sy: 0, tr: 0, slip: 1.5, leapN: 0, run: 0, sd: 0, ex: 1 };
  const spr = (o, to, w, z, dt) => { o.v += (w * w * (to - o.x) - 2 * z * w * o.v) * dt; o.x += o.v * dt; return o.x; };
  const R = { c: 1, s: 0 }, toW = p => v(f.pos.x + p.x * R.c + p.z * R.s, f.pos.y + p.y, f.pos.z - p.x * R.s + p.z * R.c), toM = p => { const x = p.x - f.pos.x, z = p.z - f.pos.z; return v(x * R.c - z * R.s, p.y - f.pos.y, x * R.s + z * R.c); };
  const basis = (d, h) => { const a = d.clone().normalize(), c = h.clone().addScaledVector(a, -h.dot(a)); if (c.lengthSq() < 1e-6) c.set(.01, .02, 1).addScaledVector(a, -a.z); c.normalize(); return q().setFromRotationMatrix(M4.makeBasis(a, v().crossVectors(c, a), c)); };
  // 肩（股）から先を目標へ。肘と膝の向く方は pole
  function two(h, T, pole) {
    const o = WP[h.a], LA = h.hand ? h.r.al : h.r.tl, LB = h.hand ? h.r.bl : h.r.sl, d = v().subVectors(T, o), L = clamp(d.length(), Math.abs(LA - LB) + .06, (LA + LB) * .994); d.normalize(); const ca = clamp((LA * LA + L * L - LB * LB) / (2 * LA * L), -1, 1), pp = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), u = d.clone().multiplyScalar(ca).addScaledVector(pp, Math.sqrt(1 - ca * ca)).normalize(), kn = o.clone().addScaledVector(u, LA), en = o.clone().addScaledVector(d, L), lo = en.clone().sub(kn).normalize(), hin = v().crossVectors(u, pp.clone().negate());
    WQ[h.a].copy(basis(u, hin).multiply(h.hand ? h.r.a : h.r.t)); WQ[h.m].copy(basis(lo, hin).multiply(h.hand ? h.r.f : h.r.s)); WP[h.m].copy(kn); WP[h.e].copy(en); return lo;
  }
  // 手の向き：指の向き F、掌の向き Pm
  const handQ = (h, F, Pm) => { const Z = v().crossVectors(Pm, F).multiplyScalar(h.g); return basis(Z, F).multiply(h.r.h); };
  // 体の芯：腰の位置と向き、胸の向き、頭の向き（すべて体の正面から見た角）
  const setE = (o, x, y, z) => o.setFromEuler(E.set(x, y, z, 'YXZ'));
  function core(p) {
    const s = S.src; for (let i = 0; i < N; i++) { s.q[i * 4] = s.q[i * 4 + 1] = s.q[i * 4 + 2] = 0; s.q[i * 4 + 3] = 1; } s.h[0] = p.x; s.h[1] = p.y; s.h[2] = p.z; const put = (n, x, y, z) => setE(tq, x, y, z).toArray(s.q, n * 4), dp = p.cp - p.hp, dy = p.cy - p.hy, dr = p.cr - p.hr;
    put(0, p.hp, p.hy, p.hr); put(1, dp * .45, dy * .4, dr * .5); put(2, dp * .55, dy * .6, dr * .5); const np = (p.lp ?? 0) - p.cp, ny = (p.ly ?? 0) - p.cy, nr = -(p.cr) * .8; put(3, np * .42, ny * .42, nr * .4); put(4, np * .58, ny * .58, nr * .6); put(B.clavL, 0, 0, p.kL ?? 0); put(B.clavR, 0, 0, -(p.kR ?? 0)); s.c[0] = s.c[1] = 0;
  }
  const tq = q();
  // 壁：体の面の (x, y) から前へ測った、壁までの距離。無ければ傾きから見積もる
  const wall = (p, y) => { const c = Climb.cur, k = f.cl; if (!c || !k) return null; const w = toW(v(p, y, 0)), d = c.dist(w.x, w.y, w.z, k.a, 1.15); return d < 1.14 ? d : null; };
  const plane = y => CC.gap + (y - 1.15) * Math.tan(f.cl?.lean ?? 0);
  // 掴み：体から見た (x,y) を、体が (mx,my) だけ動いた先で壁に当てる
  function hold(h, x, y, mx = 0, my = 0) { let d = null, yy = y; for (let i = 0; i < 5 && d === null; i++) { d = wall(x + mx, yy + my); if (d === null) yy -= .13; } const lim = plane(yy) + (h.hand ? .20 : .28); if (d === null || d > lim) { if (d === null) yy = y; d = Math.min(d ?? 9, lim); } return toW(v(x + mx, yy + my, Math.max(d, .05))); }
  const shown = (h) => toW(h.hand ? h.cur.clone().add(h.fgr) : h.cur.clone().add(v(0, 0, .095)));
  const go = (h, b, T, o = {}) => { h.st = { t: -(o.d ?? 0), T, a: h.p.clone(), b, h: o.h ?? (h.hand ? .09 : .07), re: 0, ...o }; h.rest = 0; };
  const busy = (hand) => H.some(h => h.st && (hand === undefined || h.hand === hand));
  // ---- 剣：手と背のあいだ。武器はずっと手の子のままで、見える所だけを背の留め具へ移す（ほかの仕組みは触らない） ----
  const wpn = [{ s: 'R' }, { s: 'L' }]; const slotM = new THREE.Matrix4(), hm = new THREE.Matrix4(), sp = v(), sq = q(), ps = v(1, 1, 1), t3 = v();
  const slot = (o, len) => { const c = B.chest, y = v(o.s === 'R' ? .38 : -.38, -.92, -.03).normalize(), z = v(0, 0, -1).addScaledVector(y, y.z).normalize(), x = v().crossVectors(y, z), l = Math.min(len, 1.7), at = v(0, -.04, o.s === 'R' ? -.165 : -.195).addScaledVector(y, -l * .44); o.y = y.clone().applyQuaternion(WQ[c]); o.q = q().setFromRotationMatrix(M4.makeBasis(x, y, z)).premultiply(WQ[c]); o.p = at.applyQuaternion(WQ[c]).add(WP[c]); o.len = l; return o; };
  function weapon() { // write() の直前：手と背のあいだの剣の置き場を決める
    X.wn = (X.wn ?? 0) + 1; const e = X.stow; for (const o of wpn) { const hb = b.b['hand' + o.s], m = o.s === 'R' && b.weapon?.parent === hb ? b.weapon : hb.children.find(c => c.isMesh && c !== o.not); if (m !== o.m) { o.m = m; if (m) { const te = m.userData.te; o.p0 = (te?.[0] ?? m.position).clone(); o.q0 = (te?.[1] ?? m.quaternion).clone(); } o.moved = 0; } if (!m) continue; if (e < .001) { if (o.moved) { m.position.copy(o.p0); m.quaternion.copy(o.q0); o.moved = 0; } continue; }
      if (!o.moved) { const te = m.userData.te; o.p0.copy(te?.[0] ?? m.position); o.q0.copy(te?.[1] ?? m.quaternion); } o.moved = 1; slot(o, b.wlen * (m.scale.y ?? 1)); const h = B['hand' + o.s], k = e * e * (3 - 2 * e), wq = WQ[h].clone().multiply(o.q0), wp = o.p0.clone().applyQuaternion(WQ[h]).add(WP[h]); wq.slerp(o.q, k); wp.lerp(o.p, k); tq.copy(WQ[h]).invert(); m.quaternion.copy(tq).multiply(wq); m.position.copy(wp.sub(WP[h]).applyQuaternion(tq)); }
    const c = f.cape; if (c) { const o = wpn[0]; if (e > .6 && o.m && o.p) { const y = o.y; (c.rod ??= { a: v(), b: v() }).on = 1; c.rod.a.copy(toW(o.p.clone().addScaledVector(y, .20))); c.rod.b.copy(toW(o.p.clone().addScaledVector(y, o.len * .98))); } else if (c.rod) c.rod.on = 0; }
  }
  const slotGrip = () => { slot(wpn[0], b.wlen * (b.weapon?.scale.y ?? 1)); return wpn[0].p.clone().add(v(-.02, -.02, .02).applyQuaternion(WQ[B.chest])); };
  // ---- 登り ----
  function startClimb(from) {
    const k = f.cl; X.leapN = k.leapN ?? 0; X.idle = 0; X.slip = 1.2; X.x.x = X.x.v = X.y.x = X.rol.x = X.rol.v = X.yaw.x = X.yaw.v = 0; X.z.x = 0; const jump = X.run > 3.4 || from === 'air'; X.y.v = from === 'air' ? -1.9 : jump ? 1.5 : .3; X.z.v = jump ? 1.6 : 0; X.pit.v = jump ? -2.2 : 0; X.hop = jump && from !== 'air' ? .40 : 0;
    for (const h of H) { h.p.copy(shown(h)); h.fix = 1; h.st = null; h.rest = 0; } const up = jump ? .20 : 0, by = n => H.find(h => h.k === n), to = (n, d, T, x, y) => { const h = by(n); go(h, hold(h, h.g * x, y, 0, up), T, { d, enter: 1 }); };
    to('LH', 0, from === 'air' ? .10 : .16, .20, 1.74); if (jump) { to('RF', .02, .16, .12, .30); to('LF', .07, .17, .125, .10); } else { to('LF', .12, .22, .125, .30); to('RF', .30, .20, .12, .10); }
    const r = by('RH'); go(r, hold(r, -.24, 1.62, 0, up), X.stow > .6 ? .15 : .20, { d: X.stow > .6 ? .06 : .22, enter: 1, stow: X.stow < .6 });
  }
  const wide = (ux, h) => 1 + (h.hand ? .42 : .85) * Math.abs(ux);
  function climb(dt) {
    const k = f.cl, stm = f.stm ?? 100; if (X.was !== 'climb') startClimb(X.was); X.hop = Math.max(0, (X.hop ?? 0) - dt); const vx = X.vx, vy = X.vy, sp = Math.hypot(vx, vy), ux = sp > .05 ? vx / sp : 0, uy = sp > .05 ? vy / sp : 0, leaping = k.leap > 0, r = k.leap > 0 ? k.leap : 0, rem = CC.leap * 1.5 / CC.leapT * r * r / (2 * CC.leapT); X.ent = X.was !== 'climb' ? 0 : X.ent + dt;
    if ((k.leapN ?? 0) > X.leapN) { X.leapN = k.leapN; X.leap = 0; const lx = -(k.lx ?? 0), ly = k.ly ?? 1; X.lx = lx; X.ly = ly; X.y.v -= 2.0 * Math.max(0, ly); X.x.v -= lx * 1.3; for (const h of H) { const first = lx ? h.g * lx > 0 : h.g > 0; go(h, h.p.clone(), h.hand ? .25 : .24, { d: h.hand ? (first ? .05 : .08) : (first ? .15 : .12), leap: 1, h: .16 }); } }
    if (X.leap !== undefined) { const p = X.leap; X.leap += dt; if (p < .33 && X.leap >= .33) { X.y.v -= 1.5 * Math.abs(X.ly); X.rol.v += (X.lx ? -X.lx : .7) * 1.9; X.x.v += (X.lx || .5) * .8; X.swing = .8; } if (X.leap > 1.2) X.leap = undefined; } X.swing = Math.max(0, (X.swing ?? 0) - dt);
    // 掴み直す
    const mv = sp > .14 && !leaping; if (mv || leaping) X.idle = 0; else X.idle += dt; const rate = Math.hypot(vx / SIDE, vy / STRIDE), a = rate > 0 ? sp / rate * (1 - SW) / 2 : 0;
    if (mv && X.ent > .30) for (const h of H) { const ph = ((k.ph - h.w) % 1 + 1) % 1; if (ph < SW && !h.st && h.did !== 1) { h.did = 1; const T = clamp((SW - ph) / Math.max(rate, .01) * 1.08, .15, .44), x = h.g * h.x * wide(ux, h), y = h.y; go(h, hold(h, x + ux * a, y + uy * a * (h.hand ? 1 : .80), vx * T, vy * T), T, { gx: x + ux * a, gy: y + uy * a * (h.hand ? 1 : .80) }); } if (ph >= SW) h.did = 0; }
    if (!leaping && X.ent > .3) for (const h of H) if (!h.st && !h.rest && h.far > .055) go(h, hold(h, h.g * h.x + ux * .12, h.y + uy * .12, vx * .16, vy * .16), .16); // 届かなくなった掴みは、位相を待たずに持ち替える
    if (!mv && !leaping && X.idle > .10 && !busy()) { let w = null, m = .15; for (const h of H) { const p = toM(h.p), hy = h.k === 'RH' ? 1.66 : h.k === 'LH' ? 1.52 : h.k === 'LF' ? .34 : .12, e = Math.hypot(p.x - h.g * h.x, (p.y - hy) * .8); if (e > m && !h.rest) { m = e; w = h; w.ry = hy; } } if (w) go(w, hold(w, w.g * w.x, w.ry), .26); }
    // 片手を休めて振る。息の少ない時は両手で掴まる
    const L = X.idle > 1.3 && stm > 25; X.rt = L ? (X.rt ?? 0) + dt : 0; if (L) { const cyc = 3.4, u = X.rt % cyc, h = H.find(h => h.k === (Math.floor(X.rt / cyc) % 2 ? 'LH' : 'RH')); for (const o of H) if (o.hand) { if (o === h && u > .15 && u < 2.3) { if (!o.rest && !o.st) { o.rest = 1e-3; o.rp = o.p.clone(); } } else if (o.rest) { o.p.copy(shown(o)); go(o, o.rp ?? hold(o, o.g * o.x, o.y), .32); } } } else for (const o of H) if (o.rest && !o.st) { o.p.copy(shown(o)); go(o, hold(o, o.g * o.x + ux * .2, o.y + uy * .2, vx * .2, vy * .2), .20); }
    // 息が切れかけると震え、足が滑る
    X.tr = lerp(X.tr, ss(45, 5, stm), dmp(.2, dt)); if (stm < 25 && !leaping && X.ent > .5) { X.slip -= dt * (1 + X.tr); if (X.slip < 0 && !busy()) { X.slip = 1.6 + ((S.now * 7.3) % 1) * 1.6; const h = H[X.sn = X.sn === 1 ? 3 : 1]; h.st = { t: 0, T: .52, a: h.p.clone(), b: h.p.clone(), h: .03, slip: 1 }; X.y.v -= .55; X.rol.v += h.g * .9; } }
    // 手足の位置
    for (const h of H) { const s = h.st; if (s) { s.t += dt; const u = clamp(s.t / s.T, 0, 1); if (s.slip) { const d = u < .30 ? ss(0, .30, u) : 1 - ss(.45, 1, u); h.p.copy(s.a); h.p.y -= d * .23; h.p.addScaledVector(N3(k), ss(.40, .6, u) * (1 - ss(.7, 1, u)) * .06); } else { s.re -= dt; if (u < .8 && s.t > 0 && s.re <= 0) { s.re = .05; const left = s.T - s.t; if (s.leap) { const rr = Math.max(0, r - left), rm = rem - CC.leap * 1.5 / CC.leapT * rr * rr / (2 * CC.leapT); s.b.copy(hold(h, h.g * (h.x + .02) + X.lx * .16, h.y + (h.hand ? .16 : -.12) + X.ly * .06, X.lx * rm, X.ly * rm)); } else if (s.gx !== undefined && sp > .1) s.b.lerp(hold(h, s.gx, s.gy, vx * left, vy * left), .5); }
        const e = s.enter || s.leap ? 1 - (1 - u) ** 2.2 : u * u * (3 - 2 * u); h.p.lerpVectors(s.a, s.b, e).addScaledVector(N3(k), Math.sin(u * Math.PI) * s.h * (h.hand ? 1 : 1.1)); } h.fw = s.t > 0 ? Math.sin(u * Math.PI) : 0; if (u >= 1) { h.st = null; h.fw = 0; if (!s.slip) { h.p.copy(s.b); X.y.v -= h.hand ? .05 : .02; } } } else h.fw = 0; if (h.rest) h.rest = Math.min(1, h.rest + dt / .30); }
    // 芯：支えている手足の真ん中へ寄り、伸ばす手の側の肩が上がり、曲げた脚の側の腰が上がる
    const P = H.map(h => h.rest || (h.st?.stow && h.st.t < 0) ? v(h.g * h.x, h.y - .15, .3) : toM(h.p)); let wx = 0, wn = 0; H.forEach((h, i) => { const w = h.st && h.st.t > 0 || h.rest ? .12 : h.hand ? 1.1 : 1; wx += P[i].x * w; wn += w; }); wx = clamp(wx / wn * .85, -.17, .17);
    const hd = clamp(P[2].y - P[0].y, -.7, .7), fd = clamp(P[1].y - P[3].y, -.7, .7), rest = H.find(h => h.rest), rk = rest ? ss(0, 1, rest.rest) * rest.g : 0, tight = X.swing > 0 ? .42 : .78, w = X.swing > 0 ? 9 : 13; X.rk = lerp(X.rk ?? 0, rk, dmp(.12, dt));
    spr(X.x, wx - X.rk * .05, w, tight, dt); const crouch = X.hop > 0 ? .05 : 0; spr(X.y, -.075 + .10 * (Math.min(P[1].y, P[3].y) - .02) + uy * .02 - Math.abs(X.rk) * .05 + crouch, w, tight, dt); spr(X.rol, hd * .42 - X.rk * .10, w, tight, dt); spr(X.yaw, hd * .32 - ux * .10 - X.rk * .22, w, tight, dt); X.hr = lerp(X.hr ?? 0, fd * .34, dmp(.05, dt)); X.hy = lerp(X.hy ?? 0, -fd * .26, dmp(.05, dt)); const air = leaping || X.leap < .33 ? ss(.03, .15, X.leap ?? 1) * (1 - ss(.26, .40, X.leap ?? 1)) : 0;
    const dh = wall(X.x.x, .93), dc = wall(X.x.x, 1.36), zh = clamp((dh ?? plane(.93)) - .405, -.26, .40), zc = clamp((dc ?? Math.min(plane(1.36), (dh ?? .36) + .25)) - .315, -.28, .55); X.zh = lerp(X.zh ?? 0, zh, dmp(X.was !== 'climb' ? 0.0001 : .05, dt)); X.zc = lerp(X.zc ?? 0, zc, dmp(X.was !== 'climb' ? .0001 : .05, dt)); spr(X.z, -air * .13 - Math.abs(X.rk) * .05, w, tight, dt); spr(X.pit, -Math.abs(X.rk) * .10 - air * .10, w, tight, dt);
    const q0 = S.now, tr = X.tr, nx = (Math.sin(q0 * 61) + Math.sin(q0 * 47 + 1)) * .0042 * tr, ny = (Math.sin(q0 * 55 + 2) + Math.sin(q0 * 71)) * .0046 * tr, br = Math.sin(q0 * (2.2 + 3.2 * tr)) * (.005 + .010 * tr), pit = clamp(Math.atan2(X.zc - X.zh, .40), -.45, .8) + X.pit.x + .05;
    const y = .955 + X.y.x + ny + br * .4, up = ss(.15, .9, uy), dn = ss(.15, .9, -uy), sd = ux, reach = hd * (H[0].st ? -1 : 1); X.lp = lerp(X.lp ?? 0, X.idle > .4 ? (rest ? .62 : -.12 + .45 * ss(.6, 1.2, X.idle)) : -.62 * up + .52 * dn - air * .35 * (X.ly ?? 1), dmp(.09, dt)); X.ly_ = lerp(X.ly_ ?? 0, X.idle > .4 ? (rest ? -rest.g * .30 : 0) : sd * .62 + (up * hd * -.75) + dn * .42 * Math.sign(fd || 1) + air * (X.lx ?? 0) * .6, dmp(.09, dt));
    core({ x: X.x.x + nx, y, z: X.zh + X.z.x, hp: pit * .72 + .02, hy: X.hy, hr: X.hr, cp: pit + br, cy: X.yaw.x, cr: X.rol.x, lp: pit * .55 + X.lp, ly: X.ly_, kL: clamp((P[2].y - 1.38) * .95, -.05, .52), kR: clamp((P[0].y - 1.38) * .95, -.05, .52) });
    settle(dt); limbs(dt, 'climb');
    X.stow = clamp(X.stow + dt / (X.leap !== undefined ? .10 : .20) * (X.ent > .06 || X.stow > 0 ? 1 : 0), 0, 1);
  }
  const N3 = k => v(-Math.sin(k.a), 0, -Math.cos(k.a));
  const settle = dt => { const o = A.inert(S.src, dt); WP[0].fromArray(o.h); for (let i = 0; i < N; i++) LQ[i].fromArray(o.q, i * 4); WQ[0].copy(LQ[0]); fk(); };
  // 手足を目標へ
  function limbs(dt, mode) {
    const wl = v(0, 0, 1), k = f.cl;
    for (const h of H) {
      if (h.hand) { let T, F, Pm, pole = v(h.g * .62, -1, -.30), hq; const st = h.st;
        if (h.rest) { // 休める手：下げて、手首から振る
          const u = ss(0, 1, h.rest), t = X.rt % 3.4, sh = Math.sin(t * 27) * ss(.5, .8, t) * (1 - ss(1.7, 2.1, t)); T = toM(h.p).lerp(v(h.g * .40 + sh * .014, .94 + X.y.x + sh * .012, -.03), u); F = v(h.g * .10, 1, .3).lerp(v(h.g * (.16 + sh * .55), -1, .12), u).normalize(); Pm = v(0, 0, 1).lerp(v(-h.g, 0, .2), u).normalize(); }
        else { const p = toM(h.p); const g = 1 - h.fw * .55; F = v(-h.g * .10, 1, .30 * g).normalize(); Pm = v(-h.g * .12, -.12 - h.fw * .25, 1).normalize(); T = p.addScaledVector(F, -.075).add(v(0, -.005, -.085));
          if (st?.stow) { const u = ss(-.22, -.02, st.t) * (1 - ss(.02, .16, st.t)); const G = slotGrip(); if (st.t < 0) st.a.copy(h.p.copy(toW(G))); T.lerp(G, u); pole.lerp(v(-1, .35, .2), u); hq = q().copy(WQ[B.chest]).multiply(basis(v(-.3, .9, 0), v(.2, .1, -1)).multiply(h.r.h)); hq = handQ(h, F, Pm).slerp(hq, u); } }
        if (h.fix) { h.ofs.copy(h.cur).sub(T); h.fix = 0; } h.far = h.rest ? 0 : T.distanceTo(WP[h.a]) - h.r.al - h.r.bl; const lo = two(h, T.add(h.ofs), pole.applyQuaternion(WQ[B.chest])); if (!hq) { F.addScaledVector(lo, .35).normalize(); hq = handQ(h, F, Pm); } WQ[h.e].copy(hq);
      } else { const p = toM(h.p), push = h.st ? h.fw : 0, sl = k?.lean ?? 0, yw = h.g * (.13 + push * .06), pt = -.16 + push * .62 + sl * -.5; const fq = q().setFromEuler(E.set(pt, yw, 0, 'YXZ')), toe = p.clone().addScaledVector(v(0, 0, 1).applyQuaternion(fq), -.095); if (h.fix) { h.ofs.copy(h.cur).sub(toe); h.fix = 0; } const an = off[h.to].clone().applyQuaternion(fq).multiplyScalar(-1).add(toe).add(h.ofs); h.far = an.distanceTo(WP[h.a]) - h.r.tl - h.r.sl; two(h, an, v(h.g * .36, .30, .80 - .25 * ss(.36, .66, p.y))) /* 膝は壁の方へ（前は真横へ .95 で、ガニ股に見えた。オーナー、2026-12-27） */; WQ[h.e].copy(fq); WQ[h.to].copy(fq).multiply(q().setFromEuler(E.set(-.18 + push * .25, 0, 0))); WP[h.to].copy(off[h.to]).applyQuaternion(fq).add(WP[h.e]); }
      h.ofs.multiplyScalar(2 ** (-dt / .05));
    }
  }
  // 手足の骨の向きは、1秒に 1700度より速く変えない（目標が肩のそばを通る時に、肘が一コマで裏返らないように）
  const LB_ = [B.armL, B.foreL, B.handL, B.armR, B.foreR, B.handR, B.thighL, B.shinL, B.footL, B.toeL, B.thighR, B.shinR, B.footR, B.toeR], pw = LB_.map(q); let pwOn = false;
  function calm(dt, on) { const m = 30 * dt; LB_.forEach((i, k) => { if (on && pwOn) { const a = pw[k].angleTo(WQ[i]); if (a > m) WQ[i].copy(tq.copy(pw[k]).slerp(WQ[i], m / a)); } pw[k].copy(WQ[i]); }); pwOn = true; }
  // 体から見た位置に置く手足（空中・滑り・乗り上げ）。始まりは今見えている所から
  const free = () => { for (const h of H) { h.p.copy(shown(h)); h.st = null; h.rest = 0; } };
  function place(h, T, o) { // T：手首／くるぶしの先（体から見た）
    const e = T.clone().add(h.ofs); if (h.hand) { const lo = two(h, e, o.pole.clone().applyQuaternion(o.raw ? tq.identity() : WQ[B.chest])); const F = (o.F ?? lo).clone().lerp(lo, o.F ? .25 : 1).normalize(); if (o.Pm) WQ[h.e].copy(handQ(h, F, o.Pm)); else WQ[h.e].copy(WQ[h.m]); } else { const an = off[h.to].clone().applyQuaternion(o.q).multiplyScalar(-1).add(e); two(h, an, o.pole); WQ[h.e].copy(o.q); WQ[h.to].copy(o.q).multiply(q().setFromEuler(E.set(-(o.tb ?? 0), 0, 0))); WP[h.to].copy(off[h.to]).applyQuaternion(o.q).add(WP[h.e]); }
  }
  // ---- 縁へ乗り上げる：両手→肘→片膝→立つ ----
  function mantle(dt) {
    const k = f.cl, m = k.m, u = k.u ?? 0, W = Climb.cur?.W, s = Math.sin(k.a), c = Math.cos(k.a); const top = (x, z) => { const y = W ? W.ground(x, z, m.y1 + .6) : m.y1; return Math.abs(y - m.y1) < .45 ? y : m.y1; };
    if (X.was !== 'mantle') { if (X.was !== 'climb') free(); else for (const h of H) if (h.rest) { h.p.copy(shown(h)); h.rest = 0; } let d = 0; const L = Math.hypot(m.x1 - m.x0, m.z1 - m.z0); if (W) for (; d < L; d += .04) if (W.ground(m.x0 + s * d, m.z0 + c * d, m.y1 + .6) > m.y1 - .30) break; X.ed = Math.min(d, L - .05); X.m0 = H.map(h => h.p.clone()); X.lead = H[1].p.y > H[3].p.y ? 1 : 3; X.my0 = X.y.x; X.mz = X.zh ?? 0; for (const h of H) h.st = null; }
    const at = (d, x, y) => { const X_ = m.x0 + s * d + c * x, Z = m.z0 + c * d - s * x; return v(X_, (y ?? 0) + top(X_, Z), Z); }, root = toM(at(X.ed, 0)); // 縁（体から見た）
    const mid = ss(.10, .50, u) * (1 - ss(.62, 1, u)), press = ss(.22, .48, u), ld = H[X.lead].g;
    const hy = lerp(lerp(.955 + X.my0, .72, ss(.05, .52, u)), .925, ss(.58, 1, u)), hz = lerp(lerp(X.mz, clamp(root.z - .26, -.35, .25), ss(.05, .45, u)), 0, ss(.50, .88, u)); X.zh = hz; const cp = lerp(.06, .26, ss(.6, 1, u)) + 1.02 * mid;
    core({ x: -ld * .06 * mid, y: hy, z: hz, hp: cp * .62, hy: ld * -.22 * mid, hr: ld * .24 * mid, cp, cy: ld * .10 * mid, cr: -ld * .10 * mid, lp: .10 + .15 * mid, ly: 0, kL: .30 * (1 - press) + .22 * press * (1 - ss(.6, .8, u)), kR: .30 * (1 - press) + .22 * press * (1 - ss(.6, .8, u)) }); settle(dt);
    H.forEach((h, i) => { if (h.hand) { const d0 = i ? .02 : 0, on = ss(d0, d0 + .20, u), off_ = ss(i ? .64 : .60, i ? .92 : .88, u), P = at(X.ed + .09, h.g * .25, .02), p = X.m0[i].clone().lerp(P, on); p.y += Math.sin(on * Math.PI) * .10; h.p.copy(p); const T = toM(p), F0 = v(-h.g * .10, 1, .3), F1 = v(-h.g * .22, -.10, 1), Pm = v(0, 0, 1).lerp(v(0, -1, .05), on).normalize(); T.addScaledVector(F0.lerp(F1, on).normalize(), -.075).add(v(0, .035 * on, -.05 * (1 - on))); T.lerp(v(h.g * .30, 1.0, .06), off_); place(h, T, { pole: v(h.g * .62, -1, -.3).lerp(v(h.g * .85, .55, -.75), press * (1 - off_)), F: F0, Pm: off_ > .5 ? null : Pm }); }
      else { const lead = i === X.lead; let p, pt, pole, tb = 0; if (lead) { const a = ss(.16, .44, u), b2 = ss(.50, .74, u), kneel = at(X.ed - .10, h.g * .17, .10), fin = v(m.x1 + s * .20 + c * h.g * .10, 0, m.z1 + c * .20 - s * h.g * .10); fin.y = top(fin.x, fin.z) + .026; p = X.m0[i].clone().lerp(kneel, a).addScaledVector(v(-s, 0, -c), Math.sin(a * Math.PI) * .10); p.lerp(fin, b2); p.y += Math.sin(b2 * Math.PI) * .09; pt = lerp(lerp(-.1, .95, a), 0, b2); tb = .5 * a * (1 - b2); pole = v(h.g * 1, .3, .42).lerp(v(h.g * .40, .15, 1), a); }
          else { const b2 = ss(.52, .94, u), fin = v(m.x1 - s * .14 + c * h.g * .11, 0, m.z1 - c * .14 - s * h.g * .11); fin.y = top(fin.x, fin.z) + .026; p = X.m0[i].clone(); p.y = lerp(p.y, Math.max(p.y, f.pos.y - .04), ss(.2, .5, u)); p.lerp(fin, b2); const lip = at(X.ed, 0).y; p.y += Math.sin(b2 * Math.PI) * .16 + Math.max(0, Math.sin(b2 * Math.PI)) * Math.max(0, lip - p.y) * .4; pt = lerp(.45, 0, ss(.5, 1, b2)); pole = v(h.g * .8, .3, .6).lerp(v(h.g * .2, 0, 1), b2); }
          h.p.copy(p); place(h, toM(p), { q: q().setFromEuler(E.set(pt, h.g * lerp(.35, .14, u), 0, 'YXZ')), pole, tb }); } h.ofs.multiplyScalar(2 ** (-dt / .04)); });
    X.stow = Math.min(1, X.stow + dt / .1);
  }
  // ---- 空中 ----
  function enterFree() { for (const h of H) h.ofs.copy(h.cur); X.fresh = 1; }
  const fix = (h, T) => { if (X.fresh) h.ofs.sub(T); else h.ofs.multiplyScalar(2 ** (-X.dt / .055)); };
  function air(dt, stm) {
    X.dt = dt; if (X.was !== 'air') { if (X.was !== 'slide') X.air = 0; enterFree(); } X.air += dt; const t = X.air, fall = clamp(-X.vy / 9, 0, 1), gd = f.pos.y - A.ground(f.pos.x, f.pos.z, f.pos.y), near = X.vy < -1 ? 1 - ss(.10, .24, gd / Math.max(1, -X.vy)) : 0, a = t * 8.2, fl = ss(.12, .5, t) * (1 - near * .8), hi = ss(.05, .35, t) * (1 - near), wild = .5 + .5 * fall;
    const cp = lerp(-.10 - .10 * fall, .28, near); core({ x: 0, y: .97 - .05 * near, z: 0, hp: cp * .4, hy: Math.sin(a * .5) * .10 * fl, hr: Math.sin(a * .5 + 1) * .06 * fl, cp, cy: -Math.sin(a * .5) * .16 * fl, cr: Math.sin(a * .5 + 2) * .08 * fl, lp: .35 + .25 * fall, ly: 0, kL: .42 * hi, kR: .42 * hi }); settle(dt); const ch = WQ[B.chest], cc = WP[B.chest];
    H.forEach((h, i) => { const g = h.g, w = a + (g > 0 ? 0 : Math.PI * .85); if (h.hand) { const armed = h.k === 'RH' && X.stow < .5, T = v(g * (.40 + .05 * Math.cos(w)), lerp(-.18, armed ? .22 : .36, hi) + Math.sin(w) * .11 * fl * wild, .10 + Math.cos(w) * .13 * fl * wild).lerp(v(g * .46, -.10, .22), near).applyQuaternion(ch).add(cc); fix(h, T); place(h, T, { pole: v(g * .5, -.7, -.7) }); }
      else { const T = v(g * .13, lerp(.20 + .08 * Math.sin(w) * fl, .015, near), lerp(g * .14 + .16 * Math.cos(w) * fl, .06 + g * .05, near)); fix(h, T); place(h, T, { q: q().setFromEuler(E.set(lerp(.55, .10, near), g * .14, 0, 'YXZ')), pole: v(g * .25, .1, 1), tb: 0 }); } }); X.fresh = 0;
  }
  // ---- 滑空：帆の横棒にぶら下がる ----
  function glide(dt) {
    const g = f.gl; X.dt = dt; if (X.was !== 'glide') { enterFree(); X.gx = sp1(); X.gz = sp1(); X.gb = g.bank; X.gp = g.pitch; } const db = (g.bank - X.gb) / dt, dp = (g.pitch - X.gp) / dt; X.gb = g.bank; X.gp = g.pitch; X.gx.v -= db * dt * .9; X.gz.v += dp * dt * .8; spr(X.gx, 0, 5.2, .28, dt); spr(X.gz, 0, 5.0, .28, dt); // 脚と腰は振り子で遅れて付いてくる
    const gd = f.pos.y - A.ground(f.pos.x, f.pos.z, f.pos.y), nr = X.vy < -.2 && g.t > .4 ? 1 - ss(.10, .55, gd / -X.vy) : 0; f.glN = X.nr = lerp(X.nr ?? 0, nr, dmp(.06, dt)); const p = glidePose(f, g, { x: clamp(X.gx.x, -.25, .25), z: clamp(X.gz.x, -.3, .3) }, X.nr); core(p); settle(dt); const k = ss(.0, .16, g.t);
    H.forEach((h, i) => { if (h.hand) { const b = p[h.s], T = v(b[0], b[1] - .055, b[2] - .045); if (h.k === 'RH' && X.stow < .7) T.lerp(slotGrip(), 1 - k); fix(h, T); place(h, T, { raw: 1, pole: v(h.g * .3, -.9, -.25), F: v(h.g * .30, .62, .72).normalize(), Pm: v(0, -.62, .78).normalize() }); }
      else { const l = p.legs[h.g > 0 ? 0 : 1], T = v(l.x, l.y, l.z); fix(h, T); place(h, T, { q: q().setFromEuler(E.set(l.pt, h.g * .03, 0, 'YXZ')), pole: v(h.g * .06, .1, 1), tb: 0 }); } }); X.fresh = 0; X.stow = Math.min(1, X.stow + dt / .16);
  }
  // ---- 急な斜面を滑る：腰を落とし、片手を着く ----
  function slide(dt) {
    X.dt = dt; if (X.was !== 'slide') enterFree(); const gy = (x, z) => { const w = toW(v(x, 0, z)); return clamp(A.ground(w.x, w.z, f.pos.y + .6) - f.pos.y, -.9, .9); }, ph = S.now * 9, jt = (Math.sin(ph * 2.3) + Math.sin(ph * 3.7)) * .013, wb = Math.sin(ph * .55) + .5 * Math.sin(ph * .83 + 1), k = clamp((f.slv ?? 0) / 6, 0, 1), gb = gy(0, -.35), gf = gy(0, .35), sl = Math.atan2(gf - gb, .7), st = Math.max(1, (gb - gf) / .7); /* 斜面の急さ。急なほど腰を前へ出し、背を立てて、体を斜面へ沈めない */
    core({ x: .05, y: clamp(.47 - .065 * st, .31, .42) + jt - .03 * k, z: Math.max(-.24, -.24 / st) + .03, hp: -Math.min(.28, Math.atan(1 / st) * .6), hy: -.35 + wb * .05, hr: .10, cp: .22 - .1 * k, cy: -.18 - wb * .12, cr: .16 + wb * .09, lp: .18, ly: 0, kL: 0, kR: .2 }); settle(dt);
    H.forEach(h => { const g = h.g; let T; if (h.k === 'LH') { const z = -.34, x = .42; T = v(x, gy(x, z) + .07, z + Math.sin(ph) * .02); fix(h, T); place(h, T, { raw: 1, pole: v(.7, .4, -.8), F: v(.35, -.35, -.8).normalize(), Pm: v(0, -1, 0) }); } else if (h.k === 'RH') { T = v(-.48 - wb * .05, .92 + wb * .13, .10 + Math.sin(ph * .7) * .07); fix(h, T); place(h, T, { pole: v(-.5, -.8, -.5) }); }
      else { const z = g > 0 ? .42 / st : .02, x = g * .16; T = v(x, gy(x, z) + .03 + Math.abs(jt), z); fix(h, T); place(h, T, { q: q().setFromEuler(E.set(-sl * .9 - (g > 0 ? .10 : -.05), g * .25, 0, 'YXZ')), pole: v(g * .45, .5, 1), tb: 0 }); } }); X.fresh = 0;
  }
  // ---- 着地：普段の動きに重ねる沈み。歩き出せばすぐ解ける ----
  function land(dt, moving) { const L = X.ld; if (!L) return null; L.t += dt * (moving && L.t > .12 ? 1.9 : 1); const d = ss(0, .085, L.t) * (1 - ss(.10 + .10 * L.k, .32 + .42 * L.k, L.t)); if (L.t > .32 + .42 * L.k) { X.ld = null; return null; } return { d, k: L.k, hand: L.k > .35 ? d * ss(.35, .6, L.k) : 0 }; }
  return {
    X, H, weapon, land, calm, slotGrip,
    // この一コマを受け持つか
    kind(c) { if (f.gl && !f.dead) return 'glide'; if (f.cl) return f.cl.m ? 'mantle' : 'climb'; if (f.inAir && !c && !f.dead) { if (!(f.slv > 0)) return 'air'; if (f.slv > 1.3 || X.was === 'slide') return 'slide'; } return ''; },
    pre(dt, k, face0) { // 速さ・剣・滑る向き
      R.c = Math.cos(S.fc); R.s = Math.sin(S.fc); const vy = (f.pos.y - X.py) / dt; X.py = f.pos.y; if (Math.abs(vy) < 30) X.vy = lerp(X.vy, vy, dmp(.02, dt)); X.after = Math.max(0, (X.after ?? 0) - dt); X.vx = S.vw.x * R.c - S.vw.z * R.s; if (!k || k === 'air' && X.was === '') { if (!X.was && !k) X.run = Math.max((f.sp ?? 0), X.run - 14 * dt); } if (f.inAir) X.top = Math.max(X.top, f.pos.y); else if (f.cl) X.top = -1e9; let r = 0; if (k === 'slide') { const e = .5, gx = A.ground(f.pos.x + e, f.pos.z, f.pos.y + .8) - A.ground(f.pos.x - e, f.pos.z, f.pos.y + .8), gz = A.ground(f.pos.x, f.pos.z + e, f.pos.y + .8) - A.ground(f.pos.x, f.pos.z - e, f.pos.y + .8); r = Math.hypot(gx, gz) > .1 ? wrap(Math.atan2(-gx, -gz) - f.face) : 0; X.sr = r; } X.sy = X.sy + wrap(r - X.sy) * dmp(k === 'slide' ? .07 : .05, dt); if (f.cape) f.cape.ineY = lerp(f.cape.ineY ?? 0, k === 'climb' || k === 'mantle' ? .8 : 0, dmp(k ? .03 : .25, dt)); if (k === 'air' || k === 'slide') f.cape.ineY = 0; f.cape.airK = lerp(f.cape.airK ?? 1, k === 'slide' ? .18 : k === 'air' ? .52 : k === 'glide' ? .62 : 1, dmp(k ? .08 : .2, dt)); f.cape.windK = lerp(f.cape.windK ?? 1, k === 'climb' || k === 'mantle' ? 2.1 : 1, dmp(.3, dt)); },
    frame(dt, k) { X.ld = null; const Rd = b.rest; for (const h of H) { h.cur.copy(h.hand ? WP[h.e] : WP[h.to]); if (h.hand) h.fgr.copy(Rd[h.s].d).multiplyScalar(.075).applyQuaternion(WQ[h.e]); } if (k !== X.was) { const soft = X.was === 'climb' && k === 'mantle'; if (!soft) A.fromShown(k === 'climb' ? .055 : .07); else A.fromShown(.04); } ({ climb, mantle, air, slide, glide })[k](dt, f.stm); X.was = k; },
    // 普段の動きへ戻る
    leave(c) { const was = X.was; X.was = ''; A.fromShown(was === 'mantle' ? .085 : .06); if (was === 'glide' && !c && !f.inAir) X.ld = { t: 0, k: clamp(.22 + .10 * -X.vy, .2, .55) }; if (was === 'air' || was === 'slide') { const h = X.top - f.pos.y; if (h > .7 && !c) { X.ld = { t: 0, k: was === 'slide' ? .15 : clamp((h - 1.0) / 4.2, .06, 1) }; } } X.top = -1e9; X.run = f.sp ?? 0; X.sd = 0; X.after = .9; for (const h of H) { h.st = null; h.rest = 0; } return was; },
    // 地上で剣を抜く。技に入れば、待たせず手へ戻す
    draw(dt, act) { if (f.swim && !act) { X.sd = 0; X.st = X.stow <= 0 ? 0 : (X.st ?? 1) + dt; if (X.stow < 1) X.stow = clamp(X.stow + (X.st >= .16 || X.stow > .01 ? dt / .22 : 1e-4), 0, 1); X.hs = lerp(X.hs, X.stow < 1 ? 1 : 0, dmp(.05, dt)); /* 背に収まり切るまで、手は柄を離さない。六分で離すと、前へ戻る手と背の間で剣が宙に浮いた（docs/123 ⑧） */ return X.hs; } /* 泳ぐ間は武器を背へ */ if (X.stow <= 0 && X.hs <= .001) { X.sd = 0; return 0; } X.sd += dt; if (act) { X.stow = Math.max(0, X.stow - dt / .07); X.hs = 0; return 0; } const t = X.sd; X.hs = ss(.02, .20, t) * (1 - ss(.24, .50, t)); if (t > .20) X.stow = Math.max(0, X.stow - dt / .24); if (t > .55) { X.stow = 0; X.hs = 0; } return X.hs; }
  };
}
