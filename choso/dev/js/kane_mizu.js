// 鐘（docs/125 §8）：まだ鳴らしていない鐘は、縁に水が溜まり、粒が上へ離れて行く。鳴らすと水が一度に跳ねて離れ、磨かれた青銅が出て、それからは乾いて明るい
//  網は皆で一つ（いちばん近い、鳴らしていない鐘へ移す）。鳴らした鐘の材は、同じ式で色と粗さだけ違う物
import { triMat } from './engine.js'; import { hiroimono, kaneKimeru } from './hiroimono.js';
const H = Math.hypot; let me = null, MIGAKI = null, at = 0;
/** S.bells：鳴らした鐘の名。毎秒四度だけ見る */
export function kaneMizu(W, R, S, dt) {
  if (me?.hane9) { if ((me.hane9 += dt / .9) < 1) return; me.hane9 = 0; me.removeFromParent(); at = 0; } /* 跳ねている間は、その鐘に留まる */
  if ((at -= dt) > 0) return; at = .25; const c = R.cam.position; if (!S.bells || !W.bells || !W.env?.bell) return;
  if (!me) { const p = W.env.bell.g.attributes.position; let y0 = 1e9, r = 0; for (let i = 0; i < p.count; i++) y0 = Math.min(y0, p.getY(i)); for (let i = 0; i < p.count; i++) if (p.getY(i) < y0 + .12) r = Math.max(r, H(p.getX(i), p.getZ(i))); kaneKimeru(r + .015, y0); me = hiroimono(R, 'kane'); MIGAKI = triMat('iron', 1.1, { metal: .96, bump: .22, tint: [2.05, 1.62, 1.02] }); MIGAKI.roughness = .5; }
  let b9 = null, d9 = 80; for (const b of W.bells) { if (!b.g?.visible) continue; const got = S.bells.includes(b.id), d = H(b.x - c.x, b.y + 2 - c.y, b.z - c.z); if (got && b.o.material !== MIGAKI) { b.o.material = MIGAKI; if (b.nure9 && d < 40) { if (me.parent !== b.o) { me.removeFromParent(); b.o.add(me); } me.hane9 = .001; } } b.nure9 = !got; if (!got && d < d9) { d9 = d; b9 = b; } }
  if (me.hane9) return; const o = b9?.o ?? null; if (me.parent !== o) { me.removeFromParent(); if (o) { o.add(me); me.position.set(0, 0, 0); } }
}
