// 写る筈のない物を、描く直前に飛ばす（docs/81 §56）。画は変わらない。式の付け替えも、値の送りも、起きない
//  ① 数が 0 の粒・束（three は、式を付け替えて値を送った後で、描かずに戻る）
//  ② frustumCulled = false の一枚物で、居場所（球）が画の外の物。頂点の式で動かす物は、three の錐の判定が使えない。遠い面（far）は見ない：空の都は 5km 先に在る
import { KAGE } from './chikei_masu.js'; import { MIE } from './mienai.js';
let C9 = null, F9 = -1; const D = { x: 0, y: 0, z: 0, h: 0 };
const muki = c => { if (C9 !== c || F9 !== kai) { C9 = c; F9 = kai; const e = c.matrixWorld.elements, p = c.projectionMatrix.elements, l = Math.hypot(e[8], e[9], e[10]) || 1; D.x = -e[8] / l; D.y = -e[9] / l; D.z = -e[10] / l; D.h = Math.atan(Math.hypot(1 / p[0], 1 / p[5])) + .03; /* 画の隅までの角 */ } return D; };
let kai = 0; export const koma = () => { kai++; };
/** 球 (x,y,z,r) が、カメラの画の隅までの円錐に掛かるか */
export const utsuru = (c, x, y, z, r) => { const d = muki(c), e = c.matrixWorld.elements, X = x - e[12], Y = y - e[13], Z = z - e[14], l = Math.hypot(X, Y, Z); if (l <= r * 1.02) return true; const a = Math.acos(Math.max(-1, Math.min(1, (X * d.x + Y * d.y + Z * d.z) / l))); return a - Math.asin(Math.min(1, r / l)) < d.h; };
/** 一枚物に、居場所の球を付ける。f：球を返す（動く物）か、球そのもの [x,y,z,r] */
export const tama = (m, f) => { if (typeof f !== 'function') m.userData.kyu9 = f; m.userData.han9 = typeof f === 'function' ? f : c => utsuru(c, f[0], f[1], f[2], f[3]); return m; };
/** 形の点から起こした球で（置き場所と拡大は、毎回いまの値を見る。回しは見ないので、回す物には使わない） */
export const katachi = (m, yobun = 1) => { let s = null; return tama(m, c => { const g = m.geometry; if (!s) { const b = g.boundingSphere; g.boundingSphere = null; g.computeBoundingSphere(); s = g.boundingSphere; if (b) g.boundingSphere = b; /* 作った人が、消えないように大きく書いてある物がある */ } const p = m.position, k = m.scale; return utsuru(c, p.x + s.center.x * k.x, p.y + s.center.y * k.y, p.z + s.center.z * k.z, s.radius * Math.max(k.x, k.y, k.z) * yobun); }); };
//  ③ 骨に付いた、形の変わらない物（武器・背の荷・帯の物）。敵が画の外でも、影の枠の外でも、送られていた。骨の動いた後の居場所で見る
const HONE = /^(hips|spine|chest|neck|head|(clav|arm|fore|hand|thigh|shin|foot|toe)[LR])$/;
const hone = (c, o, g) => { let s = g.boundingSphere; if (!s) { g.computeBoundingSphere(); s = g.boundingSphere; } if (s.radius === 0) return false; /* 何も持たない手に付けてある、点だけの三角 */ if (!(s.radius < 30)) return true; const e = o.matrixWorld.elements, a = s.center, k = Math.hypot(e[0], e[1], e[2]), x = e[0] * a.x + e[4] * a.y + e[8] * a.z + e[12], y = e[1] * a.x + e[5] * a.y + e[9] * a.z + e[13], z = e[2] * a.x + e[6] * a.y + e[10] * a.z + e[14], r = s.radius * k * 1.1 + .3; if (c.isPerspectiveCamera) return utsuru(c, x, y, z, r); if (!c.isOrthographicCamera) return true; const v = c.matrixWorldInverse.elements, X = v[0] * x + v[4] * y + v[8] * z + v[12], Y = v[1] * x + v[5] * y + v[9] * z + v[13]; return X > c.left / c.zoom - r && X < c.right / c.zoom + r && Y > c.bottom / c.zoom - r && Y < c.top / c.zoom + r; };
//  ④ 手前の地形の陰に丸ごと隠れた物（docs/88 §73）。three が画の内外に使う球・箱を、そのまま信じる（頂点の式で動く物は、作った人が球を大きく書いてある）。体は、いまの骨の並びに厚みを足す
/** 形の球。無ければ、手元の配列が残っている時だけ測る（GPU へ渡した後に返した形は測れない） */
const kyu = g => { const s = g.boundingSphere; if (s) return s; const p = g.attributes.position, a = p?.array ?? p?.data?.array; if (!(a?.length >= p.count * 3)) return null; g.computeBoundingSphere(); return g.boundingSphere; };
const HA = { x: 0, y: 0, z: 0, r: 0 }; export const KZ = { mita: 0, kage: 0, taba: 0 };
const maru = (o, g) => {
  const e = o.matrixWorld.elements; if (o.isSkinnedMesh) { const B = o.skeleton?.bones; if (!B?.length || g.drawRange.count === 0) return false; let x0 = 1e9, x1 = -1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, k = 0; for (const b of B) { const q = b.matrixWorld.elements, x = q[12], y = q[13], z = q[14]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; k = Math.max(k, Math.hypot(q[0], q[1], q[2])); } const s = kyu(g), y = k * (s?.radius > 0 ? Math.min(1.1, s.radius * .55) : 1.1) + .15; /* 骨から肌・毛・兜までの厚み */ if (!(y < 20 && x1 - x0 < 60)) return false; HA.x = (x0 + x1) / 2; HA.z = (z0 + z1) / 2; HA.y = y1 + y; HA.r = Math.hypot(x1 - x0, z1 - z0) / 2 + y; return true; }
  const k9 = o.userData.kyu9; if (k9) { HA.x = k9[0]; HA.y = k9[1] + k9[3]; HA.z = k9[2]; HA.r = k9[3]; return true; } if (!o.frustumCulled && !(o.parent && !o.isInstancedMesh && (o.userData.kata9 || HONE.test(o.parent.name)))) return false;
  let s = o.isInstancedMesh || o.isBatchedMesh ? o.boundingSphere : null; if (!s) { if (o.isInstancedMesh || o.isBatchedMesh) return false; s = kyu(g); if (!s) return false; } const c = s.center, x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14], r = s.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])) + .1; if (!(r > 0 && r < 1e4)) return false;
  HA.x = x; HA.y = y + r; HA.z = z; HA.r = r; return true; };
const kageru = (cam, o, g, m) => { const K = KAGE.m; if (!K || K.cam !== cam || K.ex !== cam.position.x || !m.depthTest || !maru(o, g)) return false; KZ.mita++; if (!K.mono(HA.x, HA.y, HA.z, HA.r)) return false; KZ.kage++; return true; };
//  ⑤ 束（InstancedMesh）のうち印 tsubu9 の在る物：中の一つずつを見て、全部が画（影なら影の枠）の外か陰なら、束ごと出さない。一つでも写れば、そこで止める。次のコマは、その一つから見る
const waku = (c, x, y, z, r) => { const v = c.matrixWorldInverse.elements, X = v[0] * x + v[4] * y + v[8] * z + v[12], Y = v[1] * x + v[5] * y + v[9] * z + v[13]; return X > c.left / c.zoom - r && X < c.right / c.zoom + r && Y > c.bottom / c.zoom - r && Y < c.top / c.zoom + r; };
const taba = (c, o, g, m, kage) => { const n = o.count, w = o.matrixWorld.elements; if (n > 600 || w[0] !== 1 || w[5] !== 1 || w[10] !== 1) return true; const s = kyu(g); if (!s) return true; const C = s.center, a = o.instanceMatrix.array, yo = o.userData.tsubu9, key = c.isPerspectiveCamera ? 'tm9' : 'tk9', h0 = o.userData[key] ?? 0; if (!(s.radius > 0 && s.radius < 400)) return true;
  for (let j = 0; j < n; j++) { const q = (j + h0) % n, i = q * 16, x = a[i] * C.x + a[i + 4] * C.y + a[i + 8] * C.z + a[i + 12] + w[12], y = a[i + 1] * C.x + a[i + 5] * C.y + a[i + 9] * C.z + a[i + 13] + w[13], z = a[i + 2] * C.x + a[i + 6] * C.y + a[i + 10] * C.z + a[i + 14] + w[14], k = Math.sqrt(Math.max(a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2], a[i + 4] * a[i + 4] + a[i + 5] * a[i + 5] + a[i + 6] * a[i + 6], a[i + 8] * a[i + 8] + a[i + 9] * a[i + 9] + a[i + 10] * a[i + 10])); if (!(k > 1e-5)) continue; /* 大きさ 0 */ const r = s.radius * k + yo; if (c.isPerspectiveCamera ? utsuru(c, x, y, z, r) && !(kage && kage.mono(x, y + r, z, r)) : waku(c, x, y, z, r)) { o.userData[key] = q; return true; } } KZ.taba++; return false; };
//  ⑥ 世界の座標の点で置く粒（布・紐・光の板・虫・鳥）：ten(物, () => 数, 点の置き場, 刻み, 番号 → 半径)。影の枠にも使う
export const ten = (m, n, a, st, r) => { m.userData.ten9 = { n, a, st, r, h: 0 }; return m; };
const tenDe = (c, t, kage) => { const n = t.n(), a = typeof t.a === 'function' ? t.a() : t.a; for (let j = 0; j < n; j++) { const i = (j + t.h) % n, k = i * t.st, x = a[k], y = a[k + 1], z = a[k + 2], r = t.r(i); if (c.isPerspectiveCamera ? utsuru(c, x, y, z, r) && !(kage && kage.mono(x, y + r, z, r)) : waku(c, x, y, z, r)) { t.h = i; return true; } } KZ.taba++; return false; };
export function habuku(r) {
  const f = r.renderBufferDirect; r.renderBufferDirect = function (cam, sc, g, m, o, gr) {
    if (globalThis.HABU0 || !r.properties.get(m).currentProgram) return f.call(this, cam, sc, g, m, o, gr); /* 式がまだ無い材は、必ず一度は通す：空のまま通る事で、遊びの前に式が組まれている。飛ばすと、初めて血が出た瞬間に組み立てが起きる */
    if (g.instanceCount === 0 || o.isInstancedMesh && o.count === 0 || g.drawRange.count === 0) return;
    const h = o.userData.han9; if (h && cam.isPerspectiveCamera && !h(cam)) return;
    if (!o.frustumCulled && !o.isSkinnedMesh && !o.isInstancedMesh && o.parent && (o.userData.kata9 || HONE.test(o.parent.name)) && !hone(cam, o, g)) return;
    if (!globalThis.KAGE0) { const K = KAGE.m, kage = K && K.cam === cam && K.ex === cam.position.x && m.depthTest ? K : null, t9 = o.userData.ten9; if (t9 && (cam.isPerspectiveCamera || cam.isOrthographicCamera) && !tenDe(cam, t9, kage)) return; if (o.userData.tsubu9 && o.isInstancedMesh && (cam.isPerspectiveCamera || cam.isOrthographicCamera) && !taba(cam, o, g, m, kage)) return; if (kage && kageru(cam, o, g, m)) return; }
    /* ⑦ 少し前の画の奥行きで、手前の物（建物も）に丸ごと隠れる物（mienai.js、docs/88 §75） */ const M9 = MIE.m; if (M9 && MIE.c === cam && r.properties.get(m).currentProgram.sunda9() && M9.mesh(o, g, m)) return;
    return f.call(this, cam, sc, g, m, o, gr); };
}
