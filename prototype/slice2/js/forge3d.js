// forge3d.js（GA、docs/146 §15）：鍛えの場（3D）。人は映さず、金床の上の赤めた鋼を寄りで撮る。オーナー 2026-12-14「抜本的に作り直してよ」。
//   描き方：場を HDR（半精度）の板へ描き、1/4 の板でぼかしを作って、被写界深度（奥ほどぼかす）・グロー（明るい所のにじみ）・陽炎（熱い所の上の揺らぎ）を合わせ、最後にトーンを整える。
//   光は炉（後ろ）と鉄（赤めた鋼・当たり）だけ。鉄は PBR（金属・粗さ）で、炉の色の映り込み（環境の板）を持つ。
//   鋼：反る前のまっすぐな細長い鋼（先へ細る）。温度の勾配で自ら光る（芯は黄白 → 縁へ橙 → 深い赤）。鱗は薄く割れた黒い皮（割れ目が明るい）で、打つと剥がれる。
//   打つ：画の外の手元から鍛えた頭の槌が弧で入る。当たりで白く跳ね、火花は短命で明るい筋（動きのぶれ）が多く細かく散る。画が止まり揺れる。
//   焼き入れ（国宝刀以上の最後）：水面の線が画を横切る寄りへ切り替え、鋼が斜めに入って水が裂け、白い蒸気が爆ぜて画の半分を覆う。刃文が浮かぶ（神器刀は属性の色が走る）。
//   ?forge3d=0 で障子（forge_lux.js）。
(function () {
  'use strict';
  const R = window.RIDE = window.RIDE || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hr = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const ON = (() => { try { return new URLSearchParams(location.search).get('forge3d') !== '0'; } catch (e) { return true; } })();
  const ELEMC = { wind: [0.45, 1.0, 0.8], thunder: [0.55, 0.65, 1.0], fire: [1.0, 0.45, 0.15] };
  const QUAD_VS = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  // ── 角の丸い箱（面取り）：箱の点を内の箱へ寄せ、半径 r の丸みへ押し出す。bulge：±x の面を丸く膨らませる（槌の打つ面）
  function rbox(THREE, w, h, d, r, seg, bulge) {
    const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd)); const n = v.clone().sub(c); if (n.lengthSq() > 1e-12) n.normalize().multiplyScalar(r); v.copy(c).add(n);
      if (bulge) { const ax = Math.abs(v.x) / (w / 2); if (ax > 0.97) v.x += Math.sign(v.x) * bulge * (1 - Math.min(1, (v.y * v.y) / (h * h / 4) + (v.z * v.z) / (d * d / 4))); }
      p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g; }
  function rimify(m, col, k) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 rN = normalize(vNormal), rV = normalize(vViewPosition); totalEmissiveRadiance += vec3(' + col + ') * pow(1.0 - clamp(dot(rN, rV), 0.0, 1.0), 5.0) * (0.35 + 0.65 * clamp(rN.y * 0.5 + 0.5 - rN.x * 0.3, 0.0, 1.0)) * ' + k + '; }'); }; return m; }   /* 炉の照り返しの縁光（上と炉の側ほど強い） */
  // ── 粗さの板（使い込んだ鉄の上の面：細かい傷と、真ん中ほど打たれて磨かれる）
  function scratchTex(THREE, seed) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const a = hr(i, seed) * 6.28, l = 6 + 40 * hr(i, seed + 1), X = hr(i, seed + 2) * 256, Y = hr(i, seed + 3) * 256, k = hr(i, seed + 4); x.strokeStyle = k > 0.5 ? `rgba(110,110,110,${0.12 + 0.15 * k})` : `rgba(190,190,190,${0.08 + 0.12 * k})`; x.lineWidth = 0.6 + k; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); }
    const g = x.createRadialGradient(128, 128, 10, 128, 128, 150); g.addColorStop(0, 'rgba(30,30,30,0.55)'); g.addColorStop(1, 'rgba(30,30,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  // ── 金床の肌（キャンバスで焼く）：上は使い込んで磨かれた面に打ち跡のへこみと擦れ、横は鍛えたままの斑の肌
  function anvTex(THREE) { const S = 512, mk = (bg) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, S, S); return [c, x]; }, blob = (x, X, Y, r, col) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); };
    const [tb, xb] = mk('#808080'), [tr, xr] = mk('#a8a8a8'), [sb, xs] = mk('#808080'), [sr, xsr] = mk('#c8c8c8'), [sc, xsc] = mk('#3a3633');
    { const g = xr.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S * 0.48); g.addColorStop(0, 'rgba(105,105,105,0.95)'); g.addColorStop(0.7, 'rgba(130,130,130,0.75)'); g.addColorStop(1, 'rgba(90,90,90,0.2)'); xr.fillStyle = g; xr.fillRect(0, 0, S, S); }   /* 上の面：真ん中ほど打たれて磨かれる */
    for (let i = 0; i < 1400; i++) { const a = hr(i, 71) * 6.28, l = 4 + 60 * Math.pow(hr(i, 72), 2), X = hr(i, 73) * S, Y = hr(i, 74) * S, k = hr(i, 75); xr.strokeStyle = k > 0.55 ? `rgba(150,150,150,${0.1 + 0.25 * k})` : `rgba(10,10,10,${0.15 + 0.2 * k})`; xr.lineWidth = 0.5 + 1.2 * k; xr.beginPath(); xr.moveTo(X, Y); xr.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); xr.stroke(); }
    for (let i = 0; i < 170; i++) { const r = 5 + 16 * hr(i, 76), X = S / 2 + (hr(i, 77) + hr(i, 78) - 1) * S * 0.45, Y = S / 2 + (hr(i, 79) + hr(i, 80) - 1) * S * 0.4; blob(xb, X, Y, r, `rgba(0,0,0,${0.12 + 0.22 * hr(i, 81)})`); blob(xb, X - r * 0.35, Y - r * 0.35, r * 0.6, 'rgba(255,255,255,0.08)'); blob(xr, X, Y, r * 0.9, 'rgba(60,60,60,0.35)'); }   /* 打ち跡：浅いへこみ */
    for (let i = 0; i < 520; i++) { const r = 6 + 40 * hr(i, 82), X = hr(i, 83) * S, Y = hr(i, 84) * S, k = hr(i, 85); blob(xs, X, Y, r, k > 0.5 ? `rgba(255,255,255,${0.06 + 0.1 * k})` : `rgba(0,0,0,${0.08 + 0.12 * k})`); blob(xsc, X, Y, r, k > 0.7 ? `rgba(90,44,20,${0.18 * k})` : k < 0.25 ? `rgba(8,8,8,${0.4})` : `rgba(70,66,62,${0.2 * k})`); blob(xsr, X, Y, r * 0.7, k > 0.6 ? 'rgba(255,255,255,0.1)' : 'rgba(60,60,60,0.12)'); }   /* 横：鍛えた肌、錆の斑 */
    const T = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, cs = T(sc); cs.colorSpace = THREE.SRGBColorSpace; return { topB: T(tb), topR: T(tr), sideB: T(sb), sideR: T(sr), sideC: cs }; }
  function chip(g, w, h, d) { const p = g.attributes.position, v = new THREE_V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const ex = Math.abs(v.x) > w / 2 - 0.018, ez = Math.abs(v.z) > d / 2 - 0.018; if (v.y > h / 2 - 0.02 && (ex || ez)) { const n = hr(Math.floor(v.x * 55) + 7 * Math.floor(v.z * 55), 91); if (n > 0.55) { const k = (n - 0.55) / 0.45; v.y -= 0.004 + 0.012 * k; if (ex) v.x -= Math.sign(v.x) * 0.006 * k; if (ez) v.z -= Math.sign(v.z) * 0.006 * k; } } p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }   /* 縁の欠け */
  let THREE_V = null;
  // ── 鋼（まっすぐな細長い板、先へ細る、上に鎬の山）：u＝長さ（0 茎 → 1 切先）、v＝幅（0〜1）
  function barGeo(THREE, L, W, TH) { const NU = 70, NV = 8, P = [], UV = [], I = [];
    const wAt = (u) => u < 0.12 ? W * 0.55 : u > 0.9 ? W * (1 - 0.62 * ((u - 0.9) / 0.1)) * (1 - 0.25 * u) : W * (1 - 0.25 * u);
    for (let s = 0; s < 2; s++) for (let i = 0; i <= NU; i++) { const u = i / NU, w = wAt(u); for (let j = 0; j <= NV; j++) { const v = j / NV, z = (v - 0.5) * w, y = s ? TH * (1 - Math.pow(Math.abs(v - 0.42) / 0.58, 2) * 0.7) : 0; P.push(u * L, y, z); UV.push(u, v); } }
    const row = NV + 1, off = (NU + 1) * row; for (let s = 0; s < 2; s++) for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = s * off + i * row + j, b = a + row; if (s) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let i = 0; i < NU; i++) for (const j of [0, NV]) { const a = i * row + j, b = a + row, c = off + i * row + j, d = c + row; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
  // 鋼の描き方：温度で自ら光る。鱗（割れた黒い皮）と、打った所の白い跳ね、冷えた後の地と刃文
  const BAR_VS = 'varying vec2 vU; varying vec3 vN, vW; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const BAR_FS = `uniform float uHeat, uTime, uCool, uScaleK, uHam, uHead, uFlash; uniform float uHU[8], uHT[8]; uniform vec3 uFlashCol, uForge; varying vec2 vU; varying vec3 vN, vW;
    vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
    float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    vec2 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = h2(i + g), r = g + o - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = i + g; } else if (d < d2) d2 = d; } return vec2(sqrt(d2) - sqrt(d1), h1(id)); }
    vec3 bb(float T){ T = clamp(T, 0.0, 1.4); vec3 c = mix(vec3(0.25, 0.012, 0.0), vec3(2.2, 0.36, 0.03), smoothstep(0.15, 0.55, T)); c = mix(c, vec3(4.2, 2.1, 0.55), smoothstep(0.5, 0.85, T)); return mix(c, vec3(7.0, 6.0, 4.6), smoothstep(0.85, 1.25, T)); }   /* 温度 → 光の色（深い赤 → 橙 → 黄 → 白） */
    void main(){ float u = vU.x, v = vU.y, across = 1.0 - pow(abs(v - 0.5) * 2.0, 2.0), tip = 1.0 - 0.25 * smoothstep(0.8, 1.0, u), tang = smoothstep(0.06, 0.14, u);
      float prof = exp(-pow((u - 0.56) / 0.36, 2.0)), hb0 = 0.7 + 0.05 * sin(u * 40.0) + 0.03 * sin(u * 97.0), edge = smoothstep(hb0 - 0.05, hb0 + 0.05, v), grain = vn(vec2(u * 190.0, v * 9.0)) * 0.6 + vn(vec2(u * 520.0, v * 22.0)) * 0.4;
      float T = uHeat * (0.42 + 0.72 * prof) * (0.78 + 0.22 * across) * tip * (0.55 + 0.45 * tang) * (1.0 - 0.2 * edge) * (0.9 + 0.16 * grain) * (0.95 + 0.08 * vn(vec2(u * 30.0 - uTime * 0.6, v * 4.0)));   /* 温度の段：中ほど黄白 → 橙 → 赤 → 両端は暗い赤。刃の側は薄いので少し冷めて、波打つ境（刃文の気配）。地肌の流れ */
      float flash = 0.0, strip = 0.0; for (int i = 0; i < 8; i++) { float a = uTime - uHT[i]; if (a >= 0.0 && uHT[i] > -1.0) { float d = abs(u - uHU[i]) * 9.0; flash += exp(-d * d) * exp(-a / 0.09) * 0.55; strip = max(strip, smoothstep(0.35, 0.6, exp(-d * d * 0.2) * (0.6 + 0.8 * vn(vec2(u * 40.0, v * 5.0)))) * smoothstep(0.0, 0.08, a)); } }   /* 打った所：白く跳ねる・鱗が剥がれる */
      T += flash;
      vec2 sp = vec2(u * 34.0, v * 4.2); sp += vec2(vn(sp * 0.45 + 2.3), vn(sp * 0.45 + 7.9)) * 2.2; vec2 c = cell(sp * (0.75 + 0.6 * vn(vec2(u * 5.0, 1.7)))); float pch = smoothstep(0.32, 0.62, vn(vec2(u * 9.0, v * 2.0) + 4.0) * 0.7 + vn(vec2(u * 23.0, v * 6.0)) * 0.3); float flake = step(0.22, c.y) * pch * (1.0 - strip) * uScaleK, crack = 1.0 - smoothstep(0.02, 0.07, c.x);   /* 鱗：割れた黒い皮。割れ目は下の鉄の光が漏れて明るい */
      vec3 em = bb(T) * mix(1.0, mix(0.07, 0.9, crack), flake) * (1.0 - uCool);
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW), Lf = normalize(uForge - vW); if (dot(N, V) < 0.0) N = -N;
      vec3 steel = vec3(0.035, 0.036, 0.04) * (0.6 + 0.8 * max(dot(N, Lf), 0.0)) + vec3(1.0, 0.45, 0.15) * pow(max(dot(reflect(-Lf, N), V), 0.0), 40.0) * 1.6;   /* 冷えた鋼：暗い地に炉の映り */
      float hb = 0.72 + 0.05 * sin(u * 40.0) + 0.03 * sin(u * 97.0), ha = smoothstep(hb - 0.02, hb + 0.02, v);   /* 刃文：刃の側の白い帯（波打つ境） */
      vec3 cool = steel + vec3(0.6, 0.62, 0.66) * ha * 0.22 * uCool + uFlashCol * uFlash * (0.4 + ha);
      float d = (1.0 - u) - uHead; cool += mix(vec3(1.0, 0.85, 0.6), uFlashCol, step(0.01, uFlash)) * exp(-d * d / 0.004) * exp(-pow((v - hb) / 0.05, 2.0)) * uHam * 6.0;   /* 刃文に沿って光が走る */
      gl_FragColor = vec4(em + cool * uCool, 1.0); }`;

  function forge3d(THREE, s) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 390 / 844, 0.05, 20), el4 = s.tier >= 4 && R.forgeShow && R.forgeShow.kit ? R.forgeShow.kit.elemOf(s) : null;
    // 環境（映り込みの元）：暗い部屋に、後ろの低い所の炉の口だけが明るい
    let envTex = null; { const es = new THREE.Scene(), sp = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vD; void main(){ vec3 f = normalize(vec3(0.74, 0.03, -0.68)); float k = pow(max(dot(vD, f), 0.0), 18.0); vec3 c = vec3(0.012, 0.008, 0.006) + vec3(3.5, 1.1, 0.25) * k + vec3(0.06, 0.025, 0.01) * smoothstep(-0.2, 0.4, vD.y); gl_FragColor = vec4(c, 1.0); }' })); es.add(sp);
      const pm = new THREE.PMREMGenerator(window.__slice.renderer); envTex = pm.fromScene(es, 0.02).texture; pm.dispose(); sp.geometry.dispose(); sp.material.dispose(); }
    scene.environment = envTex; scene.environmentIntensity = 0.55;
    // 光：炉（後ろ左の低い所、強い橙）、鋼（金床の上の赤い光）、当たり（白い跳ね）。ほかの光は置かない
    const tier = s.tier | 0, FT = Math.min(1, Math.max(0, (tier - 1) / 3)), FP = new THREE.Vector3(2.6, -0.25, -2.4), forgeL = new THREE.PointLight(new THREE.Color(0xff6a24).lerp(new THREE.Color(0xffe2b8), FT * FT * 0.8), 14, 0, 2); forgeL.position.copy(FP); scene.add(forgeL);   /* 炉：鋼と金床の奥（画の中）。高い段ほど火が白い */
    const barL = new THREE.PointLight(0xff5a1a, 0.9, 0, 2); scene.add(barL); const bounceL = new THREE.PointLight(0xff7a3a, 0.35, 0, 2); scene.add(bounceL);   /* 床と鋼からの照り返し（手前の低い所、弱い） */ const hitL = new THREE.PointLight(0xffd8a0, 0, 0.32, 2);   /* 当たりの光は近くだけ（柄まで白くしない） */ scene.add(hitL);
    const G = new THREE.Group(); G.rotation.y = 1.0; scene.add(G);   /* 鋼と金床は画の奥へ斜めに伸びる */
    // 金床：重い鉄の塊（面取り）、上の面は使い込んで光る。下は木の台（切り株）
    THREE_V = THREE.Vector3; const AT = anvTex(THREE);
    const anvTop = rimify(new THREE.MeshStandardMaterial({ color: 0x4a4642, metalness: 1.0, roughness: 1.0, roughnessMap: AT.topR, bumpMap: AT.topB, bumpScale: 1.2, envMapIntensity: 0.6 }), '1.0, 0.4, 0.12', '0.12');
    const anvSide = rimify(new THREE.MeshStandardMaterial({ color: 0x8a8a8a, map: AT.sideC, metalness: 0.85, roughness: 1.0, roughnessMap: AT.sideR, bumpMap: AT.sideB, bumpScale: 2.5, envMapIntensity: 0.8 }), '1.0, 0.38, 0.1', '0.45');
    const anv = new THREE.Mesh(chip(rbox(THREE, 0.62, 0.3, 0.3, 0.012, 26, 0), 0.62, 0.3, 0.3), [anvSide, anvSide, anvTop, anvSide, anvSide, anvSide]); anv.position.set(0.05, -0.15, 0); G.add(anv);   /* 重い鉄の塊：角は小さく面取り、縁は欠ける */
    const woodM = new THREE.MeshStandardMaterial({ color: 0x140b06, metalness: 0, roughness: 0.9, envMapIntensity: 0.35 }), stump = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.5, 28, 1), woodM); stump.position.set(0.05, -0.55, 0); G.add(stump);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.03, 28, 1, true), anvSide); band.position.set(0.05, -0.34, 0); G.add(band);   /* 台を締める鉄の輪 */
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0x17110c, metalness: 0, roughness: 0.92 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.76; scene.add(floor);
    // 鋼（まっすぐな細長い板）
    const L = 0.95, BW = 0.034, BT = 0.007, BU = { uHeat: { value: 0.85 }, uTime: { value: 0 }, uCool: { value: 0 }, uScaleK: { value: 1 }, uHam: { value: 0 }, uHead: { value: -1 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Vector3(1, 0.8, 0.5) }, uForge: { value: forgeL.position }, uHU: { value: new Array(8).fill(-9) }, uHT: { value: new Array(8).fill(-9) } };
    const bar = new THREE.Mesh(barGeo(THREE, L, BW, BT), new THREE.ShaderMaterial({ uniforms: BU, vertexShader: BAR_VS, fragmentShader: BAR_FS })); bar.position.set(-L * 0.42, 0.001, 0.01); G.add(bar);
    // 槌：鍛えた頭（打つ面は丸く膨らみ、角は面取り）、柄（木）の差し込みと楔。画の外（上）の手元を軸に振る
    const hamM = rimify(new THREE.MeshStandardMaterial({ color: 0x8a847e, metalness: 1.0, roughness: 0.5, roughnessMap: scratchTex(THREE, 11), envMapIntensity: 1.8 }), '1.0, 0.42, 0.13', '1.6'), ham = new THREE.Group(), hh = new THREE.Mesh(rbox(THREE, 0.15, 0.056, 0.056, 0.005, 8, 0.0025), hamM), hd = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.017, 0.55, 14), woodM);
    hd.rotation.x = Math.PI / 2; hd.position.set(0, 0, 0.3); const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.03), hamM); wedge.position.set(0, 0.03, 0); ham.add(hh, hd, wedge); scene.add(ham);
    // 火花：短命で明るい筋（動きのぶれ）。四角を画面の向きに引き伸ばす
    const NS = 1100, sA = new Float32Array(NS * 4 * 3), sB = new Float32Array(NS * 4 * 3), sS = new Float32Array(NS * 4 * 2), sC = new Float32Array(NS * 4 * 3), sW = new Float32Array(NS * 4), sI = [];
    for (let i = 0; i < NS; i++) { const b = i * 4; sS.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); sI.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sA, 3)); sg.setAttribute('aB', new THREE.BufferAttribute(sB, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(sS, 2)); sg.setAttribute('aC', new THREE.BufferAttribute(sC, 3)); sg.setAttribute('aW', new THREE.BufferAttribute(sW, 1)); sg.setIndex(sI);
    const sparks = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,   /* 深さを書く＝被写界深度でぼけない */ uniforms: { uRes: { value: new THREE.Vector2(390, 844) } },
      vertexShader: `attribute vec3 aB, aC; attribute vec2 aS; attribute float aW; uniform vec2 uRes; varying vec3 vC; varying float vE;
        void main(){ vC = aC; vE = aS.y; vec4 a = projectionMatrix * viewMatrix * vec4(position, 1.0), b = projectionMatrix * viewMatrix * vec4(aB, 1.0); vec2 sa = a.xy / a.w, sb = b.xy / b.w, d = (sb - sa) * uRes; float l = length(d); vec2 dir = l > 1e-4 ? d / l : vec2(1.0, 0.0), nrm = vec2(-dir.y, dir.x);
          vec4 p = mix(a, b, aS.x); float wpx = aW; p.xy += (nrm * aS.y * wpx + dir * (aS.x * 2.0 - 1.0) * 1.0) / uRes * 2.0 * p.w; gl_Position = p; }`,
      fragmentShader: 'varying vec3 vC; varying float vE; void main(){ float k = 1.0 - vE * vE; gl_FragColor = vec4(vC * k, 1.0); }' })); sparks.frustumCulled = false; scene.add(sparks);
    // 剥がれる鱗：黒い薄い片（回りながら飛ぶ）
    const NF = 80, flakeG = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.008, 0.005), new THREE.MeshStandardMaterial({ color: 0x0a0807, metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x3a0a00, emissiveIntensity: 0.6 }), NF); flakeG.frustumCulled = false; scene.add(flakeG);
    // 焼き入れの場：水槽（金床から離れた所）、水面（暗い鏡）、水の裂け目の飛沫、蒸気
    const QP = new THREE.Vector3(0, -0.2, -3.2), water = new THREE.Mesh(new THREE.PlaneGeometry(6, 6, 1, 1), new THREE.MeshStandardMaterial({ color: 0x020304, metalness: 0.0, roughness: 0.06 })); water.rotation.x = -Math.PI / 2; water.position.copy(QP); water.visible = false; scene.add(water);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0x1a1009, roughness: 0.8 })); rim.position.set(QP.x, QP.y + 0.02, QP.z + 0.55); rim.visible = false; scene.add(rim);   /* 水槽の手前の縁 */
    const wfx = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uQ: { value: 0 }, uC: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uQ, uC, uT; varying vec2 vP; void main(){ vec2 d = vP - vec2(-0.02, -0.02); float r = length(d * vec2(1.0, 1.6)), q = max(uQ, 0.0), c = 0.0;'
        + ' for (int k = 0; k < 4; k++) { float R = q * (0.55 + 0.35 * float(k)) + 0.015 * float(k), w = 0.006 + 0.02 * q; c += exp(-pow((r - R) / w, 2.0)) * exp(-q * 1.6) * (1.0 - 0.2 * float(k)); }'
        + ' float hot = 1.0 - uC * 0.7, refl = exp(-pow(d.x * (14.0 + 6.0 * sin(vP.y * 40.0 + uT * 20.0)), 2.0)) * smoothstep(-0.02, 0.06, -d.y) * exp(d.y * 3.0) * hot;'
        + ' float core = exp(-dot(d, d) * 900.0) * exp(-q * 3.0); vec3 col = vec3(1.4, 1.2, 1.0) * c * 0.9 + vec3(2.4, 0.8, 0.2) * (refl * 0.9 + c * 0.6 * hot) + vec3(3.0, 2.6, 2.2) * core; gl_FragColor = vec4(col, 1.0); }' }));
    wfx.rotation.x = -Math.PI / 2; wfx.position.set(QP.x, QP.y + 0.002, QP.z); wfx.visible = false; scene.add(wfx);   /* 水面：裂け目から広がる波の輪、鋼の映り込み */
    const smokeTex = (() => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); for (let i = 0; i < 170; i++) { const rr = Math.sqrt(hr(i, 45)) * 0.36, an = hr(i, 46) * 6.28, X = S / 2 + Math.cos(an) * rr * S, Y = S / 2 + Math.sin(an) * rr * S * 0.9, r = (6 + 30 * Math.pow(hr(i, 47), 1.6)) * (1.2 - rr), g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,255,255,${0.1 + 0.25 * hr(i, 49)})`); g.addColorStop(0.6, `rgba(255,255,255,${0.05 + 0.08 * hr(i, 50)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); } return new THREE.CanvasTexture(c); })();   /* 蒸気の塊：小さな渦の粒を寄せた、縁の崩れた形 */
    const NV = 46, steam = [...Array(NV)].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: smokeTex }, uA: { value: 0 }, uW: { value: 0 } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D uMap; uniform float uA, uW; varying vec2 vU; void main(){ float a = texture2D(uMap, vU).a * uA * smoothstep(0.5, 0.15, length(vU - 0.5)); vec3 c = mix(vec3(0.95, 0.94, 0.92), vec3(1.6, 0.6, 0.2), uW * (1.0 - vU.y)); gl_FragColor = vec4(c, min(1.0, a * 1.6)); }' })); m.visible = false; scene.add(m); return m; });
    // 後ろの炉：本当にぼける（被写界深度）ので、明るい炉の口を奥に置くだけ
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.92), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uB: { value: 1 }, uW: { value: FT } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uT, uB, uW; varying vec2 vU;
        float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec2 p = (vU - vec2(0.5, 0.42)) * vec2(2.6, 1.6); float m = smoothstep(0.3, 0.22, length(p * vec2(0.85, 1.6)));   /* 炉の口（土の壁に開いた穴） */
          float coal = vn(p * 9.0 + vec2(0.0, uT * 0.4)) * 0.6 + vn(p * 23.0 - vec2(uT * 0.7, 0.0)) * 0.4, fl = smoothstep(0.2, 0.9, vn(vec2(p.x * 6.0, p.y * 3.0 - uT * 4.0))) * smoothstep(-0.3, 0.2, p.y);   /* 熾火の明滅、上へ揺れる炎の舌 */
          vec3 hot = mix(vec3(2.6, 0.7, 0.12), vec3(4.2, 3.6, 2.8), uW * uW), c = hot * m * uB * (0.35 + 0.9 * coal * smoothstep(0.15, -0.25, p.y) + 0.7 * fl);
          float wall = (0.4 + 0.6 * vn(p * 4.0)) * (0.6 + 0.4 * vn(p * 17.0)), lit = exp(-dot(p * vec2(0.8, 1.3), p * vec2(0.8, 1.3)) * 1.6) * uB; c += (1.0 - m) * vec3(0.22, 0.075, 0.02) * wall * lit;   /* 炉の土壁：口の周りだけ火で照る */
          gl_FragColor = vec4(c, 1.0); }` }));
    mouth.position.copy(FP).add(new THREE.Vector3(0.3, 0.05, -0.35)); scene.add(mouth);
    // 舞う灰と火の粉：炉の熱で上へ漂う（奥のものは被写界深度でぼける）
    const NA = 110, aP = new Float32Array(NA * 3), aCc = new Float32Array(NA * 3), ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(aP, 3)); ag.setAttribute('color', new THREE.BufferAttribute(aCc, 3));
    for (let i = 0; i < NA; i++) { const e = hr(i, 101) < 0.3; aCc.set(e ? [2.4, 0.7, 0.12] : [0.16, 0.1, 0.07], i * 3); }
    const ash = new THREE.Points(ag, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uPx: { value: 1 } },
      vertexShader: 'uniform float uPx; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = uPx * 6.0 / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * smoothstep(0.5, 0.1, d), 1.0); }' })); ash.frustumCulled = false; scene.add(ash);
    // ── 描き先（HDR）とぼかしの板
    let rtM = null, rtA = null, rtB = null; const qS = new THREE.Scene(), qC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qS.add(quad);
    const downM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D t; uniform vec2 px; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vU + px * vec2(1.0, -1.0)).rgb + texture2D(t, vU + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vU + px * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(min(c * 0.25, vec3(40.0)), 1.0); }' });
    const blurM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D t; uniform vec2 dir; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb * 0.227; c += (texture2D(t, vU + dir * 1.38).rgb + texture2D(t, vU - dir * 1.38).rgb) * 0.316; c += (texture2D(t, vU + dir * 3.23).rgb + texture2D(t, vU - dir * 3.23).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }' });
    const compM = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { tS: { value: null }, tD: { value: null }, tB: { value: null }, uA: { value: 1 }, uT: { value: 0 }, uFocus: { value: 1 }, uNear: { value: 0.05 }, uFar: { value: 20 }, uExp: { value: 1 } }, vertexShader: QUAD_VS,
      fragmentShader: `uniform sampler2D tS, tD, tB; uniform float uA, uT, uFocus, uNear, uFar, uExp; varying vec2 vU;
        float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
        float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
        vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        void main(){
          float hot = dot(texture2D(tB, vU - vec2(0.0, 0.035)).rgb, vec3(0.3, 0.5, 0.2)); vec2 hz = (vec2(vn(vU * vec2(40.0, 26.0) + vec2(0.0, -uT * 3.0)), vn(vU * vec2(26.0, 40.0) + vec2(uT * 2.0, -uT * 4.0))) - 0.5) * 0.006 * smoothstep(0.4, 2.5, hot);   /* 陽炎：熱い所の上の揺らぎ */
          vec3 sharp = texture2D(tS, vU + hz).rgb, blur = texture2D(tB, vU + hz).rgb; float z = lin(texture2D(tD, vU).x), k = smoothstep(0.25, 1.4, abs(z - uFocus) / uFocus * 2.2) * (z < uFocus ? 0.3 : 1.0);   /* 被写界深度：焦点から離れるほどぼかす */
          vec3 c = mix(sharp, blur, k) + max(blur - 0.9, 0.0) * 0.55 + blur * 0.05;   /* グロー */
          vec2 q = vU - 0.5; c *= 0.55 + 0.45 * smoothstep(0.9, 0.2, length(q * vec2(1.0, 0.8)));
          c = aces(c * uExp); gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), uA); }` });
    function ensure(r) { const sz = r.getSize(new THREE.Vector2()), pr = Math.min(1.5, r.getPixelRatio()), W = Math.round(sz.x * pr), H = Math.round(sz.y * pr); cam.aspect = sz.x / sz.y; cam.updateProjectionMatrix(); sparks.material.uniforms.uRes.value.set(W, H); ash.material.uniforms.uPx.value = H * 0.012;
      if (rtM && rtM.width === W && rtM.height === H) return; [rtM, rtA, rtB].forEach((x) => x && x.dispose()); const o = { type: THREE.HalfFloatType, depthBuffer: false };
      rtM = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); rtM.depthTexture = new THREE.DepthTexture(W, H); rtA = new THREE.WebGLRenderTarget(Math.ceil(W / 4), Math.ceil(H / 4), o); rtB = new THREE.WebGLRenderTarget(Math.ceil(W / 4), Math.ceil(H / 4), o); }
    const pass = (r, m, to) => { quad.material = m; r.setRenderTarget(to); r.render(qS, qC); };
    // ── 動き
    const hitU = (i, n) => 0.3 + 0.48 * (n > 1 ? i / (n - 1) : 0.5), W3 = (x, y, z) => G.localToWorld(new THREE.Vector3(x, y, z)), barW = (u) => W3(-L * 0.42 + u * L, 0.008, 0.01), dum = new THREE.Object3D();
    function pose(t, plan) {
      const st = plan.st, n = st.length, quench = st.some((x) => x.heavy), tq = quench ? st[n - 1].t : 99, strikes = quench ? st.slice(0, n - 1) : st; G.updateMatrixWorld(true);
      // 槌：直前 0.09 秒で振り下ろし、当たりで止め、跳ねて抜ける
      let hk = 1, hi = 0; strikes.forEach((x, i) => { const a = t - x.t; if (a > -0.2 && a < 0.32) { const k = a < -0.09 ? 0.55 + 0.45 * ((-a - 0.09) / 0.11) : a < 0 ? 0.55 * Math.pow(-a / 0.09, 2.2) : a < 0.05 ? 0 : sm(0.05, 0.32, a); if (k < hk) { hk = k; hi = i; } } });   /* 重なる時は当たりに近い方 */
      const hp = barW(hitU(hi, n)).add(new THREE.Vector3(0, 0.036, 0)), piv = hp.clone().add(new THREE.Vector3(0.2, 0.62, -0.14)), ax = new THREE.Vector3(1, 0, 1).normalize(), head = piv.clone().add(hp.clone().sub(piv).applyAxisAngle(ax, -1.65 * hk));
      ham.position.copy(head); ham.lookAt(piv); ham.visible = hk < 0.99 && !(quench && t >= tq - 0.12);
      // 当たり：白い光・鋼の跳ね
      let hit = 0; strikes.forEach((x) => { const a = t - x.t; if (a >= 0) hit += (x.who === 's' ? 1.0 : 0.65) * Math.exp(-a / 0.06); }); hitL.intensity = hit * 1.1; hitL.position.copy(barW(hitU(hi, n))).lerp(cam.position, 0.12).add(new THREE.Vector3(0, 0.03, 0));   /* 当たりの光：槌の柄に近づけない（手前の低い所） */
      for (let i = 0; i < 8; i++) { BU.uHU.value[i] = i < strikes.length ? hitU(i, n) : -9; BU.uHT.value[i] = i < strikes.length ? strikes[i].t : -9; }
      const cool = quench ? sm(tq + 0.02, tq + 0.4, t) : 0; BU.uTime.value = t; BU.uHeat.value = 0.72 * (1 - 0.05 * strikes.filter((x) => t >= x.t).length); BU.uCool.value = cool;
      BU.uHam.value = quench ? sm(tq + 0.12, tq + 0.3, t) : 0; BU.uHead.value = quench ? 1.06 - 1.2 * sm(tq + 0.1, tq + 0.5, t) : -1; BU.uFlash.value = tier >= 4 && quench ? 0.9 * sm(tq + 0.12, tq + 0.22, t) * (1 - 0.6 * sm(tq + 0.3, tq + 0.5, t)) : 0; BU.uFlashCol.value.set(...(el4 ? ELEMC[el4] : [1, 0.92, 0.75]));   /* 最高の段だけ：蒸気の中で刃が一瞬光る */
      barL.intensity = 1.3 * (1 - cool) + hit * 0.5; bounceL.intensity = (0.45 + hit * 0.4) * (1 - cool); bounceL.position.copy(cam.position).add(new THREE.Vector3(0, -0.35, 0)); barL.position.copy(barW(0.5)).add(new THREE.Vector3(0, 0.12, 0));
      // 火花：短命で明るい筋。当たりで一瞬多く強く、すぐ散る。一部は床で跳ねる
      let np = 0; const g = 9.8, fy = -0.76, TK = (0.75 + 0.2 * tier) * (tier >= 4 ? 1.45 : 1), LK = tier >= 4 ? 1.35 : 1;
      const put = (p0, p1, c, w) => { if (np >= NS) return; for (let q = 0; q < 4; q++) { const k = np * 4 + q; sA.set(p0, k * 3); sB.set(p1, k * 3); sC.set(c, k * 3); sW[k] = w; } np++; };
      const scol = (T, k) => { const a = T > 0.55 ? [4.6, 2.1, 0.45] : [1.5, 0.22, 0.03], b = T > 0.55 ? [7.0, 6.0, 4.2] : [4.6, 2.1, 0.45], f = T > 0.55 ? (T - 0.55) / 0.45 : T / 0.55; return [(a[0] + (b[0] - a[0]) * f) * k, (a[1] + (b[1] - a[1]) * f) * k, (a[2] + (b[2] - a[2]) * f) * k]; };   /* 白 → 黄 → 赤 → 消える */
      strikes.forEach((x, si) => { const a0 = t - x.t; if (a0 < 0 || a0 > 1.0) return; const esc = 1 + 0.35 * si / Math.max(1, strikes.length - 1), N = Math.round((x.who === 's' ? 120 : 60) * TK * esc), o = barW(hitU(si, n)).add(new THREE.Vector3(0, 0.012, 0));   /* 打つごとに強く */
        for (let j = 0; j < N && np < NS - 6; j++) { const k = j + si * 97, dl = 0.03 * Math.pow(hr(k, 19), 2), life = (0.1 + 0.55 * Math.pow(hr(k, 3), 2.4)) * (0.85 + 0.1 * tier) * esc * LK, A = a0 - dl; if (A < 0 || A > life) continue;
          const th = hr(k, 5) * Math.PI * 2 + 0.6 * Math.sin(j * 1.7 + si), el = 0.03 + 1.15 * Math.pow(hr(k, 9), 1.3), v = (0.25 + 3.1 * Math.pow(hr(k, 7), 2.2)) * (x.who === 's' ? 1.15 : 1), jx = (hr(k, 33) - 0.5) * 0.03, jz = (hr(k, 35) - 0.5) * 0.03;
          const vx = Math.cos(th) * Math.cos(el) * v, vz = Math.sin(th) * Math.cos(el) * v, vy = Math.sin(el) * v, af = (vy + Math.sqrt(vy * vy + 2 * g * (o.y - fy))) / g, vb = (g * af - vy) * (0.25 + 0.2 * hr(k, 43));
          const P = (a) => { a = Math.max(0, a); if (a < af) return [o.x + jx + vx * a, o.y + vy * a - 0.5 * g * a * a, o.z + jz + vz * a]; const b = a - af; return [o.x + jx + vx * (af + b * 0.45), Math.max(fy + 0.002, fy + vb * b - 0.5 * g * b * b), o.z + jz + vz * (af + b * 0.45)]; };   /* 重力で垂れる弧、床で跳ねる */
          const br = hr(k, 41) < 0.2 && v > 1.0, tb = life * (0.35 + 0.3 * hr(k, 45));   /* はぜ：途中で小さく枝分かれして消える */
          if (br && A > tb) { const ca = A - tb, pb = P(tb); if (ca < 0.09) for (let m = 0; m < 4; m++) { const u = hr(k * 5 + m, 47) * 6.28, w2 = hr(k * 5 + m, 49) * 2 - 1, cv = 0.5 + 0.6 * hr(k * 5 + m, 53), dx = Math.cos(u) * Math.sqrt(1 - w2 * w2) * cv, dy = w2 * cv, dz = Math.sin(u) * Math.sqrt(1 - w2 * w2) * cv, q = (c) => [pb[0] + dx * c, pb[1] + dy * c - 4.9 * c * c, pb[2] + dz * c], kk = 1 - ca / 0.09; put(q(Math.max(0, ca - 0.012)), q(ca), scol(0.9 * kk + 0.1, 0.9 * kk), 0.55); } continue; }
          const T = 1 - A / life, kk = (0.45 + 0.55 * hr(k, 15)) * Math.min(1, T * 2.5), w = 0.55 + 1.9 * Math.pow(hr(k, 37), 2.5), dt = (0.006 + 0.022 * hr(k, 39)) * (0.6 + 0.4 * v / 3.0), c = scol(T, kk);
          put(P(A - 2 * dt), P(A - dt), [c[0] * 0.45, c[1] * 0.4, c[2] * 0.35], w * 0.75); put(P(A - dt), P(A), c, w); } });
      // 鱗の片
      let nf = 0; strikes.forEach((x, si) => { const a0 = t - x.t; if (a0 < 0 || a0 > 0.6) return; const o = barW(hitU(si, n)); for (let j = 0; j < 14 && nf < NF; j++) { const th = hr(j + si * 5, 21) * 6.28, v = 0.5 + 1.1 * hr(j + si, 23);
        dum.position.set(o.x + Math.cos(th) * v * a0, Math.max(fy, o.y + 0.01 + (0.6 + 0.8 * hr(j, 25)) * a0 - 4.9 * a0 * a0), o.z + Math.sin(th) * v * a0); dum.rotation.set(a0 * 20 * hr(j, 27), a0 * 17, a0 * 11 * hr(j, 29)); dum.scale.setScalar(0.8 + 0.8 * hr(j, 31)); dum.updateMatrix(); flakeG.setMatrixAt(nf++, dum.matrix); } });
      flakeG.count = nf; flakeG.instanceMatrix.needsUpdate = true;
      // 焼き入れ：水面の線が画を横切る寄りへ。鋼が斜めに入り、水が裂け、蒸気が爆ぜる
      const QM = quench && t >= tq - 0.12; water.visible = wfx.visible = QM; rim.visible = false;
      if (QM) { if (bar.parent !== scene) { G.remove(bar); scene.add(bar); } const q = 0.12 * sm(tq - 0.12, tq - 0.03, t) + 0.88 * sm(tq - 0.03, tq + 0.05, t); bar.rotation.order = 'ZYX'; bar.rotation.set(Math.PI / 2, 0, -0.95); bar.position.set(QP.x - 0.33, QP.y + 0.72 - 0.3 * q, QP.z + 0.02);   /* 水の上で一瞬止まり（静けさ）、一気に沈める */   /* 面をこちらへ、切先を下へ */
        const qa = t - tq, ent = new THREE.Vector3(QP.x - 0.02, QP.y, QP.z + 0.02); wfx.material.uniforms.uQ.value = qa; wfx.material.uniforms.uC.value = cool; wfx.material.uniforms.uT.value = t;
        steam.forEach((m, j) => { const a = qa - 0.0025 * j; m.visible = a > 0; if (a <= 0) return; const ex = 1 - Math.exp(-a / 0.07), sw = Math.sin(a * 5.0 + j * 1.3) * a * 0.35, sx = (hr(j, 51) - 0.5) * (0.1 + ex * 0.7) + sw, sy = ex * (0.2 + 0.45 * hr(j, 53)) + a * a * 1.6 + a * 0.5 + 0.03, sc = 0.12 + ex * (0.55 + 0.5 * hr(j, 55)) + a * 0.55; m.position.set(ent.x + sx + 0.16 * ex, ent.y + sy, ent.z - 0.28 + 0.24 * hr(j, 57)); m.scale.setScalar(sc * 1.2); m.quaternion.copy(cam.quaternion); m.rotateZ(hr(j, 59) * 6.28 + a * (hr(j, 60) - 0.5) * 3.0);
          m.material.uniforms.uA.value = Math.min(1, a * 14) * Math.max(0, 1 - a / 1.0) * (0.1 + 0.35 * Math.exp(-a / 0.06)) * (j < 14 ? 1.3 : 1.0) * 0.55; m.material.uniforms.uW.value = Math.exp(-a / 0.25) * (1 - cool * 0.5); });   /* 蒸気：白く爆ぜて、下は鋼の熱で赤く照る */
        for (let j = 0; j < 120 && np < NS && qa > 0; j++) { const life = 0.2 + 0.3 * hr(j, 61); if (qa > life) continue; const th = (hr(j, 63) - 0.5) * 2.2, v = 0.4 + 0.9 * hr(j, 65), vx = Math.sin(th) * v, vy = Math.cos(th) * v * 1.2, vz = (hr(j, 67) - 0.5) * 0.6;   /* 水の裂け目の飛沫 */
          const P = (a) => [ent.x + vx * a, ent.y + vy * a - 4.9 * a * a, ent.z + vz * a], kk = 0.9 * (1 - qa / life); for (let k = 0; k < 4; k++) { sA.set(P(Math.max(0, qa - 0.015)), (np * 4 + k) * 3); sB.set(P(qa), (np * 4 + k) * 3); sC.set([1.6 * kk, 1.7 * kk, 1.9 * kk], (np * 4 + k) * 3); sW[np * 4 + k] = 0.8; } np++; }
        for (let j = 0; j < 0 && qa > 0; j++) { const d0 = 0.004 * j, life = 0.22 + 0.25 * hr(j, 111), a = qa - d0; if (a < 0 || a > life) continue; const vx = (hr(j, 113) - 0.5) * 1.2, vy = 1.4 + 2.0 * hr(j, 115), vz = -0.1 - 0.3 * hr(j, 117), dr = 4.0, P = (b) => { const e = (1 - Math.exp(-dr * b)) / dr; return [ent.x + vx * e + 0.04 * Math.sin(b * 30 + j), ent.y + vy * e, ent.z + vz * e]; }, kk = 0.2 * (1 - a / life) * Math.min(1, a * 30);   /* 蒸気の噴き上がり：太く白い筋が速く上へ、すぐ鈍る */
          put(P(Math.max(0, a - 0.05)), P(a), [1.3 * kk, 1.28 * kk, 1.25 * kk], 7 + 10 * hr(j, 119)); } }
      else { steam.forEach((m) => { m.visible = false; }); if (bar.parent !== G) { scene.remove(bar); G.add(bar); bar.rotation.order = 'XYZ'; bar.rotation.set(0, 0, 0); bar.position.set(-L * 0.42, 0.001, 0.01); } }
      for (let i = np; i < NS; i++) sC.fill(0, i * 12, i * 12 + 12); sg.attributes.position.needsUpdate = sg.attributes.aB.needsUpdate = sg.attributes.aC.needsUpdate = sg.attributes.aW.needsUpdate = true; sg.setDrawRange(0, Math.max(6, np * 6));
      // 炉の呼吸（溜め）と灰
      const breath = 0.82 + 0.18 * Math.sin(t * 4.2 - 1.2) * (1 - sm(0.2, 0.5, t)) + 0.22 * sm(0.05, 0.35, t) + 0.1 * Math.min(1, hit), fb = (1 - FT * 0.15) * breath; forgeL.intensity = 8 * fb * (1 + 0.4 * FT); mouth.material.uniforms.uB.value = fb * (1 + 0.3 * FT);
      for (let i = 0; i < NA; i++) { const sp = 0.05 + 0.12 * hr(i, 103), y0 = hr(i, 105) * 1.6, y = -0.7 + ((y0 + t * sp) % 1.6); aP.set([-0.4 + 2.6 * hr(i, 107) + 0.05 * Math.sin(t * 1.3 + i), y, -2.0 + 2.6 * hr(i, 109) + 0.05 * Math.cos(t * 1.1 + i * 2.0)], i * 3); } ag.attributes.position.needsUpdate = true; ash.visible = !QM;
      // カメラ：寄り・低い角度、打つごとに回り、当たりで止まり揺れ、最後に引く
      const nh = strikes.filter((x) => t >= x.t).length, rot = -0.3 + 0.08 * nh, shake = hit * 0.0035 * (1 + 0.3 * Math.max(0, nh - 1)), Dk = 1 + 0.55 * sm(plan.D - 0.3, plan.D + 0.25, t), ctg = barW(0.5).add(new THREE.Vector3(0, -0.02, 0)), az = 2.5 + rot, elv = 0.25, DD = 1.1 * Dk;
      cam.position.set(ctg.x + Math.cos(az) * Math.cos(elv) * DD + Math.sin(t * 90) * shake, ctg.y + Math.sin(elv) * DD + Math.cos(t * 77) * shake, ctg.z + Math.sin(az) * Math.cos(elv) * DD); cam.lookAt(ctg); let focus = DD;
      if (QM) { const qa = t - tq; cam.position.set(QP.x + 0.04, QP.y + 0.2 + 0.03 * qa, QP.z + 2.5 + 0.2 * qa); cam.lookAt(QP.x - 0.04, QP.y + 0.3, QP.z); focus = 2.5; mouth.position.set(QP.x - 1.6, QP.y + 0.3, QP.z - 2.2); forgeL.position.set(QP.x - 1.4, QP.y + 0.5, QP.z - 1.2); }   /* 焼き入れの寄り：水面の高さから（水面の線が画を横切る） */
      else { mouth.position.copy(FP).add(new THREE.Vector3(0.3, 0.05, -0.35)); forgeL.position.copy(FP); }
      mouth.lookAt(cam.position); mouth.material.uniforms.uT.value = t;
      return { hit, focus }; }
    return {
      v2: true,
      render(r, t, plan, a) { if (a <= 0) return; ensure(r); const o = pose(t, plan);
        const cc = new THREE.Color(), ca = r.getClearAlpha(), rt0 = r.getRenderTarget(), ac = r.autoClear; r.getClearColor(cc); r.autoClear = true;
        r.setRenderTarget(rtM); r.setClearColor(0x000000, 1); r.render(scene, cam);
        downM.uniforms.t.value = rtM.texture; downM.uniforms.px.value.set(1 / rtM.width, 1 / rtM.height); pass(r, downM, rtA);
        for (let i = 0; i < 2; i++) { blurM.uniforms.t.value = rtA.texture; blurM.uniforms.dir.value.set(1 / rtA.width * (1 + i), 0); pass(r, blurM, rtB); blurM.uniforms.t.value = rtB.texture; blurM.uniforms.dir.value.set(0, 1 / rtA.height * (1 + i)); pass(r, blurM, rtA); }
        const U = compM.uniforms; U.tS.value = rtM.texture; U.tD.value = rtM.depthTexture; U.tB.value = rtA.texture; U.uA.value = a; U.uT.value = t; U.uFocus.value = o.focus; U.uNear.value = cam.near; U.uFar.value = cam.far; U.uExp.value = 1.0 + o.hit * 0.15;
        quad.material = compM; r.setRenderTarget(null); r.autoClear = false; r.render(qS, qC); r.autoClear = ac; r.setRenderTarget(rt0); r.setClearColor(cc, ca); },
      flareAt(t, plan) { let f = 0; for (const x of plan.st) { const g = t - x.t; if (g >= 0) f += (x.heavy ? 2.1 : x.who === 's' ? 1.05 : 0.6) * Math.exp(-g / (x.heavy ? 0.2 : 0.075)); } return f; },
      dispose() { [rtM, rtA, rtB].forEach((x) => x && x.dispose()); if (envTex) envTex.dispose(); smokeTex.dispose(); Object.values(AT).forEach((x) => x.dispose()); scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.dispose) m.material.dispose(); } }); [downM, blurM, compM].forEach((m) => m.dispose()); quad.geometry.dispose(); } };
  }

  if (R.forgeLux) { R.forgeLux.FORGE3D = ON; R.forgeLux.forge3d = forge3d; }
})();
