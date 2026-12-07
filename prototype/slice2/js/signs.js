// signs.js（docs/100 §6「何を目指しているのか分からない」）：情報を消すのではなく、世界の物に載せる。文字は使わない。
//   (1) 目的＝道の先の祭り（ステージ1）：坂の下（道の消える先）に、ステージの終わりの祭り（櫓・提灯の列・吊った提灯の綱）を常に置く。
//       倒したセットの分だけ近づき（330m → 110m）、灯が櫓から手前へ一つずつ増える。形は箱と板、頂点の色だけ（絵 0 枚）。描画は 1 回
//   (2) 道程＝電柱の短冊（ステージ1）：形は stage1.js（街のバッチの中）。ここは倒したセットの数を mat.js の uTanz へ書くだけ（なめらかに増える）
//   (3) 相手の崩れ＝得物の罅：相手ごとに own.uCrack（shade.js）。体幹の崩し（R.state.enemy.posture、0〜1）が増えるほど白い罅が増え、崩れ切った（とどめが入る）間は光って脈打つ。
//       相手が何人いても人物ごとに値を持つ（crack(C, posture, ready) を、多対一の側から人物ごとに呼べる）。前の相手（倒れた体）は最後の罅のまま
//   (4) 自分の体＝板の灯：主人公の板の裏の帯（chars.js の kind 8、own.uBoard）。傷（ui.js の視界の藍と同じ hp）で暗くなり、深手（35% 未満）では同じ鼓動の拍で明滅
//   墨の点（セットの切れ目だけ 2 秒）は画面の層（home.js・ui.css）。
//   呼び口：present.js の PR.update の終わりで update(rdt)。?nosigns で全部切る（比べる用）
import * as THREE from 'three';
import { U, GLSL_BEND, GLSL_SKY, GLSL_FOG, NOON } from './mat.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ── 祭りの形：x＝道の横、y＝上、z＝手前（+）。原点＝櫓の足元。遠くから読めるよう大きめ（櫓 24m、提灯 1.3m）。lanterns の idx は 0（櫓）→ 1（手前）の順 ──
function festivalGeo() {
  const pos = [], col = [], idx = [], ix = [], add = (p, c, li) => { pos.push(p[0], p[1], p[2]); col.push(c[0], c[1], c[2]); idx.push(li); };
  const quad = (a, b, c, d, cl, li = -1) => { const n = pos.length / 3; add(a, cl, li); add(b, cl, li); add(c, cl, li); add(d, cl, li); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const box = (x0, y0, z0, x1, y1, z1, cl, li = -1, top = true) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cl, li);                                  // 前
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cl.map((v) => v * 0.8), li);             // 後
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cl.map((v) => v * 0.88), li);            // 左
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cl.map((v) => v * 0.88), li);            // 右
    if (top) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cl.map((v) => v * 1.05), li); };
  const S = [0.16, 0.17, 0.24], WOOD = [0.24, 0.20, 0.22], RED = [0.70, 0.10, 0.08], WHITE = [0.86, 0.85, 0.82];
  // 櫓：4 本の脚・二段の台・紅白の幕・屋根（寄棟の三角 4 枚）・頂の飾り
  const W = 4.2, Hd = 11.5, Hr = 19.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * W - 0.35, 0, sz * W - 0.35, sx * W + 0.35, Hr, sz * W + 0.35, WOOD);
  box(-W - 0.6, Hd - 0.5, -W - 0.6, W + 0.6, Hd, W + 0.6, WOOD);                      // 台
  for (let k = 0; k < 14; k++) { const x0 = -W - 0.6 + (2 * W + 1.2) * k / 14, x1 = -W - 0.6 + (2 * W + 1.2) * (k + 1) / 14;   // 紅白の幕（前と左右）
    quad([x0, Hd - 3.0, W + 0.62], [x1, Hd - 3.0, W + 0.62], [x1, Hd - 0.5, W + 0.62], [x0, Hd - 0.5, W + 0.62], k % 2 ? WHITE : RED); }
  for (const sx of [-1, 1]) for (let k = 0; k < 14; k++) { const z0 = -W - 0.6 + (2 * W + 1.2) * k / 14, z1 = -W - 0.6 + (2 * W + 1.2) * (k + 1) / 14, x = sx * (W + 0.62);
    if (sx < 0) quad([x, Hd - 3.0, z0], [x, Hd - 3.0, z1], [x, Hd - 0.5, z1], [x, Hd - 0.5, z0], k % 2 ? WHITE : RED); else quad([x, Hd - 3.0, z1], [x, Hd - 3.0, z0], [x, Hd - 0.5, z0], [x, Hd - 0.5, z1], k % 2 ? WHITE : RED); }
  box(-W - 0.4, Hd + 1.6, -W - 0.4, W + 0.4, Hd + 2.0, W + 0.4, WOOD, -1, false);     // 手すり
  { const E = W + 2.2, y0 = Hr, y1 = Hr + 4.2, R0 = [0.14, 0.13, 0.20];                 // 屋根
    quad([-E, y0, E], [E, y0, E], [0, y1, 0], [0, y1, 0], R0); quad([E, y0, -E], [-E, y0, -E], [0, y1, 0], [0, y1, 0], R0.map((v) => v * 0.8));
    quad([-E, y0, -E], [-E, y0, E], [0, y1, 0], [0, y1, 0], R0.map((v) => v * 0.9)); quad([E, y0, E], [E, y0, -E], [0, y1, 0], [0, y1, 0], R0.map((v) => v * 0.9));
    box(-0.25, y1 - 0.2, -0.25, 0.25, y1 + 2.6, 0.25, S); }
  const lan = [];   // [x, y, z, 大きさ]
  // 吊った提灯の綱：櫓の頂から左右と手前へ 6 本、垂れながら下りる
  for (const [ex, ez] of [[-17, 6], [17, 6], [-15, 26], [15, 26], [-9, 44], [9, 44]]) { const a = [0, Hr + 1.0, 0], b = [ex, 5.5, ez], N = 9;
    for (let k = 0; k < 24; k++) { const t0 = k / 24, t1 = (k + 1) / 24, P = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 2.2 * Math.sin(Math.PI * t), lerp(a[2], b[2], t)], p0 = P(t0), p1 = P(t1);
      quad([p0[0], p0[1] - 0.07, p0[2]], [p1[0], p1[1] - 0.07, p1[2]], [p1[0], p1[1] + 0.07, p1[2]], [p0[0], p0[1] + 0.07, p0[2]], S); }
    for (let k = 1; k <= N; k++) { const t = k / (N + 1), p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 2.2 * Math.sin(Math.PI * t) - 0.75, lerp(a[2], b[2], t)]; lan.push([p[0], p[1], p[2], 1.15, Math.hypot(p[0], p[2])]); } }
  // 参道の提灯の列：道の両脇に竿を立て、櫓から手前 70m まで
  for (const sx of [-1, 1]) for (let z = 9; z <= 76; z += 5.6) { const x = sx * 6.8; box(x - 0.12, 0, z - 0.12, x + 0.12, 5.2, z + 0.12, S); lan.push([x, 4.4, z, 1.3, z + 3]); }
  lan.sort((p, q) => p[4] - q[4]);
  lan.forEach((L, i) => { const li = i / (lan.length - 1) * 0.999, s = L[3], [x, y, z] = L;   // 提灯：胴（8 角を箱 2 つで）と上下の黒い枠
    box(x - s * 0.36, y - s * 0.5, z - s * 0.36, x + s * 0.36, y + s * 0.5, z + s * 0.36, [1, 1, 1], li);
    box(x - s * 0.28, y + s * 0.5, z - s * 0.28, x + s * 0.28, y + s * 0.62, z + s * 0.28, S);
    box(x - s * 0.28, y - s * 0.62, z - s * 0.28, x + s * 0.28, y - s * 0.5, z + s * 0.28, S, -1, false); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aLi', new THREE.Float32BufferAttribute(idx, 1)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += 400;   // 坂で曲げて描くので、外れ判定は広く（描画は 1 回）
  return { g, lanterns: lan.length, tris: ix.length / 3 };
}
function festivalMat() {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, { uFest: { value: 0 }, uFestK: { value: 0.5 } }), vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${GLSL_BEND}
attribute float aLi; varying vec3 vW, vC; varying float vLi;
void main(){ vC = color; vLi = aLi; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(bendW(w.xyz), 1.0); }`,
    fragmentShader: /* glsl */`
uniform vec3 uSunCol, uSkyCol, uWarmCol; uniform float uDbg, uFest, uFestK, uTime; varying vec3 vW, vC; varying float vLi;
${GLSL_SKY}
${GLSL_FOG}
void main(){
  vec3 col = vC * (uSkyCol * 0.95 + uWarmCol * 0.4 + uSunCol * 0.18); float em = 0.0;   // 影絵：空の光に沈む（遠景の板と同じ考え）
  if (vLi >= 0.0) {   // 提灯：灯った物は暖かく光る（ブルームでにじむ）。まだの物は薄い紙の白
    float on = smoothstep(0.0, 0.03, uFest - vLi), fl = 0.92 + 0.08 * sin(uTime * 3.1 + vLi * 61.0);
    col = mix(vec3(0.72, 0.70, 0.68) * (uSkyCol * 0.8 + uWarmCol * 0.5), vec3(3.4, 1.55, 0.55) * fl, on); em = on; }
  vec3 f = applyFog(col, vW); col = mix(col, f, vLi >= 0.0 ? uFestK * 0.45 : uFestK);
  if (uDbg > 0.5) { gl_FragColor = vec4(0.0, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), em, 0.0); return; }
  gl_FragColor = vec4(col, 0.0);
}`,
  });
}

export function makeSigns(o) {
  const { R, hero, getEnemy, ride } = o, Q = R.query || new URLSearchParams(location.search), OFF = Q.has('nosigns');
  const SG = R.stages && R.stages.current ? R.stages : null;
  const st = { done: 0, of: 11, fest: 0, festD: 330, tanz: 0, crack: new Map(), stat: {} };
  // 倒したセットの数：duel:start（その組の番号）と set:clear（その組＋1）で決める。タイトル・やり直しでは R.state から読み直す
  if (R.bus) {
    R.bus.on('duel:start', (d) => { if (d && Number.isFinite(+d.set)) st.done = +d.set; });
    R.bus.on('set:clear', (d) => { if (d && Number.isFinite(+d.set)) { st.done = +d.set + 1; if (d.of) st.of = +d.of; } });
    R.bus.on('title', () => { st.done = 0; });
  }
  // (1) 祭り
  let fest = null;
  if (NOON && !OFF && !Q.has('nofest')) { const F = festivalGeo(); fest = new THREE.Mesh(F.g, festivalMat()); fest.frustumCulled = false; fest.renderOrder = 1; (ride.parent || ride).add(fest); st.stat.fest = { lanterns: F.lanterns, tris: F.tris }; }
  const _p = new THREE.Vector3();
  // (3) 罅：人物ごと。posture 0〜1、ready＝崩れ切った（とどめが入る）
  const crack = (C, posture, ready) => { if (!C || !C.own || !C.own.uCrack) return; let c = st.crack.get(C); if (!c) { c = { v: 0, g: 0 }; st.crack.set(C, c); } c.want = clamp(posture, 0, 1); c.ready = !!ready; c.seen = R.time.real; };
  const tickCrack = (rdt) => { for (const [C, c] of st.crack) { if (C.disposed) { st.crack.delete(C); continue; }
    if (c.want === undefined) continue;
    c.v += (c.want - c.v) * (c.want > c.v ? 1 - Math.exp(-rdt * 14) : 1 - Math.exp(-rdt * 1.5));   // 入る時は速く（弾きの瞬間に罅が走る）、戻る時（息を継ぐ）はゆっくり消える
    c.g += ((c.ready ? 1 : c.want > 0.86 ? 0.35 : 0) - c.g) * (1 - Math.exp(-rdt * 10));
    C.own.uCrack.value.set(clamp(c.v / 0.95, 0, 1) * (c.v > 0.015 ? 1 : 0), c.g, R.time.real); } };
  const S0 = { done: -1, e: null, reset: false };
  if (R.bus) R.bus.on('duel:start', () => { S0.reset = true; });   // 新しい相手・やり直し：罅は 0 から
  const update = (rdt) => {
    if (OFF) return; rdt = rdt || 1 / 60;
    const S = R.combat && R.combat.sim ? R.combat.sim() : null, rs = R.state || {};
    if (S0.done < 0 && Number.isFinite(rs.set)) st.done = rs.set | 0; S0.done = 0;
    if (Number.isFinite(rs.sets) && rs.sets > 0) st.of = rs.sets;
    const p = clamp(st.done / Math.max(1, st.of), 0, 1);
    // (2) 短冊：倒した数へなじむ（風の強さの 2.5 秒と同じくらい）
    st.tanz += (st.done - st.tanz) * (1 - Math.exp(-rdt / 0.9)); if (Math.abs(st.done - st.tanz) < 0.002) st.tanz = st.done; U.uTanz.value = st.tanz;
    // (1) 祭り：道の先（主人公の前、道の中央）に。近づく・灯が増えるのは、倒した後の間になじむ
    if (fest) { st.fest += (p - st.fest) * (1 - Math.exp(-rdt / 1.4)); const D = lerp(270, 95, st.fest);
      hero.root.getWorldPosition(_p); fest.position.set(0, 0, _p.z - D); fest.updateMatrixWorld();
      fest.material.uniforms.uFest.value = 0.08 + 0.92 * st.fest;   // はじめから櫓の灯だけは見える（何かが先にある）
      fest.material.uniforms.uFestK.value = lerp(0.62, 0.32, sm(st.fest)); st.festD = D; }
    // (3) 今の相手の罅
    const e = getEnemy && getEnemy(), en = rs.enemy;
    if (e && (e !== S0.e || S0.reset)) { S0.e = e; S0.reset = false; const c = st.crack.get(e); if (c) { c.v = 0; c.g = 0; c.want = 0; } }
    if (st.force && e) crack(e, st.force[0], st.force[1]);   // 確かめ用（tools/signs_shot.js の CRACK=）
    else if (e && S && en && !['arrive', 'title'].includes(en.st)) crack(e, en.posture, en.st === 'broken');
    else if (e && S && en && en.st === 'arrive') crack(e, 0, false);
    tickCrack(rdt);
    // (4) 板の灯：hp 1＝灯る（0.55）、傷ほど暗く。深手（35% 未満）は拍で明滅（ui.js の視界の藍と同じ値）
    if (hero && hero.own && hero.own.uBoard) { const v = R.ui && R.ui.vital, hp = v ? v.hp : 1, on = v ? v.on : false, pulse = v ? v.pulse : 0, k = v ? v.kick : 0;
      const glow = st.forceHp != null ? 0.12 + 0.5 * sm((st.forceHp - 0.2) / 0.8) : on ? 0.12 + 0.5 * sm((hp - 0.2) / 0.8) + 1.6 * pulse : 0.45, dim = on ? sm((0.8 - hp) / 0.6) * 0.85 * (1 - 1.3 * pulse) + 0.5 * k : 0;
      hero.own.uBoard.value.set(Math.max(0, glow), clamp(dim, 0, 1)); }
  };
  const api = { update, crack, st, mesh: fest }; R.signs = api; return api;   // R.signs.crack(人物, 崩れ 0〜1, とどめが入るか)：多対一の側から相手ごとに呼べる
}
