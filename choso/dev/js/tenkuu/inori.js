// 出来事「鐘が鳴ると、都じゅうが手を止める」（docs/99）。大鐘楼が低く三つ鳴り、見回りも市の者も一斉に大聖堂へ向いて膝をつく
//  膝をついている間（三つ目の後 12 秒）は、目の前を歩いても気づかれない。斬れば、その者だけ我に返る。追って来ていた者も、鐘が鳴れば手を止める。余韻が消えた時に、近くで見える所に居れば、その者たちが気づく
//  初めての一回は、大門をくぐって市が見えた所で必ず鳴る（膝をつく者が五人、画の中に見えている時。説明の文を出さずに、画だけで分かるように）。その後は 120 秒ごと（主と戦っている間は鳴らない）
import { MF, STF } from '../moves_foes.js';
import { clip } from '../char.js';
import { O } from './kazu.js';
const { hypot: H, atan2, min, max, sin: S, cos: C } = Math;
/** 膝のつき方。長い裾の者は両膝をついて深く伏せ（遠くからも笠が下を向いて見える）、門番は竿と盾を立てたまま片膝をつく。姿勢は katachi/tenkuu/hiza_kata.js で五種を並べて詰めた */
const SETA = { yaw: 0, tw: 0 }, TANE = {
  tk_monban: { hy: -.50, ln: .45, hh: .60, fL: [.18, 0, .32, 0], fR: [-.16, .03, -.42, 1] },
  tk_mai: { ...SETA, hy: -.52, ln: .70, hh: .50, fL: [.14, 0, .26, 0], fR: [-.12, .03, -.42, 1], R: [-.25, -.50, .30], L: [.12, -.30, .35], B: [.1, -.15, 1] },
  tk_inori: { ...SETA, hy: -.60, ln: 1.05, hp: .75, hh: .70, fL: [.10, 0, -.30, .9], fR: [-.10, 0, -.34, .9], R: [-.06, -.10, .38], L: [.06, -.10, .38] },
  tk_yumi: { ...SETA, hy: -.52, ln: .70, hh: .60, fL: [.15, 0, .30, 0], fR: [-.14, .03, -.42, 1], L: [.30, -.40, .35], R: [-.10, -.35, .35] },
  tk_ishi: { ...SETA, hy: -.56, hp: .40, ln: .80, hh: .40, two: 0, fL: [.14, 0, -.30, .9], fR: [-.14, 0, -.36, .9], R: [-.24, -.45, .35], L: [.20, -.45, .35], B: [.1, -.1, 1] } }, TOU = [-288, 128, 290], MUKU = [-186, 0]; // 大鐘楼の鐘・大聖堂の扉（都の中の座標）
export const UTSU = [0, 3.4, 6.8], NAGA = 12, OWARI = UTSU[2] + NAGA, AIDA = 120; // 打つ秒・余韻・終わり・次まで
/** 動きを一度だけ作る（姿だけを焼く時も、この名で呼ぶ） */
export function hizaTsukuru() { for (const [k, o] of Object.entries(TANE)) { const n = 'hiza9_' + k, st = STF[k]; if (MF[n] || !st) continue; MF[n] = clip(st, [{ t: .28, hy: o.hy * .2, hh: -.10, e: 'out' }, { t: 1.05, ...o, ln: o.ln * .8, e: 'io' }, { t: 1.5, ...o }], { hold: 1, len: 99 }); } }
/** 音の届く順に、波のように止まる（隣どうしは揃う。列の並びを崩さない） */
const okure = (x, z) => H(x - O.x - TOU[0], z - O.z - TOU[2]) / 340 * .8;
export class Inori {
  constructor(d) { this.d = d; this.c = d.c; this.t = null; this.tsugi = 0; this.ko = new Map(); }
  get naka() { return this.t !== null && this.t < OWARI; }
  /** 都の一続きに居るか */
  iru(x, z) { return x > -196 && x < 262 && Math.abs(z) < 72; }
  /** いま画の中に、遮られずに見えている、膝をつく者の数（近い順に見る） */
  miete() { const c = this.c, W = c.W, cam = c.R.cam, e = cam.matrixWorld.elements, q = cam.position, tx = 1 / cam.projectionMatrix.elements[0] * .9, L = []; for (const f of c.foes) if (!f.dead && !f.sdk9 && TANE[f.kind] && f.body?.root?.visible) L.push(f.pos); for (const g of c.SG?.L ?? []) if (TANE[g.k]) L.push(g); let n = 0; for (const o of L) { const dx = o.x - q.x, dy = o.y + 1 - q.y, dz = o.z - q.z, f = -(dx * e[8] + dy * e[9] + dz * e[10]), r = dx * e[0] + dy * e[1] + dz * e[2]; if (f < 6 || f > 30 || Math.abs(r) > f * tx || W.ray(q.clone(), q.clone().set(o.x, o.y + 1.3, o.z), .02) < .95) continue; n++; } return n; }
  hajime() { this.t = 0; this.n = 0; this.sumi = new Set(); }
  tick(dt, T) {
    const c = this.c, P = c.P, p = P.pos, x = p.x - O.x, z = p.z - O.z, s = c.S.tk ??= {};
    if (this.t === null) { this.tsugi -= dt; if (!this.iru(x, z) || this.d.SM.t !== null || c.boss || c.arena || P.dead) return; if (!s.kn9) { if (x < 254 && (x < 120 || (this.mt = (this.mt ?? 0) - dt) < 0 && (this.mt = .3, this.miete() >= 5))) { s.kn9 = 1; c.save?.(); this.hajime(); } } else if (this.tsugi <= 0) this.hajime(); if (this.t === null) return; }
    this.t += dt; const t = this.t; while (this.n < 3 && t >= UTSU[this.n]) { this.n++; this.utsu(); }
    for (const f of c.foes) { if (f.pos.z > -2590 || f.dead || f.boss) continue; const k = this.ko.get(f); if (k === undefined) { if (this.sumi.has(f) || t > OWARI - 1.5) continue; const d = okure(f.pos.x, f.pos.z); if (t < d || f.aggro && (f.c || f.sdk9 || f.open)) continue; /* 振りかけた一撃は、振り切ってから */ f.aggro = 0; this.ko.set(f, { d, kn: 0, hp: f.hp }); continue; }
      if (f.hp < k.hp) { this.sumi.add(f); this.modosu(f); f.aggro = 1; continue; } if (f.aggro) f.aggro = 0; /* 隣が騒いでも、祈りは破らない */ if (t > OWARI + k.d) { this.tatsu(f, p); continue; } f.yT9 = c.T + .25; /* 気づかない（oikake.js の yurusu） */ const a = atan2(O.x + MUKU[0] - f.pos.x, O.z + MUKU[1] - f.pos.z); f.face += atan2(S(a - f.face), C(a - f.face)) * min(1, dt * 4); if (f.cn === 'hiza9_' + f.kind) k.kn = 1; if (TANE[f.kind] && !k.kn && !f.c && !f.sdk9) { k.kn = 1; f.play('hiza9_' + f.kind, .2); } }
    const G = c.SG; if (G) G.inori = { t, x: O.x + MUKU[0], z: O.z + MUKU[1], okure, owari: OWARI };
    if (t > OWARI + 1.3) this.sute();
  }
  /** 立つ：近くで見える所に居る主人公に、そこで気づく */
  tatsu(f, p) { this.modosu(f); if (!this.c.P.dead && H(f.pos.x - p.x, f.pos.z - p.z) < min(20, f.view ?? 18) && Math.abs(f.pos.y - p.y) < 6 && (this.c.mieru9?.(f) ?? true)) { f.aggro = 1; f.cd = max(f.cd ?? 0, .7); } }
  modosu(f) { if (!this.ko.delete(f)) return; f.yT9 = 0; if (f.cn === 'hiza9_' + f.kind) { f.c = null; f.cn = ''; } }
  /** 一打ち：高い所から降りて来る低い鐘。三つ目がいちばん強い */
  utsu() { const c = this.c, k = this.n; c.A?.bell?.(k === 3 ? .95 : .8, { id: 'tk_shourou9' }); c.ctx?.vib?.(k === 3 ? 26 : 14); }
  sute() { for (const f of [...this.ko.keys()]) this.modosu(f); this.t = null; this.tsugi = AIDA - OWARI; if (this.c.SG) this.c.SG.inori = null; }
}
