// arms.js（slice2、docs/100 §3・docs/78 §62）：得物の種類の見せ方と音。規則は combat.js（技 okesa・onagi・oover・iai・ya、高い所 S.hOf）。ここは読むだけ。
//   弓：弦（3 点の線＝弓の上の端・番えた所・下の端）、番えた矢（予兆の間）、飛ぶ矢（放ってから刃の届く時刻まで。弾かれると折れて散る＝fx.shards）。
//   居合：予兆（起こり＋溜め）の間、鞘と刃が熱を帯びて光る（chars.js の edgeT＝shade.js の uEdge。鞘も kind 5）。静止の間は光らない。
//   音（R.audio.sfx。聞いて確かめていない。鳴らした記録は R.audio.log）：大太刀＝構えの踏み込み（stamp）・落ちの頭の重い風（heave）。居合＝鯉口（koiguchi）・吸う息（inhale は combat の tell の held）。
//     弓＝引き絞りの軋み（creak）・放つ弦の音（whoosh を速く）。描画は弓の居るステージだけ（弦 1・矢 2）
import * as THREE from 'three';
import { COL } from './fx.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function makeArms(o) {
  const { R, hero, getEnemy, fx, ride } = o, A = { stat: { arrows: 0, broke: 0, sfx: {} }, fly: null, nock: false };
  const sfx = (n, op) => { A.stat.sfx[n] = (A.stat.sfx[n] || 0) + 1; try { if (R.audio && R.audio.sfx) R.audio.sfx(n, op || {}); } catch (e) { /* 無音でも進む */ } };
  let mk = null;
  const make = () => { if (mk) return mk;   // 矢：細い軸＋白い矢羽＋光る鏃（一つの形・頂点の色）。長さ 0.9m、+z が鏃
    const parts = [[new THREE.CylinderGeometry(0.011, 0.011, 0.9, 6), 0x8a6a48, 0], [new THREE.ConeGeometry(0.024, 0.08, 6), 0xf4f6ff, 0.47], [new THREE.BoxGeometry(0.05, 0.004, 0.16), 0xf2eee6, -0.36], [new THREE.BoxGeometry(0.004, 0.05, 0.16), 0xf2eee6, -0.36]];
    const P = [], Cl = []; for (const [g0, hex, y] of parts) { const g = g0.toNonIndexed(); if (g0.type === 'BoxGeometry') g.rotateX(Math.PI / 2); g.translate(0, y, 0); g.rotateX(Math.PI / 2); const c = new THREE.Color(hex), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); Cl.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    const fly = new THREE.Mesh(geo, mat), nock = new THREE.Mesh(geo, mat); fly.name = 'arrow'; nock.name = 'arrowNock'; for (const m of [fly, nock]) { m.frustumCulled = false; m.visible = false; ride.add(m); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xf0ece0, fog: false })); str.name = 'bowString'; str.frustumCulled = false; str.visible = false; ride.add(str);
    return (mk = { fly, nock, str }); };
  let GL = null;
  const glow = () => { if (GL) return GL; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,190,110,0.7)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    GL = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); GL.name = 'koiguchiGlow'; GL.frustumCulled = false; GL.visible = false; ride.add(GL); return GL; };
  const _a = V(), _b = V(), _c = V(), _d = V(), _t = V(), _q = new THREE.Quaternion(), Z = V(0, 0, 1);
  const orient = (m, from, to) => { _d.copy(to).sub(from); const l = _d.length() || 1; m.quaternion.setFromUnitVectors(Z, _d.multiplyScalar(1 / l)); };
  const L = (w) => ride.worldToLocal(w);
  // 出来事（模擬の 'k'）：予兆・放つ・当たり
  R.bus.on('k', (ev) => { const S = R.combat && R.combat.sim && R.combat.sim(), e = getEnemy(); if (!S || !e) return; const a = S.action, wpn = S.E && S.E.wpn;
    if (ev.type === 'tell') {
      if (wpn === 'odachi' && /^o(kesa|nagi|over)$/.test(ev.name)) sfx('stamp', { rate: 0.7, gain: 1 });
      else if (ev.name === 'iai') sfx('koiguchi');
      else if (ev.name === 'ya') sfx('creak', { rate: 1.25, gain: 1.4 }); }
    else if (ev.type === 'strike') {
      if (/^o(kesa|nagi|over)$/.test(ev.name)) sfx('heave', { rate: 0.62 });
      else if (ev.name === 'ya' && a) { const m = make(); e.root.updateMatrixWorld(true); const from = e.lhand ? e.lhand(V()) : e.grip(V()); A.fly = { id: a.id, t0: S.gt, dur: a.S, from: L(from), done: '' }; A.stat.arrows++; sfx('whoosh', { rate: 1.7, gain: 0.9 }); m.fly.visible = true; } }
    else if (A.fly && a && a.id === A.fly.id && /^(parry|perfect|block|hit|miss|mikiri|dodge)$/.test(ev.type)) {
      A.fly.done = ev.type; A.fly.at = S.gt;
      if (ev.type === 'parry' || ev.type === 'perfect' || ev.type === 'block') { const m = make(); const p = m.fly.position.clone(), w = ride.localToWorld(p.clone()), dir = V(0, 0, 0.45).applyQuaternion(m.fly.quaternion);   // 弾かれた矢は折れて散る
        const wa = ride.localToWorld(p.clone().sub(dir)), wb = ride.localToWorld(p.clone().add(dir)); if (fx && fx.shards) fx.shards(wa, wb, 0.1, ev.type === 'perfect' ? 9 : 6, 1); m.fly.visible = false; A.fly = null; A.stat.broke++; void w; } }
    else if (ev.type === 'fightStart' || ev.type === 'defeat' || ev.type === 'turn') { A.fly = null; if (mk) mk.fly.visible = false; } });
  // 毎コマ（present.js の update の中から）
  A.tick = (S, e, rdt) => {
    const yumi = !!(S && e && !e.disposed && e.role === 'yumi' && e.root.visible), a = S && S.action;
    // 居合：予兆の間、鞘と刃が光る（静止の間は 0）。他の相手は触らない
    if (e && e.role === 'iai') { let k = 0; if (a && a.name === 'iai' && !a.resolved) { const u = clamp((S.gt - a.t0) / Math.max(0.05, a.T - a.S - a.t0), 0, 1); k = S.gt < a.T - a.S ? 0.12 + 0.88 * u * u : 1; } e.edgeT = k;
      // 鯉口の光（遊びの距離では刃の縁の光だけでは小さすぎた＝撮って確かめた）：柄と鯉口の所（右手）に暖の光の玉が膨らみ、周りの路面と体を照らす。静止の間は無い
      const g = glow(); if (k > 0.01 && e.root.visible) { e.root.updateMatrixWorld(true); const w = e.grip(_t); g.position.copy(L(w.clone())); const sz = 0.25 + 0.75 * k; g.scale.set(sz, sz, sz); g.material.opacity = Math.min(1, 0.25 + 0.75 * k); g.visible = true; if (fx && fx.lightAt) fx.lightAt(w, COL.warm, 0.12 + 0.5 * k, 0.05, 1); } else g.visible = false; }
    else if (GL) GL.visible = false;
    if (!yumi && !mk) return;
    const m = make();
    // 弦と番えた矢
    if (yumi && e.tip && e.tail) { e.root.updateMatrixWorld(true); e.tip(_a); e.tail(_b); const lh = e.lhand ? e.lhand(_c) : null;
      const drawing = a && a.name === 'ya' && !a.resolved && S.gt < a.T - a.S && S.gt > a.t0 + a.O * 0.5, mid = _d.copy(_a).lerp(_b, 0.5);
      let nk = mid; if (drawing && lh) { const pull = clamp((S.gt - a.t0 - a.O * 0.5) / Math.max(0.05, a.O * 0.5 + a.W * 0.6), 0, 1); nk = mid.clone().lerp(lh, pull); }
      const pa = m.str.geometry.attributes.position; const la = L(_a.clone()), ln = L(nk.clone()), lb = L(_b.clone()); pa.setXYZ(0, la.x, la.y, la.z); pa.setXYZ(1, ln.x, ln.y, ln.z); pa.setXYZ(2, lb.x, lb.y, lb.z); pa.needsUpdate = true; m.str.visible = true;
      if (drawing) { const g = e.grip(_t), lg = L(g.clone()), dir = lg.clone().sub(ln).normalize(); m.nock.position.copy(ln).addScaledVector(dir, 0.45); orient(m.nock, ln, lg); m.nock.visible = true; } else m.nock.visible = false; }
    else { m.str.visible = false; m.nock.visible = false; }
    // 飛ぶ矢：放った所 → 主人公の胸（刃の届く時刻 T に着く）。空を切った矢は飛び続けて消える
    const F = A.fly; if (!F) { m.fly.visible = false; return; }
    const u = (S.gt - F.t0) / Math.max(0.05, F.dur); if (u > (F.done ? 1.8 : 1.05) || (F.done === 'hit' && S.gt - F.at > 0.06) || S.mode === 'defeat') { A.fly = null; m.fly.visible = false; return; }
    const to = F.to || L(hero.chest(V())); if (F.done) F.to = F.to || to; const p = F.from.clone().lerp(to, u); p.y += Math.sin(Math.PI * clamp(u, 0, 1)) * 0.12;
    const p2 = F.from.clone().lerp(to, u + 0.02); p2.y += Math.sin(Math.PI * clamp(u + 0.02, 0, 1)) * 0.12; m.fly.position.copy(p); orient(m.fly, p, p2); m.fly.visible = true;
  };
  return A;
}
