// 写る筈のない物を、描く直前に飛ばす（docs/81 §56）。画は変わらない。式の付け替えも、値の送りも、起きない
//  ① 数が 0 の粒・束（three は、式を付け替えて値を送った後で、描かずに戻る）
//  ② frustumCulled = false の一枚物で、居場所（球）が画の外の物。頂点の式で動かす物は、three の錐の判定が使えない。遠い面（far）は見ない：空の都は 5km 先に在る
let C9 = null, F9 = -1; const D = { x: 0, y: 0, z: 0, h: 0 };
const muki = c => { if (C9 !== c || F9 !== kai) { C9 = c; F9 = kai; const e = c.matrixWorld.elements, p = c.projectionMatrix.elements, l = Math.hypot(e[8], e[9], e[10]) || 1; D.x = -e[8] / l; D.y = -e[9] / l; D.z = -e[10] / l; D.h = Math.atan(Math.hypot(1 / p[0], 1 / p[5])) + .03; /* 画の隅までの角 */ } return D; };
let kai = 0; export const koma = () => { kai++; };
/** 球 (x,y,z,r) が、カメラの画の隅までの円錐に掛かるか */
export const utsuru = (c, x, y, z, r) => { const d = muki(c), e = c.matrixWorld.elements, X = x - e[12], Y = y - e[13], Z = z - e[14], l = Math.hypot(X, Y, Z); if (l <= r * 1.02) return true; const a = Math.acos(Math.max(-1, Math.min(1, (X * d.x + Y * d.y + Z * d.z) / l))); return a - Math.asin(Math.min(1, r / l)) < d.h; };
/** 一枚物に、居場所の球を付ける。f：球を返す（動く物）か、球そのもの [x,y,z,r] */
export const tama = (m, f) => { m.userData.han9 = typeof f === 'function' ? f : c => utsuru(c, f[0], f[1], f[2], f[3]); return m; };
/** 形の点から起こした球で（置き場所と拡大は、毎回いまの値を見る。回しは見ないので、回す物には使わない） */
export const katachi = (m, yobun = 1) => { let s = null; return tama(m, c => { const g = m.geometry; if (!s) { const b = g.boundingSphere; g.boundingSphere = null; g.computeBoundingSphere(); s = g.boundingSphere; if (b) g.boundingSphere = b; /* 作った人が、消えないように大きく書いてある物がある */ } const p = m.position, k = m.scale; return utsuru(c, p.x + s.center.x * k.x, p.y + s.center.y * k.y, p.z + s.center.z * k.z, s.radius * Math.max(k.x, k.y, k.z) * yobun); }); };
//  ③ 骨に付いた、形の変わらない物（武器・背の荷・帯の物）。敵が画の外でも、影の枠の外でも、送られていた。骨の動いた後の居場所で見る
const HONE = /^(hips|spine|chest|neck|head|(clav|arm|fore|hand|thigh|shin|foot|toe)[LR])$/;
const hone = (c, o, g) => { let s = g.boundingSphere; if (!s) { g.computeBoundingSphere(); s = g.boundingSphere; } if (s.radius === 0) return false; /* 何も持たない手に付けてある、点だけの三角 */ if (!(s.radius < 30)) return true; const e = o.matrixWorld.elements, a = s.center, k = Math.hypot(e[0], e[1], e[2]), x = e[0] * a.x + e[4] * a.y + e[8] * a.z + e[12], y = e[1] * a.x + e[5] * a.y + e[9] * a.z + e[13], z = e[2] * a.x + e[6] * a.y + e[10] * a.z + e[14], r = s.radius * k * 1.1 + .3; if (c.isPerspectiveCamera) return utsuru(c, x, y, z, r); if (!c.isOrthographicCamera) return true; const v = c.matrixWorldInverse.elements, X = v[0] * x + v[4] * y + v[8] * z + v[12], Y = v[1] * x + v[5] * y + v[9] * z + v[13]; return X > c.left / c.zoom - r && X < c.right / c.zoom + r && Y > c.bottom / c.zoom - r && Y < c.top / c.zoom + r; };
export function habuku(r) {
  const f = r.renderBufferDirect; r.renderBufferDirect = function (cam, sc, g, m, o, gr) {
    if (globalThis.HABU0 || !r.properties.get(m).currentProgram) return f.call(this, cam, sc, g, m, o, gr); /* 式がまだ無い材は、必ず一度は通す：空のまま通る事で、遊びの前に式が組まれている。飛ばすと、初めて血が出た瞬間に組み立てが起きる */
    if (g.instanceCount === 0 || o.isInstancedMesh && o.count === 0 || g.drawRange.count === 0) return;
    const h = o.userData.han9; if (h && cam.isPerspectiveCamera && !h(cam)) return;
    if (!o.frustumCulled && !o.isSkinnedMesh && !o.isInstancedMesh && o.parent && HONE.test(o.parent.name) && !hone(cam, o, g)) return;
    return f.call(this, cam, sc, g, m, o, gr); };
}
