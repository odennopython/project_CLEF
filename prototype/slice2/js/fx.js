// fx.js：手応えを「光」で作る（docs/68 §3.2 の作り替え、docs/69 §6.2-6）。記号（補色コマ・網点・星形の札・描き文字・虹尾・GO!）は使わない。
// 光は加算の HDR で、alpha は 0 を書く（後処理の alpha＝空の抜け／水たまりを壊さない）。ブルームでにじむ。
// 教科書 原理18（docs/67、H01「加算合成だけに頼らない。暗い色を混ぜ、どんな背景でもコントラストで目立たせる」）：火花の筋と接点のフレア・予兆のきらめきの下に、
//  同じ形を太く広げた「翳りの板」を乗算で先に描く（藍紫へ沈める）。乗算なので明るい夕空の上でだけ強く効き、暗い人物・路面の上ではほとんど変わらない＝空を背にした時だけ暗い縁が立つ。
//  翳りの板は深さだけを接点より 1.5m 奥へ押し出して深度テストを掛ける（画面の位置と大きさは同じ）＝人物（接点から ±0.5m ほど）には掛からず、その奥の明るい道の奥・空・壁にだけ掛かる（予兆と顔を沈めない）。
//  alpha（空の抜け）も同じ割合で下げる：一拍の白飛びと光芒は空の alpha から足されるので、そのままだと翳りが白に埋もれる。
//  ・火花：刃の接点から飛ぶ短い光の筋（速度の向きに伸ばした板）。白＝弾いた／青白＝弾かれた・受けた／金＝斬れた／藍＝斬られた（docs/01「火花の色の固定」）
//  ・接点の小さなフレア：芯のにじみ＋横の筋＋細い4本の光条（0.1〜0.2秒）。点光源として路面・壁・人物を照らす（mat.js／shade.js の uFxPos）
//  ・刃の光の帯：斬りの刃の軌跡を光の帯で残す。帯の中心が周りを照らす
//  ・予兆の印（技ごと。docs/01「予兆の印を技ごとに」）：横斬り＝棒の先のきらめき／突き＝主人公の首の高さを横切る光の線／足払い＝路面の光の弧。着弾 0.17 秒前に白く太く
//  ・刃の通り道：差（斬れる時間）のあいだ、二人のあいだの路面に落ちる暖かい光の帯（残りの長さで弱まる。一拍は 1.7 倍の幅。立ち直りの予兆は珊瑚色で明滅）
//  ・とどめの光の一線：相手の胸の高さを横切る長い光の線、その後の静けさ（露出を少し落とす）
// 粒と帯は「乗り物の座標」（rideGroup の子）に置く＝二人と一緒に進む。照明の位置だけ世界座標へ直して渡す。
// 2026-12-02 の続き（docs/75 §10、原理13「やり過ぎてちょうど」・原理10「重ねる」）：静かすぎた手応えを大きくした。全画面の色面は使わない（P5 の文法は戻さない）。
//  ・斬り＝刃の軌跡に沿った太く長い光の弧（刃の根元近くから刃の先の外 35〜60% まで＝空気が切れる残像。新しい所ほど白く熱く、古い所ほど細く尖る三日月）
//    ＋当たりで世界が応える：舞う光の粒（ゆっくり昇る）・路面の水しぶき・3太刀目ととどめは花びら（光を拾う）。弧の中心が周りを照らす
//  ・弾き＝火花の量と、路面で跳ねる火花（光の跳ね）。一拍＝人物の奥に開く逆光（深さで人物の後ろにだけ描く「背の光」）と光芒
//  ・とどめ＝太い光の一線＋その外の淡い光の帯（空を背に走る）→ 静けさ → 日が差す（main.js が光の状態を変える）
//  ・三角形を増やさない工夫：火花の板は生きている物だけを前へ詰めて描く（setDrawRange）＝ふだんは 0 枚
import * as THREE from 'three';
import { makeWind } from './wind.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BLEND = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
const MUL = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor, transparent: true, depthWrite: false };   // 乗算（dst×src）。alpha（空の抜け）も同じ割合で下げる＝白飛び・光芒の中でも翳りが残る
const DARK = new THREE.Color(0.13, 0.10, 0.24);   // 翳りの色（乗算の係数。藍紫＝新海調の陰の色。灰色にしない）
export const SHADOW = { spark: 1.0, flare: 1.0, wide: 4.0, flareSize: 2.0, push: 1.5 };   // 翳りの強さ（0＝旧＝加算だけ）。?nodark で 0
export const COL = {   // HDR（リニア）
  white: new THREE.Color(9.0, 8.2, 7.2), ice: new THREE.Color(3.2, 5.4, 8.0), gold: new THREE.Color(9.0, 5.6, 2.0), bruise: new THREE.Color(2.2, 2.4, 6.4),   /* 斬られた藍：暗い地でも見えるよう芯を明るく（旧 0.9, 0.95, 2.6。docs/76 §6-17） */ petal: new THREE.Color(2.4, 1.35, 1.5), sun: new THREE.Color(6.0, 3.4, 1.6), coral: new THREE.Color(8.0, 2.6, 1.9), warm: new THREE.Color(7.0, 4.6, 2.4),
};
const colOf = (c) => { if (c && c.isColor) return c; const s = String(c || '').toLowerCase(); return s === '#9fdcff' ? COL.ice : s === '#ffd21f' ? COL.gold : s === '#4d4fa8' ? COL.bruise : COL.white; };

export function makeFx(o) {
  const { scene, ride, camera, MU } = o;   // ride＝乗り物の座標の Group
  const group = new THREE.Group(); ride.add(group);
  const F = { group, light: [{ p: V(), c: new THREE.Color(), t: 0, d: 1 }, { p: V(), c: new THREE.Color(), t: 0, d: 1 }], stat: { sparks: 0 } };
  // 眩しさの元栓（docs/78 §12）：gain＝光の効果の明るさ（設定「光：弱く 0.6／切る 0.35」で main.js が下げる）。off＝?off= で種類ごとに切る（原因の切り分け用）
  // CAP＝種類ごとの「生きている数」の上限。どれも輪の形の置き場（古い物から上書き）か、毎コマ 0 から置き直す物なので、上限を超えて溜まらない。F.count() が毎コマの数、F.peak が通しの最大
  F.gain = 1; F.off = o.off || {}; F.CAP = { sparks: 360, flares: 4, trail: 64, board: 29, wind: 260, gusts: 3, glow: 1, lines: 4, plates: 3 }; F.peak = {};

  // ── 光の筋（火花）：N 枚の板。CPU で毎コマ詰める ──
  const N = 520, sp = [];
  const gS = new THREE.BufferGeometry(), aA = new Float32Array(N * 4 * 3), aB = new Float32Array(N * 4 * 3), aC = new Float32Array(N * 4 * 4), aS = new Float32Array(N * 4 * 2), idx = [];
  for (let i = 0; i < N; i++) { const k = i * 4; aS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gS.setAttribute('position', new THREE.BufferAttribute(aA, 3)); gS.setAttribute('aB', new THREE.BufferAttribute(aB, 3)); gS.setAttribute('aC', new THREE.BufferAttribute(aC, 4)); gS.setAttribute('aS', new THREE.BufferAttribute(aS, 2)); gS.setIndex(idx);
  const mS = new THREE.ShaderMaterial(Object.assign({ uniforms: { uRes: { value: new THREE.Vector2(1280, 720) } },
    vertexShader: `attribute vec3 aB; attribute vec4 aC; attribute vec2 aS; uniform vec2 uRes; varying vec4 vC; varying vec2 vS;
      void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = a.xy / a.w, sb = b.xy / b.w; vec2 d = (sb - sa) * uRes; float L = length(d); vec2 t = L > 1e-3 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-t.y, t.x);
        vec4 p = mix(a, b, aS.y); float w = max(1.6, aC.w * uRes.y / max(p.w, 0.05));   // 太さ（画素）。遠くでも 1.6px を下回らない
        p.xy += n * aS.x * w / uRes * p.w; p.xy += t * (aS.y * 2.0 - 1.0) * w * 0.5 / uRes * p.w; gl_Position = p; vC = aC; vS = aS; }`,
    fragmentShader: `varying vec4 vC; varying vec2 vS; void main(){ float e = 1.0 - abs(vS.x); e = e * e; float tail = mix(0.25, 1.0, vS.y); gl_FragColor = vec4(vC.rgb * e * tail, 0.0); }`,
  }, BLEND));
  const mSp = new THREE.Mesh(gS, mS); mSp.frustumCulled = false; mSp.renderOrder = 20; group.add(mSp);
  // 火花の翳り：同じ板を太く（3.2倍、最小 3.5px）広げ、芯の外まで藍紫へ沈める。強さは火花の明るさに比例（着地の水しぶきのような淡い粒はほぼ沈めない）
  const mSd = new THREE.ShaderMaterial(Object.assign({ uniforms: { uRes: mS.uniforms.uRes, uK: { value: SHADOW.spark }, uWide: { value: SHADOW.wide }, uDark: { value: DARK }, uPush: { value: SHADOW.push } },
    vertexShader: `attribute vec3 aB; attribute vec4 aC; attribute vec2 aS; uniform vec2 uRes; uniform float uWide, uPush; varying vec4 vC; varying vec2 vS;
      void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = a.xy / a.w, sb = b.xy / b.w; vec2 d = (sb - sa) * uRes; float L = length(d); vec2 t = L > 1e-3 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-t.y, t.x);
        vec4 p = mix(a, b, aS.y); float w = max(3.5, aC.w * uWide * uRes.y / max(p.w, 0.05));
        p.xy += n * aS.x * w / uRes * p.w; p.xy += t * (aS.y * 2.0 - 1.0) * w * 0.5 / uRes * p.w; float zv = p.w + uPush; p.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * p.w; gl_Position = p; vC = aC; vS = aS; }`,   // 深さだけ uPush（m）奥へ＝人物より奥の物にだけ描く
    fragmentShader: `uniform float uK; uniform vec3 uDark; varying vec4 vC; varying vec2 vS; void main(){ float e = 1.0 - abs(vS.x); e = sqrt(max(e, 0.0)); float tail = mix(0.35, 1.0, vS.y);
      float m = clamp(max(vC.r, max(vC.g, vC.b)) / 6.0, 0.0, 1.0); float k = min(0.9, uK * m * e * tail); gl_FragColor = vec4(mix(vec3(1.0), uDark, k), 1.0 - k * 0.85); }`,
  }, MUL));
  const mSpD = new THREE.Mesh(gS, mSd); mSpD.frustumCulled = false; mSpD.renderOrder = 17; group.add(mSpD);
  for (let i = 0; i < N; i++) sp.push({ on: false, p: V(), v: V(), c: new THREE.Color(), life: 0, age: 0, w: 0.01, len: 0.06, g: 9, drag: 0.2, bounce: 0, flut: 0, ph: 0, tl: 0.14 });
  let spI = 0, bornN = 0;
  F.spark = (pos, dir, color, n) => {   // pos：世界座標。粒は乗り物の座標へ
    if (F.off.sparks) return;
    const c = colOf(color), lp = ride.worldToLocal(pos.clone()), d = dir ? dir.clone().normalize() : V(0, 1, 0);
    n = Math.min(40, Math.round((n || 8) * 1.4));
    for (let i = 0; i < n; i++) { const s = sp[spI++ % N]; s.born = ++bornN; s.on = true; s.age = 0; s.life = 0.18 + Math.random() * 0.32; s.p.copy(lp);
      const r = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.5).add(d).normalize(); s.v.copy(r).multiplyScalar(3 + Math.random() * 6);
      s.c.copy(c).multiplyScalar(0.6 + Math.random() * 0.8); s.w = 0.006 + Math.random() * 0.008; s.g = 7; s.drag = 0.2; s.bounce = 0; s.flut = 0; s.tl = 0.14; }
    F.lightAt(pos, c, 0.10, 0.16);
  };
  const emit = (lp, o) => { const s = sp[spI++ % N]; if (F.off.sparks) return s; s.born = ++bornN; s.on = true; s.age = 0; s.p.copy(lp); s.v.copy(o.v); s.c.copy(o.c); s.life = o.life; s.w = o.w; s.g = o.g; s.drag = o.drag != null ? o.drag : 0.2; s.bounce = o.bounce || 0; s.flut = o.flut || 0; s.ph = Math.random() * 6.28; s.tl = o.tl != null ? o.tl : 0.14; return s; };
  const rnd = (a, b) => a + Math.random() * (b - a), rv = (k) => V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(k);
  // 弾きの火花を足す：数を増やし、路面で跳ねる（光の跳ね）。perfect は長く多く
  F.sparkBurst = (pos, dir, color, n, o = {}) => { const c = colOf(color), lp = ride.worldToLocal(pos.clone()), d = dir ? dir.clone().normalize() : V(0, 1, 0);
    for (let i = 0; i < n; i++) { const r = rv(1.8).add(d).normalize(), sp0 = rnd(2.5, o.fast || 8);
      emit(lp, { v: r.multiplyScalar(sp0), c: c.clone().multiplyScalar(rnd(0.7, 1.5)), life: rnd(0.3, o.long || 0.7), w: rnd(0.011, 0.024), g: 9, drag: 0.3, bounce: 0.45, tl: 0.26 }); } };
  // 舞う光の粒：ゆっくり昇って消える（斬りの弧の上から・接点から）。暗い所では見えにくいので明るめ
  F.motes = (lp, n, color, spread = 0.25) => { const c = colOf(color); for (let i = 0; i < n; i++) emit(lp.clone().add(rv(spread)), { v: V(rnd(-0.5, 0.5), rnd(0.2, 1.0), rnd(0.3, 1.6)), c: c.clone().multiplyScalar(rnd(0.10, 0.28)), life: rnd(0.7, 1.5), w: rnd(0.008, 0.016), g: -0.6, drag: 0.5, flut: 1.2, tl: 0.02 }); };
  // 路面の水しぶき（世界の反応）：足元の水たまりから跳ねる（夕日を拾う暖色）
  F.splash = (lp, n, k = 1) => { for (let i = 0; i < n; i++) emit(V(lp.x + rnd(-0.35, 0.35), 0.03, lp.z + rnd(-0.3, 0.3)), { v: V(rnd(-1.4, 1.4), rnd(1.6, 3.6) * k, rnd(0.4, 3.0)), c: COL.warm.clone().multiplyScalar(rnd(0.10, 0.22)), life: rnd(0.4, 0.75), w: rnd(0.005, 0.010), g: 10, drag: 0.6, tl: 0.07 }); };
  // 花びら（3太刀目・とどめ）：ひらひら落ちる淡い桜色。光を拾って少しだけ光る
  F.petals = (lp, n, spread = 0.6) => { for (let i = 0; i < n; i++) emit(lp.clone().add(rv(spread)), { v: V(rnd(-1.2, 1.2), rnd(0.4, 1.8), rnd(0.5, 2.4)), c: COL.petal.clone().multiplyScalar(rnd(0.45, 0.9)), life: rnd(1.2, 2.2), w: rnd(0.014, 0.022), g: 1.1, drag: 0.55, flut: 3.2, tl: 0.03 }); };
  F.dust = (pos) => {   // 着地：水しぶきの細かい粒（光を拾って光る）
    const lp = ride.worldToLocal(pos.clone());
    for (let i = 0; i < 14; i++) emit(lp.clone().add(V((Math.random() - 0.5) * 0.4, 0.02, (Math.random() - 0.5) * 0.3)), { v: V((Math.random() - 0.5) * 1.6, 1.2 + Math.random() * 1.6, 1 + Math.random() * 2.5), c: COL.warm.clone().multiplyScalar(0.18), life: 0.35 + Math.random() * 0.3, w: 0.004, g: 9 });
  };

  // ── 接点のフレア（板。画面に向ける）──
  const mFl = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uRay: { value: 1 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK, uRay; varying vec2 vU; void main(){ vec2 q = vU; float r = length(q);
      float core = 0.03 / (r * r * 30.0 + 0.03);                                     // 芯のにじみ
      float hs = exp(-abs(q.y) * 60.0) * exp(-abs(q.x) * 2.2) * 0.9;                  // 横の筋（アナモルフィック）
      float an = atan(q.y, q.x); float rays = pow(abs(cos(an * 2.0 + 0.6)), 90.0) * exp(-r * 4.0) * 0.8 * uRay;   // 細い4本の光条
      float a = (core + hs + rays) * smoothstep(1.0, 0.6, r); gl_FragColor = vec4(uCol * a * uK, 0.0); }`,
  }, BLEND, { depthTest: false }));
  // フレアの翳り：芯の外を輪の形に藍紫へ沈める（フレアの加算の上から掛ける＝明るい芯 → 暗い輪 → 空、の順にくっきり分ける。横の筋の先は輪の外へ残る）
  const mFlD = new THREE.ShaderMaterial(Object.assign({ uniforms: { uK: { value: 0 }, uDark: { value: DARK }, uPush: { value: SHADOW.push } },
    vertexShader: `uniform float uPush; varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; float zv = gl_Position.w + uPush; gl_Position.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * gl_Position.w; }`,
    fragmentShader: `uniform float uK; uniform vec3 uDark; varying vec2 vU; void main(){ float r = length(vU);
      float d = smoothstep(0.16, 0.30, r) * (1.0 - smoothstep(0.50, 0.80, r)); /* 輪：芯（中心 0.16 まで）は残し、その外を沈めて外で早く切る */ float k = clamp(uK * d, 0.0, 0.88); gl_FragColor = vec4(mix(vec3(1.0), uDark, k), 1.0 - k * 0.85); }`,
  }, MUL));
  const mkDark = (m) => { const d = new THREE.Mesh(m.geometry, mFlD.clone()); d.frustumCulled = false; d.visible = false; d.renderOrder = 24; group.add(d); m.dark = d; return d; };   // フレアの加算の後に掛ける（下に敷くと芯の筋とにじみに埋もれる）
  const syncDark = (m, k) => { const d = m.dark; d.visible = m.visible && k > 0.002; if (!d.visible) return; d.position.copy(m.position); const r = m.scale.y * SHADOW.flareSize; d.scale.set(r, r, 1); d.material.uniforms.uK.value = k; };   // 正円で、フレアの高さの 2 倍。輪は芯のすぐ外だけ（広く薄い翳りは雲の影に見えて縁にならない）
  const flares = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mFl.clone()); m.frustumCulled = false; m.visible = false; m.renderOrder = 22; group.add(m); mkDark(m); flares.push({ m, age: 9, life: 0.15, size: 0.5, k: 1, dk: 1 }); }
  let flI = 0;
  F.flare = (pos, color, size = 0.6, life = 0.14, k = 1, ray = 1) => { const f = flares[flI++ % flares.length]; life = Math.min(life, 0.45); if (F.off.flares) k = 0;   // 寿命の上限 0.45 秒（強い光は短く）
    f.m.position.copy(ride.worldToLocal(pos.clone())); f.m.material.uniforms.uCol.value.copy(colOf(color)); f.m.material.uniforms.uRay.value = ray; f.age = 0; f.life = life; f.size = size; f.k = k; f.m.material.depthTest = false; const c = colOf(color); f.dk = Math.min(1, Math.max(c.r, c.g, c.b) / 8); f.m.visible = true; return f; };

  // ── 刃の光の弧（斬り）：刃の根元近くから刃の先の外までの軌跡を、太く長い三日月の帯に ──
  // 新しい所（刃のいる所）が一番太く白く熱い。古い所ほど内側の縁が外へ寄って細く尖り、暗くなる。外の縁（刃の先の軌跡）に鋭い光の線、内へ向かって淡い光の膜
  const TN = 64, gT = new THREE.BufferGeometry(), tP = new Float32Array(TN * 2 * 3), tA = new Float32Array(TN * 2 * 2), tI = [];
  for (let i = 0; i < TN - 1; i++) { const a = i * 2; tI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  gT.setAttribute('position', new THREE.BufferAttribute(tP, 3)); gT.setAttribute('aA', new THREE.BufferAttribute(tA, 2)); gT.setIndex(tI);
  const mT = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uHot: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aA; varying vec2 vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uHot; varying vec2 vA; void main(){ float y = vA.y, x = vA.x;
      float rim = exp(-(1.0 - y) * 16.0) * 1.5 + exp(-(1.0 - y) * 4.0) * 0.45;   // 外の縁の鋭い光＋にじみ
      float film = y * y * 0.09;                                                  // 内へ向かう淡い膜（人物を覆わない明るさ）
      float fade = pow(x, 1.7); vec3 c = uCol * (rim + film) * fade;
      c += vec3(1.0, 0.93, 0.82) * uHot * pow(x, 7.0) * exp(-(1.0 - y) * 10.0) * 4.0;   // 刃のいる所だけ白く熱い
      gl_FragColor = vec4(c, 0.0); }`,
  }, BLEND));
  const trail = { mesh: new THREE.Mesh(gT, mT), pts: [], on: false, until: 0, col: COL.gold.clone(), k: 1, ext: 0.35, hot: 0.4 }; trail.mesh.frustumCulled = false; trail.mesh.renderOrder = 21; group.add(trail.mesh);
  F.trailStart = (color, dur = 0.3, k = 1, ext = 0.35, max = 26) => { if (F.off.trail) return; dur = Math.min(dur, 1.2); trail.max = max; trail.on = true; trail.until = dur; trail.age = 0; trail.pts.length = 0; trail.col.copy(colOf(color)); trail.k = k; trail.ext = ext; trail.hot = 0.35; };
  F.trailTint = (color, k = 1, dur, ext) => { if (!trail.on) return F.trailStart(color, dur || 0.3, k, ext); trail.col.copy(colOf(color)); trail.k = k; if (ext) trail.ext = ext; trail.hot = k > 1 ? 1 : 0.5; if (dur) trail.until = Math.max(trail.until, trail.age + dur * 0.6); };   // 当たりで弧の色を決める（振りの始めからの軌跡は残す）
  F.trailPts = () => trail.pts;
  // 刃の先の軌跡を、画面で太さを持つ光の線でもなぞる（後ろからの追走では刃の弧が奥行き方向に寝て、面の帯だけでは細い線にしか見えなかった。docs/75 §12.1）
  const gR = new THREE.BufferGeometry(), rA = new Float32Array((TN - 1) * 4 * 3), rB = new Float32Array((TN - 1) * 4 * 3), rC = new Float32Array((TN - 1) * 4 * 4), rS = new Float32Array((TN - 1) * 4 * 2), rI = [];
  for (let i = 0; i < TN - 1; i++) { const k = i * 4; rS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); rI.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gR.setAttribute('position', new THREE.BufferAttribute(rA, 3)); gR.setAttribute('aB', new THREE.BufferAttribute(rB, 3)); gR.setAttribute('aC', new THREE.BufferAttribute(rC, 4)); gR.setAttribute('aS', new THREE.BufferAttribute(rS, 2)); gR.setIndex(rI);
  const ribbon = new THREE.Mesh(gR, mS.clone()); ribbon.frustumCulled = false; ribbon.renderOrder = 21; ribbon.visible = false; group.add(ribbon);

  // ── 背の光（一拍・とどめ）：人物の奥にだけ開く逆光。深さを接点より奥へ押して深度テスト＝人物の手前には描かれない（翳りの板と同じ作り）──
  const mBG = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uOpen: { value: 0 }, uPush: { value: 1.2 } },
    vertexShader: `uniform float uPush; varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; float zv = gl_Position.w + uPush; gl_Position.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * gl_Position.w; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK, uOpen; varying vec2 vU; void main(){ float r = length(vU); float an = atan(vU.y, vU.x);
      float glow = exp(-r * r * 6.0) * 0.6 + exp(-r * 3.0) * 0.2;
      float rays = (pow(abs(sin(an * 5.0 + 0.4)), 5.0) * 0.22 + pow(abs(sin(an * 3.0 + 1.3)), 9.0) * 0.16) * exp(-r * 2.4);   // 光芒：柔らかく、開くほど長く（放射の星形に見えないよう、尖らせず弱く）
      rays *= smoothstep(uOpen * 1.05, uOpen * 0.2, r) * smoothstep(0.02, 0.15, r);
      float a = (glow + rays) * smoothstep(1.0, 0.85, r); gl_FragColor = vec4(uCol * a * uK, 0.0); }`,
  }, BLEND, { depthTest: true }));
  const bglow = { m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mBG), age: 9, life: 1, size: 1, k: 1 }; bglow.m.frustumCulled = false; bglow.m.visible = false; bglow.m.renderOrder = 16; group.add(bglow.m);
  F.backGlow = (pos, color, size = 2.2, life = 0.9, k = 1, push = 1.2) => { if (F.off.glow) return; life = Math.min(life, 1.2); bglow.m.position.copy(ride.worldToLocal(pos.clone())); mBG.uniforms.uCol.value.copy(colOf(color)); mBG.uniforms.uPush.value = push; bglow.age = 0; bglow.life = life; bglow.size = size; bglow.k = k; bglow.m.visible = true; };

  // ── 予兆の印・刃の通り道・とどめの線：細い帯（世界の線分を画面で太さを持たせる）──
  const mkLine = (ro) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mS.clone()); const g = m.geometry, n = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4 * 4), 4)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 1, 3, 2]);
    m.frustumCulled = false; m.renderOrder = ro; m.visible = false; group.add(m);
    m.set = (a, b, c, w) => { const P = g.attributes.position.array, B = g.attributes.aB.array, Cc = g.attributes.aC.array; for (let k = 0; k < 4; k++) { P.set([a.x, a.y, a.z], k * 3); B.set([b.x, b.y, b.z], k * 3); Cc.set([c.r, c.g, c.b, w], k * 4); } g.attributes.position.needsUpdate = g.attributes.aB.needsUpdate = g.attributes.aC.needsUpdate = true; m.visible = true; };
    return m; };
  const lineThrust = mkLine(19), lineFin = mkLine(23), lineFinG = mkLine(23), lineBlade = mkLine(21);   // lineBlade：構えの刃に乗せる細い光（present.js が毎コマ呼ぶ間だけ。docs/78 §12.4）
  F.bladeGlint = (k) => { F.state.blade = Math.max(F.state.blade || 0, k); F.state.bladeHold = 2; };   // とどめ：芯の線と、その外の淡い光の帯
  // 路面の板（刃の通り道の帯・足払いの弧）：路面に貼る加算の板
  const mRoad = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uArc: { value: 0 }, uW: { value: 0.12 } }, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK, uArc, uW; varying vec2 vU; void main(){ vec2 q = vU * 2.0 - 1.0; float a;
      if (uArc > 0.5) { float r = length(q); float ang = atan(q.x, -q.y); a = exp(-pow((r - 0.8) / uW, 2.0)) * smoothstep(1.6, 0.9, abs(ang)); }   // 足払いの弧：主人公の足元を前から回り込む
      else { a = exp(-pow(q.y / uW, 2.0)) * smoothstep(1.0, 0.75, abs(q.x)); }                                                             // 刃の通り道：横長の光の帯
      gl_FragColor = vec4(uCol * a * uK, 0.0); }`,
  }, BLEND));
  const gap = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mRoad); gap.rotation.x = -Math.PI / 2; gap.frustumCulled = false; gap.visible = false; gap.renderOrder = 18; group.add(gap);
  const arc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mRoad.clone()); arc.rotation.x = -Math.PI / 2; arc.frustumCulled = false; arc.visible = false; arc.renderOrder = 18; arc.material.uniforms.uArc.value = 1; arc.material.uniforms.uW.value = 0.06; group.add(arc);
  const star = { m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mFl.clone()) }; star.m.frustumCulled = false; star.m.visible = false; star.m.renderOrder = 22; group.add(star.m); mkDark(star.m);   // 横斬りの予兆：棒の先のきらめき（フレアの1枚を使う）

  // ── slice2（docs/77 §2.4・§2.8、docs/78）：相手の刃の形（扇・線・円）と、斬れる時間の輪を「路面の光」で見せる。面は薄く、縁を濃く（足払いの広い扇が画面を塗りつぶさない）──
  const mZone = () => new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uFill: { value: 0.25 }, uType: { value: 0 }, uHalf: { value: 1 }, uReach: { value: 3 }, uLw: { value: 0.6 }, uSize: { value: 4 }, uW: { value: 0.07 } }, side: THREE.DoubleSide,
    vertexShader: `uniform float uSize; varying vec2 vP; void main(){ vP = position.xz * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * uSize, 0.0, position.z * uSize, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK, uFill, uType, uHalf, uReach, uLw, uW; varying vec2 vP;
      float band(float d, float w){ return exp(-(d * d) / (w * w)); }
      void main(){ float a = 0.0; float r = length(vP);
        if (uType < 0.5) { float ang = abs(atan(vP.x, vP.y)); float inA = 1.0 - smoothstep(uHalf - 0.02, uHalf + 0.02, ang), inR = 1.0 - smoothstep(uReach - 0.03, uReach + 0.03, r);
          a = inA * inR * uFill * (0.3 + 0.7 * r / uReach) + band(r - uReach, uW) * inA + band((ang - uHalf) * r, uW * 0.8) * inR * smoothstep(0.2, 0.6, r); }                    // 扇（薙ぎ）
        else if (uType < 1.5) { float inX = 1.0 - smoothstep(uLw - 0.03, uLw + 0.03, abs(vP.x)), inY = step(0.0, vP.y) * (1.0 - smoothstep(uReach - 0.03, uReach + 0.03, vP.y));
          a = inX * inY * uFill * (0.4 + 0.6 * vP.y / uReach) + band(abs(vP.x) - uLw, uW * 0.8) * inY + band(vP.y - uReach, uW) * inX; }                                                 // 線（突き・縦・突進）
        else if (uType < 2.5) { a = (1.0 - smoothstep(uReach - 0.03, uReach + 0.03, r)) * uFill * (0.3 + 0.7 * r / uReach) + band(r - uReach, uW); }                                     // 円（跳びの着地）
        else { a = band(r - uReach, uW) + (1.0 - smoothstep(uReach - 0.05, uReach, r)) * uFill; }                                                                                     // 輪（斬れる時間・弾きの輪）
        gl_FragColor = vec4(uCol * a * uK, 0.0); }`,
  }, BLEND));
  const gZone = new THREE.BufferGeometry(); gZone.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), 3)); gZone.setIndex([0, 2, 1, 1, 2, 3]);
  const mkZone = () => { const m = new THREE.Mesh(gZone, mZone()); m.frustumCulled = false; m.visible = false; m.renderOrder = 18; m.position.y = 0.025; group.add(m); return m; };
  const zone = mkZone(), gapRing = mkZone(), rings = [mkZone(), mkZone(), mkZone()].map((m) => ({ m, t: 9, dur: 0.45, size: 3 })); let ringI = 0;
  COL.peril = new THREE.Color(10.0, 1.3, 0.9); COL.crimson = new THREE.Color(9.0, 2.2, 1.6); COL.hot = new THREE.Color(9.0, 6.4, 3.6);
  F.zoneK = 1;   // 路面の形の明るさ（夜は main.js が上げる）
  // docs/78 §10：範囲と差の表示は図形をやめ、風（wind.js）で見せる。?zone=old で旧表示（路面の扇・線・円・輪）へ戻せる（比べる用）
  const wind = /[?&]zone=old\b/.test(location.search) ? null : makeWind({ group }); F.wind = wind; if (wind && F.off.wind) wind.k = 0;
  F.ring = (lp, size, color, dur = 0.45) => { if (wind) { wind.gust(lp, size, colOf(color), dur); return; } const q = rings[ringI++ % rings.length]; q.m.position.set(lp.x, 0.03, lp.z); q.t = 0; q.dur = dur; q.size = size; const u = q.m.material.uniforms; u.uCol.value.copy(colOf(color)); u.uType.value = 3; u.uFill.value = 0; q.m.visible = true; };
  // 旧作の火花（速さに沿う細い筋。重力 8、空気抵抗 1.4/秒、路面で跳ねる 0.35、寿命 0.25〜0.95 秒）。色は新海調の光：芯は白熱、紅（弾いた）／青白（弾かれた）／鈍い橙（受け）
  F.kaze = (pos, count, power, col, col2, dull) => { const lp = ride.worldToLocal(pos.clone()), c1 = colOf(col), c2 = colOf(col2 || col);
    for (let i = 0; i < count; i++) { const a = Math.random() * 6.2832, b = (Math.random() - 0.2) * Math.PI, sp0 = power * (0.5 + Math.pow(Math.random(), 0.7) * 1.4);
      emit(lp, { v: V(Math.cos(a) * Math.cos(b) * sp0, Math.sin(b) * sp0 + 1.2, Math.sin(a) * Math.cos(b) * sp0), c: (Math.random() < 0.45 ? c1 : c2).clone().multiplyScalar(rnd(0.35, 0.95)), life: (dull ? 0.15 : 0.25) + Math.random() * (dull ? 0.25 : 0.7), w: Math.random() < 0.12 ? 0.014 : rnd(0.004, 0.009), g: 8, drag: 0.25, bounce: 0.35, tl: 0.4 }); } };
  // 車輪の火花・水しぶき（パワースライド・着地・グラインド）：速さの向きへ流れる細い筋
  F.streak = (lp, vel, color, n, spread = 1.2, life = 0.4) => { const c = colOf(color); for (let i = 0; i < n; i++) emit(V(lp.x + rnd(-0.25, 0.25), lp.y + rnd(0, 0.06), lp.z + rnd(-0.25, 0.25)), { v: vel.clone().multiplyScalar(rnd(0.4, 1.1)).add(V(rnd(-spread, spread), rnd(0.4, 2.2), rnd(-spread, spread))), c: c.clone().multiplyScalar(rnd(0.25, 0.8)), life: rnd(0.18, life), w: rnd(0.005, 0.011), g: 9, drag: 0.4, bounce: 0.3, tl: 0.22 }); };
  // 板の回転の光の軌跡：板の鼻と尾の通った跡を、細い光の線で残す（横回転・オーリー・キックフリップ・グラインド）
  const BN = 28, gB = new THREE.BufferGeometry(), bA = new Float32Array(BN * 2 * 4 * 3), bB = new Float32Array(BN * 2 * 4 * 3), bC = new Float32Array(BN * 2 * 4 * 4), bS = new Float32Array(BN * 2 * 4 * 2), bI = [];
  for (let i = 0; i < BN * 2; i++) { const k = i * 4; bS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); bI.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gB.setAttribute('position', new THREE.BufferAttribute(bA, 3)); gB.setAttribute('aB', new THREE.BufferAttribute(bB, 3)); gB.setAttribute('aC', new THREE.BufferAttribute(bC, 4)); gB.setAttribute('aS', new THREE.BufferAttribute(bS, 2)); gB.setIndex(bI);
  const bTrail = { mesh: new THREE.Mesh(gB, mS.clone()), pts: [], until: 0, age: 9, col: COL.ice.clone(), k: 1, who: null }; bTrail.mesh.frustumCulled = false; bTrail.mesh.renderOrder = 21; bTrail.mesh.visible = false; group.add(bTrail.mesh);
  F.boardTrail = (who, color, dur = 0.5, k = 1) => { if (F.off.trail) return; dur = Math.min(dur, 1.2); bTrail.who = who; bTrail.col.copy(colOf(color)); bTrail.until = dur; bTrail.age = 0; bTrail.k = k; bTrail.pts.length = 0; };

  // ── 照明（点光源2つ。路面・壁・人物を照らす）──
  F.lightAt = (pos, color, k = 0.3, dur = 0.15, slot = 0) => { const L = F.light[slot]; L.p.copy(pos); L.c.copy(colOf(color)).multiplyScalar(k); L.t = dur; L.d = dur; };

  // ── 毎コマ ──
  const tmp = V(), tmp2 = V(), tmp3 = V();
  F.state = { tell: null, gap: 0, gapBy: '', warn: 0, finLine: 0, glint: 0 };
  F.update = (rdt, ctx) => {   // ctx：{ hero, enemy, st（R.state）, scale }
    const dt = rdt * Math.max(0.25, ctx.scale);   // 止めの中も粒はゆっくり動く（実時間の 25% 以上）
    // 火花（生きている物だけを前へ詰める＝描く三角形は生きている枚数ぶんだけ）
    const A = gS.attributes.position.array, Bv = gS.attributes.aB.array, Cc = gS.attributes.aC.array; let live = 0; const G = F.gain;
    { let on = 0; for (let i = 0; i < N; i++) if (sp[i].on) on++;   // 安全弁：生きている火花・粒が上限を超えたら、生まれの古い物から消す（連打で積み上がらない）
      if (on > F.CAP.sparks) { const cut = bornN - F.CAP.sparks; let lim = cut; const olds = []; for (let i = 0; i < N; i++) if (sp[i].on) olds.push(sp[i].born); olds.sort((a, b) => a - b); lim = olds[on - F.CAP.sparks - 1]; for (let i = 0; i < N; i++) if (sp[i].on && sp[i].born <= lim) sp[i].on = false; } }
    for (let i = 0; i < N; i++) { const s = sp[i];
      if (s.on) { s.age += dt; if (s.age >= s.life) s.on = false; }
      if (!s.on) continue;
      s.v.y -= s.g * dt; s.v.multiplyScalar(Math.pow(s.drag, dt)); if (s.flut) { s.v.x += Math.sin(s.age * 7 + s.ph) * s.flut * dt; s.v.z += Math.cos(s.age * 5 + s.ph) * s.flut * 0.5 * dt; }
      s.p.addScaledVector(s.v, dt);
      if (s.bounce && s.p.y < 0.02 && s.v.y < 0) { s.p.y = 0.02; s.v.y *= -s.bounce; s.v.x *= 0.7; s.v.z *= 0.7; s.bounce *= 0.6; }   // 路面で跳ねる
      const u = 1 - s.age / s.life, fade = s.flut ? Math.min(1, u * 3) * Math.min(1, s.age * 8) : u * u, tl = Math.min(s.tl, s.v.length() * 0.018 + 0.004), k = live * 4;
      tmp.copy(s.v).normalize().multiplyScalar(-tl).add(s.p);
      for (let j = 0; j < 4; j++) { A.set([tmp.x, tmp.y, tmp.z], (k + j) * 3); Bv.set([s.p.x, s.p.y, s.p.z], (k + j) * 3); Cc.set([s.c.r * fade * G, s.c.g * fade * G, s.c.b * fade * G, s.w], (k + j) * 4); }
      live++; }
    gS.setDrawRange(0, live * 6);
    gS.attributes.position.needsUpdate = gS.attributes.aB.needsUpdate = gS.attributes.aC.needsUpdate = true; mSp.visible = live > 0; mSpD.visible = live > 0 && SHADOW.spark > 0; mSd.uniforms.uK.value = SHADOW.spark; F.stat.sparks = live;
    // フレア（画面に向けた板。大きさは世界の m）
    for (const f of flares) { if (!f.m.visible) continue; f.age += rdt; const u = 1 - f.age / f.life; if (u <= 0) { f.m.visible = false; continue; } f.m.material.uniforms.uK.value = f.k * G * (u < 0.7 ? u / 0.7 : 1); const sz = f.size * (0.8 + 0.4 * (1 - u)); f.m.scale.set(sz * 2.2, sz, 1); }
    for (const f of flares) syncDark(f.m, SHADOW.flare * f.dk * Math.min(1.2, f.k) * Math.max(0, 1 - f.age / f.life));
    // 刃の光の弧
    if (trail.on && trail.age > trail.until + 1.5) { trail.on = false; trail.pts.length = 0; }   // 安全弁：寿命を 1.5 秒過ぎても残っていたら切る
    if (trail.on && ctx.hero) { trail.age += dt; const h = ctx.hero; h.tip(tmp); h.grip(tmp2); tmp3.lerpVectors(tmp2, tmp, 0.18); const out = tmp.clone().addScaledVector(tmp.clone().sub(tmp2), trail.ext);   // 内＝刃の根元近く、外＝刃の先のさらに外（空気が切れる）。寿命は止めの中ではゆっくり減る（dt）
      const ni = ride.worldToLocal(tmp3.clone()), no = ride.worldToLocal(out), pv = trail.pts[0];
      if (pv) { const g0 = pv[0], d0 = pv[1].clone().sub(g0), g1 = ni, d1 = no.clone().sub(g1), ang = d0.angleTo(d1), steps = Math.min(6, Math.floor(ang / 0.18));   // 速い振りは 1 コマで大きく飛ぶので、刃の向きを回して弧で埋める
        for (let k = 1; k <= steps; k++) { const t = k / (steps + 1), g = g0.clone().lerp(g1, t), qa = new THREE.Quaternion().setFromUnitVectors(d0.clone().normalize(), d1.clone().normalize()), q = new THREE.Quaternion().slerp(qa, t), d = d0.clone().normalize().applyQuaternion(q).multiplyScalar(d0.length() + (d1.length() - d0.length()) * t);
          const inner = g.clone().addScaledVector(d, 0), outer = g.clone().add(d); trail.pts.unshift([inner, outer]); } }
      if (!pv || pv[1].distanceTo(no) > 0.012) trail.pts.unshift([ni, no]); if (trail.pts.length > (trail.max || TN)) trail.pts.length = trail.max || TN;   // slice2：弧の長さに上限（体ごと回る技で、弧が大きな膜になって人物を覆わない）   // 止めの中は点を足さない（弧が止まって残る）
      if (trail.age > trail.until) { for (let k = 0; k < 4; k++) trail.pts.pop(); if (!trail.pts.length) trail.on = false; }
      const n = trail.pts.length; for (let i = 0; i < TN; i++) { const p = trail.pts[Math.min(i, n - 1)] || [tmp3, tmp3], a = i < n ? 1 - i / Math.max(1, n - 1) : 0;
        const w = Math.pow(Math.max(0, a), 0.55);   // 三日月：古い所ほど内の縁が外へ寄る
        tP.set([p[1].x + (p[0].x - p[1].x) * w, p[1].y + (p[0].y - p[1].y) * w, p[1].z + (p[0].z - p[1].z) * w, p[1].x, p[1].y, p[1].z], i * 6); tA.set([a, 0, a, 1], i * 4); }
      { let m = 0; const rc = trail.col, kk = 0.22 * trail.k * G; for (let i = 0; i < Math.min(n, TN) - 1; i++) { const a = 1 - i / Math.max(1, n - 1), f = Math.pow(a, 1.4), w = (0.012 + 0.03 * Math.sin(Math.PI * Math.min(1, a * 1.15)) ) * Math.min(1.6, trail.k), P0 = trail.pts[i + 1][1], P1 = trail.pts[i][1], k4 = m * 4;
          for (let j = 0; j < 4; j++) { rA.set([P0.x, P0.y, P0.z], (k4 + j) * 3); rB.set([P1.x, P1.y, P1.z], (k4 + j) * 3); rC.set([rc.r * kk * f, rc.g * kk * f, rc.b * kk * f, w], (k4 + j) * 4); } m++; }
        gR.setDrawRange(0, m * 6); gR.attributes.position.needsUpdate = gR.attributes.aB.needsUpdate = gR.attributes.aC.needsUpdate = true; ribbon.visible = m > 0; }
      gT.attributes.position.needsUpdate = gT.attributes.aA.needsUpdate = true; mT.uniforms.uCol.value.copy(trail.col).multiplyScalar(0.5 * trail.k * G); mT.uniforms.uHot.value = trail.hot * trail.k * G; trail.hot *= Math.pow(0.02, rdt); trail.mesh.visible = n > 1;
      F.lightAt(tmp.clone().lerp(tmp2, 0.4), trail.col, 0.12 * trail.k, 0.06, 1);   // 弧が周りを照らす
    } else { trail.mesh.visible = false; ribbon.visible = false; }
    // 背の光
    if (bglow.m.visible) { bglow.age += rdt; const u = bglow.age / bglow.life; if (u >= 1) bglow.m.visible = false; else { const e = 1 - Math.pow(1 - Math.min(1, u * 2.2), 3); bglow.m.scale.set(bglow.size * (0.6 + 0.4 * e), bglow.size * (0.6 + 0.4 * e), 1); mBG.uniforms.uOpen.value = e; mBG.uniforms.uK.value = bglow.k * G * (u < 0.08 ? u / 0.08 : Math.pow(1 - (u - 0.08) / 0.92, 1.6)); } }
    // 予兆の印
    const st = ctx.st, tl = st && st.tell, e = ctx.enemy, h = ctx.hero, glint = st && st.tellGlint ? 1 : 0;
    star.m.visible = false; lineThrust.visible = false; arc.visible = false;
    if (tl && e && h) { const k = tl.k, pre = Math.min(1, k * 3);
      if (tl.peril) { e.grip(tmp); star.m.position.copy(ride.worldToLocal(tmp.clone())); const sz = (0.3 + 0.16 * k) * (0.85 + 0.15 * Math.sin(performance.now() / 1000 * 30)); star.m.scale.set(sz, sz, 1); star.m.material.uniforms.uCol.value.copy(COL.peril); star.m.material.uniforms.uK.value = 0.5 + 0.7 * pre; star.m.material.uniforms.uRay.value = 5; star.m.visible = true; }   // 赤い技：刃の根元の赤い十字（弾けない）
      else if (tl.attack === 'slash') { e.tip(tmp); star.m.position.copy(ride.worldToLocal(tmp.clone())); const sz = (0.12 + 0.08 * k) * (glint ? (wind ? 1.4 : 2.4) : 1); star.m.scale.set(sz, sz, 1); star.m.material.uniforms.uCol.value.copy(glint ? COL.white : COL.warm); star.m.material.uniforms.uK.value = (0.2 + 0.4 * pre) * (glint ? (wind ? 1.5 : 2.6) : 0.6); star.m.material.uniforms.uRay.value = 2.5; star.m.visible = true; }   // 刃のきらり（届く 175ms 前に白く）。風の表示（wind.js）では「いつ」を突風の前線が担うので、きらりは小さく（人物を覆わない）
      else if (tl.attack === 'thrust') { h.neck(tmp); e.tip(tmp2); tmp.y += 0.02; const y = tmp.y; const a = ride.worldToLocal(V(tmp2.x, y, tmp.z)), b = ride.worldToLocal(V(tmp.x - 0.7, y, tmp.z)); lineThrust.set(a, b, (glint ? COL.white : COL.warm).clone().multiplyScalar((0.25 + 0.5 * pre) * (glint ? 2.4 : 1.0)), glint ? 0.02 : 0.011); }   // 突きの首の線：太く明るく（旧 0.006／0.012。docs/76 §6-17）
      else if (tl.attack === 'sweep') { h.root.getWorldPosition(tmp); const lp = ride.worldToLocal(tmp.clone()); arc.position.set(lp.x, 0.025, lp.z); arc.scale.set(1.6, 1.6, 1); arc.material.uniforms.uCol.value.copy(glint ? COL.white : COL.warm); arc.material.uniforms.uK.value = (0.12 + 0.3 * pre) * (glint ? 2.4 : 1); arc.material.uniforms.uW.value = glint ? 0.09 : 0.05; arc.visible = true; }
    }
    syncDark(star.m, SHADOW.flare * 0.8 * (star.m.visible ? Math.min(1, star.m.material.uniforms.uK.value) : 0));
    // 刃の通り道（差のあいだ）：二人のあいだの路面に落ちる光の帯
    if (st && st.gap > 0 && h && e) { h.root.getWorldPosition(tmp); e.root.getWorldPosition(tmp2); const a = ride.worldToLocal(tmp.clone()), b = ride.worldToLocal(tmp2.clone());
      gap.position.set((a.x + b.x) / 2, 0.022, (a.z + b.z) / 2 - 0.05); gap.scale.set(Math.abs(b.x - a.x) + 0.6, st.gapBy === 'perfect' ? 0.7 : 0.42, 1);
      gap.rotation.z = -Math.atan2(b.z - a.z, b.x - a.x) * 0;
      const warn = st.gapWarn > 0, fl = warn ? 0.55 + 0.45 * Math.sin(performance.now() / 1000 * 30) : 1;
      mRoad.uniforms.uCol.value.copy(warn ? COL.coral : COL.gold); mRoad.uniforms.uK.value = (0.12 + 0.22 * st.gap) * fl * (st.gapBy === 'perfect' ? 1.3 : 1); mRoad.uniforms.uW.value = st.gapBy === 'perfect' ? 0.2 : 0.12; gap.visible = true;
    } else gap.visible = false;
    // slice2：刃の形（路面の光）。模擬（ctx.sim）の技・向き・届く距離をそのまま描く
    if (wind) wind.update(rdt, dt, ctx); else { const S = ctx.sim, a = S && S.action, ZK = F.zoneK; zone.visible = false; gapRing.visible = false;
      if (S && S.mode === 'attack' && a && !a.resolved) { const mv = a.move, u = Math.min(1, Math.max(0, (S.gt - a.t0) / (a.T - a.t0))), near = a.T - S.gt < 0.175, U = zone.material.uniforms, E = S.e, P = S.p, f = S.dirPE();
        const lg = a.lunged ? 0 : (mv.dash ? Math.max(0, f.d - 1.8) : mv.lunge * 1.4), Rr = mv.reach + lg;
        U.uCol.value.copy(a.peril ? COL.peril : near ? COL.warm : COL.coral); U.uK.value = (0.16 + 0.42 * u * u + (near ? 0.25 : 0)) * (a.peril ? 1.2 : 1) * ZK; U.uFill.value = mv.half > 90 ? 0.05 : 0.12; U.uW.value = near ? 0.1 : 0.06;
        if (mv.shape === 'arc') { U.uType.value = 0; U.uHalf.value = mv.half * Math.PI / 180; U.uReach.value = Rr; U.uSize.value = Rr + 0.4; zone.position.set(E.x, 0.025, -E.z); zone.rotation.y = Math.PI - a.aim; }
        else if (mv.shape === 'circle') { const cx = a.leapt ? (E.tw ? E.tw.tx : E.x) : P.x - f.x, cz = a.leapt ? (E.tw ? E.tw.tz : E.z) : P.z - f.z; U.uType.value = 2; U.uReach.value = mv.reach; U.uSize.value = mv.reach + 0.4; zone.position.set(cx, 0.025, -cz); zone.rotation.y = 0; }
        else { const L2 = mv.rush ? f.d + 3.2 : Rr; U.uType.value = 1; U.uLw.value = mv.lw; U.uReach.value = L2; U.uSize.value = L2 + 0.4; zone.position.set(E.x, 0.025, -E.z); zone.rotation.y = Math.PI - a.aim; }
        zone.visible = true; }
      // 差：斬れる時間は相手の足元の光の輪（残りで縮む）。立ち直りの予兆は珊瑚色で明滅。崩れは白く脈打つ
      if (S && S.mode !== 'falling' && S.mode !== 'victory' && S.mode !== 'defeat') { const gl = S.gapLeft(), U = gapRing.material.uniforms, now = performance.now() / 1000;
        if (S.mode === 'broken') { U.uType.value = 3; U.uReach.value = 1.6; U.uSize.value = 2.0; U.uFill.value = 0.12; U.uW.value = 0.07; U.uCol.value.copy(COL.white); U.uK.value = (0.14 + 0.08 * Math.sin(now * 14)) * ZK; gapRing.position.set(S.e.x, 0.028, -S.e.z); gapRing.visible = true; }
        else if (gl > 0) { const rally = S.E.greed && S.mode === 'staggered' && gl < S.C.rally, rr = 0.7 + Math.min(1.7, gl) * 0.9; U.uType.value = 3; U.uReach.value = rr; U.uSize.value = rr + 0.4; U.uFill.value = 0.1; U.uW.value = rally ? 0.09 : 0.05; U.uCol.value.copy(rally ? COL.peril : COL.gold); U.uK.value = (rally ? 0.16 + 0.12 * Math.sin(now * 40) : 0.13) * ZK; gapRing.position.set(S.e.x, 0.028, -S.e.z); gapRing.visible = true; } }
      for (const q of rings) { if (!q.m.visible) continue; q.t += rdt; const u = q.t / q.dur; if (u >= 1) { q.m.visible = false; continue; } const e = 1 - Math.pow(1 - u, 3), U = q.m.material.uniforms; U.uReach.value = q.size * e; U.uSize.value = q.size * e + 0.5; U.uW.value = 0.05 + 0.1 * (1 - u); U.uK.value = 0.22 * (1 - u) * ZK; } }
    // 板の回転の光の軌跡
    if (bTrail.who && bTrail.age > bTrail.until + 1.5) { bTrail.who = null; bTrail.pts.length = 0; }
    if (bTrail.who && bTrail.who.board) { bTrail.age += dt; const b = bTrail.who.board, sc = bTrail.who.s || 1;
      if (bTrail.age < bTrail.until) { const n0 = ride.worldToLocal(b.localToWorld(V(0.42 * sc, 0.03, 0))), t0 = ride.worldToLocal(b.localToWorld(V(-0.42 * sc, 0.03, 0))); const pv = bTrail.pts[0]; if (!pv || pv[0].distanceTo(n0) + pv[1].distanceTo(t0) > 0.03) bTrail.pts.unshift([n0, t0]); if (bTrail.pts.length > BN + 1) bTrail.pts.length = BN + 1; }
      else { for (let k = 0; k < 3; k++) bTrail.pts.pop(); if (!bTrail.pts.length) bTrail.who = null; }
      let m = 0; const n = bTrail.pts.length, rc = bTrail.col; for (let i = 0; i < n - 1; i++) { const a = 1 - i / Math.max(1, n - 1), f = Math.pow(a, 1.5) * 0.3 * bTrail.k * G, w = 0.008 + 0.02 * a; for (let e2 = 0; e2 < 2; e2++) { const P0 = bTrail.pts[i + 1][e2], P1 = bTrail.pts[i][e2], k4 = m * 4; for (let j = 0; j < 4; j++) { bA.set([P0.x, P0.y, P0.z], (k4 + j) * 3); bB.set([P1.x, P1.y, P1.z], (k4 + j) * 3); bC.set([rc.r * f, rc.g * f, rc.b * f, w], (k4 + j) * 4); } m++; } }
      gB.setDrawRange(0, m * 6); gB.attributes.position.needsUpdate = gB.attributes.aB.needsUpdate = gB.attributes.aC.needsUpdate = true; bTrail.mesh.visible = m > 0; } else bTrail.mesh.visible = false;
    // 構えの刃の光：呼ばれている間は 0.08 秒で立ち上がり、呼ばれなくなったら 0.1 秒で消える（必ず戻る）
    { const st2 = F.state; if (st2.bladeHold > 0) { st2.bladeHold--; st2.bladeK = Math.min(1, (st2.bladeK || 0) + rdt / 0.08); } else { st2.bladeK = Math.max(0, (st2.bladeK || 0) - rdt / 0.1); st2.blade = 0; }
      if (st2.bladeK > 0.01 && ctx.hero && !F.off.blade) { ctx.hero.grip(tmp); ctx.hero.tip(tmp2); tmp3.lerpVectors(tmp, tmp2, 0.12); lineBlade.set(ride.worldToLocal(tmp3.clone()), ride.worldToLocal(tmp2.clone()), COL.ice.clone().multiplyScalar(0.15 * st2.bladeK * G), 0.007); } else lineBlade.visible = false; }
    // とどめの光の一線（時間で消える）
    if (F.state.finLine > 0) { F.state.finLine -= rdt; const u = Math.max(0, F.state.finLine / F.state.finDur), g = Math.min(1, (F.state.finDur - F.state.finLine) / 0.06);   // 0.06 秒で端から端へ走り、1 秒で細く消える
      tmp.lerpVectors(F.state.finA, F.state.finB, g); lineFin.set(F.state.finA, tmp, COL.white.clone().multiplyScalar(1.8 * G * Math.pow(u, 0.5)), 0.006 + 0.012 * u); lineFinG.set(F.state.finA, tmp, COL.warm.clone().multiplyScalar(0.05 * u), 0.02 + 0.05 * u);
      if (F.state.finLine <= 0) lineFin.visible = lineFinG.visible = false; }
    // 計器：生きている効果の数（種類ごと）
    { const c = F.count(); for (const k in c) if (!(c[k] <= F.peak[k])) F.peak[k] = c[k]; }
    // 照明の減衰 → 共有の uniform（世界座標）
    const L0 = F.light[0], L1 = F.light[1];
    for (const [L, P, Cl] of [[L0, MU.uFxPos, MU.uFxCol], [L1, MU.uFxPos2, MU.uFxCol2]]) { if (L.t > 0) { L.t -= rdt; const u = Math.max(0, L.t / L.d); P.value.copy(L.p); Cl.value.copy(L.c).multiplyScalar(u); } else Cl.value.setRGB(0, 0, 0); }
  };
  F.finLine = (center, side, dur = 0.9, dir) => { const c = ride.worldToLocal(center.clone()), d = dir || V(1, 0, 0); F.state.finA = c.clone().addScaledVector(d, -7).add(V(0, 0.05, 0)); F.state.finB = c.clone().addScaledVector(d, 7).add(V(0, -0.05, 0)); F.state.finLine = F.state.finDur = dur; F.lightAt(center, COL.white, 0.6, 0.35); };
  // 計器と掃除（docs/78 §12）。count＝今コマ生きている数。clear＝全部を消す（戦いの始まり・区画の切り替え・やり直し・タイトルへ戻る時に main.js が呼ぶ）
  F.count = () => ({ sparks: F.stat.sparks, flares: flares.filter((f) => f.m.visible).length + (star.m.visible ? 1 : 0), trail: trail.on ? trail.pts.length : 0, board: bTrail.who ? bTrail.pts.length : 0, wind: wind ? wind.stat.quads : 0, gusts: wind ? wind.stat.gusts : rings.filter((q) => q.m.visible).length, glow: bglow.m.visible ? 1 : 0, lines: (lineThrust.visible ? 1 : 0) + (lineFin.visible ? 1 : 0) + (lineFinG.visible ? 1 : 0) + (lineBlade.visible ? 1 : 0), plates: (gap.visible ? 1 : 0) + (arc.visible ? 1 : 0) + (wind ? (wind.stat.tell ? 1 : 0) + (wind.stat.gap ? 1 : 0) : (zone.visible ? 1 : 0) + (gapRing.visible ? 1 : 0)) });
  F.clear = () => { for (const s of sp) s.on = false; gS.setDrawRange(0, 0); mSp.visible = mSpD.visible = false; F.stat.sparks = 0;
    for (const f of flares) { f.m.visible = false; f.m.dark.visible = false; f.age = 9; } star.m.visible = false; star.m.dark.visible = false;
    trail.on = false; trail.pts.length = 0; trail.mesh.visible = false; ribbon.visible = false; bTrail.who = null; bTrail.pts.length = 0; bTrail.mesh.visible = false;
    bglow.m.visible = false; bglow.age = 9; F.state.finLine = 0; lineFin.visible = lineFinG.visible = lineThrust.visible = lineBlade.visible = false; F.state.blade = F.state.bladeK = F.state.bladeHold = 0; gap.visible = arc.visible = zone.visible = gapRing.visible = false; for (const q of rings) { q.m.visible = false; q.t = 9; }
    for (const L of F.light) L.t = 0; MU.uFxCol.value.setRGB(0, 0, 0); MU.uFxCol2.value.setRGB(0, 0, 0); if (wind) wind.clear(); F.cleared = (F.cleared || 0) + 1; };
  F.setRes = (w, h) => { mS.uniforms.uRes.value.set(w, h); lineThrust.material.uniforms.uRes.value.set(w, h); lineFin.material.uniforms.uRes.value.set(w, h); lineFinG.material.uniforms.uRes.value.set(w, h); lineBlade.material.uniforms.uRes.value.set(w, h); ribbon.material.uniforms.uRes.value.set(w, h); bTrail.mesh.material.uniforms.uRes.value.set(w, h); if (wind) wind.setRes(w, h); };
  return F;
}
