// fx.js：手応えを「光」で作る（docs/68 §3.2 の作り替え、docs/69 §6.2-6）。記号（補色コマ・網点・星形の札・描き文字・虹尾・GO!）は使わない。
// 光は加算の HDR で、alpha は 0 を書く（後処理の alpha＝空の抜け／水たまりを壊さない）。ブルームでにじむ。
// 教科書 原理18（docs/67、H01「加算合成だけに頼らない。暗い色を混ぜ、どんな背景でもコントラストで目立たせる」）：火花の筋と接点のフレア・予兆のきらめきの下に、
//  同じ形を太く広げた「翳りの板」を乗算で先に描く（藍紫へ沈める）。乗算なので明るい夕空の上でだけ強く効き、暗い人物・路面の上ではほとんど変わらない＝空を背にした時だけ暗い縁が立つ。
//  翳りの板は深さだけを接点より 1.5m 奥へ押し出して深度テストを掛ける（画面の位置と大きさは同じ）＝人物（接点から ±0.5m ほど）には掛からず、その奥の明るい道の奥・空・壁にだけ掛かる（予兆と顔を沈めない）。
//  alpha（空の抜け）も同じ割合で下げる：一拍の白飛びと光芒は空の alpha から足されるので、そのままだと翳りが白に埋もれる。
//  ・火花：刃の接点から飛ぶ短い光の筋（速度の向きに伸ばした板）。白＝弾いた／青白＝弾かれた・受けた／金＝斬れた／藍＝斬られた（docs/01「火花の色の固定」）
//  ・接点の小さなフレア：芯のにじみ＋横の筋＋細い4本の光条（0.1〜0.2秒）。点光源として路面・壁・人物を照らす（mat.js／shade.js の uFxPos）
//  ・刃の光の帯：斬りの刃の軌跡を光の帯で残す。帯の中心が周りを照らす
//  ・予兆の得物の光（2026-12-03、docs/01「風の領域表示を廃止」、docs/78 §13）：範囲は表示しない（旧作『風の伝説』と同じ）。路面には何も置かない。
//    どの技も着弾の 175ms 前に刃の先がきらり（小さく、白）／立ち直りの予兆＝得物が琥珀色に明滅。光は相手の得物に付いた線と点だけ
//  ・赤い光は無い（2026-12-03、docs/01「モーションと UI の方針」、docs/78 §14）：相手の技は全て弾ける。「弾けない＝得物が赤く光る」の線・赤いきらりは廃止。COL.peril は呼ぶ側（present.js）を壊さないために名前だけ残し、中身は暖色（COL.warm と同じ）
//  ・相手の体幹（バーの代わり、docs/78 §14.1）：体幹が半分を超えたら、相手の得物から火の粉がこぼれる（崩れに近いほど多い。寿命 0.35〜0.7 秒＝残らない。?off=strain で切る）
//  ・とどめの光の一線：相手の胸の高さを横切る長い光の線、その後の静けさ（露出を少し落とす）
// 粒と帯は「乗り物の座標」（rideGroup の子）に置く＝二人と一緒に進む。照明の位置だけ世界座標へ直して渡す。
// 2026-12-02 の続き（docs/75 §10、原理13「やり過ぎてちょうど」・原理10「重ねる」）：静かすぎた手応えを大きくした。全画面の色面は使わない（P5 の文法は戻さない）。
//  ・斬り＝刃の軌跡に沿った太く長い光の弧（刃の根元近くから刃の先の外 35〜60% まで＝空気が切れる残像。新しい所ほど白く熱く、古い所ほど細く尖る三日月）
//    ＋当たりで世界が応える：舞う光の粒（ゆっくり昇る）・路面の水しぶき・3太刀目ととどめは花びら（光を拾う）。弧の中心が周りを照らす
//  ・弾き＝火花の量と、路面で跳ねる火花（光の跳ね）。一拍＝人物の奥に開く逆光（深さで人物の後ろにだけ描く「背の光」）と光芒
//  ・とどめ＝太い光の一線＋その外の淡い光の帯（空を背に走る）→ 静けさ → 日が差す（main.js が光の状態を変える）
//  ・三角形を増やさない工夫：火花の板は生きている物だけを前へ詰めて描く（setDrawRange）＝ふだんは 0 枚
import * as THREE from 'three';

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
  F.gain = 1; F.off = o.off || {}; F.CAP = { sparks: 360, flares: 4, trail: 64, board: 29, glow: 1, lines: 4 }; F.peak = {};

  // ── 光の筋（火花）：N 枚の板。CPU で毎コマ詰める ──
  const N = 520, sp = [];
  const gS = new THREE.BufferGeometry(), aA = new Float32Array(N * 4 * 3), aB = new Float32Array(N * 4 * 3), aC = new Float32Array(N * 4 * 4), aS = new Float32Array(N * 4 * 2), idx = [];
  for (let i = 0; i < N; i++) { const k = i * 4; aS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gS.setAttribute('position', new THREE.BufferAttribute(aA, 3)); gS.setAttribute('aB', new THREE.BufferAttribute(aB, 3)); gS.setAttribute('aC', new THREE.BufferAttribute(aC, 4)); gS.setAttribute('aS', new THREE.BufferAttribute(aS, 2)); gS.setIndex(idx);
  const mS = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uRes: { value: new THREE.Vector2(1280, 720) }, uTaper: { value: 0 }, uCore: { value: 0 } },   // 両面：板の巻きは画面でいつも時計回り（裏）になる＝片面（既定）では 1 画素も描かれなかった（docs/78 §17.1）
    vertexShader: `attribute vec3 aB; attribute vec4 aC; attribute vec2 aS; uniform vec2 uRes; uniform float uTaper; varying vec4 vC; varying vec2 vS;
      void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = a.xy / a.w, sb = b.xy / b.w; vec2 d = (sb - sa) * uRes; float L = length(d); vec2 t = L > 1e-3 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-t.y, t.x);
        vec4 p = mix(a, b, aS.y); float w = max(uRes.y * 0.0019, aC.w * uRes.y / max(p.w, 0.05)) * mix(1.0, mix(0.16, 1.0, aS.y), uTaper);   // 太さ（画素）。遠くでも 1.6px を下回らない
        p.xy += n * aS.x * w / uRes * p.w; p.xy += t * (aS.y * 2.0 - 1.0) * w * 0.5 / uRes * p.w; gl_Position = p; vC = aC; vS = aS; }`,
    fragmentShader: `uniform float uCore; varying vec4 vC; varying vec2 vS; void main(){ float e = clamp(1.0 - abs(vS.x), 0.0, 1.0), e2 = e * e, hy = clamp(vS.y, 0.0, 1.0); float tail = mix(0.25, 1.0, hy); vec3 c = vC.rgb * e2 * tail;   // e と hy は 0〜1 に収める（細い板で MSAA の補間が外へ出る）
      float m = max(vC.r, max(vC.g, vC.b)); c += vec3(1.0, 0.94, 0.86) * m * pow(e, 6.0) * hy * hy * hy * 0.3 * uCore;   // 頭の芯だけ白熱（縁は色のまま＝芯が白く縁が金〜紅）
      gl_FragColor = vec4(c, 0.0); }`,
  }, BLEND));
  const mSp = new THREE.Mesh(gS, mS); mSp.frustumCulled = false; mSp.renderOrder = 20; group.add(mSp);
  // 火花の翳り：同じ板を太く（3.2倍、最小 3.5px）広げ、芯の外まで藍紫へ沈める。強さは火花の明るさに比例（着地の水しぶきのような淡い粒はほぼ沈めない）
  const mSd = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uRes: mS.uniforms.uRes, uK: { value: SHADOW.spark }, uWide: { value: SHADOW.wide }, uDark: { value: DARK }, uPush: { value: SHADOW.push } },
    vertexShader: `attribute vec3 aB; attribute vec4 aC; attribute vec2 aS; uniform vec2 uRes; uniform float uWide, uPush; varying vec4 vC; varying vec2 vS;
      void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = a.xy / a.w, sb = b.xy / b.w; vec2 d = (sb - sa) * uRes; float L = length(d); vec2 t = L > 1e-3 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-t.y, t.x);
        vec4 p = mix(a, b, aS.y); float w = max(3.5, aC.w * uWide * uRes.y / max(p.w, 0.05));
        p.xy += n * aS.x * w / uRes * p.w; p.xy += t * (aS.y * 2.0 - 1.0) * w * 0.5 / uRes * p.w; float zv = p.w + uPush; p.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * p.w; gl_Position = p; vC = aC; vS = aS; }`,   // 深さだけ uPush（m）奥へ＝人物より奥の物にだけ描く
    fragmentShader: `uniform float uK; uniform vec3 uDark; varying vec4 vC; varying vec2 vS; void main(){ float e = 1.0 - abs(vS.x); e = sqrt(max(e, 0.0)); float tail = mix(0.35, 1.0, vS.y);
      float m = clamp(max(vC.r, max(vC.g, vC.b)) / 6.0, 0.0, 1.0); float k = min(0.9, uK * m * e * tail); gl_FragColor = vec4(mix(vec3(1.0), uDark, k), 1.0 - k * 0.85); }`,
  }, MUL));
  const mSpD = new THREE.Mesh(gS, mSd); mSpD.frustumCulled = false; mSpD.renderOrder = 17; group.add(mSpD);
  for (let i = 0; i < N; i++) sp.push({ on: false, p: V(), v: V(), c: new THREE.Color(), life: 0, age: 0, w: 0.01, len: 0.06, g: 9, drag: 0.2, bounce: 0, flut: 0, ph: 0, tl: 0.14, tk: 0.018, ramp: null, flick: 0 });
  let spI = 0, bornN = 0;
  F.spark = (pos, dir, color, n) => {   // pos：世界座標。粒は乗り物の座標へ
    if (F.off.sparks) return;
    const c = colOf(color), lp = ride.worldToLocal(pos.clone()), d = dir ? dir.clone().normalize() : V(0, 1, 0);
    n = Math.min(40, Math.round((n || 8) * 1.4));
    for (let i = 0; i < n; i++) { const s = sp[spI++ % N]; s.born = ++bornN; s.on = true; s.age = 0; s.life = 0.18 + Math.random() * 0.32; s.p.copy(lp);
      const r = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.5).add(d).normalize(); s.v.copy(r).multiplyScalar(3 + Math.random() * 6);
      s.c.copy(c).multiplyScalar(0.6 + Math.random() * 0.8); s.w = 0.006 + Math.random() * 0.008; s.g = 7; s.drag = 0.2; s.bounce = 0; s.flut = 0; s.tl = 0.14; s.tk = 0.018; s.ramp = null; s.flick = 0; }
    F.lightAt(pos, c, 0.10, 0.16);
  };
  const emit = (lp, o) => { const s = sp[spI++ % N]; if (F.off.sparks) return s; s.born = ++bornN; s.on = true; s.age = 0; s.p.copy(lp); s.v.copy(o.v); s.c.copy(o.c); s.life = o.life; s.w = o.w; s.g = o.g; s.drag = o.drag != null ? o.drag : 0.2; s.bounce = o.bounce || 0; s.flut = o.flut || 0; s.ph = Math.random() * 6.28; s.tl = o.tl != null ? o.tl : 0.14; s.tk = o.tk || 0.018; s.ramp = o.ramp || null; s.flick = o.flick || 0; s.ra = 0; return s; };
  const rnd = (a, b) => a + Math.random() * (b - a), rv = (k) => V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(k);
  // 弾きの火花を足す：数を増やし、路面で跳ねる（光の跳ね）。perfect は長く多く
  F.sparkBurst = (pos, dir, color, n, o = {}) => { const c = colOf(color), lp = ride.worldToLocal(pos.clone()), d = dir ? dir.clone().normalize() : V(0, 1, 0);
    for (let i = 0; i < n; i++) { const r = rv(1.8).add(d).normalize(), sp0 = rnd(2.5, o.fast || 8);
      emit(lp, { v: r.multiplyScalar(sp0), c: c.clone().multiplyScalar(rnd(0.7, 1.5)), life: rnd(0.3, o.long || 0.7), w: rnd(0.011, 0.024), g: 9, drag: 0.3, bounce: 0.45, tl: 0.26 }); } };
  // 舞う光の粒：ゆっくり昇って消える（斬りの弧の上から・接点から）。暗い所では見えにくいので明るめ
  F.motes = (lp, n, color, spread = 0.25) => { const c = colOf(color); for (let i = 0; i < n; i++) emit(lp.clone().add(rv(spread)), { v: V(rnd(-0.5, 0.5), rnd(0.2, 1.0), rnd(0.3, 1.6)), c: c.clone().multiplyScalar(rnd(0.05, 0.14)), life: rnd(0.4, 0.8), w: rnd(0.006, 0.012), g: -0.6, drag: 0.5, flut: 1.2, tl: 0.02 }); };
  // 路面の水しぶき（世界の反応）：足元の水たまりから跳ねる（夕日を拾う暖色）
  F.splash = (lp, n, k = 1) => { for (let i = 0; i < n; i++) emit(V(lp.x + rnd(-0.35, 0.35), 0.03, lp.z + rnd(-0.3, 0.3)), { v: V(rnd(-1.4, 1.4), rnd(1.6, 3.6) * k, rnd(0.4, 3.0)), c: COL.warm.clone().multiplyScalar(rnd(0.05, 0.12)), life: rnd(0.4, 0.75), w: rnd(0.005, 0.010), g: 10, drag: 0.6, tl: 0.07 }); };
  // 花びら（3太刀目・とどめ）：ひらひら落ちる淡い桜色。光を拾って少しだけ光る
  F.petals = (lp, n, spread = 0.6) => { for (let i = 0; i < n; i++) emit(lp.clone().add(rv(spread)), { v: V(rnd(-1.2, 1.2), rnd(0.4, 1.8), rnd(0.5, 2.4)), c: COL.petal.clone().multiplyScalar(rnd(0.16, 0.34)), life: rnd(0.7, 1.2), w: rnd(0.012, 0.018), g: 1.1, drag: 0.55, flut: 3.2, tl: 0.03 }); };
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
    fragmentShader: `uniform vec3 uCol; uniform float uHot; varying vec2 vA; void main(){ float y = clamp(vA.y, 0.0, 1.0), x = clamp(vA.x, 0.0, 1.0);   // 必ず 0〜1 に収める：細い板（振りの面を真横から見た時）では MSAA が画素の中心を板の外で補間し、y が 1 を超えて exp が数万倍になった＝刃の上に白い玉が並んだ原因（撮って切り分けた。docs/78 §17.1）
      float rim = exp(-(1.0 - y) * 26.0) * 1.5 + exp(-(1.0 - y) * 7.0) * 0.28;   // 外の縁（刃の先の通り道）の鋭い光＋わずかなにじみ
      float film = y * y * y * 0.045;                                             // 内へ向かうごく淡い膜（人物を覆わない）
      float fade = x * x * (3.0 - 2.0 * x); fade *= fade;                         // 古い所は速く消える
      vec3 c = mix(uCol * vec3(1.0, 0.55, 0.32), uCol, x) * (rim + film) * fade;  // 尾は橙〜紅へ冷める
      c += vec3(1.0, 0.95, 0.86) * uHot * exp(-(1.0 - y) * 16.0) * (0.3 + 0.7 * x) * fade * 1.4;   // 当たった時だけ、弧の縁の全体が白く閃く（0.2 秒で冷める）
      gl_FragColor = vec4(c, 0.0); }`,
  }, BLEND));
  const trail = { mesh: new THREE.Mesh(gT, mT), pts: [], on: false, dur: 0, clock: 0, life: 0.24, wide: 0.3, col: COL.gold.clone(), k: 1, ext: 0.12, hot: 0 }; trail.mesh.frustumCulled = false; trail.mesh.renderOrder = 21; group.add(trail.mesh);
  // 刃の軌跡（2026-12-03 作り直し、docs/78 §17.4）：点は刃を振っている間（dur）だけ足し、生まれてから life 秒で必ず消える（旧は「寿命を過ぎたら 1 コマに 4 点ずつ消す」＝刃が動き続けると足す方が速く、白い膜が刃に付いて残った）
  //  時計は実時間の 5 割以上で進む＝スロー・止めの中でも 0.5 秒以内に消える。max ≦ 12（体ごと回る技）は寿命を短く（弧が大きな膜にならない）。o：{ life, wide＝帯の幅（刃の先から握りへ何割）, hot }
  F.trailStart = (color, dur = 0.3, k = 1, ext = 0.12, max = 26, o = {}) => { if (F.off.trail) return; trail.on = true; trail.dur = Math.min(dur, 0.6); trail.clock = 0; trail.real = 0; trail.pts.length = 0; trail.col.copy(colOf(color)); trail.k = k; trail.ext = Math.min(ext, 0.4); trail.hot = o.hot || 0; trail.life = o.life || (max <= 12 ? 0.16 : 0.24); trail.wide = o.wide || 0.3; };
  // 結果で染め直す：斬れた（k ≧ 1）＝残っている軌跡ごと金へ、縁が白く閃き、帯が太る（当たった時だけ強い）。空振り・弾かれ（k < 1）＝色を変えて、そこで軌跡を止める
  F.trailTint = (color, k = 1, dur, ext) => { if (F.off.trail) return; if (!trail.on) F.trailStart(color, dur || 0.2, k, ext || 0.15); trail.col.copy(colOf(color)); trail.k = k; if (ext) trail.ext = Math.min(ext, 0.4);
    if (k >= 1) { trail.hot = 1; trail.wide = 0.5; trail.life = 0.28; trail.dur = Math.min(0.6, Math.max(trail.dur, trail.clock + 0.1)); trail.real = Math.min(trail.real, 0.25); for (const p of trail.pts) { p.t = Math.max(p.t, trail.clock - 0.1); p.r = Math.max(p.r, trail.real - 0.12); } }
    else { trail.hot = 0; trail.dur = Math.min(trail.dur, trail.clock + 0.04); } };
  // 点は「主人公の足元からの相対位置」で持つ（体の移動を軌跡に入れない）：踏み込み・跳び込みで体ごと数 m 進むと、刃の先の道が奥行きへ伸びて画面では一点に重なり、加算で白い玉の列になった（撮って確認）。弧は体のまわりの刃の振りだけを描く
  const tOrg = V();
  F.trailPts = () => trail.pts.map((p) => [p[0].clone().add(tOrg), p[1].clone().add(tOrg)]);
  // 刃の先の軌跡を、画面で太さを持つ光の線でもなぞる（後ろからの追走では刃の弧が奥行き方向に寝て、面の帯だけでは細い線にしか見えなかった。docs/75 §12.1）
  const gR = new THREE.BufferGeometry(), rA = new Float32Array((TN - 1) * 4 * 3), rB = new Float32Array((TN - 1) * 4 * 3), rC = new Float32Array((TN - 1) * 4 * 4), rS = new Float32Array((TN - 1) * 4 * 2), rI = [];
  for (let i = 0; i < TN - 1; i++) { const k = i * 4; rS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); rI.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gR.setAttribute('position', new THREE.BufferAttribute(rA, 3)); gR.setAttribute('aB', new THREE.BufferAttribute(rB, 3)); gR.setAttribute('aC', new THREE.BufferAttribute(rC, 4)); gR.setAttribute('aS', new THREE.BufferAttribute(rS, 2)); gR.setIndex(rI);
  const ribbon = new THREE.Mesh(gR, mS.clone());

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
  F.backGlow = (pos, color, size = 2.2, life = 0.9, k = 1, push = 1.2) => { if (F.off.glow) return; life = Math.min(life, 0.42);   /* 0.42 秒で必ず消える（旧 1.2 秒） */ bglow.m.position.copy(ride.worldToLocal(pos.clone())); mBG.uniforms.uCol.value.copy(colOf(color)); mBG.uniforms.uPush.value = push; bglow.age = 0; bglow.life = life; bglow.size = size; bglow.k = k; bglow.m.visible = true; };

  // ── 予兆の印・刃の通り道・とどめの線：細い帯（世界の線分を画面で太さを持たせる）──
  const mkLine = (ro) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mS.clone()); const g = m.geometry, n = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4 * 4), 4)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 1, 3, 2]);
    m.frustumCulled = false; m.renderOrder = ro; m.visible = false; group.add(m);
    m.set = (a, b, c, w) => { const P = g.attributes.position.array, B = g.attributes.aB.array, Cc = g.attributes.aC.array; for (let k = 0; k < 4; k++) { P.set([a.x, a.y, a.z], k * 3); B.set([b.x, b.y, b.z], k * 3); Cc.set([c.r, c.g, c.b, w], k * 4); } g.attributes.position.needsUpdate = g.attributes.aB.needsUpdate = g.attributes.aC.needsUpdate = true; m.visible = true; };
    return m; };
  const lineEBlade = mkLine(19), lineFin = mkLine(23), lineFinG = mkLine(23), lineBlade = mkLine(21);   // lineBlade：構えの刃に乗せる細い光（present.js が毎コマ呼ぶ間だけ。docs/78 §12.4）／lineEBlade：相手の得物の光（立ち直りの予兆だけ。毎コマ置き直す）
  lineEBlade.material.side = THREE.DoubleSide;   // 帯の板は画面での向き（a→b）によって裏向きになり、片面だと消える（撮って確認）。得物の光は向きに依らず出す
  F.bladeGlint = (k) => { F.state.blade = Math.max(F.state.blade || 0, k); F.state.bladeHold = 2; };   // とどめ：芯の線と、その外の淡い光の帯
  const star = { m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mFl.clone()) }; star.m.frustumCulled = false; star.m.visible = false; star.m.renderOrder = 22; group.add(star.m); mkDark(star.m);   // 横斬りの予兆：棒の先のきらめき（フレアの1枚を使う）

  COL.peril = COL.warm.clone(); /* 赤は廃止（名前だけ残す） */ COL.crimson = new THREE.Color(9.0, 2.2, 1.6); COL.hot = new THREE.Color(9.0, 6.4, 3.6);
  // F.ring（弾き・とどめ・崩しの「放射の突風」の口）は中身を空にした（docs/01「風の領域表示を廃止」）。呼ぶ側（present.js）を壊さないために口だけ残す。画面にも路面にも何も残さない
  F.ring = () => {};
  // 火花（2026-12-03 作り直し、docs/78 §17.3）：旧作『風の伝説』の形（速さに沿う細い筋。長さ＝速さ×0.05 で 0.4m まで、重力 8、空気抵抗 1.4/秒、路面で跳ねる 0.35、寿命 0.25〜0.95 秒）に、新海調の光を重ねる。
  //  2 層：多数の細い筋（幅 4〜9mm、12% は 14mm。尾は細る）＋少数の大きな火の粉（幅 16〜26mm、遅く長く、ちらつく、よく跳ねる）。
  //  色は時間で移る：生まれは白熱 → 金〜橙 → 紅（弾いた）／青白 → 藍（弾かれた）／鈍い橙（受け）。白いのは寿命の初めの 3 割だけ＝白い物は残らない。
  //  向き：二人を結ぶ軸（axis）に直角な面へ扇に開く 7 割＋四方へ 3 割＝縦画面いっぱいに「ばーん」と開き、手前の主人公と奥の相手を覆わない。
  //  明るさは「縁の色が残る」所まで（HDR で 6 以下。9 では全部が白く飛んで、紅も金も見えなかった＝撮って確認）。白いのは頭の芯と、生まれた直後だけ
  const RAMP = { parry: [[6.0, 4.6, 3.0], [4.2, 1.15, 0.5], [1.6, 0.2, 0.12]], perfect: [[6.5, 5.8, 4.6], [4.6, 2.6, 0.9], [2.2, 0.45, 0.2]], ice: [[3.6, 4.6, 6.0], [1.5, 2.6, 4.4], [0.35, 0.65, 1.8]],
    dull: [[2.6, 1.5, 0.6], [1.5, 0.55, 0.18], [0.6, 0.15, 0.05]], hot: [[6.5, 5.6, 4.2], [4.6, 2.8, 1.2], [2.2, 0.7, 0.22]], bruise: [[1.6, 1.8, 4.2], [1.1, 1.2, 3.4], [0.3, 0.3, 1.2]], gold: [[6.0, 5.0, 3.0], [4.6, 2.8, 1.0], [2.0, 0.8, 0.2]] };
  const UP = V(0, 1, 0);
  F.burst = (pos, o = {}) => { const lp = ride.worldToLocal(pos.clone()), rp = RAMP[o.ramp] || RAMP.parry, n = o.n || 80, pw = o.power || 4.2, dull = o.ramp === 'dull', nb = o.big != null ? o.big : Math.round(n * 0.12), K = o.k || 1;
    const ax = o.axis && o.axis.lengthSq() > 1e-6 ? o.axis.clone().setY(0).normalize() : null, sd = ax ? V().crossVectors(UP, ax).normalize() : null;
    const dirOf = () => { if (ax && Math.random() < 0.7) { const th = Math.random() * 6.2832; return V().addScaledVector(sd, Math.cos(th)).addScaledVector(UP, Math.sin(th) * 0.9 + 0.1).addScaledVector(ax, rnd(-0.38, 0.38)).normalize(); }
      const a = Math.random() * 6.2832, b = (Math.random() - 0.2) * Math.PI; return V(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); };
    for (let i = 0; i < n; i++) { const d = dirOf(), s0 = pw * (0.5 + Math.pow(Math.random(), 0.7) * 1.4), kk = rnd(0.35, 0.95) * K, lr = Math.random();   // 細い筋：速さは 力×(0.5〜1.9)、上へ +1.2。寿命は短い物が多く、長い物が少し
      emit(lp, { v: d.multiplyScalar(s0).add(V(0, 1.2, 0)), c: new THREE.Color(kk, kk, kk), ramp: rp, life: dull ? rnd(0.15, 0.35) : 0.2 + lr * lr * 0.5, w: Math.random() < 0.12 ? 0.014 : rnd(0.004, 0.009), g: 8, drag: 0.16, bounce: 0.35, tl: 0.4, tk: 0.05 }); }
    for (let i = 0; i < nb; i++) { const d = dirOf(), s0 = pw * rnd(0.25, 0.75), kk = rnd(0.55, 1.0) * K;   // 大きな火の粉：遅く、長く、ちらつき、路面でよく跳ねる
      emit(lp, { v: d.multiplyScalar(s0).add(V(0, 1.6, 0)), c: new THREE.Color(kk, kk, kk), ramp: rp, life: rnd(0.4, 0.7), w: rnd(0.016, 0.026), g: 6.5, drag: 0.3, bounce: 0.5, tl: 0.12, tk: 0.03, flick: 1 }); } };
  // 旧の口（色 2 つ＋鈍い）：色から種類を選ぶ。白＋紅＝弾いた／青白＝弾かれた・浅い／藍＝斬られた／鈍い＝受け／ほかは白熱
  F.kaze = (pos, count, power, col, col2, dull) => { const c1 = colOf(col), c2 = colOf(col2 || col); F.burst(pos, { n: count, power, ramp: dull ? 'dull' : c1 === COL.ice ? 'ice' : c1 === COL.bruise ? 'bruise' : c2 === COL.crimson ? 'parry' : c1 === COL.gold ? 'gold' : 'hot', big: count >= 24 ? undefined : 0 }); };
  // 車輪の火花・水しぶき（パワースライド・着地・グラインド）：速さの向きへ流れる細い筋
  F.streak = (lp, vel, color, n, spread = 1.2, life = 0.4, ramp) => { const c = colOf(color), rp = ramp && RAMP[ramp];   /* ramp を渡すと火花と同じ色の移り（刃に沿って流れる筋） */ for (let i = 0; i < n; i++) emit(V(lp.x + rnd(-0.25, 0.25), lp.y + rnd(0, 0.06), lp.z + rnd(-0.25, 0.25)), { v: vel.clone().multiplyScalar(rnd(0.4, 1.1)).add(V(rnd(-spread, spread), rnd(0.4, 2.2), rnd(-spread, spread))), c: rp ? new THREE.Color().setScalar(rnd(0.4, 0.9)) : c.clone().multiplyScalar(rnd(0.07, 0.24)), ramp: rp, tk: rp ? 0.05 : 0.018, life: rnd(0.18, life), w: rnd(0.005, 0.011), g: 9, drag: 0.4, bounce: 0.3, tl: 0.22 }); };
  // 板の回転の光の軌跡：板の鼻と尾の通った跡を、細い光の線で残す（横回転・オーリー・キックフリップ・グラインド）
  const BN = 28, gB = new THREE.BufferGeometry(), bA = new Float32Array(BN * 2 * 4 * 3), bB = new Float32Array(BN * 2 * 4 * 3), bC = new Float32Array(BN * 2 * 4 * 4), bS = new Float32Array(BN * 2 * 4 * 2), bI = [];
  for (let i = 0; i < BN * 2; i++) { const k = i * 4; bS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); bI.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gB.setAttribute('position', new THREE.BufferAttribute(bA, 3)); gB.setAttribute('aB', new THREE.BufferAttribute(bB, 3)); gB.setAttribute('aC', new THREE.BufferAttribute(bC, 4)); gB.setAttribute('aS', new THREE.BufferAttribute(bS, 2)); gB.setIndex(bI);
  const bTrail = { mesh: new THREE.Mesh(gB, mS.clone()), pts: [], until: 0, age: 9, col: COL.ice.clone(), k: 1, who: null }; bTrail.mesh.frustumCulled = false; bTrail.mesh.renderOrder = 21; bTrail.mesh.visible = false; group.add(bTrail.mesh);
  F.boardTrail = (who, color, dur = 0.5, k = 1) => { if (F.off.trail) return; dur = Math.min(dur, 0.8); bTrail.who = who; bTrail.col.copy(colOf(color)); bTrail.until = dur; bTrail.age = 0; bTrail.k = k; bTrail.pts.length = 0; };

  // ── 照明（点光源2つ。路面・壁・人物を照らす）──
  F.lightAt = (pos, color, k = 0.3, dur = 0.15, slot = 0) => { const L = F.light[slot]; L.p.copy(pos); L.c.copy(colOf(color)).multiplyScalar(k); L.t = dur; L.d = dur; };

  // ── 毎コマ ──
  const tmp = V(), tmp2 = V(), tmp3 = V();
  F.state = { tell: null, gap: 0, gapBy: '', warn: 0, finLine: 0, glint: 0 };
  F.update = (rdt, ctx) => {   // ctx：{ hero, enemy, st（R.state）, scale }
    const dt = rdt * Math.max(0.4, ctx.scale);   // 止めの中も粒はゆっくり動く（実時間の 25% 以上）
    // 火花（生きている物だけを前へ詰める＝描く三角形は生きている枚数ぶんだけ）
    const A = gS.attributes.position.array, Bv = gS.attributes.aB.array, Cc = gS.attributes.aC.array; let live = 0; const G = F.gain;
    { let on = 0; for (let i = 0; i < N; i++) if (sp[i].on) on++;   // 安全弁：生きている火花・粒が上限を超えたら、生まれの古い物から消す（連打で積み上がらない）
      if (on > F.CAP.sparks) { const cut = bornN - F.CAP.sparks; let lim = cut; const olds = []; for (let i = 0; i < N; i++) if (sp[i].on) olds.push(sp[i].born); olds.sort((a, b) => a - b); lim = olds[on - F.CAP.sparks - 1]; for (let i = 0; i < N; i++) if (sp[i].on && sp[i].born <= lim) sp[i].on = false; } }
    for (let i = 0; i < N; i++) { const s = sp[i];
      if (s.on) { s.age += dt; s.ra = (s.ra || 0) + rdt; if (s.age >= s.life || (s.ramp && s.ra > 0.5)) s.on = false; }   // 火花（色の移りを持つ粒）は、スローの中でも実時間 0.5 秒で必ず消える
      if (!s.on) continue;
      const dt0 = dt; { const dt = s.ramp && s.age < 0.1 ? Math.max(dt0, rdt) : dt0; if (dt !== dt0) s.age += dt - dt0;   // 火花は生まれて 0.07 秒だけ実時間で飛ぶ＝止め（4%）の中でも一気に開く。その後はスローに乗って漂う
      s.v.y -= s.g * dt; s.v.multiplyScalar(Math.pow(s.drag, dt)); if (s.flut) { s.v.x += Math.sin(s.age * 7 + s.ph) * s.flut * dt; s.v.z += Math.cos(s.age * 5 + s.ph) * s.flut * 0.5 * dt; }
      s.p.addScaledVector(s.v, dt); }
      if (s.bounce && s.p.y < 0.02 && s.v.y < 0) { s.p.y = 0.02; s.v.y *= -s.bounce; s.v.x *= 0.7; s.v.z *= 0.7; s.bounce *= 0.6; }   // 路面で跳ねる
      const u = 1 - s.age / s.life, tl = Math.min(s.tl, s.v.length() * s.tk + 0.004), k = live * 4; let fade = s.flut ? Math.min(1, u * 3) * Math.min(1, s.age * 8) : u * u, cr = s.c.r, cg = s.c.g, cb = s.c.b;
      if (s.ramp) { const t = 1 - u, lo = t < 0.2, q = lo ? t / 0.2 : (t - 0.2) / 0.8, a0 = s.ramp[lo ? 0 : 1], a1 = s.ramp[lo ? 1 : 2];   // 色の移り：白熱（初めの 3 割）→ 金・橙 → 紅・藍。終わりの 45% で消えていく
        fade = Math.pow(u, 1.4) * Math.min(1, (0.5 - s.ra) / 0.15) * (s.flick ? 0.72 + 0.28 * Math.sin(s.age * 46 + s.ph) : 1); cr *= a0[0] + (a1[0] - a0[0]) * q; cg *= a0[1] + (a1[1] - a0[1]) * q; cb *= a0[2] + (a1[2] - a0[2]) * q; }
      tmp.copy(s.v).normalize().multiplyScalar(-tl).add(s.p);
      for (let j = 0; j < 4; j++) { A.set([tmp.x, tmp.y, tmp.z], (k + j) * 3); Bv.set([s.p.x, s.p.y, s.p.z], (k + j) * 3); Cc.set([cr * fade * G, cg * fade * G, cb * fade * G, s.w], (k + j) * 4); }
      live++; }
    gS.setDrawRange(0, live * 6);
    gS.attributes.position.needsUpdate = gS.attributes.aB.needsUpdate = gS.attributes.aC.needsUpdate = true; mSp.visible = live > 0; mSpD.visible = live > 0 && SHADOW.spark > 0; mSd.uniforms.uK.value = SHADOW.spark; F.stat.sparks = live;
    // フレア（画面に向けた板。大きさは世界の m）
    for (const f of flares) { if (!f.m.visible) continue; f.age += rdt; const u = 1 - f.age / f.life; if (u <= 0) { f.m.visible = false; continue; } f.m.material.uniforms.uK.value = f.k * G * (u < 0.7 ? u / 0.7 : 1); const sz = f.size * (0.8 + 0.4 * (1 - u)); f.m.scale.set(sz * 2.2, sz, 1); }
    for (const f of flares) syncDark(f.m, SHADOW.flare * f.dk * Math.min(1.2, f.k) * Math.max(0, 1 - f.age / f.life));
    // 刃の光の弧
    { const dtT = rdt * Math.max(0.5, ctx.scale), pts = trail.pts, cl = (v) => Math.max(0, Math.min(1, v));
      F.state.trailLive = false; if (ctx.hero) ride.worldToLocal(ctx.hero.root.getWorldPosition(tOrg));
      if (trail.on) { trail.clock += dtT; trail.real += rdt;   // 実時間の上限：点を足すのは始め（か当たり）から 0.45 秒まで、点は生まれて 0.4 秒まで＝深いスロー（とどめ 0.3 倍）の中でも残らない
        if (ctx.hero && trail.clock <= trail.dur && trail.real <= 0.45) { F.state.trailLive = true; const h = ctx.hero; h.tip(tmp); h.grip(tmp2); const out = tmp.clone().addScaledVector(tmp.clone().sub(tmp2), trail.ext);   // 内＝握り、外＝刃の先の少し外。描く幅は下で決める
          const ni = ride.worldToLocal(tmp2.clone()).sub(tOrg), no = ride.worldToLocal(out).sub(tOrg), pv = pts[0];
          if (pv) { const g0 = pv[0], d0 = pv[1].clone().sub(g0), d1 = no.clone().sub(ni), ang = d0.angleTo(d1), steps = Math.min(8, Math.floor(ang / 0.09));   // 速い振りは 1 コマで大きく飛ぶ：刃の向きを回して 5° 刻みの弧で埋める（旧 10°。角を出さない）
            if (steps > 0) { const u0 = d0.clone().normalize(), qa = new THREE.Quaternion().setFromUnitVectors(u0, d1.clone().normalize()), l0 = d0.length(), l1 = d1.length(), add = [];
              for (let k = 1; k <= steps; k++) { const t = k / (steps + 1), g = g0.clone().lerp(ni, t), d = u0.clone().applyQuaternion(new THREE.Quaternion().slerp(qa, t)).multiplyScalar(l0 + (l1 - l0) * t), p = [g, g.clone().add(d)]; p.t = pv.t + (trail.clock - pv.t) * t; p.r = pv.r + (trail.real - pv.r) * t; add.push(p); }
              for (const p of add) pts.unshift(p); } }
          if (!pv || pv[1].distanceTo(no) > 0.03) { const p = [ni, no]; p.t = trail.clock; p.r = trail.real; pts.unshift(p); } if (pts.length > TN) pts.length = TN;
          F.lightAt(tmp.clone().addScaledVector(tmp.clone().sub(tmp2).normalize(), 0.6), trail.col, 0.06 * trail.k, 0.06, 1); }   // 弧が周りを照らす。光は刃の先の 0.6m 外に置く（旧は刃の上＝刀身が白く飛んで、白い玉の列に見えた。撮って確認）
        while (pts.length && (trail.clock - pts[pts.length - 1].t > trail.life || trail.real - pts[pts.length - 1].r > 0.4)) pts.pop();   // 寿命で必ず消える
        if ((trail.clock > trail.dur || trail.real > 0.45) && pts.length < 2) { trail.on = false; pts.length = 0; } }
      const n = pts.length;
      if (trail.on && n > 1) { const age = (p) => cl(Math.min(1 - (trail.clock - p.t) / trail.life, 1 - (trail.real - p.r) / 0.4));
        for (let i = 0; i < TN; i++) { const p = pts[Math.min(i, n - 1)], a = i < n ? age(p) : 0, w = trail.wide * Math.pow(Math.sin(Math.PI * a * 0.93), 0.7);   // 三日月：両端が尖る（刃のいる所と、消えていく尾）
          tP.set([tOrg.x + p[1].x + (p[0].x - p[1].x) * w, tOrg.y + p[1].y + (p[0].y - p[1].y) * w, tOrg.z + p[1].z + (p[0].z - p[1].z) * w, tOrg.x + p[1].x, tOrg.y + p[1].y, tOrg.z + p[1].z], i * 6); const q = pts[Math.min(i + 1, n - 1)], av = a * (i < n - 1 ? Math.min(1, 0.35 + p[1].distanceTo(q[1]) / 0.05) : 1); tA.set([av, 0, av, 1], i * 4); }   // 刃の先がほとんど動いていない所は暗く（板が重なって加算で白い玉になる。撮って確認）
        let m = 0; const rc = trail.col, kk = 0.2 * trail.k * G, hw = Math.min(1, trail.hot) * G; for (let i = 0; i < n - 1; i++) { const P0 = pts[i + 1][1], P1 = pts[i][1], a = age(pts[i]), f = a * a * Math.min(1, P0.distanceTo(P1) / 0.06), w = (0.004 + 0.013 * Math.sin(Math.PI * a)) * Math.min(1.5, 0.5 + trail.k), k4 = m * 4;   /* 短い線分は暗く：刃が自分の軸に沿って動くと線分が一点に重なり、加算で白い玉になった（撮って確認） */   // 刃の先の通り道を、画面で太さを持つ細い線でもなぞる（弧が奥行きへ寝ても見える）
          for (let j = 0; j < 4; j++) { rA.set([tOrg.x + P0.x, tOrg.y + P0.y, tOrg.z + P0.z], (k4 + j) * 3); rB.set([tOrg.x + P1.x, tOrg.y + P1.y, tOrg.z + P1.z], (k4 + j) * 3); rC.set([(rc.r * kk + 4.5 * hw) * f, (rc.g * kk + 4.2 * hw) * f, (rc.b * kk + 3.6 * hw) * f, w * (1 + 0.8 * hw)], (k4 + j) * 4); } m++; }   /* hw：当たった瞬間だけ線が白く太る（後ろからの画では弧が奥行きへ寝るので、線で「斬れた」を見せる） */
        gR.setDrawRange(0, m * 6); gR.attributes.position.needsUpdate = gR.attributes.aB.needsUpdate = gR.attributes.aC.needsUpdate = true; ribbon.visible = m > 0;
        gT.setDrawRange(0, (Math.min(n, TN) - 1) * 6); gT.attributes.position.needsUpdate = gT.attributes.aA.needsUpdate = true; mT.uniforms.uCol.value.copy(trail.col).multiplyScalar(0.4 * trail.k * G); mT.uniforms.uHot.value = trail.hot * G; trail.hot *= Math.pow(0.0005, rdt); trail.mesh.visible = true;
      } else { trail.mesh.visible = false; ribbon.visible = false; } }
    // 背の光
    if (bglow.m.visible) { bglow.age += rdt; const u = bglow.age / bglow.life; if (u >= 1) bglow.m.visible = false; else { const e = 1 - Math.pow(1 - Math.min(1, u * 2.2), 3); bglow.m.scale.set(bglow.size * (0.6 + 0.4 * e), bglow.size * (0.6 + 0.4 * e), 1); mBG.uniforms.uOpen.value = e; mBG.uniforms.uK.value = bglow.k * G * (u < 0.08 ? u / 0.08 : Math.pow(1 - (u - 0.08) / 0.92, 1.6)); } }
    // 予兆の印
    const st = ctx.st, tl = st && st.tell, e = ctx.enemy, h = ctx.hero, glint = st && st.tellGlint ? 1 : 0;
    star.m.visible = false; lineEBlade.visible = false;
    const S = ctx.sim, now = performance.now() / 1000;
    const camL = ride.worldToLocal(camera.getWorldPosition(V())), toCam = (q) => q.add(camL.clone().sub(q).normalize().multiplyScalar(0.07));   // 得物の光は得物の芯を通るので、そのままでは得物の面に隠れる＝カメラの側へ 7cm 寄せる（深さは見たまま＝手前の主人公には隠れる）
    if (tl && e && !F.off.tell) {
      e.tip(tmp2); const tb = toCam(ride.worldToLocal(tmp2.clone()));
      if (glint) { star.m.position.copy(tb); star.m.scale.set(0.17, 0.17, 1); star.m.material.uniforms.uCol.value.copy(COL.white); star.m.material.uniforms.uK.value = 0.8 * G; star.m.material.uniforms.uRay.value = 2.5; star.m.visible = true; }   // 着弾の 175ms 前：刃の先のきらり（小さく、白。人物を覆わない）。どの技も同じ＝全て弾ける
    }
    // 立ち直りの予兆（欲張りの危険）：差の終わり際、相手の得物が琥珀色に明滅する（旧は珊瑚色＝赤に近かった。赤は使わない）（色が戻る＝present.js が彩度を戻す）。路面には出さない
    if (!tl && e && S && S.E && S.E.greed && S.mode === 'staggered' && !F.off.tell) { const gl = S.gapLeft(); if (gl > 0 && gl < S.C.rally) { e.grip(tmp); e.tip(tmp2); lineEBlade.set(toCam(ride.worldToLocal(tmp.clone().lerp(tmp2, 0.12))), toCam(ride.worldToLocal(tmp2.clone())), COL.hot.clone().multiplyScalar((0.2 + 0.16 * Math.sin(now * 40)) * G), 0.022); } }
    // 相手の体幹（バーの代わり）：半分を超えたら、得物から火の粉がこぼれる。半分で 1 秒に 2 粒、崩れの直前で 24 粒。上へ少し昇って 0.35〜0.7 秒で消える（路面にも画面にも残らない）
    if (e && st && st.enemy && S && !F.off.strain) { const p = st.enemy.posture, m = S.mode;
      if (p > 0.5 && m !== 'falling' && m !== 'victory' && m !== 'defeat' && m !== 'intro' && m !== 'broken') { const q = (p - 0.5) * 2; F.state.emb = (F.state.emb || 0) + rdt * Math.max(0.25, ctx.scale) * (2 + 22 * q * q);
        while (F.state.emb >= 1) { F.state.emb -= 1; e.grip(tmp); e.tip(tmp2); const lp = ride.worldToLocal(tmp.clone().lerp(tmp2, 0.3 + Math.random() * 0.7));
          emit(lp, { v: V(rnd(-0.4, 0.4), rnd(0.3, 1.0), rnd(0.2, 1.2)), c: COL.hot.clone().multiplyScalar(rnd(0.14, 0.34)), life: rnd(0.35, 0.7), w: rnd(0.006, 0.012), g: -1.2, drag: 0.4, flut: 0.9, tl: 0.05 }); } } }
    syncDark(star.m, SHADOW.flare * 0.6 * (star.m.visible ? Math.min(1, star.m.material.uniforms.uK.value) : 0));
    // 板の回転の光の軌跡
    // 点は技の間（until）だけ足し、生まれてから 0.26 秒で必ず消える（時計は実時間の 5 割以上）。細く淡く（両面にして見えるようになったので、白い線を残さない）
    if (bTrail.who && bTrail.who.board) { bTrail.age += rdt * Math.max(0.5, ctx.scale); const b = bTrail.who.board, sc = bTrail.who.s || 1, BL = 0.26, bp = bTrail.pts;
      if (bTrail.age < bTrail.until) { const n0 = ride.worldToLocal(b.localToWorld(V(0.42 * sc, 0.03, 0))), t0 = ride.worldToLocal(b.localToWorld(V(-0.42 * sc, 0.03, 0))); const pv = bp[0]; if (!pv || pv[0].distanceTo(n0) + pv[1].distanceTo(t0) > 0.03) { const p = [n0, t0]; p.t = bTrail.age; bp.unshift(p); } if (bp.length > BN + 1) bp.length = BN + 1; }
      while (bp.length && bTrail.age - bp[bp.length - 1].t > BL) bp.pop();
      if (bTrail.age >= bTrail.until && bp.length < 2) { bTrail.who = null; bp.length = 0; }
      let m = 0; const n = bp.length, rc = bTrail.col; for (let i = 0; i < n - 1; i++) { const a = Math.max(0, 1 - (bTrail.age - bp[i].t) / BL), f = a * a * 0.1 * bTrail.k * G, w = 0.004 + 0.009 * a; for (let e2 = 0; e2 < 2; e2++) { const P0 = bp[i + 1][e2], P1 = bp[i][e2], k4 = m * 4; for (let j = 0; j < 4; j++) { bA.set([P0.x, P0.y, P0.z], (k4 + j) * 3); bB.set([P1.x, P1.y, P1.z], (k4 + j) * 3); bC.set([rc.r * f, rc.g * f, rc.b * f, w], (k4 + j) * 4); } m++; } }
      gB.setDrawRange(0, m * 6); gB.attributes.position.needsUpdate = gB.attributes.aB.needsUpdate = gB.attributes.aC.needsUpdate = true; bTrail.mesh.visible = m > 0; } else bTrail.mesh.visible = false;
    // 構えの刃の光：呼ばれている間は 0.08 秒で立ち上がり、呼ばれなくなったら 0.1 秒で消える（必ず戻る）
    { const st2 = F.state; if (st2.bladeHold > 0) { st2.bladeHold--; st2.bladeK = Math.min(1, (st2.bladeK || 0) + rdt / 0.08); } else { st2.bladeK = Math.max(0, (st2.bladeK || 0) - rdt / 0.1); st2.blade = 0; }
      if (st2.bladeK > 0.01 && ctx.hero && !F.off.blade) { ctx.hero.grip(tmp); ctx.hero.tip(tmp2); tmp3.lerpVectors(tmp, tmp2, 0.12); lineBlade.set(ride.worldToLocal(tmp3.clone()), ride.worldToLocal(tmp2.clone()), COL.ice.clone().multiplyScalar(0.15 * st2.bladeK * G), 0.007); } else lineBlade.visible = false; }
    // とどめの光の一線（時間で消える）
    if (F.state.finLine > 0) { F.state.finLine -= rdt; const u = Math.max(0, F.state.finLine / F.state.finDur), g = Math.min(1, (F.state.finDur - F.state.finLine) / 0.06);   // 0.06 秒で端から端へ走り、1 秒で細く消える
      tmp.lerpVectors(F.state.finA, F.state.finB, g); const tail = F.state.finA.clone().lerp(F.state.finB, Math.max(0, 1 - u * 2.2) * 0.8); lineFin.set(tail, tmp, COL.white.clone().multiplyScalar(1.1 * G * u), 0.004 + 0.008 * u); lineFinG.set(tail, tmp, COL.gold.clone().multiplyScalar(0.05 * G * u * u), 0.014 + 0.03 * u);   // 尾も先を追って縮む＝一閃が走り抜ける
      if (F.state.finLine <= 0) lineFin.visible = lineFinG.visible = false; }
    // 計器：生きている効果の数（種類ごと）
    { const c = F.count(); for (const k in c) if (!(c[k] <= F.peak[k])) F.peak[k] = c[k]; }
    // 照明の減衰 → 共有の uniform（世界座標）
    const L0 = F.light[0], L1 = F.light[1];
    for (const [L, P, Cl] of [[L0, MU.uFxPos, MU.uFxCol], [L1, MU.uFxPos2, MU.uFxCol2]]) { if (L.t > 0) { L.t -= rdt; const u = Math.max(0, L.t / L.d); P.value.copy(L.p); Cl.value.copy(L.c).multiplyScalar(u); } else Cl.value.setRGB(0, 0, 0); }
  };
  F.finLine = (center, side, dur = 0.9, dir) => { const c = ride.worldToLocal(center.clone()), d = dir || V(1, 0, 0), half = dur <= 0.25 ? 1.1 : 7;   /* 短い線（斬られの一線、0.25 秒以下）は体の幅だけ＝画面を横切らない。とどめは道幅 */ F.state.finA = c.clone().addScaledVector(d, -half).add(V(0, 0.05, 0)); F.state.finB = c.clone().addScaledVector(d, half).add(V(0, -0.05, 0)); F.state.finLine = F.state.finDur = Math.min(dur, 0.3);   /* 0.3 秒で必ず消える（旧 0.9 秒。両面にして見えるようになった 14m の白い線を残さない） */ F.lightAt(center, COL.white, 0.6, 0.3); };
  // 計器と掃除（docs/78 §12）。count＝今コマ生きている数。clear＝全部を消す（戦いの始まり・区画の切り替え・やり直し・タイトルへ戻る時に main.js が呼ぶ）
  F.count = () => ({ sparks: F.stat.sparks, flares: flares.filter((f) => f.m.visible).length + (star.m.visible ? 1 : 0), trail: trail.on ? trail.pts.length : 0, board: bTrail.who ? bTrail.pts.length : 0, glow: bglow.m.visible ? 1 : 0, lines: (lineEBlade.visible ? 1 : 0) + (lineFin.visible ? 1 : 0) + (lineFinG.visible ? 1 : 0) + (lineBlade.visible ? 1 : 0) });
  F.clear = () => { for (const s of sp) s.on = false; trail.clock = 9; trail.hot = 0; bTrail.age = 9; gS.setDrawRange(0, 0); mSp.visible = mSpD.visible = false; F.stat.sparks = 0;
    for (const f of flares) { f.m.visible = false; f.m.dark.visible = false; f.age = 9; } star.m.visible = false; star.m.dark.visible = false;
    trail.on = false; trail.pts.length = 0; trail.mesh.visible = false; ribbon.visible = false; bTrail.who = null; bTrail.pts.length = 0; bTrail.mesh.visible = false;
    bglow.m.visible = false; bglow.age = 9; F.state.finLine = 0; lineFin.visible = lineFinG.visible = lineEBlade.visible = lineBlade.visible = false; F.state.blade = F.state.bladeK = F.state.bladeHold = 0;
    for (const L of F.light) L.t = 0; MU.uFxCol.value.setRGB(0, 0, 0); MU.uFxCol2.value.setRGB(0, 0, 0); F.cleared = (F.cleared || 0) + 1; };
  // 計器（tools/white.js）：種類ごとの板。1 種類ずつ描いて「白い画素の面積と残る時間」を測る（docs/78 §17）
  F.parts = () => ({ 火花と粒: mSp, 刃の弧: trail.mesh, 刃の先の線: ribbon, 板の軌跡: bTrail.mesh, 背の光: bglow.m, とどめの一線: lineFin, とどめの帯: lineFinG, 構えの刃の光: lineBlade, 得物の光: lineEBlade, きらり: star.m, フレア0: flares[0].m, フレア1: flares[1].m, フレア2: flares[2].m, フレア3: flares[3].m });
  mS.uniforms.uTaper.value = 1; mS.uniforms.uCore.value = 1;   // 火花だけ：尾を細らせ、頭の芯を白熱に（線の材質は mS の写し＝写した時の 0 のまま）
  F.setRes = (w, h) => { mS.uniforms.uRes.value.set(w, h); lineEBlade.material.uniforms.uRes.value.set(w, h); lineFin.material.uniforms.uRes.value.set(w, h); lineFinG.material.uniforms.uRes.value.set(w, h); lineBlade.material.uniforms.uRes.value.set(w, h); ribbon.material.uniforms.uRes.value.set(w, h); bTrail.mesh.material.uniforms.uRes.value.set(w, h); };
  return F;
}
