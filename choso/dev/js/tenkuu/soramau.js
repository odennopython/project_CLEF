// 出来事「空守が影を引いて渡る」（docs/99）。天秤の広場へ初めて入った時、一度だけ
//  大きな影が床を走る。広場の者は、戦っていた者も手を放して、大天秤の影へ逃げ込む。空守が降り、逃げ遅れた門番を掴み、頭の上から広場の外へ投げ捨てる
//  その後の空守は日を向いて動かない。門番の落とした品は、起こさずに取れる。近づきすぎるか打てば戦いになる（日の中では硬く速い。影へ誘えば刃が通る。kami_sora.js）
import { THREE, sugu9 } from './soramau_e.js';
import { O } from './kazu.js';
import { hinata } from './kami_sora.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, PI } = Math, V3 = THREE.Vector3, ORI = 2.6, TSU = 3.3, NAGE = 1.50; // 降りるまで・掴みに掛かる・振り下ろして放す（so_tataku の刻み）
const wrap = a => atan2(S(a), C(a)), NIGE = /^tk_(monban|mai|inori|yumi|ishi)$/;
export class Soramau {
  constructor(d) { this.d = d; this.c = d.c; this.t = null; this.L = []; }
  tick(dt) {
    const c = this.c, P = c.P, p = P.pos, x = p.x - O.x, z = p.z - O.z, s = c.S.tk ??= {}, r = H(x, z);
    if (this.t === null) { if (this.nk) this.modosu(dt, p); if (s.sm9 || r > 130 || p.y < 915) return; if (!this.yo) { this.yo = 1; c.yomu9?.(['tk_soramori']); } if (r > 50 || P.dead || c.boss || c.arena || this.d.IN.t !== null || this.d.IN.tsugi > 88 /* 鐘の祈りのすぐ後には重ねない */ || abs(p.y - 926) > 3) return;
      const m = c.foes.find(f => f.def?.koto === 'sora' && !f.dead && f.body?.root?.visible && !f.sdk9); if (!m) return; const l = H(m.pos.x - p.x, m.pos.z - p.z); if (l < 2 || l > 17 || l > 10 && c.foes.filter(f => f !== m && this.hito(f)).length < 3) return; /* 逃げる者が三人は見えている時に */ this.hajime(m, p); return; }
    const t0 = this.t, t = this.t += dt, q = this.q, m = this.m;
    if (!q || !c.foes.includes(q) || P.dead && t > TSU + 3) return this.sute();
    this.nigeru(t, dt);
    if (t < ORI) { const u = t / ORI, k = 1 - u * (.55 + .45 * u), h = 52 * (1 - u * u * u); q.pos.set(this.o.x + this.hx * 46 * k, this.o.y + h, this.o.z + this.hz * 46 * k); q.mau9 = q.pos.y; q.face = this.a; this.kage(u, h); }
    else if (t0 < ORI) { q.pos.copy(this.o); q.air = 0; q.mau9 = this.o.y; this.kage(1, 0); c.A.slam?.(1.5); c.shake?.(1.3); c.ctx.shake?.(1.3); for (let i = 0; i < 3; i++) c.ctx.dust?.(this.o, 60, 5.5); c.ctx.ring?.(this.o.clone(), 16, 16, 0); c.ctx.vib?.(40); }
    else if (t > ORI + .1 && this.ka) { this.ka.visible = false; }
    if (!m.dead && t < TSU) { m.aggro = 0; m.yT9 = c.T + .4; const a = atan2(this.o.x - m.pos.x, this.o.z - m.pos.z); m.face += wrap(a - m.face) * min(1, dt * 5); }
    if (t0 < TSU && t >= TSU) { q.play('so_tataku'); q.c = { ...q.c, hit: null, boom: null, open: null }; }
    const u = t - TSU; if (u > 0 && u < 3.4) { q.pos.x = this.o.x; q.pos.z = this.o.z; const g = min(1, max(0, (u - .55) / .7)); q.face = this.a + wrap(this.b - this.a) * g * g * (3 - 2 * g); }
    if (u > .30 && u < NAGE && !m.dead) { if (!this.tsu) { this.tsu = 1; m.aggro = 0; m.comb = []; m.path = [[m.pos.x, m.pos.z]]; m.play(m.clips?.stag ?? 's_hurt', .1); m.t0 = 0; this.f0 = m.pos.clone(); c.A.clang?.(1); c.okuru9?.({ id: 'tk_hiro_sora', x: m.pos.x, z: m.pos.z, p: { x: m.pos.x, y: m.pos.y, z: m.pos.z } }); }
      const k = min(1, (u - .30) / .28), h = this.te ??= new V3(); q.so?.bs?.[this.RT]?.getWorldPosition(h); h.y -= 1.5 * Math.sqrt(m.sc); m.pos.lerpVectors(this.f0, h, k * k); m.air = 1; m.yT9 = c.T + .4; m.aggro = 0; }
    if (u >= NAGE && !m.dead && this.tsu) { if (!this.v) { this.v = new V3(S(this.b) * 27, 12, C(this.b) * 27); c.A.swing?.(2.4, 1); c.ctx.shake?.(.6); } this.v.y -= 15 * dt; m.utT = c.T; /* 縁の内へ戻す決まり（tenkuu.js の ugoku）を外す */ m.pos.addScaledVector(this.v, dt); m.air = 1; m.aggro = 0; m.yT9 = c.T + .4; m.face += dt * 5; if (m.pos.y < this.o.y - 3 || u > NAGE + 6) { m.aggro = 0; m.hoka = 1; c.ctx.killFoe?.(m); m.body.root.visible = false; } }
    if (u > 3.4) { this.kaesu(q); if (m.dead || !this.tsu) { this.t = null; this.kt = 0; } }
  }
  hito(f) { return !f.dead && NIGE.test(f.kind) && !f.sdk9 && H(f.pos.x - O.x, f.pos.z - O.z) < 60; }
  hajime(m, p) {
    const c = this.c, s = c.S.tk, sn = c.R.sun, d = sn.position.clone().sub(sn.target.position).normalize(); 
    /* 降りる所：門番の、主人公と反対の側 6.5m。塞がっていれば回して探す */ const a0 = atan2(m.pos.x - p.x, m.pos.z - p.z); let o = null; for (const w of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) { const x = m.pos.x + S(a0 + w) * 6.5, z = m.pos.z + C(a0 + w) * 6.5, y = c.W.ground(x, z, m.pos.y + 1.5); if (abs(y - m.pos.y) < .6 && [0, 1, 2, 3, 4, 5].every(i => { const b = i * PI / 3; return abs(c.W.ground(x + S(b) * 2.6, z + C(b) * 2.6, m.pos.y + 6) - y) < .7; }) && c.W.ray(new V3(x, y + 4, z), new V3(x, y + 4, z).addScaledVector(d, 60), .6) > .95) { o = new V3(x, y, z); break; } } if (!o) return;
    { const u = H(p.x - o.x, p.z - o.z) || 1; this.hx = (p.x - o.x) / u; this.hz = (p.z - o.z) / u; } /* 主人公の背の側から、頭の上を越えて降りる */ const q = c.noseru9?.('tk_soramori', o.x + this.hx * 46, o.z + this.hz * 46); if (!q) return; s.sm9 = 1; c.save?.();
    this.q = q; this.m = m; this.o = o; this.t = 0; this.tsu = 0; this.v = null; this.RT = q.so?.te9 ?? 0; this.a = atan2(m.pos.x - o.x, m.pos.z - o.z); /* 投げる向き：広場の縁へ近い方で、主人公の上を通らない方 */ const rx = o.x - O.x, rz = o.z - O.z; let b = atan2(rx, rz); if (abs(wrap(b - atan2(p.x - o.x, p.z - o.z))) < .6) b += .8; this.b = this.a + wrap(b - this.a);
    q.shizuka = 1; q.aggro = 0; q.view = 0; q.air = 1; q.mau9 = o.y + 52; this.e0 = 1;
    this.L = []; for (const f of c.foes) if (f !== m && this.hito(f)) this.L.push({ f, t: .35 + .5 * ((f.ph0 ?? 0) * 7 % 1) }); this.L.sort((a, b) => a.t - b.t); /* 先に走る者から探す */ c.A.swing?.(2.8, .8);
  }
  kaesu(q) { if (!this.e0) return; q.mau9 = 0; q.air = 0; this.e0 = null; q.shizuka = 1; q.c = null; q.cn = ''; this.nk = { q, t: 0, k: 0 }; }
  /** 影へ逃げ込む。逃げ込む先は、日が柱や像に遮られる所を、近い順に探す。一人分で手元の 15ms ほど掛かるので、影が走り始めた時から、毎コマ少しずつ先に探しておく（前は走り出すコマに一度に探し、一秒ほどコマが落ちた。docs/88 §81） */
  nigeru(t) {
    const c = this.c; for (const n of this.L) { const f = n.f; if (f.dead) continue; f.yT9 = c.T + .5; if (f.aggro) { f.aggro = 0; f.comb = []; } }
    for (const t0 = performance.now(), ms = t < 1 ? 3.5 : 8 /* 影が届く前に、必ず全員を走らせる */; ;) { const n = this.L.find(n => !n.saki && !n.f.dead); if (!n) break; n.it ??= this.kakure(n.f); const q = n.it.next(); if (q.done) { n.saki = q.value ?? [n.f.pos.x, n.f.pos.z]; n.nai = !q.value; n.it = null; } if (performance.now() - t0 > ms) break; }
    for (const n of this.L) { const f = n.f; if (f.dead || n.ok || t < n.t || !n.saki) continue; n.ok = 1; n.home = f.home; n.path = f.path; n.pi = f.pi ?? 0; f.path = [n.nai ? [f.pos.x, f.pos.z] : n.saki]; f.pi = 0; if (!n.nai) { f.home = { ...f.home, x: n.saki[0], z: n.saki[1] }; f.back = 1; } break; }
  }
  *kakure(f) { const c = this.c, y = f.pos.y, fx = f.pos.x, fz = f.pos.z, toru = (x, z) => this.L.some(n => { const q = n.f === f ? null : n.saki ?? (n.f.path?.length === 1 ? n.f.path[0] : null); return q && H(q[0] - x, q[1] - z) < 1.8; }); for (const r of [4, 8, 12, 17, 23]) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + r, x = fx + S(a) * r, z = fz + C(a) * r; if (H(x - this.o.x, z - this.o.z) < 9 || abs(c.W.ground(x, z, y + 1.5) - y) > .8 || toru(x, z)) continue; yield; if (hinata(c.ctx, x, y, z, 1.6)) continue; yield; if (c.W.ray(new V3(fx, y + 1, fz), new V3(x, y + 1, z), .4) < .97) continue; return [x, z]; } /* 影が無ければ、降りる所から離れる方へ */ const a0 = atan2(fx - this.o.x, fz - this.o.z); for (const r of [18, 13, 8]) for (const w of [0, .4, -.4, .9, -.9]) { yield; const x = fx + S(a0 + w) * r, z = fz + C(a0 + w) * r; if (abs(c.W.ground(x, z, y + 1.5) - y) < .8 && c.W.ray(new V3(fx, y + 1, fz), new V3(x, y + 1, z), .4) > .97) return [x, z]; } return null; }
  /** 出来事の後：空守は日を向いて動かない。6m まで寄ると起きる。逃げた者は、空守が倒れるか 25 秒たつと戻る */
  modosu(dt, p) { const n = this.nk, q = n.q, c = this.c; n.t += dt; const iru = c.foes.includes(q) && !q.dead; if (iru && q.shizuka && H(q.pos.x - p.x, q.pos.z - p.z) < 6) { q.shizuka = 0; q.aggro = 1; q.view = 38; c.A.bell?.(.5); } for (const m of this.L) if (n.t < 25 && iru && !m.f.dead && m.f.hp >= m.f.max) { m.f.yT9 = c.T + .5; if (m.f.aggro) { m.f.aggro = 0; m.f.comb = []; } } if (n.t > 25 || !iru) { for (const m of this.L) if (m.ok && !m.f.dead) { m.f.home = m.home; m.f.path = m.path; m.f.pi = m.pi; } this.L = []; if (!iru || !q.shizuka || n.t > 600) this.nk = null; } }
  /** 床を走る影：体の真下を、主人公を越えて走る */
  kage(u, h) { const c = this.c; if (!this.ka) { this.ka = sugu9(); c.R.scene.add(this.ka); } const k = this.ka, x = this.q.pos.x, z = this.q.pos.z, y = c.W.ground(x, z, this.o.y + 2); k.visible = true; k.position.set(x, (abs(y - this.o.y) < 1 ? y : this.o.y) + .10, z); k.rotation.set(0, atan2(this.hx, this.hz), 0); const r = 5.2 + h * .05; k.scale.set(r, 1, r * 1.5); k.material.uniforms.a.value = min(1, u * 5) * (.80 - h * .004); }
  sute() { if (this.q && this.e0) this.kaesu(this.q); if (this.ka) this.ka.visible = false; for (const m of this.L) if (m.ok && !m.f.dead) { m.f.home = m.home; m.f.path = m.path; m.f.pi = m.pi; } this.L = []; this.t = null; this.nk = null; }
}
