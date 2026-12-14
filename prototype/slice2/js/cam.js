// cam.js（slice2、docs/77 §3・docs/78）：縦画面のカメラ。prototype/kaze の updateCamera を three へ移した（値は同じ）。
// 形：旧作『風の伝説』と同じ「自分の背の肩越しに相手を見る」。相手はいつも画面の上＝上へはじく＝相手へ、が変わらない（向きは模擬の S.camYaw＝操作の基準と同じ物を使う）。
//   後ろ 5.2m＋(間合い−3)×0.45、高さ 2.2m、肩越し 0.75m、注視＝二人の間の 62%・高さ 1.6m、縦の画角 54°、画を上へ 9%（親指の場所を空け、空を上に取る）。
// 技で寄って戻す：予兆＝0.32m 寄り 0.1m 下がり画角 −2.4°／弾き＝画角 5°（一拍 8°）の一蹴り＋ばね／跳び込み＝外へ振って見上げる／とどめ＝二つの画（カット）。
// 酔いの配慮：向きの変化は 150°/秒まで（模擬の上限）、位置のなじみ 12/秒、揺れは m で 0.05〜0.18（設定で弱める）。180° の入れ替わりととどめだけ切る。
// 道の外へ出ない：カメラの横位置を道幅の内に留める（回り込んで横を向いた時に家の中へ入らない）。留めたぶん少し上げる。
// 座標：模擬 (x, z) → 乗り物の座標 (x, y, −z)。
import * as THREE from 'three';
import { NOON, STAGE7, U as MU0 } from './mat.js';
import { rideOnly } from './perf2.js';   // docs/127 §8.3
const PRUNE = !(typeof location !== 'undefined' && /[?&]perf=0\b/.test(location.search));   // docs/127：寄せの画の候補の枝切り
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180;

// ── 世界の当たり表（docs/78 §49、docs/89 C-1・C-3）：街の形（world.meshes の f0・f1・p・fol・neon。道と地面と電線は除く）の三角形を 0.3m 刻みで点に打ち、
//   0.5m 角の柱（x −26〜26m × 街の区間 1 周）ごとに「物がある高さの下端と上端」を持つ。街は区間を繰り返すので z は区間へ折り返して引く（影の地図と同じ）。
//   作るのは 1 回（起動後、最初のカメラの更新で。swiftshader で数十 ms）。引くのは配列の読みだけ＝レイを数本飛ばしても 1 コマ 0.1ms 未満。
//   限り：柱の中の「下端〜上端」は一続きと見なす（生け垣の上に枝が張る所は、間の空きも塞がっていると見る＝安全側）。樹冠は十字の二枚の板そのもの（見える葉は板の上だけ）
function makeOcc() {
  const O = { ok: false, tried: false, ms: 0, CS: 0.5, X0: -26, NX: 104 };
  O.build = (W) => { O.tried = true; if (!W || !W.meshes || !W.period) return false; const t0 = performance.now(), CS = O.CS, X0 = O.X0, NX = O.NX, P = W.period, Z0 = W.zStart, NZ = Math.ceil(P / CS) + 1;
    const lo = new Float32Array(NX * NZ).fill(99), hi = new Float32Array(NX * NZ).fill(-99);
    const mark = (x, y, z) => { const i = Math.floor((x - X0) / CS); if (i < 0 || i >= NX) return; let u = (Z0 - z) % P; if (u < 0) u += P; const k = Math.floor(u / CS) * NX + i; if (y < lo[k]) lo[k] = y; if (y > hi[k]) hi[k] = y; };
    let tri = 0, pts = 0;
    for (const key of ['f0', 'f1', 'p', 'fol', 'neon']) { const m = W.meshes[key]; if (!m || !m.geometry || !m.geometry.index) continue; const A = m.geometry.attributes.position.array, I = m.geometry.index.array;
      for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = A[a], ay = A[a + 1], az = A[a + 2];
        if (Math.max(ay, A[b + 1], A[c + 1]) < 0.12) continue;   // 路面の印・地面の板
        if (Math.min(Math.abs(ax), Math.abs(A[b]), Math.abs(A[c])) > 26 && Math.sign(ax) === Math.sign(A[b]) && Math.sign(ax) === Math.sign(A[c])) continue;   // 遠景
        const ex = A[b] - ax, ey = A[b + 1] - ay, ez = A[b + 2] - az, fx = A[c] - ax, fy = A[c + 1] - ay, fz = A[c + 2] - az;
        const n = Math.min(160, Math.ceil(Math.hypot(ex, ey, ez) / 0.3)), mm = Math.min(160, Math.ceil(Math.hypot(fx, fy, fz) / 0.3)); tri++;
        for (let i = 0; i <= n; i++) { const u = i / n; for (let j = 0; j <= mm; j++) { const v = j / mm; if (u + v > 1.0001) break; mark(ax + ex * u + fx * v, Math.max(0, ay + ey * u + fy * v), az + ez * u + fz * v); pts++; } } } }
    O.lo = lo; O.hi = hi; O.P = P; O.Z0 = Z0; O.ok = true; O.ms = Math.round(performance.now() - t0); O.tri = tri; O.pts = pts; return true; };
  // 模擬の座標 (x, y, z) → 世界 z＝乗り物の z − z。tau 秒先は、街がその分だけ流れた所（乗り物の z − 流速×tau）
  O.rz = 0; O.v = 0;
  O.at = (x, y, z, tau = 0, pad = 0.12) => { if (!O.ok) return false; const i = Math.floor((x - O.X0) / O.CS); if (i < 0 || i >= O.NX) return false; let u = (O.Z0 - (O.rz - O.v * tau - z)) % O.P; if (u < 0) u += O.P; const k = Math.floor(u / O.CS) * O.NX + i; return y >= O.lo[k] - pad && y <= O.hi[k] + pad; };
  // カメラの置き場の中：中心と、まわり 0.35m の 4 点のどれかが当たり
  O.inside = (x, y, z, tau = 0, r = 0.35) => O.at(x, y, z, tau) || O.at(x + r, y, z, tau) || O.at(x - r, y, z, tau) || O.at(x, y, z + r, tau) || O.at(x, y, z - r, tau);
  // 線分 a→b（模擬の座標）が当たりを通るか。b の手前 skip m（人物の立つ所）は見ない。返り値：最初に当たった割合（0〜1）、当たらなければ 2
  O.seg = (ax, ay, az, bx, by, bz, tau = 0, skip = 0.45) => { if (!O.ok) return 2; const L = Math.hypot(bx - ax, by - ay, bz - az); if (!isFinite(L)) return 2; const n = Math.min(400, Math.max(2, Math.ceil(L / 0.22))),   /* CM（docs/149・docs/154 Q1）：刻みは 400 まで（88m。使う線は 20m 未満＝前と同じ刻み）。長さが有限でなければ当たらないと返す＝発散したカメラで 1 億回まわって固まらない */ uEnd = Math.max(0, 1 - skip / Math.max(L, 1e-3));
    for (let i = 1; i <= n; i++) { const u = i / n * uEnd; if (O.at(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, tau)) return u; } return 2; };
  return O;
}

// ステージ1の構図：視線の高さ +m・画角 +°・カメラの高さ +m（?nc=視線,画角,高さ で確かめ用に上書き）
const VIEW_DN = (() => { try { const q = window.RIDE.query; return q && q.has('viewdn') ? +q.get('viewdn') : 1.0; } catch (e) { return 1.0; } })(), VIEW_UP = (() => { try { const q = window.RIDE.query; return q && q.has('viewup') ? +q.get('viewup') : 3.0; } catch (e) { return 3.0; } })();   // 見晴らし台の見る先の下げ（m）
const LANE_LK = (() => { try { const q = window.RIDE.query; return q && q.has('lanelk') ? +q.get('lanelk') : 0.6; } catch (e) { return 0.6; } })(), LANE_SX = (() => { try { const q = window.RIDE.query; return q && q.has('lanesx') ? +q.get('lanesx') : -0.3; } catch (e) { return -0.3; } })(), LANE_FOV = (() => { try { const q = window.RIDE.query; return q && q.has('lanefov') ? +q.get('lanefov') : 5; } catch (e) { return 5; } })(), LANE_LY = (() => { try { const q = window.RIDE.query; return q && q.has('lanely') ? +q.get('lanely') : 0.8; } catch (e) { return 0.8; } })(), LANE_UP = (() => { try { const q = window.RIDE.query; return q && q.has('laneup') ? +q.get('laneup') : 0.4; } catch (e) { return 0.4; } })();   // 横の帯の見る先の寄せ（0〜1、terrain の lane の時だけ）
const NOON_CAM = (() => { const d = { look: 1.1, fov: 6.0, h: -0.3, back: 1.8 }; try { const q = window.RIDE.query; if (q && q.has('nc')) { const a = q.get('nc').split(',').map(Number); d.look = a[0]; d.fov = a[1]; d.h = a[2]; if (isFinite(a[3])) d.back = a[3]; } } catch (e) {} return d; })();
// 戦いの既定の画（3 巡目、docs/100 §1.3）の値：視線の横の角 th°（道の向きから）・見下ろし pitch°・画角 fov°・主人公の身長 hT（?cam3=th,pitch,fov,hT で確かめ用に上書き）
const DROPCAM = (() => { try { const q = window.RIDE.query; return !(q && q.get('dropcam') === '0'); } catch (e) { return true; } })();   // 降りる登場で望遠へ切らない（?dropcam=0 で前の形）
const YV = (() => { const d = { hy0: 1.0, yBot: 0.97, fov: 34, th: 3, gk: 1, gMax: 60, hT: 0.24, pitch: 17, dMax: 14 }; try { const q = window.RIDE.query; if (q && q.get('yv') === 'off') Object.assign(d, { off: 1, gk: 0.9, gMax: 44 }); else if (q && q.has('yv')) { const a = q.get('yv').split(',').map(Number); Object.keys(d).forEach((k, i) => { if (isFinite(a[i])) d[k] = a[i]; }); } } catch (e) {} return d; })();   // 弓の番の間の画（docs/78 §63.5・§64）。?yv=hy0,yBot,fov,th,gk,gMax,hT,pitch,dMax で試す・?yv=off で前の画
const ORB_UP = (() => { try { const q = window.RIDE.query; return q && q.has('orbup') ? +q.get('orbup') : 2.0; } catch (e) { return 2.0; } })(), ORB_PMAX = (() => { try { const q = window.RIDE.query; return q && q.has('orbpmax') ? +q.get('orbpmax') : 40; } catch (e) { return 40; } })();   // 組の切り替わりの回り込み（docs/128 §6）の上がりと見下ろしの上限（CM、docs/155）
// とどめの寄せの置き場の向き（docs/155 §11、統括の決め 2026-12-12）：f（主人公 → 相手の向き）を回す角。0° は相手の向こう＝主人公の正面から撮る「逆の画」（主人公の顔と胸が映る）。
//   横〜背（±90°〜180°）だけにする。旧：1 枚目 ±15〜75°、2 枚目（残心）0・±20〜80・180°。?killrot=old で前
const KILL_OLD = (() => { try { const q = window.RIDE.query; return !!(q && q.get('killrot') === 'old'); } catch (e) { return false; } })();
const KILL_ROT1 = KILL_OLD ? [30, -30, 45, -45, 60, -60, 75, -75, 15, -15] : [90, -90, 80, -80, 100, -100, 70, -70, 110, -110];   // 主人公は駆け抜けた後に振り返る（残心）ので、背の側から撮ると後半が正面になる。両方の向きで横顔の真横（±70〜110°）
const KILL_ROT2 = KILL_OLD ? undefined : [0, 15, -15, 30, -30, 45, -45];   // 2 枚目（残心）：振り返った主人公の背の向こうに倒れた相手（駆け抜けた先の後ろから、相手の方を見る。統括の決め (c)）
const KILL_END = (() => { try { const q = window.RIDE.query; return (q && q.get('killend')) || 'orbit'; } catch (e) { return 'orbit'; } })();   // とどめの寄せの終わり：orbit＝回り込み（既定。前と同じ）・lin＝真っ直ぐなじませる・cut＝切る（どちらも試して不採用：lin は S1 で途中に地面を見て主人公が外れ、cut は切った先の戦いの画が 0.3 秒で 9m 動いた。docs/155 §11）
const K2D = (() => { try { const q = window.RIDE.query; return +((q && q.get('k2d')) || 1.35); } catch (e) { return 1.35; } })();   // とどめの寄せの 2 枚目の距離の倍率（?k2d=）
const NOREV = (() => { try { const q = window.RIDE.query; return !(q && q.get('off') && /norev/.test(q.get('off'))); } catch (e) { return true; } })();   // 遊びの中でカメラは道を逆に向かない（統括の決め、docs/154 §14 Q14）。前は相手が主人公の 1.2m 後ろへ回ると、道の後ろ向きの画へ切った（0.1 秒で 16m 跳び、左右が逆に見えた）。?off=norev で前
const SPINFLIP = (() => { try { const q = window.RIDE.query; return !(q && q.get('off') && /spinflip/.test(q.get('off'))); } catch (e) { return true; } })();   // 回り斬りの止めで胸がカメラを向いたら反対側へ切る（docs/155 §21）
const ARRFIT = (() => { try { const q = window.RIDE.query; return !(q && q.get('off') && /arrfit/.test(q.get('off'))); } catch (e) { return true; } })();   // 迎えの画で主人公の腰と頭を画の内に（docs/155 §19）
const ARRK = (() => { try { const q = window.RIDE.query; if (q && q.get('off') && /arrkeep/.test(q.get('off'))) return 0; return q && q.has('arrk') ? +q.get('arrk') : 0.45; } catch (e) { return 0.45; } })(), ARR_PMAX = (() => { try { const q = window.RIDE.query; return q && q.has('arrpmax') ? +q.get('arrpmax') : 55; } catch (e) { return 55; } })();   // 迎えの画で主人公の内の縁を画の横の何割に置くか（0＝前の形の 1.2m 横で主人公を外に置く。?off=arrkeep。0.72 では髪の縁だけ、0.45 で右の腕と刀が入る）・見下ろしの上限（統括 2026-12-13、AR6 docs/160 §9.2）
const ARRSEE = (() => { try { const q = window.RIDE.query; return !(q && q.get('off') && /arrsee/.test(q.get('off'))); } catch (e) { return true; } })();   // 入りの画の見えの保証（Q15）。?off=arrsee で前
const EBQ = (() => { try { return window.RIDE.query; } catch (e) { return null; } })(), EB_TURN = EBQ && EBQ.has('ebwait') ? +EBQ.get('ebwait') : 0.3, EB_DUR = EBQ && EBQ.has('ebdur') ? +EBQ.get('ebdur') : 0.7, EB_COOL = EBQ && EBQ.has('ebcool') ? +EBQ.get('ebcool') : 1.0, EB_UP = EBQ && EBQ.has('ebup') ? +EBQ.get('ebup') : 8, EB_PMAX = EBQ && EBQ.has('ebpmax') ? +EBQ.get('ebpmax') : 30, EB_FOOT = EBQ && EBQ.has('ebfoot') ? +EBQ.get('ebfoot') : 0.75, EB_FAR = !(EBQ && EBQ.get('off') && /ebfar/.test(EBQ.get('off'))), EB_FOV = EBQ && EBQ.has('ebfov') ? +EBQ.get('ebfov') : 0, EB_PL = EBQ && EBQ.has('ebpl') ? +EBQ.get('ebpl') : 1.0, EB_G = !!(EBQ && EBQ.get('ebg') === '1'), EB_GHOLD = EBQ && EBQ.has('ebgh') ? +EBQ.get('ebgh') : 2.5;   // ?ebwait=・?ebdur=・?ebg=1（囲みでも回る）は試し   // EB_COOL：回り込んだ後、次に回るまで空ける（囲みで今の相手が入れ替わり、回り込みの途中で逆へ回り直した）   // 相手が後ろに居続けたら回り込むまでの時間・回り込みの長さ（Q14 (b)）
const FACE_CAP = (() => { try { const q = window.RIDE.query; return q && q.has('facecap') ? +q.get('facecap') : 75; } catch (e) { return 75; } })();   // 肩越しの回り直しの上限（°）
const FACE_CAPG = (() => { try { const q = window.RIDE.query; return q && q.has('facecapg') ? +q.get('facecapg') : 150; } catch (e) { return 150; } })(), FACE_RG = (() => { try { const q = window.RIDE.query; return q && q.has('facerg') ? +q.get('facerg') : 300; } catch (e) { return 300; } })(), FACE_LIM = (() => { try { const q = window.RIDE.query; return q && q.has('facelim') ? +q.get('facelim') : 145; } catch (e) { return 145; } })(), FACE_GB = (() => { try { const q = window.RIDE.query; return !!(q && q.get('facegb') === '1'); } catch (e) { return false; } })();   /* 既定は切る（docs/155 §15）：F1 は S1 1.18→0.4・S7 4.06→1.6 に下がったが、回した向き（〜116°）で状況の円の道の先の点がカメラの後ろに残り、主人公が画の外に出るコマが S1 9→60・S7 9→58 に増えた（S7 種 23 の 55.1〜55.9 秒は屋根だけ）。?facegb=1 で試せる */   // 囲みで相手が後ろの時も肩越しの回り直しを掛ける（回り込みの代わり。上限 150°）。?off=facegb で前（統括 2026-12-13、docs/155 §15）
const FACE_A = 55, FACE_K = 35, FACE_R = 150;   // 肩越しの回り直し（docs/155 §11）：相手が道の向きから FACE_A° を越えて横に居たら、FACE_K° 手前まで回す。1 秒に FACE_R° まで
const EDGE_X = (() => { try { const q = window.RIDE.query; return q && q.has('edgex') ? +q.get('edgex') : 3.4; } catch (e) { return 3.4; } })();
const CAM3 = (() => { const d = { th: 17, pitch: 21, fov: 52, hT: 0.24 }; try { const q = window.RIDE.query; if (STAGE7) d.pitch = q && q.has('s7pitch') ? +q.get('s7pitch') : 13;   /* ステージ7（月夜の屋根、docs/148 §6、統括 2026-12-12）：見下ろしを 13° に＝空と寺・塔・月を画に入れる。?s7pitch=21 で前 */ if (q && q.has('cam3')) { const a = q.get('cam3').split(',').map(Number); ['th', 'pitch', 'fov', 'hT'].forEach((k, i) => { if (isFinite(a[i])) d[k] = a[i]; }); } } catch (e) {} return d; })();
export function makeCam(camera, ride, o = {}) {
  const R = window.RIDE || {};
  const C = { px: 0, py: 3, pz: -5, lx: 0, ly: 1, lz: 2, fov: 54, init: false, fovKick: 0, ten: 0, shake: 0, kx: 0, ky: 0, kvx: 0, kvy: 0, cine: null, swing: 0, slowIn: 0, t: 0, yaw: 0, win: 0, bank: 0, spdU: 0, xLim: o.xLim || 5.0, shift: 0.04, lookSide: 0.3, yawLim: 35 * DEG, yawFix: 0, ext: 0, armX: 0, armK: 1,
    stat: { pH: [], eH: [], pY: [], eY: [], out: 0, n: 0, maxDegS: 0, cuts: 0, frames: 0, clampN: 0 } };
  const motK = (k) => { const m = R.cfg && R.cfg.motion, v = m && m[k]; return v === 'off' ? 0 : v === 'low' ? 0.4 : 1; }; C.motK = motK;
  // 揺れの強さ（docs/101 §8.7・§9）：?dev のつまみ R.cfg.shakeK（既定 1）。一蹴り・揺れ・前後の一蹴りと、clash.js の当たりのカメラに掛ける
  const shK = () => motK('shake') * (R.cfg && isFinite(R.cfg.shakeK) ? R.cfg.shakeK : 1); C.shK = shK;
  let rs = 0x2545f491; const rnd = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };   // 種の決まった乱数（揺れの向き・跳ね）：Math.random では同じ種・同じ刻みでもカメラが回ごとに変わり、J1 の数が揺れた（CM、docs/155 §14）
  C.kick = (amp) => { const k = shK(); C.kvx += (rnd() - 0.5) * amp * 9 * k; C.kvy += amp * 6 * k; };
  C.fovPunch = (deg) => { C.fovKick = Math.max(C.fovKick, deg * Math.max(0.3, motK('shake'))); };
  C.kz = 0; C.kvz = 0; C.lurch = (sg) => { C.kvz += sg * 7 * shK(); };   // 前後の一蹴り（§49、F-1）：+1＝前（相手の側）へのめる＝早すぎ、−1＝後ろへ押される＝遅すぎ。山は約 0.1m
  C.shakeBy = (a) => { C.shake = Math.max(C.shake, a * shK()); };
  C.cut = () => { C.init = false; C.stat.cuts++; };
  C.gliding = () => !!C.gl;
  // 道を走って出ていく時（P2、docs/128 §12）：今の画から、主人公の後ろ寄り（高さ 2.6m・5.5m 後ろ・道の先を見る）へ 3 秒でなじませる画。殻が前の遊びを捨てるまで続く
  C.rideShot = () => { const a = C.bo ? C.bo.slice() : [C.px, C.py, C.pz, C.lx, C.ly, C.lz, C.fov], ez = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    C.cine = { t: 0, idx: -1, free: true, ride: true, shots: [{ dur: 1e9, pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6], track: (u, t, sh) => { const h = C._h && C._h.root, P = h ? { x: h.position.x, z: -h.position.z } : { x: 0, z: 0 }, k = ez(t / 3);   /* 主人公の乗り物の中の位置（カメラの座標は z を反転） */
      const tp = [P.x * 0.85, 2.6, P.z - 5.5], tl = [P.x * 0.6, 1.2, P.z + 10];   /* 主人公の横の動きに付いていく（画の真ん中寄りに置く） */ sh.pos = [0, 1, 2].map((i) => a[i] + (tp[i] - a[i]) * k); sh.look = [0, 1, 2].map((i) => a[i + 3] + (tl[i] - a[i + 3]) * k); sh.fov = a[6] + (52 - a[6]) * k; } }] }; C.init = true; };
  // S6 の主の第二形（docs/151 §8、統括 2026-12-12）：段の縁の 0.7 秒手前（入力の要らない間）に一度、段の下で待つ主を見下ろす画（a）。縁で跳んでからは主人公の後ろ上から着地の先を見る画（b、最大 1.2 秒）。
  //   着地（terrain:land）で閉じて、ふつうの画へ切る。o.tgt()：主の位置（乗り物の座標 {x, y, z}）。present.js が S6 の主の第二形の時だけ呼ぶ。座標は rideShot と同じ（z を反転）
  C.dropLook = (o) => { const hp = () => { const h = C._h && C._h.root; return h ? { x: h.position.x, z: -h.position.z } : { x: 0, z: 0 }; }, bp = () => { const b = o.tgt && o.tgt(); return b ? { x: b.x, y: b.y, z: -b.z } : null; };
    const ez = typeof o.edge === 'function' ? o.edge : () => o.edge, sd = o.side || 1;   /* ez：段の縁（カメラの座標の z）。sd：カメラを寄せる横の側 */
    const a = { dur: (o.view && o.view.a && o.view.a.dur) || o.a || 0.7, pos: [C.px, C.py, C.pz], look: [C.lx, C.ly, C.lz], fov: C.fov, track: (u, t, sh) => { const P = hp(), B = bp() || { x: P.x, y: -4.8, z: P.z + 16 }, e0 = ez(), e = e0 != null ? e0 : P.z + 6;   /* 縁の 4m 手前・4m 上・横へ 1.2m から、段の足元を見る（段・主・縁へ向かう主人公が一画に入る）。
        段の傾き（34°）より急に見下ろさないと、段は縁の陰に隠れて崖に見える（撮って確認）。少しだけ前へ動かす */
      const VA = o.view && o.view.a; if (VA) { const kx = VA.bx != null ? VA.bx : 0.8; sh.pos = [B.x * kx + sd * VA.side, VA.up, e + VA.fwd + (VA.dolly || 0) * u]; sh.look = [B.x * kx, VA.lookY, e + VA.lookFwd];
        if (VA.fit) { const cp = sh.pos, d = Math.abs(cp[2] - sh.look[2]), ab = Math.atan2(B.y - cp[1], Math.max(1, Math.abs(B.z - cp[2]))), ah = Math.atan2(1.75 - cp[1], Math.max(1, Math.abs(P.z - cp[2]))); sh.look[1] = cp[1] + Math.tan((ab + ah) / 2) * d; }   /* fit：主の足と主人公の頭の角度のまん中を見る（両方を画に入れ続ける） */ sh.fov = VA.fov; return; }   /* o.view.a（S6 の主の定義 mod2.look.a、docs/151 §10）：縁から測った置き場。無ければ下の前の式 */
      sh.pos = [B.x * 0.4 + sd * 1.2, 4.0, Math.min(e - 4.0 + 0.6 * u, P.z - 2.5)];   /* CM：入りを早めた（1.2 秒手前）ので、主人公がまだ縁から遠い間はカメラを主人公の 2.5m 後ろに留める（主人公を画の外へ置かない） */ sh.look = [B.x * 0.8, B.y + 0.2, Math.min(B.z, e + 8.5)]; sh.fov = 52; } };
    const b = { dur: o.b || 1.2, pos: a.pos, look: a.look, fov: 50, track: (u, t, sh) => { const P = hp(), B = bp() || { x: P.x, y: -4.8, z: P.z + 12 }, dx = P.x - B.x, dz = Math.max(4, B.z - P.z), k = 4.6 / dz;   /* 跳ぶ間：主から主人公を通る線の後ろ上（主人公は画の下、主は上）。空を向かない */
      const VB = o.view && o.view.b; if (VB === 'a') { a.track(u, t, sh); return; }   /* 'a'：跳ぶ間も a の画のまま（主人公が段を越えて飛び込んでくる） */ if (VB) { const kb = VB.back / dz, w = VB.aim; sh.pos = [P.x + dx * kb, VB.up, P.z - VB.back]; sh.look = [P.x - dx * w, (B.y + 1.0) * w, P.z + dz * w]; sh.fov = VB.fov; return; }   /* o.view.b：主人公の後ろ上の高さ・見る先の主への寄り・画角 */
      sh.pos = [P.x + dx * k, 2.4, P.z - 4.6]; sh.look = [P.x - dx * 0.6, Math.min(-1.2, B.y * 0.5), P.z + dz * 0.6]; sh.fov = 52; } };
    C.cine = { t: 0, idx: -1, free: true, drop: true, noGlide: true, shots: [a, b] };   /* noGlide：戦いの途中で閉じる＝組の切り替わりの回り込み（seamOn の glide）は要らない（CM の助言） */ C.init = false; C.stat.dropN = (C.stat.dropN || 0) + 1; };
  C.dropEnd = () => { if (C.cine && C.cine.drop) { C.cine = null; C.init = false; } };
  C.cineLeft = () => { const cn = C.cine; if (!cn) return 0; let a = 0; for (const x of cn.shots) a += x.dur; return a - cn.t; };   // 寄せの画の残り（実時間 s）。main.js が区画の切り替えをこの終わりに合わせる
  // ── 決めの画の置き場を選ぶ（docs/78 §49、docs/89 C-1）──
  //   旧：一閃・段替わり・落車の画は、戦いの向き f に沿って置くだけ（相手の 6.4m 先など）。道の脇で戦うと f が家・植え込み・電柱の方を向き、カメラが壁・木の中に入った／人物の居ない画になった。
  //   今：置き場の候補（f を ±20〜75° 回す・肩の左右・高さ・距離）を数十作り、各候補を (1) 世界の当たり表（OCC）で「カメラの置き場が物の中でない・カメラから二人の胸と頭への線が物を通らない」を
  //   画の長さの間（街が流れた先も）調べ、(2) 写した二人の頭と足が画面の内（縁 4%）か、(3) 三分割の線への近さ・二人が重ならないか・道に沿って見るか（横を向くと家の裏の世界の端が映る）・元の設計からの離れ、で点を付け、最も良い物を使う。
  const OCC = makeOcc(); C.occ = OCC;
  const vc = camera.clone(), _w = V(), _w2 = V(); C.stat.kc = null; C.stat.kcN = 0; C.stat.kcBad = 0;
  const toW = (out, x, y, z) => out.set(x + ride.position.x, y + ride.position.y, -z + ride.position.z);   // 模擬 → 世界（乗り物は回らない）
  const proj = (x, y, z) => { toW(_w2, x, y, z).project(vc); return [_w2.x * 0.5 + 0.5, 0.5 - _w2.y * 0.5, _w2.z < 1 && _w2.z > -1]; };
  const occSync = () => { if (!OCC.tried) { const L = window.__slice; if (L && L.world) OCC.build(L.world); } OCC.rz = ride.position.z; OCC.v = (R.roll && isFinite(R.roll.v)) ? R.roll.v : 0; };
  // 1 つの画の点（小さいほど良い）。sh(tau)＝{ pos, look, fov }、subj(tau)＝[{ x, z, w（重み）, h（頭の高さ。既定 1.66m、倒れた体は低く） }]。線は胸（h×0.68）と頭（h×0.97）へ、画面の内は頭と足で見る
  const RULE = [1 / 3, 2 / 3];
  // cut（docs/127 P1）：足す点はどれも 0 以上で、base は最後に足す。途中の点＋base がすでに cut（今の一番）以上なら、この候補は選ばれない＝そこで打ち切る（選ぶ画は同じ）。?perf=0 で前
  C.score = (sh, subj, taus, base, cut) => { let s = 0; const why = {}; const add = (k, v) => { s += v; why[k] = (why[k] || 0) + v; }, over = () => cut !== undefined && s + (base || 0) >= cut;
    for (const tau of taus) { if (over()) return { s: Infinity, why, cut: true }; const c = sh(tau), P = c.pos, ppl = subj(tau);
      if (OCC.inside(P[0], P[1], P[2], tau)) add('inBox', 120);
      if (Math.abs(P[0]) > 4.5) add('xOut', 25 * (Math.abs(P[0]) - 4.5));
      if (P[1] < 0.35) add('low', 40);
      { const lx = c.look[0] - P[0], ly = c.look[1] - P[1], lz = c.look[2] - P[2], ll = Math.hypot(lx, ly, lz) || 1, hw = Math.atan(Math.tan(c.fov * DEG / 2) * 0.46) * 0.8;   // 画の手前（0.7・1.5m）に物：柱・軒・壁が画の一面を塞ぐ
        for (const a of [-hw, 0, hw]) { const ca = Math.cos(a), sa = Math.sin(a), dx = (lx * ca + lz * sa) / ll, dz = (-lx * sa + lz * ca) / ll; for (const d of [0.7, 1.5]) if (OCC.at(P[0] + dx * d, P[1] + ly / ll * d, P[2] + dz * d, tau, 0.05)) add('near', 12); } }
      for (const q of ppl) { const top = q.h || 1.66; for (const y of [top * 0.68, top * 0.97]) { if (OCC.seg(P[0], P[1], P[2], q.x, y, q.z, tau) < 2) add('hit', 30 * q.w); } }
      if (over()) return { s: Infinity, why, cut: true };
      { const lx = c.look[0] - P[0], ly = c.look[1] - P[1], lz = c.look[2] - P[2], ll = Math.hypot(lx, ly, lz) || 1, hw = Math.atan(Math.tan(c.fov * DEG / 2) * 0.46) * 0.7, R0 = ll + 6;   // 奥の壁：二人のすぐ後ろ（3.5m 以内）に壁が立つと、画のほぼ全面が壁になる（統括の監査 2026-12-07、f60 の t10・t36）
        const vh = Math.tan(c.fov * DEG / 2); let wn = 0, wa = 0; for (const a of [-hw, 0, hw]) for (const up of [-0.3 * vh, 0.2 * vh, 0.6 * vh, 0.95 * vh]) { const ca = Math.cos(a), sa = Math.sin(a), dx = (lx * ca + lz * sa) / ll, dz = (-lx * sa + lz * ca) / ll, dy = ly / ll + up; const u = OCC.seg(P[0], P[1], P[2], P[0] + dx * R0, P[1] + dy * R0, P[2] + dz * R0, tau, 0); wa++; if (u < 2 && u * R0 < ll + 3.5) wn++; }
        const wf = wn / wa; if (wf > 0.25) add('wall', 8 * wf); if (wf > 0.4) add('wall40', 40 + 60 * (wf - 0.4)); }   /* 画の 3×4 の線のうち、二人の 3.5m 奥までに物がある割合＝壁の割合。40% を超える候補は捨てる（docs/98 P） */
      vc.fov = c.fov; vc.updateProjectionMatrix(); toW(vc.position, P[0], P[1], P[2]); toW(_w, c.look[0], c.look[1], c.look[2]); vc.up.set(0, 1, 0); vc.lookAt(_w); vc.updateMatrixWorld(true);
      const sp = [];
      for (const q of ppl) { const top = q.h || 1.66, h = proj(q.x, top, q.z), ft = proj(q.x, 0.06, q.z), mid = proj(q.x, top * 0.6, q.z); sp.push(mid); if (q.nf) continue;
        const inn = (a) => a[2] && a[0] > 0.04 && a[0] < 0.96 && a[1] > 0.04 && a[1] < 0.97;
        if (!inn(h) || !inn(ft)) add('frame', (inn(h) || inn(ft) ? 22 : 45) * q.w);
        if (mid[2]) { const hs = ft[1] - h[1]; if (hs < 0.08) add('small', 10 * q.w); if (hs > 0.78) add('big', 14 * q.w); add('thirds', 5 * q.w * Math.min(...RULE.map((r) => Math.abs(mid[0] - r)))); } }
      if (sp.length > 1 && sp[0][2] && sp[1][2] && Math.abs(sp[0][0] - sp[1][0]) < 0.1 && Math.abs(sp[0][1] - sp[1][1]) < 0.16) add('overlap', 5);
      // とどめの画の決まり（統括 docs/98 M：ステージ5 の 7 秒目、背中越しで二人が 1 つの形に潰れ、薙刀が画の真ん中の縦の一本線になった）：
      //   (1) 二人の形（頭〜足の高さ、幅は身長の 0.3 倍）の重なりが小さい方の 30% を超える候補は捨てる。(2) 得物（立てた長柄＝頭の 1.45 倍の高さまで）が画の真ん中（横 40〜60%）で画の高さの 60% 以上を縦に割る候補は捨てる
      if (ppl.length > 1 && !ppl.some((q) => q.cross)) { const bx = ppl.map((q) => { const top = q.h || 1.66, h = proj(q.x, top, q.z), ft = proj(q.x, 0.06, q.z), hs = ft[1] - h[1], hw = hs * 0.3 * 0.5 / (vc.aspect || 0.46); return h[2] && ft[2] ? [(h[0] + ft[0]) / 2 - hw, (h[0] + ft[0]) / 2 + hw, h[1], ft[1]] : null; });
        if (bx[0] && bx[1]) { const ow = Math.max(0, Math.min(bx[0][1], bx[1][1]) - Math.max(bx[0][0], bx[1][0])), oh = Math.max(0, Math.min(bx[0][3], bx[1][3]) - Math.max(bx[0][2], bx[1][2])), ar = (b) => (b[1] - b[0]) * (b[3] - b[2]); const r = ow * oh / Math.max(1e-6, Math.min(ar(bx[0]), ar(bx[1]))); if (r > 0.3) add('merge', 60 + 60 * (r - 0.3)); } }
      for (const q of ppl) if (q.wpn) { const top = (q.h || 1.66) * 1.45, a = proj(q.x, top, q.z), b = proj(q.x, 0.4, q.z); if (a[2] && b[2]) { const yl = Math.max(0, Math.min(1, b[1]) - Math.max(0, a[1])), xm = (a[0] + b[0]) / 2; if (yl > 0.6 && xm > 0.4 && xm < 0.6 && Math.abs(a[0] - b[0]) < 0.12) add('split', 60); } }
      const dx = c.look[0] - P[0], dz = c.look[2] - P[2], hl = Math.hypot(dx, dz) || 1, sideOn = Math.abs(dx) / hl; if (sideOn > 0.64) add('sideOn', 14 * (sideOn - 0.64)); }   // 道を横に見る（40° 超）＝家の裏・世界の端
    if (base) add('base', base);
    return { s, why }; };
  // 候補から選ぶ。返り値：{ c（候補）, s（点）, why }。候補が全部だめ（点 ≥ 100）でも最も良い物を返す（stat.kcBad に数える）
  function* pickGen(cands, mk, subj, taus) { let best = null;   // 候補を 1 つずつ採点して yield する（C.pick と同じ順・同じ枝切り。docs/127：寄せの 2 枚目を何コマかに分ける）
    for (const c of cands) { const r = C.score((tau) => mk(c, tau), subj, taus, c.base || 0, PRUNE && best ? best.s : undefined); if (!best || r.s < best.s) best = { c, s: r.s, why: r.why }; yield; }
    return best; }
  const pickEnd = (best) => { C.stat.kcN++; if (best && best.s >= 100) C.stat.kcBad++; C.stat.kc = best ? { s: +best.s.toFixed(1), why: best.why, c: Object.assign({}, best.c, { base: undefined }), occ: OCC.ok, occMs: OCC.ms } : null; return best; };
  // 後から少しずつ選ぶ（とどめの瞬間の当たり表の時刻と流れを写しておき、毎コマ予算 ms だけ進める）。done() で残りを一度に
  C.pickLater = (cands, mk, subj, taus) => { occSync(); const snap = { rz: OCC.rz, v: OCC.v }, g = pickGen(cands, mk, subj, taus); let res, fin = false;
    const run = (ms) => { if (fin) return res; if (window.RIDE && window.RIDE.det) ms = Infinity;   /* 検査の決まった進め方（R.det）：実時間の予算で途中まで探さず、その場で選び切る（選べるコマが機械の速さで変わらない。docs/156 §18） */ const o = { rz: OCC.rz, v: OCC.v }; OCC.rz = snap.rz; OCC.v = snap.v; vc.copy(camera, false); const t0 = performance.now(); let st;
      do { st = g.next(); } while (!st.done && performance.now() - t0 < ms); OCC.rz = o.rz; OCC.v = o.v; if (st.done) { fin = true; res = pickEnd(st.value); } return fin ? res : null; };
    return { step: (ms) => run(ms), done: () => run(Infinity), get fin() { return fin; } }; };
  C.pick = (cands, mk, subj, taus) => { occSync(); vc.copy(camera, false); let best = null;
    for (const c of cands) { const r = C.score((tau) => mk(c, tau), subj, taus, c.base || 0, PRUNE && best ? best.s : undefined); if (!best || r.s < best.s) best = { c, s: r.s, why: r.why }; }
    C.stat.kcN++; if (best && best.s >= 100) C.stat.kcBad++; C.stat.kc = best ? { s: +best.s.toFixed(1), why: best.why, c: Object.assign({}, best.c, { base: undefined }), occ: OCC.ok, occMs: OCC.ms } : null; return best; };
  // 候補の組：f を回す角（°）× 肩の左右 × 高さの足し × 距離の倍率。元の設計（0°・元の左右・+0・×1）を最も安く
  const ROT = [0, 20, -20, 40, -40, 60, -60, 80, -80, 180];
  C.cands = (o = {}) => { const out = [], hs = o.hs || [0, 0.6, 1.3], ds = o.ds || [1, 0.8, 0.62];
    for (const r of (o.rot || ROT)) for (const sg of [1, -1]) for (const dh of hs) for (const dk of ds) out.push({ r, sg, dh, dk, base: Math.abs(r) / 60 * 3 + (r === 180 ? 8 : 0) + (sg < 0 ? 1.5 : 0) + dh * 1.2 + (1 - dk) * 5 });
    return out; };
  // 二人（pts：[x, z] の並び）が画の横の縁（半画角の hk 倍）から出る・near m より近い時に、視線に沿って引く量（0〜kMax、0.5m 刻み）。st.k は引く時 0.06 秒・戻る時 0.3 秒でなじませ（入りの 1 コマ目は直に。0.2 秒では、0.5 秒で 3m 駆け抜ける主人公に遅れて画の縁から出た＝r2_b2_a2 の k07）、引いた位置を返す（高さは引いた分の 0.3 倍上げる）
  C.fitBack = (st, pos, look, fov, pts, dt, hk = 0.7, near = 5.2, kMax = 5) => { let ux = look[0] - pos[0], uz = look[2] - pos[2]; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const xl = C.xLim || 99, at = (k) => [clamp(pos[0] - ux * k, -xl, xl), pos[2] - uz * k];   /* 寄せの画も道の外へは出ない（下の C.xLim の留め）。留まった所で測る：旧は留めを見ずに引いた積もりになり、道の端へ駆け抜けた主人公が画の右から出た（r2_b2_after の k09） */
    const ang = (k) => { const [px, pz] = at(k); let vx = look[0] - px, vz = look[2] - pz; const vl = Math.hypot(vx, vz) || 1; vx /= vl; vz /= vl; let a = 0, n = 0; for (const [qx0, qz0] of pts) { const qx = qx0 - px, qz = qz0 - pz, d = qx * vx + qz * vz; a = Math.max(a, d < 0.5 ? 9 : Math.abs(Math.atan2(qx * vz - qz * vx, d))); n = Math.max(n, near - d); } return [a, n]; };
    const hf = Math.atan(Math.tan(fov * DEG / 2) * (camera.aspect || 0.46)) * hk, over = (k) => { const [a, n] = ang(k); return Math.max(a - hf, n * 0.05); };
    let want = 0; if (over(0) > 0) { want = kMax; let bo = over(0), bk = 0; for (let k = 0.5; k <= kMax; k += 0.5) { const v = over(k); if (v <= 0) { want = k; bk = -1; break; } if (v < bo - 1e-3) { bo = v; bk = k; } } if (bk >= 0) want = bk; }
    st.k = st.k || 0; st.n = st.n || 0; const first = !(dt > 0 && st.n++ > 0); st.k += (want - st.k) * (first ? 1 : Math.min(1, dt / (want > st.k ? 0.06 : 0.3)));
    // 引いても入らない時（道の端・相手の後ろ）は画角を開く（最大 75°）。st.fov に要る画角（0＝足さない）
    const a = ang(want)[0], need = a > hf && a < 1.5 ? clamp(2 * Math.atan(Math.tan(a / hk) / (camera.aspect || 0.46)) / DEG, fov, 75) : fov; st.fov = st.fov || fov; st.fov += (need - st.fov) * (first ? 1 : Math.min(1, dt / (need > st.fov ? 0.06 : 0.3)));
    const q = at(st.k); return [q[0], pos[1] + st.k * 0.3, q[1]]; };
  // ── 状況の円（docs/100 §1.3「画角は人物ではなく状況で決める」）：向き（水平の向き yaw・見下ろし pitch・画角 fov）を決めたまま、
  //   点の一覧 pts（[{ x, z, y0（下）, y1（上）, hero }]、模擬の座標。主人公・攻める番の相手・待ち手・道の先の路面の点）が画の内（横の縁 mx・上 yTop・下 yBot）に入り、
  //   主人公（hero: 1）の身長が画の高さの hT になる所へ、注視点（look）と距離 D を置く。主人公が hT のままでは入らない時だけ引く（身長は小さくなる）。
  //   点の一覧を渡す形なので、相手が 2〜3 人の囲み（多対一）でもそのまま使える。返り値 { look, D, h（主人公の身長）, fit（全部入ったか） }
  C.sit = (pts, o) => { const yaw = o.yaw, pit = o.pitch, th = Math.tan(o.fov * DEG / 2), tw = th * (camera.aspect || 0.46), cp = Math.cos(pit), sp = Math.sin(pit), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const d = [sy * cp, -sp, cy * cp], r = [cy, 0, -sy], u = [sy * sp, cp, cy * sp], mx = o.mx ?? 0.07, yTop = o.yTop ?? 0.07, yBot = o.yBot ?? 0.86, hT = o.hT ?? 0.24, yC = o.yC ?? 0.55;
    let L = o.L0 ? o.L0.slice() : [0, 1, 0], D = o.D0 || 7, h = 0, fit = false;
    if (!o.L0) { let n = 0; L = [0, 0, 0]; for (const q of pts) { const w = q.hero ? 2 : 1; L[0] += q.x * w; L[1] += (q.y0 + q.y1) / 2 * w; L[2] += q.z * w; n += w; } L = L.map((v) => v / n); }
    for (let it = 0; it < 7; it++) { const c = [L[0] - d[0] * D, L[1] - d[1] * D, L[2] - d[2] * D]; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      const sc = (x, y, z) => { const qx = x - c[0], qy = y - c[1], qz = z - c[2], zc = Math.max(0.3, qx * d[0] + qy * d[1] + qz * d[2]); return [clamp(0.5 + 0.5 * (qx * r[0] + qz * r[2]) / zc / tw, -2, 3), clamp(0.5 - 0.5 * (qx * u[0] + qy * u[1] + qz * u[2]) / zc / th, -2, 3)]; };   /* CM（docs/149・docs/154 Q1）：画の外 2 枚分までに留める。カメラの後ろ（zc 0.3 の留め）の点が数百倍の座標になり、下の寄せで注視を一度に数十〜数百 m 動かして発散した（相手と 75m 離れた時、カメラの y −386） */
      for (const q of pts) { const a = sc(q.x, q.y0, q.z), b = sc(q.x, q.y1, q.z), hw = q.y1 > q.y0 + 0.1 ? (q.hero ? o.hwH ?? 0.035 : o.hwE ?? 0.035) : 0, af = q.fy0 != null ? sc(q.x, q.fy0, q.z) : a; x0 = Math.min(x0, af[0] - hw, b[0] - hw); x1 = Math.max(x1, af[0] + hw, b[0] + hw); y0 = Math.min(y0, b[1]); y1 = Math.max(y1, af[1]); if (q.hero) h = a[1] - b[1]; }   // fy0＝画に収める下の端（無ければ足元。弓の番の間の主人公は腰から上だけ収める）
      const kx = (x1 - x0) / (1 - 2 * mx), ky = (y1 - y0) / (yBot - yTop), kf = Math.max(kx, ky); fit = kf <= 1.001;
      const Dn = clamp(Math.max(D * h / hT, D * kf), o.dMin || 4.5, o.dMax || 14);   // 主人公が hT になる距離と、全部が入る距離の大きい方
      // 横は真ん中へ、縦は点の束の中心を yC へ（注視点を画の右・上の向きに動かす）
      const sx = clamp(((x0 + x1) / 2 - 0.5) * 2 * tw * D, -0.6 * D, 0.6 * D), sv = clamp((yC - (y0 + y1) / 2) * 2 * th * D, -0.6 * D, 0.6 * D); for (let i = 0; i < 3; i++) L[i] += r[i] * sx + u[i] * sv;   // 一回の寄せは距離の 0.6 倍まで（ふだんは 0.1 倍未満）
      D = Dn; }
    if (!L.every(isFinite)) { L = [0, 0, 0]; let n = 0; for (const q of pts) { L[0] += q.x; L[1] += (q.y0 + q.y1) / 2; L[2] += q.z; n++; } L = L.map((v) => v / Math.max(1, n)); D = o.dMax || 14; fit = false; }
    return { look: L, D, h, fit, dir: d }; };
  C.loseAim = null; C.setLoseAim = (k) => { C.loseAim = k; };   // 負けの画：present.js の落車が決めた投げ出される向きと距離（乗り物の座標 { x, z, dx, dz, dist }）
  C.rotF = (f, deg) => { const a = deg * DEG, c = Math.cos(a), s = Math.sin(a); return { x: f.x * c + f.z * s, z: -f.x * s + f.z * c }; };   // 模擬の水平の向きを回す
  // とどめ：二つの画（相手の向こうの低い所から駆けてくる主人公 1.1 秒（擦れ違いは実 0.56 秒）、ゆっくり寄る → 抜けた先から残心 1.0 秒）。戻りはカット
  //   置き場は C.pick で選ぶ（上）。画 1 は主人公の行き先（相手の 2.3m 先）と相手を、画 2（段替わりの残心）は二人を、画の長さの間の 3 点で調べる
  const _shD = new THREE.Vector3();
  C.shown = () => { const q = camera.position, Ld = C.bo ? Math.hypot(C.bo[3] - C.bo[0], C.bo[4] - C.bo[1], C.bo[5] - C.bo[2]) || 8 : 8; camera.getWorldDirection(_shD); const x = q.x - ride.position.x, y = q.y - ride.position.y, z = ride.position.z - q.z; return [x, y, z, x + _shD.x * Ld, y + _shD.y * Ld, z - _shD.z * Ld, camera.fov]; };   // 前のコマに映したカメラ（他の層の足しも込み）を模擬の座標で（toW の逆）
  C.arrEh = () => { const e = C._e; return e && e.root && e.root.visible && !e.disposed ? clamp(e.root.position.y, -3, 8) : 0; };   // 相手の足元の高さ（乗り物の座標）
  // 迎えの画の置き場：主人公の 2.4m 後ろ、横は L。L は主人公の内の縁（体の中心から 0.25m）が画の横の ARRK（中心 0・縁 1）に来るように選ぶ＝肩と刀が画の端に残る（統括 2026-12-13、AR6 docs/160 §9.2）。
  //   前は 1.2m 横で、望遠（12〜54°）では主人公が画の外へ出た（組の入りごとに 0.6〜1.5 秒）。ARRK＝0 で前。返す値：[x, z, 画角]
  C.arrPos = (Hx, Hz, Ex, Ez, ux, uz, sg) => { const sx = -uz * sg, sz = ux * sg, asp = camera.aspect || 0.46;
    const at = (L) => { const px = Hx - ux * 2.4 + sx * L, pz = Hz - uz * 2.4 + sz * L, De = Math.hypot(Ex - px, Ez - pz) || 1, af = clamp(2 * Math.atan(1.6 / (0.36 * 2 * De)) / DEG, 12, 54), fx = (Ex - px) / De, fz = (Ez - pz) / De, hx = Hx - px, hz = Hz - pz, dep = Math.max(0.3, hx * fx + hz * fz), lat = Math.abs(hx * fz - hz * fx); return [px, pz, af, (lat - 0.25) / dep - ARRK * Math.tan(af * DEG / 2) * asp]; };
    // CM（統括 2026-12-14、AU 監査 A7・docs/155 §19）：2.4m 後ろの望遠（12〜54°）では、主人公の所の画の幅が 0.1〜0.3m しかなく、主人公は肩と刀だけ（腰と頭は画の横 −1.1〜−1.2 の外）・髪が画の 1/4 を塞いだ（S1 の始まり 0.1〜0.9 秒）。
    //   主人公の背丈が画の高さの 6 割になる所まで引き（主人公と相手の間の半分＋2m、3.5〜9m）、画角はそこから決め、主人公の中心を画の横 −0.65（腰と頭が画の内）に置く。相手は画の中ほど。?off=arrfit で前
    if (ARRFIT && ARRK > 0) { const De0 = Math.hypot(Ex - Hx, Ez - Hz), dep = clamp(0.5 * De0 + 2, 3.5, 9), t = 1.25 / dep, L = clamp(0.65 * t * asp / Math.max(0.02, 1 / dep - 1 / (dep + De0)), 0.3, 3),   /* 相手も横へずれて見えるので、主人公と相手の見かけの差が 0.65 になる横 */ px = Hx - ux * dep + sx * L, pz = Hz - uz * dep + sz * L; return [px, pz, clamp(2 * Math.atan(t) / DEG, 12, 54), 0]; }
    if (!(ARRK > 0)) return at(1.2); let lo = 0.25, hi = 1.2; if (at(hi)[3] <= 0) return at(hi); for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (at(m)[3] > 0) hi = m; else lo = m; } return at(hi); };
  // 迎えの画の側：主人公の右の側（sg＝−1）を先に取る＝主人公は画の左の端に居て、刀を持つ右の腕が画の内に向く（左の端だと刀の手が画の外）。道の外へ出る・相手が隠れる時だけ逆の側
  C.arrSide = (Hx, Hz, Ex, Ez, ux, uz) => { for (const sg of [-1, 1]) { const A = C.arrPos(Hx, Hz, Ex, Ez, ux, uz, sg); if (Math.abs(A[0]) < (C.xLim || 99) - 0.2 && (!ARRSEE || C.arrSee(Hx, Hz, Ex, Ez, ux, uz, sg))) return sg; } return -uz * Hx > 0 ? -1 : 1; };
  C.arrSee = (Hx, Hz, Ex, Ez, ux, uz, sg) => { const A = C.arrPos(Hx, Hz, Ex, Ez, ux, uz, sg), px = A[0], pz = A[1], eh = C.arrEh(); let ok = 0;
    for (const y of [1.0, 1.55]) if (OCC.seg(px, 1.1, pz, Ex, y + eh, Ez, 0, 0.3) > 1) ok++; C.stat.arrSee = (C.stat.arrSee || 0) + (ok ? 0 : 1); return ok > 0; };   // 入りの画の置き場から相手の胸・頭のどちらかが見えるか
  // 回り斬りの止めの反し（docs/155 §21）：描く間だけカメラを主人公の周りに 180° 回す。shownCam は測り（qa）が見る画のカメラ（反した写し）
  const SF = { p: new THREE.Vector3(), q: new THREE.Quaternion(), h: new THREE.Vector3(), ry: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), cam: null };
  const flipInto = (c) => { C._h.root.getWorldPosition(SF.h); c.position.set(2 * SF.h.x - c.position.x, c.position.y, 2 * SF.h.z - c.position.z); c.quaternion.premultiply(SF.ry); c.updateMatrixWorld(true); };
  C.withView = (fn) => { if (!C.spinF || !C._h || !C._h.root || camera.parent) return fn(); SF.p.copy(camera.position); SF.q.copy(camera.quaternion); flipInto(camera); try { return fn(); } finally { camera.position.copy(SF.p); camera.quaternion.copy(SF.q); camera.updateMatrixWorld(true); } };
  C.shownCam = () => { if (!C.spinF || !C._h || !C._h.root || camera.parent) return camera; if (!SF.cam) SF.cam = camera.clone(); const c = SF.cam; c.fov = camera.fov; c.aspect = camera.aspect; c.near = camera.near; c.far = camera.far; c.updateProjectionMatrix(); c.position.copy(camera.position); c.quaternion.copy(camera.quaternion); flipInto(c); return c; };
  C.killRot2 = KILL_ROT2;   // present.js の落車の画（最後のとどめの 2 枚目）も同じ向きから選ぶ
  C.issen = (S) => { const E = S.e, P0 = S.p, Pc = { x: S.p.x, z: S.p.z }, f0 = S.dirPE(), dest = { x: E.x + f0.x * 2.3, z: E.z + f0.z * 2.3 };
    const mk1 = (c, tau = 0) => { const f = C.rotF(f0, c.r), sx = -f.z * c.sg, sz = f.x * c.sg, uu = clamp((tau - 0.08) / 0.48, 0, 1), m = uu * uu * 0.6, D = 6.4 * c.dk * (KILL_OLD ? 1 : 0.8) * (1 - 0.1 * clamp(tau / 1.1, 0, 1)); const ax = E.x * 0.6 + P0.x * 0.4, az = E.z * 0.6 + P0.z * 0.4, bx = (E.x + dest.x) / 2, bz = (E.z + dest.z) / 2; let lx = ax + (bx - ax) * m, lz = az + (bz - az) * m; if (!KILL_OLD) { const q = s1(tau)[0]; lx = q.x * 0.9 + E.x * 0.1; lz = q.z * 0.9 + E.z * 0.1; }   /* 真横の流し撮り：注視は主人公寄り（下の track1 と同じ） */   /* 注視は主人公の動きに付いて相手と行き先の間へ寄り（パン）、距離は 1.5 秒で 1 割詰める */ return { pos: [lx + f.x * D + sx * 0.9, 0.6 + c.dh, lz + f.z * D + sz * 0.9], look: [lx, 1.3 + c.dh * 0.35, lz], fov: 46 }; };   /* 注視は相手と今の主人公の間（旧は相手の 1.2m 手前＝主人公がまだ後ろに居る間、二人が奥行きに重なった。docs/98 M） */
    const s1 = (tau) => { const uu = clamp((tau - 0.08) / 0.48, 0, 1), u = uu * uu;   /* 2026-12-07：combat.js issen を止め 0.08＋0.5 倍 0.24 秒（実 0.56 秒）に詰めたのに合わせる */   /* 模擬（combat.js issen）：止め 0.3 秒の後、0.3 倍のゆっくりで 0.36 秒（実 1.2 秒）かけて行き先へ（easeIn） */   /* 主人公は画の始めの約 0.5〜0.9 秒、まだ元の所に居る（旧の見積もり「0.5 秒で行き先」では、二人が奥行きに重なる置き場を選んだ＝ステージ5 の 7 秒目、docs/98 M） */ const hx = P0.x + (dest.x - P0.x) * u, hz = P0.z + (dest.z - P0.z) * u; return [{ x: hx, z: hz, w: 1.2, cross: Math.hypot(hx - E.x, hz - E.z) < 1.0 }, { x: E.x, z: E.z, w: 1, wpn: 1, nf: !KILL_OLD }]; };   // nf：画の内外は測らない（真横の 1 枚目は主人公を追い、相手は届く時に画へ入る）   // cross：擦れ違いの瞬間（体が重なるのは避けられない）は重なりの決まりから外す
    const c1 = C.cands({ hs: [0, 0.5, 1.1], rot: KILL_ROT1 }); if (!KILL_OLD) for (const c of c1) c.base += (Math.abs(Math.abs(c.r) - 100) - Math.abs(c.r)) / 60 * 3;   /* 真横より少し後ろ（±100°）を一番安く：±70° はカメラが主人公の行く先の側に来て、駆けてくる主人公が斜め前を向いた */
    const b1 = C.pick(c1, mk1, s1, [0, 0.25, 0.45, 0.6, 1.0])   /* 真後ろ（0°）は除く：相手の背中が画の手前を塞いだ（統括の監査、f60 の t10・t36）。斜めから、駆けて来る主人公と相手の横顔を */, sh1 = mk1(b1.c, 0); C.stat.kc1 = C.stat.kc;
    const mk2 = (c, tau) => { const f = C.rotF(f0, c.r), sx = -f.z * c.sg, sz = f.x * c.sg, D = 5.2 * c.dk * (KILL_OLD ? 1 : K2D);   /* 背から撮る 2 枚目は駆け抜けた先の後ろ：主人公は行き先を越えて 1〜2m 滑るので、5.2m では主人公がカメラに近づいて画の下から出た */ return { pos: [E.x + f.x * D - sx * 1.4, 1.5 + c.dh, E.z + f.z * D - sz * 1.4], look: [E.x, 1.3, E.z], fov: 50 }; };
    const s2 = () => [{ x: dest.x, z: dest.z, w: 1.2 }, { x: E.x, z: E.z, w: 1, wpn: 1 }];
    // docs/127：2 枚目（とどめの 1.1 秒後に映る）は、1 枚目の間に毎コマ 4ms ずつ選ぶ（同じ当たり表の時刻・同じ点＝選ぶ画は同じ）。最後のとどめでは present.js が 2 枚目を落車の画に差し替えるので、その時は選ばない。?perf=0 で前（とどめのコマで選ぶ）
    let b2 = null, sh2 = null; const job2 = PRUNE ? C.pickLater(C.cands({ rot: KILL_ROT2 }), mk2, s2, [0.75, 1.4, 2.0]) : null;
    const fill2 = () => { if (sh2) return; b2 = job2 ? job2.done() : C.pick(C.cands({ rot: KILL_ROT2 }), mk2, s2, [0.75, 1.4, 2.0]); sh2 = mk2(b2.c, 0); C.stat.kc2 = C.stat.kc; if (S2) { S2.pos = sh2.pos.slice(); S2.look = sh2.look; S2.fov = sh2.fov; } };
    let S2 = null; if (!job2) fill2();
    // 画 1・画 2 とも動く画：置き場は選んだ所（当たり表と構図の点）を元に、見積もりの二人の中心と今の二人（見えている体）の中心のずれだけ平行に動かし、注視は今の二人の間。
    //   それでも二人が画の横の縁（半画角の 70%）から出る・5.2m より近い時は、視線に沿って引く（最大 5m、0.2 秒でなじむ。画の入りの 1 コマ目は直に）。
    //   2026-12-07：統括が issen を詰めた（擦れ違い 0.56 秒）後、主人公は行き先を越えて流れ、見積もりのままの画 1 は主人公が画の右から出て、画 2 は主人公の背中が手前を塞いだ（shots/kc/r2_b2_before、85/319 コマで主人公が画の外）
    const eo = C._e, live = () => { const h = C._h, e = eo && eo.root && eo.root.visible && !eo.disposed ? eo : h; if (!h || !e) return null; return { hx: h.root.position.x, hz: -h.root.position.z, ex: e.root.position.x, ez: -e.root.position.z }; };   /* 相手は一閃の時の体（組の 1 人目を倒した後は次の相手が来る。旧は C._e＝来る相手を追い、主人公が画から出た＝fin_s4 の k04） */
    const follow = (st, sh, base, mh, me, wh, fov, ly, hk = 0.7, solo = false) => { const L = live(); if (!L) return; const t = st.t1, dt = Math.max(0, t - st.t); st.t = t;
      const sx = solo ? L.hx - mh.x : (L.hx + L.ex) / 2 - (mh.x + me.x) / 2, sz = solo ? L.hz - mh.z : (L.hz + L.ez) / 2 - (mh.z + me.z) / 2, px = base[0] + sx, pz = base[2] + sz;
      const lx = L.hx * wh + L.ex * (1 - wh), lz = L.hz * wh + L.ez * (1 - wh); sh.look = [lx, ly, lz]; sh.pos = C.fitBack(st, [px, base[1], pz], sh.look, fov, solo ? [[L.hx, L.hz]] : [[L.hx, L.hz], [L.ex, L.ez]], dt, hk); sh.fov = Math.max(fov, st.fov || fov); };   /* 5.2m より近い人物は足が画の下で切れる（v12_b2 k01_01.6〜2.0）。横は 70%（80% では頭が画の 11% まで出た。k02_02.8〜3.0） */
    const st1 = { k: 0, t: 0, n: 0, t1: 0 }, st2 = { k: 0, t: 0, n: 0, t1: 0 };
    const track1 = (u, t, sh) => { const m = mk1(b1.c, t), q = s1(t)[0]; st1.t1 = t; if (KILL_OLD) follow(st1, sh, m.pos, q, E, 0.5, sh1.fov, m.look[1], 0.6); else follow(st1, sh, m.pos, q, E, 0.9, sh1.fov, m.look[1], 0.75, true);   /* 真横の 1 枚目は主人公を追う流し撮り（統括 2026-12-13：二人を収めると縦長の画の横 ±11° に 3〜5m 離れた二人を入れるため最大 5m 引き、主人公が画の高さの 1/15 になった）。相手は主人公が届く時に画へ入る */
      // 1 枚目は駆け抜けまで（統括の決め (c)、docs/155 §11）：主人公が相手に並んだ所（0.15m 手前）で切る。越えた瞬間に主人公は相手の方へ向き直る（胸の向きが駆け抜けの向きから 11° → 169°）ので、そのまま撮ると振り返った正面が映った。?killrot=old で前
      if (!KILL_OLD && t > 0.2 && !sh.cutAt) { const L = live(); if (L && (L.hx - Pc.x) * f0.x + (L.hz - Pc.z) * f0.z > 0.8 && (L.hx - L.ex) * f0.x + (L.hz - L.ez) * f0.z > -0.15) {   /* 駆け出しから 0.8m 進んでから（返し斬りの後は始めから相手の隣に居て、0.2 秒で切れた） */   /* 今の相手の体で測る（寄せの始めの位置 E では、相手が動いた返し斬りの後で届く前に切れ、斬る瞬間が遠い 2 枚目に入った） */ sh.cutAt = t; C.stat.killCutD = { t: +t.toFixed(2), h: [+L.hx.toFixed(1), +L.hz.toFixed(1)], e: [+L.ex.toFixed(1), +L.ez.toFixed(1)], E: [+E.x.toFixed(1), +E.z.toFixed(1)], f: [+f0.x.toFixed(2), +f0.z.toFixed(2)], P0: [+Pc.x.toFixed(1), +Pc.z.toFixed(1)] }; { const n2 = C.cine && C.cine.shots[C.cine.shots.length - 1];   /* 最後の画（背の画）へ。間に段 2 の低い画が入る時、それを伸ばすと遠い画が 1.3 秒続いた（返し斬りの後） */ if (n2 && n2 !== sh) n2.dur += Math.max(0, sh.dur - (t + 1 / 120)); }   /* 切った残りは 2 枚目へ（寄せ全体の長さ＝組の拍は前と同じ。振り返り（残心）を 2 枚目で撮りきる） */ sh.dur = t + 1 / 120; C.stat.killCut = (C.stat.killCut || 0) + 1; } } };   // 画 1 は 60%：主人公は 0.5 秒で 3m 駆け抜け、カメラのなじみ（寄せの画は 0.11 秒）と向きの速さの上限の分だけ遅れる
    const track2 = (u, t, sh) => { fill2(); st2.t1 = t; follow(st2, sh, sh2.pos, dest, E, 0.45, sh2.fov, 1.3); };
    C.cine = { t: 0, idx: -1, at: C.t, f0, E: { x: E.x, z: E.z }, dest, follow, glideLin: !KILL_OLD,   /* 終わりの継ぎ方は KILL_END（既定は前と同じ回り込み。1 枚目の残りを 2 枚目へ回したので、回り込みは主人公が前へ向き直った後に始まる） */ shots: [{ dur: 1.1, pos: sh1.pos.slice(), look: sh1.look, fov: sh1.fov, track: track1 }, (S2 = { dur: 1.0, pos: sh2 ? sh2.pos.slice() : null, look: sh2 ? sh2.look : null, fov: sh2 ? sh2.fov : 50, track: track2, enter: () => { if (S2.track === track2) fill2(); } })] };
    if (job2) { C.cine.job = { step: (ms) => { if (S2.track !== track2) { C.cine.job = null; return; } if (job2.step(ms)) { fill2(); C.cine.job = null; } }, need: () => { if (S2.track === track2) fill2(); }, S2 }; }
    if (C.grade.v > 0 && C.t - C.grade.at < 0.5) C.applyGrade(C.grade.v); };
  // ── 決めの画の 3 段（docs/93 §4.7・§7.2 P0-2）：模擬の 'finish' {grade:'普通'|'冴え'|'凪'}（モダリティの担当）を読む。出来事が無ければ 0（今の画）＝空振りでも壊れない。
  //   1（冴え）＝画 1（駆け抜け）を 0.15 秒長く。2（凪）＝画 1 の後に「真横の低いあおり」を 0.6 秒挟む（二人を横から、高さ 0.35m、注視 1.7m＝上の 35% 以上が空）。止まった画の後、元の画（落車・残心）へ。
  //   置き場はどれも C.pick（当たり表と構図の点）。とどめ（issen）と finish の順はどちらでも良い（後から来たら、0.5 秒以内の寄せの画に掛ける）
  C.grade = { v: 0, at: -9 };
  const GR = { '普通': 0, '冴え': 1, '凪': 2, normal: 0, sae: 1, nagi: 2 };
  C.onFinish = (d) => { const g = d == null ? 0 : typeof d.grade === 'number' ? d.grade : (GR[d.grade] ?? 0); if (C.t - C.grade.at < 0.05) return;   /* 'k' と R.bus の両方から同じ瞬間に来る */ C.grade = { v: clamp(g | 0, 0, 2), at: C.t }; C.stat.grades = C.stat.grades || [0, 0, 0]; C.stat.grades[C.grade.v]++;
    const cn = C.cine; if (cn && !cn.close && !cn.graded && C.t - cn.at < 0.5) C.applyGrade(C.grade.v); };
  C.applyGrade = (g) => { const cn = C.cine; if (!cn || cn.graded || !cn.E || g <= 0) return; cn.graded = g;
    if (g >= 1) cn.shots[0].dur += 0.15;
    if (g >= 2) { const E = cn.E, dest = cn.dest, f0 = cn.f0, mx = E.x + (dest.x - E.x) * 0.62, mz = E.z + (dest.z - E.z) * 0.62;   /* 注視は主人公寄り（駆け抜けた主人公が画の右の縁から出た＝fin_s4 の k03・k05 の 0.8 秒） */
      // 確かめる時刻は、この画が実際に映る間（一の画の残り＝t0 から 0.6 秒）を 0.05 秒刻み（街は毎秒約 8m 流れる。0.4m ごと）で。街は流れているので、選んだ時点の当たりだけでは柱・軒が後から入る（g2_b2 の k01_01.1、壁一面）。
      //   道の端（|x|>3.6）には置かない：低い所の端は軒・柱・塀に近すぎる
      const t0 = Math.max(0, cn.shots[0].dur - (cn.t || 0)), taus = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6].map((k) => t0 + k);
      const mk = (c, tau) => { const f = C.rotF(f0, c.r), sx = -f.z * c.sg, sz = f.x * c.sg, D = (KILL_OLD ? 6.4 : 5.2) * c.dk; return { pos: [clamp(mx + sx * D, -3.6, 3.6), 0.35 + c.dh * 0.3, mz + sz * D], look: [mx, 1.7 + c.dh * 0.2, mz], fov: 50 }; };
      const b = C.pick(C.cands({ rot: [0, 15, -15, 30, -30, 45, -45], hs: [0, 0.6, 1.2], ds: KILL_OLD ? [1.15, 1.35, 1, 0.85] : [1, 0.85, 0.7, 1.15] }).filter((c) => KILL_OLD || c.r * c.sg >= 0), mk,   /* 横〜背の半分だけ（主人公の前寄りの斜めを外す。docs/155 §11） */ () => [{ x: dest.x, z: dest.z, w: 1.2 }, { x: E.x, z: E.z, w: 1, wpn: 1 }], taus), sh = mk(b.c, 0);
      C.stat.g2 = { s: +b.s.toFixed(1), c: b.c, t0: +t0.toFixed(2) };
      const base = sh.pos.slice(), ly = sh.look[1];
      cn.shots.splice(1, 0, { dur: 0.6, pos: sh.pos, look: sh.look, fov: sh.fov, still: true, enter: (s2) => { if (cn.follow) cn.follow({ k: 0, t: 0, n: 0, t1: 0 }, s2, base, dest, E, KILL_OLD ? 0.62 : 0.8, s2.fov, ly, 0.7, !KILL_OLD); }   /* 横の低い画も主人公だけで引きを決める（二人を収めると最大 5m 引いて豆粒になった＝返し斬りの後、統括 2026-12-13） */ }); } };   /* 入りの 1 コマで、今の二人に合わせて 1 度だけ置き直す（止まった画のまま）。旧は選んだ時の見積もりのままで、入りに主人公が画の端に居た（v17_b2 k01_00.8〜0.9） */
  // ── 凪の呼吸（docs/93 §5.3・§7.2 P0-3）：'nagi'（一拍の後、二人だけの凪）の間は画角を毎秒 1.5° 絞り（最大 6°、息を止める）、'nagi:end'／斬り／被弾で 0.25 秒かけて +4° 開き（息を吐く）、0.9 秒で元へ。
  //   出来事が来なければ何もしない。3.5 秒で必ず解く
  C.nb = 0; C.nagi = null;
  C.nagiStart = () => { if (C.nagi && C.nagi.t < 0.05) return; C.nagi = { t: 0 }; C.nbRel = null; C.stat.nagiN = (C.stat.nagiN || 0) + 1; };
  C.nagiEnd = () => { if (!C.nagi) return; C.nagi = null; C.nbRel = { t: 0, from: C.nb }; };
  const nagiStep = (dt) => { if (C.nagi) { C.nagi.t += dt; C.nb = Math.max(-6, C.nb - 1.5 * dt); if (C.nagi.t > 3.5) C.nagiEnd(); }
    else if (C.nbRel) { const r = C.nbRel; r.t += dt; const top = r.from + 4; if (r.t < 0.25) { const u = r.t / 0.25; C.nb = r.from + (top - r.from) * (1 - (1 - u) * (1 - u)); } else { const u = Math.min(1, (r.t - 0.25) / 0.9); C.nb = top * (1 - u * u * (3 - 2 * u)); if (u >= 1) { C.nbRel = null; C.nb = 0; } } } };
  // ── その土地の締めの画（docs/78 §49、docs/89 F-3）：ステージの最後の相手を倒した落車の画の後（無ければ勝った瞬間）、勝った後の引いた画の代わりに、
  //   主人公の前の低い所（前から 25°・0.55m。道の中ほどの側）から、主人公のまわりを右へ回り込みつつ上がって後ろの高い所（4.6m、7.5m 後ろ）へ抜け、注視を主人公の胸から道の先の空（30m 先）へ移す 4.8 秒の画。
  //   終わりは、主人公が画の下 1/3、上 2/3 が道の先と空（ステージ1 の昼の空・2 の宵・3 の川と一番星・4 の雨の街の灯・5 の夜明け）。その後はゆっくり上がり続け、タイトル・次の戦いで切る。
  //   道の外へ出ない：回り込みの横の量は、カメラの x が ±4.3m に収まるよう主人公の位置で左右を選ぶ（主人公が右寄りなら左へ回る）。置き場は当たり表でも確かめ、当たれば高く・内へ
  C.md = { rest: null, iai: false, siege: false, iv: 0, sv: 0 };
  C.fz = 0; C.heat = 0; C.pSw = 0; C.fSide = 1; C.sx = 0; C.sideW = 0; C.sideSg = 0;   // 戦いの画（下の「戦いの画」）：入りの重み・打ち合いの積もり・一拍の振り・横の側
  if (R.bus && R.bus.on) R.bus.on('k', (ev) => { if (!ev) return; const t = ev.type; if (t === 'fightStart') { C.ebG = false; C.heat = 0; C.pSw = 0; C.jfAt = null; C.fSide = -C.fSide; C.sx = 0; C.sideSg = 0; C.roadSg = 0; C.fS = null; }   /* 既定の画の横の側・道の向きは戦いごとに選び直す（相手の立つ側＝S.laneSg に合わせる。docs/100 §1.3） */ else if (t === 'parry') C.heat += 0.22; else if (t === 'perfect') { C.heat += 0.35; C.pSw = 1; } else if (t === 'deflected') C.heat += 0.15; else if (t === 'cut' || t === 'hit') C.heat += 0.1; else if (t === 'miss') C.jfAt = C.t; });
  if (R.bus && R.bus.on) { R.bus.on('title', () => { C.sideSg = 0; }); R.bus.on('duel:start', (d) => { if (!d || !d.n) C.sideSg = 0; }); }   // 横の側（180° の決まり）はステージの始め（題名・1 戦目）で選び直す
  C.glide = (dur, look) => { const d = isFinite(dur) ? +dur : 2.5; if (C.md.rest && C.md.rest.t < 0.1) return; C.md.rest = { t: 0, dur: clamp(d, 0.5, 12), look: look || null };   /* look：ステージの表の restLook（高さのあるステージの谷の見上げ。docs/137 ST7。無ければ前と同じ画） */ C.stat.glideN = (C.stat.glideN || 0) + 1; };   // 模擬の 'modRest'（present.js）と R.bus の 'mod:rest' の両方から来る
  C.closeQ = null; const wr2 = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  C.closing = (S) => { const P0 = { x: S.p.x, z: S.p.z }; const sg = P0.x > 0 ? -1 : 1; C.closeQ = { P0, sg, at: C.t }; if (!C.cine) C.startClose(); };
  C.startClose = () => { const q = C.closeQ; C.closeQ = null; if (!q) return; const st = { t: 0 }, eS = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    const path = (t) => { const h = C._h, hx = h ? h.root.position.x : q.P0.x, hz = h ? -h.root.position.z : q.P0.z, u = eS(t / 4.8), u2 = Math.max(0, t - 4.8);
      const ang = (25 + 155 * u) * DEG * q.sg, R0 = 3.3 + 4.2 * u + u2 * 0.3, H = 0.55 + 4.05 * eS((t - 0.5) / 4.3) + u2 * 0.2, fov = 46 + 8 * u;
      let px = hx + Math.sin(ang) * R0, pz = hz + Math.cos(ang) * R0, py = H; px = clamp(px, -2.6, 2.6);
      // 道の上（|x|≤2.6m）だけを通る：旧（±4.3m）は、道の端に居る主人公から回ると向かいの軒・袖看板・幕の下へ入った（fin_b2 の締め、2026-12-07）。
      //   毎コマ、置き場（0.4m のまわり）と、カメラ → 主人公の胸の線を、今と 0.4 秒先で当たり表に引き、当たれば道の中ほどへ寄せ・低くする。寄せは 0.3 秒でなじむ
      //   手前の物：カメラから主人公への向きの左右（±0.7m）の 0.9・1.8m 先に物があれば（袖看板・暖簾・灯りの板が画の横を塞いだ＝v9_b4 の締め）、だめ
      const near = (x, y) => { const dx = hx - x, dz = hz - pz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; for (const d of [0.9, 1.8]) for (const s of [-0.7, 0, 0.7]) if (OCC.at(x + ux * d - uz * s, y - 0.25 * d, pz + uz * d + ux * s, 0, 0.1)) return false; return true; };
      if (OCC.ok) { occSync(); const ok = (x, y) => !OCC.inside(x, y, pz, 0, 0.4) && !OCC.inside(x, y, pz, 0.4, 0.4) && OCC.seg(x, y, pz, hx, 1.1, hz, 0, 0.5) >= 2 && OCC.seg(x, y, pz, hx, 1.1, hz, 0.4, 0.5) >= 2 && near(x, y);
        let bx = px, by = py; search: for (const hk of [1, 0.75, 0.5]) for (const xk of [1, 0.6, 0.3, 0]) { const x = px * xk, y = Math.max(0.55, py * hk); if (ok(x, y)) { bx = x; by = y; break search; } }
        const dt = Math.max(0, t - st.t); st.t = t; if (st.x === undefined) { st.x = bx; st.y = by; } else { const k = Math.min(1, dt / 0.3); st.x += (bx - st.x) * k; st.y += (by - st.y) * k; } px = st.x; py = st.y; }
      // 向き：始めは主人公の胸、後半（2.6 秒から）は道の先（前）へ。縦は、主人公の胸が画の下から 30%（v＝0.70）に来る俯き。横は主人公から道の先へ回す
      const dx = hx - px, dz = hz - pz, dh = Math.hypot(dx, dz) || 1, yawH = Math.atan2(dx, dz), w = eS((t - 2.6) / 2.2), limH = Math.atan(Math.tan(fov * DEG / 2) * (camera.aspect || 0.46)) * 0.42, yawV = yawH + clamp(wr2(0 - yawH) * w, -limH, limH);   /* 道の先へ回しても、主人公は画の横の三分割の線の辺り（半画角の 42%）に残す（fin_b4 の締めの終わりで右へ出た） */
      const halfV = fov * DEG / 2, dep = Math.atan2(py - 1.1, dh), keep = -(dep - Math.atan(0.42 * Math.tan(halfV))), pitchH = -dep, pitch = pitchH + (keep - pitchH) * w;
      const L = 30; return { pos: [px, py, pz], look: [px + Math.sin(yawV) * L, py + Math.tan(pitch) * L, pz + Math.cos(yawV) * L], fov }; };
    const track = (u, t, sh) => { const c = path(t); sh.pos = c.pos; sh.look = c.look; sh.fov = c.fov; };
    const first = path(0); C.cine = { t: 0, idx: -1, close: true, shots: [{ dur: 40, pos: first.pos, look: first.look, fov: first.fov, track }] }; C.stat.closeN = (C.stat.closeN || 0) + 1; };
  // ── 弾けた瞬間の寄り（docs/01 2026-12-04「弾き成功の瞬間はもっとアップに」、docs/78 §21）──
  //   手本（prototype/kaeshi の parry()）：画角 5° の一蹴り（18°/秒で戻る）＋放射の寄りのにじみ 0.07＋当たりの向きへの跳ね（ロール 0.3）＋揺れ 0.05。
  //   ここでは画角の一蹴り（present.js の fovPunch）に「寄せの画」を重ねる：一瞬で寄って（弾き 0.085 秒／一拍 0.065 秒、終わりで少し行き過ぎて戻る）、
  //   止めとスローの間は寄ったまま少しずつ押し込み、スローが明けてから滑らかに戻す（弾き 0.5 秒／一拍 0.7 秒、ease-in-out）。ロールは当たりの跳ね（ばね）＋寄りの間の傾き。
  //   寄せは位置のなじみ（camPosK）を通さず、なじんだ後の位置に足す＝遅れずに一拍で寄る。向きの変化の測り（maxDegS）には含まれる。
  //   弾かれ（相手の弾きの成功 → 必ず斬り返す。§19）は寄らない：主人公の背が相手の溜めを隠す（§19.4、隠れ 0.11〜0.33）ので、外（右）へ振り上げて引き、相手の溜めを主人公の肩の外に出す。斬り返しが決まるまで保つ
  const SHOT = {
    parry:     { dolly: 0.55, side: 0.1, up: -0.06, lookF: -0.1, lookS: -0.05, lookY: -0.12, fov: 3.5, roll: 2.0, tin: 0.11, tout: 0.7, push: 0.06, maxHold: 1.3 },
    perfect:   { dolly: 0.8, side: 0.12, up: -0.08, lookF: -0.14, lookS: -0.06, lookY: -0.18, fov: 5.5, roll: 3.0, tin: 0.10, tout: 0.9, push: 0.08, maxHold: 1.7 },
    deflected: { dolly: 0.1, side: 0.6, up: 0.5, lookF: 0.35, lookY: -0.05, lookS: -0.15, fov: 3, roll: -1.6, tin: 0.2, tout: 0.55, push: 0, maxHold: 1.9, smooth: true },
  };
  const SH = { k: null, t: 0, out: -1, e: 0, roll: 0, rollV: 0, sg: 1, dp: 0, dx: 0, dy: 0, dz: 0, lx: 0, ly: 0, lz: 0, fov: 0, rz: 0 }; C.sh = SH;
  const eOutBack = (u) => { const c = 1.25; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }, eInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2), eOut = (u) => 1 - Math.pow(1 - u, 3);
  C.shot = (kind) => { const d = SHOT[kind]; if (!d || C.cine) return; const k = motK('shake');
    SH.k = kind; SH.t = 0; SH.out = -1; SH.sg = rnd() < 0.5 ? -1 : 1; SH.rollV += SH.sg * d.roll * 13 * Math.max(0.25, k);   /* 跳ねの山 ≈ d.roll 度 */ C.stat.shots = (C.stat.shots || 0) + 1; };
  C.shotClear = () => { SH.k = null; SH.e = 0; SH.roll = 0; SH.rollV = 0; SH.dx = SH.dy = SH.dz = SH.lx = SH.ly = SH.lz = SH.fov = SH.rz = 0; };
  if (R.bus && R.bus.on) { R.bus.on('k', (ev) => { if (!ev) return; if (ev.type === 'parry' || ev.type === 'perfect' || ev.type === 'deflected') C.shot(ev.type); else if (ev.type === 'fightStart' || ev.type === 'issen' || ev.type === 'defeat') C.shotClear(); }); R.bus.on('title', C.shotClear); R.bus.on('duel:start', C.shotClear);
    R.bus.on('k', (ev) => { if (!ev) return; if (ev.type === 'finish') C.onFinish(ev); else if (ev.type === 'nagi') C.nagiStart(); else if (ev.type === 'nagi:end' || ev.type === 'nagiEnd' || ev.type === 'cut' || ev.type === 'hit' || ev.type === 'defeat' || ev.type === 'fightStart') C.nagiEnd(); });
    R.bus.on('finish', (d) => C.onFinish(d)); R.bus.on('nagi', () => C.nagiStart()); R.bus.on('nagi:end', () => C.nagiEnd());   // 模擬の外の口で出されても受ける
    // 遊びの型の画（docs/92 §6.1 の値。モダリティの担当が撮って確かめた物）：谷の滑走（mod:rest）・居合の構え（mod:on iai）・守りの追走（mod:on siege from back）。出来事が来なければ 0＝何もしない
    R.bus.on('mod:rest', (d) => C.glide(d && d.dur, d && d.look)); R.bus.on('mod:on', (d) => { if (!d) return; if (d.kind === 'iai') C.md.iai = true; if (d.kind === 'siege' && d.from === 'back') C.md.siege = true; });
    R.bus.on('mod:off', (d) => { const k = d && d.kind; if (!k || k === 'iai') C.md.iai = false; if (!k || k === 'siege') C.md.siege = false; });
    for (const ev of ['title', 'duel:start']) R.bus.on(ev, () => { C.md.iai = C.md.siege = false; C.md.rest = null; });
    // 見晴らす画（docs/78 §59.4 の注文、§64）：セットの切れ目（set:clear、主のセットを除く）の 0.7 秒後、とどめの寄せが明けてから 1.4 秒、向かう先（R.signs.view()）を画に入れる。
    //   次のセットの登場は、この画が明けるまで始めない（main.js が C.vistaBusy() を見て arriveGo を待たせる）＝順番がぶつからない
    R.bus.on('set:clear', (d) => { if (!d || d.boss || !(R.signs && R.signs.view) || (R.query && R.query.has('novista'))) return; C.vistaQ = { at: C.t + 0.7, cap: C.t + 0.7 }; });
    for (const ev of ['title', 'defeat']) R.bus.on(ev, () => { C.vistaQ = null; if (C.cine && C.cine.vista) { C.cine = null; C.init = false; } });
    const endClose = () => { C.closeQ = null; if (C.cine && C.cine.close) { C.cine = null; C.init = false; } }; R.bus.on('title', endClose); R.bus.on('duel:start', endClose); R.bus.on('k', (ev) => { if (ev && ev.type === 'fightStart') endClose(); }); }
  // 寄せの量（0〜1 の包絡）を毎コマ：寄る → 保つ（止めとスロー／弾かれは斬り返しが決まるまで）→ 戻す
  const shotStep = (dt, S, Fx, Fz, Rx, Rz) => { const d = SH.k && SHOT[SH.k];
    SH.rollV += (-90 * SH.roll - 11 * SH.rollV) * dt; SH.roll += SH.rollV * dt;
    if (!d) { SH.e = 0; SH.dx = SH.dy = SH.dz = SH.lx = SH.ly = SH.lz = SH.fov = SH.rz = 0; return; }
    SH.t += dt; let e;
    if (SH.out < 0) { const a = S.action, cnt = SH.k === 'deflected' && a && /^(hangeki|kirikaeshi)/.test(a.name || (a.move && a.move.name) || '') && !a.resolved && S.gt < a.T + 0.05;
      const hold = SH.t < d.tin || (SH.k === 'deflected' ? (S.rt < S.slowUntil || cnt || SH.t < 0.5) : S.rt < S.slowUntil); if (!hold || SH.t > d.maxHold) SH.out = 0; }
    if (SH.out < 0) { const u = Math.min(1, SH.t / d.tin); e = (d.smooth ? eOut(u) : eOutBack(u)) * (1 + d.push * Math.min(1, Math.max(0, SH.t - d.tin) / 0.6)); SH.peak = e; }
    else { SH.out += dt; const u = Math.min(1, SH.out / d.tout); e = (SH.peak || 1) * (1 - eInOut(u)); if (u >= 1) { SH.k = null; e = 0; } }
    const mk = 0.5 + 0.5 * motK('shake'); SH.e = e; const em = e * mk * (SH.k === 'deflected' ? 1 - 0.7 * C.fz : 1);
    const fq = 1 - (SH.k === 'parry' ? 1 : 0.8) * C.fz;   /* 3 巡目（docs/100 §1.3「寄りは決めの瞬間だけ」）：戦いの既定の画の間、ただの弾きは寄らない（画角の一蹴りとロールの跳ねは残す）。弾かれの振り上げは 3 割に（相手は立ち位置で主人公の横に出ている） */   /* 戦いの画（近く低い）の間は、寄りの足しを 2 割に（足すと手前の主人公が画の半分を超え、板と足が切れた＝shots/cf21_perfect_fz_perfect.jpg）。代わりに一拍は横へ振る（C.pSw） */
    SH.dx = (Fx * d.dolly * fq + Rx * d.side) * em; SH.dz = (Fz * d.dolly * fq + Rz * d.side) * em; SH.dy = d.up * em;
    SH.lx = (Fx * d.lookF + Rx * (d.lookS || 0)) * em; SH.lz = (Fz * d.lookF + Rz * (d.lookS || 0)) * em; SH.ly = d.lookY * em; SH.fov = d.fov * em * (1 - 0.5 * C.fz); SH.rz = SH.sg * d.roll * 0.4 * e * motK('shake'); };
  if (R.query && R.query.has('cam')) { const a = R.query.get('cam').split(',').map(Number); C.ovr = { camBack: a[0], camH: a[1], camSide: a[2], camLookY: a[3], camFov: a[4] }; if (isFinite(a[5])) C.shift = a[5]; if (isFinite(a[6])) C.lookSide = a[6]; }   // 調整用：?cam=後ろ,高さ,肩越し,注視の高さ,画角,画を上へ
  const tmp = V(), tmp2 = V(), fwd = V(), prev = V(); let hasPrev = false;
  const FAKE = { p: { x: 0, z: 0 }, e: { x: 0, z: 4.5 }, camYaw: 0, gt: 0, rt: 0, mode: 'title', pa: null, action: null, dirPE: () => ({ x: 0, z: 1, d: 4.5 }) };
  // 囲み（docs/100 §2・docs/01 2026-12-07 の 1）：待ち手が前へ出る登場（step）と、その後の構え（intro）は、戦いの既定の画のまま（決めの画・登場の望遠・前を向く引きにしない）
  C.vistaBusy = () => !!(C.vistaQ || (C.cine && C.cine.vista));
  const _vw = new THREE.Vector3();
  // 向かう先の足元（世界の位置）を模擬の座標へ（乗り物の座標 x, y, −z）。乗り物は進むので毎コマ読み直す
  const vSim = (v) => { rideOnly(ride); _vw.set(v.x, v.y, v.z); ride.worldToLocal(_vw); return { x: _vw.x, y: _vw.y, z: -_vw.z }; };
  C.vistaShot = (S) => { const v0 = R.signs.view(); if (!v0) return null; const DUR = 1.4, h = v0.h || 24;
    let pv = null; const vel = { x: 0, z: 0 };
    const mk = (t) => { const v = R.signs.view() || v0, T = vSim(v), hv = C._h && C._h.root, Ph = hv ? { x: hv.position.x, z: -hv.position.z } : S.p;
      if (pv && t > pv.t + 1e-4) { const k = Math.min(1, (t - pv.t) * 12); vel.x += ((Ph.x - pv.x) / (t - pv.t) - vel.x) * k; vel.z += ((Ph.z - pv.z) / (t - pv.t) - vel.z) * k; } pv = { x: Ph.x, z: Ph.z, t };
      const P0 = { x: Ph.x + vel.x * 0.11, z: Ph.z + vel.z * 0.11 }, dx = T.x - P0.x, dz = T.z - P0.z, D = Math.max(40, Math.hypot(dx, dz)), fx = dx / D, fz = dz / D;   // P0＝主人公の見えている位置（登場で道の中へ寄る）を、カメラのなじみの遅れ（約 0.11 秒）だけ先へ
      const back = 5.3 - 0.3 * (t / DUR), eye = 1.8, cx = P0.x - fx * back, cz = P0.z - fz * back, Dc = D + back;
      { const kb = MU0.uBend ? MU0.uBend.value : 0, a = Math.max(0, Dc - 34); if (kb) T.y -= kb * (a < 40 ? a * a / 80 : a - 20); }   // S1 の坂：遠くの道は描く時に沈む（mat.js bendW）。沈んだ後の足元へ向ける   // 主人公の後ろ 5.0〜5.3m・目の高さ 1.8m（注文の幅の近く・高い端＝主人公を画の下へ寄せる。少し寄りながら）
      const angH = Math.atan2(h, Dc), fov = clamp((angH / 0.15) / DEG, 34, 64);   // 向かう先が画の高さの 15% 前後（12〜18%）になる画角。遠い・高い時は 64° で頭打ち
      const top = Math.atan2(T.y + h - eye, Dc), el = top - 0.19 * fov * DEG;   // 頂を画の上から約 28%（25〜33%）へ
      return { pos: [cx, eye, cz], look: [cx + fx * 20, eye + Math.tan(el) * 20, cz + fz * 20], fov }; };
    const s0 = mk(0); C.stat.vista = (C.stat.vista || 0) + 1; C.stat.vistaFov = +s0.fov.toFixed(1);
    return { t: 0, idx: -1, vista: true, at: C.t, shots: [{ dur: DUR, pos: s0.pos, look: s0.look, fov: s0.fov, still: true, track: (u, t, sh) => { const m = mk(t); sh.pos = m.pos; sh.look = m.look; sh.fov = m.fov; } }] }; };
  C.stepA = (S) => { const a = S && S.arriving && S.arriving(); return !!(a && a.kind === 'step'); };
  C.grpOn = (S) => !!(S && S.G && (C.stepA(S) || S.mode === 'intro'));
  C.update = (rdt, S0, K, hero, enemy) => {
    C._h = hero; C._e = enemy;
    if (C.ovr) for (const k in C.ovr) if (isFinite(C.ovr[k])) K[k] = C.ovr[k];
    const S = S0 || FAKE, P = S.p, f = S.dirPE(); C.t += rdt; const dt = rdt;
    let tp, tl, tfov = K.camFov, cut = false;
    if (C.vistaQ && S0 && C.t >= C.vistaQ.at && (!C.cine || (!C.cine.close && C.t >= C.vistaQ.cap))) { C.vistaQ = null; const vc = C.vistaShot(S0); if (vc) { C.cine = vc; C.init = false; } }   // とどめの寄せが明けるのを 0.5 秒まで待つ（それより長ければ切る）。締めの画（close）の間は出さない
    if (C.cine) { const cn = C.cine; if (cn.job) cn.job.step(4); cn.t += dt; let acc = 0, sh = null, idx = 0; for (let i = 0; i < cn.shots.length; i++) { if (cn.t < acc + cn.shots[i].dur) { sh = cn.shots[i]; idx = i; break; } acc += cn.shots[i].dur; }
      if (!sh) { C.cine = null; if (S0) S0.camCut = true; C.init = false; if (S0 && (S0.mode === 'victory' || (S0.mode === 'falling' && !(S0.pa && S0.pa.kind === 'issen' && !S0.pa.final)) || (S0.mode === 'arrive' && !C.stepA(S0)))) { C.fw = 1; C.win = 1; }   /* 段替わり（最後でない一閃）の後は戦いが続く＝勝った後の引いた画にしない（§49。旧は空を見上げて横へ回り、人物の居ない画になった） */ C.stat.cineEnd = (C.stat.cineEnd || 0) + 1; if (R.seamOn && !C.closeQ && !cn.noGlide && !(cn.glideLin && KILL_END === 'cut') && S0 && !['defeat', 'title'].includes(S0.mode) && !(Math.abs(P.x) > 3.0 && !(o.off && o.off.orbedge))) C.glideReq = { dur: motK('shake') < 1 ? 1.3 : 1.0, orbit: !(cn.glideLin && KILL_END === 'lin') };   /* 設定「揺れ」が弱い・切（端末の「視差効果を減らす」を含む）なら 1.3 秒・145°/秒（統括 2026-12-10） */   /* 継ぎ目なく（P2、docs/128）：寄せの画の終わりで切らず、主人公の周りを回って既定の画へ。主人公が道の端（|x|>3m）の時は回らずに切る（回り込みが主人公のすぐ脇を通り、カメラの面が主人公を横切った＝S7。CM、docs/155。?off=orbedge で前） */ if (C.onCineEnd) try { C.onCineEnd(); } catch (er) { console.error('[cam] onCineEnd', er); }
        if (C.closeQ) { C.startClose(); const s0 = C.cine.shots[0]; s0.track(0, 0, s0); tp = s0.pos.slice(); tl = s0.look; tfov = s0.fov; C.cine.idx = 0; cut = true; } }   /* 締めの画（§49）：落車の画から直に切る */   /* 残心の画から戻る切り替えで、勝った後の画（流れの先を向いて引いた画）へ直に切る。旧は相手の方（後ろ）を向いた所から回り込んだ＝塀や壁を映した（docs/78 §25） */ else { const u = (cn.t - acc) / sh.dur; if (cn.idx !== idx && sh.enter) sh.enter(sh); if (sh.track) sh.track(u, cn.t - acc, sh);   /* 動く画（docs/78 §28 の落車の画）：毎コマ pos・look・fov を置き直す */ tp = sh.pos.slice(); if (!cn.free) tp[0] = clamp(tp[0], -C.xLim, C.xLim);   /* cn.free：終幕（stage5.js）は防波堤の外（海の上）から撮る */ if (!sh.track && !sh.still) tp[1] += u * 0.15; tl = sh.look; tfov = sh.fov; if (cn.idx !== idx) { cn.idx = idx; cut = true; C.stat.cuts++; } } }
    if (!C.cine) {
      // 勝った後・地続きの登場（docs/78 §25）で相手が後ろ・脇に居る間は、流れの先（夕日）へ向き直って引く。旧は勝った後だけで、登場に入った瞬間に 0 へ跳んだ（後ろから来る相手の方を向いて、カメラが自分を見下ろした）ので、なじませる
      const fwT = S.mode === 'victory' ? Math.min(1, C.win * 2.2) : S.mode === 'arrive' && S.e.z - P.z < 2.5 && !C.stepA(S0) ? 1 : 0;   /* 囲みの待ち手が前へ出る（step）間は前を向かない（docs/01 2026-12-07 の 1）：戦いの既定の画のまま */ C.fw = C.fw === undefined ? fwT : C.fw + (fwT - C.fw) * Math.min(1, dt * (fwT > C.fw ? 6 : 2.2));
      const wv = C.fw, wr = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
      const yaw = S.camYaw + wr(0 - S.camYaw) * wv, Fx = Math.sin(yaw), Fz = Math.cos(yaw), Rx = Fz, Rz = -Fx; if (wv > 0) { f.x += (0 - f.x) * wv; f.z += (1 - f.z) * wv; const l = Math.hypot(f.x, f.z) || 1; f.x /= l; f.z /= l; f.d += (7 - f.d) * wv; }
      const pa = S.pa, air = pa && pa.def.spin && pa.def.jump >= 1 ? Math.sin(Math.PI * clamp((S.gt - pa.t0) / pa.def.dur, 0, 1)) : 0;
      C.swing += ((air ? 1 : 0) - C.swing) * Math.min(1, dt * 7);
      C.win += ((S.mode === 'victory' || S.mode === 'title' ? 1 : S.mode === 'arrive' && !C.stepA(S0) ? 0.45 * C.fw : 0) - C.win) * Math.min(1, dt * 0.9);   // 勝った後：引いて空を見る（間）。登場の間は半ばまで戻し、相手が前に来たら構えの画へ
      const far = Math.max(0, Math.min(f.d, 7) - 3);
      // 速さの段（docs/81 §4.2、docs/78 §24）：流速の倍率（R.state.tierSpd 1〜1.75）に連れて、カメラを低く・少し近くへ＝路面の流れ（流速÷目の高さ）が速く見える。画角の広がり（段ごと +1.3°）は present.js。
      //   勝った後・タイトルでは使わない。量は「高さ −0.45m・後ろ −0.3m」（段 4）＝目の高さ 2.7→2.25m で、流れの速さは流速の 1.75 倍にさらに 1.2 倍
      const spdU = (o.off && o.off.spdcam) ? 0 : clamp(((R.state && R.state.tierSpd) || 1) - 1, 0, 0.75) / 0.75 * (1 - C.win); C.spdU = spdU;
      const back = K.camBack + far * K.camBackK + C.swing * 1.0 + C.win * 1.4 - 0.3 * spdU, side = K.camSide + C.swing * 0.9, hgt = K.camH + far * 0.18 - C.swing * 0.4 + C.win * 0.3 - 0.45 * spdU;   // 跳び込み：外へ振り、下げて見上げる。kaze は 0.5m 寄ったが、体の厚みのある人物では頭が画面の上へ出たので 0.5m 引く
      const nb = NOON && !C.ovr ? NOON_CAM.back * (1 - 0.6 * C.win) : 0;
      tp = [P.x - Fx * (back + nb) + Rx * side, hgt, P.z - Fz * (back + nb) + Rz * side];
      const lk = Math.min(f.d, 7) * K.camLook, ls = C.lookSide; tl = [P.x + f.x * lk + Rx * ls, K.camLookY + C.swing * 0.7 + C.win * 1.1, P.z + f.z * lk + Rz * ls];   // 注視点を少し右へ＝主人公は左下、相手は右上（体の厚みのある人物では、真後ろからだと主人公が相手を隠す）
      if (NOON && !C.ovr) { const nk = 1 - 0.6 * C.win; tl[1] += NOON_CAM.look * nk; tfov += NOON_CAM.fov * nk; tp[1] += NOON_CAM.h; }   // ステージ1（昼）：視線を上げ画角を広げて空を広く取る（docs/78 §29）。二人の位置は画の下 2/3 に収まる
      { const TRl = window.RIDE && window.RIDE.terrain, lnA = TRl && TRl.on && TRl.laneAt ? TRl.laneAt(ride.position.z) : null, Ln = C.lnA || (C.lnA = { v: 0 }), E = S.e;   // 横の帯（?lane、docs/137 §8.11）：二人の位置からその都度決める（統括 2026-12-11）。
        //   見る先の横は二人の中点、帯が下なら見る先を下げる。横の差が 3m を越えた分だけ、見る向きに沿ってカメラを引いて上げる。画角は +LANE_FOV まで。
        //   ここ（目標の画）で足すので、この後の「主人公を画の内へ」の守りと向きの速さの上限が、そのまま掛かる
        Ln.v += ((lnA && E && Math.abs(E.z - P.z) < 9 ? 1 : 0) - Ln.v) * Math.min(1, dt * 3); C.stat.laneLn = +Ln.v.toFixed(2);
        if (Ln.v > 1e-3 && E) { const k = Ln.v, mx = (P.x + E.x) / 2; tl[0] += (mx - tl[0]) * k; tl[1] += (lnA && lnA.dy > 0 ? 0.5 : -1) * LANE_LY * k; tp[0] += (P.x - E.x) * LANE_SX * k; tfov += LANE_FOV * k;
          const gap = Math.abs(E.x - P.x), pull = Math.max(0, gap - 3) * 1.1 * k, bx = tp[0] - tl[0], bz = tp[2] - tl[2], bl = Math.hypot(bx, bz) || 1; tp[0] += bx / bl * pull; tp[2] += bz / bl * pull; tp[1] += pull * 0.35 + LANE_UP * k; } }
      const a = S.action; let tn = 0; if (S.mode === 'attack' && a && !a.resolved) tn = Math.pow(clamp((S.gt - a.t0) / Math.max(0.01, a.T - a.t0), 0, 1), 2.2);
      C.ten += (tn - C.ten) * Math.min(1, dt * (tn > C.ten ? 7 : 3));
      tp[0] += Fx * 0.32 * C.ten; tp[2] += Fz * 0.32 * C.ten; tp[1] -= 0.1 * C.ten; tfov -= C.ten * 2.4;
      // 弾き・見切りのスローの間、すこし寄る（オーナーの指示 2026-12-02）：0.7m 寄り、画角 −3°。スローが明けると戻る
      C.slowIn += (((S.rt < S.slowUntil && S.slowScale < 0.5 && !SH.k) ? 1 : 0) - C.slowIn) * Math.min(1, dt * 6); { const si = C.slowIn * (1 - C.swing) * (1 - 0.8 * C.fz);   /* 弾き・一拍・弾かれは下の寄せの画（SHOT）が受け持つ。ここはとどめ・負け・教えのゆっくりだけ */ tp[0] += Fx * 0.7 * si; tp[2] += Fz * 0.7 * si; tp[1] -= 0.15 * si; tfov -= 3 * si; }   // 跳び込みの間は寄らない（頭が画面の上へ出る）
      // 遊びの型の画（docs/92 §6.1）：谷の滑走＝dur＋1.4 秒、後ろ 1.6m・上 1.2m・視線 +1.0m・画角 +5°（1.1 秒で入れ 1.3 秒で抜く）。居合の構え（相手が stalk の間）＝前 0.9m・下 0.22m・画角 −4°（入り 0.55／秒、抜け 3／秒）。
      //   守りの追走（後ろから）＝前 1.1m・横 0.8m・下 0.3m・注視を横 0.15m・画角 +2°：真後ろからだと後ろ 2.6〜3.0m の相手が主人公に重なる。カメラだけ横へずらす（相手の側をずらすと家並みの方を向いた）
      { const M = C.md, rs = M.rest; let r = 0; if (rs) { rs.t += dt; const T = rs.dur + 1.4; r = Math.min(clamp(rs.t / 1.1, 0, 1), clamp((T - rs.t) / 1.3, 0, 1)); r = r * r * (3 - 2 * r); if (rs.t >= T) M.rest = null; }
        const iT = M.iai && S.mode === 'stalk' ? 1 : 0; M.iv += clamp(iT - M.iv, -dt * 3, dt * 0.55); const sT = M.siege && !['victory', 'falling', 'defeat', 'title'].includes(S.mode) ? 1 : 0; M.sv += clamp(sT - M.sv, -dt * 2, dt * 2);
        const fwd = 0.9 * M.iv + 1.1 * M.sv - 1.6 * r, lat = 0.8 * M.sv; tp[0] += Fx * fwd + Rx * lat; tp[2] += Fz * fwd + Rz * lat; tp[1] += 1.2 * r - 0.22 * M.iv - 0.3 * M.sv;
        tl[0] += Rx * 0.15 * M.sv; tl[2] += Rz * 0.15 * M.sv; tl[1] += 1.0 * r; tfov += 5 * r - 4 * M.iv + 2 * M.sv;
        if (rs && rs.look) { const LK = rs.look; tl[1] += (LK.up || 0) * r; tp[1] += (LK.lift || 0) * r; tfov += (LK.fov || 0) * r; tl[0] += Fx * (LK.ahead || 0) * r; tl[2] += Fz * (LK.ahead || 0) * r; }   /* 谷の見上げ（ステージの表の restLook だけ。docs/137 ST7：組 5 の前に月と塔を見せる） */ C.stat.mdMax = Math.max(C.stat.mdMax || 0, r, M.iv, M.sv); }
      // 戦いの既定の画（3 巡目、docs/100 §1.3・docs/78-slice2-log §49.9）。旧 2 巡目（docs/78 §49.7b・§49.7c：二人を結ぶ線から約 50° の横・身長 0.30）は、
      //   道の先が画の外になり（進む向きが画の横）、人物が近すぎて全身の構えが切れた＝オーナーの試遊 1 回目「横すぎる・近すぎる」。物差しを「人物を大きく」から「読める」へ替えた：
      //   見せる順 1 相手の予兆（全身の構え）2 間合い 3 道の先（進む向き）4 かっこよさ。迷ったら見やすさ。
      //   (1) 向き：主人公の斜め後ろ・やや高め。視線の水平の向きは道の向き（相手が前に居れば前、後ろなら後ろ）から 30° 横、見下ろし 21°、画角 52°。
      //       横の側は相手の立つ側（combat.js の S.laneSg＝相手は主人公から道の上で横へ約 1m ずれて立つ）。同じ側から撮ると、二人は画の上で左右に離れる＝重なりはカメラを回さず立ち位置で避ける。
      //   (2) 注視と距離は「状況の円」（C.sit）：主人公・相手・道の先 5m の路面の点が画に入り、主人公の身長が画の高さの 0.24 になる所。入らない時だけ引く（相手が離れた時など）。
      //       多対一では C.sitPts（S を受けて相手の一覧 [{x, z}] を返す関数）を置けば、その点も円に入る。囲み（docs/01 2026-12-07 の 1）では使わない：円に入れるのは番の相手だけ（待ち手は画の端に映れば良い）。
//       囲みでは向きを番の相手の方へ回す（C.gY：道の向きからの相手の角の 0.6 倍、±28° まで、1 秒に 40° まで。下の最後の上限 60°/秒の内）＝交代は通常の画のまま向き直って見せる
      //   (3) 静かに：向きは決めたまま、動くのは注視と距離の平行移動（0.35 秒・引きは 0.3 秒・寄りは 1.0 秒でなじむ）。道の端で置き場が道の外へ出る時だけ、横の角を 30° → 10° へ浅く（1 秒に 20° まで）。
      //       既定の画の向きの回る速さは、下の最後の上限で 1 秒に 60° まで（決めの瞬間・寄せの画は 145°）。
      //   (4) 寄りは一拍（完璧な弾き）だけ：距離を 12% 詰める（角は変えない＝一度に変えるのは一つ）。0.4 秒で戻る（C.pSw）。旧の「低い所から見上げる」は角も高さも変わるので外した
      { const fm = S0 && (!['title', 'intro', 'arrive', 'victory', 'falling', 'defeat'].includes(S.mode) || C.grpOn(S0)) && !C.md.rest && !(o.off && o.off.fightcam);
        if (NOREV && !fm && C.roadSg < 0 && S0 && !C.cine && !C.gl && S.mode !== 'title' && !(o.off && o.off.ebturn)) { C.roadSg = 1; cut = true; C.glideReq = { dur: EB_DUR, orbit: true }; C.ebLast = C.t; C.stat.ebBack = (C.stat.ebBack || 0) + 1; }   /* Q14 (b)：後ろの側へ回り込んだまま戦いが終わったら、切らずに 1 秒かけて前へ回り戻す（前は戦いの画の重みを速く抜き、0.1 秒で 40° 回った） */
        C.fz += ((fm ? 1 : 0) - C.fz) * Math.min(1, dt * (fm ? 2.2 : (C.roadSg < 0 && !(o.off && o.off.rsback)) ? 8 : 2.9)); if (!fm && C.fz < 0.02 && !(o.off && o.off.rsback)) C.roadSg = 0;   /* CM（docs/155）：戦いの外で道の後ろ向きの戦いの画が残ると、前向きの画と混ざって真上近く（50〜67°）になった＝早く抜き、抜けたら向きは次の戦いの始めに決め直す。?off=rsback で前 */ C.heat = Math.max(0, C.heat - dt * 0.05); C.pSw = Math.max(0, C.pSw - dt / 0.4);
        if (C.fz > 1e-3 && S.e) { const vh = C._h && C._h.root, ve = C._e && C._e.root && C._e.root.visible && !C._e.disposed ? C._e.root : null, E = ve ? { x: ve.position.x, z: -ve.position.z } : S.e, Pv = vh ? { x: vh.position.x, z: -vh.position.z } : P;   /* 見えている体の位置（模擬の点より、相手は踏み込みの分だけ前に居る＝shots/sec60/side1） */
          const pw = C.pSw * C.pSw * (3 - 2 * C.pSw), ez = E.z - Pv.z; let w = C.fz * C.fz * (3 - 2 * C.fz);
          if (!C.roadSg) { C.roadSg = NOREV || ez >= -0.3 || (!fm && !(o.off && o.off.rsback)) ? 1 : -1;   /* 戦いの外（抜けていく間）は前向きで決める。戦いに入って相手が後ろなら、下の反転が切って向き直す */ if (C.roadSg < 0 && fm && C.fz < 0.9 && !(o.off && o.off.rsback)) { C.fz = 1; w = 1; cut = true; C.fS = null; C.stat.backCut = (C.stat.backCut || 0) + 1; } }   /* CM（docs/155）：後ろ向きで始まる戦いの画（囲みの組が後ろから来る）は、前向きの画と混ぜずに切って入る（混ぜると真上近く 50〜70°） */ else if (!NOREV && ez * C.roadSg < -1.2 && (fm || (o.off && o.off.rsflip))) { C.roadSg = -C.roadSg; cut = true; C.fS = null; }   // 相手が主人公の後ろへ回った（追い越し・入れ替わり）：道の後ろ向きへ切る。
          //   CM（docs/149）：切るのは戦いの間（fm）だけ。とどめの後は主人公が倒れた相手の 2.3m 先へ抜けるので、戦いの画が抜けていく間（fz 1→0）に相手が後ろ＝反転して切り、継ぎ目の回り込み（C.gl）を消して、
          //   前向きの画と後ろ向きの戦いの画の混ぜへ跳んだ＝主人公の真上から見下ろし 40〜87°（S1〜S6 の組の切り替わりごとに 0.2〜0.5 秒）。?off=rsflip で前
          const lane = S.laneSg || (Math.abs(E.x - Pv.x) > 0.3 ? Math.sign(E.x - Pv.x) : (Pv.x > 0 ? -1 : 1));
          if (!C.sideSg || (S.laneSg && C.sideSg !== S.laneSg && C.fz < 0.5)) { C.sideSg = lane; C.stat.sideSg = lane; }
          const pts = [{ x: Pv.x, z: Pv.z, y0: 0, y1: 1.5, hero: 1 }, { x: E.x, z: E.z, y0: 0, y1: 2.0 + (S0 && S0.hOf ? S0.hOf(E.x) : 0), en: 1 }, { x: Pv.x, z: Pv.z + 5 * C.roadSg, y0: 0, y1: 0 }, { x: Pv.x * 0.5, z: Pv.z + 12 * C.roadSg, y0: 0, y1: 0 }];   // 主人公の身長は頭の骨の上 0.15m（約 1.5m。測り＝C.stats の pH と同じ）。相手の上は 2.0m（振りかぶった得物）。道の先は 5m と 12m の路面の点（12m は道の中ほど寄り）
          const yk = !YV.off && S0 && S0.E && S0.E.yumi && !['intro', 'arrive', 'turn'].includes(S.mode) ? 1 : 0;   // 弓が番の間（囲みの番も。docs/78 §63.5・§64）：主人公の肩越しに弓を撮る＝向きを主人公→弓へ回し（最大 60°）、横の角は 3°、見下ろし 21°→17°、画角 52°→34°、主人公は腰から上だけ収める
          C.yFov = (C.yFov || CAM3.fov) + ((yk ? YV.fov : CAM3.fov) - (C.yFov || CAM3.fov)) * (1 - Math.exp(-dt / 0.5));   // 弓の間の画角へ 0.5 秒でなじませる
          if (yk) { if (!(S0 && S0.G)) pts.splice(2, 2); pts[0].fy0 = YV.hy0; const hE = S0.hOf ? S0.hOf(E.x) : 0; pts[1].y0 = hE; pts[1].y1 = hE + 2.5; }   // 弓の上の端（引き絞りで弓は頭の上 0.6m まで）
          const ezr = ez * (C.roadSg || 1); C.eBehind = NOREV && fm && (C.eBehind ? ezr < -0.6 : ezr < -1.2); C.ebT = C.eBehind ? (C.ebT || 0) + dt : 0;
          if (C.eBehind && C.ebT > EB_TURN && C.t - (C.ebLast ?? -9) > EB_COOL && !C.gl && !(S0 && S0.G && (!EB_G || (C.ebG && C.ebT < EB_GHOLD))) && !(o.off && o.off.ebturn)) { if (S0 && S0.G) C.ebG = true;   /* 囲み：一つの戦いで一度回ったら、今の相手が入れ替わっても回り直さない（今の相手が後ろに 2.5 秒を越えて居続けた時だけ）。回る中心は回り始めの相手の位置で決めて固定（なじみの g.eo） */ /* 旧：囲みでは回らない（今の相手が入れ替わり、回り込みが行き来した） */ C.ebLast = C.t; C.roadSg = -C.roadSg; C.eBehind = false; C.ebT = 0; C.ebK = 0; C.fS = null; cut = true; C.glideReq = { dur: EB_DUR, orbit: true, eb: true }; C.stat.ebTurn = (C.stat.ebTurn || 0) + 1; }   /* Q14 (b)（統括 2026-12-13）：相手が後ろに 0.6 秒を越えて居続けたら、切らずに 1 秒かけて主人公の周りを後ろの側へ回り込み（なじみの orbit、前のコマに映した所から）、道の向きの基準もそちらへ移す。?off=ebturn で回らない */
          C.ebK = (C.ebK || 0) + ((C.eBehind ? 1 : 0) - (C.ebK || 0)) * Math.min(1, dt * 4);   // 相手が主人公の後ろ（道の向きに 1.2m 超で入り、0.6m で抜ける）。道の先の点は C.ebK で主人公の足元へ寄せて消す（切り替えで 0.1 秒に 4.7m 滑った）
          if (S0 && S0.G) pts.splice(2, 2); else if (C.ebK > 1e-3) for (const q of pts.slice(2)) { q.x += (Pv.x - q.x) * C.ebK; q.z += (Pv.z - q.z) * C.ebK; }   // 相手が後ろの時は道の先の点を主人公の足元へ寄せる：前を向いたまま、後ろの相手の更に後ろから二人を撮る（前は道の後ろ向きへ切った＝Q14）
          if (C.sitPts && !(C.ebK > 0.5)) try { for (const q of C.sitPts(S) || []) pts.push({ x: q.x, z: q.z, y0: 0, y1: 2.0, en: 1 }); } catch (er) { /* 一覧が無ければ一対一のまま */ }
          const psi0 = C.roadSg > 0 ? 0 : Math.PI, pitch = CAM3.pitch * DEG, FOV = CAM3.fov, thE = CAM3.th * clamp(1 - (Math.abs(Pv.x) - 2.0) / 2.5 * 0.7, 0.3, 1), TH = [thE, thE - 3, thE - 6, thE - 9, 3].filter((v) => v >= 3),   /* 主人公が道の端（|x|>2m）に居る時は横の角を浅く（端で 0.3 倍）：道の中ほどの側から端の主人公を撮ると、視線が端の家並みへ向き、壁が画を占めた（負けの画の確かめ、lose_probe） */ xl = (C.xLim || 5) - 0.15, fresh = !C.fS || C.fz < 0.02;
          // 番の相手が画の縁へ出かけたら（今の画で横の半画角の 0.7 倍より外）、向き直り（40°/秒 → 最大 120°/秒）と注視のなじみ（0.35 → 0.12 秒）を速める。角の上限 28° は変えない（45° まで広げると、横へ離れた相手を追って主人公が画から出た＝試しの Z_s4 の 6〜9 コマ）＝相手は画から出ない（囲みの第3回、docs/78 §64）
          const eU = (() => { if (!C.init || S.mode === 'turn') return 0;   /* 交代（turn）は今までどおり 40°/秒で向き直して見せる（速めると街の塊が一度に入れ替わり、S4 の 3 人で三角形が 131k になった） */ const lx = C.lx - C.px, lz = C.lz - C.pz, a = Math.atan2(E.x - C.px, E.z - C.pz) - Math.atan2(lx, lz), hf = Math.atan(Math.tan((C.fov || FOV) * DEG / 2) * (camera.aspect || 0.46)); return clamp((Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / hf - 0.7) / 0.3, 0, 1); })(); C.eU = eU; if (eU > 0.5) C.stat.eEdge = (C.stat.eEdge || 0) + 1;
          if (S0 && !S0.G) C.ePullT = eU > 0.3 ? 1.0 : Math.max(0, (C.ePullT || 0) - dt);   // 一対一でも、相手が画の縁に掛かったら 1 秒は相手の方へ向き直す（seed 7 の f5309 の弾き：相手が 3.7m 横で 1 秒構えたまま、縁から胸が出ていた。一対一は向きを道に固定していた）
          // 擦れ違いで突進を避けた後（docs/121 C-6.3 の (2)）：抜けていく相手を一瞬見る（振り向き）。避けた直後、相手は主人公の 4〜5m 横・5m 先へ抜け、画の縁（横 0.03〜0.15）か外に 2 秒居た。
          //   縦長の画は横の半画角が約 12.6° しかなく、主人公と 6m 横の相手を同じ画に収めると、主人公が画の下へ切れた（向きの上限を 60° にした試し v2：主人公の腰が画の下 0.9〜1.07）。
          //   そこでカメラの置き場は動かさず、注視だけを相手の胸へ寄せる（k の miss から 0.3 秒で入れ、1.1 秒まで保ち、1.7 秒で戻す。寄せの量 0.55）。同じ間、画角を 8° 広げ、主人公を画の横に留める幅（下の §49 の手）を半画角の 0.62 → 0.72 倍に緩める（0.92 では主人公の体が画の縁で半分切れた。0.82 では体の外側と縁の間が画の幅の 3% ほどで窮屈＝統括の判定。0.72 では空きが 5.3% まで詰まった。体の外側から縁まで画の幅の 6% 以上を空ける。相手が外れても主人公を優先）＝主人公は画の縁に寄る。?off=jfol で切れる
          C.kzJ = !!(S0 && S0.M && S0.M.type === 'joust');   // 擦れ違いの戦いでは、§68 の崩し切りの手のうち後から足した 5 つ（主人公と相手の幅・後ろの相手での道の点の外し・向きの回りでのなじみの速め・寄せの後の向き直し）を掛けない：掛けると、避けた後に 5m 横・3.5m 後ろへ抜ける相手が画の外へ押し出され、振り向き（C-6）が効かなくなった（S3 種 13：相手が画の内 14/30 → 5/30）
          const jt = C.jfAt != null ? C.t - C.jfAt : 9, jf = !!(S0 && !S0.G && !yk && jt < 1.7 && S0.M && S0.M.type === 'joust' && !(o.off && o.off.jfol)), jw = jf ? clamp(jt / 0.3, 0, 1) * clamp((1.7 - jt) / 0.6, 0, 1) : 0; C.jfW = jw; if (jf) C.stat.jfN = (C.stat.jfN || 0) + 1;
          { const yp = yk || (YV.off && S0 && !S0.G && S0.E && S0.E.yumi) ? 1 : 0, pull = S0 && (S0.G || yp || C.ePullT > 0), ga = pull ? Math.atan2(E.x - Pv.x, E.z - Pv.z) - psi0 : 0, gM = yp ? YV.gMax : 28; let gT = pull ? clamp(Math.atan2(Math.sin(ga), Math.cos(ga)) * (yp ? YV.gk : 0.6), -gM * DEG, gM * DEG) : 0, gR = (40 + 80 * eU) * DEG * dt;
            // CM（docs/155 §11、QA Q10・統括の決め 2026-12-12）：肩越しに相手を見る。一対一で相手が主人公から見て道の向きより 55° より横へ回った時（回り込み・返し・崩した後）は、
            //   越えた分だけカメラの向きを相手の方へ回す（35° 手前まで・最大 75°、1 秒に 150° まで）。道の向きのまま主人公の横から撮ると、主人公が相手へ向いた時に胸がカメラ側へ回った（F1：S1 7.8%・S4 5.0%）。?off=face で前
            C.faceOn = false; C.faceGB = false; const gb = !!(S0 && S0.G && FACE_GB && S.mode !== 'arrive');   /* 入り（arrive：次の相手が後ろから来る間）は掛けない＝掛けると向きの的が 65° を越えて振れ、振りの切り（swingCut）で 4〜6m 跳んだ（J1 の S7 49.8 秒・S1 41.4 秒） */ if (S0 && (!S0.G || !(o.off && o.off.faceg)) && (!C.eBehind || gb) && !yp && !C.kzJ && fm && !(o.off && o.off.face)) {   /* 囲み（S0.G）でも掛ける（相手は今の相手 S0.e）：一対一だけでは、囲みの stalk で正面が 0.8 秒以上続く塊が残った（S1 種 7、37.6〜38.4 秒・42.2〜43.1 秒）。?off=faceg で一対一だけ */ let fa = Math.atan2(E.x - Pv.x, E.z - Pv.z) - psi0; fa = Math.atan2(Math.sin(fa), Math.cos(fa)); if (Math.abs(fa) > FACE_A * DEG && Math.hypot(E.x - Pv.x, E.z - Pv.z) > 0.6) { const ft = Math.sign(fa) * Math.min(Math.abs(fa) - FACE_K * DEG, (gb ? FACE_CAPG : FACE_CAP) * DEG); if (Math.abs(ft) > Math.abs(gT)) { gT = ft; gR = Math.max(gR, (gb && C.eBehind ? FACE_RG : FACE_R) * DEG * dt); C.faceOn = true; C.faceGB = gb && C.eBehind; C.stat.faceN = (C.stat.faceN || 0) + 1; } } else if (Math.abs(C.gY || 0) > 28 * DEG) gR = Math.max(gR, FACE_R * DEG * dt * 0.6); }
            C.gY = (C.gY || 0) + clamp(gT - (C.gY || 0), -gR, gR); C.stat.gYMax = Math.max(C.stat.gYMax || 0, Math.abs(C.gY) / DEG); }   // 弓（yumi）の一対一は 0.9 倍・44° まで（敵の担当）
          // 一対一で、向きを相手の方へ 14° より回した時か、相手が主人公より 1m 先に居ない時（真横・後ろ）は、円から道の先の 2 点を外す（囲みと同じ）。S4 種 1 の f1810：崩されて主人公の右後ろ 1.3m に居る相手と、道の先 12m の点を同じ画に入れようとして、相手が右の縁から出た（向きの引きはまだ掛かっていなかった）。
          //   S4 種 3 の f918（崩し切りの 2 コマ後）：相手が主人公の真横 1.4m に居て、向きは上限の −28°。道の先 12m の点を同じ画に入れようとして距離が上限 14m に着き、収まらず、二人が画の左の端へ寄った（主人公は半分切れ、相手は画の外）。?off=kzroad で切れる
          if (S0 && !S0.G && !yk && pts.length > 3 && !pts[2].hero && (Math.abs(C.gY || 0) > 14 * DEG || (!C.kzJ && (E.z - Pv.z) * C.roadSg < 1.0)) && !(o.off && o.off.kzroad)) { pts.splice(2, 2); C.stat.roadDrop = (C.stat.roadDrop || 0) + 1; }
          // 崩し切りで相手が弾き飛ばされて離れていく間（S4 種 1 の f1810＋25〜40 コマ：相手は 1.5m/秒で横の後ろへ滑り、頭が画の右の縁から出た）は、注視（0.12〜0.35 秒）と距離（0.3 秒）のなじみの遅れの分だけ、相手の 0.4 秒先の位置も円に入れる（先回り）。
          //   見えている体の速さ（0.12 秒でならす）から。1 コマで 1m を越えて跳んだ時（番の入れ替わり）は速さを 0 に戻す。先回りは 1.2m まで、0.2m 未満は入れない。?off=kzroad で切れる（上の道の先の点の外しと一緒に）
          { const ev = C._eV || (C._eV = { x: E.x, z: E.z, vx: 0, vz: 0 }); if (Math.hypot(E.x - ev.x, E.z - ev.z) > 1) { ev.vx = 0; ev.vz = 0; } else if (dt > 0) { const kv = Math.min(1, dt / 0.12); ev.vx += ((E.x - ev.x) / dt - ev.vx) * kv; ev.vz += ((E.z - ev.z) / dt - ev.vz) * kv; } ev.x = E.x; ev.z = E.z;
            const lx = clamp(ev.vx * 0.4, -1.2, 1.2), lz = clamp(ev.vz * 0.4, -1.2, 1.2); if (!yk && Math.hypot(lx, lz) > 0.2 && !(o.off && o.off.kzroad)) { pts.push({ x: E.x + lx, z: E.z + lz, y0: 0, y1: pts[1].y1, en: 1 }); C.stat.eLead = (C.stat.eLead || 0) + 1; } }
          // CM（docs/155）：戦いの外（勝った後・登場。fz が抜けていく間）で相手が主人公の後ろ（1.2m 超）に居る時は、相手の点を円から外す。
          //   入れると、抜けていく戦いの画が後ろの相手を収めようとして前向きの画と混ざり、カメラが主人公の真上近くで 50〜58° 見下ろした（S4 の囲みの組の始まり：次の組が 20m 後ろから来る）。?off=ebehind で前
          if (!fm && !(o.off && o.off.ebehind) && (E.z - Pv.z) * C.roadSg < -1.2) { for (let i = pts.length - 1; i >= 0; i--) if (pts[i].en) pts.splice(i, 1); C.stat.eBehind = (C.stat.eBehind || 0) + 1; }
          const solve = (thd) => C.sit(pts, { yaw: psi0 + C.gY - C.sideSg * (yk && YV.th ? -Math.sign(E.x - Pv.x || 1) * C.sideSg * C.roadSg * YV.th : thd) * DEG * C.roadSg, pitch: yk ? YV.pitch * DEG : pitch, dMax: yk ? YV.dMax : 14, fov: C.yFov, hT: yk ? YV.hT : CAM3.hT, yC: 0.55, yTop: yk ? 0.09 : 0.07, yBot: yk ? YV.yBot : 0.86, mx: 0.07, hwH: (o.off && o.off.kzroad) ? null : C.kzJ ? 0.06 : 0.12, hwE: (o.off && o.off.kzroad) || C.kzJ ? null : 0.06 });   // hwH：主人公の点の横の幅（既定 0.035）。縁の空き 0.07 と合わせて、主人公の軸を画の横 0.19〜0.81 に置く＝下の「主人公を画の横に留める」手（半画角の 0.62 倍）と同じ幅。前は円が 0.105〜0.895 まで許し、留める手が後から向きを回して、相手を縁の外へ押し出していた。hwE：相手の点の横の幅 0.06（相手の軸を 0.13〜0.87 に。0.035 では、物を避ける横の寄せ・向きの回りの遅れの分（画の幅の 0.03〜0.05）だけ縁に掛かった：S4 種 2 の f450 の崩し切り）。docs/78 §68
          let thT = 3, sol = null; for (const a of TH) { const r0 = solve(a), cx = r0.look[0] - r0.dir[0] * r0.D; if (Math.abs(cx) <= xl) { thT = a; sol = r0; break; } }
          if (fresh) C.fS = { th: thT, L: null, D: 0 }; const F = C.fS; F.th += clamp(thT - F.th, -20 * dt, 20 * dt); if (!sol || Math.abs(F.th - thT) > 0.01) sol = solve(F.th);
          // 一対一で二人が収まらない時は主人公を優先（統括の判定、2026-12-09）：相手の点（と先回りの点）を主人公の方へ 0.8・0.6・0.45・0.3 倍に寄せて、収まる所で解く＝主人公は画の内に全部、相手は収まらない分だけ縁の外へ。
          //   S3 種 13 の擦れ違い：避けた 1.7〜2.1 秒後、相手が 8m 横へ退いて距離が上限に着き、主人公が画の左の縁の外（足 0.02、頭 −0.01）へ出ていた（振り向きを切っても同じ）。?off=kzroad で切れる
          if (sol && !sol.fit && S0 && !S0.G && !yk && !(o.off && o.off.kzroad)) { const e0 = pts.map((q) => [q.x, q.z]); for (const k of [0.8, 0.6, 0.45, 0.3]) { for (let i = 1; i < pts.length; i++) if (pts[i].y1 > 0.5) { pts[i].x = Pv.x + (e0[i][0] - Pv.x) * k; pts[i].z = Pv.z + (e0[i][1] - Pv.z) * k; } const r1 = solve(F.th); if (r1.fit || k === 0.3) { sol = r1; break; } } C.stat.heroPri = (C.stat.heroPri || 0) + 1; }
          const ywN = Math.atan2(sol.dir[0], sol.dir[2]); let ywR = 0; if (F.yw != null && dt > 0) { let dy = ywN - F.yw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; ywR = Math.abs(dy) / dt / DEG; } F.yw = ywN; const ywK = (o.off && o.off.kzroad) || C.kzJ ? 1 : 1 + ywR / 8;
          // ↑ 向き（解の dir）はその場で変わるのに、注視と距離はなじみ（0.35 秒）で遅れる＝向きが回る間、カメラは古い注視の周りを回り、カメラに近い相手が画の縁から出た（S4 種 2 の f450 の崩し切り：向きの引きと横の角が 1 秒に 20° 動き、相手が左の縁の外 −0.07 へ）。向きの回りの速さ（°/秒）の 8 分の 1 だけ、注視と距離のなじみを速める。?off=kzroad で切れる
          if (!F.L) { F.L = sol.look.slice(); F.D = sol.D; } else { const kL = 1 - Math.exp(-dt * ywK / (0.35 - 0.23 * (C.eU || 0))), kD = 1 - Math.exp(-dt * ywK / (sol.D > F.D ? 0.3 : 1.0)); for (let i = 0; i < 3; i++) F.L[i] += (sol.look[i] - F.L[i]) * kL; F.D += (sol.D - F.D) * kD; }
          const dir = sol.dir, Dd = F.D * (1 - 0.12 * pw), fp = [F.L[0] - dir[0] * Dd, F.L[1] - dir[1] * Dd, F.L[2] - dir[2] * Dd], fl = [F.L[0] + dir[0] * 4, F.L[1] + dir[1] * 4, F.L[2] + dir[2] * 4];   // 注視は向きの先 4m（近い注視は小さな動きで向きが振れる）
          for (let i = 0; i < 3; i++) { tp[i] += (fp[i] - tp[i]) * w; tl[i] += (fl[i] - tl[i]) * w; } tfov += (C.yFov - tfov) * w;
          if (jw > 0) { const ej = [E.x, 1.1, E.z], hfx = (fv) => Math.tan(Math.atan(Math.tan(fv * DEG / 2) * (camera.aspect || 0.46)));
            // 寄せの量は、主人公の足元の軸が半画角の 0.72 の内（体の外側から縁まで 6% 以上）に残る所まで（統括の判定）：0.55 から 4 段で下げて試す
            for (const kk of [1, 0.75, 0.5, 0.25, 0]) { const ek = 0.55 * jw * jw * (3 - 2 * jw) * kk, lx = tl[0] + (ej[0] - tl[0]) * ek, lz = tl[2] + (ej[2] - tl[2]) * ek, fx = lx - tp[0], fz = lz - tp[2], fl = Math.hypot(fx, fz) || 1, hx = Pv.x - tp[0], hz = Pv.z - tp[2], dd = (hx * fx + hz * fz) / fl, sx = (hx * fz - hz * fx) / fl;
              if (kk === 0 || (dd > 0.6 && Math.abs(sx / dd) <= 0.72 * hfx(tfov + 8 * ek / 0.55))) { tl[0] = lx; tl[1] += (ej[1] - tl[1]) * ek; tl[2] = lz; tfov += 8 * ek / 0.55; if (kk < 1) C.stat.jfCap = (C.stat.jfCap || 0) + 1; break; } } }   // 振り向き（上の擦れ違いの注）
          C.sideW = w; C.dfl = w > 0.9 && pw < 0.01; C.stat.fzN = (C.stat.fzN || 0) + (w > 0.9 ? 1 : 0); C.stat.sitOut = (C.stat.sitOut || 0) + (sol.fit ? 0 : 1); C.stat.thMin = Math.min(C.stat.thMin ?? 30, +F.th.toFixed(1)); } else { C.sideW = 0; C.dfl = false; C.fS = null; } }
      // 迎えの画（統括 2026-12-07 の 2 巡目 4）：旧は寄って来る間も後ろから追うだけで、相手は画の高さの 5〜11%、空が半分（shots/sec60/r2_before の 13〜15・27・39〜41・55〜57 秒目）。
      //   模擬の登場（地続き）は、相手が主人公の後ろから追い越して 7〜8m 先へ出て、4.5m 先で向き直る（intro）。道の先から来るのではない（道の先から来させるのは登場の動きの担当）。
      //   相手が見えて主人公の 4m より先に出た所（arrive・intro）で、主人公の斜め後ろ（2.4m 後ろ・道の中ほどの側へ 1.2m・高さ 1.1m）へ切り、相手だけを望遠で撮る（画角は相手が画の高さの 36% になるように、12〜54°）。
      //   主人公は画の外（カメラから見て 27° 横）。戦いが始まったら（stalk・attack）0.5 秒でいつもの画へなじんで戻る
      { const ve = C._e && C._e.root && C._e.root.visible && !C._e.disposed ? C._e.root : null, vh = C._h && C._h.root, am = S0 && ['arrive', 'intro'].includes(S.mode) && !C.grpOn(S0) && !(DROPCAM && S0.e && (S0.e.hy || 0) > 0.5);   /* 高い所（越屋根・並走の高い屋根）から降りて打つ登場は、望遠へ切らない：登場の直後に降りの一太刀が来るので、弾く瞬間に主人公が画の外に居た（S7 組 8、統括 2026-12-11）。?dropcam=0 で前の形 */
        if (S0 && ve && vh && (am || C.arr)) { const Ex = ve.position.x, Ez = -ve.position.z, Hx = vh.position.x, Hz = -vh.position.z, dx = Ex - Hx, dz = Ez - Hz, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
          if (!C.arr && am && d > 4 && ux * Fx + uz * Fz > 0.5 && !(R.spdUi && R.spdUi.holdCut && R.spdUi.holdCut()) && (C.arrSg = ARRK > 0 ? C.arrSide(Hx, Hz, Ex, Ez, ux, uz) : (-uz * Hx > 0 ? -1 : 1)) && (ARRSEE ? C.arrSee(Hx, Hz, Ex, Ez, ux, uz, C.arrSg) : true)) {   /* 入りの画の置き場から相手が見える時だけ（CM、Q15） */   /* SP（docs/142）：段が上がる拍の寄りの 0.6 秒は、相手の登場の望遠へ切り替えない */ C.arr = { sg: C.arrSg, w: 1 }; cut = true; if (R.seamOn) C.glideReq = { dur: 0.7 }; C.stat.arriveN = (C.stat.arriveN || 0) + 1; }   // 横は道の中ほどの側
          if (C.arr) { if (ARRSEE) { C.arr.hid = C.arrSee(Hx, Hz, Ex, Ez, ux, uz, C.arr.sg) ? 0 : (C.arr.hid || 0) + dt; if (C.arr.hid > 0.12) C.arr.gone = true; }   /* 隠れが 0.12 秒続いたら 0.25 秒で戻す（入りの画は相手が画の中にいる事を保証する。統括 2026-12-13・QA Q15：S7 で遠い屋根の上の相手を向いたまま 2 秒、手前の瓦だけを映した） */
            if (!am || d < 2.5 || C.arr.gone) C.arr.w -= dt / (C.arr.gone || (DROPCAM && S0.e && (S0.e.hy || 0) > 0.5) ? 0.25 : 0.5); if (C.arr.w <= 0) C.arr = null; else { const sg = C.arr.sg, eh = ARRSEE ? C.arrEh() : 0, A = C.arrPos(Hx, Hz, Ex, Ez, ux, uz, sg), ap = [A[0], 1.1, A[1]], al = [Ex, 1.05 + eh, Ez];   /* 見る先は相手の足元の高さに合わせる（屋根の上の相手） */   /* 1.4m 後ろ・0.8m 横では、なびく襟巻きと刀が画の縁に入った（r2_a2 の 16・28・46 秒目） */
            const af = A[2], aw = C.arr.w, ww = aw * aw * (3 - 2 * aw);
            for (let i = 0; i < 3; i++) { tp[i] += (ap[i] - tp[i]) * ww; tl[i] += (al[i] - tl[i]) * ww; } tfov += (af - tfov) * ww; } } } else C.arr = null; C.arrW = C.arr ? C.arr.w : 0; }
      // 負けの画（死の画。docs/100 §5.2 の 1・統括の依頼 2026-12-07）：負けた瞬間（combat の mode 'defeat'。二人と街は 0.2 倍で約 1.5 秒）から切らずに 1 本の画を続ける。
      //   旧は戦いの画の重みが抜けて後ろの画へなじみ、0〜0.25 秒で別の角度へ振れた＝決めた一太刀の見え方が毎回違った。
      //   形：負けた瞬間のカメラの向き（戦いの既定の画）をそのまま元にし、1.5 秒かけて 15% 引き、見下ろしを 21° → 13° へ低くする（ゆっくり。0.2 倍の動きに合わせる）。
      //   画に収める物は状況の円（C.sit）で：決めた相手（得物の上 2.0m まで）・主人公・投げ出される先（present.js の落車が決めた向きと距離＝C.loseAim）。
      //   横の向きは入りで 1 度だけ選ぶ：相手の体が主人公に重なる（画の横で 0.16 より近い）時だけ、重ならない側へ最大 16° 回す（1.5 秒かけて）
      { const dm = S0 && S.mode === 'defeat' && !C.cine; if (!dm) C.ls = null;
        if (dm) { const vh = C._h && C._h.root, ve = C._e && C._e.root && C._e.root.visible && !C._e.disposed ? C._e.root : null;
          if (!C.ls) { const dx = C.lx - C.px, dy = C.ly - C.py, dz = C.lz - C.pz, hz = Math.hypot(dx, dz) || 1; C.ls = { t: 0, yaw: Math.atan2(dx, dz), pit: clamp(Math.atan2(-dy, hz), 8 * DEG, 40 * DEG), p0: [C.px, C.py, C.pz], l0: [C.lx, C.ly, C.lz], dyaw: 0, F: null }; C.stat.loseN = (C.stat.loseN || 0) + 1; C.loseAim = null;
            if (vh && ve) { const sep = (yw) => { const r = [Math.cos(yw), -Math.sin(yw)], hx = vh.position.x, hzz = -vh.position.z, ex = ve.position.x, ezz = -ve.position.z, f = [Math.sin(yw), Math.cos(yw)], dh = Math.max(0.5, (hx - C.px) * f[0] + (hzz - C.pz) * f[1]), de = Math.max(0.5, (ex - C.px) * f[0] + (ezz - C.pz) * f[1]); return ((ex - C.px) * r[0] + (ezz - C.pz) * r[1]) / de - ((hx - C.px) * r[0] + (hzz - C.pz) * r[1]) / dh; };
              const s0 = sep(C.ls.yaw), tw = Math.tan(26 * DEG) * (camera.aspect || 0.46); if (Math.abs(s0) / tw * 0.5 < 0.16) { const a = sep(C.ls.yaw + 16 * DEG), b = sep(C.ls.yaw - 16 * DEG); C.ls.dyaw = (Math.abs(a) >= Math.abs(b) ? 1 : -1) * 16 * DEG; } } }
          const L = C.ls; L.t += dt; const u = clamp(L.t / 1.5, 0, 1), e = u * u * (3 - 2 * u);
          if (vh) { const hx = vh.position.x, hzz = -vh.position.z, pts = [{ x: hx, z: hzz, y0: 0, y1: 1.5, hero: 1 }];
            if (ve) pts.push({ x: ve.position.x, z: -ve.position.z, y0: 0, y1: 2.0 });
            const A = C.loseAim; if (A) pts.push({ x: A.x + A.dx * A.dist, z: -(A.z + A.dz * A.dist), y0: 0, y1: 0.6 });   // 投げ出される先（乗り物の座標 → 模擬）
            const pit = L.pit + (13 * DEG - L.pit) * e, sol = C.sit(pts, { yaw: L.yaw + L.dyaw * e, pitch: pit, fov: 52, hT: 0.2, yC: 0.56, yTop: 0.08, yBot: 0.86, mx: 0.08, dMin: 4.5, dMax: 13 });
            if (!L.F) L.F = { L: sol.look.slice(), D: sol.D }; else { const k = 1 - Math.exp(-dt / 0.25); for (let i = 0; i < 3; i++) L.F.L[i] += (sol.look[i] - L.F.L[i]) * k; L.F.D += (sol.D - L.F.D) * k; }
            const D = L.F.D * (1 + 0.15 * e), d = sol.dir, fp = [L.F.L[0] - d[0] * D, L.F.L[1] - d[1] * D, L.F.L[2] - d[2] * D], fl = [L.F.L[0] + d[0] * 4, L.F.L[1] + d[1] * 4, L.F.L[2] + d[2] * 4];
            const w = clamp(L.t / 0.35, 0, 1), ww = w * w * (3 - 2 * w);   // 入りは今のカメラから 0.35 秒でなじむ（切らない）
            for (let i = 0; i < 3; i++) { tp[i] = L.p0[i] + (fp[i] - L.p0[i]) * ww; tl[i] = L.l0[i] + (fl[i] - L.l0[i]) * ww; } tfov = C.fov + (52 - C.fov) * ww; } } }
      // 道を横に見ない（docs/78 §49、docs/89 C-2）：躱しが続いて二人の軸が道の横を向くと、旧はカメラも横を向き、家の裏の白い地面（世界の端）と軒の下を映した。
      //   視線の水平の向き（カメラ → 注視）を、道の向き（前 0° か後ろ 180°）から ±C.yawLim（35°）までにする。超えた分は、カメラと注視を二人の中点のまわりに回して戻す（二人は画面の中に残り、並びが斜めになる）。
      //   回した後、二人（足元）が画面の横の縁（横の半画角の 86%）から出るなら、視線に沿って後ろへ引き、引いた分の 1/4 上げる（最大 5m）。どちらも 0.25 秒ほどでなじませる
      if (S0 && !['title', 'intro', 'arrive', 'victory', 'falling', 'defeat'].includes(S.mode)) { const E = S.e, vx = tl[0] - tp[0], vz = tl[2] - tp[2], psi = Math.atan2(vx, vz), base = Math.abs(wr(psi)) > Math.PI / 2 ? Math.PI : 0, rel = wr(psi - base);
        const fixT = (clamp(rel, -C.yawLim, C.yawLim) - rel) * (1 - (C.sideW || 0));   /* 打ち合いの横からの画（戦いの画 (a)）の間は外す */ C.yawFix += (fixT - C.yawFix) * (C.init ? Math.min(1, dt * 4) : 1);   /* 切った直後（寄せの画の終わり・段替わり）は、なじませずに直に効かせる。旧は寄せの画の前の値からなじみ、0.4 秒ほど店先の壁を映した（fin_b2 k01_02.8〜3.1） */
        if (Math.abs(C.yawFix) > 1e-4) { const Mx = (P.x + E.x) / 2, Mz = (P.z + E.z) / 2, rt = (q) => { const r = C.rotF({ x: q[0] - Mx, z: q[2] - Mz }, C.yawFix / DEG); q[0] = Mx + r.x; q[2] = Mz + r.z; }; rt(tp); rt(tl); }
        const ux = tl[0] - tp[0], uz = tl[2] - tp[2], ul = Math.hypot(ux, uz) || 1, hf = Math.atan(Math.tan(tfov * DEG / 2) * (camera.aspect || 0.46)) * 0.86;
        const over = (ext) => { let m = 0; for (const q of [P, E]) { const qx = q.x - (tp[0] - ux / ul * ext), qz = q.z - (tp[2] - uz / ul * ext), a = Math.abs(Math.atan2(qx * uz / ul - qz * ux / ul, qx * ux / ul + qz * uz / ul)); m = Math.max(m, a - hf); } return m; };
        let ext = 0; if (over(0) > 0 && (C.sideW || 0) < 0.5) {   /* 戦いの既定の画（3 巡目）の間は外す：状況の円が二人を画に入れている。掛けると 3m 引いて上がり、負けの画の入りで跳んだ */ let bo = over(0); for (let k = 0.5; k <= 3; k += 0.5) { const v = over(k); if (v < bo - 0.005) { bo = v; ext = k; } if (v <= 0) break; } }   /* 後ろに居る相手（回り込みの途中）など、引いても入らない時は 3m まで、良くなる所まで */
        C.ext += (ext - C.ext) * (C.init ? Math.min(1, dt * (ext > C.ext ? 5 : 1.6)) : 1); if (C.ext > 1e-3) { tp[0] -= ux / ul * C.ext; tp[2] -= uz / ul * C.ext; tp[1] += C.ext * 0.25; }
        C.stat.yawFixN = (C.stat.yawFixN || 0) + (Math.abs(fixT) > 0.01 ? 1 : 0); C.stat.extMax = Math.max(C.stat.extMax || 0, +C.ext.toFixed(2)); } else { C.ext = 0; C.yawFix = 0; }
      // 道の外へ出ない（家・電柱の内側に留める）。留めたぶん上げて、主人公の頭越しに見る
      C._F = [Fx, Fz, Rx, Rz];
      // CM（docs/155、QA の S4 660 秒）：戦いの外（道中・勝った後）で主人公が道の端（|x|>2.5m、歩道 4.5m まで）に居る時は、見る先とカメラを道の中ほどへ寄せる。
      //   前は主人公の真後ろから道に沿って見るので、道の端の建物の面がカメラの脇 1〜2m を斜めに流れ、画の片側が手前の壁になった（main でも同じ：片側 3/4 が壁のコマ 9.7%）。?off=edgelook で前
      { const ew = 1 - (C.sideW || 0), ex = P.x - clamp(P.x, -2.5, 2.5); if (ew > 0.01 && Math.abs(ex) > 0.01 && !(o.off && o.off.edgelook)) { tl[0] -= ex * 1.2 * ew; tp[0] -= ex * 0.6 * ew; } }
      const ox = tp[0]; tp[0] = clamp(tp[0], -C.xLim, C.xLim); const cl = Math.abs(ox - tp[0]); if (cl > 0.01) { tp[1] += cl * 0.45; C.stat.clampN++; }
      // 物に入らない・物越しに撮らない（docs/78 §49、C-1 の戻り・C-3）：道に張り出した樹冠・袖看板・柱・踏切など。カメラの置き場と、カメラ → 二人の胸の線を、今と 0.3 秒先（街が流れて来る所）で当たり表に引く。
      //   当たる時は、まず道の中ほどへ寄せ（0.6／1.2／1.8m）、それでもだめなら主人公の側へ寄る（0.8／0.62 倍）。入りは 0.12 秒・戻りは 0.5 秒でなじむ（電柱が過ぎるたびに揺れない）
      if (S0 && (occSync(), OCC.ok)) { const E = S.e, vx0 = tl[0] - tp[0], vz0 = tl[2] - tp[2], vl0 = Math.hypot(vx0, vz0) || 1, bad = (x, y, z) => { for (const tau of [0, 0.3]) { if (OCC.inside(x, y, z, tau, 0.3)) return true; for (const q of [P, E]) if (OCC.seg(x, y, z, q.x, 1.15, q.z, tau, 0.5) < 2) return true;
          for (const a of [-0.2, 0.2]) { const r = C.rotF({ x: vx0 / vl0, z: vz0 / vl0 }, a / DEG); if (OCC.seg(x, y, z, x + r.x * 2.2, y - 0.7, z + r.z * 2.2, tau, 0) < 2) return true; } } return false; };   /* 画の下の左右の手前 2.2m（葉・看板が画の隅を覆う）も見る */
        let ax = 0, ak = 1; if (bad(tp[0], tp[1], tp[2])) { let done = false; const sg = tp[0] > 0 ? -1 : 1;
          for (const m of [0.6, 1.2, 1.8]) if (!bad(tp[0] + sg * m, tp[1], tp[2])) { ax = sg * m; done = true; break; }
          const dfz = (C.sideW || 0) > 0.5;   /* 戦いの既定の画（3 巡目）の間は、主人公へ寄る逃げを 0.9 倍までに（道の端で 0.62 倍まで寄り、主人公が画の下の縁で切れた。置き場は道の上なので、家の中へは入らない） */
          if (!done) for (const k of (dfz ? [0.9] : [0.8, 0.62])) { const x = P.x + (tp[0] - P.x) * k, z = P.z + (tp[2] - P.z) * k; if (!bad(x, tp[1], z)) { ak = k; done = true; break; } }
          if (!done) ak = dfz ? 1 : 0.62; C.stat.armN = (C.stat.armN || 0) + 1; }
        const ai = C.init ? 1 : 0; C.armX += (ax - C.armX) * (ai ? Math.min(1, dt * (Math.abs(ax) > Math.abs(C.armX) ? 8 : 2)) : 1); C.armK += (ak - C.armK) * (ai ? Math.min(1, dt * (ak < C.armK ? 8 : 2)) : 1);
        const ox0 = tp[0], oz0 = tp[2]; tp[0] = P.x + (tp[0] + C.armX - P.x) * C.armK; tp[2] = P.z + (tp[2] - P.z) * C.armK;
        // 寄せた分だけ向きを直す（戦いの既定の画の間）：二人の中ほどが、寄せる前と同じ画の横の位置に来るように注視を回す。置き場だけを横へ動かすと、注視（9m 先）より近い二人が画の横へずれた
        //   （S4 種 1 の f1810 の崩し切り：1.1m の寄せの間、直しなしでは切れるコマが 14、直すと 9。これだけでは 0 にならない）。?off=kzroad・?off=armaim で切れる
        if ((C.sideW || 0) > 0.5 && E && !C.kzJ && !(o.off && (o.off.kzroad || o.off.armaim)) && Math.hypot(tp[0] - ox0, tp[2] - oz0) > 0.01) { const mx = (P.x + E.x) / 2, mz = (P.z + E.z) / 2, a0 = Math.atan2(mx - ox0, mz - oz0) - Math.atan2(tl[0] - ox0, tl[2] - oz0), dl = Math.hypot(tl[0] - tp[0], tl[2] - tp[2]), la = Math.atan2(mx - tp[0], mz - tp[2]) - a0;
          if (Math.hypot(mx - tp[0], mz - tp[2]) > 1.5) { tl[0] = tp[0] + Math.sin(la) * dl; tl[2] = tp[2] + Math.cos(la) * dl; C.stat.armAim = (C.stat.armAim || 0) + 1; } } }
    }
    if (S0 && S0.camCutN !== C.cutN) { if (C.cutN !== undefined && S0.camCutN) { C.init = false; C.stat.cuts++; } C.cutN = S0.camCutN; }   // 模擬が向きを切った（180° の入れ替わり）＝位置もなじませずに切る
    // 向きの大きな回りは切る（§49 の戻り）：段替わりの後、模擬の向き（camYaw）が 0.5 秒で 110° 回る。なじみでは、カメラが主人公の頭の上を弦のように横切り、主人公が画の下の隅で切れて店先だけが映った（v12_b2 k01_02.8〜3.0）。
    //   遊びの画で、置きたい視線の水平の向きと今の向きが 65° を超えて離れ、カメラが主人公から 2.2m より近くを通りそうな時は、なじませずに切る（0.35 秒に 1 回まで）
    if (C.init && !cut && !C.cine && S0 && !['title', 'intro'].includes(S.mode) && C.t - (C.cutAt || -9) > 0.35) { const ax = tl[0] - tp[0], az = tl[2] - tp[2], bx = C.lx - C.px, bz = C.lz - C.pz, d = Math.atan2(ax * bz - az * bx, ax * bx + az * bz);
      const mx = (C.px + tp[0]) / 2 - P.x, mz = (C.pz + tp[2]) / 2 - P.z; if (Math.abs(d) > 65 * DEG && Math.hypot(mx, mz) < 2.2) { cut = true; C.cutAt = C.t; C.stat.swingCut = (C.stat.swingCut || 0) + 1; } }
    // SP（docs/142 §12）：戦いの画にも速さの段の差（段 4 で画角 +4°・高さ −0.15m。弾きの読みを守る上限。統括の可）。?spd=0 では 0
    { const st = R.state || {}, live = !!R.spdOn && !!S0 && !C.cine && !['title', 'intro', 'arrive', 'victory', 'falling', 'defeat'].includes(S.mode), ts = live ? clamp(((st.tierSpd || 1) - 1) / 0.92, 0, 1) : 0;
      C.spdT = (C.spdT || 0) + (ts - (C.spdT || 0)) * Math.min(1, dt * 2); if (C.spdT > 1e-4) { tfov += 4 * C.spdT; tp[1] -= 0.15 * C.spdT; } }
    // CM（docs/155 §15、QA 第 23 巡の「発散を戻した」）：主人公が一度に遠くへ移った時（飆の「もう一度」で道の始めへ戻る）、前の所から始まるなじみ（C.gl・C.glideReq）を捨てて切る。
    //   残すと、なじみが 390m 先の前のカメラから始まり、下の発散の戻しに掛かった（t 811、intro、P 0,0・なじみの始め z 390）。ふだんの画は主人公から 20m 未満。?off=gltele で前
    if (!(C.cine && C.cine.free) && !(o.off && o.off.gltele)) { const ga = C.gl && C.gl.a; if ((ga && Math.hypot(ga[0] - P.x, ga[2] - P.z) > 60) || ((C.gl || C.glideReq) && Math.hypot(C.px - P.x, C.pz - P.z) > 60)) { C.gl = null; C.glideReq = null; cut = true; C.init = false; C.stat.glTele = (C.stat.glTele || 0) + 1; } }
    const snap = !C.init || cut;
    // 継ぎ目なく（P2、docs/128）：切る所で、前のコマの画（滑っている途中ならその画）から新しい画へ、カメラを動かしてつなぐ。orbit は主人公の周りを回る（視線は主人公を通す＝塀や壁を映さない）
    if (C.glideReq) { if (snap && C.bo) C.gl = { a: C.gl ? C.bo.slice() : (o.off && o.off.glbo) ? [C.px, C.py, C.pz, C.lx, C.ly, C.lz, C.fov] : C.shown(), t: 0,   /* なじみは前のコマに実際に映した所から（CM、Q14）：前は戦いの画の内の値（C.px…）から始めた。SP の速さの寄り（sk_speed.js の lag、cam.js の後でカメラを視線の向きへ動かす）は相手の登場の望遠・寄せの画へ入るコマで 0 に戻るので、入りの 1 コマ目に 5m 跳んだ（S1 17.9 秒・S7 97 秒）。?off=glbo で前 */ dur: C.glideReq.dur, orbit: !!C.glideReq.orbit, eb: !!C.glideReq.eb }; if (C.gl && C.gl.orbit && R.audio && R.audio.sfx) try { R.audio.sfx('whoosh'); } catch (er) { /* 無音でも進む */ } C.glideReq = null; }   /* 「次へ」の区切りは音で付ける（画は切らない。統括 2026-12-09） */ else if (snap) C.gl = null;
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
    // 主人公を画の横から出さない（遊びの画だけ。§49）：相手が主人公を追い越す時（段替わりの後のボスなど）、模擬の向き（camYaw）が 0.5 秒で 110° 回り、なじみの遅れと上の向きの速さの上限（酔いの配慮）で
    //   主人公が画の左へ出て、店先だけが 0.4 秒映った（fin_b2・v9_b2 の k01_02.8〜3.1）。上限の後で、主人公が横の半画角の 62% の内（画の横 19〜81%）に入るまで注視を主人公の側へ回す（80% では段替わりの直後に画の端へ寄るコマが 0.2 秒残った。この分だけは上限を越える。回した向きが次のコマの元になる）
    //   測りは注視の向きの画面で行う（足元と頭の 2 点）。水平の角だけの測りでは、高く近いカメラ（見下ろし）で頭が足より外へ開いて画の 16% に出た（v11_b2 k01_02.8）。足が画の下 8% より下なら視線を下げる（頭が上 6% を越えない範囲）
    if (!C.cine && S0 && !['title', 'intro'].includes(S.mode) && !(C.arrW > 0.3)) { const tH = Math.tan(C.fov * DEG / 2), tW = tH * (camera.aspect || 0.46), limX = tW * (0.62 + 0.1 * (C.jfW || 0)); let room = 110 * DEG * dt;   /* 上限の上に足せる回りは 1 秒に 110° まで（酔いの配慮。上限なしでは通しの最大が 393°/秒になった。大きな回りは下の「切る」が受け持つ） */
      for (let it = 0; it < 3; it++) { const dx = C.lx - C.px, dy = C.ly - C.py, dz = C.lz - C.pz, L = Math.hypot(dx, dy, dz) || 1, Fx = dx / L, Fy = dy / L, Fz = dz / L, rl = Math.hypot(Fz, Fx) || 1, Rx = -Fz / rl, Rz = Fx / rl, Ux = -Fy * Fx, Uy = Fx * Fx + Fz * Fz, Uz = -Fy * Fz, ul = Math.hypot(Ux, Uy, Uz) || 1;
        const sc = (h) => { const qx = P.x - C.px, qy = h - C.py, qz = P.z - C.pz, d = qx * Fx + qy * Fy + qz * Fz; return d < 0.6 ? null : [(qx * Rx + qz * Rz) / d, (qx * Ux + qy * Uy + qz * Uz) / ul / d]; };
        const ft = sc(0.05), hd = sc(1.6); if (!ft || !hd || Math.hypot(P.x - C.px, P.z - C.pz) < 0.8) break; const ox = Math.abs(ft[0]) > Math.abs(hd[0]) ? ft[0] : hd[0]; let done = true;
        if (Math.abs(ox) > limX) { const ra = Math.min(room, (Math.atan(Math.abs(ox)) - Math.atan(limX)) * 1.05); room -= ra; const r = ra * Math.sign(ox), cs = Math.cos(r), sn = Math.sin(r); C.lx = C.px + dx * cs - dz * sn; C.lz = C.pz + dx * sn + dz * cs; C.stat.keepN = (C.stat.keepN || 0) + 1; done = false; }
        else if (ft[1] < -tH * 0.84 && hd[1] < tH * 0.88) { const dp = Math.min(room, Math.atan(-ft[1]) - Math.atan(tH * 0.84), Math.atan(tH * 0.88) - Math.atan(hd[1])); room -= dp; const hz = Math.hypot(dx, dz), pt = Math.atan2(dy, hz) - dp; C.ly = C.py + Math.tan(pt) * hz; C.stat.keepV = (C.stat.keepV || 0) + 1; done = false; }
        C.dir.set(C.lx - C.px, C.ly - C.py, C.lz - C.pz).normalize(); if (done || room <= 1e-5) break; } }
    { const F4 = C._F || [0, 1, 1, 0]; if (C.cine) C.shotClear(); shotStep(dt, S, F4[0], F4[1], F4[2], F4[3]); }
    let OPx = C.px, OPy = C.py, OPz = C.pz, OLx = C.lx, OLy = C.ly, OLz = C.lz, OF = C.fov;
    if (C.gl) { const g = C.gl, a = g.a; g.t += rdt; const x = clamp(g.t / g.dur, 0, 1), u = 0.5 - 0.5 * Math.cos(Math.PI * x);
      if (C.cine && C.cine.close) C.gl = null;
      else if (g.eb && !(o.off && o.off.ebmid)) {   // Q14 (b) の回り込み（統括 2026-12-13 の直し）：主人公と相手の中点の周りを回り、注視はその中点。半径は道の内（|x| ≤ 留め − 0.6m）。回る側は中ほどのカメラが道の中ほどに来る向き。中ほどで 1.2m 上げて見下ろす（壁を正面に撮らない）。?off=ebmid で前の回り込み
        const Ee = S.e || P; if (!g.eo) g.eo = [Ee.x - P.x, Ee.z - P.z]; const Mx = P.x + g.eo[0] / 2, Mz = P.z + g.eo[1] / 2, xl = Math.min(C.xLim - 0.6, EDGE_X + (C.xLim + 0.4 - EDGE_X) * (C.sideW || 0) - 0.1),   /* 道の内：なじみの後に掛かる留め（戦いの重みで 3.4〜5.3m）の内に収める（外のまま終わると、終わりのコマで留めへ 3.4m 跳んだ＝J1 の S7 囲みの入り） */ ra = Math.hypot(a[0] - Mx, a[2] - Mz), rb = Math.hypot(OPx - Mx, OPz - Mz), aa = Math.atan2(a[0] - Mx, a[2] - Mz), ab = Math.atan2(OPx - Mx, OPz - Mz);
        if (g.da === undefined) { let da = ab - aa; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const alt = da - Math.sign(da || 1) * 2 * Math.PI, r0 = (ra + rb) / 2, mx = (d) => Math.abs(Mx + Math.sin(aa + d / 2) * r0);
          const back = (d) => { const an2 = aa + d / 2, sn2 = Math.sin(an2); let r2 = r0; if (Math.abs(sn2) > 1e-3) { const l2 = (Math.sign(sn2) * xl - Mx) / sn2; if (l2 > 0) r2 = Math.max(Math.min(r0, l2), Math.min(r0, 2.5)); } const cx = Mx + sn2 * r2, cz = Mz + Math.cos(an2) * r2, cy = (a[1] + OPy) / 2 + EB_UP, vx = Mx - cx, vz = Mz - cz, vl = Math.hypot(vx, vz) || 1; let hit = 0;
            for (const ty of [1.5, 3, 4.5]) if (OCC.seg(cx, cy, cz, Mx + vx / vl * 6, ty, Mz + vz / vl * 6, 0, 0) < 2) hit++; return hit; };   // 中ほどの置き場から中点の 6m 奥までの物（店の面）
          if (OCC.ok && !(o.off && o.off.ebside)) { const hd = back(da), ha = back(alt); g.da = hd !== ha ? (hd < ha ? da : alt) : (mx(alt) < mx(da) ? alt : da); C.stat.ebSide = [hd, ha]; } else g.da = mx(alt) < mx(da) ? alt : da; }
        { let dn = ab - aa; while (dn - g.da > Math.PI) dn -= 2 * Math.PI; while (dn - g.da < -Math.PI) dn += 2 * Math.PI; g.da = dn; }   /* 回る向き（側）は回り始めに決めて固定し、回る角は毎コマ今の行き先まで取り直す（固定のままでは、主人公と行き先が動いた分だけ終わりのコマで 3〜5m 跳んだ） */
        const an = aa + g.da * u, m = 4 * u * (1 - u), sn = Math.sin(an); const r0 = ra + (rb - ra) * u; let rT = r0; if (Math.abs(sn) > 1e-3) { const lim = (Math.sign(sn) * xl - Mx) / sn; if (lim > 0) rT = Math.max(Math.min(r0, lim), Math.min(r0, 2.5)); }
        g.rC = g.rC === undefined ? r0 : g.rC + (rT - g.rC) * Math.min(1, rdt / 0.1);   /* 始めは縮めない半径から（縮めた半径から始めると 1 コマ目に 1〜3m 寄った） */ const rf = clamp((x - 0.8) / 0.2, 0, 1), rr = g.rC + (r0 - g.rC) * rf * rf * (3 - 2 * rf);   /* 道の内への縮めは 0.1 秒でなじませ、終わりの 20% で外す（そのコマで縮めると 1 コマ 1.5m、残したまま終わると終わりのコマで 5m 跳んだ＝J1 の S7） */
        const mp = clamp(m * EB_PL, 0, 1), mh = mp * mp * (3 - 2 * mp);   /* 上げは早く上がって中ほどで留まる（台形。中ほどだけの山では、回り始めの斜めの向きで店の面が画の上 1/4 より下へ入った） */ OPx = Mx + sn * rr; OPz = Mz + Math.cos(an) * rr; const yb = a[1] + (OPy - a[1]) * u;
        if (g.kMax === undefined) { g.kMax = 1; if (OCC.ok && !(o.off && o.off.ebocc)) {   /* 上げの上限は回り始めに、回る道筋の 11 点で一度だけ決める（物の中・下＝高架の床と欄干に入る点があれば下げる。S4：高架の上 11m から撮り、欄干が画の下を塞いだ＝QA 17 巡。コマごとに下げると 1 コマで 6m 落ちた） */
          const yT = OPy, ok = (k) => { for (let s2 = 0; s2 <= 10; s2++) { const uu = s2 / 10, ee = 0.5 - 0.5 * Math.cos(Math.PI * uu), m2 = 4 * ee * (1 - ee), mp2 = clamp(m2 * EB_PL, 0, 1), mh2 = mp2 * mp2 * (3 - 2 * mp2), an2 = aa + g.da * ee, r2 = ra + (rb - ra) * ee, x2 = Mx + Math.sin(an2) * r2, z2 = Mz + Math.cos(an2) * r2, y0 = a[1] + (yT - a[1]) * ee, y2 = y0 + mh2 * EB_UP * k;
              if (mh2 < 0.05) continue; if (OCC.at(x2, y2, z2, 0, 0.3) || OCC.seg(x2, y0, z2, x2, y2 + 0.3, z2, 0, 0) <= 1 || OCC.seg(x2, y2, z2, Mx, 1.0, Mz, 0, 0.3) <= 1) return false; } return true; };
          g.kMax = 0; for (const k of [1, 0.75, 0.5, 0.25]) if (ok(k)) { g.kMax = k; break; } C.stat.ebKmax = g.kMax; } }
        OPy = yb + mh * EB_UP * g.kMax; g.yb = yb;   // 上げの無い高さ（見下ろしの上限の下げの割合の基準）
        const sm = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, k1 = sm(x / 0.15), k2 = sm((x - 0.85) / 0.15), lx0 = a[3] + (Mx - a[3]) * k1, ly0 = a[4] + (0.9 - a[4]) * k1, lz0 = a[5] + (Mz - a[5]) * k1;   /* 注視は中点に留める（入りと抜けの 15% だけなじませる） */ OLx = lx0 + (OLx - lx0) * k2; OLy = ly0 + (OLy - ly0) * k2; OLz = lz0 + (OLz - lz0) * k2; OF = a[6] + (OF - a[6]) * u + m * EB_FOV; C.stat.ebOrb = (C.stat.ebOrb || 0) + 1;
        // CM（統括 2026-12-13、docs/155 §16）：振りの中ほどで道の端の留めが半径を 2.6〜2.8m まで縮めると、中点を見たまま主人公（中点から約 1.2m）が画の横の外へ出た（S4 種 23 の 40.1〜40.2 秒：腰が画の横 −1.4）。
        //   主人公の足元が画の横の半分の 0.7 倍を越える時は、越えた分だけ注視を主人公の側へ水平に回す（主人公を優先）。?off=ebhero で前
        if (!(o.off && o.off.ebhero)) { const hx = P.x - OPx, hz = P.z - OPz, lx = OLx - OPx, lz = OLz - OPz, hl = Math.hypot(hx, hz), ll = Math.hypot(lx, lz);
          if (hl > 0.8 && ll > 0.1) { let d = Math.atan2(hx, hz) - Math.atan2(lx, lz); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const hf = Math.atan(Math.tan(OF * DEG / 2) * (camera.aspect || 0.46)) * 0.7;
            if (Math.abs(d) > hf) { const na = Math.atan2(lx, lz) + d - Math.sign(d) * hf; OLx = OPx + Math.sin(na) * ll; OLz = OPz + Math.cos(na) * ll; C.stat.ebHero = (C.stat.ebHero || 0) + 1; } } } }
      else if (g.orbit) { const hy = 1.0, ra = Math.hypot(a[0] - P.x, a[2] - P.z), rb = Math.hypot(OPx - P.x, OPz - P.z), aa = Math.atan2(a[0] - P.x, a[2] - P.z), ab = Math.atan2(OPx - P.x, OPz - P.z); let da = ab - aa; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        if (g.da === undefined) { if (Math.abs(da) > 1.6 && Math.abs(P.x) > 0.3) { const alt = da - Math.sign(da) * 2 * Math.PI, mx = (d) => Math.sin(aa + d / 2); if (mx(da) * P.x < 0 && mx(alt) * P.x > 0) da = alt; } }   // 半周近く回る時は、中ほどのカメラが主人公より道の端の側に来る向きを選ぶ（道の向こう＝遠い側を見る）
        else { while (da - g.da > Math.PI) da -= 2 * Math.PI; while (da - g.da < -Math.PI) da += 2 * Math.PI; }   // 向きは最初に決めた側から跳ばない
        g.da = da;
        // 中ほど（m＝1）では高く上がって少し引き、視線は主人公より少し先の道へ（主人公と道の先が画に入る＝店先だけの画にしない）。docs/128 §6
        const an = aa + da * u, m = 4 * u * (1 - u), rr = ra + (rb - ra) * u + m * 0.6, fz = Math.sign(OLz - P.z) || 1, Mx = P.x * 0.8, My = 0, Mz = P.z + fz * 2.5;
        OPx = P.x + Math.sin(an) * rr; OPz = P.z + Math.cos(an) * rr; { const lim = C.xLim - 0.5; let kT = 1; if (Math.abs(OPx) > lim && Math.abs(OPx - P.x) > 1e-3 && Math.sign(OPx) * P.x < lim - 0.3 && !(o.off && o.off.orbin)) { kT = clamp((Math.sign(OPx) * lim - P.x) / (OPx - P.x), 0.35, 1); C.stat.orbIn = (C.stat.orbIn || 0) + 1; }
          g.kIn = g.kIn === undefined ? 1 : g.kIn + (kT - g.kIn) * Math.min(1, rdt / 0.15);   /* 始めは縮めない（1 コマ目に縮めると跳んだ） */ const kE = g.kIn + (1 - g.kIn) * clamp((x - 0.85) / 0.15, 0, 1) ** 2 * (3 - 2 * clamp((x - 0.85) / 0.15, 0, 1)); if (kE < 0.999) { OPx = P.x + (OPx - P.x) * kE; OPz = P.z + (OPz - P.z) * kE; } }   /* なじみの終わりの 15% で 1 へ戻す（残ったまま終わると、終わりのコマで 1.4m 跳んだ＝J1 の S7 勝った直後） */   /* 縮める割合は 0.15 秒でなじませる（留めを越えた分をそのコマで縮めると、半径 7m の回り込みが 1 コマで 1〜1.4m 寄った＝J1） */   /* CM（docs/155）：回り込みが道の外（4.4m より外）へ振れる分は半径を縮める（前は x 7.5m まで振れて道の外の留め 5.3m で止まり、歩道の上から店の面を手前に映した＝勝った直後の 0.5〜0.8 秒）。?off=orbin で前 */ OPy = a[1] + (OPy - a[1]) * u + m * ORB_UP;   // 中ほどの上がり 2.0m（統括 2026-12-12。旧 3.4m＝見下ろし 50〜64°、「カメラが上すぎる」）。?orbup=3.4 で前
        const w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u; OLx = w0 * a[3] + w1 * Mx + w2 * OLx; OLy = w0 * a[4] + w1 * My + w2 * OLy; OLz = w0 * a[5] + w1 * Mz + w2 * OLz; OF = a[6] + (OF - a[6]) * u + m * 6;
        if (ORB_PMAX < 89) { const hz = Math.hypot(OLx - OPx, OLz - OPz), lo = OPy - Math.tan(ORB_PMAX * DEG) * hz; if (OLy < lo) OLy = lo; } }   // 見下ろしは 45° まで（見る先を上げる）。?orbpmax=90 で前
      else { OPx = a[0] + (OPx - a[0]) * u; OPy = a[1] + (OPy - a[1]) * u; OPz = a[2] + (OPz - a[2]) * u; OLx = a[3] + (OLx - a[3]) * u; OLy = a[4] + (OLy - a[4]) * u; OLz = a[5] + (OLz - a[5]) * u; OF = a[6] + (OF - a[6]) * u; }
      if (x >= 1) C.gl = null; C.stat.glideN = (C.stat.glideN || 0) + (g.t === rdt ? 1 : 0); }
    // CM（docs/149・docs/154 Q1）：カメラの値が有限でないか、主人公から 300m より離れたら（どこかの式が発散した）、そのコマは主人公の後ろの決まった画へ戻して切る。
    //   ふだんの画は主人公から 20m 未満なので掛からない。発散したまま次のコマのなじみ・当たり表へ渡さない（旧は y≈1.8e7 のまま OCC.seg を 1 億回まわして固まった）
    // CM（統括 2026-12-14、AU 監査 A7・docs/155 §19）：とどめの寄せ（C.issen の画、C.cine.f0）で主人公が画の横の外へ出た（S1 種 7 の 13.0〜13.6 秒、背の 2 枚目：主人公は行き先を越えて滑り、カメラの横 2〜3m を抜けた。引き（fitBack）は最大 5m で足りない）。
    //   見えている主人公の足元が画の横の半分の 0.6 倍を越えたら、越えた分だけ注視を主人公の側へ回す（主人公を優先。相手は縁へ寄る）。?off=cinehero で前
    if (C.cine && C.cine.f0 && !C.cine.free && !(o.off && o.off.cinehero) && C._h && C._h.root) { const hx0 = C._h.root.position.x, hz0 = -C._h.root.position.z, hx = hx0 - OPx, hz = hz0 - OPz, lx = OLx - OPx, lz = OLz - OPz, hl = Math.hypot(hx, hz), ll = Math.hypot(lx, lz);
      if (hl > 0.8 && ll > 0.1) { let d = Math.atan2(hx, hz) - Math.atan2(lx, lz); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const hf = Math.atan(Math.tan(OF * DEG / 2) * (camera.aspect || 0.46)) * 0.6;   /* 足元で 0.6（体が傾くと頭が足元より 0.25 外へ出た：S1 12.8 秒） */
        if (Math.abs(d) > hf) { const na = Math.atan2(lx, lz) + d - Math.sign(d) * hf; OLx = OPx + Math.sin(na) * ll; OLz = OPz + Math.cos(na) * ll; C.stat.cineHero = (C.stat.cineHero || 0) + 1; } } }
    // CM（統括 2026-12-14 の (a)、docs/155 §21）：回り斬り（回転の技）が当たった止め（時の流れ 0.04〜0.5）で、主人公の胸がカメラを向いたまま止まった（S1 種 11 の 47.4〜47.6 秒：bd 177、実時間 0.3 秒）。
    //   回転の技の途中で時が 0.5 より遅く、胸がカメラ側（体とカメラの向きの角 120° 超）なら、描く画だけを主人公の周りに 180° 回す（背と、その先の相手が映る。C.withView）。技が終わるか時が 0.8 に戻ったら戻す。
    //   カメラの物そのもの（待ち手の置き場・錐台・なじみが読む）は回さない＝戦いの流れを変えない（カメラを回すと待ち手の置き場が変わり、後の戦いが別の流れになった：S1 種 11 の 48.1 秒から）。?off=spinflip で前
    if (SPINFLIP && S && !C.cine && C._h && C._h.vrm && C._h.vrm.humanoid) { const spin = !!(S.pa && S.pa.def && S.pa.def.spin), sc = R.time && R.time.scale != null ? +R.time.scale : 1;
      const bodyCam = () => { const HB = C._h.vrm.humanoid, ls = HB.getRawBoneNode('leftShoulder') || HB.getRawBoneNode('leftUpperArm'), rs = HB.getRawBoneNode('rightShoulder') || HB.getRawBoneNode('rightUpperArm'); if (!ls || !rs) return 0;
        const a = ls.getWorldPosition(new THREE.Vector3()), r = rs.getWorldPosition(new THREE.Vector3()), fx = r.z - a.z, fz = -(r.x - a.x), cf = camera.getWorldDirection(new THREE.Vector3()), fl = Math.hypot(fx, fz), cl = Math.hypot(cf.x, cf.z);   /* 上 × (右肩 − 左肩)＝胸の向き（qa の F1 と同じ）。カメラは反す前のもの */
        return fl > 1e-4 && cl > 1e-4 ? Math.acos(clamp((fx * cf.x + fz * cf.z) / fl / cl, -1, 1)) / DEG : 0; };
      if (!C.spinF) { if (spin && sc < 0.5 && hasPrev && !C.gl && bodyCam() > 120) { C.spinF = { pa: S.pa }; C.stat.cuts++; C.stat.spinFlip = (C.stat.spinFlip || 0) + 1; } }
      else if (!spin || S.pa !== C.spinF.pa || sc > 0.8 || C.gl || bodyCam() < 110) { C.spinF = null;   /* 胸が反す前のカメラから 110° より内へ戻ったら戻す（反したままでは、回り続けた体の先で相手が画の外・壁だけになった：S1 種 11 の 47.7〜48.0 秒）。回り込み（C.gl）が始まったら先に戻す */ C.stat.cuts++; }
      }
    { const bad = (v) => !isFinite(v) || Math.abs(v) > 1e5, far = !(C.cine && C.cine.free) && Math.hypot(OPx - P.x, OPz - P.z) > 300 || Math.abs(OPy) > 300 || Math.hypot(OLx - P.x, OLz - P.z) > 400;
      if ([OPx, OPy, OPz, OLx, OLy, OLz, OF].some(bad) || far) { const sy = isFinite(S.camYaw) ? S.camYaw : 0, fx = Math.sin(sy), fz = Math.cos(sy), px = isFinite(P.x) ? P.x : 0, pz = isFinite(P.z) ? P.z : 0;
        C.stat.divAt = C.stat.divAt || []; if (C.stat.divAt.length < 8) C.stat.divAt.push({ t: +C.t.toFixed(2), mode: S.mode, cine: C.cine ? (C.cine.free ? 'free' : 'cine') + C.cine.idx : '', gl: !!C.gl, ls: !!C.ls, o: [OPx, OPy, OPz, OLx, OLy, OLz, OF].map((x) => +(+x).toPrecision(4)), tp: tp.map((x) => +(+x).toPrecision(4)), tl: tl.map((x) => +(+x).toPrecision(4)), P: [P.x, P.z].map((x) => +(+x).toPrecision(4)), c: [C.px, C.py, C.pz].map((x) => +(+x).toPrecision(4)) });
        OPx = C.px = px - fx * 5.5; OPy = C.py = 2.8; OPz = C.pz = pz - fz * 5.5; OLx = C.lx = px + fx * 4; OLy = C.ly = 1.1; OLz = C.lz = pz + fz * 4; OF = C.fov = 52; C.gl = null; C.init = false; C.hasDir = false; hasPrev = false; C.fS = null; if (C.ls) C.ls.F = null;
        C.kx = C.ky = C.kz = C.kvx = C.kvy = C.kvz = 0; C.stat.diverge = (C.stat.diverge || 0) + 1; if (C.stat.diverge <= 3) console.warn('[cam] 発散を戻した', C.stat.diverge); } }
    if (!(C.cine && C.cine.free) && OPy < 0.2) OPy = 0.2;   // 床：どんな間・どんな画でも、カメラを路面（乗り物の座標の 0）の下へ落とさない（統括 2026-12-12、Q1b）
    C.bo = [OPx, OPy, OPz, OLx, OLy, OLz, OF];
    const t = C.t * 1000, sk = C.shake * K.shake;
    // 乗り物の座標へ（z を反転）。揺れとばねの一蹴りは画面の右・上へ
    const xe = C.cine || (C.gl && C.gl.orbit && !C.gl.eb && !(o.off && o.off.orbxl)) || (C.lnA && C.lnA.v > 0.01) ? C.xLim + 0.4 : EDGE_X + (C.xLim + 0.4 - EDGE_X) * (C.sideW || 0);   // 戦いの既定の画（C.sideW）は状況の円が置き場を選ぶ＝留めない（留めると向きを直さずに横へ動き、S3 の追いで主人公が画の左の縁 0.05 へ寄った）
    { const px = OPx + SH.dx, pz = OPz + SH.dz, ox = C.cine && C.cine.free ? px : clamp(px, -xe, xe);   /* CM（docs/155、RV の知らせ）：遊びの画（寄せの画・S6 の水路の帯を除く）の出来上がったカメラは道の内（|x| ≤ 3.4m。幟の布の内の縁 4.4m から 1m）。前は 5.3m まで出て、主人公が道の端（x 4.5）に寄ると歩道の上から脇の幟・看板を手前の面で切った（S1）。?edgex=5.3 で前 */ C.stat.shotClamp = Math.max(C.stat.shotClamp || 0, Math.abs(px - ox));   // 寄せの画も道の外へ出し過ぎない
      camera.position.set(ox + Math.sin(t * 0.091) * sk, OPy + SH.dy + Math.sin(t * 0.077) * sk * 0.7, -(pz + Math.cos(t * 0.083) * sk * 0.5)); }
    tmp.set(OLx + SH.lx, OLy + SH.ly, -(OLz + SH.lz));
    fwd.copy(tmp).sub(camera.position).normalize(); tmp2.set(-fwd.z, 0, fwd.x).normalize();   // 右
    camera.position.addScaledVector(tmp2, C.kx * 0.08); camera.position.y += C.ky * 0.05;
    C.kvz += (-140 * C.kz - 15 * C.kvz) * rdt; C.kz += C.kvz * rdt; camera.position.addScaledVector(fwd, C.kz * 0.12); if (!(C.cine && C.cine.free)) camera.position.x = clamp(camera.position.x, -xe - 0.05, xe + 0.05);   // 揺れ・ばねの足しの後でも道の内（CM、docs/155）
    if (C.gl && C.gl.orbit && ORB_PMAX < 89) { const hz = Math.hypot(tmp.x - camera.position.x, tmp.z - camera.position.z), hi = tmp.y + Math.tan((C.gl.eb ? EB_PMAX : ORB_PMAX) * DEG) * hz;   /* Q14 の回り込みは見下ろし 30° まで（統括 2026-12-13 の 2・3 回目：75° では 0.4 秒、地平が消えて真上近くから路面を撮った）。8m 上げは保ち、見る先を遠くへずらす（EB_FAR、?off=ebfar で前のカメラを下げる形） */ if (C.gl.eb && EB_FAR) { const capd = camera.position.y > hi, cp = camera.position, vh = C._h && C._h.root, tH = Math.tan(camera.fov * DEG / 2), cap = EB_PMAX * DEG, hx = (tmp.x - cp.x) / (hz || 1), hzz = (tmp.z - cp.z) / (hz || 1);
          // 統括 2026-12-13：回り込みの見下ろしは 30° まで（55° では 75° とほぼ同じ屋根だけの画。30° で灯と街並みが残る）。高さは保ち、見る先を遠くへ（同じ向きの水平の先へ）ずらす。主人公の足が画の下 12% より下へ出る高さなら、出ない所までカメラを下げる（二分）
          const fd = vh ? (vh.position.x - cp.x) * hx + (vh.position.z - cp.z) * hzz : 0, p0 = Math.atan2(cp.y - tmp.y, hz || 1), lim0 = vh && fd > 0.3 ? Math.max(Math.atan(tH * (EB_FOOT - 0.5) * 2), Math.atan2(cp.y - vh.position.y, fd) - p0) : 0;   // 足の下限は「上限を掛ける前の画での足の位置」より下げない＝上限が掛かり始めるコマでカメラが跳ばない（J1：掛かり始めに 1 コマで 1.1〜1.3m）
          const footOK = (y) => { if (!vh || fd <= 0.3) return true; return Math.atan2(y - vh.position.y, fd) - cap <= lim0; };   // 主人公の足を画の上から EB_FOOT（0.75）より上に＝全身が画の内で、小さく下の縁へ押し出されない（統括 2026-12-13 の 3 回目）
          let y = cp.y; if (capd && !footOK(y)) { let lo = Math.max(1.0, hi), up = y; for (let i = 0; i < 12; i++) { const m = (lo + up) / 2; if (footOK(m)) lo = m; else up = m; } y = lo; }
          const G = C.gl, up = Math.max(0, cp.y - (G.yb !== undefined ? G.yb : cp.y)); if (G.cd === undefined) { G.cd = 0; G.cv = 0; } { const w = 18, h = rdt || 1 / 60, fT = up > 0.05 ? clamp((cp.y - y) / up, 0, 1) : G.cd, a = w * w * (fT - G.cd) - 2 * w * G.cv; G.cv += a * h; G.cd = clamp(G.cd + G.cv * h, 0, 1); } y = cp.y - G.cd * up;   // 下げは「上げの何割を戻すか」をばねで追う（2 次）。掛かり始め・外れで 1 コマに 1m 余り動かず（J1）、上げが無くなれば下げも 0（上げの無い高さより下へ潜らない）
          cp.y = y; const dh = Math.max(0, y - tmp.y), far = dh / Math.tan(cap); if (far > hz) { tmp.x = cp.x + hx * far; tmp.z = cp.z + hzz * far; C.stat.ebFar = (C.stat.ebFar || 0) + 1; } }   // ばねは回り込みの間ずっと回す（上限が外れたコマで下げが一度に戻らない）
        else if (camera.position.y > hi) { camera.position.y = Math.max(1.0, hi); C.stat.orbCap = (C.stat.orbCap || 0) + 1; } }   /* カメラを下げる（見る先を上げると、主人公が画の下の外へ出た＝S7 で主人公が道の端の時） */   // 回り込みの見下ろしの上限は、道の内への留めの後の出来上がりで（留めで横だけ寄ると水平の距離が縮んで急になる）
    nagiStep(rdt); camera.fov = OF - C.fovKick - SH.fov + C.nb + ((R.sk && R.sk.fovAdd) || 0); camera.updateProjectionMatrix();   // R.sk.fovAdd：加速・減速の画角（sk_speed.js、docs/121。?sk=accel で 0）
    { const TR = window.RIDE && window.RIDE.terrain; if (TR && TR.on && TR.rel) { const rz = ride.position.z;   // 高低差（docs/137 §2.7）：地面より下へ潜らない・先の道の高さへ目を向ける・宙と着地の遅れ。高さの無いステージでは通らない
      const g = C.trn || (C.trn = { ahead: 0, lag: TR.ref, y: 0 }), k = 1 - Math.exp(-rdt * 2.2);
      const relS = (z) => { const v = TR.rel(z); return isFinite(v) ? clamp(v, -30, 30) : 0; };   /* CM（docs/149、AR6 の知らせ）：地形の高さが 1 コマだけ壊れた値（伸ばしの継ぎ目で −34 万 m）でも、なじみ（先の道・遅れ）に残してカメラを真下へ向けたままにしない。ふだんの差は ±10m の内 */
      g.ahead += (relS(rz - 22) * 0.22 - g.ahead) * k;   /* 先の道へ目を向けるのは少しだけ（下りで数度）：下りの道が画の中で落ちていくのを見せつつ、先の坂の肩を画に入れる（統括 2026-12-10） */ if (!isFinite(g.lag) || !isFinite(TR.ref) || Math.abs(g.lag - TR.ref) > 30) g.lag = isFinite(TR.ref) ? TR.ref : 0; g.lag += (TR.ref - g.lag) * (1 - Math.exp(-rdt * 7)); const lagY = Math.max(-0.7, Math.min(0.7, g.lag - TR.ref)), land = TR.body ? TR.body.land * TR.body.land * Math.min(0.12, TR.body.landV * 0.012) : 0;
      const CL = (TR.def && TR.def.camLook) || null;   /* ステージの構図（S6：見る先を上げて、地平と海を画の上 1/3 に入れる。統括 2026-12-10） */
      // CM（docs/149）：構図の上げ（up・lift）は道中の画だけ。戦いの既定の画（C.sideW）ととどめ・寄せの画（C.cine）では外す＝S1〜S5 と同じ見下ろし 21° の読みの画（柱 11）。
      //   前は戦い・寄せの画にも掛かり、S6 だけ主人公の足が画の上から 0.86（他 0.68）、寄せの画では 35 秒のうち 28 秒、足が画の下の外だった（オーナーの「カメラが上すぎる、主人公が下すぎる」）。?off=s6look で前
      const clW = CL && !(o.off && o.off.s6look) ? (C.cine ? 0 : 1 - (C.sideW || 0)) : 1; C.stat.clW = clW;
      camera.position.y += lagY - land + (CL ? (CL.lift || 0) * clW : 0); tmp.y += (CL ? g.ahead * (CL.ahead != null ? CL.ahead : 1) + (CL.up || 0) * clW : g.ahead) + lagY * 0.5;
   /* 二人が横に 3m 余り離れる＝縦長の画では画角を広げないと両方が入らない */   /* 見る先は二人の間、カメラは水路と反対の側へ寄せる（主人公と相手が画の奥行きに並ぶ＝縦長の画に二人の全身と得物が入る） */
      { const VW = TR.def && TR.def.view, sv = VW && TR.sOf ? TR.sOf(rz) : 0, inV = VW && !(window.RIDE.query && window.RIDE.query.get('s6view') === '0') && sv > VW.a - 15 && sv < VW.b + 10 && !C.cine && !(window.RIDE.state && window.RIDE.state.phase === 'duel') ? 1 : 0;   /* 戦い・決めの画の間は掛けない（台は組と組の間に通る） */   // 見晴らし台（S6、統括の案 A）：台の間は見る先を下げる＝下の町の屋根と海の水平線を画の上 1/3 へ（?viewdn= で量）
        g.vw = (g.vw || 0) + (inV - (g.vw || 0)) * (1 - Math.exp(-rdt * 1.5)); if (g.vw > 1e-3) { tmp.y -= VIEW_DN * g.vw; camera.position.y += VIEW_UP * g.vw; } }   /* 台の上から見下ろす：カメラを上げ、見る先を下げる（縁の上を越える視線を急にして、8〜15m 下の町の屋根の上面を見せる） */
      const need = relS(rz + camera.position.z) + 1.0; if (camera.position.y < need) camera.position.y = need;
      // CM（docs/149）：高低差の足し（構図の上げ・先の道・宙の遅れ・地面の下へ潜らない上げ）の後で、主人公の足が画の下 14%（上から 0.86＝状況の円の yBot）より下へ出るなら、
      //   見る先を下げて足を 0.86 に戻す（頭は上 6% を越えない範囲）。寄せの画・迎えの画（主人公をわざと外に置く）では掛けない。?off=trkeep で前
      { const vh = C._h && C._h.root; if (vh && S0 && !C.cine && !(C.arrW > 0.3) && S.mode !== 'title' && !(o.off && o.off.trkeep)) {   /* intro（章の札の直後の寄り）も守る：S6 の札で足が下の縁で切れた（QA、docs/154） */
        const cp = camera.position, dx = tmp.x - cp.x, dy = tmp.y - cp.y, dz = tmp.z - cp.z, hz = Math.hypot(dx, dz) || 1, pt = Math.atan2(dy, hz), tH = Math.tan(camera.fov * DEG / 2), fx = dx / hz, fz = dz / hz;
          const ang = (y) => { const qx = vh.position.x - cp.x, qz = vh.position.z - cp.z, d = qx * fx + qz * fz; return d > 0.6 ? Math.atan2(y - cp.y, d) - pt : null; };   // 視線から上への角（水平の距離は視線の向きへの写し）
          const af = ang(vh.position.y + 0.05), ah = ang(vh.position.y + 1.6), lo = -Math.atan(tH * 0.72), hi = Math.atan(tH * 0.88);   // 画の上から 0.86＝中心から下へ 0.72×半画角、頭の上の限り＝0.06
          if (af != null && ah != null && af < lo) { const dp = Math.min(lo - af, Math.max(0, hi - ah)); if (dp > 1e-4) { tmp.y = cp.y + Math.tan(pt - dp) * hz; C.stat.trKeep = (C.stat.trKeep || 0) + 1; } } } } } }
    if (C.arrW > 0 && ARR_PMAX < 90) { const cp = camera.position, hz = Math.hypot(tmp.x - cp.x, tmp.z - cp.z) || 1e-3, aw = C.arrW, cap = (ARR_PMAX + (89 - ARR_PMAX) * (1 - aw * aw * (3 - 2 * aw))) * DEG;   // 迎えの画の見下ろしの上限（55°。段の下から来る相手で 72° が出た、AR6 docs/160 §9.2）。迎えの重みが抜けるにつれて上限も外す
      if (Math.atan2(cp.y - tmp.y, hz) > cap) { tmp.y = cp.y - Math.tan(cap) * hz; C.stat.arrPcap = (C.stat.arrPcap || 0) + 1; } }
    rideOnly(ride); camera.position.applyMatrix4(ride.matrixWorld); tmp.applyMatrix4(ride.matrixWorld);
    camera.up.set(0, 1, 0); camera.lookAt(tmp); { const rl = (SH.roll + SH.rz + C.bank) * DEG; if (Math.abs(rl) > 1e-5) camera.rotateZ(rl); } camera.updateMatrixWorld(true);   // ロール：当たりの跳ね（旧作 KICK.roll×0.05 と同じばね）＋寄りの間の傾き＋回り込みの傾き（bank）
    // 向きの速さの最後の上限（統括 2026-12-07：最大 265°/秒 → 150 未満に）：上の上限は注視の向きにしか掛からず、その後の主人公を画の内に（1 秒に 110° まで足せる）・寄せの足し（SH）・ばねの一蹴り・乗り物の向きで、出来上がりの視線が速く回った。
    //   出来上がったカメラの向きを前のコマの向きから 1 秒に 145° までにする（カットの瞬間は除く。大きな回りはカット＝上の「切る」が受け持つ）
    if (hasPrev && !snap && rdt > 0) { camera.getWorldDirection(fwd); const dfl = C.dfl && !C.cine && !C.gl && !SH.k && !(C.arrW > 0) && !C.md.rest && !C.jfW && !C.faceOn, ang = Math.acos(clamp(fwd.dot(prev), -1, 1)), lim = (dfl ? 60 : C.gl && C.gl.eb ? 600 : C.gl && C.gl.orbit && motK('shake') >= 1 ? 200 : C.faceGB ? FACE_LIM : 145) * DEG * rdt   /* 囲みで相手が後ろの肩越しの回り直しの間だけ ?facelim= で上げられる（既定は 145 のまま＝統括の決定） */   /* Q14 の回り込み（0.7 秒で半周）は 1 秒に 600°（1 コマ 10°、J1 の 12° の内）：200° では向きが遅れ、二人が画の外へ出た */;   /* 既定の画（戦いの間、決めの瞬間・寄せの画・迎えの画の外）は 60°/秒まで（docs/100 §1.3） */
      if (ang > lim) { tmp2.copy(prev).lerp(fwd, lim / ang).normalize(); tmp.copy(camera.position).add(tmp2); camera.up.set(0, 1, 0); camera.lookAt(tmp); { const rl = (SH.roll + SH.rz + C.bank) * DEG; if (Math.abs(rl) > 1e-5) camera.rotateZ(rl); } camera.updateMatrixWorld(true); C.stat.rateLimN = (C.stat.rateLimN || 0) + 1; } }
    // 酔いの測り：向きの変化（度/秒。カットの瞬間と揺れの間は除く）
    camera.getWorldDirection(fwd);
    // 回り込みの傾き（docs/81 §4.2「体の傾き／カメラのわずかなロール」）：視線の水平の向きが回る速さに比例して、曲がる側へ傾ける（板が曲がる時に内へ倒れるのと同じ向き）。
    //   45°/秒で 1°、上限 1.6°、0.2 秒でなじむ。カット・寄せの画（とどめ）の間は 0。設定「動き」（揺れ）が弱い・切なら 0.4 倍・0
    { const hd = Math.atan2(-fwd.x, -fwd.z); let tb = 0;
      if (C.hd !== undefined && !snap && !C.cine && rdt > 0) { let dh = hd - C.hd; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI; tb = (o.off && o.off.bank) || (C.gl && C.gl.eb) ? 0 : clamp(dh / rdt / DEG / 45, -1.6, 1.6) * motK('shake'); }   /* Q14 の回り込みの間は傾けない（地平を水平に。統括 2026-12-13） */
      C.hd = hd; C.bank += (tb - C.bank) * (1 - Math.exp(-rdt / 0.2)); }
    if (hasPrev && !snap && rdt > 0) { const d = Math.acos(clamp(fwd.dot(prev), -1, 1)) / DEG / rdt; if (sk < 1e-4 && Math.abs(C.kx) < 0.02 && d < 600) C.stat.maxDegS = Math.max(C.stat.maxDegS, d); if (C.gl) C.stat.glideDegS = Math.max(C.stat.glideDegS || 0, Math.round(d)); }
    prev.copy(fwd); hasPrev = true; C.stat.frames++; (C.outP || (C.outP = V())).copy(camera.position); (C.outD || (C.outD = V())).copy(fwd);   // このコマに cam.js が出したカメラ（後の層＝当たりの揺れ clash.js・SP の寄り・sk_heavy を足す前。qa_regress J1 が測る）
    // 構図の測り（身長の画面比・足の位置・はみ出し） /* 迎えの画（主人公をわざと画の外に置く）の間は数えない */
    if (S0 && hero && enemy && enemy.root.visible && !C.cine && !(C.arrW > 0.5) && !['intro', 'victory', 'falling', 'defeat'].includes(S.mode)) { const st = C.stat, pr = (v) => { tmp.copy(v).project(camera); return [tmp.x * 0.5 + 0.5, 0.5 - tmp.y * 0.5, tmp.z]; };
      const ph = pr(hero.head(tmp2).add(V(0, 0.15, 0))), pf = pr(hero.root.getWorldPosition(tmp2)), eh = pr(enemy.head(tmp2).add(V(0, 0.15, 0))), ef = pr(enemy.root.getWorldPosition(tmp2)); st.n++;
      if (ph[2] < 1 && eh[2] < 1 && pf[2] < 1 && ef[2] < 1) { st.pH.push(pf[1] - ph[1]); st.eH.push(ef[1] - eh[1]); st.pY.push(pf[1]); st.eY.push(ef[1]); if (ef[0] < 0.02 || ef[0] > 0.98 || eh[1] < 0.055 || pf[1] > 0.96 || pf[0] < 0.02 || pf[0] > 0.98) st.out++; if (st.pH.length > 20000) { st.pH.shift(); st.eH.shift(); st.pY.shift(); st.eY.shift(); } } else st.out++; }
  };
  C.stats = () => { const s = C.stat, q = (a, p) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return +b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(3); };
    return { frames: s.n, pH: [q(s.pH, 0.05), q(s.pH, 0.5), q(s.pH, 0.95)], eH: [q(s.eH, 0.05), q(s.eH, 0.5), q(s.eH, 0.95)], pFeetY: [q(s.pY, 0.05), q(s.pY, 0.5), q(s.pY, 0.95)], eFeetY: [q(s.eY, 0.05), q(s.eY, 0.5), q(s.eY, 0.95)], outFrac: +(s.out / Math.max(1, s.n)).toFixed(4), maxDegS: +s.maxDegS.toFixed(0), cuts: s.cuts, clampFrac: +(s.clampN / Math.max(1, s.frames)).toFixed(3) }; };
  return C;
}
