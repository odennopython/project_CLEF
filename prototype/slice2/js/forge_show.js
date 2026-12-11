// forge_show.js（GA、docs/135）：鍛冶場のガチャの演出（作り直し）。クラシックのスクリプト（swords.js・forge.js の後）。
//   鍛冶の手順そのものを演出にする：火入れ → 槌の数打 → （高い段だけ溜め）→ 焼き入れの湯気 → 刃文に沿って光が走る → 姿 → 銘と結果。
//   UI の枠や文字はほぼ出さない。段は、刃の色温度・槌の音の重さ・刃文の光の色（swords.js の TIERS の heat）でだんだん分かる。偽の昇格は使わない。
//   刀身は 3D（遊びと同じ renderer）：鎬造りの断面を反りに沿って伸ばした形を手続きで作り、刃文（swords.js の hamonF と同じ形）・地鉄・焼け・走る光をシェーダで描く。
//   2D の drawSword を寄りで大きく描くと、平たい板に見えた（shots/ga/still_a・still_b）。
(() => {
  const R = window.RIDE = window.RIDE || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const HAMON = { sugu: 0, notare: 1, gunome: 2, choji: 3, midare: 4, hitatsura: 5, fuji: 6 };
  const lin = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map((c) => Math.pow(c, 2.2)); };

  // 刀身の形（長さ sg.len、鎺が x=0、切先が +x、刃が下 -y、厚みが z）。swords.js の drawSword と同じ姿の式
  function bladeGeo(THREE, sg) {
    const N = 140, L = sg.len, sori = 0.035 * sg.sori, w0 = 0.046 * sg.w, k0 = 1 - sg.kis, t0 = 0.0105;
    const C = (u) => [u * L, sori * Math.sin(Math.PI * Math.min(1, 0.92 * Math.pow(u, 0.92 / sg.pos))) + sori * 0.6 * u];
    const Wd = (u) => w0 * (1 - 0.32 * u) * (u > k0 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - k0) / sg.kis, 2))) * 0.85 + 0.15 * (1 - (u - k0) / sg.kis) : 1);
    // 断面：棟（上）→ 鎬（幅の 0.34）→ 刃先（下）。厚み：棟 0.55、鎬 1、刃先 0
    const ring = (u) => { const [x, y] = C(u), w = Wd(u), t = t0 * (1 - 0.45 * u) * (u > k0 ? 0.75 : 1); return { x, back: y, shin: y - w * 0.34, edge: y - w, tb: t * 0.55, ts: t }; };
    const pos = [], uv = [], idx = []; const strip = (fa, fb, va, vb) => { const b0 = pos.length / 3; for (let i = 0; i <= N; i++) { const u = i / N, r = ring(u), A = fa(r), B = fb(r); pos.push(r.x, A[0], A[1], r.x, B[0], B[1]); uv.push(u, va, u, vb); }
      for (let i = 0; i < N; i++) { const a = b0 + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
    strip((r) => [r.back, r.tb], (r) => [r.shin, r.ts], 0, 0.34);   // 表の鎬地
    strip((r) => [r.shin, r.ts], (r) => [r.edge, 0], 0.34, 1);       // 表の平地と刃
    strip((r) => [r.edge, 0], (r) => [r.shin, -r.ts], 1, 0.34);      // 裏
    strip((r) => [r.shin, -r.ts], (r) => [r.back, -r.tb], 0.34, 0);
    strip((r) => [r.back, -r.tb], (r) => [r.back, r.tb], 0, 0);     // 棟
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tip = ring(1); return { g, tip: [tip.x, tip.back], len: L, at: (u, v) => { const r = ring(clamp(u, 0, 1)); return [r.x, r.back + (r.edge - r.back) * v, 0.004]; } };   // at：刀身の上の点（u＝鎺→切先、v＝棟→刃先）
  }

  const VS = 'varying vec2 vU; varying vec3 vN, vW, vAx; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vAx = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0)); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FS = `
    uniform float uHeat, uFire, uHead, uHamA, uKind, uSeed, uTime, uFrost, uScale, uFlash, uPol; uniform vec3 uFlashCol, uHeatCol, uHamCol, uFirePos, uKeyDir; varying vec2 vU; varying vec3 vN, vW, vAx;
    float r1(float x){ return fract(sin(x * 127.1 + uSeed * 311.7) * 43758.5453); }
    float hamon(float u){ float s = uSeed; int k = int(uKind + 0.5);
      if (k == 0) return 0.3 + 0.01 * sin(u * 40.0);
      if (k == 1) return 0.32 + 0.08 * sin(u * 9.0 + s);
      if (k == 2) { float p = fract(u * 16.0 + s); return 0.26 + 0.14 * pow(sin(3.14159 * p), 0.6); }
      if (k == 3) { float p = fract(u * 13.0 + s); return 0.24 + 0.16 * pow(sin(3.14159 * p), 2.0) + 0.06 * pow(max(0.0, sin(3.14159 * fract(p * 2.0))), 3.0); }
      if (k == 4) return 0.3 + 0.1 * sin(u * 11.0 + s) + 0.07 * sin(u * 27.0 + s * 3.0) + 0.05 * (r1(floor(u * 18.0)) - 0.5);
      if (k == 5) return 0.34 + 0.1 * sin(u * 14.0 + s) + 0.06 * sin(u * 31.0);
      float p = fract(u * 7.0 + s); return 0.24 + 0.2 * max(0.0, 1.0 - abs(p - 0.5) * 3.2); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    // 部屋：暗がり。炉の火（左下の低い位置、暖かい）と、天井の細い明かり取り（冷たい、刃の上の筋の光）
    vec3 env(vec3 r){ vec3 fd = normalize(uFirePos - vW); float c = max(dot(r, fd), 0.0), f = pow(c, 18.0) * 1.1 + pow(c, 220.0) * 7.0;
      float sky = smoothstep(0.55, 0.95, r.y) * 0.35 + pow(max(r.y, 0.0), 30.0) * 1.2; vec3 kd = normalize(vec3(0.5, 0.45, 0.75)); float key = pow(max(dot(r, kd), 0.0), 3.0) * 0.6 + pow(max(dot(r, kd), 0.0), 60.0) * 5.0;   /* 障子越しの柔らかい明かり（右上の前）＝刃の面の広い照りと、鎬の筋の光 */ sky += key; return vec3(1.0, 0.42, 0.14) * f * uFire + vec3(0.55, 0.6, 0.72) * sky + vec3(0.010, 0.009, 0.011); }
    void main(){
      vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;   /* 面の向きは見る側へそろえる（帯の巻きの向きに頼らない） */ float u = vU.x, v = vU.y;
      float far = smoothstep(0.035, 0.09, fwidth(v));   /* 遠目の段：刀身の幅が 10〜30 画素より細い時は、刃文の揺れを弱める（輪郭が鋸の歯に見えないように） */
      float hb = 1.0 - mix(hamon(u), 0.3, far) * (u > 0.88 ? 0.75 : 1.0);   // 刃文の境（v、棟 0 → 刃先 1）
      float grain = vnoise(vec2(u * 190.0, v * 34.0 + vnoise(vec2(u * 40.0, v * 3.0)) * 3.0)) * 0.55 + vnoise(vec2(u * 560.0, v * 95.0)) * 0.45;   // 地鉄の肌（板目）。細かく、刀身の幅に長い塊を作らない（輪郭が段に見えた。統括の差し戻し、docs/146）
      float ha = smoothstep(hb - 0.012, hb + 0.012, v);   // 刃（焼きの入った所）
      vec3 Nn = normalize(N + vec3(0.0, (grain - 0.5) * 0.035 * (1.0 - ha), 0.0));
      if (uPol > 0.0) Nn = normalize(Nn + vAx * uPol * (v < 0.34 ? 0.32 : -0.12 - (v - 0.34) * 0.75));   /* 研いだ形の面：鎬地は棟へ、平地はふくら（肉）で刃先へ傾く＝鎬の稜で照りが割れる */
      vec3 Rf = reflect(-V, Nn); float fr = 0.6 + 0.4 * pow(1.0 - max(dot(Nn, V), 0.0), 5.0);
      vec3 ji = env(Rf) * fr * mix(0.26, 0.46, grain) * vec3(0.7, 0.82, 1.08) + vec3(0.004, 0.006, 0.012);                       // 地：暗い鏡（青みの鋼）
      float edgeK = smoothstep(hb, 1.0, v);
      vec3 hz = vec3(0.74, 0.75, 0.78) * (0.42 + 0.26 * uFrost) * (0.8 + 0.4 * vnoise(vec2(u * 120.0, v * 30.0))) * (0.75 + 0.5 * uFire * 0.4) + env(Rf) * 0.22 + vec3(0.08) * edgeK;   // 刃：乳白に霞む（光を散らす）
      float nioi = exp(-pow((v - hb) / 0.012, 2.0)) * 0.12;   // 匂口：境の細い明るい線
      if (uPol > 0.0) { vec3 kd = normalize(uKeyDir); float c = max(dot(Rf, kd), 0.0);   /* 研いだ鋼の鏡：地は暗い映り込み、光の向きにだけ強く照る */
        vec3 st = vec3(0.006, 0.007, 0.009) + vec3(0.05, 0.055, 0.065) * smoothstep(-0.2, 0.9, Rf.y) + vec3(1.0, 0.97, 0.92) * (pow(c, 14.0) * 0.08 + pow(c, 120.0) * 0.7 + pow(c, 1400.0) * 12.0);
        ji = mix(ji, st * fr * vec3(0.86, 0.92, 1.04), uPol); hz = mix(hz, hz * 0.8 + st * 0.35, uPol); }
      vec3 col = mix(ji, hz, ha) + vec3(0.85, 0.88, 0.95) * nioi;
      float lw = max(0.01, fwidth(v) * 1.2), lk = 0.01 / lw;   /* 細い線は、小さく映る時は太く薄く（点線にちらつかない） */
      if (uPol > 0.0) col += uPol * (vec3(1.0, 0.98, 0.94) * exp(-pow((v - 0.34) / lw, 2.0)) * lk * (0.35 + 2.2 * pow(max(dot(reflect(-V, N), normalize(uKeyDir)), 0.0), 6.0))   /* 鎬の稜：細く強い光の筋 */
        + vec3(0.92, 0.93, 0.96) * exp(-pow((1.0 - v) / max(0.03, lw), 2.0)) * (0.55 + 0.45 * fr));   /* 刃先：白く光る細い線（輪郭もはっきり） */
      float nie = step(0.93, hash(floor(vec2(u * 900.0, v * 140.0)))) * exp(-pow((v - hb) / 0.035, 2.0));   // 沸（にえ）：境のきわの細かい粒
      // 走る光：切先（u=1）から茎（u=0）へ。境に沿う帯と、通った後に淡く残る
      float d = (1.0 - u) - uHead, win = exp(-pow(d / 0.09, 2.0)), trail = d < 0.0 ? 0.22 * exp(d / 0.45) : 0.0, band = exp(-pow((v - hb) / 0.03, 2.0));
      col += uHamCol * (band * (win * 9.0 + trail * 2.0) + nie * (win * 10.0 + trail * 2.4) + ha * (win * 2.6 + trail * 0.35)) * uHamA;   // 光は刃文の上（刃の白い所と境）だけ。刀身の外へ出さない
      // 焼け（熱い鉄）：芯ほど明るく、表に黒い酸化の皮（鉄肌）がまだらに乗る。打つたびに皮が落ちる（uScale が減る）。揺らぎは炉の息
      /* 熱い鉄：芯（鎬のあたりの厚い所）が段の色の白熱、外（刃先・棟）へ赤く冷える。炉の息で揺らぐ。鉄肌は細かい黒い皮（打つと飛ぶ＝2D の薄片） */
      float dv = v - 0.34, core = (dv < 0.0 ? exp(-pow(dv / 0.16, 2.0)) : exp(-pow(dv / 0.42, 2.0))) * (0.88 + 0.12 * vnoise(vec2(u * 30.0 - uTime * 0.5, v * 3.0)));   // 鎬（v=0.34）が一番熱い。棟の側は急に、刃先の側はゆっくり冷える
      float face = v < 0.34 ? 0.78 : 1.0;   // 鎬の稜線で明暗を割る（鎬地は少し暗い）
      vec3 hot = (core > 0.5 ? mix(vec3(1.0, 0.254, 0.012), uHeatCol * 1.9, smoothstep(0.5, 1.0, core)) : mix(vec3(0.195, 0.008, 0.002), vec3(1.0, 0.254, 0.012), smoothstep(0.08, 0.5, core))) * face * (0.96 + 0.04 * sin(uTime * 7.0 + u * 20.0));   // 縁 #7A1606 → 中 #FF8A1E → 芯（段の熱の色。国宝刀は #FFE6A0）
      float scn = vnoise(vec2(u * 120.0, v * 9.0) + vec2(uSeed)) * 0.62 + vnoise(vec2(u * 380.0, v * 30.0)) * 0.38, sc = smoothstep(1.0 - uScale * 0.62, 1.0 - uScale * 0.62 + 0.025, scn);   // 鉄肌：黒い殻の斑（くっきり。被る量は打つたびに減る）
      col = mix(col, mix(hot, vec3(0.010, 0.007, 0.006) + hot * 0.04, sc), uHeat);
      col += uFlashCol * uFlash * 0.6 * (col * 1.6 + (0.04 + 0.22 * grain * grain) * (0.4 + 0.6 * fr) * mix(1.0, 0.45, ha));   /* 属性の照り（雷＝青白、風＝淡い青緑）：白一色で塗らず、地鉄の肌（grain）と元の照りに比べて足す。明るさは 6 割まで */
      col = col / (1.0 + col * 0.6); gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0); }`;

  // 場（シーン・カメラ・刀身・金床）を作る。s＝刀
  /* かぶりの拍の 2D の部品（docs/135 §15）。文字に頼らず、形で「新しい」「強くなった」「玉鋼に戻った」を分ける */
  const bladePx = (st, u, v, w, h) => { const p = new st.THREE.Vector3(...st.B.at(u, v)).applyMatrix4(st.blade.matrixWorld).project(st.cam); return [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h]; };
  function ingot(x, X, Y, sc, rot) { x.save(); x.translate(X, Y); x.rotate(rot); x.scale(sc, sc); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, 'rgba(255,150,60,0.55)'); g.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = g; x.fillRect(-60, -60, 120, 120);
    x.globalCompositeOperation = 'source-over'; const b = x.createLinearGradient(0, -9, 0, 9); b.addColorStop(0, '#fff0c0'); b.addColorStop(0.45, '#ffb040'); b.addColorStop(1, '#c0400c'); x.fillStyle = b; x.beginPath(); x.moveTo(-22, -7); x.lineTo(22, -9); x.lineTo(24, 8); x.lineTo(-24, 9); x.closePath(); x.fill(); x.restore(); }   /* 新しい鋼：熱い玉鋼の塊（橙に光る） */
  function nugget(x, X, Y, r, rot) { x.save(); x.translate(X, Y); x.rotate(rot); x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, rr = r * (0.8 + 0.25 * ((i * 37) % 5) / 5); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr * 0.8); } x.closePath();
    const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#d8dce4'); g.addColorStop(0.5, '#6c7280'); g.addColorStop(1, '#262a33'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(255,214,140,0.9)'; x.lineWidth = 1.2; x.stroke(); x.restore(); }   /* 玉鋼の粒（冷えた鋼の塊、金の縁） */
  function gauge(x, cx, cy, v, act, flare, cap, a) { if (a <= 0) return; const N = 10, pw = 20, gap = 5, W = N * pw + (N - 1) * gap, x0 = cx - W / 2; x.save(); x.globalAlpha = a;
    x.fillStyle = 'rgba(6,4,8,0.55)'; x.fillRect(x0 - 12, cy - 12, W + 24, 24);
    for (let i = 0; i < N; i++) { const f = clamp(v / 10 - i, 0, 1), X = x0 + i * (pw + gap); x.fillStyle = 'rgba(239,233,223,0.13)'; x.fillRect(X, cy - 3, pw, 6); if (f > 0) { x.fillStyle = cap ? '#ffd27a' : '#f4e2b8'; x.fillRect(X, cy - 3, pw * f, 6); }
      if (i === act && flare > 0) { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(X + pw * f, cy, 0, X + pw * f, cy, 46); g.addColorStop(0, `rgba(255,220,150,${0.9 * flare})`); g.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = g; x.fillRect(X + pw * f - 46, cy - 46, 92, 92); x.globalCompositeOperation = 'source-over'; } }
    if (cap && flare > 0) { x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(255,200,110,${0.25 * flare})`; x.fillRect(x0 - 4, cy - 7, W + 8, 14); }
    x.restore(); }   /* 研ぎの目盛り：10 個（1 個＝研ぎ 10）。端数は満ち方。上限は全部が金 */
  /* 重ねの灯り（4 つ）：灯った数＝重ね。主役の時は大きく、今灯った 1 つが光る */
  function lights(x, cx, cy, lit, act, flare, N, a, big) { if (!N || a <= 0) return; const r = big ? 11 : 6, gap = big ? 34 : 18, x0 = cx - gap * (N - 1) / 2; x.save(); x.globalAlpha = a;
    for (let i = 0; i < N; i++) { const X = x0 + gap * i, on = i < lit; x.save(); x.translate(X, cy); x.rotate(Math.PI / 4);
      if (on) { x.fillStyle = '#ffd27a'; x.shadowColor = 'rgba(255,200,110,0.8)'; x.shadowBlur = big ? 14 : 6; x.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); x.shadowBlur = 0; }
      x.strokeStyle = on ? '#ffe6b0' : 'rgba(255,214,140,0.5)'; x.lineWidth = big ? 1.6 : 1; x.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); x.restore();
      if (i === act && flare > 0) { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(X, cy, 0, X, cy, 70); g.addColorStop(0, `rgba(255,220,150,${0.95 * flare})`); g.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = g; x.fillRect(X - 70, cy - 70, 140, 140); x.globalCompositeOperation = 'source-over'; } }
    x.restore(); }
  /* 結果の行の言葉（単発・十振りで同じ） */
  const stTxt = (r) => (r.isNew ? '初入手' : r.refund ? `玉鋼 ＋${r.refund}` : r.up === 'kas' ? `重ね ${r.kasane}` : `研ぎ ＋${r.togi}`);
  /* 重ねの刻み：刀の峰（棟）に入る段の刻み 4 つ。灯った数＝重ね。今入った 1 つが光る（走りの速さ計の山形とぶつからない形。統括の差し戻し） */
  function notches(x, st, w, h, lit, act, flare, N, a) { if (!N || a <= 0) return; x.save(); x.globalAlpha = a;
    for (let i = 0; i < N; i++) { const u = 0.5 + 0.08 * i, P = bladePx(st, u, 0.0, w, h), Q = bladePx(st, u + 0.02, 0.0, w, h), dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, on = i < lit;
      const ax = P[0] - nx * 3, ay = P[1] - ny * 3, bx = P[0] + nx * 13, by = P[1] + ny * 13;
      if (i === act && flare > 0) { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(P[0], P[1], 0, P[0], P[1], 46); g.addColorStop(0, `rgba(255,220,150,${0.95 * flare})`); g.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = g; x.fillRect(P[0] - 46, P[1] - 46, 92, 92); x.globalCompositeOperation = 'source-over'; }
      x.lineCap = 'round'; x.strokeStyle = on ? '#ffd27a' : 'rgba(255,214,140,0.35)'; x.lineWidth = on ? 3.2 : 1.4; if (on) { x.shadowColor = 'rgba(255,200,110,0.85)'; x.shadowBlur = 8; }
      x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); x.shadowBlur = 0; }
    x.restore(); }
  function upNum(x, cx, cy, from, n, a) { if (a <= 0 || R.forgeShow._noText) return; x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 13px system-ui, sans-serif'; x.fillStyle = 'rgba(239,233,223,0.7)'; x.fillText(`威力 ${from}`, cx - 46, cy);
    x.fillStyle = '#f4e2b8'; x.beginPath(); x.moveTo(cx - 6, cy - 5); x.lineTo(cx + 4, cy); x.lineTo(cx - 6, cy + 5); x.closePath(); x.fill(); x.font = '600 20px system-ui, sans-serif'; x.fillStyle = '#fff4d8'; x.fillText(String(n), cx + 34, cy); x.restore(); }
  function tamaCounter(x, X, Y, n, add, a, pulse) { if (a <= 0) return; x.save(); x.globalAlpha = a; if (pulse > 0) { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(X, Y, 0, X, Y, 60); g.addColorStop(0, `rgba(255,210,120,${0.6 * pulse})`); g.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = g; x.fillRect(X - 60, Y - 60, 120, 120); x.globalCompositeOperation = 'source-over'; }
    nugget(x, X, Y, 12, 0.3); if (R.forgeShow._noText) { x.restore(); return; } x.textBaseline = 'middle'; x.font = '600 22px system-ui, sans-serif'; x.fillStyle = '#ffd27a'; x.fillText(String(n), X + 22, Y); x.font = '500 13px system-ui, sans-serif'; x.fillStyle = 'rgba(255,214,140,0.85)'; x.fillText(`＋${add}`, X + 22, Y + 22); x.restore(); }   /* 手元の玉鋼（左上）：粒が届くと数が増える */
  function ringFx(x, X, Y, a, col) { x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2; k++) { const b = a - 0.12 * k; if (b < 0) continue; const e = 1 - Math.pow(1 - clamp(b / 0.7, 0, 1), 3), R = 30 + (k ? 150 : 210) * e, al = (k ? 0.5 : 0.85) * (1 - clamp(b / 0.9, 0, 1)) + (k ? 0 : 0.35);
      x.strokeStyle = rgbaHex(col, al); x.lineWidth = k ? 1.5 : 3; x.beginPath(); x.arc(X, Y, R, 0, Math.PI * 2); x.stroke(); }
    if (a < 0.4) { const g = x.createRadialGradient(X, Y, 0, X, Y, 200); g.addColorStop(0, `rgba(255,255,255,${0.35 * (1 - a / 0.4)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X - 200, Y - 200, 400, 400); } x.restore(); }   /* 初入手：段の色の輪が広がって、刀の後ろに残る */
  /* 閉じた時に GPU の物を全部捨てる：各 scene の中（刀身・光の板・金床・槌の頭と柄・10 連の台）と、描き先（rt）と写し（blit）。同じ物を二度捨てない */
  function freeSt(list) { const seen = new Set(), drop = (x) => { if (x && !seen.has(x) && typeof x.dispose === 'function') { seen.add(x); x.dispose(); } };
    for (const st of list) { if (!st) continue; for (const sc of [st.scene, st.blitS]) if (sc) sc.traverse((o) => { drop(o.geometry); [].concat(o.material || []).forEach(drop); });
      drop(st.rt); if (st.blit) { drop(st.blit.geometry); drop(st.blit.material); } st.rt = null; st.blit = null; } }
  function stage(s) {
    const Lx = window.__slice, THREE = Lx && Lx.THREE; if (!THREE) return null;
    const S = R.swords, T = S.TIERS[s.tier], sg = S.sugata(s), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 390 / 844, 0.01, 20);
    const B = bladeGeo(THREE, sg), U = { uHeat: { value: 0 }, uHeatCol: { value: new THREE.Vector3(...lin('#ff6a2a')) }, uFire: { value: 1 }, uFirePos: { value: new THREE.Vector3(-0.4, -0.35, 0.5) }, uHead: { value: -1 }, uHamA: { value: 0 },
      uHamCol: { value: new THREE.Vector3(...lin(T.heat)) }, uKind: { value: HAMON[s.look.hamon] || 0 }, uSeed: { value: (s.i || 0) * 1.37 }, uTime: { value: 0 }, uFrost: { value: 0.5 }, uScale: { value: 0 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Vector3(0.55, 0.66, 1.0) }, uPol: { value: 0 }, uKeyDir: { value: new THREE.Vector3(0.4, 0.6, 0.7) } };   /* uPol：研いだ鋼の照り（納めの刀身）。0 なら前の見た目のまま */
    const blade = new THREE.Mesh(B.g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide })); scene.add(blade);
    // 熱の光のにじみ：刀身の軸に沿った板（刀身の面の後ろ、加算）。軸の左右に対称に柔らかく落ちる。寝かせた時は金床の面に光が落ちる
    { const N2 = 60, P = [], UV = [], I = []; for (let i = 0; i <= N2; i++) { const u = i / N2, a = B.at(u, 0), e = B.at(u, 1), cx = (a[0] + e[0]) / 2, cy = (a[1] + e[1]) / 2; for (const sd of [-1, 1]) { P.push(cx, cy + sd * 0.09, -0.008); UV.push(u, sd); } if (i < N2) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); gg.setIndex(I);
      const gm = new THREE.ShaderMaterial({ uniforms: { uHeat: U.uHeat, uHeatCol: U.uHeatCol, uG: { value: 0 } }, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uHeat, uG; uniform vec3 uHeatCol; varying vec2 vU; void main(){ float y = abs(vU.y), x = smoothstep(0.0, 0.12, vU.x) * (1.0 - smoothstep(0.92, 1.0, vU.x)); vec3 c = mix(vec3(1.0, 0.254, 0.012), uHeatCol, 0.35) * (exp(-y * 7.0) * 0.5 + exp(-y * 2.5) * 0.12) * (1.0 - y) * (1.0 - y) * x * uHeat * uG; c = c / (1.0 + c); gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0); }' });
      const glow = new THREE.Mesh(gg, gm); glow.renderOrder = 1; blade.add(glow); U.uGlow = gm.uniforms.uG; }
    // 金床：刃の下の黒い鉄の塊。上の面の縁だけが火に照る
    // 金床：使い込んだ鉄。上の面に打ち傷（小さな窪みの縁が光る）、油の照り（正面の明かりの映り込み）、縁の欠け。熱い刀身の光が落ちる
    const anv = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.2), new THREE.ShaderMaterial({ uniforms: { uFire: U.uFire, uHeat: U.uHeat, uHeatCol: U.uHeatCol },
      vertexShader: 'varying vec3 vP, vN, vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uFire, uHeat; uniform vec3 uHeatCol; varying vec3 vP, vN, vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float top = step(0.5, vN.y); vec3 V = normalize(cameraPosition - vW); vec2 q = vP.xz * 70.0; vec2 c = floor(q), f = fract(q) - 0.5; vec2 o = vec2(h(c), h(c + 7.1)) - 0.5; float r = length(f - o * 0.6), rad = 0.06 + 0.12 * h(c + 3.3);
          float dent = step(0.72, h(c + 1.7)) * (smoothstep(rad, rad * 0.5, r) * -0.12 + smoothstep(rad * 0.85, rad, r) * smoothstep(rad * 1.2, rad, r) * 0.35);   // 打ち傷：中が暗く、縁が光る
          vec3 N = normalize(vN + top * vec3((vn(q * 0.7) - 0.5) * 0.25, 0.0, (vn(q * 0.7 + 9.0) - 0.5) * 0.25)); vec3 R = reflect(-V, N), kd = normalize(vec3(0.5, 0.45, 0.75));
          float oil = pow(max(dot(R, kd), 0.0), 18.0) * (0.35 + 0.65 * vn(vP.xz * 9.0)) * top;   // 油の照り（まだら）
          float edge = (1.0 - top) * step(0.5, vN.z) * smoothstep(0.012, 0.0, 0.15 - vP.y) * (0.4 + 0.6 * step(0.35, vn(vec2(vP.x * 80.0, 0.0))));   // 手前の縁（欠けで途切れる）
          vec3 base = vec3(0.012, 0.011, 0.012) * (0.7 + 0.6 * vn(q * 2.0)) * (1.0 + top * 0.6);
          vec3 col = base + vec3(0.09, 0.1, 0.12) * oil + vec3(0.05, 0.05, 0.055) * dent * top + vec3(0.6, 0.2, 0.06) * uFire * edge * 0.3
            + uHeatCol * uHeat * top * (exp(-abs(vP.z) / 0.02) * 0.2 + exp(-abs(vP.z) / 0.06) * 0.02);
          gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0); }` }));
    // 槌：鋼の頭と樫の柄。打つ時だけ画の上から振り下ろされる（render が位置を決める）
    const hamG = new THREE.Group(); { const head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.1), new THREE.ShaderMaterial({ transparent: false, depthWrite: true, depthTest: true, uniforms: { uFire: U.uFire, uHeat: U.uHeat, uHeatCol: U.uHeatCol },   /* 角のある鋼の頭（四角い断面）。打つ面（下）の縁に細い照り、刀身の熱が下から照る */
        vertexShader: 'varying vec3 vN, vW, vP; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float uFire, uHeat; uniform vec3 uHeatCol; varying vec3 vN, vW, vP; void main(){ vec3 V = normalize(cameraPosition - vW), N = normalize(vN), R = reflect(-V, N); float s = pow(max(dot(R, normalize(vec3(0.5, 0.45, 0.75))), 0.0), 20.0) * 0.35; float ed = max(smoothstep(0.022, 0.025, abs(vP.x)), smoothstep(0.047, 0.05, abs(vP.z))) * smoothstep(-0.018, -0.025, vP.y); float under = smoothstep(0.0, -0.025, vP.y) * max(-N.y, 0.0); float lit = N.y > 0.5 ? 2.4 : abs(N.z) > 0.5 ? 1.3 : 0.7; vec3 c = vec3(0.010, 0.010, 0.012) * lit + vec3(0.55, 0.6, 0.7) * s + vec3(0.9, 0.85, 0.78) * ed * 0.35 + uHeatCol * uHeat * under * 0.5; gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0); }' }));
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0x2a1a10, transparent: false })); handle.rotation.z = Math.PI / 2; handle.position.set(-0.27, 0, 0);   /* 柄：頭の真ん中の穴から、画の外へ */ hamG.add(head, handle); hamG.visible = false; scene.add(hamG); }
    anv.position.set(0.48, -0.162, 0.02); scene.add(anv);
    return { THREE, scene, cam, blade, anv, ham: hamG, U, B, T, s };
  }

  // 1 コマ描く。ph＝{ heat, heatCol, fire, head, hamA, cam:[x,y,z], look:[x,y,z], anvil }
  function render(st, ph, t) {
    const Lx = window.__slice, r = Lx.renderer, U = st.U, sz = r.getSize(new st.THREE.Vector2());
    U.uHeat.value = ph.heat || 0; if (ph.heatCol) U.uHeatCol.value.set(...lin(ph.heatCol)); U.uFire.value = ph.fire == null ? 1 : ph.fire; U.uHead.value = ph.head == null ? -1 : ph.head; U.uHamA.value = ph.hamA || 0; U.uTime.value = t || 0; U.uScale.value = ph.scale || 0; if (U.uGlow) U.uGlow.value = ph.glow == null ? 1 : ph.glow;
    const up = ph.up || 0; st.blade.rotation.set(-(ph.lay || 0) * Math.PI / 2, (ph.tilt || 0), up * Math.PI / 2);   /* lay：金床に平らに寝かせる */ st.blade.position.set(-(ph.slide || 0), 0, ph.bz || 0); st.blade.scale.set(1, ph.wk || 1, 1);   // up：寝かせる（打つ）0 → 立てる（姿）1
    st.anv.visible = (ph.anvil || 0) > 0.5; if (st.ham) { st.ham.visible = ph.ham != null; if (ph.ham != null) { const k = ph.ham; st.ham.position.set(ph.hamX || 0.62, 0.042 + 0.22 * k, ph.hamZ == null ? 0.012 : ph.hamZ); st.ham.rotation.set(0, ph.hamYaw == null ? -1.15 : ph.hamYaw, -0.25 - 0.7 * k); } }   /* ham：0＝刀身に当たった瞬間、1＝振り上げた所 */ st.cam.aspect = sz.x / sz.y; st.cam.position.set(...ph.cam); st.cam.up.set(...(ph.camUp || [0, 1, 0])); st.cam.lookAt(...ph.look); st.cam.updateProjectionMatrix();
    // 遊びの canvas には深度の層が無い（depth:false。遊びは後処理の描き先で深度を持つ）：深度付きの描き先に描いてから、画面へ写す
    const pw = Math.round(sz.x * r.getPixelRatio()), phh = Math.round(sz.y * r.getPixelRatio()), THREE = st.THREE;
    if (!st.rt || st.rt.width !== pw || st.rt.height !== phh) { if (st.rt) st.rt.dispose(); st.rt = new THREE.WebGLRenderTarget(pw, phh, { depthBuffer: true, samples: 4 }); }
    if (!st.blit) { st.blitS = new THREE.Scene(); st.blitC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); st.blit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; void main(){ gl_FragColor = texture2D(t, vU); }' })); st.blitS.add(st.blit); }
    r.setRenderTarget(st.rt); r.setClearColor(0x050306, 1); r.clear(true, true, false); r.render(st.scene, st.cam);
    st.blit.material.uniforms.t.value = st.rt.texture; r.setRenderTarget(null); r.render(st.blitS, st.blitC);
  }

  // ───────────────────────── 通し（単発） ─────────────────────────
  //   拍（秒）：火入れ 0 → 槌（並 3 打・宝刀より上 4 打。国宝刀より上は最後の打の前に溜め）→ 焼き入れ → 刃文の光 → 姿 → 結果。並で 3.8 秒、国宝刀で 5.3 秒
  function plan1(tier, sure, kind) {   // sure：確定の一振り（段は決まっている＝溜めずに 1 打で決める）。kind：'new'（初入手）｜'kas'（かぶりの 1〜4 回目＝重ねが上がる）｜'dup'（5 回目から＝研ぎが上がる）｜'cap'（研ぎが上限＝玉鋼に戻る）
    const n = sure ? 1 : tier >= 2 ? 4 : 3, hold = !sure && tier >= 3 ? 0.55 + 0.1 * (tier - 3) : 0, hits = []; let t = sure ? 0.9 : 0.6;
    for (let i = 0; i < n; i++) { if (i === n - 1) t += hold; hits.push(t); t += 0.45; }
    const up = kind === 'kas' || kind === 'dup' || kind === 'cap', tq = hits[n - 1] + 0.35, tHam = tq + 0.55, hamDur = 0.9 + 0.15 * tier - (up ? (tier >= 4 ? 0.3 : 0.15) : 0), tPose = tHam + hamDur;
    /* かぶり（docs/135 §15）：姿の後に「新しい鋼を、持っている刀へ打ち込む」拍。tIn＝鋼が飛んで来る、tHit＝当たる（刃が明るく、刃文が冴え、研ぎの目盛りが灯る／上限なら鋼が玉鋼に割れて手元へ） */
    const tIn = up ? tPose - 0.05 : -1, tHit = up ? tIn + 0.32 : -1, tRes = up ? tHit + 0.95 : tPose + 0.5;
    return { n, hold, hits, tHold: hold ? hits[n - 2] + 0.3 : -1, tq, tHam, hamDur, tPose, tIn, tHit, tRes, kind: kind || 'new', beats: [...hits, tq, tHam, tPose, ...(up ? [tHit] : []), tRes], sure: !!sure, best: tier, strikes: hits.map((h) => ({ t: h })) };
  }

  const CSS = `.kz-gs{position:fixed;inset:0;z-index:200;touch-action:none;user-select:none;-webkit-user-select:none;color:#efe9df}
    .kz-gs canvas.fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .kz-gs .skip{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:14px;min-width:84px;height:36px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(239,233,223,.28);border-radius:18px;background:rgba(10,8,12,.35);font:500 13px/1 var(--f-got,system-ui);letter-spacing:.12em;color:rgba(239,233,223,.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
    .kz-gs .mei{position:absolute;right:calc(14% - 10px);top:16%;writing-mode:vertical-rl;font-family:var(--f-min,serif);font-size:44px;letter-spacing:.18em;opacity:0;transition:opacity .9s ease;text-shadow:0 0 18px rgba(0,0,0,.8)}
    .kz-gs .mei small{display:block;font-size:12px;letter-spacing:.3em;margin-left:10px;opacity:.75}
    .kz-gs .mei.on{opacity:1}
    .kz-gs .res{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);padding:16px 16px 14px;border-top:1px solid rgba(239,233,223,.16);background:linear-gradient(180deg,rgba(6,4,8,0),rgba(6,4,8,.72) 30%);opacity:0;transform:translateY(8px);transition:opacity .5s ease,transform .5s ease}
    .kz-gs .res.on{opacity:1;transform:none}
    .kz-gs .res .tr{font:500 12px/1.4 var(--f-got,system-ui);letter-spacing:.24em}
    .kz-gs .res .ln{display:flex;align-items:baseline;gap:14px;margin:6px 0 14px;font:400 13px/1.4 var(--f-got,system-ui);color:rgba(239,233,223,.8)}
    .kz-gs .res .ln b{font:500 22px/1 var(--f-num,var(--f-got,system-ui));color:#efe9df;letter-spacing:.02em}
    .kz-gs .res .bar{display:flex;gap:10px}
    .kz-gs .res button{flex:1 1 0;height:46px;display:flex;align-items:center;justify-content:center;padding:0 8px;border:1px solid rgba(239,233,223,.3);border-radius:4px;background:rgba(20,16,22,.6);color:#efe9df;font:500 15px/1 var(--f-got,system-ui);letter-spacing:.14em;white-space:nowrap}
    .kz-gs .res button.go{background:#e9dcc4;color:#16110e;border-color:#e9dcc4}
    .kz-gs .res button:disabled{opacity:.55}
    .kz-gs .res.list{top:auto;max-height:62%;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(6,4,8,0),rgba(6,4,8,.86) 12%)}
    .kz-gs .res.list .rows{overflow:auto;margin:8px 0 14px}
    .kz-gs .res.list .row{display:grid;grid-template-columns:4px 1fr auto 14px auto;align-items:center;gap:10px;height:32px;border-bottom:1px solid rgba(239,233,223,.08);font:400 14px/1 var(--f-got,system-ui)}
    .kz-gs .res.list .row i{width:4px;height:18px;border-radius:1px}
    .kz-gs .res.list .row .nm{font-family:var(--f-min,serif);font-size:16px;letter-spacing:.08em}
    .kz-gs .res.list .row .tn{font-size:11px;letter-spacing:.16em}
    .kz-gs .res.list .row .st{font-size:12px;color:rgba(239,233,223,.75);min-width:64px;text-align:right}
    .kz-gs .mk{display:inline-block;width:12px;height:12px;vertical-align:-1px}
    .kz-gs .mk.new{border:2px solid var(--c,#efe9df);border-radius:50%;box-sizing:border-box}
    .kz-gs .mk.up{background:#ffd27a;transform:rotate(45deg) scale(.72);box-shadow:0 0 6px rgba(255,200,110,.7)}
    .kz-gs .mk.cap{background:linear-gradient(135deg,#d8dce4,#4c525e);clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%);box-shadow:inset 0 0 0 1px #ffd68c}
    .kz-gs .res.list .sum{display:flex;gap:18px;margin-top:8px;font:500 15px/1 var(--f-got,system-ui);color:#f4e2b8}
    .kz-gs .res.list .sum>span{display:flex;align-items:center;gap:6px}
    .kz-gs .res.list .sum small{font-size:11px;color:rgba(239,233,223,.7);margin-left:2px}`;
  let cssOn = false; const css = () => { if (cssOn) return; cssOn = true; const e = document.createElement('style'); e.textContent = CSS; document.head.appendChild(e); };
  const W2 = () => R.swords;
  const sfx = (n, o) => { try { if (R.audio && R.audio.sfx) R.audio.sfx(n, o); } catch (e) { /* 無音でも進む */ } };
  const sfx2 = (n, o) => { try { const L = R.audio && R.audio.log; if (!L) return false; const z = L[L.length - 1]; sfx(n, o); const y = L[L.length - 1]; return !!y && y !== z && y.name === n; } catch (e) { return false; } };   /* 鳴ったかを返す（A.log の最後が新しく、その名前になったか） */
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  let CUR = null;

  // res：[{ id, tier, isNew, togi, refund, prev }]（1 振り）、o：{ after, n, eq0, demo }
  function run(res, o = {}) {
    if (CUR) CUR.end(true); css();
    const S = R.swords, r0 = res[0], s = S.get(r0.id), tier = s.tier, T = S.TIERS[tier], kind = r0.isNew ? 'new' : r0.refund ? 'cap' : r0.up === 'kas' ? 'kas' : 'dup', pl = plan1(tier, o.sure, kind), Lx = window.__slice, st = stage(s); if (!st || !Lx || !Lx.renderer) return null;
    const el = $('div', 'kz-gs'), fx = $('canvas', 'fx'), skip = $('button', 'skip', 'スキップ'), mei = $('div', 'mei', `<small>${T.name}</small>${s.name}`); el.append(fx, mei, skip); document.body.appendChild(el);
    // 3D は遊びの画面の canvas に描く：その canvas を含まない物（ホーム・鍛冶場の画面）を隠し、遊びの tick を止める
    const cv = Lx.renderer.domElement, hidden = []; for (const c of document.body.children) if (c !== el && !c.contains(cv) && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE') { hidden.push([c, c.style.visibility]); c.style.visibility = 'hidden'; }
    const tick0 = Lx.tick; Lx.tick = () => {};
    const k = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth || 390, h = el.clientHeight || 844; fx.width = Math.round(w * k); fx.height = Math.round(h * k); const x = fx.getContext('2d'); x.scale(k, k);
    const t0 = performance.now(); let jump = 0, raf = 0, done = false, resEl = null; const played = {}, sparks = [];
    const now = () => (R.forgeShow._clock != null ? R.forgeShow._clock : (performance.now() - t0) / 1000) + jump;   // _clock：撮影の道具が時刻を決める（動画を一定の間隔で撮る）
    const next = () => { const t = now(), b = pl.beats.find((v) => v > t + 0.02); if (b != null) jump += b - t; };
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); const t = now(); if (t < pl.tRes) { jump += pl.tRes - t; played.skipped = 1; } });
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (now() < pl.tRes) next(); });
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); Lx.tick = tick0; for (const [c, v] of hidden) c.style.visibility = v; el.remove(); freeSt([st]); CUR = null; if (!quiet && o.after) o.after(); };
    const once = (key, at, fn) => { if (played[key] || now() < at) return; played[key] = 1; if (!played.skipped) fn(); };
    const CORE = ['#ff9a3a', '#ffb24a', '#ffcf6a', '#ffe6a0', '#fff1c8'], dull = '#b83a0c', heatAt = (t) => { const done = pl.hits.filter((v) => v <= t).length; return mixHex(dull, CORE[tier], Math.min(1, done / Math.min(3, pl.n))); };   /* 芯の色：打つたびに段の熱の色へ（3 打で届き、その後も保つ） */
    // 打つ所（画面）：刃の真ん中を、打つ時のカメラで写した位置
    const hitPx = () => { const v = new st.THREE.Vector3(0.62, 0.012, 0.0).project(st.cam); /* 槌の当たる所 */ return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; };
    const result = () => { const e0 = S.get(o.eq0 || S.equipped().id), pw = r0.isNew ? S.powNum(s.id, 0, 0) : S.powNum(s.id, r0.togi || 0, r0.kasane != null ? r0.kasane : undefined), state = stTxt(r0), d = pw - S.powNum(e0.id);
      resEl = $('div', 'res'); resEl.innerHTML = `<div class="tr" style="color:${T.ui}">${T.name}</div><div class="ln"><span>${state}</span><span>威力 <b>${pw}</b></span>${e0.id !== s.id && d ? `<span>${d > 0 ? '＋' : '−'}${Math.abs(d)}</span>` : ''}</div>`;
      const bar = $('div', 'bar'); resEl.appendChild(bar);
      const back = $('button', '', '戻る'); back.addEventListener('click', () => end()); bar.appendChild(back);
      if (S.equipped().id !== s.id) { const g = $('button', 'go', '装備する'); g.addEventListener('click', () => { S.equip(s.id); g.textContent = '装備中'; g.disabled = true; sfx('tap', { gain: 1 }); }); bar.appendChild(g); }
      if (!o.demo && o.n && R.forge && R.meta) { const cost = o.n === 10 ? R.forge.RULE.ten : R.forge.RULE.one; if (R.meta.tama() >= cost) { const a = $('button', '', 'もう1回'); a.addEventListener('click', () => { end(true); R.forge.buy(o.n, o.after); }); bar.appendChild(a); } }
      el.appendChild(resEl); requestAnimationFrame(() => resEl.classList.add('on')); skip.style.display = 'none'; };
    /* かぶりの拍（2D）：新しい鋼が飛んで来て刀に当たる → 研ぎの目盛り（10 刻み）が灯り、威力が数え上がる。上限なら鋼が玉鋼の粒に割れて、左上の玉鋼の数へ飛ぶ。初入手は段の色の輪が広がって、刀の後ろに残る */
    const KM = S.KAS_MAX || 0, kTo = r0.kasane != null ? r0.kasane : KM, kFrom = kind === 'kas' ? Math.max(0, kTo - 1) : kTo, togiTo = r0.togi || 0, togiFrom = kind === 'dup' ? Math.max(0, togiTo - 1) : togiTo, pw0 = S.powNum(s.id, togiFrom, kFrom), pw1 = S.powNum(s.id, togiTo, kTo), refund = r0.refund || 0, tama1 = R.meta && R.meta.tama ? R.meta.tama() : 0, tama0 = o.demo ? tama1 : Math.max(0, tama1 - refund);
    const upFx1 = (x, w, h, t) => { const Bc = bladePx(st, 0.55, 0.5, w, h), gy = h - 236;
      if (kind === 'new') { if (t < pl.tPose - 0.05) return; const a = t - pl.tPose; ringFx(x, Bc[0], Bc[1], a, T.ui); notches(x, st, w, h, 0, -1, 0, KM, sm(pl.tPose, pl.tPose + 0.3, t)); return; }   /* 初入手：刻みはまだ無い（重ね 0） */
      if (t < pl.tIn) return; const fin = sm(pl.tIn, pl.tIn + 0.2, t);
      if (t < pl.tHit) { const a = (t - pl.tIn) / (pl.tHit - pl.tIn), e = a * a * (3 - 2 * a), X = -30 + (Bc[0] + 30) * e, Y = h * 0.92 + (Bc[1] - h * 0.92) * e - Math.sin(a * Math.PI) * 120; ingot(x, X, Y, 1, -0.6 + 0.6 * a); }
      else { const a = t - pl.tHit; if (a < 0.35) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(Bc[0], Bc[1], 0, Bc[0], Bc[1], 160); g.addColorStop(0, `rgba(255,220,160,${0.8 * (1 - a / 0.35)})`); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(Bc[0] - 160, Bc[1] - 160, 320, 320); x.restore(); }
        if (!played.upSp) { played.upSp = 1; for (let j = 0; j < 36; j++) { const an = hr(j, 71) * Math.PI * 2, sp = 300 + 600 * hr(j, 72); sparks.push({ k: 's', x: Bc[0], y: Bc[1], vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 150, t: pl.tHit, c: '#ffd890', life: 0.45 + 0.35 * hr(j, 73), gy: 1e9 }); } } }
      const flare = t >= pl.tHit ? Math.exp(-(t - pl.tHit) / 0.5) : 0;
      notches(x, st, w, h, kind === 'kas' ? (t >= pl.tHit ? kTo : kFrom) : KM, kind === 'kas' ? kTo - 1 : -1, flare, KM, fin);
      if (kind === 'kas') { lights(x, w / 2, gy - 4, t >= pl.tHit ? kTo : kFrom, kTo - 1, flare, KM, fin, true); }   /* 重ね（主役）：大きな 4 つの灯りの 1 つが灯る */
      else if (KM) lights(x, w / 2, gy - 34, KM, -1, 0, KM, fin, false);   /* 5 回目から：重ねは満ちたまま小さく、下に研ぎの目盛り */
      if (kind === 'kas' || kind === 'dup') { if (kind === 'dup') { const k2 = sm(pl.tHit, pl.tHit + 0.45, t), v = togiFrom + (togiTo - togiFrom) * k2; gauge(x, w / 2, gy, v, Math.floor(togiTo / 10.0001), flare, false, fin); }
        if (t >= pl.tHit) { const n = Math.round(pw0 + (pw1 - pw0) * sm(pl.tHit + 0.05, pl.tHit + 0.55, t)); upNum(x, w / 2, gy + 34, pw0, n, sm(pl.tHit, pl.tHit + 0.2, t)); } }
      else { gauge(x, w / 2, gy, 100, 9, t >= pl.tHit ? 0.4 + 0.3 * Math.sin((t - pl.tHit) * 6) : 0, true, fin);
        const C = [44, 66]; if (t >= pl.tHit) { const N = Math.min(14, 5 + Math.round(refund / 150)); for (let i = 0; i < N; i++) { const t1 = pl.tHit + 0.04 * i, a = clamp((t - t1) / 0.5, 0, 1); if (a <= 0 || a >= 1) continue; const e = a * a, X = Bc[0] + (C[0] - Bc[0]) * e + Math.sin(a * Math.PI) * (hr(i, 81) - 0.5) * 160, Y = Bc[1] + (C[1] - Bc[1]) * e - Math.sin(a * Math.PI) * (80 + 80 * hr(i, 82)); nugget(x, X, Y, 7 + 3 * hr(i, 83), a * 9 + i); }
          const arrive = sm(pl.tHit + 0.3, pl.tHit + 0.8, t); tamaCounter(x, C[0], C[1], Math.round(tama0 + refund * arrive), refund, sm(pl.tHit, pl.tHit + 0.2, t), t >= pl.tHit + 0.3 && t < pl.tHit + 0.9 ? 1 - (t - pl.tHit - 0.3) / 0.6 : 0); } } };
    const frame = () => { if (done) return; const t = now();
      try {
        const forging = t < pl.tq, fire = sm(0, 0.5, t) * (pl.tHold > 0 && t > pl.tHold && t < pl.tq ? 1.35 : 1);
        let ph;
        if (forging) { const last = pl.hits.filter((v) => v <= t).pop(), since = last != null ? t - last : 9, shake = Math.exp(-since * 18) * 0.008, pz = sm(0, pl.tq, t), nx = pl.hits.find((v) => v > t - 1e-4);
          // 槌：次の打の 0.22 秒前から加速して振り下ろし（1→0）、当たった後は 0.5 まで跳ね返り、次の振り上げへ
          let hk = 1; if (nx != null && t > nx - 0.22) { const a = (t - (nx - 0.22)) / 0.22; hk = 1 - a * a; } else if (last != null && since < 0.3) hk = 0.5 * Math.sin(Math.min(1, since / 0.3) * Math.PI / 2); else if (last != null) hk = 0.5 + 0.5 * sm(0.3, 0.45, since);
          ph = { heat: 0.92, heatCol: heatAt(t), scale: clamp(0.85 * (1 - pl.hits.filter((v) => v <= t).length / Math.min(3, pl.n)), 0, 1), wk: 0.83, fire, hamA: 0, anvil: 1, lay: 1, ham: t > 0.25 ? hk : null, hamYaw: -0.75,
            cam: [0.74 - 0.03 * pz, 0.98 - 0.08 * pz - shake, 0.6 - 0.03 * pz], look: [0.8, -shake, 0.0], camUp: [1, 0.2, -0.5] }; }
        else { const q = t - pl.tq, cool = 1 - sm(0, 0.35, q), up = sm(pl.tHam, pl.tPose + 0.3, t), hit = pl.tHit > 0 && t >= pl.tHit, hd = hit ? (t - pl.tHit) / 0.5 : (t - pl.tHam) / pl.hamDur;   /* かぶり：当たった後に刃文の光をもう一度、強く走らせる（刃文が冴える） */
          ph = { heat: 0.92 * cool, heatCol: T.heat, scale: 0, fire: 0.45, head: hd, hamA: hit ? 1.35 - 0.25 * sm(pl.tHit + 0.4, pl.tHit + 0.9, t) : t > pl.tHam ? 1 - 0.4 * sm(pl.tPose, pl.tPose + 0.6, t) : 0, anvil: 0, up: 1, tilt: 0.45,
            cam: [0.05, 0.86 - 0.26 * up, 1.05 + 0.95 * up], look: [0, 0.8 - 0.25 * up, 0] }; }
        { const el = tier >= 4 ? elemOf(s) : '', q = t - pl.tq; st.U.uFlash.value = el === 'thunder' ? thunderK(q) : el === 'wind' ? 0.75 * Math.exp(-Math.pow((q - 0.18) / 0.12, 2)) : 0; if (el) st.U.uFlashCol.value.set(...(el === 'wind' ? [0.42, 0.95, 0.85] : [0.55, 0.7, 1.0]));
          if (pl.tHit > 0 && t >= pl.tHit) { const a = t - pl.tHit; st.U.uFlash.value = Math.max(st.U.uFlash.value, 1.1 * Math.exp(-a / 0.22) + (pl.kind === 'cap' ? 0 : 0.38)); st.U.uFlashCol.value.set(1.0, 0.86, 0.62); } }   /* かぶり：鋼が当たった瞬間に刃が熱く光り、その後も一段明るいまま残る（研ぎが上がった刀） */
        render(st, ph, t);
        // 火の粉（打つたび。色＝その時の鉄の色）と、槌の影
        x.clearRect(0, 0, w, h);
        if (forging) { const g = x.createRadialGradient(-w * 0.1, h * 0.12, 0, -w * 0.1, h * 0.12, h * 0.55); g.addColorStop(0, `rgba(255,96,30,${0.16 * fire})`); g.addColorStop(1, 'rgba(255,96,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }   // 奥の炉の火（暗がりの中の気配）
        else { const g = x.createRadialGradient(w * 0.15, h * 1.05, 0, w * 0.15, h * 1.05, h * 0.8); g.addColorStop(0, 'rgba(120,52,24,0.14)'); g.addColorStop(1, 'rgba(120,52,24,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }   // 姿：左下に炉の名残り
        // 火花（打つたび。打点から低く速く飛び、金床の面で跳ねる。色＝その時の鉄の色から橙へ）と、鉄肌の黒い薄片
        pl.hits.forEach((ht, i) => { if (t >= ht && !played['sp' + i]) { played['sp' + i] = 1; const [px, py] = hitPx(), c = heatAt(ht), R0 = (k) => hr(i * 97 + k, 5);
          for (let j = 0; j < 40; j++) { const sd = R0(j) < 0.5 ? -1 : 1, a = 0.1 + 0.75 * R0(j + 300), sp = 480 + 640 * R0(j + 600), bounce = R0(j + 1500) < 0.27;   // 2〜3 割は金床で跳ねる
            const ox = sd * (14 + 10 * R0(j + 1800)), oy = 4 * (R0(j + 1900) - 0.5); sparks.push({ k: 's', x: px + ox, y: py + oy, vx: sd * Math.cos(a) * sp, vy: -Math.sin(a) * sp, t: ht, c, life: 0.5 + 0.45 * R0(j + 900), gy: bounce ? py + oy + 8 + 22 * R0(j + 1200) : 1e9 }); }
          for (let j = 0; j < 4; j++) { const an = R0(j + 2000) * Math.PI * 2, sp = 500 + 400 * R0(j + 2100); sparks.push({ k: 'b', x: px, y: py, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 200, t: ht + 0.02 * j, life: 0.35 + 0.15 * R0(j + 2200) }); }   // 手前へ大きくぼけて飛ぶ粒
          for (let j = 0; j < 12; j++) { const sd = R0(j + 50) < 0.5 ? -1 : 1, a = 0.4 + 0.9 * R0(j + 350), sp = 180 + 320 * R0(j + 650); sparks.push({ k: 'f', x: px, y: py, vx: sd * Math.cos(a) * sp, vy: -Math.sin(a) * sp, t: ht, life: 0.55 + 0.3 * R0(j + 950), r0: R0(j + 1250) * 6, sz: 3 + 4 * R0(j + 1550), gy: py + 16 }); } } });
        // 1 粒の位置（a 秒後）：重力で曲がる弧。gy（金床の面）に当たったら、速さの 3 割で跳ね返る
        const posAt = (p, a, G) => { let X = p.x + p.vx * a, Y = p.y + p.vy * a + G * a * a * 0.5; if (Y > p.gy) { const tb = Math.max(0, (-p.vy - Math.sqrt(Math.max(0, p.vy * p.vy + 2 * G * (p.gy - p.y)))) / -G), bx = p.x + p.vx * tb, vyb = -(p.vy + G * tb) * 0.32, a2 = a - tb; X = bx + p.vx * 0.55 * a2; Y = Math.min(p.gy, p.gy + vyb * a2 + G * a2 * a2 * 0.5); } return [X, Y]; };
        x.save(); x.lineCap = 'round';
        for (const p of sparks) { const a = t - p.t; if (a < 0.04 || a > p.life) continue; const f = (1 - a / p.life) * (p.k === 's' ? sm(0.04, 0.09, a) : 1);   /* 生まれて 0.04 秒は描かず、0.09 秒までで現れる（芯が一か所に重なって塊に見えた） */
          if (p.k === 's') { const G = 1500; x.globalCompositeOperation = 'lighter'; const tail = [], N = 7; for (let k = 0; k <= N; k++) tail.push(posAt(p, Math.max(0, a - 0.11 * k / N), G));   // 尾：0.11 秒前までの弧
            for (let k = 0; k < N; k++) { const q0 = tail[k], q1 = tail[k + 1], ff = 1 - k / N; x.strokeStyle = rgbaHex(mixHex('#ffb040', '#c02a08', 1 - ff), 0.85 * f * ff); x.lineWidth = 1.8 * ff + 0.4; x.beginPath(); x.moveTo(q0[0], q0[1]); x.lineTo(q1[0], q1[1]); x.stroke(); }
            x.fillStyle = rgbaHex('#ffd890', f); x.beginPath(); x.arc(tail[0][0], tail[0][1], 1.2, 0, Math.PI * 2); x.fill(); }
          else if (p.k === 'b') { x.globalCompositeOperation = 'lighter'; const X = p.x + p.vx * a, Y = p.y + p.vy * a + 600 * a * a, r = 6 + 90 * a, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,150,60,${0.32 * f})`); g.addColorStop(0.6, `rgba(255,110,40,${0.12 * f})`); g.addColorStop(1, 'rgba(255,110,40,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }
          else { const [X, Y] = posAt(p, a, 1300); x.globalCompositeOperation = 'source-over'; x.save(); x.translate(X, Y); x.rotate(p.r0 + a * 14); x.fillStyle = `rgba(14,10,9,${0.92 * f})`; x.fillRect(-p.sz / 2, -p.sz * 0.35, p.sz, p.sz * 0.7); x.restore(); } }
        x.restore();
        pl.hits.forEach((ht) => { const d = ht - t; if (d > 0 && d < 0.14) { const [px, py] = hitPx(), g = x.createRadialGradient(px, py, 0, px, py, 160); g.addColorStop(0, `rgba(0,0,0,${0.5 * (1 - d / 0.14)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } });   // 槌が振り下ろされる影
        // 湯気：焼き入れから。画面を下から覆って、晴れる
        if (t > pl.tq - 0.05 && t < pl.tHam + 0.8) { const q = t - pl.tq, a = sm(-0.05, 0.2, q) * (1 - sm(0.3, 0.72, q)); if (tier >= 4 && elemOf(s) === 'wind') steamWind(x, w, h, q); else steam(x, w, h, q, a * (tier >= 4 ? 0.5 : 1)); }
        // 神器刀：焼き入れの時に、その刀の属性で見せる（風が渦を巻いて抜ける／雷が走る／炎が噴く）。属性は刀の表（elem）から、無ければ id から
        if (tier >= 4 && t > pl.tq - 0.05 && t < pl.tq + 1.0) elemFx(x, w, h, elemOf(s), t - pl.tq, st, T);
        upFx1(x, w, h, t);
        // 音
        once('fire', 0.02, () => sfx('kaze', { rate: 0.5, gain: 0.5 }));
        pl.hits.forEach((ht, i) => once('h' + i, ht, () => { sfx('blocked', { rate: 0.66 - 0.04 * tier + 0.02 * (i % 2), gain: 1.0 + 0.1 * tier }); sfx('don', { rate: 0.72 - 0.05 * tier, gain: 0.45 + 0.15 * tier + (i === pl.n - 1 ? 0.3 : 0) }); }));
        if (pl.tHold > 0) once('hold', pl.tHold, () => sfx('kaze', { rate: 0.7, gain: 0.6 }));
        once('q', pl.tq, () => sfx('quench', { gain: 0.9 }));
        if (tier >= 4 && elemOf(s) === 'thunder') { once('raiLoad', 0.05, () => sfx('thunder', { gain: 0 })); once('rai', pl.tq + 0.35, () => { if (!sfx2('thunder', { gain: 1.0, lp: 900 })) sfx('don', { rate: 0.3, gain: 1.0, lp: 220, verbK: 1.6 }); }); }   /* 遠くの雷鳴：最初の稲妻（tq+0.05）から 0.3 秒遅れて。素材は thunder（audio.js）。始めに無音で呼んで読ませておき、読めていなければ低い don で代える */
        once('ham', pl.tHam, () => sfx('glint', { rate: 1.15 - 0.1 * tier, gain: 0.8 + 0.15 * tier }));
        once('pose', pl.tPose, () => sfx('koiguchi', { gain: 1.0 }));
        if (pl.tHit > 0) { once('upIn', pl.tIn, () => sfx('kaze', { rate: 1.3, gain: 0.5 })); once('upHit', pl.tHit, () => { sfx('blocked', { rate: 0.62, gain: 1.2 }); sfx('don', { rate: 0.7, gain: 0.7 }); sfx('glint', { rate: 1.0, gain: 1.0 }); }); if (pl.kind === 'cap') once('upTama', pl.tHit + 0.5, () => sfx('tap', { rate: 1.3, gain: 0.9 })); }
        if (t >= pl.tPose - 0.1) mei.classList.add('on');
        if (t >= pl.tRes && !resEl) result();
      } catch (e) { console.error('[鍛冶の演出]', e); end(); return; }
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    CUR = { end, el, pl, now, st }; return CUR;
  }
  const ELEM_ID = { murakumo: 'wind', yata: 'thunder', yasakani: 'fire' };
  const thunderK = (q) => { let f = 0; for (let n = 0; n < 3; n++) { const a = q - (0.05 + n * 0.22); if (a >= 0 && a <= 0.16) f = Math.max(f, 1 - a / 0.16); } return f; };   // 雷の光の強さ（焼き入れからの秒 q）
  const MARK_EL = { cloud: 'wind', bolt: 'thunder', flame: 'fire' };   /* 刀の表の拵えの印（JF）から属性を読む */
  const elemOf = (s) => s.elem || (s.look && (s.look.elem || MARK_EL[s.look.mark])) || ELEM_ID[s.id] || 'wind';
  // 属性の拍（2D、q＝焼き入れからの秒、0〜1）。刀身の位置を画面に写して、そこを中心に描く
  function elemFx(x, w, h, el, q, st, T) {
    const pts = []; for (let i = 0; i <= 16; i++) { const v3 = new st.THREE.Vector3(...st.B.at(i / 16, 0.45)).applyMatrix4(st.blade.matrixWorld).project(st.cam); pts.push([(v3.x * 0.5 + 0.5) * w, (0.5 - v3.y * 0.5) * h]); }
    const k = Math.max(0, Math.min(1, q / 0.12)) * (1 - sm(0.7, 1.0, q)); if (k <= 0) return; x.save(); x.globalCompositeOperation = 'lighter';
    if (el === 'thunder') {   /* 雷：上から刀身へ 3 回。1 回に 2〜3 本を重ねる（芯は太い白、外は青い光）。形は毎コマ変える。枝は細く短命で明滅。刀身の照り返しは uFlash（地鉄の肌を残す青白の足し） */
      const fr = Math.floor(q * 60);
      for (let n = 0; n < 3; n++) { const t0 = 0.05 + n * 0.22, a = q - t0; if (a < 0 || a > 0.16) continue; const f = 1 - a / 0.16, tgt = pts[4 + n * 5] || pts[pts.length - 1], fl = 0.7 + 0.3 * hr(fr, n);
        x.fillStyle = `rgba(120,150,255,${0.07 * f * fl})`; x.fillRect(0, 0, w, h);
        const nb = 2 + (hr(n, 21) < 0.5 ? 1 : 0);
        for (let k2 = 0; k2 < nb; k2++) { const sd = fr * 13 + n * 101 + k2 * 37, main = k2 === 0, sx = tgt[0] + (hr(n * 3 + k2, 1) - 0.5) * (main ? 110 : 170), ex = tgt[0] + (main ? 0 : (hr(sd, 4) - 0.5) * 50), ey = tgt[1] + (main ? 0 : (hr(sd, 5) - 0.5) * 60);
          const path = [[sx, -10]]; for (let i = 1; i <= 14; i++) { const u = i / 14, j = (hr(sd + i, 7) - 0.5) * (main ? 58 : 70) * (1 - u * 0.75) * (0.6 + 0.8 * hr(sd + i, 8)); path.push([sx + (ex - sx) * u + j, -10 + (ey + 10) * u + (hr(sd + i, 9) - 0.5) * 10]); }
          const line = (lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); path.forEach((q2, i) => x[i ? 'lineTo' : 'moveTo'](q2[0], q2[1])); x.stroke(); };
          const m = main ? 1 : 0.6; x.lineJoin = 'round'; x.lineCap = 'round';
          line(52 * m, `rgba(60,95,255,${0.13 * f * fl})`); line(28 * m, `rgba(80,120,255,${0.26 * f * fl})`); line(13 * m, `rgba(130,165,255,${0.5 * f * fl})`); line(7 * m, `rgba(220,232,255,${0.95 * f * fl})`); line(3 * m, `rgba(255,255,255,${f})`);
          for (let i = 3; i < 13; i++) { if (hr(sd + i, 11) < 0.5) continue; const [bx, by] = path[i], L = 24 + 50 * hr(sd + i, 12), an = (hr(sd + i, 13) - 0.5) * 2.0 + Math.PI / 2; x.strokeStyle = `rgba(170,195,255,${0.75 * f * hr(sd + i, 14)})`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(an) * L * 0.5 + (hr(sd + i, 15) - 0.5) * 14, by + Math.sin(an) * L * 0.5); x.lineTo(bx + Math.cos(an) * L, by + Math.sin(an) * L); x.stroke(); } }
        const g = x.createRadialGradient(tgt[0], tgt[1], 0, tgt[0], tgt[1], 120); g.addColorStop(0, `rgba(190,210,255,${0.45 * f})`); g.addColorStop(0.35, `rgba(90,125,255,${0.2 * f})`); g.addColorStop(1, 'rgba(90,125,255,0)'); x.fillStyle = g; x.fillRect(tgt[0] - 120, tgt[1] - 120, 240, 240); } }
    else if (el === 'fire') {   // 炎：刀身の全長から、炎の舌が上へ噴き上がり、火の粉が昇る
      for (let i = 0; i < 44; i++) { const p = pts[Math.floor(hr(i, 1) * pts.length)], ph = hr(i, 2), a = (q * 1.8 + ph) % 1, hgt = (140 + 140 * hr(i, 3)) * k, fx = p[0] + (hr(i, 4) - 0.5) * 30 + Math.sin(q * 9 + i) * 8 * a, fy = p[1] - a * hgt, r = (26 + 30 * hr(i, 5)) * (1 - a * 0.5);
        x.save(); x.translate(fx, fy); x.rotate(Math.sin(q * 5 + i) * 0.15); x.scale(0.42, 1.9); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,${Math.round(215 - 120 * a)},${Math.round(110 - 90 * a)},${0.7 * k * (1 - a)})`); g.addColorStop(0.45, `rgba(255,96,20,${0.3 * k * (1 - a)})`); g.addColorStop(1, 'rgba(255,60,10,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }   // 炎の舌：縦に長い形で、揺れながら昇る
      for (let i = 0; i < 40; i++) { const p = pts[Math.floor(hr(i, 6) * pts.length)], a = (q * 1.2 + hr(i, 7)) % 1, ex = p[0] + (hr(i, 8) - 0.5) * 80 + Math.sin(q * 6 + i) * 14, ey = p[1] - a * (180 + 160 * hr(i, 9)); x.fillStyle = `rgba(255,${Math.round(190 - 90 * a)},70,${0.9 * k * (1 - a)})`; x.fillRect(ex - 1, ey - 1, 2, 2); } }
    else {   /* 風：刀身の近くは密に、外へ向かって角度の開く扇で上へ吹き上がる流線。長さも速さも揃えず、先が細り、尾は透ける。主役は湯気が裂けて横へ流れる所（steamWind） */
      const top = pts[pts.length - 1], bot = pts[0], dxB = top[0] - bot[0], dyB = top[1] - bot[1], Lb = Math.hypot(dxB, dyB) || 1, ux = dxB / Lb, uy = dyB / Lb;
      for (let i = 0; i < 46; i++) { const sgn = hr(i, 1) < 0.5 ? -1 : 1, r = Math.pow(hr(i, 2), 2.2), off = sgn * r * 170, ang = sgn * r * 0.75, ca = Math.cos(ang), sa = Math.sin(ang), dx = ux * ca - uy * sa, dy = ux * sa + uy * ca;
        const sp = 900 + 1500 * hr(i, 3), len = (40 + 220 * Math.pow(hr(i, 4), 1.5)) * (1 - 0.4 * r), d = (q * sp + hr(i, 5) * Lb * 1.3) % (Lb * 1.3) - Lb * 0.15, b0 = 0.1 + 0.85 * hr(i, 9);
        const hx = bot[0] + dxB * b0 - uy * off + dx * d, hy = bot[1] + dyB * b0 + ux * off + dy * d, tx = hx - dx * len, ty = hy - dy * len, wd = (0.7 + 1.6 * hr(i, 7)) * (1 - 0.5 * r), al = 0.75 * k * (0.35 + 0.65 * hr(i, 6)) * (1 - 0.6 * r);
        const g = x.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(220,240,240,0)'); g.addColorStop(0.75, `rgba(225,242,245,${al})`); g.addColorStop(1, `rgba(240,250,255,${al * 0.6})`); x.fillStyle = g;
        const nx = -dy, ny = dx, mx = tx + dx * len * 0.72, my = ty + dy * len * 0.72; x.beginPath(); x.moveTo(tx, ty); x.lineTo(mx + nx * wd, my + ny * wd); x.lineTo(hx, hy); x.lineTo(mx - nx * wd, my - ny * wd); x.closePath(); x.fill(); } }
    x.restore(); }
  let FOG2 = null; const fog = () => { if (FOG2) return FOG2; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let i = 0; i < 80; i++) { const r = 20 + 40 * hr(i, 3), px = r + (256 - 2 * r) * hr(i, 1), py = r + (256 - 2 * r) * hr(i, 2), gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(235,232,228,${0.06 + 0.08 * hr(i, 4)})`); gr.addColorStop(1, 'rgba(235,232,228,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); } FOG2 = c; return c; };
  function steam(x, w, h, q, a, dx) { if (a <= 0.003) return; const f = fog(); x.save(); for (let i = 0; i < 10; i++) { const sz = w * (1.1 + 0.9 * hr(i, 43)), sx = w * (hr(i, 41) * 1.2 - 0.6) + (dx || 0) * (0.6 + 0.6 * hr(i, 46)), sy = h * (0.85 - 0.75 * hr(i, 45)) - q * h * (0.25 + 0.2 * hr(i, 42));
    x.globalAlpha = clamp(a * (0.7 + 0.5 * hr(i, 44)), 0, 1); x.drawImage(f, sx, sy, sz, sz); } x.restore(); }
  /* 風の湯気：焼き入れで立った湯気が、風で横の筋に裂け、筋ごとに違う速さで右へ流れて晴れる（刃文の光が走る前に晴れ切る） */
  function steamWind(x, w, h, q) { const a = sm(-0.05, 0.1, q) * (1 - sm(0.34, 0.78, q)); if (a <= 0.003) return; const f = fog(), e = sm(0.06, 0.7, q), S = 6; x.save();
    for (let i = 0; i < 11; i++) { const sz = w * (1.0 + 0.8 * hr(i, 43)), sx = w * (hr(i, 41) * 1.1 - 0.55), sy = h * (0.82 - 0.7 * hr(i, 45)) - q * h * 0.08;
      for (let j = 0; j < S; j++) { const sp = 0.5 + 1.4 * hr(i * 7 + j, 47), st = (1 + 2.2 * e * sp), ox = e * w * 1.5 * sp + Math.sin(j * 2.1 + i) * 10 * e, oy = (j - S / 2) * 3 * e;
        x.globalAlpha = clamp(a * (0.75 + 0.45 * hr(i, 44)) * (1 - 0.55 * e * hr(i * 5 + j, 48)) / (1 + (S - 1) * 0.55 * (1 - sm(0, 0.45, e))), 0, 1);   /* 裂ける前は重ねた写しの合計が湯気 1 つ分になるよう薄める */ const hh = sz * (1 - 0.72 * e) / Math.max(1, S * e * 0.8); x.drawImage(f, sx + ox, sy + sz * (j + 0.5) / S - hh / 2 + oy, sz * st, hh); } }   /* 裂け目は湯気の形ごと縦に潰して並べる（切り口の硬い線を出さない） */
    x.restore(); }
  const hr = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 0.5) * 43758.5453; return v - Math.floor(v); };
  const hx = (hh) => { const n = parseInt(hh.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mixHex = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  const rgbaHex = (hh, al) => { const c = hx(hh); return `rgba(${c[0]},${c[1]},${c[2]},${clamp(al, 0, 1).toFixed(3)})`; };

  // ───────────────────────── 10 連 ─────────────────────────
  //   10 振りを金床の台に並べて寝かせ、槌の連打で一緒に熱を上げ（芯の色はそれぞれの段の色へ＝高い段ほど白熱に寄る）、まとめて焼き入れ。
  //   湯気が晴れると、光が左から右へ刃文を順に灯す（1 振り 0.16 秒）。宝刀より上の刀に光が来た時だけ短く止まる。最後に一覧。8 秒以内
  function plan10(res) {
    const hits = [0, 1, 2, 3, 4, 5].map((i) => 0.55 + 0.22 * i), tq = hits[5] + 0.35, ts = tq + 0.62; let holdSum = res.reduce((a, r) => a + [0, 0, 0.35, 0.6, 0.8][r.tier], 0); const hk = holdSum > 1.8 ? 1.8 / holdSum : 1;
    const at = [], dur = []; let t = ts; res.forEach((r) => { at.push(t); const d = 0.16 + [0, 0, 0.35, 0.6, 0.8][r.tier] * hk; dur.push(d); t += d; });
    /* かぶりのまとめ（docs/135 §15）：新しい刀を見せた後に、かぶった刀へ新しい鋼を順に打ち込む（研ぎが上がる）。上限の刀は鋼が玉鋼に割れて手元へ。1 振りずつ 0.09 秒ずらす */
    const ups = res.map((r, i) => (r.isNew ? -1 : i)).filter((i) => i >= 0), tUp = ups.length ? t + 0.15 : -1, upHit = {}; ups.forEach((i, k) => { upHit[i] = tUp + 0.3 + 0.09 * k; }); if (ups.length) t = tUp + 0.3 + 0.09 * (ups.length - 1) + 0.75;
    const tEnd = t + 0.45; return { hits, tq, ts, at, dur, tUp, upHit, ups, tEnd, tRes: tEnd, beats: [...hits, tq, ts, ...at.filter((_, i) => res[i].tier >= 2), ...(ups.length ? [tUp + 0.3] : []), tEnd] };
  }
  function run10(res, o = {}) {
    if (CUR) CUR.end(true); css();
    const S = R.swords, Lx = window.__slice; if (!Lx || !Lx.renderer || !Lx.THREE) return null; const THREE = Lx.THREE, pl = plan10(res);
    const sts = res.map((r) => stage(S.get(r.id))); if (sts.some((x) => !x)) return null;
    const base = sts[0], scene = base.scene, cam = base.cam; base.anv.visible = false;
    const TU = { uHeat: { value: 0 }, uHeatCol: { value: new THREE.Vector3(1.0, 0.3, 0.05) }, uSp: { value: 0.088 }, uZ0: { value: -0.396 } };   /* 台：黒く焼けた木。木目、縁の影、熱い刀身の光の照り返し（刀の並ぶ所に縞で落ちる） */
    const tm = new THREE.ShaderMaterial({ uniforms: TU, vertexShader: 'varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uHeat, uSp, uZ0; uniform vec3 uHeatCol; varying vec3 vP, vN;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float top = step(0.5, vN.y); vec2 q = vec2(vP.x * 3.0, vP.z * 60.0 + vn(vec2(vP.x * 2.0, vP.z * 8.0)) * 6.0); float grain = vn(q) * 0.6 + vn(q * vec2(4.0, 2.5)) * 0.4;
          float char = smoothstep(0.35, 0.75, vn(vec2(vP.x * 9.0, vP.z * 14.0)));   // 焼けの黒い所と、少し残る木の茶
          vec3 wood = mix(vec3(0.010, 0.006, 0.004), vec3(0.045, 0.022, 0.012), grain * (1.0 - 0.7 * char));
          float edge = smoothstep(0.0, 0.08, 0.7 - abs(vP.x - 0.0)) * smoothstep(0.0, 0.08, 0.525 - abs(vP.z));   // 縁へ暗く（影）
          float zz = (vP.z - uZ0) / uSp, near = exp(-pow((fract(zz + 0.5) - 0.5) / 0.32, 2.0)) * step(-0.5, zz) * step(zz, 9.5) * smoothstep(-0.62, -0.1, vP.x) * smoothstep(0.62, 0.45, vP.x);   // 刀の並ぶ所
          vec3 col = wood * (0.35 + 0.65 * edge) * top + wood * 0.25 * (1.0 - top) + uHeatCol * uHeat * near * top * 0.16 + uHeatCol * uHeat * top * 0.02 * edge;
          gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0); }` });
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 1.05), tm); table.position.set(0.55, -0.162, 0); scene.add(table);
    sts.forEach((st, i) => { st.zi = (i - 4.5) * 0.088; if (i) { scene.add(st.blade); st.anv.geometry.dispose(); st.anv.material.dispose(); } st.blade.rotation.set(-Math.PI / 2, 0, 0); st.blade.position.set(0, 0, st.zi); });
    const el = $('div', 'kz-gs'), fx = $('canvas', 'fx'), skip = $('button', 'skip', 'スキップ'); el.append(fx, skip); document.body.appendChild(el);
    const cv = Lx.renderer.domElement, hidden = []; for (const c of document.body.children) if (c !== el && !c.contains(cv) && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE') { hidden.push([c, c.style.visibility]); c.style.visibility = 'hidden'; }
    const tick0 = Lx.tick; Lx.tick = () => {};
    const k = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth || 390, h = el.clientHeight || 844; fx.width = Math.round(w * k); fx.height = Math.round(h * k); const x = fx.getContext('2d'); x.scale(k, k);
    const t0 = performance.now(); let jump = 0, raf = 0, done = false, listEl = null; const played = {}, sparks = [];
    const now = () => (R.forgeShow._clock != null ? R.forgeShow._clock : (performance.now() - t0) / 1000) + jump;
    const next = () => { const t = now(), b = pl.beats.find((v) => v > t + 0.02); if (b != null) jump += b - t; };
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); const t = now(); if (t < pl.tEnd) { jump += pl.tEnd - t; played.skipped = 1; } });
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (now() < pl.tEnd) next(); });
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); Lx.tick = tick0; for (const [c, v] of hidden) c.style.visibility = v; el.remove(); freeSt(sts); CUR = null; if (!quiet && o.after) o.after(); };
    const once = (key, at, fn) => { if (played[key] || now() < at) return; played[key] = 1; if (!played.skipped) fn(); };
    const CORE = ['#ff9a3a', '#ffb24a', '#ffcf6a', '#ffe6a0', '#fff1c8'], tgt = [3, 7, 1, 5, 8, 4];   // 槌が当たる刀（順）
    /* かぶりのまとめの 2D：かぶった刀ごとに鋼が飛んで当たり、山形の印が昇って刀の上に残る。上限の刀は鋼が玉鋼の粒に割れて左上の数へ。初入手の刀は段の色の小さな輪が残る。スキップしても終わりの形（印）は残る */
    const refundAll = res.reduce((a, r) => a + (r.refund || 0), 0), tama1 = R.meta && R.meta.tama ? R.meta.tama() : 0, tama0 = o.demo ? tama1 : Math.max(0, tama1 - refundAll);
    const bpx = (i, u) => { const v = new THREE.Vector3(u, 0.02, sts[i].zi).project(cam); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; };
    const upFx10 = (x, w, h, t) => { if (pl.tUp < 0 && t < pl.ts) return;
      res.forEach((r, i) => { const T = S.TIERS[S.get(r.id).tier]; if (r.isNew) { if (t >= pl.at[i] + 0.1) { const P = bpx(i, 0.95), a = t - pl.at[i] - 0.1; x.save(); x.strokeStyle = rgbaHex(T.ui, 0.9); x.lineWidth = 2; x.beginPath(); x.arc(P[0], P[1], 4 + 7 * sm(0, 0.3, a), 0, Math.PI * 2); x.stroke(); x.restore(); } return; }
        const uh = pl.upHit[i]; if (uh == null || t < uh - 0.3) return; const P = bpx(i, 0.62);
        if (t < uh) { const a = (t - (uh - 0.3)) / 0.3, e = a * a * (3 - 2 * a); ingot(x, P[0] + (w * 0.5 - P[0]) * (1 - e), P[1] + (h + 40 - P[1]) * (1 - e), 0.55, 0.4 * (1 - a)); return; }
        const a = t - uh; if (a < 0.3) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(P[0], P[1], 0, P[0], P[1], 70); g.addColorStop(0, `rgba(255,220,160,${0.8 * (1 - a / 0.3)})`); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(P[0] - 70, P[1] - 70, 140, 140); x.restore(); }
        if (r.refund) { const C = [44, 66]; for (let j = 0; j < 4; j++) { const b = clamp((a - 0.03 * j) / 0.5, 0, 1); if (b <= 0 || b >= 1) continue; const e = b * b; nugget(x, P[0] + (C[0] - P[0]) * e, P[1] + (C[1] - P[1]) * e - Math.sin(b * Math.PI) * 60, 5, b * 8 + j); } const Q = bpx(i, 0.95); nugget(x, Q[0], Q[1] - 12, 6, 0.3); }
        else { const Q = bpx(i, 0.95), KM = S.KAS_MAX || 0; if (KM) { const lit = r.kasane != null ? r.kasane : KM, fl = Math.exp(-a / 0.5); x.save(); x.globalAlpha = sm(0, 0.15, a); for (let j = 0; j < KM; j++) { const Y = Q[1] - 10 - j * 9, on = j < lit; x.save(); x.translate(Q[0], Y); x.rotate(Math.PI / 4); if (on) { x.fillStyle = '#ffd27a'; x.fillRect(-3, -3, 6, 6); } x.strokeStyle = on ? '#ffe6b0' : 'rgba(255,214,140,0.45)'; x.lineWidth = 1; x.strokeRect(-3, -3, 6, 6); x.restore();
            if (r.up === 'kas' && j === lit - 1 && fl > 0.02) { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(Q[0], Y, 0, Q[0], Y, 26); g.addColorStop(0, `rgba(255,220,150,${0.9 * fl})`); g.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = g; x.fillRect(Q[0] - 26, Y - 26, 52, 52); x.globalCompositeOperation = 'source-over'; } } x.restore(); } } });   /* かぶった刀の上に、重ねの灯り（小）を縦に 4 つ */
      if (refundAll && pl.tUp > 0 && t >= pl.tUp + 0.3) { const arrive = sm(pl.tUp + 0.6, pl.tUp + 1.2, t); tamaCounter(x, 44, 66, Math.round(tama0 + refundAll * arrive), refundAll, sm(pl.tUp + 0.3, pl.tUp + 0.5, t), 0); } };
    const list = () => { listEl = $('div', 'res list'); const rows = res.map((r) => { const sw = S.get(r.id), T = S.TIERS[sw.tier], st = stTxt(r); return `<div class="row"><i style="background:${T.ui}"></i><span class="nm">${sw.name}</span><span class="tn" style="color:${T.ui}">${T.name}</span><span class="mk ${r.isNew ? 'new' : r.refund ? 'cap' : 'up'}" style="--c:${T.ui}"></span><span class="st">${st}</span></div>`; }).join('');
      const nN = res.filter((r) => r.isNew).length, nC = res.filter((r) => !r.isNew && r.refund).length, nU = res.length - nN - nC, gain = res.reduce((a, r) => a + (r.isNew || r.refund ? 0 : r.up === 'kas' ? S.powNum(r.id, r.togi, r.kasane) - S.powNum(r.id, r.togi, Math.max(0, r.kasane - 1)) : S.powNum(r.id, r.togi, r.kasane) - S.powNum(r.id, Math.max(0, r.togi - 1), r.kasane)), 0);
      const sum = `<div class="sum">${nN ? `<span><span class="mk new" style="--c:#efe9df"></span>${nN}</span>` : ''}${nU ? `<span><span class="mk up"></span>${nU}<small>威力 ＋${gain}</small></span>` : ''}${nC ? `<span><span class="mk cap"></span>${nC}<small>＋${refundAll}</small></span>` : ''}</div>`;   /* まとめ：新しい刀・強くなった刀・玉鋼に戻った刀の数（形の印で） */
      listEl.innerHTML = `<div class="tr">10連</div>${sum}<div class="rows">${rows}</div>`; const bar = $('div', 'bar'); listEl.appendChild(bar);
      const back = $('button', '', '戻る'); back.addEventListener('click', () => end()); bar.appendChild(back);
      if (!o.demo && R.forge && R.meta && R.meta.tama() >= R.forge.RULE.ten) { const a = $('button', '', 'もう1回'); a.addEventListener('click', () => { end(true); R.forge.buy(10, o.after); }); bar.appendChild(a); }
      el.appendChild(listEl); requestAnimationFrame(() => listEl.classList.add('on')); skip.style.display = 'none'; };
    const frame = () => { if (done) return; const t = now();
      try {
        const forging = t < pl.tq, nh = pl.hits.filter((v) => v <= t).length, fire = sm(0, 0.5, t), last = pl.hits.filter((v) => v <= t).pop(), since = last != null ? t - last : 9, shake = Math.exp(-since * 18) * 0.01;
        const ni = pl.hits.findIndex((v) => v > t - 1e-4), nx = ni >= 0 ? pl.hits[ni] : null, li = nh - 1; let hk = 1; if (nx != null && t > nx - 0.16) { const a = (t - (nx - 0.16)) / 0.16; hk = 1 - a * a; } else if (last != null && since < 0.2) hk = 0.4 * Math.sin(Math.min(1, since / 0.2) * Math.PI / 2); else if (last != null) hk = 0.4 + 0.6 * sm(0.2, 0.3, since);
        const hz = sts[tgt[Math.max(0, ni >= 0 && nx - t < 0.16 ? ni : Math.max(0, li))]].zi;
        sts.forEach((st, i) => { const U = st.U, tr = res[i].tier; U.uHeat.value = forging ? 0.92 : 0.92 * (1 - sm(pl.tq, pl.tq + 0.35, t)); U.uHeatCol.value.set(...lin(mixHex('#b83a0c', CORE[tr], Math.min(1, nh / 6)))); U.uScale.value = clamp(0.85 * (1 - nh / 6), 0, 1); U.uFire.value = forging ? fire : 0.45; U.uTime.value = t; if (U.uGlow) U.uGlow.value = 0.6;
          const s0 = pl.at[i], a = t - s0; U.uHead.value = a / 0.45; U.uHamA.value = a > 0 ? 1 - 0.55 * sm(0.45, 0.9, a) : 0;
          const uh = pl.upHit[i]; U.uFlash.value = uh != null && t >= uh ? 1.0 * Math.exp(-(t - uh) / 0.22) + (res[i].refund ? 0 : 0.32) : 0; if (uh != null) U.uFlashCol.value.set(1.0, 0.86, 0.62);
          if (uh != null && t >= uh && !res[i].refund) { U.uHead.value = (t - uh) / 0.4; U.uHamA.value = 1.2 - 0.5 * sm(uh + 0.4, uh + 0.8, t); } });   /* かぶった刀：鋼が当たると熱く光り、刃文の光がもう一度走り、一段明るいまま残る */
        TU.uHeat.value = forging ? 0.92 : 0.92 * (1 - sm(pl.tq, pl.tq + 0.35, t)); TU.uHeatCol.value.set(...lin(mixHex('#b83a0c', '#ffb24a', Math.min(1, nh / 6))));
        base.anv.visible = false; base.ham.visible = forging && t > 0.3; if (base.ham.visible) { base.ham.position.set(0.62, 0.042 + 0.3 * hk, hz); base.ham.rotation.set(0, -0.75, -0.25 - 0.7 * hk); }
        // カメラ：全体を上から。宝刀より上に光が止まる間だけ、その刀へ寄って少し傾ける（止まりの秒の中で寄って戻る）
        let cp = [0.42, 4.0 - shake, 0.77], cl = [0.56, -shake, 0.11], cu = [1, 0, -0.18]; const hi = pl.at.findIndex((a0, i) => res[i].tier >= 2 && t >= a0 && t < a0 + pl.dur[i]);
        if (hi >= 0) { const a0 = pl.at[hi], d = pl.dur[hi], e = Math.sin(Math.PI * clamp((t - a0) / d, 0, 1)), zi = sts[hi].zi; cp = [cp[0] + (0.62 - cp[0]) * e, cp[1] + (1.25 - cp[1]) * e, cp[2] + (zi + 0.32 - cp[2]) * e]; cl = [cl[0] + (0.72 - cl[0]) * e, cl[1], cl[2] + (zi - cl[2]) * e]; cu = [1, 0, -0.18 - 0.35 * e]; }
        const r = Lx.renderer, sz = r.getSize(new THREE.Vector2()); cam.aspect = sz.x / sz.y; cam.position.set(...cp); cam.up.set(...cu); cam.lookAt(...cl); cam.fov = 32; cam.updateProjectionMatrix();
        const pw = Math.round(sz.x * r.getPixelRatio()), phh = Math.round(sz.y * r.getPixelRatio()); if (!base.rt || base.rt.width !== pw) { if (base.rt) base.rt.dispose(); base.rt = new THREE.WebGLRenderTarget(pw, phh, { depthBuffer: true, samples: 4 }); }
        render(base, { heat: base.U.uHeat.value, fire: base.U.uFire.value, head: base.U.uHead.value, hamA: base.U.uHamA.value, scale: base.U.uScale.value, glow: 0.6, lay: 1, cam: cp, look: cl, camUp: cu, ham: base.ham.visible ? hk : null, hamZ: hz, bz: base.zi }, t);
        base.blade.rotation.set(-Math.PI / 2, 0, 0); base.blade.position.set(0, 0, base.zi); base.U.uHeatCol.value.set(...lin(mixHex('#b83a0c', CORE[res[0].tier], Math.min(1, nh / 6))));
        x.clearRect(0, 0, w, h);
        if (forging) { const g = x.createRadialGradient(-w * 0.1, h * 0.12, 0, -w * 0.1, h * 0.12, h * 0.55); g.addColorStop(0, `rgba(255,96,30,${0.16 * fire})`); g.addColorStop(1, 'rgba(255,96,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
        pl.hits.forEach((ht, i) => { if (t >= ht && !played['sp' + i]) { played['sp' + i] = 1; const v = new THREE.Vector3(0.62, 0.012, sts[tgt[i]].zi).project(cam), px = (v.x * 0.5 + 0.5) * w, py = (0.5 - v.y * 0.5) * h, R0 = (kk) => hr(i * 97 + kk, 5);
          for (let j = 0; j < 22; j++) { const sd = R0(j) < 0.5 ? -1 : 1, a = 0.1 + 0.75 * R0(j + 300), sp = 380 + 520 * R0(j + 600); sparks.push({ x: px + sd * 10, y: py, vx: sd * Math.cos(a) * sp, vy: -Math.sin(a) * sp, t: ht, life: 0.45 + 0.4 * R0(j + 900) }); } } });
        x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
        for (const p of sparks) { const a = t - p.t; if (a < 0.04 || a > p.life) continue; const f = (1 - a / p.life) * sm(0.04, 0.09, a), P = (aa) => [p.x + p.vx * aa, p.y + p.vy * aa + 1500 * aa * aa * 0.5]; let q0 = P(a);
          for (let kk = 1; kk <= 5; kk++) { const q1 = P(Math.max(0, a - 0.02 * kk)), ff = 1 - kk / 6; x.strokeStyle = rgbaHex(mixHex('#ffb040', '#c02a08', 1 - ff), 0.85 * f * ff); x.lineWidth = 1.6 * ff + 0.3; x.beginPath(); x.moveTo(q0[0], q0[1]); x.lineTo(q1[0], q1[1]); x.stroke(); q0 = q1; } }
        x.restore();
        if (t > pl.tq - 0.05 && t < pl.ts + 0.4) { const q = t - pl.tq, a = sm(-0.05, 0.2, q) * (1 - sm(0.3, 0.72, q)); steam(x, w, h, q, a); }
        upFx10(x, w, h, t);
        const ji = res.findIndex((r) => r.tier >= 4); if (ji >= 0 && t > pl.tq - 0.05 && t < pl.tq + 1.0) elemFx(x, w, h, elemOf(S.get(res[ji].id)), t - pl.tq, { THREE, B: sts[ji].B, blade: sts[ji].blade, cam }, S.TIERS[4]);
        // 音：槌の連打（段の最高で重さを決める）、焼き入れ、灯る音（段で低く、止まる刀で強く）
        const best = res.reduce((m, r) => Math.max(m, r.tier), 0);
        once('fire', 0.02, () => sfx('kaze', { rate: 0.5, gain: 0.5 }));
        pl.hits.forEach((ht, i) => once('h' + i, ht, () => { sfx('blocked', { rate: 0.7 - 0.03 * best + 0.03 * (i % 3), gain: 0.9 }); if (i % 2 === 0) sfx('don', { rate: 0.75, gain: 0.4 }); }));
        once('q', pl.tq, () => sfx('quench', { gain: 1.0 }));
        pl.at.forEach((at, i) => once('l' + i, at, () => { const tr = res[i].tier; if (tr >= 2) sfx('glint', { rate: 1.15 - 0.1 * tr, gain: 0.8 + 0.15 * tr }); else sfx('tap', { rate: 1 + 0.06 * i, gain: 0.7 }); }));
        once('end', pl.tEnd, () => sfx('koiguchi', { gain: 0.9 }));
        pl.ups.forEach((i, kk) => once('uh' + i, pl.upHit[i], () => { sfx('blocked', { rate: 0.66 + 0.04 * (kk % 3), gain: 0.9 }); if (res[i].refund) sfx('tap', { rate: 1.3, gain: 0.8 }); else sfx('glint', { rate: 1.1, gain: 0.7 }); }));
        if (t >= pl.tEnd && !listEl) list();
      } catch (e) { console.error('[鍛冶の演出 10]', e); end(); return; }
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    CUR = { end, el, pl, now }; return CUR;
  }

  R.forgeShow = { stage, render, bladeGeo, sm, run, run10, plan1, plan10, cur: () => CUR,
    kit: { css, freeSt, stTxt, lights, notches, upNum, gauge, nugget, tamaCounter, ringFx, elemOf, elemFx, lin, hr, mixHex, rgbaHex, sfx, $ } };   /* 納め（forge_osame.js、docs/146）が同じ部品を使う */
})();
