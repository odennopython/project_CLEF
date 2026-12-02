// cam.js（slice2、docs/77 §3・docs/78）：縦画面のカメラ。prototype/kaze の updateCamera を three へ移した（値は同じ）。
// 形：旧作『風の伝説』と同じ「自分の背の肩越しに相手を見る」。相手はいつも画面の上＝上へはじく＝相手へ、が変わらない（向きは模擬の S.camYaw＝操作の基準と同じ物を使う）。
//   後ろ 5.2m＋(間合い−3)×0.45、高さ 2.2m、肩越し 0.75m、注視＝二人の間の 62%・高さ 1.6m、縦の画角 54°、画を上へ 9%（親指の場所を空け、空を上に取る）。
// 技で寄って戻す：予兆＝0.32m 寄り 0.1m 下がり画角 −2.4°／弾き＝画角 5°（一拍 8°）の一蹴り＋ばね／跳び込み＝外へ振って見上げる／とどめ＝二つの画（カット）。
// 酔いの配慮：向きの変化は 150°/秒まで（模擬の上限）、位置のなじみ 12/秒、揺れは m で 0.05〜0.18（設定で弱める）。180° の入れ替わりととどめだけ切る。
// 道の外へ出ない：カメラの横位置を道幅の内に留める（回り込んで横を向いた時に家の中へ入らない）。留めたぶん少し上げる。
// 座標：模擬 (x, z) → 乗り物の座標 (x, y, −z)。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180;

export function makeCam(camera, ride, o = {}) {
  const R = window.RIDE || {};
  const C = { px: 0, py: 3, pz: -5, lx: 0, ly: 1, lz: 2, fov: 54, init: false, fovKick: 0, ten: 0, shake: 0, kx: 0, ky: 0, kvx: 0, kvy: 0, cine: null, swing: 0, slowIn: 0, t: 0, yaw: 0, win: 0, xLim: o.xLim || 5.0, shift: 0.04, lookSide: 0.3,
    stat: { pH: [], eH: [], pY: [], eY: [], out: 0, n: 0, maxDegS: 0, cuts: 0, frames: 0, clampN: 0 } };
  const motK = (k) => { const m = R.cfg && R.cfg.motion, v = m && m[k]; return v === 'off' ? 0 : v === 'low' ? 0.4 : 1; }; C.motK = motK;
  C.kick = (amp) => { const k = motK('shake'); C.kvx += (Math.random() - 0.5) * amp * 9 * k; C.kvy += amp * 6 * k; };
  C.fovPunch = (deg) => { C.fovKick = Math.max(C.fovKick, deg * Math.max(0.3, motK('shake'))); };
  C.shakeBy = (a) => { C.shake = Math.max(C.shake, a * motK('shake')); };
  C.cut = () => { C.init = false; C.stat.cuts++; };
  // とどめ：二つの画（相手の向こうの低い所から駆けてくる主人公 0.75 秒 → 抜けた先から残心 1.3 秒）。戻りはカット
  C.issen = (S) => { const E = S.e, f = S.dirPE(), sx = -f.z, sz = f.x;
    C.cine = { t: 0, idx: -1, shots: [{ dur: 0.75, pos: [E.x + f.x * 6.4 + sx * 0.9, 0.6, E.z + f.z * 6.4 + sz * 0.9], look: [E.x + f.x * 1.2, 1.3, E.z + f.z * 1.2], fov: 46 }, { dur: 1.3, pos: [E.x + f.x * 5.2 - sx * 1.4, 1.5, E.z + f.z * 5.2 - sz * 1.4], look: [E.x, 1.3, E.z], fov: 50 }] }; };
  if (R.query && R.query.has('cam')) { const a = R.query.get('cam').split(',').map(Number); C.ovr = { camBack: a[0], camH: a[1], camSide: a[2], camLookY: a[3], camFov: a[4] }; if (isFinite(a[5])) C.shift = a[5]; if (isFinite(a[6])) C.lookSide = a[6]; }   // 調整用：?cam=後ろ,高さ,肩越し,注視の高さ,画角,画を上へ
  const tmp = V(), tmp2 = V(), fwd = V(), prev = V(); let hasPrev = false;
  const FAKE = { p: { x: 0, z: 0 }, e: { x: 0, z: 4.5 }, camYaw: 0, gt: 0, rt: 0, mode: 'title', pa: null, action: null, dirPE: () => ({ x: 0, z: 1, d: 4.5 }) };
  C.update = (rdt, S0, K, hero, enemy) => {
    if (C.ovr) for (const k in C.ovr) if (isFinite(C.ovr[k])) K[k] = C.ovr[k];
    const S = S0 || FAKE, P = S.p, f = S.dirPE(); C.t += rdt; const dt = rdt;
    let tp, tl, tfov = K.camFov, cut = false;
    if (C.cine) { const cn = C.cine; cn.t += dt; let acc = 0, sh = null, idx = 0; for (let i = 0; i < cn.shots.length; i++) { if (cn.t < acc + cn.shots[i].dur) { sh = cn.shots[i]; idx = i; break; } acc += cn.shots[i].dur; }
      if (!sh) { C.cine = null; if (S0) S0.camCut = true; C.init = false; } else { tp = sh.pos.slice(); tp[0] = clamp(tp[0], -C.xLim, C.xLim); const u = (cn.t - acc) / sh.dur; tp[1] += u * 0.15; tl = sh.look; tfov = sh.fov; if (cn.idx !== idx) { cn.idx = idx; cut = true; C.stat.cuts++; } } }
    if (!C.cine) {
      const wv = S.mode === 'victory' ? Math.min(1, C.win * 2.2) : 0, wr = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
      const yaw = S.camYaw + wr(0 - S.camYaw) * wv, Fx = Math.sin(yaw), Fz = Math.cos(yaw), Rx = Fz, Rz = -Fx; if (wv > 0) { f.x += (0 - f.x) * wv; f.z += (1 - f.z) * wv; }   // 勝った後は、流れの先（夕日）へ向き直って引く
      const pa = S.pa, air = pa && pa.def.spin && pa.def.jump >= 1 ? Math.sin(Math.PI * clamp((S.gt - pa.t0) / pa.def.dur, 0, 1)) : 0;
      C.swing += ((air ? 1 : 0) - C.swing) * Math.min(1, dt * 7);
      C.win += ((S.mode === 'victory' || S.mode === 'title' ? 1 : 0) - C.win) * Math.min(1, dt * 0.9);   // 勝った後：引いて空を見る（間）
      const far = Math.max(0, Math.min(f.d, 7) - 3);
      const back = K.camBack + far * K.camBackK + C.swing * 1.0 + C.win * 1.4, side = K.camSide + C.swing * 0.9, hgt = K.camH + far * 0.18 - C.swing * 0.4 + C.win * 0.3;   // 跳び込み：外へ振り、下げて見上げる。kaze は 0.5m 寄ったが、体の厚みのある人物では頭が画面の上へ出たので 0.5m 引く
      tp = [P.x - Fx * back + Rx * side, hgt, P.z - Fz * back + Rz * side];
      const lk = Math.min(f.d, 7) * K.camLook, ls = C.lookSide; tl = [P.x + f.x * lk + Rx * ls, K.camLookY + C.swing * 0.7 + C.win * 1.1, P.z + f.z * lk + Rz * ls];   // 注視点を少し右へ＝主人公は左下、相手は右上（体の厚みのある人物では、真後ろからだと主人公が相手を隠す）
      const a = S.action; let tn = 0; if (S.mode === 'attack' && a && !a.resolved) tn = Math.pow(clamp((S.gt - a.t0) / Math.max(0.01, a.T - a.t0), 0, 1), 2.2);
      C.ten += (tn - C.ten) * Math.min(1, dt * (tn > C.ten ? 7 : 3));
      tp[0] += Fx * 0.32 * C.ten; tp[2] += Fz * 0.32 * C.ten; tp[1] -= 0.1 * C.ten; tfov -= C.ten * 2.4;
      // 弾き・見切りのスローの間、すこし寄る（オーナーの指示 2026-12-02）：0.7m 寄り、画角 −3°。スローが明けると戻る
      C.slowIn += (((S.rt < S.slowUntil && S.slowScale < 0.5) ? 1 : 0) - C.slowIn) * Math.min(1, dt * 6); { const si = C.slowIn * (1 - C.swing); tp[0] += Fx * 0.7 * si; tp[2] += Fz * 0.7 * si; tp[1] -= 0.15 * si; tfov -= 3 * si; }   // 跳び込みの間は寄らない（頭が画面の上へ出る）
      // 道の外へ出ない（家・電柱の内側に留める）。留めたぶん上げて、主人公の頭越しに見る
      const ox = tp[0]; tp[0] = clamp(tp[0], -C.xLim, C.xLim); const cl = Math.abs(ox - tp[0]); if (cl > 0.01) { tp[1] += cl * 0.45; C.stat.clampN++; }
    }
    if (S0 && S0.camCutN !== C.cutN) { if (C.cutN !== undefined && S0.camCutN) { C.init = false; C.stat.cuts++; } C.cutN = S0.camCutN; }   // 模擬が向きを切った（180° の入れ替わり）＝位置もなじませずに切る
    const snap = !C.init || cut;
    if (snap) { C.px = tp[0]; C.py = tp[1]; C.pz = tp[2]; C.lx = tl[0]; C.ly = tl[1]; C.lz = tl[2]; C.fov = tfov; C.init = true; }
    const k = 1 - Math.exp(-dt * (C.cine ? 9 : K.camPosK));
    C.px += (tp[0] - C.px) * k; C.py += (tp[1] - C.py) * k; C.pz += (tp[2] - C.pz) * k; C.lx += (tl[0] - C.lx) * k; C.ly += (tl[1] - C.ly) * k; C.lz += (tl[2] - C.lz) * k;
    C.fovKick = Math.max(0, C.fovKick - dt * 18); C.shake = Math.max(0, C.shake - dt * 0.5);
    C.kvx += (-120 * C.kx - 14 * C.kvx) * dt; C.kx += C.kvx * dt; C.kvy += (-120 * C.ky - 14 * C.kvy) * dt; C.ky += C.kvy * dt;
    C.fov += (tfov - C.fov) * k;
    // 向きの変化に上限（酔いの配慮）：位置のなじみと横への抜けで視線が速く振れた（実測 279°/秒）ので、視線の向きそのものを 1 秒に camYawMax 度までに抑える（カットの瞬間は除く）
    if (!snap && C.hasDir) { const dx = C.lx - C.px, dy = C.ly - C.py, dz = C.lz - C.pz, L0 = Math.hypot(dx, dy, dz) || 1; tmp.set(dx / L0, dy / L0, dz / L0); const ang = Math.acos(clamp(tmp.dot(C.dir), -1, 1)), lim = K.camYawMax * DEG * dt;
      if (ang > lim && ang > 1e-5) { tmp2.copy(C.dir).lerp(tmp, lim / ang).normalize(); C.lx = C.px + tmp2.x * L0; C.ly = C.py + tmp2.y * L0; C.lz = C.pz + tmp2.z * L0; tmp.copy(tmp2); } C.dir.copy(tmp); }
    else { C.dir = C.dir || V(); C.dir.set(C.lx - C.px, C.ly - C.py, C.lz - C.pz).normalize(); C.hasDir = true; }
    const t = C.t * 1000, sk = C.shake * K.shake;
    // 乗り物の座標へ（z を反転）。揺れとばねの一蹴りは画面の右・上へ
    camera.position.set(C.px + Math.sin(t * 0.091) * sk, C.py + Math.sin(t * 0.077) * sk * 0.7, -(C.pz + Math.cos(t * 0.083) * sk * 0.5));
    tmp.set(C.lx, C.ly, -C.lz);
    fwd.copy(tmp).sub(camera.position).normalize(); tmp2.set(-fwd.z, 0, fwd.x).normalize();   // 右
    camera.position.addScaledVector(tmp2, C.kx * 0.08); camera.position.y += C.ky * 0.05;
    camera.fov = C.fov - C.fovKick; camera.updateProjectionMatrix();
    ride.updateMatrixWorld(true); camera.position.applyMatrix4(ride.matrixWorld); tmp.applyMatrix4(ride.matrixWorld);
    camera.up.set(0, 1, 0); camera.lookAt(tmp); camera.updateMatrixWorld(true);
    // 酔いの測り：向きの変化（度/秒。カットの瞬間と揺れの間は除く）
    camera.getWorldDirection(fwd);
    if (hasPrev && !snap && rdt > 0) { const d = Math.acos(clamp(fwd.dot(prev), -1, 1)) / DEG / rdt; if (sk < 1e-4 && Math.abs(C.kx) < 0.02 && d < 600) C.stat.maxDegS = Math.max(C.stat.maxDegS, d); }
    prev.copy(fwd); hasPrev = true; C.stat.frames++;
    // 構図の測り（身長の画面比・足の位置・はみ出し）
    if (S0 && hero && enemy && enemy.root.visible && !C.cine && !['intro', 'victory', 'falling', 'defeat'].includes(S.mode)) { const st = C.stat, pr = (v) => { tmp.copy(v).project(camera); return [tmp.x * 0.5 + 0.5, 0.5 - tmp.y * 0.5, tmp.z]; };
      const ph = pr(hero.head(tmp2).add(V(0, 0.15, 0))), pf = pr(hero.root.getWorldPosition(tmp2)), eh = pr(enemy.head(tmp2).add(V(0, 0.15, 0))), ef = pr(enemy.root.getWorldPosition(tmp2)); st.n++;
      if (ph[2] < 1 && eh[2] < 1 && pf[2] < 1 && ef[2] < 1) { st.pH.push(pf[1] - ph[1]); st.eH.push(ef[1] - eh[1]); st.pY.push(pf[1]); st.eY.push(ef[1]); if (ef[0] < 0.02 || ef[0] > 0.98 || eh[1] < 0.055 || pf[1] > 0.96 || pf[0] < 0.02 || pf[0] > 0.98) st.out++; if (st.pH.length > 20000) { st.pH.shift(); st.eH.shift(); st.pY.shift(); st.eY.shift(); } } else st.out++; }
  };
  C.stats = () => { const s = C.stat, q = (a, p) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return +b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(3); };
    return { frames: s.n, pH: [q(s.pH, 0.05), q(s.pH, 0.5), q(s.pH, 0.95)], eH: [q(s.eH, 0.05), q(s.eH, 0.5), q(s.eH, 0.95)], pFeetY: [q(s.pY, 0.05), q(s.pY, 0.5), q(s.pY, 0.95)], eFeetY: [q(s.eY, 0.05), q(s.eY, 0.5), q(s.eY, 0.95)], outFrac: +(s.out / Math.max(1, s.n)).toFixed(4), maxDegS: +s.maxDegS.toFixed(0), cuts: s.cuts, clampFrac: +(s.clampN / Math.max(1, s.frames)).toFixed(3) }; };
  return C;
}
