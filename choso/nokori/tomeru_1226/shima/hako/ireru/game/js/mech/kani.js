// ② 蟹の担ぐ棺（docs/39b）：遠くは、白布を被った丈の高い人が干潟を滑って行く。寄ると、布を立てた棺を、何百の蟹が横歩きで運んでいる
//  何の仕事＝沖の漁師。海へ送られるたび、蟹に浜へ運び戻される ／ 待つ＝海へ着くのを ／ 隙＝棺が海へ寄ると、戦いを置いて手を伸ばす ／ 終わらせる＝蓋に立って舵を取り、深さ60cmまで連れて行く
//  戦い：立つ位置で棺が曲がる（右に立てば右へ）。蟹を踏み散らすと、その側へ傾いて止まる。突っ込んで来る棺を岩へ当てても止まる
//  葬る：蟹が手を離し、棺が沖へ出る間に鎮めの一撃。力で倒しても、棺は蟹に担がれたまま、海の手前で必ず向きを変える
//  葬ると：棺が沖の瀬に残り、布が立ったまま光る・蟹が櫓の丘へ帰る・浜の道から、夜ごとの爪の音が消える
import { THREE, C, W, X, clamp, lerp, sm, wrap, PI, st, mem, keep, snd, note, struck, dist, rn, reseed, mat } from './base.js';
import { nori } from './nori.js';
import { kishi, riku } from './hozon.js';
import { matome, tooku } from './tooku.js';
import { hau } from './hau.js';
import { katachi, kai, zukin, shiro, L, H, haba, ANA } from './kani_kata.js';
import { MF, STF } from '../moves_foes.js';
import { pose, clip, ZERO } from '../char.js';
import { keep as nokori } from '../mure.js';
import { crust, recoil, stagger } from '../kara.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot;
export const ID = 'shima_kani';
/** 手の数。検査（tools/check_kani.mjs）も読む */
export const KZ = { yoru: 8, aruku: 1.35, noru: 1.75, mag: .62, moto: .10, totsu: 6.2, totsuM: 9, hanasu: .60, kashigu: 3.4, kui: 1.3, hanare: 34, n: 300 };

// ---------- 蟹：棺の座標での持ち場 ----------
function mochiba(n) {
  reseed(77.3); const S = []; for (let i = 0; i < n; i++) { const u = i / n; let x, z, k = 0; if (u < .16) { z = rn(-L, L) * .96; x = rn(-1, 1) * haba(z) * .9; } else if (u < .86) { const d = .02 + .80 * rn() ** 2.6, p = rn() * (4 * L + 3.4); if (p < 4 * L) { const s = p < 2 * L ? 1 : -1; z = (p % (2 * L)) - L; x = s * (haba(z) + d); } else { const e = p - 4 * L; const s = e < 1.7 ? 1 : -1; x = ((e % 1.7) - .85) * 1.1; z = s * (L + d); } } else { k = 1; x = rn(-1, 1) * (.5 + .9 * rn()); z = -L - .6 - 4.2 * rn() ** 1.6; } S.push({ x, z, k, s: rn(), f: 0, X: 0, Z: 0, y: 0, a: rn() < .5 ? 1 : -1, g: rn(0, 9), vx: 0, vz: 0, t: 0, n: 0 }); } return S;
}
let ZU = null; const near2 = (P, x, z) => hyp(P.x - x, P.z - z);

/** 仕掛け本体。d：michi 普段の道 [[x,z]…]（拠点から）／nagare 沖へ出る筋 [[[x,z]…]…]／oka 満ち潮で待つ所 [x,z,向き]／ase 葬った後の瀬 [x,z,向き]。どれも拠点からの相対 */
export function kanikan(M, d) {
  const sx = M.site.x, sz = M.site.z, w = p => [p[0] + sx, p[1] + sz, ...p.slice(2)], MI = d.michi.map(w), NA = d.nagare.map(l => l.map(w)), OKA = w(d.oka), S = st(M), KE = mem(M);
  const laid = () => (C.WHO?.st(ID) ?? 0) > 1; const K = M.K = { mode: 'iku', t: 0, s: 1, dir: 1, v: 0, va: 0, lift: .16, li: .16, tame: 0, kata: null, umi: 0, ake: 0, akeTo: 0, ban: 0, kizuku: 0, px: 0, rz: 0, vpx: 0, vrz: 0, hane: 0 };
  const body = new THREE.Group(); M.g.add(body); const F = katachi(M, body), TK = (matome(body, [F.nuno.q]), F.futa.forEach(g => matome(g)), tooku(body, { d: 55, cell: .22, nuki: [F.nuno.q] })), n = Math.round((d.n ?? KZ.n) * (C.R?.scale !== undefined && C.R.scale < .6 ? .5 : 1)), G = hau(M, { n, h: n < 200 ? .105 : .085 }), KA = mochiba(n); M.r = 6; M.busy = 0;
  // 立てる面：前の蓋（左右二枚。傾くと高さが違う）と、両脇の添え木
  const zc = (ANA[0] - L) / 2, lc = (ANA[0] + L) / 2, N = M.N = nori(M, { ita: [{ x: .46, z: zc, w: .47, l: lc, y: H + .055 }, { x: -.46, z: zc, w: .47, l: lc, y: H + .055 }, { x: 1.16, z: .1, w: .24, l: 2.1, y: .42 }, { x: -1.16, z: .1, w: .24, l: 2.1, y: .42 }, { x: 0, z: -L - .22, w: .75, l: .22, y: .42 }], kabe: [{ x: 0, z: (ANA[0] + ANA[1]) / 2, w: .92, l: .92, y: H + .05, h: 1.3 }], nuki: b => b === K.f });
  const start = laid() ? KE.ase ?? w(d.ase) : MI[0]; let x = start[0], z = start[1], a = laid() ? start[2] : Math.atan2(MI[1][0] - x, MI[1][1] - z); if (laid()) K.mode = 'ase'; K.s = 1; const gy = (x, z) => W.raw(x, z), depth = (x, z) => W.waterLevel(x, z) - W.raw(x, z);
  M.at = () => ({ x, z, a });
  KA.forEach(q => { q.X = x + rnd(-3, 3); q.Z = z + rnd(-3, 3); q.y = gy(q.X, q.Z); });
  const go = (m, o) => { K.mode = m; K.t = 0; Object.assign(K, o); }, P3 = () => ({ x, y: M.y + .6, z }), say = (n, o) => snd(n, P3(), { ref: 7, max: 70, ...o });
  const kachi = (k = 1) => { for (let i = 0; i < 3; i++) snd('step/salt', { x: x + rnd(-1.5, 1.5), y: M.y + .1, z: z + rnd(-1.5, 1.5) }, { dB: -9 + 6 * k, r: rnd(1.7, 2.6), ref: 5, max: 34, delay: i * rnd(.03, .09) }); };
  /** 蟹を散らす：棺の座標 (lx,lz) の周り r。その側へ傾いて止まる */
  const nige = (lx, lz, r) => { const c = Math.cos(a), s = Math.sin(a); let m = 0; for (const q of KA) { const D = hyp(q.x - lx, q.z - lz); if (D < r && q.f !== 1) { q.f = 1; q.t = rnd(1.0, 1.9); const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c, dx = q.X - wx, dz = q.Z - wz, l = hyp(dx, dz) || 1, sp = rnd(2.2, 4.2); q.vx = (dx / l + rnd(-.5, .5)) * sp; q.vz = (dz / l + rnd(-.5, .5)) * sp; m++; } } return m; };
  const chirasu = (lx, lz, r, why) => { const m = nige(lx, lz, r); if (why === 'korogari' && m < 7) return 0;
    if (K.mode === 'tataka' || K.mode === 'okiru') { go('katamu', { kr: clamp(lx / 1.1, -1, 1) * -.15, kp: clamp(lz / L, -1, 1) * .07, why }); K.v = 0; say('impact/wood_colossal', { dB: 3, r: .85 }); say('world/creak', { dB: 4, r: .7 }); C.shake?.(.28); C.dust?.({ x, y: M.y + .1, z }, 14, 1); const f = K.f; if (f && !f.dead && !/^kn_(crack|umi|lay|die)/.test(f.cn)) { f.comb = []; f.poise = f.pz; f.play('kn_katamu'); } } kachi(1.6); return m; };
  M.chirasu = chirasu;
  const nagareru = () => { let b = null, bs = 1e9; for (const L0 of NA) for (let i = 0; i < L0.length; i++) { const D = hyp(L0[i][0] - x, L0[i][1] - z) - (i === L0.length - 1 ? 0 : 0); if (D < bs) { bs = D; b = [L0, i]; } } K.na = b[0]; K.ni = b[1]; };
  /** いちばん近い海の向き（棺の漁師が手を伸ばす方） */
  const umi = () => { let b = null, bs = 1e9; for (const L0 of NA) for (const p of L0) { const D = hyp(p[0] - x, p[1] - z); if (D < bs) { bs = D; b = p; } } return { a: Math.atan2(b[0] - x, b[1] - z), D: bs }; };
  M.umi = umi; let ya = 0, kz = 0, tk = 0;
  M.update = dt => {
    const P = C.P, T = X.T, f = K.f = C.foes.find(q => q.kind === 'kani_hito') ?? null, D = near2(P.pos, x, z), nr = K.nr = !P.dead && !P.air ? N.noru(P) : null, lid = f && !f.dead, high = X.hi; K.t += dt; K.D = D; if (!P.dead && !P.inAir && !nr && D < 60 && riku(P.pos)) K.ki9 = [P.pos.x, P.pos.z]; if (nr) kishi(...(K.ki9 ?? MI[0])); M.TK = TK; TK(D, K.ake > .5 ? 1 : 0); let v0 = 0, va = 0, px = 0, rz = 0, lift = .16, tuku = 0; const m = K.mode, dep = depth(x, z);
    if (laid() && m !== 'ase' && m !== 'nagare') { go('ase'); const e = KE.ase ?? w(d.ase); [x, z, a] = e; N.ok = 0; }
    // ---- 進み方 ----
    if (m === 'iku' || m === 'machi') { // 普段：道を行き来する。端では一斉に止まり、向きを変える
      K.akeTo = 0; if (high) { go('oka'); } else if (m === 'machi') { const g = MI[K.s], b = Math.atan2(g[0] - x, g[1] - z), e = wrap(b - a), u = umi(); K.umi = K.hashi && K.t < 5.2 && u.D < 26 && f && !f.dead ? 1 : 0; K.akeTo = K.umi ? .30 : 0; if (K.t > (K.hashi ? 4.6 : 1.4)) { va = clamp(e * 1.6, -.62, .62); if (Math.abs(e) < .10) go('iku'); } }
      else { const g = MI[K.s], l = near2(g && { x: g[0], z: g[1] }, x, z); if (l < 1.2) { K.s += K.dir; if (K.s >= MI.length || K.s < 0) { K.dir *= -1; K.s += K.dir * 2; go('machi', { hashi: 1 }); kachi(1.2); } } else { const b = Math.atan2(g[0] - x, g[1] - z), e = wrap(b - a); va = clamp(e * 1.4, -.6, .6); v0 = KZ.aruku * clamp(1.25 - Math.abs(e), .1, 1); if ((K.ban -= dt) < 0) { K.ban = rnd(9, 17); if (Math.abs(e) < .3) { go('machi', { hashi: 0 }); K.t = .2; kachi(.9); } } } if (K.tomari > 2.5) { K.tomari = 0; K.dir *= -1; K.s = clamp(K.s + K.dir, 0, MI.length - 1); } }
      if (lid && !P.dead && D < KZ.yoru && !(C.mode && C.mode !== 'play') && !C.foes.some(o => o !== f && o.who && o.aggro && !o.dead && C.near(o, P) < 16)) { K.kizuku += dt; if (K.kizuku > .12) { go('okiru'); kachi(1.5); say('step/scuff', { dB: 4, r: .7 }); f.okiru?.(); M.woke = 1; } } else K.kizuku = 0;
    } else if (m === 'okiru') { K.akeTo = K.t > .55 ? 1 : 0; if (K.t > .5 && !K.oto1) { K.oto1 = 1; say('world/creak', { dB: 8, r: .62 }); say('foley/cloth_big', { dB: -2, r: .7, delay: .3 }); } if (!lid) go('iku'); else if (K.t > 2.3) { K.oto1 = 0; go('tataka', { sub: 'nerau', st: 0 }); } }
    else if (m === 'tataka') { K.akeTo = 1; if (!lid) { go('shizuka'); } else if (high) go('oka'); else if (P.dead || D > KZ.hanare) { K.ao = (K.ao ?? 0) + dt; if (K.ao > 3) { K.ao = 0; f.nemuru?.(); go('machi', { hashi: 0 }); } } else { K.ao = 0;
      if (nr && nr.y > .6) { // 乗っている：立つ所が舵。舳（相手の側）へ寄るほど速い。蟹は少しずつ浜へ戻そうとする
        K.sub = 'noru'; K.st = 0; const u = umi(), ho = u.a + PI; v0 = KZ.noru + .45 * clamp((nr.z + 1.5) / 1, -.7, 1); const kj = clamp(nr.x / .62, -1, 1); va = kj * Math.abs(kj) ** .35 * KZ.mag; rz = nr.x * .035; px = nr.z * .012; const mz = dep > .02; /* 波打ち際では、蟹が足を突っ張る：遅くなり、舳を浜へ返そうとする。立つ側を保たないと、向きが戻る */ if (mz) va += Math.sign(wrap(ho - a)) * .30 * clamp(Math.abs(wrap(ho - a)), 0, 1); else if (Math.abs(kj) < .35) va += clamp(wrap(ho - a), -1, 1) * KZ.moto; if (mz) { v0 = .42 + .18 * clamp((nr.z + 1.5) / 1, -.5, 1); if (!K.nure) { K.nure = 1; kachi(1.4); say('water/splash', { dB: 0, r: .8 }); } } else K.nure = 0;
        if (dep > KZ.hanasu) hanasu(); }
      else totsu(dt, f, D, P); [v0, va, px, rz, lift] = K.out ?? [v0, va, px, rz, lift]; K.out = null; } }
    else if (m === 'katamu') { const u = K.t / KZ.kashigu; rz = K.kr * (u < .75 ? 1 : 1 - sm((u - .75) * 4)); px = K.kp * (u < .75 ? 1 : 1 - sm((u - .75) * 4)); lift = u < .72 ? .02 : .02 + .14 * sm((u - .72) / .28); if (u >= 1) go(lid ? 'tataka' : 'shizuka', { sub: 'nerau', st: 0 }); }
    else if (m === 'shizuka') { // 力で倒した後：蟹は、蓋の開いたまま担いで行く。海の手前で、必ず向きを変える
      if (K.t > 4.5) { K.akeTo = 0; if (K.t > 6.5) { let b = 0, bs = 1e9; MI.forEach((p, i) => { const l = near2({ x: p[0], z: p[1] }, x, z); if (l < bs) { bs = l; b = i; } }); K.s = b; go('machi', { hashi: 0 }); } } }
    else if (m === 'oka') { // 満ち潮：棺は浮いて丘の裾へ寄せられ、蟹が輪になって待つ
      K.akeTo = 0; if (f?.aggro) f.nemuru?.(); if (!high && W.tide < .2) { go('machi', { hashi: 0 }); K.s = clamp(K.s, 0, MI.length - 1); } else { const l = near2({ x: OKA[0], z: OKA[1] }, x, z); if (l > 1) { const e = wrap(Math.atan2(OKA[0] - x, OKA[1] - z) - a); va = clamp(e * 2, -1, 1); v0 = 3.6 * clamp(1.2 - Math.abs(e), .15, 1); K.wa = 0; } else { va = clamp(wrap(OKA[2] - a), -.5, .5); K.wa = 1; } } }
    else if (m === 'nagare') { // 蟹が手を離した。棺は潮に乗って沖へ
      const e = K.na.length - 1, g = K.na[K.ni], l = near2({ x: g[0], z: g[1] }, x, z); if (l < 2.2 && K.ni < e) K.ni++; const G2 = K.na[K.ni], owari = K.ni === e && near2({ x: G2[0], z: G2[1] }, x, z) < 1.4, e2 = wrap(Math.atan2(G2[0] - x, G2[1] - z) - a); va = clamp(e2 * .8, -.34, .34); v0 = owari ? 0 : (f && !f.dead ? .85 : 1.5) * clamp(1.3 - Math.abs(e2), .25, 1); tuku = 1; lift = 0; if (laid() && !KE.ase && owari) { KE.ase = [x, z, a]; keep(); go('ase'); } if (!laid() && !lid && K.t > 14 || !laid() && K.t > 75) { go('kaeru'); f?.nemuru?.(); } }
    else if (m === 'kaeru') { K.akeTo = 0; let b = MI[0], bs = 1e9; for (const p of MI) { const l = near2({ x: p[0], z: p[1] }, x, z); if (l < bs) { bs = l; b = p; } } const e = wrap(Math.atan2(b[0] - x, b[1] - z) - a); va = clamp(e, -.7, .7); v0 = 1.5 * clamp(1.25 - Math.abs(e), .1, 1); if (bs < 1.5 || high) go('machi', { hashi: 0 }); }
    else if (m === 'ase') { tuku = 1; lift = 0; K.akeTo = 0; }
    // ---- 動かす ----
    K.v += (v0 - K.v) * Math.min(1, dt * (v0 > K.v ? K.sub === 'totsu' ? 9 : 2.6 : 5)); K.va += (va - K.va) * Math.min(1, dt * 5); a = wrap(a + K.va * dt); let dx = Math.sin(a) * K.v * dt, dz = Math.cos(a) * K.v * dt, k = 1; if (K.v > .02 && !(m === 'nagare' || m === 'oka' || m === 'kaeru' && dep > .3)) { const q = N.susumu(dx, dz); dx = q.x; dz = q.z; a = wrap(a + q.a); k = q.k; K.tomari = k < .35 ? (K.tomari ?? 0) + dt : 0; if (m === 'tataka' && K.sub === 'totsu' && k < .45 && K.v > 3 && K.st > .12) { chirasu(0, L, 1.5, 'iwa'); say('impact/slam', { dB: 5, r: .8 }); C.shake?.(.5); } } x += dx; z += dz;
    { const s = Math.sin(a), c = Math.cos(a), ha = gy(x + s * 1.7, z + c * 1.7), hb = gy(x - s * 1.7, z - c * 1.7), hc = gy(x + c * .7, z - s * .7), he = gy(x - c * .7, z + s * .7), g = Math.max((ha + hb) / 2, (hc + he) / 2, gy(x, z) - .05), wl = W.waterLevel(x, z), uku = tuku || m === 'oka' && wl - g > .5, bob = Math.sin(T * 1.1) * .035; K.li += (lift - K.li) * Math.min(1, dt * 9); const y = Math.max(g + K.li, uku ? wl - .27 + bob : -99); if (uku) { px += .018 * Math.sin(T * .9 + 1); rz += .022 * Math.sin(T * .73); } else { px += Math.atan2(hb - ha, 3.4); rz += Math.atan2(hc - he, 1.4); }
      const sp = (q, vq, to) => { const V = K[vq] + ((to - K[q]) * 90 - K[vq] * 13) * dt; K[vq] = V; K[q] += V * dt; }; sp('px', 'vpx', px); sp('rz', 'vrz', rz); if (!K.y0) { K.y0 = 1; K.yy = y; } K.yy += (y - K.yy) * Math.min(1, dt * (uku ? 2.2 : 12)); const j = m !== 'nagare' && m !== 'ase' && K.v > .2 ? .010 * Math.sin(T * 13) + .006 * Math.sin(T * 21) : 0; N.oku(x, K.yy + j, z, a, K.px, K.rz); }
    // 棺が上へ来た時は、下に閉じ込めず、蓋へ掬い上げる
    if (!P.dead && !P.air && !nr) { const c = Math.cos(a), s = Math.sin(a), X0 = P.pos.x - x, Z0 = P.pos.z - z, lx = X0 * c - Z0 * s, lz = X0 * s + Z0 * c, top = M.y + H + .055; if (Math.abs(lx) < .86 && lz > -L + .1 && lz < ANA[0] - .1 && P.pos.y < top - .3 && P.pos.y > top - 2.2) { P.pos.y = top; P.yv = 0; P.fy = undefined; P.inAir = 0; } }
    // 棺に当たった敵は、脇へ押される
    if (K.v > .5) for (const b of X.B) if (b !== P && b !== f && !b.air && !b.boss) { const q = near2(b.pos, x, z); if (q < 2.9) { const c = Math.cos(a), s = Math.sin(a), X0 = b.pos.x - x, Z0 = b.pos.z - z, lx = X0 * c - Z0 * s, lz = X0 * s + Z0 * c; if (Math.abs(lx) < 1.35 && Math.abs(lz) < L + .4 && b.pos.y - M.y < .5) { const u = Math.sign(lx || 1) * 2.6 * dt; W.move(b.pos, c * u, -s * u, b.r ?? .36); if (K.v > 4 && !(b.ki9 > T)) { b.ki9 = T + 2; C.push?.(b, Math.atan2(c * Math.sign(lx || 1), -s * Math.sign(lx || 1)), 1.6); b.play?.('s_hurt'); } } } }
    // ---- 蓋・布 ----
    { K.ake += (K.akeTo - K.ake) * Math.min(1, dt * (K.akeTo > K.ake ? 3.2 : 4)); if (K.akeTo === 1 && K.ake > .93 && !K.hiraki) { K.hiraki = 1; say('impact/wood_great', { dB: 1, r: .7 }); } if (K.akeTo < .5) K.hiraki = 0; const te = K.akeTo && K.akeTo < 1 ? .02 * Math.sin(T * 9) : 0; F.futa[0].rotation.z = sm(K.ake) * 3.62 + te; K.ak1 = (K.ak1 ?? 0) + ((K.akeTo === 1 ? 1 : 0) - (K.ak1 ?? 0)) * Math.min(1, dt * 3.4); F.futa[1].rotation.z = -sm(K.ak1) * 3.62; }
    if (F.nuno) { const c = Math.cos(a), s = Math.sin(a), V = F.nuno.u.uKa.value, wx = .34 + .16 * Math.sin(T * .37), wz = .12, vx = Math.sin(a) * K.v, vz = Math.cos(a) * K.v, ax = wx - vx * .26, az = wz - vz * .26, tx = ax * c - az * s, tz = ax * s + az * c, r = Math.min(1, dt * 2.6); V.x += (clamp(tx, -.9, .9) - V.x) * r; V.y += (clamp(tz, -.9, .9) - V.y) * r; const hi = laid() ? .55 + .12 * Math.sin(T * 1.3) : 0, U = F.nuno.u.uHi; U.value += (hi - U.value) * Math.min(1, dt * .5); }
    // ---- 踏み散らす：低い刃・転がり・飛び降り ----
    if (!P.dead && (m === 'tataka' || m === 'okiru') && D < 6 && (tk -= dt) <= 0) { const c = Math.cos(a), s = Math.sin(a), lo = (wx, wz) => { const X0 = wx - x, Z0 = wz - z; return [X0 * c - Z0 * s, X0 * s + Z0 * c]; }; for (let i = 0; i < X.nh; i++) { const h = X.hit[i]; if (h.who !== P) continue; const lo1 = h.by < h.ay, tx = lo1 ? h.bx : h.ax, ty = Math.min(h.ay, h.by), tz = lo1 ? h.bz : h.az; if (ty > M.y + H + .1) continue; const [lx, lz] = lo(tx, tz); if (Math.abs(lx) < 1.9 && Math.abs(lz) < L + .9 && !(nr && nr.y > .6)) { if (h.id === K.hid) continue; K.hid = h.id; const sd = Math.abs(lz) > L - .5 ? 2 * Math.sign(lz) : Math.sign(lx), futa = K.fumi === sd && T - K.fumiT < 3; K.fumi = futa ? 0 : sd; K.fumiT = T; if (futa) { if (chirasu(clamp(lx, -1.1, 1.1), clamp(lz, -L, L), 1.5, 'ken')) { tk = 1.2; break; } } else { /* 一太刀目：その足もとが散って、棺が少し沈む */ nige(clamp(lx, -1.2, 1.2), clamp(lz, -L - .3, L + .3), .85); K.vrz -= Math.sign(lx) * .55; K.v *= .4; kachi(1.3); break; } } }
      if (tk <= 0 && /^(roll|back)$/.test(P.cn) && !nr) { const [lx, lz] = lo(P.pos.x, P.pos.z); if (Math.abs(lx) < 1.75 && Math.abs(lz) < L + .7 && chirasu(clamp(lx, -1.1, 1.1), clamp(lz, -L, L), 1.35, 'korogari')) tk = 1.2; } }
    kani(dt, D, m); M.hz = K.v; if (K.v > .3 && D < 34 && (kz -= dt * (.6 + K.v)) < 0) { kz = .30; snd('step/salt', { x: x + rnd(-1, 1), y: M.y, z: z + rnd(-2, 2) }, { dB: -13 + Math.min(6, K.v), r: rnd(1.9, 2.8), ref: 4, max: 32 }); if (rn() < .35) snd('step/wet', P3(), { dB: -12, r: 1.4, ref: 4, max: 30 }); }
  };
  // 突っ込み：狙う → 鋏を上げて鳴らす（0.95秒。向きは残り0.28秒で止まる）→ 走る → 息をつく
  function totsu(dt, f, D, P) {
    K.st += dt; const b = Math.atan2(P.pos.x - x, P.pos.z - z), e = wrap(b - a); let v0 = 0, va = 0, px = 0, lift = .16; if (K.sub === 'noru') { K.sub = 'yasumu'; K.st = .5; }
    if (K.sub === 'nerau') { const lost = D > 13, wide = Math.abs(e) > .9; { const w = D < 4.5 ? .72 : 1.25; va = clamp(e * 2.2, -w, w); } /* 近い相手へは、ゆっくりしか向けない：脇へ回って乗り込める */ v0 = lost ? 2.6 : D < 5.4 && !wide ? -1.5 : D < 6 ? .3 : 1.5; K.tame = 0; if (K.st > .9 && Math.abs(e) < .16 && D < 11 && D > 4.9 || K.st > 6 && D < 12 && D > 4) { K.sub = 'kamae'; K.st = 0; kachi(2); say('breath/in_hard', { dB: 2, r: .8 }); } }
    else if (K.sub === 'kamae') { K.tame = Math.min(1, K.tame + dt * 4); if (K.st < .67) va = clamp(e * 3, -.9, .9); px = -.075 * sm(K.st / .5); if (K.st > .3 && !K.k2) { K.k2 = 1; kachi(2.2); } if (K.st >= .95) { K.k2 = 0; K.sub = 'totsu'; K.st = 0; K.run = 0; K.hit = 0; K.lim = clamp(D + 3.6, 6, KZ.totsuM + 2); say('water/wave', { dB: 3, r: 1.2 }); } }
    else if (K.sub === 'totsu') { v0 = KZ.totsu; px = .03; K.run += K.v * dt; K.tame = .6; if (!K.hit && !P.dead) { const c = Math.cos(a), s = Math.sin(a), X0 = P.pos.x - x, Z0 = P.pos.z - z, lx = X0 * c - Z0 * s, lz = X0 * s + Z0 * c; if (lz > 1.2 && lz < L + .62 && Math.abs(lx) < 1.12 + P.r * .5 && P.pos.y - M.y < .75) { K.hit = 1; const r = C.hurtMe(17 * (f.dmg ?? 1), 62, { x: x - s * 2, y: M.y, z: z - c * 2 }, 1); if (r) C.shake?.(.4); } } if (K.run > K.lim) { K.sub = 'yasumu'; K.st = 0; } }
    else { K.tame = Math.max(0, K.tame - dt * 2); lift = K.st < 1.3 ? .07 : .16; v0 = .15; if (K.st > (f.bare ? 1.3 : 1.7)) { K.sub = 'nerau'; K.st = 0; } }
    K.out = [v0, va, px, 0, lift];
  }
  function hanasu() { nagareru(); go('nagare'); say('water/plunge', { dB: 6, r: .8 }); say('water/splash', { dB: 5 }); C.splash?.({ x, y: W.waterLevel(x, z), z }, 34, 1.6); for (const q of KA) { q.f = 1; q.t = rnd(1.5, 3.5); const b = umi().a + PI + rnd(-1, 1), s = rnd(1.6, 3.4); q.vx = Math.sin(b) * s; q.vz = Math.cos(b) * s; } K.f?.umi?.(); }
  M.hanasu = hanasu;
  // ---------- 蟹の足並み ----------
  let fr = 0; const oka = d.oka2 ? w(d.oka2) : OKA;
  function kani(dt, D, m) {
    const c = Math.cos(a), s = Math.sin(a), far = D > 46, cnt = far ? Math.round(n * .7) : n, away = m === 'nagare' || m === 'ase', gone = m === 'ase', T = X.T; fr++; if (D > 170) { G.nagasu(0, 1); return; }
    const wa = K.wa && m === 'oka';
    for (let i = 0; i < cnt; i++) { const q = KA[i]; let tx, tz, sp = 3.4, face = null; if (q.f === 1) { q.t -= dt; const e = Math.exp(-dt * 1.1); q.vx *= e; q.vz *= e; if (q.t <= 0) q.f = 0; }
      if (away) { const an = i * 2.399, r = 1.2 + 4.2 * Math.sqrt(i / n); tx = (gone ? oka[0] : K.f && !K.f.dead ? q.hx ??= q.X + rnd(-6, 6) : oka[0]) + Math.cos(an) * (gone || !K.f || K.f.dead ? r : 0); tz = (gone ? oka[1] : K.f && !K.f.dead ? q.hz ??= q.Z + rnd(-6, 6) : oka[1]) + Math.sin(an) * (gone || !K.f || K.f.dead ? r : 0); sp = 1.1 + q.s; if (gone && !q.on) { q.on = 1; q.X = tx; q.Z = tz; } }
      else if (wa) { const an = i / cnt * PI * 2 * 3 + T * .05, r = 3.2 + (i % 3) * .34 + .2 * q.s; tx = x + Math.cos(an) * r; tz = z + Math.sin(an) * r; sp = 1.6; face = Math.atan2(x - tx, z - tz); q.hx = undefined; q.hz = undefined; }
      else { q.hx = undefined; q.hz = undefined; let ox = q.x, oz = q.z; if (q.k) { ox += .25 * Math.sin(T * .8 + q.s * 40); oz += .5 * Math.sin(T * .5 + q.s * 70); } tx = x + ox * c + oz * s; tz = z - ox * s + oz * c; sp = Math.max(3.4, K.v * 1.5 + 1); }
      let vx, vz; if (q.f === 1) { vx = q.vx; vz = q.vz; } else { const ex = tx - q.X, ez = tz - q.Z, l = hyp(ex, ez), u = Math.min(sp, l * (q.k ? 2.2 : 9)); vx = l > .01 ? ex / l * u : 0; vz = l > .01 ? ez / l * u : 0; } q.X += vx * dt; q.Z += vz * dt; const V = hyp(vx, vz); if ((i + fr) % 4 === 0 || !q.n) { q.n = 1; q.yt = W.raw(q.X, q.Z); if (q.y < q.yt - 1) q.y = q.yt; } q.y += ((q.yt ?? q.y) - q.y) * Math.min(1, dt * 10);
      // 横歩き：体の横（±x）を進む向きへ
      if (V > .12) { const b = Math.atan2(vx, vz) + q.a * PI / 2, e = wrap(b - (q.w ?? b)); q.w = wrap((q.w ?? b) + e * Math.min(1, dt * 10)); q.g += V * dt * 17 * q.a; } else if (face !== null) q.w = wrap((q.w ?? face) + wrap(face - (q.w ?? face)) * Math.min(1, dt * 3)); else if (K.tame > .1) { const b = Math.atan2(C.P.pos.x - q.X, C.P.pos.z - q.Z); q.w = wrap((q.w ?? b) + wrap(b - (q.w ?? b)) * Math.min(1, dt * 8)); }
      const up = Math.max(K.tame * (.55 + .45 * Math.sin(T * 15 + q.s * 50)), wa ? .4 + .4 * Math.sin(T * 1.2 + q.s * 20) : 0, q.f === 1 ? .7 : 0); G.set(i, q.X, q.y - .005, q.Z, q.w ?? 0, q.g + (V < .12 ? Math.sin(T * 2 + q.s * 60) * .25 : 0), up, K.li < .05 && !away && !q.k ? .5 : 0); }
    G.nagasu(cnt, far);
  }
  M.close = () => { G.close(); if (K.f) K.f.K9 = null; };
  M.uses = null; HONTAI = M;
}
let HONTAI = null; export const hontai = () => HONTAI && !HONTAI.gone ? HONTAI : null;

// ==================== 棺の漁師 ====================
// 膝を折って棺の底に座り、腰から上だけが縁の上に出る
const s = STF.kani_hito = pose(ZERO, { hy: -.47, hz: 0, yaw: -.12, tw: -.05, ln: .12, R: [-.25, -.14, .30], B: [.42, .30, .86], L: [.20, -.10, .40], two: .85, fL: [.15, .02, -.30, 1.25], fR: [-.15, .02, -.30, 1.25], hp: .06 });
const r_ = t => ({ t, yaw: -.12, tw: -.05, ln: .12, sd: 0, hy: -.47, hz: 0, R: [-.25, -.14, .30], B: [.42, .30, .86], L: [.20, -.10, .40], two: .85, hh: 0, hp: .06, fL: [.15, .02, -.30, 1.25], fR: [-.15, .02, -.30, 1.25] });
Object.assign(MF, {
  // 蓋の下から手だけが出て、海を探る
  kn_te: clip(s, [{ t: .5, hy: -.72, hz: -.30, ln: -1.05, two: 0, R: [-.20, -.30, .10], B: [0, .2, 1], L: [.16, .30, .52], hp: .2, e: 'io' }, { t: 2.1, L: [.10, .42, .56], tw: .18, e: 'io' }, { t: 3.6, L: [.22, .44, .52], tw: -.02, e: 'io' }, { t: 4.8, L: [.16, .10, .40], e: 'in' }], { hold: 1, len: 99 }),
  kn_ne: clip(s, [{ t: .4, hy: -.76, hz: -.34, ln: -1.35, two: 0, R: [-.18, -.30, .16], B: [0, -.1, 1], L: [.18, -.30, .16], hp: .1 }], { hold: 1, len: 99 }),
  // 起き上がる：上体だけが、折れたように真っすぐ起きる
  kn_okiru: clip(s, [{ t: .55, hy: -.74, hz: -.32, ln: -1.25, two: 0, R: [-.18, -.28, .20], L: [.18, -.28, .20] }, { t: 1.20, hy: -.52, hz: -.05, ln: .30, R: [-.30, -.34, .30], L: [.42, -.38, .26], hp: .55, e: 'io' }, { t: 1.60, ln: .20, hp: -.18, e: 'out' }, r_(2.2)], {}),
  // 打ち下ろし：立っている側の舷へ、縦に。横へ一歩で外れる（一歩が、そのまま舵になる）
  kn_uchi: clip(s, [{ t: .60, yaw: -.30, tw: -.20, ln: -.18, hy: -.40, R: [-.14, .56, .02], B: [0, .92, -.38], hh: .2, hp: -.1, e: 'out' }, { t: .92, ln: -.26, R: [-.14, .60, -.02], e: 'lin' }, { t: 1.03, yaw: .0, tw: .0, ln: .26, hz: .08, R: [-.03, .40, .46], B: [0, .52, .85], hh: 0, e: 'q' }, { t: 1.15, ln: .44, hz: .14, hy: -.42, R: [-.02, .22, .58], B: [0, .10, .995], e: 'lin' }, { t: 1.75, ln: .46 }, r_(2.45)], { hit: [1.00, 1.19, 16, 40], track: .78, voice: .18, dir: 'v', nowall: 1 }),
  // 払い：舷の外まで届く横の一振り。舳まで下がるか、受ける
  kn_harai: clip(s, [{ t: .58, yaw: -.62, tw: -.70, ln: .06, hy: -.40, R: [-.44, .26, -.04], B: [-.86, .26, -.46], hh: .8, e: 'out' }, { t: .86, tw: -.80, e: 'lin' }, { t: 1.00, yaw: -.05, tw: -.05, ln: .14, hz: .10, R: [-.10, .24, .56], B: [-.25, .14, .96], hh: .1, e: 'q' }, { t: 1.14, yaw: .45, tw: .55, R: [.26, .22, .42], B: [.95, .14, .30], hh: -.3, e: 'lin' }, { t: 1.70, tw: .62 }, r_(2.4)], { hit: [.94, 1.16, 12, 34], track: .72, voice: .18, parry: 1, nowall: 1 }),
  // 突き：舳へ下がった相手へ、柄の端まで持ち替えて
  kn_tsuki: clip(s, [{ t: .55, yaw: -.60, tw: -.40, ln: .02, hy: -.42, R: [-.30, .24, -.22], B: [.28, .10, .95], hh: .55, e: 'out' }, { t: .84, tw: -.48, R: [-.30, .25, -.28], e: 'lin' }, { t: .96, yaw: .05, tw: .20, ln: .30, hz: .20, R: [-.03, .30, .66], B: [.0, .16, .99], hh: 0, two: .4, e: 'q' }, { t: 1.55 }, r_(2.2)], { hit: [.90, 1.04, 15, 30], track: .68, voice: .16, parry: 1, nowall: 1 }),
  kn_hurt: clip(s, [{ t: .07, ln: -.22, tw: .40, sd: .16, hh: .3, two: .3, R: [-.42, -.10, .10], e: 'out' }, r_(.55)], { uke: 1 }),
  // 棺が傾いた：櫂を縁に突いて、体が流れる
  kn_katamu: clip(s, [{ t: .22, ln: .62, sd: .34, tw: .30, hy: -.54, two: 0, R: [-.46, -.30, .30], B: [-.4, -.5, .75], L: [.46, -.42, .22], hp: .35, e: 'out' }, { t: 2.30, ln: .66, sd: .30, e: 'io' }, r_(3.1)], { open: [.18, 2.45] }),
  // 人が出る：濡れた手で、顔の塩を拭う
  kn_crack: clip(s, [{ t: .30, ln: .46, hp: .45, two: 0, R: [-.10, .12, .24], B: [-.3, .9, .2], L: [.10, .16, .24], e: 'out' }, { t: 1.0, ln: .40, L: [.16, .20, .26], tw: .1 }, { t: 1.45, ln: .06, hp: -.10, L: [.34, -.20, .30], e: 'io' }, r_(2.0)], { crack: .85 }),
  // 海へ手を伸ばす：櫂を置き、体ごと海の方へ
  kn_umi: clip(s, [{ t: .8, yaw: 0, tw: .30, ln: .28, hy: -.40, two: 0, R: [-.34, -.44, .22], B: [-.2, -.55, .8], L: [.10, .10, .56], hp: -.22, e: 'io' }, { t: 2.4, ln: .40, hz: .06, L: [.06, .20, .60], tw: .42, e: 'io' }, { t: 4.2, ln: .34, L: [.14, .14, .58], e: 'io' }], { hold: 1, len: 99 }),
  kn_te1: clip(s, [{ t: .35, tw: .28, ln: .22, two: 0, R: [-.32, -.40, .22], B: [-.2, -.4, .9], L: [.10, .12, .54], hp: -.15, e: 'out' }, { t: 1.25, L: [.06, .20, .58], e: 'io' }, r_(1.9)], { look: [.25, 1.45], open: [.25, 1.45] }),
  kn_die: clip(s, [{ t: .16, ln: -.35, tw: .4, two: 0, hp: -.4, R: [-.46, -.2, .1], e: 'out' }, { t: .85, ln: 1.05, hy: -.50, sd: .3, tw: .1, R: [-.30, -.62, .34], B: [0, -.8, .6], L: [.34, -.56, .40], hp: .5, e: 'in' }, { t: 1.2, ln: 1.10 }], { hold: 1, len: 99 }),
  kn_lay: clip(s, [{ t: 1.0, two: 0, ln: .10, tw: .1, R: [-.22, -.40, .22], B: [0, -.7, .7], L: [.10, .10, .50], hp: -.12, e: 'io' }, { t: 2.2, L: [.18, -.24, .32], R: [-.16, -.26, .30], ln: .04, hp: .30, e: 'io' }, { t: 4.4, hy: -.74, hz: -.30, ln: -1.20, L: [.10, -.12, .20], R: [-.08, -.10, .20], hp: .1, e: 'io' }], { hold: 1, len: 99 }) });

export function install(E) {
  const { FOES, spawn, strap } = E;
  FOES.kani_hito = { mesh8: 'ryoshi', state: 'candidate',
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'kani_hito', mesh: 'ryoshi', sc: 1, r: .40, h: 1.32, hp: 220, pz: 60, echo: 150, tough: 1, step: 0, br: 1.1, clips: { hurt: 'kn_hurt', stag: 'kn_katamu', die: 'kn_die' } }); f.st = STF.kani_hito; f.buf.set(f.st); f.from.set(f.st); f.tr = 3.4; f.air = 1; f.mass = 9; f.view = 0; f.vo = 1.02; f.cd = 1; f.rel = 0; f.sz = null; 
      strap(f, [kai(), mat('plank')], [], 2.30); f.shell = new Set([3, 2, 1]); { const m = f.zukin9 = new THREE.Mesh(ZU ??= zukin(), shiro()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; f.body.b.head.add(m); } f.play('kn_ne');
      { const ap = f.body.apply.bind(f.body), B = f.body, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); B.apply = (p, pos, face) => { const N = hontai()?.N; if (N) { oku(f, N); face = f.face; } ap(p, pos, face); if (!N) return; const u = N.a - face, c = Math.cos(u), s = Math.sin(u), px = N.px * c + N.rz * s, rz = N.rz * c - N.px * s; B.root.quaternion.setFromEuler(e.set(px, face, rz)); B.root.updateMatrixWorld(true); B.weapon?.getWorldPosition(B.grip); B.tip.set(0, B.wlen, 0).applyMatrix4(B.weapon.matrixWorld); B.mid.set(0, B.wlen * .45, 0).applyMatrix4(B.weapon.matrixWorld); }; }
      const h0 = f.onHit; f.onHit = h => { const K = hontai()?.K; if (f.kui9 > ctx.T) f.yowa9 = 1; /* 食い込んだ所を打たれると、櫂を取り落としかけ、次の一手は弱い払いになる */ if (K && (K.mode === 'iku' || K.mode === 'machi')) return { ...h, dm: 0, ps: 0, blocked: 1 }; /* 閉じた蓋の上からは斬れない */ return nokori(f, crust(f, h0 ? h0(h) : h, ctx, f.cn === 'kn_te1' || f.cn === 'kn_umi' || f.cn === 'kn_katamu' || f.kui9 > ctx.T)); };
      const pl = f.play; f.play = (c, b) => { if (f.laid && (c === 's_die' || c === 'b_die' || c === 'kn_die')) return pl('kn_lay', b); if (c === 's_hurt' && f.cn === 'kn_umi') return; return pl(c, b); }; stagger(f, ctx);
      f.okiru = () => { f.aggro = 1; f.rel = 0; f.play('kn_okiru', .1); }; f.nemuru = () => { f.aggro = 0; f.open = f.hush = 0; f.comb = []; f.play('kn_ne', .5); if (!f.bare) f.hp = f.max; }; f.umi = () => { if (f.dead) return; if (!f.bare) dete(f, ctx); f.comb = []; f.play('kn_umi', .4); };
      return f;
    }, ai };
  const oku = (f, N) => { const c = Math.cos(N.a), s = Math.sin(N.a), zz = (ANA[0] + ANA[1]) / 2 - .02; f.pos.set(N.x + zz * s, N.y + .17, N.z + zz * c); f.face = wrap(N.a + f.rel); };
  const dete = (f, ctx) => { if (f.bare) return; f.bare = 1; ctx.WHO?.know(f.who.id); const p = f.body.wp('head', v()); ctx.A.play?.('world/salt_spike', { p, dB: -3, r: 1.0 }); ctx.A.play?.('breath/gasp', { p, dB: 1, r: f.vo }); { const m = f.zukin9; if (m) { f.zukin9 = null; m.updateMatrixWorld(true); const q = new THREE.Mesh(m.geometry, m.material); m.matrixWorld.decompose(q.position, q.quaternion, q.scale); q.castShadow = true; q.kari = 1; ctx.R.scene.add(q); m.removeFromParent(); HAHEN.push({ m: q, t: 9, v: v(rnd(-.4, .4), .8, -.6) }); } } for (const n of f.shell) { const m = f.body.shed?.('crust_' + n); if (m) { const b = { m, t: 6, v: v(rnd(-1, 1), rnd(1, 2), rnd(-1, 1)) }; HAHEN.push(b); } } f.shell.clear(); for (let i = 0; i < 34; i++) ctx.FX.add(f.body.wp(i % 3 ? 'head' : 'chest', v()), { x: rnd(-1.3, 1.3), y: rnd(-.2, 2), z: rnd(-1.3, 1.3) }, [.66, .64, .59, .8], rnd(.008, .026), rnd(.5, 1.1), -6); };
  function ai(f, dt, ctx) {
    const M = hontai(), { P, T, near } = ctx; if (!M) { f.body.root.visible = false; f.hid = true; return; } const K = M.K, N = M.N, T9 = 0; const D = Math.hypot(P.pos.x - N.x, P.pos.z - N.z); oku(f, N); f.home.copy(f.pos); f.yv = 0; const deru = K.ake > .08 || K.mode === 'nagare'; f.hid = !deru; f.body.root.visible = deru && D < 90; f.body.mesh.castShadow = D < 34; f.hush = 0; recoil(f, ctx);
    if (!deru) { f.aggro = 0; f.anim(0); return; }
    const dp = near(f, P), onb = K.nr && K.nr.y > .6, up = K.mode === 'tataka' || K.mode === 'nagare', U = M.umi(); let want = 0, cl = f.c; f.aggro = up || K.mode === 'katamu' || K.mode === 'okiru' ? 1 : 0;
    if (K.umi && f.cn !== 'kn_te') f.play('kn_te', .4); else if (!K.umi && f.cn === 'kn_te') f.play('kn_ne', .5);
    if (K.mode === 'nagare') { want = wrap(U.a - N.a); const na = K.na?.[K.na.length - 1]; if (na) want = wrap(Math.atan2(na[0] - N.x, na[1] - N.z) - N.a); if (!f.c && !f.dead) f.play('kn_umi', .4); if (f.cn === 'kn_umi' && f.bare && f.t > .5) f.hush = 1; }
    else if (up) want = wrap(ctx.angTo(f, P) - N.a);
    // 人が出る：半分まで斬られた時
    if (up && !f.bare && f.hp <= f.max * .52 && f.cn !== 'kn_crack' && !(cl?.hit && f.t < cl.hit[1])) { f.comb = []; f.play('kn_crack'); cl = f.c; } if (f.cn === 'kn_crack' && f.t > MF.kn_crack.crack && !f.fl.k) { f.fl.k = 1; dete(f, ctx); }
    if (K.mode === 'tataka' && !f.c && !P.dead) { f.cd -= dt;
      // 海が近く、舳が海を向くと、手が海へ出る（前半から見せる手がかり）
      if (onb && U.D < 16 && Math.abs(wrap(U.a - N.a)) < .7 && T - (f.teT ?? -9) > 7) { f.teT = T; f.play('kn_te1', .2); f.cd = 1.2; }
      else if (f.cd <= 0) { const ok = Math.abs(wrap(want - f.rel)) < .5; if (onb && ok) { const yw = f.yowa9; f.yowa9 = 0; f.play(yw ? 'kn_harai' : K.nr.z < -1.45 ? 'kn_tsuki' : Math.random() < (f.bare ? .45 : .62) ? 'kn_uchi' : 'kn_harai'); f.cd = (f.bare ? rnd(2.6, 3.6) : rnd(1.7, 2.6)) * (K.nure ? .6 : 1) + (yw ? .7 : 0); } else if (!onb && ok && dp < 2.95 && (K.sub === 'nerau' && K.st > .4 || K.sub === 'yasumu' && K.st > 1.1)) { f.play('kn_harai'); f.cd = rnd(1.4, 2.4); } } }
    if (f.cn === 'kn_te1') want = wrap(U.a - N.a);
    const tr = !f.c || f.t < (f.c.track ?? 0) || f.cn === 'kn_te1' || f.cn === 'kn_umi' ? 1 : 0; if (tr && !f.dead) { const e = wrap(want - f.rel), lim = 3.0 * dt; f.rel = wrap(f.rel + clamp(e, -lim, lim)); } if (/^kn_(ne|te|okiru|lay)$/.test(f.cn)) f.rel += wrap(0 - f.rel) * Math.min(1, dt * 4); f.face = wrap(N.a + f.rel);
    if (f.c?.open) f.open = ctx.inW(f.t, f.c.open) && f.bare | f.cn === 'kn_katamu' ? 1 : 0; else f.open = 0; if (f.wake) { f.wake = 0; if (f.c?.open) f.t = f.c.len - .7; }
    // 打ち下ろしが外れると、櫂の先が蓋に食い込んで、1.3秒抜けない。横へかわした人だけが、深く斬れる
    if (f.cn === 'kn_uchi') { if (f.t > 1.20 && !f.fl.kui) { f.fl.kui = 1; if (onb && !f.hitSet.has(P)) { f.kui9 = T + KZ.kui; const p = f.body.tip.clone(); ctx.A.play?.('impact/wood_colossal', { p, dB: 5, r: .9 }); ctx.dust?.(p, 6, .5); ctx.shake?.(.15); f.cd = Math.max(f.cd, KZ.kui + .8); } } if (T < (f.kui9 ?? -9)) { f.t = Math.min(f.t, 1.42 + .03 * Math.sin(T * 24)); f.open = 1; } else if (f.kui9 > 0) { f.kui9 = 0; f.open = 0; ctx.A.play?.('world/creak', { p: f.pos.clone(), dB: 2, r: 1.3 }); } } else f.kui9 = 0;
    // 突きの間だけ、柄を繰り出す
    { const w = f.body.weapon; if (w) { f.w09 ??= w.position.clone(); w.position.copy(f.w09); if (f.cn === 'kn_tsuki') w.translateY(.60 * clamp(Math.min((f.t - .86) / .10, (1.5 - f.t) / .2))); } }
    f.anim(dt); if (!f.dead) ctx.atkFoe(f, f.c); if (T - (f.pzT ?? 0) > 4) f.poise = f.pz;
  }
  // 落ちた塩の殻
  const HAHEN = []; return { update(dt, ctx) { for (let i = HAHEN.length - 1; i >= 0; i--) { const b = HAHEN[i]; b.t -= dt; b.v.y -= 9 * dt; b.m.position.addScaledVector(b.v, dt); const g = ctx.W.ground(b.m.position.x, b.m.position.z, b.m.position.y + .3) + .02; if (b.m.position.y < g) { b.m.position.y = g; b.v.set(b.v.x * .3, 0, b.v.z * .3); } else b.m.rotation.x += dt * 5; if (b.t < 0) { b.m.removeFromParent(); if (!b.m.kari) b.m.geometry.dispose(); HAHEN.splice(i, 1); } } }, clear() { for (const b of HAHEN) b.m.removeFromParent(); HAHEN.length = 0; } };
}
