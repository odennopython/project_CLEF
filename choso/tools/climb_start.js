// 登りの試験の出発点を決める、ただ一つの決まり。計算の試験（check_climb_world.mjs）とブラウザの試験（check_climb.cjs）が、同じ物を読む
// 壁から 0.75／1.1／1.5m の順に試し、使えない所は理由を返す（数に入れず、別の印で残す）
//  物の中＝体が当たりに埋まる ／ 隣の家の中＝家どうしが接している ／ 高い＝もう軒の近くに立っている（石段や隣の屋根の上）／ 谷＝足もとが家の土台より1.5m 以上低い ／ 戸口＝前が開いていて家の中へ入る
function climbStart(W, CL, HJ, h, k, f) {
  const b = { y: h.y, ...h.blocks[0] }, a = b.a + k * Math.PI / 2, W2 = k % 2 ? b.d : b.w, goal = b.eave - .7; let why = '';
  const inCol = p => { for (const c of W.grid.at(p.x, p.z)?.c ?? []) { const X = p.x - c.x, Z = p.z - c.z; if (c.thin || p.y > c.top - .05 || p.y + 1.7 < c.bot) continue; if (c.r ? X * X + Z * Z < c.r * c.r : Math.abs(X * c.c - Z * c.s) < c.w && Math.abs(X * c.s + Z * c.c) < c.l) return true; } return false; };
  const inHouse = (x, z, y) => HJ.some(q => q !== h && q.name !== h.name && (c => { const X = x - c.x, Z = z - c.z, C = Math.cos(c.a), S = Math.sin(c.a); return Math.abs(X * C - Z * S) < c.w / 2 && Math.abs(X * S + Z * C) < c.d / 2 && y < c.eave - 1; })(q.blocks[0]));
  for (const dd of [.75, 1.1, 1.5]) {
    const R = (k % 2 ? b.w : b.d) / 2 + dd, x = b.x + Math.sin(a) * R + Math.cos(a) * f * W2, z = b.z + Math.cos(a) * R - Math.sin(a) * f * W2, y = W.ground(x, z, Math.max(W.raw(x, z), b.y - 1.5) + .5);
    why = inCol({ x, y, z }) ? '物の中' : inHouse(x, z, y) ? '隣の家の中' : y > goal - 1.2 ? '高い' : y < b.y - 1.5 ? '谷' : CL.dist(x, y + 1, z, a + Math.PI, 2.4) >= 2.3 && CL.dist(x, y + 1.5, z, a + Math.PI, 2.4) >= 2.3 ? '戸口' : '';
    if (!why) return { x, y, z, a: a + Math.PI, goal };
  }
  return { why, a: a + Math.PI, goal };
}
if (typeof module !== 'undefined') module.exports = { climbStart };
