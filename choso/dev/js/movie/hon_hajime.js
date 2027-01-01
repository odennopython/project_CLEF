// 冒頭（docs/78-movie.md §2）。始まりの浜に、いま在る物だけを写す：海が退いて、国が現れる。鐘が鳴ると、溺れた者が起きる。同じ鐘で、主人公も起きる
//  向きの輪は「世」（wa: 'yo'）。数字は、始まりの船の中で寝ている主人公の足もとから（横＝東、上、前＝南）。画の外の声や説明の画は無い
import { THREE } from '../engine.js';
import { M } from '../moves.js';
import { tasu } from './hon_nushi.js';
import { ori } from './eiga.js';
const SHIO = [[0, 14.9], [4.8, 14.3], [13.4, 7.2], [21, 1.95], [36, 1.95], [38.4, 1.5], [46, .95], [53, .45]], NAMI = [[-1145.6, 2193.6, 2.2], [-1142.6, 2195.2, -.9], [-1140.6, 2192.8, 1.1]]; // 潮の高さ、浜に倒れている三人（x, z, 向き）
// 船が画に出せるか：外板・肋・船台の部品が届き、その区画の形も組み上がっているか。一度出れば、終わりまで見直さない
const madaka = f => !f?.body || f.body.root.userData.mada;
const FUNE = /^v_fune_(hada|hone|ato)$/, MATSU = 6; // 船を待つのは、合わせて 6 秒まで（海の画で 3 秒、目覚めの前で残り）
function fune(E) {
  if (E.fu9) return 1; const W = E.X.W, L = E.fuP ??= W.pools.filter(P => FUNE.test(P.kind)), o = E.p0, C = E.fuC ??= W.ones.list.filter(c => c.B.some(b => FUNE.test(W.pools[b.k].kind) && Math.hypot(b.x - o.x, b.z - o.z) < 30));
  for (const P of L) if (!P.ok) P.start(0); return E.fu9 = L.every(P => P.ok === 2) && C.every(c => c.mesh && !c.dirty && !c.job) ? 1 : 0;
}
export function hajimeKumu() {
  const V3 = THREE.Vector3, S = Math.sin, C = Math.cos;
  tasu('hajime', { wa: 'yo', len: 53, mijikai: [39.4, 99], fuchi: 1.15,
    yami: [[0, 1], [2, 1], [4.8, 0], [13.0, 0], [13.5, 1], [13.8, 1], [14.8, 0], [37.2, 0], [38, 1], [39.4, 1], [41.6, 0]],
    moji: [[7.2, 4.8, '海が引いて、沈んだ国の鐘が出た'], [31, 4.8, '鐘が鳴って、死者は朝だと思った'], [43.4, 4, '名を呼んで、土に寝かせてやれ']],
    junbi(E) {
      const X = E.X, W = X.W, P = X.P, z = M.wake.ks[0].p; E.to0 = W.tideTo; W.tide = SHIO[0][1]; P.c = null; P.cn = ''; E.ne = z; P.buf.set(z); P.from.set(z); E.kane = W.bells?.find(b => b.id === 'shima_0'); E.shi = []; E.hori = null; E.tt9 = 0; E.fu9 = E.mt9 = 0; E.fuP = E.fuC = null; fune(E); /* 船を先に頼む */ X.A.dip?.(-10, 2, 3); X.yobu?.('resident'); /* 浜の者の体を、海が退く間に読んでおく */ },
    // 浜の者を寝かせる。体が間に合わなければ、その画は飛ばす（読み込み途中の物は映さない）
    naraberu(E) { const X = E.X, W = X.W, P = X.P, z = E.ne;
      if (!E.shi.length) for (const [x, y, a] of NAMI) { const f = X.yobu?.('resident', x, y, a); if (!f) continue; f.hid = 1; f.sleep = 1; f.eg = 1; f.buf.set(z); f.from.set(z); f.vx = f.vz = 0; E.shi.push(f); }
      { const s = W.sites.find(q => q.start), d = s?.foes?.find(q => q.job?.k === 'dig'); if (d) { const f = E.hori = X.yobu?.('resident', s.x + d.x, s.z + d.z, d.a, { ...d, site: s, x: s.x + d.x, z: s.z + d.z }); if (f) f.eg = 1; } } /* 墓を掘る者は、いつも居る所に、いつもの仕事で */
    },
    cut: [
      { t: 0, me: [[36.6, 14.9, -23.4], [36.0, 11.4, -25.0]], mi: [[24, 30, -200], [24, 27, -200]], fov: [46, 42], e: 'lin', yure: .02, miru: 0 },                    // 海に頭だけ出した鐘と、遠い岩山の聖堂。海が退く。30m では、浜の帆柱が聖堂の光を隠した
      { t: 13.5, me: [[27, 13, 40], [17, 7.2, 29]], mi: [[4, 1, 0], [3, 2.4, 0]], fov: [40, 38], e: 'io', yure: .15, miru: 0 },                                      // 船台の上の、造りかけの船（docs/111）。目は、岩が船尾を隠さない南から
      { t: 21, me: E => { const p = E.hori.pos, o = E.p0, x = p.x - o.x, y = p.y - o.y, z = p.z - o.z; E.hoS = [x, y, z]; return [[x + 3.7, y + 1.15, z - 2.6], [x + 2.9, y + 1.2, z - 2.6]]; }, mi: E => E.v.copy(E.p0).add(new V3(E.hoS[0] + .2, E.hoS[1] + 1.1, E.hoS[2])), fov: [54, 52], e: 'lin', yure: .3 }, // 墓を掘り続ける一人。斜め前から：真横からでは、後ろの箱が椅子に、中腰が腰掛けた姿に見えた（docs/117-tooshi の T-1）
      { t: 27.2, me: E => { const b = E.kane, o = E.p0, q = [b.x - o.x, b.y - o.y, b.z - o.z]; E.kaS = q; return [[q[0] - 1.7, q[1] + 4.3, q[2] + 4.4], [q[0] - 1.5, q[1] + 4.3, q[2] + 4.0]]; }, mi: E => E.v.copy(E.p0).add(new V3(E.kaS[0], E.kaS[1] + 3.0, E.kaS[2])), fov: [40, 40], e: 'lin', yure: .2 }, // 鐘
      { t: 30.2, me: [[18.4, 1.5, -.3], [19.2, 1.6, -.9]], mi: [[25.6, 1.0, -2.6], [26, 1.7, -2.8]], fov: [44, 40], e: 'io', yure: .4 },                             // 浜の者が起きる
      { t: 38.4, me: [[4.7, 1.55, 1.75], [4.4, 1.65, 1.55]], mi: [[3.2, 1.35, .8], [.6, .9, .2]], fov: [38, 42], e: 'io', yure: .2 },                                 // 船の底の若い芽と、その向こうに寝ている一人
      { t: 46, me: [[1.7, 1.15, -1.0], [1.45, 1.05, -.8]], mi: 'head', dare: 'hito', fov: [36, 32], e: 'lin', yure: .3 },                                            // 顔
      { t: 49.4, ato: [.3, -.2, -1.1], hajime: E => { E.X.cam.f = null; } } ],
    koto: [[.4, E => E.X.A.bell(.16)], [1.0, E => E.X.A.play?.('water/bubble', { dB: 2 })], [2.6, E => E.X.A.play?.('water/bubble', { dB: 0, r: .8 })], [4.6, E => E.X.A.play?.('amb/tide_fall', { dB: 6 })], [15, E => E.oto('world/creak', E.p0, { dB: 8, r: .6, max: 200, ref: 40 })],
      [27.5, E => E.utsu(1)], [33.6, E => E.utsu(.6)], [40.2, E => E.utsu(.3)], [46.6, E => E.utsu(.45)], [47.6, E => E.oto('breath/gasp', 'hito', { dB: 4 })], [42.6, E => E.oto('water/drip', E.p0, { dB: 2 })], [44.9, E => E.oto('world/creak', E.p0, { dB: 0, r: .8 })]],
    // 主人公は、起きる動きの一コマ目のまま寝ている
    neru(E) { const { P, W } = E.X; P.c = null; P.buf.set(E.ne); P.body.apply(P.buf, P.pos, P.face, (x, z, y) => W.ground(x, z, y)); },
    // 船が間に合わなければ、画の終わりへ近づくほど時を遅くして待つ（目も潮も緩やかに止まり、霧と波は動き続ける）。待ち切れなければ、船の画を飛ばす
    matsu(E, t, dt) {
      const osoku = (a, b, max) => { if (t < a || t >= b || E.mt9 >= max) return 0; const k = Math.min(1, (b - t) / (b - a)), d = dt * (1 - k); E.t -= d; E.mt9 += d; return 1; }, kuro = max => { if (E.mt9 >= max) return 0; E.t -= dt; E.mt9 += dt; return 1; };
      if (t < 13) osoku(10.4, 12.95, MATSU / 2); else if (E.i <= 1 && t >= 13.5 && t < 21) { E.D.naraberu(E); E.tobi(E.hori && !madaka(E.hori) ? 21 : 27.2); } /* 黒の間に、墓を掘る一人へ */
      else if (t < 37.1) osoku(34.6, 37.1, MATSU); else if (t >= 38 && t < 41 && !kuro(MATSU)) E.tobasu(); /* 黒のまま待ち、来なければ遊びへ */
    },
    nagare(E, t, dt) {
      if (!fune(E)) { E.D.matsu(E, t, dt); if (!E.on) return; }
      const X = E.X, W = X.W, P = X.P; W.tide = W.tideTo = ori(SHIO, t); 
      E.utsu ??= v => { E.X.A.bell(v); if (E.kane) E.kane.sw = .16 + .3 * v; };
      if (t > 15 && t < 20.4 && !E.hori && t > (E.tt9 ?? 0)) { E.tt9 = t + .8; E.D.naraberu(E); } // 読み終えていれば、船の画の間に並べる。まだなら .8 秒おきに見る
      const mada = madaka; if (E.i === 1 && t > 20.95 && (mada(E.hori) || !E.hori.body.root.visible)) E.tobi(27.2); if (E.i === 3 && t > 30.15 && (E.shi.length < 3 || E.shi.some(mada))) E.tobi(37.3);
      if (E.hori && !E.hori.aggro) E.hori.ext?.ai(E.hori, dt, X.ctx); // 掘る手は、止めない
      E.shi.forEach((f, i) => { const t0 = 31.0 + i * .75, k = [1, .8, .9][i]; if (t < t0) { f.buf.set(E.ne); f.from.set(E.ne); f.body.apply(f.buf, f.pos, f.face, (x, z, y) => W.ground(x, z, y)); } else { if (!f.ok9) { f.ok9 = 1; f.play(M.wake, 0); E.oto('water/emerge', f.pos, { dB: 2, r: .8 }); } f.anim(dt * k); } });
      if (E.c?.ato) { X.cam.intro = 6.2; X.cam.pitch = .34; }
    },
    owari(E) { const W = E.X.W; W.tide = Math.min(1.95, W.tide); W.tideTo = E.to0; for (const f of [...E.shi, E.hori]) if (f) E.X.kesu?.(f); E.shi = []; E.kane = E.hori = null; } });
}
