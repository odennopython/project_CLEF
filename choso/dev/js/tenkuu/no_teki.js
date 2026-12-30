// 野に居る者。体は今ある種を借り、日と影での振る舞いをここで足す（STAND：代わりの体の表に、野の名で並べる）
//  影の者（目無し・影の民）　日の中では体から煙が出て、弱る。自分からは影の縁を越えない。縁へ押し出すか、日を返すと焼ける
//  目無し　　　　　　　　　目が無い。足音・剣の音で来る。歩けば気づかない。鳴り茸の音へ寄る
//  日傘持ち　　　　　　　　頭の上の日傘を落とすと、日の中では影の者と同じに弱る
//  案山子　　　　　　　　　案山子に混じって立つ。すぐ前まで来ると斬りかかる
import { THREE } from '../engine.js';
import { STAND } from '../stand.js';
import { status } from '../arms.js';
import { O } from './kazu.js';
const { sin: S, cos: C, hypot: H, min, max, abs, atan2, random } = Math, rnd = (a, b) => a + random() * (b - a), V3 = THREE.Vector3;
Object.assign(STAND, {
  no_yake: { k: 'ashghoul', sc: 1.02, dmg: 1, hp: 1.1, tint: [.30, .26, .25] }, no_sumi: { k: 'hound', sc: 1.05, dmg: 1, hp: 1.3, tint: [.22, .20, .20] }, no_sato: { k: 'spear', sc: 1, dmg: 1, hp: 1.1, tint: [1.12, 1.06, .96] }, no_kasa: { k: 'elite', sc: 1.02, dmg: 1, hp: 1.1, tint: [1.15, 1.0, .82] }, no_kari: { k: 'axe', sc: 1, dmg: 1, hp: 1.1, tint: [1.02, .94, .76] }, no_kakashi: { k: 'axe', sc: 1.05, dmg: 1.1, hp: 1.3, tint: [.26, .25, .28] }, no_kage: { k: 'mourner', sc: 1.05, dmg: 1, hp: 1.2, tint: [.40, .46, .58] }, no_menashi: { k: 'tk_menashi', sc: 1, dmg: 1, hp: 1 },
  no_kagami: { k: 'knight', sc: 1.28, dmg: 1.25, hp: 5.5, tint: [1.5, 1.15, .62] }, no_ori: { k: 'headsman', sc: 1.05, dmg: 1.05, hp: 1.7, tint: [.62, .72, 1.05] }, no_kama: { k: 'hs_yakigama', sc: 1.30, dmg: 1.25, hp: 6, tint: [1.5, 1.25, .7] }, /* 日なたの場面で、影の者の代わりに立つ。体力と一撃は元の者と同じ */ no_kage_h: { k: 'ashghoul', sc: 1.05, dmg: 1, hp: 1.6, tint: [.44, .36, .30] }, no_menashi_h: { k: 'ashghoul', sc: .96, dmg: 1, hp: .96, tint: [.36, .30, .27] }, no_shroud_h: { k: 'ashghoul', sc: 1, dmg: 1, hp: 1.22, tint: [.40, .34, .30] }, no_kurage_h: { k: 'ashghoul', sc: 1, dmg: 1, hp: 1.25, tint: [.33, .30, .28] },
  no_ooguchi: { k: 'tk_menashi', sc: 1.9, dmg: 1.4, hp: 9 }, no_ishiuchi: { k: 'hs_hyouzuchi', sc: 1.36, dmg: 1.3, hp: 6, tint: [1.05, 1.0, .95] }, no_kusari: { k: 'hs_kagite', sc: 1.28, dmg: 1.25, hp: 6, tint: [.95, .72, .55] },
});
/** 強い者の名 */
export const TSUYOI = { no_kagami: '眼磨きのオルドウェン', no_ori: '織り手の長マウラ', no_kama: '刈り頭ゴーシュ', no_ooguchi: '鳴らずの大口', no_ishiuchi: '石切りのドノヴァル', no_kusari: '鎖番のイェルク' };
const KAGE = new Set(['no_kage', 'no_menashi', 'no_ooguchi', 'shroud', 'belljelly']), MENASHI = new Set(['no_menashi', 'no_ooguchi']);
let KG = null; /* 日傘 */ const kasaG = () => KG ??= (() => { const P = [], N = [], I = [], C9 = [], n = 14; const put = (p, c, q) => { P.push(...p); N.push(...q); C9.push(...c); return P.length / 3 - 1; }; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, R = [0, .42, .80, 1.02], Y = [0, -.08, -.22, -.42], f = (t, k) => { const w = k === 3 ? 1 - .06 * (Math.round(t / 6.283 * n) % 2) : 1; return [S(t) * R[k] * w, Y[k], C(t) * R[k] * w]; }, c = i % 4 === 1 ? [.10, .12, .20] : [.52, .46, .35], m = (a + b) / 2, nn = [S(m) * .35, .9, C(m) * .35], Q = [f(a, j), f(b, j), f(b, j + 1), f(a, j + 1)]; for (const s of [1, -1]) { const v = Q.map(p => put(p, c.map(v => v * (s > 0 ? 1 : .55)), nn.map(v => v * s))); s > 0 ? I.push(v[0], v[2], v[1], v[0], v[3], v[2]) : I.push(v[0], v[1], v[2], v[0], v[2], v[3]); } } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, r = .022, f = (t, y) => put([S(t) * r, y, C(t) * r], [.16, .11, .07], [S(t), 0, C(t)]), v = [f(a, -1.75), f(b, -1.75), f(b, .1), f(a, .1)]; I.push(v[0], v[1], v[2], v[0], v[2], v[3]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C9, 3)); g.setIndex(I); return g; })();
export class Teki {
  constructor(no) { this.no = no; this.c = no.c; this.oto9 = []; this.t = 0; this.km = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); }
  /** 音を立てる：r m 以内の目の無い者が、そこへ向かう。s 秒の間、ほかの音より勝つ */
  oto(x, z, r, s = 0) { this.oto9.push({ x, z, r, s, t: this.c.T }); if (this.oto9.length > 8) this.oto9.shift(); }
  /** 湧いた所が日なただった影の者を、いちばん近い影（8m まで）へ移す（湧いて一度だけ）。無ければそのまま。気づくまでは焼けない */
  kageHe(f) { const no = this.no, W = this.c.W ?? no.W; for (let i = 0; i < 70; i++) { const r = 1.2 + i * .098, a = i * 2.4, x = f.home.x + S(a) * r, z = f.home.z + C(a) * r, y = W.ground(x, z, f.pos.y + 2.5); if (abs(y - f.pos.y) > 3 || no.hi(x, y, z) > .5) continue; f.pos.set(x, y, z); f.home.x = x; f.home.z = z; f.px9 = x; f.pz9 = z; f.hi9 = 0; f.hiT9 = .2; f.kw9 = 1; return; } }
  hajime(f) {
    const k = f.def?.own ?? f.def?.k ?? f.site.foes?.[+String(f.key).split('#')[1]]?.k ?? f.kind ?? '-'; f.no9 = k; /* 四つ足は def を持たない。名が空のままだと、ここが毎コマ走り直す */ f.kgn = KAGE.has(k); f.me9 = MENASHI.has(k); f.hi9 = 0; f.hiT9 = random() * .3; f.yk9 = 0; f.px9 = f.pos.x; f.pz9 = f.pos.z; if (f.me9) { f.view0 = f.view; f.view = 0; }
    if (TSUYOI[k]) { f.named = TSUYOI[k]; f.name = TSUYOI[k]; f.tsu9 = 1; f.tough = 1; f.echo = Math.min(12000, Math.round((f.echo ?? 100) * 5)); }
    if (k === 'no_kasa') { const b = f.body?.b?.chest; if (b) { const m = f.ka9 = new THREE.Mesh(kasaG(), this.km); m.castShadow = true; m.position.set(-.24, 1.08, .10); m.rotation.set(.10, 0, .10); b.add(m); f.kap = 46; const h0 = f.onHit; f.onHit = h => { if (f.kap > 0 && !f.dead) { f.kap -= h.ps ?? 10; if (f.kap <= 0) this.kasaOchi(f); } return h0 ? h0(h) : h; }; } }
    if (k === 'no_kakashi') { f.kk9 = 1; f.view = 0; const [x, y, z] = [f.pos.x - O.x, f.pos.y - O.y, f.pos.z - O.z]; f.km9 = this.no.E.mono('kakashi', x, y, z, f.face, f.sc ?? 1); const h0 = f.onHit; f.onHit = h => { if (f.kk9) this.arawareru(f); return h0 ? h0(h) : h; }; }
    const d0 = f.dispose; f.dispose = () => { f.km9?.removeFromParent(); f.km9 = null; d0?.(); };
  }
  kasaOchi(f) { const m = f.ka9; if (!m) return; const p = m.getWorldPosition(new V3()), q = m.getWorldQuaternion(new THREE.Quaternion()), s = m.getWorldScale(new V3()); m.removeFromParent(); this.c.R.scene.add(m); m.position.copy(p); m.quaternion.copy(q); m.scale.copy(s); f.ka9 = null; f.kgn = 1; f.sa9 = 1; /* 傘を落とされた：影から出された者と同じ */ this.c.A.play?.('impact/wood_hammer', { p }); this.c.ctx.dust?.(p, 8, .7); (this.och ??= []).push({ m, v: rnd(1, 2), t: 0, y: f.pos.y + .35, w: rnd(-2, 2) }); }
  arawareru(f) { f.kk9 = 0; f.view = 16; f.aggro = 1; f.cd = .12; f.km9?.removeFromParent(); f.km9 = null; if (f.body?.root) f.body.root.visible = true; this.c.A.growl?.(1.3, .6); this.c.ctx.dust?.(f.pos, 18, 1.1); }
  tick(dt, T) {
    const { c, no } = this, P = c.P, p = P.pos, A = c.A; if (dt <= 0) return;
    // 主人公の立てる音：止まる・歩く 0、小走り 12m、走る 24m、振る 17m、転がる・落ちる 16m
    { const sp = P.sp ?? 0, r = P.dead ? 0 : P.c?.hit && P.t > P.c.hit[0] - .1 ? 17 : P.cn === 'roll' ? 16 : sp > 4.3 ? 24 : sp > 2.9 ? 12 : 0; if ((this.t -= dt) < 0 && r) { this.t = .25; this.oto(p.x, p.z, r); } }
    this.oto9 = this.oto9.filter(o => T - o.t < max(.5, o.s) && T >= o.t); const tuyo = this.oto9.find(o => o.s);
    for (const f of c.foes) { if (!f.site?.no9) { if (f.so && !f.dead && f.pos.z < -2590) this.soraHi(f, dt); continue; } if (!f.no9) this.hajime(f); if (f.so && !f.dead) this.soraHi(f, dt); const d = H(f.pos.x - p.x, f.pos.z - p.z); if (f.dead) { if (f.ka9 && !f.kasaz) { f.kasaz = 1; this.kasaOchi(f); } continue; }
      if (f.kk9) { f.aggro = 0; f.view = 0; f.body.root.visible = false; f.cd = 1; if (d < 3.3 && abs(p.y - f.pos.y) < 2 && !P.dead) this.arawareru(f); f.pos.x = f.px9; f.pos.z = f.pz9; continue; }
      if (f.tsu9 && f.aggro && !f.na9 && d < 22) { f.na9 = 1; c.big?.('', TSUYOI[f.no9]); }
      if (f.me9) this.mimi(f, dt, T, d, tuyo);
      if (f.aggro && !f.c && f.me9) this.oikake(f, T, d);
      if (f.kgn) { if ((f.hiT9 -= dt) < 0) { f.hiT9 = .22; f.hi9 = no.hi(f.pos.x, f.pos.y, f.pos.z); } const hit = f.c && (f.c.mv || f.c.hit || f.cn?.includes('hurt') || f.cn?.includes('stag'));
        if (f.hi9 > .5 && (f.min = (f.min ?? 0) + dt) < 2.5 && !f.kw9 && !f.aggro) { this.kageHe(f); continue; } if (f.hi9 <= .5) f.kw9 = 1;
        /* 焼けるのは、主人公に気づいて、影から日なたへ誘い出された時だけ（sa9）。日返しの光は主人公の打った物なので、当てられた者は気づく */ if (f.hi9 <= .5) f.sa9 = f.aggro ? 1 : 0; else if (no.kaeshi(f.pos.x, f.pos.z)) { f.sa9 = 1; f.aggro = 1; }
        if (f.hi9 > .5 && !(f.aggro && f.sa9)) f.yk9 = 0; if (f.hi9 > .5) { if (f.aggro && f.sa9) f.yk9 += dt; const q = f.yk9 > .5 ? (no.kaeshi(f.pos.x, f.pos.z) ? .20 : .085) * (f.tsu9 ? .35 : 1) : 0; if (q) { f.hp -= f.max * q * dt; if ((f.kT9 = (f.kT9 ?? 0) - dt) < 0 && d < 60) { f.kT9 = .10; c.ctx.FX?.add?.({ x: f.pos.x + rnd(-.3, .3), y: f.pos.y + rnd(.5, 1.5) * (f.sc ?? 1), z: f.pos.z + rnd(-.3, .3) }, { x: rnd(-.2, .2), y: rnd(.8, 1.7), z: rnd(-.2, .2) }, [.12, .12, .15, .5], rnd(.16, .34), rnd(.8, 1.5), -.1, .4, 1.1); if (random() < .3) c.ctx.FX?.add?.({ x: f.pos.x, y: f.pos.y + 1, z: f.pos.z }, { x: rnd(-.6, .6), y: rnd(1, 2), z: rnd(-.6, .6) }, [4, 1.5, .4], .02, .8, .6); } if (f.hp <= 0) { f.hp = 1; status(f, 'ember', 100); c.ctx.killFoe ? c.ctx.killFoe(f) : (f.hp = 0); } else if (!f.c && f.yk9 > 1.1 && (f.sT9 ?? 0) < T) { f.sT9 = T + 2.6; f.play?.('s_hurt'); } }
          if (!f.c && !f.aggro) { f.back = 1; } }
        else { f.yk9 = max(0, f.yk9 - dt * 2); /* 縁：自分の足では日へ出ない。技の勢いや、押された時だけ越える */ const X = f.pos.x + (f.pos.x - f.px9) * 6, Z = f.pos.z + (f.pos.z - f.pz9) * 6; if (!hit && (abs(X - f.pos.x) + abs(Z - f.pos.z) > .02) && no.hi(X, f.pos.y, Z) > .5) { f.pos.x = f.px9; f.pos.z = f.pz9; f.en9 = (f.en9 ?? 0) + dt; if (f.en9 > 7 && f.aggro && no.hi(p.x, p.y, p.z) > .5) { f.aggro = 0; f.back = 1; f.en9 = 0; } } else f.en9 = max(0, (f.en9 ?? 0) - dt * .3); } }
      f.px9 = f.pos.x; f.pz9 = f.pos.z; }
    if (this.och) this.och = this.och.filter(o => { o.t += dt; if (o.m.position.y > o.y) { o.v -= 9 * dt; o.m.position.y = max(o.y, o.m.position.y + o.v * dt); o.m.rotation.z += o.w * dt; } if (o.t > 14 || o.t > 3 && H(o.m.position.x - p.x, o.m.position.z - p.z) > 70) { o.m.removeFromParent(); return false; } return true; });
  }
  /** 空守の日と陰を、山の影まで含めて決める（kami_sora.js の探りは 100m までなので、谷の永久の影を知らない） */
  soraHi(f, dt) { const so = f.so; so.hiT = 1; if ((f.shT = (f.shT ?? 0) - dt) < 0) { f.shT = .25; so.hg = this.no.hi(f.pos.x, f.pos.y, f.pos.z, 3) > .5 ? 1 : 0; } }
  /** 走って逃げる背を、目無しは追い詰める（犬は js/quad.js）。元の足は、近づくと間合いを測る速さに落ちて、走る相手（5.2m/s）の後ろを付いて行くだけになる。歩く・向き合うなら元のまま */
  oikake(f, T, d) { const P = this.c.P, a = atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z), se = C(a - P.face) < .2, on = (P.sp ?? 0) > 4.3 && se && d > 2.6 && d < 16 && !P.dead; f.mk = on ? 1.32 : 1; if (on) f.rush8 = T + .12; }
  /** 耳で追う */
  mimi(f, dt, T, d, tuyo) { const p = this.c.P.pos; let b = null; for (const o of tuyo && H(tuyo.x - f.pos.x, tuyo.z - f.pos.z) < tuyo.r ? [tuyo] : this.oto9) if (H(o.x - f.pos.x, o.z - f.pos.z) < o.r * (f.tsu9 ? 1.5 : 1)) b = o; if (b) { f.ki = { x: b.x, z: b.z, t: T, s: b.s }; }
    if (tuyo && b === tuyo) { f.aggro = 0; f.view = 0; if (f.c && f.c !== f.kg8 && /^(lie|sniff|idle|sit|look|howl|sagasu|kagu)/.test(f.cn ?? '')) f.c = null; /* 寝そべる・嗅ぐ途中でも、大きな音なら起きる */ if (!f.c) { const x = b.x - f.pos.x, z = b.z - f.pos.z, l = H(x, z); f.back = 0; if (l > 2.4) { const a = atan2(x, z) + (f.mg9 > T ? f.ma9 : 0); f.face += atan2(S(a - f.face), C(a - f.face)) * min(1, dt * 6); /* 岩に当たって進めなければ、脇へ回る。一度で抜けなければ、反対へ、もっと大きく */ const v = f.mg9 > T ? f.ma9 : 0, X = f.pos.x, Z = f.pos.z, ux = (x * C(v) + z * S(v)) / l, uz = (z * C(v) - x * S(v)) / l; this.c.W.move(f.pos, ux * 5.2 * dt, uz * 5.2 * dt, f.r); f.tm9 = H(f.pos.x - X, f.pos.z - Z) < 2.2 * dt ? (f.tm9 ?? 0) + dt : max(0, (f.tm9 ?? 0) - dt); if (f.tm9 > .25) { f.tm9 = 0; f.mn9 = T - (f.mg9 ?? -9) < 1.5 ? (f.mn9 ?? 0) + 1 : 0; f.ma9 = ((f.ph0 ?? 0) * 7 % 2 < 1 ? 1 : -1) * (f.mn9 % 2 ? -1 : 1) * min(2.2, .9 + (f.mn9 >> 1) * .45); f.mg9 = T + .7 + f.mn9 * .15; } f.pos.y = this.c.W.ground(f.pos.x, f.pos.z, f.pos.y + .6); } else if ((f.gT9 ?? 0) < T) { f.gT9 = T + rnd(2.6, 4.2); this.c.A.growl?.(rnd(1.2, 1.7), .3); if (f.me9) { f.play?.('kagu'); f.kg8 = f.c; } } /* 着いたら、地を叩いて嗅ぐ */ } return; }
    if (b && !f.aggro && !this.c.P.dead) { f.aggro = 1; f.cd = max(f.cd ?? 0, .35); if ((f.gT9 ?? 0) < T) { f.gT9 = T + 3; this.c.A.growl?.(1.5, .5); } }
    if (f.aggro && T - (f.ki?.t ?? 0) > 4.2 && d > 3.4) { f.aggro = 0; f.back = 0; f.ki = null; } }
  katazuke() { for (const o of this.och ?? []) o.m.removeFromParent(); this.och = null; this.km.dispose(); }
}
