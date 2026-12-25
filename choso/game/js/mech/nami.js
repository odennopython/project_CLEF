// ⑤ 立ったままの波（docs/39b）：高さ42mの塩の波。人が目を離した時だけ、一段ずつ崩れて進む。崩れるたびに、腹から塩の人が一人抜け落ちる
//  数える「目を離した」は、人が棒で向きを変えた時（cam.man）と、敵に狙いを付けて向いた時だけ。カメラの自動は数えない。進む1秒前に、必ず海の音が鳴る。その間に振り返れば止まる
import { THREE, C, W, X, clamp, dist, snd, st, mem, keep, wound, lz, lx } from './base.js';
import { katachi, zai, utsuwa, chikaku, FAR, kabe } from './kini.js';
const V3 = THREE.Vector3, a_ = new V3(), DAN = ['near', 'dan1', 'dan2', 'dan3'];
FAR.nami = { tex: 'salt', o: { scale: .16, bump: 1.2, iro: [[1, 1, 1], [.20, .40, .43], [.16, .17, .16]], shio: [.80, .785, .74], suke: [.020, .070, .078], two: 1 } };
export const KISOKU = { miru: 78, hanare: 1.1, oto: 1.0, yasumi: 5, muku: 1.2 }; // 数える距離・目を離してから音まで・音から進むまで・次まで・「自分で向いた」と数える間
export function nami(M, d) {
  const S = st(M), R9 = mem(M), K = KISOKU; S.k ??= 0; M.y = W.raw(M.x, M.z) + (d.dy ?? 0); M.g.position.y = M.y; const G = [], N = 3; let sh = null, J = null, wall = null, off = -1, warn = 0, nt = 0, owari = 0;
  const kabe9 = k => { wall?.(); const L = { c: [], p: [] }, A = J.atari[k], w = Math.abs(A[1].x - A[0].x) / 2 + .1; for (const q of A) { const at = (x, z) => [M.x + x * M.c + z * M.s, M.z - x * M.s + z * M.c]; // 背は歩ける坂、腹は壁
      for (let i = 0; i < q.se.length - 1; i++) { const [z0, y0] = q.se[i], [z1, y1] = q.se[i + 1], l = Math.abs(z1 - z0) / 2; if (l < .1 || y1 < -.5) continue; const [x, z] = at(q.x, (z0 + z1) / 2), f = z1 > z0; L.p.push({ x, z, w, l: l + .06, c: M.c, s: M.s, y0: M.y + (f ? y0 : y1), y1: M.y + (f ? y1 : y0) }); }
      const se = y => { for (let i = 0; i < q.se.length - 1; i++) if ((q.se[i][1] - y) * (q.se[i + 1][1] - y) <= 0) { const u = (y - q.se[i][1]) / (q.se[i + 1][1] - q.se[i][1] || 1); return q.se[i][0] + (q.se[i + 1][0] - q.se[i][0]) * u; } return null; };
      const top = q.se[q.se.length - 1][1]; for (let y = 0; y < top - 1; y += 3) { const zb = se(y + 1.5); let zf = -1e9; for (const [z, yy] of q.hara) if (Math.abs(yy - y - 1.5) < 2.2 && z < (zb ?? 0) + 40) zf = zf < -1e8 ? z : Math.min(zf, z); if (zb === null || zf < zb + .8) continue; const [x, z] = at(q.x, (zb + 1.2 + zf) / 2); L.c.push({ x, z, w, l: Math.max(.3, (zf - zb - 1.2) / 2), c: M.c, s: M.s, top: M.y + y + 3, bot: M.y + y, R2: (w + (zf - zb) / 2 + 2) ** 2 }); } } wall = kabe(M, L); };
  const kae = k => { S.k = k; sh.geometry = G[k]; kabe9(k); };
  Promise.all(DAN.map(n => katachi('nami', n))).then(L => { if (M.gone) return; J = L[0].j; G.push(...L.map(q => q.g)); sh = utsuwa(M, G[S.k], zai('salt', { ...FAR.nami.o, hone: 4 })); M.sh = sh; if (R9.done) { sh.visible = false; return; } kabe9(S.k); chikaku(M.site, 1); });
  M.close = () => { wall?.(); chikaku(M.site, 0); };
  const oya = i => C.foes.find(f => f.def?.site === M.site && f.def.kini === i), kikoe = { x: M.x, y: M.y + 12, z: M.z }, oto = (n, dB, r) => snd(n, kikoe, { dB, r, max: 260, ref: 26, pri: 9 });
  // 画に入っているか：頂の筋の五か所のうち二つ
  const mieru = () => { const c = C.R?.cam; if (!c) return true; c.updateMatrixWorld(); let n = 0; for (const u of [-.7, -.35, 0, .35, .7]) for (const y of [8, 24]) { a_.set(M.x + u * 40 * M.c, M.y + y, M.z - u * 40 * M.s).project(c); if (a_.z < 1 && Math.abs(a_.x) < .98 && Math.abs(a_.y) < 1.15) n++; } return n > 1; };
  const susumu = () => { const k = S.k + 1; if (k > N) return; kae(k); nt = X.T + K.yasumi; oto('world/rockfall', 14, .55); oto('amb/boom', 12, .8); oto('water/wave', 12, .6); C.shake(.8); for (let i = -4; i <= 4; i++) C.dust({ x: M.x + i * 9 * M.c + 26 * M.s, y: M.y + 1.5, z: M.z - i * 9 * M.s + 26 * M.c }, 16, 2.2);
    const lip = [24, 30, 38, 44][k], hi = [30, 23, 13, 0][k]; if (k === N) for (const b of X.B) { const z = lz(M, b.pos.x, b.pos.z), x = lx(M, b.pos.x, b.pos.z); if (Math.abs(x) < 38 && Math.abs(z - lip) < 4.5 && b.pos.y < M.y + 7) wound(b, b === C.P ? 58 : 170, 90, kikoe); }
    const f = oya(k); if (f && !f.dead) { const p = J.oya[k - 1], x = M.x + p[0] * M.c + 17 * M.s, z = M.z - p[0] * M.s + 17 * M.c; f.under = f.hid = 0; f.pos.set(x, W.raw(x, z), z); f.home && (f.home.x = x, f.home.z = z); f.aggro = 1; f.body.root.visible = true; C.dust(f.pos, 34, 1.6); sh.material.kini.uHo.value[k].makeScale(0, 0, 0); } };
  M.susumu = susumu; Object.defineProperty(M, 'dan', { get: () => S.k }); /* 波の段（三人の親が読む） */ M.mieru = mieru;
  M.update = dt => { if (!sh) for (let i = 1; i <= N; i++) { const f = oya(i); if (f && !f.dead && S.k < i) { f.under = f.hid = 1; f.aggro = 0; if (f.body?.root) f.body.root.visible = false; } } /* 波の形が届くまで、親は出さない */ if (!sh || R9.done) return; const P = C.P; let nokori = 0; for (let i = 1; i <= N; i++) { const f = oya(i); if (f && !f.dead) { nokori++; if (S.k < i) { f.under = f.hid = 1; f.aggro = 0; if (f.body?.root) f.body.root.visible = false; } } else if (S.k >= i) (S.sinda ??= {})[i] = 1; }
    // 三人が居なくなった：波が、本当に崩れる
    if (S.k >= N && S.sinda?.[1] && S.sinda[2] && S.sinda[3]) { if (!owari) { oto('amb/tide_rise', 14, .7); oto('world/rockfall', 14, .4); W.callSea?.(M.y + .5); } owari += dt; sh.position.y = -(owari ** 2) * 1.5; if (Math.random() < dt * 24) { const u = (Math.random() - .5) * 70, v = Math.random() * 50 - 14; C.splash({ x: M.x + u * M.c + v * M.s, y: M.y + .5, z: M.z - u * M.s + v * M.c }, 26, 3); } C.shake(.25); if (owari > 5.5) { R9.done = 1; keep(); wall?.(); wall = null; sh.visible = false; W.bury?.('kini_nami', M.x, M.z, 46, 1); } return; }
    if (S.k >= N || P.dead || dist(P, M.x, M.z) > K.miru) { off = -1; warn = 0; return; }
    const mi = mieru(); if (mi) { if (warn) { warn = 0; oto('water/wave', 4, .5); } off = -1; return; }
    if (off < 0) { const jibun = X.T - (C.cam?.man ?? -99) < K.muku || !!C.lock; off = jibun ? 0 : -2; } if (off === -2) { if (X.T - (C.cam?.man ?? -99) < .2) off = 0; return; } // カメラが勝手に向いた間は数えない。その後に人が棒を動かしたら、そこから
    if (X.T < nt) return; off += dt; if (off > K.hanare && !warn) { warn = X.T; oto('water/wave', 13, .45); oto('amb/tide_rise', 9, .8); } if (warn && X.T - warn > K.oto) { warn = 0; off = 0; susumu(); } };
}
