// 沈鐘の司教 オルドレク（docs/27-core.md、docs/regions/shima.md）。最初の大きな主。
// 何を待っているか：鐘を打った後の、会衆の返事。海に取られた鐘の代わりに、錨で床を打つ。打つたび頭を垂れ、来ない人々の返事を待つ
//  この主でしか起きない読み：床を打つと波が外へ出て、壁で返り、内へ戻って来る。戻った波が足もとに着くまでの間だけ、司教は動かない。波の輪が、そのまま残り時間に見える
//  前半：波は出るだけ。打った後は必ず短く頭を垂れる（1.9秒。瓶を飲める間）。最初の一度だけは弱い波が戻り、着くまで長く待つ（前触れ）
//   鐘の後は休める、は前半も後半も同じ。後半は休める間が長くなり、代わりに波が背から戻る
//   前触れで跪いても、司教は顔を上げてこちらを見る（返事には数えない）。伏せた者・倒れた者の上も、戻る波は通る
//  後半（体力55%で殻が割れ、人が出る）：床に水が張り、打つたび必ず戻る。手順は司祭の仕事になる：同じ拍で、振り上げ・振り下ろし・打つ・待つ
//  待つ間の二つの使い道。斬る：深く入るが、待つのをやめて打ち下ろして来る。返す：剣を振らず、前で止まり、跪いて、戻る波を頭の上に通す。それが返事になる
//   返事は二度。一度めで顔を上げ、二度めで錨を置く（送り帳の決まり：名は二度呼ぶ）。聞いている顔へ斬りつけると、一度めは無かったことになる
//  一度返事を聞いた後と、体力22%から：確かめるように三度続けて打つ。三つの輪が出て、三つ戻る。返す道は残る
//  力で倒すと：最後の波は出たまま戻らず、どこからも返らない
// 体・錨・外套・当たりは game.js（mkBoss・atkFoe・killFoe）の物を使う
import { THREE } from './engine.js';
import { clip, pose, ZERO } from './char.js';
import { ST as ST0, M as M0 } from './moves.js';
import { keep } from './mure.js';
import { stagger } from './kara.js';
import { oto } from './nushi.js';
import { kigae } from './tenkuu/kami_kata.js';
import { kuzu, sodate, warete } from './mochimono.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x)), PI = Math.PI;
export const ID = 'boss_oldrek', LAST = .22, REACH = 5.6, WALL = 14.4, OUT = 10, BACK = 7.2, NANA = [[0, -31], [11.3, -10.2], [-11.3, -3.3], [11.4, 3.7], [-11.2, 5.8], [11.3, 17.9], [-11.2, 26.2]]; // 返す道が効く間合い・波が返る壁まで・出る速さ・戻る速さ（m/秒）・返事の返る七つの所（場の真ん中から x, z。祭壇と、身廊の両脇で祭壇へ跪いたまま塩になった六人の所（design/regions/shima.json の saltman_b と同じ座標）。芽吹きの輪もここから）

// ---- 動き。後半の構え：錨を杖のように立て、背を起こす ----
const U = pose(ZERO, { yaw: -.10, tw: 0, ln: .03, hy: -.02, two: 0, R: [-.24, -.10, .30], B: [.02, 1, .04], L: [.13, -.16, .30], fL: [.15, 0, .10, 0], fR: [-.16, 0, -.10, .05], hp: .04 }), u_ = t => ({ t, yaw: -.10, tw: 0, sd: 0, ln: .03, hy: -.02, hz: 0, two: 0, R: [-.24, -.10, .30], B: [.02, 1, .04], L: [.13, -.16, .30], fL: [.15, 0, .10, 0], fR: [-.16, 0, -.10, .05], hp: .04, hh: 0 });
const u = (k, o) => clip(U, k, o);
export const OM = {
  // 香炉を振る手：低い後ろから、前へ振り上げる
  o_furi: u([{ t: .62, yaw: -.62, tw: -.40, ln: .20, hy: -.15, two: 0, R: [-.36, -.36, -.16], B: [-.14, -.42, -.90], L: [.30, -.10, .34], fL: [.18, 0, .32, 0], fR: [-.20, 0, -.26, .12], hp: .10, e: 'out' }, { t: .86, tw: -.46, R: [-.36, -.36, -.22], e: 'lin' }, { t: 1.00, yaw: -.10, tw: .02, ln: .24, R: [-.16, -.30, .44], B: [0, .24, .97], fL: [.18, 0, .46, 0], e: 'q' }, { t: 1.12, yaw: .10, tw: .12, ln: .06, hy: -.04, R: [-.08, .08, .54], B: [.02, .60, .80], fR: [-.20, .02, -.32, .4], e: 'lin' }, { t: 1.30, ln: -.10, R: [-.08, .42, .12], B: [.02, .72, -.70], two: .6, hp: -.15, e: 'out' }, { t: 1.55 }, u_(2.4)], { dir: 'v', hit: [.95, 1.20, 30, 48], mv: [.86, 1.10, 1.8], track: .84, chain: 1.36, rad: .5, voice: .3 }),
  // 頭の上から、真っ直ぐ下ろす
  o_oroshi: u([{ t: .34, yaw: -.05, tw: 0, ln: -.18, hy: .02, hp: -.18, two: 1, R: [-.06, .46, .02], B: [.03, .52, -.85], fL: [.18, 0, .14, 0], fR: [-.20, 0, -.26, .1], e: 'out' }, { t: .74, ln: -.24, R: [-.06, .48, -.04], e: 'lin' }, { t: .86, ln: .22, R: [-.05, .20, .52], B: [.02, .80, .60], fL: [.18, .04, .46, -.2], e: 'q' }, { t: .94, ln: .60, hy: -.24, R: [-.04, -.24, .48], B: [.02, .38, .92], fL: [.18, 0, .50, 0], fR: [-.20, .02, -.34, .5], hp: .1, e: 'lin' }, { t: 1.40, ln: .56 }, u_(2.2)], { dir: 'v', hit: [.83, .98, 38, 62], mv: [.72, .92, 1.6], track: .70, chain: 1.28, rad: .5, boom: [.94, 2.9, 2.6, 22], voice: .3 }),
  // 床の鐘を打つ：錨を真っ直ぐ持ち上げ、頭（こうべ）から落とす
  o_utsu: u([{ t: .42, yaw: 0, tw: 0, ln: -.10, hy: .02, two: 1, R: [-.05, .20, .34], B: [0, 1, .02], fL: [.17, 0, .10, 0], fR: [-.18, 0, -.10, .05], hp: -.28, e: 'out' }, { t: .88, ln: -.16, R: [-.05, .36, .30], hp: -.40, e: 'io' }, { t: 1.00, ln: .24, hy: -.24, R: [-.05, -.14, .38], B: [0, 1, .04], hp: .20, e: 'in' }, { t: 1.45, ln: .22, hy: -.18 }, { t: 1.6 }], { ring: 1.0, track: .60, chain: 1.10, voice: .2 }),
  // 待つ：錨を杖にして頭を垂れ、空いた手を身廊へ低く開く。戻る波が着くまで（時間は ai が決める）
  o_machi: u([{ t: .55, yaw: 0, tw: .04, ln: .62, hy: -.17, two: 0, R: [-.16, .06, .40], B: [.02, 1, -.02], L: [.44, -.30, .16], fL: [.15, 0, .10, 0], fR: [-.15, 0, -.08, .05], hp: 1.0, hh: 0 }, { t: 1.6, hh: .30, ln: .65 }, { t: 2.7, hh: -.22, ln: .64 }, { t: 3.8, hh: .10 }], { hold: 1, len: 99, wait: 1 }),
  // 誰も返さなかった：顔を上げ、身廊を見渡し、錨を抜く
  o_inai: u([{ t: .30, ln: .02, hy: 0, hp: -.24, hh: .45, L: [.28, -.30, .10], e: 'out' }, { t: .55, hh: -.35 }, { t: .66 }], { chain: .62 }),
  // 返事を聞いた：ゆっくり顔を上げ、目の前の者を見て、空いた手が半ばまで上がって止まる
  o_kiku: u([{ t: .5, hp: .95, ln: .60 }, { t: 1.3, hp: .02, hh: 0, ln: .12, hy: -.03, L: [.26, .02, .42], R: [-.22, -.04, .33], B: [.02, 1, .03] }, { t: 2.5, L: [.24, .05, .45], hp: .06 }, u_(3.3)], { kiku: 1 }),
  // 殻が割れて、人が出る
  o_ware: u([{ t: .35, yaw: 0, tw: .2, ln: .46, hy: -.24, two: 0, R: [-.24, -.24, .34], B: [.05, 1, .10], L: [.06, .20, .24], hp: .45, fL: [.18, 0, .20, 0], fR: [-.18, .02, -.26, .5], e: 'q' }, { t: 1.10, ln: .54, hy: -.28, L: [.05, .22, .20], hp: .55 }, { t: 1.35, ln: .10, tw: 0, hp: -.30, L: [.34, -.02, .28], e: 'out' }, { t: 1.9, ln: -.04, hy: -.02, hp: -.22, L: [.30, -.20, .26], fL: [.15, 0, .10, 0], fR: [-.16, 0, -.10, .05] }, u_(2.9)], { crack: 1.22 }),
  // 葬られる：錨を横たえ、両膝をつき、手を合わせ、頭が落ちる
  o_lay: u([{ t: .7, ln: .30, hy: -.10, hp: .45, two: 0, R: [-.20, -.16, .38], B: [.1, 1, .1] }, { t: 1.75, yaw: 0, tw: 0, hy: -.44, ln: .30, hp: .20, R: [-.32, -.50, .34], B: [-.98, .02, .18], L: [.20, -.30, .32], fL: [.13, .03, -.24, 1.0], fR: [-.13, .03, -.28, 1.0], e: 'io' }, { t: 2.6, R: [-.05, -.08, .30], L: [.05, -.08, .30], ln: .14, hp: -.22, hy: -.46 }, { t: 3.2, hp: -.26 }, { t: 4.4, hp: 1.05, ln: .62, hy: -.50, R: [-.05, -.24, .24], L: [.05, -.24, .24] }], { hold: 1, len: 99, put: 1.7 }) };
// 遊び手：跪いて、頭を垂れる。立つ
const p = ST0.player;
export const PM = {
  o_hiza: clip(p, [{ t: .42, hy: -.46, ln: .40, yaw: 0, tw: 0, hp: .55, two: 0, R: [-.24, -.40, .24], B: [.42, -.10, .90], L: [.12, -.26, .36], fL: [.14, 0, .28, 0], fR: [-.13, .03, -.36, 1.0] }, { t: 1.4, ln: .50, hp: .80 }], { hold: 1, len: 99, free: .9, cost: 0 }),
  o_tatsu: clip(p, [{ t: .18, hy: -.40, ln: .30, hp: .1, yaw: 0, tw: 0, two: 0, R: [-.24, -.38, .26], B: [.30, .10, .90], fL: [.14, 0, .28, 0], fR: [-.13, .03, -.36, 1.0] }, { t: .75, yaw: -.42, tw: .12, ln: .10, hy: -.045, hp: 0, two: 0, R: [-.25, -.36, .27], B: [.12, .42, .85], L: [.28, -.40, .16], fL: [.13, 0, .20, 0], fR: [-.16, 0, -.20, .12] }], { free: .35, cost: 0 }) };

// ---- 波：輪になって立つ水の壁。半径が変わっても、幅と高さは変わらない ----
const SEG = 120, PR = [[-1.35, 0, .0], [-.70, .22, .1], [-.18, .78, .55], [.06, 1, 1], [.30, .80, .85], [.52, .30, .4], [.80, 0, .1]]; // 進む向きの断面：[幅, 高さ, 泡]。前が切り立つ
let FX8 = null; let MAT = null; const mat = () => MAT ??= new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .13, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
class Wave {
  constructor(scene, c, o) { Object.assign(this, { c: c.clone(), r: .5, dir: 1, done: 0, life: 1, k: 1, s: scene, ph: rnd(0, 6.28), ...o }); if (FX8?.ok && FX8.nami) { const m = this.o9 = FX8.nami(this.h, this.dm > 0); m.position.copy(c); m.renderOrder = 7; scene.add(m); this.draw(0); return; } /* 水の面の盛り上がりと泡（kemuri.js） */ const n = (SEG + 1) * PR.length, g = this.g = new THREE.BufferGeometry(); for (const [k, m] of [['position', 3], ['normal', 3], ['color', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * m), m)); const I = [], K = PR.length; for (let i = 0; i < SEG; i++) for (let j = 0; j < K - 1; j++) { const a = i * K + j; I.push(a, a + K, a + 1, a + 1, a + K, a + K + 1); } g.setIndex(I); this.m = new THREE.Mesh(g, mat()); this.m.frustumCulled = false; this.m.renderOrder = 7; this.m.position.copy(c); scene.add(this.m); this.draw(0); }
  // 水の張っていない床では、床の高さに沿う（24の向きで測って、間は滑らかに）
  yuka(W) { const G = this.gy ??= new Float32Array(25), r = this.r; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; G[i] = cl(W.ground(this.c.x + Math.sin(a) * r, this.c.z + Math.cos(a) * r, this.c.y + 1.2) - this.c.y, -1.2, .8); } G[24] = G[0]; }
  draw(T) { if (this.o9) { const u = this.o9.material.uniforms, R = Math.max(.05, this.r); this.o9.scale.set(R, 1, R); u.k.value = this.k; u.dr.value = this.dir; u.H.value = this.h; if (this.gy) u.gy.value = this.gy; return; } const G = this.gy, P = this.g.attributes.position.array, N = this.g.attributes.normal.array, C = this.g.attributes.color.array, K = PR.length, w = this.w, h = this.h * this.k, d = this.dir; let o = 0; for (let i = 0; i <= SEG; i++) { const u8 = i / SEG * 24, i8 = Math.min(23, u8 | 0), y0 = G ? G[i8] + (G[i8 + 1] - G[i8]) * (u8 - i8) : 0, a = i / SEG * PI * 2, s = Math.sin(a), c = Math.cos(a), q = .80 + .13 * Math.sin(a * 9 + this.ph + T * 2.1) + .10 * Math.sin(a * 23 - T * 3.7 + this.ph * 2), f = cl(.42 + .5 * Math.sin(a * 41 + T * 5 + this.ph * 3) * Math.sin(a * 17 - T * 2) + .35 * Math.sin(a * 97 - T * 9), 0, 1); for (let j = 0; j < K; j++, o++) { const [x, y, z] = PR[j], R = Math.max(.02, this.r + x * w * d), A = PR[Math.max(0, j - 1)], B = PR[Math.min(K - 1, j + 1)], tx = (B[0] - A[0]) * w, ty = (B[1] - A[1]) * h * q, l = Math.hypot(tx, ty) || 1, nr = -ty / l * d, ny = tx / l; P[o * 3] = s * R; P[o * 3 + 1] = y0 + y * h * q + .015; P[o * 3 + 2] = c * R; N[o * 3] = s * nr; N[o * 3 + 1] = ny; N[o * 3 + 2] = c * nr; const e = z * f * this.foam; C[o * 4] = .022 + .46 * e; C[o * 4 + 1] = .042 + .50 * e; C[o * 4 + 2] = .043 + .50 * e; C[o * 4 + 3] = (j === 0 || j === K - 1 ? 0 : .62 + .34 * z) * this.k; } } for (const k of ['position', 'normal', 'color']) this.g.attributes[k].needsUpdate = true; }
  dispose() { if (this.o9) { this.s.remove(this.o9); this.o9.geometry.dispose(); this.o9.material.dispose(); return; } this.s.remove(this.m); this.g.dispose(); }
}

export function install(E) {
  const { FOES, shatter } = E; let waves = [], due = [], D = null; // D：いま戦っている司教（倒れても、波と音は残る）
  const snd = (ctx, n, at, o) => ctx.A.play?.(n, { p: at.clone ? at.clone() : at, ...o }), later = (t, f) => due.push({ t, f });
  /** 床の鐘が鳴って、波が出る。back：壁で返る */
  function wave(ctx, f, o) { const w = new Wave(ctx.R.scene, v(f.pos.x, (f.arena?.y ?? f.pos.y) + (f.phase === 2 ? .20 : .02), f.pos.z), { f, sp: OUT, w: .55, foam: 1, dry: f.phase !== 2, ...o }); waves.push(w); return w; }
  const kneels = P => P.cn === 'o_hiza' && P.t > .22, low = P => kneels(P) || P.cn === 'down' && P.t < 1.2;
  function stepWaves(dt, ctx) {
    const { P, T } = ctx; waves = waves.filter(w => { const r0 = w.r; w.r += w.sp * w.dir * dt; w.k = w.dir > 0 ? (w.back ? 1 : cl((w.R - w.r) / 4, 0, 1)) : cl(w.r / 1.2, .25, 1);
      const d = Math.hypot(P.pos.x - w.c.x, P.pos.z - w.c.z), hit = w.dir > 0 ? d < w.r && d >= r0 - .5 : d > w.r && d <= r0 + .5;
      if (hit && !w.done && P.pos.y - w.c.y > -1.2 && P.pos.y - Math.max(w.c.y, ctx.W.ground(P.pos.x, P.pos.z, w.c.y + 1)) < w.h * .85 /* 波より高く跳んでいれば越える。前は 1.2m で、跳びの頂 1.1m では必ず当たった（docs/117 T-5） */) { w.done = 1; const by = w.dir < 0 && low(P); if (by) { snd(ctx, 'water/wave', P.pos, { dB: 0, r: 1.15 }); for (let i = 0; i < 16; i++) ctx.FX.add({ x: P.pos.x + rnd(-.5, .5), y: P.pos.y + rnd(.6, 1.1), z: P.pos.z + rnd(-.5, .5) }, { x: rnd(-.6, .6), y: rnd(.4, 1.6), z: rnd(-.6, .6) }, [.62, .70, .72, .55], rnd(.012, .032), .6, -7); } /* 頭の上を通る */ else if (w.dm && !(w.dir > 0 && ctx.W.ray(v(w.c.x, w.c.y + .6, w.c.z), v(P.pos.x, P.pos.y + .6, P.pos.z)) < .96)) ctx.hurtMe(w.dm, 65, w.c, 1); } // 出て行く波は、柱の陰には届かない
      if (w.o9) { if (w.k > .2) ctx.FX.wa(w.c, w.r, w.sp * w.dir, dt * (w.h > .2 ? 1 : .4), w.dm, 1); } else if (T - (w.sT ?? 0) > .03 && w.k > .2) { w.sT = T; const n = w.h > .3 ? 9 : 4; for (let i = 0; i < n; i++) { const a = rnd(0, 6.283); ctx.FX.add({ x: w.c.x + Math.sin(a) * w.r, y: w.c.y + w.h * .8, z: w.c.z + Math.cos(a) * w.r }, { x: Math.sin(a) * w.dir * 1.5, y: rnd(.8, 2.4), z: Math.cos(a) * w.dir * 1.5 }, [.62, .70, .72, .55], rnd(.012, .034), rnd(.35, .7), -8); } }
      if (w.dir > 0 && w.r >= w.R) { if (!w.back) { w.dispose(); return false; } w.dir = -1; w.done = 0; w.sp = BACK; w.r = w.R; w.h *= .82; if (w.weak) w.dm = 0; /* 前触れの戻る波は、濡れるだけ */ snd(ctx, 'water/wave', v(w.c.x + (P.pos.x - w.c.x) * .6, w.c.y, w.c.z + (P.pos.z - w.c.z) * .6), { dB: w.dm ? 2 : -5, r: .85, ref: 9, max: 60 }); kotae(ctx, w, w.dm ? -12 : -18); }
      if (w.dir < 0 && w.r < .7) { w.home?.(); w.dispose(); return false; } if (w.dry) w.yuka(ctx.W); w.draw(T); return true; });
  }
  // 返る波に、遠い息が混じる：来ない人々の数だけ（札の七人）。前触れの時から、同じ所で鳴る
  function kotae(ctx, w, dB) { for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + .3; const q = dB + rnd(-2, 2); oto(ctx, 'nushi/kaishu', v(w.c.x + Math.sin(a) * w.R, w.c.y + 1.5, w.c.z + Math.cos(a) * w.R), { dB: q + 6, r: rnd(.93, 1.07), ref: 8, max: 60, delay: rnd(0, .9), occ: 0 }, 'breath/out_soft', { dB: q, r: rnd(.62, 1.05) }); } }

  // ---- 葬る手（ctx.uses）：待つ司教の前で、剣を止めて立つと、跪ける ----
  const use = { x: 0, z: 0, r: REACH, s: '祈る', id8: ID, ok() { const c = D?.ctx, f = D?.f; if (!f || f.dead || f.cn !== 'o_machi' || f.o8.cut) return false; /* 前半の前触れでも出る：立ち止まって息をついた者が、偶然気づける */ const P = c.P; return !P.c && !P.cl && (P.still8 ?? 0) > .3 && (!f.o8.w || f.o8.w.r > .7); }, f() { const { ctx, f } = D, P = ctx.P; P.play('o_hiza'); P.face = ctx.angTo(P, f); snd(ctx, 'foley/cloth', P.pos, { dB: -6 }); f.o8.kn = ctx.T; } };

  // ---- 塩の殻：体に殻の部品が無いので、顔と肩から割れて散る欠片だけを出す ----
  function crack(f, ctx) { warete(f, ctx); const h = f.body.wp('head', v()); kuzu(f, ctx, { shatter, MT: E.MT }, .6); snd(ctx, 'world/salt_spike', h, { dB: 0, r: .8 }); snd(ctx, 'breath/gasp', h, { dB: 3, r: .7 }); }

  function toll(f, ctx) { // 床を打った
    const o = f.o8, two = f.phase === 2; o.n++; o.tT = ctx.T; const sign = !two && o.n === 1, tri = two && (f.hp < f.max * LAST || o.heard); /* 三度続ける時は、一つずつは軽い */ ctx.A.bell(two ? 1.2 : .9); ctx.A.slam(.8); ctx.shake(two ? .8 : .6); const w = wave(ctx, f, { R: two || sign ? WALL : 17, back: two || sign, dm: two ? tri ? 15 : 24 : sign ? 10 : 18, h: two ? tri ? .46 : .62 : .30, foam: two ? 1 : .7 }); if (sign) w.weak = 1; o.mt = two ? 0 : ctx.T + 1.9; if (w.back) { o.w = w; w.home = () => reply(f, ctx, w); }
    ctx.splash(f.pos.clone().setY(f.arena.y + .3), 40, 2.4); return w;
  }
  function reply(f, ctx, w) { // 戻った波が、足もとに着いた
    if (f.dead || f.o8.w !== w) return; const o = f.o8, P = ctx.P; o.w = null; const kn = f.cn === 'o_machi' && !o.cut && kneels(P) && ctx.near(f, P) < REACH + .4, ans = kn && f.bare; if (kn && !ans) { f.comb = []; f.play('o_kiku', .3); f.cd = .6; snd(ctx, 'breath/in_soft', f.body.wp('head', v()), { dB: 2, r: .66 }); return; }
    if (ans) { o.heard++; o.hT = ctx.T; if (o.heard >= 2) return lay(f, ctx); f.comb = []; f.play('o_kiku', .3); snd(ctx, 'breath/in_soft', f.body.wp('head', v()), { dB: 4, r: .66 }); return; }
    if (f.cn !== 'o_machi') return; if (f.phase === 1) { f.play('o_inai'); f.comb = []; f.cd = .3; } else { f.comb = ['b_slam']; f.play('o_inai'); } }
  function lay(f, ctx) { // 二度めの返事。錨を置く。七つの所から、遅れて鐘が返る
    f.calm = 1; f.hush = 1; const T = ctx.T; for (let i = 0; i < 7; i++) { const q = v(f.arena.x + NANA[i][0], f.arena.y + .22, f.arena.z + NANA[i][1]); later(T + 1.5 + i * .55, () => { snd(ctx, 'impact/metal_hammer', q.clone().setY(q.y + 3), { dB: -7, r: .42 + .045 * i, ref: 14, max: 90, occ: 0 }); snd(ctx, 'breath/out_soft', q, { dB: -3, r: .7 + .06 * i, ref: 9, max: 70, occ: 0 }); waves.push(new Wave(ctx.R.scene, q, { f, sp: 3.4, w: .42, foam: .8, R: 11.5, back: 0, dm: 0, h: .34, nana: 1 })); }); } ctx.killFoe(f); }

  const PH1 = { far: [['b_thrust']], mid: [['b_thrust'], ['b_thrust', 'b_sweep'], ['b_leap']], near: [['b_sweep', 'b_back'], ['b_slam'], ['b_sweep'], ['b_sweep', 'b_back', 'b_slam']] };
  const PH2 = { far: [['b_thrust', 'o_furi'], ['b_leap']], mid: [['b_thrust', 'o_furi', 'o_oroshi'], ['b_leap'], ['b_thrust']], near: [['o_furi', 'o_oroshi'], ['o_furi', 'o_oroshi', 'b_sweep'], ['b_slam'], ['b_sweep', 'b_back']] };
  function choose(f, ctx, d) { const o = f.o8, two = f.phase === 2, T = ctx.T, gap = T - o.tT; o.acts++;
    if (o.hatsu) { o.hatsu = 0; return ['b_slam']; } // 初めての人への一手目（下の「待つ」所で、間合いに入るまで寄っている）
    if (!two && (o.n === 0 ? o.acts > 2 : gap > 12)) return ['b_wave']; if (two && (gap > 8 || o.n2 === 0)) { o.n2 = (o.n2 ?? 0) + 1; return f.hp < f.max * LAST || o.heard ? ['o_utsu', 'o_utsu', 'o_utsu'] : d < 6.5 ? ['o_furi', 'o_oroshi', 'o_utsu'] : ['o_utsu']; } // 後半は、振り上げ・振り下ろし・打つ、が一つの式
    const L = (two ? PH2 : PH1)[d > 12 ? 'far' : d > 5.6 ? 'mid' : 'near']; let k; do k = L[Math.random() * L.length | 0]; while (L.length > 2 && k.join() === f.last); return o.hajime && !two ? k.slice(0, 2) : k; } // 初めての戦いの前半は、続けて二つまで（薙ぎ・返し・打ち下ろしは、一つ目を受けると三つとも入り、満ちた体力が1.5秒で無くなる）

  // 戦いの前：司教は独りで床を打ち、頭を垂れて待つ。外の者たち（護衛・僧・兵）は、鳴ると膝をつき、返りの音で立つ。鐘の後は跪く、と先に見える
  const EVERY = 24, KNEEL = new Map(), kneel = o => { let c = KNEEL.get(o.st); if (!c) { c = clip(o.st, [{ t: .55, hy: -.42, ln: .46, yaw: 0, tw: 0, hp: .70, fL: [.14, 0, .28, 0], fR: [-.13, .03, -.36, 1.0] }, { t: 4.3, ln: .50, hp: .78 }, { t: 5.3 }], { hiza: 1 }); c.ks.at(-1).p = Float32Array.from(o.st); KNEEL.set(o.st, c); } o.play(c, .3); };
  function inori(f, dt, ctx) { const { T, P } = ctx, o = f.o8; o.pT ??= T + 6; if (T > o.pT) { o.pT = T + EVERY; o.p1 = o.p2 = 0; if (ctx.near(f, P) < 95) f.play('b_wave', .4); }
    if (f.cn === 'b_wave' && f.t > f.c.ring && !o.p1) { o.p1 = 1; const at = f.pos.clone(); snd(ctx, 'impact/metal_hammer', at, { dB: 6, r: .36, ref: 24, max: 170, occ: 0 }); snd(ctx, 'world/chain', at, { dB: -2, r: .8, ref: 14, max: 110, occ: 0, delay: .3 }); const w = wave(ctx, f, { R: WALL, back: 1, dm: 0, h: .14, foam: .4 }); w.home = () => { if (f.cn === 'o_machi') { f.c = null; f.cn = ''; } }; for (const q of ctx.foes) if (q !== f && !q.dead && !q.aggro && !q.sleep && /^(knight|monk|axe|spear|resident)$/.test(q.kind) && !q.who && ctx.near(q, f) < 75) { let n = 0; const go = () => { if (q.dead || q.aggro || q.c?.hiza) return; if (!q.c) kneel(q); else if (n++ < 14) later(ctx.T + .2, go); }; later(T + rnd(.25, .8), go); } /* 手の途中なら、置いてから */ }
    if (f.cn === 'b_wave' && f.t > f.c.ring + .5 && waves.some(w => w.f === f)) f.play('o_machi', .3); }
  function ai(f, dt, ctx) {
    const { P, T, A, W, near, angTo, wrap, inW } = ctx, o = f.o8, ar = f.arena, d = near(f, P), a = angTo(f, P); let vx = 0, vz = 0, c = f.c; const see = d <= 95; f.body.root.visible = f.cape.m.visible = see; if (!see) return;
    D = { f, ctx }; P.still8 = !P.c && Math.hypot(P.vx ?? 0, P.vz ?? 0) < .7 ? (P.still8 ?? 0) + dt : 0; use.x = f.pos.x; use.z = f.pos.z;
    if (f.sleep) inori(f, dt, ctx); if (f.sleep && d > 45 && !f.c && f !== ctx.boss) { /* 遠くで眠っている間は、息と布を四コマに一度だけ動かす（始まりの鐘から 67m の、壁の向こうで毎コマ動いていた） */ o.d9 = (o.d9 ?? 0) + dt; o.n9 = (o.n9 ?? 0) + 1 & 3; if (o.n9) return; dt = Math.min(.12, o.d9); o.d9 = 0; } if (f.sleep) { f.anim(dt, t => { t[1] = -.36; t[5] = .3; t[26] = .45; t[3] = t[4] = 0; t[7] = -.03; t[8] = -.12; t[9] = .4; t[10] = 0; t[11] = 1; t[12] = .1; }); f.cape.step(dt, T, () => ar.y); if (Math.abs(P.pos.x - ar.x) < ar.w - 2 && Math.abs(P.pos.z - ar.z) < ar.l - 2 && d < 42 && !P.dead) { ctx.startFight(f); if (ctx.S && !ctx.S.shikyo) { ctx.S.shikyo = 1; ctx.save?.(); o.hatsu = o.hajime = 1; o.hT = T; } for (const w of waves) w.home = null; f.play('b_roar'); later(T + .95, () => A.roar()); } return; }
    if (f.wake) { f.wake = 0; if (f.cn === 'b_stag') f.t = 3.7; } if (f.open && !(c?.open && f.t < c.open[1])) f.open = 0; /* 窓は .2秒から始まるので、始まりも見ると、崩れた次のコマで印が消え、致命の一撃が一度も入らなかった */ f.hush = 0;
    // 人が出る
    o.sk = !f.bare && f.hp <= f.max * .502 ? (o.sk ?? 0) + dt : 0; const soko = o.sk > 3.8 && P.cn !== 'crit'; // 半分で止まったら、3.8秒のうちに必ず（崩し続けられて終わらなくなるのを防ぐ）
    if ((!f.ph2 || !f.bare && f.cn !== 'o_ware') && f.hp < f.max * .55 && !f.air && !(c?.hit && f.t < c.hit[1]) && (soko || !c?.open)) { f.ph2 = 1; f.phase = 2; f.open = 0; f.comb = []; o.w = null; f.play('o_ware'); c = f.c; }
    if (f.cn === 'o_ware' && f.t > c.crack && !f.fl.k) { f.fl.k = 1; f.bare = 1; f.st = U; o.tT = T - 20; o.n2 = 0; crack(f, ctx); ctx.WHO?.know(f.who.id); A.bell(1.0); W.setPool?.(ar); W.poolTo = ar.y + .26; ctx.shake(.7); }
    // 待つ。錨を持つ手は止まり、向きも変えない
    if (f.cn === 'o_machi') { if (!o.w) { if (T > (o.mt ?? 0)) { f.c = null; f.cn = ''; f.cd = .4; } } else if (o.cut && T > o.cut + .55) { o.cut = 0; o.w.home = null; o.w = null; f.comb = ['b_slam']; f.play('o_inai'); } c = f.c; }
    if (c) {
      if (f.t < (c.track ?? 0)) f.turn(a, f.t > c.track - .3 ? 2.6 : 4.2, dt); let s = f.mvs(dt); if (d < P.r + f.r + (f.cn === 'b_thrust' ? .6 : 1.0)) s = 0; vx = Math.sin(f.face) * s; vz = Math.cos(f.face) * s;
      if (c.jump) { const [t0, t1, h] = c.jump; if (f.t >= t0 && f.t < t1) { if (!f.air) { f.air = 1; f.tb9 = c; f.jv = cl((d - 2.6) / (t1 - t0), 0, 15); A.swing(2.4, .8); ctx.dust(f.pos, 12, 1.6); } const q = (f.t - t0) / (t1 - t0); f.pos.y = ar.y + h * 4 * q * (1 - q); vx = Math.sin(f.face) * f.jv; vz = Math.cos(f.face) * f.jv; } else if (f.air && f.t >= t1) { f.air = 0; f.tb9 = null; f.pos.y = ar.y; } }
      if (c.boom && f.t > c.boom[0] && !f.fl.b) { f.fl.b = 1; const [, fw, r, dm] = c.boom, q = v(f.pos.x + Math.sin(f.face) * fw, ar.y + .1, f.pos.z + Math.cos(f.face) * fw); A.slam(1); ctx.shake(.8 * cl(1.4 - d / 20, .3, 1)); ctx.vib(40); f.phase === 2 ? ctx.splash(q, 60, 2.6) : (ctx.dust(q, 34, 1.9), ctx.spark(q, 20)); ctx.ring(q, r * 1.35, 9, 0); if (!f.hitSet.has(P) && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < r && ctx.hurtMe(dm, 62, q, 1)) f.hitSet.add(P); }
      if (c.ring && f.t > c.ring && !f.fl.r) { f.fl.r = 1; toll(f, ctx); }
      if (c.ring && f.fl.r && f.t > c.ring + .45 && !f.comb.length && (o.w || o.mt > T)) { o.cut = 0; f.play('o_machi', .25); } // 打った後、待つ
      else if (c.chain && f.t > c.chain && f.comb.length) f.play(f.comb.shift());
    } else if (!P.dead) {
      f.cd -= dt; f.turn(a, 2.4, dt); const far = d > 6.2, two = f.phase === 2, s = d > 3.6 ? far ? 3.5 : two ? 1.7 : 2.0 : 0; vx = Math.sin(a) * s; vz = Math.cos(a) * s; if (!far) { vx += Math.cos(a) * .7 * f.orb; vz -= Math.sin(a) * .7 * f.orb; }
      if (f.cd <= 0 && Math.abs(wrap(a - f.face)) < .6 && !(o.hatsu && d > 4.4 && T - o.hT < 14)) { const h1 = o.hatsu, k = choose(f, ctx, d); f.last = k.join(); f.comb = k.slice(1); f.play(k[0]); f.cd = (two ? .45 : .7) + Math.random() * .7; f.orb = Math.random() < .5 ? 1 : -1; if (h1) f.cd += .9; /* 一つ見せたら、息をつかせる */ } }
    f.orb ??= 1; f.go(dt, vx, vz); f.pos.x = cl(f.pos.x, ar.x - ar.w, ar.x + ar.w); f.pos.z = cl(f.pos.z, ar.z - ar.l, ar.z + ar.l); f.anim(dt); ctx.atkFoe(f, c); f.cape.step(dt, T, () => ar.y); if (T - (f.pzT ?? 0) > 5) f.poise = Math.min(f.pz, f.poise + 24 * dt);
  }

  // ---- 毎コマ（倒れた後も、波と音は続く） ----
  function update(dt, ctx) {
    FX8 = ctx.FX;
    const { T, P } = ctx; for (const q of ctx.foes) if (q.c?.hiza && q.aggro && !q.dead) { q.c = null; q.cn = ''; q.bl = .16; } // 気づいたら、すぐ立つ
    if (due.length) { const L = due.filter(q => q.t <= T); due = due.filter(q => q.t > T); for (const q of L) q.f(); } if (waves.length) stepWaves(dt, ctx);
    if (P.cn === 'o_hiza' && P.t > .5 && !(D?.f.cn === 'o_machi')) P.play('o_tatsu'); // 波が通ったら、立つ
    const f = D?.f; if (f?.cn === 'o_lay' && f.t > OM.o_lay.put) { put(f, ctx); f.o8.lie?.(T); } if (f?.laid && f.dt < 8.5) ctx.W.poolTo = f.arena.y + .26; else if (f?.laid && !f.o8.hiku) { f.o8.hiku = 1; ctx.W.poolTo = -99; } /* 七つの返りが立ち終わるまで、水は引かない */ if (f?.laid && !f.body.root.visible && f.cape) f.cape.m.visible = false; if (f?.dead && !f.o8.after) { f.o8.after = 1; if (!f.laid) later(T + 3.4, () => { if (!D) return; ctx.A.bell(.45); wave(ctx, f, { dry: 1, R: WALL, back: 0, dm: 0, h: .16, foam: .3 }); }); } // 力で倒した後：最後の波は、出たまま戻らない
    if (ctx.uses && D && !ctx.uses.includes(use)) ctx.uses.push(use); }
  // 葬られた時：錨は手を離れて、床に寝る
  function put(f, ctx) { const w = f.body.weapon; if (!w || f.o8.put) return; f.o8.put = w; ctx.R.scene.attach(w); const q0 = w.quaternion.clone(), p0 = w.position.clone(), d = v(0, 1, 0).applyQuaternion(q0), flat = v(d.x, 0, d.z).normalize(), q1 = new THREE.Quaternion().setFromUnitVectors(d, flat).multiply(q0), t0 = ctx.T; f.o8.lie = T => { const k = cl((T - t0) / .55, 0, 1), e = k * k; w.quaternion.slerpQuaternions(q0, q1, e); w.position.lerpVectors(p0, v(p0.x, f.arena.y + .16, p0.z), e); if (k === 1) { f.o8.lie = null; snd(ctx, 'impact/metal_hammer', w.position, { dB: 0, r: .5 }); ctx.splash(w.position.clone(), 14, 1.2); } }; }
  function clear() { for (const w of waves) w.dispose(); waves = []; due = []; D = null; }

  FOES[ID] = { state: 'candidate', // ready・load は foes.js が付ける（骨は boss、着る形は tk_shi）
    make(ctx, d) {
      Object.assign(M0, OM, PM); ctx.uses ??= []; const f = ctx.MK[ID](d); f.kind = ID; f.name = '国沈めの司教オルドレク'; f.who = d.who ?? { id: ID, see: '床を打つもの', who: '沈鐘の司教', name: '〔仮〕' }; f.o8 = { n: 0, n2: 0, acts: 0, heard: 0, tT: -99, w: null, cut: 0 }; f.orb = 1;
      f.onHit = h => { const o = f.o8; let r = h; if (f.cn === 'o_machi') { r = { ...h, dm: h.dm * 1.3 }; f.lur8 = ctx.T; if (f.bare && !o.cut) o.cut = ctx.T; } else if (f.cn === 'o_kiku' && f.bare) { o.heard = 0; f.lur8 = ctx.T; if (f.t < 2.4) { f.comb = ['b_slam']; f.play('o_inai'); } } return keep(f, r); };
      const pl = f.play; f.play = (c, b) => pl.call(f, f.laid && c === 'b_die' ? 'o_lay' : c, b); stagger(f, ctx); { const ap = f.body.apply.bind(f.body), q = new Float32Array(f.buf.length); f.body.apply = (p, ...r) => { q.set(p); f.layer?.(q); ap(q, ...r); }; } const ds = f.dispose; f.dispose = () => { f.o8.put?.removeFromParent(); ds?.(); if (D?.f === f) clear(); }; kigae(f, 'tk_shi'); if (f.cape) { f.cape.m.visible = false; f.cape.m.material.visible = false; } /* 背の布は、彫った大外套が兼ねる */ sodate(f, ctx); return f;
    }, ai };
  return { update, clear, get waves() { return waves; }, use, get D() { return D; } };
}
