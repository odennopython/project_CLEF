// cam.js：追走カメラ（docs/63 §2 の案 A を基準に、docs/68 §3.3 の「空を主役に・地平線を下 4 割へ」を足した）。
// 基準：二人の背中の少し後ろ（相手側へ寄る）、逆光の太陽へ向かう。予兆と刀は「後ろ姿」で読む（docs/63 §2）。
// 演出（docs/75 §10）：弾き＝前へ一押し（寄って戻る）／一拍＝寄って保つ（近い寄り）／斬りの決め（3太刀目）＝低く回り込む短いカット／
//   入場＝路面すれすれの逆光から立ち上がる／とどめ＝逆光の低いアングル→間（ゆっくり引く）。
// 酔いの配慮（docs/62 §6・docs/68 T15）：なじみと回り込みの向きの変化は 1 秒に CFG.maxDeg 度まで（カットの瞬間は除く）、傾きは 2° まで、揺れは ride の半分。
//   カットは 1.5 秒に 1 回まで。予兆のあいだ（R.state.tell）は特別なカットを始めず、出ているカットはすぐ基準へなじませて戻す（docs/63 §4-2 予兆ロック）。
// 調整用（原理31）：?camduel=px,py,pz,lx,ly,lz,fov で基準の追走を上書き（撮影の比較用）。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makeCam(camera, ride) {
  const R = window.RIDE || {};
  const C = { mode: 'open', k: 4, side: 1, fov: 58, pos: V(), look: V(), tpos: V(), tlook: V(), tfov: 58, punch: 0, punchT: 0, punchD: 0.2, kick: V(), kickT: 0, kickD: 0.1, shake: 0, shakeT: 0, shakeD: 0.1, t: 0, modeT: 0, inited: false, latchSide: 0,
    push: 0, pushT: 9, pushD: 0.3, roll: 0, cut: null, lastCut: -9, stat: { maxDegS: 0, maxRollDeg: 0, cuts: 0, frames: 0 } };
  const CFG = { maxDeg: 40, maxRoll: 2 * Math.PI / 180 };   // なじみの向きの変化の上限（度/秒）。回り込みのカットそのものは 1 秒に 20° 前後
  const SHOT = {   // 乗り物の座標（主人公＝原点、相手＝+x）。pos・look は主人公の位置からの相対
    open: { pos: [-0.6, 0.38, 3.2], look: [1.2, 2.6, -14], fov: 64 },   // 入場：低い逆光（路面と太陽）
    intro: { pos: [0.4, 1.3, 4.6], look: [0.9, 2.4, -14], fov: 58 },
    // 基準の追走：少し低い「あおり」（高さ 0.95m、旧 1.38m）で相手側へ寄せる。身長が画面の高さの約 0.39（旧 0.36）、空 8〜15%（旧 7〜12%）、横斬りの予兆の棒の先は画面の右端から 11% 内（旧 6%）。
    //  もっと低く近い案（高さ 0.85m、身長 0.44）は棒の先が画面の外へ出て予兆が読めなかったので捨てた（docs/75 §10.2）
    duel: { pos: [0.85, 0.95, 3.5], look: [1.4, 3.3, -14], fov: 56 },
    parry: { pos: [0.72, 1.12, 2.55], look: [1.0, 1.75, -8], fov: 44 },  // 一拍：寄って保つ（接点を画面の中央上に）
    finisher: { pos: [-0.15, 0.36, 3.3], look: [1.45, 2.35, -8], fov: 54 },  // とどめ：主人公側の低い後ろから見上げる＝二人を夕日の逆光に（光の一線が空を背に走る）
    run: { pos: [-1.1, 1.9, 5.2], look: [0.2, 3.6, -20], fov: 60 },     // 勝負のあと：引いて空を見る（間）
    win: { pos: [-1.1, 1.9, 5.2], look: [0.2, 3.6, -20], fov: 60 },
  };
  if (R.query && R.query.has('camduel')) { const a = R.query.get('camduel').split(',').map(Number); if (a.length >= 7 && a.every(isFinite)) SHOT.duel = { pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6] }; }
  C.SHOT = SHOT;
  // 安全の設定（ui.js が R.cfg.motion を置く：flash／shake ＝ 'off'｜'low'｜既定。prefers-reduced-motion で既定は弱い。docs/66 §2）。揺れ・寄り・回り込みはこれで弱める
  const motK = (k) => { const m = R.cfg && R.cfg.motion, v = m && m[k]; return v === 'off' ? 0 : v === 'low' ? 0.4 : 1; }; C.motK = motK;
  C.go = (name, o = {}) => { if (!SHOT[name]) name = 'duel'; C.mode = name; C.k = o.k || 6; C.side = o.side || 1; C.modeT = 0; if (o.snap) C.snap = true; if (name !== 'duel' && C.cut) C.cut = null; };
  C.shot = () => false;   // 決め打ちのカット（ride の CAM）は縦切りでは作らない
  C.punchIn = (deg, t) => { deg *= Math.max(0.3, motK('shake')); C.punch = Math.min(C.punch, deg); C.punchT = 0; C.punchD = t || 0.2; };   // combat の rig.punch(−5, 0.18)：画角を縮める＝寄る
  C.pushIn = (m, t) => { m *= motK('shake'); C.push = Math.max(C.push * Math.max(0, 1 - C.pushT / C.pushD), m); C.pushT = 0; C.pushD = t || 0.3; };   // 前へ一押し（m）：0.04 秒で入り、残りで戻す
  C.kickBy = (dx, dy, t) => { C.kick.set(dx, dy, 0); C.kickT = 0; C.kickD = t || 0.1; };
  C.shakeBy = (a, t) => { a *= motK('shake'); if (a * 0.5 > C.shake * (1 - C.shakeT / C.shakeD)) { C.shake = a * 0.5; C.shakeT = 0; C.shakeD = t || 0.15; } };   // ride の揺れの半分（遠さを壊さない）
  // 短いカット（基準の追走の上に一時だけ乗る）。予兆の間・前のカットから 1.5 秒以内は出さない
  const CUTS = {
    // 斬りの決め：主人公の外側の低い所へ切り、相手を中心にゆっくり回り込む（0.55 秒で 11°＝20°/秒）。相手は画面の右のまま（左右を変えない＝docs/63 §4-1）
    low: { dur: 0.55, ctr: [1.35, 0.95, 0.1], r: 3.3, az0: -38, az1: -27, y0: 0.42, y1: 0.55, lookY: 1.5, fov0: 52, fov1: 50, roll: -1.6 },
  };
  C.cutTo = (name) => { const c = CUTS[name], mk = motK('shake'); if (!c || C.mode !== 'duel' || mk === 0) return false; if (C.t - C.lastCut < 1.5 || (R.state && R.state.tell)) return false; C.cut = { c, t: 0, name, sweep: mk }; C.lastCut = C.t; C.snap = true; C.stat.cuts++; return true; };
  const base = V(), tmp = V(), fwd = V(), fwd0 = V(), up = V(), q = new THREE.Quaternion();
  let prevFwd = null;
  C.update = (rdt, hero, enemy) => {
    C.t += rdt; C.modeT += rdt; const S = SHOT[C.mode];
    base.set(0, 0, 0); if (hero) { base.x = hero.root.position.x * 0.5; }   // 主人公の横ずらしに半分ついていく
    const ex = enemy && enemy.root.visible ? enemy.root.position.x : 1.9, ez = enemy && enemy.root.visible ? THREE.MathUtils.clamp(enemy.root.position.z, -3, 3) : 0, sg = Math.sign(ex || 1);
    C.tpos.set(base.x + S.pos[0] * sg, S.pos[1], S.pos[2] + Math.max(0, ez) * 0.25);
    C.tlook.set(base.x + S.look[0] * sg, S.look[1], S.look[2]);
    let troll = 0;
    if (C.mode === 'run' || C.mode === 'win') { const qq = Math.min(1, C.modeT / 2.5); C.tpos.z += qq * 1.2; C.tpos.y += qq * 0.4; }   // 間：ゆっくり引く
    if (C.mode === 'finisher') { const qq = Math.min(1, C.modeT / 1.6); C.tpos.z -= qq * 0.35; C.tpos.y += qq * 0.08; }   // とどめ：止め絵のあいだにじわりと寄る（0.2m/秒）
    if (C.mode === 'parry') { const qq = Math.min(1, C.modeT / 0.6); C.tpos.z -= qq * 0.18; }   // 一拍：保ちながら少しだけ寄り続ける
    C.tfov = S.fov;
    // 短いカット：予兆が来たら打ち切ってなじませる
    let cutK = 0;
    if (C.cut) { const cc = C.cut, c = cc.c; cc.t += rdt; if (cc.t >= c.dur || (R.state && R.state.tell) || C.mode !== 'duel') { C.cut = null; C.snap = true; }   // カットで戻す（なじませると 1 秒に 200° を超えて振れた。実測 docs/75 §10.2）
      else { const u = cc.t / c.dur, e = u * u * (3 - 2 * u), az = (c.az0 + (c.az1 - c.az0) * e * cc.sweep) * Math.PI / 180, y = c.y0 + (c.y1 - c.y0) * e;
        const cx = base.x + c.ctr[0] * sg, cz = c.ctr[2] + Math.max(0, ez) * 0.25;
        C.tpos.set(cx + Math.sin(az) * c.r * sg, y, cz + Math.cos(az) * c.r); C.tlook.set(cx + 0.25 * sg, c.lookY, cz - 1.2); C.tfov = c.fov0 + (c.fov1 - c.fov0) * e; troll = c.roll * Math.PI / 180 * sg; cutK = 1; } }
    const snap = C.snap, kk = snap || cutK ? 1 : 1 - Math.exp(-rdt * C.k); C.snap = false;
    if (!C.inited) { C.pos.copy(C.tpos); C.look.copy(C.tlook); C.fov = C.tfov; C.inited = true; }
    fwd0.subVectors(C.look, C.pos).normalize();
    C.pos.lerp(C.tpos, kk); C.look.lerp(C.tlook, kk); C.fov += (C.tfov - C.fov) * kk;
    if (!(snap || cutK)) { tmp.subVectors(C.look, C.pos); const L0 = tmp.length(); fwd.copy(tmp).normalize(); const ang = Math.acos(Math.min(1, Math.max(-1, fwd.dot(fwd0)))), lim = CFG.maxDeg * Math.PI / 180 * rdt;   // なじみの向きの変化を上限で抑える（酔いの配慮）
      if (ang > lim && ang > 1e-5) { q.setFromUnitVectors(fwd0, fwd); const qq = new THREE.Quaternion().slerp(q, lim / ang); fwd.copy(fwd0).applyQuaternion(qq); C.look.copy(C.pos).addScaledVector(fwd, L0); } }
    C.roll += (Math.max(-CFG.maxRoll, Math.min(CFG.maxRoll, troll)) - C.roll) * (1 - Math.exp(-rdt * 8));
    // 寄り（punch）：0.03 秒で入り、残りで戻す
    C.punchT += rdt; let pf = 0; if (C.punch < 0) { const u = C.punchT / C.punchD; pf = u < 0.15 ? C.punch * (u / 0.15) : C.punch * Math.max(0, 1 - (u - 0.15) / 0.85); if (u >= 1) C.punch = 0; }
    C.pushT += rdt; let pz = 0; if (C.push > 0) { const u = C.pushT / C.pushD; pz = u < 0.13 ? C.push * (u / 0.13) : C.push * Math.max(0, 1 - (u - 0.13) / 0.87) ** 2; if (u >= 1) C.push = 0; }
    C.kickT += rdt; const ku = Math.max(0, 1 - C.kickT / C.kickD);
    C.shakeT += rdt; const su = Math.max(0, 1 - C.shakeT / C.shakeD), sa = C.shake * su * su;
    // 前へ一押し：視線の向きへ pz（m）
    fwd0.subVectors(C.look, C.pos).normalize();
    camera.position.copy(C.pos).addScaledVector(fwd0, pz).add(tmp.set(C.kick.x * ku + sa * Math.sin(C.t * 71), C.kick.y * ku + sa * Math.sin(C.t * 53 + 1), pf * -0.03));
    camera.fov = C.fov + pf; camera.updateProjectionMatrix();
    ride.updateMatrixWorld(true); camera.position.applyMatrix4(ride.matrixWorld); tmp.copy(C.look).applyMatrix4(ride.matrixWorld);
    camera.up.set(0, 1, 0); camera.lookAt(tmp);
    if (Math.abs(C.roll) > 1e-4) { camera.getWorldDirection(fwd); q.setFromAxisAngle(fwd, C.roll); camera.quaternion.premultiply(q); }
    camera.updateMatrixWorld(true);
    // 酔いの測り：なじみ・回り込みの向きの変化（度/秒。カットの瞬間と揺れは除く）
    camera.getWorldDirection(fwd);
    if (prevFwd && !snap && rdt > 0) { const d = Math.acos(Math.min(1, Math.max(-1, fwd.dot(prevFwd)))) * 180 / Math.PI / rdt; if (sa < 1e-4 && d < 400) C.stat.maxDegS = Math.max(C.stat.maxDegS, d); }
    prevFwd = (prevFwd || V()).copy(fwd); C.stat.maxRollDeg = Math.max(C.stat.maxRollDeg, Math.abs(C.roll) * 180 / Math.PI); C.stat.frames++;
  };
  return C;
}
