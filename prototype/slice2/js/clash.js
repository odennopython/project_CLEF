// clash.js（slice2、docs/101 §7・§8・§9）：手応えの第 2 段。**動作（体の動き）は一切変えない**。当たったコマに重ねる層だけを返す。
//   既定で入る（?feel なし）。?feel=3 で外れる（第 1 段までの既定＝比べ用）。?feel=4 は既定と同じ。
//   層：
//   (1) 止め：当たりの強さ × 得物の重さ（s＝clamp(0.55＋0.45·heft, 0.65, 1.4)）のコマ数だけ、判定の時計・人物・火花・街・カメラの寄せを止める（main.js が CL.frame() で見る）。
//   (2) 震えと押し：両者がその場で細かく震え（周期は heft ≥ 1.3 で 3 コマ、それ以外 2 コマ。弓は震えない）、段（1.5／3／6 cm）だけ押されて戻る。人物の姿勢は変えず、根の位置だけを足して次のコマの前に引く。
//   (3) 輪郭の光：当たった人の縁を、当たりの来た側へ寄せて 1〜2 コマ光らせる（chars.js の hitRim、shade.js・native.js の uHit）。体の面は塗らない（docs/98 W・docs/101 §10）。
//   (4) カメラ：当たりの力の向き＋画面の横＋下（× heft）へ一蹴り。止めの中も実時間で動く（震えのコマで向きを返す）。強さは R.cfg.shakeK（?dev のつまみ）と設定「動き」。
//   (5) 音：重さの低域・一拍の鳴り・矢の折れ・噛みを、当たりのコマに（audio.js の A.clash）。
//   (6) 画面の縁の白：一拍ととどめの時だけ（post.js の uEdgeW。描く回数は増えない）。
//   (7) 乗りこなし：着地と曲がりに、止め・カメラ・音を（粒は present.js）。
//   描く物は足さない（既存の火花・水しぶきと、画面の合成の一つの式だけ）。
import { STOP, stopN, heftS } from './fx.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 震えを止める（docs/132 §4）：毎コマ向きを返す ±1〜3 cm の震えは、実機（60fps の画を 120Hz で出す）で二重の像＝「敵が分身・ぼやける」に見えた。押し（一方へ押されて戻る）とカメラの一蹴りは残す。?fx2=0 で前の震え
const NOTREM = (() => { try { return window.RIDE.query.get('fx2') !== '0'; } catch (e) { return true; } })();
// 押しの段（m）：小・中・大
const TIER = [0, 0.015, 0.03, 0.06];
// 種類ごとの量。tr＝震えの幅（主人公 h・相手 e、m。× s）、w＝輪郭の光 [主人公の強さ, コマ, 相手の強さ, コマ]（HDR）、cam＝カメラの一蹴り（m。× s）、roll（度）、
//   f＝力の向き（+1：主人公 → 相手、−1：相手 → 主人公）、side＝画面の横の成分、edge＝縁の白
const KIND = {
  parry: { trh: 0.006, tre: 0.010, w: [1.2, 1, 2.0, 1], cam: 0.06, roll: 1.0, f: -1, side: 0.6 },
  perfect: { trh: 0.005, tre: 0.018, w: [1.1, 1, 2.6, 2], cam: 0.11, roll: 2.0, f: 1, side: 0.6, edge: 0.32 },
  eblock: { trh: 0.010, tre: 0.006, w: [1.2, 1, 1.5, 1], cam: 0.05, roll: 0.8, f: -1, side: 0.5 },
  deflected: { trh: 0.016, tre: 0.006, w: [1.8, 2, 1.3, 1], cam: 0.09, roll: 1.6, f: -1, side: 0.6 },
  hit: { trh: 0.012, tre: 0, w: [2.0, 1, 0, 0], cam: 0.08, roll: 1.4, f: -1, side: 0.7 },
  issen: { trh: 0, tre: 0.014, w: [0, 0, 2.8, 2], cam: 0.14, roll: 1.6, f: 1, side: 0.5, edge: 0.4 },
  // 居合（docs/118）：崩し切り＝相手の打ちを上から叩き落とす。止めは一拍と同じ、カメラは下へ強く（f＝+1：主人公 → 相手）。居合切り＝受けさせる＝受けられの倍の噛み
  kuzushi: { trh: 0.006, tre: 0.022, w: [1.2, 1, 3.0, 2], cam: 0.13, roll: 1.8, f: 1, side: 0.4, edge: 0.3 },
  iaigiri: { trh: 0.008, tre: 0.014, w: [1.4, 1, 2.0, 1], cam: 0.08, roll: 1.2, f: 1, side: 0.6 },
};
// 主人公・相手の押しの段（§8.8）。h＝主人公、e＝相手
function pushTier(kind, heft) {
  const hT = heft < 0.6 ? 1 : heft <= 1.3 ? 2 : 3, heavy = heft >= 1.3;
  switch (kind) {
    case 'parry': return { h: hT, e: heavy ? 1 : 2 };
    case 'perfect': return { h: hT - 1, e: heavy ? 2 : 3 };
    case 'eblock': return { h: 2, e: heavy ? 0 : 1 };
    case 'deflected': return { h: heavy ? 3 : 2, e: 0 };
    case 'hit': return { h: hT, e: 0 };
    case 'kuzushi': return { h: 1, e: heavy ? 2 : 3 };
    case 'iaigiri': return { h: 1, e: heavy ? 1 : 2 };
    default: return { h: 0, e: 0 };
  }
}
export function makeClash(o) {
  const { R, fx, cam, camera, hero, getEnemy, THREE, post } = o;
  const F = R.feel; const on = !F || !!F.clash;   // 既定（?feel なし）と ?feel=4 で入る。?feel=0〜3 は第 1 段の比べのまま
  const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1), XA = new THREE.Vector3(1, 0, 0), M = new THREE.Matrix4();
  const CL = { on, act: [], undo: [], stopN: 0, edge: 0,
    stat: { frames: 0, stopF: 0, fightF: 0, fightStopF: 0, n: {}, last: null, log: [] } };
  if (!on) { CL.frame = () => false; CL.pre = () => {}; CL.post = () => {}; CL.stopped = () => false; CL.land = () => {}; CL.turn = () => {}; CL.issen = () => {}; return CL; }
  fx.clashK = 1;   // 刃の噛んだ点の閃光（fx.burst、docs/101 §10）
  if (fx.HOLD) fx.HOLD.t = 0;   // 火花の止めは、ここの止め（コマ数）が受け持つ
  if (R.audio) R.audio.clashOn = true;
  const shK = () => (cam.shK ? cam.shK() : 1);
  const flashK = () => { const m = R.cfg && R.cfg.motion, v = m && m.flash; return v === 'off' ? 0 : v === 'low' ? 0.5 : 1; };   // 設定「光」（main.js と同じ）
  const heftOf = () => { const S = R.combat && R.combat.sim && R.combat.sim(); return S && S.E && isFinite(S.E.heft) ? S.E.heft : 1; };
  const count = (k) => { CL.stat.n[k] = (CL.stat.n[k] || 0) + 1; };
  const stop = (n) => { CL.stopN = Math.max(CL.stopN, n | 0); };
  // 止めの 1 コマ：main.js のコマの頭で呼ぶ。止めの中なら true（判定の時計・街・カメラの寄せ・人物を止める）
  CL.frame = () => { const S = R.combat && R.combat.sim && R.combat.sim(), fight = !!(S && R.state && R.state.phase === 'duel');
    CL.stat.frames++; if (fight) CL.stat.fightF++;
    if (CL.stopN > 0) { CL.stopN--; CL.stat.stopF++; if (fight) CL.stat.fightStopF++; fx.holdT = Math.max(fx.holdT || 0, 0.5 / 60); CL.isStop = true; return true; }
    CL.isStop = false; return false; };
  CL.stopped = () => !!CL.isStop;
  // 当たりを積む
  const add = (kind, e, dir, extra) => {
    const K = KIND[kind]; if (!K) return null; const heft = heftOf(), s = heftS(heft), n = stopN(kind, heft);
    const pt = pushTier(kind, heft), per = heft >= 1.3 ? 3 : 2, tremble = heft >= 0.5, ranged = heft < 0.5 && (kind === 'parry' || kind === 'perfect');   // 弓：弾いたのは矢。遠くの射手は白くせず、押さない（当たった物＝矢は fx の折れが受け持つ）
    const A = Object.assign({ kind, K, e, dir, heft, s, n, per, tremble, ph: TIER[clamp(pt.h, 0, 3)], pe: ranged ? 0 : TIER[clamp(pt.e, 0, 3)], ranged, t: 0, f: 0, sg: Math.random() < 0.5 ? -1 : 1 }, extra || {});
    CL.act.push(A); stop(n); count(kind);
    // 輪郭の光：主人公は相手の側（+dir）、相手は主人公の側（−dir）の縁。少し上を足す（上からの光に見せる）。w＝[主人公の強さ, コマ, 相手の強さ, コマ]（HDR）
    if (K.w[1] > 0 && hero.hitRim) hero.hitRim(K.w[0], K.w[1], dir.clone().setY(0.35)); if (K.w[3] > 0 && e && e.hitRim && !ranged) e.hitRim(K.w[2], K.w[3], dir.clone().negate().setY(0.35));
    if (K.edge) CL.edge = Math.max(CL.edge, K.edge * flashK());
    if (R.audio && R.audio.clash) try { R.audio.clash(kind, { heft }); } catch (er) { /* 無音でも進む */ }
    CL.stat.last = { kind, heft, s, n, ph: A.ph, pe: A.pe, per, cam: K.cam * s }; CL.stat.log.push({ kind, heft: +heft.toFixed(2), n, t: +(R.time.real || 0).toFixed(3) }); if (CL.stat.log.length > 200) CL.stat.log.shift();
    return A; };
  const dirOf = (e) => { const a = hero.root.getWorldPosition(V()), b = e.root.getWorldPosition(V()), d = b.sub(a).setY(0); if (d.lengthSq() < 1e-6) d.set(0, 0, -1); return d.normalize(); };
  { const e0 = R.bus.emit; R.bus.emit = function (ev, d) {
    const r = e0.call(this, ev, d);
    if (ev === 'k' && d && KIND[d.type] && d.type !== 'issen') { const e = getEnemy(); if (e && e.root.visible && !e.disposed) add(d.type, e, dirOf(e)); }
    return r; }; }
  // とどめ：刃が相手を抜けたコマ（present.js の issenCut）に止め・白・カメラ・縁の白・音
  CL.issen = (e, f) => { if (!e) return; const d = V().set(f.x, 0, -f.z); if (d.lengthSq() < 1e-6) d.copy(dirOf(e)); d.normalize(); add('issen', e, d); };
  // 乗りこなし：着地（h＝跳んでいた高さ m）。止め 小 1・大（0.6 m 以上）3 コマ。カメラは上へ跳ね上げる（画は下へ叩かれる＝追従の「遅れて下がる」と逆の向きなので消えない）：
  //   ピッチ 小 1.0°・大 2.2° と上へ 小 2.5 cm・大 6 cm。止めの間は最大のまま、解けてから 0.12 秒の周期で 1 回だけ返して 0.3 秒で消える（docs/101 §10）
  CL.land = (h) => { const big = h >= 0.6; stop(big ? 3 : 1); count(big ? 'landBig' : 'land');
    CL.act.push({ kind: 'land', t: 0, f: 0, cam: big ? 0.06 : 0.025, pit: (big ? 2.2 : 1.0) * 0.0174533, big });
    if (R.audio && R.audio.clash) try { R.audio.clash('land', { big, heft: 1 }); } catch (er) { /* */ } };
  // 曲がり（板が路面を噛む）：sg＝曲がる向き（加速の向き、世界の x で +1／−1）、k＝強さ 0〜1。止めなし。カメラは外へ横 1.5 cm・ロール 0.4°、0.15 秒で戻す
  CL.turn = (sg, k) => { count('turn'); CL.act.push({ kind: 'turn', t: 0, f: 0, sg, k: clamp(k, 0.3, 1) });
    if (R.audio && R.audio.clash) try { R.audio.clash('turn', { k, pan: -sg * 0.4 }); } catch (er) { /* */ } };
  // 根の位置を世界の向きで足す（親の座標へ直す）。次のコマの頭で引く
  const shift = (obj, vW) => { const p = obj.parent; let lv; if (!p) lv = vW.clone(); else { p.updateWorldMatrix(true, false); M.copy(p.matrixWorld).invert(); const sc = Math.abs(p.getWorldScale(V()).x) || 1; lv = vW.clone().transformDirection(M).multiplyScalar(vW.length() / sc); }
    obj.position.add(lv); CL.undo.push(() => obj.position.sub(lv)); };
  // 押し：0.07 秒で最大、0.2 秒で戻る
  const pushK = (t) => t < 0.07 ? Math.sin(Math.PI / 2 * t / 0.07) : t < 0.2 ? 0.5 * (1 + Math.cos(Math.PI * (t - 0.07) / 0.13)) : 0;
  CL.pre = () => { while (CL.undo.length) CL.undo.pop()(); };
  // CM（統括 2026-12-14 の (c)、docs/155 §22）：回転の技が当たった止め（止めのコマ＋模擬の 0.04 倍）で、主人公の胸がカメラを向いたまま止まった（S1 種 11 の 47.4〜47.6 秒、bd 177、実時間 0.3 秒）。
  //   止めの間だけ、主人公の根を縦の軸で回し、胸がカメラから 105°（横向き）になる所まで進める（実時間で 1 秒に 1500° まで＝75° を 3 コマ。?frzv=）。止めが明けたら、実時間 0.12 秒で戻す。
  //   描く姿だけ（他のずれと同じく、次のコマの頭で pre が戻す）。模擬・当たり・カメラは変えない。?off=frzside で前
  const FRZS = !(R.query && R.query.get('off') && /frzside/.test(R.query.get('off'))), FZV = R.query && R.query.has('frzv') ? +R.query.get('frzv') : 1500, FZK = R.query && R.query.has('frzk') ? +R.query.get('frzk') : 4, FRZSL = !!(R.query && R.query.get('frzslow') === '1'),   /* 既定は切る：F1s が S1 0.083→0.133・S7 0.1→0.117 秒に延びた（正面へ入る 1 コマで縁へ跳ぶため）。docs/155 §24 */ FZ = { r: 0, pa: null, q: new THREE.Quaternion(), a: V(), b: V(), Y: new THREE.Vector3(0, 1, 0) };
  const FRZD = !(R.query && R.query.get('frzdir') === '0');
  CL.frzOn = FRZS;   // present.js の回り斬りの振り抜けの寄せ（mawC）は、この横向きの間は止める（docs/155 §24）
  const frzSide = (rdt) => { const S = R.combat && R.combat.sim && R.combat.sim(), pa = S && S.pa, spin = !!(pa && pa.def && pa.def.spin), frz = CL.isStop || !!(S && S.scale < 0.1), HB = hero.vrm && hero.vrm.humanoid;
    if (pa !== FZ.pa) { FZ.pa = pa; FZ.sg = 0; FZ.rl = false; FZ.fz = false; FZ.vs = 0; FZ.py = null; if (!spin) FZ.r = 0; }
    let aa = null; if (spin && HB) { const ls = HB.getRawBoneNode('leftShoulder') || HB.getRawBoneNode('leftUpperArm'), rs = HB.getRawBoneNode('rightShoulder') || HB.getRawBoneNode('rightUpperArm');
      if (ls && rs) { hero.root.updateMatrixWorld(true); ls.getWorldPosition(FZ.a); rs.getWorldPosition(FZ.b); const fx = FZ.b.z - FZ.a.z, fz = -(FZ.b.x - FZ.a.x), cf = camera.getWorldDirection(V()), y = Math.atan2(fx, fz);   /* 胸＝上 × (右肩 − 左肩)（qa の F1 と同じ）。pre が前のずれを戻した後の、素の胸 */
        if (FZ.py != null && !frz) { let dy = y - FZ.py; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; if (Math.abs(dy) > 0.004) FZ.vs = Math.sign(dy); FZ.dy = dy; } else FZ.dy = 0; FZ.py = y;   // 回る向き（止めの前の胸の回り）
        aa = y - Math.atan2(-cf.x, -cf.z); while (aa > Math.PI) aa -= 2 * Math.PI; while (aa < -Math.PI) aa += 2 * Math.PI; } }   // 胸とカメラへの向きの角（|aa| ≥ 75° で bd ≤ 105°）
    const lim = 75 * Math.PI / 180;
    // 横へ逃がす向き＝止めの後に体が進む向き（統括 2026-12-22、docs/155 §28）。present.js の寄せ（mawC）が胸を相手へ近い方から回すので、同じ向きへ逃がす。前（当たりまでの回りの逆）は、寄せの向きが逆だった時の振り抜けに合わせてあり、
    //   寄せを直した後は止めの明けで引き合って体が 1 コマおきに 40〜58° 振れた。?frzdir=0 で前
    if (FRZD && spin && aa != null && frz && !FZ.sg) { const en = getEnemy && getEnemy(); if (en && en.root) { hero.root.getWorldPosition(FZ.a); en.root.getWorldPosition(FZ.b); let de = Math.atan2(FZ.b.x - FZ.a.x, FZ.b.z - FZ.a.z) - FZ.py; de = Math.atan2(Math.sin(de), Math.cos(de)); FZ.sg = Math.abs(aa) > 0.5 ? Math.sign(aa) : Math.sign(de) || 1;   /* 正面から 30° より外なら近い縁へ（もう横を向いているのに、正面を回って反対の縁まで 190° 回していた）。正面の近くなら相手の側へ */ } CL.frzPa = pa; CL.frzSg = Math.abs(aa) < 75 * Math.PI / 180 ? FZ.sg : 0;   /* もう横を向いていて回さない時は、寄せの側を縛らない */ }
    if (spin && aa != null && (frz || FZ.r)) { if (!FZ.sg) FZ.sg = -FZ.vs || (Math.abs(aa) > 1e-3 ? Math.sign(aa) : (pa.alt ? 1 : -1));   /* 回す向きは振り抜けの向き＝当たりまでの胸の回りの逆（当たりの後、技の形は振り抜けて逆へ戻る：S1 種 11 は当たりまで +、後は −）。同じ向きへ回すと、抜く時に胸が正面を横切った。技ごとに初めに決めて保つ */
      const a2 = FZ.sg * aa, want = a2 < lim ? FZ.sg * (lim - a2) : 0;
      if (frz && FRZD && FZ.rl) { /* 一度止めが明けた後に挟まる止めのコマ：横向きの量をそのまま保つ（また回すと、抜く・回すが 1 コマおきに入れ替わった） */ }
      else if (frz) { FZ.fz = true;   /* この技で一度止まった（前の技の残りを抜いている間は、明けたことにしない） */ const st = FZV * Math.PI / 180 * Math.max(rdt, 1 / 240); FZ.r += Math.max(-st, Math.min(st, want - FZ.r)); }
      else { FZ.rl = FZ.fz; FZ.r *= Math.max(0, 1 - rdt / 0.12); if (Math.abs(FZ.r) < 1e-3) FZ.r = 0; } }   // 止めが明けたら実時間 0.12 秒で抜く（振り抜けの素の姿は胸をカメラから外していく。ゲームの時で抜くとスローの間 0.5 秒残り、振り抜けと重なって胸がまた正面を向いた）
    else if (FZ.r) { FZ.r *= Math.max(0, 1 - rdt / 0.12); if (Math.abs(FZ.r) < 1e-3) FZ.r = 0; }
    // CM（docs/155 §24、Q27）：遅い時（時の流れ 0.1〜0.7）の回転の技で、胸がカメラへの向きの ±45° の内を通る間は、回る向きへ先回りして縁（45°）まで進める（S3 のボス：崩れのスローで回り斬りが続き、正面を通る 1 回が実時間 0.5 秒）。
    //   素の回りが追いつくと要る分は 0 へ減るので、先回りは減らすだけ。速い時・止めの時は 0.12 秒で抜く。?off=frzside で前（止めの横向きと一緒に）
    { const slow = FRZSL && spin && !frz && S && S.scale < 0.7 && aa != null && FZ.vs, l2 = 45 * Math.PI / 180;
      if (pa !== FZ.pa2) { FZ.pa2 = pa; FZ.s = 0; FZ.wasF = false; }
      if (slow && FZ.wasF && FZ.r) { FZ.s = (FZ.s || 0) + FZ.r; FZ.r = 0; }   // 止めが明けてスローへ：止めの横向きをそのまま先回りへ渡す（抜くと胸が正面を横切り直した）
      if (slow) { const a3 = FZ.vs * aa; let s3 = FZ.vs * (FZ.s || 0); const t3 = a3 + s3;
        if (Math.abs(t3) < l2) s3 += (FZK - 1) * Math.max(0, FZ.vs * (FZ.dy || 0));   // 正面の ±45° の内は FZK 倍の速さで回す
        if (a3 + s3 >= l2) s3 = Math.max(0, Math.min(s3, Math.max(l2 - a3, 0)));   // 縁を越えたら縁で待ち、素の回りが追いつけば 0 へ
        if (a3 >= l2 && s3 > 0) s3 = 0; FZ.s = FZ.vs * s3; }
      else if (FZ.s) { FZ.s *= Math.max(0, 1 - rdt / 0.12); if (Math.abs(FZ.s) < 1e-3) FZ.s = 0; }
      FZ.wasF = frz; }
    const rT = (FZ.r || 0) + (FZ.s || 0);
    if (rT) { FZ.q.setFromAxisAngle(FZ.Y, rT); hero.root.quaternion.premultiply(FZ.q); const qi = FZ.q.clone().invert(); CL.undo.push(() => hero.root.quaternion.premultiply(qi)); hero.root.updateMatrixWorld(true); CL.stat.frzSide = (CL.stat.frzSide || 0) + 1; } };
  CL.post = (rdt) => {
    if (FRZS) frzSide(rdt);
    const k0 = shK(); let camV = null, roll = 0, pitch = 0;
    for (let i = CL.act.length - 1; i >= 0; i--) { const A = CL.act[i], t = A.t; A.t += rdt; A.f++;
      if (A.kind === 'land') { if (t > 0.3) { CL.act.splice(i, 1); continue; } const ck = Math.exp(-t / 0.08) * Math.cos(2 * Math.PI * t / 0.24); camV = (camV || V()).addScaledVector(UP, A.cam * ck * k0); pitch += A.pit * ck * k0; continue; }
      if (A.kind === 'turn') { if (t > 0.3) { CL.act.splice(i, 1); continue; } const ck = Math.exp(-t / 0.06) * A.k, rt = V().set(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize(), so = -A.sg * (rt.x >= 0 ? 1 : -1);   // so：画面の横での外（加速の逆）
        camV = (camV || V()).addScaledVector(rt, so * 0.015 * ck * k0); roll += so * 0.4 * 0.0174533 * ck * k0; continue; }
      const K = A.K, e = A.e, hold = A.n / 60;
      if (t > 0.45 || !e || e.disposed) { CL.act.splice(i, 1); continue; }
      // 震え：止めの間＋2 コマ。周期 per コマで向きを返す（cos）。弓（heft < 0.5）は震えない
      const tr = A.tremble && !NOTREM && t < hold + 2 / 60 ? Math.cos(2 * Math.PI * (A.f - 1) / A.per) * (1 - t / (hold + 3 / 60)) * A.s : 0, pk = pushK(t);
      if (A.kind !== 'issen' || !(e.ext && e.ext.tq)) { if (K.trh || A.ph) shift(hero.root, A.dir.clone().multiplyScalar(-(K.trh * tr + A.ph * pk))); if ((K.tre || A.pe) && e.root.visible) shift(e.root, A.dir.clone().multiplyScalar(K.tre * tr + A.pe * pk)); }
      // カメラ：力の向き（f）＋画面の横（side）＋下（× heft）。当たったコマに最大、0.08 秒で約 1/e。止めの中は震えのコマで横を返す
      const ck = Math.exp(-t / 0.08), amp = K.cam * A.s * ck * k0, rt = V().set(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize();
      const tw = tr !== 0 ? Math.sign(tr) : 1;
      camV = (camV || V()).addScaledVector(A.dir, K.f * amp).addScaledVector(rt, K.side * amp * A.sg * tw).addScaledVector(UP, -0.3 * amp * clamp(A.heft, 0.35, 1.3));
      roll += K.roll * 0.0174533 * A.sg * ck * k0 * tw * A.s; }
    if (camV && camV.lengthSq() > 1e-10) shift(camera, camV);
    if (Math.abs(roll) > 1e-6) { const qr = new THREE.Quaternion().setFromAxisAngle(ZA, roll); camera.quaternion.multiply(qr); const qi = qr.clone().invert(); CL.undo.push(() => camera.quaternion.multiply(qi)); }
    if (Math.abs(pitch) > 1e-6) { const qp = new THREE.Quaternion().setFromAxisAngle(XA, pitch); camera.quaternion.multiply(qp); const qi = qp.clone().invert(); CL.undo.push(() => camera.quaternion.multiply(qi)); }   // 上を向く＝画が下へ
    if (camV || roll || pitch) camera.updateMatrixWorld(true);
    // 画面の縁の白（一拍・とどめ）：1 コマ目に最大、3 コマで消える
    if (post && post.comp && post.comp.uEdgeW) { post.comp.uEdgeW.value = CL.edge; CL.edge = CL.edge > 0.02 ? CL.edge * 0.5 : 0; }
  };
  CL.clear = () => { CL.pre(); CL.act.length = 0; CL.stopN = 0; CL.edge = 0; if (post && post.comp && post.comp.uEdgeW) post.comp.uEdgeW.value = 0; };
  R.bus.on('title', () => CL.clear()); R.bus.on('duel:start', (d) => { if (!(d && d.arrive)) CL.clear(); });
  CL.STOP = STOP;
  return CL;
}
