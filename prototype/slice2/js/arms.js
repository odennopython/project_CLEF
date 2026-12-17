// arms.js（slice2、docs/100 §3・docs/78 §62・§63）：得物の種類の見せ方と音。規則は combat.js（技 okesa・onagi・oover・iai・ya、高い所 S.hOf）。ここは読むだけ。
//   弓：弦（幅のある帯＝カメラへ向けた 2 枚の四角。1 画素の線は遊びの距離で消えた）、番えた矢（予兆の間）、飛ぶ矢と尾（放ってから刃の届く時刻まで。軌跡が読める光の帯）、
//       弾かれた矢は二つに折れて回りながら飛ぶ（＋fx.shards）。
//   居合：鞘（ここで作る一つの形）。納めた間は手の骨に付いて刃を包む（柄に手を掛けた居合腰＝刃は見えない）。抜き（打ちの頭）で腰の骨へ付け替える＝鞘は腰に残り、刃が鞘から走る。
//       構え（stalk）に戻ったら手へ付け直す（0.2 秒でなじませる）。予兆（起こり＋溜め）の間、鯉口（握りの所）の光の玉が膨らむ＋刃の縁の光（chars.js の edgeT＝shade.js の uEdge）。
//   音（R.audio.sfx。聞いて確かめていない。鳴らした回数は A.stat.sfx）：大太刀＝構えの踏み込み（stamp）・落ちの頭の重い風（heave）。居合＝鯉口（koiguchi）・吸う息（combat の tell の held）。
//     弓＝引き絞りの軋み（creak）・放つ弦の音（whoosh を速く）。描画は弓の居るステージだけ（弦 1・矢 2・尾 1。折れた矢 2 は弾いた後 0.7 秒だけ）、居合の時だけ鞘 1
import * as THREE from 'three';
import { COL } from './fx.js';
import { PF2, quietRandom } from './perf2.js';   // docs/127 §8
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function makeArms(o) {
  const { R, hero, getEnemy, fx, ride, camera } = o, A = { stat: { arrows: 0, broke: 0, sfx: {} }, fly: null, bits: null };
  const sfx = (n, op) => { A.stat.sfx[n] = (A.stat.sfx[n] || 0) + 1; try { if (R.audio && R.audio.sfx) R.audio.sfx(n, op || {}); } catch (e) { /* 無音でも進む */ } };
  // 矢の形：軸＋光る鏃＋白い矢羽（頂点の色）。長さ 0.9m、+z が鏃。part＝'all'｜'front'（鏃の側の半分）｜'back'（矢羽の側の半分）
  const arrowGeo = (part) => { const sh = (z0, z1) => [new THREE.CylinderGeometry(0.016, 0.016, z1 - z0, 6), 0x9a7a52, (z0 + z1) / 2];
    const parts = part === 'front' ? [sh(0, 0.45), [new THREE.ConeGeometry(0.035, 0.11, 6), 0xf4f6ff, 0.5]] : part === 'back' ? [sh(-0.45, 0), [new THREE.BoxGeometry(0.075, 0.005, 0.2), 0xf2eee6, -0.36], [new THREE.BoxGeometry(0.005, 0.075, 0.2), 0xf2eee6, -0.36]]
      : [sh(-0.45, 0.45), [new THREE.ConeGeometry(0.035, 0.11, 6), 0xf4f6ff, 0.5], [new THREE.BoxGeometry(0.075, 0.005, 0.2), 0xf2eee6, -0.36], [new THREE.BoxGeometry(0.005, 0.075, 0.2), 0xf2eee6, -0.36]];
    const P = [], Cl = []; for (const [g0, hex, y] of parts) { const g = g0.toNonIndexed(); if (g0.type === 'BoxGeometry') g.rotateX(Math.PI / 2); g.translate(0, y, 0); g.rotateX(Math.PI / 2); const c = new THREE.Color(hex), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); Cl.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); return geo; };
  // 帯（カメラへ向けた幅のある線）：n 点 → 2n 頂点。色は頂点ごと
  const ribbon = (n, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6).fill(1), 3));
    const idx = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; ride.add(m); m.n = n; return m; };
  const _e = V(), _t1 = V(), _sd = V();
  const setRibbon = (m, pts, w, cols) => { if (camera) { camera.updateMatrixWorld(); L(camera.getWorldPosition(_e)); }   // pts：ride の局所。w：幅（点ごとの配列か数）
    const pa = m.geometry.attributes.position, ca = m.geometry.attributes.color;
    for (let i = 0; i < m.n; i++) { const p = pts[Math.min(i, pts.length - 1)], q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)]; _t1.copy(q).sub(r); if (_t1.lengthSq() < 1e-10) _t1.set(0, 1, 0);
      _sd.copy(_e).sub(p).cross(_t1).normalize().multiplyScalar((Array.isArray(w) ? w[i] : w) / 2);
      pa.setXYZ(i * 2, p.x + _sd.x, p.y + _sd.y, p.z + _sd.z); pa.setXYZ(i * 2 + 1, p.x - _sd.x, p.y - _sd.y, p.z - _sd.z);
      if (cols) { const c = cols[i]; ca.setXYZ(i * 2, c[0], c[1], c[2]); ca.setXYZ(i * 2 + 1, c[0], c[1], c[2]); } }
    pa.needsUpdate = true; if (cols) ca.needsUpdate = true; m.visible = true; };
  let mk = null;
  const make = () => { if (mk) return mk;
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    const fly = new THREE.Mesh(arrowGeo('all'), mat), nock = new THREE.Mesh(fly.geometry, mat), halfA = new THREE.Mesh(arrowGeo('front'), mat), halfB = new THREE.Mesh(arrowGeo('back'), mat);
    fly.name = 'arrow'; nock.name = 'arrowNock'; halfA.name = 'arrowHalfA'; halfB.name = 'arrowHalfB'; for (const m of [fly, nock, halfA, halfB]) { m.frustumCulled = false; m.visible = false; ride.add(m); }
    const str = ribbon(3, new THREE.MeshBasicMaterial({ color: 0xf6f0e0, side: THREE.DoubleSide, fog: false })); str.name = 'bowString';
    const tail = ribbon(12, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); tail.name = 'arrowTrail';
    const kg = (() => { const P = [], Cl = []; for (const [g0, hex] of [[new THREE.OctahedronGeometry(0.045, 0).scale(1, 1, 3.2).translate(0, 0, 0.08), 0xf4f6ff], [new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6).rotateX(Math.PI / 2).translate(0, 0, -0.06), 0x6a5a40], [new THREE.TorusGeometry(0.025, 0.007, 5, 8).translate(0, 0, -0.14), 0x30303a]]) { const g = g0.index ? g0.toNonIndexed() : g0, c = new THREE.Color(hex), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); Cl.push(c.r, c.g, c.b); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); return geo; })();
    const kn = [0, 1, 2].map((i) => { const k = new THREE.Mesh(kg, mat); k.name = 'kunai' + i; k.frustumCulled = false; k.visible = false; ride.add(k); return k; });
    return (mk = { fly, nock, str, tail, halfA, halfB, kn }); };
  let GL = null;
  const glow = () => { if (GL) return GL; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,190,110,0.7)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    GL = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); GL.name = 'koiguchiGlow'; GL.frustumCulled = false; GL.visible = false; ride.add(GL); return GL; };
  // 居合の鞘：手の骨の局所で、握り（鍔の先）から切っ先の 4cm 先までを包む。黒漆の胴・金の鯉口と鐺（頂点の色）。半径は刃の長さの比で決める（骨の尺度に依らない）
  const SY = { m: null, e: null, on: 'hand', blend: 0, p0: V(), q0: new THREE.Quaternion() };
  const sayaFor = (e) => { if (SY.e === e && SY.m) return SY.m; if (SY.m && SY.m.parent) SY.m.parent.remove(SY.m); SY.m = null; SY.e = e; const B = e && e.bones; if (!B || !B.hand || !B.hips) return null;
    const ax = B.tipL.clone().sub(B.gripL), Lt = ax.length(); ax.normalize(); const z0 = Lt * 0.13, z1 = Lt * 1.045, len = z1 - z0, r0 = Lt * 0.034, r1 = Lt * 0.026;
    const g = new THREE.CylinderGeometry(r1, r0, len, 10, 8).toNonIndexed(); g.scale(1, 1, 0.72); g.translate(0, len / 2, 0); const pa = g.attributes.position, cl = new Float32Array(pa.count * 3), lac = new THREE.Color(0x231c2c), gold = new THREE.Color(0xd8b25a);
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / len, c = y < 0.05 || y > 0.95 ? gold : lac; cl[i * 3] = c.r; cl[i * 3 + 1] = c.g; cl[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = 'iaiSaya'; m.frustumCulled = false;
    m.quaternion.setFromUnitVectors(V(0, 1, 0), ax); m.position.copy(B.gripL).addScaledVector(ax, z0); SY.p0.copy(m.position); SY.q0.copy(m.quaternion); B.hand.add(m); SY.on = 'hand'; SY.blend = 1; return (SY.m = m); };
  const _a = V(), _b = V(), _c = V(), _d = V(), _t = V(), Z = V(0, 0, 1);
  const orient = (m, from, to) => { _d.copy(to).sub(from); const l = _d.length() || 1; m.quaternion.setFromUnitVectors(Z, _d.multiplyScalar(1 / l)); };
  const L = (w) => ride.worldToLocal(w);
  // 出来事（模擬の 'k'）：予兆・放つ・当たり
  R.bus.on('k', (ev) => { const S = R.combat && R.combat.sim && R.combat.sim(), e = getEnemy(); if (!S || !e) return; const a = S.action, wpn = S.E && S.E.wpn;
    if (ev.type === 'tell') {
      if (wpn === 'odachi' && /^o(kesa|nagi|over)$/.test(ev.name)) sfx('stamp', { rate: 0.7, gain: 1 });
      else if (ev.name === 'iai') sfx('koiguchi');
      else if (/^ya(2|S|L)?$/.test(ev.name)) sfx('creak', { rate: 1.25, gain: 1.4 }); }
    else if (ev.type === 'strike') {
      if (/^o(kesa|nagi|over)$/.test(ev.name)) sfx('heave', { rate: 0.62 });
      else if (/^kunai/.test(ev.name) && a) { const m = make(); e.root.updateMatrixWorld(true); const from = e.grip(V()); A.fly = { id: a.id, t0: S.gt, dur: a.S, from: L(from), done: '', kn: a.move.both ? 3 : 1 }; A.stat.kunai = (A.stat.kunai || 0) + 1; sfx('whoosh', { rate: 2.1, gain: 0.7 }); }   // 投げ物（docs/140 §13.5）：矢と同じ飛び方、扇の三本は 3 本
      else if (/^ya(2|S|L)?$/.test(ev.name) && a) { const m = make(); e.root.updateMatrixWorld(true); const from = e.lhand ? e.lhand(V()) : e.grip(V()); A.fly = { id: a.id, t0: S.gt, dur: a.S, from: L(from), done: '' }; A.stat.arrows++; sfx('whoosh', { rate: 1.7, gain: 0.9 }); m.fly.visible = true; } }
    else if (A.fly && !A.fly.done && /^(parry|perfect|block|hit|miss|mikiri|dodge)$/.test(ev.type)) {   // 出来事は模擬の一歩の後に届く（S.action はもう消えている）＝飛んでいる矢の当たりとして読む
      A.fly.done = ev.type; A.fly.at = S.gt;
      if (A.fly.kn && (ev.type === 'parry' || ev.type === 'perfect' || ev.type === 'block')) { const m = make(), p = m.kn[0].position.clone(); if (fx && fx.shards) { const wa = ride.localToWorld(p.clone().add(V(-0.1, 0, 0))), wb = ride.localToWorld(p.clone().add(V(0.1, 0, 0))); fx.shards(wa, wb, 0.08, ev.type === 'perfect' ? 8 : 5, 1); } for (const k of m.kn) k.visible = false; m.tail.visible = false; A.fly = null; A.stat.broke++; }   // 弾かれたクナイは火花で消える
      else if (ev.type === 'parry' || ev.type === 'perfect' || ev.type === 'block') { const m = make(); const p = m.fly.position.clone(), dir = V(0, 0, 1).applyQuaternion(m.fly.quaternion);   // 弾かれた矢は二つに折れて回りながら飛ぶ
        const wa = ride.localToWorld(p.clone().addScaledVector(dir, -0.45)), wb = ride.localToWorld(p.clone().addScaledVector(dir, 0.45)); if (fx && fx.shards) fx.shards(wa, wb, 0.1, ev.type === 'perfect' ? 9 : 6, 1);
        const up = V(0, 1, 0), side = V().crossVectors(dir, up).normalize(), it = (mm, off, sg) => { mm.position.copy(p).addScaledVector(dir, off); mm.quaternion.copy(m.fly.quaternion); mm.visible = true;
          return { m: mm, v: dir.clone().multiplyScalar(-2.6).addScaledVector(up, 2.4 + 0.6 * sg).addScaledVector(side, 1.6 * sg), ax: V(sg, 0.4, 0.3).normalize(), w: 15 * sg }; };
        A.bits = { t: 0, items: [it(m.halfA, 0.2, 1), it(m.halfB, -0.2, -1)] }; m.fly.visible = false; m.tail.visible = false; A.fly = null; A.stat.broke++; } }
    else if (ev.type === 'fightStart' || ev.type === 'defeat' || ev.type === 'turn') { A.fly = null; if (mk) { mk.fly.visible = false; mk.tail.visible = false; for (const k of mk.kn) k.visible = false; } } });
  const _q = new THREE.Quaternion();
  // 鎖鎌（docs/140 §13.5、構えは docs/139 §5.2）：左手から垂らした鎖の先の分銅が、体の左で輪に回る。輪の大きさ＝間合い（遠の溜めは 0.8m、鎌の近は 0.16m）、回りの速さ＝溜め（docs/139 §5.3）。
  //   回し止め（ohold）は止めの間だけ分銅が止まる。投げ（打ちの S の間）は分銅が手から相手の胸（足払いは足元）へ真っ直ぐ飛び、鎖が張る。打ちの後 0.35 秒で手へ戻る。
  //   描くのは帯 1（鎖＋回る分銅の残像）と分銅 1。番の相手が鎖鎌の時だけ
  const KS = { m: null, w: null, ang: 0, r: 0.32, sp: 1.6, back: 0 }, KSM = { kfundo: 'far', kstop: 'far', kashi: 'low', kkama: 'near', kkama2: 'near' };
  const ksMake = () => { KS.m = ribbon(26, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); KS.m.name = 'kusariChain'; const g = new THREE.OctahedronGeometry(0.06, 1); KS.w = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xc8ccd6, fog: false })); KS.w.name = 'kusariWeight'; KS.w.frustumCulled = false; ride.add(KS.w); };
  const kusariTick = (S, e, rdt) => {
    const on = !!(S && e && !e.disposed && e.role === 'kusari' && e.root.visible && e.lhand && S.mode !== 'defeat');
    if (!on) { if (KS.m) { KS.m.visible = false; KS.w.visible = false; } return; }
    if (!KS.m) ksMake();
    const dt = Math.min(rdt || 1 / 60, 0.05); e.root.updateMatrixWorld(true); const hd = L(e.lhand(V())), to = L(hero.chest(V())), fw = V(to.x - hd.x, 0, to.z - hd.z).normalize(), up = V(0, 1, 0), sd = V().crossVectors(up, fw).normalize();
    const a = S.action, kind = a && S.mode === 'attack' && KSM[a.name] ? KSM[a.name] : '', gt = S.gt;
    let r = 0.32, sp = 1.6, plane = 'v', thr = -1;
    if (kind) { const t1 = a.T - a.S, u = clamp((gt - a.t0) / Math.max(0.05, t1 - a.t0), 0, 1);
      if (kind === 'far') { r = 0.32 + 0.5 * Math.min(1, u * 1.6); sp = 1.6 + 1.8 * u; if (a.ohold && gt > t1 - a.ohold && gt < t1) sp = 0; }
      else if (kind === 'low') { r = 0.32 + 0.4 * Math.min(1, u * 1.6); sp = 1.6 + 1.4 * u; plane = 'h'; }
      else { r = 0.32 - 0.16 * Math.min(1, u * 2); sp = 1.6 + 1.6 * u; }
      if (kind !== 'near' && gt >= t1) thr = gt < a.T ? (gt - t1) / Math.max(0.05, a.S) : 1 + (gt - a.T) / 0.35; }
    KS.r += (r - KS.r) * Math.min(1, dt * 10); KS.sp += (sp - KS.sp) * Math.min(1, dt * (sp === 0 ? 30 : 6)); KS.ang += KS.sp * Math.PI * 2 * dt;
    if (sp === 0) { const dn = -Math.PI / 2, d = Math.atan2(Math.sin(dn - KS.ang), Math.cos(dn - KS.ang)); KS.ang += d * Math.min(1, dt * 8); }   // 止め：回りが止まり、分銅が手の下へ垂れる（輪の残像が消える＝止めが見える）
    const n = KS.m.n, pts = [], ws = [], cs = [], steel = [0.78, 0.8, 0.86], iron = [0.26, 0.26, 0.3];
    if (thr >= 0 && thr < 2) {   // 投げ：分銅が手から的へ。1〜2 は戻り
      const tg = kind === 'low' ? V(to.x, hd.y - 0.75, to.z) : to.clone(), k = thr < 1 ? 1 - Math.pow(1 - thr, 2) : 1 - (thr - 1), wp = hd.clone().lerp(tg, clamp(k, 0, 1));
      for (let i = 0; i < n; i++) { const kk = i / (n - 1), p = hd.clone().lerp(wp, kk); p.y -= Math.sin(Math.PI * kk) * 0.06 * (1 - clamp(k, 0, 1)); pts.push(p); ws.push(0.02); cs.push(iron); }
      KS.w.position.copy(wp); }
    else {   // 回し：鎖（手→分銅）と、分銅の後ろの残像の弧（速いほど長い）
      const cen = plane === 'h' ? hd.clone().add(V(0, -0.05, 0)) : hd.clone().addScaledVector(sd, 0.04 * 0), ax1 = plane === 'h' ? fw : up, ax2 = sd, at = (an) => cen.clone().addScaledVector(ax1, Math.sin(an) * KS.r).addScaledVector(ax2, Math.cos(an) * KS.r);
      const wp = at(KS.ang), arc = Math.PI * 2 * clamp(0.15 + KS.sp * 0.2, 0.15, 0.85);
      pts.push(hd.clone()); ws.push(0.018); cs.push(iron);
      for (let i = 1; i < n; i++) { const kk = (i - 1) / (n - 2); pts.push(at(KS.ang - arc * kk)); ws.push(0.05 * (1 - kk) + 0.008); const c = 1 - kk * 0.85; cs.push([steel[0] * c + iron[0] * (1 - c), steel[1] * c + iron[1] * (1 - c), steel[2] * c + iron[2] * (1 - c)]); }
      KS.w.position.copy(wp); }
    setRibbon(KS.m, pts, ws, cs); KS.w.visible = true; };
  if (PF2) quietRandom(() => { ksMake(); KS.w.visible = false; });   // docs/127 §8.5：鎖の得物を最初から隠して作る＝題名の先組みに入る（S5 の登場で 2 本組んでいた）。遊びの乱数は引かない
  A.ks = KS;
  // 毎コマ（present.js の update の中から）
  A.tick = (S, e, rdt) => {
    // 鈴の頭（S7 の主、docs/140 §20、担当 EB）：鈴の付いた仕込み杖（1.1m、Φ2.6cm、黒漆・先に真鍮の石突き・鞘の継ぎ目の輪・先に鈴 Φ9cm）。右手の骨（VRM の raw）に付ける（順手、刃の逆＝猫足の逆手の短刀の逆向き）。三角形 ≤ 300
    if (e && !e.disposed && e.vrm && e.mrole === 'suzu') { if (A.caneOf !== e) { if (A.cane && A.cane.parent) A.cane.parent.remove(A.cane); A.cane = null; A.caneOf = e; const hb = e.vrm.humanoid.getRawBoneNode('rightHand');
        if (hb) { const parts = [[new THREE.CylinderGeometry(0.013, 0.013, 1.1, 8, 1), 0x1a1418, 0.2], [new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8, 1), 0xb8923a, -0.16], [new THREE.CylinderGeometry(0.015, 0.011, 0.05, 8, 1), 0xb8923a, 0.75]];
          const P = [], Cl = []; for (const [g0, hex, y] of parts) { const g = g0.toNonIndexed(); g.translate(0, y, 0); const c = new THREE.Color(hex), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); Cl.push(c.r, c.g, c.b); } }
          const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); geo.computeVertexNormals();
          const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'suzuCane'; m.frustumCulled = false; A.caneTris = P.length / 9;
          const dir = V(0.3, -0.06, -1).normalize();   /* 杖の先（鈴）＝猫足の逆手の刃と同じ向き（逆向きにすると鈴が手の下へ出た。撮って確かめた） */ m.quaternion.setFromUnitVectors(V(0, 1, 0), dir); m.position.set(0.07, -0.03, 0.012); hb.add(m); A.cane = m;
          const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshLambertMaterial({ color: 0xc9a24a, emissive: 0x3a2a08 })); bell.name = 'suzuBell'; bell.position.set(0, 0.8, 0); bell.frustumCulled = false; m.add(bell); A.bell = bell; A.bellFly = null; A.suzuPh = 1; } } }
    if (A.cane && A.caneOf === e && A.cane.parent) { const ws = A.cane.parent.getWorldScale(V()).y || 1; A.cane.scale.setScalar(1 / ws); }   // 体の大きさの比（build、約 1.1）を手の骨から受け継いで 1.21m に写っていた（統括 2026-12-11）＝打ち消して 1.1m に保つ
    if (A.cane && A.caneOf === e && S && S.phase === 2 && A.suzuPh !== 2) { A.suzuPh = 2; if (e.kumiForm) e.kumiForm(2);   // 形の移り（docs/140 §20）：羽織を脱ぐ（EA の C.kumiForm）＋鈴を杖から千切って投げ捨てる（以後、鈴の音と光の合図は無い）
      if (A.bell) { const w = A.bell.getWorldPosition(V()); A.bell.parent.remove(A.bell); A.bell.position.copy(L(w)); ride.add(A.bell); const sd = e.root.getWorldPosition(V()).sub(w).setY(0).normalize(); A.bellFly = { t: 0, v: V(-sd.x * 2.5 + 1.2, 4.2, -sd.z * 2.5), w: 11 }; sfx('maneki', { vol: 0.8 }); } }
    if (A.bellFly && A.bell) { const F = A.bellFly, dt = rdt || 1 / 60; F.t += dt; F.v.y -= 9.8 * dt; A.bell.position.addScaledVector(F.v, dt); A.bell.rotation.x += F.w * dt; if (F.t > 1.4) { if (A.bell.parent) A.bell.parent.remove(A.bell); A.bell = null; A.bellFly = null; } }
    const aS = S && S.action; if (A.cane && A.caneOf === e && S && aS && /^sdrop[123]$/.test(aS.name) && S.mode === 'attack' && !aS.resolved && !aS.leapt) { const a = aS;   // 鈴の数え（docs/140 §20、統括の条件 2）：杖の先の鈴が 0.3 秒ごとに N 回光る（音を消しても数えられる）。N＋1 拍目に跳ぶ
      const N = a.move.cnt || 1, sc = a.O / (0.2 + 0.3 * N), t = (S.gt - a.t0) / sc, g = glow(); let k = 0; for (let i = 0; i < N; i++) k = Math.max(k, 1 - Math.abs(t - (0.15 + 0.3 * i)) / 0.11); { const ri = Math.floor((t - 0.15) / 0.3); if (ri >= 0 && ri < N && A.ringI !== a.id * 10 + ri && Math.abs(t - (0.15 + 0.3 * ri)) < 0.05) { A.ringI = a.id * 10 + ri; sfx('maneki', { vol: 0.9 }); } }   /* 鈴の音も光と同じ拍で */
      if (k > 0.01 && e.root.visible) { const w = A.cane.localToWorld(V(0, 0.8, 0)); g.position.copy(L(w)); g.scale.setScalar(0.9 * k); g.material.opacity = k; g.material.color.setRGB(0.75, 0.92, 1.25); g.visible = true; A.ringOn = true; }   /* 鈴の光は青白く（灯籠の橙と紛れない。統括 2026-12-11） */ else g.visible = false; A.stat.ring = (A.stat.ring || 0) + (k > 0.5 ? 1 : 0); }
    else if (A.ringOn) { A.ringOn = false; const g0 = glow(); g0.visible = false; g0.material.color.setRGB(1, 1, 1); }
    else if (A.cane && A.caneOf && (A.caneOf !== e || !e || e.disposed)) { if (A.cane.parent) A.cane.parent.remove(A.cane); A.cane = null; A.caneOf = null; }
    const yumi = !!(S && e && !e.disposed && e.role === 'yumi' && e.root.visible), a = S && S.action;
    // 受けの構え（docs/161 §18.3）：構えの間だけ、得物の握りから先へ細い光の線（弾きの火花の色の系統）。入りの 0.25 秒で一度強く、あとは弱く。文字・印は出さない
    { const on = !!(S && e && !e.disposed && S.uk && (e.role === 'jitte' || e.role === 'tessen') && e.root.visible && e.tip && e.grip && (S.mode === 'stalk' || S.mode === 'approach'));
      if (on && !A.ukE) { const g = new THREE.CylinderGeometry(0.017, 0.017, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5); A.ukE = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffb060, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); A.ukE.name = 'ukkEdge'; A.ukE.frustumCulled = false; ride.add(A.ukE); }
      if (A.ukE) { A.ukE.visible = on; if (on) { const t = S.gt - S.uk.t0, k = t < 0.25 ? 0.3 + 0.7 * t / 0.25 : Math.max(0.35, 1 - (t - 0.25) / 0.2 * 0.65); e.root.updateMatrixWorld(true);
        const g0 = L(e.grip(V())), t0 = L(e.tip(V())), ln = g0.distanceTo(t0); A.ukE.position.copy(g0).lerp(t0, 0.15); A.ukE.scale.set(1 + 0.6 * k, 1 + 0.6 * k, Math.max(0.05, ln * 1.0)); orient(A.ukE, A.ukE.position, t0.clone().addScaledVector(t0.clone().sub(g0), 0.15)); A.ukE.material.opacity = k; } } }
    // 居合：鞘（納める・抜く）と予兆の光。他の相手は触らない
    if (e && e.role === 'iai' && !e.disposed) { const m = sayaFor(e), B = e.bones;
      if (m) { m.visible = e.root.visible;
        const drawn = !!(a && a.name && S.mode === 'attack' && S.gt >= a.T - a.S - 0.01) || /^(recover|staggered|broken|falling|defeat|victory|open|retreat|turn)$/.test(S.mode);
        if (drawn && SY.on === 'hand') { B.hips.attach(m); SY.on = 'hips'; }
        else if (!drawn && SY.on === 'hips' && (S.mode === 'stalk' || S.mode === 'approach')) { B.hand.attach(m); SY.on = 'hand'; SY.blend = 0; }
        if (SY.on === 'hand' && SY.blend < 1) { SY.blend = Math.min(1, SY.blend + (rdt || 1 / 60) / 0.2); m.position.lerp(SY.p0, SY.blend); m.quaternion.slerp(SY.q0, SY.blend); } }
      let k = 0; if (a && a.name === 'iai' && !a.resolved) { const u = clamp((S.gt - a.t0) / Math.max(0.05, a.T - a.S - a.t0), 0, 1); k = S.gt < a.T - a.S ? 0.12 + 0.88 * u * u : 1; } e.edgeT = k;
      // 鯉口の光（遊びの距離では刃の縁の光だけでは小さすぎた＝撮って確かめた）：柄と鯉口の所（右手）に暖の光の玉が膨らみ、周りの路面と体を照らす。静止の間は無い
      const g = glow(); if (k > 0.01 && e.root.visible) { e.root.updateMatrixWorld(true); const w = e.grip(_t); g.position.copy(L(w.clone())); const sz = 0.25 + 0.75 * k; g.scale.set(sz, sz, sz); g.material.opacity = Math.min(1, 0.25 + 0.75 * k); g.visible = true; if (fx && fx.lightAt) fx.lightAt(w, COL.warm, 0.12 + 0.5 * k, 0.05, 1); } else g.visible = false; }
    else if (e && e.role === 'kunai' && !e.disposed && a && /^kunai[3]?$/.test(a.name) && S.mode === 'attack' && !a.resolved) {   // 投げ物（docs/140 §13.5）：手首を返すたびに刃が一瞬光る＝光の数が投げる数（二投は 2 回、扇の三本は 3 本が一度に＝1 回の大きな光）
      const t1 = a.T - a.S, u = (S.gt - a.t0) / Math.max(0.05, t1 - a.t0), at = a.name === 'kunai3' ? [0.62] : [0.42, 0.68], k = Math.max(0, ...at.map((x) => 1 - Math.abs(u - x) / 0.1)), g = glow();
      { const nf = at.filter((x) => u >= x).length; if ((A.knA || 0) !== a.id) { A.knA = a.id; A.knN = 0; } while (A.knN < nf) { A.knN++; sfx('koiguchi', { rate: 1.6, gain: 0.8 }); } }   // 返しごとに「チン」（docs/139 §5.3 の投げ刃の音）＝音でも数えられる
      { const m = make(), KH = A.kh || (A.kh = [0, 1, 2].map((i) => { const k = new THREE.Mesh(m.kn[0].geometry, m.kn[0].material); k.name = 'kunaiHeld' + i; k.frustumCulled = false; k.visible = false; k.scale.setScalar(1.5); ride.add(k); return k; })), n = a.name === 'kunai3' ? 3 : (a.move.cnt || 1), show = u > 0.12 && S.gt < t1 && e.root.visible;   // 数を輪郭で：予兆の間、手に投げる数だけのクナイを扇に開いて持つ（二投＝V の 2 本、扇の三本＝3 本。2 回目の撮りまで、腕と光だけでは西日の中で数えられなかった）
        if (show) { e.root.updateMatrixWorld(true); const hp = L(e.grip(V())), up = V(0, 1, 0), fw = L(hero.chest(V())).sub(hp).setY(0).normalize(), sd = V().crossVectors(up, fw).normalize(), spread = n === 3 ? [-0.6, 0, 0.6] : n === 2 ? [-0.42, 0.42] : [0];
          for (let i = 0; i < 3; i++) { const kk = KH[i]; if (i >= n) { kk.visible = false; continue; } const d = up.clone().multiplyScalar(Math.cos(spread[i])).addScaledVector(sd, Math.sin(spread[i])), p0 = hp.clone().addScaledVector(d, 0.06); kk.position.copy(p0); orient(kk, p0, p0.clone().add(d)); kk.visible = true; } }
        else for (const kk of KH) kk.visible = false; }
      if (k > 0.01 && S.gt < t1 && e.root.visible) { e.root.updateMatrixWorld(true); const w = e.tip(_t); g.position.copy(L(w.clone())); const sz = (a.name === 'kunai3' ? 1.0 : 0.8) * k; g.scale.set(sz, sz, sz); g.material.opacity = k; g.visible = true; } else g.visible = false;
      if (SY.m && (!e || e !== SY.e)) { if (SY.m.parent) SY.m.parent.remove(SY.m); SY.m = null; SY.e = null; } }
    else { if (A.kh) for (const kk of A.kh) kk.visible = false; if (GL && !A.ringOn) GL.visible = false;   /* 鈴の数えの光（上）を消さない */ if (SY.m && (!e || e !== SY.e)) { if (SY.m.parent) SY.m.parent.remove(SY.m); SY.m = null; SY.e = null; } }
    kusariTick(S, e, rdt);
    if (!yumi && !mk) return;
    const m = make();
    // 折れた矢（弾いた後 0.7 秒）
    if (A.bits) { const dt = Math.min(rdt || 1 / 60, 0.05); A.bits.t += dt; for (const b of A.bits.items) { b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); b.m.quaternion.multiply(_q.setFromAxisAngle(b.ax, b.w * dt)); }
      if (A.bits.t > 0.7) { for (const b of A.bits.items) b.m.visible = false; A.bits = null; } }
    // 弦と番えた矢
    if (yumi && e.tip && e.tail) { e.root.updateMatrixWorld(true); e.tip(_a); e.tail(_b); const lh = e.lhand ? e.lhand(_c) : null;
      const drawing = a && /^ya(2|S|L)?$/.test(a.name) && !a.resolved && S.gt < a.T - a.S && S.gt > a.t0 + a.O * 0.5, mid = _d.copy(_a).lerp(_b, 0.5);
      let nk = mid; if (drawing && lh) { const pull = clamp((S.gt - a.t0 - a.O * 0.5) / Math.max(0.05, a.O * 0.5 + a.W * 0.6), 0, 1); nk = mid.clone().lerp(lh, pull); }
      const la = L(_a.clone()), ln = L(nk.clone()), lb = L(_b.clone()); setRibbon(m.str, [la, ln, lb], 0.022);
      if (drawing) { const g = e.grip(_t), lg = L(g.clone()), dir = lg.clone().sub(ln).normalize(); m.nock.position.copy(ln).addScaledVector(dir, 0.45); orient(m.nock, ln, lg); m.nock.visible = true; } else m.nock.visible = false; }
    else { m.str.visible = false; m.nock.visible = false; }
    // 飛ぶ矢：放った所 → 主人公の胸（刃の届く時刻 T に着く）。空を切った矢は飛び続けて消える。尾＝通った道の後ろ 0.3（飛ぶ時間の割合）を光の帯で
    const F = A.fly; for (let i = 0; i < 3; i++) if (!F || !F.kn || i >= F.kn) m.kn[i].visible = false;
    if (!F) { m.fly.visible = false; m.tail.visible = false; return; }
    if (F.kn) { m.fly.visible = false; const u = (S.gt - F.t0) / Math.max(0.05, F.dur); if (u > (F.done ? 1.8 : 1.05) || (F.done === 'hit' && S.gt - F.at > 0.06) || S.mode === 'defeat') { A.fly = null; for (const k of m.kn) k.visible = false; m.tail.visible = false; return; }
      const to = F.to || L(hero.chest(V())); if (F.done) F.to = F.to || to; const sd = V(to.z - F.from.z, 0, F.from.x - to.x).normalize();
      const at = (uu, j) => { const p = F.from.clone().lerp(to, uu); p.y += Math.sin(Math.PI * clamp(uu, 0, 1)) * 0.08; if (F.kn === 3) p.addScaledVector(sd, (j - 1) * 0.55 * Math.max(0, 1 - uu)); return p; };   // 扇の三本：左右から胸へ寄る
      for (let j = 0; j < F.kn; j++) { const k = m.kn[j], p = at(u, j), p2 = at(u + 0.02, j); k.position.copy(p); orient(k, p, p2); k.rotateZ(S.gt * 30); k.visible = true; }
      const n = m.tail.n, u0 = Math.max(0, u - 0.22), pts = [], ws = [], cs = []; for (let i = 0; i < n; i++) { const kk = i / (n - 1), uu = u0 + (u - u0) * kk; pts.push(at(uu, 1)); ws.push(0.01 + 0.035 * kk); const c = kk * kk; cs.push([0.8 * c, 0.9 * c, 1.0 * c]); }
      setRibbon(m.tail, pts, ws, cs); return; }
    const u = (S.gt - F.t0) / Math.max(0.05, F.dur); if (u > (F.done ? 1.8 : 1.05) || (F.done === 'hit' && S.gt - F.at > 0.06) || S.mode === 'defeat') { A.fly = null; m.fly.visible = false; m.tail.visible = false; return; }
    const to = F.to || L(hero.chest(V())); if (F.done) F.to = F.to || to; const lob = S.action && S.action.id === F.id && S.action.move.lob || F.lob; if (lob) F.lob = 1; const at = (uu) => { const p = F.from.clone().lerp(to, uu); p.y += Math.sin(Math.PI * clamp(uu, 0, 1)) * (lob ? 3.2 : 0.12); return p; };   // 曲射（表の 50）：高く弧を描く
    const p = at(u), p2 = at(u + 0.02); m.fly.position.copy(p); orient(m.fly, p, p2); m.fly.visible = true;
    const n = m.tail.n, u0 = Math.max(0, u - 0.3), pts = [], ws = [], cs = []; for (let i = 0; i < n; i++) { const k = i / (n - 1), uu = u0 + (u - u0) * k; pts.push(at(uu)); ws.push(0.012 + 0.05 * k); const c = k * k; cs.push([1.0 * c, 0.86 * c, 0.6 * c]); }
    setRibbon(m.tail, pts, ws, cs);
  };
  return A;
}
