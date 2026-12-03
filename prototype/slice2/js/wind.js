// wind.js（slice2、docs/78 §10）：相手の技の範囲と時刻、斬れる時間（差）を、図形ではなく「風」で見せる。
//  オーナーの指摘（docs/01 2026-12-02 (6)）：路面の光の扇・線・円と足元の輪は世界から浮く。→ 輪郭線も塗りも置かない。
//  一つの現象に絞る：**刃が通る前に、風が先に通る。** 雨上がりの路面の水の膜を、風が刃の通り道の形に撫でる（さざ波の筋）。その上を砂埃・花びらが同じ向きへ流れる。
//  ・どこ：さざ波の筋がある所＝当たる所。縁は線ではなく密度の落ち方（外は 0.2m ほどで消える、刃の先が通る外周がいちばん濃い）。向きは筋の流れ＝刃の動く向き（扇＝横へ回る、線＝相手からこちらへ走る、円＝着地へ渦を巻いて集まる）。
//  ・いつ：風は予兆の進みで速く・濃く・長くなる。届く 175ms 前に「突風の前線」が形の中を刃と同じ向きへ走り抜ける（旧：形が白くなる）。前線が抜けた所へ刃が来る。
//  ・弾けない赤い技：風が熱を帯びる（暖色）。筋が途切れて瞬き、火の粉が路面から立ち昇る。色だけに頼らない＝「昇る点」と「瞬き」はモノクロでも残る。
//  ・斬れる時間（差）：追い風。主人公の背から相手の足元へ、金色の光を拾った風の道が通る。残りが減ると道は背の側から消えていく（風が届いている間だけ斬れる）。
//    立ち直りの予兆（欲張りの危険）は風向きが変わる：相手の側から熱い風が吹き返す。崩れは風が止み、相手のまわりに粒が漂って浮く。
//  ・弾き・とどめの輪（F.ring）も、路面を走る放射の突風に替える。
//  作り：路面の板 2 枚（予兆・差。筋の雑音を形の覆いで切る。明るい筋＋その脇の藍の翳りを 1 回の描画で＝夕方の明るい路面でも沈まない、原理18）＋光の筋の板 1 回（最大 260 枚、CPU は位置を式で置くだけ）。
//  人物を覆わない：板は路面（y 0.025）、粒は主に膝より下（0.04〜0.3m）で細い。alpha は書き換えない（後処理の空の抜け・水たまりを壊さない）。規則（窓・予兆の長さ）には触らない。
import * as THREE from 'three';
import { THEME } from './mat.js';

const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
const OVER = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };   // 色＝光＋地×(1−翳り)。alpha は地のまま
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, fr = (x) => x - Math.floor(x);
const C3 = (r, g, b) => new THREE.Color(r, g, b);
const type0 = (mv) => (mv.shape === 'arc' ? 0 : mv.shape === 'circle' ? 2 : 1);
const ARC_DIR = -1;   // 扇の風の回る向き。今の薙ぎの動きは左右とも同じ形（docs/78 §4）で、相手から見て左→右（こちらの画面では右→左）へ振る。動きに鏡が入ったら技の mir で切り替える
// 色（HDR、リニア）。ふつうの風＝夕日を拾った水と埃の淡い色。熱い風＝弾けない。追い風＝金（旧作から「斬れる」の色）
const TINT = { wind: C3(4.4, 3.0, 1.9), gust: C3(8.5, 7.0, 5.4), hot: C3(9.0, 1.3, 0.7), ember: C3(10.0, 4.6, 1.4), gold: C3(8.0, 5.2, 2.0), still: C3(8.0, 7.4, 6.6), petal: C3(3.4, 1.9, 2.1), shade: C3(0.07, 0.06, 0.15), nightWind: C3(2.2, 3.2, 4.8) };

export function makeWind(o) {
  const { group } = o;
  const W = { stat: { quads: 0, tell: false, gap: false, gusts: 0 }, k: 1 };

  // ── 路面の板：風に撫でられた水の膜（さざ波の筋）──
  const gQ = new THREE.BufferGeometry(); gQ.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), 3)); gQ.setIndex([0, 2, 1, 1, 2, 3]);
  const mkPlate = () => { const m = new THREE.Mesh(gQ, new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide,
    uniforms: { uCol: { value: C3(1, 1, 1) }, uShade: { value: TINT.shade.clone() }, uK: { value: 0 }, uDk: { value: 0 }, uType: { value: 0 }, uHalf: { value: 1 }, uReach: { value: 3 }, uLw: { value: 0.6 }, uSize: { value: 4 }, uFlow: { value: 0 }, uDir: { value: 1 }, uFront: { value: 0 }, uHot: { value: 0 }, uY0: { value: 0.2 }, uTime: { value: 0 } },
    vertexShader: `uniform float uSize; varying vec2 vP; void main(){ vP = position.xz * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * uSize, 0.0, position.z * uSize, 1.0); }`,
    fragmentShader: `uniform vec3 uCol, uShade; uniform float uK, uDk, uType, uHalf, uReach, uLw, uFlow, uDir, uFront, uHot, uY0, uTime; varying vec2 vP;
      float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
      float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float x0 = mod(i.x, per), x1 = mod(i.x + 1.0, per);
        return mix(mix(h(vec2(x0, i.y)), h(vec2(x1, i.y)), f.x), mix(h(vec2(x0, i.y + 1.0)), h(vec2(x1, i.y + 1.0)), f.x), f.y); }
      // 筋：流れの向き s（升）に長く、直角 c（m）に細い。太い筋と細い筋の 2 層
      float streak(float s, float c, float per){ return smoothstep(0.56, 0.84, vn(vec2(s, c * 9.0), per)) * 0.8 + smoothstep(0.62, 0.88, vn(vec2(s * 2.0 + 3.0, c * 19.0 + 1.3), per * 2.0)) * 0.5; }
      void main(){ float r = length(vP), ang = atan(vP.x, vP.y), m, s, c, q, per = 4096.0;
        if (uType < 0.5) {          // 扇：刃の向きへ横に回る風。外周（刃の先の通り道）がいちばん濃い
          float A = ang * uDir; m = (1.0 - smoothstep(uHalf - 0.24, uHalf + 0.05, abs(ang))) * smoothstep(0.5, 1.4, r) * (1.0 - smoothstep(uReach - 0.14, uReach + 0.1, r)) * (0.4 + 0.6 * smoothstep(uReach * 0.4, uReach * 0.9, r));
          s = (A * uReach - uFlow) * 0.3; c = r; q = (A + uHalf) / (2.0 * uHalf); }
        else if (uType < 1.5) {     // 線：相手から走る風の道
          float y = vP.y; m = (1.0 - smoothstep(uLw * 0.45, uLw * 1.08, abs(vP.x))) * smoothstep(uY0, uY0 + 0.7, y) * (1.0 - smoothstep(uReach - 0.6, uReach + 0.1, y));
          s = (y - uFlow) * 0.3; c = vP.x; q = y / uReach; }
        else {                      // 円：着地へ渦を巻いて集まる風
          float A = ang + 1.3 * log(r + 0.25) + uFlow / uReach; m = (1.0 - smoothstep(uReach - 0.22, uReach + 0.1, r)) * smoothstep(0.1, 0.7, r) * (0.45 + 0.55 * smoothstep(uReach * 0.35, uReach * 0.9, r));
          per = 8.0; s = A / 6.2832 * 8.0; c = r + uFlow * 0.15; q = 1.0 - r / uReach; }
        float st = streak(s, c, per), sh = streak(s, c + 0.045, per);
        float front = uFront > 0.0 ? exp(-pow((q - uFront) / 0.16, 2.0)) * 0.7 + smoothstep(uFront, uFront - 0.25, q) * 0.2 : 0.0;   // 突風の前線：刃の向きへ走り抜ける
        float cut = mix(1.0, smoothstep(0.3, 0.6, vn(vec2(s * 5.0 - uTime * 3.0, c * 3.0), 4096.0)), uHot);                              // 熱い風：筋が途切れて瞬く
        float glit = uHot * smoothstep(0.90, 0.985, vn(vec2(s * 8.0, c * 21.0 + floor(uTime * 14.0) * 7.0), 4096.0)) * 3.0;               // 路面で弾ける火の粉
        float a = m * (st * cut * (1.0 + front) + glit);
        float dk = m * uDk * clamp(sh * 0.9 + 0.10, 0.0, 1.0);                                                                          // 筋の脇の翳り（さざ波の陰）＋形の中のかすかな翳り
        gl_FragColor = vec4(uCol * a * uK + uShade * dk, dk); }`,
  }, OVER))); m.frustumCulled = false; m.visible = false; m.renderOrder = 18; m.position.y = 0.025; group.add(m); return m; };
  const pTell = mkPlate(), pGap = mkPlate(); pGap.position.y = 0.022;

  // ── 光の筋（砂埃・花びら・火の粉）：端から端への細い板。位置は毎コマ式で置く ──
  const N = 260, gS = new THREE.BufferGeometry(), aA = new Float32Array(N * 12), aB = new Float32Array(N * 12), aC = new Float32Array(N * 16), aS = new Float32Array(N * 8), idx = [];
  for (let i = 0; i < N; i++) { const k = i * 4; aS.set([-1, 0, 1, 0, -1, 1, 1, 1], k * 2); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  gS.setAttribute('position', new THREE.BufferAttribute(aA, 3)); gS.setAttribute('aB', new THREE.BufferAttribute(aB, 3)); gS.setAttribute('aC', new THREE.BufferAttribute(aC, 4)); gS.setAttribute('aS', new THREE.BufferAttribute(aS, 2)); gS.setIndex(idx);
  const mS = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uRes: { value: new THREE.Vector2(390, 844) } },
    vertexShader: `attribute vec3 aB; attribute vec4 aC; attribute vec2 aS; uniform vec2 uRes; varying vec4 vC; varying vec2 vS;
      void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
        vec2 sa = a.xy / a.w, sb = b.xy / b.w; vec2 d = (sb - sa) * uRes; float L = length(d); vec2 t = L > 1e-3 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-t.y, t.x);
        vec4 p = mix(a, b, aS.y); float w = max(1.7, aC.w * uRes.y / max(p.w, 0.05));
        p.xy += n * aS.x * w / uRes * p.w; gl_Position = p; vC = aC; vS = aS; }`,
    fragmentShader: `varying vec4 vC; varying vec2 vS; void main(){ float e = 1.0 - abs(vS.x); e = e * e; float tail = sin(3.1416 * pow(vS.y, 1.6)); gl_FragColor = vec4(vC.rgb * e * tail, 0.0); }`,   // 尾は細く消え、頭の少し手前がいちばん明るい
  }, ADD));
  const mesh = new THREE.Mesh(gS, mS); mesh.frustumCulled = false; mesh.renderOrder = 19; mesh.visible = false; group.add(mesh);
  let nq = 0;
  const put = (ax, ay, az, bx, by, bz, c, k, w) => { if (nq >= N || k <= 0.003) return; const i = nq * 12, j = nq * 16, r = c.r * k, g = c.g * k, b = c.b * k;
    for (let v = 0; v < 4; v++) { const p = i + v * 3, q = j + v * 4; aA[p] = ax; aA[p + 1] = ay; aA[p + 2] = az; aB[p] = bx; aB[p + 1] = by; aB[p + 2] = bz; aC[q] = r; aC[q + 1] = g; aC[q + 2] = b; aC[q + 3] = w; } nq++; };
  // スロットごとの決まった乱数（毎コマ同じ粒が同じ流れに乗る）
  const RN = new Float32Array(N * 6); { let s = 20261202; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; for (let i = 0; i < RN.length; i++) RN[i] = rnd(); }
  const R = (i, k) => RN[i * 6 + k];
  // 板の座標（px＝横、pz＝前）→ 乗り物の座標。回転 rho は板と同じ
  let cx = 0, cz = 0, cr = 1, sr = 0; const frame = (x, zLocal, rho) => { cx = x; cz = zLocal; cr = Math.cos(rho); sr = Math.sin(rho); };
  const LX = (px, pz) => cx + px * cr + pz * sr, LZ = (px, pz) => cz - px * sr + pz * cr;
  const edge = (u, w) => clamp(Math.min(u, 1 - u) / w, 0, 1);   // 0..1 の端で消える

  const cur = { id: 0, flow: 0, age: 0 }, gp = { flow: 0, max: 0, on: 0, rally: 0 }, gusts = []; let time = 0;
  const cTmp = C3(0, 0, 0), cTmp2 = C3(0, 0, 0);
  W.gust = (lp, size, color, dur = 0.45) => { if (W.k <= 0) return; gusts.push({ x: lp.x, z: lp.z, size, c: (color && color.isColor ? color : TINT.gust).clone(), t: 0, dur: dur * 1.25, seed: Math.floor(Math.random() * 97) }); if (gusts.length > 3) gusts.shift(); };

  W.update = (rdt, dt, ctx) => {   // rdt＝実時間、dt＝止めの中でもゆっくり進む時間（fx.js と同じ）
    const S = ctx.sim, night = !!THEME.night, LK = W.k * (night ? 1.25 : 1), DK = night ? 0.4 : 0.55;   // 雨の夜は路面の映り込みが明るいので、筋を強める
    time += dt; nq = 0;   // 毎コマ、筋を 0 本から置き直す。2026-12-03：この行が上の注釈の行末に飲まれていて、筋が一度も消えずに 260 本まで溜まり、最後に置いた位置に残り続けていた（「主人公の後ろに光線が残る」の原因。docs/78 §12）
    const base = night ? TINT.nightWind : TINT.wind;
    // ── 予兆：刃の通り道を、風が先に通る ──
    const a = S && S.action; let tellOn = false;
    if (S && S.mode === 'attack' && a && !a.resolved) { tellOn = true;
      if (a.id !== cur.id) { cur.id = a.id; cur.flow = 0; cur.age = 0; }
      const mv = a.move, u = clamp((S.gt - a.t0) / (a.T - a.t0), 0, 1), left = a.T - S.gt, near = left < 0.175, front = near ? clamp(1 - left / 0.175, 0.02, 1.15) : 0, hot = a.peril ? 1 : 0, E = S.e, P = S.p, f = S.dirPE();
      cur.age += rdt; const fin = Math.min(1, cur.age / 0.14), spd = 1.4 + 4.6 * u * u + (near ? 8 : 0); cur.flow += spd * dt;
      const lg = a.lunged ? 0 : (mv.dash ? Math.max(0, f.d - 1.8) : mv.lunge * 1.4), Rr = mv.reach + lg, U = pTell.material.uniforms, rho = Math.PI - a.aim;
      const K = (0.34 + 0.66 * u * u + (near ? 0.12 : 0)) * fin * LK * (hot ? 1.15 : 1);
      U.uCol.value.copy(hot ? TINT.hot : base).lerp(hot ? TINT.ember : TINT.gust, hot ? 0.2 * u : near ? 0.35 : 0.2 * u); U.uK.value = K * (hot ? 0.06 : 0.042) * (type0(mv) === 2 ? 0.65 : 1);   // 2026-12-03：筋を 4 割の明るさへ（旧 0.115／0.105＝筋の芯が HDR で 1.5 を超え、白く飛んでにじんだ。届く直前の前線が足元を白い帯で埋めた。docs/78 §12.3） U.uDk.value = DK * fin * (0.5 + 0.5 * u);
      U.uFlow.value = cur.flow; U.uFront.value = front; U.uHot.value = hot; U.uTime.value = time; U.uDir.value = ARC_DIR; U.uY0.value = 0.3;
      let type = 1, L = Rr, ox = E.x, oz = -E.z, rot = rho;
      if (mv.shape === 'arc') { type = 0; U.uHalf.value = mv.half * Math.PI / 180; }
      else if (mv.shape === 'circle') { type = 2; L = mv.reach; ox = a.leapt ? (E.tw ? E.tw.tx : E.x) : P.x - f.x; oz = -(a.leapt ? (E.tw ? E.tw.tz : E.z) : P.z - f.z); rot = 0; }
      else { L = mv.rush ? f.d + 3.2 : Rr; U.uLw.value = mv.lw; }
      U.uType.value = type; U.uReach.value = L; U.uSize.value = L + 0.4; pTell.position.set(ox, 0.025, oz); pTell.rotation.y = rot; frame(ox, oz, rot);
      // 粒：同じ流れに乗る砂埃と花びら。数と長さは予兆の進みで増える
      const n = Math.round((mv.half > 90 ? 96 : 72) * (0.4 + 0.6 * u)), len = 0.22 + 0.45 * u + (near ? 0.15 : 0), dirS = ARC_DIR, half = (mv.half || 0) * Math.PI / 180;
      const cS = cTmp.copy(hot ? TINT.hot : base).lerp(hot ? TINT.ember : TINT.gust, hot ? 0.1 : near ? 0.6 : 0.3 * u);
      for (let i = 0; i < n; i++) { const r1 = R(i, 0), r2 = R(i, 1), r3 = R(i, 2), r4 = R(i, 3), petal = !hot && r4 > 0.8, v = 0.7 + 0.6 * r3;
        const y = 0.04 + 0.26 * r4 * r4 + 0.05 * Math.sin(time * 3 + r3 * 40) + (near ? 0.1 * r4 : 0), w = petal ? 0.026 : 0.006 + 0.007 * r3, ln = petal ? 0.09 : len * (0.6 + 0.8 * r1);
        let k = (0.4 + 0.7 * r3) * K * (hot ? 0.55 : 0.75) * (petal ? 0.55 + 0.45 * Math.sin(time * 17 + i) : 1) * (hot ? 0.75 + 0.25 * Math.sin(time * 31 + i * 1.7) : 1), hx, hz, tx, tz;
        if (type === 0) { const r = L * (1 - 0.62 * r1 * r1) - 0.08, q = fr(r2 + cur.flow * v / (2 * half * L)), th = dirS * (q * 2 - 1) * half, dth = dirS * ln / r;
          k *= edge(q, 0.12) * (near ? (q < front + 0.1 ? 1.2 : 0.6) : 1); hx = r * Math.sin(th); hz = r * Math.cos(th); tx = r * Math.sin(th - dth); tz = r * Math.cos(th - dth); }
        else if (type === 1) { const q = fr(r2 + cur.flow * v / L), s = q * L, wl = (r1 * 2 - 1) * mv.lw * 0.85;
          k *= edge(q, 0.1) * (near ? (q < front + 0.1 ? 1.2 : 0.6) : 1); hx = wl; hz = s; tx = wl; tz = s - ln; }
        else { const q = fr(r1 + cur.flow * v * 0.16 / L), r = L * (1 - 0.9 * q) , ph = r2 * TAU - 1.3 * Math.log(r + 0.25) - cur.flow * v / L, dph = ln / Math.max(0.4, r);   // 外から内へ、渦を巻いて
          k *= edge(q, 0.12) * (near ? (q > 1 - front - 0.1 ? 1.2 : 0.6) : 1); hx = r * Math.sin(ph); hz = r * Math.cos(ph); const r0 = r + ln * 0.25; tx = r0 * Math.sin(ph + dph); tz = r0 * Math.cos(ph + dph); }
        put(LX(tx, tz), y, LZ(tx, tz), LX(hx, hz), y, LZ(hx, hz), petal ? TINT.petal : cS, k, w); }
      // 熱い風：火の粉が路面から立ち昇る（弾けない、の形の手がかり）
      if (hot) { const ne = Math.round(44 * (0.4 + 0.6 * u)); for (let i = 0; i < ne; i++) { const j = 110 + i, cyc = fr(time * (1.1 + 0.9 * R(j, 2)) + R(j, 3)), gen = Math.floor(time * (1.1 + 0.9 * R(j, 2)) + R(j, 3)), g1 = fr(R(j, 0) + gen * 0.618), g2 = fr(R(j, 1) + gen * 0.371); let px, pz;
          if (type === 0) { const r = L * (0.35 + 0.65 * Math.sqrt(g1)), th = (g2 * 2 - 1) * half * 0.95; px = r * Math.sin(th); pz = r * Math.cos(th); } else if (type === 1) { px = (g1 * 2 - 1) * mv.lw; pz = 0.5 + g2 * (L - 0.8); } else { const r = L * Math.sqrt(g1); px = r * Math.sin(g2 * TAU); pz = r * Math.cos(g2 * TAU); }
          const y = 0.03 + cyc * (0.55 + 0.5 * R(j, 4)), sw = 0.06 * Math.sin(time * 9 + j), k = K * Math.sin(Math.PI * Math.sqrt(cyc)) * (0.5 + 0.5 * Math.sin(time * 40 + j * 2.3)) * 0.9;
          put(LX(px + sw, pz), y - 0.07, LZ(px + sw, pz), LX(px + sw * 1.4, pz), y, LZ(px + sw * 1.4, pz), TINT.ember, k, 0.008); } }
    } else cur.id = 0;
    pTell.visible = tellOn; W.stat.tell = tellOn;
    // ── 差：追い風。主人公の背から相手の足元へ。残りが減ると背の側から消える ──
    let gapOn = false;
    if (S && S.mode !== 'falling' && S.mode !== 'victory' && S.mode !== 'defeat') { const gl = S.gapLeft(), broken = S.mode === 'broken';
      if (broken || gl > 0) { gapOn = true; if (!gp.on) { gp.max = Math.max(0.4, gl); gp.flow = 0; gp.on = 0.001; } gp.max = Math.max(gp.max, gl); gp.on = Math.min(1, gp.on + rdt / 0.18);
        const rally = !broken && S.E.greed && S.mode === 'staggered' && gl < S.C.rally; gp.rally += ((rally ? 1 : 0) - gp.rally) * (1 - Math.exp(-rdt * 22));
        const frac = broken ? 1 : clamp(gl / gp.max, 0, 1), f = S.dirPE(), P = S.p, back = 0.9, L = f.d + back + 0.25, U = pGap.material.uniforms, rho = Math.PI - Math.atan2(f.x, f.z), ox = P.x - f.x * back, oz = -(P.z - f.z * back);
        const spd = (broken ? 1.2 : 5.5) * (1 - 2 * gp.rally); gp.flow += spd * dt;   // 立ち直りの予兆：風向きが変わる（相手の側から吹き返す）
        const y0 = (1 - frac) * Math.max(0, L - 1.5) * (1 - gp.rally), K = gp.on * LK * (broken ? 0.75 + 0.2 * Math.sin(time * 5) : 0.9 + 0.5 * gp.rally), col = cTmp2.copy(broken ? TINT.still : TINT.gold).lerp(TINT.hot, gp.rally);
        U.uType.value = 1; U.uCol.value.copy(col); U.uK.value = K * 0.065; U.uDk.value = DK * 1.0 * gp.on;   // 旧 0.2（金の筋が主人公の足元から太い光線に見えた） U.uFlow.value = gp.flow; U.uFront.value = 0; U.uHot.value = gp.rally; U.uTime.value = time; U.uLw.value = 0.55; U.uReach.value = L; U.uSize.value = L + 0.4; U.uY0.value = y0;
        pGap.position.set(ox, 0.022, oz); pGap.rotation.y = rho; frame(ox, oz, rho);
        const n = Math.round(40 * (0.35 + 0.65 * frac)), span = L - y0, sg = gp.rally > 0.5 ? -1 : 1;
        for (let i = 0; i < n; i++) { const j = 160 + i, v = 0.7 + 0.6 * R(j, 2), q = fr(R(j, 1) + gp.flow * v / Math.max(1, span)), s = y0 + q * span, wl = (R(j, 0) * 2 - 1) * 0.5, petal = R(j, 3) > 0.72;
          const y = 0.05 + 0.4 * R(j, 3) * R(j, 3) + 0.05 * Math.sin(time * 3 + j), ln = petal ? 0.09 : 0.35 + 0.45 * R(j, 0), k = 0.8 * K * edge(q, 0.12) * (0.4 + 0.6 * R(j, 2)) * (petal ? 0.6 + 0.4 * Math.sin(time * 17 + j) : 1);
          put(LX(wl, s - sg * ln), y, LZ(wl, s - sg * ln), LX(wl, s), y, LZ(wl, s), petal && gp.rally < 0.5 ? TINT.petal : col, k, petal ? 0.026 : 0.006 + 0.006 * R(j, 2)); }
        // 崩れ：風が止む。相手のまわりに粒が浮いて漂う
        if (broken) { const E = S.e; for (let i = 0; i < 18; i++) { const j = 205 + i, cyc = fr(time * 0.22 * (0.6 + R(j, 2)) + R(j, 3)), an = R(j, 0) * TAU + time * 0.5 * (R(j, 1) - 0.5), r = 0.55 + 0.75 * R(j, 1), x = E.x + r * Math.sin(an), z = -(E.z + r * Math.cos(an)), y = 0.15 + cyc * 1.5;
            put(x, y - 0.03, z, x, y, z, TINT.still, 0.5 * gp.on * Math.sin(Math.PI * cyc) * (0.6 + 0.4 * Math.sin(time * 6 + j)), 0.012); } } } }
    if (!gapOn) { gp.on = 0; gp.rally = 0; }
    pGap.visible = gapOn; W.stat.gap = gapOn;
    // ── 手応えの突風（旧：広がる輪）：路面を放射に走る筋 ──
    for (let g = gusts.length - 1; g >= 0; g--) { const G = gusts[g]; G.t += rdt; const u = G.t / G.dur; if (u >= 1) { gusts.splice(g, 1); continue; } const e = 1 - Math.pow(1 - u, 3), fade = (1 - u) * (1 - u);
      for (let i = 0; i < 22; i++) { const j = 225 + ((i + G.seed) % 34), an = (i + R(j, 0)) / 22 * TAU, r1 = G.size * e * (0.55 + 0.45 * R(j, 1)), r0 = Math.max(0.2, r1 - (0.25 + 0.5 * R(j, 2)) * (1 - 0.5 * u)), s = Math.sin(an), c = Math.cos(an), y = 0.04 + 0.1 * R(j, 3);
        put(G.x + r0 * s, y, G.z + r0 * c, G.x + r1 * s, y + 0.03 * e, G.z + r1 * c, G.c, 0.2 * fade * (0.5 + 0.5 * R(j, 2)) * LK, 0.006 + 0.006 * R(j, 1)); } }
    gS.setDrawRange(0, nq * 6); mesh.visible = nq > 0; W.stat.quads = nq; W.stat.gusts = gusts.length;
    if (nq > 0) { gS.attributes.position.needsUpdate = gS.attributes.aB.needsUpdate = gS.attributes.aC.needsUpdate = true; }
  };
  W.clear = () => { nq = 0; gS.setDrawRange(0, 0); mesh.visible = false; pTell.visible = pGap.visible = false; gusts.length = 0; cur.id = 0; gp.on = 0; gp.rally = 0; W.stat.quads = 0; W.stat.gusts = 0; W.stat.tell = W.stat.gap = false; };   // 戦いの始まり・区画の切り替えで全部を消す
  W.setRes = (w, h) => mS.uniforms.uRes.value.set(w, h);
  return W;
}
