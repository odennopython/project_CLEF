// 大事な一撃を見せる（docs/33 §15）：致命の間だけカメラが敵の側へ回って寄る／崩した最初の0.1秒の体の形
import { THREE } from './engine.js';
import { pose, ZERO } from './char.js';
import { M } from './moves.js';
const V3 = THREE.Vector3, { sin, cos, abs, sign, max, min, atan2, hypot } = Math, wrap = a => atan2(sin(a), cos(a)), clamp = (x, a, b) => min(b, max(a, x));
// ---------- 致命のカメラ ----------
// 二つの寄り方。ma 回す角の上限、st 追う秒、mv 回る速さの上限 rad/s、mz 寄る速さの上限（割合/秒）、d 目の距離 m、w 画の中央を主人公の胸から傷へ移す割合、t 戻り始める時刻（剣は .95秒 から抜く）、b 戻る秒
export const YORI = globalThis.YORIX ?? { chikara: { ma: .44, st: .26, mv: 1.9, mz: 3.4, d: 3.0, w: .62, t: 1.02, b: .50, o: .3 }, hou: { ma: .40, st: .55, mv: 1.0, mz: 1.7, d: 2.9, w: .75, t: 1.55, b: .9, o: .3 } };
const mid = new V3(), eye = new V3(), q0 = new V3();
const naka = (P, c, w) => mid.set(P.pos.x + (c.x - P.pos.x) * w, P.pos.y + 1.4 + (c.y - P.pos.y - 1.4) * w, P.pos.z + (c.z - P.pos.z) * w), me = (y, h, d, s = 0) => eye.set(mid.x - sin(y) * d - cos(y) * s, mid.y + h, mid.z - cos(y) * d + sin(y) * s); // s：横へずらす m
/** 回す側と角と目の高さを決める。返り値 [足す角, 寄せるか, 高さ, 距離, 向き, 横へのずらし]。壁や地面で塞がるなら反対の側、どちらも無理なら寄せない */
export function gawa(P, f, yaw, sg, W, K) {
  const a = atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z), o = wrap(yaw - a), s0 = abs(o) > .06 ? sign(o) : sign(sg) || 1, c = q0.set(f.pos.x, f.pos.y + (f.h ?? 1.75) * .62, f.pos.z), M = naka(P, c, K.w); let best = null;
  for (const g of [s0, -s0]) for (const m of [1, .6]) { const e = clamp(g * .95 - o, -K.ma * m, K.ma * m), n = o + e; if (sign(n) !== g || abs(n) < .30) continue; const y = yaw + e;
    for (const h of [.55, 1.15, 1.8]) for (const d of [K.d, K.d * .82]) { me(y, h, d); if (W.raw(eye.x, eye.z) + .40 > eye.y || W.ray(M, eye, .26) < .97 || W.ray(eye, c, .04) < .93) continue; const v = abs(sin(n)) - abs(e) * .15 - (h - .55) * .25 - (d < K.d ? .06 : 0) - (g === s0 ? 0 : .12); if (!best || v > best[0]) best = [v, e, h, d, y, 0, g, n]; } }
  if (best && abs(sin(best[7])) < .66) { const hid = () => { const ax = P.pos.x - eye.x, az = P.pos.z - eye.z, bx = c.x - eye.x, bz = c.z - eye.z, la = hypot(ax, az), lb = hypot(bx, bz); return max(0, 1 - abs(ax * bz - az * bx) / (la * lb) / (.34 / la + .30 / lb)); }, [, , h, d, y] = best; let q = 9; /* 狭くて斜めに回れない所：主人公の背が相手を隠すので、横へずれる。それも塞がるなら、少し寄るか、目を上げてから */
    for (const u of [h, 1.15, 1.6]) for (const k of [d, 2.2, 1.9]) for (const s of [0, .15, .3, .5, .7, -.15, -.3, -.5, -.7]) { me(y, u, k, s); if (W.raw(eye.x, eye.z) + .40 > eye.y || W.ray(M, eye, .26) < .97 || W.ray(eye, c, .04) < .93) continue; const v = hid() + (d - k) * .04 + abs(s) * .02 + abs(u - h) * .06; if (v < q) { q = v; best[2] = u; best[3] = k; best[5] = s; } } }
  return best ? [best[1], 1, best[2], best[3], best[4], best[5]] : [0, 0, 0, 0, yaw, 0];
}
/** 毎コマ、向きが決まった後に呼ぶ。cam.cy 足した角、cam.cz 寄せ 0〜1 */
export function itae(cam, P, W, dt, glide, on) {
  const f = P.crit, act = on && f && !P.dead; if (act && !P.fl.ya) { P.fl.ya = 1; const hou = f.bare && f.who && (f.hush || f.hushed), K = cam.cK = hou ? YORI.hou : YORI.chikara; cam.cg = gawa(P, f, cam.yaw + (cam.cy ?? 0), cam.sg ?? 1, W, K); cam.cv ??= new V3(); cam.cs = cam.cn = 0; }
  if (cam.cK && cam.pq && P.pos.distanceTo(cam.pq) > 3) { cam.cK = null; cam.cy = cam.cyV = cam.cz = cam.czV = 0; } /* 場所を移した：前の場所の目を捨てる（残すと、移った先を空の上から見下ろす） */
  const K = cam.cK; if (!K) return; cam.cy ??= 0; cam.cz ??= 0; /* glide は、値が無いと行き先へ一度に飛ぶ */ const [ca, co] = cam.cg, h = act && P.t < K.t ? 1 : 0; if (act && co) { if (!P.fl.c || (cam.cs += dt) < .10) { const q = f.body.wp('chest', q0); if (cam.cn) cam.cv.lerp(q, 1 - Math.exp(-10 * dt)); else cam.cv.copy(q); cam.cn = 1; (cam.cf0 ??= new V3()).copy(f.pos); (cam.cv0 ??= new V3()).copy(cam.cv); } /* 刺さった 0.1秒後からは、その場で倒れていく胸は追わない */ else if (hypot(f.pos.x - cam.cf0.x, f.pos.y - cam.cf0.y, f.pos.z - cam.cf0.z) > .35) { q0.copy(f.pos).sub(cam.cf0).clampLength(0, 3); cam.cv.lerp(q0.add(cam.cv0), 1 - Math.exp(-dt / K.o)); } /* 体が坂や縁の下へ落ちていく時だけ、遅れて追う */ cam.gone = 0; }
  if (h) glide(cam, 'cy', ca, K.st, K.mv, dt); else { cam.yaw = wrap(cam.yaw + (cam.cy ?? 0)); cam.cy = cam.cyV = 0; } /* 終わりは、足した角をそのまま普段の向きへ渡す（注視中なら注視の回り方で戻り、相手が死んだ後は回し戻さない） */
  glide(cam, 'cz', h * co, h ? K.st : K.b, h ? K.mz : 2.4, dt); if (!h && cam.cz < .004) { cam.cz = cam.czV = 0; cam.cK = null; }
}
/** 普段の目と見る点が決まった後に呼ぶ。確かめてある目の場所へ、cam.cz の割合で寄せる */
export function yoru(cam, c, lk, P, W) { const K = cam.cK, z = cam.cz ?? 0; if (!K || !(z > 0) || !cam.cn) return; const g = cam.cg; naka(P, cam.cv0, K.w); /* 目は、始めに確かめた場所から動かさない（落ちる体と一緒に動かすと、崖の上まで飛んで 7m 離れた）。向きだけで体を追う */ for (let d = g[3]; d > 1.3; d -= .2) { me(g[4], g[2], d, g[5]); if (W.raw(eye.x, eye.z) + .30 <= eye.y) break; } naka(P, cam.cv, K.w); const l = c.position.distanceTo(lk), d0 = q0.copy(lk).sub(c.position).normalize(); c.position.lerp(eye, z); mid.sub(eye).normalize(); d0.lerp(mid, z); lk.copy(c.position).addScaledVector(d0.normalize(), l); if (cam.un && cam.n0) { const n = cam.n0 + (c.near - cam.n0) * (1 - z); if (abs(n - c.near) > .01) { c.near = n; c.updateProjectionMatrix(); } if (z > .5) cam.un = 0; } }
// ---------- 崩し ----------
// 弾き（s_wall）は武器が上へ跳ね、足は後ろ。崩しは武器が体の外へ低く大きく流れ、引かれた足が横へよろける。それから膝へ
const KZ_ = { [-1]: [{ t: .09, yaw: -.28, tw: -.55, ln: .04, sd: .40, hy: -.10, hx: -.10, hp: -.10, hh: .35, two: 0, R: [-.70, .02, .18], B: [-.72, -.02, .69], L: [.42, .24, .22], fR: [-.38, .10, .04, .35] }, { t: .26, yaw: -.34, tw: -.60, ln: .20, sd: .50, hy: -.22, hx: -.18, hp: .12, R: [-.72, -.20, .14], B: [-.70, -.40, .60], L: [.48, .34, .06], fR: [-.48, 0, .06, 0], fL: [.16, .02, -.10, .45] }],
  1: [{ t: .09, yaw: .30, tw: .62, ln: .06, sd: -.40, hy: -.10, hx: .10, hp: -.10, hh: -.35, two: 0, R: [.22, .06, .46], B: [.80, .02, .60], L: [.52, .10, -.16], fL: [.38, .10, .04, .35] }, { t: .26, yaw: .38, tw: .70, ln: .22, sd: -.50, hy: -.22, hx: .18, hp: .12, R: [.24, -.14, .44], B: [.78, -.34, .52], L: [.54, .22, -.20], fL: [.48, 0, .06, 0], fR: [-.16, .02, -.10, .45] }] };
/** 武器を流す側。主人公の陰へ流すと見えない（はじめの版の失敗）ので、画の中で相手が居る側＝開いている側へ。yaw はカメラの向き。1 は相手から見て左 */
export const muki = (f, P, yaw) => { const x = -cos(yaw), z = sin(yaw), v = (f.pos.x - P.pos.x) * x + (f.pos.z - P.pos.z) * z >= 0 ? 1 : -1; return (cos(f.face) * x - sin(f.face) * z) * v >= 0 ? 1 : -1; };
const eo = t => 1 - (1 - t) ** 3, eio = t => t * t * (3 - 2 * t);
/** 弾いて体勢が尽きた時・重い一撃で尽きた時、f.play の直後に呼ぶ。人の体（28 の欄）の「膝をつく」動きだけに効く。長さと開きは変えない */
export function kuzure(f, g = -1) { const c = f.c; if (!c?.open || c.kz || !(c.ks?.[0]?.p?.length === ZERO.length) || c.ks[0].t > .6 || c.ks[0].t < .2) return 0; const q = c['kz' + g] ??= (() => { const [K1, K2] = KZ_[g], p1 = pose(f.st ?? ZERO, K1), p2 = pose(p1, K2), t0 = .46, k = c.ks.map((x, i) => i ? x : { ...x, t: t0, e: eio }); if (k[1] && k[1].t < t0 + .2) return null; return { ...c, kz: 1, ks: [{ t: K1.t, e: eo, p: p1 }, { t: K2.t, e: eo, p: p2 }, ...k] }; })(); if (!q) return 0; f.c = q; return 1; }
