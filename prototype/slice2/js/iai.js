// iai.js（slice2、docs/118）：居合の見せ方。規則は combat.js の「居合」の塊（S.iaiHold・崩し切り・居合切り）。
//   (1) 主人公の新しい形：構え（k_iai）・構えを解く（k_iai_out）・崩し切りの抜き（k_kz_draw → 当たり k_kuzushi）・外れ（k_kzmiss）・居合切り（k_iaigiri）。
//       既存の形（一閃の溜め・抜き＝H_NI*、斬りの振りかぶり＝H_NS*）を借りて組む。既存の動きは変えない。
//   (2) 構えに入った瞬間の知らせ：鯉口の音（combat.js）＋腰の鞘の小さな光＋カメラが半歩寄る。光り続ける飾りは出さない（docs/112 §3.10）。
//   (3) 当たりの層：止め・震え・カメラ・縁の白は clash.js の KIND（kuzushi・iaigiri）。ここは火花と光と相手の形。
//   main.js は makeIai(...) を一度呼ぶだけ（present.update の後に毎コマ走るよう、present.update を包む）。
import { def, mk, hilt2, ZAN, H_NI0, H_NI1, H_NI2, H_NI3, H_NS1, H_NS2 } from './motion.js';
import { COL } from './fx.js';

// ── 形 ──
// 崩し切り：鞘から抜いて頭の上へ（両手）→ 相手の打ちを上から叩き落とす（刃は前下へ）→ 低く残す
const KZ_UP = hilt2(mk(H_NS1, { hp: [-0.04, -0.3, -0.02], rh: [-0.16, 1.56, 0.02], sw: [0.12, 0.8, -0.58], kn: 0.2 }));
const KZ_HIT = hilt2(mk(H_NS2, { hp: [0.12, -0.44, 0.3], rh: [0.0, 0.98, 0.86], sw: [0.0, -0.55, 0.83], kn: 0.32, kx: 0.24 }));
const KZ_THRU = hilt2(mk(KZ_HIT, { hp: [0.13, -0.5, 0.32], rh: [0.04, 0.8, 0.78], sw: [0.04, -0.86, 0.5] }));
const KZ_OVER = hilt2(mk(KZ_THRU, { hp: [0.16, -0.58, 0.4], hd: [0.7, 0.05, 0], rh: [0.06, 0.66, 0.74], sw: [0.06, -0.95, 0.3], kn: 0.4 }));   // 外れ：空を叩いて前へのめる
const IA_BRE = mk(H_NI0, { hp: [-0.11, -0.53, -0.07] });
def('k_iai', 1.8, true, [[0, H_NI0, 'step'], [0.5, IA_BRE, 'io'], [1, H_NI0, 'io']]);   // 構え：低い半身・刀は左腰。息だけ（腰が 3cm 沈んで戻る）
def('k_iai_out', 0.34, false, [[0, H_NI0, 'step'], [1, ZAN, 'settle']]);
def('k_kz_draw', 0.4, false, [[0, H_NI0, 'step'], [0.14, H_NI1, 'in'], [0.42, KZ_UP, 'snap'], [0.75, KZ_HIT, 'in'], [1, KZ_THRU, 'lin']]);   // 抜いて頭の上へ → 叩き落とす。0.75 の所が当たり＝相手の打ちの時刻に合わせて長さを伸縮する（heroTick）
def('k_kuzushi', 0.56, false, [[0, KZ_THRU, 'step'], [0.7, mk(KZ_THRU, { hp: [0.12, -0.46, 0.3] }), 'lin'], [1, ZAN, 'settle']], { stiff: 1.3 });
def('k_kzmiss', 0.6, false, [[0, KZ_UP, 'step'], [0.14, KZ_THRU, 'snap'], [0.34, KZ_OVER, 'settle'], [0.75, KZ_OVER, 'lin'], [1, ZAN, 'settle']], { stiff: 1.2 });
// 居合切り：一閃の抜き（溜め → 鞘引き → 水平）を短く。当たりは 0.14 秒（combat.js の PA.iaigiri.hitAt）
def('k_iaigiri', 0.6, false, [[0, H_NI0, 'step'], [0.12, H_NI1, 'in'], [0.23, H_NI2, 'snap'], [0.5, H_NI3, 'settle'], [0.8, mk(H_NI3, { hp: [0.12, -0.5, 0.14] }), 'lin'], [1, ZAN, 'settle']], { stiff: 1.3 });

export function makeIai(o) {
  const { R, hero, getEnemy, fx, cam, ride, FE, present, THREE } = o, Cm = R.combat;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), local = (x, y, z) => V(x, y, -z);
  const IA = { pa: null, q: [], stat: { n: {} }, stanceT: -1 };
  const play = (n, op) => { hero.play(n, op || {}); IA.stat.n[n] = (IA.stat.n[n] || 0) + 1; };
  const kf = () => (FE && FE.flashK ? FE.flashK() : 1);
  // 刃の上の点（柄から 6 割）。取れなければ胸
  const blade = () => { const g = V(), t = V(); hero.root.updateMatrixWorld(true); if (hero.grip && hero.tip) { hero.grip(g); hero.tip(t); return g.lerp(t, 0.6); } return hero.chest(V()); };
  const saya = () => { const p = hero.root.getWorldPosition(V()); const q = hero.chest(V()); return p.lerp(q, 0.55); };   // 左腰の鞘の辺り（胸と足元の間）
  R.bus.on('k', (ev) => { if (/^(iai|iaiDraw|kuzushi|kuzushiMiss|iaigiri|iaigiriMiss|break)$/.test(ev.type)) IA.q.push(ev); });

  function heroTick(S) {
    const pa = S.pa, was = IA.pa;
    if (pa === was) return; IA.pa = pa;
    const k = pa ? pa.kind : '';
    if (k === 'iai') { play('k_iai'); IA.stanceT = S.rt; return; }
    if (k === 'kuzushi') { if (pa.landed) { play('k_kuzushi', { dur: 0.56 }); return; } const a = S.action, th = a && !a.resolved ? Math.max(0.06, Math.min(0.42, a.T - S.gt)) : 0.3; play('k_kz_draw', { dur: th / 0.75 }); return; }   // 当たりのコマに刃はもう下にある（打ちの時刻＝当たり）
    if (k === 'kzMiss') { play('k_kzmiss', { dur: 0.6 }); return; }
    if (k === 'iaigiri') { play('k_iaigiri', { dur: pa.def.dur }); fx.trailStart(COL.warm, 0.22, 0.4, 0.12, 26, { life: 0.2, wide: 0.36 }); return; }
    if (!pa && was && was.kind === 'iai') play('k_iai_out');
  }
  function evTick(S) {
    const e = getEnemy(), P = S.p, E = S.e;
    while (IA.q.length) { const ev = IA.q.shift(); IA.stat.n['ev:' + ev.type] = (IA.stat.n['ev:' + ev.type] || 0) + 1;
      switch (ev.type) {
        case 'iai': if (ev.on) { const p = saya(); fx.flare(p, COL.warm, 0.16, 0.22, 0.7 * kf(), 1.2); fx.lightAt(p, COL.warm, 0.22, 0.3, 1); if (cam.fovPunch) cam.fovPunch(-1.6); } break;   // 構えた：鞘の口に小さな光（1 回だけ）。カメラは半歩寄る
        case 'iaiDraw': if (ev.kind === 'kuzushi') fx.trailStart(COL.white, 0.3, 0.3, 0.1, 26, { life: 0.16, wide: 0.24 }); break;
        case 'kuzushi': { if (!e) break; const p = blade(), ax = e.chest(V()).sub(hero.chest(V())), mid = local((P.x + E.x) / 2, 0.03, (P.z + E.z) / 2);
          fx.burst(p, { n: 150, power: 6.2, ramp: 'perfect', axis: ax }); fx.flare(p, COL.white, 0.26, 0.16, 1.0 * kf(), 1.6); fx.lightAt(p, COL.white, 0.55, 0.4);
          fx.ring(mid, 3.6, COL.warm); fx.trailTint(COL.white, 1.2, 0.2);
          { const el = local(E.x, 0.03, E.z), f = S.dirPE(); fx.streak(el, V(f.x * 4, 0.3, -f.z * 4), COL.warm, 14, 1.0, 0.35); fx.splash(el, 18, 1.2); }
          if (cam.kick) cam.kick(1.2); if (cam.fovPunch) cam.fovPunch(3.5); if (cam.shakeBy) cam.shakeBy(0.09); if (FE && FE.impact) FE.impact('invert', 2); if (FE && FE.flowDip) FE.flowDip(0.4, 0.4, 0.75);
          if (MK) MK.react('kuzushi'); if (S.mode === 'staggered') { e.play('stagger', { dur: 0.9 }); } break; }   // 崩れきらない相手（番・ボス）は大きくのけぞる。倒れる相手は break の形（present.js）
        case 'kuzushiMiss': { fx.trailTint(COL.ice, 0.4, 0.2); const hp = local(P.x, 0.03, P.z); fx.splash(hp, 8, 0.8); break; }
        case 'iaigiri': { if (!e) break; const p = blade(), ax = e.chest(V()).sub(hero.chest(V()));
          if (MK) MK.react('iaigiri'); e.play('uke'); fx.trailTint(COL.hot, 0.8, 0.2); fx.clang(p, { n: 80, power: 3.0, axis: ax, big: 6 }); fx.flare(p, COL.hot, 0.32, 0.15, 0.9 * kf(), 0.8); fx.lightAt(p, COL.sun, 0.35, 0.18);
          { const el = local(E.x, 0.03, E.z), f = S.dirPE(); fx.streak(el, V(f.x * 2.4, 0.2, -f.z * 2.4), COL.warm, 8, 0.6, 0.3); fx.splash(el, 12, 0.9); }
          if (cam.kick) cam.kick(0.8); if (cam.shakeBy) cam.shakeBy(0.05); break; }   // 受けさせた：相手は刃で受けて足が滑る（隙が開く）
        case 'iaigiriMiss': fx.trailTint(COL.ice, 0.45, 0.2); break;
        default: break;
      }
    }
  }
  const MK = R.stages && R.stages.dojo ? makeMokujin(THREE) : null;   // 修練：相手の姿の代わりに木人（倒れない）
  IA.mk = MK;
  const pu = present.update.bind(present);
  present.update = (rdt) => { pu(rdt); const S = Cm.sim(); if (!S) { IA.q.length = 0; IA.pa = null; return; } try { heroTick(S); evTick(S); if (MK) MK.tick(S, getEnemy(), rdt); } catch (er) { console.error('[iai]', er); } };
  R.iaiFx = IA;
  return IA;
}

// ── 木人（修練の相手。docs/118）：板に乗った藁と木の人形。2 描画・約 300 三角形。相手の根（enemy.root）の子にして、人物の姿は隠す ──
//   腕（木の棒）は相手の打ちに合わせて振る：振りかぶり（予兆の間に上げる）→ 打ち（当たりの時刻に前へ振り下ろす）。崩れた・のけぞりでは体ごと後ろへ傾く
function makeMokujin(THREE) {
  const parts = [], add = (g, col, m) => { g.applyMatrix4(m || new THREE.Matrix4()); parts.push([g.index ? g.toNonIndexed() : g, new THREE.Color(col)]); };
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const WOOD = 0x8a5a34, WOOD2 = 0x5e3b22, STRAW = 0xd8b46a, STRAW2 = 0xb48a44, ROPE = 0x6b4a2a, BOARD = 0x2a2236;
  add(new THREE.BoxGeometry(0.24, 0.035, 0.84), BOARD, T(0, 0.075, 0));                       // 板
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), WOOD2, new THREE.Matrix4().makeRotationZ(Math.PI / 2).premultiply(T(0, 0.035, 0.27)));   // 車輪の軸（前）
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), WOOD2, new THREE.Matrix4().makeRotationZ(Math.PI / 2).premultiply(T(0, 0.035, -0.27)));
  add(new THREE.BoxGeometry(0.2, 0.06, 0.2), WOOD2, T(0, 0.12, 0));                            // 台
  add(new THREE.CylinderGeometry(0.045, 0.055, 0.9, 7), WOOD, T(0, 0.6, 0));                    // 柱
  add(new THREE.CylinderGeometry(0.16, 0.19, 0.62, 9), STRAW, T(0, 1.2, 0));                   // 藁の胴
  add(new THREE.CylinderGeometry(0.195, 0.195, 0.035, 9), ROPE, T(0, 1.05, 0));                 // 縄
  add(new THREE.CylinderGeometry(0.175, 0.175, 0.035, 9), ROPE, T(0, 1.36, 0));
  add(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 7), WOOD, T(0, 1.55, 0));                    // 首
  add(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 8), STRAW2, T(0, 1.69, 0));                   // 頭（藁を束ねた形）
  add(new THREE.ConeGeometry(0.11, 0.08, 8), STRAW2, T(0, 1.84, 0));
  const bake = (list) => { let n = 0; for (const [g] of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), L = new THREE.Vector3(0.4, 0.85, 0.35).normalize(), nv = new THREE.Vector3(); let o = 0;
    for (const [g, c] of list) { const p = g.attributes.position, nn = g.attributes.normal;
      for (let i = 0; i < p.count; i++, o++) { pos[o * 3] = p.getX(i); pos[o * 3 + 1] = p.getY(i); pos[o * 3 + 2] = p.getZ(i); nv.set(nn.getX(i), nn.getY(i), nn.getZ(i)); const k = 0.55 + 0.45 * Math.max(0, nv.dot(L));   // 光は焼き込み（場の灯りに頼らない）
        col[o * 3] = c.r * k; col[o * 3 + 1] = c.g * k; col[o * 3 + 2] = c.b * k; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeBoundingSphere(); return g; };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const G = new THREE.Group(); G.name = 'mokujin'; const body = new THREE.Group(); G.add(body);
  const bm = new THREE.Mesh(bake(parts), mat); bm.name = 'mokujin-body'; body.add(bm);
  parts.length = 0; add(new THREE.BoxGeometry(0.06, 0.06, 0.8), WOOD, T(0, 0, 0.4)); add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 6), ROPE, new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(T(0, 0, 0.06)));
  const arm = new THREE.Group(); arm.position.set(-0.2, 1.32, 0); const am = new THREE.Mesh(bake(parts), mat); am.name = 'mokujin-arm'; arm.add(am); body.add(arm);   // 右の肩（相手の向き＝+z が前）
  G.userData.keep = true;
  const MK = { G, body, arm, tilt: 0, tv: 0, roll: 0, rv: 0, swing: 0, yaw: 0, guard: 0, e: null, stat: { tris: 0 } };
  // 技ごとの応え（監査：修練は技が何をするかを見せる場）。崩し切り＝体ごと大きく後ろへ傾き、ばねで揺れ戻る。居合切り＝腕（得物）が頭の前へ上がって受けの形で止まる
  MK.react = (k) => { if (k === 'kuzushi') { MK.tv -= 9.5; MK.side = -(MK.side || -1); MK.rv += MK.side * 3.2; MK.guard = 0; } else if (k === 'iaigiri') { MK.guard = 0.85; MK.tv -= 2.2; } };
  MK.stat.tris = (bm.geometry.attributes.position.count + am.geometry.attributes.position.count) / 3;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), qR = new THREE.Quaternion(), eR = new THREE.Euler(), qG = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.8, 0.62, 0.3).normalize());
  MK.tick = (S, e, rdt) => { if (!e || !e.root) return;
    if (G.parent !== e.root) { e.root.add(G); MK.e = e; }
    for (const c of e.root.children) if (c !== G && c.visible) c.visible = false;   // 人物の姿・板・影は隠す（毎コマ。chars.js が戻しても隠し直す）
    if (e.cloth && e.cloth.group) e.cloth.group.visible = false; if (e.streamers) for (const st of e.streamers) if (st.group) st.group.visible = false;
    const a = S.action, gt = S.gt; let sw = -0.25;   // 腕の角度（x 回り。−＝上げる、＋＝前へ下ろす）
    if (a && !a.resolved) { const tw = Math.max(0.05, a.T - a.t0), u = clamp((gt - a.t0) / tw, 0, 1), dn = clamp((gt - (a.T - 0.1)) / 0.1, 0, 1); sw = -0.25 - 1.9 * Math.sin(Math.PI / 2 * u) + 2.9 * dn * dn; }
    else if (a && a.resolved && gt < a.T + 0.4) sw = a.res === 'parry' || a.res === 'perfect' || a.res === 'kuzushi' ? -1.6 : 0.9;   // 弾かれた腕は跳ね上がる
    const dt = Math.min(rdt, 1 / 30);
    if (MK.guard > 0) MK.guard -= dt;   // 居合切りを受けた形：腕（得物）を顔の前へ横一文字に構える（右肩から左上へ。後ろから見て横の棒＝受けと読める）
    const kA = 1 - Math.exp(-rdt * 22); MK.swing += (sw - MK.swing) * kA; MK.yaw += ((MK.guard > 0 ? 1 : 0) - MK.yaw) * (1 - Math.exp(-rdt * (MK.guard > 0 ? 34 : 10)));
    qR.setFromEuler(eR.set(MK.swing, 0, 0)); arm.quaternion.copy(qR).slerp(qG, MK.yaw);
    const tl = S.mode === 'broken' ? -0.5 : S.mode === 'staggered' ? -0.28 : S.mode === 'falling' ? -0.9 : 0;   // 崩れ＝後ろへ傾く（倒れない：落ちの間も傾くだけ。戻りは combat.js の修練の決まり）
    MK.tv += (70 * (tl - MK.tilt) - 6 * MK.tv) * dt; MK.tilt = clamp(MK.tilt + MK.tv * dt, -1.25, 0.6);   // ばね（揺れ戻る）：ω≈8.4、減衰 0.36
    MK.rv += (70 * -MK.roll - 6 * MK.rv) * dt; MK.roll = clamp(MK.roll + MK.rv * dt, -0.6, 0.6);
    body.rotation.x = MK.tilt; body.rotation.z = MK.roll; };
  return MK;
}
