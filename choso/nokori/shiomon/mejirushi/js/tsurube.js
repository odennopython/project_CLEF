// 釣瓶（溶ける迷路の昔の井戸）：桶の塩の上に立つと、重しが落ちて、昔の地面まで引き上げられる。もう一度立てば下りる。誰も乗らなければ、ひとりでに下りて待つ
//  d: { type:'tsurube', x, z, a, buhin:桶の部品（原点＝塩の面）, y0, y1:塩の面の高さ（拠点の地面から。下・上）, yt:巻き胴の高さ, r:立てる半径, tooi }
import { C, W, X, PI, sm, clamp, snd, mesh, piece, Shape, st } from './base.js';
import { nori } from './nori.js';
export function tsurube(M, d) {
  const G = W.raw(M.site.x, M.site.z), Y0 = G + d.y0, Y1 = G + d.y1, YT = G + d.yt, H = Y1 - Y0, S = st(M), R = d.r ?? .56, x0 = M.x, z0 = M.z; let u = S.ue ?? 0, to = u, v = 0, on = 0, off = 0, cr = 0; M.r = 3;
  const D = { x: M.x, z: M.z, a: M.a, c: M.c, s: M.s, y: Y0, g: M.g, ps: (M.ps ??= []), ks: (M.ks ??= []) }, N = nori(D, { ita: [{ x: 0, z: 0, w: R, l: R, y: 0 }] }); piece(M, d.buhin, 0, 0, 0, 0, 1);
  const na = mesh(M, new Shape().tube([[0, 0, 0], [.02, .33, .01], [-.015, .66, .012], [0, 1, 0]], .05, 6).done(), 'rope', { to: M.root }); na.castShadow = false;
  const put = () => { const y = Y0 + H * u, w = v * .012; N.oku(x0 + .05 * Math.sin(X.T * .7) * (1 - u), y, z0 + .05 * Math.sin(X.T * .53 + 1) * (1 - u), M.a0 ?? (M.a0 = M.a), w * Math.sin(X.T * 5), w * Math.cos(X.T * 4)); na.position.set(D.x, y + .92, D.z); na.scale.set(1, Math.max(.1, YT - y - .92), 1); };
  put(); M.T9 = () => ({ u, to, v });
  M.update = dt => { let load = 0; for (const b of X.B) if (N.noru(b)) load = 1; const still = Math.abs(to - u) < 1e-4;
    if (still) { v = 0; on = load ? on + dt : 0; off = load ? 0 : off + dt; if (on > .9 && !M.done) { to = u > .5 ? 0 : 1; M.done = 1; snd('world/chain', { x: x0, y: Y0 + H * u, z: z0 }, { dB: 6, r: .8, max: 60 }); snd('world/creak', { x: x0, y: YT, z: z0 }, { dB: 6, r: .6, max: 80 }); } if (!load) M.done = 0; if (u > .5 && off > 5) to = 0; }
    else { const s = Math.sign(to - u), left = Math.abs(to - u) * H, mx = load ? 3.6 : 2.4; v += (Math.min(mx, .5 + left * .9) * s - v) * Math.min(1, dt * 2.2); u = clamp(u + v * dt / H); if (s > 0 ? u >= to - .0015 : u <= to + .0015) { u = to; S.ue = u; snd('impact/wood', { x: x0, y: Y0 + H * u, z: z0 }, { dB: 2, max: 40 }); C.dust?.({ x: x0, y: Y0 + H * u, z: z0 }, 6, .6); } cr += Math.abs(v) * dt; if (cr > 2.6) { cr = 0; snd('world/creak', { x: x0, y: YT, z: z0 }, { dB: 1, r: 1.1, max: 50 }); } }
    if (!still) for (const b of X.B) if (N.noru(b)) { const k = Math.min(1, dt * 5); b.pos.x += (D.x - b.pos.x) * k; b.pos.z += (D.z - b.pos.z) * k; if (b.mx !== undefined) { b.mx = b.pos.x; b.mz = b.pos.z; } } // 狭い筒を抜けるので、動く間は桶の芯へ寄せる
    put(); };
}
