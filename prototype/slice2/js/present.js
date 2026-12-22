// present.js（slice2、docs/78）：模擬（combat.js の makeSim）の状態と出来事を、人物の位置・向き・動き・光・カメラへ写す。規則はここに無い。
//  ・位置と向き：模擬 (x, z) → 乗り物の座標 (x, 0, −z)。主人公はいつも相手を向く。相手は模擬の向き（向き直りに上限がある＝回り込むと横・背が見える）。
//  ・板：街は −z へ流れる。板の向きは「路面に対する速さ」（街の流れ＋自分の滑り）へ沿わせる。構え合いでは体を半身に開き（板は進行方向、顔は相手）、
//    受け・抜けでは板を横へ切る（パワースライド）。足は板についていく（motion.js の Rig.ext.by）。
//  ・技（docs/77 §2.6）：跳びの高さ・体ごとの横回転・板の回転は、模擬の技の時刻から毎コマ置く（kaze の playerPose と同じ式）。体の形は motion.js の k_ のキー。
//  ・光：新海調の光の弧・フレア・露出の跳ねのまま、旧作の本数と色の法則（弾き 80 本・紅／弾かれ 40 本・青白／受け 14 本・鈍い橙／斬れた＝火花なしで光の弧と三日月）へ揃え、
//    技ごとに板の回転の光の軌跡・車輪の火花と水しぶきを足した。
import * as THREE from 'three';
import { COL } from './fx.js';
import { U as MU } from './mat.js';
import { driveRival, rivalForm, tellVariant } from './rival_motion.js';
import { makeSigns } from './signs.js';
import { makeArms } from './arms.js';   // 得物の種類の見せ方（弓の弦・矢、居合の鞘の光。docs/78 §62）   // 世界の物に載せた情報（祭り・短冊・罅・板の灯。docs/100 §6）
import { PF2, quietRandom, rideOnly } from './perf2.js';
import { Batch, uvc } from './world.js';   // 道の上の物を街の小物と同じ作りで組む（docs/161 §15.12）
import { CELL } from './paint2.js';   // docs/127 §8
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3), easeIn = (t) => Math.pow(clamp(t, 0, 1), 2.4);
const trap = (u, r) => { u = clamp(u, 0, 1); const vp = 1 / (1 - r); return u < r ? 0.5 * vp * u * u / r : u > 1 - r ? 1 - 0.5 * vp * (1 - u) * (1 - u) / r : vp * (u - r / 2); };   // 台形の速さ（加速 r・一定・減速 r）で 0→1
const DULL = new THREE.Color(2.2, 1.1, 0.45), SHALLOW = new THREE.Color(3.2, 2.2, 0.9);   // 受けられた軌跡の鈍い橙／浅い斬りの暗い金（k＜1＝金の弧は出ない）
const DULLV = new THREE.Color(1.1, 1.3, 1.8), SHALLOWV = new THREE.Color(2.6, 2.1, 1.4);   // docs/121 A-10：受けられた＝鈍い青灰（青白＝受けた）、浅い斬り＝暗い琥珀（斬れた家族）。?col=0 で上の色
const wrapPi = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

// 守り付きの大きい返しの画の段（docs/121 B-15・B-16、統括の原則：画の大きさは効いた量の順に揃える）。既定で入る。旗 ?kaeshi=0 で前の画（大きい斬りと同じ）へ戻る
//   型の相手（ward）の上では、崩しの量は 浅い斬り 1.4 ＜ 大きい返し 5.95 ＜ 回り斬り 12 なのに、大きい返しの画は回り斬りと同じ大きさだった（B-13 の診断）。
//   ふつうの斬りの段にする：金の弧は残す（色は触らない）。胸の金の閃光・輪・花びら・画角の動きなし、明るさの蹴りはふつうの斬り並み、揺れ 0.6。浅い斬りの段へ下げる案（a）は、浅い斬りと見分けが付かなくなったので採らなかった
const RIP = (() => { try { const q = new URLSearchParams(location.search); return q.get('rip') !== '0' ? { hold: q.has('riph') ? +q.get('riph') : 0.03, fade: q.has('ripf') ? +q.get('ripf') : 0.07 } : null; } catch (er) { return null; } })();   // 欲張りへの返しの予兆を読ませる（docs/121 B-26・B-27。既定。?rip=0 で前）：返しが始まったら、主人公の斬りの弧を早く消す
const KAESHI = (() => { try { return new URLSearchParams(location.search).get('kaeshi') !== '0'; } catch (er) { return true; } })();
export function makePresent(o) {
  const { R, hero, getEnemy, fx, cam, camera, ride, FE } = o, Cm = R.combat, K = Cm.CFG.K, PRE = 0.07, TRN = R.terrain && R.terrain.on ? R.terrain : null;   // TRN：高低差（docs/137）。高さの無いステージは null
    // PRE：跳び斬り・反撃の振り下ろしを当たりの何秒前に始めるか
  const PR = { h: { pa: null, snap: false, recoil: false, phaseB: false, x: 0, z: 0, vx: 0, vz: 0, by: 0, tau: 0, hk: 1, air: false, init: false }, e: { act: 0, lunged: false, mode: '', x: 0, z: 0, vx: 0, vz: 0, by: 0, tau: 0, hk: 1, init: false, who: null }, grindT: 0, slideT: 0, lastS: null, stat: { anims: {} } };
  const note = (n) => { PR.stat.anims[n] = (PR.stat.anims[n] || 0) + 1; };
  const hplay = (n, op) => { hero.play(n, op); note(n); };
  const local = (x, y, z) => V(x, y, -z);                         // 模擬 → 乗り物の座標
  const world = (x, y, z) => ride.localToWorld(V(x, y, -z));       // 模擬 → 世界
  const contact = (S) => { const e = getEnemy(), a = hero.chest(V()), b = e.chest(V()); return a.lerp(b, 0.55).add(V(0, 0.1, 0)); };
  const feet = (who) => who.root.getWorldPosition(V());
  // 弾き・受けの接点（docs/78 §12.4）：斜め下へ向けた主人公の刃の上。相手の得物の線分にいちばん近い刃の上の点（柄から 42〜70% の間に収める＝手元と頭から離す）。得物が取れなければ刃の中ほど
  //   出来事（模擬）は人物の姿勢より先に来るので、火花と光は「その コマの姿勢を解いた後」に出す（PR.after に積み、PR.update の終わりで流す）＝止めの絵の刃の上に乗る
  const _bg = V(), _bt = V(), _eg = V(), _et = V();
  const bladeContact = () => { const e = getEnemy(); hero.root.updateMatrixWorld(true); hero.grip(_bg); hero.tip(_bt); let u = 0.5;
    if (e && e.grip && e.tip) { e.root.updateMatrixWorld(true); e.grip(_eg); e.tip(_et); const d1 = _bt.clone().sub(_bg), d2 = _et.clone().sub(_eg), r = _bg.clone().sub(_eg), a = d1.dot(d1), ee = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * ee - b * b; if (den > 1e-6) u = (b * f - c * ee) / den; }
    u = clamp(u, 0.42, 0.7); const p = _bg.clone().lerp(_bt, u), dir = _bt.clone().sub(_bg).normalize(); PR.stat.contact = { u: +u.toFixed(2), y: +p.y.toFixed(2), 刃の仰角: +(Math.asin(dir.y) * 180 / Math.PI).toFixed(1), gap: e && e.grip ? +segDist(_bg, _bt, _eg, _et).toFixed(3) : null }; (PR.stat.contacts = PR.stat.contacts || []).push(PR.stat.contact); return { p, dir }; };   // gap＝刃と得物の線分の最短距離（m。受け・弾きの『当たっている』の測り、docs/78 §24）
  PR.after = [];
  const ARM = PR.arms = makeArms({ R, hero, getEnemy, fx, ride, camera });

  // ── 遊びの型（docs/92）：見せ方だけ。規則は combat.js の MOD ──
  //   dark＝闇：相手は稲光の一瞬（0.32 秒）・刃が出てから当たりまで・崩れの間・近い時だけ見える（光の設定が「切る」なら常に見える）
  //   duo＝交互の 2 人：入れ替わった瞬間（道の先 12m）に見た目を替える。throw＝投げ刃：手から主人公の胸へ飛ぶ小さな刃（1 描画・8 三角形）
  const MROLE = { banta: 'banta', maneki: 'maneki', matoi: 'matoi', wakashu: 'matoi', muku: 'muku' };   // chars.js の LOOK_MOTION と同じ（見た目 → 動きの役）
  const MD = { flashRt: -9, proj: null, mesh: null };
  R.bus.on('k', (ev) => { const S = Cm.sim(), e = getEnemy(); if (!S || !e) return;
    if (ev.type === 'modFlash') MD.flashRt = S.rt;
    else if (ev.type === 'modSwap' && e.setLook) { e.setLook(ev.look || 'plain'); e.mrole = MROLE[ev.look] || null; }
    else if (ev.type === 'modRelease') { cam.kick(0.5); cam.fovPunch(2.5); }
    else if (ev.type === 'modRest') { if (cam.glide) cam.glide(ev.dur, ev.look); }
    else if (ev.type === 'modBeat' && ev.strike) cam.fovPunch(0.5);
    else if (ev.type === 'strike' && ev.name === 'nage') { const a = S.action; if (a) { const gp = V(); if (e.grip) { e.root.updateMatrixWorld(true); e.grip(gp); } else e.chest(gp); MD.proj = { t0: S.gt, dur: a.S, id: a.id, from: ride.worldToLocal(gp) }; } }
    else if (ev.type === 'fightStart' || ev.type === 'defeat') MD.proj = null; });
  const projMesh = () => { if (MD.mesh) return MD.mesh; const g = new THREE.OctahedronGeometry(0.11, 0); g.scale(1.9, 0.22, 0.55);
    const m = MD.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xe8efff, fog: false })); m.frustumCulled = false; m.visible = false; m.name = 'nage'; ride.add(m); return m; };
  function projTick(S) { const q = MD.proj; if (!q) { if (MD.mesh) MD.mesh.visible = false; return; }
    const a = S.action, u = (S.gt - q.t0) / Math.max(0.05, q.dur); if (u >= 1 || !a || a.id !== q.id || a.resolved) { MD.proj = null; if (MD.mesh) MD.mesh.visible = false; return; }
    const m = projMesh(), to = ride.worldToLocal(hero.chest(V())), p = q.from.clone().lerp(to, u); p.y += Math.sin(Math.PI * u) * 0.35;   // 低い弧で飛ぶ
    m.position.copy(p); m.rotation.set(0, Math.atan2(to.x - q.from.x, to.z - q.from.z), S.gt * 26); m.visible = true; }
  function darkHide(S, e) { const M = S.M; if (!M || M.type !== 'dark') return false; const f = R.cfg && R.cfg.motion && R.cfg.motion.flash; if (f === 'off') return false;
    if (S.rt - MD.flashRt < 0.32) return false; if (!['stalk', 'approach', 'attack', 'open', 'retreat', 'retreatStart'].includes(S.mode)) return false;
    const a = S.action; if (a && ((!a.resolved && S.gt >= a.T - a.S - 0.04) || (a.resolved && S.gt < a.T + a.F))) return false;
    return S.dirPE().d > 1.7; }
  PR.mod = MD;
  // 夕日を返す刃（S6 の主の第一形、docs/151）：combat の mod:glint（打ちの 0.55 秒前）で、刃に沿って元から先へ走る夕日の色の丸い照り返し（0.32 秒、最大 0.72m。直線の光芒は使わない）。
  //   ふつうの予兆の閃き（打ちの 175ms 前、chars.js の glint）より早く・大きく・暖かい。第二形（段の下へ落ちる）で羽織の層を脱ぐ（kumi.js の outer）
  const GL = { t0: -9, mesh: null };
  R.bus.on('mod:glint', () => { const S = Cm.sim(); if (S) { GL.t0 = S.rt; GL.c = null; } });
  R.bus.on('fake:gap', () => { const S = Cm.sim(); if (S && S.fkGlint !== false) { GL.t0 = S.rt - 0.1; GL.c = null; GL.fk = true; } });   /* 偽の崩れ：構えの間、刃に句と同じ光（「斬れない」の意味。0.00 秒のコマで光って見えるよう 0.1 秒先から始める。docs/161 §14.6、?fkglint=0 で無し） */
  R.bus.on('pair:glint', (d) => { const S = Cm.sim(), c = d && charOf(d.ei); if (S && c) { GL.t0 = S.rt; GL.c = c; } });   /* 同時に 2 人：待ち手の刃の光（色は夕日の刃と同じ・全ての世界で同じ。docs/161 §10） */
  R.bus.on('mod:on', (d) => { const e = getEnemy(); if (d && d.kind === 'drop2' && e && e.kumiForm) e.kumiForm(2); });
  // S6 の主の第二形（docs/151 §8）：主が段の下で待つ間、主人公が縁の 0.7 秒手前に来たら一度見下ろす画（cam.dropLook）。着地で閉じる。?s6look=0 で入れない
  const FIGHTM = /^(stalk|approach|attack|staggered|retreat|open|broken)$/;   // 戦いの間（構えの捻れの留めを掛ける型）
  const ROOTFIX = !(R.query && R.query.get('rootfix') === '0');   // docs/148 §11
  const TAUCAP = (R.query && R.query.has('taucap') ? +R.query.get('taucap') : 40) * Math.PI / 180;   // 試し（CM、docs/155 §11.5）：戦いの間、構えの体の捻れ（板の進む向きへ半ば、囲みで −110° まで）を ±この角（°）に留める。既定 40°（統括 2026-12-13：剣士が構えで相手から胸を 54〜84° 外すのは姿としても誤り）。?taucap=0 で前
  const MAWF = R.query && R.query.has('mawfix') ? +R.query.get('mawfix') : 0.35, MAWS = R.query && R.query.has('mawsg') ? +R.query.get('mawsg') : 1, _mA = V(), _mB = V(), _mC = V(), MAWSL = !(R.query && R.query.get('mawslow') === '0'), MAWOLD = !!(R.query && R.query.get('mawold') === '1');   // MAWOLD：前の式。胸でなく背の向きを測り、回す向きも逆＝釣り合いが ±180° の境目で、胸が 1 コマおきに 50〜60° 振れた（docs/155 §28）
  //   回り斬りの振り抜け（MAWSL：スローの間は当たりの 0.08 秒前から）：胸と相手のずれを 1 コマに何割返すか（0 で前）・向き
  const RYC = !(R.query && R.query.get('rycarry') === '0');
  const DL = { on: false, M: null }, DLOFF = R.query && R.query.get('s6look') === '0', DLEAD = R.query && R.query.has('droplead') ? +R.query.get('droplead') : 1.2;   // 入り：縁の 1.2 秒手前（統括 2026-12-12：遊ぶ画は深くせず、見下ろす画を早める。第二形の待つ間＝入力の要らない間。?droplead=0.7 で前）
  if (R.bus) R.bus.on('terrain:land', () => { if (DL.on) { DL.on = false; if (cam.dropEnd) cam.dropEnd(); } });
  function dropTick(S, e) { const M = S && S.M; if (!M || M.type !== 'drop2' || DLOFF || !TRN || !cam.dropLook) { DL.M = null; return; } if (DL.M === M) return;
    if (!(M.st === 'wait' || (M.st === 'leap' && DLEAD > 0.9)) || !e) return;   /* 早めた入りは主が跳び降りる間（leap）から：待つ（wait）に入った時、主人公はもう縁の 6m 手前（0.7 秒分）。跳ぶ間の主は打たない */ const G = TRN.gateZ && TRN.gateZ('boss2'); if (!G) return; const gd = (TRN.rideZ - S.p.z) - G.z, v = R.roll && isFinite(R.roll.v) ? R.roll.v : 8; if (DL.gd0 != null && DL.dt0 > 0) { const vz = (DL.gd0 - gd) / DL.dt0; if (vz > 0 && vz < 30) DL.vz = (DL.vz || vz) * 0.8 + vz * 0.2; } DL.gd0 = gd; DL.dt0 = 1 / 60;   /* 縁へ近づく実の速さ（流れの速さ R.roll.v より速い時がある：跳ぶ間の主人公の前への動き） */
    if (gd > 0 && gd < Math.max(v, DL.vz || 0) * DLEAD + 0.2) { DL.M = M; DL.on = true; cam.dropLook({ a: DLEAD, b: 1.2, view: M.look || null, edge: () => { const g = TRN.gateZ('boss2'); return g ? TRN.rideZ - g.z : null; }, side: S.p.x > 0 ? -1 : 1, tgt: () => (e.root.visible ? e.root.position : null) }); } }
  const glintMesh = () => { if (GL.mesh) return GL.mesh; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');   // 丸い柔らかな光（直線の光芒は使わない＝オーナーの「人工的な直線は不可」）
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,236,1)'); gr.addColorStop(0.18, 'rgba(255,228,170,0.9)'); gr.addColorStop(0.45, 'rgba(255,176,100,0.32)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const m = GL.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, transparent: true })); m.visible = false; m.renderOrder = 20; m.name = 'glint6'; ride.add(m); return m; };

  // 道の上の物（docs/150 §21、docs/161 §15.12）：街の小物と同じ作り（world.js の Batch・札 paint2 の CELL・材質 world.mats.p）で組む。光の色・霧・夜は街の材質がそのまま受ける。
  //   side＝荷車（大八車：板・輪・梶棒・積み荷）と木箱の列、barrel＝樽（板目・箍・蓋）、fall＝電柱（S4 の電柱と同じ造り：縞・腕木・碍子・張り紙）。影は待ち手と同じ柔らかい影
  const HZV = { m: {}, sh: {} }, WO = o.world;
  const hzUV = (k) => (CELL[k] ? uvc(CELL[k]) : uvc(CELL.white));
  const hzAddGeo = (B, geo, mtx, uv, tint) => { if (!geo.attributes.color) { const n = geo.attributes.position.count, c = new Float32Array(n * 3).fill(1); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); } B.addGeometry(geo, mtx, uv, tint); };
  const hzM4 = () => new THREE.Matrix4();
  function hzCart(B, xc, zc, s) {   // 大八車：長い向きは z。xc・zc＝荷台の真ん中。s＝道のどちら側か（梶棒を道の内へ向けない）
    const PL = hzUV('plank'), WHu = hzUV('white'), wood = (k) => [0.80 - 0.05 * (k % 3), 0.64 - 0.04 * (k % 2), 0.46], dark = [0.40, 0.29, 0.20];
    for (let i = 0; i < 6; i++) { const xa = xc - 0.78 + i * 0.26; B.box(xa, 0.66, zc - 1.25, xa + 0.245, 0.72, zc + 1.25, { all: PL }, wood(i)); }   // 荷台の板
    for (const sx of [-0.84, 0.79]) B.box(xc + sx, 0.72, zc - 1.25, xc + sx + 0.05, 0.92, zc + 1.25, { all: PL }, dark);   // 縁
    B.box(xc - 1.02, 0.52, zc - 0.045, xc + 1.02, 0.6, zc + 0.045, { all: WHu }, [0.28, 0.26, 0.24]);   // 車軸
    for (const sx of [-0.98, 0.98]) { const ring = new THREE.TorusGeometry(0.56, 0.05, 6, 18); ring.rotateY(Math.PI / 2); hzAddGeo(B, ring, hzM4().makeTranslation(xc + sx, 0.56, zc), PL, dark);   // 輪
      for (let k = 0; k < 4; k++) { const sp = new THREE.BoxGeometry(0.035, 1.08, 0.04); sp.rotateX(k * Math.PI / 4); hzAddGeo(B, sp, hzM4().makeTranslation(xc + sx, 0.56, zc), PL, [0.5, 0.37, 0.25]); } }   // 輻
    for (const sx of [-0.55, 0.55]) B.box(xc + sx - 0.035, 0.66, zc + 1.25, xc + sx + 0.035, 0.72, zc + 2.7, { all: PL }, dark);   // 梶棒
    B.box(xc - 0.58, 0.66, zc + 2.6, xc + 0.58, 0.71, zc + 2.66, { all: PL }, dark);
    B.box(xc - 0.62, 0.72, zc - 1.1, xc - 0.02, 1.22, zc - 0.4, { all: PL }, [0.86, 0.72, 0.52]); B.box(xc + 0.04, 0.72, zc - 1.05, xc + 0.6, 1.1, zc - 0.45, { all: PL }, [0.78, 0.66, 0.48]);   // 木箱
    B.box(xc - 0.5, 1.22, zc - 1.0, xc + 0.05, 1.58, zc - 0.5, { all: PL }, [0.9, 0.78, 0.58]);
    for (let k = 0; k < 3; k++) { const sk = new THREE.SphereGeometry(0.3, 8, 6); sk.scale(1.15, 0.6, 0.85); hzAddGeo(B, sk, hzM4().makeTranslation(xc - 0.35 + k * 0.36, 0.9, zc + 0.35 + (k % 2) * 0.45), WHu, [0.86, 0.8, 0.66]); }   // 米俵（麻袋）
    B.box(xc - 0.82, 1.0, zc + 0.05, xc + 0.82, 1.03, zc + 0.09, { all: WHu }, [0.55, 0.5, 0.38]);   // 縄
  }
  function hzCrates(B, xc, zc) { const PL = hzUV('plank'); for (const [dx, dz, y, w, h, t] of [[-0.5, 0, 0, 0.9, 0.7, 0.86], [0.45, 0.1, 0, 0.8, 0.6, 0.78], [-0.3, 0.05, 0.7, 0.8, 0.55, 0.92], [0.2, -0.9, 0, 0.7, 0.8, 0.82]]) B.box(xc + dx - w / 2, y, zc + dz - 0.45, xc + dx + w / 2, y + h, zc + dz + 0.45, { all: PL }, [t, t * 0.83, t * 0.6]); }
  const hzBuild = (k) => { const B = new Batch(), L = 2.6 * (K.cruise || 7), hw = (K.roadW || 9) / 2;
    if (k === 'side1' || k === 'side-1') { const s = k === 'side1' ? 1 : -1, xc = s * 2.1;   /* 道の中ほど寄り（遊ぶ画面の横幅に入る。帯の内縁 0.5m より外） */ let z = -L / 2 + 1.5, n = 0; while (z < L / 2 - 2) { if (n % 2 === 0) { hzCart(B, xc, z + 1.3, s); z += 5.2; } else { hzCrates(B, xc + s * 0.4, z + 0.6); z += 2.4; } n++; } }
    else if (k === 'barrel') { const PL = hzUV('plank'), N = 16, ys = [-0.42, 0, 0.42], rs = [0.33, 0.41, 0.33];   // 縦に組んで後で横に倒す（転がりの軸を x へ）
      for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, t = 0.82 + 0.1 * ((i * 7) % 3) / 2, col = [t, t * 0.7, t * 0.46], uu = [PL[0] + (PL[2] - PL[0]) * (i % 4) / 4, PL[1], PL[0] + (PL[2] - PL[0]) * ((i % 4) + 1) / 4, PL[3]];
        for (let j = 0; j < 2; j++) { const p = (a, y, r) => [Math.cos(a) * r, y, Math.sin(a) * r]; B.quad(p(a0, ys[j], rs[j]), p(a0, ys[j + 1], rs[j + 1]), p(a1, ys[j + 1], rs[j + 1]), p(a1, ys[j], rs[j]), uu, col); } }
      for (const [y, r] of [[-0.3, 0.385], [-0.12, 0.41], [0.12, 0.41], [0.3, 0.385]]) { const hp = new THREE.TorusGeometry(r, 0.022, 4, 20); hp.rotateX(Math.PI / 2); hzAddGeo(B, hp, hzM4().makeTranslation(0, y, 0), hzUV('white'), [0.22, 0.2, 0.19]); }   // 箍
      for (const y of [-0.42, 0.42]) { const lid = new THREE.CircleGeometry(0.33, 16); lid.rotateX(y < 0 ? Math.PI / 2 : -Math.PI / 2); hzAddGeo(B, lid, hzM4().makeTranslation(0, y, 0), PL, [0.66, 0.5, 0.34]); } }
    else if (k === 'fall') { const H = 7.6;   // S4 の小さい電柱（world.js の pole、h 7.6）と同じ造り
      B.cyl(0, 0, 0, 0.17, 0.12, H, 10, hzUV('pole'), [0.86, 0.85, 0.86]); B.cyl(0, 0, 0, 0.19, 0.185, 1.2, 10, hzUV('stripe'), [1, 1, 1]);
      B.box(-0.9, H - 0.75, -0.05, 0.9, H - 0.66, 0.05, { all: hzUV('white') }, [0.45, 0.45, 0.5]);   // 腕木
      for (const ox of [-0.7, -0.2, 0.45]) { B.cyl(ox, H - 0.66, 0, 0.05, 0.035, 0.18, 6, hzUV('white'), [0.86, 0.86, 0.9]); }   // 碍子
      B.box(-0.24, 1.7, 0.17, 0.24, 2.6, 0.19, { all: hzUV('white'), pz: hzUV('poleAd') }, { all: [0.9, 0.9, 0.88], pz: [1, 1, 1] });   // 張り紙
      B.cyl(0.42, H - 1.9, 0, 0.26, 0.26, 0.7, 10, hzUV('white'), [0.55, 0.57, 0.62]); }   // 変圧器
    const mat = WO && WO.mats && WO.mats.p, m = mat ? B.mesh(mat) : new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    if (k === 'barrel') m.geometry.rotateZ(Math.PI / 2);
    m.visible = false; m.frustumCulled = false; m.name = 'hz_' + k; ride.add(m); return m; };
  const hzMesh = (k) => HZV.m[k] || (HZV.m[k] = hzBuild(k));
  const hzShadow = (k) => { if (HZV.sh[k]) return HZV.sh[k]; const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: shdTex(), color: 0x140f26, transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
    m.renderOrder = 3; m.frustumCulled = false; m.visible = false; m.name = 'hzShadow_' + k; ride.add(m); return (HZV.sh[k] = m); };
  function hzDraw(S) { const H = S && S.hz, key = H ? (H.type === 'side' ? 'side' + H.s : H.type) : '';
    for (const k in HZV.m) if (k !== key) HZV.m[k].visible = false; for (const k in HZV.sh) if (k !== (H && H.type)) HZV.sh[k].visible = false; if (!H) return;
    const m = hzMesh(key), sh = hzShadow(H.type), g = S.gt, v = K.cruise || 7, hw = (K.roadW || 9) / 2, P = S.p, y0 = (x) => (S.hOf ? S.hOf(x) : 0), T = S.hzT;
    if (H.type === 'side') { const L = (H.tEnd - H.tA) * v, zc = P.z + (H.tA - g) * v + L / 2, xc = H.s * 2.1; m.position.set(0, 0, -zc); m.visible = true; sh.scale.set(2.6, 1, L + 1.2); sh.position.set(xc, 0.02, -zc); sh.visible = true; }
    else if (H.type === 'fall') { const zr = P.z + (H.tF - g) * v, xr = H.r * (hw - (T ? T.fall.root : 1.0)), len = T ? T.fall.len : 7.6; let ang = S.hzAng ? S.hzAng(H, g) : 0;
      if (H.foeHit && g < H.foeHit.at + 0.3) ang = Math.min(ang, H.foeHit.ang);   /* 相手に当たった：一度その肩で止まる（体を抜けない） */
      if (S.stumbleWhy === 'fall' && g < (S.stumbleUntil || 0) && g < H.tF + 0.25) ang = Math.min(ang, Math.atan2(Math.abs(xr - P.x), 1.65));   /* 主人公に当たった：肩で止まる */
      m.position.set(xr, y0(xr), -zr); m.rotation.set(0, 0, H.r * ang); m.visible = true;
      const lp = Math.max(0.5, len * Math.sin(ang)); sh.scale.set(lp + 0.5, 1, 0.55); sh.position.set(xr - H.r * lp / 2, 0.02, -zr); sh.visible = true; }
    else { const E = S.e || {}, x = (H.ex != null ? H.ex : (H.ex = E.x || 0)), z = (H.ez != null ? H.ez : (H.ez = E.z || P.z + 6)); let u = clamp((g - H.tRoll) / (H.tB - H.tRoll), 0, 1.4);
      const dodged = H.done && !S.hzCut && !(S.stumbleWhy === 'barrel' && g < (S.stumbleUntil || 0) + 1.5); if (!dodged) u = Math.min(u, 1 - 0.85 / Math.max(1, Math.hypot(P.x - x, P.z - z)));   /* 樽は体の 0.85m 手前で止まる（体に食い込まない）。躱した時だけ抜けて転がり続ける */
      const bx = x + (P.x - x) * u, bz = z + (P.z - z) * u; m.position.set(bx, y0(bx) + 0.41, -bz); m.rotation.set(-Math.max(0, Math.min(u, 1) * (H.tB - H.tRoll)) * 6, Math.atan2(P.x - x, P.z - z), 0, 'YXZ'); m.visible = !(H.done && S.hzCut);
      sh.scale.set(1.0, 1, 0.95); sh.position.set(bx, 0.02, -bz); sh.visible = m.visible; } }

  R.bus.on('k', (ev) => { if (!ev) return; const S = Cm.sim(); if (!S) return; if (ev.type === 'hazardCut') S.hzCut = true; else if (ev.type === 'hazard') S.hzCut = false; });
  function glintTick(S, e) { if (GL.c && !GL.c.disposed) e = GL.c; let u = (S.rt - GL.t0) / 0.32; if (GL.fk) { if (S.fakeUntil > S.gt && u >= 0) u = u % 1; else GL.fk = false; }   /* 偽の崩れの構えの間は光を繰り返す（docs/161 §14.6） */ if (u < 0 || u >= 1 || !e || !e.tip || !e.grip) { if (GL.mesh) GL.mesh.visible = false; return; }
    const m = glintMesh(), p = V(), q = V(); e.root.updateMatrixWorld(true); e.tip(p); e.grip(q); const w = 0.35 + 0.7 * (u * u * (3 - 2 * u)); q.lerp(p, Math.min(1.04, w));   // 照り返しが刃の元から先へ走る（0.32 秒）
    m.position.copy(ride.worldToLocal(q)); const k = Math.sin(Math.PI * u); m.scale.setScalar(0.14 + 0.24 * k); m.material.opacity = Math.min(1, 1.3 * k); m.visible = true; }   /* 最大 0.38m（隠れ率の上限 0.12。2m では人物の 21〜31%、0.72m でも 20% を覆った） */

  // ── 人物の置き方（毎コマ）──
  function place(who, st, x, z, yaw, mirrored, dtG, idle, slide, S) {
    if (!st.init) { st.x = x; st.z = z; st.vx = st.vz = 0; st.init = true; }
    if (dtG > 1e-5) { const k = 1 - Math.exp(-dtG * 14); st.vx += ((x - st.x) / dtG - st.vx) * k; st.vz += ((z - st.z) / dtG - st.vz) * k; st.x = x; st.z = z; } else { st.x = x; st.z = z; }
    const Fx = Math.sin(yaw), Fz = Math.cos(yaw), Nx = mirrored ? Math.cos(yaw) : -Math.cos(yaw), Nz = mirrored ? -Math.sin(yaw) : Math.sin(yaw);   // 体の正面と板の鼻（模擬の座標）
    const gx = st.vx, gz = st.vz + K.cruise, gF = gx * Fx + gz * Fz, gN = gx * Nx + gz * Nz;   // 路面に対する速さ
    let beta = Math.atan2(-gF, gN); const cur = st.by + st.tau; while (beta - cur > Math.PI / 2) beta -= Math.PI; while (beta - cur < -Math.PI / 2) beta += Math.PI;   // 板は前後どちら向きでも同じ＝今の向きに近い方
    const rdt = R.time.rdt || 1 / 60;
    st.hk += ((idle ? 1 : 0) - st.hk) * (1 - Math.exp(-rdt * (idle ? 6 : 16)));
    const tauT = (TAUCAP && who === hero && S && FIGHTM.test(S.mode || '') ? clamp(st.hk * 0.5 * beta, -TAUCAP, TAUCAP) : st.hk * 0.5 * beta), byT = slide != null ? slide : clamp(beta - tauT, -1.3, 1.3);
    st.tau += (tauT - st.tau) * (1 - Math.exp(-rdt * 9)); st.by += (byT - st.by) * (1 - Math.exp(-rdt * (slide != null ? 22 : 10)));
    const trY = TRN ? (who === hero ? TRN.body.y - TRN.ref : TRN.rel(TRN.rideZ - z)) : 0; if (TRN && who !== hero) TRN.eDh = trY - (TRN.body.y - TRN.ref);   /* dh＝相手の足元 − 主人公の足元（板。HEIGHT_LAW が読む） */   // 主人公は板の高さ（宙でも地面に貼り付かない。地面では 0）、相手は足元の地面（ST7 の指摘、統括 2026-12-10）   // 二人の高さの差（相手の足元 − 主人公の足元。docs/137 §2.6.1 の dh）
    who.root.position.set(x, (S && S.hOf ? S.hOf(x) : 0) + trY, -z);   // 高い所（弓の立つ壁の上。combat.js の S.hOf）。TRN：高低差の足元（docs/137 §2.6、主人公の板の高さに対する相対）
    { const ry = (mirrored ? -Math.PI / 2 - yaw - st.tau : Math.PI / 2 - yaw + st.tau); if (ROOTFIX) who.root.rotation.set(0, ry, 0); else who.root.rotation.y = ry; }   // x・z も 0 に：sk_heavy.js の傾き（四元数の掛け合わせ→戻し）で、向きが ±90° を越えると角が (π, π−y, π) の形に書き換わり、y だけを置くと体が裏返った（終幕の顔の画が後ろ頭・戦いの向きも鏡に。docs/148 §11、?rootfix=0 で前）
    if (TRN) { const air = who === hero && TRN.body.air, sl = air ? 0 : Math.atan(TRN.slope(TRN.rideZ - z)); who.ext.slope = (who.ext.slope || 0) + (sl - (who.ext.slope || 0)) * (1 - Math.exp(-(R.time.rdt || 1 / 60) * 12)); }   // 板の傾き（docs/137 §2.4。宙では水平へ）
    const X = who.ext; X.by = st.by; X.headYaw = -st.tau; X.headK = st.hk;
    // 向かい風への前傾（docs/81 §4.2、docs/78 §24）：段で流れが速くなった分（流速 − 基準 7m/秒）を、進む向き（模擬の +z）の速さとして傾きへ足す（主人公だけ。0.4 倍＝段 4 で約 5°）
    const wv = who === hero && !(R.query && R.query.get('off') && /lean/.test(R.query.get('off'))) ? Math.max(0, (R.cfg.speed || K.cruise) * ((R.state && R.state.tierSpd) || 1) - (R.cfg.speed || K.cruise)) * 0.4 : 0;
    const vF = st.vx * Fx + (st.vz + wv) * Fz, vN = st.vx * Nx + (st.vz + wv) * Nz, lk = 0.04 * (0.3 + 0.7 * st.hk);
    X.leanZ += (clamp(-vF * lk, -0.2, 0.2) - X.leanZ) * (1 - Math.exp(-rdt * 8)); X.leanX += (clamp(-vN * lk, -0.22, 0.22) - X.leanX) * (1 - Math.exp(-rdt * 8));
  }

  // ── 主人公の技 → 動き ──
  function heroAnim(S) {
    const pa = S.pa, H = PR.h, X = hero.ext;
    if (pa !== H.pa) {
      H.pa = pa; H.snap = false; H.recoil = false; H.phaseB = false;
      if (!pa) { if (S.mode === 'defeat') { /* 倒れは PR.down（downTick）が進める */ } else if (!/^(ride|fall|win)$/.test(hero.anim)) { /* 動作の終わりは chars.js が板の上の待機へ戻す */ } }
      else switch (pa.kind) {
        case 'deflect': hplay('k_guard', { dur: pa.def.dur }); break;
        case 'slash1': case 'slash2': hplay(pa.alt ? 'k_slash' : 'k_slash2', { dur: pa.def.dur }); fx.trailStart(COL.warm, Math.min(0.32, pa.def.dur), 0.35, 0.1); break;   // 袈裟・逆袈裟：振りの間は細く淡い刃の通り道だけ。斬れたら金に閃く（cut）
        case 'slash3': hplay('k_spin', { dur: pa.def.dur }); fx.trailStart(COL.warm, Math.min(0.5, pa.def.dur), 0.4, 0.2, 26, { life: 0.2, wide: 0.42 }); fx.boardTrail(hero, COL.warm, 0.5, 0.8); break;   // 薙ぎ（体ごと回る）：横に長く幅のある弧
        case 'dash': hplay('k_ollie_a', { dur: Math.max(0.06, pa.def.hitAt - PRE) }); fx.boardTrail(hero, COL.ice, pa.def.hitAt + 0.2, 1); pop(S, 10); break;
        case 'counter': hplay('k_flip_a', { dur: Math.max(0.06, pa.def.hitAt - PRE) }); fx.boardTrail(hero, COL.white, pa.def.hitAt + 0.2, 0.55); pop(S, 16); break;
        case 'mawari': hplay('k_spin', { dur: pa.def.dur }); fx.trailStart(COL.warm, 0.5, 0.45, 0.2, 26, { life: 0.2, wide: 0.46 }); fx.boardTrail(hero, COL.warm, 0.6, 0.9); pop(S, 12); break;   // 回り斬り（解放の技）：相手のまわりを弧で滑り、体ごと回って横・背から斬る（薙ぎの形を借りる）
        case 'kaze': hplay('k_ollie_a', { dur: Math.max(0.06, pa.def.hitAt - PRE) }); fx.boardTrail(hero, COL.ice, pa.def.hitAt + 0.25, 1.3); pop(S, 14); break;   // 風乗り（解放の技）：板を蹴って一気に詰める（オーリーの形を借りる）。跳び込みの後に振り下ろし
        case 'dodge': hplay(pa.side > 0 ? 'k_pslide_r' : 'k_pslide_l', { dur: pa.def.dur }); PR.slideT = 0.24; break;
        case 'stomp': hplay('k_grind', { dur: pa.def.dur }); fx.boardTrail(hero, COL.hot, 0.5, 1); break;
        case 'hit': if (S.mode !== 'defeat' && !PR.down) hplay('k_hit_' + (H.hitKind || 'kesa'), { dur: pa.def.dur }); break;   // 斬られの向きで形を変える（docs/78 §15.4）。倒れる時は PR.down
        case 'issen': hplay(pa.final ? 'k_issen_fin' : 'k_issen', { dur: pa.def.dur }); break;   // 光の弧は抜きの瞬間に（下の PR.kill／issenCut）
        default: break;
      }
    }
    if (pa) {
      if (pa.kind === 'deflect' && pa.snap && !H.snap) { H.snap = true; const pf = S.lastResult === 'perfect'; hplay(pf ? 'k_tail' : 'k_parry');
        PR.trick = { t0: S.gt, pf, dur: pf ? 0.42 : 0.32, h: pf ? 0.26 : 0.16, sg: pf ? 1 : -1 }; }   // 弾けた＝板の技（docs/78 §18.6）：弾きは小さく跳んで板が足の下で横に一回転（ショービット）、一拍は高く跳んで横と縦に一回り（ヴァリアルフリップ）。弾かれた・空振りでは出さない
      if (pa.recoil && !H.recoil) { H.recoil = true; if (pa.deflected) hplay('recoil'); }   // 弾かれた時だけ跳ね返される形。かわされた（空を切った）時は振りのまま流れて残心（docs/78 §18.6）
      if ((pa.kind === 'dash' || pa.kind === 'counter' || pa.kind === 'kaze') && S.gt - pa.t0 >= pa.def.hitAt - PRE && !H.phaseB && !pa.recoil) { H.phaseB = true; hplay('k_air_b', { dur: 0.48 }); fx.trailStart(COL.warm, 0.17, 0.4, 0.16, 26, { life: 0.2, wide: 0.36 }); }   // 刃の軌跡は振り下ろしの間だけ（旧は跳びの始めから＝回る体に白い膜が付いた）   // 振り下ろしは当たりの 4 コマ前に始める（旧は当たりの後＝当たりの時刻に刀が頭の後ろ。docs/79 §5.3-4）
    }
    // 跳びの高さ・体ごとの横回転・板の回転（kaze の playerPose と同じ式）
    let jy = 0, ry = 0, bf = 0, bspin = 0, slide = null, bjy = 0;
    if (pa) { const t = S.gt - pa.t0, d = pa.def, u = t / d.dur, k = pa.kind;
      if (d.spin) { const sg = pa.alt ? 1 : -1, ju = clamp(t / (d.hitAt + 0.03), 0, 1), air = k !== 'slash3' && k !== 'mawari';
        // 回転の時間（docs/78 §18）：旧は当たりの 4 割から回り始め 0.13〜0.14 秒で一回転（1 コマに最大 70°、刃先は 1 コマに 1〜1.9m 跳んで軌跡が折れ線＝反撃の振り下ろしのジグザグ）。
        //   今は跳び込み（反撃・跳び斬り）は踏み切りから回り始め、振り下ろしの 1 コマ前に回り切る（振り下ろしと回転を重ねない）。横回転は溜めを短くして早く回り始め、当たりの 2 コマ後に回り切る（刃が相手を横切る時が当たり。当たりの前に回り切ると、刃は相手を過ぎた後＝届き 0.49m で外れた。撮って測った）。回る速さは台形（加速と減速は 2 割ずつ）＝1 コマに 40° 前後
        const w0 = air ? 0.0 : d.hitAt * 0.16, w = clamp(t / Math.max(0.03, w0 || 0.03), 0, 1), r0 = air ? 0.0 : d.hitAt * 0.12, r1 = air ? d.hitAt - PRE - 0.017 : d.hitAt + 0.03, sp = clamp((t - r0) / Math.max(0.05, r1 - r0), 0, 1);
        // 当たりは落ち際（docs/79 §6.2）：跳びは当たりの 2 コマ後に着く曲線（旧は 10 コマ後＝当たりの時刻は頂点の近く、相手の頭上）
        jy = (ju < 0.45 ? Math.sin(Math.PI / 2 * ju / 0.45) : Math.pow(Math.cos(Math.PI / 2 * (ju - 0.45) / 0.55), 1.2)) * d.jump;   // 頂点は 45% の所。当たりの時刻（91%）の高さは跳びの約 1/4（反撃で 0.3m）＝刃が相手の胸を通る
        ry = pa.recoil ? 0 : sg * (-(air ? 0 : 0.6) * easeOut(w) * (1 - smooth(sp)) + TAU * trap(sp, 0.22));   // 逆へひねり切る → 一回転。回り切るのは当たりの 2 コマ前（旧は当たりの後＝当たりの時刻に体が後ろを向いていた）
        if ((k === 'mawari' || k === 'kaze' || k === 'counter' || k === 'dash') && !pa.recoil && MAWF) {   /* 風乗りも振り抜けで同じく胸がカメラを向いた（S1 種 7、当たりの後 0.3 秒）。返し斬りは跳びの回転を回り切った後の振り下ろし（技の 0.22〜0.32 秒）で 0.37 秒（S1 種 11）＝跳びの技は回り切った所（r1）から入れる */ const slow = (R.time.scale || 1) < 0.7 && MAWSL, a0 = air ? r1 : d.hitAt - (slow ? 0.08 : 0.01), a = smooth(clamp((t - a0) / (slow || air ? 0.02 : 0.05), 0, 1)) * (1 - smooth(clamp((t - (d.dur - 0.12)) / 0.12, 0, 1)));   // 回り斬りの振り抜け（CM、docs/155 §11、統括 2026-12-13）
          //   回り切った後も技の形（k_spin）の振り抜けで肩がひねられたまま、胸が相手から 100〜140° 外れて 0.16 秒（スローで実時間はさらに長く）残った＝胸がカメラを向いた。ひねりの量と向きは回ごとに違う（素で 14〜140°）ので、
          //   弾きのスロー（時間の速さ 0.7 未満）が回転の終わりに重なると、回る途中でカメラを向いた形が実時間で 0.2 秒残ったので、スローの間は当たりの 0.08 秒前から入れる（?mawslow=0 で外す）。
          //   この間だけ、前のコマの胸（両肩の向き）と相手の向きのずれを体の向きへ返していく（1 コマにずれの MAWF 倍。当たりの 0.01 秒前から 0.05 秒で入れ、技の終わりの 0.12 秒で抜く）。?mawfix=0 で前
          if (H.mawPa !== pa) { H.mawPa = pa; H.mawC = 0; H.mawD = 0; }
          const ee = getEnemy(), ch = hero.vrm && hero.vrm.humanoid; if (a > 0 && ee && ee.root && ch) { const bn = (n) => ch.getRawBoneNode(n), ls = bn('leftShoulder') || bn('leftUpperArm'), rs = bn('rightShoulder') || bn('rightUpperArm');
            if (ls && rs) { ls.getWorldPosition(_mA); rs.getWorldPosition(_mB); const rx = _mB.x - _mA.x, rz = _mB.z - _mA.z, fx = MAWOLD ? -rz : rz, fz = MAWOLD ? rx : -rx;   /* 胸＝上 × (右肩−左肩) の水平 */ hero.root.getWorldPosition(_mA); ee.root.getWorldPosition(_mB); const tx = _mB.x - _mA.x, tz = _mB.z - _mA.z;
              let dl = Math.atan2(fx * tz - fz * tx, fx * tx + fz * tz);
              // カメラの前を 0 として測り、差を折り返さない＝胸はいつもカメラと反対の側を通って相手へ向く（近い方から回すと、カメラの正面を横切る回があった）。
              //   相手がカメラの側にいる時は「相手を向く」＝「カメラを向く」になるので、行き先を 120° までで止める（横顔で相手の方を見る形）。
              //   胸が正面の近く（150° 超）にいる間は、先に決めた側（止めの横向き、無ければ初めのコマの側）を保つ。1 コマに回すのは 0.5rad まで（docs/155 §28）
              if (!MAWOLD && camera) { camera.getWorldDirection(_mC); const rel = (x, z) => Math.atan2(x * _mC.z - z * _mC.x, x * _mC.x + z * _mC.z), CL = PR.clash, fd = CL && CL.frzPa === pa ? CL.frzSg || 0 : 0; let rf = rel(fx, fz); if (fd) H.mawD = -fd; else if (!H.mawD) H.mawD = Math.sign(rf) || 1;
                if (Math.abs(rf) > 2.6) { if (Math.sign(rf) !== H.mawD) rf += H.mawD * TAU; } else H.mawD = Math.sign(rf) || H.mawD; dl = clamp((rf - clamp(rel(tx, tz), -2.0944, 2.0944)) * MAWF, -0.5, 0.5) / MAWF; }
              if (!(PR.clash && PR.clash.frzOn && (PR.clash.isStop || (S.scale != null && S.scale < 0.1)))) H.mawC = clamp(H.mawC + (MAWOLD ? 1 : -1) * MAWS * MAWF * dl * a, MAWOLD ? -2.4 : -5, MAWOLD ? 2.4 : 5);   /* CM（docs/155 §24、Q27）：止めの間は clash.js の横向き（frzSide）に任せる。寄せはコマの時に依らず毎回積むので、止めのコマでも積み、横向きと引き合って胸が 1 コマに 150° 振れた */ } }
          ry += H.mawC * a; }
        if (k === 'counter') { bf = smooth(clamp(t / Math.max(0.05, d.hitAt - PRE), 0, 1)) * TAU * 2; bjy = Math.sin(Math.PI * ju) * 0.12; }   // キックフリップ：板が足の下で縦に二回転。回り切るのは振り下ろしの前＝前足で板を捕まえてから斬る（docs/79 §6.2）
        else if (k === 'dash' || k === 'kaze') { bspin = -sg * smooth(ju) * TAU; }                         // オーリー：板は体と逆へ横に一回転（ショービット）
      }
      else if (k === 'stomp') { jy = Math.sin(Math.PI * clamp(u * 1.2, 0, 1)) * d.jump; slide = 1.3; }
      else if (k === 'dodge') slide = pa.side * 1.25 * Math.sin(Math.PI * clamp(u * 1.15, 0, 1));
      else if (k === 'deflect') slide = pa.snap ? -0.3 : -0.42;   // 構え：板の鼻を相手へ 24° 向けた半身（旧は 0＝板が真横＝背の肩越しのカメラに足幅がいちばん広く映った。docs/79 §5.1-5）
      else if (k === 'hit') slide = -0.2;
      else if (k === 'issen') slide = -0.5 - 0.5 * smooth(t / 0.24) * (1 - smooth((t - d.dur + 0.6) / 0.5));
    }
    // 見切りが決まったら縦回転（宙返り、板ごと）：避けの横滑りの勢いのまま、体と板がまるごと一回転する。見切りのスロー（0.3 倍 0.95 秒）の中で回るので、ゆっくり大きく見える
    //   見切りの宙返りの途中で反撃が始まった時：旧は回転を 0 へ戻した（1 コマで体が最大 180° 跳び、刃先が 1 コマに 2m 飛んだ）。今は残りを 0.1 秒で回し切る
    let flip = 0; if (PR.flip) { const F = PR.flip, u = (S.gt - F.t0) / F.dur;
      if (pa && pa.def.spin && !F.cut && u < 1) F.cut = { t0: S.gt, a0: F.side * TAU * smooth(u) };
      if (F.cut) { const c = clamp((S.gt - F.cut.t0) / 0.1, 0, 1); flip = F.cut.a0 + (F.side * TAU - F.cut.a0) * smooth(c); if (c >= 1) PR.flip = null; }
      else if (u >= 1) PR.flip = null; else { flip = F.side * TAU * smooth(u); jy = Math.max(jy, Math.sin(Math.PI * u) * 0.55); slide = null; } }
    if (PR.trick) { const T = PR.trick, u = (S.gt - T.t0) / T.dur;   // 弾けた時の板の技：止め→スローの中で回るので、ゆっくり大きく見える（ゲーム時間 0.32 秒＝実時間で約 0.7 秒）
      if (u >= 1 || S.mode === 'defeat') PR.trick = null; else { const su = smooth(u); jy = Math.max(jy, Math.sin(Math.PI * u) * T.h); bspin += T.sg * su * TAU; if (T.pf) { bf += su * TAU; bjy = Math.max(bjy, Math.sin(Math.PI * u) * 0.08); } } }
    X.flip = flip;
    const air = jy > 0.05; if (air) H.jyM = Math.max(H.jyM || 0, jy); if (H.air && !air) { land(S, H.jyM || 0); H.jyM = 0; } H.air = air;
    // 技から技へ続けた時（回り斬り → 回り斬り）：前の回りの途中の向きを捨てずに引き継ぎ、ゲーム時間 0.08 秒で抜く。前は続きの初めの 1 コマで体が 50〜65°・右手が 0.8m 跳んだ（docs/155 §28）。?rycarry=0 で前
    if (RYC) { const C = PR.ryc || (PR.ryc = { S: null, pa: null, ry: 0, off: 0, t0: 0 }); if (C.S !== S) { C.S = S; C.pa = pa; C.off = 0; }
      if (C.pa !== pa) { C.off = pa && C.pa && pa.def.spin && C.pa.def.spin ? Math.atan2(Math.sin(C.ry - ry), Math.cos(C.ry - ry)) : 0; C.t0 = S.gt; C.pa = pa; }
      if (C.off) { const k = 1 - smooth(clamp((S.gt - C.t0) / 0.08, 0, 1)); if (k > 0) ry += C.off * k; else C.off = 0; } C.ry = ry; }
    X.jy = jy; X.ry = ry; X.bf = bf; X.bspin = bspin; X.bjy = bjy;
    return slide;
  }
  const pop = (S, n) => { const p = local(S.p.x, 0.03, S.p.z); fx.splash(p, n, 1.1); };
  const land = (S, h) => { const p = local(S.p.x, 0.03, S.p.z), f = S.dirPE(); fx.splash(p, 16, 1.2); fx.streak(p, V(-f.x * 2, 0, f.z * 2 + 3), COL.warm, 10, 1.6, 0.35); cam.kick(0.25);
    // 手応えの第 2 段（clash.js、docs/101 §9）：着地の音・下への一蹴り（小 3 cm・大 6 cm）・大きい着地は止め 2 コマと足元の飛沫を足す
    //   §10（docs/98 W の差し戻し）：静止画で読めるように、足元の接地の閃光（大 0.30・小 0.22、止めの数コマに残る）と、板の下から両横へ走る火花（乾いた路）／水の線（夜・雨の路）、路面の噛み跡を足す
    if (PR.clash && PR.clash.on) { const big = h >= 0.6, wet = wetRoad(); PR.clash.land(h || 0);
      const fl = fx.flash(V(p.x, 0.12, p.z), wet ? COL.ice : COL.white, big ? 0.3 : 0.22, big ? 3.0 : 2.2); if (fl) fl.life = big ? 0.08 : 0.06;
      fx.skid(p, { wet, n: big ? 16 : 12, sp: big ? 6 : 5, gouge: big ? 6 : 4, vz: 0.5, k: big ? 1.2 : 1.4 });
      if (big) { fx.splash(p, 18, 1.7); fx.streak(p, V(f.x * 2.5, 0.3, -f.z * 2.5 + 1), COL.warm, 8, 2.2, 0.3); } } };
  const wetRoad = () => { const SG = R.stages, n = SG && SG.n; return n === 4 || (n === 5 && !!R.s5 && R.s5.rain > 0.3); };   // 夜（ステージ 4、雨の夜）・嵐（ステージ 5 の雨）の路は濡れている
  // 曲がり（板が路面を噛む、docs/101 §7.2・§9）：板の向き（ext.by）が 1 コマで 0.05 rad を超えて変わったコマ（地面の上・0.3 秒に 1 回）に、車輪の擦れ・外への飛沫・カメラの小さなロールと横の一蹴り
  function turnTick(S, rdt) { const CL = PR.clash; if (!CL || !CL.on || !(rdt > 0)) return; const X = hero.ext, by = X.by || 0, vx = PR.h.vx || 0, T = PR.turnSt || (PR.turnSt = { by, vx, cd: 0 });
    const d = by - T.by, ax = (vx - T.vx) / rdt; T.by = by; T.vx = vx; T.cd -= rdt;   // ax：横（模擬の x＝世界の x）の加速 m/秒²
    if (T.sp > 0 && T.S === S && !((X.jy || 0) > 0.03)) { T.sp--; fx.skid(local(S.p.x, 0.03, S.p.z), { side: T.so, n: 4, sp: 4.5, up: 0.7, gouge: 2, wet: wetRoad(), life: 0.26 }); }   // §10：外への飛沫と噛み跡を曲がりの後 5 コマ出し続ける（各 0.08〜0.3 秒残る＝静止画の 3〜6 コマに見える）
    if (T.S !== S) { T.S = S; T.cd = 0.5; return; }   // 戦いの始まり（向きの置き直し）は数えない
    if ((X.jy || 0) > 0.03 || X.flip || PR.down || PR.kill || ['defeat', 'intro', 'arrive', 'victory', 'falling', 'title'].includes(S.mode) || T.cd > 0) return;
    const k = Math.max(Math.abs(d) / 0.15, Math.abs(ax) / 16); if (Math.abs(d) <= 0.05 && Math.abs(ax) <= 8) return;
    T.cd = 0.3; const ag = Math.abs(ax) > 1 ? Math.sign(ax) : (Math.sign(vx) || Math.sign(d) || 1), p = local(S.p.x, 0.03, S.p.z);   // ag：曲がる向き（加速の向き、世界の x）。飛沫は外（逆）へ
    fx.streak(p, V(-ag * 2.4, 0.45, (PR.h.vz || 0) * 0.5 + 2), COL.warm, 8, 1.1, 0.3); CL.turn(ag, Math.min(1, k));
    T.sp = 5; T.so = -ag; fx.skid(p, { side: -ag, n: 7, sp: 5, up: 0.7, gouge: 3, wet: wetRoad(), life: 0.3 }); }

  // ── 相手の技 → 動き ──
  // 相手 3 人の動きは rival_motion.js（docs/78 §16）：技の種類・状態・一滑りの向きから、その相手のキーを選ぶ。ここは呼ぶだけ
  function enemyAnim(S, e) { return driveRival(S, e, PR.e, note, !!PR.kill); }

  // ── 出来事 → 光・カメラ（旧作の本数と色の法則。docs/77 §1.6）──
  const up = V(0, 1, 0);
  R.bus.on('k', (ev) => {
    const S = Cm.sim(), e = getEnemy(); if (!S || !e) return; const P = S.p, E = S.e;
    switch (ev.type) {
      case 'parry': case 'perfect': { const pf = ev.type === 'perfect', mid = local((P.x + E.x) / 2, 0.03, (P.z + E.z) / 2);
        // 接点の火花・フレア・点光源は、斜めの刃の上（姿勢を解いた後に出す）。火花の一部は刃の斜面に沿って切っ先の側（斜め下）へ滑り落ちる＝受けて流した向き
        PR.after.push(() => { const c = bladeContact(), p = c.p, lp = ride.worldToLocal(p.clone());
          const ax = e.chest(V()).sub(hero.chest(V()));   // 二人を結ぶ軸：火花はこれに直角な面へ扇に開く（手前の主人公と奥の相手を覆わない）
          fx.burst(p, { n: pf ? 130 : 100, power: pf ? 5.9 : 4.9, ramp: pf ? 'perfect' : 'parry', axis: ax }); fx.streak(lp, V(c.dir.x, c.dir.y, -c.dir.z).multiplyScalar(pf ? 7 : 5.5), null, pf ? 24 : 16, 0.7, 0.4, pf ? 'perfect' : 'parry');   /* docs/78 §43：火花を増やし遠くへ（本数 +40%・力 +12%・刃に沿う筋 +60%） */   // 旧作の本数（弾き 80・一拍 120）＋刃の斜面に沿って切っ先へ流れる筋
          fx.trailStart(pf ? COL.white : COL.ice, 0.14, 0.25, 0.06, 26, { life: 0.13, wide: 0.2 });   // 弾きの刃の軌跡：受けて流す刃が描く短く細い弧
          fx.flare(p, pf || fx.COLV ? COL.white : COL.crimson, pf ? 0.25 : 0.3, 0.14, pf ? 1.0 : 0.75, 1.5).m.material.depthTest = true;   /* 一拍の白いフレアは弾きと同じ大きさ・寿命へ（旧 0.42・0.22 秒＝寄りの画で相手を覆い、隠れ率の最大 15.6%。docs/78 §21.6・§24）。一拍の強さは寄り・金の輪・光芒で出す */   // 接点は主人公の体の向こう（刃の上）＝深さを見て、主人公の背と頭の手前には描かない（逆光の輪郭になる。主人公を覆わない）
          fx.lightAt(p, pf || fx.COLV ? COL.white : COL.crimson, pf ? 0.5 : 0.34, pf ? 0.4 : 0.24); fx.motes(lp, pf ? 14 : 6, fx.COLV ? COL.white : COL.warm, 0.2);   /* docs/121 A-10：弾き＝白（接点の照らし・舞う粒も。?col=0 で紅・暖色） */
          if (pf) fx.backGlow(contact(S), fx.COLV ? COL.white : COL.sun, 1.2, 0.3, 0.16 * FE.flashK(), 1.3, 1); });   /* docs/100 §4.4 第3回：一拍の背の光は細く小さく（旧 2.6 m・0.42 秒＝昼の路面一面が橙に霞み、粒の対比が消えた）。人物の輪郭の裏に収まる芯＋細く短い 3 本 */   // 背の光だけは二人の胸のあいだの奥（旧の位置）。刃の上に置くと、奥へ押しても相手の手前に出て相手を覆った（隠れ率 40%）
        fx.ring(mid, 3.0, pf ? COL.warm : COL.crimson);
        if (S.mode === 'attack') e.play('stagger', { dur: 0.42 });   // 連なりの途中の弾き：旧は相手が振りの続きのまま＝崩れが見えなかった。次の技の構えが始まるまで、のけぞり（刃が跳ね上がる形）を見せる（docs/78 §18.6）
        cam.kick(0.9); cam.fovPunch(pf ? 2.5 : 1.5); cam.shakeBy(pf ? 0.08 : 0.05);   /* 一拍は揺れを 0.08（docs/78 §20.6 の要望。ロールは cam.js の側） */ FE.impact(pf ? 'invert' : 'white', 2);
        if (pf) { FE.flowDip(0.45, 0.35, 0.75); if (R.audio && R.audio.duck) R.audio.duck(0.6, 0.5); FE.rays(0.35, 0.2);   /* 第3回：日の光芒の足しを弱く（路面を明るくしない） */ fx.boardTrail(hero, COL.white, 0.35, 0.8); const hp = local(P.x, 0.03, P.z); fx.streak(hp, V(0, 2.5, 2), fx.COLV ? COL.white : COL.hot, 14, 1.5, 0.4); }
        else { FE.rays(0.5, 0); const hp = local(P.x, 0.03, P.z), f = S.dirPE(); fx.streak(hp, V(-f.x * 3, 0.5, f.z * 3 + 2), fx.COLV ? COL.white : COL.warm, 8, 1.4, 0.3); }   // パワースライドで受けた車輪の水しぶき
        break; }
      case 'block': { hplay('block'); PR.after.push(() => { const p = bladeContact().p; fx.kaze(p, 24, 1.8, COL.gold, COL.sun, true); fx.flare(p, fx.COLV ? COL.ice : COL.sun, 0.34, 0.13, 0.8);   /* 火花の色は fx の RAMP.dull（A-10 で青白の鈍い鋼） */ }); cam.kick(0.5); cam.shakeBy(0.07); break; }
      case 'mikiri': { PR.flip = { t0: S.gt, dur: 0.42, side: S.dodgeSide || 1 }; hplay('k_backflip', { dur: 0.42 }); fx.boardTrail(hero, COL.ice, 0.6, 1.2); FE.sat(0.25, 420, 300);   /* 見切りのスローをやめた（docs/01 2026-12-04）ので、色抜けは宙返りの長さ（0.42 秒）だけ。旧は見切りのスローの 9 割 */ fx.flare(e.chest(V()), COL.ice, 0.45, 0.42, 0.9); cam.fovPunch(5); fx.boardTrail(hero, COL.ice, 0.4, 0.8); FE.rays(0.4, 0); break; }
      case 'stomp': { const p = contact(S), mid = local((P.x + E.x) / 2, 0.03, (P.z + E.z) / 2); fx.kaze(p, 80, 4.2, COL.white, COL.hot); fx.flare(p, COL.hot, 0.45, 0.25, 1.2, 1.5); fx.ring(mid, 3.6, COL.hot); cam.kick(1.1); cam.fovPunch(5); FE.impact('white', 1); PR.grindT = 0.34; break; }
      // 解放の技（docs/78 §34）：使った瞬間の光。言葉は無い。回り斬り＝金の流れが横へ、風乗り＝氷の流れが前へ
      case 'mawari': { const hp = local(P.x, 0.03, P.z); fx.streak(hp, V(-(ev.side || 1) * 3, 0.4, 1.5), COL.warm, 10, 1.2, 0.35); cam.fovPunch(4); FE.rays(0.35, 0); break; }
      case 'kazenori': { const hp = local(P.x, 0.03, P.z); fx.streak(hp, V(0, 0.6, 5), COL.ice, 16, 1.0, 0.4); if (!R.spdOn) cam.fovPunch(7);   /* SP：風乗りは寄らず、speed_ui.js が画角を広げカメラを遅らせる */ FE.rays(0.45, 0); break; }
      case 'cut': if (ev.ward && !ev.big) { e.play('uke'); note('e:uke'); fx.trailTint(fx.COLV ? DULLV : DULL, 0.5, 0.15); PR.after.push(() => { const c = bladeContact(); fx.clang(c.p, { n: 36, power: 1.8, axis: e.chest(V()).sub(hero.chest(V())), big: 3 }); }); cam.kick(0.4); break; }   // 構えの硬い相手（ward）への技でない太刀＝浅い：金の弧を出さず、受けと同じ鈍い色（docs/89 M-5。削れていないことを画で）
      if (KAESHI && ev.ward && ev.big) { const ep = e.chest(V()), el = ride.worldToLocal(ep.clone()), f = S.dirPE();
        { fx.trailTint(COL.gold, 1.2, 0.3, 0.4); fx.splash(el, 12, 1); e.rimT = Math.max(e.rimT, 0.8); fx.streak(el, V(f.x * 3.2, 0.5, -f.z * 3.2), fx.COLV ? COL.amberL : COL.gold, 8, 0.5, 0.3, fx.COLV ? 'amber' : 'gold'); cam.kick(0.6); cam.shakeBy(0.03); FE.kick(0.2, 0.12); }
        PR.h.cutN = (PR.h.cutN || 0) + 1; PR.e.cutAt = S.rt;
        if (S.mode !== 'broken' && S.mode !== 'falling' && PR.e.mode === S.mode) { PR.e.cutAlt = !PR.e.cutAlt; const nm = PR.e.cutAlt ? 'cut_a' : 'cut_b'; e.play(nm); note('e:' + nm); }
        break; }
      { const big = !!ev.big, ep = e.chest(V()), el = ride.worldToLocal(ep.clone());
        // 法則「火花＝刃と刃。光の弧と三日月＝斬れた」：斬れた時は火花を出さない。弧を金へ染め、相手の足元の水しぶきと舞う光の粒で世界が応える
        fx.trailTint(COL.gold, big ? 1.0 : 1.2, 0.3, big ? 0.25 : 0.4);
        /* 弧の上の光の粒はやめた：見えるようになると、刃の上に白い玉が並んだ（撮って確認）。斬れた手応えは金に閃く弧だけ */
        fx.splash(el, big ? 26 : 12, big ? 1.3 : 1); fx.lightAt(ep, fx.COLV ? COL.amberL : COL.gold, big ? 0.5 : 0.3, big ? 0.35 : 0.22); e.rimT = Math.max(e.rimT, 0.8);
        { const f = S.dirPE(), cc = fx.COLV ? COL.amberL : COL.gold; fx.flare(ep, cc, big ? 0.22 : 0.17, big ? 0.14 : 0.1, 0.8, 2.0); fx.streak(el, V(f.x * 3.2, 0.5, -f.z * 3.2), cc, big ? 14 : 8, 0.5, 0.3, fx.COLV ? 'amber' : 'gold'); }   /* docs/121 A-10：斬れた胸の閃き（十字）と筋は淡い琥珀。金はとどめだけ。?col=0 で金 */   /* docs/78 §43：斬れた＝相手の胸で金の閃光＋刃の抜けた向きへ流れる金の筋（火花は出さない。弾き・受けと別の画） */
        cam.kick(big ? 1.1 : 0.7); cam.shakeBy(big ? 0.06 : 0.03); FE.kick(big ? 0.3 : 0.2, 0.12);
        if (big) { fx.ring(local(E.x, 0.03, E.z), 3.2, COL.warm); cam.fovPunch(6); cam.shakeBy(0.07); fx.petals(el.clone().add(V(0, 0.9, 0)), 10, 0.7); }
        // 斬られた形：よろけへ入る斬り（反撃・出鼻・横取り）は stagger_cut、差の中の 2 太刀目からは肩を引かれる短い形（左右を交互に）
        PR.h.cutN = (PR.h.cutN || 0) + 1; PR.e.cutAt = S.rt;
        if (S.mode !== 'broken' && S.mode !== 'falling' && PR.e.mode === S.mode) { PR.e.cutAlt = !PR.e.cutAlt; const nm = PR.e.cutAlt ? 'cut_a' : 'cut_b'; e.play(nm); note('e:' + nm); }
        break; }
      // 受けられた（docs/78 §22）：相手は刃で受け止めて足を踏ん張る（前へ出ない・腰が落ちる＝rival_motion の uke）。接点は刃の上、鈍い橙の小さな火花（16 本・遅い・すぐ消える。弾きの紅・弾かれの青白と別の色）。
      //   こちらの軌跡は鈍い色に変わってそこで止まる（刃が通り抜けない）。相手の足元に踏ん張りの水しぶき。スロー・金の弧・のけぞりは出さない。こちらは止まらない（主人公の振りはそのまま）
      case 'eblock': { if (!ev.atk) { e.play('uke'); note('e:uke'); }   /* 猛攻の打ちの最中に受け止めた（atk）：予兆・打ちの形は崩さない（火花・音・押しだけ） */ fx.trailTint(fx.COLV ? DULLV : DULL, 0.5, 0.15);
        PR.after.push(() => { const c = bladeContact(), ax = e.chest(V()).sub(hero.chest(V())); fx.clang(c.p, { n: 72, power: 2.7, axis: ax, big: 6 }); fx.flare(c.p, fx.COLV ? COL.ice : COL.hot, 0.4, 0.15, 1.0, 0.8); fx.lightAt(c.p, fx.COLV ? COL.ice : COL.sun, 0.3, 0.14);   /* docs/121 A-10：受けられた＝青白（docs/01 2026-12-01）。?col=0 で橙 */ });   /* docs/78 §43：受けられた＝橙の火花を増やし、短い白黄の閃光（光条を弱めた丸い点）。斬り（金の弧と胸の閃光）・弾き（紅の大きな火花）と別 */   /* 受けられた火花は clang（fx.js の『こちらの斬りを相手が受けた』用、白黄→橙で dull より明るく速い）。本数 16→22（docs/78 §22.9・§24：明るい路面で見落とす） */
        const ef = local(E.x, 0.03, E.z), f = S.dirPE(); fx.streak(ef, V(f.x * 1.6, 0.2, -f.z * 1.6), COL.warm, 6, 0.6, 0.25); fx.splash(ef, 8, 0.8);
        cam.kick(0.6); cam.shakeBy(0.04); break; }
      case 'deflected': { const ax = e.chest(V()).sub(hero.chest(V())); PR.after.push(() => { const p = bladeContact().p; fx.burst(p, { n: 64, power: 3.4, ramp: 'ice', axis: ax }); fx.flare(p, COL.ice, 0.46, 0.22, 1); fx.streak(ride.worldToLocal(p.clone()), V(-ax.x * 3, 1.2, ax.z * 3), COL.ice, 8, 0.8, 0.3, 'ice'); });   /* 接点は刃の上（docs/78 §20.6 の要望。旧は二人の胸のあいだ） */ fx.trailTint(COL.ice, 0.6, 0.2); cam.kick(0.9); cam.shakeBy(0.06); FE.impact('ink', 2); e.play('block'); FE.flowDip(0.45, 0.2, 0.6); break; }   // 弾かれた：流れ（滑走の速さ）を落とす＝勢いを削がれる。相手は受けの形を保つ（block）
      case 'evaded': FE.sat(0.3, 500, 250); fx.trailTint(COL.ice, 0.5, 0.2); fx.splash(local(E.x, 0.03, E.z), 10, 1); break;
      case 'whiff': fx.trailTint(COL.ice, 0.45, 0.2); break;
      // 浅い（振りかぶった相手を斬った。相手の技は止まらない）：旧は青白の小さな火花＝弾かれたと同じ色で紛れた。斬れた側の法則（火花なし）へ：軌跡を暗い金で止め、相手の縁が一瞬光るだけ（docs/78 §22）
      case 'greed': if (RIP) { if (fx.hush) fx.hush(RIP.hold, RIP.fade); if (!e._wRim && e.rimT > 0) PR.rimOut = { e, r: e.rimT / 0.1 }; } break;   /* B-27：相手の白い縁（斬りで付く rimT）も 0.1 秒で 0 へ。予兆の間に白が残ると「白＝弾き」とぶつかる（B-24 の戻しと同じ口） */   // 欲張った斬りが入ったコマで返しの予兆が始まる。弧は斬れた閃きの頭（0.03 秒）だけ残して 0.07 秒で消す（?riph=・?ripf= で変えられる）＝予兆の構えを弧の下から出す（B-26）
      case 'shallow': fx.trailTint(fx.COLV ? SHALLOWV : SHALLOW, 0.6, 0.15); e.rimT = Math.max(e.rimT, 0.35); fx.splash(local(E.x, 0.03, E.z), 6, 0.8); break;
      case 'hit': { const p = hero.chest(V()); cutLine(S, p); timingTell(S, e, ev.why); PR.lateW = ev.why === 'none' || ev.why === 'late' ? { gt: S.gt, g0: S.guardStart, done: ev.why === 'late' } : null; fx.kaze(p, 28, 2.6, COL.bruise, COL.bruise); fx.flare(p, COL.bruise, 0.42, 0.2, 0.85, 1.5); FE.sat(0.3, 350, 400); FE.impact('ink', 3); cam.kick(1.0); cam.shakeBy(0.18); hero.rimT = 0; break; }
      case 'break': { fx.flare(e.chest(V()).add(V(0, 0.5, 0)), COL.warm0 || COL.warm, 0.36, 0.25, 0.8); fx.ring(local(E.x, 0.03, E.z), 4, COL.warm);   /* 崩れた瞬間＝とどめが入る：前の暖色のまま（docs/121 A-10） */ FE.kick(0.3, 0.2); break; }
      // とどめ：入力の瞬間は静けさとカメラだけ（動く前が一番静か）。光の一線・背の光・花びらは、刃が抜けた瞬間（issenCut）に出す＝世界が遅れて応える（docs/79 §6.2 一閃）
      case 'issen': { const f = S.dirPE(); cam.issen(S); FE.quiet(1); hero.rimT = 0.7; e.rimT = 1.2; fx.streak(local(P.x, 0.03, P.z), V(f.x * 4, 0.5, -f.z * 4), COL.warm0 || COL.warm, 8, 1.2, 0.3);
        PR.kill = { final: !!ev.final, e, t: -1, f: { x: f.x, z: f.z }, x: E.x, z: E.z, st: 0 };
        if (ev.final && cam.cine && cam.cine.shots[1]) { const sh = cam.cine.shots[cam.cine.shots.length - 1], fk = { x: f.x, z: f.z }, dest = { x: E.x + f.x * 2.3, z: E.z + f.z * 2.3 }, E0 = { x: E.x, z: E.z }; let c = { r: 0, sg: 1, dh: 0, dk: 1 };
          if (cam.pick) { const bodyAt = (tau) => kcBody(E0, fk, tau), b = cam.pick(cam.cands({ hs: [0, 0.5, 1.0], ds: [1, 0.82, 0.66], rot: cam.killRot2 }),   /* 向きは cam.js の残心の画と同じ（振り返った主人公の背の向こうに倒れた相手。docs/155 §11。?killrot=old で前） */ (cc, tau) => { const q = bodyAt(tau); return kcFrame(cc, fk, dest.x, dest.z, q.x, q.z, tau < 0.3 ? 0.9 : 0.35, dest.x, dest.z); },
            (tau) => { const q = bodyAt(tau); return [{ x: dest.x, z: dest.z, w: 1.2 }, { x: q.x, z: q.z, w: 0.8, h: tau < 0.3 ? 1.5 : 0.6 }]; }, [0.1, 0.8, 1.5]); if (b) c = b.c; PR.stat.kcPick = cam.stat.kc; }
          sh.dur = KCAM.dur; sh.fov = KCAM.fov; sh.track = killShot(e, fk, dest, c); sh.track(0, 0, sh);
          if (R.skFlow && R.skFlow.quickKill && R.skFlow.quickKill(S)) sh.dur = 0.3; }   // 体験の層（sk_flow.js の tempo、docs/121 C-2）：組の途中のとどめは落車の画を 0.3 秒で切る（長い画は組の終わりだけ）
        if (ev.final && cam.closing && S.ei >= Cm.CFG.rounds.length - 1 && !(R.stages && R.stages.ring)) cam.closing(S);   // ステージの最後の相手：落車の画の後に締めの画（§49、docs/89 F-3）   // 残心 → 落車の画（docs/78 §28）。置き場は §49 の選び方
        break; }
      case 'victory': case 'phase': FE.quiet(0); FE.sunrise(); hero.rimT = 0; if (ev.type === 'victory') hplay('win'); break;
      // 命 ＋1（docs/01 2026-12-11、docs/134 §9）：文字なしで「倒れる → 止まる → 輪 → 満ちる → 起きて走る」と読めるように 3 段で見せる（時間は combat.js の REV）。
      //   revive：倒れかけの姿（斬られて背が弧になる k_cut_*）で 0.3 倍に止まり、色が抜ける。受けの火花（×の光・金の火花）は使わない。
      //   reviveRise：足元に地に沿う白青の円が 2 重に広がり（RVR）、刃に光が走り（swords.suji）、体の縁が灯る。頭上の体力のバーは combat.js が空から満たす。
      //   reviveUp：板の上の構えへ戻り、白い板の軌跡を引いて走る
      case 'revive': { if (ev.wait) hplay('k_cut_' + hitOf(S).anim, { dur: 0.1 }); else hplay('k_struck', { dur: 0.24 });   // 待つ流れ：負けと同じ「斬られて背が一本の弧」の決めで止まる（板からは落ちない） if (hero.setExpression) hero.setExpression('hurt'); if (!ev.wait) { if (FE.sat) FE.sat(0.75, 700, 500); if (FE.flowDip) FE.flowDip(0.25, 1.0, 0.8); }   // ev.wait（RV の待つ流れ）：沈みと流れは revive.js
        cam.shakeBy(0.05); if (R.home && R.home.haptic) R.home.haptic('heavy'); break; }
      case 'reviveRise': { const hp = local(P.x, 0.02, P.z), c = hero.chest(V());
        const rvN = !!(R.revive && R.revive.st && R.revive.st.ph);   // RV の待つ流れ：足元の輪と刃文の光は revive.js の案の画に任せる
        if (!rvN) { rvRing(hp, 0); rvRing(hp, 0.16); if (R.swords && R.swords.suji) R.swords.suji(0); } else hplay('ready', { dur: 0.18 }); hero.rimT = 1;   // 待つ流れ：斬れた瞬間に弧の姿から構えへ起きる PR.tierUpT = Math.max(PR.tierUpT || 0, 1.1); if (hero.setExpression) hero.setExpression('');
        fx.lightAt(c, RVC, 0.7, 0.8); fx.motes(local(P.x, 0.3, P.z), 16, COL.white, 0.6); FE.rays(0.4, 0); cam.fovPunch(2.5);
        if (R.audio && R.audio.sfx) { try { R.audio.sfx('glint', { gain: 1.3 }); setTimeout(() => { try { R.audio.sfx('tier_up', { gain: 1.0 }); } catch (er) { /* */ } }, 200); } catch (er) { /* 無音でも進む */ } }
        if (R.home && R.home.haptic) R.home.haptic('medium'); break; }
      case 'reviveUp': hplay('ready'); fx.boardTrail(hero, COL.white, 0.6, 1.1); break;
      case 'defeat': startDown(S); if (FE.flowDip) FE.flowDip(0.2, 1.2, 0.9); break;   // 負け：街の流れも 0.2 倍へ（二人だけでなく世界の時間が落ちる。docs/100 §5）
      case 'dodgeStart': { const hp = local(P.x, 0.03, P.z); fx.splash(hp, 12, 1.1); break; }
      case 'backStart': break;
      case 'estep': case 'eflow': fx.splash(local(E.x, 0.03, E.z), ev.type === 'eflow' ? 10 : 4, 0.8); break;
      case 'eleap': fx.splash(local(E.x, 0.03, E.z), 10, 1.2); break;
      case 'strike': { const a = S.action; if (a && a.move.rush) fx.streak(local(E.x, 0.03, E.z), V(0, 0.5, 3), COL.peril, 12, 1.4, 0.4); break; }
      case 'miss': { const a = ev; fx.splash(local(E.x, 0.03, E.z), 8, 0.9); break; }
      case 'enemyEvade': fx.splash(local(E.x, 0.03, E.z), 8, 1); break;
      case 'fightStart':
        if (ev.arrive) { PR.flip = null; PR.trick = null; PR.e.init = false; PR.e.mode = ''; PR.e.act = 0; PR.reviveNext = true; PR.av = ev.arrive === 'step' ? 1 : 0; FE.quiet(0); break; }   // 地続きの登場（docs/78 §25）：画を切らない。倒れた前の相手（PR.kill）は転がり続け、流れ去るまで残す。新しい相手は PR.update で起こす
        PR.after.length = 0; PR.flip = null; PR.trick = null; PR.slideT = 0; PR.grindT = 0; PR.wheelAcc = 0; PR.h.init = false; PR.e.init = false; PR.h.pa = null; PR.e.mode = ''; PR.e.act = 0; PR.vw = 0; PR.av = 1;
        if (PR.kill) { const c = PR.kill.e; PR.kill = null; if (c !== e && !c.disposed) R.bus.emit('corpse:gone', { e: c }); } if (e.revive) e.revive(); if (PR.down) { PR.down = null; if (hero.revive) hero.revive(); hero.ext.jy = 0; hero.play('ready', { snap: true }); hero.reset(); } else hero.play('ready'); FE.quiet(0); cam.cut(); break;
      case 'arriveGo': if (ev.kind === 'pass' && R.audio && R.audio.sfx) setTimeout(() => { try { R.audio.sfx('whoosh'); } catch (er) { /* 無音でも進む */ } }, 240); break;   // 後ろから追い抜く相手がカメラの脇を抜ける音（docs/78 §43。切れ目の払う音の少し後）
      case 'arrived': hplay('ready'); break;   // 相手が着いて構えた＝こちらも構える
      case 'camcut': break;
      default: break;
    }
  });

  // ── 早すぎ／遅すぎ（docs/78 §49、docs/89 F-1・D6）：食らった時だけ、文字なしで。模擬（combat.js）は hit の why に 'early'（構えが当たりの前に過ぎた）／'late'（当たりの後に構えた）／'none' を載せる。
  //   (1) 刃の影（fx.ghostBlade、藍＝食らった）：早い＝自分の刃の影が相手の側（前）へ流れて下がる。遅い＝0.08 秒遅れて、手前の下から構えの高さへ上がって来る。
  //   (2) カメラの前後の一蹴り：早い＝前（相手の側）へのめる、遅い＝後ろへ押される。斬られの揺れ（0.18）に重ねる小さな物（山 0.1m）。
  //   (3) 音は音の担当へ（R.bus の 'k' の hit に why がある。docs/90 に依頼を書いた）。'none'（構えていない）は何もしない＝今までどおり
  //   遅い：模擬の 'late' は、当たりの解決（T＋遅れの許し）より後の構えを数えるので、ほとんど出ない（combat.js の 420 行。2026-12-07 の測りで early 5・late 0）。
  //   そこで「食らってから 0.3 秒の内に構えた」（S.guardStart が進んだ）を、見せ方の側で遅いと見なし、その瞬間に刃の影を出す（PR.lateW。規則は変えない）
  //   食らった直後は模擬が入力を捨てる（lockUntil 0.3 秒）ので、S.guardStart は動かない。指が触れた時刻だけを見る（S.touch を包んで時刻を写すだけ。規則・戻り値は変えない）
  function touchSpy(S) { if (S._spy) return; S._spy = true; const f0 = S.touch; S.touch = function (...a) { PR.touchGt = S.gt; return f0.apply(this, a); }; }
  function lateWatch(S, e) { touchSpy(S); const w = PR.lateW; if (!w || w.done) return; if (S.gt - w.gt > 0.3) { PR.lateW = null; return; } if (PR.touchGt !== undefined && PR.touchGt >= w.gt) { w.done = true; timingTell(S, e, 'late', 0); } }
  function timingTell(S, e, why, lateDelay = 0.08) { if (why !== 'early' && why !== 'late') return; PR.stat.timing = PR.stat.timing || { early: 0, late: 0 }; PR.stat.timing[why]++; R.bus.emit('player:timing', { why });   /* 音の担当へ（docs/90 §90.1）：遅いは模擬の why では出ないので、見せ方の側で決めた瞬間に出す */
    hero.root.updateMatrixWorld(true); const g = hero.grip(V()), t = hero.tip(V()), f = S.dirPE(), fw = V(f.x, 0, -f.z);
    //   路面の影（横一文字 1.5m、乗算の藍）：早い＝相手の側 1.25m に落ち、さらに前へ流れる（構えはもう向こうで過ぎた）。遅い＝手前 1.3m の後ろから主人公の方へ寄って来る（構えが後から追いつく）。引いた昼の画でも読める大きさ
    const hp0 = hero.root.getWorldPosition(V()), sd = V(f.z, 0, f.x), gbar = (k) => { const c = hp0.clone().addScaledVector(fw, k); c.y += 0.03; const w = k > 0 ? 1.15 : 0.75; return [c.clone().addScaledVector(sd, -w), c.clone().addScaledVector(sd, w)]; };   /* 前（早い）は体の向こうに隠れる分だけ長く、両端が体の脇から出る（shots/kc/f1h） */   // 世界の向き（乗り物は回らない）
    if (why === 'early') { fx.ghostBlade(g.clone().addScaledVector(fw, 0.7), t.clone().addScaledVector(fw, 0.7), { move: V(f.x * 0.55, -0.3, -f.z * 0.55), life: 0.5, k: 1, ground: gbar(1.9), gmove: V(f.x * 0.9, 0, -f.z * 0.9) });   /* 体から離して相手の側に（0.12m では自分の体と刃に重なり、引いた画で読めなかった） */ cam.lurch && cam.lurch(1); }
    else { fx.ghostBlade(g.clone().addScaledVector(fw, -0.35).add(V(0, -0.6, 0)), t.clone().addScaledVector(fw, -0.35).add(V(0, -0.6, 0)), { move: V(f.x * 0.12, 0.62, -f.z * 0.12), delay: lateDelay, life: 0.5, k: 1, ground: gbar(-1.3), gmove: V(f.x * 0.5, 0, -f.z * 0.5) }); cam.lurch && cam.lurch(-1); } }
  // ── 残心 → 落車の画（docs/78 §28。オーナー 2026-12-05「ダイナミックに落車して転がる」）：とどめの 2 枚目の画を、動く画にする。
  //   旧：残心の画は止まった位置（相手の 6.6m 先・2.3m 横、高さ 1.25m）から相手を見て 3.25 秒。倒れた体は路面に着くと流れの後ろへ置いていかれ、画の外へ出た（遊びの画に戻ると前を向くので見えない）。
  //   今：主人公の前（駆け抜けた向き）に立って振り返り、主人公（手前・下）と倒れる体（奥・上）を縦に重ねて撮る（縦長の画面は横が 24° しか無いので、二人は奥行きで並べる）。
  //   体が投げ出され・転がり・後ろへ流れるほど、カメラは少しずつ引いて上がり（前へ 5.4m → 最大 9.5m、高さ 1.9 → 2.9m）、注視は主人公と体の間を追う。体が止まって小さくなった所で終わり、前を向いた画へ切る
  //   長さ：寄せの画 0.75 秒＋この画 3.0 秒＝とどめから 3.75 秒（刃が抜けてから約 2.35 秒。倒れた体が画面にある時間）。カメラの足場は、駆け抜けの行き先（相手の 2.3m 先）＝画の始めで主人公がまだ相手の手前でも、手前に相手が大きく入らない
  const KCAM = { dur: 1.62, fov: 43, ahead: 4.6, aheadK: 0.3, aheadMax: 8.5, side: 0.9, h: 1.8, hK: 0.09, hMax: 2.7, w0: 0.35, w1: 0.55 };
  const _kc = V();
  //   docs/78 §49（docs/89 C-1）：置き場の向き（f を c.r° 回す）・肩の左右（c.sg）・高さの足し（c.dh）・距離の倍率（c.dk）を、一閃の瞬間に cam.pick で選ぶ（世界の当たり表と構図の点）。
  //   画の間も毎コマ、カメラの置き場とカメラ → 主人公の線を当たり表で見て、当たる時は主人公の側へ寄せる（0.15 秒でなじむ。街が流れて電柱・木が入って来る時）
  const kcFrame = (c, f0, hx, hz, bx, bz, by, hpx, hpz) => { const f = cam.rotF ? cam.rotF(f0, c.r) : f0, sx = -f.z * c.sg, sz = f.x * c.sg, sep = Math.hypot(bx - hx, bz - hz);
    const A = Math.min(KCAM.aheadMax, KCAM.ahead + KCAM.aheadK * Math.max(0, sep - 2.3)) * c.dk, H = Math.min(KCAM.hMax, KCAM.h + KCAM.hK * Math.max(0, sep - 2.3)) + c.dh, w = lerp(KCAM.w0, KCAM.w1, smooth((sep - 2.3) / 4));
    const lx = lerp(hx, hpx, 0.5), lz = lerp(hz, hpz, 0.5);   // 注視の主人公側：行き先と今の主人公の間（駆け抜けの途中は少し手前）
    return { pos: [hx + f.x * A + sx * KCAM.side, H, hz + f.z * A + sz * KCAM.side], look: [lerp(lx, bx, w), lerp(1.05, by, w), lerp(lz, bz, w)], fov: KCAM.fov, f, A }; };
  // 一閃の瞬間に、画の間の体の行き先を見積もる（killTick の投げ出し：刃の抜けた横＋駆け抜けた向き 2.0m、着いてから路面の流れで後ろへ）。tau＝この画の始めからの秒
  const kcBody = (E, f, tau) => { let sx = -f.z * FALL.side + f.x * FALL.along, sz = f.x * FALL.side + f.z * FALL.along; const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l;
    const T = tau + 0.4, u = clamp((T - FALL.at) / FALL.dur, 0, 1), ee = 1 - Math.pow(1 - u, 2.3), dr = Math.max(0, T - 1.1), drift = roadV() * dr * dr / (2 * FALL.slide);
    return { x: E.x + sx * FALL.dist * ee, z: E.z + sz * FALL.dist * ee - Math.min(drift, roadV() * dr) }; };
  const killShot = (body, f, dest, c = { r: 0, sg: 1, dh: 0, dk: 1 }) => { const st = { pull: 1, t: 0 };
    return (u, t, sh) => { const dt = Math.max(0, t - st.t); st.t = t; const hp = hero.root.position, bp = body.root.position, b = smooth((t - 0.9) / 1.2), hx = lerp(dest.x, hp.x, b), hz = lerp(dest.z, -hp.z, b), bx = bp.x, bz = -bp.z;
      body.chest(_kc); const by = Math.max(0.3, _kc.y - (ride.position.y || 0)) * 0.8;
      const fr = kcFrame(c, f, hx, hz, bx, bz, by, hp.x, -hp.z); let want = 1, wx = 0;
      //   当たる時は、まず道の中ほどへ横に寄せ（1.2／2.4m）、次に主人公の側へ寄る（0.8／0.62 倍。0.48 倍＝2.2m まで寄ると主人公が画からはみ出した＝fin_s4 の k04）。どれもだめなら 0.8 倍・1.2m 寄せ
      const O = cam.occ; if (O && O.ok) { O.rz = ride.position.z; const sg = fr.pos[0] > 0 ? -1 : 1; want = 0.8; wx = sg * 1.2;
        for (const [k, m] of [[1, 0], [1, 1.2], [0.8, 0], [0.8, 1.2], [1, 2.4], [0.62, 0], [0.62, 1.2]]) { const px = hx + (fr.pos[0] - hx) * k + sg * m, pz = hz + (fr.pos[2] - hz) * k; if (!O.inside(px, fr.pos[1], pz) && O.seg(px, fr.pos[1], pz, hx, 1.1, hz) >= 2) { want = k; wx = sg * m; break; } } }
      const kk = dt > 0 ? Math.min(1, dt / 0.15) : 1; st.pull += (want - st.pull) * kk; st.wx = (st.wx || 0) + (wx - (st.wx || 0)) * kk; const k = st.pull;
      sh.pos = [hx + (fr.pos[0] - hx) * k + st.wx, fr.pos[1], hz + (fr.pos[2] - hz) * k]; sh.look = fr.look;
      // 主人公を画の横の内（半画角の 70%）に留める：体を追って注視が奥へ回ると、駆け抜けた主人公が左の縁から出た（g2_b2 の k02_01.7〜2.2）。はみ出た分だけ注視を主人公の側へ回す（0.2 秒でなじむ）
      { const P = sh.pos, lx = fr.look[0] - P[0], lz = fr.look[2] - P[2], qx = hp.x - P[0], qz = -hp.z - P[2], a = Math.atan2(lx * qz - lz * qx, lx * qx + lz * qz);
        const lim = Math.atan(Math.tan(KCAM.fov * Math.PI / 360) * (camera && camera.aspect || 0.46)) * 0.7, over = Math.abs(a) > lim ? (Math.abs(a) - lim) * Math.sign(a) : 0;
        st.rot = over; if (st.rot)   /* なじませない：はみ出しは連続に増えるので跳ばない。0.2 秒のなじみでは、横へ流れる主人公（毎秒約 30°）に遅れて左の縁から出た（v9_s4 の k04） */ { const cs = Math.cos(st.rot), sn = Math.sin(st.rot); sh.look = [P[0] + lx * cs - lz * sn, fr.look[1], P[2] + lx * sn + lz * cs]; } }
      // それでも主人公か体が画の横の縁（66%）から出る・4.4m より近い時は、視線に沿って引く（最大 4m。2026-12-07：issen が詰まって主人公が行き先を越えて流れ、頭が画の外へ出た＝shots/kc/r2_b2_before の k02・k05）
      if (cam.fitBack) { sh.pos = cam.fitBack(st, sh.pos, sh.look, KCAM.fov, [[hp.x, -hp.z], [bx, bz]], dt, 0.66, 4.4, 4); sh.fov = Math.max(KCAM.fov, st.fov || KCAM.fov); } }; };
  // ── とどめ（最後の形）：斬られ → 板から投げ出される（落車）→ 跳ねて転がる → 路面に倒れて止まる → 流れの後ろへ置いていかれ、画面の外へ出たら捨てる（血は使わない）──
  //   オーナー 2026-12-05（docs/01）：倒された敵は光の粒で消えず、主人公の負け（docs/78 §15.4・downTick）と同じく、スケートボードからダイナミックに落車して転がる。旧の「光り始める（1.75 秒）→ 光の粒へほどける（2.15 秒）」と板が割れるのはやめた（docs/78 §25）。
  //   T＝刃が抜けた瞬間からの実時間。0〜0.30 まだ気づいていない → 0.30 背が一本の弧（斬られの決め）→ 0.50 板が足の下から抜けて前へ走り去る（割らない＝主人公と同じ looseBoard）
  //   → 0.55 体が投げ出される：向きは刃の抜けた側（光の一線と同じ横）＋主人公が駆け抜けた向き。2.4m・1.6 回転＋寝る 1/4（主人公 1.5m・1.25 回転より大きく）
  //   → 1.9 路面に仰向けで止まる（k_lie）。乗り物の座標では、路面に落ちた体は流れの速さ（R.roll.v＝路面の絵と同じ速さ）で後ろへ置いていかれる（空中は流れのまま、路面に着くと路面の速さへ）。
  //   画面の外（写した頭と足が 0.4 秒続けて枠の外か、カメラの後ろ）へ出たら隠し、相手が替わっていれば 'corpse:gone'（main.js が GPU の絵を捨てる）
  const _ax = V(), _qa = new THREE.Quaternion(), _pj = V();
  // docs/78 §28：主人公の負け（§15）と同じ質量（重さ 15m/s²・二度目の跳ね 1.5m/s・投げ出し 2.9m/s）へ寄せた。旧 2.4m・1.6 回転・3.2m/s・1.35 秒
  const FALL = { at: 0.55, dur: 0.95, dist: 2.0, vy: 2.9, bounce: 1.5, side: 1.0, along: 0.55, board: 3.2, slide: 1.2 };
  // ── 転がりの回り方（docs/78 §28、主人公と相手で同じ）：旧は前後の軸で縦に 1.25〜1.6 回転（でんぐり返し）させ、回転が一周する所（体が縦）が路面の近くに来て「立って見える」コマが出た。
  //   今は (1) 空中で、動く向きを軸に横へ倒れ（90°）、(2) 同時に体の長い軸まわりに回り始め、路面に着いてからは長い軸まわりに転がる（丸太のように。路面の擦れで一定に減速）、
  //   (3) 終わりは胸が上（仰向け）になる回転の量（1.1〜1.7 回転）を選ぶ。体が縦になるのは投げ出された直後の空中だけ。
  //   向きは体の中（mir の中＝鏡の内）で作る：正面＝+x、上＝+y（root.rotation.y の式から）。鏡（相手）では外積の向きが逆になるので、転がる向きの符号だけ直す
  const _Y = V(0, 1, 0), _F = V(1, 0, 0), _qI = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
  const toLoc = (who, x, z) => { const v = V(x, 0, z).normalize().applyAxisAngle(up, -who.root.rotation.y); if (who.mir.scale.x < 0) v.x = -v.x; return v; };
  function tumblePlan(who, mx, mz, fx, fz) {   // m＝路面に対する体の動き、f＝主人公（倒した側）が駆け抜けた向き。どちらも乗り物の座標の水平
    const m = toLoc(who, mx, mz), f = toLoc(who, fx, fz), mir = who.mir.scale.x < 0;
    const d = V().crossVectors(m, _Y).normalize(); if (d.dot(f) > 0) d.negate();   // 頭が倒れる向き：動く向きに直角な横で、板の抜けた向き（前）と逆＝足をすくわれて頭が後ろへ
    const qTip = new THREE.Quaternion().setFromUnitVectors(_Y, d);
    const w = V().crossVectors(_Y, m); if (mir) w.negate(); const sg = Math.sign(d.dot(w)) || 1;   // 転がる向き：路面に対する動きの向きへ転がる（回る軸の向き＝上×動き）
    const a = _F.clone().applyQuaternion(qTip).y, b = V().crossVectors(_Y, _F).applyQuaternion(qTip).y; let pe = Math.atan2(b, a);   // 胸が真上になる長い軸まわりの角
    while (sg * pe < TAU * 1.1) pe += sg * TAU; while (sg * pe > TAU * 1.7) pe -= sg * TAU;
    return { qTip, pe }; }
  function tumbleApply(who, P, t, tl, tEnd, settle) {   // 体の回り（X.tq）を置き、倒れる角（0〜π/2）と転がる角を返す
    const X = who.ext, fr = clamp(t / tl, 0, 1), ft = 0.65 * fr + 0.35 * smooth(fr), tau = clamp(t / tEnd, 0, 1), psi = P.pe * (1 - (1 - tau) * (1 - tau));
    _q1.copy(_qI).slerp(P.qTip, ft); _q2.setFromAxisAngle(_Y, psi); X.tq = (X.tq || new THREE.Quaternion()).copy(_q1).multiply(_q2);
    return { tip: ft * Math.PI / 2, psi }; }
  const restH = (s, tip, psi) => Math.max((0.15 + 0.05 * Math.abs(Math.sin(psi))) * s, 0.5 * s * Math.cos(tip));   // 体の中心が路面から上にある量の下限：縦なら丸まった体の半分、寝たら厚みの半分
  function issenCut(S, k) { const e = k.e, p = e.chest(V()), f = k.f, el = ride.worldToLocal(p.clone());
    const gk = cam.grade && cam.t - cam.grade.at < 1.5 ? cam.grade.v : 0; fx.trailStart(COL.gold, 0.3, 1.1 + 0.15 * gk, 0.3, 26, { life: 0.26 + 0.04 * gk, wide: 0.5 * (1 + 0.3 * gk), hot: 1 });   /* 決めの格（docs/93 §4.7）：冴え・凪は刃の光を太く */ fx.finLine(p.clone().add(V(0, 0.1, 0)), 1, 0.9, V(-f.z, 0, -f.x).normalize()); fx.backGlow(p.clone().add(V(0, 0.2, 0)), COL.sun, 3.2, 1.1, 0.18 * FE.flashK(), 9);   // 背の光は二人の奥へ
    fx.ring(local(k.x, 0.03, k.z), 4.5, COL.white); fx.petals(el.clone().add(V(0, 0.8, 0)), 14, 0.9); fx.motes(el.clone().add(V(0, 0.7, 0)), 8, COL.warm0 || COL.warm, 0.6); FE.kick(0.3, 0.2); cam.kick(0.6);
    if (PR.clash && PR.clash.on) PR.clash.issen(e, f); }   // 刃が抜けたコマ：止め 10×s コマ・相手の白・カメラ・縁の白・斬りの一撃の音（clash.js）
  const roadV = () => (R.roll && isFinite(R.roll.v) ? R.roll.v : (R.cfg.speed || K.cruise) * (R.speedMul || 1));   // 路面が乗り物に対して流れる速さ（main.js の街の流れと同じ値）
  const offScreen = (e) => { camera.updateMatrixWorld(true); let out = 0; for (const p of [e.head(_pj), e.root.getWorldPosition(V())]) { p.project(camera); if (p.z > 1 || p.x < -1.08 || p.x > 1.08 || p.y < -1.08 || p.y > 1.08) out++; } return out === 2; };
  function killTick(S, rdt) {
    const k = PR.kill; if (!k) return; const e = k.e, X = e.ext, pa = S.pa;
    if (k.t < 0) { if (pa && pa.kind === 'issen' && S.gt - pa.t0 >= 0.24)   /* combat.js issen の擦れ違い 0.24 秒（docs/98 P） */ { k.t = 0; issenCut(S, k); if (k.final) { e.play('k_struck', { dur: 0.4 }); note('e:k_struck'); k.st = 1; } else { k.st = 0; PR.kill = null; if (!e._wRim && e.rimT > 0) PR.rimOut = { e, r: e.rimT / 0.4 }; /* 倒れない一閃（ボスの形態替えなど）：縁の白（1.2）を 0.4 秒で 0 へ（docs/121 B-24。戻す所が無く、形態替えまで 2.3 秒ほど白いままだった） */ } } return; }
    k.t += rdt; const T = k.t, flow = roadV();
    if (k.st === 1 && T >= 0.30) { k.st = 2; e.play('k_arch', { dur: 0.3 }); note('e:k_arch'); const p = e.chest(V()); fx.flare(p, COL.gold, 0.5, 0.3, 1.1, 1.4); fx.lightAt(p, COL.gold, 0.5, 0.3); e.rimT = 1.6; cam.kick(0.5); FE.kick(0.2, 0.15); }
    if (k.st === 2 && T >= 0.50 && !k.loose) { k.loose = true; const bp = e.board.getWorldPosition(V()), f = k.f;
      if (e.looseBoard) e.looseBoard(V(f.x * FALL.board, 1.5, -f.z * FALL.board));   // 板は足の下から抜けて、主人公が駆け抜けた向きへ走り去る（車輪で着いて、路面の流れに置いていかれる）
      fx.kaze(bp, 18, 2.2, COL.warm, COL.white, true); fx.splash(ride.worldToLocal(bp.clone()), 18, 1.3); cam.shakeBy(0.06); if (R.audio && R.audio.sfx) try { R.audio.sfx('ollie'); } catch (er) { /* 無音でも進む */ } note('e:boardLoose'); }
    if (k.st === 2 && T >= FALL.at) { k.st = 3; e.play('k_tumble', { loop: true }); note('e:k_tumble');
      const f = k.f; let sx = -f.z * FALL.side + f.x * FALL.along, sz = f.x * FALL.side + f.z * FALL.along; const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l;   // 模擬の座標：刃の抜けた横（光の一線と同じ向き）＋駆け抜けた向き
      k.dx = sx; k.dz = -sz; k.px = e.root.position.x; k.pz = e.root.position.z; k.road = 0; k.yaw = e.root.rotation.y; k.hits = 0; k.ang = 0;
      { let mx = k.dx, mz = k.dz - 0.8; const ml = Math.hypot(mx, mz) || 1; k.mx = mx / ml; k.mz = mz / ml; }   // 路面に対する体の動き＝投げ出された横＋流れの向き（前。路面は乗り物に対して +z へ流れるので、路面から見た体は −z へ進む）
      k.plan = tumblePlan(e, k.mx, k.mz, f.x, -f.z); X.leanX = X.leanZ = 0; }
    if (k.st >= 3 && !e._wRim && e.rimT > 0) e.rimT = Math.max(0, e.rimT - rdt * 1.6 / 0.3);   // 倒れ始めたら、反り返りの縁の白（1.6）を 0.3 秒で 0 へ戻す（docs/121 B-23・docs/126 §12.8：戻す所が無く、倒れている間も勝ちの画面でも X 線写真のように白く縁取られていた）。夜の待ち手の縁（_wRim）は触らない
    if (k.st >= 3) { const s = e.rig.s, pc = 0.95 * s, t = T - FALL.at, u = clamp(t / FALL.dur, 0, 1), ee = 1 - Math.pow(1 - u, 2.3);
      // 高さ：投げ出されて一度大きく跳ね、もう一度小さく跳ねて、路面を転がる（主人公の downTick と同じ式、跳びを強く）
      const tl = (FALL.vy + Math.sqrt(FALL.vy * FALL.vy + 30 * (pc - 0.28 * s))) / 15, settle = smooth((u - 0.82) / 0.18), tb = tumbleApply(e, k.plan, t, tl, FALL.dur, settle);
      let hgt = pc + FALL.vy * t - 7.5 * t * t; const low = restH(s, tb.tip, tb.psi);
      if (t > tl) { const t2 = t - tl; hgt = low + Math.max(0, FALL.bounce * t2 - 7.5 * t2 * t2); if (k.hits === 0) { k.hits = 1; const lp = V(e.root.position.x, 0.03, e.root.position.z); fx.splash(lp, 22, 1.4); fx.streak(lp, V(k.dx * 3, 0.6, k.dz * 3 + 2), COL.warm, 10, 1.4, 0.35); cam.shakeBy(0.06); note('e:ground'); }
        if (t2 > 0.25 && k.hits === 1) { k.hits = 2; fx.splash(V(e.root.position.x, 0.03, e.root.position.z), 12, 1); } }
      hgt = Math.max(low, hgt); const lie = 0.13 * s; hgt = u >= 1 ? lie : lerp(hgt, lie, settle);
      k.ang = tb.psi; k.rolls = Math.abs(tb.psi) / TAU;
      const g = t > tl ? clamp((t - tl) / FALL.slide, 0, 1) : 0; k.road += flow * g * rdt;   // 空中は流れのまま、路面に着くと擦れて一定に減速し（1.2 秒で路面の速さ）、後ろへ置いていかれる
      e.root.position.set(k.px + k.dx * FALL.dist * ee, TRN ? TRN.rel(TRN.rideZ + k.pz + k.dz * FALL.dist * ee + k.road) : 0, k.pz + k.dz * FALL.dist * ee + k.road); e.root.rotation.y = k.yaw;
      X.toff.set(0, hgt - pc, 0); X.jy = 0; X.flip = 0; X.ry = 0; X.glow = 0; X.shrink = 0;
      if (u > 0.78 && k.st === 3) { k.st = 4; e.play('k_lie'); note('e:k_lie'); }
      if (u >= 1 && !k.doneAt) k.doneAt = +T.toFixed(2);
      // 画面の外へ出たら隠す（0.4 秒続けて。倒れて止まってから＝転がっている途中の切り出しでは消さない）。相手が替わっていれば捨てる
      if (!k.gone && u >= 1) { k.offT = offScreen(e) ? (k.offT || 0) + rdt : 0; if (k.offT > (cam.cine ? 0.4 : 0.05) || T > 20) {   /* 落車の画（寄せの画）が終わって前を向いたら、後ろの体は 3 コマで隠す（次の相手の絵を早く GPU へ。docs/78 §28） */ k.gone = true; k.offAt = +T.toFixed(2); e.root.visible = false; if (e.cloth) e.cloth.group.visible = false; e.streamers.forEach((x) => { x.group.visible = false; }); } }
    }
    if (e.fallTick) e.fallTick(rdt, flow);
    PR.stat.kill = { T: +T.toFixed(2), st: k.st, rolls: +(k.rolls || 0).toFixed(2), hits: k.hits || 0, gone: !!k.gone, doneAt: k.doneAt || 0, offAt: k.offAt || 0, road: +(k.road || 0).toFixed(1), loose: !!k.loose, dissolve: false };
    if (k.gone && e !== getEnemy() && !k.sent) { k.sent = true; PR.kill = null; R.bus.emit('corpse:gone', { e }); }
  }
  // ── 主人公が斬られる（docs/78 §15.4）：刃の光の一線（相手の斬りの軌跡）→ 斬られた向きへ体がしなる → 板から投げ出される → 転がり落ちる → 路面に倒れて止まる。血は使わない ──
  //   斬られの向き：相手の技から。袈裟（斜め下へ）／薙ぎ（横へ）／突き（後ろへ）／足払い（足をすくわれる）。向きは乗り物の座標
  const hitOf = (S) => { const a = S.action, mv = (a && a.move) || S.lastHitMove || {}, nm = mv.name || '', f = S.dirPE(), sx = -f.z, sz = f.x, l = mv.mir ? -1 : 1;   // (sx, sz)：主人公から見て右（模擬の座標）
    const kind = mv.peril === 'sweep' || mv.form === 'sweep' ? 'sweep' : (mv.leap || mv.form === 'over' || mv.form === 'leap' || /袈裟|振り下ろし|跳び/.test(nm)) ? 'kesa' : mv.shape === 'arc' ? 'nagi' : 'tsuki';
    // 刃の進む向き（模擬の座標 x,z と上下 y）：袈裟＝横から斜め下へ／薙ぎ＝水平に横へ／突き＝相手から主人公へ
    const d = kind === 'kesa' ? V(sx * 0.62 * l, -0.78, sz * 0.62 * l) : kind === 'nagi' ? V(sx * l, -0.08, sz * l) : kind === 'sweep' ? V(sx * l, 0.05, sz * l) : V(-f.x, -0.05, -f.z);
    return { kind, l, d: d.normalize(), f: { x: f.x, z: f.z }, anim: kind === 'sweep' ? 'sweep' : kind === 'tsuki' ? 'tsuki' : kind + (l < 0 ? '_l' : '') }; };
  function cutLine(S, p) { const h = PR.h.hit = hitOf(S); PR.h.hitKind = h.anim; const dl = V(h.d.x, h.d.y, -h.d.z), c = p.clone(); if (h.kind === 'sweep') c.y = hero.root.getWorldPosition(V()).y + 0.25;
    // 光の一線：斬りの軌跡に沿って体を横切る（突きは体を貫く向き）。細い光の筋と、刃の抜けた側へ散る粒
    if (fx.finLine) fx.finLine(c, 1, 0.22, dl); const lp = ride.worldToLocal(c.clone()); fx.streak(lp, dl.clone().multiplyScalar(7), COL.white, 12, 0.5, 0.25); fx.streak(lp, dl.clone().multiplyScalar(4), COL.bruise, 8, 0.8, 0.35); fx.lightAt(c, COL.white, 0.45, 0.12); }
  // 負けた後にホームへ移る時（home.js の leaveTo）：倒れた姿は負けの画面の中だけにする（オーナー 2026-12-11「負けてホームに戻った時、倒れた主人公を眺めることになる。カッコ悪い」）。
  //   投げ出された所から起こして、板の上の構え（ready）へ戻す。負けの画の狙い（cam.loseAim）も外す。倒れていなければ何もしない（false）
  R.heroUp = () => { if (!PR.down) return false; PR.down = null; PR.flip = null; PR.trick = null; PR.h.init = false; if (hero.revive) hero.revive(); hero.ext.jy = 0; hero.play('ready', { snap: true }); hero.reset();
    if (hero.setExpression) hero.setExpression(''); if (cam.setLoseAim) cam.setLoseAim(null); return true; };
  // 起き上がりの輪（RVR）：地に沿う白青の円が広がって薄れる。受けの火花・×の光とは形（平たい円）と色（白青）で分ける。乗り物の座標に置く（道と一緒に流れない）
  const RVC = new THREE.Color(2.4, 3.0, 3.6), RVR = [];
  const rvRing = (lp, delay) => { let r = RVR.find((x) => !x.on); if (!r) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 72), new THREE.MeshBasicMaterial({ color: RVC, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 21; m.frustumCulled = false; m.visible = false; ride.add(m); r = { m, on: false }; RVR.push(r); }
    r.on = true; r.t = -delay; r.m.position.copy(lp); r.m.scale.setScalar(0.3); };
  const rvTick = (rdt) => { for (const r of RVR) { if (!r.on) continue; r.t += rdt; const u = r.t / 0.85; if (u < 0) { r.m.visible = false; continue; } if (u >= 1) { r.on = false; r.m.visible = false; continue; }
    const e = 1 - Math.pow(1 - u, 3); r.m.visible = true; r.m.scale.setScalar(0.3 + 3.1 * e); r.m.material.opacity = 0.95 * (1 - u) * Math.min(1, u * 8); } };
  function startDown(S) { const h = PR.h.hit || hitOf(S); PR.down = { t: 0, st: 1, h, x: 0, z: 0 }; PR.flip = null; PR.trick = null; hplay('k_cut_' + h.anim, { dur: 0.3 }); hero.setExpression && hero.setExpression('hurt'); }
  const _dax = V(), _dv = V();
  function downTick(S, rdt) {
    const k = PR.down; if (!k) return; const X = hero.ext, s = hero.rig.s, pc = 0.95 * s; k.t += rdt; const T = k.t, T1 = 0.22, DUR = 1.0;
    // 0〜0.22 秒：斬られの決め（背が一本の弧。模擬のスローの中）。0.22 秒：板から投げ出される → 1.22 秒：路面に倒れて止まる（画面は 0.5 秒後から 1.1 秒かけて暗くなる＝ui.js。暗くなり切る前に転がり終える。0.7 秒後からは触れればすぐやり直し）
    if (k.st === 1 && T >= T1) { k.st = 2; const h = k.h, f = h.f; k.x = hero.root.position.x; k.z = hero.root.position.z; k.yaw = hero.root.rotation.y;
      // 投げ出される向き（乗り物の座標）：刃の進んだ横の向き＋相手と逆（後ろ）。距離 1.5〜1.8m（後ろ＝カメラの側へ飛ばしすぎると画面の下へ出た。撮って確認）
      // 横の向きは刃の進んだ向き（右へ抜けた刃なら右へ、左なら左へ。突きは技の左右）。docs/78 §18：旧はいつも画面の右（左へ飛ばすと画面の外へ出たため）で、刃の向きと逆になる時があった。
      //   今は向きを守り、画面の外へ出る時は横の量と距離を詰め、後ろ（相手と逆）を足す。転がる道の 5 点を実際のカメラで写して、画面の縁（横 7%・下 8%）の内に収まる最初の組を使う
      const ts = h.kind === 'tsuki', sx = -f.z, sz = f.x; let bx = ts ? sx * 0.7 * h.l : h.d.x, bz = ts ? sz * 0.7 * h.l : h.d.z; { const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl; }
      const bk0 = ts ? 0.75 : 0.22, dist0 = ts ? 1.3 : 1.5; let pick = null;
      for (const [ls, bk, dm] of [[1, bk0, 1], [0.8, bk0 + 0.15, 0.9], [0.6, bk0 + 0.3, 0.8], [0.45, bk0 + 0.45, 0.7], [0.3, bk0 + 0.6, 0.6], [0.15, bk0 + 0.8, 0.5]]) {
        _dv.set(-f.x * bk + bx * ls, 0, -(-f.z * bk + bz * ls)).normalize(); const dist = dist0 * dm; let ok = true;
        if (camera) { camera.updateMatrixWorld(true); for (const q of [0.25, 0.5, 0.75, 1]) for (const hy of [0.15, 0.6]) { const w = ride.localToWorld(V(k.x + _dv.x * dist * q, hy, k.z + _dv.z * dist * q)).project(camera), sxp = w.x * 0.5 + 0.5, syp = 0.5 - w.y * 0.5; if (sxp < 0.07 || sxp > 0.93 || syp > 0.92 || w.z > 1) ok = false; } }
        pick = { x: _dv.x, z: _dv.z, dist, ls }; if (ok) break; }
      k.dx = pick.x; k.dz = pick.z; k.dist = pick.dist; if (cam.setLoseAim) cam.setLoseAim({ x: k.x, z: k.z, dx: k.dx, dz: k.dz, dist: k.dist });   /* 負けの画（cam.js）に投げ出される先を渡す */ k.side = Math.sign(bx * Math.cos(S.camYaw || 0) - bz * Math.sin(S.camYaw || 0)); k.ls = pick.ls; k.turns = h.kind === 'tsuki' ? 1.25 : 1.25; k.vy = h.kind === 'sweep' ? 3.6 : h.kind === 'kesa' ? 2.2 : 2.9; k.hits = 0; k.air = true;
      X.jy = 0; X.flip = 0; X.ry = 0; X.bf = 0; X.bspin = 0; X.bjy = 0; hero.ext.leanX = hero.ext.leanZ = 0;
      const bp = hero.board.getWorldPosition(V()); if (hero.looseBoard) hero.looseBoard(V(-k.dx * 1.6 + k.dz * 0.8, 1.6, -k.dz * 1.6 - 2.2)); fx.splash(ride.worldToLocal(bp.clone()), 14, 1.2); cam.shakeBy(0.08); cam.kick(0.6);
      k.plan = tumblePlan(hero, k.dx, k.dz - 0.5, -k.dx * 1.6 + k.dz * 0.8, -k.dz * 1.6 - 2.2);   // 回り方は相手の落車と同じ（docs/78 §28）。動き＝投げ出された向き＋路面に対して前、板の抜けた向き＝looseBoard の速さ
      hplay('k_tumble', { loop: true }); note('h:thrown'); }
    if (k.st >= 2) { const u = clamp((T - T1) / DUR, 0, 1), e = 1 - Math.pow(1 - u, 2.3), t = T - T1;
      // 高さ：投げ出されて一度跳ね、もう一度小さく跳ねて、路面を転がる
      const tl = (k.vy + Math.sqrt(k.vy * k.vy + 30 * (pc - 0.28 * s))) / 15, settle = smooth((u - 0.82) / 0.18), tb = tumbleApply(hero, k.plan, t, tl, DUR, settle);
      let hgt = pc + k.vy * t - 7.5 * t * t; const low = restH(s, tb.tip, tb.psi);
      if (t > tl) { const t2 = t - tl; hgt = low + Math.max(0, 1.5 * t2 - 7.5 * t2 * t2); if (k.hits === 0) { k.hits = 1; const lp = V(hero.root.position.x, 0.03, hero.root.position.z); fx.splash(lp, 22, 1.4); fx.streak(lp, V(k.dx * 3, 0.6, k.dz * 3), COL.warm, 10, 1.4, 0.35); cam.shakeBy(0.1); cam.kick(0.5); note('h:ground'); }
        if (t2 > 0.2 && k.hits === 1) { k.hits = 2; fx.splash(V(hero.root.position.x, 0.03, hero.root.position.z), 10, 1); } }
      hgt = Math.max(low, hgt); const lie = (0.13 * s);   // 倒れて止まった時の体の中心の高さ
      k.ang = tb.psi; hgt = lerp(hgt, lie, settle);
      hero.root.position.set(k.x + k.dx * k.dist * e, TRN ? TRN.rel(TRN.rideZ + k.z + k.dz * k.dist * e) : 0, k.z + k.dz * k.dist * e); hero.root.rotation.y = k.yaw;
      // 回り方は tumblePlan／tumbleApply（相手の落車と同じ。空中で横へ倒れ、長い軸まわりに転がって仰向けに止まる）
      X.toff.set(0, hgt - pc, 0); X.jy = 0; X.flip = 0; X.ry = 0;
      if (u > 0.78 && k.st === 2) { k.st = 3; hplay('k_lie'); note('h:lie'); }
      if (u >= 1 && k.st === 3) { k.st = 4; k.doneAt = T; } }
    if (hero.fallTick) hero.fallTick(rdt, 0);
    PR.stat.down = { T: +T.toFixed(2), st: k.st, kind: k.h.anim, side: k.side, ls: k.ls, dist: k.dist, doneAt: k.doneAt || 0, hits: k.hits || 0 };
  }
  // ── 勢い（docs/62 §3、docs/78 §11）：段が上がると世界の流れが速くなる（combat.js が R.speedMul へ）。ここは光と風：昇段の一蹴り、車輪の光の筋（段が高いほど多く長い）、画角（段ごとに +1.3°）──
  R.bus.on('tier', (d) => { if (!d || d.carry) return; const S = Cm.sim(); if (!S) return; const hp = local(S.p.x, 0.03, S.p.z);
    if (d.up) { if (!R.spdOn) { fx.boardTrail(hero, COL.warm, 0.7, 1.1); fx.streak(hp, V(0, 0.8, 6), COL.warm, 18, 1.6, 0.5); }   /* SP：暖色は金・琥珀に近い（FX の色の決まり）。速さは speed_ui.js の若竹の筋で */ fx.splash(hp, 14, 1.2); FE.kick(0.22, 0.25); FE.rays(0.6, 0.3); if (!R.spdOn) cam.fovPunch(5);   /* SP：画角は狭めず、speed_ui.js が広げる */ hero.rimT = Math.max(hero.rimT, 0.9); PR.tierUpT = 0.5; }
    else { FE.sat(0.55, 260, 320); cam.shakeBy(0.05); } });
  let fov0 = null;
  function momentumFx(S, rdt) {
    const tier = R.state.tier || 0, spd = R.state.tierSpd || 1; if (fov0 === null) fov0 = K.camFov;
    if (!cam.ovr) K.camFov += (fov0 + (R.spdOn ? 2.0 : 1.3) * tier - K.camFov) * (1 - Math.exp(-rdt * 2));
    rvTick(rdt);
    if (PR.tierUpT > 0) { PR.tierUpT -= rdt; if (hero.rimT > 0 && PR.tierUpT <= 0) hero.rimT = 0; }
    if (!R.spdOn && tier > 0 && S.mode !== 'victory' && S.mode !== 'defeat' && !S.hold) { PR.wheelAcc = (PR.wheelAcc || 0) + rdt * (4 + 9 * tier) * S.scale; while (PR.wheelAcc >= 1) { PR.wheelAcc -= 1; fx.streak(local(S.p.x, 0.03, S.p.z), V(0, 0.15, 3.5 + 2.2 * tier), COL.warm, 1, 0.5, 0.2 + 0.04 * tier); } }
  }
  // ── 刃が届いたかの計器（docs/79 §7-5・6）：当たりの時刻 ±2 コマの、刃（握り〜刃先の線分）と相手の体の軸（足元〜頭の線分）の最小距離。斬れた斬り（cut）だけを数える ──
  const _g = V(), _t = V(), _e0 = V(), _e1 = V(), _d1 = V(), _d2 = V(), _r = V();
  const segDist = (p1, q1, p2, q2) => { _d1.subVectors(q1, p1); _d2.subVectors(q2, p2); _r.subVectors(p1, p2); const a = _d1.dot(_d1), e2 = _d2.dot(_d2), f2 = _d2.dot(_r), c = _d1.dot(_r), b = _d1.dot(_d2), den = a * e2 - b * b; let s1 = den > 1e-9 ? clamp((b * f2 - c * e2) / den, 0, 1) : 0, t1 = (b * s1 + f2) / e2; if (t1 < 0) { t1 = 0; s1 = clamp(-c / a, 0, 1); } else if (t1 > 1) { t1 = 1; s1 = clamp((b - c) / a, 0, 1); } return _d1.multiplyScalar(s1).add(p1).distanceTo(_d2.multiplyScalar(t1).add(p2)); };
  PR.stat.reach = { n: 0, miss: 0, max: 0, sum: 0, byKind: {}, worst: null, lim: 0.35 };
  function reachProbe(S, e) {
    const H = PR.h, pa = S.pa, RS = PR.stat.reach;
    if (H.rp && (H.rp.pa !== pa || (pa && S.gt - pa.t0 > pa.def.hitAt + 0.05))) { const q = H.rp; H.rp = null; if (q.cut && q.min < 9) { RS.n++; RS.sum += q.min; const b = RS.byKind[q.kind] = RS.byKind[q.kind] || { n: 0, miss: 0, max: 0 }; b.n++; b.max = Math.max(b.max, +q.min.toFixed(3)); if (q.min > RS.lim) { RS.miss++; b.miss++; } if (q.min > RS.max) { RS.max = +q.min.toFixed(3); RS.worst = { kind: q.kind, d: +q.d.toFixed(2), min: +q.min.toFixed(3) }; } } }
    if (!pa || pa.def.hitAt === undefined || pa.kind === 'stomp' || !e) return;
    const dt = S.gt - (pa.t0 + pa.def.hitAt); if (dt < -2.2 / 60 || dt > 2.2 / 60) return;
    if (!H.rp || H.rp.pa !== pa) H.rp = { pa, kind: pa.kind, min: 9, cut0: H.cutN || 0, cut: false, d: 0 };
    hero.grip(_g); hero.tip(_t); e.root.getWorldPosition(_e0); _e0.y += 0.15; e.head(_e1);
    const d = segDist(_g, _t, _e0, _e1); if (d < H.rp.min) { H.rp.min = d; H.rp.d = S.dirPE().d; } if ((H.cutN || 0) > H.rp.cut0) H.rp.cut = true;
  }

  // ── 待ち手の影（docs/78 §31、docs/86 §5.2）：2 人の組（stages.js）は「順番に攻める」。同時に描く人物は常に 1 人（2 人ぶんの絵・三角形を載せない）なので、
  //   番の相手が倒れるまで、次の相手は道の先 15m に立つ遠景の影（箱を 1 つの形に束ねた物。三角形 約 70・描画 1 回・絵なし）として見せる。倒れたら同じ場所から本物が入ってくる
  //   （combat.js の登場の経路 WAIT）。本物の絵が GPU に載るまで（held）の間は、影が登場の経路に沿って進む＝入りで消えて見えない時間を作らない
  const WS = { g: null, a: 0 };
  function waiterMake() {
    const parts = [[0.24, 0.04, 0.9, 0, 0.1, 0], [0.30, 0.80, 0.20, 0, 0.52, 0], [0.44, 0.62, 0.26, 0, 1.23, 0], [0.20, 0.24, 0.22, 0, 1.66, 0.01], [0.05, 1.95, 0.05, 0.34, 0.97, 0.08], [0.60, 0.10, 0.20, 0, 1.45, 0]];
    const pos = [], idx = []; let b = 0;
    for (const [w, h, d, x, y, z] of parts) { const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
      pos.push(x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
      for (const f of [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 6, 2], [3, 7, 6], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5]]) idx.push(b + f[0], b + f[1], b + f[2]); b += 8; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2b2850, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 4; m.name = 'waiter'; ride.add(m); return m;
  }
  PR.waiter = WS;
  function waiterTick(S, e, rdt) {
    const rd = Cm.CFG.rounds, F = S && rd[S.ei], nx = F && rd[S.ei + 1], pair = !!(F && nx && nx.set === F.set && nx.foe > 0);
    const arrW = !!(S && F && F.foe > 0 && S.mode === 'arrive' && o.held && e && o.held(e));
    const want = !!S && S.mode !== 'defeat' && (pair || arrW) && !(F && F.mob);   // 囲み（docs/100 §2）では待ち手を人物で描く（mobTick）
    WS.a += ((want ? 1 : 0) - WS.a) * Math.min(1, rdt * 3.5); if (!want && WS.a < 0.01) WS.a = 0;
    if (WS.a <= 0) { if (WS.g) WS.g.visible = false; return; }
    if (!WS.g) WS.g = waiterMake();
    const g = WS.g, P = S.p, E = S.e, zW = arrW ? E.z : P.z + (nx && nx.path ? nx.path.z0 : 15), xW = arrW ? E.x : (nx && nx.side ? nx.side : 1) * 1.8;
    g.visible = true; g.material.opacity = 0.5 * WS.a; g.position.set(xW, 0, -zW); g.rotation.y = 0;
  }
  // ── 囲み（多対一。docs/100 §2）：同じセットの相手は同時に描く。番の相手だけ本体（driveRival・線・顔）、待ち手は代役の形（native.js の stand：束ねた代役 1 描画＋得物、染めは本体と同じ）。
  //   番が移ると（combat.js の 'turn'）main.js の今の相手が替わる＝本体と代役が入れ替わる。待ち手は模擬の持ち場（S.waiters()）へ滑り、出る素振り（'wfeint'）で構えを見せる。
  //   画に入るか（S.viewFn）：今のカメラの錐台で、体の中ほど（腰の上 0.95m）が縁から 0.25m 内側にあるか。寄せの画（cine）の間は数えない（真＝持ち場を取り直さない）
  // 待ち手の影（囲みの第3回、docs/78 §64）：足元から日の反対へ伸びる、ぼかした楕円の板（1 人 1 描画・2 三角形）。待ち手が画の外に居ても、影が画に入れば「居る」と読める。
  //   長さは日の高さから（1.6m の背丈の影、0.9〜4.5m）。路面の上 2cm、深さは書かない。絵は起動時に 64×64 の放射の濃淡を 1 枚（文字なし）
  const SHD = { pool: [], tex: null, d: new THREE.Vector3(), q: new THREE.Quaternion(), cp: new THREE.Vector3(), nightLum: 1.2, forceNight: null, rimK: 1.0, lum: 1, night: false };
  const shdTex = () => { if (SHD.tex) return SHD.tex; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); SHD.tex = new THREE.CanvasTexture(cv); return SHD.tex; };
  // 夜の照り返しの絵：縦に伸びた帯（足元の端が明るく、カメラの方へ尾を引いて消える。濡れた路面の照りと同じく、横に細かな途切れ）。囲みの第5回、docs/78 §66
  const shdTexN = () => { if (SHD.texN) return SHD.texN; const W = 32, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H);
    for (let y = 0; y < H; y++) { const v = y / (H - 1), along = Math.min(1, v / 0.06) * Math.exp(-2.6 * v) * (0.78 + 0.22 * Math.sin(y * 1.9) * Math.sin(y * 0.7 + 1.3));
      for (let x = 0; x < W; x++) { const u = (x - (W - 1) / 2) / ((W - 1) / 2), wide = 0.55 + 0.45 * v, a = along * Math.exp(-(u * u) / (2 * 0.16 * wide * wide)); const k = (y * W + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = Math.round(255 * Math.min(1, a)); } }
    g.putImageData(im, 0, 0); SHD.texN = new THREE.CanvasTexture(cv); SHD.texN.colorSpace = THREE.SRGBColorSpace; return SHD.texN; };
  const shdGet = (i) => { if (SHD.pool[i]) return SHD.pool[i]; const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: shdTex(), color: 0x140f26, transparent: true, opacity: 0.62, depthWrite: false, fog: false }));
    m.renderOrder = 3; m.frustumCulled = false; m.name = 'waiterShadow'; m.visible = false; ride.add(m); SHD.pool[i] = m; return m; };
  if (PF2) quietRandom(() => shdGet(0));   // docs/127 §8.5：1 枚目を最初から（隠して）作っておく＝題名の間の先組みに入る（囲みの最初の登場で組んでいた）。遊びの乱数は引かない
  const shdSet = (list) => { const sd = MU.uSunDir && MU.uSunDir.value; ride.updateMatrixWorld(); SHD.q.copy(ride.quaternion).invert();
    let dx = 0.35, dz = 0.6, el = 0.5; if (sd) { SHD.d.copy(sd).applyQuaternion(SHD.q); el = Math.max(0.12, Math.asin(Math.min(1, Math.max(-1, SHD.d.y)))); const hl = Math.hypot(SHD.d.x, SHD.d.z) || 1; dx = -SHD.d.x / hl; dz = -SHD.d.z / hl; }
    const L = Math.min(4.5, Math.max(0.9, 1.6 / Math.tan(el))), yaw = Math.atan2(dx, dz);
    // 夜（日の色が暗い：S4 の雨の夜・S5 の嵐）は影が見えない → 同じ板を、濡れた路面の照り返しに替える（足元からカメラの方へ伸びる淡い光の帯、足し算の合成。描画の数は影と同じ 1 人 1。囲みの第4回、docs/78 §65）
    const sc = MU.uSunCol && MU.uSunCol.value, lum = sc ? 0.3 * (sc.r ?? sc.x) + 0.59 * (sc.g ?? sc.y) + 0.11 * (sc.b ?? sc.z) : 1, night = SHD.forceNight != null ? SHD.forceNight : lum < SHD.nightLum && !(R.query && R.query.get('mob4') === '0'); SHD.lum = lum; SHD.night = night;
    if (night) { camera.getWorldPosition(SHD.cp); ride.worldToLocal(SHD.cp); }
    for (let i = 0; i < Math.max(list.length, SHD.pool.length); i++) { const c = list[i]; if (!c) { if (SHD.pool[i]) SHD.pool[i].visible = false; continue; } const m = shdGet(i), rp = c.root.position, mt = m.material;
      if (mt.userData.night !== night) { mt.userData.night = night; mt.blending = night ? THREE.AdditiveBlending : THREE.NormalBlending; mt.map = night ? shdTexN() : shdTex(); mt.color.setHex(night ? 0xe6dcf2 : 0x140f26); mt.opacity = night ? 0.85 : 0.62; mt.needsUpdate = true; }
      m.visible = true;
      if (night) { let ux = SHD.cp.x - rp.x, uz = SHD.cp.z - rp.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul; m.position.set(rp.x + ux * 1.55, rp.y + 0.02, rp.z + uz * 1.55); m.rotation.set(0, Math.atan2(ux, uz), 0); m.scale.set(0.5, 1, 3.4); }   // 足元（帯の明るい端）から、カメラの方へ 3.4m
      else { m.position.set(rp.x + dx * L * 0.45, rp.y + 0.02, rp.z + dz * L * 0.45); m.rotation.set(0, yaw, 0); m.scale.set(0.75, 1, L + 0.5); } } };
  PR.waiterShadow = SHD;
  const MOB = { st: {}, seen: new Set(), fr: new THREE.Frustum(), m4: new THREE.Matrix4(), v: new THREE.Vector3(), sph: new THREE.Sphere(new THREE.Vector3(), 0.25), lastE: null, stat: { shown: 0, frames: 0 } };
  PR.mob = MOB;
  // 待ち手（代役で立つ人）の、細い物の輪郭の線（板・鉢巻・得物・揺れ物の _line）を描かない：遠く小さい待ち手では線が 1〜2px で読めず、1 人 3 描画になる（囲みの第5回、docs/78 §66）
  const wLite = (c, on) => { on = !!on; if (!!c._lite === on) return; c._lite = on; if (!c._liteL) { c._liteL = []; const add = (o) => o.traverse((x) => { if (x.isMesh && x.material && !Array.isArray(x.material) && x.material.name && x.material.name.endsWith('_line')) c._liteL.push(x); }); add(c.root); for (const st of c.streamers || []) if (st && st.group) add(st.group); }
    for (const m of c._liteL) m.visible = !on; };
  const charOf = (ei) => (R.char && R.char.charOf ? R.char.charOf(ei) : null);
  const mobView = () => { camera.updateMatrixWorld(); MOB.m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); MOB.fr.setFromProjectionMatrix(MOB.m4); };
  // 待ち手の見え方の手伝い（inFrame・inFrameM・viewRead・viewFit・camPose）は乗り物の行列だけを使う。相手が出る所で 1 コマに数十回呼ばれ、乗り物の下の約 550 物の作り直しが 80〜180ms になっていた（docs/127 §8.16）。?vw=0 で前
  const VW = PF2 && !/[?&]vw=0\b/.test(location.search), vRide = (r) => { if (VW) rideOnly(r); else r.updateMatrixWorld(); };
  const inFrame = (x, z) => { if (cam.cine) return true; vRide(ride); const Sm = Cm.sim(), c = MOB.v.set(x, 0.95 + (Sm && Sm.hOf ? Sm.hOf(x) : 0), -z); ride.localToWorld(c); for (const pl of MOB.fr.planes) if (pl.distanceToPoint(c) < 0.25) return false; return true; };
  PR.inFrame = inFrame;
  // 体の一部が画に入るか（縁から外へ m まで＝半身・得物が縁に掛かる）。囲みの測り（待ち手の気配）と音の左右に使う
  const inFrameM = (x, z, m) => { vRide(ride); for (const y of [0.4, 1.0, 1.6]) { const c = MOB.v.set(x, y, -z); ride.localToWorld(c); let ok = true; for (const pl of MOB.fr.planes) if (pl.distanceToPoint(c) < -m) { ok = false; break; } if (ok) return true; } return false; };
  PR.inFrameM = inFrameM;
  const VR = { a: new THREE.Vector3(), b: new THREE.Vector3() };
  const viewRead = (x, z) => { vRide(ride); const c = MOB.v.set(x, 1.0, -z); ride.localToWorld(c); for (const pl of MOB.fr.planes) if (pl.distanceToPoint(c) < 0.3) return false;
    VR.a.set(x, 0, -z); ride.localToWorld(VR.a); VR.b.set(x, 1.75, -z); ride.localToWorld(VR.b); VR.a.applyMatrix4(MOB.m4); VR.b.applyMatrix4(MOB.m4); return (VR.b.y - VR.a.y) / 2 >= 0.06; };
  PR.viewRead = viewRead;
  const viewIn = (x, z, k) => { if (!viewRead(x, z)) return false; VR.a.set(x, 1.0, -z); ride.localToWorld(VR.a); VR.a.applyMatrix4(MOB.m4); return Math.abs(VR.a.x) <= k && VR.a.y > -0.85 && VR.a.y < 0.9 && VR.a.z < 1; };   /* 同時に 2 人（docs/161 §13.7、統括・CM 2026-12-14）：胸が画の横の k 倍の内（縁から十分内）か。読める（viewRead）も満たす */
  PR.viewIn = viewIn;
  // 待ち手がカメラの直前を塞がないか（統括 2026-12-11、EA の測り：S4 で待ち手の頭がカメラから 3.44m、画の 1/4 を塞いだ）：
  //   体の箱（得物込み。人ごとの箱を一度測って保つ）が、①カメラから 4.5m 以上、②画の外（どこも画に入らない）、③画の内（左右の縁の内・下の端から 15% より上・上の端の内）のどれかなら真。?moves=0 では読まない（combat.js が KT の有る時だけ呼ぶ）
  const VF = { box: {}, v: new THREE.Vector3(), cp: new THREE.Vector3(), b3: new THREE.Box3(), inv: new THREE.Matrix4(), stat: { n: 0 } };
  const fitBox = (ei) => { let b = VF.box[ei]; if (b) return b; b = { r: 0.55, h: 1.95 }; const c = ei != null ? charOf(ei) : null;
    if (c && c.root) { try { c.root.updateMatrixWorld(true); VF.b3.setFromObject(c.root); const rp = c.root.getWorldPosition(new THREE.Vector3()); if (isFinite(VF.b3.min.x) && VF.b3.max.y - VF.b3.min.y < 6) { b.r = Math.min(1.6, Math.max(b.r, Math.abs(VF.b3.min.x - rp.x), Math.abs(VF.b3.max.x - rp.x), Math.abs(VF.b3.min.z - rp.z), Math.abs(VF.b3.max.z - rp.z))); b.h = Math.min(3.2, Math.max(b.h, VF.b3.max.y - rp.y)); VF.box[ei] = b; } } catch (e) { /* 既定の箱 */ } }
    return b; };
  const viewFit = (x, z, ei, pick) => { const mD = pick ? 5.3 : 4.5, mX = pick ? 0.88 : 1, mY = pick ? -0.6 : -0.7;   // pick：置き場を選ぶ時はゆとりを持つ（カメラは後から動く）
    vRide(ride); camera.updateMatrixWorld(); camera.getWorldPosition(VF.cp); const Sm = Cm.sim && Cm.sim(), yb = Sm && Sm.hOf ? Sm.hOf(x) : 0;
    const c = ei != null ? charOf(ei) : null, B = VF.b3, wc = VF.v.set(x, yb, -z); ride.localToWorld(wc);
    if (c && c.root && c.root.visible !== false) { c.root.updateMatrixWorld(true); B.setFromObject(c.root); const rp = c.root.getWorldPosition(VF.rp || (VF.rp = new THREE.Vector3())); if (!isFinite(B.min.x) || B.max.y - B.min.y > 6) { const b = fitBox(ei); B.min.set(wc.x - b.r, wc.y, wc.z - b.r); B.max.set(wc.x + b.r, wc.y + b.h, wc.z + b.r); } else B.translate(VF.dv ? VF.dv.set(wc.x - rp.x, wc.y - rp.y, wc.z - rp.z) : (VF.dv = new THREE.Vector3(wc.x - rp.x, wc.y - rp.y, wc.z - rp.z))); }   // 今の姿の箱（得物込み）を、置き場へ平行に動かす
    else { const b = fitBox(ei); B.min.set(wc.x - b.r, wc.y, wc.z - b.r); B.max.set(wc.x + b.r, wc.y + b.h, wc.z + b.r); }
    if (B.distanceToPoint(VF.cp) >= mD) return true;
    let behind = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9, vis = false; const q = VF.q || (VF.q = new THREE.Vector3());
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let l = 0; l < 3; l++) { q.set(B.min.x + (B.max.x - B.min.x) * i / 2, B.min.y + (B.max.y - B.min.y) * j / 2, B.min.z + (B.max.z - B.min.z) * l / 2).applyMatrix4(camera.matrixWorldInverse); if (q.z > -0.05) { behind++; continue; } q.applyMatrix4(camera.projectionMatrix); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); if (Math.abs(q.x) <= 1.05 && Math.abs(q.y) <= 1.05) vis = true; }   // 箱の中の 3×3×3 の点
    if (!vis) return true;   // 画の外（どの点も画に入らない。カメラの面を跨いでも、横に外れていれば塞がない）
    if (behind) return false;   // 画に入りつつカメラの面を跨ぐ＝レンズの直前
    return x0 >= -mX && x1 <= mX && y0 >= mY && y1 <= 1; };   // 画の内（下の 15%＝NDC −1〜−0.7 を空ける）
  PR.viewFit = viewFit; PR.viewFitBox = VF.box;
  // カメラの置き場と向き（模擬の座標。combat.js の待ち手の持ち場 S.camPose が読む）：x・z・yaw（模擬の前＝(sin, cos)）・h（横の半画角）
  const CP = { v: new THREE.Vector3(), d: new THREE.Vector3() };
  const camPose = () => { vRide(ride); camera.getWorldPosition(CP.v); camera.getWorldDirection(CP.d); ride.worldToLocal(CP.v); CP.d.transformDirection(new THREE.Matrix4().copy(ride.matrixWorld).invert());
    return { x: CP.v.x, z: -CP.v.z, yaw: Math.atan2(CP.d.x, -CP.d.z), h: Math.atan(Math.tan(camera.fov * Math.PI / 360) * (camera.aspect || 0.46)) }; };
  // 待ち手の音（統括の直し：囲まれていることを音でも）：取り直しの滑り出し＝板の擦れ（dodge を低く）、着いた所＝踏み返し（land を低く）、画の外に居る間は 0.6〜0.9 秒ごとに板の転がりの小さな音。左右はカメラから見た向き
  const WSN = { last: 0, n: 0, out: {} };
  const panOf = (x, z) => { const c = camPose(), dx = x - c.x, dz = z - c.z, a = Math.atan2(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw), dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)); return Math.max(-1, Math.min(1, a / (c.h * 2.2))); };
  const wsfx = (name, x, z, o) => { if (!R.audio || !R.audio.sfx) return; try { R.audio.sfx(name, Object.assign({ pan: panOf(x, z) }, o)); WSN.last = R.time.real || 0; WSN.n++; } catch (er) { /* 無音でも進む */ } };
  PR.mobSound = WSN;
  function mobTick(S, e, dtG, rdt) {
    const G = S && S.G, ws = G && S.waiters ? S.waiters() : [];
    if (S && (S.G || (S.E && S.E.yumi))) S.viewFn = inFrame; else if (S) S.viewFn = null;   // 弓は一対一でも画の外から射らない
    if (S && !S.camShake) S.camShake = () => !cam.cine && !!(cam.sh && cam.sh.k);
    if (S && !S.camBusy) S.camBusy = () => !!cam.cine || !!(cam.sh && cam.sh.k);   // 寄せの画・決めの画の間は番を替えない（combat.js の trySwap）
    if (S && !S.camPose) S.camPose = camPose;
    if (S && !S.viewPart) S.viewPart = (x, z) => inFrameM(x, z, -0.1);   // 待ち手の置き場の判定（体の一部が画に入るか、combat.js の wPart）
    if (S && !S.viewFit) S.viewFit = viewFit;   // 待ち手がカメラの直前を塞がない（combat.js の fitOK）
    if (S && !S.viewRead) S.viewRead = viewRead;
    if (S && !S.viewIn) S.viewIn = viewIn;   // 同時に 2 人の予兆を始めてよいか（combat.js の pairTick）   // 待ち手が「読める」か（胸が画の縁から 0.3m 内・背丈が画の高さの 6% 以上。攻めの山の置き場、combat.js の wRead。docs/78 §65）
    const want = new Set();
    if (e && e._wRim) { e.rimT = 0; e._wRim = 0; }   // 番になった待ち手の夜の縁の光は戻す
    if (e && e._lite) wLite(e, false);   // 番になった待ち手は輪郭の線を戻す
    for (const w of ws) { const c = charOf(w.ei); if (!c || c === e || c.disposed) continue; if (PR.kill && PR.kill.e === c) continue; want.add(c);
      if (SHD.night && !(R.query && R.query.has('norim'))) { c.rimT = Math.max(c.rimT || 0, SHD.rimK); c._wRim = 1; } else if (c._wRim) { c.rimT = 0; c._wRim = 0; }   // 夜の待ち手は縁の光を強める（描画は増えない。囲みの第4回）
      if (c._warm === false || (o.held && o.held(c)) || S.mode === 'defeat') { c.root.visible = false; continue; }
      const st = MOB.st[w.ei] || (MOB.st[w.ei] = { init: false, by: 0, tau: 0, hk: 1 });
      if (!MOB.seen.has(c)) { MOB.seen.add(c); st.init = false; const SG = R.stages, rw = Cm.CFG.rounds[w.ei], lk = SG && SG.lookOf ? SG.lookOf({ look: w.look || rw.look, set: rw.set, foe: rw.foe }) : null; if (c.wear) c.wear(lk, SG && SG.kumiOf ? SG.kumiOf({ set: rw.set, foe: rw.foe }) : null); else if (c.setLook) c.setLook(lk || 'plain'); if (c.revive) c.revive(); c.play('ride', { loop: true, snap: true }); }
      if (c.stand) c.stand(true); wLite(c, !(R.query && (R.query.has('nolite') || R.query.get('b5') === '0')));
      c.root.visible = true; if (darkHide(S, c)) c.root.visible = false;
      if (st.feint && S.gt - st.feint > 0.55) { st.feint = 0; c.play('ride', { loop: true }); }
      if (st.pair) { const a = S.act2; if (a && a.id === st.pair.id) { if (!st.pair.sw && S.gt >= a.T - a.S) { st.pair.sw = true; c.play(st.pair.f.s, { dur: a.S + a.F }); } } else { const f = st.pair.f; st.pair = null; c.play(f.r || 'ride', f.r ? { dur: 0.5 } : { loop: true }); } }   /* 同時に 2 人：待ち手の打ち・戻り */
      place(c, st, w.x, w.z, w.yaw, true, dtG, !st.feint && !st.pair, null, S);
      c.holdMul = 1; c.update(dtG); MOB.stat.shown++;
      { const k = WSN.out[w.ei] || (WSN.out[w.ei] = { t: 0, tw: false }); const vis = inFrameM(w.x, w.z, 0.3);
        if (k.tw && !w.tw) wsfx('land', w.x, w.z, { gain: 0.45, rate: 0.85, lp: 900 }); k.tw = !!w.tw;
        if (!vis) { k.t += rdt; if (k.t > 0.75 || (R.time.real || 0) - WSN.last > 0.8) { k.t = 0; wsfx('thunk', w.x, w.z, { gain: cam.cine ? 0.45 : 0.8, rate: 0.7, lp: 700 }); } } else k.t = 0.4; } }   // 画の外の待ち手が 0.8 秒鳴らなければすぐ鳴らす（決めの画の中は小さく）
    shdSet(cam.cine ? [] : [...want].filter((c) => c.root.visible && !c.disposed && !(R.query && R.query.has('noshd'))));   // 寄せの画（cine）の間は影を出さない：寄りでは足元が画の外で、描画の数だけ上限に近づく（S4 3 人のとどめで 148）
    MOB.stat.frames++;
    // 待ち手でなくなった人（番になった・倒れた・セットが終わった）：番の人は本体へ戻す。他は隠す（倒れた人は killTick が扱う）
    // 囲みで一人斬った直後の決めの画（cam.cine）の間は、倒れた人がまだ本体。そこへ前へ出る次の番の相手まで本体にすると、本体 3 人（主人公・倒れた人・番）で描画 146〜152 になる（S4、docs/01 2026-12-07 の 3）。番の相手は決めの画が明けるまで代役のまま（画の奥で小さい）
    { const kd = PR.kill && PR.kill.e, Sm = Cm.sim(), keepS = !!(G && cam.cine && Sm && Sm.mode === 'arrive' && kd && kd !== e && !kd.disposed && kd.root.visible && !kd.standOn);
      if (e && e.stand) { if (keepS && !e.standOn) e.stand(true); else if (!keepS && e.standOn) e.stand(false); } }
    if (e !== MOB.lastE) { if (MOB.lastE && G) { PR.e.init = false; PR.e.mode = ''; PR.e.act = 0; } MOB.lastE = e; }
    for (const c of MOB.seen) { if (want.has(c) || c === e) continue; if (c._lite) wLite(c, false); if (PR.kill && PR.kill.e === c) { if (c.stand && (!cam.cine || cam.cine.vista) && !c.disposed) c.stand(true); continue; }   /* 見晴らす画（cine.vista）の間も倒れた体は代役（S4 の見晴らしで 131k になった。docs/78 §64） */ if (!c.disposed) { c.root.visible = false; if (c.stand) c.stand(false); } MOB.seen.delete(c); }
    if (!G) { for (const k of Object.keys(MOB.st)) delete MOB.st[k]; }
  }
  R.bus.on('enemy:turn', (d) => { const S = Cm.sim(), e = getEnemy(); if (!S || !e) return; if (e.stand) e.stand(false); PR.e.init = true; PR.e.mode = ''; PR.e.act = 0; e.play('ready', { dur: 0.5 }); const st = MOB.st[d.from]; if (st) st.init = false; });   // 新しい番の相手は構え直す（本体へ戻す）。前の番の人は待ち手の代役へ
  R.bus.on('enemy:wstep', (d) => { const S = Cm.sim(); if (!S || !S.G) return; const w = S.G.mem.find((m) => m.ei === d.ei); if (w && !cam.cine) wsfx('dodge', w.x, w.z, { gain: 0.5, rate: 0.8, lp: 1500 }); });
  R.bus.on('pair:tell', (d) => { const S = Cm.sim(), c = d && charOf(d.ei), a = S && S.act2; if (!c || !a) return; const st = MOB.st[d.ei] || (MOB.st[d.ei] = { init: false, by: 0, tau: 0, hk: 1 });   // 同時に 2 人：待ち手が予兆 → 打ち → 戻り（docs/161 §10）
    const f = rivalForm(c.mrole || c.role, a, 1); st.pair = { id: a.id, f, sw: false }; c.play(tellVariant(f.t, a), { dur: Math.max(0.08, a.T - a.S - S.gt) }); });
  R.bus.on('enemy:feint', (d) => { const S = Cm.sim(), st = MOB.st[d.ei], c = charOf(d.ei); if (!S || !st || !c) return; st.feint = S.gt; c.play('ready', { dur: 0.4 }); });
  // 修練の木人が起き直った（combat.js の dojoReset、docs/147 §2）：同じ相手が起きるので、倒れの体（PR.kill）を捨てて模擬の位置へ置き直し、主人公の残心を解いて構え、画を切る。
  //   前は PR.kill が残り、木人の絵は倒れた所で流れ去ったまま・主人公は見えない模擬の木人（カメラ側）へ向いて前を向いた
  R.bus.on('dojo:reset', () => { const e = getEnemy(); PR.kill = null; PR.flip = null; PR.trick = null; PR.h.init = false; PR.e.init = false; PR.h.pa = null; PR.e.mode = ''; PR.e.act = 0; PR.vw = 0; PR.av = 1;
    if (e) { if (e.revive) e.revive(); if (e.cloth) e.cloth.group.visible = true; e.rimT = 0; e.play('ready', { snap: true }); } hero.play('ready', { snap: true });   /* 残心（体を回した形）から溶かすと、溶ける 0.2 秒に顔がカメラを向いた（docs/149 §15） */ FE.quiet(0); cam.cine = null; cam.closeQ = null; cam.vistaQ = null; cam.glideReq = null; cam.gl = null; cam.win = 0; cam.fw = 0; cam.fz = 1; cam.roadSg = 1; cam.sideSg = 0; cam.fS = null; cam.cut(); });   // 一閃の残心の画・勝った後の引きの画（流れの先から主人公を前から撮る。cam.js の C.win は 1 秒に 0.9 でしか戻らない）も解く   // 道の向きは前（木人は道の先に立て直す＝dojo.js）。0 にすると、まだ倒れの所にある木人の絵から後ろ向きを選び、カメラが木人の側に残った
  R.bus.on('enemy:group', () => { MOB.seen.forEach((c) => { if (!c.disposed && c !== getEnemy()) { c.root.visible = false; if (c.stand) c.stand(false); } }); MOB.seen.clear(); for (const k of Object.keys(MOB.st)) delete MOB.st[k]; });
  PR.hideCorpse = () => { const k = PR.kill; if (!k || k.e === getEnemy() || k.gone) return; k.gone = true; k.offAt = -1; k.e.root.visible = false; };   // 前の相手を強めに隠す（main.js の待ちの上限）
  const SIGNS = PR.signs = makeSigns({ R, hero, getEnemy, ride, fx });
  // 手応えの第 2 段（clash.js、main.js が PR.clash を付ける）：前のコマに足した根とカメラのずれを引いてから解き、解いた後に足す。
  //   止めのコマ（CL.stopped）は、判定の時計（main.js）と一緒に、人物・倒れ・待ち手・合図の時間も止める（rdt＝0 で解く）
  PR.update = (rdt) => { const CL = PR.clash; if (CL) CL.pre(); const st = CL && CL.stopped(), r0 = R.time.rdt;
    if (st) R.time.rdt = 1e-9; try { PRupdate(st ? 0 : rdt); SIGNS.update(st ? 0 : rdt); } finally { if (st) R.time.rdt = r0; } if (CL) CL.post(rdt); };
  const PRupdate = (rdt) => { { const o = PR.rimOut; if (o) { if (o.e.disposed || o.e._wRim || PR.kill) PR.rimOut = null; else { o.e.rimT = Math.max(0, o.e.rimT - rdt * o.r); if (o.e.rimT <= 0) PR.rimOut = null; } } }   // B-24：倒れない一閃の縁の白を戻す（次の一閃が来たら止める）
    const S = Cm.sim(), e = getEnemy(), dtG = Cm.live.dtG;
    if (!S) {   // タイトル：主人公だけが滑る
      waiterTick(null, e, rdt);
      place(hero, PR.h, 0, 0, 0, false, 0, true, null, null); hero.ext.jy = hero.ext.ry = hero.ext.bf = hero.ext.bspin = 0; hero.update(rdt); if (e) e.root.visible = false; cam.update(rdt, null, K, hero, e); MU.uCutC.value.w = 0; return; }
    if (S !== PR.lastS) { PR.lastS = S; PR.h.init = false; PR.e.init = false; PR.h.pa = null; }
    const P = S.p, E = S.e; let pyaw = Math.atan2(E.x - P.x, E.z - P.z);
    PR.vw = S.mode === 'victory' ? Math.min(1, (PR.vw || 0) + rdt / 0.9) : Math.max(0, (PR.vw || 0) - rdt / 0.9);   // 勝った後：流れの先（夕日の方）へ向き直って滑っていく（地続きの登場では跳ばずに戻す）
    { const avk = S.mode === 'arrive' && S.arriving ? S.arriving() : null, faceT = S.mode === 'arrive' && !(avk && avk.kind === 'step') ? (E.z - P.z > 2.5 ? 1 : 0) : 1; PR.av = PR.av === undefined ? 1 : PR.av + clamp(faceT - PR.av, -rdt * 1.6, rdt * 1.6); }   // 登場の間：相手が前に来るまでは流れの先を向き、前に来たら相手へ向く
    { const w = Math.max(smooth(PR.vw), 1 - smooth(PR.av)); if (w > 0) pyaw += wrapPi(0 - pyaw) * w; }
    if (R.s5 && R.s5.end3d && !/[?&]endyaw=0/.test(location.search)) pyaw = 0;   // 終幕（stage5.js）：倒した主の向きではなく道の先（日の出）を向く＝顔の画がいつも正面から（主の倒れた所で横・背になり、合羽が背へ回って上着だけに見えた。docs/148 §10、?endyaw=0 で前）
    const hs = heroAnim(S), heroIdle = !S.pa && S.mode !== 'defeat';
    if (!(PR.down && PR.down.st >= 2)) place(hero, PR.h, P.x, P.z, pyaw, false, dtG, heroIdle, hs, S);
    downTick(S, rdt);
    const corpse = PR.kill && PR.kill.e !== e ? PR.kill.e : null;   // 倒れて転がっている前の相手（次の相手がもう居る）
    if (e && PR.reviveNext && e !== corpse) { PR.reviveNext = false; if (e.revive) e.revive(); e.play('ride', { snap: true }); }
    if (e) { if (o.held && o.held(e)) e.root.visible = false; else if (!(PR.kill && PR.kill.e === e && PR.kill.gone)) e.root.visible = true;   /* held：次の相手の絵が GPU に載るまで描かない（main.js、docs/78 §28） */ const es = enemyAnim(S, e), eIdle = ['stalk', 'approach', 'intro', 'retreat', 'open', 'retreatStart', 'arrive', 'swap', 'turn'].includes(S.mode);
      if (darkHide(S, e)) e.root.visible = false;   // 闇の区間（docs/92）
      if (!(PR.kill && PR.kill.e === e && PR.kill.st >= 3)) place(e, PR.e, E.x, E.z, E.yaw, true, dtG, eIdle, es, S);
      turnTick(S, rdt);
      killTick(S, rdt);
      // 差（斬れる時間）は路面ではなく相手の体の色で（docs/01「風の領域表示を廃止」）：差の間は彩度を 12% 落とし、立ち直りの予兆（欲張る相手の差の終わり際）で色が戻る。崩れは 20%
      if (S.mode === 'staggered' || S.mode === 'open') { const gl = S.gapLeft(), rally = S.E.greed && S.mode === 'staggered' && gl < S.C.rally; e.desatT = gl > 0 && !rally ? 0.12 : 0; } }
    waiterTick(S, e, rdt); mobView(); mobTick(S, e, dtG, rdt);
    projTick(S); glintTick(S, e); hzDraw(S); dropTick(S, e); ARM.tick(S, e, rdt);
    if (e) lateWatch(S, e);
    momentumFx(S, rdt);
    // 続く光：パワースライドの車輪の水しぶき、刃の上のグラインドの火花
    if (PR.slideT > 0) { PR.slideT -= rdt * Math.max(0.2, S.scale); const hp = local(P.x, 0.03, P.z); fx.streak(hp, V(-PR.h.vx * 0.5, 0.3, PR.h.vz * 0.5 + 2), COL.warm, 2, 0.9, 0.28); }
    if (PR.grindT > 0 && e) { PR.grindT -= rdt * Math.max(0.2, S.scale); const b = hero.board.getWorldPosition(V()); fx.kaze(b, 3, 2.4, COL.white, COL.hot); fx.lightAt(b, COL.hot, 0.25, 0.08, 1); }
    const rvW = !!(R.revive && R.revive.st && (R.revive.st.ph === 'fall' || R.revive.st.ph === 'wait'));   // 命 ＋1 の待ち：止まった世界の中で、主人公の姿だけ実時間で膝を落とす（RV）
    hero.holdMul = 1; hero.update((PR.down && PR.down.st >= 2) || rvW ? Math.max(dtG, rdt * 0.999) : dtG); if (e) { e.holdMul = 1; e.update((PR.kill && PR.kill.e === e && PR.kill.st >= 1) || rvW ? Math.max(dtG, rdt * 0.999) : dtG); }   // 命 ＋1 の待ち：相手の姿も実時間で構え直しへなじませる（得物を引いた形で止まる）   // 倒れは実時間で進める
    if (corpse && !corpse.disposed && corpse.root.visible) corpse.update(rdt);
    if (PR.after.length) { const q = PR.after.splice(0); for (const f of q) f(); }   // 姿勢を解いた後に出す光（弾き・受けの接点）
    if (S.pa && S.pa.kind === 'deflect' && fx.bladeGlint) fx.bladeGlint(1);   // 構えの間、斜めの刃に細い光を乗せる（細い刀が夕方の路面に沈まず、背中からでも「斜め下の一本の線」と読める）
    reachProbe(S, e);
    cam.update(rdt, S, K, hero, e);
    cutSet(S, e);
  };
  // 画面を塞ぐ物を抜く（mat.js の GLSL_CUT、docs/01 2026-12-07 の 2）：カメラの置き場と、主人公・番の相手の胸。?nocut で切る（前と比べる）
  const CUT = { on: !(R.query && R.query.has('nocut')), v: new THREE.Vector3() };
  function cutSet(S, e) { const C = MU.uCutC.value, H = MU.uCutH.value, E = MU.uCutE.value; if (!CUT.on || !S) { C.w = 0; return; }
    camera.getWorldPosition(CUT.v); C.set(CUT.v.x, CUT.v.y, CUT.v.z, 1.6);
    hero.root.getWorldPosition(CUT.v); H.set(CUT.v.x, CUT.v.y + 1.0, CUT.v.z, 1);
    if (e && e.root.visible && !e.disposed) { e.root.getWorldPosition(CUT.v); E.set(CUT.v.x, CUT.v.y + 1.0, CUT.v.z, 1); } else E.w = 0; }
  PR.cutOff = () => { MU.uCutC.value.w = 0; };
  return PR;
}
