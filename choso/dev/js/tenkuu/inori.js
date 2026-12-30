// 出来事「鐘が鳴ると、都じゅうが手を止める」（docs/99）。みなが手を止めて大鐘楼を見上げ、1.5 秒後に鐘楼が三つ鳴り、鐘楼に近い者から波のように膝をつく。打つたびに、鐘楼から光の輪が空へ広がる
//  膝をついている間（三つ目の後 12 秒）は、目の前を歩いても気づかれない。斬れば、その者だけ我に返る。追って来ていた者も、鐘が鳴れば手を止める。余韻が消えた時に、近くで見える所に居れば、その者たちが気づく
//  初めての一回は、戦っておらず、鐘楼と、膝をつく者三人が、同じ画の中に見えている時に鳴る。初見の人が、斬り合いの最中に膝をつかれて「降参か」と受け取ったため（docs/95 §6）。その後は 120 秒ごと（主と戦っている間は鳴らない）
import { MF, STF } from '../moves_foes.js';
import { clip } from '../char.js';
import { O } from './kazu.js';
import { THREE } from '../engine.js';
import { sugu } from '../aizu.js';
const { hypot: H, atan2, min, max, sin: S, cos: C } = Math;
/** 膝のつき方。長い裾の者は両膝をついて深く伏せ（遠くからも笠が下を向いて見える）、門番は竿と盾を立てたまま片膝をつく。姿勢は katachi/tenkuu/hiza_kata.js で五種を並べて詰めた */
const SETA = { yaw: 0, tw: 0 }, TANE = {
  tk_monban: { hy: -.50, ln: .45, hh: .60, fL: [.18, 0, .32, 0], fR: [-.16, .03, -.42, 1] },
  tk_mai: { ...SETA, hy: -.52, ln: .70, hh: .50, fL: [.14, 0, .26, 0], fR: [-.12, .03, -.42, 1], R: [-.25, -.50, .30], L: [.12, -.30, .35], B: [.1, -.15, 1] },
  tk_inori: { ...SETA, hy: -.60, ln: 1.05, hp: .75, hh: .70, fL: [.10, 0, -.30, .9], fR: [-.10, 0, -.34, .9], R: [-.34, -.34, .34], B: [-.10, .22, 1], L: [.06, -.10, .38] },
  tk_yumi: { ...SETA, hy: -.52, ln: .70, hh: .60, fL: [.15, 0, .30, 0], fR: [-.14, .03, -.42, 1], L: [.30, -.40, .35], R: [-.10, -.35, .35] },
  tk_ishi: { ...SETA, hy: -.56, hp: .40, ln: .80, hh: .40, two: 0, fL: [.14, 0, -.30, .9], fR: [-.14, 0, -.36, .9], R: [-.24, -.45, .35], L: [.20, -.45, .35], B: [.1, -.1, 1] } }, TOU = [-288, 128, 290], MUKU = [-288, 290]; // 大鐘楼の鐘・みなが向く先（鐘楼。都の中の座標）
export const MIAGE = 1.5, UTSU = [MIAGE, MIAGE + 3.4, MIAGE + 6.8], NAGA = 12, OWARI = UTSU[2] + NAGA, AIDA = 120; // 打つ秒・余韻・終わり・次まで
const abs9 = Math.abs;
/** 動きを一度だけ作る（姿だけを焼く時も、この名で呼ぶ） */
export function hizaTsukuru() { for (const [k, o] of Object.entries(TANE)) { const n = 'hiza9_' + k, st = STF[k]; if (MF[n] || !st) continue; MF['miage9_' + k] = clip(st, [{ t: .38, hh: 0, hp: -.42, ln: -.10, hy: -.02, e: 'io' }, { t: .8, hp: -.46 }], { hold: 1, len: 99 }); /* 見上げる */ MF[n] = clip(st, [{ t: .28, hy: o.hy * .2, hh: -.10, e: 'out' }, { t: 1.05, ...o, ln: o.ln * .8, e: 'io' }, { t: 1.5, ...o }], { hold: 1, len: 99 }); } }
/** 音の届く順に、波のように止まる（隣どうしは揃う。列の並びを崩さない） */
const okure = (x, z) => MIAGE + .3 + min(2.6, max(0, H(x - O.x - TOU[0], z - O.z - TOU[2]) - 300) / 330 * 2.4);
export class Inori {
  constructor(d) { this.d = d; this.c = d.c; this.t = null; this.tsugi = 0; this.ko = new Map(); }
  get naka() { return this.t !== null && this.t < OWARI; }
  /** 都の一続きに居るか */
  iru(x, z) { return x > -196 && x < 262 && Math.abs(z) < 72; }
  /** いま画の中に、遮られずに見えている、膝をつく者の数（近い順に見る） */
  miete() { const c = this.c, W = c.W, cam = c.R.cam, e = cam.matrixWorld.elements, q = cam.position, tx = 1 / cam.projectionMatrix.elements[0] * .9, L = []; for (const f of c.foes) if (!f.dead && !f.sdk9 && TANE[f.kind] && f.body?.root?.visible) L.push(f.pos); for (const g of c.SG?.L ?? []) if (TANE[g.k]) L.push(g); let n = 0; for (const o of L) { const dx = o.x - q.x, dy = o.y + 1 - q.y, dz = o.z - q.z, f = -(dx * e[8] + dy * e[9] + dz * e[10]), r = dx * e[0] + dy * e[1] + dz * e[2]; if (f < 6 || f > 30 || Math.abs(r) > f * tx || W.ray(q.clone(), q.clone().set(o.x, o.y + 1.3, o.z), .02) < .95) continue; n++; } return n; }
  /** 大鐘楼の上が、画の中に、遮られずに見えているか（近くの建物だけを調べる。遠くの塔は届くまで形が無い） */
  tou() { const c = this.c, cam = c.R.cam, q = cam.position, v = q.clone().set(O.x + TOU[0], O.y + TOU[1] - 8, O.z + TOU[2]), n = v.clone().project(cam); if (n.z > 1 || abs9(n.x) > .86 || abs9(n.y) > .92) return 0; const l = q.distanceTo(v), u = min(1, 170 / l); return c.W.ray(q.clone(), q.clone().lerp(v, u), .3) > .97 ? 1 : 0; }
  hajime() { this.t = 0; this.n = 0; this.sumi = new Set(); }
  tick(dt, T) {
    const c = this.c, P = c.P, p = P.pos, x = p.x - O.x, z = p.z - O.z, s = c.S.tk ??= {};
    if (this.t === null) { this.tsugi -= dt; if (!this.iru(x, z) || this.d.SM.t !== null || c.boss || c.arena || P.dead) return; const ika = c.foes.some(f => f.aggro && !f.dead && H(f.pos.x - p.x, f.pos.z - p.z) < 14) || P.c?.hit; this.nagi = ika ? 0 : (this.nagi ?? 0) + dt; /* 斬り合いの間合い（14m）に、向かって来る者が居ない秒 */ if (ika) this.ta9 = 1; /* 一度は斬り合った */ if (!s.kn9) { const hiro = abs9(x) < 64; this.hiT = hiro ? (this.hiT ?? 0) + dt : max(0, (this.hiT ?? 0) - dt); if (x < 254 && (this.mt = (this.mt ?? 0) - dt) < 0) { this.mt = .3; const n = this.nagi, h = this.hiT;
      /* ①落ち着いていて、鐘楼と膝をつく者三人が見える ②広場で落ち着いているのに、反対ばかり向いている ③倒した後で、人が残っていない ④広場で 16 秒、斬り合いが途切れない：鐘が止める（向かって来た者が、振り切った所で膝をつく） */
      if (n > 1.6 && this.miete() >= 3 && (this.tou() || hiro && n > 6) || hiro && n > 3 && h > 10 && this.ta9 || hiro && h > 16 && (this.tou() || h > 22)) { const hito = c.foes.some(f => !f.dead && TANE[f.kind] && H(f.pos.x - p.x, f.pos.z - p.z) < 50); this.hiT = 0; this.ta9 = 0; if (hito) { s.kn9 = 1; c.save?.(); } /* 膝をつく者が近くに一人も残っていなければ、鐘は鳴るが、初回はまだ済んでいない事にする */ this.hajime(); } } } else if (this.tsugi <= 0 && (this.nagi > 1.5 || this.tsugi < -25)) this.hajime(); if (this.t === null) return; }
    this.t += dt; const t = this.t; while (this.n < 3 && t >= UTSU[this.n]) { this.n++; this.utsu(); }
    for (const f of c.foes) { if (f.pos.z > -2590 || f.dead || f.boss) continue; const k = this.ko.get(f); if (k === undefined) { if (this.sumi.has(f) || t > OWARI - 1.5) continue; const d = okure(f.pos.x, f.pos.z); if (f.aggro && (f.c || f.sdk9 || f.open)) continue; /* 振りかけた一撃は、振り切ってから */ f.aggro = 0; this.ko.set(f, { d, kn: 0, hp: f.hp }); continue; }
      if (f.hp < k.hp) { this.sumi.add(f); this.modosu(f); f.aggro = 1; continue; } if (f.aggro) f.aggro = 0; /* 隣が騒いでも、祈りは破らない */ if (t > OWARI + k.d) { this.tatsu(f, p); continue; } f.yT9 = c.T + .25; /* 気づかない（oikake.js の yurusu） */ const a = atan2(O.x + MUKU[0] - f.pos.x, O.z + MUKU[1] - f.pos.z); f.face += atan2(S(a - f.face), C(a - f.face)) * min(1, dt * 4); if (f.cn === 'hiza9_' + f.kind) k.kn = 1; if (TANE[f.kind] && !f.sdk9) { if (t < k.d) { if (!f.c) f.play('miage9_' + f.kind, .25); } else if (!k.kn && (!f.c || /^miage9/.test(f.cn))) { k.kn = 1; f.play('hiza9_' + f.kind, .2); } } }
    const G = c.SG; if (G) G.inori = { t, x: O.x + MUKU[0], z: O.z + MUKU[1], okure, owari: OWARI };
    this.wa(dt); if (t > OWARI + 5) this.sute();
  }
  /** 立つ：近くで見える所に居る主人公に、そこで気づく */
  tatsu(f, p) { this.modosu(f); if (!this.c.P.dead && H(f.pos.x - p.x, f.pos.z - p.z) < min(20, f.view ?? 18) && Math.abs(f.pos.y - p.y) < 6 && (this.c.mieru9?.(f) ?? true)) { f.aggro = 1; f.cd = max(f.cd ?? 0, .7); } }
  modosu(f) { if (!this.ko.delete(f)) return; f.yT9 = 0; if (/^(hiza|miage)9_/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } }
  /** 打つたびに、鐘楼の口が光り、輪が空へ広がる：音の無い端末でも、鐘が鳴ったと分かるように。板一枚・描く命令一つ */
  wa() { const R = this.c.R, cam = R.cam, t = this.t; let a = -1; for (const u of UTSU) if (t >= u && t < u + 2.6) a = t - u; if (!this.wm) { this.wm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sugu(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float r=length(u), k=t/2.6, w=.10+.88*sqrt(k), h=exp(-pow((r-w)/(.018+.03*k),2.))*(1.-k)*(1.-k)*1.5, m=exp(-r*r*90.)*exp(-t*1.6)*6.; float s=h+m; if(s<.01) discard; gl_FragColor=vec4(vec3(1.9,1.35,.62)*s,1.); }' }))); this.wm.frustumCulled = false; this.wm.renderOrder = 9; R.scene.add(this.wm); } const m = this.wm; m.visible = a >= 0; if (a < 0) return; m.material.uniforms.t.value = a; m.position.set(O.x + TOU[0], O.y + TOU[1] - 6, O.z + TOU[2]); m.quaternion.copy(cam.quaternion); m.scale.setScalar(95); }
  /** 一打ち：高い所から降りて来る低い鐘。三つ目がいちばん強い */
  utsu() { const c = this.c, k = this.n; c.A?.bell?.(k === 3 ? .95 : .8, { id: 'tk_shourou9' }); c.ctx?.vib?.(k === 3 ? 26 : 14); }
  sute() { if (this.wm) this.wm.visible = false; for (const f of [...this.ko.keys()]) this.modosu(f); this.t = null; this.tsugi = AIDA - OWARI; if (this.c.SG) this.c.SG.inori = null; }
}
