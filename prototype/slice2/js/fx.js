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
// docs/127 §8.8：配列を作らずに型付き配列へ書く（前は毎コマ火花 1 粒ごとに [x, y, z] を 12 個作っていた＝GC の元。値は同じ）
const w3 = (A, o, a, b, c) => { A[o] = a; A[o + 1] = b; A[o + 2] = c; }, w4 = (A, o, a, b, c, d) => { A[o] = a; A[o + 1] = b; A[o + 2] = c; A[o + 3] = d; }, w6 = (A, o, a, b, c, d, e, f) => { A[o] = a; A[o + 1] = b; A[o + 2] = c; A[o + 3] = d; A[o + 4] = e; A[o + 5] = f; };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BLEND = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
const MUL = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor, transparent: true, depthWrite: false };   // 乗算（dst×src）。alpha（空の抜け）も同じ割合で下げる＝白飛び・光芒の中でも翳りが残る
const DARK = new THREE.Color(0.13, 0.10, 0.24);   // 翳りの色（乗算の係数。藍紫＝新海調の陰の色。灰色にしない）
export const SHADOW = { spark: 1.0, flare: 1.0, wide: 4.0, flareSize: 2.0, push: 1.5 };   // 翳りの強さ（0＝旧＝加算だけ）。?nodark で 0
export const COL = {   // HDR（リニア）
  white: new THREE.Color(9.0, 8.2, 7.2), ice: new THREE.Color(3.2, 5.4, 8.0), gold: new THREE.Color(9.0, 5.6, 2.0), bruise: new THREE.Color(2.2, 2.4, 6.4),   /* 斬られた藍：暗い地でも見えるよう芯を明るく（旧 0.9, 0.95, 2.6。docs/76 §6-17） */ petal: new THREE.Color(2.4, 1.35, 1.5), sun: new THREE.Color(6.0, 3.4, 1.6), coral: new THREE.Color(8.0, 2.6, 1.9), amber: new THREE.Color(7.4, 5.6, 3.4) /* 淡い琥珀（弧の既定 b と同じ。docs/121 A-10）：路面のしぶき・板の筋 */, amberL: new THREE.Color(7.0, 6.2, 4.8) /* 斬れた胸の閃き・筋・照らし（小さい光は裾で色が濃く見えるので、もう一段淡く。A-10） */, warm: new THREE.Color(7.0, 4.6, 2.4),
};
// 止めのコマ数（手応えの第 2 段、docs/101 §8.8・§9）：基準 × 得物の重さの係数 s。s＝clamp(0.55＋0.45·heft, 0.65, 1.4)（大太刀 1.8→1.36、居合 0.8→0.91、弓 0.35→0.71）。
//   基準：弾き 3、一拍 6、受けられ 2、被弾 2、弾かれ 5、とどめ 10。止めの間は判定の時計・人物・火花・街・カメラの寄せが止まる（clash.js が数え、main.js が止める）
export const STOP = { parry: 3, perfect: 6, eblock: 2, hit: 2, deflected: 5, issen: 10, kuzushi: 6, iaigiri: 3 };   // kuzushi・iaigiri＝居合（docs/118）
export const heftS = (heft) => Math.max(0.65, Math.min(1.4, 0.55 + 0.45 * (isFinite(heft) ? heft : 1)));
export const stopN = (kind, heft) => Math.round((STOP[kind] || 0) * heftS(heft));
const colOf = (c) => { if (c && c.isColor) return c; const s = String(c || '').toLowerCase(); return s === '#9fdcff' ? COL.ice : s === '#ffd21f' ? COL.gold : s === '#4d4fa8' ? COL.bruise : COL.white; };

export function makeFx(o) {
  const { scene, ride, camera, MU } = o;   // ride＝乗り物の座標の Group
  const group = new THREE.Group(); ride.add(group);
  const F = { group, light: [{ p: V(), c: new THREE.Color(), t: 0, d: 1 }, { p: V(), c: new THREE.Color(), t: 0, d: 1 }], stat: { sparks: 0 } };
  // 眩しさの元栓（docs/78 §12）：gain＝光の効果の明るさ（設定「光：弱く 0.6／切る 0.35」で main.js が下げる）。off＝?off= で種類ごとに切る（原因の切り分け用）
  // CAP＝種類ごとの「生きている数」の上限。どれも輪の形の置き場（古い物から上書き）か、毎コマ 0 から置き直す物なので、上限を超えて溜まらない。F.count() が毎コマの数、F.peak が通しの最大
  F.gain = 1; F.off = o.off || {}; F.CAP = { sparks: 360, flares: 4, trail: 96, board: 29, glow: 1, lines: 4, rings: 2, streak: 1, arcs: 2 }; F.peak = {};

  // ── 光の筋（火花）：N 枚の板。CPU で毎コマ詰める ──
  const N = 520, sp = [];
  const gS = new THREE.BufferGeometry(), aA = new Float32Array(N * 4 * 3), aB = new Float32Array(N * 4 * 3), aC = new Float32Array(N * 4 * 4), aS = new Float32Array(N * 4 * 2), idx = [];
  for (let i = 0; i < N; i++) { const k = i * 4; aS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gS.setAttribute('position', new THREE.BufferAttribute(aA, 3)); gS.setAttribute('aB', new THREE.BufferAttribute(aB, 3)); gS.setAttribute('aC', new THREE.BufferAttribute(aC, 4)); gS.setAttribute('aS', new THREE.BufferAttribute(aS, 2)); gS.setIndex(idx);
  const mS = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uRes: { value: new THREE.Vector2(1280, 720) }, uTaper: { value: 0 }, uCore: { value: 0 }, uDpr: { value: 1 } },   // 両面：板の巻きは画面でいつも時計回り（裏）になる＝片面（既定）では 1 画素も描かれなかった（docs/78 §17.1）
    vertexShader: `attribute vec3 aB; attribute vec4 aC; attribute vec2 aS; uniform vec2 uRes; uniform float uTaper, uDpr; varying vec4 vC; varying vec2 vS; varying float vK;
      void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = a.xy / a.w, sb = b.xy / b.w; vec2 d = (sb - sa) * uRes; float L = length(d); vec2 t = L > 1e-3 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-t.y, t.x);
        vK = aC.w < 0.0 ? 1.0 : 0.0; float aw0 = abs(aC.w), ch = step(9.0, aw0), dkf = step(25.0, aw0), aw = aw0 - 10.0 * ch - 20.0 * dkf; vec4 p = mix(a, b, aS.y); float tp = (aC.w < 0.0 ? uTaper * 0.45 : uTaper) * (1.0 - dkf);   /* 太さ +30＝光らない欠片（docs/121 B-11） */ float w = max(aC.w < 0.0 ? uDpr * (6.0 + 4.0 * clamp((aw - 0.045) / 0.03, 0.0, 1.0)) : ch > 0.5 ? uDpr * (1.4 + 70.0 * aw) : uRes.y * 0.0019, min(aw * uRes.y / max(p.w, 0.05), mix(1e4, uRes.y * (aC.w < 0.0 ? 0.024 : 0.011), uTaper))) * mix(1.0, mix(0.16, 1.0, aS.y), tp);   /* aC.w が負＝大きい金属の粒（docs/100 §4）：尾を細らせ過ぎない＝丸い頭の滴（三角に見えた）。画面で 6〜10 CSS px を下回らない（第2回。遊ぶ距離で見える主役） */   /* 火花は画面で 1.1% より太くしない（カメラの間近を通る粒が太い白い棒になった。docs/78 §21） */   // 太さ（画素）。遠くでも 1.6px を下回らない
        p.xy += n * aS.x * w / uRes * p.w; p.xy += t * (aS.y * 2.0 - 1.0) * w * 0.5 / uRes * p.w; gl_Position = p; vC = aC; vS = aS; }`,
    fragmentShader: `uniform float uCore; varying vec4 vC; varying vec2 vS; varying float vK; void main(){ float e = clamp(1.0 - abs(vS.x), 0.0, 1.0), hy = clamp(vS.y, 0.0, 1.0);
      if (vK > 0.5) { vec2 q = vec2(vS.x, vS.y * 2.0 - 1.0); e = sqrt(clamp(1.0 - dot(q, q), 0.0, 1.0)); }   /* 大きい金属の粒：丸い滴（板の中の楕円）。四角い頭・三角に見えないように */
      float dk = step(25.0, abs(vC.w)); float e2 = mix(e * e, smoothstep(0.0, 0.3, e) * 0.5, dk); float tail = mix(mix(0.25, 1.0, hy), 1.0, dk); vec3 c = vC.rgb * e2 * tail;   /* 欠片：平らな板、地の色を半分だけ足す（暗い路面でも形が残る。光らせない） */   // e と hy は 0〜1 に収める（細い板で MSAA の補間が外へ出る）
      float m = max(vC.r, max(vC.g, vC.b)); c += vec3(1.0, 0.94, 0.86) * m * pow(e, 6.0) * hy * hy * hy * 0.3 * uCore * (1.0 - dk);   // 頭の芯だけ白熱（縁は色のまま＝芯が白く縁が金〜紅）
      gl_FragColor = vec4(c, 0.0); }`,
  }, BLEND));
  const mSp = new THREE.Mesh(gS, mS); mSp.frustumCulled = false; mSp.renderOrder = 20; group.add(mSp);
  // 火花の翳り：同じ板を太く（3.2倍、最小 3.5px）広げ、芯の外まで藍紫へ沈める。強さは火花の明るさに比例（着地の水しぶきのような淡い粒はほぼ沈めない）
  const mSd = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uRes: mS.uniforms.uRes, uDpr: mS.uniforms.uDpr, uK: { value: SHADOW.spark }, uWide: { value: SHADOW.wide }, uDark: { value: DARK }, uPush: { value: SHADOW.push } },
    vertexShader: `attribute vec3 aB; attribute vec4 aC; attribute vec2 aS; uniform vec2 uRes; uniform float uWide, uPush, uDpr; varying vec4 vC; varying vec2 vS;
      void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = a.xy / a.w, sb = b.xy / b.w; vec2 d = (sb - sa) * uRes; float L = length(d); vec2 t = L > 1e-3 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-t.y, t.x);
        vec4 p = mix(a, b, aS.y); float aw0 = abs(aC.w), dkf = step(25.0, aw0), aw = aw0 - 10.0 * step(9.0, aw0) - 20.0 * dkf; float w = max(aC.w < 0.0 ? uDpr * 14.0 : 3.5, min(min(aw * uWide, aw + 0.022) * uRes.y / max(p.w, 0.05), uRes.y * 0.022)); if (dkf > 0.5) w = max(uDpr * (1.4 + 70.0 * aw), min(aw * uRes.y / max(p.w, 0.05), uRes.y * 0.024));   /* 欠片：足し算の板と同じ太さ */   /* 大きい粒の翳りも画面で 14 CSS px 以上＝明るい路面の上でも滴の縁が立つ（第2回） */   /* 間近の粒の翳りが大きな暗い四角になった＝画面の 2.2% まで */   /* 太い火の粉の翳りは +22mm まで（大きな暗い四角に見えた。docs/78 §20） */
        p.xy += n * aS.x * w / uRes * p.w; p.xy += t * (aS.y * 2.0 - 1.0) * w * 0.5 / uRes * p.w; float zv = p.w + uPush * (1.0 - dkf); p.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * p.w; gl_Position = p; vC = aC; vS = aS; }`,   // 深さだけ uPush（m）奥へ＝人物より奥の物にだけ描く
    fragmentShader: `uniform float uK; uniform vec3 uDark; varying vec4 vC; varying vec2 vS; void main(){ float e = 1.0 - abs(vS.x); e = sqrt(max(e, 0.0)); float tail = mix(0.35, 1.0, vS.y);
      float mx = max(vC.r, max(vC.g, vC.b)), m = clamp(mx / 3.5, 0.0, 1.0); float k = min(0.9, uK * m * e * tail); float dk = step(25.0, abs(vC.w));
      vec3 hue = vC.rgb / max(mx, 1e-4); vec3 tgt = mix(uDark, hue * hue * vec3(0.8, 0.7, 0.85), (1.0 - smoothstep(0.0, 0.35, min(hue.g, hue.b))));   // 色の付いた火花（紅・青白）は、下地を同じ色相の暗い色へ沈める＝明るい路面の黄を消してから紅を足す（桃色に薄まらない）。白熱の間は藍紫の翳り（旧のまま）
      if (dk > 0.5) { k = 0.94 * smoothstep(0.0, 0.3, 1.0 - abs(vS.x)); tgt = min(vC.rgb * 1.6, vec3(0.55)); }   /* 欠片：下の画を得物の地の色へ沈める（明るさに依らない） */
      gl_FragColor = vec4(mix(vec3(1.0), tgt, k), 1.0 - k * 0.85); }`,   // 2026-12-04（docs/78 §20）
  }, MUL));
  const mSpD = new THREE.Mesh(gS, mSd); mSpD.frustumCulled = false; mSpD.renderOrder = 17; group.add(mSpD);
  for (let i = 0; i < N; i++) sp.push({ on: false, p: V(), v: V(), c: new THREE.Color(), life: 0, age: 0, w: 0.01, len: 0.06, g: 9, drag: 0.2, bounce: 0, flut: 0, ph: 0, tl: 0.14, tk: 0.018, ramp: null, flick: 0 });
  let spI = 0, bornN = 0;
  F.spark = (pos, dir, color, n) => {   // pos：世界座標。粒は乗り物の座標へ
    if (F.off.sparks) return;
    const c = colOf(color), lp = ride.worldToLocal(pos.clone()), d = dir ? dir.clone().normalize() : V(0, 1, 0);
    n = Math.min(40, Math.round((n || 8) * 1.4));
    for (let i = 0; i < n; i++) { const s = sp[spI++ % N]; s.born = ++bornN; s.on = true; s.chip = 0; s.cw = 0; s.dk = 0; s.age = 0; s.life = 0.18 + Math.random() * 0.32; s.p.copy(lp);
      const r = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.5).add(d).normalize(); s.v.copy(r).multiplyScalar(3 + Math.random() * 6);
      s.c.copy(c).multiplyScalar(0.6 + Math.random() * 0.8); s.w = 0.006 + Math.random() * 0.008; s.g = 7; s.drag = 0.2; s.bounce = 0; s.flut = 0; s.tl = 0.14; s.tk = 0.018; s.ramp = null; s.flick = 0; }
    F.lightAt(pos, c, 0.10, 0.16);
  };
  const emit = (lp, o) => { const s = sp[spI++ % N]; if (F.off.sparks) return s; s.born = ++bornN; s.on = true; s.chip = 0; s.cw = 0; s.dk = 0; s.age = 0; s.p.copy(lp); s.v.copy(o.v); s.c.copy(o.c); s.life = o.life; s.w = o.w; s.g = o.g; s.drag = o.drag != null ? o.drag : 0.2; s.bounce = o.bounce || 0; s.flut = o.flut || 0; s.ph = Math.random() * 6.28; s.tl = o.tl != null ? o.tl : 0.14; s.tk = o.tk || 0.018; s.ramp = o.ramp || null; s.flick = o.flick || 0; s.fq = o.fq || 46; s.ra = 0; s.rmax = o.rmax || 0.5; return s; };   // rmax：色の移りを持つ粒が必ず消える実時間（既定 0.5 秒。紅まで冷めた火の粉だけ 0.85 秒＝白は残らない）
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
  // 乗りこなしの跡（手応えの第 2 段、docs/101 §10）：板の下から横へ走る火花（乾いた路）・水の線（夜・雨の路＝wet）。side＝+1／−1（その向きだけ）か 0（両側）。
  //   色の移りを持つ粒（ramp）なので、止めの中でも生まれて 0.07 秒は実時間で開く＝着地の止めのコマに横の線が読める。gouge＝路面に残る噛み跡の数（路面と一緒に後ろへ流れる短い線、0.08〜0.12 秒）
  F.skid = (lp, o = {}) => { if (F.off.sparks) return; const rp = RAMP[o.wet ? 'ice' : 'hot'], n = o.n || 10, sides = o.side ? [o.side] : [-1, 1], sp0 = o.sp || 5, kk = o.k || 1;
    for (const sd of sides) {
      for (let i = 0; i < n; i++) emit(V(lp.x + sd * rnd(0.12, 0.42), 0.02 + rnd(0, 0.04), lp.z + rnd(-0.18, 0.18)), { v: V(sd * rnd(0.55, 1) * sp0, rnd(0.3, 1.4) * (o.up || 1), rnd(-0.4, 0.8) + (o.vz || 0)), c: new THREE.Color().setScalar(rnd(0.5, 1) * kk), ramp: rp, tk: 0.05, life: rnd(0.14, o.life || 0.32), w: rnd(0.009, 0.016), g: 9, drag: 0.5, bounce: 0.2, tl: 0.3 });
      for (let i = 0; i < (o.gouge || 0); i++) emit(V(lp.x + sd * rnd(0.08, 0.16), 0.012, lp.z + rnd(-0.2, 0.2)), { v: V(0, 0, F.roadV || 0), c: new THREE.Color().setScalar(rnd(0.5, 0.8) * kk), ramp: rp, tk: 0.035, life: rnd(0.08, 0.12), w: rnd(0.006, 0.009), g: 0, drag: 1, tl: 0.45 }); } };
  F.dust = (pos) => {   // 着地：水しぶきの細かい粒（光を拾って光る）
    const lp = ride.worldToLocal(pos.clone());
    for (let i = 0; i < 14; i++) emit(lp.clone().add(V((Math.random() - 0.5) * 0.4, 0.02, (Math.random() - 0.5) * 0.3)), { v: V((Math.random() - 0.5) * 1.6, 1.2 + Math.random() * 1.6, 1 + Math.random() * 2.5), c: COL.warm.clone().multiplyScalar(0.18), life: 0.35 + Math.random() * 0.3, w: 0.004, g: 9 });
  };

  // ── 接点のフレア（板。画面に向ける）──
  const mFl = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uRay: { value: 1 }, uHs: { value: 1 }, uSh: { value: new THREE.Vector4(0, 1, 0, 0) } },   // uHs：横の筋の重み、uSh：(回転, 縦横, 歪みの位相, 歪みの量)＝弾きの閃光の形を毎回ばらつかせる（docs/100 §4.4 第2回）
    vertexShader: `varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK, uRay, uHs; uniform vec4 uSh; varying vec2 vU; void main(){ vec2 q = vU; float cs = cos(uSh.x), sn = sin(uSh.x); q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y); q.x /= uSh.y; float a0 = atan(q.y, q.x); float r = length(q) * (1.0 + uSh.w * (0.6 * sin(3.0 * a0 + uSh.z) + 0.4 * sin(5.0 * a0 + uSh.z * 1.7)));
      float core = 0.022 / (r * r * 95.0 + 0.022);                                     // 芯のにじみ
      float hs = exp(-abs(q.y) * 85.0) * exp(-abs(q.x) * 1.5) * uHs;                  // 横の筋（アナモルフィック）
      float an = atan(q.y, q.x); float rays = pow(abs(cos(an * 2.0 + 0.6)), 140.0) * exp(-r * 2.4) * 1.0 * uRay;   // 細い4本の光条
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
  F.flare = (pos, color, size = 0.6, life = 0.14, k = 1, ray = 1) => { if (F._eat === fxRT) { F._eat = -1; return { m: { material: {} } }; }   /* 弾き・一拍の接点のフレア（present.js）は、粒と一緒に出した閃光（F.flash）に置き換える＝光条 4 本の星形はもう出さない */ const f = flares[flI++ % flares.length]; f.round = false; f.m.material.uniforms.uHs.value = 1; f.m.material.uniforms.uSh.value.set(0, 1, 0, 0); life = Math.min(life, 0.45); if (F.off.flares) k = 0; else { const nk = nearOf(pos); k *= nk; size *= 0.5 + 0.5 * nk; }
    if (colOf(color) === COL.ice) { size *= 0.95; k *= 0.8; life = Math.min(life, 0.15); }   // 青白（弾かれ・見切り）のフレアは控えめに（弾けた紅との対照。隠れ率の上振れはこの深さを見ないフレアだった。docs/78 §20）   // 寿命の上限 0.45 秒（強い光は短く）
    f.m.position.copy(ride.worldToLocal(pos.clone())); f.m.material.uniforms.uCol.value.copy(colOf(color)); f.m.material.uniforms.uRay.value = ray; f.age = 0; f.life = life; f.size = size; f.k = k; f.m.material.depthTest = false; const c = colOf(color); f.dk = Math.min(1, Math.max(c.r, c.g, c.b) / 8); f.m.visible = true; return f; };

  // 弾きの閃光（docs/100 §4.4 第2回）：小さく強い白い玉を 1〜2 コマ（実時間 0.03〜0.05 秒＝止めの間に光って消える）。光条と横の筋はなし。形（回転・縦横・3 と 5 の歪み）と大きさは毎回ばらつく
  F.flash = (lp, col, size, k) => { if (F.off.flares) return; const f = flares[flI++ % flares.length], U1 = f.m.material.uniforms; f.m.position.copy(lp); U1.uCol.value.copy(col); U1.uRay.value = 0; U1.uHs.value = 0; U1.uSh.value.set(rnd(0, 6.28), rnd(0.5, 1), rnd(0, 6.28), rnd(0.15, 0.45));
    f.age = 0; f.life = rnd(0.03, 0.05); f.size = size * rnd(0.75, 1.25); f.k = k; f.round = true; f.m.material.depthTest = true; f.dk = 0.12; f.m.visible = true; return f; };   // 第3回：翳りを弱く（昼の路面で接点に暗い円が出た）
  // ── 刃の光の弧（斬り）：刃の根元近くから刃の先の外までの軌跡を、太く長い三日月の帯に ──
  // 新しい所（刃のいる所）が一番太く白く熱い。古い所ほど内側の縁が外へ寄って細く尖り、暗くなる。外の縁（刃の先の軌跡）に鋭い光の線、内へ向かって淡い光の膜
  const TN = 96, gT = new THREE.BufferGeometry(), tP = new Float32Array(TN * 2 * 3), tA = new Float32Array(TN * 2 * 2), tI = [];
  for (let i = 0; i < TN - 1; i++) { const a = i * 2; tI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  gT.setAttribute('position', new THREE.BufferAttribute(tP, 3)); gT.setAttribute('aA', new THREE.BufferAttribute(tA, 2)); gT.setIndex(tI);
  const mT = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uHot: { value: 0 }, uTail: { value: new THREE.Color(1.0, 0.36, 0.22) } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aA; varying vec2 vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uCol, uTail; uniform float uHot; varying vec2 vA; void main(){ float y = clamp(vA.y, 0.0, 1.0), x = clamp(vA.x, 0.0, 1.0);   // 必ず 0〜1 に収める：細い板（振りの面を真横から見た時）では MSAA が画素の中心を板の外で補間し、y が 1 を超えて exp が数万倍になった＝刃の上に白い玉が並んだ原因（撮って切り分けた。docs/78 §17.1）
      float rim = exp(-(1.0 - y) * 26.0) * 1.5 + exp(-(1.0 - y) * 7.0) * 0.28;   // 外の縁（刃の先の通り道）の鋭い光＋わずかなにじみ
      float film = y * y * y * 0.07 + y * 0.025;                                  // 内へ向かう淡い膜（刃の通った面が見える。人物を覆わない明るさ）
      float fade = x * x * (3.0 - 2.0 * x); fade *= fade;                         // 古い所は速く消える
      float m = max(uCol.r, max(uCol.g, uCol.b)); vec3 head = mix(uCol, vec3(m, m * 0.93, m * 0.8), 0.4);
      vec3 base = x > 0.6 ? mix(uCol, head, (x - 0.6) / 0.4) : mix(uCol * uTail, uCol, x / 0.6);   // 色の移り：頭は白熱寄り → 刃の色（金・橙）→ 尾は紅へ冷める（青白の時は藍へ）
      vec3 c = base * (rim + film) * fade;
      c += vec3(1.0, 0.95, 0.86) * uHot * exp(-(1.0 - y) * 16.0) * (0.3 + 0.7 * x) * fade * 1.4;   // 当たった時だけ、弧の縁の全体が白く閃く（0.2 秒で冷める）
      gl_FragColor = vec4(c, 0.0); }`,
  }, BLEND));
  const TAIL_WARM = new THREE.Color(1.0, 0.36, 0.22), TAIL_ICE = new THREE.Color(0.45, 0.6, 1.0);
  const trail = { mesh: new THREE.Mesh(gT, mT), pts: [], on: false, dur: 0, clock: 0, life: 0.24, wide: 0.3, col: COL.gold.clone(), k: 1, ext: 0.12, hot: 0 }; trail.mesh.frustumCulled = false; trail.mesh.renderOrder = 21; group.add(trail.mesh);
  // 刃の軌跡（2026-12-03 作り直し、docs/78 §17.4）：点は刃を振っている間（dur）だけ足し、生まれてから life 秒で必ず消える（旧は「寿命を過ぎたら 1 コマに 4 点ずつ消す」＝刃が動き続けると足す方が速く、白い膜が刃に付いて残った）
  //  時計は実時間の 5 割以上で進む＝スロー・止めの中でも 0.5 秒以内に消える。max ≦ 12（体ごと回る技）は寿命を短く（弧が大きな膜にならない）。o：{ life, wide＝帯の幅（刃の先から握りへ何割）, hot }
  F.trailStart = (color, dur = 0.3, k = 1, ext = 0.12, max = 26, o = {}) => { if (F.off.trail) return; trail.on = true; trail.dur = Math.min(dur, 0.6); trail.clock = 0; trail.real = 0; trail.pts.length = 0; trail.col.copy(colOf(color)); trail.k = k; trail.ext = Math.min(ext, 0.4); trail.hot = o.hot || 0; trail.life = o.life || (max <= 12 ? 0.16 : 0.24); trail.wide = o.wide || 0.3; trail.flash = (o.hot || 0) >= 1 ? { big: 2, wait: 0.1 } : null; mT.uniforms.uTail.value.copy(trail.col.b > trail.col.r ? TAIL_ICE : TAIL_WARM); };
  // 結果で染め直す：斬れた（k ≧ 1）＝残っている軌跡ごと金へ、縁が白く閃き、帯が太る（当たった時だけ強い）。空振り・弾かれ（k < 1）＝色を変えて、そこで軌跡を止める
  F.trailTint = (color, k = 1, dur, ext) => { if (F.off.trail) return; if (!trail.on) F.trailStart(color, dur || 0.2, k, ext || 0.15); trail.col.copy(colOf(color)); trail.k = k; if (ext) trail.ext = Math.min(ext, 0.4);
    if (k >= 1) { trail.flash = { big: k < 1.1 ? 1 : 0, wait: 0 }; mT.uniforms.uTail.value.copy(ARCV ? TTAIL[ARCV] : TAIL_WARM); if (ARCV && trail.col.equals(COL.gold)) trail.col.copy(TCOL[ARCV]);   /* ?arc=a|b：ふつうの斬りの軌跡は金にしない（docs/121 A-7） */ trail.hot = 1; trail.wide = trail.flash.big ? 0.31 : 0.37;   /* 普通の斬り 0.42→0.37：寄りの画で弧と刃の先の線が人物の 12% を覆った（run3 human 7 の 150.4 秒、隠れ率 0.122。§49） */   /* 大きな斬り（3 太刀目・崩し）は帯を細く（寄りの画で人物の 1 割を覆った。docs/78 §30）*/   /* 斬れた：金の閃き（大きな斬りは k=1.0 で呼ばれる＝present.js の cut の big） */ trail.life = 0.28; trail.dur = Math.min(0.6, Math.max(trail.dur, trail.clock + 0.1)); trail.real = Math.min(trail.real, 0.25); for (const p of trail.pts) { p.t = Math.max(p.t, trail.clock - 0.1); p.r = Math.max(p.r, trail.real - 0.12); } }
    else { trail.flash = null; mT.uniforms.uTail.value.copy(trail.col.b > trail.col.r ? TAIL_ICE : TAIL_WARM); trail.hot = 0; trail.dur = Math.min(trail.dur, trail.clock + 0.04); } };
  // 点は「主人公の足元からの相対位置」で持つ（体の移動を軌跡に入れない）：踏み込み・跳び込みで体ごと数 m 進むと、刃の先の道が奥行きへ伸びて画面では一点に重なり、加算で白い玉の列になった（撮って確認）。弧は体のまわりの刃の振りだけを描く
  const tOrg = V();
  F.trailPts = () => trail.pts.map((p) => [p[0].clone().add(tOrg), p[1].clone().add(tOrg)]);
  // 刃の先の軌跡を、画面で太さを持つ光の線でもなぞる（後ろからの追走では刃の弧が奥行き方向に寝て、面の帯だけでは細い線にしか見えなかった。docs/75 §12.1）
  const gR = new THREE.BufferGeometry(), rA = new Float32Array((TN - 1) * 4 * 3), rB = new Float32Array((TN - 1) * 4 * 3), rC = new Float32Array((TN - 1) * 4 * 4), rS = new Float32Array((TN - 1) * 4 * 2), rI = [];
  for (let i = 0; i < TN - 1; i++) { const k = i * 4; rS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); rI.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gR.setAttribute('position', new THREE.BufferAttribute(rA, 3)); gR.setAttribute('aB', new THREE.BufferAttribute(rB, 3)); gR.setAttribute('aC', new THREE.BufferAttribute(rC, 4)); gR.setAttribute('aS', new THREE.BufferAttribute(rS, 2)); gR.setIndex(rI);
  const ribbon = new THREE.Mesh(gR, mS.clone()); ribbon.frustumCulled = false; ribbon.renderOrder = 21; ribbon.visible = false; group.add(ribbon);   // 2026-12-04：作ってあったが group に入れておらず、一度も描かれていなかった（docs/78 §20）

  // ── 背の光（一拍・とどめ）：人物の奥にだけ開く逆光。深さを接点より奥へ押して深度テスト＝人物の手前には描かれない（翳りの板と同じ作り）──
  const mBG = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uOpen: { value: 0 }, uPush: { value: 1.2 }, uSlim: { value: 0 }, uRot: { value: 0 } },
    vertexShader: `uniform float uPush; varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; float zv = gl_Position.w + uPush; gl_Position.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * gl_Position.w; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK, uOpen, uSlim, uRot; varying vec2 vU; void main(){ float r = length(vU); float an = atan(vU.y, vU.x) + uRot;
      float glow = exp(-r * r * 6.0) * 0.6 + exp(-r * 3.0) * 0.2;
      float rays = (pow(abs(sin(an * 5.0 + 0.4)), 5.0) * 0.22 + pow(abs(sin(an * 3.0 + 1.3)), 9.0) * 0.16) * exp(-r * 2.4);   // 光芒：柔らかく、開くほど長く（放射の星形に見えないよう、尖らせず弱く）
      rays *= smoothstep(uOpen * 1.05, uOpen * 0.2, r) * smoothstep(0.02, 0.15, r);
      if (uSlim > 0.5) { glow = exp(-r * r * 14.0) * 0.6; rays = pow(abs(sin(an * 1.5)), 60.0) * 0.5 * exp(-r * 5.0) * smoothstep(uOpen * 0.7, uOpen * 0.1, r) * smoothstep(0.03, 0.12, r); }   // 第3回（一拍）：細い背の光。人物の輪郭の裏だけに収まる小さな芯＋細く短い 3 本（向きは毎回）。路面を一面に霞ませない
      float a = (glow + rays) * smoothstep(1.0, 0.85, r); gl_FragColor = vec4(uCol * a * uK, 0.0); }`,
  }, BLEND, { depthTest: true }));
  const bglow = { m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mBG), age: 9, life: 1, size: 1, k: 1 }; bglow.m.frustumCulled = false; bglow.m.visible = false; bglow.m.renderOrder = 16; group.add(bglow.m);
  F.backGlow = (pos, color, size = 2.2, life = 0.9, k = 1, push = 1.2, slim = 0) => { if (F.off.glow) return; mBG.uniforms.uSlim.value = slim ? 1 : 0; mBG.uniforms.uRot.value = rnd(0, 6.28); life = Math.min(life, 0.42);   /* 0.42 秒で必ず消える（旧 1.2 秒） */ bglow.m.position.copy(ride.worldToLocal(pos.clone())); mBG.uniforms.uCol.value.copy(colOf(color)); mBG.uniforms.uPush.value = push; bglow.age = 0; bglow.life = life; bglow.size = size; bglow.k = k; bglow.m.visible = true; };

  // ── 弾けた瞬間の層（2026-12-04、docs/78 §20。旧作『風の伝説』の parry() の層を移した）──
  //  旧作：芯の白い光（0.11 秒）＋横に伸びる紅の筋（幅 3.8m・0.3 秒）＋星形の紅い光（2.2m・0.3 秒）＋画面の衝撃波（屈折の輪、0.54 秒）＋色収差と放射の寄り＋紅の閃き（全画面）＋カメラの跳ね＋煙と雪の輪。
  //  ここでは：横の紅い筋（アナモルフィック）・光輪（画面に向けた輪が開く）・画面の衝撃波（post.js の屈折の輪。fx.onShock で渡す）。全画面の色面は使わない（docs/01）。
  //  どれも深さを接点より奥へ 0.3m 押して深度テスト＝手前の主人公の体には描かれない（主人公の輪郭は常に読める）。奥の相手には掛かるが、輪と筋は細い
  const pushVS = `uniform float uPush; varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; float zv = gl_Position.w + uPush; gl_Position.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * gl_Position.w; }`;
  // 横の筋：中心は白熱、外へ紅。上下は鋭く、左右へ細って消える
  const mHS = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCore: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() }, uK: { value: 0 }, uPush: { value: 0.9 }, uAsym: { value: 1 }, uSeed: { value: 0 } }, vertexShader: pushVS,
    fragmentShader: `uniform vec3 uCore, uEdge; uniform float uK, uAsym, uSeed; varying vec2 vU; void main(){ float ax = min(1.0, abs(vU.x) * (vU.x < 0.0 ? uAsym : 1.0)), ay = abs(vU.y + vU.x * vU.x * 0.25 * sin(uSeed));   /* 左右で長さを変え、わずかに反らす（docs/78 §21） */
      float body = exp(-ay * ay * 22.0) * pow(max(0.0, 1.0 - ax), 1.8), hair = exp(-ay * 90.0) * pow(max(0.0, 1.0 - ax), 0.9) * 0.7, hot = exp(-ax * ax * 40.0);
      hair *= 0.55 + 0.45 * sin(ax * 37.0 + uSeed * 5.0) * sin(ax * 11.0 + uSeed); vec3 c = mix(uEdge, uCore, hot) * (body + hair); gl_FragColor = vec4(c * uK, 0.0); }` }, BLEND, { depthTest: true }));
  const hstreak = { m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mHS), age: 9, life: 0.25, W: 3, H: 0.08, k: 1 }; hstreak.m.frustumCulled = false; hstreak.m.visible = false; hstreak.m.renderOrder = 22; group.add(hstreak.m);
  // 光輪：画面に向けた輪が、接点から一気に開いて細り消える（一拍は紅と金の二重）。輪の内は薄い光の膜
  //   2026-12-04 続き（docs/78 §21）：綺麗な円環を目立たせない＝角度で半径を揺らし（3・5・9 の波、毎回違う位相）、太さを変え、1〜2 か所を欠かし、縁に粒を入れる。板の縦横も毎回少し変える（楕円）
  const mRing = new THREE.ShaderMaterial(Object.assign({ uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uR: { value: 0 }, uTh: { value: 0.04 }, uPush: { value: 0.9 }, uSeed: { value: new THREE.Vector4() }, uWob: { value: 0.1 } }, vertexShader: pushVS,
    fragmentShader: `uniform vec3 uCol; uniform float uK, uR, uTh, uWob; uniform vec4 uSeed; varying vec2 vU; void main(){ float r0 = length(vU), an = atan(vU.y, vU.x);
      float wob = 1.0 + uWob * (0.5 * sin(3.0 * an + uSeed.x) + 0.3 * sin(5.0 * an + uSeed.y) + 0.2 * sin(9.0 * an + uSeed.z)), r = r0 / wob, d = r - uR;
      float th = uTh * (0.5 + 1.0 * (0.5 + 0.5 * sin(2.0 * an + uSeed.w)));
      float gap = smoothstep(-0.3, 0.35, 0.8 * sin(an + uSeed.y) + 0.55 * sin(3.0 * an + uSeed.z) + 0.3), grain = 0.55 + 0.45 * sin(23.0 * an + uSeed.x * 3.0) * sin(13.0 * an + uSeed.w);
      float rim = exp(-d * d / (th * th)) * gap * grain + exp(-max(0.0, -d) * 9.0 / max(uR, 0.05)) * step(r, uR) * 0.025 * gap;   // 鋭い縁（欠け・粒）＋内へ淡い膜
      float lead = exp(-pow(max(0.0, d) / (th * 0.5), 2.0)) * step(0.0, d) * 0.6 * gap;                                       // 外側の縁だけ明るい（開く向きが読める）
      gl_FragColor = vec4(uCol * (rim + lead) * (1.0 - smoothstep(0.9, 1.0, r0)) * uK, 0.0); }` }, BLEND, { depthTest: true }));
  const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mRing.clone()); m.frustumCulled = false; m.visible = false; m.renderOrder = 22; group.add(m); return { m, age: 9, life: 0.3, size: 1, k: 1, delay: 0, col: new THREE.Color() }; });
  const ringAt = (i, lp, size, life, col, k, delay = 0) => { const r = rings[i]; r.thin = 1; r.m.position.copy(lp); r.m.material.uniforms.uSeed.value.set(rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)); r.m.material.uniforms.uWob.value = rnd(0.07, 0.13); r.ex = rnd(0.84, 1.12); r.size = size; r.life = life; r.col.copy(col); r.k = k; r.age = -delay; r.m.visible = false; r.on = true; };
  const IMP = {
    parry: { shock: 1.0,   /* docs/100 §4.4 第2回：横の筋と光輪をやめた（図形に見え、粒を隠した）。衝撃波（画面の屈折）は残す */ core: new THREE.Color(7.0, 3.6, 2.0), edge: new THREE.Color(5.5, 0.5, 0.35), ringC: new THREE.Color(6.0, 0.55, 0.32) },
    perfect: { shock: 1.3,   /* 第2回の続き：紅の輪もやめた。細く短く（0.11 秒）むらを付けても、遊ぶ距離では画面を横切る大きな赤い曲線＝図形に読め、散る粒と競った（shots/fx100/r2b_*）。一拍の差は粒の数・転がる火の粉・背の光で出す */ core: new THREE.Color(8.0, 6.4, 4.4), edge: new THREE.Color(6.5, 0.9, 0.4), ringC: new THREE.Color(6.5, 0.6, 0.32), ring2C: new THREE.Color(6.5, 4.2, 1.4) },
    ice: { streak: [3.4, 0.06, 0.2, 0.75], ring: [1.15, 0.2, 0.32], shock: 0.55, core: new THREE.Color(3.6, 5.0, 7.0), edge: new THREE.Color(0.8, 2.0, 5.5), ringC: new THREE.Color(1.6, 3.2, 6.5) },   // 弾かれ（相手が弾いた）：青白の細い筋・小さめの輪・弱い衝撃波（docs/78 §30：派手に。紅の弾きより一段小さく、色で対照）
  };
  // 一文字の光（質感 B の boom、sk_heavy.js、docs/121）：とどめの刃が抜けたコマに、相手を通る横の筋を画の幅で出す。既存の横の筋の板を使う（描く物は増やさない。出ている間だけ 1 回描く）。
  //   push＝深さの押し（m。正＝奥。相手の体の奥に置くと、体が線を切って輪郭が残る）。実時間で進むので止めの間も見える。設定「光」が弱い時は fx.gain で暗くなる
  F.slash = (pos, W = 9, H = 0.12, life = 0.3, k = 1, push = 0.45, core = null, edge = null) => {   /* core・edge：色（既定は一閃の白金。浅い斬りの印は鈍い橙で呼ぶ。docs/121 B-16） */ if (F.off.flares) return; hstreak.m.position.copy(ride.worldToLocal(pos.clone())); hstreak.W = W; hstreak.H = H; hstreak.life = life; hstreak.k = k; hstreak.age = 0; if (core) mHS.uniforms.uCore.value.set(core[0], core[1], core[2]); else mHS.uniforms.uCore.value.set(9.0, 8.2, 6.4); if (edge) mHS.uniforms.uEdge.value.set(edge[0], edge[1], edge[2]); else mHS.uniforms.uEdge.value.set(6.0, 3.6, 1.0); mHS.uniforms.uAsym.value = 1; mHS.uniforms.uSeed.value = rnd(0, 6.28); mHS.uniforms.uPush.value = push; hstreak.m.visible = true; };
  const impactAt = (pos, kind, n) => { const im = IMP[kind]; if (!im || (kind === 'ice' && n < 24)) return; const lp = ride.worldToLocal(pos.clone()), nk = nearOf(pos);   // 弾かれ（青白）は小さな輪だけ。浅い（8 本）では出さない
    if (im.streak && !F.off.flares) { const [W, H, life, k] = im.streak; hstreak.m.position.copy(lp); hstreak.W = W; hstreak.H = H; hstreak.life = life; hstreak.k = k * nk; hstreak.age = 0; mHS.uniforms.uCore.value.copy(im.core); mHS.uniforms.uEdge.value.copy(im.edge); mHS.uniforms.uAsym.value = rnd(1.0, 1.9); mHS.uniforms.uSeed.value = rnd(0, 6.28); mHS.uniforms.uPush.value = 0.9; hstreak.m.visible = true; }
    if (im.ring && !F.off.ring) { ringAt(0, lp, im.ring[0], im.ring[1], im.ringC, im.ring[2] * nk); rings[0].thin = im.ringThin || 1; if (im.ringWob) rings[0].m.material.uniforms.uWob.value = rnd(im.ringWob[0], im.ringWob[1]); if (im.ring2) ringAt(1, lp, im.ring2[0], im.ring2[1], im.ring2C, im.ring2[2] * nk, im.ring2[3]); }
    if (im.shock && F.onShock && !F.off.shock) F.onShock(pos.clone(), im.shock * F.gain); };
  F.impact = (pos, kind) => impactAt(pos, kind, 99);

  // ── 斬れた時の金の閃き（旧作の swingArc／slashArc 'cut' を移した）：刃の通った点から振りの面と回る向きを求め、面をカメラへ起こして、数式で大きな三日月を描く ──
  //   背の肩越しのカメラでは振りの面が奥行きへ寝る（docs/78 §17.4-2）→ 旧作と同じく面の法線にカメラの向き×1.3 を足して起こす。刃の通り道より外へ大きく（半径×1.3〜1.5、少なくとも 2.6〜3.4 rad）。
  //   白い芯 → 金 → 橙・紅へ冷めながら外へ広がって消える。55ms 遅れて追う残像（明るさ半分、0.1m 外）。深さを 0.3m 奥へ押す＝主人公の体の手前には描かない
  const AN = 48, mArc = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uU: { value: 0 }, uK: { value: 0 }, uRev: { value: 1 }, uHot: { value: new THREE.Color(1.0, 0.93, 0.78) }, uGold: { value: new THREE.Color(1.0, 0.56, 0.17) }, uEmb: { value: new THREE.Color(1.0, 0.2, 0.08) }, uPush: { value: 0.3 }, uTg: { value: new THREE.Vector4(0, 0, 1, 1) }, uTgK: { value: 0 }, uTh: { value: new THREE.Vector4(0, 0, 1, 1) }, uThK: { value: 0 } },
    vertexShader: `attribute vec2 aA; uniform float uPush; varying vec2 vA; varying vec2 vN; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vN = gl_Position.xy / max(gl_Position.w, 1e-4); float zv = gl_Position.w + uPush; gl_Position.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * gl_Position.w; }`,
    fragmentShader: `uniform float uU, uK, uRev, uTgK, uThK; uniform vec4 uTg, uTh; uniform vec3 uHot, uGold, uEmb; varying vec2 vA; varying vec2 vN; void main(){ float s = clamp(vA.x, 0.0, 1.0), v = clamp(vA.y, 0.0, 1.0);
      float tg = max(uTgK * (1.0 - smoothstep(0.75, 1.2, length((vN - uTg.xy) / uTg.zw))), uThK * (1.0 - smoothstep(0.75, 1.2, length((vN - uTh.xy) / uTh.zw))));   // 相手の画面の枠の中（docs/121 A-6）：弧を細い芯だけにする＝斬った線は体を通るが、顔と胴は読める
      float core = exp(-pow((v - 0.10) / mix(0.055, 0.026, tg), 2.0)), body = exp(-pow((v - 0.30) / 0.24, 2.0)) * 0.16 * (1.0 - v) * (1.0 - 0.9 * tg), edge = exp(-pow(v / 0.05, 2.0)) * 0.5 * (1.0 - 0.85 * tg);   /* 内の膜は淡く（人物に掛かる面を減らす。隠れ率） */   // 外の縁に鋭い芯、内へ柔らかく
      float along = pow(sin(3.14159 * min(1.0, s * 1.04)), 0.5) * (0.3 + 0.7 * s) * step(s, uRev);
      float heat = clamp(uU * 5.0 + 0.15 - (1.0 - s) * 0.4, 0.0, 1.0), cool = clamp(uU * 1.8 - 0.55 + (1.0 - s) * 0.5, 0.0, 1.0);   // 頭（新しい所）ほど長く熱い。尾から先に冷める
      vec3 col = mix(mix(uHot, uGold, heat), uEmb, cool);
      gl_FragColor = vec4(col * (core * 1.4 + body + edge) * along * uK, 0.0); }` }, BLEND));
  const arcs = [0, 1].map(() => { const g = new THREE.BufferGeometry(), P = new Float32Array(AN * 2 * 3), A = new Float32Array(AN * 2 * 2), I = [];
    for (let i = 0; i < AN - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } for (let i = 0; i < AN; i++) A.set([i / (AN - 1), 0, i / (AN - 1), 1], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, mArc.clone()); m.frustumCulled = false; m.visible = false; m.renderOrder = 21; group.add(m); return { m, P, pts: [], ctr: V(), age: 9, life: 0.34, big: 0, k: 1, delay: 0 }; });
  // 斬りの弧を相手の画面上の大きさに合わせる（docs/121 A-6）：相手が奥にいて小さく映る時、同じ大きさの弧（金の弧・刃の弧・刃の先の線）が体の大半を覆った（S4 の cut+3 で隠れ率 0.149）。
  //   相手の頭〜足元の画面での高さ（画の高さに対する割合）が TGT.ref より小さいほど、弧の太さを TGT.min 倍まで細める（上限は今の大きさ＝1）。金の弧は半径も少し縮める。色と意味は変えない。
  //   ここだけを別の関数にしてある（後で「弧・軌跡・火花の出所を刀の長さに合わせる」作業を重ねやすいように）。?off=tgt で 1 に固定（比べる用）
  const TGT = { ref: 0.11, min: 0.6, k: 1, h: 0, box: [0, 0, 1, 1], on: 0, hbox: [0, 0, 1, 1], hon: 0 }, _th = V(), _tf = V(); F.TGT = TGT;   /* ref 0.11：ふつうの間合い（相手の高さ 0.12〜0.14）では 1＝今の大きさのまま。それより小さく映る時だけ細める。box＝相手の画面の枠（中心 x・y、半径 x・y。画面の座標 −1〜1）：枠の中だけ金の弧を細い芯にする（下の mArc） */
  // 主人公の枠も同じ形で出す（横向きの斬りでは、弧が主人公の腰から下を横切った＝seed 4 の f1965。隠れ率は二人とも数える）
  const heroBox = (hero) => { if (F.off.tgt || !hero || !hero.head || !hero.root) { TGT.hon = 0; return; } hero.head(_th).project(camera); hero.root.getWorldPosition(_tf).project(camera); if (_th.z > 1 || _tf.z > 1) { TGT.hon = 0; return; }
    const hy = Math.abs(_th.y - _tf.y); TGT.hbox = [(_th.x + _tf.x) * 0.5, (_th.y + _tf.y) * 0.5, Math.max(0.02, hy * 0.5 / (camera.aspect || 0.46)), Math.max(0.02, hy * 0.6)]; TGT.hon = 1; };
  const tgtScale = (enemy) => { if (F.off.tgt || !enemy || !enemy.root || !enemy.root.visible || !enemy.head) { TGT.k = 1; TGT.h = 0; TGT.on = 0; return 1; }
    enemy.head(_th).project(camera); enemy.root.getWorldPosition(_tf).project(camera); if (_th.z > 1 || _tf.z > 1) { TGT.k = 1; return 1; }
    { const hy = Math.abs(_th.y - _tf.y); TGT.box = [(_th.x + _tf.x) * 0.5, (_th.y + _tf.y) * 0.5, Math.max(0.02, hy * 0.62 / (camera.aspect || 0.46)), Math.max(0.02, hy * 0.64)]; TGT.on = 1; }   /* 画面の座標（−1〜1）。横は画の縦横比で割る＝画素で見て縦長の楕円 */
    TGT.h = Math.abs(_th.y - _tf.y) / 2; TGT.k = Math.max(TGT.min, Math.min(1, TGT.h / TGT.ref)); return TGT.k; };
  const _n = V(), _r0 = V(), _r1 = V(), _cr = V(), _u = V(), _w = V();
  const fitArc = (pts, c, camL, scaleR, minSweep, extF, extB) => {   // pts：古い → 新しい（刃の先の道、乗り物の座標）。c：回る中心（主人公の胸）
    _n.set(0, 0, 0); for (let i = 0; i + 1 < pts.length; i++) { _r0.copy(pts[i]).sub(c); _r1.copy(pts[i + 1]).sub(c); _n.add(_cr.copy(_r0).cross(_r1)); }
    if (_n.lengthSq() < 1e-8) return null; _n.normalize();
    const cv = c.clone().sub(camL).normalize(); _n.addScaledVector(cv, (_n.dot(cv) >= 0 ? 1 : -1) * 1.3).normalize();   // 面をカメラへ起こす（旧作と同じ 1.3）
    _u.copy(pts[0]).sub(c); _u.addScaledVector(_n, -_u.dot(_n)); if (_u.lengthSq() < 1e-8) return null; _u.normalize(); _w.copy(_n).cross(_u);
    let sweep = 0, prev = 0, Rs = 0; for (const p of pts) { _r0.copy(p).sub(c); const a = Math.atan2(_r0.dot(_w), _r0.dot(_u)); let d = a - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; sweep += d; prev = a; Rs += Math.hypot(_r0.dot(_u), _r0.dot(_w)); }
    sweep = Math.max(0.3, sweep); let a0 = -extB, a1 = sweep + extF; if (a1 - a0 < minSweep) { const more = minSweep - (a1 - a0); a0 -= more * 0.35; a1 += more * 0.65; }
    const R = Math.min(1.6, Rs / pts.length * scaleR), out = [];
    for (let i = 0; i < AN; i++) { const t = i / (AN - 1), a = a0 + (a1 - a0) * t, rr = R * (0.9 + 0.2 * t); out.push(c.clone().addScaledVector(_u, Math.cos(a) * rr).addScaledVector(_w, Math.sin(a) * rr)); }
    return out; };
  // big：0＝ふつうの斬り／1＝大きな斬り（3 太刀目・崩し）／2＝とどめ。寿命と幅と明るさの段
  const ARCG = [{ life: 0.34, w: 0.26, k: 1.0, sR: 1.2, sw: 2.6 }, { life: 0.4, w: 0.3, k: 1.05, sR: 1.32, sw: 3.1 }, { life: 0.5, w: 0.44, k: 1.4, sR: 1.4, sw: 3.4 }];
  // 弧の色の 3 案（docs/121 A-7・A-8。既定＝b。旗 ?arc=a|c で比べられる）：色の言葉は「金＝とどめが入る」。今は斬れるたびに金と紅が出て、敵側の金・紅が埋もれる。
  //   a 白鋼：ふつう・大きい斬りの三日月は白熱 → 淡い鋼へ冷める（紅の尾なし）。軌跡も白寄りの暖色。b 淡い琥珀：白熱 → 彩りを抑えた琥珀で止まり、尾は暗い灰へ。
  //   a・b でも、とどめの金の線（一閃）は今のまま。三日月は斬り（cut）でしか出ない（とどめ・崩し切りでは出ない。撮って確認）。
  const ARCV = (() => { try { const v = window.RIDE.query.get('arc'); return v === 'c' ? '' : v === 'a' ? 'a' : 'b'; } catch (e) { return 'b'; } })();   /* 既定＝b（淡い琥珀。統括の判定 2026-12-09、docs/121 A-8）。?arc=c＝前の金〜紅、?arc=a＝白鋼 */ F.ARCV = ARCV;
  const COLV = (() => { try { return window.RIDE.query.get('col') !== '0'; } catch (e) { return true; } })(); F.COLV = COLV;
  if (!COL.warm0) COL.warm0 = COL.warm.clone();   // 前の暖色（とどめ・崩れた瞬間は呼ぶ側がこれを使う）
  if (COLV) COL.warm.copy(COL.amber);   /* docs/121 A-10：暖色（路面の水しぶき・板の筋・振りの通り道・受けの筋）は淡い琥珀へ。金は COL.gold（とどめ）だけ。?col=0 で前の橙 */   /* 色の言葉（docs/121 A-10）：弾き＝白、斬れた＝淡い琥珀、金＝とどめだけ、紅＝崩れる直前だけ。?col=0 で前の色（弾きの火花・粒が白→金→橙→紅、斬れた胸の閃き・筋が金、受けが橙、体幹の火の粉が橙） */
  const APAL = { gold: [[1.0, 0.93, 0.78], [1.0, 0.56, 0.17], [1.0, 0.2, 0.08]], a: [[1.0, 0.97, 0.90], [0.72, 0.80, 0.92], [0.30, 0.38, 0.52]], b: [[1.0, 0.95, 0.84], [0.86, 0.68, 0.46], [0.24, 0.22, 0.21]] };
  const TCOL = { a: new THREE.Color(8.4, 7.6, 6.4), b: new THREE.Color(7.4, 5.6, 3.4) }, TTAIL = { a: new THREE.Color(0.5, 0.6, 0.82), b: new THREE.Color(0.38, 0.36, 0.34) };
  const arcPal = (big) => { const p = APAL[ARCV && big < 2 ? ARCV : 'gold']; for (const A of arcs) { const u = A.m.material.uniforms; u.uHot.value.setRGB(p[0][0], p[0][1], p[0][2]); u.uGold.value.setRGB(p[1][0], p[1][1], p[1][2]); u.uEmb.value.setRGB(p[2][0], p[2][1], p[2][2]); } };
  const spawnArc = (pts, c, camL, big) => { arcPal(big); if (F.off.trail || F.off.arc || pts.length < 3) return false; const g = ARCG[big], tk = TGT.k, out = fitArc(pts, c, camL, g.sR * (0.8 + 0.2 * tk), g.sw, 0.6, 0.35); if (!out) return false;
    arcs.forEach((A, echo) => { A.pts = out.map((p) => p.clone().add(p.clone().sub(c).normalize().multiplyScalar(echo * 0.1))); A.ctr.copy(c); A.age = -echo * 0.055; A.life = g.life; A.w = g.w * tk; A.k = g.k * (echo ? 0.5 : 1); A.m.visible = false; A.on = true; });
    F.state.arcN = (F.state.arcN || 0) + 1; return true; };

  // ── 予兆の印・刃の通り道・とどめの線：細い帯（世界の線分を画面で太さを持たせる）──
  const mkLine = (ro) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mS.clone()); const g = m.geometry, n = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4 * 4), 4)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 1, 3, 2]);
    m.frustumCulled = false; m.renderOrder = ro; m.visible = false; group.add(m);
    m.set = (a, b, c, w) => { const P = g.attributes.position.array, B = g.attributes.aB.array, Cc = g.attributes.aC.array; for (let k = 0; k < 4; k++) { P.set([a.x, a.y, a.z], k * 3); B.set([b.x, b.y, b.z], k * 3); Cc.set([c.r, c.g, c.b, w], k * 4); } g.attributes.position.needsUpdate = g.attributes.aB.needsUpdate = g.attributes.aC.needsUpdate = true; m.visible = true; };
    return m; };
  const lineEBlade = mkLine(19), lineFin = mkLine(23), lineFinG = mkLine(23), lineBlade = mkLine(21);   // lineBlade：構えの刃に乗せる細い光（present.js が毎コマ呼ぶ間だけ。docs/78 §12.4）／lineEBlade：相手の得物の光（立ち直りの予兆だけ。毎コマ置き直す）
  // 早すぎ／遅すぎの刃の影（docs/78 §49、docs/89 F-1）：食らった時、自分の構えの刃が「どこにあったか」を一瞬だけ細い藍の線で残す。文字は出さない。
  //   早い＝刃の影は相手の側（前）へ流れて下がる（構えはもう過ぎた）／遅い＝少し遅れて手前の下から上がって来る（構えが間に合わなかった）。藍＝食らった、の法則の内（紅・青白・橙・金は使わない）
  const lineGhost = mkLine(21); lineGhost.material.side = THREE.DoubleSide;
  //   昼の引いた画では加算の藍は路面に溶けて見えなかった（shots/kc/f1b/sheet_late.jpg）。下に「沈める」帯（乗算、藍の暗い色）を太く敷く：明るい地では暗い藍の刃の形、暗い地では上の加算の藍が光る。どちらも藍＝食らった
  const lineGhostD = mkLine(20); lineGhostD.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uRes: mS.uniforms.uRes, uTaper: { value: 0 } }, vertexShader: mS.vertexShader,
    fragmentShader: `varying vec4 vC; varying vec2 vS; void main(){ float e = clamp(1.0 - abs(vS.x), 0.0, 1.0), hy = clamp(vS.y, 0.0, 1.0); float k = smoothstep(0.0, 0.55, e) * mix(0.55, 1.0, hy); float kk = k * vC.r;   /* 沈みの強さは色の r で渡す（aC.w は太さ） */ gl_FragColor = vec4(mix(vec3(1.0), vec3(0.2, 0.21, 0.46), kk), 1.0 - kk * 0.85); }`,
    ...MUL });   // 火花の翳り（mSd）と同じ乗算・α（後処理が α で沈みを読む）
  const lineGhostG = mkLine(21); lineGhostG.material.side = THREE.DoubleSide;   // 路面の帯の芯（加算の藍）：影の落ちた暗い路面では乗算の沈みが効かなかった（shots/kc/f1g）。暗い地では芯が光り、明るい地では沈みが立つ
  F.ghostBlade = (a, b, o = {}) => { if (F.off.blade) return; F.state.ghost = { a: ride.worldToLocal(a.clone()), b: ride.worldToLocal(b.clone()), mv: o.move || V(), delay: o.delay || 0, life: o.life || 0.32, age: 0, k: o.k || 1, ga: o.ground ? ride.worldToLocal(o.ground[0].clone()) : null, gb: o.ground ? ride.worldToLocal(o.ground[1].clone()) : null, gmv: o.gmove || V() }; };   // ground：路面に落とす構えの影（横一文字。乗算の藍）
  lineEBlade.material.side = THREE.DoubleSide;
  // 予兆の閃き（着弾の 175 ms 前。docs/121 B-10）：白い芯の外側に暗い縁を敷いた折れ線（握り → 折れの根 → 先の 2 区間）を、1 回の描画で描く。
  //   旧は lineEBlade（足し算の 1 本の線、太さ 0.024、握りと先を結ぶ真っ直ぐな線）：遊ぶ距離で白い画素 30〜40 個、日向では路面との比 1.7、折れた得物では線が得物から外れて浮いた（B-9 の診断）。
  //   合成は「色＋下の画×(1−覆い)」：芯は白、縁は下の画を暗くする。光は強めていない（弱めた）。画の α は触らない（後処理が使う）。
  //   縁の効きの限り：後処理のにじみ（bloom）が白い棒の長い辺の外を埋めるので、縁は端で濃く、辺では薄い灰色に留まる（?off=bloom では 3 px の黒い縁）。日向での読みやすさの伸びは、主に白の面積（3〜5 倍）から来る。
  const mGl = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uRes: { value: new THREE.Vector2(1280, 720) }, uW: { value: 0.05 }, uCol: { value: new THREE.Color(1, 1, 1) }, uDark: { value: 1.0 }, uPart: { value: 0 }, tScene: { value: null }, uLum: { value: new THREE.Vector2(0.03, 0.26) }, uTint: { value: new THREE.Color(0.1, 0.15, 0.42) } },   // uPart：0＝芯と縁を一緒に（旧）、1＝芯だけ（縁は後で描く）、2＝縁だけ
    vertexShader: `attribute vec3 aB; attribute vec2 aS; uniform vec2 uRes; uniform float uW; varying vec2 vS; varying float vR, vLen; varying vec2 vOff;
      void main(){ vec4 ca = projectionMatrix * modelViewMatrix * vec4(position, 1.0), cb = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = ca.xy / ca.w * uRes, sb = cb.xy / cb.w * uRes, d = sb - sa; float l = length(d); d = l > 1e-3 ? d / l : vec2(1.0, 0.0); vec2 n = vec2(-d.y, d.x);
        vec4 c = mix(ca, cb, aS.y); float core = max(uW * uRes.y / max(c.w, 0.05), uRes.y * 0.006), edge = max(core * 1.0, uRes.y * 0.009), tot = core + edge;   // 太さは旧い線（mS）と同じ物差し（0.024 → 0.05）。その外に影の帯（板は芯と同じ幅だが、濃さは芯の縁から外へなだらかに落ちる＝濃く見えるのは芯の半分ほど。B-14：芯と同じ太さの真っ黒の帯は白黒の縞に見えた）
        gl_Position = c; gl_Position.xy += (n * aS.x * tot + d * (aS.y * 2.0 - 1.0) * core * 0.3) / uRes * c.w; vS = aS; vR = core / tot; vOff = n * tot / uRes * 0.5; vLen = l + core * 0.6; }`,   /* vOff：板の幅の向き（画面の uv）。縁の画素から、芯の軸の画素を引くのに使う */
    fragmentShader: `uniform vec3 uCol; uniform float uDark, uPart; uniform vec2 uRes; uniform sampler2D tScene; uniform vec2 uLum; uniform vec3 uTint; varying vec2 vS; varying float vR, vLen; varying vec2 vOff;
      void main(){ float x = abs(vS.x), core = 1.0 - smoothstep(vR * 0.78, vR, x), edge = 1.0 - smoothstep(vR + (1.0 - vR) * 0.45, 1.0, x); if (uPart > 1.5) { vec2 uvA = gl_FragCoord.xy / uRes - vOff * vS.x; vec3 ax = texture2D(tScene, uvA).rgb, dv = abs(ax - uCol); float vis = 1.0 - smoothstep(0.08, 0.2, max(dv.r, max(dv.g, dv.b)));   /* 芯が実際に見えている所だけ（場面の画の、軸の画素が芯の白か）。奥行きを持たない後描きでも、体の後ろに隠れた得物の縁を体の上に出さない */
        vec2 o1 = vOff * 2.2, pxl = 4.0 / uRes; vec3 sm = texture2D(tScene, uvA + o1).rgb + texture2D(tScene, uvA - o1).rgb + texture2D(tScene, uvA + o1 + pxl).rgb + texture2D(tScene, uvA - o1 - pxl).rgb + texture2D(tScene, uvA + o1 - pxl).rgb + texture2D(tScene, uvA - o1 + pxl).rgb;
        float lum = dot(sm, vec3(0.2126, 0.7152, 0.0722)) / 6.0, need = smoothstep(uLum.x, uLum.y, lum);   /* 下の路面が明るいほど濃く。軸の両側の外を同じ数だけ読んで平均＝左右で同じ濃さ（B-12 は自分の側だけを読み、陰の境で片側に寄った） */
        float soft = 1.0 - smoothstep(vR + (1.0 - vR) * 0.3, 1.0, x), cap = smoothstep(0.0, 6.0 / max(vLen, 1.0), vS.y) * smoothstep(0.0, 6.0 / max(vLen, 1.0), 1.0 - vS.y), a = soft * (1.0 - core) * vis * need * cap * uDark;   /* 外へなだらかに路面の色へ戻す。両端も 3 px で消す（硬い四角の端を作らない） */
        gl_FragColor = vec4(mix(vec3(1.0), uTint, a), 1.0); }   /* 掛け算で重ねる＝黒ではなく、路面をその場面の陰の色（深い藍）へ沈める */
        else gl_FragColor = vec4(uCol * core, uPart > 0.5 ? core : max(core, edge * uDark)); }` });
  const glintM = (() => { const g = new THREE.BufferGeometry(), n = 2; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1, -1, 0, 1, 0, -1, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
    const m = new THREE.Mesh(g, mGl); m.frustumCulled = false; m.renderOrder = 19; m.visible = false; group.add(m);
    m.set2 = (a0, b0, a1, b1) => { const P = g.attributes.position.array, B = g.attributes.aB.array; for (let k = 0; k < 4; k++) { P.set([a0.x, a0.y, a0.z], k * 3); B.set([b0.x, b0.y, b0.z], k * 3); P.set([a1.x, a1.y, a1.z], 12 + k * 3); B.set([b1.x, b1.y, b1.z], 12 + k * 3); } g.attributes.position.needsUpdate = g.attributes.aB.needsUpdate = true; m.visible = true; };
    return m; })();
  // 暗い縁を、にじみの合成の後に描く（docs/121 B-12、統括の決定）：芯はこれまで通り場面の中（にじみに入る＝陰と夜の光り方は同じ）。縁だけ、post.js の合成の後の画へ、同じ形・同じ板で重ねる。
  //   にじみが芯のまわりを埋めた後で、その帯だけ暗くする＝白の外に黒い縁が残る。描く回数は、閃きの出ている約 10 コマの間だけ +1。奥行きは見ない（合成の後の画に奥行きは無い）。?off=late か F.off.glintedge で、縁も場面の中へ戻る（B-10 の形）
  const mGlE = mGl.clone(); mGlE.uniforms.uRes = mGl.uniforms.uRes; mGlE.uniforms.uW = mGl.uniforms.uW; mGlE.uniforms.uPart.value = 2; mGlE.uniforms.uCol = mGl.uniforms.uCol; mGlE.depthTest = false; mGlE.blendSrc = THREE.ZeroFactor; mGlE.blendDst = THREE.SrcColorFactor;   /* 縁は掛け算（下の画×色） */
  const glintE = new THREE.Mesh(glintM.geometry, mGlE), lateScene = new THREE.Scene(); glintE.frustumCulled = false; glintE.matrixAutoUpdate = false; lateScene.add(glintE); lateScene.matrixWorldAutoUpdate = true;
  F.lateOn = false;   // post.late につながれたら true（sk_heavy.js がつなぐ）
  F.late = (renderer, cam, sceneTex) => { if (!glintM.visible || !F.lateOn || F.off.glintedge || F.off.late || !sceneTex) return; mGlE.uniforms.tScene.value = sceneTex; glintE.matrix.copy(glintM.matrixWorld); renderer.render(lateScene, cam); };
  // 折れた得物の先（shade.js の割れの折れと同じ式）：得物のメッシュの先の頂点を、折れの分だけずらしてから骨で動かす。得物が無い・読めない相手は、真っ直ぐな先（e.tip）のまま
  const _bt = new WeakMap(), _bp = new THREE.Vector3(), _sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const bentTip = (e, out) => { const uc = e.own && e.own.uCrack && e.own.uCrack.value, k = uc ? uc.x : 0, gq = uc ? Math.max(uc.y, 0) : 0, s0 = 1 - (0.14 + 0.72 * k), bend = 0.58 * _sm(0.22, 0.55, k) + 0.28 * gq + 0.55 * _sm(0.55, 0.85, k) * (1 - gq);
    if (!(k > 0.001) || bend < 0.02) return null; let I = _bt.get(e);
    if (I === undefined) { I = null; for (const m of (e.meshes || [])) { const at = m.geometry && m.geometry.attributes, ck = at && at.aCrk; if (!ck) continue; let bi = -1, bw = 0; for (let i = 0; i < ck.count; i++) { const w = Math.abs(ck.getW(i)), l = Math.hypot(ck.getX(i), ck.getY(i), ck.getZ(i)); if (l > 0.01 && w > bw) { bw = w; bi = i; } }
        if (bi >= 0) { const sg = Math.sign(ck.getW(bi)) || 1, ax = new THREE.Vector3(ck.getX(bi), ck.getY(bi), ck.getZ(bi)), L = ax.length(); I = { m, i: bi, ax: ax.multiplyScalar(sg / L), L, p: new THREE.Vector3().fromBufferAttribute(at.position, bi) }; break; } } _bt.set(e, I); }
    if (!I) return null; _bp.copy(I.p).addScaledVector(I.ax, (1 - s0) * I.L * bend); if (I.m.isSkinnedMesh && I.m.applyBoneTransform) I.m.applyBoneTransform(I.i, _bp); out.copy(_bp).applyMatrix4(I.m.matrixWorld); return s0; };   // 帯の板は画面での向き（a→b）によって裏向きになり、片面だと消える（撮って確認）。得物の光は向きに依らず出す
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
  // 2026-12-04（docs/78 §20）：紅を「白熱は一瞬（弾き 12%・一拍 18%）→ 金・橙 → 深い紅」に。紅の段は緑と青を落とし切る（明るい路面に足しても桃色に寄らない。下の乗算の翳りが路面を紅黒へ沈めてから足す）
  // 2026-12-04 続き（docs/78 §21）：色の段を 4 つに（芯 → 金 → 橙 → 紅）。st＝段の色、at＝段の位置（寿命の割合）
  const mkR = (st, at) => ({ st, at });
  const RAMP = { parry: mkR([[6.8, 5.8, 4.4], [6.6, 3.9, 1.2], [5.2, 1.25, 0.32], [3.0, 0.16, 0.10]], [0, 0.07, 0.28, 1]), perfect: mkR([[7.6, 6.8, 5.4], [7.2, 4.8, 1.6], [5.8, 1.6, 0.38], [3.4, 0.22, 0.12]], [0, 0.11, 0.34, 1]),
    ice: mkR([[4.4, 5.6, 6.8], [2.6, 4.1, 6.2], [1.2, 2.0, 4.2], [0.3, 0.5, 1.5]], [0, 0.14, 0.45, 1]),   // 弾かれ：青白 → 鋼の青 → 藍（紅の弾きと色相でも冷め方でも分ける）
    dull: mkR([[5.6, 5.0, 4.0], [4.6, 2.8, 1.0], [2.4, 0.85, 0.24], [0.6, 0.15, 0.05]], [0, 0.2, 0.6, 1]),   // 受け（こちらが受けた）：短い鉄の火花。白黄 → 橙 → 消える（紅まで残らない）
    clang: mkR([[6.4, 6.0, 5.2], [5.2, 3.8, 1.7], [2.6, 1.0, 0.32], [0.6, 0.18, 0.06]], [0, 0.2, 0.6, 1]),   // 受けられた（こちらの斬りを相手が受けた）：金属音の小さな火花
    hot: mkR([[6.5, 5.6, 4.2], [4.6, 2.8, 1.2], [2.2, 0.7, 0.22]], [0, 0.2, 1]), bruise: mkR([[1.6, 1.8, 4.2], [1.1, 1.2, 3.4], [0.3, 0.3, 1.2]], [0, 0.2, 1]), gold: mkR([[6.0, 5.0, 3.0], [4.6, 2.8, 1.0], [2.0, 0.8, 0.2]], [0, 0.2, 1]) };
  RAMP.amber = mkR([[6.6, 6.2, 5.4], [5.2, 4.5, 3.4], [1.3, 1.2, 1.1]], [0, 0.2, 1]);   // 斬れた（docs/121 A-10）：白熱 → 淡い琥珀 → 灰（弧の b と同じ家族。金・紅へ行かない）
  if (COLV) {   // docs/121 A-10：弾き＝白（白熱 → 銀 → 灰へ冷める。暖色へ行かない）。受け・受けられは青白の鈍い鋼（docs/01「火花の色の固定」の青白＝受けた）
    RAMP.parry = mkR([[7.0, 6.9, 6.6], [6.0, 5.9, 5.7], [3.0, 3.0, 3.1], [0.9, 0.92, 1.0]], [0, 0.07, 0.28, 1]); RAMP.perfect = mkR([[7.8, 7.6, 7.2], [6.6, 6.5, 6.3], [3.4, 3.4, 3.5], [1.0, 1.02, 1.1]], [0, 0.11, 0.34, 1]);
    RAMP.hot = mkR([[6.5, 6.0, 5.2], [4.6, 3.6, 2.3], [1.4, 1.25, 1.1]], [0, 0.2, 1]);   // 板の擦れ（skid）など：白熱 → 淡い琥珀 → 灰（橙・紅まで行かない）
    RAMP.dull = mkR([[5.2, 5.4, 5.8], [3.0, 3.5, 4.4], [1.1, 1.4, 2.1], [0.25, 0.32, 0.6]], [0, 0.2, 0.6, 1]); RAMP.clang = mkR([[6.0, 6.2, 6.6], [3.6, 4.2, 5.2], [1.3, 1.6, 2.4], [0.3, 0.4, 0.8]], [0, 0.2, 0.6, 1]); }
  const UP = V(0, 1, 0);
  // 格付け（docs/78 §20、オーナー「成功した弾きはもっと派手に」）：一拍 ＞ 弾き ＞ 斬り（火花なし）。弾かれは青白く控えめ（本数・速さ・太さを足さない、衝撃も小さく）。
  //   呼ぶ側（present.js）の本数と力（弾き 80・4.2／一拍 120・5.2／弾かれ 40・2.8）を基に、ここで倍率を掛ける＝API は変えない
  const GRADE = { parry: { n: 1.8, pw: 1.85, w: 1.4, kk: 1.2, nb: 0.2 }, perfect: { n: 1.7, pw: 1.9, w: 1.5, kk: 1.25, nb: 0.2 }, ice: { n: 1.8, pw: 1.6, w: 1.3, kk: 1.2, nb: 0.05 } }, G1 = { n: 1, pw: 1, w: 1, kk: 1, nb: 0.12 };
  // 2026-12-04 続き（docs/01「火花は綺麗な円形をやめ、不揃いな質感に」、docs/78 §21）：
  //   円形に見えた原因＝扇の面が「二人を結ぶ軸に直角」＝背の肩越しのカメラの視線にほぼ直角＝画面に正対した円盤へ一様な角度で撒いていた。
  //   作り直し：(1) 主の向き＝刃の向き（主人公の握り → 切っ先、受け流した刃に沿う）を画面の面へ寄せ、毎回 ±26° 回す。(2) 筋の束（ジェット）を 2〜5 本：主の束（強く速く長い）・逆へ弱い束・脇へ散る細い束、残り 3〜4 割は弱い散り（短く遅い）。
  //   (3) 速さは裾の長い分布（大半は遅く、少数が速く長い）、太さは 3 段（細い 6 割・中 3 割・太い 1 割）、尾の長さも粒ごと。(4) 主の束の 1〜3 割は「長く尾を引いて重力で落ち、路面で跳ねる」筋（実時間 0.85 秒まで、紅まで冷めてから消える）。
  //   (5) きらめき（粒ごとの速さで明滅）。(6) 時間差の 3 波（0／+0.03〜0.055／+0.08〜0.13 秒、後の波ほど弱い）と、遅れて落ちる火の粉。種類ごとに束と波を変える（下の SPK）
  const SPK = {   // jets：[割合, 速さ, 広がり(rad), 長い尾の割合]。scat＝弱い散りの割合。waves＝3 波の割合。tw＝きらめく割合。down＝主の向きを画面の下半分へ（奥の相手の頭と胸を覆わない）
    parry: { jets: [[0.36, 1.45, 0.27, 0.2], [0.14, 0.9, 0.26, 0.1], [0.09, 0.75, 0.32, 0.05], [0.07, 0.65, 0.36, 0]], scat: 0.36, waves: [0.6, 0.26], tw: 0.38, life: 1.35 },
    perfect: { jets: [[0.33, 1.55, 0.26, 0.24], [0.14, 0.9, 0.2, 0.12], [0.09, 0.75, 0.28, 0.06], [0.07, 0.65, 0.32, 0.04], [0.05, 0.6, 0.36, 0]], scat: 0.34, waves: [0.55, 0.27], tw: 0.42, life: 1.4 },
    ice: { jets: [[0.46, 1.2, 0.2, 0.03], [0.2, 0.85, 0.26, 0]], scat: 0.34, waves: [0.8, 0.2], tw: 0.12, down: true, life: 1.0, stiff: true },   // 弾かれ：硬く直線的で短い。長い尾・きらめきはほぼ無し、2 波
    hot: { jets: [[0.4, 1.15, 0.2, 0.12], [0.15, 0.8, 0.3, 0.05]], scat: 0.45, waves: [0.7, 0.2], tw: 0.3 },
    gold: { jets: [[0.4, 1.1, 0.2, 0.1], [0.15, 0.8, 0.3, 0.04]], scat: 0.45, waves: [0.7, 0.2], tw: 0.3 },
    bruise: { jets: [[0.5, 0.9, 0.28, 0], [0.2, 0.6, 0.4, 0]], scat: 0.3, waves: [0.85, 0.15], tw: 0, down: true },
  };
  const _q = []; let fxRT = 0;   // 遅れて出す波（実時間）
  const later = (dt, fn) => { if (dt <= 0) fn(); else _q.push({ at: fxRT + dt, fn }); };
  const rotAbout = (v, ax, a) => { const c = Math.cos(a), sn = Math.sin(a); return v.clone().multiplyScalar(c).add(V().crossVectors(ax, v).multiplyScalar(sn)).addScaledVector(ax, ax.dot(v) * (1 - c)); };
  const cone = (d, spread) => { const q = rv(1); q.addScaledVector(d, -q.dot(d)); if (q.lengthSq() < 1e-6) q.set(d.y, -d.x, 0.3); q.normalize(); const a = spread * Math.sqrt(Math.random()); return d.clone().multiplyScalar(Math.cos(a)).addScaledVector(q, Math.sin(a)); };
  // 画面の基準（乗り物の座標）と、主の向き（刃）
  const fr0 = {}; const frameAt = (lp, o, down) => { const camL = ride.worldToLocal(camera.getWorldPosition(V())), vd = lp.clone().sub(camL).normalize(), sr = V().crossVectors(vd, UP).normalize(), su = V().crossVectors(sr, vd).normalize();
    let m = null; const h = F._ctx && F._ctx.hero; if (o.dir) m = ride.worldToLocal(o.dir.clone().add(ride.localToWorld(lp.clone()))).sub(lp);
    else if (h && h.tip && h.grip) { m = ride.worldToLocal(h.tip(V())).sub(ride.worldToLocal(h.grip(V()))); }
    if (!m || m.lengthSq() < 1e-6) { const th = Math.random() * 6.2832; m = sr.clone().multiplyScalar(Math.cos(th)).addScaledVector(su, Math.sin(th)); }
    m.normalize().addScaledVector(vd, -m.dot(vd) * 0.75).normalize(); m = rotAbout(m, vd, rnd(-0.45, 0.45));   // 画面の面へ寄せ、毎回少し回す
    if (down && m.dot(su) > 0.15) m.addScaledVector(su, -2 * m.dot(su)).normalize(); else if (!down && m.dot(su) < -0.3) { const k = m.dot(su); m.addScaledVector(su, -k + Math.abs(k) * rnd(0.1, 0.45)); if (Math.abs(m.dot(fr0.sr = sr)) < 0.2) m.addScaledVector(sr, (Math.random() < 0.5 ? -1 : 1) * 0.6); m.normalize(); }   // 弾きの主の束は路面へ突っ込ませない（横〜斜め上へ。落ちるのは長い尾の筋と火の粉の役）
    return { vd, sr, su, m }; };
  // ── 金属の粒（docs/100 §4、オーナー「細かすぎる・綺麗すぎる。大小の火花がバチっとランダムに物理現象として散る様子」）──
  //   刃と刃で削れた鉄の粒が燃えながら飛ぶ物として作る。毎回の乱数：数 15〜40（一拍は倍）、大きさは裾の長い分布（大 3〜4 粒〔一拍 5〜6〕・中 2〜3 割・残りは小）。大きい粒は遅く重く（初速 1.5〜3 m/s、尾は短い）、画面で 6〜10 CSS px を下回らない＝遊ぶ距離のバチッの主役（第2回）。
  //   初速：刃の接線（frameAt の m＝握り→切っ先を画面の面へ寄せた向き）の両側へ偏る円錐（主 6 割・逆 2 割・ばらけ 2 割）。小さい粒ほど速く、空気で早く止まる。重力 16（見た目。スローの中でも 0.6 秒ほどで路面へ届く）、路面（乗り物の座標の y≈0＝二人の足元）で 1〜2 回跳ねる。
  //   色は温度：白（HDR で強く）→ 黄 → 橙 → 赤 → 消える。大きい粒ほど冷めるのが遅い。筋の長さ＝見えている速さ×露光（1/40 秒）＝速い粒ほど長い。
  //   止め（HOLD.t 秒、実時間）：弾いた瞬間、開きかけた粒をその形のまま止める（バチッ）。その後、粒の時計は最初の 0.09 秒を実時間、以降は max(0.7, 時間の倍率)＝少しスロー。
  //   一拍：粒を倍、大きい粒 4〜7、落ちた粒は路面を転がりながらしばらく光る（0.6〜1.3 秒）。
  //   柱（docs/03 鈍4：効果が人物を覆わない）：大きい粒はカメラ側へ飛ばさず、上へも高く上げない（顔・接点を隠さない）。全ての粒はカメラへ向かう成分を折り返す。
  const HOLD = { t: 0.05 }; F.HOLD = HOLD; F.holdT = 0; F.held = () => F.holdT > 0;   // F.HOLD：手応えの層の切り替え（feel.js の stop）が 0 にする
  const CHW = { st: [[7.5, 7.3, 7.0], [7.0, 6.9, 6.7], [4.2, 4.2, 4.3], [1.6, 1.65, 1.8], [0.35, 0.36, 0.42]], at: [0, 0.05, 0.3, 0.68, 1] };   // 弾きの粒（docs/121 A-10）：白熱 → 銀 → 灰。?col=0 で下の CH（白 → 金 → 橙 → 紅）
  const CH = { exp: 1 / 40, slow: 0.7, st: [[7.5, 7.0, 6.0], [8.6, 6.4, 2.2], [6.4, 2.5, 0.5], [2.8, 0.42, 0.1], [0.7, 0.06, 0.02]], at: [0, 0.05, 0.3, 0.68, 1] };   // 白は寿命の初め 5%（第2回：白い玉が 3 コマ残った）
  const chips = (lp, fr, pf, K) => { const vd = fr.vd, m = fr.m, ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const n = ri(24, 40) * (pf ? 2 : 1), nBig = pf ? ri(5, 6) : ri(3, 4), nMid = Math.round(n * rnd(0.2, 0.3));
    for (let i = 0; i < n; i++) { const cls = i < nBig ? 2 : i < nBig + nMid ? 1 : 0, u = Math.random();
      const w = cls === 2 ? 0.045 + 0.03 * u * u : cls === 1 ? 0.014 + 0.009 * u * u : 0.0045 + 0.0065 * u * u * u;   // 大 45〜75mm（光のにじみ込みの見かけ）・中 14〜23mm・小 4.5〜11mm（各段の中も小さい側へ寄せる）
      const r = Math.random(), lobe = r < 0.45 ? m : r < 0.65 ? m.clone().negate() : null;   // 第3回：ばらばらの向きを 35% へ（止めのコマで一本の線に並ばない）
      let d = lobe ? cone(lobe, cls === 2 ? 0.95 : 0.6) : rv(2).normalize();   // 第3回：大きい粒どうしも向きを散らす（止めのコマで重なって一つの玉にならない）
      if (d.dot(vd) < -0.05) d.addScaledVector(vd, -1.3 * d.dot(vd)).normalize();   // カメラへ向かう粒は折り返す
      if (cls === 2) { d.addScaledVector(vd, Math.max(0, 0.25 - d.dot(vd))); if (d.y > 0.3) d.y = 0.3 * Math.random(); d.normalize(); }   // 大きい粒：少し奥へ、高く上げない
      const spd = cls === 2 ? rnd(2.0, 3.6) : cls === 1 ? rnd(4.5, 8.5) : rnd(7, 15) * (0.55 + 0.45 * Math.random());   // 第2回の続き：遊ぶ距離で散りが読める広さ（小は 2〜3 m 先まで）
      const v = d.multiplyScalar(spd).add(V(0, cls === 2 ? rnd(0.8, 1.8) : rnd(0.2, 0.9), 0)),   /* 大きい粒は一度ふわりと上がってから重く落ちる（弧が見える） */ kk = (cls === 2 ? rnd(0.85, 1.15) : cls === 1 ? rnd(0.6, 0.9) : rnd(0.5, 0.95)) * K;   /* 第2回の続き：大・中を半分ほどへ。遅い大きい粒が止めのコマで接点に固まり、光のにじみで一つの白い玉（人物の脚と板を覆う）に見えた。大きさは画面の下限が持つ */
      const life = cls === 2 ? rnd(0.85, 1.35) : cls === 1 ? rnd(0.5, 0.9) : rnd(0.22, 0.55);
      const s = emit(cls === 2 ? lp : lp.clone().add(rv(0.05)), { v, c: new THREE.Color(kk, kk, kk), life, w, g: 16, drag: cls === 2 ? rnd(0.55, 0.7) : cls === 1 ? rnd(0.25, 0.4) : rnd(0.1, 0.22), bounce: cls === 0 ? rnd(0.2, 0.35) : rnd(0.3, 0.5), tl: cls === 2 ? 0.05 : 0.34, tk: CH.exp, flick: Math.random() < 0.35 ? rnd(0.3, 0.7) : 0, fq: rnd(18, 50) });
      s.chip = 1; s.cw = COLV ? 1 : 0; s.big = cls === 2; s.t0 = cls === 2 ? rnd(0.06, 0.12) : cls === 1 ? rnd(0, 0.06) : rnd(0, 0.04); s.tk = CH.exp * rnd(0.55, 1.35);   /* 第2回の続き：大きい粒は白を飛ばして黄から（白い塊が光でにじんで一つの玉に見えた）。粒ごとに冷え始めと筋の長さを散らす（放射の星形に揃わない） */ s.nb = Math.random() < 0.55 ? 1 : 2; s.roll = pf && cls > 0 ? rnd(0.6, 1.3) : 0; s.rolling = false; s.pk = 1; s.r0 = 0.012 + w * 0.5;
      { const pre = cls === 2 ? rnd(0.13, 0.3) * (pf ? 1.3 : 1) : cls === 1 ? rnd(0.1, 0.35) : rnd(0.1, 0.5); s.p.addScaledVector(s.v.clone().normalize(), pre); s.age = 0.02; }   // 第3回：止めのコマは「弾け飛んだ欠片が空中で止まっている」画。速さに依らず距離で散らし（接点に固まらない・間隔が空く）、止めが解けた瞬間に一斉に飛ぶ
    } };
  // 得物の破片（docs/100 §6.3、signs.js が崩しの入った瞬間に呼ぶ）：得物の裂けた所（握り a → 先 b の t0〜1）から、金属の粒（chips と同じ温度の色・跳ね）を少しだけ。
  //   軸から外へ散り、重く落ちる。大 1〜2 粒＋小。カメラへ向かう粒は折り返す（人物を覆わない）。?off=shards で切る
  // 光らない欠片（docs/121 B-11。統括の色の言葉：割れは、とどめが入る時の他は光らない）：F.kakera が入っている間、得物の破片は白熱の粒ではなく、得物の地の色の細長い板。
  //   火花より大きく（長さ 8〜19 cm）、重力で落ち、路面で 1 回跳ね、寝て路面と一緒に後ろへ流れて消える。既存の粒の置き場と、火花の 2 枚の板（足し算・掛け算）で描く＝描く回数は増えない。
  const KCOL = [new THREE.Color(0.2, 0.125, 0.07), new THREE.Color(0.11, 0.06, 0.05), new THREE.Color(0.17, 0.18, 0.2)], _kc = new WeakMap();   // 得物の色が読めない時：木・漆・鉄
  const wpnCols = (C) => { if (!C) return KCOL; let cs = _kc.get(C); if (cs) return cs; cs = [];
    for (const m of (C.meshes || [])) { const at = m.geometry && m.geometry.attributes, ck = at && at.aCrk, vc = at && at.color; if (!ck || !vc) continue;
      for (const tw of [0.3, 0.6, 0.92]) { let bi = -1, bd = 9; for (let i = 0; i < ck.count; i += 3) { if (Math.hypot(ck.getX(i), ck.getY(i), ck.getZ(i)) < 0.01) continue; const d = Math.abs(Math.abs(ck.getW(i)) - tw); if (d < bd) { bd = d; bi = i; } } if (bi >= 0) cs.push(new THREE.Color(vc.getX(bi), vc.getY(bi), vc.getZ(bi))); } if (cs.length) break; }
    if (!cs.length) cs = KCOL; _kc.set(C, cs); return cs; };
  F.kakera = true;
  F.shards = (a, b, t0, n, k = 1, C = null) => { if (F.off.shards || F.off.sparks) return; const la = ride.worldToLocal(a.clone()), lb = ride.worldToLocal(b.clone()), ax = lb.clone().sub(la).normalize(), vd = V(); camera.getWorldDirection(vd);
    if (F.kakera) { const cs = wpnCols(C), nn = Math.max(3, Math.round(n * 0.45));
      for (let i = 0; i < nn; i++) { const big = i < 2, u = t0 + (1 - t0) * Math.random(), lp = la.clone().lerp(lb, u), d = rv(2).normalize(); d.addScaledVector(ax, -0.75 * d.dot(ax)).normalize(); if (d.dot(vd) < -0.05) d.addScaledVector(vd, -1.3 * d.dot(vd)).normalize();
        const c0 = cs[Math.floor(Math.random() * cs.length)], mx = Math.max(c0.r, c0.g, c0.b, 1e-3), c = c0.clone().multiplyScalar(Math.min(1, 0.3 / mx) * rnd(0.8, 1.15));   // 明るい地（生成りの弦など）も 0.3 までに抑える＝白い粒にしない
        const s = emit(lp, { v: d.multiplyScalar(big ? rnd(0.9, 1.8) : rnd(1.4, 3.2)).add(V(0, rnd(0.6, 1.7), 0)), c, life: big ? rnd(1.0, 1.3) : rnd(0.7, 1.0), w: big ? rnd(0.04, 0.052) : rnd(0.024, 0.034), g: 14, drag: 0.5, bounce: rnd(0.28, 0.4), tl: 0, tk: 0 });
        s.chip = 1; s.dk = 1; s.big = false; s.nb = 1; s.roll = rnd(0.3, 0.5); s.rolling = false; s.pk = 1; s.r0 = 0.02; s.t0 = 0; s.flick = 0; s.len = big ? rnd(0.14, 0.19) : rnd(0.08, 0.12); s.spin = rnd(7, 16) * (Math.random() < 0.5 ? -1 : 1); s.ph = Math.random() * 6.28; s.thR = 0;
        s.ax = ax.clone(); s.ay = rv(2).normalize(); s.ay.addScaledVector(ax, -s.ay.dot(ax)).normalize(); }
      return; }
    for (let i = 0; i < n; i++) { const big = i < 1 + (n > 6 ? 1 : 0), u = t0 + (1 - t0) * Math.random(), lp = la.clone().lerp(lb, u);
      const d = rv(2).normalize(); d.addScaledVector(ax, -0.75 * d.dot(ax)).normalize(); if (d.dot(vd) < -0.05) d.addScaledVector(vd, -1.3 * d.dot(vd)).normalize();
      const w = big ? rnd(0.03, 0.045) : rnd(0.012, 0.024), kk = (big ? rnd(1.5, 2.0) : rnd(0.8, 1.3)) * k;
      const s = emit(lp, { v: d.multiplyScalar(big ? rnd(1.0, 2.2) : rnd(1.6, 3.8)).add(V(0, rnd(0.5, 1.6), 0)), c: new THREE.Color(kk, kk, kk), life: big ? rnd(0.75, 1.05) : rnd(0.4, 0.75), w, g: 14, drag: big ? 0.45 : 0.25, bounce: rnd(0.25, 0.4), tl: big ? 0.12 : 0.3, tk: CH.exp });
      s.chip = 1; s.nb = 1; s.roll = 0; s.rolling = false; s.pk = 1; s.r0 = 0.012 + w * 0.5; } };
  const nearOf = (pos) => Math.max(0.65, Math.min(1, (camera.getWorldPosition(_nw).distanceTo(pos) - 2.8) / 3.2)); const _nw = new THREE.Vector3();   // 近いカメラ（戦いの画、§49.7b）では火花・フレア・横の筋・光輪の明るさを最大 35% 落とし、火花の数を最大 14%・太さを最大 10% 減らす：人物に近い所で光が人物を覆う割合（隠れ率）が、一拍で 0.12 に届いた
  F.burst = (pos, o = {}) => { const lp = ride.worldToLocal(pos.clone()), gr = GRADE[o.ramp] || G1, rp = RAMP[o.ramp] || RAMP.parry, nk = nearOf(pos), pw = (o.power || 4.2) * gr.pw, K = (o.k || 1) * gr.kk * nk; let n = Math.round((o.n || 80) * gr.n * (0.6 + 0.4 * nk)), nb = o.big != null ? Math.round(o.big * gr.n) : Math.round(n * gr.nb);
    const CK = F.clashK || 0;   // 手応えの第 2 段（clash.js、docs/101 §10）：刃の噛んだ点の閃光。弾き・一拍は元の閃光を大きく長く、他（被弾・弾かれ・受け）にも小さな閃光を足す。止めの数コマに残る（実時間 0.06〜0.08 秒）
    if (CK && o.ramp !== 'parry' && o.ramp !== 'perfect') { const f = F.flash(lp, o.ramp === 'ice' ? COL.ice : COL.white, (o.ramp === 'dull' ? 0.06 : 0.08) * CK, (o.ramp === 'dull' ? 1.4 : 2.0) * K); if (f) f.life = 0.06; }
    if (o.ramp === 'dull' || o.ramp === 'clang') { clangAt(lp, o, rp, K); return; }
    const P = SPK[o.ramp] || SPK.hot, fr = frameAt(lp, o, P.down), vd = fr.vd, m = fr.m, side = Math.random() < 0.5 ? -1 : 1;
    const CHIP = o.ramp === 'parry' || o.ramp === 'perfect';   // docs/100 §4：弾き・一拍は「燃えながら飛ぶ金属の粒」（chips）が主役。細い放射の筋は 2 割へ減らして脇役に、遅れて落ちる火の粉は粒が受け持つ
    if (CHIP) { const pf = o.ramp === 'perfect', fl = F.flash(lp, COL.white, (pf ? 0.1 : 0.085) * (1 + 0.6 * CK), (pf ? 2.8 : 2.2) * K * (1 + 0.3 * CK)); if (fl && CK) fl.life = pf ? 0.08 : 0.065; F._eat = fxRT; chips(lp, fr, pf, K); F.holdT = Math.max(F.holdT, HOLD.t); n = 0; nb = 0; }   // 第3回：放射の細い筋も出さない（止めの塊の元）
    const jets = P.jets.map((j, i) => ({ share: j[0] * rnd(0.8, 1.2), spd: j[1] * rnd(0.9, 1.1), spread: j[2], long: j[3],
      d: i === 0 ? m : i === 1 ? rotAbout(m.clone().negate(), vd, rnd(-0.5, 0.5)) : rotAbout(m, vd, side * (i % 2 ? 1 : -1) * rnd(0.9, 2.1)).addScaledVector(vd, rnd(-0.25, 0.25)).normalize() }));
    const W0 = P.waves[0], W1 = P.waves[1], d1 = rnd(0.03, 0.055), d2 = rnd(0.08, 0.13);
    for (let i = 0; i < n; i++) { let r = Math.random(), jet = null; for (const j of jets) { if (r < j.share) { jet = j; break; } r -= j.share; }
      const wr = Math.random(), wv = wr < W0 ? 0 : wr < W0 + W1 ? 1 : 2, wk = [1, 0.78, 0.58][wv];
      const long = !!jet && Math.random() < jet.long, wr2 = Math.random(), w = (wr2 < 0.6 ? rnd(0.004, 0.0075) : wr2 < 0.9 ? rnd(0.0075, 0.012) : rnd(0.013, 0.02)) * gr.w * (0.7 + 0.3 * nk);
      let d, s0; if (jet) { d = cone(jet.d, jet.spread); if (d.dot(vd) < -0.1) d.addScaledVector(vd, -1.2 * d.dot(vd)).normalize(); s0 = pw * jet.spd * (0.42 + 1.7 * Math.pow(Math.random(), 1.7)) * wk; } else { d = rv(2).normalize(); if (d.dot(vd) < -0.2) d.addScaledVector(vd, -1.3 * d.dot(vd)).normalize(); s0 = pw * rnd(0.4, 1.0) * wk; }   // 弱い散りはカメラへ向かう物を曲げる（画面を覆わない）
      const fl = !P.stiff && Math.random() < P.tw ? rnd(0.45, 0.95) : P.stiff && Math.random() < P.tw ? 0.5 : 0, kk = (long ? rnd(0.85, 1.15) : jet ? rnd(0.55, 1.1) : rnd(0.35, 0.8)) * K;
      const em = { v: d.multiplyScalar(s0).add(V(0, rnd(0.3, 1.1), 0)), c: new THREE.Color(kk, kk, kk), ramp: rp, w, flick: fl, fq: rnd(22, 70),
        life: long ? rnd(0.7, 0.95) : jet ? (0.14 + Math.pow(Math.random(), 2) * 0.5) * (P.life || 1) : rnd(0.1, 0.3) * (P.life || 1), rmax: long ? 0.85 : 0.5,
        g: long ? 9.8 : rnd(6, 9), drag: long ? rnd(0.45, 0.6) : jet ? rnd(0.1, 0.28) : rnd(0.05, 0.2), bounce: long ? 0.42 : rnd(0.15, 0.4), tl: long ? rnd(0.28, 0.55) : jet ? rnd(0.18, P.stiff ? 0.4 : 0.62) : rnd(0.05, 0.2), tk: long ? 0.06 : rnd(0.03, 0.06) };
      later(wv === 0 ? 0 : wv === 1 ? d1 + rnd(-0.01, 0.01) : d2 + rnd(-0.015, 0.015), () => emit(lp, em)); }
    for (let i = 0; i < nb; i++) { const d = cone(m, 0.9), kk = rnd(0.6, 1.05) * K;   // 遅れて落ちる火の粉：主の向きの側から、遅く、ふわりと上がって重さで落ち、跳ね、強く瞬く
      const em = { v: d.multiplyScalar(pw * rnd(0.1, 0.4)).add(V(0, rnd(0.6, 1.8), 0)), c: new THREE.Color(kk, kk, kk), ramp: rp, life: rnd(0.5, 0.95), rmax: 0.85, w: rnd(0.007, 0.013) * gr.w, g: rnd(4, 9), drag: 0.4, bounce: 0.5, tl: 0.05, tk: 0.02, flick: rnd(0.6, 1), fq: rnd(14, 40) };
      later(rnd(0.04, 0.22), () => emit(lp.clone().add(rv(0.08)), em)); }
    if (!o.noImpact) impactAt(pos, o.ramp, o.n || 80); };
  // 受けの火花（dull＝こちらが受けた／clang＝こちらの斬りを相手が受けた）：金属音の小さな火花。細く速く、すぐ消える一本の束＋逆へ少し＋落ちる鉄粉 2〜3。輪・筋・衝撃波なし、紅まで残らない
  const clangAt = (lp, o, rp, K) => { const fr = frameAt(lp, o, false), m = fr.m, n = Math.round(o.n || 12), pw = (o.power || 1.4) * (o.ramp === 'clang' ? 2.0 : 1.7);
    for (let i = 0; i < n; i++) { const main = Math.random() < 0.75, d = cone(main ? m : rotAbout(m.clone().negate(), fr.vd, rnd(-0.4, 0.4)), main ? 0.22 : 0.35), kk = rnd(0.75, 1.2) * K; if (d.dot(fr.vd) < -0.1) d.addScaledVector(fr.vd, -1.2 * d.dot(fr.vd)).normalize();
      emit(lp, { v: d.multiplyScalar(pw * (0.6 + 1.4 * Math.pow(Math.random(), 1.5)) * (main ? 1 : 0.7)), c: new THREE.Color(kk, kk, kk), ramp: rp, life: rnd(0.12, 0.32), rmax: 0.4, w: rnd(0.004, 0.008), g: 7, drag: 0.1, bounce: 0.25, tl: rnd(0.12, 0.3), tk: 0.045 }); }
    const nf = 2 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < nf; i++) { const kk = rnd(0.5, 0.8) * K; emit(lp.clone(), { v: cone(m, 0.6).multiplyScalar(rnd(0.5, 1.5)).add(V(0, rnd(0.5, 1.2), 0)), c: new THREE.Color(kk, kk, kk), ramp: rp, life: rnd(0.3, 0.55), rmax: 0.6, w: rnd(0.005, 0.008), g: 9.8, drag: 0.5, bounce: 0.4, tl: 0.04, tk: 0.02, flick: 0.7, fq: rnd(30, 60) }); } };
  F.clang = (pos, o = {}) => F.burst(pos, Object.assign({ ramp: 'clang', n: 12, power: 1.4 }, o));   // 受けられた（相手がこちらの斬りを刃で受けた）の口。呼ぶ側は present.js の 'eblock'（docs/78 §21 の要望）
  // 旧の口（色 2 つ＋鈍い）：色から種類を選ぶ。白＋紅＝弾いた／青白＝弾かれた・浅い／藍＝斬られた／鈍い＝受け／ほかは白熱
  F.kaze = (pos, count, power, col, col2, dull) => { const c1 = colOf(col), c2 = colOf(col2 || col); F.burst(pos, { n: count, power, ramp: dull ? 'dull' : c1 === COL.ice ? 'ice' : c1 === COL.bruise ? 'bruise' : c2 === COL.crimson ? 'parry' : c1 === COL.gold ? 'gold' : 'hot', big: count >= 24 ? undefined : 0 }); };
  // 車輪の火花・水しぶき（パワースライド・着地・グラインド）：速さの向きへ流れる細い筋
  F.streak = (lp, vel, color, n, spread = 1.2, life = 0.4, ramp) => { const c = colOf(color), rp = ramp && RAMP[ramp]; if ((ramp === 'parry' || ramp === 'perfect') && !F._sk) { const m = Math.round(n * 0.6), l0 = lp.clone(), v0 = vel.clone(); later(HOLD.t + 0.008, () => { F._sk = 1; F.streak(l0, v0, color, m, spread, life, ramp); F._sk = 0; }); return; }   /* 第3回：弾き・一拍の刃に沿う筋は止めが解けてから出す（止めのコマで接点に黄の筋の塊を作った。解けた瞬間の「一斉に散る」に加わる） */   /* docs/100 §4：刃に沿う細い筋も脇役へ（主役は金属の粒） */   /* ramp を渡すと火花と同じ色の移り（刃に沿って流れる筋） */ for (let i = 0; i < n; i++) emit(V(lp.x + rnd(-0.25, 0.25), lp.y + rnd(0, 0.06), lp.z + rnd(-0.25, 0.25)), { v: vel.clone().multiplyScalar(rnd(0.4, 1.1)).add(V(rnd(-spread, spread), rnd(0.4, 2.2), rnd(-spread, spread))), c: rp ? new THREE.Color().setScalar(rnd(0.4, 0.9)) : c.clone().multiplyScalar(rnd(0.07, 0.24)), ramp: rp, tk: rp ? 0.05 : 0.018, life: rnd(0.18, life), w: rnd(0.005, 0.011), g: 9, drag: 0.4, bounce: 0.3, tl: 0.22 }); };
  // 板の回転の光の軌跡：板の鼻と尾の通った跡を、細い光の線で残す（横回転・オーリー・キックフリップ・グラインド）
  const BN = 28, gB = new THREE.BufferGeometry(), bA = new Float32Array(BN * 2 * 4 * 3), bB = new Float32Array(BN * 2 * 4 * 3), bC = new Float32Array(BN * 2 * 4 * 4), bS = new Float32Array(BN * 2 * 4 * 2), bI = [];
  for (let i = 0; i < BN * 2; i++) { const k = i * 4; bS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); bI.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gB.setAttribute('position', new THREE.BufferAttribute(bA, 3)); gB.setAttribute('aB', new THREE.BufferAttribute(bB, 3)); gB.setAttribute('aC', new THREE.BufferAttribute(bC, 4)); gB.setAttribute('aS', new THREE.BufferAttribute(bS, 2)); gB.setIndex(bI);
  const bTrail = { mesh: new THREE.Mesh(gB, mS.clone()), pts: [], until: 0, age: 9, col: COL.ice.clone(), k: 1, who: null }; bTrail.mesh.frustumCulled = false; bTrail.mesh.renderOrder = 21; bTrail.mesh.visible = false; group.add(bTrail.mesh);
  F.boardTrail = (who, color, dur = 0.5, k = 1) => { if (F.off.trail) return; dur = Math.min(dur, 0.8); bTrail.who = who; bTrail.col.copy(colOf(color)); bTrail.until = dur; bTrail.age = 0; bTrail.k = k; bTrail.pts.length = 0; };

  // ── 照明（点光源2つ。路面・壁・人物を照らす）──
  F.lightAt = (pos, color, k = 0.3, dur = 0.15, slot = 0) => { const L = F.light[slot]; L.p.copy(pos); L.c.copy(colOf(color)).multiplyScalar(k); L.t = dur; L.d = dur; };

  // ── 毎コマ ──
  let tbsv = 0; const tmp = V(), tmp2 = V(), tmp3 = V(), _D = V(), _T = V(), _Vw = V(), _S = V();
  F.state = { tell: null, gap: 0, gapBy: '', warn: 0, finLine: 0, glint: 0 };
  // 弧を黙らせる（docs/121 B-26。旗 ?rip=1 の時に present.js が呼ぶ）：欲張った斬りへ相手の返しの予兆が重なる時、主人公の斬りの弧・刃の軌跡・刃の先の線を、hold 秒（実時間）だけ残してから fade 秒で消す。
  //   色と大きさは変えず、長さだけを縮める（斬れた閃きの頭は残る）。消し終えたら、その弧と軌跡はそこで終える（戻って光り直さない）
  F._H = 1; let hush = null;
  F.slashMeshes = () => [trail.mesh, ribbon, ...arcs.map((A) => A.m)];   // 主人公の斬りの画（弧・軌跡・先の線）。測り（隠れ）で外して描き比べる用
  F.hush = (hold, fade) => { hush = { t: 0, hold, fade }; F.stat.hush = (F.stat.hush || 0) + 1; };
  const hushStep = (rdt) => { if (!hush) { F._H = 1; return; } hush.t += rdt; const u = hush.t - hush.hold; F._H = u <= 0 ? 1 : Math.max(0, 1 - u / hush.fade);
    if (F._H <= 0) { for (const A of arcs) { A.on = false; A.m.visible = false; } trail.on = false; trail.pts.length = 0; trail.flash = null; trail.mesh.visible = false; ribbon.visible = false; hush = null; F._H = 1; } };
  F.update = (rdt, ctx) => {   // ctx：{ hero, enemy, st（R.state）, scale }
    const dt = rdt * Math.max(0.4, ctx.scale);   // 止めの中も粒はゆっくり動く（実時間の 25% 以上）
    F._ctx = ctx; fxRT += rdt; hushStep(rdt); if (_q.length) { for (let i = 0; i < _q.length; i++) if (_q[i].at <= fxRT) { const f = _q[i].fn; _q.splice(i--, 1); f(); } }   // 時間差の波（実時間）
    // 火花（生きている物だけを前へ詰める＝描く三角形は生きている枚数ぶんだけ）
    const A = gS.attributes.position.array, Bv = gS.attributes.aB.array, Cc = gS.attributes.aC.array; let live = 0; const G = F.gain;
    { let on = 0; for (let i = 0; i < N; i++) if (sp[i].on) on++;   // 安全弁：生きている火花・粒が上限を超えたら、生まれの古い物から消す（連打で積み上がらない）
      if (on > F.CAP.sparks) { const cut = bornN - F.CAP.sparks; let lim = cut; const olds = []; for (let i = 0; i < N; i++) if (sp[i].on) olds.push(sp[i].born); olds.sort((a, b) => a - b); lim = olds[on - F.CAP.sparks - 1]; for (let i = 0; i < N; i++) if (sp[i].on && sp[i].born <= lim) sp[i].on = false; } }
    let nChip = 0; const held = F.holdT > 0, rd = ctx.road || 0; F.roadV = rd; if (held) F.holdT -= rdt;   // 止め（バチッ）：粒・火花は全て止まる（実時間 HOLD.t 秒）
    for (let i = 0; i < N; i++) { const s = sp[i];
      if (s.on && s.chip) {   // 金属の粒（chips）：見た目の時計で飛び、路面で跳ね、冷えて色が移る
        if (!held) { const pk = s.ra < 0.09 ? 1 : Math.max(CH.slow, ctx.scale), dts = rdt * pk; s.ra += rdt; s.age += dts; s.pk = pk;
          if (s.age >= s.life) { s.on = false; continue; }
          s.v.y -= s.g * dts; if (!s.rolling) s.v.multiplyScalar(Math.pow(s.drag, dts)); else { const fr = Math.pow(0.3, dts); s.v.x *= fr; s.v.z *= fr; } s.p.addScaledVector(s.v, dts); if (s.rolling) s.p.z += (held ? 0 : rd) * rdt;   // 路面に落ちた粒は路面と一緒に後ろへ流れる（二人は乗り物の座標で進み、路面は +z へ流れる）
          if (s.p.y < s.r0 && s.v.y < 0) { s.p.y = s.r0;
            if (s.nb > 0 && s.v.y < -0.6) { s.nb--; s.v.y *= -s.bounce * rnd(0.7, 1.2); const rz = rd / pk; s.v.x = s.v.x * 0.6 + rnd(-0.6, 0.6); s.v.z = rz + (s.v.z - rz) * 0.6 + rnd(-0.6, 0.6); }   // 跳ねる（向きも少し乱れる）。路面に触れた時、路面の流れ（後ろへ）をもらう   // 跳ねる（向きも少し乱れる）
            else if (s.roll > 0 && !s.rolling) { s.rolling = true; s.v.y = 0; s.life = Math.max(s.life, s.age + s.roll); s.age = Math.min(s.age, s.life * 0.55); }   // 一拍：落ちた粒は転がりながら光り続ける（橙〜赤で）
            else if (s.rolling) s.v.y = 0; else { s.on = false; continue; } } }
        if (s.dk) {   // 光らない欠片（docs/121 B-11）：色は得物の地の色のまま、細長い板が回りながら落ちる。終わり際は縮んで消える（明るさで消さない）
          const u = s.age / s.life, sh = Math.min(1, (1 - u) / 0.15), th = s.ph + (s.rolling ? s.thR : s.spin * s.ra), ln = s.len * sh; if (!s.rolling) s.thR = th;
          tmp.set(Math.cos(th) * s.ax.x - Math.sin(th) * s.ay.x, (Math.cos(th) * s.ax.y - Math.sin(th) * s.ay.y) * (s.rolling ? 0.15 : 1), Math.cos(th) * s.ax.z - Math.sin(th) * s.ay.z).multiplyScalar(ln).add(s.p); nChip++;
          const k = live * 4; for (let jj = 0; jj < 4; jj++) { w3(A, (k + jj) * 3, tmp.x, tmp.y, tmp.z); w3(Bv, (k + jj) * 3, s.p.x, s.p.y, s.p.z); w4(Cc, (k + jj) * 4, s.c.r, s.c.g, s.c.b, s.w * sh + 30); }
          live++; continue; }
        const u = (s.t0 || 0) + (1 - (s.t0 || 0)) * s.age / s.life, CT = s.cw ? CHW : CH; let j = 0; while (j < CT.at.length - 2 && u > CT.at[j + 1]) j++; const q = Math.min(1, Math.max(0, (u - CT.at[j]) / (CT.at[j + 1] - CT.at[j]))), a0 = CT.st[j], a1 = CT.st[j + 1];
        const tw = 0.5 + 0.5 * Math.sin(s.ra * s.fq + s.ph), fade = Math.min(1, (1 - u) / 0.12) * (s.flick ? (1 - s.flick) + s.flick * (0.3 + 1.1 * tw * tw) : 1) * G, k = live * 4;
        const cr = s.c.r * (a0[0] + (a1[0] - a0[0]) * q) * fade, cg = s.c.g * (a0[1] + (a1[1] - a0[1]) * q) * fade, cb = s.c.b * (a0[2] + (a1[2] - a0[2]) * q) * fade;
        const vl = s.v.length(), tl = held ? s.w * (s.big ? 1.3 : 3.0) : Math.max(Math.min(s.tl, vl * s.pk * s.tk), s.w * 1.3);   /* 第3回：止めの間は筋を点に近い欠片へ（露光を止める）。解けた次のコマから速さ×露光の筋＝止まった欠片→一斉に散る */   /* 大きい粒は止まっていても丸い頭が見える長さ */ nChip++;   // 筋の長さ＝見えている速さ×露光（止めのコマも動きの形のまま）
        tmp.copy(s.v).multiplyScalar(vl > 1e-4 ? -tl / vl : 0).add(s.p); if (vl <= 1e-4) tmp.x -= tl; if (s.rolling && !held) tmp.z -= Math.min(0.3, rd * CH.exp);   // 路面と流れる粒は流れの向きに尾を引く
        for (let jj = 0; jj < 4; jj++) { w3(A, (k + jj) * 3, tmp.x, tmp.y, tmp.z); w3(Bv, (k + jj) * 3, s.p.x, s.p.y, s.p.z); w4(Cc, (k + jj) * 4, cr, cg, cb, s.big ? -(s.w + 10) : (held ? s.w * 1.8 : s.w) + 10); }   /* 止めの間は中小の欠片も一回り太く（点として読める） */   // 金属の粒は太さに +10 の印（シェーダーで画面の下限：大 6〜10・中小 1.7〜3 CSS px）
        live++; continue; }
      if (s.on && held) { /* 止め：他の粒も止まる（色と形はそのまま描く） */ }
      else if (s.on) { s.age += dt; s.ra = (s.ra || 0) + rdt; if (s.age >= s.life || (s.ramp && s.ra > s.rmax)) s.on = false; }   // 火花（色の移りを持つ粒）は、スローの中でも実時間 0.5 秒（紅の火の粉は 0.85 秒）で必ず消える
      if (!s.on) continue;
      const dt0 = held ? 0 : dt; { const dt = s.ramp && s.age < 0.1 && !held ? Math.max(dt0, rdt) : dt0; if (dt !== dt0) s.age += dt - dt0;   // 火花は生まれて 0.07 秒だけ実時間で飛ぶ＝止め（4%）の中でも一気に開く。その後はスローに乗って漂う
      s.v.y -= s.g * dt; s.v.multiplyScalar(Math.pow(s.drag, dt)); if (s.flut) { s.v.x += Math.sin(s.age * 7 + s.ph) * s.flut * dt; s.v.z += Math.cos(s.age * 5 + s.ph) * s.flut * 0.5 * dt; }
      s.p.addScaledVector(s.v, dt); }
      if (s.bounce && s.p.y < 0.02 && s.v.y < 0) { s.p.y = 0.02; s.v.y *= -s.bounce; s.v.x *= 0.7; s.v.z *= 0.7; s.bounce *= 0.6; }   // 路面で跳ねる
      const u = 1 - s.age / s.life, tl = Math.min(s.tl, s.v.length() * s.tk + 0.004), k = live * 4; let fade = s.flut ? Math.min(1, u * 3) * Math.min(1, s.age * 8) : u * u, cr = s.c.r, cg = s.c.g, cb = s.c.b;
      if (s.ramp) { const t = Math.max(1 - u, Math.min(1, s.ra / s.rmax)), R = s.ramp; let j = 0; while (j < R.at.length - 2 && t > R.at[j + 1]) j++; const q = Math.min(1, Math.max(0, (t - R.at[j]) / (R.at[j + 1] - R.at[j]))), a0 = R.st[j], a1 = R.st[j + 1];   // 色の移り：芯（白熱、初めの 1 割足らず）→ 金 → 橙 → 紅（青白 → 鋼の青 → 藍）。時計はゲーム時間と実時間の進んだ方（スローの中でも白のまま漂わない）
        const tw = 0.5 + 0.5 * Math.sin(s.ra * s.fq + s.ph);   // きらめき：粒ごとの速さで明滅（実時間＝スローの中でも瞬く）。暗い時は 2 割、明るい時は 1.35 倍
        fade = Math.pow(u, s.flick ? 0.8 : 1.25) * Math.min(1, (s.rmax - s.ra) / 0.15) * (s.flick ? (1 - s.flick) + s.flick * (0.2 + 1.15 * tw * tw) : 1); cr *= a0[0] + (a1[0] - a0[0]) * q; cg *= a0[1] + (a1[1] - a0[1]) * q; cb *= a0[2] + (a1[2] - a0[2]) * q; }
      tmp.copy(s.v).normalize().multiplyScalar(-tl).add(s.p);
      for (let j = 0; j < 4; j++) { w3(A, (k + j) * 3, tmp.x, tmp.y, tmp.z); w3(Bv, (k + j) * 3, s.p.x, s.p.y, s.p.z); w4(Cc, (k + j) * 4, cr * fade * G, cg * fade * G, cb * fade * G, s.w); }
      live++; }
    gS.setDrawRange(0, live * 6);
    gS.attributes.position.needsUpdate = gS.attributes.aB.needsUpdate = gS.attributes.aC.needsUpdate = true; mSp.visible = live > 0; mSpD.visible = live > 0 && SHADOW.spark > 0; mSd.uniforms.uK.value = SHADOW.spark; F.stat.sparks = live; F.stat.chips = nChip;
    // フレア（画面に向けた板。大きさは世界の m）
    for (const f of flares) { if (!f.m.visible) continue; f.age += rdt; const u = 1 - f.age / f.life; if (u <= 0) { f.m.visible = false; continue; } f.m.material.uniforms.uK.value = f.k * G * (u < 0.7 ? u / 0.7 : 1); const sz = f.size * (0.8 + 0.4 * (1 - u)); f.m.scale.set(sz * (f.round ? 1 : 2.2), sz, 1); }
    for (const f of flares) syncDark(f.m, SHADOW.flare * f.dk * Math.min(1.2, f.k) * Math.max(0, 1 - f.age / f.life));
    // 刃の光の弧
    const camT = ride.worldToLocal(camera.getWorldPosition(V()));
    { const dtT = rdt * Math.max(0.5, ctx.scale), pts = trail.pts, cl = (v) => Math.max(0, Math.min(1, v));
      F.state.trailLive = false; if (ctx.hero) ride.worldToLocal(ctx.hero.root.getWorldPosition(tOrg));
      if (trail.on) { trail.clock += dtT; trail.real += rdt;   // 実時間の上限：点を足すのは始め（か当たり）から 0.45 秒まで、点は生まれて 0.4 秒まで＝深いスロー（とどめ 0.3 倍）の中でも残らない
        if (ctx.hero && trail.clock <= trail.dur && trail.real <= 0.45) { F.state.trailLive = true; const h = ctx.hero; (h.tipArc || h.tip)(tmp); h.grip(tmp2); const out = tmp.clone().addScaledVector(tmp.clone().sub(tmp2), trail.ext);   // 内＝握り、外＝刃の先の少し外。描く幅は下で決める
          const ni = ride.worldToLocal(tmp2.clone()).sub(tOrg), no = ride.worldToLocal(out).sub(tOrg), pv = pts[0];
          if (pv) { const g0 = pv[0], d0 = pv[1].clone().sub(g0), d1 = no.clone().sub(ni), ang = d0.angleTo(d1), steps = Math.min(14, Math.floor(ang / 0.06));   // 速い振りは 1 コマで大きく飛ぶ：刃の向きを回して 3.4° 刻みの弧で埋める（旧 5°。密度を上げて尾を滑らかに。docs/78 §20）
            if (steps > 0) { const u0 = d0.clone().normalize(), qa = new THREE.Quaternion().setFromUnitVectors(u0, d1.clone().normalize()), l0 = d0.length(), l1 = d1.length(), add = [];
              for (let k = 1; k <= steps; k++) { const t = k / (steps + 1), g = g0.clone().lerp(ni, t), d = u0.clone().applyQuaternion(new THREE.Quaternion().slerp(qa, t)).multiplyScalar(l0 + (l1 - l0) * t), p = [g, g.clone().add(d)]; p.t = pv.t + (trail.clock - pv.t) * t; p.r = pv.r + (trail.real - pv.r) * t; add.push(p); }
              for (const p of add) pts.unshift(p); } }
          if (!pv || pv[1].distanceTo(no) > 0.03) { const p = [ni, no]; p.t = trail.clock; p.r = trail.real; pts.unshift(p); } if (pts.length > TN) pts.length = TN;
          F.lightAt(tmp.clone().addScaledVector(tmp.clone().sub(tmp2).normalize(), 0.6), trail.col, 0.06 * trail.k, 0.06, 1); }   // 弧が周りを照らす。光は刃の先の 0.6m 外に置く（旧は刃の上＝刀身が白く飛んで、白い玉の列に見えた。撮って確認）
        while (pts.length && (trail.clock - pts[pts.length - 1].t > trail.life || trail.real - pts[pts.length - 1].r > 0.4)) pts.pop();   // 寿命で必ず消える
        if (trail.flash && ctx.hero && (trail.real >= trail.flash.wait || pts.length >= 10)) { const fl = trail.flash; trail.flash = null;   // 斬れた：今ある刃の先の道（古い → 新しい）から金の閃きの弧を描く
          const path = pts.slice(0, 40).reverse().map((q) => q[1].clone().add(tOrg)), c = ride.worldToLocal(ctx.hero.chest(V())).add(V(0, 0.08, 0)); spawnArc(path, c, camT, fl.big); }
        if ((trail.clock > trail.dur || trail.real > 0.45) && pts.length < 2) { trail.on = false; pts.length = 0; } }
      const n = pts.length;
      if (trail.on && n > 1) { const nearK = Math.max(0.62, Math.min(1, (camT.distanceTo(tOrg) - 2.6) / 5.4)) * (trail.hot ? tgtScale(ctx.enemy) : 1)   /* 斬れた弧は相手の画面上の大きさにも合わせる（docs/121 A-6） */   /* 戦いの画（§49.7b）で 4〜8.5m に寄ったので、8m より近い所から細める（旧 0.72〜1・5.4m。横からの画では、斬りの弧と先の線が相手を 0.116 覆った） */, age = (p) => cl(Math.min(1 - (trail.clock - p.t) / trail.life, 1 - (trail.real - p.r) / 0.4));
        for (let i = 0; i < TN; i++) { const ii = Math.min(i, n - 1), p = pts[ii], a = i < n ? age(p) : 0, w = trail.wide * nearK * Math.pow(Math.sin(Math.PI * a * 0.93), 0.7);   /* nearK：カメラが 5.4m より近い寄りの画では帯を最大 28% 細く（画面で人物を覆う量は距離に反比例して増える） */   // 三日月：両端が尖る（刃のいる所と、消えていく尾）
          // 帯をカメラへ起こす（docs/78 §20）：振りの面が奥行きへ寝る所（刃の幅が画面でつぶれる所）だけ、幅の向きを「道に直角で画面に向く向き」へ寄せる。面がこちらを向く所は刃の幅のまま
          _D.subVectors(p[0], p[1]); const L = _D.length(); tbsv = 0;   /* 起こした所は幅を 55% に（画に向けた帯は面より広く見え、奥の相手を覆う。隠れ率） */ if (L > 1e-4) { _T.subVectors(pts[Math.max(0, ii - 1)][1], pts[Math.min(n - 1, ii + 1)][1]); _Vw.set(camT.x - tOrg.x - p[1].x, camT.y - tOrg.y - p[1].y, camT.z - tOrg.z - p[1].z).normalize();
            const dv = _D.dot(_Vw), f = Math.sqrt(Math.max(0, L * L - dv * dv)) / L, tb = cl((0.8 - f) / 0.55), tbs = tb * tb * (3 - 2 * tb); tbsv = tbs; if (tbs > 0 && _T.lengthSq() > 1e-8) { _S.crossVectors(_T, _Vw); if (_S.lengthSq() > 1e-10) { _S.normalize(); if (_S.dot(_D) < 0) _S.negate(); _D.lerp(_S.multiplyScalar(L), tbs); } } }
          const wb = w * (1 - 0.45 * (L > 1e-4 ? tbsv : 0)); w6(tP, i * 6, tOrg.x + p[1].x + _D.x * wb, tOrg.y + p[1].y + _D.y * wb, tOrg.z + p[1].z + _D.z * wb, tOrg.x + p[1].x, tOrg.y + p[1].y, tOrg.z + p[1].z); const q = pts[Math.min(i + 1, n - 1)], av = a * (i < n - 1 ? Math.min(1, 0.35 + p[1].distanceTo(q[1]) / 0.05) : 1); w4(tA, i * 4, av, 0, av, 1); }   // 刃の先がほとんど動いていない所は暗く（板が重なって加算で白い玉になる。撮って確認）
        let m = 0; const rc = trail.col, kk = 0.2 * trail.k * G * F._H, hw = Math.min(1, trail.hot) * G * F._H; for (let i = 0; i < n - 1; i++) { const P0 = pts[i + 1][1], P1 = pts[i][1], a = age(pts[i]), f = a * a * Math.min(1, P0.distanceTo(P1) / 0.06), w = (0.004 + 0.013 * Math.sin(Math.PI * a)) * Math.min(1.5, 0.5 + trail.k), k4 = m * 4;   /* 短い線分は暗く：刃が自分の軸に沿って動くと線分が一点に重なり、加算で白い玉になった（撮って確認） */   // 刃の先の通り道を、画面で太さを持つ細い線でもなぞる（弧が奥行きへ寝ても見える）
          for (let j = 0; j < 4; j++) { w3(rA, (k4 + j) * 3, tOrg.x + P0.x, tOrg.y + P0.y, tOrg.z + P0.z); w3(rB, (k4 + j) * 3, tOrg.x + P1.x, tOrg.y + P1.y, tOrg.z + P1.z); w4(rC, (k4 + j) * 4, (rc.r * kk + 4.5 * hw) * f, (rc.g * kk + 4.2 * hw) * f, (rc.b * kk + 3.6 * hw) * f, w * (1 + 0.5 * hw) * nearK); } m++; }   /* hw：当たった瞬間だけ線が白く太る（後ろからの画では弧が奥行きへ寝るので、線で「斬れた」を見せる） */
        gR.setDrawRange(0, m * 6); gR.attributes.position.needsUpdate = gR.attributes.aB.needsUpdate = gR.attributes.aC.needsUpdate = true; ribbon.visible = m > 0;
        gT.setDrawRange(0, (Math.min(n, TN) - 1) * 6); gT.attributes.position.needsUpdate = gT.attributes.aA.needsUpdate = true; mT.uniforms.uCol.value.copy(trail.col).multiplyScalar(0.4 * trail.k * G * F._H); mT.uniforms.uHot.value = trail.hot * G * F._H; trail.hot *= Math.pow(0.0005, rdt); trail.mesh.visible = true;
      } else { trail.mesh.visible = false; ribbon.visible = false; } }
    // 弾けた瞬間の層：横の筋（0.06 秒で伸び切り、細って消える）・光輪（開いて細る）・金の閃きの弧（外へ広がりながら冷める）。時計は実時間（止め・スローの中でも長居しない）
    if (hstreak.m.visible) { hstreak.age += rdt; const u = hstreak.age / hstreak.life; if (u >= 1) hstreak.m.visible = false; else { const g = 1 - Math.pow(1 - Math.min(1, hstreak.age / 0.06), 3); hstreak.m.scale.set(hstreak.W * 0.5 * (0.45 + 0.55 * g), hstreak.H * 0.5 * (1 - 0.5 * u), 1); mHS.uniforms.uK.value = hstreak.k * G * Math.pow(1 - u, 1.6); } }
    for (const r of rings) { if (!r.on) continue; r.age += rdt; const u = r.age / r.life; if (r.age < 0) { r.m.visible = false; continue; } if (u >= 1) { r.on = false; r.m.visible = false; continue; }
      const e = 1 - Math.pow(1 - u, 2.6), U2 = r.m.material.uniforms; r.m.visible = true; r.m.scale.set(r.size * (r.ex || 1), r.size / (r.ex || 1), 1); U2.uR.value = 0.14 + 0.78 * e; U2.uTh.value = (0.012 + 0.03 * u) * Math.min(1, 1.3 / r.size) * (r.thin || 1);   /* 輪は大きくしても線の太さは世界で一定（面積で人物を覆わない。docs/78 §30） */ U2.uCol.value.copy(r.col); U2.uK.value = r.k * G * Math.pow(1 - u, 1.4); }
    if (arcs[0].on || arcs[1].on) { tgtScale(ctx.enemy); heroBox(ctx.hero); }
    for (const A of arcs) { if (!A.on) continue; { const u = A.m.material.uniforms; u.uTg.value.set(TGT.box[0], TGT.box[1], TGT.box[2], TGT.box[3]); u.uTgK.value = TGT.on; u.uTh.value.set(TGT.hbox[0], TGT.hbox[1], TGT.hbox[2], TGT.hbox[3]); u.uThK.value = TGT.hon; } A.age += rdt; if (A.age < 0) { A.m.visible = false; continue; } const u = A.age / A.life; if (u >= 1) { A.on = false; A.m.visible = false; continue; }
      const P = A.P, np = A.pts.length; for (let i = 0; i < AN; i++) { const q = A.pts[Math.min(i, np - 1)], s2 = i / (AN - 1), taper = Math.pow(Math.sin(Math.PI * Math.min(1, s2 * 1.06)), 0.75), w = A.w * taper * (1 - u * 0.45) * (0.75 + Math.sqrt(u) * 0.6);
        tmp.copy(q).sub(A.ctr); const rr = tmp.length() || 1; tmp.multiplyScalar(1 + u * 0.35 / Math.max(0.6, rr)).add(A.ctr); tmp2.copy(A.ctr).sub(tmp).normalize().multiplyScalar(w).add(tmp);   // 外へ 0.35m 広がる。内の縁は中心へ幅 w
        w6(P, i * 6, tmp.x, tmp.y, tmp.z, tmp2.x, tmp2.y, tmp2.z); }
      A.m.geometry.attributes.position.needsUpdate = true; const U2 = A.m.material.uniforms; U2.uU.value = u; U2.uRev.value = Math.min(1, A.age / 0.06); U2.uK.value = 3.6 * A.k * G * Math.pow(1 - u, 1.3) * F._H;   /* 金が金に見える明るさ（5.2 では芯が白く飛んだ。撮って確認） */ A.m.visible = true; }
    // 背の光
    if (bglow.m.visible) { bglow.age += rdt; const u = bglow.age / bglow.life; if (u >= 1) bglow.m.visible = false; else { const e = 1 - Math.pow(1 - Math.min(1, u * 2.2), 3); bglow.m.scale.set(bglow.size * (0.6 + 0.4 * e), bglow.size * (0.6 + 0.4 * e), 1); mBG.uniforms.uOpen.value = e; mBG.uniforms.uK.value = bglow.k * G * (u < 0.08 ? u / 0.08 : Math.pow(1 - (u - 0.08) / 0.92, 1.6)); } }
    // 予兆の印
    const st = ctx.st, tl = st && st.tell, e = ctx.enemy, h = ctx.hero, glint = st && st.tellGlint ? 1 : 0;
    star.m.visible = false; lineEBlade.visible = false; glintM.visible = false;
    const S = ctx.sim, now = performance.now() / 1000;
    const camL = ride.worldToLocal(camera.getWorldPosition(V())), toCam = (q) => q.add(camL.clone().sub(q).normalize().multiplyScalar(0.07));   // 得物の光は得物の芯を通るので、そのままでは得物の面に隠れる＝カメラの側へ 7cm 寄せる（深さは見たまま＝手前の主人公には隠れる）
    if (tl && e && !F.off.tell) {
      e.tip(tmp2); const tb = toCam(ride.worldToLocal(tmp2.clone()));
      if (glint) {   // 着弾の 175ms 前：ジャストの合図（読みの合図。音 glint と同じ時刻）。第3回：光条 4 本の星形をやめ、刃の上を根元から切っ先へ走る閃き（刃文に沿う）＋切っ先の小さな丸い光へ
        const a = S && S.action, g = a ? Math.min(1, Math.max(0, 1 - (a.T - S.gt) / 0.175)) : 1, run = Math.min(1, g / 0.7);
        e.grip(tmp); const gb = toCam(ride.worldToLocal(tmp.clone()));
        // 折れ線：握り gb → 折れの根 rt（握り〜真っ直ぐな先の s0）→ 折れた先 tb2。折れていなければ 1 区間。頭 u1 は 0.15 → 1 へ走り、尾 u0 は頭の 0.45 後ろ（旧 0.32）
        const bs = bentTip(e, tmp3), tb2 = bs != null ? toCam(ride.worldToLocal(tmp3.clone())) : tb, s0b = bs != null ? Math.max(0.05, Math.min(0.95, bs)) : 1, rt = bs != null ? gb.clone().lerp(tb, s0b) : tb;
        const at = (u) => (u <= s0b ? gb.clone().lerp(rt, s0b > 0 ? u / s0b : 0) : rt.clone().lerp(tb2, (u - s0b) / Math.max(1e-3, 1 - s0b))), u1 = 0.15 + 0.85 * run, u0 = Math.max(0, u1 - 0.45), hd = at(u1);
        if (u0 < s0b && u1 > s0b) glintM.set2(at(u0), rt, rt, hd); else glintM.set2(at(u0), hd, hd, hd);
        mGl.uniforms.uCol.value.copy(COL.white).multiplyScalar(0.9 * G); mGl.uniforms.uPart.value = F.lateOn && !F.off.glintedge && !F.off.late ? 1 : 0;   // 旧 3.2。芯が太い分、強い白はにじみ（bloom）が暗い縁を埋める（2.4・1.3 では日向で縁が見えなかった）＝白に写る下限まで下げた
        const U = star.m.material.uniforms; star.m.position.copy(hd); const sc = 0.06 + 0.07 * run; star.m.scale.set(sc, sc, 1); U.uCol.value.copy(COL.white); U.uK.value = 1.1 * G; U.uRay.value = 0; if (U.uHs) U.uHs.value = 0; if (U.uSh) U.uSh.value.set(0, 1, 0, 0); star.m.visible = true; }   // 着弾の 175ms 前：刃の先のきらり（小さく、白。人物を覆わない）。どの技も同じ＝全て弾ける
    }
    // 立ち直りの予兆（欲張りの危険）：差の終わり際、相手の得物が琥珀色に明滅する（旧は珊瑚色＝赤に近かった。赤は使わない）（色が戻る＝present.js が彩度を戻す）。路面には出さない
    if (!tl && e && S && S.E && S.E.greed && S.mode === 'staggered' && !F.off.tell) { const gl = S.gapLeft(); if (gl > 0 && gl < S.C.rally) { e.grip(tmp); e.tip(tmp2); lineEBlade.set(toCam(ride.worldToLocal(tmp.clone().lerp(tmp2, 0.12))), toCam(ride.worldToLocal(tmp2.clone())), COL.hot.clone().multiplyScalar((0.2 + 0.16 * Math.sin(now * 40)) * G), 0.022); } }
    // 相手の体幹（バーの代わり）：半分を超えたら、得物から火の粉がこぼれる。半分で 1 秒に 2 粒、崩れの直前で 24 粒。上へ少し昇って 0.35〜0.7 秒で消える（路面にも画面にも残らない）
    if (e && st && st.enemy && S && !F.off.strain) { const p = st.enemy.posture, m = S.mode;
      if (p > 0.5 && m !== 'falling' && m !== 'victory' && m !== 'defeat' && m !== 'intro' && m !== 'broken') { const q = (p - 0.5) * 2; F.state.emb = (F.state.emb || 0) + rdt * Math.max(0.25, ctx.scale) * (2 + 22 * q * q);
        while (F.state.emb >= 1) { F.state.emb -= 1; e.grip(tmp); e.tip(tmp2); const lp = ride.worldToLocal(tmp.clone().lerp(tmp2, 0.3 + Math.random() * 0.7));
          emit(lp, { v: V(rnd(-0.4, 0.4), rnd(0.3, 1.0), rnd(0.2, 1.2)), c: (COLV ? COL.amber : COL.hot).clone().multiplyScalar(rnd(0.14, 0.34)), life: rnd(0.35, 0.7), w: rnd(0.006, 0.012), g: -1.2, drag: 0.4, flut: 0.9, tl: 0.05 }); } } }
    syncDark(star.m, SHADOW.flare * 0.6 * (star.m.visible ? Math.min(1, star.m.material.uniforms.uK.value) : 0));
    // 板の回転の光の軌跡
    // 点は技の間（until）だけ足し、生まれてから 0.26 秒で必ず消える（時計は実時間の 5 割以上）。細く淡く（両面にして見えるようになったので、白い線を残さない）
    if (bTrail.who && bTrail.who.board) { bTrail.age += rdt * Math.max(0.5, ctx.scale); const b = bTrail.who.board, sc = bTrail.who.s || 1, BL = 0.26, bp = bTrail.pts;
      if (bTrail.age < bTrail.until) { const n0 = ride.worldToLocal(b.localToWorld(V(0.42 * sc, 0.03, 0))), t0 = ride.worldToLocal(b.localToWorld(V(-0.42 * sc, 0.03, 0))); const pv = bp[0]; if (!pv || pv[0].distanceTo(n0) + pv[1].distanceTo(t0) > 0.03) { const p = [n0, t0]; p.t = bTrail.age; bp.unshift(p); } if (bp.length > BN + 1) bp.length = BN + 1; }
      while (bp.length && bTrail.age - bp[bp.length - 1].t > BL) bp.pop();
      if (bTrail.age >= bTrail.until && bp.length < 2) { bTrail.who = null; bp.length = 0; }
      let m = 0; const n = bp.length, rc = bTrail.col; for (let i = 0; i < n - 1; i++) { const a = Math.max(0, 1 - (bTrail.age - bp[i].t) / BL), f = a * a * 0.1 * bTrail.k * G, w = 0.004 + 0.009 * a; for (let e2 = 0; e2 < 2; e2++) { const P0 = bp[i + 1][e2], P1 = bp[i][e2], k4 = m * 4; for (let j = 0; j < 4; j++) { w3(bA, (k4 + j) * 3, P0.x, P0.y, P0.z); w3(bB, (k4 + j) * 3, P1.x, P1.y, P1.z); w4(bC, (k4 + j) * 4, rc.r * f, rc.g * f, rc.b * f, w); } m++; } }
      gB.setDrawRange(0, m * 6); gB.attributes.position.needsUpdate = gB.attributes.aB.needsUpdate = gB.attributes.aC.needsUpdate = true; bTrail.mesh.visible = m > 0; } else bTrail.mesh.visible = false;
    // 構えの刃の光：呼ばれている間は 0.08 秒で立ち上がり、呼ばれなくなったら 0.1 秒で消える（必ず戻る）
    { const st2 = F.state; if (st2.bladeHold > 0) { st2.bladeHold--; st2.bladeK = Math.min(1, (st2.bladeK || 0) + rdt / 0.08); } else { st2.bladeK = Math.max(0, (st2.bladeK || 0) - rdt / 0.1); st2.blade = 0; }
      if (st2.bladeK > 0.01 && ctx.hero && !F.off.blade) { ctx.hero.grip(tmp); ctx.hero.tip(tmp2); tmp3.lerpVectors(tmp, tmp2, 0.12); lineBlade.set(ride.worldToLocal(tmp3.clone()), ride.worldToLocal(tmp2.clone()), COL.ice.clone().multiplyScalar(0.15 * st2.bladeK * G), 0.007); } else lineBlade.visible = false; }
    { const g = F.state.ghost; if (g) { g.age += rdt; const t = g.age - g.delay; if (t > g.life) { F.state.ghost = null; lineGhost.visible = lineGhostD.visible = lineGhostG.visible = false; } else if (t < 0) lineGhost.visible = lineGhostD.visible = lineGhostG.visible = false; else { const u = t / g.life, e = 1 - Math.pow(1 - u, 2), f = Math.min(1, t / 0.04) * (1 - u) * (1 - u);
      { const A = g.a.clone().addScaledVector(g.mv, e), B = g.b.clone().addScaledVector(g.mv, e), fd = Math.min(1, f * 1.3) * g.k; lineGhost.set(A, B, COL.bruise.clone().multiplyScalar(1.05 * f * g.k * G), 0.026 * (1 - 0.5 * u));
        if (g.ga) { const GA = g.ga.clone().addScaledVector(g.gmv, e), GB = g.gb.clone().addScaledVector(g.gmv, e); lineGhostD.set(GA, GB, new THREE.Color(fd * 0.9, fd, fd), 0.34 * (1 - 0.35 * u)); lineGhostG.set(GA, GB, COL.bruise.clone().multiplyScalar(0.95 * f * g.k * G), 0.08 * (1 - 0.4 * u)); } else lineGhostD.set(A, B, new THREE.Color(fd, fd, fd), 0.15 * (1 - 0.4 * u));   /* 路面の影：引いた画でも人物より大きく見え、昼の明るい路面で暗い藍が立つ */ } } }   /* 0.009m・×0.55 は引いた画（遅い時はカメラが押されて引く）で見えなかった（shots/kc/f1/sheet_late.jpg）。太く・明るく、消えながら細く */ else lineGhost.visible = lineGhostD.visible = lineGhostG.visible = false; }   // 刃の影（F-1）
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
  F.count = () => ({ sparks: F.stat.sparks, flares: flares.filter((f) => f.m.visible).length + (star.m.visible ? 1 : 0), trail: trail.on ? trail.pts.length : 0, board: bTrail.who ? bTrail.pts.length : 0, glow: bglow.m.visible ? 1 : 0, lines: (lineEBlade.visible ? 1 : 0) + (lineGhost.visible ? 1 : 0) + (lineGhostD.visible ? 1 : 0) + (lineGhostG.visible ? 1 : 0) + (lineFin.visible ? 1 : 0) + (lineFinG.visible ? 1 : 0) + (lineBlade.visible ? 1 : 0), rings: rings.filter((r) => r.on).length, streak: hstreak.m.visible ? 1 : 0, arcs: arcs.filter((a) => a.on).length });
  F.clear = () => { for (const s of sp) s.on = false; F.holdT = 0; _q.length = 0; trail.clock = 9; trail.hot = 0; bTrail.age = 9; gS.setDrawRange(0, 0); mSp.visible = mSpD.visible = false; F.stat.sparks = 0;
    for (const f of flares) { f.m.visible = false; f.m.dark.visible = false; f.age = 9; } star.m.visible = false; star.m.dark.visible = false;
    trail.on = false; trail.pts.length = 0; trail.mesh.visible = false; ribbon.visible = false; bTrail.who = null; bTrail.pts.length = 0; bTrail.mesh.visible = false;
    bglow.m.visible = false; bglow.age = 9; hstreak.m.visible = false; for (const r of rings) { r.on = false; r.m.visible = false; } for (const a of arcs) { a.on = false; a.m.visible = false; } trail.flash = null; F.state.finLine = 0; glintM.visible = lineFin.visible = lineFinG.visible = lineEBlade.visible = lineBlade.visible = lineGhost.visible = lineGhostD.visible = lineGhostG.visible = false; F.state.ghost = null; F.state.blade = F.state.bladeK = F.state.bladeHold = 0;
    for (const L of F.light) L.t = 0; MU.uFxCol.value.setRGB(0, 0, 0); MU.uFxCol2.value.setRGB(0, 0, 0); F.cleared = (F.cleared || 0) + 1; };
  // 計器（tools/white.js）：種類ごとの板。1 種類ずつ描いて「白い画素の面積と残る時間」を測る（docs/78 §17）
  F.parts = () => ({ 火花と粒: mSp, 刃の弧: trail.mesh, 刃の先の線: ribbon, 板の軌跡: bTrail.mesh, 背の光: bglow.m, とどめの一線: lineFin, とどめの帯: lineFinG, 構えの刃の光: lineBlade, 刃の影: lineGhost, 刃の影の沈み: lineGhostD, 刃の影の帯: lineGhostG, 得物の光: lineEBlade, 予兆の閃き: glintM, きらり: star.m, フレア0: flares[0].m, フレア1: flares[1].m, フレア2: flares[2].m, フレア3: flares[3].m, 横の筋: hstreak.m, 光輪0: rings[0].m, 光輪1: rings[1].m, 金の弧0: arcs[0].m, 金の弧1: arcs[1].m });
  mS.uniforms.uTaper.value = 1; mS.uniforms.uCore.value = 1;   // 火花だけ：尾を細らせ、頭の芯を白熱に（線の材質は mS の写し＝写した時の 0 のまま）
  F.setRes = (w, h, dpr) => { mS.uniforms.uRes.value.set(w, h); if (dpr) mS.uniforms.uDpr.value = dpr; lineEBlade.material.uniforms.uRes.value.set(w, h); mGl.uniforms.uRes.value.set(w, h); lineFin.material.uniforms.uRes.value.set(w, h); lineFinG.material.uniforms.uRes.value.set(w, h); lineBlade.material.uniforms.uRes.value.set(w, h); lineGhost.material.uniforms.uRes.value.set(w, h); ribbon.material.uniforms.uRes.value.set(w, h); bTrail.mesh.material.uniforms.uRes.value.set(w, h); };
  return F;
}
