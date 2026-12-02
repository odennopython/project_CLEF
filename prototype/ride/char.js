// char.js：主人公ナギと敵クルーのライダー。担当B。docs/59 §3 の契約：createHero()／createEnemy(kind)、Rider（root, play, update, setFacing, tip, chest, trailAnchor, pal, flash, anim/animT）。
// 構成：(1) 形の道具（ロフト・合成・色見本）(2) 顔の絵（canvas）(3) 毎フレームのばね（マフラー・髪・裾・尻尾）(4) 体の組み立て (5) キーポーズのコマ打ち (6) Rider (7) 各人物の仕様。
// 座標（root の中）：+x＝相手のいる側（体の正面）、+y＝上、+z＝板の後ろ（風下）。進行方向は -z。右手（刀）は +z 側。
(() => {
  const R = window.RIDE, T = THREE, G = R.gfx, Ch = R.char, PI = Math.PI;
  const V3 = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const AX = V3(1, 0, 0), AY = V3(0, 1, 0), AZ = V3(0, 0, 1);
  const _x = V3(), _y = V3(), _z = V3(), _d = V3(), _e = V3(), _t1 = V3(), _t2 = V3(), _t3 = V3(), _m = new T.Matrix4(), _m2 = new T.Matrix4(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _eu = new T.Euler();

  // ───────────────────────── (1) 材質と形の道具 ─────────────────────────
  // gfx の2階調の塗りと同じ式で、色をテクスチャ（色見本／顔／板の絵）から取る材質。光・陰の色は gfx の共有 uniform を参照する（昼夜の切替に追従）。
  const probe = G.toon('#ffffff'), PU = probe.uniforms || {};
  const SH = { uLv: PU.uLv || { value: V3(0.4, 0.6, 0.5) }, uSun: PU.uSun || { value: V3(1, 0.945, 0.84) }, uShade: PU.uShade || { value: V3(0.3, 0.31, 0.66) } }, ownLv = !PU.uLv;
  const CV = 'varying vec3 vN; varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const CF = `uniform sampler2D uMap; uniform vec3 uSun, uShade, uLv; uniform float uFlat, uTh, uBrush, uFlash, uLitX; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
    float h(vec3 p){ p = fract(p*0.3183+0.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y), mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y), f.z); }
    void main(){
      vec3 tx = texture2D(uMap, vUv).rgb; vec3 N = normalize(vN); float d = dot(N, normalize(uLv))*.5+.5; float aa = fwidth(d)*.9+.004;
      float lit = smoothstep(uTh-aa, uTh+aa, d);
      float m = n3(vW*1.3)*.6 + n3(vW*5.1)*.4 - .5;
      vec3 base = tx*(1.+m*uBrush);
      vec3 sh = mix(base*uShade*1.55, uShade*.85, uFlat);
      vec3 col = mix(sh, base*uSun, lit);
      if (vUv.x > uLitX && vUv.y > .25) col = tx;
      gl_FragColor = vec4(mix(col, vec3(1.), uFlash), 1.);
    }`;
  // gfx の新しい塗り（人物専用の光 uSunC/uShadeC、縁の光、霧・周辺の墨・インパクトフレームの finish）に合わせた版。G.UN／G.glsl が無い古い gfx では上の式に戻る。
  const NEW = !!(G.UN && G.glsl && G.glsl.finish && G.UN.uSunC);
  const CV2 = 'varying vec3 vN, vO, vV; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vO = position*s; vec4 mv = modelViewMatrix*vec4(position,1.); vV = mv.xyz; gl_Position = projectionMatrix*mv; }';
  const CF2 = NEW ? `uniform sampler2D uMap; uniform vec3 uSunC, uShadeC, uLv, uRimC, uSkyRef; uniform float uFlat, uTh, uBrush, uFlash, uLitX, uRim, uRimG, uDrain, uHero, uKeep, uSheen; uniform vec4 uHeroL, uRimO; varying vec3 vN, vO, vV; varying vec2 vUv;
    ${G.glsl.noise} ${G.glsl.finish}
    void main(){
      vec3 tx = texture2D(uMap, vUv).rgb; vec3 N = normalize(vN); float d = dot(N, uLv)*.5+.5; float aa = fwidth(d)*.9+.004;
      float lit = smoothstep(uTh-aa, uTh+aa, d);
      float m = uBrush > 0. ? n3(vO*1.3)*.6 + n3(vO*5.1)*.4 - .5 : 0.;
      vec3 base = tx*(1.+m*uBrush);
      float lum = dot(tx, vec3(.3,.5,.2));
      vec3 sh = colShade(base, uShadeC, uFlat);   // v002 D1（gfx.js の finish と共有）：陰は固有色を残して区画の陰の色相へ
      vec3 col = mix(sh, base*uSunC, lit);
      if (uKeep > 0.) { float ls = dot(uSunC, vec3(.3,.55,.15)), ld = dot(uShadeC, vec3(.3,.55,.15)); col = mix(col, base*mix(ld*1.7, ls*1.08, lit), uKeep); }   // 固有色を守る（夕の橙の光で青緑が灰に濁らない）：光と陰の「明るさ」だけを掛けた色へ寄せる
      float hl = uHero*uHeroL.a;
      if (hl > 0.) col = mix(col, mix(col*1.25 + vec3(.02,.03,.07), base*mix(vec3(1.), uHeroL.rgb, .3)*1.36 + vec3(.08,.09,.05), lit), hl);   // 主人公だけ：暗い時間帯は一段明るく（紺の上着が夜の藍に溶けない）
      col = colEdge(col, d, uTh, aa);   // v002 D2：光と陰の境の色トレス
      float rimK = max(uRim, uRimG), rth = .66, rd = d; vec3 rc = mix(uRimC, uAccC, uD4.y);   // v002 D4：段3では縁が区画の差し色
      float fr = 1.-abs(dot(N, normalize(-vV))), ra = fwidth(fr)+.01;
      if (uSheen > .5) { if (uSheen < 1.5) { float q12 = floor(uClk*12.); col = mix(col, vec3(1.), step(abs(N.y - .5 - .03*sin(q12*1.7) - .035*sin(atan(N.x, N.z)*9. + q12)), .05)*(.35+.65*lit)*.85); } else col = mix(col, vec3(1.), step(.955, dot(N, normalize(uLv + normalize(-vV))))); }   // v002 D3：uSheen 1=髪の天使の輪（12fps で刻む）／2=金属の点ハイライト（texMat の o.sheen）
      if (uRimO.a > 0.) { rimK = max(rimK, uRimO.a); rc = uRimO.rgb; rth = .6; rd = mix(d, 1., .5); }
      if (hl > 0.) { rimK = max(rimK, min(1., hl*1.4)); rc = uHeroL.rgb; rth = .52; rd = mix(d, 1., .65); }   // 街灯の暖かい縁（陰の側にも回す）
      if (rimK > 0.) col = mix(col, rc, smoothstep(rth-ra,rth+ra, fr*(.55+.45*rd))*rimK);
      col = mix(col, uSkyRef, smoothstep(.7-ra,.7+ra, fr*(.45+.55*N.y))*(1.-lit)*uD4.x*(1.-uDrain));   // v002 D4：陰の側・上向きの縁は空の色
      if (uDrain > 0.) { float g = dot(col, vec3(.3,.55,.15)), fr2 = 1.-abs(dot(N, normalize(-vV))); vec3 dr = vec3(.92,.95,1.07)*(.13+g*1.32); dr = mix(dr, vec3(1.), smoothstep(.68,.76, fr2)*.92); col = mix(col, dr, uDrain); }   // 無風：色が抜ける（どの時間帯でも無彩の灰白＋白い縁）。夜の藍に沈まない
      if (vUv.x > uLitX && vUv.y > .25) { col = tx; lit = 1.; }
      col = mix(col, vec3(1.), uFlash);
      gl_FragColor = vec4(finish(col, lit+2., fogOf(-vV.z)*.6), 1.);
    }` : '';
  let _drain = 0, _hero = 0, _keep = 0, _rimO = null;   // buildRider が人物ごとに設定（無風だけ 1）
  const texMat = (tex, o) => {
    const own = { uMap: { value: tex }, uFlat: { value: o.flat !== undefined ? o.flat : 0.4 }, uTh: { value: o.th || 0.5 }, uBrush: { value: o.brush !== undefined ? o.brush : 0.06 }, uFlash: { value: 0 }, uLitX: { value: o.litX !== undefined ? o.litX : 2 }, uRim: { value: o.rim || 0 }, uSheen: { value: o.sheen || 0 }, uDrain: { value: _drain }, uHero: { value: _hero }, uKeep: { value: _keep }, uRimO: { value: _rimO ? new T.Vector4(_rimO[0], _rimO[1], _rimO[2], _rimO[3]) : new T.Vector4(0, 0, 0, 0) } };
    return NEW ? new T.ShaderMaterial({ extensions: { derivatives: true }, vertexShader: CV2, fragmentShader: CF2, uniforms: Object.assign(own, G.UN) })
      : new T.ShaderMaterial({ extensions: { derivatives: true }, vertexShader: CV, fragmentShader: CF, uniforms: Object.assign(own, { uSun: SH.uSun, uShade: SH.uShade, uLv: SH.uLv }) });
  };
  // 色見本：8×8 の升。右2列は「陰を付けない色」（刃・猫の目）。下2段は帯の模様（マフラーの縞など）。
  class Pal {
    constructor() { this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 64; this.x = this.cv.getContext('2d'); this.x.fillStyle = '#888'; this.x.fillRect(0, 0, 64, 64); this.n = 0; this.nl = 0; this.map = {};
      this.tex = new T.CanvasTexture(this.cv); this.tex.magFilter = this.tex.minFilter = T.NearestFilter; this.tex.generateMipmaps = false; }
    c(hex, lit) { const k = hex + (lit ? 'L' : ''); if (!this.map[k]) { let col, row; if (lit) { col = 6 + (this.nl % 2); row = this.nl >> 1; this.nl++; } else { col = this.n % 6; row = (this.n / 6) | 0; this.n++; }
      this.x.fillStyle = hex; this.x.fillRect(col * 8, row * 8, 8, 8); this.map[k] = [(col + 0.5) / 8, 1 - (row + 0.5) / 8]; this.tex.needsUpdate = true; } return this.map[k]; }
    strip(row, stops) { const n = stops.length, w = 64 / n; stops.forEach((s, i) => { this.x.fillStyle = s; this.x.fillRect(Math.floor(i * w), 48 + row * 8, Math.ceil(w), 8); }); this.tex.needsUpdate = true; const v = 1 - (48 + row * 8 + 4) / 64; return (s) => [(Math.min(n - 1, Math.floor(s * n)) + 0.5) / n, v]; }
  }
  // ロフト：y に沿った断面（超楕円）の列から、なめらかな法線の閉じた形を作る。secs: [y, rx, rz, cx, cz, pw]（y は昇順）
  function loft(secs, n, o) {
    o = o || {}; const open = o.a0 !== undefined, a0 = open ? o.a0 : 0, a1 = open ? o.a1 : PI * 2, cols = open ? n + 1 : n, m = secs.length, pos = [], idx = [];
    for (let i = 0; i < m; i++) { const s = secs[i], e = 2 / (s[5] || 2); for (let j = 0; j < cols; j++) { const a = a0 + (a1 - a0) * j / n, c = Math.cos(a), sn = Math.sin(a);
      pos.push((s[3] || 0) + s[1] * Math.sign(c) * Math.pow(Math.abs(c), e), s[0], (s[4] || 0) + s[2] * Math.sign(sn) * Math.pow(Math.abs(sn), e)); } }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const j2 = open ? j + 1 : (j + 1) % n, a = i * cols + j, b = i * cols + j2, c = (i + 1) * cols + j, d = (i + 1) * cols + j2; idx.push(a, c, b, b, c, d); }
    if (!open) {
      if (o.capA !== false) { const s = secs[0], vi = pos.length / 3; pos.push(s[3] || 0, s[0], s[4] || 0); for (let j = 0; j < n; j++) idx.push(vi, j, (j + 1) % n); }
      if (o.capB !== false) { const s = secs[m - 1], vi = pos.length / 3, b = (m - 1) * cols; pos.push(s[3] || 0, s[0], s[4] || 0); for (let j = 0; j < n; j++) idx.push(vi, b + (j + 1) % n, b + j); }
    }
    if (o.map) { const v = [0, 0, 0]; for (let i = 0; i < pos.length; i += 3) { o.map(pos[i], pos[i + 1], pos[i + 2], v); pos[i] = v[0]; pos[i + 1] = v[1]; pos[i + 2] = v[2]; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // 断面の列をなめらかに補間（Catmull-Rom）
  function sm(secs, k) {
    const out = [], L = secs.length, g = (i) => secs[clamp(i, 0, L - 1)];
    for (let i = 0; i < L - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), r = [];
      for (let c = 0; c < 5; c++) { const a = p0[c] || 0, b = p1[c] || 0, cc = p2[c] || 0, d = p3[c] || 0; r.push(0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t * t + (-a + 3 * b - 3 * cc + d) * t * t * t)); }
      r[1] = Math.max(r[1], 0.0005); r[2] = Math.max(r[2], 0.0005); r.push(lerp(p1[5] || 2, p2[5] || 2, t)); out.push(r); }
    out.push(secs[L - 1].slice()); return out;
  }
  // 両端を丸める
  function rc(s, k0, k1) {
    const a = s[0], b = s[s.length - 1], out = [], f = [[1, 0.08], [0.72, 0.68], [0.34, 0.94]];
    const ra = Math.min(a[1], a[2]) * (k0 === undefined ? 1 : k0), rb = Math.min(b[1], b[2]) * (k1 === undefined ? 1 : k1);
    if (ra > 0) f.forEach(([d, r]) => out.push([a[0] - ra * d, a[1] * r, a[2] * r, a[3], a[4], a[5]]));
    s.forEach((x) => out.push(x));
    if (rb > 0) f.slice().reverse().forEach(([d, r]) => out.push([b[0] + rb * d, b[1] * r, b[2] * r, b[3], b[4], b[5]]));
    return out;
  }
  const limb = (prof, n, o) => loft(rc(prof.map((p) => (p.length === 2 ? [p[0], p[1], p[1], 0, 0, 2] : p)), o && o.k0, o && o.k1), n || 12, o);
  const ball = (rx, ry, rz, ws, hs) => { const g = new T.SphereGeometry(1, ws || 12, hs || 8); g.applyMatrix4(_m.makeScale(rx, ry, rz)); return g; };
  function X(g, o) { _eu.set(o.r ? o.r[0] : 0, o.r ? o.r[1] : 0, o.r ? o.r[2] : 0, o.ord || 'XYZ'); _q.setFromEuler(_eu); const s = o.s === undefined ? [1, 1, 1] : (typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s);
    _m.compose(_t1.set(o.p ? o.p[0] : 0, o.p ? o.p[1] : 0, o.p ? o.p[2] : 0), _q, _t2.set(s[0], s[1], s[2])); g.applyMatrix4(_m); return g; }
  function paint(g, uv) { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = uv[0]; a[i * 2 + 1] = uv[1]; } g.setAttribute('uv', new T.BufferAttribute(a, 2)); return g; }
  function merge(list) {
    let nv = 0, ni = 0; list.forEach((g) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, k = 0;
    list.forEach((g) => { const c = g.attributes.position.count; pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[k++] = a[i] + v; } else for (let i = 0; i < c; i++) idx[k++] = v + i; v += c; g.dispose(); });
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(pos, 3)); o.setAttribute('normal', new T.BufferAttribute(nor, 3)); o.setAttribute('uv', new T.BufferAttribute(uv, 2)); o.setIndex(new T.BufferAttribute(idx, 1)); return o;
  }
  const inked = (geo, mat, ink) => { const m = new T.Mesh(geo, mat); if (ink !== 0) m.add(new T.Mesh(geo, G.OUT[ink || 'mid'])); return m; };
  function aim(o, a, b, ref) { o.position.copy(a); _y.subVectors(b, a); if (_y.lengthSq() < 1e-8) _y.set(0, 1, 0); _y.normalize(); _x.copy(ref).addScaledVector(_y, -ref.dot(_y)); if (_x.lengthSq() < 1e-5) _x.set(0.3, 0.2, 0.9).addScaledVector(_y, -_x.dot(_y)); _x.normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); o.quaternion.setFromRotationMatrix(_m); }
  function ik(out, root, tgt, l1, l2, hint) { _d.subVectors(tgt, root); let L = _d.length(); const mx = (l1 + l2) * 0.998; if (L > mx) { tgt.copy(root).addScaledVector(_d, mx / L); L = mx; } if (L < 0.08) L = 0.08; _d.normalize();
    const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a)); _e.copy(hint).addScaledVector(_d, -hint.dot(_d)); if (_e.lengthSq() < 1e-6) _e.set(0, 1, 0); _e.normalize(); out.copy(root).addScaledVector(_d, a).addScaledVector(_e, hh); }

  // ───────────────────────── (2) 顔の絵（canvas 512） ─────────────────────────
  const EXPR = {
    neutral: { open: 1, brow: 0, browY: 0, mouth: 'line', shape: 'open' },
    determined: { open: 0.8, brow: 0.9, browY: 24, tilt: 0.08, mouth: 'flat', shape: 'open' },
    hurt: { open: 0.9, brow: -0.8, browY: 2, mouth: 'hurt', shape: 'open', R: { shape: 'squeeze' }, pupil: 0.86 },
    triumphant: { open: 1.04, brow: -0.25, browY: -8, mouth: 'grin', shape: 'open', L: { shape: 'happy' } },
    calm: { open: 1, brow: 0, browY: 0, mouth: 'calm', shape: 'closed' },
    surprised: { open: 1.12, brow: -0.5, browY: -12, mouth: 'o', shape: 'open', pupil: 0.8 },
    fierce: { open: 0.74, brow: 1.25, browY: 30, tilt: 0.15, mouth: 'shout', shape: 'open', pupil: 0.68 },   // v002：とどめの一閃の寄り（叫び）
    pain: { open: 1, brow: -1.0, browY: 6, mouth: 'grit', shape: 'squeeze' },   // v002：被弾の瞬間の寄り（両目をつぶって歯を食いしばる）
  };
  function drawEye(c, st, e, blink, look, s) {
    const w = st.ew, h = st.eh * e.open, shape = blink ? 'closed' : e.shape; c.rotate(-((e.tilt || 0) + (st.slant || 0)));
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (shape === 'open') {
      const top = () => { c.moveTo(-w, h * 0.18); c.bezierCurveTo(-w * 0.78, -h * 1.02, w * 0.42, -h * 1.16, w, -h * 0.28); };
      c.beginPath(); top(); c.bezierCurveTo(w * 0.86, h * 0.84, -w * 0.45, h * 1.02, -w, h * 0.18); c.closePath(); c.fillStyle = '#ffffff'; c.fill();
      c.save(); c.clip();
      c.fillStyle = 'rgba(96,104,196,0.34)'; c.fillRect(-w - 4, -h * 1.3, w * 2 + 8, h * 0.52);
      const ix = look * w * 0.2, iy = h * 0.06, rw = w * st.iw * (e.pupil || 1), rh = st.eh * st.ih * (e.pupil || 1);
      const gr = c.createLinearGradient(0, iy - rh, 0, iy + rh); gr.addColorStop(0, st.iris[0]); gr.addColorStop(0.5, st.iris[1]); gr.addColorStop(1, st.iris[2]);
      c.beginPath(); c.ellipse(ix, iy, rw, rh, 0, 0, 7); c.fillStyle = gr; c.fill(); c.lineWidth = 6; c.strokeStyle = st.lash; c.stroke();
      c.save(); c.beginPath(); c.ellipse(ix, iy, rw, rh, 0, 0, 7); c.clip(); c.fillStyle = 'rgba(14,16,60,0.5)'; c.fillRect(ix - rw, iy - rh, rw * 2, rh * 0.62);
      if (st.iris[3]) { c.fillStyle = st.iris[3]; c.beginPath(); c.ellipse(ix, iy + rh * 0.78, rw * 0.72, rh * 0.3, 0, 0, 7); c.fill(); } c.restore();
      c.beginPath(); c.ellipse(ix, iy + rh * 0.04, rw * 0.4, rh * 0.46, 0, 0, 7); c.fillStyle = st.pupil; c.fill();
      c.fillStyle = '#ffffff'; if (st.hl > 0) { c.beginPath(); c.ellipse(ix - s * rw * 0.4, iy - rh * 0.44, rw * 0.36 * st.hl, rh * 0.27 * st.hl, -0.3 * s, 0, 7); c.fill(); c.beginPath(); c.ellipse(ix + s * rw * 0.42, iy + rh * 0.4, rw * 0.15 * st.hl, rh * 0.11 * st.hl, 0, 0, 7); c.fill(); }
      c.restore();
      c.strokeStyle = st.lash; c.fillStyle = st.lash; c.lineWidth = st.lw; c.beginPath(); top(); c.stroke();
      c.beginPath(); c.moveTo(w - 8, -h * 0.28 - st.lw * 0.6); c.lineTo(w + st.lw * 1.7, -h * 0.28 - st.lw * 1.5); c.lineTo(w + 3, -h * 0.28 + st.lw * 0.9); c.closePath(); c.fill();
      c.lineWidth = 3.5; c.beginPath(); c.moveTo(w * 0.92, h * 0.34); c.quadraticCurveTo(w * 0.55, h * 0.98, -w * 0.15, h * 0.98); c.stroke();
      if (st.crease) { c.strokeStyle = st.line; c.lineWidth = 3; c.beginPath(); c.moveTo(-w * 0.5, -h * 1.0 - 13); c.quadraticCurveTo(w * 0.2, -h * 1.22 - 15, w * 0.88, -h * 0.62 - 13); c.stroke(); }
    } else { c.strokeStyle = st.lash; c.lineWidth = st.lw;
      if (shape === 'closed') { c.beginPath(); c.moveTo(-w, 6); c.quadraticCurveTo(0, 30, w, 0); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.55, 14); c.lineTo(w * 0.75, 26); c.moveTo(w * 0.9, 4); c.lineTo(w * 1.15, 14); c.stroke(); }
      else if (shape === 'happy') { c.beginPath(); c.moveTo(-w, 16); c.quadraticCurveTo(0, -34, w, 14); c.stroke(); }
      else { c.beginPath(); c.moveTo(w * 0.8, -26); c.lineTo(-w * 0.5, 2); c.lineTo(w * 0.8, 28); c.stroke(); } }
    const by = -st.eh * 1.12 - 30 + (e.browY || 0), a = e.brow || 0, bw = st.bw || 10; c.fillStyle = st.brow;
    c.beginPath(); c.moveTo(-w * 0.86, by + a * 24 - bw * 0.5); c.quadraticCurveTo(0, by - 13 - a * 2, w * 0.98, by - a * 10 + 5); c.quadraticCurveTo(0, by - 13 + bw - a * 2, -w * 0.86, by + a * 24 + bw * 0.6); c.closePath(); c.fill();
  }
  const FACE_PX = +R.query.get('face') || 256;   // 顔の絵の一辺。512 だと 1枚 GPU 1.4MB＋キャンバス 1MB（表情×まばたき×視線で数十枚）。256 で 1/4
  function drawFace(cv, st, ex, blink, look) {
    const c = cv.getContext('2d'), fk = cv.width / 512; c.setTransform(fk, 0, 0, fk, 0, 0); c.globalAlpha = 1; c.fillStyle = st.skin; c.fillRect(0, 0, 512, 512);   // 絵の座標は 512 のまま、実際の画素は FACE_PX
    const E = EXPR[ex] || EXPR.neutral, ey = st.ey || 290, dx = st.dx || 104;
    if (st.under) st.under(c, ex);
    if (st.blush) { [-1, 1].forEach((s) => { c.fillStyle = st.blush; c.beginPath(); c.ellipse(256 + s * 132, ey + 84, 36, 17, 0, 0, 7); c.fill(); c.strokeStyle = st.blush2; c.lineWidth = 3; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(256 + s * 132 + i * 13 + 5, ey + 76); c.lineTo(256 + s * 132 + i * 13 - 5, ey + 92); c.stroke(); } }); }
    [-1, 1].forEach((s) => { const e = Object.assign({}, E, s < 0 ? E.R : E.L); c.save(); c.translate(256 + s * dx, ey); c.scale(s, 1); drawEye(c, st, e, blink, look * s, s); c.restore(); });
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = st.line; c.lineWidth = 4; c.beginPath(); c.moveTo(262, ey + 66); c.lineTo(255, ey + 76); c.stroke();
    const my = ey + 128, ml = st.mouth || '#7a2b3a'; c.strokeStyle = ml; c.fillStyle = ml; c.lineWidth = 5;
    const mt = st.fixMouth || E.mouth;
    if (mt === 'line') { c.beginPath(); c.moveTo(238, my - 2); c.quadraticCurveTo(256, my + 7, 274, my - 2); c.stroke(); }
    else if (mt === 'calm') { c.beginPath(); c.moveTo(240, my); c.quadraticCurveTo(256, my + 5, 272, my); c.stroke(); }
    else if (mt === 'flat') { c.beginPath(); c.moveTo(238, my + 3); c.quadraticCurveTo(258, my + 1, 276, my - 5); c.stroke(); }
    else if (mt === 'o') { c.beginPath(); c.ellipse(256, my + 2, 10, 13, 0, 0, 7); c.fill(); }
    else if (mt === 'hurt') { c.beginPath(); c.moveTo(228, my - 6); c.quadraticCurveTo(256, my - 16, 284, my - 6); c.quadraticCurveTo(278, my + 24, 256, my + 22); c.quadraticCurveTo(234, my + 24, 228, my - 6); c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(220, my - 18, 70, 15); c.restore(); }
    else if (mt === 'grin') { c.beginPath(); c.moveTo(210, my - 14); c.quadraticCurveTo(256, my - 2, 302, my - 14); c.quadraticCurveTo(292, my + 44, 256, my + 44); c.quadraticCurveTo(220, my + 44, 210, my - 14); c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(200, my - 16, 110, 20); c.fillStyle = '#f59aa0'; c.beginPath(); c.ellipse(256, my + 40, 26, 14, 0, 0, 7); c.fill(); c.restore(); c.lineWidth = 4; c.stroke(); }
    else if (mt === 'shout') { c.beginPath(); c.moveTo(214, my - 20); c.quadraticCurveTo(256, my - 30, 298, my - 20); c.quadraticCurveTo(300, my + 52, 256, my + 54); c.quadraticCurveTo(212, my + 52, 214, my - 20); c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(204, my - 32, 104, 22); c.fillRect(226, my + 40, 60, 16); c.fillStyle = '#f59aa0'; c.beginPath(); c.ellipse(256, my + 34, 24, 12, 0, 0, 7); c.fill(); c.restore(); c.lineWidth = 4; c.stroke(); }
    else if (mt === 'grit') { c.beginPath(); c.moveTo(218, my - 10); c.quadraticCurveTo(256, my - 16, 294, my - 6); c.lineTo(290, my + 18); c.quadraticCurveTo(256, my + 12, 222, my + 16); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(220, my + 3); c.quadraticCurveTo(256, my - 3, 292, my + 6); for (let i = -1; i <= 1; i++) { c.moveTo(256 + i * 19, my - 13); c.lineTo(256 + i * 19, my + 14); } c.stroke(); }
    if (st.over) st.over(c, ex);
  }

  // ───────────────────────── (3) 毎フレームのばね（マフラー・髪・裾・尻尾） ─────────────────────────
  // 鎖ごとに、関節の座標で決めた「元の形」（rest）を持ち、先へ行くほど自由に、風と重さで動く。断面は K 角形の筒（リボンは K=4 の菱形）。
  const bez = (a, b, c, n) => { const o = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), u = 1 - t; o.push(V3(u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], u * u * a[2] + 2 * u * t * b[2] + t * t * c[2])); } return o; };
  class Strands {
    constructor(rider) { this.r = rider; this.ch = []; this.t = 0; this.acc = 0; this.last = V3(); this.has = false; this.inv = new T.Matrix4(); this.M = new T.Matrix4(); }
    add(o) { const n = o.rest.length; o.n = n; o.K = o.K || 4; o.p = new Float32Array(n * 3); o.q = new Float32Array(n * 3); o.tg = new Float32Array(n * 3); o.len = new Float32Array(n); o.W = new Float32Array(n); o.H = new Float32Array(n); o.pd = new Float32Array(n * 3); o.b = V3(1, 0, 0); this.ch.push(o); return o; }
    finalize(pal, mat, ink) {
      let nv = 0, ni = 0; this.ch.forEach((c) => { c.v0 = nv; nv += c.n * c.K + 2; ni += (c.n - 1) * c.K * 6 + c.K * 6; });
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array(ni); let k = 0;
      this.ch.forEach((c) => { const K = c.K, v0 = c.v0, ring = (i, j) => v0 + 1 + i * K + (j % K), tip = v0 + 1 + c.n * K;
        for (let j = 0; j < K; j++) { idx[k++] = v0; idx[k++] = ring(0, j); idx[k++] = ring(0, j + 1); }
        for (let i = 0; i < c.n - 1; i++) for (let j = 0; j < K; j++) { const a = ring(i, j), b = ring(i, j + 1), cc = ring(i + 1, j), d = ring(i + 1, j + 1); idx[k++] = a; idx[k++] = cc; idx[k++] = b; idx[k++] = b; idx[k++] = cc; idx[k++] = d; }
        for (let j = 0; j < K; j++) { idx[k++] = tip; idx[k++] = ring(c.n - 1, j + 1); idx[k++] = ring(c.n - 1, j); }
        const cu = (s) => (typeof c.uv === 'function' ? c.uv(s) : c.uv), put = (vi, u) => { uv[vi * 2] = u[0]; uv[vi * 2 + 1] = u[1]; };
        put(v0, cu(0)); put(tip, cu(1)); for (let i = 0; i < c.n; i++) { const u = cu(i / (c.n - 1)); for (let j = 0; j < K; j++) put(ring(i, j), u); } });
      const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1));
      g.attributes.position.usage = g.attributes.normal.usage = T.DynamicDrawUsage;
      this.mesh = inked(g, mat, ink); this.mesh.frustumCulled = false; this.mesh.children.forEach((m) => { m.frustumCulled = false; }); this.tris = ni / 3; return this.mesh;
    }
    step(dt) {
      const root = this.r.root, wm = this.r.windMul * (this.r.windMul > 0.5 && R.state && R.state.tier ? 1 + 0.15 * R.state.tier : 1); this.inv.copy(root.matrixWorld).invert(); this.t += dt;
      // root が動いたぶん、布は世界に置いていかれる（慣性）
      _t1.setFromMatrixPosition(root.matrixWorld); let sx = 0, sy = 0, sz = 0, reset = !this.has;
      if (this.has) { sx = (_t1.x - this.last.x) * (root.scale.x < 0 ? -1 : 1); sy = _t1.y - this.last.y; sz = _t1.z - this.last.z; if (sx * sx + sy * sy + sz * sz > 2.2) reset = true; } this.last.copy(_t1); this.has = true;
      this.acc = Math.min(this.acc + dt, 0.05); const h = 1 / 60; let steps = 0; while (this.acc >= h * 0.999) { this.acc -= h; steps++; }
      for (let ci = 0; ci < this.ch.length; ci++) {
        const c = this.ch[ci], n = c.n, p = c.p, q = c.q, tg = c.tg; this.M.multiplyMatrices(this.inv, c.joint.matrixWorld);
        for (let i = 0; i < n; i++) { _t2.copy(c.rest[i]); if (c.sway) c.sway(this.t, i / (n - 1), _t2); _t2.applyMatrix4(this.M); tg[i * 3] = _t2.x; tg[i * 3 + 1] = _t2.y; tg[i * 3 + 2] = _t2.z; }
        if (c.ref) { c.b.copy(c.ref).transformDirection(this.M); }
        if (reset || !c.init) { p.set(tg); q.set(tg); const sc = _t2.setFromMatrixScale(this.M).y; for (let i = 0; i < n; i++) { const s = i / (n - 1); c.W[i] = c.w(s) * sc; c.H[i] = (c.th ? c.th(s) : c.W[i] / sc * (c.thk || 0.3)) * sc; if (i) c.len[i] = Math.hypot(tg[i * 3] - tg[i * 3 - 3], tg[i * 3 + 1] - tg[i * 3 - 2], tg[i * 3 + 2] - tg[i * 3 - 1]); } c.init = true; continue; }
        for (let i = 3; i < n * 3; i += 3) { p[i] -= sx; q[i] -= sx; p[i + 1] -= sy; q[i + 1] -= sy; p[i + 2] -= sz; q[i + 2] -= sz; }
        const wind = (c.wind || 0) * wm, gr = c.grav === undefined ? 6 : c.grav, damp = c.damp || 0.92, fl = c.flut;
        for (let s = 0; s < steps; s++) {
          const tt = this.t - (steps - 1 - s) * h;
          for (let i = 1; i < n; i++) { const a = i * 3, f = i / (n - 1); let ax = (c.windX || 0) * wm, ay = -gr, az = wind * (1 + 0.25 * Math.sin(tt * 3.1 + ci));
            if (fl) { const ph = tt * fl[2] - i * fl[3] + ci * 1.7; ax += fl[0] * wm * f * Math.sin(ph); ay += fl[1] * wm * f * Math.cos(ph * 0.83 + 1); }
            const vx = (p[a] - q[a]) * damp, vy = (p[a + 1] - q[a + 1]) * damp, vz = (p[a + 2] - q[a + 2]) * damp; q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
            p[a] += vx + ax * h * h; p[a + 1] += vy + ay * h * h; p[a + 2] += vz + az * h * h;
            const k = c.stiff(i, f); if (k > 0) { p[a] += (tg[a] - p[a]) * k; p[a + 1] += (tg[a + 1] - p[a + 1]) * k; p[a + 2] += (tg[a + 2] - p[a + 2]) * k; } }
          p[0] = tg[0]; p[1] = tg[1]; p[2] = tg[2];
          // 長さを保つ：両側へ半分ずつ寄せる（先端が暴れない）→ 最後に根元から正確に詰める
          for (let it = 0; it < 4; it++) for (let i = 1; i < n; i++) { const a = i * 3, b = a - 3; const dx = p[a] - p[b], dy = p[a + 1] - p[b + 1], dz = p[a + 2] - p[b + 2], L = Math.hypot(dx, dy, dz) || 1e-5, e = (L - c.len[i]) / L, wa = it === 3 || i === 1 ? 1 : 0.5, wb = 1 - wa;
            p[a] -= dx * e * wa; p[a + 1] -= dy * e * wa; p[a + 2] -= dz * e * wa; p[b] += dx * e * wb; p[b + 1] += dy * e * wb; p[b + 2] += dz * e * wb; if (p[a + 1] < 0.03) p[a + 1] = 0.03; }
        }
        if (!steps) { p[0] = tg[0]; p[1] = tg[1]; p[2] = tg[2]; }
      }
    }
    build() {
      const pos = this.geo.attributes.position.array, nor = this.geo.attributes.normal.array, tx = _t1, b = _t2, nn = _t3;
      for (let ci = 0; ci < this.ch.length; ci++) {
        const c = this.ch[ci], n = c.n, K = c.K, v0 = c.v0; let p = c.p; b.copy(c.b);
        if (c.wave) { const wv = c.wave, pd = c.pd, wm = 0.35 + 0.65 * this.r.windMul; for (let i = 0; i < n; i++) { const f = Math.pow(i / (n - 1), 0.7), ph = this.t * wv[1] - i * wv[2] + ci * 2.1, a = i * 3; pd[a] = p[a] + wv[0] * wm * f * Math.sin(ph); pd[a + 1] = p[a + 1] + wv[0] * wm * (wv[3] || 0.55) * f * Math.sin(ph * 0.71 + 1.3); pd[a + 2] = p[a + 2]; } p = pd; }
        for (let i = 0; i < n; i++) {
          const i0 = Math.max(0, i - 1) * 3, i1 = Math.min(n - 1, i + 1) * 3, a = i * 3; tx.set(p[i1] - p[i0], p[i1 + 1] - p[i0 + 1], p[i1 + 2] - p[i0 + 2]).normalize();
          _d.copy(c.refW || c.b); _d.addScaledVector(tx, -_d.dot(tx)); if (_d.lengthSq() > 1e-4) b.copy(_d).normalize(); else b.addScaledVector(tx, -b.dot(tx)).normalize();
          nn.crossVectors(b, tx);
          if (c.twist) { const an = c.twist * Math.sin(this.t * c.flut[2] * 0.7 - i * 0.55 + ci) * (i / (n - 1)), cs = Math.cos(an), sn = Math.sin(an); _e.copy(b).multiplyScalar(cs).addScaledVector(nn, sn); nn.multiplyScalar(cs).addScaledVector(b, -sn); b.copy(_e); }
          const w = c.W[i] * 0.5, hh = c.H[i] * 0.5;
          for (let j = 0; j < K; j++) { const an = j / K * PI * 2, cs = Math.cos(an), sn = Math.sin(an), vi = (v0 + 1 + i * K + j) * 3;
            pos[vi] = p[a] + b.x * cs * w + nn.x * sn * hh; pos[vi + 1] = p[a + 1] + b.y * cs * w + nn.y * sn * hh; pos[vi + 2] = p[a + 2] + b.z * cs * w + nn.z * sn * hh;
            let nx = b.x * cs * hh + nn.x * sn * w, ny = b.y * cs * hh + nn.y * sn * w, nz = b.z * cs * hh + nn.z * sn * w; if (c.nb) { const l0 = Math.hypot(nx, ny, nz) || 1; nx = nx / l0 + c.nb * 0.45; ny = ny / l0 + c.nb; nz = nz / l0 + c.nb * 0.3; } const l = Math.hypot(nx, ny, nz) || 1; nor[vi] = nx / l; nor[vi + 1] = ny / l; nor[vi + 2] = nz / l; }
          if (i === 0) { const vi = v0 * 3; pos[vi] = p[0]; pos[vi + 1] = p[1]; pos[vi + 2] = p[2]; nor[vi] = -tx.x; nor[vi + 1] = -tx.y; nor[vi + 2] = -tx.z; }
          if (i === n - 1) { const vi = (v0 + 1 + n * K) * 3, e = c.tip === undefined ? 0.01 : c.tip; pos[vi] = p[a] + tx.x * e; pos[vi + 1] = p[a + 1] + tx.y * e; pos[vi + 2] = p[a + 2] + tx.z * e; nor[vi] = tx.x; nor[vi + 1] = tx.y; nor[vi + 2] = tx.z; }
        }
      }
      this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    }
  }

  // ───────────────────────── (4) 体の組み立て ─────────────────────────
  // 頭の断面（顔の座標：+z＝顔の正面、+x＝本人の左）
  const HS = [[-0.118, 0.012, 0.012, 0, 0.056], [-0.108, 0.04, 0.036, 0, 0.04], [-0.09, 0.064, 0.058, 0, 0.026], [-0.065, 0.083, 0.078, 0, 0.014], [-0.035, 0.097, 0.092, 0, 0.006], [0, 0.104, 0.1, 0, 0], [0.04, 0.105, 0.104, 0, -0.002], [0.075, 0.095, 0.097, 0, -0.004], [0.1, 0.07, 0.074, 0, -0.004], [0.114, 0.036, 0.038, 0, -0.003], [0.119, 0.008, 0.008, 0, -0.003]];
  function headGeo() {
    const g = loft(sm(HS, 2), 28), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0.03) { const d = (x / 0.02) ** 2 + ((y + 0.05) / 0.022) ** 2; z += 0.016 * Math.exp(-d); p.setZ(i, z); }
      if (z > -0.012) { uv[i * 2] = 0.5 + x / 0.23; uv[i * 2 + 1] = 0.5 + y / 0.26; } else { uv[i * 2] = 0.03; uv[i * 2 + 1] = 0.97; } }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  // 頭にかぶる殻（髪・ヘルメット・フード）。k＝ふくらみ、y0＝下の端、tilt＝後ろへ傾ける角
  const shell = (k, y0, tilt, add) => X(loft(sm(HS.filter((s) => s[0] >= y0).map((s) => [s[0], s[1] * k + (add || 0), s[2] * k + (add || 0), 0, s[4]]), 2), 20), { r: [-tilt, 0, 0] });
  // 板（前後の半分ずつ。とどめで割れる）。half＝-1（前）／+1（後ろ）
  const deckHW = (t, W) => W / 2 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (Math.abs(t) - 0.7) / 0.3), 2))), deckKick = (t) => 0.055 * Math.pow(clamp((Math.abs(t) - 0.6) / 0.4, 0, 1), 1.5);
  function deckHalf(bd, half, top) {
    const L = bd.len, secs = []; for (let i = 0; i <= 9; i++) { const t = i / 9 * 0.999; secs.push([t * L / 2, Math.max(0.004, deckHW(t, bd.wid)), 0.008, 0, deckKick(t), 4]); }
    return loft(secs, 14, { map: (x, y, z, o) => { o[0] = half > 0 ? x : -x; o[1] = z + top - 0.008; o[2] = y * half; } });
  }
  function deckDecal(bd, half, top) {   // 上面と下面の絵（u：上面 0〜.25、下面 .25〜.5）
    const pos = [], uv = [], idx = [], L = bd.len, n = 8;
    [1, -1].forEach((face, f) => { const base = pos.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * 0.97, hw = deckHW(Math.min(0.999, t + 0.02), bd.wid) * 0.9, y = top + deckKick(t) + (face > 0 ? 0.002 : -0.018), z = half * t * L / 2, v = 0.5 + half * t * 0.5;
      pos.push(-hw, y, z, hw, y, z); const u0 = f * 0.25 + 0.125; uv.push(u0 - hw / bd.wid * 0.25, v, u0 + hw / bd.wid * 0.25, v); }
      for (let i = 0; i < n; i++) { const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3; if (face * half > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // 刀・得物（原点＝握りの中心、+y＝刃の向き、+x＝刃の側）
  function weaponGeo(pal, w) {
    const g = [], L = w.len, c = (h, l) => pal.c(h, l);
    if (w.type === 'bat') {   // 定速会の金棒まがい
      g.push(paint(limb([[-0.14, 0.017], [0.1, 0.019]], 8), c(w.grip)));
      g.push(paint(limb([[0.1, 0.022], [0.3, 0.036], [L * 0.7, 0.05], [L, 0.052]], 10), c(w.blade)));
      for (let i = 0; i < 3; i++) g.push(paint(X(loft([[-0.012, 0.056, 0.056, 0, 0, 3], [0.012, 0.056, 0.056, 0, 0, 3]], 10), { p: [0, L * (0.5 + i * 0.2), 0] }), c(w.tsuba)));
    } else {
      g.push(paint(limb([[-0.13, 0.015, 0.012, 0, 0, 2], [0.1, 0.017, 0.013, 0, 0, 2]], 8), c(w.grip)));
      g.push(paint(X(ball(0.02, 0.012, 0.016, 8, 5), { p: [0, -0.135, 0] }), c(w.tsuba)));
      g.push(paint(X(loft(rc([[-0.007, 0.05, 0.044, 0, 0, w.sq || 2], [0.007, 0.05, 0.044, 0, 0, w.sq || 2]], 0.12, 0.12), 12), { p: [0, 0.112, 0] }), c(w.tsuba)));
      g.push(paint(limb([[0.118, 0.016, 0.01, 0, 0, 2], [0.15, 0.015, 0.009, 0, 0, 2]], 6, { k0: 0, k1: 0 }), c(w.tsuba)));
      const secs = [], n = 9, wd = w.wid || 0.019; for (let i = 0; i <= n; i++) { const t = i / n, tp = t > 0.86 ? 1 - (t - 0.86) / 0.14 : 1; secs.push([0.15 + t * (L - 0.15), Math.max(0.001, wd * (1 - 0.18 * t) * (0.25 + 0.75 * tp)), 0.0055 * (0.3 + 0.7 * tp), -(w.curve || 0) * t * t + (1 - tp) * wd * 0.7, 0, 1.6]); }
      g.push(paint(loft(secs, 6, { capA: false }), c(w.blade, true)));
      if (w.back) g.push(paint(loft(secs.slice(0, n - 1).map((s) => [s[0], s[1] * 0.45, s[2] * 1.5, s[3] - s[1] * 0.6, 0, 2]), 6, { capA: false }), c(w.back)));
    }
    return merge(g);
  }
  const wTip = (w) => V3(-(w.curve || 0), w.len + 0.01, 0);
  // 手（原点＝手首、+y＝指先）
  function handGeo(pal, hex, fist, s) {
    const g = [], c = pal.c(hex);
    if (fist) { g.push(paint(loft(rc([[0.005, 0.024, 0.03, 0, 0, 2.6], [0.045, 0.034, 0.04, 0, 0, 2.6], [0.075, 0.03, 0.038, 0, 0, 2.6]], 0.6, 0.7), 10), c));
      for (let i = 0; i < 4; i++) g.push(paint(X(ball(0.014, 0.016, 0.0115, 6, 5), { p: [0.022, 0.078, -0.03 + i * 0.02] }), c)); g.push(paint(X(ball(0.014, 0.024, 0.013, 6, 5), { p: [0.03, 0.045, 0.036], r: [0.5, 0, 0] }), c)); }
    else { g.push(paint(loft(rc([[0.005, 0.014, 0.026, 0, 0, 2.6], [0.04, 0.016, 0.04, 0, 0, 2.6], [0.07, 0.014, 0.04, 0, 0, 2.6]], 0.6, 0.5), 10), c));
      for (let i = 0; i < 4; i++) { const z = -0.03 + i * 0.02; g.push(paint(X(limb([[0, 0.0095], [0.05 - Math.abs(i - 1.3) * 0.008, 0.008]], 6), { p: [0.004, 0.072, z], r: [(i - 1.5) * 0.09, 0, -0.28] }), c)); }
      g.push(paint(X(limb([[0, 0.011], [0.04, 0.009]], 6), { p: [0.004, 0.03, 0.036], r: [0.9, 0, -0.2] }), c)); }
    const m = merge(g); if (s) m.applyMatrix4(_m.makeScale(s, s, s)); return m;
  }
  // 靴（原点＝足首、+x＝つま先、底は y=-ankleH）
  function shoeGeo(pal, sp, s) {
    const mp = (x, y, z, o) => { o[0] = y; o[1] = x; o[2] = -z; }, g = [], k = sp.shoeK || 1, so = sp.soleK || 1, sc = (so - 1) * 0.025;   // soleK＝靴底の厚み（底の位置は変えず、上へ厚くする）
    g.push(paint(loft(rc([[-0.084, 0.025 * so, 0.044 * k, -0.06 + sc, 0, 4], [-0.03, 0.026 * so, 0.054 * k, -0.059 + sc, 0, 4], [0.06, 0.026 * so, 0.06 * k, -0.059 + sc, 0, 4], [0.135, 0.025 * so, 0.056 * k, -0.059 + sc, 0, 4], [0.176, 0.02 * so, 0.04 * k, -0.056 + sc, 0, 3]], 0.25, 0.4), 12, { map: mp }), pal.c(sp.pal.sole)));
    g.push(paint(loft(rc([[-0.07, 0.034, 0.036 * k, -0.02, 0, 2.4], [-0.03, 0.05, 0.044 * k, -0.006, 0, 2.4], [0.02, 0.048, 0.046 * k, -0.01, 0, 2.4], [0.07, 0.034, 0.05 * k, -0.024, 0, 2.4], [0.12, 0.026, 0.047 * k, -0.03, 0, 2.4], [0.155, 0.02, 0.034 * k, -0.034, 0, 2.4]], 0.5, 0.6), 12, { map: mp }), pal.c(sp.pal.shoe)));
    g.push(paint(X(ball(0.03, 0.022, 0.04 * k, 8, 6), { p: [0.142, -0.034, 0] }), pal.c(sp.pal.shoe2 || sp.pal.shoe)));
    g.push(paint(loft(rc([[-0.02, 0.044, 0.042, -0.012, 0, 2], [0.035, 0.047, 0.044, -0.012, 0, 2]], 0.2, 0.25), 10), pal.c(sp.pal.shoe2 || sp.pal.shoe)));
    const m = merge(g); if (s && s !== 1) m.applyMatrix4(_m.makeScale(s, 1, s)); return m;
  }

  const TELLC = '#ff5a4e';   // 予兆の色（docs/64 の珊瑚＝脅威の色）
  const YEL = '#ffd21f', cutMat = new T.MeshBasicMaterial({ color: new T.Color(YEL) });
  const DIM = { deckTop: 0.135, ankleH: 0.085, SHIN: 0.4, THIGH: 0.4, hipHalf: 0.08, waistUp: 0.06, SP: 0.36, shHalf: 0.145, shDrop: 0.04, UA: 0.245, FA: 0.225, neck: 0.045, headUp: 0.105 };

  function buildRider(r, sp) {
    _drain = sp.drain || 0; _hero = sp.hero ? 1 : 0; _keep = sp.keep || 0; _rimO = sp.rimO || null;
    const pal = r.palTex = new Pal(), c = (h, l) => pal.c(h, l), P = sp.pal, D = r.D = Object.assign({}, DIM, sp.dim || {}), bk = sp.bulk || 1, lk = sp.limb || 1;
    const mPal = r.mPal = texMat(pal.tex, { litX: 0.75 }), parts = {}, add = (name, geo, hex, lit) => { (parts[name] = parts[name] || []).push(paint(geo, c(hex, lit))); };
    r.mats = [mPal];
    const grp = (parent) => { const g = new T.Group(); parent.add(g); return g; };
    r.mv = grp(r.root); r.rig = grp(r.mv); r.rig.scale.setScalar(sp.scale || 1); r.board = grp(r.rig); r.body = grp(r.rig);
    const names = ['pelvis', 'chest', 'head', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'uarmL', 'uarmR', 'farmL', 'farmR', 'handL', 'handR', 'weapon'];
    const gname = (n) => (n === 'chest' ? 'chest_' : n); names.forEach((n) => { r[gname(n)] = grp(r.body); });
    r.hf = grp(r.head); r.hf.rotation.y = PI / 2; r.hf.scale.setScalar(sp.headK || 1);

    // ── 絵（板の上下・背の紋）──
    const art = document.createElement('canvas'); art.width = art.height = 512; const ax = art.getContext('2d'); ax.fillStyle = P.deck; ax.fillRect(0, 0, 512, 512); sp.art(ax, P);
    const artTex = r.artTex = new T.CanvasTexture(art); artTex.anisotropy = 4; const mArt = r.mArt = texMat(artTex, { brush: 0.03 }); r.mats.push(mArt);

    // ── 板 ──
    const bd = sp.board, top = D.deckTop; r.halves = [];
    [-1, 1].forEach((half) => { const hg = grp(r.board), g = [];
      g.push(paint(deckHalf(bd, half, top), c(bd.edge || P.deck)));
      const tz = half * bd.len * 0.31, wr = bd.wheel || 0.034, wx = bd.wid * 0.5 - 0.012;
      g.push(paint(X(loft(rc([[-wx + 0.02, 0.012, 0.016, 0, 0, 2], [wx - 0.02, 0.012, 0.016, 0, 0, 2]], 0.3, 0.3), 6), { r: [0, 0, PI / 2], p: [0, wr, tz] }), c('#c9cde6')));
      g.push(paint(X(limb([[0, 0.02], [top - wr - 0.02, 0.026]], 6, { k0: 0, k1: 0 }), { p: [0, wr, tz] }), c('#c9cde6')));
      [-1, 1].forEach((s) => g.push(paint(X(loft(rc([[-0.017, wr, wr, 0, 0, 2], [0.017, wr, wr, 0, 0, 2]], 0.22, 0.22), 12), { r: [0, 0, PI / 2], p: [s * wx, wr, tz] }), c(P.wheel))));
      hg.add(inked(merge(g), mPal, 'mid')); hg.add(new T.Mesh(deckDecal(bd, half, top), mArt));
      const cut = new T.Mesh(X(loft([[-0.012, bd.wid * 0.56, 0.02, 0, 0, 3], [0.012, bd.wid * 0.56, 0.02, 0, 0, 3]], 10), { r: [PI / 2, 0, 0], p: [0, top - 0.008, half * 0.004] }), cutMat); cut.visible = false; hg.add(cut); hg.userData.cut = cut; Object.assign(hg.userData, { half, v: V3(), w: V3() }); r.halves.push(hg); });

    // ── 脚 ──
    const leg = sp.leg || {};
    ['L', 'R'].forEach((sd) => { const o = leg[sd] || leg, th = 'thigh' + sd, sh = 'shin' + sd, skin = o.pants || P.skin;
      add(th, limb([[0, 0.07 * lk], [0.13, 0.068 * lk], [0.3, 0.053 * lk], [0.4, 0.048 * lk]], 12), skin);
      if (!o.pants) add(th, X(limb([[0, 0.092 * lk, 0.09 * lk, 0, 0, 2], [0.12, 0.094 * lk, 0.092 * lk, 0, 0, 2], [o.short || 0.2, 0.1 * lk, 0.1 * lk, 0.004, 0, 2]], 12, { k0: 0.5, k1: 0, capB: false }), {}), P.bottom);
      else add(th, limb([[0, 0.09 * lk], [0.2, 0.082 * lk], [0.4, 0.07 * lk]], 12), o.pants);
      if (o.pocket) add(th, X(loft(rc([[0, 0.022, 0.05, 0, 0, 4], [0.09, 0.024, 0.052, 0, 0, 4]], 0.3, 0.3), 8), { p: [0.01, 0.07, sd === 'L' ? -0.085 * lk : 0.085 * lk] }), o.pocket);
      if (o.thighSock) { add(th, limb([[0.25, 0.062 * lk], [0.4, 0.052 * lk]], 12, { k0: 0.1 }), o.thighSock); add(th, limb([[0.262, 0.0645 * lk], [0.276, 0.064 * lk]], 12, { k0: 0, k1: 0 }), o.stripe); add(th, limb([[0.292, 0.0625 * lk], [0.304, 0.062 * lk]], 12, { k0: 0, k1: 0 }), o.stripe); }
      if (o.band) add(th, limb([[0.33, 0.0545 * lk], [0.365, 0.0525 * lk]], 12, { k0: 0, k1: 0 }), o.band);
      const shc = o.pants || o.thighSock || P.skin;
      add(sh, limb(o.pants ? [[0, 0.07 * lk], [0.2, 0.066 * lk], [0.39, 0.07 * lk]] : [[0, 0.05 * lk], [0.1, 0.055 * lk], [0.28, 0.038 * lk], [0.4, 0.034 * lk]], 12), shc);
      if (o.sock) { add(sh, limb([[0.24, 0.045 * lk], [0.4, 0.04 * lk]], 12, { k0: 0.15 }), o.sock); if (o.stripe) add(sh, limb([[0.256, 0.0465 * lk], [0.27, 0.046 * lk]], 12, { k0: 0, k1: 0 }), o.stripe); }
      if (o.pad) add(sh, X(ball(0.045, 0.055, 0.05, 8, 6), { p: [0.03, 0.0, 0] }), o.pad);
      parts['foot' + sd] = [shoeGeo(pal, sp, sp.shoeS || 1)];
    });
    // ── 腰 ──
    add('pelvis', loft(rc([[-0.105, 0.09 * bk, 0.13 * bk, 0, 0, 2.3], [-0.05, 0.102 * bk, 0.138 * bk, 0, 0, 2.3], [0.02, 0.098 * bk, 0.128 * bk, 0, 0, 2.3], [0.075, 0.088 * bk, 0.112 * bk, 0, 0, 2.3]], 0.5, 0.3), 14), P.bottom);
    add('pelvis', limb([[0.055, 0.091 * bk, 0.117 * bk, 0, 0, 2.3], [0.08, 0.09 * bk, 0.115 * bk, 0, 0, 2.3]], 14, { k0: 0, k1: 0 }), P.belt || P.acc);
    // ── 胴 ──
    const to = sp.torso, SPn = D.SP;
    add('chest', loft(rc([[-0.06, 0.08 * bk, 0.1 * bk, 0, 0, 2.3], [0.02, 0.078 * bk, 0.098 * bk, 0, 0, 2.3], [0.12, 0.084 * bk, 0.108 * bk, 0, 0, 2.3], [0.22, 0.096 * bk, 0.128 * bk, 0.004, 0, 2.3], [0.3, 0.09 * bk, 0.13 * bk, 0, 0, 2.3], [0.345, 0.05, 0.075, 0, 0, 2.3]], 0.4, 0.5), 14), to.tee);
    const jy = to.crop === undefined ? 0.085 : to.crop, jb = (to.puff || 1) * bk;
    const jsec = sm([[jy, 0.128 * jb, 0.166 * jb, -0.004], [jy + 0.05, 0.134 * jb, 0.174 * jb, -0.004], [0.22, 0.13 * jb, 0.182 * jb, -0.004], [0.3, 0.112 * bk, 0.176 * bk, -0.004], [0.345, 0.082, 0.13, -0.004], [0.37, 0.05, 0.07, -0.002]], 2);
    add('chest', to.open ? loft(jsec, 18, { a0: to.open, a1: PI * 2 - to.open }) : loft(jsec, 18, { capA: false }), to.jacket);
    add('chest', to.open ? loft([[jy - 0.012, 0.13 * jb, 0.168 * jb, -0.004], [jy + 0.014, 0.137 * jb, 0.177 * jb, -0.004]], 18, { a0: to.open, a1: PI * 2 - to.open }) : loft([[jy - 0.012, 0.13 * jb, 0.168 * jb, -0.004], [jy + 0.014, 0.137 * jb, 0.177 * jb, -0.004]], 18, { capA: false, capB: false }), to.rib || to.jacket);
    add('chest', limb([[0.33, 0.037], [SPn + 0.07, 0.034]], 10, { k0: 0, k1: 0 }), P.skin);
    if (sp.emblem) { const eg = loft(sm([[0.13, 0.13 * jb, 0.176 * jb, -0.004], [0.22, 0.13 * jb, 0.182 * jb, -0.004], [0.31, 0.108 * bk, 0.172 * bk, -0.004]], 3), 8, { a0: PI - 0.62, a1: PI + 0.62 }), p = eg.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) - 0.004); uv[i * 2] = 0.5 + 0.5 * clamp(0.5 + p.getZ(i) / (0.2 * jb), 0, 1); uv[i * 2 + 1] = 0.5 + 0.5 * clamp((p.getY(i) - 0.13) / 0.18, 0, 1); } eg.setAttribute('uv', new T.BufferAttribute(uv, 2)); const eg2 = eg.clone(), u2 = eg2.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setX(i, 1.5 - u2.getX(i)); r.emb = [new T.Mesh(eg, mArt), new T.Mesh(eg2, mArt)]; r.emb[1].visible = false; r.chest_.add(r.emb[0], r.emb[1]); }
    // ── 腕 ──
    ['L', 'R'].forEach((sd) => { const o = (sp.arm && sp.arm[sd]) || {}, col = o.sleeve || to.jacket, ua = 'uarm' + sd, fa = 'farm' + sd, sk = o.glove || P.skin, pf = (o.puff || 1) * lk;
      add(ua, X(ball(0.08 * pf, 0.075 * pf, 0.08 * pf, 10, 7), { p: [0, 0.01, 0] }), col);
      add(ua, limb([[0, 0.07 * pf], [0.1, 0.071 * pf], [0.245, 0.064 * pf]], 12), col);
      if (o.seam) add(ua, limb([[0.03, 0.0745 * pf], [0.046, 0.0745 * pf]], 12, { k0: 0, k1: 0 }), o.seam);
      if (o.band) add(ua, limb([[0.12, 0.072 * pf], [0.165, 0.07 * pf]], 12, { k0: 0, k1: 0 }), o.band);
      if (o.rolled) { add(fa, limb([[0.0, 0.07 * pf], [0.05, 0.074 * pf]], 12, { k0: 0.4, k1: 0.4 }), col); add(fa, limb([[0.03, 0.04 * lk], [0.12, 0.039 * lk], [0.225, 0.03 * lk]], 10), P.skin); if (o.wrist) add(fa, limb([[0.165, 0.036 * lk], [0.215, 0.033 * lk]], 10, { k0: 0.2, k1: 0.2 }), o.wrist); }
      else { add(fa, limb([[0, 0.064 * pf], [0.12, 0.062 * pf], [0.2, 0.068 * pf], [0.218, 0.072 * pf]], 12, { k1: 0, capB: false }), col); add(fa, limb([[0.15, 0.03 * lk], [0.225, 0.029 * lk]], 8), sk); if (o.cuff) add(fa, limb([[0.196, 0.0725 * pf], [0.22, 0.0745 * pf]], 12, { k0: 0, k1: 0 }), o.cuff); }
      parts['hand' + sd] = [handGeo(pal, sk, sd === 'R' || o.fist, lk > 1.1 ? 1.15 : 1)];
    });
    r.handOpen = null; if (sp.hero) { r.handOpen = inked(handGeo(pal, P.skin, false, 1), mPal, 'thin'); r.handR.add(r.handOpen); }
    // ── 得物 ──
    parts.weapon = [weaponGeo(pal, sp.weapon)]; r.tipLocal = wTip(sp.weapon); r.wLen = sp.weapon.len;
    { const w = sp.weapon, es = [], n = 9, wd = (w.wid || 0.04) * (w.type === 'bat' ? 1.3 : 1); for (let i = 0; i <= n; i++) { const t = i / n; es.push([0.16 + t * (w.len - 0.16), wd * 0.32 * (1 - 0.5 * t * t), 0.0066, -(w.curve || 0) * t * t + wd * (1 - 0.18 * t) * 0.78, 0, 2]); }
      r.edge = new T.Mesh(loft(es, 6), new T.MeshBasicMaterial({ color: new T.Color(YEL) })); r.edge.visible = false; r.weapon.add(r.edge);
      // 予兆の光（v002、後ろからも読める）：得物を包む珊瑚色の殻（裏面描き＝どの向きからも太い縁として見える）＋刃先の四芒星（カメラへ向く板、白の芯と珊瑚の縁。体に隠れても見えるよう深度を見ない）
      if (!sp.hero) { const bat = w.type === 'bat', gr = bat ? 0.1 : 0.05, gs = []; for (let i = 0; i <= 6; i++) { const t = i / 6; gs.push([0.1 + t * (w.len - 0.06), gr * (0.75 + 0.25 * Math.sin(PI * t)), gr * 0.8, -(w.curve || 0) * t * t, 0, 2]); }
        r.glowMat = new T.MeshBasicMaterial({ color: new T.Color(TELLC), side: T.BackSide }); r.glow = new T.Mesh(loft(rc(gs, 0.6, 0.9), 8), r.glowMat); r.glow.visible = false; r.weapon.add(r.glow);
        const sp4 = [], sc4 = [], col = [new T.Color(TELLC), new T.Color('#ffffff')]; [[1, 0.2, 0], [0.62, 0.085, 1]].forEach(([L, wd, ci], li) => { const z = li * 0.002; for (let a = 0; a < 4; a++) { const ca = Math.cos(a * PI / 2), sa = Math.sin(a * PI / 2), l = L * (a % 2 ? 0.62 : 1); sp4.push(0, 0, z, ca * wd - sa * wd, sa * wd + ca * wd, z, ca * l, sa * l, z, 0, 0, z, ca * l, sa * l, z, ca * wd + sa * wd, sa * wd - ca * wd, z); for (let k = 0; k < 6; k++) sc4.push(col[ci].r, col[ci].g, col[ci].b); } });
        const stg = new T.BufferGeometry(); stg.setAttribute('position', new T.Float32BufferAttribute(sp4, 3)); stg.setAttribute('color', new T.Float32BufferAttribute(sc4, 3));
        r.star = new T.Mesh(stg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true })); r.star.renderOrder = 30; r.star.frustumCulled = false; r.star.matrixAutoUpdate = false; r.star.visible = false; r.root.add(r.star); } }
    // ── 頭 ──
    const stf = sp.face; r.faceCv = {}; r.faceSt = stf;
    r.faceTex = (ex, blink, look) => { if (blink || (EXPR[ex] || EXPR.neutral).shape === 'closed') look = 0;   // 閉じた目に視線は無い（同じ絵を別々に持たない）
      const k = ex + '|' + (blink ? 1 : 0) + '|' + look; if (!r.faceCv[k]) { const cv = document.createElement('canvas'); cv.width = cv.height = FACE_PX; drawFace(cv, stf, ex, blink, look); const t = new T.CanvasTexture(cv); t.anisotropy = 4; r.faceCv[k] = t; } return r.faceCv[k]; };
    const mFace = r.mFace = texMat(r.faceTex(sp.expr || 'neutral', false, 0), { th: 0.3, brush: 0.02, flat: 0.25 }); r.mats.push(mFace);
    r.hf.add(inked(headGeo(), mFace, 'mid'));
    // ── 人物ごとの飾り ──
    r.S = new Strands(r);
    const ctx = { r, sp, pal, c, add, parts, grp, P, D, bk, lk, mPal, hair: (geo, hex, lit) => { (parts.hair = parts.hair || []).push(paint(geo, c(hex, lit))); } };
    sp.extra(ctx);
    // ── 部品をまとめて mesh に ──
    names.forEach((n) => { if (parts[n] && n !== 'head') { const m = inked(merge(parts[n]), mPal, /hand/.test(n) ? 'thin' : 'mid'); r[gname(n)].add(m); if (n === 'handR') r.handFist = m; } });
    if (parts.hair) r.hf.add(inked(merge(parts.hair), mPal, 'mid'));
    if (parts.head) r.head.add(inked(merge(parts.head), mPal, 'mid'));
    if (parts.hilt) { r.hilt = inked(merge(parts.hilt), mPal, 'mid'); r.pelvis.add(r.hilt); }
    if (r.S.ch.length) r.root.add(r.S.finalize(pal, mPal, 'mid'));
    // 刃の残像（スミア）：速いコマだけ、前の刃と今の刃のあいだに三日月を1コマ出す
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(new Float32Array(9 * 2 * 3), 3)); const si = []; for (let i = 0; i < 8; i++) si.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); sg.setIndex(si);
    r.smear = new T.Mesh(sg, new T.MeshBasicMaterial({ color: new T.Color(sp.smear || '#f4fbff'), side: T.DoubleSide })); r.smear.frustumCulled = false; r.smear.visible = false; r.body.add(r.smear);
  }

  // ───────────────────────── (5) キーポーズ（コマ打ち） ─────────────────────────
  // 姿勢の値：h*＝腰の位置、py＝腰の向き（+で進行方向へ開く）、ln＝前傾（相手側へ）、sd＝進行方向への傾き、tw＝肩のひねり、hyw/hp/hr＝頭、
  // ff*／fb*＝前足／後ろ足（板の上での位置。fr=1 で板から離れて root の座標）、r*／l*＝右手／左手（肩からの位置）、k*＝刃の向き、two＝両手持ち、
  // el*＝肘の上げ、b*＝板の位置と傾き、sy＝縦の伸び縮み、kl＝刃の伸び（スミア）
  const PK = ['hx', 'hy', 'hz', 'py', 'pr', 'ln', 'sd', 'tw', 'hyw', 'hp', 'hr', 'ffx', 'ffy', 'ffz', 'fbx', 'fby', 'fbz', 'fr', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz', 'kx', 'ky', 'kz', 'two', 'elr', 'ell', 'bx', 'by', 'bz', 'bp', 'br', 'byw', 'sy', 'kl', 'fyf', 'fyb', 'fpf', 'fpb'];
  const I = {}; PK.forEach((k, i) => { I[k] = i; }); const NP = PK.length;
  const mk = (base, o) => { const a = base ? base.slice() : new Float32Array(NP); for (const k in o) { if (I[k] === undefined) throw new Error('pose key ' + k); a[I[k]] = o[k]; } return a; };
  const BASE = mk(null, { hx: -0.03, hy: 0.93, hz: 0.02, py: 0.7, ln: 0.18, sd: 0.1, tw: 0.25, hyw: 0.5, hp: 0.0, ffx: 0.01, ffz: -0.2, fbx: 0, fbz: 0.22, rx: 0.02, ry: -0.36, rz: 0.13, lx: 0.2, ly: -0.3, lz: -0.1, kx: -0.15, ky: -0.5, kz: 0.85, elr: 0.15, ell: 0.15, sy: 1, kl: 1, fyf: 0.5, fyb: -0.1 });
  const GUARD = mk(BASE, { hx: -0.02, hy: 0.87, py: 0.82, ln: 0.2, sd: 0.04, tw: 0.2, hyw: -1.12, hp: 0.04, rx: 0.22, ry: -0.2, rz: -0.17, kx: 0.7, ky: 0.64, kz: -0.3, two: 1, elr: 0.1, ell: 0.1 });
  const A = {};
  const def = (name, o, keys) => { o.keys = keys.map((k) => ({ at: k[0], p: k[1], e: (k[2] && k[2].e) || 'out', ex: k[2] && k[2].ex })); o.name = name; A[name] = o; };
  // 滑走（鞘に納めた状態）
  def('ride', { dur: 2.4, loop: true }, [[0, BASE], [0.25, mk(BASE, { hy: 0.915, ln: 0.21, ry: -0.35, lx: 0.22, ly: -0.28, hyw: 0.3 }), { e: 'io' }], [0.5, mk(BASE, { hy: 0.93, sd: 0.13, tw: 0.28, rz: 0.16, hyw: -0.3 }), { e: 'io' }], [0.75, mk(BASE, { hy: 0.94, ln: 0.16, lz: -0.13, hyw: 0.42 }), { e: 'io' }], [1, BASE, { e: 'io' }]]);
  // 構え（刀を抜いた滑走）
  def('guard', { dur: 1.6, loop: true }, [[0, GUARD], [0.5, mk(GUARD, { hy: 0.855, ln: 0.24, ry: -0.21, kx: 0.72, ky: 0.61 }), { e: 'io' }], [1, GUARD, { e: 'io' }]]);
  // 抜刀（主人公の ready）：柄に手 → 抜き放つ → 構え
  def('h_ready', { dur: 0.7, ex: 'determined', draw: 0.3 }, [
    [0, mk(GUARD, { hy: 0.78, ln: 0.42, tw: -0.45, py: 0.05, hyw: 0.3, rx: -0.2, ry: -0.42, rz: 0.02, two: 0, lx: 0.12, ly: -0.3, lz: -0.06, kx: -0.3, ky: -0.2, kz: 0.93 })],
    [0.3, mk(GUARD, { hy: 0.9, ln: 0.1, tw: 0.5, hx: 0.04, rx: 0.3, ry: 0.3, rz: 0.2, two: 0, kx: 0.25, ky: 0.8, kz: 0.55, kl: 1.25, sy: 1.05, lx: 0.1, ly: -0.2, lz: -0.2 }), { e: 'step' }],
    [0.5, mk(GUARD, { hy: 0.9, ln: 0.12, tw: 0.4, rx: 0.34, ry: 0.22, rz: 0.12, two: 0, kx: 0.4, ky: 0.82, kz: 0.4 })],
    [0.75, mk(GUARD, { hy: 0.84 }), { e: 'out' }], [1, GUARD]]);
  // 敵の ready：刃を相手へ突きつける
  def('ready', { dur: 0.7, ex: 'determined' }, [[0, mk(GUARD, { hy: 0.9, ln: 0.1, tw: 0.5, rx: 0.42, ry: 0.02, rz: -0.1, two: 0, kx: 1, ky: 0.12, kz: -0.05, lx: 0.0, ly: -0.3, lz: -0.2, hyw: -0.5 })], [0.7, mk(GUARD, { hy: 0.9, ln: 0.12, tw: 0.5, rx: 0.42, ry: 0.0, rz: -0.1, two: 0, kx: 1, ky: 0.1, kz: -0.05, lx: 0.0, ly: -0.3, lz: -0.2, hyw: -0.5 }), { e: 'lin' }], [1, GUARD]]);
  // 弾き：0コマ目で刃が立つ（入力の次のフレームに必ず変わる）→ 押し戻される → 構え
  const PARRY = mk(GUARD, { hx: 0.06, hy: 0.8, py: 0.3, ln: 0.24, tw: 0.2, hyw: -0.5, rx: 0.36, ry: 0.1, rz: -0.16, kx: 0.1, ky: 0.93, kz: -0.36, elr: 0.75, ell: 0.6, sy: 0.93, fbx: -0.03 });   // 刃を体の前に立てる（後ろからも縦の一本線で読める）
  // 大袈裟に（オーナー「もっと大袈裟に、大振りで」、教科書 G02・G04・G05・G06）：0コマ目で低く沈み、刃を頭上へ真横に寝かせて受け止めを見せる（0〜0.34 は保つ）→ 1コマで跳ね上げ（伸び上がり、刃は外へ立つ）→ 長いフォロースルー
  const PARRYX = mk(PARRY, { hx: 0.1, hy: 0.6, ln: 0.5, sd: -0.1, tw: 0.55, py: 0.45, hyw: -0.8, hp: -0.2, rx: 0.46, ry: 0.42, rz: -0.06, lx: 0.3, ly: 0.36, lz: -0.3, kx: 0.3, ky: 0.2, kz: -0.93, kl: 1.15, elr: 1, ell: 1, sy: 0.82, fbx: -0.06 });
  const PARRYU = mk(PARRY, { hx: -0.2, hy: 0.98, ln: -0.28, sd: 0.06, tw: -0.25, hyw: -0.3, hp: 0.25, rx: 0.36, ry: 0.5, rz: 0.1, kx: 0.42, ky: 0.9, kz: 0.1, kl: 1.4, elr: 1, ell: 0.8, sy: 1.14 });
  def('parry', { dur: 0.42, ex: 'determined' }, [[0, PARRYX], [0.34, mk(PARRYX, { hy: 0.62, sy: 0.84, hx: 0.06 }), { e: 'lin' }], [0.38, PARRYU, { e: 'step', ex: 'fierce' }], [0.62, mk(PARRYU, { kl: 1, sy: 1.04, hy: 0.94, ln: -0.18, kx: 0.5, ky: 0.84 }), { e: 'out' }], [1, GUARD, { e: 'io' }]]);
  // 受け（docs/70）：刃を立てたまま押し込まれる。主人公の「早すぎた弾き」と、相手が主人公の斬りを刃で受けるときに使う
  def('block', { dur: 0.34, ex: 'determined' }, [[0, mk(PARRY, { hx: -0.1, ln: -0.08, hy: 0.76, sy: 0.9, tw: 0.05 })], [0.45, mk(PARRY, { hx: -0.2, ln: -0.22, hy: 0.8, sy: 0.97, rx: 0.3, ky: 0.9, kz: -0.2 }), { e: 'out' }], [1, GUARD, { e: 'io' }]]);
  // 弾かれ：斬りが相手の刃に受けられて、小さくのけぞる（被弾とは別の姿勢。顔は崩さない）
  def('recoil', { dur: 0.36, ex: 'determined' }, [[0, mk(GUARD, { hx: -0.1, hy: 0.9, ln: -0.16, tw: -0.3, two: 0, rx: -0.05, ry: 0.2, rz: 0.26, kx: -0.35, ky: 0.86, kz: 0.36, elr: 0.6, sy: 1.03 })], [0.4, mk(GUARD, { hx: -0.17, hy: 0.89, ln: -0.26, tw: -0.36, two: 0, rx: -0.1, ry: 0.24, rz: 0.3, kx: -0.45, ky: 0.82, kz: 0.36, elr: 0.7, sy: 1 }), { e: 'out' }], [1, GUARD, { e: 'io' }]]);
  // 屈み
  const DUCK = mk(GUARD, { hx: -0.16, hy: 0.4, ln: 1.15, py: 0.2, tw: 0.3, hyw: -0.1, hp: -0.7, two: 0, rx: -0.2, ry: -0.2, rz: 0.36, kx: -0.4, ky: 0.1, kz: 0.92, kl: 1.15, lx: 0.4, ly: -0.42, lz: -0.2, ell: 0.6, sy: 0.82 });   // 大袈裟に：板に貼りつくまで沈み、刃は後ろへ流す（突きの線の下を抜ける形が輪郭で読める）
  def('duck', { dur: 0.5, ex: 'determined' }, [[0, DUCK], [0.2, mk(DUCK, { sy: 0.9, hy: 0.42 })], [0.7, mk(DUCK, { sy: 0.94, hy: 0.45 }), { e: 'lin' }], [1, GUARD, { e: 'io' }]]);
  // 跳び（オーリー）：沈み → 弾き上げ（板の鼻が上がる）→ 抱え込み → 伸ばして着地 → 潰れ
  const OLL = mk(GUARD, { two: 0, rx: 0.0, ry: -0.2, rz: 0.3, kx: -0.3, ky: 0.35, kz: 0.9, lx: 0.1, ly: -0.1, lz: -0.3, ell: 0.6, elr: 0.5 });
  def('ollie', { dur: 0.55, ex: 'determined', mv: (r, k) => { r.mv.position.y = k > 0.12 && k < 0.86 ? 0.95 * Math.sin(PI * (k - 0.12) / 0.74) : 0; } }, [
    [0, mk(OLL, { hy: 0.62, ln: 0.56, ry: -0.38, ly: -0.36, sy: 0.84 })],
    [0.12, mk(OLL, { hy: 1.0, ln: 0.06, bp: 0.56, by: 0.06, ry: 0.22, ly: 0.3, sy: 1.16, hx: -0.04 }), { e: 'step' }],
    [0.36, mk(OLL, { hy: 0.84, ln: 0.62, by: 0.4, bp: 0.2, br: -0.22, ry: 0.3, ly: 0.36, hp: -0.25, rz: 0.4, kx: -0.4, ky: 0.55, kz: 0.73, kl: 1.15 }), { e: 'out' }],
    [0.62, mk(OLL, { hy: 0.92, ln: 0.38, by: 0.24, bp: -0.1, ry: 0.0, ly: 0.2 }), { e: 'lin' }],
    [0.8, mk(OLL, { hy: 0.97, ln: 0.14, by: 0.02, ry: 0.1, ly: 0.1, sy: 1.05 }), { e: 'lin' }],
    [0.86, mk(OLL, { hy: 0.6, ln: 0.56, ry: -0.3, ly: -0.3, rz: 0.4, lz: -0.4, sy: 0.82 }), { e: 'step' }], [1, GUARD, { e: 'out' }]]);
  // 斬り：溜め（刃を肩へ）→ 1コマで振り抜く（スミア）→ 残心
  // 大振り：構えは0コマ目で極端に（刃を肩の後ろ高く、体を逆へひねり切る）→ 1コマで体の外へ大きな弧 → 振り抜いた決めポーズ（低く、刃は後ろ下へ、反対の手は開く）を長く見せる
  const SL0 = mk(GUARD, { hx: -0.22, hy: 0.9, tw: -1.25, py: -0.25, ln: -0.12, sd: 0.12, hyw: 0.8, hp: 0.1, rx: -0.28, ry: 0.46, rz: 0.12, kx: -0.62, ky: 0.72, kz: 0.32, sy: 1.08, elr: 1, ell: 0.7, two: 0, lx: 0.3, ly: 0.05, lz: -0.3 });
  const SL1 = mk(GUARD, { hx: 0.34, hy: 0.62, tw: 1.4, py: 0.45, ln: 0.86, sd: -0.08, hyw: -1.2, hp: -0.3, rx: 0.62, ry: -0.16, rz: -0.5, kx: 0.42, ky: -0.34, kz: -0.84, kl: 1.8, sy: 0.92, elr: 0.25, ell: 0.9, two: 0, lx: -0.36, ly: 0.12, lz: 0.3, fbx: -0.08, br: 0.12 });
  def('slash', { dur: 0.5, ex: 'determined' }, [[0, SL0], [0.16, mk(SL0, { tw: -1.32, hx: -0.24, sy: 1.1 }), { e: 'lin' }], [0.18, SL1, { e: 'step', ex: 'fierce' }], [0.3, mk(SL1, { kl: 1.15, sy: 0.9, hy: 0.6 }), { e: 'out', ex: 'fierce' }], [0.8, mk(SL1, { kl: 1, sy: 0.94, hy: 0.64, kx: 0.36, ky: -0.4, kz: -0.84, ln: 0.8 }), { e: 'lin' }], [1, GUARD, { e: 'io' }]]);
  // 避け
  const DG = mk(GUARD, { hx: -0.34, hy: 0.76, ln: -0.3, sd: 0.24, tw: 0.3, br: -0.32, byw: 0.2, two: 0, rx: -0.08, ry: -0.06, rz: 0.36, kx: -0.25, ky: 0.35, kz: 0.9, lx: 0.12, ly: 0.06, lz: -0.36, ell: 0.6, elr: 0.5, hp: -0.1 });
  def('dodge', { dur: 0.4, ex: 'determined', side: true }, [[0, DG], [0.55, mk(DG, { hx: -0.28, br: -0.2, ln: -0.22 }), { e: 'lin' }], [1, GUARD, { e: 'io' }]]);
  // とどめ：居合の溜め → 一閃 → 残心（目を閉じる）
  const F0 = mk(GUARD, { hx: -0.18, hy: 0.54, ln: 0.86, tw: -0.9, py: -0.1, hyw: 0.5, hp: -0.4, two: 0, rx: 0.02, ry: -0.3, rz: -0.34, kx: -0.6, ky: -0.1, kz: -0.75, lx: 0.1, ly: -0.36, lz: -0.02, elr: 0.3 });
  const F1 = mk(GUARD, { hx: 0.36, hy: 1.0, ln: 0.18, tw: 1.4, py: 0.45, hyw: -1.2, two: 0, rx: 0.56, ry: 0.5, rz: 0.2, kx: 0.3, ky: 0.8, kz: 0.52, kl: 1.9, sy: 1.2, lx: -0.1, ly: -0.2, lz: -0.3, elr: 0.8 });
  const F2 = mk(GUARD, { hx: 0.2, hy: 0.6, ln: 0.66, tw: 0.95, py: 0.3, hyw: -0.6, hp: 0.3, two: 0, rx: 0.1, ry: -0.02, rz: 0.42, kx: -0.12, ky: 0.2, kz: 0.97, lx: 0.2, ly: -0.3, lz: -0.2, elr: 0.6 });
  def('finisher', { dur: 1.1, ex: 'determined' }, [[0, F0], [0.3, mk(F0, { hy: 0.6, ln: 0.76, tw: -0.65 }), { e: 'lin' }], [0.32, F1, { e: 'step', ex: 'fierce' }], [0.42, mk(F1, { kl: 1, sy: 1, kx: 0.1, ky: 0.6, kz: 0.8 }), { e: 'out', ex: 'fierce' }], [0.5, F2, { e: 'step', ex: 'calm' }], [0.9, mk(F2, { hy: 0.7 }), { e: 'lin', ex: 'calm' }], [1, GUARD, { e: 'io' }]]);
  // 勝ち：血振り → 刀を肩に、拳を上げる
  const W1 = mk(BASE, { hy: 0.96, ln: -0.04, sd: 0.0, py: 0.5, tw: 0.3, hyw: -0.5, hr: 0.16, hp: -0.1, rx: 0.1, ry: 0.0, rz: 0.1, kx: -0.6, ky: 0.42, kz: 0.68, elr: 0.1, lx: 0.14, ly: 0.4, lz: -0.2, ell: 0.9 });
  def('win', { dur: 0.9, ex: 'triumphant', stay: true }, [[0, mk(GUARD, { two: 0, rx: 0.2, ry: -0.3, rz: 0.3, kx: 0.3, ky: -0.6, kz: 0.75, kl: 1.2, tw: -0.2 }), { ex: 'determined' }], [0.25, mk(GUARD, { two: 0, rx: 0.2, ry: -0.3, rz: 0.3, kx: 0.3, ky: -0.6, kz: 0.75, tw: -0.2 }), { e: 'lin', ex: 'determined' }], [0.3, mk(W1, { hy: 0.9, ly: 0.2, sy: 0.95 }), { e: 'step' }], [0.5, mk(W1, { sy: 1.04, ly: 0.44 }), { e: 'out' }], [1, W1, { e: 'io' }]]);
  // 被弾
  const HU = mk(GUARD, { hx: -0.14, hy: 0.84, ln: -0.34, sd: -0.08, tw: -0.3, hp: -0.4, hyw: 0.3, two: 0, rx: -0.12, ry: 0.06, rz: 0.34, kx: -0.3, ky: 0.7, kz: 0.64, lx: -0.06, ly: 0.1, lz: -0.34, ell: 0.7, elr: 0.7, sy: 0.93, ffy: 0.06, br: 0.1 });
  def('hurt', { dur: 0.45, ex: 'hurt' }, [[0, mk(HU, { sy: 0.88 }), { ex: 'pain' }], [0.25, mk(HU, { sy: 1.05, hx: -0.2, ln: -0.44 }), { ex: 'pain' }], [0.6, mk(HU, { sy: 1, hx: -0.1, ln: -0.12, ffy: 0, br: 0, ry: -0.1, ly: -0.1 }), { e: 'io' }], [1, GUARD, { e: 'io' }]]);
  // よろめき（弾かれて減速）
  const ST = mk(GUARD, { hx: -0.16, hy: 0.9, ln: -0.3, sd: -0.16, tw: -0.5, hp: -0.3, hyw: 0.2, two: 0, rx: -0.2, ry: 0.3, rz: 0.24, kx: -0.5, ky: 0.8, kz: 0.34, lx: 0.1, ly: 0.14, lz: -0.36, ell: 0.8, elr: 0.8, ffy: 0.12, ffx: 0.06, br: 0.14, byw: -0.14, sy: 1.04 });
  def('stagger', { dur: 0.7, ex: 'hurt' }, [[0, ST], [0.3, mk(ST, { hx: -0.2, ln: -0.36, sy: 1, ffy: 0.16 }), { e: 'out' }], [0.55, mk(ST, { hx: -0.06, ln: 0.2, sd: 0.2, tw: 0.1, ffy: 0, br: -0.1, byw: 0.1, ry: -0.1, rz: 0.36, ky: 0.2, kz: 0.9, ly: -0.1, hp: 0.2 }), { e: 'io' }], [1, GUARD, { e: 'io' }]]);
  // 体幹が尽きた：刃を杖に、肩で息
  const BR = mk(GUARD, { hx: 0.0, hy: 0.6, ln: 0.72, tw: 0.2, hyw: -0.2, hp: 0.5, two: 0, rx: 0.3, ry: -0.22, rz: -0.12, kx: 0.1, ky: -0.98, kz: 0.1, lx: 0.2, ly: -0.36, lz: -0.14, sy: 1 });
  def('break', { dur: 1.2, loop: true, ex: 'hurt', lead: mk(BR, { hy: 0.9, ln: -0.3, hp: -0.4, ry: 0.2, ky: 0.6, sy: 1.05 }) }, [[0, BR], [0.5, mk(BR, { hy: 0.57, ln: 0.8, hp: 0.56 }), { e: 'io' }], [1, BR, { e: 'io' }]]);
  // 倒れる：のけぞり → 板から飛ぶ → 路面へ。板は割れて滑る
  const D0 = mk(GUARD, { hx: -0.16, hy: 0.98, ln: -0.6, tw: -0.3, hp: -0.6, two: 0, rx: -0.2, ry: 0.26, rz: 0.3, kx: -0.4, ky: 0.8, kz: 0.45, lx: -0.1, ly: 0.3, lz: -0.34, ell: 0.9, elr: 0.9, sy: 1.1, ffy: 0.1 });
  const D1 = mk(D0, { hx: -0.6, hy: 0.95, ln: -1.15, hp: 0.3, fr: 1, ffx: -0.05, ffy: 1.12, ffz: -0.2, fbx: -0.2, fby: 0.8, fbz: 0.26, fpf: -0.6, fpb: -0.4, sy: 1, rx: -0.34, ry: 0.2, rz: 0.24, lx: -0.3, ly: 0.24, lz: -0.3, kx: -0.7, ky: 0.6, kz: 0.4 });
  const D2 = mk(D0, { hx: -1.15, hy: 0.19, hz: 0.1, ln: -1.42, py: 0.2, tw: 0.2, hp: 0.25, hyw: 0.5, fr: 1, ffx: -0.56, ffy: 0.12, ffz: -0.26, fbx: -0.72, fby: 0.3, fbz: 0.34, fpf: -0.5, fpb: -0.2, sy: 1, rx: -0.3, ry: -0.02, rz: 0.3, lx: -0.2, ly: 0.02, lz: -0.34, kx: -0.5, ky: 0.06, kz: 0.86, ell: 0.2, elr: 0.2 });
  def('down', { dur: 0.9, stay: true, ex: 'hurt', brk: 0.14, slide: true }, [[0, D0], [0.14, mk(D0, { hx: -0.24, sy: 1.04 }), { e: 'out' }], [0.16, D1, { e: 'step' }], [0.45, mk(D1, { hx: -0.95, hy: 0.6, ln: -1.3, ffy: 0.7, fby: 0.5 }), { e: 'lin' }], [0.5, D2, { e: 'step' }], [1, D2]]);
  def('fall', { dur: 0.9, stay: true, ex: 'hurt', brk: 0.14 }, A.down.keys.map((k) => [k.at, k.p, { e: k.e }]));
  // 敵の予兆：長さ（dur）いっぱいに溜めが深くなる。
  const TS = mk(GUARD, { hx: -0.14, hy: 0.94, tw: -0.78, py: -0.14, ln: -0.06, hyw: 0.7, two: 0, rx: -0.1, ry: 0.4, rz: 0.08, kx: -0.62, ky: 0.72, kz: 0.28, elr: 0.95, lx: 0.34, ly: -0.04, lz: -0.02, ell: 0.5, sy: 1.05 });
  const TS2 = mk(TS, { hx: -0.26, tw: -1.2, hyw: 0.95, rx: -0.24, ry: 0.5, kx: -0.74, ky: 0.66, kz: 0.14, kl: 1.15, sy: 1.12, hy: 0.98, ln: -0.2 });   // 予兆の溜めは深く（ひねり切る）
  const TS0 = mk(GUARD, { hx: 0.04, hy: 0.79, tw: 0.3, ln: 0.32, sy: 0.9 }), TSX = mk(TS, { hy: 1.0, sy: 1.14, ry: 0.45, rx: -0.2, tw: -1.0, ln: -0.18, kx: -0.5, ky: 0.83, kz: 0.2, hx: -0.22 });   // 逆への沈みは1コマだけ（得物は動かさない＝別の技に見せない）
  def('tell_slash', { dur: 0.7, ex: 'determined', stay: true, tell: 'slash' }, [[0, TS0], [0.08, TSX, { e: 'step' }], [0.4, TS, { e: 'out' }], [1, TS2, { e: 'lin' }]]);
  const KS = mk(GUARD, { hx: 0.3, hy: 0.7, tw: 1.25, py: 0.4, ln: 0.7, hyw: -1.1, rx: 0.58, ry: -0.12, rz: -0.42, kx: 0.6, ky: -0.2, kz: -0.78, kl: 1.6, sy: 0.96, elr: 0.4, ell: 0.4 });
  def('strike_slash', { dur: 0.3, ex: 'determined' }, [[0, mk(TS2, { hx: -0.04, tw: -0.5, sy: 0.97, hy: 0.86 })], [0.27, KS, { e: 'step' }], [0.5, mk(KS, { kl: 1, sy: 1, kx: 0.36, ky: -0.24, kz: -0.9, hy: 0.78 }), { e: 'out' }], [0.8, mk(KS, { kl: 1, sy: 1, kx: 0.34, ky: -0.26, kz: -0.9, hy: 0.78 }), { e: 'lin' }], [1, GUARD, { e: 'io' }]]);
  const TT = mk(GUARD, { hx: -0.2, hy: 0.68, tw: -0.84, py: -0.12, ln: 0.24, hyw: 0.9, two: 0, rx: -0.04, ry: -0.1, rz: 0.03, kx: 1, ky: 0.02, kz: -0.04, elr: 0.8, lx: 0.36, ly: -0.12, lz: 0.16, ell: 0.2, ffx: 0.05, sy: 0.96 });
  const TT2 = mk(TT, { hx: -0.38, hy: 0.56, tw: -1.2, hyw: 1.1, rx: -0.22, ln: 0.34, sy: 0.9, kl: 1.1 });
  const TT0 = mk(GUARD, { hx: 0.05, hy: 0.92, tw: 0.3, ln: 0.12, sy: 1.06 }), TTX = mk(TT, { hx: -0.34, hy: 0.56, sy: 0.86, rx: -0.2, tw: -1.08, ln: 0.36 });
  def('tell_thrust', { dur: 0.7, ex: 'determined', stay: true, tell: 'thrust' }, [[0, TT0], [0.08, TTX, { e: 'step' }], [0.4, TT, { e: 'out' }], [1, TT2, { e: 'lin' }]]);
  const KT = mk(GUARD, { hx: 0.36, hy: 0.7, tw: 1.2, py: 0.3, ln: 0.68, hyw: -1.1, hp: -0.2, two: 0, rx: 0.46, ry: -0.04, rz: -0.06, kx: 1, ky: 0.0, kz: -0.03, kl: 1.65, lx: -0.3, ly: -0.1, lz: -0.3, ell: 0.5, sy: 1.03, fbx: -0.03 });
  def('strike_thrust', { dur: 0.3, ex: 'determined' }, [[0, mk(TT2, { hx: -0.1, tw: -0.6, hy: 0.68 })], [0.27, KT, { e: 'step' }], [0.5, mk(KT, { kl: 1, sy: 1 }), { e: 'out' }], [0.8, mk(KT, { kl: 1, sy: 1, hx: 0.24 }), { e: 'lin' }], [1, GUARD, { e: 'io' }]]);
  const TW = mk(GUARD, { hx: -0.06, hy: 0.52, ln: 0.72, tw: -0.6, py: -0.1, hyw: 0.55, hp: -0.45, two: 0, rx: -0.26, ry: -0.32, rz: 0.12, kx: -0.84, ky: -0.3, kz: 0.42, lx: 0.3, ly: -0.3, lz: -0.16, ell: 0.5, sy: 0.92 });
  const TW2 = mk(TW, { hy: 0.42, ln: 0.88, tw: -0.95, rx: -0.4, hx: -0.14, kx: -0.88, ky: -0.24, kz: 0.4, sy: 0.84, kl: 1.1 });
  const TW0 = mk(GUARD, { hy: 0.94, ln: 0.08, sy: 1.08, tw: 0.25, ry: -0.08 }), TWX = mk(TW, { hy: 0.42, sy: 0.8, ln: 0.86, rx: -0.36, tw: -0.84 });
  def('tell_sweep', { dur: 0.7, ex: 'determined', stay: true, tell: 'sweep' }, [[0, TW0], [0.08, TWX, { e: 'step' }], [0.4, TW, { e: 'out' }], [1, TW2, { e: 'lin' }]]);
  const KW = mk(GUARD, { hx: 0.24, hy: 0.5, ln: 0.84, tw: 1.1, py: 0.35, hyw: -0.9, hp: -0.5, two: 0, rx: 0.38, ry: -0.4, rz: -0.24, kx: 0.74, ky: -0.2, kz: -0.64, kl: 1.6, lx: -0.24, ly: -0.1, lz: -0.34, ell: 0.6 });
  def('strike_sweep', { dur: 0.3, ex: 'determined' }, [[0, mk(TW2, { hx: -0.04, tw: -0.4 })], [0.27, KW, { e: 'step' }], [0.5, mk(KW, { kl: 1, kx: 0.5, ky: -0.24, kz: -0.84 }), { e: 'out' }], [0.8, mk(KW, { kl: 1, kx: 0.48, ky: -0.24, kz: -0.85 }), { e: 'lin' }], [1, GUARD, { e: 'io' }]]);

  const EASE = { step: () => 0, lin: (u) => u, in: (u) => u * u, io: (u) => u * u * (3 - 2 * u), out: (u) => 1 - (1 - u) * (1 - u) * (1 - u) };
  function sample(d, k, out) {
    const ks = d.keys; let i = 0; while (i < ks.length - 2 && k >= ks[i + 1].at) i++; const a = ks[i], b = ks[i + 1] || a;
    let u = b.at > a.at ? clamp((k - a.at) / (b.at - a.at), 0, 1) : 1; u = u >= 1 ? 1 : EASE[b.e](u); const pa = a.p, pb = b.p; for (let j = 0; j < NP; j++) out[j] = pa[j] + (pb[j] - pa[j]) * u; sample.i = i; return u >= 1 ? b : a;
  }

  // ───────────────────────── (6) Rider ─────────────────────────
  class Rider {
    constructor(sp) {
      this.spec = sp; this.kind = sp.kind; this.pal = sp.pal; this.hero = !!sp.hero; this.root = new T.Group(); this.facing = 1; this.windMul = sp.wind === undefined ? 1 : sp.wind;
      this.anim = 'ride'; this.animT = 0; this.animDur = 1; this.animOpts = {}; this.t = 0; this.drawn = !sp.hero; this.expr = sp.expr || 'neutral'; this.exprLock = null; this.look = 0; this.blink = 0; this.blinkT = 2 + Math.random() * 2;
      this.P = new Float32Array(NP); this.Pf = new Float32Array(NP); this.Ps = new Float32Array(NP); this.q = -1; this.dirty = true; this.ended = false; this.blend = 0; this.broken = false; this.slide = 0;
      this.J = {}; ['hip', 'waist', 'neck', 'sR', 'sL', 'hR', 'hL', 'eR', 'eL', 'hjL', 'hjR', 'kL', 'kR', 'aL', 'aR', 'kd', 'fd', 'pb', 'pt', 'cb', 'ct', 'ref'].forEach((n) => { this.J[n] = V3(); });
      this.qPel = new T.Quaternion(); this.qCh = new T.Quaternion(); this.qHd = new T.Quaternion(); this.qBd = new T.Quaternion(); this.hasPrev = false;
      buildRider(this, sp); this._def = this.pickDef('ride'); this.setDrawn(this.drawn); this.update(0);
      // 顔の絵は先に作っておく（戦闘中に引っかからないように）。すぐ要る2枚はここで、残り（表情×まばたき×視線の全部）は update で1コマに1枚ずつ作って GPU へ送る
      { const exs = sp.hero ? ['neutral', 'determined', 'hurt', 'triumphant', 'calm', 'fierce', 'pain'] : [sp.expr || 'neutral', 'determined', 'hurt'].filter((e, i, a) => a.indexOf(e) === i); this.faceQ = [];
        exs.forEach((e) => { for (const lk of [1, -1, 0]) this.faceQ.push([e, false, lk]); this.faceQ.push([e, true, 0]); }); this.faceQ.reverse(); this.faceTex(exs[0], false, 0); this.faceTex(exs[1] || exs[0], false, 0); }
    }
    pickDef(name) { if (name === 'ride') return this.drawn ? A.guard : A.ride; return (this.hero && A['h_' + name]) || A[name] || A.guard; }
    play(name, o) {
      o = o || {}; if (name === 'ride' && this.anim === 'ride' && this._def && this._def.loop) { this.animOpts = o; return; }
      const d = this.pickDef(name); this.Pf.set(this.P); this.anim = name; this._def = d; this.animT = 0; this.animDur = o.dur || d.dur; this.animOpts = o; this.ended = false; this.q = -1; this.dirty = true;
      this.blend = name === 'ride' ? 0.17 : 0; this.exprLock = null;
      if (name !== 'ride' && this.hero && !this.drawn && !d.draw && name !== 'fall' && name !== 'hurt') this.setDrawn(true);
      if (!d.brk && this.broken) this.resetBoard(); this.slide = 0; this.mv.position.set(0, 0, 0);
      if (this._ev) this.fire('anim', { anim: name, dur: this.animDur, tell: d.tell || null });
    }
    setFacing(s) { this.facing = s < 0 ? -1 : 1; this.root.scale.x = this.facing; if (this.emb) { this.emb[0].visible = this.facing > 0; this.emb[1].visible = this.facing < 0; } }   // 背の紋は鏡像でも字が読める向きに
    setDrawn(on) { this.drawn = !!on; this.weapon.visible = this.drawn; if (this.hilt) this.hilt.visible = !this.drawn; if (this.handOpen) { this.handOpen.visible = !this.drawn; this.handFist.visible = this.drawn; } if (this.anim === 'ride') { this._def = this.pickDef('ride'); this.dirty = true; } }
    setExpression(name) { this.exprLock = name || null; this.faceDirty = true; }
    lookAt(p) { this.lookTarget = p || null; }
    flash(on) { const v = on ? 1 : 0; this.mats.forEach((m) => { m.uniforms.uFlash.value = v; }); }
    resetBoard() { this.broken = false; this.halves.forEach((h) => { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.userData.cut.visible = false; }); }
    setEdge(on) { this.edgeOn = !!on; }
    glint(sec) { this.glintUntil = this.t + (sec || 0.1); }
    syncTo(o) { this.sync = o || null; }
    breakBoard() { if (this.broken) return; this.broken = true; this.halves.forEach((h) => { const u = h.userData; u.cut.visible = true; u.v.set(0.6 * u.half + 0.4, 2.2 + Math.random(), u.half * 1.6); u.w.set(u.half * 7, 2 * u.half, 5 + Math.random() * 3); }); }
    solve(P) {
      const D = this.D, J = this.J, b = this.board, e = _eu;
      b.position.set(P[I.bx], P[I.by], P[I.bz]); b.rotation.set(P[I.bp], P[I.byw], P[I.br]); b.updateMatrix(); this.qBd.copy(b.quaternion);
      const yaw = P[I.py]; this.qPel.setFromEuler(e.set(-P[I.sd] * 0.3 + P[I.pr], yaw, -P[I.ln] * 0.35, 'YXZ')); this.qCh.setFromEuler(e.set(-P[I.sd], yaw + P[I.tw], -P[I.ln], 'YXZ'));
      this.qHd.copy(this.qCh).multiply(_q.setFromEuler(e.set(P[I.hr], P[I.hyw], -P[I.hp], 'YXZ')));
      J.hip.set(P[I.hx], P[I.hy], P[I.hz]); J.waist.set(0, D.waistUp, 0).applyQuaternion(this.qPel).add(J.hip); J.neck.set(0, D.SP, 0).applyQuaternion(this.qCh).add(J.waist);
      this.pelvis.position.copy(J.hip); this.pelvis.quaternion.copy(this.qPel); this.chest_.position.copy(J.waist); this.chest_.quaternion.copy(this.qCh);
      this.head.position.set(0, D.neck, 0).applyQuaternion(this.qCh).add(J.neck).add(_t1.set(0, D.headUp, 0).applyQuaternion(this.qHd)); this.head.quaternion.copy(this.qHd);
      J.sR.set(0, D.SP - D.shDrop, D.shHalf).applyQuaternion(this.qCh).add(J.waist); J.sL.set(0, D.SP - D.shDrop, -D.shHalf).applyQuaternion(this.qCh).add(J.waist);
      J.hR.set(P[I.rx], P[I.ry], P[I.rz]).add(J.sR); J.kd.set(P[I.kx], P[I.ky], P[I.kz]).normalize();
      ik(J.eR, J.sR, J.hR, D.UA, D.FA, _t1.set(-0.35, -0.75 + 1.5 * P[I.elr], 0.55));
      J.fd.subVectors(J.hR, J.eR).normalize();
      // 刀：握りは手のひらの中。刃の向きは姿勢で直接決める
      const w = this.weapon; _t2.copy(J.hR).addScaledVector(J.fd, 0.045); J.ref.set(0.6, -1, 0.1); _t3.copy(_t2).add(J.kd); aim(w, _t2, _t3, J.ref); w.scale.set(1, P[I.kl], 1);
      if (P[I.two] > 0.5) J.hL.copy(_t2).addScaledVector(J.kd, -0.1).addScaledVector(J.fd, -0.03); else J.hL.set(P[I.lx], P[I.ly], P[I.lz]).add(J.sL);
      ik(J.eL, J.sL, J.hL, D.UA, D.FA, _t1.set(-0.35, -0.75 + 1.5 * P[I.ell], -0.55));
      aim(this.uarmR, J.sR, J.eR, AX); aim(this.farmR, J.eR, J.hR, AX); aim(this.uarmL, J.sL, J.eL, AX); aim(this.farmL, J.eL, J.hL, AX);
      _t3.copy(J.hR).add(J.fd); aim(this.handR, J.hR, _t3, J.kd); _t1.subVectors(J.hL, J.eL).normalize(); _t3.copy(J.hL).add(_t1); aim(this.handL, J.hL, _t3, P[I.two] > 0.5 ? J.kd : AX);
      // 脚：足は板に付く（fr=1 で離れる）
      const fr = P[I.fr], foot = (out, x, y, z) => { out.set(x, D.deckTop + D.ankleH + y, z).applyMatrix4(b.matrix); if (fr > 0) out.lerp(_t1.set(x, y, z), fr); };
      foot(J.aL, P[I.ffx], P[I.ffy], P[I.ffz]); foot(J.aR, P[I.fbx], P[I.fby], P[I.fbz]);
      J.hjL.set(0, -0.03, -D.hipHalf).applyQuaternion(this.qPel).add(J.hip); J.hjR.set(0, -0.03, D.hipHalf).applyQuaternion(this.qPel).add(J.hip);
      ik(J.kL, J.hjL, J.aL, D.THIGH, D.SHIN, _t1.set(1, 0.1, -0.5).applyQuaternion(this.qPel)); ik(J.kR, J.hjR, J.aR, D.THIGH, D.SHIN, _t1.set(1, 0.1, 0.5).applyQuaternion(this.qPel));
      J.ref.set(1, 0, 0).applyQuaternion(this.qPel);
      aim(this.thighL, J.hjL, J.kL, J.ref); aim(this.shinL, J.kL, J.aL, J.ref); aim(this.thighR, J.hjR, J.kR, J.ref); aim(this.shinR, J.kR, J.aR, J.ref);
      const fq = (o, yw, pt, pos) => { o.position.copy(pos); _q.setFromEuler(e.set(0, yw, -pt, 'YXZ')); o.quaternion.copy(this.qBd).multiply(_q); if (fr > 0) o.quaternion.slerp(_q, fr); };
      fq(this.footL, P[I.fyf], P[I.fpf], J.aL); fq(this.footR, P[I.fyb], P[I.fpb], J.aR);
      const sy = P[I.sy], s2 = 1 / Math.sqrt(sy), pv = D.deckTop + P[I.by]; this.body.scale.set(s2, sy, s2); this.body.position.y = pv * (1 - sy);
      // 刃の根元と先（残像用、body の座標）
      J.cb.copy(w.position); J.ct.copy(this.tipLocal).multiplyScalar(1).setY(this.tipLocal.y * P[I.kl]).applyQuaternion(w.quaternion).add(w.position);
    }
    doSmear() {
      const J = this.J, s = this.smear; let on = false;
      if (this.hasPrev && this.drawn && this.P[I.kl] > 1.05) { const d = J.ct.distanceTo(J.pt); if (d > 0.55) { on = true; const a = s.geometry.attributes.position.array, L = this.wLen;
        _t1.subVectors(J.pt, J.pb).normalize(); _t2.subVectors(J.ct, J.cb).normalize();
        for (let i = 0; i <= 8; i++) { const u = i / 8; _d.copy(J.pb).lerp(J.cb, u); _e.copy(_t1).lerp(_t2, u); if (_e.lengthSq() < 0.02) _e.set(0, 1, 0); _e.normalize(); const out = L * (1 + 0.1 * Math.sin(PI * u)) * (0.9 + 0.1 * u) * this.P[I.kl], inn = out * (1 - 0.5 * Math.pow(u, 1.5));
          a[i * 6] = _d.x + _e.x * inn; a[i * 6 + 1] = _d.y + _e.y * inn; a[i * 6 + 2] = _d.z + _e.z * inn; a[i * 6 + 3] = _d.x + _e.x * out; a[i * 6 + 4] = _d.y + _e.y * out; a[i * 6 + 5] = _d.z + _e.z * out; }
        s.geometry.attributes.position.needsUpdate = true; } }
      s.visible = on; J.pb.copy(J.cb); J.pt.copy(J.ct); this.hasPrev = true;
    }
    update(dt) {
      dt = dt || 0; const hold = ((R.time && R.time.hold) || 1 / 12) * (this.holdMul > 0 ? Math.max(0.2, Math.min(1, this.holdMul)) : 1); let d = this._def;   /* holdMul：スロー中（combat.js が渡す）はコマ打ちの間隔も縮めて、実時間で 12fps の刻みを保つ */ this.t += dt; this.animT += dt;
      if (!d.loop && this.animT >= this.animDur && !this.ended) { this.ended = true; const cb = this.animOpts.onEnd; if (!d.stay) { const o = this.animOpts; this.play('ride'); d = this._def; this.animOpts = { was: o }; } if (cb) cb(); }
      // 姿勢：コマ打ち。play() の直後（0コマ目）は必ず新しい姿勢になる
      let k, q;
      if (d.loop && this.anim === 'ride') { const gt = ((R.time && R.time.t) || this.t) + (this.spec.phase || 0); q = Math.floor(gt / hold); k = (q * hold / d.dur) % 1; }
      else { q = Math.floor(this.animT / hold + 1e-6); k = d.loop ? (q * hold / this.animDur) % 1 : Math.min(1, q * hold / this.animDur); }
      if (q !== this.q || this.dirty) {
        const first = this.q === -1; this.q = q; this.dirty = false; const key = sample(d, k, this.P), P = this.P;
        if (first) this.ki = 0; if (sample.i !== this.ki) { this.ki = sample.i; const kk = d.keys[sample.i]; if (kk.e === 'step' && !d.loop) P.set(kk.p); this.keyStep = kk.e === 'step'; this.keyNew = true; }   // 切り替えで入るキー（振り抜き等）は、コマの境目に関係なく必ず1コマ見せる
        if (d.side) { const s = (this.animOpts.side === undefined ? -1 : this.animOpts.side * this.facing) >= 0 ? -1 : 1; if (s < 0) { P[I.hx] = -P[I.hx] * 0.7; P[I.ln] = 0.5 - P[I.ln]; P[I.br] = -P[I.br]; P[I.byw] = -P[I.byw]; } }
        if (this.blend > 0) { const u = clamp((this.animT + (this.anim === 'ride' ? 0 : 0)) / this.blend, 0, 1); if (u < 1 && !first) { const f = this.Pf, w = u * u * (3 - 2 * u); for (let j = 0; j < NP; j++) P[j] = f[j] + (P[j] - f[j]) * w; } else if (u < 1 && first) { const f = this.Pf; for (let j = 0; j < NP; j++) P[j] = f[j] + (P[j] - f[j]) * 0.45; } else this.blend = 0; }
        const st = R.state, sy = this.sync || (this.kind === 'boss' && st && st.enemy && st.enemy.synced && R.hero !== this ? R.hero : null);
        if (sy && sy.P && this.anim === 'ride' && sy.anim === 'ride' && sy.drawn === this.drawn) P.set(sy.P);   // 無風：ナギと同じ姿勢（鏡像は setFacing が作る）
        else { const md = this.spec.mod; if (md) for (const n in md) P[I[n]] += md[n]; }
        if (d.draw !== undefined && !this.drawn && k >= d.draw) this.setDrawn(true);
        if (d.brk !== undefined && !this.broken && k >= d.brk) this.breakBoard();
        this.solve(P); this.doSmear();
        this.keyEx = key.ex;
        if (this._ev) { const inf = this._evI || (this._evI = {}); inf.anim = this.anim; inf.k = k; inf.index = this.ki; inf.step = !!this.keyStep; inf.smear = this.smear.visible; if (this.keyNew) this.fire('key', inf); this.fire('pose', inf); } this.keyNew = false;
      }
      const ex = this.exprLock || this.keyEx || d.ex || (this.hero ? (this.drawn ? 'determined' : 'neutral') : (this.spec.expr || 'neutral')); if (ex !== this.expr) { this.expr = ex; this.faceDirty = true; }
      // ここから下は毎フレーム（コマ打ちしない）
      const kc = d.loop ? 0 : Math.min(1, this.animT / this.animDur);
      if (d.mv) d.mv(this, kc);
      if (d.slide && kc > 0.3 && dt > 0) { this.slide = Math.min(16, this.slide + dt * 22); this.mv.position.z += this.slide * dt; }
      this.mv.position.y += 0; this.rig.position.y = 0.004 * Math.sin(this.t * 31) * (this.broken ? 0 : 1); this.rig.rotation.z = 0.012 * Math.sin(this.t * 2.1 + (this.spec.phase || 0));
      if (this.broken && dt > 0) this.halves.forEach((h) => { const u = h.userData; u.v.y -= 9 * dt; h.position.addScaledVector(u.v, dt); if (h.position.y < -0.05) { h.position.y = -0.05; u.v.y = Math.abs(u.v.y) * 0.4; u.w.multiplyScalar(0.6); u.v.x *= 0.7; } h.rotation.x += u.w.x * dt; h.rotation.y += u.w.y * dt; h.rotation.z += u.w.z * dt; if (!d.slide) { u.v.z += 12 * dt * 0.5; } });
      // まばたきと視線
      if (dt > 0) { this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 0.11; this.blinkT = 1.8 + Math.random() * 3.2; } if (this.blink > 0) { this.blink -= dt; if (this.blink <= 0) this.faceDirty = true; else if (!this.blinkOn) this.faceDirty = true; } }
      let look = 0; if (this.lookTarget) { _t1.copy(this.lookTarget); this.head.worldToLocal(_t1); look = _t1.z > 0.25 * Math.abs(_t1.x) + 0.1 ? -1 : _t1.z < -0.25 * Math.abs(_t1.x) - 0.1 ? 1 : 0; } if (look !== this.look) { this.look = look; this.faceDirty = true; }
      if (this.faceQ && this.faceQ.length) { const q = this.faceQ.pop(), ft = this.faceTex(q[0], q[1], q[2]), rn = R.gfx.renderer; if (rn && rn.initTexture && !ft._sent) { ft._sent = true; rn.initTexture(ft); } }   // 顔の絵の先作り：1コマに1枚
      if (this.faceDirty) { this.faceDirty = false; this.blinkOn = this.blink > 0; this.mFace.uniforms.uMap.value = this.faceTex(this.expr, this.blinkOn, this.look); }
      this.edge.visible = this.drawn && (this.edgeOn || (this.hero && R.state && R.state.gap > 0));
      if (this.tick) this.tick(dt);
      this.root.updateMatrixWorld(true);
      // 予兆の光：予兆のあいだ得物が珊瑚に縁どられ、刃先に四芒星。出はじめの2コマは白く大きく（キラッ）、あとはコマごとに明滅（12fps）
      this.tell = d.tell || null;
      if (this.glow) { const on = !!this.tell && this.drawn && this.tellFx !== false, hq = Math.floor(this.animT / hold + 1e-6); this.glow.visible = on; this.star.visible = on && !!G.camera && this.tell === 'slash';   // 四芒星は横斬りだけ（突き＝水平の線、足払い＝路面の弧は fx_ribbon.js が描く。docs/70 §6-3）
        if (on) { const gl = this.t < (this.glintUntil || 0), first = hq < 2 || gl, alt = hq % 2;   /* glint：着弾の直前にもう一度白く大きく（「いつ」の印） */ this.glowMat.color.set(first ? '#ffffff' : alt ? '#ff8a6e' : TELLC); const gk = first ? 1.5 : alt ? 1.18 : 1; this.glow.scale.set(gk, 1, gk);
          if (this.star.visible) { const sz = (gl ? 0.7 : first ? 0.62 - 0.12 * hq : alt ? 0.3 : 0.36) * (this.spec.scale || 1), mx = 1.05 / (this.spec.scale || 1); _t1.copy(this.tipLocal); if (_t1.y > mx) _t1.multiplyScalar(mx / _t1.y); this.weapon.localToWorld(_t1); _q.copy(G.camera.quaternion).multiply(_q2.setFromAxisAngle(AZ, gl ? 0.39 : first ? 0.4 * hq : alt ? 0.39 : 0)); _m.compose(_t1, _q, _t2.set(sz, sz, sz)); this.star.matrix.copy(_m2.copy(this.root.matrixWorld).invert()).multiply(_m); this.star.matrixWorld.copy(_m); } } }
      if (dt > 0 || !this.S.has) this.S.step(dt); if (this.S.geo) this.S.build();
      if (ownLv && G.camera) SH.uLv.value.copy(G.LIGHT).transformDirection(G.camera.matrixWorldInverse);
    }
    tip(out) { out = out || V3(); out.copy(this.tipLocal); this.weapon.localToWorld(out); return out; }
    // v002：効果（FXR/FXS）用の取っ手。すべて世界座標。直前の update() の姿勢を返す
    weaponHandWorld(out) { out = out || V3(); out.set(0, 0, 0); this.weapon.localToWorld(out); return out; }   // 得物を握る手（握りの中心）
    bladeBaseWorld(out) { out = out || V3(); out.set(0, 0.15, 0); this.weapon.localToWorld(out); return out; }   // 刃の根元（鍔のすぐ先）
    torsoWorld(out) { out = out || V3(); out.set(0, 0.12, 0); this.chest_.localToWorld(out); return out; }   // 胴の中心（みぞおち）
    socket(name) { return { weapon: this.weapon, hand: this.handR, handL: this.handL, chest: this.chest_, head: this.head, pelvis: this.pelvis, board: this.board, root: this.root, cat: this.cat || null }[name] || null; }   // 効果を子として付ける先（weapon の +y が刃先の向き、刃先は (0, wLen, 0) 付近）
    on(type, fn) { const e = this._ev || (this._ev = {}); (e[type] = e[type] || []).push(fn); return () => { const a = e[type], i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); }; }   // 'anim'（play の瞬間）／'key'（キーポーズの切替。step＝振り抜きなどの1コマ）／'pose'（コマ打ちの更新ごと）。fn(rider, info)。戻り値で解除
    fire(type, info) { const a = this._ev && this._ev[type]; if (a) for (let i = 0; i < a.length; i++) { try { a[i](this, info); } catch (err) { console.error('[char] on:' + type, err); } } }
    chest(out) { out = out || V3(); out.set(0, 0.22, 0); this.chest_.localToWorld(out); return out; }
    headPos(out) { out = out || V3(); out.set(0, 0, 0); this.head.localToWorld(out); return out; }
    trailAnchor(out) { out = out || V3(); out.set(0.0, 0.1, this.spec.board.len * 0.48); this.board.localToWorld(out); return out; }
    dispose() { this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.mats.forEach((m) => m.dispose()); this.palTex.tex.dispose(); if (this.artTex) this.artTex.dispose(); Object.values(this.faceCv).forEach((t) => { t.dispose(); if (t.image) t.image.width = t.image.height = 0; }); this.faceCv = {}; }
  }
  // chest はグループ名と契約のメソッド名が重なるので、グループは chest_ に持つ
  Ch.Rider = Rider;

  // ───────────────────────── (7) 人物の仕様 ─────────────────────────
  
  const kanji = (x, t, cx, cy, size, col, rot) => { x.save(); x.translate(cx, cy); x.rotate(rot || 0); x.font = '900 ' + size + 'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(t, 0, 0); x.restore(); };
  // 髪の房を足す道具（顔の座標）
  function lock(ctx, o) { return ctx.r.S.add(Object.assign({ joint: ctx.r.hf, K: 4, thk: 0.34, grav: 5, wind: 3, damp: 0.86, ref: V3(1, 0, 0), uv: ctx.c(o.hex), stiff: (i, f) => (i === 1 ? 0.6 : 0.34 - 0.2 * f), tip: 0.012 }, o)); }

  // ── ナギ ──
  const NAGI = { kind: 'nagi', hero: true, scale: 1, expr: 'neutral', soleK: 1.5, shoeK: 1.08,
    pal: { skin: '#fbd9c2', hair: '#2a2c6c', top: '#2f3fa0', sleeve: '#ffffff', tee: '#fbf7ee', bottom: '#1f2150', shoe: '#fbfbfb', shoe2: '#2f3fa0', sole: YEL, acc: YEL, deck: '#20224f', wheel: YEL, sock: '#262a66' },
    face: { skin: '#fbd9c2', ew: 54, eh: 58, iw: 0.62, ih: 0.88, iris: ['#1c2a86', '#3f78e8', '#8fe3ff', 'rgba(255,214,60,0.95)'], pupil: '#121a55', lash: '#1b1c4a', lw: 13, brow: '#2a2c6c', bw: 10, line: '#d79a86', blush: 'rgba(255,140,130,0.42)', blush2: 'rgba(240,96,110,0.6)', hl: 1, crease: true,
      over: (c) => { c.save(); c.translate(256 + 124, 290 + 96); c.rotate(-0.28); c.fillStyle = '#fffaf0'; c.strokeStyle = '#d79a86'; c.lineWidth = 3; c.beginPath(); c.rect(-27, -11, 54, 22); c.fill(); c.stroke(); c.fillStyle = '#f1dfc8'; c.fillRect(-9, -11, 18, 22); c.restore(); } },
    torso: { tee: '#fbf7ee', jacket: '#2f3fa0', open: 0.3, crop: 0.1, puff: 1.04, rib: '#262f80' },
    arm: { R: { sleeve: '#ffffff', seam: YEL, cuff: '#e4e7f5', puff: 1.06 }, L: { rolled: true, wrist: '#1b1c4a', puff: 1.06, band: '#fbf7ee' } },
    leg: { L: { thighSock: '#262a66', stripe: '#fbf7ee', pocket: '#1f2150', short: 0.19 }, R: { sock: '#fbf7ee', stripe: '#2f3fa0', band: '#fffaf0', pocket: '#1f2150', short: 0.19 } },
    weapon: { type: 'katana', len: 0.98, curve: 0.04, blade: '#eaf7ff', back: '#b9c9ef', tsuba: YEL, grip: '#262a66', wid: 0.02 },
    board: { len: 0.84, wid: 0.215, edge: '#f4ead6' },
    art: (x, P) => {   // 板の上面（滑り止め＋黄の稲妻）、下面（黄地に「凪」と猫）
      x.fillStyle = '#1b1c4a'; x.fillRect(0, 0, 128, 512); x.fillStyle = YEL; x.beginPath(); x.moveTo(20, 150); x.lineTo(108, 110); x.lineTo(108, 150); x.lineTo(20, 190); x.fill(); x.beginPath(); x.moveTo(20, 215); x.lineTo(108, 175); x.lineTo(108, 190); x.lineTo(20, 230); x.fill(); kanji(x, '凪', 64, 330, 70, '#fbf7ee', PI / 2);
      x.fillStyle = YEL; x.fillRect(128, 0, 128, 512); x.fillStyle = '#1b1c4a'; x.fillRect(128, 0, 128, 70); x.fillRect(128, 442, 128, 70); x.fillStyle = '#fbf7ee'; x.fillRect(128, 70, 128, 12); x.fillRect(128, 430, 128, 12);
      x.fillStyle = '#1b1c4a'; x.beginPath(); x.ellipse(192, 270, 40, 34, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(156, 258); x.lineTo(160, 214); x.lineTo(186, 240); x.fill(); x.beginPath(); x.moveTo(228, 258); x.lineTo(224, 214); x.lineTo(198, 240); x.fill(); x.fillStyle = YEL; x.beginPath(); x.ellipse(177, 268, 8, 11, 0, 0, 7); x.ellipse(207, 268, 8, 11, 0, 0, 7); x.fill(); kanji(x, '鈍', 192, 150, 54, '#1b1c4a', PI / 2);
      // 鞄の背板：黄地に墨の「鈍」、それを白い一太刀が斜めに断つ（題字と同じ文法。200px に縮めても黄の四角＋斜線で読める）
      x.fillStyle = '#1b1c4a'; x.fillRect(256, 0, 256, 256); x.fillStyle = YEL; x.fillRect(266, 10, 236, 236); kanji(x, '鈍', 384, 136, 190, '#1b1c4a', -0.06);
      x.save(); x.translate(384, 128); x.rotate(-0.62); x.fillStyle = '#1b1c4a'; x.fillRect(-200, -17, 400, 34); x.fillStyle = '#ffffff'; x.fillRect(-200, -9, 400, 18); x.restore();
      x.strokeStyle = '#1b1c4a'; x.lineWidth = 10; x.strokeRect(261, 5, 246, 246);
    },
    extra: (ctx) => {
      const { r, add, hair, c, P, grp } = ctx, H = P.hair;
      // 髪：後ろへ傾けた殻＋前髪の房＋横の房＋高いポニーテール（すべて房はばね）
      hair(X(shell(1.075, 0.0, 0.5, 0.004), { p: [0, 0.006, -0.004] }), H);
      hair(X(ball(0.107, 0.104, 0.1, 14, 10), { p: [0, -0.012, -0.032] }), H);
      const A0 = [0, 0.118, -0.082]; hair(X(ball(0.04, 0.04, 0.04, 10, 8), { p: A0 }), H);
      hair(X(ball(0.04, 0.022, 0.012, 8, 6), { p: [0.045, A0[1] + 0.016, A0[2] - 0.006], r: [0, 0.3, 0.6] }), YEL); hair(X(ball(0.04, 0.022, 0.012, 8, 6), { p: [-0.045, A0[1] + 0.016, A0[2] - 0.006], r: [0, -0.3, -0.6] }), YEL); hair(X(ball(0.02, 0.022, 0.02, 6, 5), { p: [0, A0[1] + 0.006, A0[2] - 0.012] }), YEL);
      // 前髪（M字、右へ流す）
      [[-0.086, 0.074, 0.046, -0.104, -0.012, 0.062, 0.062], [-0.052, 0.092, 0.074, -0.068, 0.026, 0.1, 0.07], [-0.014, 0.098, 0.086, -0.03, 0.004, 0.113, 0.07], [0.026, 0.096, 0.082, 0.026, 0.03, 0.112, 0.07], [0.06, 0.088, 0.068, 0.07, 0.022, 0.097, 0.066], [0.088, 0.07, 0.042, 0.104, -0.02, 0.06, 0.058]].forEach((b, i) => {
        const mx = (b[0] + b[3]) / 2 * 1.08, mz = (b[2] + b[5]) / 2 + 0.024; lock(ctx, { hex: H, rest: bez([b[0], b[1], b[2]], [mx, (b[1] + b[4]) / 2 + 0.012, mz], [b[3], b[4], b[5]], 4), w: (s) => b[6] * (1 - s * s * 0.92), ref: V3(Math.cos(b[0] * 9), 0, -Math.sin(b[0] * 9)), stiff: (j) => (j === 1 ? 0.7 : 0.45), wind: 1.5 }); });
      // 横の房（顎まで）
      [-1, 1].forEach((s) => lock(ctx, { hex: H, rest: bez([s * 0.1, 0.05, 0.02], [s * 0.116, -0.05, 0.035], [s * 0.104, s > 0 ? -0.14 : -0.19, 0.03], 5), w: (t) => 0.052 * (1 - t * 0.85), ref: V3(0, 0, 1), thk: 0.5, stiff: (i, f) => (i === 1 ? 0.6 : 0.2 - 0.14 * f), wind: 5, grav: 7 }));
      // あほ毛
      lock(ctx, { hex: H, rest: bez([0.012, 0.116, 0.02], [0.0, 0.18, 0.05], [-0.05, 0.176, 0.085], 4), w: (t) => 0.02 * (1 - t * 0.9), thk: 0.6, stiff: () => 0.3, wind: 4 });
      // ポニーテール：5本の房
      for (let j = 0; j < 3; j++) { const an = j * PI + 0.4, main = j === 0, ox = main ? 0 : Math.cos(an) * 0.03, oy = main ? 0 : Math.sin(an) * 0.026, n = 8, seg = main ? 0.088 : 0.066 + (j % 3) * 0.012, rest = []; let px = A0[0] + ox, py = A0[1] + oy + 0.01, pz = A0[2] - 0.02;
        for (let i = 0; i < n; i++) { rest.push(V3(px, py, pz)); const f = i / (n - 1), dx = ox * 1.0, dy = lerp(0.55, -1, Math.min(1, f * 1.5)) + oy * 3, dz = lerp(-0.9, -0.3, f), l = Math.hypot(dx, dy, dz); px += dx / l * seg; py += dy / l * seg; pz += dz / l * seg; }
        lock(ctx, { hex: H, K: 6, rest, w: (s) => (main ? 0.15 : 0.085) * Math.pow(1 - s, 0.6) * (0.5 + 0.5 * Math.min(1, s * 4)) + 0.004, thk: main ? 0.8 : 0.7, stiff: (i) => (i === 1 ? 0.55 : i === 2 ? 0.16 : 0.012), wind: 5 + j * 1.5, windX: -13, grav: 5, damp: 0.9, flut: [4, 7, 9 + j, 0.9], wave: [0.045, 10, 0.8, 0.9], tip: 0.04 }); }
      // リボンの垂れ
      [-1, 1].forEach((s) => lock(ctx, { hex: YEL, rest: bez([s * 0.02, A0[1], A0[2] - 0.02], [s * 0.05, A0[1] - 0.04, A0[2] - 0.05], [s * 0.06, A0[1] - 0.11, A0[2] - 0.06], 4), w: () => 0.03, thk: 0.2, stiff: (i) => (i === 1 ? 0.5 : 0.02), wind: 8, windX: -12, grav: 3, damp: 0.9, flut: [4, 6, 13, 1.2], wave: [0.03, 15, 1.2, 0.9], tip: 0.0 }));
      // マフラー：首の巻き＋結び目＋長い2本（ばねの帯、縞つき）
      add('chest', X(loft(sm([[0.33, 0.066, 0.084], [0.356, 0.104, 0.118], [0.39, 0.112, 0.124], [0.42, 0.098, 0.108], [0.44, 0.06, 0.07]], 2), 16), { p: [0.006, 0, 0], r: [0, 0, 0.1] }), YEL);
      add('chest', X(ball(0.05, 0.045, 0.05, 8, 6), { p: [-0.09, 0.39, -0.07] }), YEL);
      const st = r.palTex.strip(0, [YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, YEL, '#1b1c4a', YEL, '#1b1c4a', YEL]);
      const tail = (n, seg, w0, off) => { const rest = []; for (let i = 0; i < n; i++) rest.push(V3(-0.1 - i * seg * 0.8, 0.39 + off + i * seg * 0.18, -0.08 - i * seg * 0.57)); return r.S.add({ joint: r.chest_, K: 4, rest, w: (s) => w0 * (0.8 + 0.2 * Math.min(1, s * 4)) * (1 + 0.45 * s), thk: 0.07, uv: st, refW: V3(0, 1, 0), stiff: (i) => (i === 1 ? 0.35 : 0), wind: 7, grav: -5 - off * 60, damp: 0.9, flut: [4, 11, 6, 0.5], wave: [0.15, 8, 0.46, 1], twist: 0.4, windX: -20, nb: 0.75, tip: 0 }); };
      tail(15, 0.094, 0.128, 0.01); tail(10, 0.085, 0.105, -0.02);
      // 上着の裾（ばねの垂れ：後ろ2・横2）
      [[PI - 0.42, 4, 0.21], [PI + 0.42, 4, 0.21], [PI / 2 + 0.25, 3, 0.15], [-PI / 2 - 0.25, 3, 0.15], [PI, 3, 0.16]].forEach(([a, n, w]) => { const ca = Math.cos(a), sa = Math.sin(a), rest = []; for (let i = 0; i < n; i++) rest.push(V3(ca * (0.128 + i * 0.012) - 0.004, 0.1 - i * 0.075, sa * (0.166 + i * 0.014)));
        r.S.add({ joint: r.chest_, K: 4, rest, w: (s) => w * (1 - 0.25 * s), thk: 0.1, uv: c(a === PI ? '#262f80' : '#2f3fa0'), ref: V3(-sa, 0, ca), stiff: (i) => (i === 1 ? 0.5 : 0.07), wind: 9, grav: 9, damp: 0.9, flut: [8, 5, 12, 1.1], tip: 0 }); });
      // 背負い（運び屋の鞄）とヨル
      add('chest', loft(rc([[0.07, 0.058, 0.104, -0.18, 0, 5], [0.11, 0.074, 0.122, -0.186, 0, 5], [0.29, 0.074, 0.122, -0.186, 0, 5], [0.33, 0.058, 0.104, -0.18, 0, 5]], 0.35, 0.3), 14), '#f1e7d2');
      add('chest', X(loft(rc([[0.285, 0.078, 0.126, -0.186, 0, 5], [0.325, 0.078, 0.126, -0.186, 0, 5]], 0.2, 0.2), 14), {}), '#2f3fa0');
      { const bx = -0.2615, y0 = 0.085, y1 = 0.285, hw = 0.105, pg = (flip) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([bx, y0, -hw, bx, y0, hw, bx, y1, hw, bx, y1, -hw], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([-1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute(flip ? [1, 0.5, 0.5, 0.5, 0.5, 1, 1, 1] : [0.5, 0.5, 1, 0.5, 1, 1, 0.5, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
        const mEmb = texMat(r.artTex, { brush: 0, litX: 0.5 }); r.mats.push(mEmb);   // 紋は陰を付けない（信号の黄。背中が陰でも夜でも同じ色で読める）
        r.emb = [new T.Mesh(pg(false), mEmb), new T.Mesh(pg(true), mEmb)]; r.emb[1].visible = false; r.chest_.add(r.emb[0], r.emb[1]); }   // 背の紋（鏡像でも字が読める向きの2枚。setFacing が切り替える）
      [-1, 1].forEach((s) => add('chest', X(limb([[0, 0.016, 0.022, 0, 0, 3], [0.3, 0.016, 0.022, 0, 0, 3]], 6), { p: [0.02, 0.12, s * 0.1], r: [0, 0, 0.42] }), '#1f2150'));
      const cat = r.cat = grp(r.chest_); cat.position.set(-0.215, 0.405, 0.055); cat.scale.setScalar(1.4); const BK = '#17172f', cg = [];
      cg.push(paint(ball(0.058, 0.05, 0.06, 12, 9), c(BK))); cg.push(paint(X(ball(0.03, 0.022, 0.04, 8, 6), { p: [0.04, -0.016, 0] }), c(BK)));
      [-1, 1].forEach((s) => { cg.push(paint(X(ball(0.005, 0.017, 0.0145, 8, 6), { p: [0.05, 0.008, s * 0.024], r: [0, -s * 0.35, 0] }), c(YEL, true))); cg.push(paint(X(ball(0.004, 0.0145, 0.004, 6, 5), { p: [0.0535, 0.008, s * 0.0255], r: [0, -s * 0.35, 0] }), c('#17172f', true))); });
      cg.push(paint(X(ball(0.006, 0.005, 0.008, 6, 4), { p: [0.066, -0.012, 0] }), c('#f59aa0', true)));
      cat.add(inked(merge(cg), ctx.mPal, 'thin')); r.ears = [];
      [-1, 1].forEach((s) => { const e = grp(cat); e.position.set(-0.004, 0.036, s * 0.034); const eg = merge([paint(loft([[0, 0.014, 0.024, 0, 0, 2], [0.03, 0.008, 0.013, 0, 0, 2], [0.052, 0.001, 0.001, 0, 0, 2]], 8), c(BK)), paint(X(loft([[0.004, 0.004, 0.014, 0, 0, 2], [0.026, 0.003, 0.007, 0, 0, 2], [0.04, 0.0005, 0.0005, 0, 0, 2]], 6), { p: [0.011, 0, 0] }), c('#f59aa0'))]); e.add(inked(eg, ctx.mPal, 'thin')); e.rotation.x = s * 0.28; e.userData = { s, f: 0, t: 1 + Math.random() * 3 }; r.ears.push(e); });
      [-1, 1].forEach((s) => add('chest', X(ball(0.02, 0.016, 0.018, 6, 5), { p: [-0.15, 0.345, 0.055 + s * 0.045] }), BK));
      // ヨルの尻尾（鞄の横から出て、ゆっくり振る）
      r.S.add({ joint: r.chest_, K: 6, rest: bez([-0.23, 0.16, 0.13], [-0.4, 0.16, 0.27], [-0.31, 0.5, 0.31], 8), w: (s) => 0.042 - 0.01 * s, thk: 1, uv: c(BK), ref: V3(0, 0, 1), stiff: () => 0.3, wind: 2, grav: 0, damp: 0.85, tip: 0.016,
        sway: (t, s, o) => { const a = Math.sin(t * 2.3) * 0.11 + Math.sin(t * 5.1) * 0.03; o.z += a * s * s * 1.2; o.x += Math.cos(t * 1.7) * 0.05 * s * s; o.y += Math.sin(t * 2.3 + 1) * 0.02 * s; } });
      // 腰の後ろの鞘（柄は右手側）
      const sq = [0.5, 0.35, -0.3]; add('pelvis', X(limb([[-0.42, 0.016, 0.022, 0, 0, 2], [0.2, 0.019, 0.026, 0, 0, 2]], 8), { p: [-0.125, 0.0, 0.03], r: [PI / 2 - 0.34, 0, 0.12] }), '#1b1c4a');
      add('pelvis', X(limb([[0.06, 0.022, 0.03, 0, 0, 2], [0.1, 0.022, 0.03, 0, 0, 2]], 8, { k0: 0.2, k1: 0.2 }), { p: [-0.125, 0.0, 0.03], r: [PI / 2 - 0.34, 0, 0.12] }), YEL);
      const hg = []; hg.push(paint(limb([[0.2, 0.015, 0.02, 0, 0, 2], [0.42, 0.014, 0.018, 0, 0, 2]], 8), c('#262a66'))); hg.push(paint(X(loft(rc([[-0.007, 0.036, 0.046, 0, 0, 2], [0.007, 0.036, 0.046, 0, 0, 2]], 0.12, 0.12), 12), { p: [0, 0.215, 0] }), c(YEL))); hg.push(paint(X(ball(0.018, 0.012, 0.022, 8, 5), { p: [0, 0.43, 0] }), c(YEL)));
      ctx.parts.hilt = [X(merge(hg), { p: [-0.125, 0.0, 0.03], r: [PI / 2 - 0.34, 0, 0.12] })]; void sq;
      // ヨル：耳がぴくっと動く、敵（いなければカメラ）を目で追う、たまにまばたき
      r.catYaw = 0; r.catPitch = 0;
      r.tick = (dt) => {
        const en = R.enemy && R.enemy !== r && R.enemy.root.parent && R.enemy.root.visible ? R.enemy : null; r.catGl = (r.catGl === undefined ? 2.5 : r.catGl) - dt; if (r.catGl < -1.2) r.catGl = 3 + Math.random() * 3; r.catBack = !en || (r.catGl < 0 && !en.tell && r.anim === 'ride');
        const tg = !r.catBack ? en.headPos(_t1) : (G.camera ? _t1.copy(G.camera.position) : null); let yaw = 0.4 * Math.sin(r.t * 0.7), pit = 0;
        if (tg) { r.chest_.worldToLocal(tg); tg.sub(cat.position); yaw = clamp(Math.atan2(-tg.z, tg.x), -2.6, 2.6); pit = clamp(Math.atan2(tg.y, Math.hypot(tg.x, tg.z)), -0.5, 0.6); }
        const k = 1 - Math.exp(-dt * 7); r.catYaw += (yaw - r.catYaw) * k; r.catPitch += (pit - r.catPitch) * k; cat.rotation.set(0.1 * Math.sin(r.t * 1.3), r.catYaw, r.catPitch, 'YXZ'); cat.position.y = 0.405 + 0.006 * Math.sin(r.t * 2.2);
        r.ears.forEach((e) => { const u = e.userData; u.t -= dt; if (u.t < 0) { u.t = 1.2 + Math.random() * 3.5; u.f = 1; } u.f = Math.max(0, u.f - dt * 6); e.rotation.x = u.s * (0.28 + 0.5 * Math.sin(u.f * PI) * (u.f > 0 ? 1 : 0)); e.rotation.z = -0.25 * Math.sin(u.f * PI * 2); });
      };
    } };

  // ── 敵の共通部品 ──
  const eface = (o) => Object.assign({ skin: '#eec3a0', ew: 50, eh: 30, iw: 0.5, ih: 0.9, iris: ['#2a1a1a', '#5a2a22', '#a84a30'], pupil: '#1a0d0d', lash: '#1b1c4a', lw: 11, brow: '#1b1c4a', bw: 13, line: '#b88468', hl: 0.6, slant: 0.14, mouth: '#5a2330' }, o);
  const tails = (ctx, hex, list, o) => list.forEach(([a, n, w, seg]) => { const r = ctx.r, ca = Math.cos(a), sa = Math.sin(a), rest = [], y0 = (o && o.y0) || 0.09, bk = ctx.bk; for (let i = 0; i < n; i++) rest.push(V3(ca * (0.13 * bk + i * 0.012) - 0.004, y0 - i * (seg || 0.08), sa * (0.168 * bk + i * 0.014)));
    r.S.add(Object.assign({ joint: r.chest_, K: 4, rest, w: (s) => w * (1 - 0.2 * s), thk: 0.1, uv: ctx.c(hex), ref: V3(-sa, 0, ca), stiff: (i) => (i === 1 ? 0.5 : 0.05), wind: 10, grav: 9, damp: 0.9, flut: [10, 6, 12, 1.1], tip: 0 }, o || {})); });
  const emblemBase = (x, bg, fg) => { x.fillStyle = bg; x.fillRect(256, 0, 256, 256); x.fillStyle = fg; };
  const deckArt = (x, a, b, mark) => { x.fillStyle = a; x.fillRect(0, 0, 128, 512); x.fillStyle = b; x.fillRect(128, 0, 128, 512); x.fillStyle = b; x.fillRect(0, 236, 128, 40); x.fillStyle = a; x.fillRect(128, 60, 128, 24); x.fillRect(128, 428, 128, 24); if (mark) mark(x); };

  // 定速会（雑兵）：珊瑚赤、丸い体、半帽とマスク、太い棒。背は速度標識「40」
  const TEISOKU = (big) => ({ kind: big ? 'brute' : 'grunt', scale: big ? 1.28 : 1.02, bulk: big ? 1.5 : 1.3, limb: big ? 1.4 : 1.22, headK: big ? 0.92 : 1, shoeK: 1.15, expr: 'determined', phase: 0.7, mod: { hy: -0.03, ln: 0.05 },
    pal: { skin: '#eec3a0', top: '#ef6a55', tee: '#fbf1e2', bottom: big ? '#3a2630' : '#4a3038', shoe: '#2c1f2a', sole: '#fbf1e2', acc: '#fbf1e2', deck: '#ef6a55', wheel: '#fbf1e2', belt: '#fbf1e2' },
    face: eface({ under: (c) => { c.fillStyle = '#fbf1e2'; c.beginPath(); c.moveTo(0, 372); c.quadraticCurveTo(256, 340, 512, 372); c.lineTo(512, 512); c.lineTo(0, 512); c.fill(); c.strokeStyle = '#1b1c4a'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 372); c.quadraticCurveTo(256, 340, 512, 372); c.stroke(); c.strokeStyle = '#ef6a55'; c.lineWidth = 10; c.beginPath(); c.moveTo(210, 440); c.lineTo(302, 400); c.moveTo(210, 400); c.lineTo(302, 440); c.stroke(); }, fixMouth: 'none', ey: 284 }),
    torso: { tee: '#fbf1e2', jacket: '#ef6a55', puff: 1.08, crop: 0.02, rib: '#fbf1e2' },
    arm: { R: { puff: 1.2, cuff: '#fbf1e2', glove: '#2c1f2a' }, L: { puff: 1.2, cuff: '#fbf1e2', glove: '#2c1f2a', fist: true } },
    leg: { pants: big ? '#3a2630' : '#4a3038' },
    weapon: big ? { type: 'bat', len: 1.25, blade: '#3a2630', tsuba: '#fbf1e2', grip: '#fbf1e2' } : { type: 'bat', len: 0.95, blade: '#a8674a', tsuba: '#fbf1e2', grip: '#2c1f2a' }, smear: '#ffd9c8',
    board: { len: 0.86, wid: 0.25, edge: '#ef6a55', wheel: 0.04 }, emblem: true,
    art: (x) => { deckArt(x, '#3a2630', '#ef6a55', () => { x.fillStyle = '#fbf1e2'; x.beginPath(); x.arc(192, 256, 44, 0, 7); x.fill(); x.fillStyle = '#ef6a55'; x.beginPath(); x.arc(192, 256, 30, 0, 7); x.fill(); });
      emblemBase(x, '#ef6a55', '#fbf1e2'); x.beginPath(); x.arc(384, 128, 104, 0, 7); x.fill(); x.fillStyle = '#1b1c4a'; x.beginPath(); x.arc(384, 128, 88, 0, 7); x.fill(); x.fillStyle = '#fbf1e2'; x.beginPath(); x.arc(384, 128, 70, 0, 7); x.fill(); x.font = '900 92px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1b1c4a'; x.fillText('40', 384, 134); },
    extra: (ctx) => { const { hair, add, r, c } = ctx;
      hair(X(shell(1.13, 0.0, 0.3, 0.006), { p: [0, 0.004, -0.004] }), '#ef6a55'); hair(X(shell(1.15, 0.085, 0.3, 0.007), { p: [0, 0.006, -0.004] }), '#fbf1e2');
      hair(X(loft(rc([[-0.012, 0.115, 0.07, 0, 0, 2], [0.012, 0.118, 0.075, 0, 0, 2]], 0.2, 0.2), 12), { p: [0, 0.04, 0.085], r: [0.25, 0, 0] }), '#3a2630');
      [-1, 1].forEach((s) => hair(X(ball(0.022, 0.034, 0.034, 8, 6), { p: [s * 0.112, 0.0, -0.005] }), '#3a2630'));
      add('chest', X(loft(sm([[0.33, 0.07, 0.09], [0.36, 0.105, 0.125], [0.4, 0.09, 0.105], [0.42, 0.05, 0.06]], 2), 14), {}), '#fbf1e2');
      // 鉢巻きの尾（ばね）
      [0.012, -0.012].forEach((o, i) => r.S.add({ joint: r.hf, K: 4, rest: bez([o, 0.06, -0.11], [o * 3, 0.04, -0.2], [o * 5, -0.02 - i * 0.03, -0.34 - i * 0.06], 5), w: () => 0.04, thk: 0.2, uv: c('#fbf1e2'), ref: V3(1, 0, 0), stiff: (j) => (j === 1 ? 0.5 : 0.01), wind: 18, grav: 5, damp: 0.93, flut: [16, 12, 12, 1.1], tip: 0 }));
      tails(ctx, '#ef6a55', [[PI - 0.5, 3, 0.2], [PI + 0.5, 3, 0.2]], { y0: 0.02 });
    } });

  // 猫足（手練）：青緑、細身、猫耳のフード、細く長い直刀。背は肉球
  const NEKOASHI = { kind: 'ranger', keep: 0.72, rimO: [0.6, 1, 0.92, 0.9], scale: 1.06, bulk: 0.86, limb: 0.84, expr: 'neutral', phase: 1.3, mod: { hy: 0.02, ln: -0.04, sd: 0.04 },
    pal: { skin: '#f0cdb0', top: '#17bba9', tee: '#12333a', bottom: '#12333a', shoe: '#12333a', sole: '#7ff0dc', acc: '#7ff0dc', deck: '#12333a', wheel: '#7ff0dc', belt: '#7ff0dc' },
    face: eface({ ew: 52, eh: 30, iw: 0.46, iris: ['#0a3a3a', '#19b39f', '#b8fff0'], pupil: '#062222', slant: 0.2, hl: 0.5, brow: '#12333a', bw: 8, under: (c) => { c.fillStyle = 'rgba(18,51,58,0.55)'; c.fillRect(0, 0, 512, 250); c.fillStyle = '#12333a'; c.beginPath(); c.moveTo(0, 388); c.lineTo(256, 372); c.lineTo(512, 388); c.lineTo(512, 512); c.lineTo(0, 512); c.fill(); }, fixMouth: 'none' }),
    torso: { tee: '#12333a', jacket: '#17bba9', puff: 0.98, crop: 0.0, rib: '#12333a' },
    arm: { R: { puff: 0.92, cuff: '#12333a', glove: '#12333a' }, L: { puff: 0.92, cuff: '#12333a', glove: '#12333a' } },
    leg: { pants: '#12333a', L: { pants: '#12333a', pad: '#17bba9' }, R: { pants: '#12333a', pad: '#17bba9' } },
    weapon: { type: 'katana', len: 1.12, curve: 0.0, blade: '#d8fff6', tsuba: '#7ff0dc', grip: '#12333a', wid: 0.013, sq: 4 }, smear: '#c8fff4',
    board: { len: 0.92, wid: 0.18, edge: '#17bba9', wheel: 0.03 }, emblem: true,
    art: (x) => { deckArt(x, '#12333a', '#17bba9'); emblemBase(x, '#17bba9', '#12333a'); x.beginPath(); x.ellipse(384, 156, 56, 46, 0, 0, 7); x.fill(); [[-62, -34, 22], [-22, -70, 24], [22, -70, 24], [62, -34, 22]].forEach(([dx, dy, rr]) => { x.beginPath(); x.ellipse(384 + dx, 140 + dy, rr * 0.82, rr, dx * 0.006, 0, 7); x.fill(); }); },
    extra: (ctx) => { const { hair, add, r, c } = ctx, TL = '#17bba9';
      hair(X(shell(1.15, -0.012, 0.52, 0.008), { p: [0, 0.01, -0.012] }), TL); hair(X(ball(0.118, 0.11, 0.11, 12, 8), { p: [0, -0.02, -0.04] }), TL);
      [-1, 1].forEach((s) => { hair(X(loft([[0, 0.03, 0.04, 0, 0, 2], [0.05, 0.016, 0.022, 0, 0, 2], [0.085, 0.001, 0.001, 0, 0, 2]], 10), { p: [s * 0.066, 0.1, -0.012], r: [-0.1, 0, -s * 0.32] }), TL); hair(X(loft([[0.008, 0.016, 0.006, 0, 0, 2], [0.045, 0.008, 0.004, 0, 0, 2], [0.066, 0.001, 0.001, 0, 0, 2]], 6), { p: [s * 0.066, 0.1, 0.018], r: [-0.1, 0, -s * 0.32] }), '#12333a'); });
      add('chest', X(loft(sm([[0.31, 0.08, 0.1], [0.35, 0.12, 0.14, -0.02], [0.4, 0.11, 0.125, -0.03], [0.425, 0.06, 0.07, -0.03]], 2), 14), {}), TL);
      tails(ctx, TL, [[PI - 0.7, 6, 0.2, 0.1], [PI + 0.7, 6, 0.2, 0.1], [PI, 5, 0.18, 0.1]], { y0: 0.0, wind: 14, grav: 7, stiff: (i) => (i === 1 ? 0.5 : 0.02), damp: 0.93, flut: [14, 8, 10, 0.9] });
      tails(ctx, TL, [[PI / 2 + 0.2, 3, 0.16], [-PI / 2 - 0.2, 3, 0.16]], { y0: 0.0 });
      // フードの紐／尻尾のような帯
      r.S.add({ joint: r.pelvis, K: 6, rest: bez([-0.1, -0.04, 0], [-0.26, -0.08, 0.05], [-0.34, 0.1, 0.16], 7), w: (s) => 0.03 - 0.006 * s, thk: 1, uv: c('#12333a'), ref: V3(0, 0, 1), stiff: () => 0.2, wind: 3, grav: 0, damp: 0.86, tip: 0.016, sway: (t, s, o) => { o.z += Math.sin(t * 1.9) * 0.14 * s * s; o.y += Math.sin(t * 2.7) * 0.04 * s; } });
    } };

  // 連雀（任意）：黄緑、小柄、大きなゴーグル、短刀。背は三羽の雀
  const RENJAKU = { kind: 'sparrow', scale: 0.84, bulk: 0.95, limb: 0.95, headK: 1.12, expr: 'determined', phase: 2.1, mod: { hy: -0.02, ln: 0.08 },
    pal: { skin: '#f2cdae', hair: '#5a3a22', top: '#b6e03a', tee: '#2c3320', bottom: '#2c3320', shoe: '#fbfbee', sole: '#b6e03a', acc: '#b6e03a', deck: '#b6e03a', wheel: '#fbfbee', belt: '#fbfbee' },
    face: eface({ under: (c) => { c.fillStyle = '#2c3320'; c.fillRect(0, 226, 512, 128); }, over: (c) => { c.strokeStyle = '#5a2330'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(226, 420); c.lineTo(256, 428); c.lineTo(290, 410); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(268, 421); c.lineTo(276, 432); c.lineTo(282, 414); c.fill(); }, fixMouth: 'none' }),
    torso: { tee: '#2c3320', jacket: '#b6e03a', puff: 1.0, crop: 0.06, rib: '#2c3320', open: 0.3 },
    arm: { R: { puff: 1.05, cuff: '#2c3320' }, L: { puff: 1.05, cuff: '#2c3320' } },
    leg: { L: { sock: '#fbfbee', stripe: '#b6e03a', short: 0.24, pocket: '#2c3320' }, R: { sock: '#fbfbee', stripe: '#b6e03a', short: 0.24, pocket: '#2c3320' } },
    weapon: { type: 'katana', len: 0.62, curve: 0.02, blade: '#f6ffd8', tsuba: '#fbfbee', grip: '#2c3320', wid: 0.022 }, smear: '#f0ffc0',
    board: { len: 0.72, wid: 0.2, edge: '#2c3320' }, emblem: true,
    art: (x) => { deckArt(x, '#2c3320', '#b6e03a'); emblemBase(x, '#b6e03a', '#2c3320'); [[330, 90], [420, 120], [366, 180]].forEach(([cx, cy]) => { x.beginPath(); x.ellipse(cx, cy, 34, 22, -0.3, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx + 26, cy - 14); x.lineTo(cx + 52, cy - 16); x.lineTo(cx + 30, cy - 2); x.fill(); x.beginPath(); x.moveTo(cx - 28, cy + 4); x.lineTo(cx - 60, cy + 22); x.lineTo(cx - 20, cy + 16); x.fill(); }); },
    extra: (ctx) => { const { hair, add, r, c, P } = ctx;
      hair(X(shell(1.08, -0.03, 0.4, 0.004), { p: [0, 0.006, -0.006] }), P.hair);
      // ゴーグル：帯と二つのレンズ（陰なしで光る）
      hair(X(loft([[-0.02, 0.112, 0.11, 0, 0, 2], [0.02, 0.113, 0.111, 0, 0, 2]], 16, { capA: false, capB: false }), { p: [0, 0.0, 0] }), '#2c3320');
      [-1, 1].forEach((s) => { hair(X(loft(rc([[0, 0.04, 0.036, 0, 0, 2.6], [0.022, 0.042, 0.038, 0, 0, 2.6]], 0.2, 0.2), 12), { p: [s * 0.046, -0.006, 0.086], r: [PI / 2, 0, -s * 0.25], ord: 'ZXY' }), '#fbfbee'); hair(X(ball(0.033, 0.03, 0.01, 10, 6), { p: [s * 0.052, -0.006, 0.111], r: [0, s * 0.25, 0] }), '#e9ff9a', true); hair(X(ball(0.011, 0.006, 0.004, 6, 4), { p: [s * 0.052 - 0.012, 0.008, 0.121], r: [0, s * 0.25, 0.5] }), '#ffffff', true); });
      // つんつんの髪
      [[-0.07, 0.09, 0.03, -0.13, 0.16, 0.02], [-0.03, 0.11, 0.05, -0.05, 0.2, 0.1], [0.02, 0.115, 0.03, 0.03, 0.22, 0.02], [0.065, 0.095, 0.03, 0.13, 0.17, 0.05], [0, 0.1, -0.05, 0.0, 0.17, -0.14], [-0.06, 0.06, -0.07, -0.12, 0.08, -0.17], [0.06, 0.06, -0.07, 0.12, 0.08, -0.17]].forEach((b) => lock(ctx, { hex: P.hair, rest: bez([b[0], b[1], b[2]], [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2 + 0.02, (b[2] + b[5]) / 2], [b[3], b[4], b[5]], 4), w: (s) => 0.06 * (1 - s * 0.95), thk: 0.7, stiff: () => 0.4, wind: 4, grav: 0 }));
      add('chest', X(loft(sm([[0.32, 0.07, 0.09], [0.36, 0.11, 0.125], [0.4, 0.1, 0.11], [0.43, 0.05, 0.06]], 2), 14), {}), '#fbfbee');
      [0.02, -0.03].forEach((o, i) => { const rest = []; for (let j = 0; j < 6; j++) rest.push(V3(-0.1 - j * 0.02, 0.38 + o - j * 0.012, 0.08 + j * 0.085)); r.S.add({ joint: r.chest_, K: 4, rest, w: () => 0.1 - i * 0.02, thk: 0.14, uv: c('#fbfbee'), refW: V3(0, 1, 0), stiff: (j) => (j === 1 ? 0.35 : 0), wind: 26, grav: 5, damp: 0.95, flut: [30, 22, 13, 0.9], twist: 0.8, tip: 0 }); });
      tails(ctx, '#b6e03a', [[PI - 0.5, 3, 0.2], [PI + 0.5, 3, 0.2]], { y0: 0.06 });
    } };

  // 無風（ボス）：灰白、背が高い、片袖が白（ナギと同じ布）。風が無い＝布も髪も流れない。静かな半眼。背は欠けた円
  const MUFUU = { kind: 'boss', drain: 1, scale: 1.2, bulk: 0.98, limb: 0.96, headK: 0.9, expr: 'neutral', phase: 0, wind: 0.04,
    pal: { skin: '#eadfd8', hair: '#d9d9e6', top: '#8d90a8', tee: '#55586e', bottom: '#3d3f52', shoe: '#55586e', sole: '#e9e9f2', acc: '#e9e9f2', deck: '#55586e', wheel: '#e9e9f2', belt: '#e9e9f2' },
    face: eface({ skin: '#eadfd8', ew: 52, eh: 30, iw: 0.5, ih: 1.1, iris: ['#3c3f58', '#8d90a8', '#d5d7e6'], pupil: '#2a2c40', slant: 0.03, hl: 0.5, brow: '#b9b9cc', bw: 8, lash: '#3d3f52', line: '#b9a79e', mouth: '#7d6a70', crease: true, fixMouth: 'calm', over: (c) => { c.strokeStyle = '#b9a79e'; c.lineWidth = 4; c.beginPath(); c.moveTo(338, 250); c.lineTo(372, 372); c.stroke(); } }),
    torso: { tee: '#55586e', jacket: '#8d90a8', open: 0.46, crop: 0.1, puff: 1.04, rib: '#6f7289' },
    arm: { R: { sleeve: '#ffffff', seam: '#55586e', cuff: '#e4e7f5', puff: 1.06 }, L: { puff: 1.06, cuff: '#6f7289', glove: '#3d3f52' } },
    leg: { pants: '#3d3f52' },
    weapon: { type: 'katana', len: 1.3, curve: 0.06, blade: '#f2f2f8', back: '#a9abc0', tsuba: '#e9e9f2', grip: '#3d3f52', wid: 0.021 }, smear: '#ffffff',
    board: { len: 0.9, wid: 0.215, edge: '#e9e9f2' }, emblem: true,
    art: (x) => { deckArt(x, '#3d3f52', '#d9d9e6', () => { kanji(x, '無', 192, 200, 64, '#3d3f52', PI / 2); kanji(x, '風', 192, 300, 64, '#3d3f52', PI / 2); });
      emblemBase(x, '#8d90a8', '#e9e9f2'); x.strokeStyle = '#e9e9f2'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.arc(384, 128, 80, 0.5, PI * 2 - 0.35); x.stroke(); },
    extra: (ctx) => { const { hair, add, r, c, P } = ctx, H = P.hair;
      hair(X(shell(1.075, -0.035, 0.42, 0.004), { p: [0, 0.006, -0.006] }), H); hair(X(ball(0.104, 0.1, 0.1, 14, 10), { p: [0, -0.008, -0.03] }), H);
      // 片目にかかる長い前髪と、背へ落ちる長髪（風が無いのでまっすぐ垂れる）
      [[-0.08, 0.07, 0.05, -0.1, -0.06, 0.07, 0.05], [-0.04, 0.09, 0.08, -0.07, -0.05, 0.1, 0.06], [0.0, 0.094, 0.088, -0.03, -0.02, 0.112, 0.06], [0.04, 0.09, 0.08, 0.06, 0.02, 0.1, 0.05], [0.08, 0.07, 0.05, 0.102, -0.1, 0.06, 0.045]].forEach((b) => lock(ctx, { hex: H, rest: bez([b[0], b[1], b[2]], [(b[0] + b[3]) / 2 * 1.08, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2 + 0.02], [b[3], b[4], b[5]], 4), w: (s) => b[6] * (1 - s * 0.9), ref: V3(Math.cos(b[0] * 9), 0, -Math.sin(b[0] * 9)), stiff: (j) => (j === 1 ? 0.7 : 0.45), wind: 1 }));
      for (let j = 0; j < 6; j++) { const a = (j - 2.5) * 0.36, x0 = Math.sin(a) * 0.095, z0 = -Math.cos(a) * 0.09, rest = []; for (let i = 0; i < 8; i++) rest.push(V3(x0 * (1 + i * 0.02), 0.02 - i * 0.075, z0 - 0.01 - Math.min(i, 2) * 0.012)); lock(ctx, { hex: H, K: 5, rest, w: (s) => 0.06 * (1 - s * 0.8), thk: 0.5, ref: V3(Math.cos(a), 0, Math.sin(a)), stiff: (i) => (i === 1 ? 0.6 : 0.03), wind: 12, grav: 9, damp: 0.9 }); }
      // 色の抜けたマフラー：ナギと同じ結び、同じ長さ。ただし流れない
      add('chest', X(loft(sm([[0.33, 0.066, 0.084], [0.356, 0.104, 0.118], [0.39, 0.112, 0.124], [0.42, 0.098, 0.108], [0.44, 0.06, 0.07]], 2), 16), { p: [0.006, 0, 0], r: [0, 0, 0.1] }), '#e9e9f2');
      add('chest', X(ball(0.05, 0.045, 0.05, 8, 6), { p: [-0.085, 0.385, 0.075] }), '#e9e9f2');
      [[12, 0.11, 0.15, 0.01], [8, 0.105, 0.125, -0.02]].forEach(([n, seg, w0, off], i) => { const rest = []; for (let j = 0; j < n; j++) rest.push(V3(-0.1 - j * seg * 0.3, 0.385 + off - j * seg * 0.3, 0.09 + j * seg * 0.9)); r.S.add({ joint: r.chest_, K: 4, rest, w: (s) => w0 * (1 + 0.2 * s), thk: 0.14, uv: c('#e9e9f2'), refW: V3(0.3, 0.2, 1), stiff: (j) => (j === 1 ? 0.35 : 0), wind: 30, grav: 8, damp: 0.93, flut: [20, 16, 9, 0.75], tip: 0 }); void i; });
      tails(ctx, '#8d90a8', [[PI - 0.42, 6, 0.22, 0.1], [PI + 0.42, 6, 0.22, 0.1], [PI / 2 + 0.25, 5, 0.17, 0.1], [-PI / 2 - 0.25, 5, 0.17, 0.1]], { y0: 0.1, grav: 10, stiff: (i) => (i === 1 ? 0.5 : 0.03) });
    } };

  Ch.createHero = () => new Rider(NAGI);
  const KINDS = { grunt: () => TEISOKU(false), brute: () => TEISOKU(true), ranger: () => NEKOASHI, phantom: () => NEKOASHI, sparrow: () => RENJAKU, boss: () => MUFUU };
  Ch.kinds = Object.keys(KINDS);
  Ch.createEnemy = (kind) => new Rider((KINDS[kind] || KINDS.grunt)());
})();
