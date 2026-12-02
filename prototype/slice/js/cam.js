// cam.js：追走カメラ（docs/63 §2 の案 A を基準に、docs/68 §3.3 の「空を主役に・地平線を下 4 割へ」を足した）。
// 基準：二人の背中の少し後ろ（相手側へ寄る）、逆光の太陽へ向かう。予兆と刀は「後ろ姿」で読む（docs/63 §2）。
// 演出：弾き＝短く寄る（punch）／一拍＝もう一段寄って 0.4 秒保つ／入場＝路面すれすれの逆光から立ち上がる／とどめ＝相手側へ回り込んだ低い寄り→間（ゆっくり引く）。
// カメラは遅く、止まる時は止まる（柱10）。揺れは小さく、減衰する。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makeCam(camera, ride) {
  const C = { mode: 'open', k: 4, side: 1, fov: 58, pos: V(), look: V(), tpos: V(), tlook: V(), tfov: 58, punch: 0, punchT: 0, punchD: 0.2, kick: V(), kickT: 0, kickD: 0.1, shake: 0, shakeT: 0, shakeD: 0.1, t: 0, modeT: 0, inited: false, latchSide: 0 };
  const SHOT = {   // 乗り物の座標（主人公＝原点、相手＝+x）。pos・look は主人公の位置からの相対
    open: { pos: [-0.6, 0.38, 3.2], look: [1.2, 2.6, -14], fov: 64 },   // 入場：低い逆光（路面と太陽）
    intro: { pos: [0.4, 1.3, 4.6], look: [0.9, 2.4, -14], fov: 58 },
    duel: { pos: [0.45, 1.38, 3.8], look: [0.75, 2.3, -14], fov: 56 },  // 基準の追走（地平線は画面の下寄り、空が上半分）
    parry: { pos: [0.6, 1.36, 3.5], look: [0.85, 1.9, -12], fov: 52 },  // 一拍：一段寄る
    finisher: { pos: [-0.9, 0.72, 3.5], look: [1.0, 1.75, -8], fov: 50 },  // とどめ：主人公側の低い後ろから、逆光に二人を（倒れた相手は画面の右へ置いていかれる）
    run: { pos: [-1.1, 1.9, 5.2], look: [0.2, 3.6, -20], fov: 60 },     // 勝負のあと：引いて空を見る（間）
    win: { pos: [-1.1, 1.9, 5.2], look: [0.2, 3.6, -20], fov: 60 },
  };
  C.go = (name, o = {}) => { if (!SHOT[name]) name = 'duel'; C.mode = name; C.k = o.k || 6; C.side = o.side || 1; C.modeT = 0; if (o.snap) C.snap = true; };
  C.shot = () => false;   // 決め打ちのカット（ride の CAM）は縦切りでは作らない
  C.punchIn = (deg, t) => { C.punch = Math.min(C.punch, deg); C.punchT = 0; C.punchD = t || 0.2; };   // combat の rig.punch(−5, 0.18)：画角を縮める＝寄る
  C.kickBy = (dx, dy, t) => { C.kick.set(dx, dy, 0); C.kickT = 0; C.kickD = t || 0.1; };
  C.shakeBy = (a, t) => { if (a * 0.5 > C.shake * (1 - C.shakeT / C.shakeD)) { C.shake = a * 0.5; C.shakeT = 0; C.shakeD = t || 0.15; } };   // ride の揺れの半分（遠さを壊さない）
  const base = V(), tmp = V();
  C.update = (rdt, hero, enemy) => {
    C.t += rdt; C.modeT += rdt; const S = SHOT[C.mode];
    base.set(0, 0, 0); if (hero) { base.x = hero.root.position.x * 0.5; }   // 主人公の横ずらしに半分ついていく
    const ex = enemy && enemy.root.visible ? enemy.root.position.x : 1.9, ez = enemy && enemy.root.visible ? THREE.MathUtils.clamp(enemy.root.position.z, -3, 3) : 0;
    C.tpos.set(base.x + S.pos[0] * Math.sign(ex || 1), S.pos[1], S.pos[2] + Math.max(0, ez) * 0.25);
    C.tlook.set(base.x + S.look[0] * Math.sign(ex || 1), S.look[1], S.look[2]);
    if (C.mode === 'run' || C.mode === 'win') { const q = Math.min(1, C.modeT / 2.5); C.tpos.z += q * 1.2; C.tpos.y += q * 0.4; }   // 間：ゆっくり引く
    C.tfov = S.fov;
    const kk = C.snap ? 1 : 1 - Math.exp(-rdt * C.k); C.snap = false;
    if (!C.inited) { C.pos.copy(C.tpos); C.look.copy(C.tlook); C.fov = C.tfov; C.inited = true; }
    C.pos.lerp(C.tpos, kk); C.look.lerp(C.tlook, kk); C.fov += (C.tfov - C.fov) * kk;
    // 寄り（punch）：0.03 秒で入り、残りで戻す
    C.punchT += rdt; let pf = 0; if (C.punch < 0) { const u = C.punchT / C.punchD; pf = u < 0.15 ? C.punch * (u / 0.15) : C.punch * Math.max(0, 1 - (u - 0.15) / 0.85); if (u >= 1) C.punch = 0; }
    C.kickT += rdt; const ku = Math.max(0, 1 - C.kickT / C.kickD);
    C.shakeT += rdt; const su = Math.max(0, 1 - C.shakeT / C.shakeD), sa = C.shake * su * su;
    camera.position.copy(C.pos).add(tmp.set(C.kick.x * ku + sa * Math.sin(C.t * 71), C.kick.y * ku + sa * Math.sin(C.t * 53 + 1), pf * -0.03));
    camera.fov = C.fov + pf; camera.updateProjectionMatrix();
    ride.updateMatrixWorld(true); camera.position.applyMatrix4(ride.matrixWorld); tmp.copy(C.look).applyMatrix4(ride.matrixWorld); camera.lookAt(tmp); camera.updateMatrixWorld(true);
  };
  return C;
}
