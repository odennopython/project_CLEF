// 終わりの二つ（docs/78-movie.md §7）。骨は owari.js：S は、画が始まる前に進めて保存してある（飛ばしても、頁が落ちても、続きは同じ）
//  向きの輪は「世の座標」そのまま（yo0）。船の上の画だけ、舟に付いて動く（tsuku）
import { THREE } from '../engine.js';
import { clip } from '../char.js';
import { ST } from '../moves.js';
import { BUN } from '../owari.js';
import { tasu } from './hon_nushi.js';
import { ori } from './eiga.js';
export const NAKA_OW = { BUN };
export function kumuOwari() {
  const { sin: S, cos: C, PI, min, max } = Math, V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => min(b, max(a, x)), io = u => (u = cl(u), u * u * (3 - 2 * u)), yo0 = () => [new V3(), 0];

  // ================ 最後の鐘：海が、世界の端まで引く ================
  const SHIO = [[0, -.55], [3.4, -.55], [6.0, -5], [9.0, -14], [11.4, -30]];
  tasu('ow_kane', { len: 19.4, mijikai: [7.4, 11.3], wa: yo0, fuchi: 1.15,
    moji: [[6.6, 4.6, BUN(0, 1)[0]]], // 海が、全部引いて行く画の上に
    junbi(E) { E.kn = E.X.W.bells.find(b => b.id === 'shima_1'); },
    cut: [
      { t: 0, me: E => { const b = E.kn; return [[b.x + 5.6, b.y + 1.5, b.z - 4.2], [b.x + 5.0, b.y + 1.7, b.z - 4.6]]; }, mi: E => E.v.set(E.kn.x, E.kn.y + 2.0, E.kn.z + .6), fov: [50, 47], yure: .3, e: 'lin' },       // 打つ
      { t: 3.6, me: [[-1133, 112, 1938], [-1134, 128, 1956], [-1136, 142, 1966]], mi: [[-1150, 0, 2330], [-1150, 10, 2620]], fov: [54, 52], yure: .03, miru: 0 },                                                              // 高台の先から。海が、沖の白い端まで逃げて行く
      { t: 11.4, me: [[-1158, 196, 2064], [-1122, 178, 2016]], mi: [[-1150, 92, 1860], [-1150, 96, 1850]], fov: [48, 46], yure: .03, e: 'lin', miru: 0 },                                                                      // 乾いた海の底に、葬った者の緑だけが残る
      { t: 14.8, me: [[-1103, 110, 1902], [-1104, 111.5, 1899]] /* 頂の東の縁の先。鳴らした人の立つ所から決めると、鐘の石柱か大聖堂の塔が、空の都を隠した（docs/117 T-31） */, mi: E => E.v.set(-60, 1080, -3120), fov: [30, 26], yure: .02, e: 'lin', miru: 0, hajime: E => { E.X.R.eyeK = 1; } /* 暗い海の底から明るい空へ切り替わる。目が慣れるのを待つと、三秒の画のほとんどで都が白く飛んだ */ },              // 空の都の、日に照る裏
      { t: 17.8, ato: [.3, -.2, -1.8] } ],
    koto: [[4.2, E => E.X.A.play?.('amb/tide_fall', { dB: 6, r: .8 })], [8.0, E => E.X.A.play?.('amb/tide_fall', { dB: 3, r: .6 })], [11.6, E => E.X.A.play?.('amb/gust', { dB: 4 })], [15.0, E => E.X.A.play?.('amb/gust', { dB: 2, r: .7 })]],
    nagare(E, t) { const W = E.X.W; W.tide = W.tideTo = ori(SHIO, t); const u = W.tk?.HK?.u; if (u?.hr) u.hr.value = t >= 14.8 && t < 17.8 ? 1 : 0; /* 最後の一枚だけ、空の都の霞を薄く、日をこちら側へ */ },
    owari(E) { const { W, P, cam } = E.X; W.tide = W.tideTo = -30; if (W.tk?.HK?.u.hr) W.tk.HK.u.hr.value = 0; cam.yaw = P.face; E.kn = null; } });

  /** 飛んでいる鳥を、目（三つ目の画の席）から 12m の外へ押し出す。浜の鴎が目のすぐ前を横切り、一番静かな画に白い塊が写った（docs/117 T-39）。画が替わる少し前から始め、鐘に止まっている鳥は触らない */
  const SOTO9 = 14.5 /* 目は画の中で 1.1m 動き、鳥も一コマ分は戻るので、12m に足しておく */, yokeru = (E, t, t0, t1) => { const q = t > t0 && t < t1 && E.D.cut[2].me?.[0]; if (!q) return; for (const a of E.X.W.life?.agents ?? []) { if (a.st === 0 || a.k !== 'gull' && a.k !== 'crow') continue; const x = a.x - q[0], y = a.y - q[1], z = a.z - q[2], d = Math.hypot(x, y, z) || 1; if (d < SOTO9) { a.x = q[0] + x / d * SOTO9; a.y = q[1] + y / d * SOTO9; a.z = q[2] + z / d * SOTO9; } } };
  // ================ 船出：海が一度だけ迎えに来る ================  見送るのは、葬られずに残った者
  //  舟は浜の東の入り江から、日の方へ。水の深さは全部 1m より深い（docs/78 §7 の表）
  const FR = [-1114, 2200], MU = Math.atan2(74, -20), KUTSU = [[0, -30], [.9, -7], [3.2, -2.6], [5.6, 1.95]], TACHI = clip(ST.player, [{ t: .01, yaw: 0, tw: 0, ln: .02, hh: 0, hp: .02, two: 0, R: [-.25, -.46, .05], B: [-.06, -.92, .38], L: [.24, -.46, .06], fL: [.12, 0, .05, 0], fR: [-.12, 0, -.04, 0] }], {}).ks[0].p;
  const susumi = t => t < 6 ? 0 : .5 * min(3, t - 6) ** 2 * .5 + max(0, t - 9) * 1.5 + (t >= 21 ? 26 + (t - 21) * 1.6 : 0);
  tasu('ow_fune', { len: 38, /* 二度目も頭から：流れるのは、その遊びの初めての終わりか、葬った人が増えた時だけ（owari.js の mata）。短い形だと、減った岸の人と変わった文が飛ぶ */ wa: yo0, fuchi: 1.15, yami: [[0, 1], [.3, 1], [1.8, 0], [26.6, 0], [29.4, 1]],
    junbi(E) {
      const X = E.X, W = X.W, P = X.P, O = E.ow, L = O?.left?.() ?? [], n = O?.who?.().length ?? 0, T = BUN(L.length, n); E.nin = L.length; E.D.moji = [[14.8, 5.0, T[1]], [22.4, 4.0, T[2]]]; /* 一行目は、鐘を打つ場面（ow_kane）で出す */
      // 舟：軽い部品なので、押してから読んでも最初の画（海が来るまで）に間に合う。間に合わなければ、舟の写る画は黒のまま待つ
      E.fn = null; const k = 'boat_b', oku = e => { if (!E.on || E.fn || !e) return; const m = E.fn = new THREE.Mesh(e.g, W.matOf(e, k)); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; X.R.scene.add(m); }; const e0 = W.part?.(k); if (e0) oku(e0); else Promise.resolve(W.env.lazy?.has(k) ? W.env.lazy.need(k) : null).then(() => oku(W.env[k])).catch(e => console.warn('舟', e.message));
      // 見送る人：浜の道に立っている者を、入り江の砂丘の縁へ並べ直す。人数は、葬られずに残った数そのまま
      E.men = (O?.men ?? []).slice(0, L.length); const N = E.men.length, w = min(33, max(0, N - 1) * 2.1); E.men.forEach((f, i) => { const z = 2185 + (N > 1 ? (i / (N - 1) - .5) * w : 0); const y9 = q => W.raw(q, z), taira = q => y9(q) > 2.6 && max(Math.abs(y9(q + .8) - y9(q)), Math.abs(y9(q - .8) - y9(q))) < .55; let x = -1108; while (x > -1146 && !taira(x)) x -= .4; /* 斜面でなく、上の平らな縁に立つ */ x -= .3 + (i * 7 % 5) * .32; if (!taira(x)) x += .6; f.pos.set(x, W.ground(x, z, W.raw(x, z) + 1), z); f.face = Math.atan2(-1085 - x, 2194 - z) + S(i * 5.1) * .18; f.vx = f.vz = 0; f.c = null; f.cn = ''; f.aggro = 0; f.body.root.visible = true; });
      E.kn = W.bells.find(b => b.id === 'shima_0'); E.p9 = P.pos.clone(); P.face = MU + PI; globalThis.__g?.KK9?.stop?.(2);
      if (!E.nin) E.D.cut[2] = { t: 14, me: [[E.kn.x + 5.4, E.kn.y + 3.0, E.kn.z + 5.6], [E.kn.x + 5.8, E.kn.y + 3.3, E.kn.z + 6.6]], mi: [E.kn.x - .4, E.kn.y + 2.7, E.kn.z], fov: [44, 42], e: 'lin', yure: .2, miru: 0 }; // 誰も残っていない：浜の鐘が、ひとりで揺れている
      else E.D.cut[2] = { t: 14, me: [[-1084, 3.3, 2196], [-1081, 3.5, 2195.4]], mi: [[-1123, 5.2, 2185.5], [-1123, 5.6, 2185]], fov: [27, 25], e: 'lin', yure: .1, miru: 0 }; // 残った者。人数が多いほど、端まで並ぶ
    },
    cut: [
      { t: 0, me: [[-1099, 5.4, 2209], [-1102, 4.2, 2207]], mi: [[-1115, -.8, 2199], [-1114.5, 1.4, 2199.6]], fov: [52, 48], e: 'lin', yure: .15, miru: 0 },                                               // 干上がった入り江の舟へ、海が戻って来る
      { t: 6, tsuku: 1, wa: E => [E.X.P.pos, MU], me: [[1.15, 1.75, 3.5], [1.0, 1.85, 3.1]], mi: [[-17, 6.5, -28], [-14, 6.0, -40]], fov: [50, 46], e: 'lin', yure: .15, miru: 0 },                         // 舟から、浜を見送る
      { t: 14 },
      { t: 21, me: [[-1088, 6.5, 2193], [-1096, 12, 2197], [-1104, 21, 2202]], mi: E => E.v.copy(E.X.P.pos).lerp(E.w7, .16).setY(3), fov: [46, 50], e: 'lin', yure: .05, miru: 0 } ],                           // 沖へ。日の道に入る
    koto: [[.4, E => E.X.A.play?.('amb/tide_rise', { dB: 6 })], [3.6, E => E.X.A.play?.('water/wave', { dB: 5, r: .7 })], [5.8, E => E.X.A.play?.('world/creak', { dB: 4, r: .7 })], [6.2, E => { const K = globalThis.__g?.KK9; K?.play?.('hon', .7, { in: 2.5 }); }], [10.5, E => E.X.A.play?.('water/wave', { dB: 2, r: .8 })], [14.4, E => { if (!E.nin && E.kn) { E.kn.sw = .4; E.X.A.bell?.(.4); } }], [22, E => E.X.A.play?.('water/wave', { dB: 0, r: .7 })],
      [30.2, E => { const d = document.createElement('div'); d.className = 'drv'; d.style.cssText = 'position:absolute;left:0;right:0;top:0;bottom:0;margin:auto;height:fit-content;color:#d8d2c4;opacity:0;transition:opacity 2s'; d.innerHTML = (document.querySelector('#dai')?.innerHTML ?? 'DROVVN').replace(/clip-path="[^"]*"/, ''); E.e.append(d); E.dai = d; setTimeout(() => d.style.opacity = 1, 60); }], [35.6, E => { if (E.dai) E.dai.style.opacity = 0; }], [33.5, E => globalThis.__g?.KK9?.stop?.(4)]],
    neru(E) { const { P } = E.X, t = E.t, W = E.X.W, s = susumi(t), x = FR[0] + S(MU) * s, z = FR[1] + C(MU) * s, y = max(W.raw(x, z) + .10, W.tide - .22 + .06 * S(t * 1.3)), k = io((W.tide + 2.5) / 3), F = E.fn; if (F) { F.position.set(x, y, z); F.rotation.set(.025 * S(t * 1.1) * k, MU, .035 * S(t * .9 + 1) * k + .10 * (1 - k)); }
      P.pos.set(x - S(MU) * .5, y + .16, z - C(MU) * .5); P.face = MU + PI; P.c = null; P.buf.set(TACHI); P.buf[1] += .006 * S(t * 1.7); P.buf[5] += .012 * S(t * 1.7); P.body.apply(P.buf, P.pos, P.face, () => P.pos.y); },
    nagare(E, t, dt) { if (!E.nin) yokeru(E, t, 13, 21); E.w7 ??= new V3(-960, 0, 2158); const W = E.X.W; W.tide = W.tideTo = ori(KUTSU, t); E.men.forEach((f, i) => { f.anim(dt); if (t > 9 + i * .17 && f.body.root.visible) f.turn(Math.atan2(E.X.P.pos.x - f.pos.x, E.X.P.pos.z - f.pos.z), .5, dt); }); },
    owari(E) { E.fn?.removeFromParent(); E.fn = null; E.X.P.pos.copy(E.p9); E.kn = null; } });
}
