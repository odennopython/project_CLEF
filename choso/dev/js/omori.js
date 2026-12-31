// 打った直後の重み（主みんな、docs/94 §28）：体の一番重い所（籠・腹・灯籠・背の相方）が、打った後に一拍遅れて前へ（薙ぎなら振った先へ）出て、行き過ぎて戻る。
// 骨の動きだけ。当たり・時刻・足は変えない。技が次へ替わっても、揺れはばねなので途切れない。腕は反対へ戻し、得物の先と打った手は元の所に残す
import * as THREE from 'three';
const V = () => new THREE.Vector3(), A = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), { max, min, sin, cos, abs, exp, ceil, PI } = Math;
/** [大きさ rad, 揺れの速さ Hz]：重い所が高く大きいほど、大きく遅い */
export const OMOI = { boss_ashi_orusu: [.17, 1.05], boss_kuro_kagura: [.17, 1.15], boss_sake_uro: [.16, 1.2], boss_salt: [.15, 1.2], boss_oto_mizukagami: [.12, 1.5], boss_shimo_shigure: [.12, 1.4] };
const TWI = 4, MEMO = new WeakMap();
// 打つ瞬間の一覧 [時刻, 横（振った向き ±1）か 縦 0]
function utsu(c) {
  let L = MEMO.get(c); if (L) return L; L = []; const K = c.ks ?? [], tw = t => { let i = 0; while (i < K.length - 1 && K[i].t < t) i++; const b = K[i], a = K[i - 1] ?? b, u = b.t > a.t ? min(1, max(0, (t - a.t) / (b.t - a.t))) : 1; return (a.p?.[TWI] ?? 0) + ((b.p?.[TWI] ?? 0) - (a.p?.[TWI] ?? 0)) * u; };
  for (const h of [c.hit, c.hit2]) if (h && h[0] < 9) { const d = tw(h[1] + .06) - tw(h[0] - .06), yoko = abs(d) > .5; L.push([yoko ? h[1] - .02 : h[0] + (h[1] - h[0]) * .6, yoko ? Math.sign(d) : 0]); }
  if (!L.length) { const t = c.omo9 /* 打たない技で、体が振られる時（投げ） */ ?? c.snd8?.[1] ?? c.boom?.[0]; if (t > .3) L.push([t, 0]); } MEMO.set(c, L); return L;
}
const mawasu = (j, ax, a) => { if (!j?.parent) return; j.parent.getWorldQuaternion(q0); q1.copy(q0).invert(); q2.setFromAxisAngle(ax, a); j.quaternion.premultiply(q0).premultiply(q2).premultiply(q1); j.updateMatrixWorld(true); };
/** 形ごとの揺れの骨（オルセインの鐘七つ、docs/96 §13）を、打った瞬間に一度だけ弾く。小さい鐘ほど強く。毎コマの計算は増えない */
const kane9 = (f, yk) => { const L = f.body?.yu?.L; if (!(L?.length > 12) || f.body.yu.yasumi) return; const si = sin(f.face), co = cos(f.face), k = (f.sc ?? 1) * 1.1; for (let i = 12; i < L.length; i++) { const v = L[i].N[0]?.v; if (!v) continue; const u = k * (.7 + .3 * ((i * 7) % 5) / 4); v.x += (si + co * yk) * u; v.z += (co - si * yk) * u; v.y += u * .5; } };
export function omori(f, dt) {
  const D = OMOI[f.kind] ?? OMOI[f.bid]; if (!D || !(dt > 0)) return; const B = f.body?.b, c = f.c, s = f.omo9 ??= { t: 0, c: null, x: 0, v: 0, y: 0, u: 0, n: 0, m: 0 }; if (!B?.chest || f.dead) { s.x = s.v = s.y = s.u = s.n = s.m = 0; return; }
  if (c !== s.c) { s.c = c; s.t = 0; } const w = 2 * PI * D[1]; if (c?.ks) for (const [t, yk] of utsu(c)) if (s.t < t + .07 && f.t >= t + .07 /* 一拍遅れ */) { if (yk) s.u += yk * D[0] * w * 2.0; else s.v += D[0] * w * 2.5; kane9(f, yk); } s.t = f.t;
  const N = ceil(dt / .009), h = dt / N; for (let i = 0; i < N; i++) { s.v += (-w * w * s.x - 2 * .34 * w * s.v) * h; s.x += s.v * h; s.u += (-w * w * s.y - 2 * .34 * w * s.u) * h; s.y += s.u * h; const w2 = w * 1.5; s.m += (w2 * w2 * (s.x - s.n) - 2 * .4 * w2 * s.m) * h; s.n += s.m * h; /* 頭は、胸のさらに後から */ }
  if (abs(s.x) + abs(s.y) + abs(s.n) < .004) return; f.body.root.updateMatrixWorld(true); const co = cos(f.face), si = sin(f.face);
  A.set(co, 0, -si); mawasu(B.spine, A, s.x * .62); mawasu(B.chest, A, s.x * .46); mawasu(B.neck, A, (s.n - s.x) * .7); for (const a of [B.armR, B.armL]) mawasu(a, A, -s.x * .92);
  if (abs(s.y) > .003) { A.set(0, 1, 0); mawasu(B.spine, A, s.y * .55); mawasu(B.chest, A, s.y * .65); mawasu(B.neck, A, -s.y * .4); }
}
