// fx_ribbon.js：帯系の効果（FXR）。担当 FXR。docs/64 §3・§4（E01 虹尾／E05 風の筋／E07 斬撃の弧／E12 剥がれる風・差の線・刃の滴／E13 刃の光跡／E26 人物のスミア）・docs/65。
// 作り：動的な BufferGeometry 1つ（描画1回）に、毎コマ CPU で帯と菱形を書き込む。材質は不透明＋discard（加算なし）。形は 12fps で刻み（uT12）、位置は毎コマ追う。
// 駆動：バス（slash／parry／finisher／dodge／tier／gapopen／gapclose／duel:start／duel:clear／enemy:down）と R.state（tier／gap／juice）・R.hero／R.enemy の読み取りだけ。ほかの模块は書き換えない（R.gfx.update を包み、R.gfx.trail を差し替える）。
(() => {
  const R = window.RIDE, U = R.util, clamp = U.clamp, lerp = U.lerp, G = R.gfx;
  R.fx2 = R.fx2 || {}; const X = R.fx2.ribbon = R.fx2.ribbon || {};
  // 色（docs/64 §3 の略号）。8＝相手の色（毎コマ差し替え）、7＝墨（区画の墨色へ毎コマ同期）
  const HEX = ['#ffffff', '#ffd21e', '#ff9a2e', '#ff5a4e', '#ff3d8a', '#2fe6ff', '#8a5cff', '#22235c', '#ff5a4e', '#2f3fa0', '#fff6e2', '#b9f4ff'];
  const cW = 0, cY = 1, cO = 2, cT = 3, cP = 4, cC = 5, cV = 6, cEN = 8, cNV = 9, cCR = 10, cIC = 11;
  const ENEMY = { grunt: '#ff5a4e', brute: '#ff5a4e', ranger: '#17d9c2', phantom: '#17d9c2', sparrow: '#b6f03c', boss: '#dfe2f2' };
  const CFG = X.CFG = {
    trail: { w: [0.3, 0.44, 0.62, 0.86], len: [4.2, 6, 8, 11], sway: [0.1, 0.16, 0.24, 0.34], drift: [2.2, 2.6, 3.0, 3.4], driftSide: 'auto', lift: [0.1, 0.16, 0.22, 0.3], bands: [[cY, cW], [cY, cC, cW], [cP, cY, cC, cW], [cP, cY, cC, cW]] },
    wind: { n: [3, 5, 7, 10] },
    arc: { r: [1.8, 2.05, 2.3, 2.6], w: [0.5, 0.56, 0.64, 0.72], step: 1 / 12 },
    slip: { n: 5, tear: 0.25 }, tip: { life: 0.12, w: 0.07 }, gapLine: { w: 0.24 },
    path: { w: 0.065, lift: 0.14, head: 0.2 },                       // 刃の通り道（docs/70 §6-2-3）：差が開いているあいだ、主人公の刃から相手へ伸びる黄の細い線。差の残りに比例して縮む
    tell: { thrustW: 0.075, sweepW: 0.2, glint: 2, past: 0.95, arc: 0.85, hold: 0.4 },   // 予兆の印（docs/70 §6-3）：突き＝胸の高さの水平の線（下が空く）、足払い＝路面の低い弧（上が空く）。glint＝着弾直前の太さの倍率
  };
  X.enabled = true; X.debugTier = null; X.stats = { tris: 0, ribbons: 0, verts: 0 };

  // ───────── 頂点の書き込み（1つの幾何に全部） ─────────
  const MAXV = 3072, MAXI = 9000;
  let T = null, ready = false, dead = false, pos, uvA, aA, aB, aC, idx, geo, mesh, mat, vn = 0, inn = 0, nrib = 0, palU = null;
  const S = { seed: 0, style: 0, erode: 0, dither: 0, b0: 0, b1: 0, b2: 0, b3: 0, nb: 1, tear: 0, ink: 0.14 };
  const sty = (style, seed, ink, tear, erode, dither) => { S.style = style; S.seed = seed; S.ink = ink; S.tear = tear || 0; S.erode = erode || 0; S.dither = dither || 0; };
  const bands = (a, b, c, d) => { S.b0 = a; S.nb = 1; if (b !== undefined) { S.b1 = b; S.nb = 2; } if (c !== undefined) { S.b2 = c; S.nb = 3; } if (d !== undefined) { S.b3 = d; S.nb = 4; } };
  const bandsArr = (a) => bands(a[0], a[1], a[2], a[3]);
  function put(x, y, z, u, v, s) {
    const i = vn++, i3 = i * 3, i2 = i * 2, i4 = i * 4;
    pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z; uvA[i2] = u; uvA[i2 + 1] = v;
    aA[i4] = S.seed; aA[i4 + 1] = S.style; aA[i4 + 2] = S.erode; aA[i4 + 3] = S.dither;
    aB[i4] = S.b0; aB[i4 + 1] = S.b1; aB[i4 + 2] = S.b2; aB[i4 + 3] = S.b3;
    aC[i4] = S.nb; aC[i4 + 1] = S.tear; aC[i4 + 2] = S.ink; aC[i4 + 3] = s;
  }
  // 帯：P＝節の位置、Wd＝半幅、Uu＝長さ方向 0..1（頭→尾）、Ss＝模様の座標（m）。face 0＝カメラ向き＋寝かせ気味、2＝カメラ向き、1＝面の法線（nx,ny,nz）を固定
  function strip(P, Wd, Uu, Ss, n, face, nx, ny, nz) {
    if (n < 2 || vn + n * 2 > MAXV || inn + (n - 1) * 6 > MAXI) return;
    const cam = G.camera.position, v0 = vn, capK = face === 1 ? 0.13 : face === 0 ? 0.065 : 0.09; let px = 1, py = 0, pz = 0;   // capK：半幅の上限＝距離×capK（D1）
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, o = i * 3, x = P[o], y = P[o + 1], z = P[o + 2];
      let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2], sx, sy, sz;
      if (face === 1) { sx = ty * nz - tz * ny; sy = tz * nx - tx * nz; sz = tx * ny - ty * nx; }
      else {
        const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        let cx = cam.x - x, cy = cam.y - y, cz = cam.z - z; const cl = Math.hypot(cx, cy, cz) || 1; cx /= cl; cy /= cl; cz /= cl;
        const d = cx * tx + cy * ty + cz * tz; cx -= tx * d; cy -= ty * d; cz -= tz * d; if (face === 0) cy += 0.3;   // 帯の向こうから覗く構図では、路面に寝る
        sx = ty * cz - tz * cy; sy = tz * cx - tx * cz; sz = tx * cy - ty * cx;
      }
      const sl = Math.hypot(sx, sy, sz); if (sl < 1e-5) { sx = px; sy = py; sz = pz; } else { sx /= sl; sy /= sl; sz /= sl; if (i > 0 && sx * px + sy * py + sz * pz < 0) { sx = -sx; sy = -sy; sz = -sz; } }
      px = sx; py = sy; pz = sz; const cd = Math.hypot(cam.x - x, cam.y - y, cam.z - z), w = Math.min(Wd[i], Math.max(0, cd - 0.9) * capK);
      put(x - sx * w, y - sy * w, z - sz * w, Uu[i], -1, Ss[i]); put(x + sx * w, y + sy * w, z + sz * w, Uu[i], 1, Ss[i]);
    }
    for (let i = 0; i < n - 1; i++) { const a = v0 + i * 2; idx[inn++] = a; idx[inn++] = a + 1; idx[inn++] = a + 3; idx[inn++] = a; idx[inn++] = a + 3; idx[inn++] = a + 2; }
    nrib++;
  }
  // 菱形（カメラ向きの板。rot で回す）
  function quad(x, y, z, sx, sy, rot) {
    if (vn + 4 > MAXV || inn + 6 > MAXI) return;
    const e = G.camera.matrixWorld.elements, c = Math.cos(rot), s = Math.sin(rot), v0 = vn;
    const ax = (e[0] * c + e[4] * s) * sx, ay = (e[1] * c + e[5] * s) * sx, az = (e[2] * c + e[6] * s) * sx, bx = (-e[0] * s + e[4] * c) * sy, by = (-e[1] * s + e[5] * c) * sy, bz = (-e[2] * s + e[6] * c) * sy;
    put(x - ax - bx, y - ay - by, z - az - bz, 0, -1, 0); put(x + ax - bx, y + ay - by, z + az - bz, 1, -1, 0); put(x + ax + bx, y + ay + by, z + az + bz, 1, 1, 0); put(x - ax + bx, y - ay + by, z - az + bz, 0, 1, 0);
    idx[inn++] = v0; idx[inn++] = v0 + 1; idx[inn++] = v0 + 2; idx[inn++] = v0; idx[inn++] = v0 + 2; idx[inn++] = v0 + 3;
  }

  // ───────── 材質 ─────────
  const VERT = `attribute vec2 aUV; attribute vec4 aA, aB, aC; uniform vec3 uPal[12];
    varying vec2 vUV; varying vec4 vA; varying vec3 vC0, vC1, vC2, vC3, vK; varying float vS, vDepth;
    void main(){ vUV = aUV; vA = aA; vK = aC.xyz; vS = aC.w;
      vC0 = uPal[int(aB.x+.5)]; vC1 = uPal[int(aB.y+.5)]; vC2 = uPal[int(aB.z+.5)]; vC3 = uPal[int(aB.w+.5)];
      vec4 mv = modelViewMatrix*vec4(position,1.); vDepth = -mv.z; gl_Position = projectionMatrix*mv; }`;
  const fragSrc = (noise, fin) => `uniform float uT12; uniform vec3 uFxInk; uniform vec2 uFxRes;
    varying vec2 vUV; varying vec4 vA; varying vec3 vC0, vC1, vC2, vC3, vK; varying float vS, vDepth;
    ${noise} ${fin}
    float vn2(vec2 p){ return n3(vec3(p, .37)); }
    void main(){
      float u = vUV.x, v = vUV.y, seed = vA.x, style = vA.y, erode = vA.z, dith = vA.w, nb = vK.x, tear = vK.y, ink = vK.z, s = vS, isInk = 0.;
      vec3 col = vC0; float boil = floor(uT12*12.+.5), t7 = uT12*7.;
      if (style > 2.5 && style < 3.5) {            // 菱形の粒
        float d = abs(u*2.-1.) + abs(v); if (d > 1.) discard; isInk = step(1.-max(ink, fwidth(d)*1.5), d)*step(.001, ink); col = d < .36 ? vC1 : vC0;
      } else if (style > 1.5 && style < 2.5) {     // 矢羽の破線（差の線）
        float av = abs(v); if (av > .94) discard; float ph = fract(s*1.7 + av*.5 - uT12*3.2); if (ph > .64) discard;
        float iw = max(ink, fwidth(v)*1.5); isInk = max(step(.94-iw, av), max(step(.64-iw*.42, ph), step(ph, iw*.42)));
      } else {                                     // 帯
        float wA = sin(s*2.6 + seed*6.283 + t7)*.06 + sin(s*6.1 - seed*3. + t7*1.7)*.03, wB = sin(s*2.2 - seed*4.1 - t7*1.3)*.06 + sin(s*5.3 + seed*2. + t7)*.03;
        float eT = .92 + wA, eB = .92 + wB; if (v > eT || v < -eB) discard;
        float iw = ink > .001 ? max(ink, fwidth(v)*1.6) : 0.; isInk = max(step(eT-iw, v), step(v, -eB+iw))*step(.001, ink);
        if (tear > 0.) { float nz = vn2(vec2(v*2.3 + seed*17. + sin(boil*2.4+seed)*.12, s*.2 + seed*5.)), thr = 1.12 - tear*1.2*pow(u, 1.7); if (nz > thr) discard; if (ink > .001 && nz > thr - .075) isInk = 1.; }
        if (erode > 0.) { float ne = vn2(vec2(s*1.6 + seed*9. + boil*.7, v*1.25 - seed*4.)); if (ne < erode) discard; if (ink > .001 && ne < erode + .07) isInk = 1.; }
        float x = clamp((v + eB)/(eT + eB), 0., .999);
        if (style > 3.5) col = (u + wA*2.5 > .58) ? vC1 : vC0;   // 風の筋：尾だけ色を変える
        else { float xw = clamp(x + (sin(s*3.3 + x*5. + seed*4. + t7)*.05 + sin(s*1.1 - x*3. + seed + t7*.6)*.05)*step(1.5, nb), 0., .999), k = floor(xw*nb); col = k < .5 ? vC0 : k < 1.5 ? vC1 : k < 2.5 ? vC2 : vC3; }
      }
      if (dith > 0.) { vec2 g = gl_FragCoord.xy*(84./uFxRes.y); g = vec2(g.x+g.y, g.x-g.y); if (length(fract(g)-.5) > mix(.72, .2, dith)) discard; }   // 網点で「半透明」にする（合成はしない）
      if (isInk > .5) col = uFxInk;
      gl_FragColor = vec4(finish(col, (isInk > .5 ? 0. : 1.) + 2., fogOf(vDepth)*.35), 1.);
    }`;
  function init() {
    T = window.THREE;
    pos = new Float32Array(MAXV * 3); uvA = new Float32Array(MAXV * 2); aA = new Float32Array(MAXV * 4); aB = new Float32Array(MAXV * 4); aC = new Float32Array(MAXV * 4); idx = new Uint16Array(MAXI);
    geo = new T.BufferGeometry(); const dyn = (arr, n) => new T.BufferAttribute(arr, n).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', dyn(pos, 3)); geo.setAttribute('aUV', dyn(uvA, 2)); geo.setAttribute('aA', dyn(aA, 4)); geo.setAttribute('aB', dyn(aB, 4)); geo.setAttribute('aC', dyn(aC, 4)); geo.setIndex(dyn(idx, 1));
    palU = HEX.map((h) => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); });
    const gl = G.glsl || {}, fin = gl.finish || '', okFin = /vec3\s+finish\s*\(\s*vec3\s+\w+\s*,\s*float\s+\w+\s*,\s*float\s+\w+\s*\)/.test(fin) && /float\s+fogOf\s*\(/.test(fin);
    const noise = gl.noise && /float\s+n3\s*\(/.test(gl.noise) ? gl.noise : 'float h3(vec3 p){ p = fract(p*0.3183+0.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }';
    const uniforms = Object.assign({}, okFin ? G.UN : {}, { uT12: { value: 0 }, uFxInk: { value: new T.Vector3(0.133, 0.137, 0.36) }, uFxRes: { value: new T.Vector2(1280, 720) }, uPal: { value: palU } });
    mat = new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: fragSrc(noise, okFin ? fin : 'float fogOf(float d){ return 0.; } vec3 finish(vec3 c, float l, float f){ return c; }'), side: T.DoubleSide, transparent: false, depthWrite: true, depthTest: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    mat.extensions = { derivatives: true };
    mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 21; mesh.visible = false; G.scene.add(mesh); X.mesh = mesh;
    // 旧い軌跡（gfx.js の3色の細帯）は止めて、契約の口（setTarget／setColors／clear）だけ引き継ぐ
    const old = G.trail; if (old && old !== trailApi) { try { old.on = false; if (old.mesh) old.mesh.visible = false; if (old.fn) tr.fn = old.fn; trailApi._combatSet = old._combatSet; } catch (e) { /* */ } }
    G.trail = trailApi; trailApi.mesh = mesh; ready = true;
  }

  // ───────── 共通の状態 ─────────
  let real = 0, q12 = 0, TI = 0, juice = 1, flow = 0, speed = 14, low = false, sfx = 1, odo = 0;
  const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const TP = new Float32Array(64 * 3), TW = new Float32Array(64), TU = new Float32Array(64), TS = new Float32Array(64);
  const v1 = { x: 0, y: 0, z: 0 }, v2 = { x: 0, y: 0, z: 0 }, v3 = { x: 0, y: 0, z: 0 }; let tA = null, tB = null, tC = null;
  const TMAP = [0, 1, 2, 3, 3], EMPTY = {}, FLK = [cP, cY, cC, cW], ROLL = [0.3, -0.42, 0.12];
  const isF = (o, k) => !!o && typeof o[k] === 'function';
  const tierNow = () => { const t = X.debugTier != null ? X.debugTier : (R.state && typeof R.state.tier === 'number' ? R.state.tier : 0); return TMAP[clamp(Math.round(t), 0, 4)]; };
  const heroOK = () => { const h = R.hero; return !!h && !!h.root && h.root.visible !== false && isF(h, 'trailAnchor'); };
  const enemyOK = () => { const e = R.enemy; return !!e && !!e.root && e.root.visible !== false && isF(e, 'chest'); };
  const sideOf = () => { const h = R.hero, e = R.enemy; if (h && e && h.root && e.root) return e.root.position.x >= h.root.position.x ? 1 : -1; return R.state && R.state.enemy && R.state.enemy.side < 0 ? -1 : 1; };

  // ───────── 菱形の粒（共有の池） ─────────
  const DN = 28, dia = []; for (let i = 0; i < DN; i++) dia.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, fk: 0, t: 0, life: 1, sz: 0.1, st: 1, rot: 0, b0: 0, b1: 0, ink: 0.22 });
  let diaI = 0;
  function diamond(x, y, z, vx, vy, vz, o) {
    let d = null; for (let i = 0; i < DN; i++) { const c = dia[(diaI + i) % DN]; if (!c.on) { d = c; diaI = (diaI + i + 1) % DN; break; } } if (!d) { d = dia[diaI]; diaI = (diaI + 1) % DN; }
    d.on = true; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.t = 0; d.life = o.life || 0.3; d.sz = o.size || 0.14; d.st = o.stretch || 1.5; d.g = o.g || 0; d.fk = o.flow || 0; d.b0 = o.c0 === undefined ? cY : o.c0; d.b1 = o.c1 === undefined ? cW : o.c1; d.ink = o.ink === undefined ? 0.24 : o.ink; d.rot = o.rot === undefined ? hsh(x * 7 + y * 3 + real) * 3 : o.rot; return d;
  }
  function updDiamonds(dt, adv) {
    for (let i = 0; i < DN; i++) { const d = dia[i]; if (!d.on) continue;
      d.t += adv; if (d.t >= d.life) { d.on = false; continue; }
      d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt + flow * d.fk; if (d.y < 0.03) { d.y = 0.03; d.vy = Math.abs(d.vy) * 0.35; }
      const cp = G.camera.position, cd = Math.hypot(d.x - cp.x, d.y - cp.y, d.z - cp.z); if (cd < 1.5) { d.on = false; continue; }   // カメラの鼻先を横切る粒は消す（画面を塞ぐ大きな菱形になる）
      const k = Math.floor(d.t / d.life * 4) / 4, sz = d.sz * (1 - k * 0.8) * Math.min(1, cd / 5);   // 4コマで縮む
      sty(3, i, d.ink); bands(d.b0, d.b1); quad(d.x, d.y, d.z, sz * d.st, sz, d.rot + (q12 % 3) * 0.5);
    }
  }
  X.diamond = (p, v, o) => { if (!ready || !p) return; diamond(p.x, p.y, p.z, v ? v.x : 0, v ? v.y : 0, v ? v.z : 0, o || {}); };

  // ───────── E01 虹尾 ─────────
  let hudEl = null; const hudFlipped = () => { try { if (!hudEl || !hudEl.isConnected) hudEl = document.querySelector('#ui .hud'); if (hudEl) return hudEl.classList.contains('fl'); } catch (e) { /* */ } return false; };   // HUD が左右どちらにあるか（無ければ左＝既定）
  const TN = 64, TBN = 40, ST = 5;
  const tr = { H: new Float32Array(TN * ST), n: 0, HB: new Float32Array(TBN * ST), nB: 0, fn: null, on: true, air: false, airT: 9, pulseT: 9, pulseK: 0, flourT: 9, w: 0.3, len: 4.2, sway: 0.1, lift: 0.1, drift: 0, delay: 0, fleckT: 0 };
  const trailApi = {
    setTarget(fn) { tr.fn = fn || null; tr.n = 0; tr.nB = 0; }, setColors() { /* 色は段位で決まる（旧 API の互換のためだけに残す） */ }, clear() { tr.n = 0; tr.nB = 0; },
    get on() { return tr.on; }, set on(v) { tr.on = !!v; }, get width() { return tr.w; }, get len() { return tr.len; }, pulse(k, sec) { tr.pulseT = 0; tr.pulseK = k || 0.6; tr.pulseD = sec || 0.2; },
  };
  function feed(H, n, cap, x, y, z, dt, spacing, emit) {
    for (let i = 0; i < n; i++) { H[i * ST + 2] += flow; H[i * ST + 3] += dt; }
    if (!emit) return n;
    if (n < 2) { for (let i = n; i < 2; i++) { const o = i * ST; H[o] = x; H[o + 1] = y; H[o + 2] = z; H[o + 3] = 0; H[o + 4] = odo; } return 2; }
    const dx = x - H[ST], dy = y - H[ST + 1], dz = z - H[ST + 2];
    if (dx * dx + dy * dy + dz * dz > spacing * spacing) { const m = Math.min(n, cap - 1); H.copyWithin(ST, 0, m * ST); n = m + 1; }
    H[0] = x; H[1] = y; H[2] = z; H[3] = 0; H[4] = odo; return n;
  }
  function trailDraw(H, n, refZ, len, hw, sway, lift, ph, yoff, xoff) {
    if (n < 2) return; let m = 0, pe = false, esx = 0, esy = 0, er2 = 1; const asp = G.camera.aspect || 1.78;
    if (enemyOK() && tC) { const e = R.enemy.chest(tC), cu = G.camera.matrixWorld.elements, ux = e.x + cu[4], uy = e.y + cu[5], uz = e.z + cu[6]; tC.project(G.camera); if (tC.z < 1) { pe = true; esx = tC.x * asp; esy = tC.y; tC.set(ux, uy, uz).project(G.camera); er2 = Math.max(0.0004, (tC.y - esy) * (tC.y - esy)) * 1.5; } }   // 相手の画面上の位置と、1m の見かけの大きさ
    for (let j = 0; j < n && m < 64; j++) {
      const o = j * ST, z = H[o + 2], u = clamp((z - refZ) / len, 0, 1), up = Math.pow(u, 1.15);
      const sw = sway * up * Math.sin(u * 5.2 - real * 3.4 + ph), lf = lift * up * (0.65 + 0.35 * Math.sin(u * 4.1 - real * 2.6 + ph * 1.7));
      const near = Math.min(1, u * 8), dr = tr.drift * (1 - Math.exp(-Math.max(0, z - refZ - tr.delay) / 2.2));   // 帯は板から外側（相手と逆の側）へ弧を描いて流れる（後ろからの構図でも帯が画面に残る）
      TP[m * 3] = H[o] + sw + dr + xoff * near; TP[m * 3 + 1] = H[o + 1] + 0.02 + lf + yoff * near; TP[m * 3 + 2] = z;
      const bulge = (u - 0.13) / 0.09; let pr = Math.min(1, 0.28 + u * 11) * (1 + 0.32 * Math.exp(-bulge * bulge)) * (1 - 0.3 * u) * (1 + 0.1 * Math.sin(u * 9 - q12 * 1.9 + ph));
      if (j === n - 1 && u < 0.96) pr *= 0.05;   // まだ短いあいだは、尾を尖らせて閉じる
      if (pe) { tC.set(TP[m * 3], TP[m * 3 + 1], TP[m * 3 + 2]).project(G.camera); if (tC.z < 1) { const ex = tC.x * asp - esx, ey = (tC.y - esy) * 0.6; pr *= 1 - 0.9 * Math.exp(-(ex * ex + ey * ey) / er2); } }   // 画面の上で相手の姿に重なるところは細く絞る（跳びの帯が予兆中の相手を覆わない。D1）
      TW[m] = hw * pr; TU[m] = u; TS[m] = H[o + 4]; m++;
    }
    strip(TP, TW, TU, TS, m, 0);
  }
  function updTrail(dt, adv) {
    const h = R.hero; if (!tr.on || !heroOK()) { tr.n = 0; tr.nB = 0; return; }
    const cf = CFG.trail; tr.pulseT += adv; tr.flourT += adv; tr.airT += adv;
    const pd = tr.pulseD || 0.2, pk = tr.pulseT < pd ? 1 : tr.pulseT < pd + 0.16 ? 1 - (tr.pulseT - pd) / 0.16 : 0, fl = tr.flourT < 0.9 ? Math.sin(Math.PI * tr.flourT / 0.9) : 0;
    const k = 1 - Math.exp(-adv * 7), wT = cf.w[TI] * juice * (1 + tr.pulseK * pk + 0.5 * fl), lT = cf.len[TI] * (0.75 + 0.25 * sfx) * (1 + 0.3 * pk * (tr.pulseK > 0 ? 1 : 0));
    tr.w = lerp(tr.w, wT, pk > 0 ? 1 : k); tr.len = lerp(tr.len, lT, k); tr.sway = lerp(tr.sway, cf.sway[TI], k); { // 帯の流れる側：後ろからの構図（追走）では +x＝画面の右下（左下は HUD の体力の札に隠れる）。前や横からのカットが 0.8 秒より長く続くときだけ、相手と逆の側へ
      const front = G.camera.position.z < h.root.position.z + 1.2; tr.frontT = front ? (tr.frontT || 0) + adv : 0; const ds = cf.driftSide;
      const sgn = ds === 'away' ? -sideOf() : ds === 'toward' ? sideOf() : ds === 'left' ? -1 : ds === 'right' ? 1 : (tr.frontT > 0.8 ? -sideOf() : (hudFlipped() ? -1 : 1));   // 追走では HUD の札（体力・段位）と反対の下隅へ：札は相手が画面の左のとき右下へ移る（ui.js の .hud.fl）ので、そのとき帯は左下へ
      const flipNow = sgn !== tr.sgn; tr.sgn = sgn; if (flipNow) tr.flipT = 0; else tr.flipT = (tr.flipT || 0) + adv;
      tr.drift = lerp(tr.drift, sgn * cf.drift[TI], 1 - Math.exp(-adv * (tr.flipT < 0.18 ? 26 : 2.5))); }   // 札の切替（0.18 秒のコマ打ち）と同じ間に移りきる
    tr.delay = lerp(tr.delay, gapS.on && tr.drift * sideOf() > 0 ? 1.5 : 0, 1 - Math.exp(-adv * 9));   // 差が開いているあいだは、帯をまっすぐ後ろへ畳む（板のあいだの「差の線」を隠さない）
    const p = (tr.fn ? tr.fn(tA) : h.trailAnchor(tA)) || tA; if (!p || isNaN(p.x)) return;
    const rootY = h.root.position.y || 0, air = h.anim === 'ollie' ? p.y - rootY > 0.16 : p.y - rootY > 0.3, nn = low ? 32 : TN, sp = tr.len / (nn - 2);
    tr.n = feed(tr.H, tr.n, nn, p.x, p.y, p.z, dt, sp, true);
    while (tr.n > 2 && tr.H[(tr.n - 2) * ST + 2] - p.z > tr.len) tr.n--;
    // 跳び：前のトラックからもう1本（着地したら出すのをやめ、流れて消える）
    let fx = p.x, fy = p.y, fz = p.z, hasF = false;
    if (h.board && isF(h.board, 'localToWorld') && h.spec && h.spec.board) { tB.set(0, 0.1, -h.spec.board.len * 0.34); h.board.localToWorld(tB); fx = tB.x; fy = tB.y; fz = tB.z; hasF = true; }
    if (air && !tr.air) { tr.airT = 0; tr.nB = 0; for (let i = 0; i < 3; i++) diamond(p.x + (hsh(i + real) - 0.5) * 0.3, p.y + 0.08, p.z - 0.2 * i, (hsh(i * 3 + real) - 0.5) * 2.4, 2.2 + i * 0.7, 1.5, { life: 0.3, size: 0.13, c0: cW, c1: cW, flow: 0.25, g: 9 }); }
    if (!air && tr.air) for (let i = 0; i < 3; i++) diamond(fx + (i - 1) * 0.28, 0.1, fz + 0.3, (i - 1) * 2.6, 1.6, 0.5, { life: 0.25, size: 0.12, c0: cW, c1: cY, flow: 0.3, g: 9 });
    tr.air = air;
    if (hasF && (air || tr.nB > 0)) {
      tr.nB = feed(tr.HB, tr.nB, low ? 24 : TBN, fx, fy, fz, dt, sp, air);
      while (tr.nB > 2 && tr.HB[(tr.nB - 2) * ST + 2] - p.z > tr.len) tr.nB--;
      if (!air && tr.nB > 0 && tr.HB[2] - p.z > tr.len * 0.9) tr.nB = 0;
    }
    const hw = tr.w * 0.5;
    sty(0, 1.3, 0.15, 1); bandsArr(cf.bands[TI]); trailDraw(tr.H, tr.n, p.z, tr.len, hw, tr.sway, tr.lift, 0, 0, 0);
    if (tr.nB > 1) { sty(0, 4.7, 0.17, 1); bandsArr(cf.bands[TI]); trailDraw(tr.HB, tr.nB, air ? fz : tr.HB[2], tr.len, hw * 0.74, tr.sway * 0.7, tr.lift, 1.9, 0, 0); }
    if (TI >= 3 && !low) { sty(0, 8.1, 0, 1, 0, 0.55); bands(cP, cC); trailDraw(tr.H, tr.n, p.z, tr.len * 0.92, hw * 0.36, tr.sway * 1.5, tr.lift * 1.3, 2.4, 0.14, (tr.drift < 0 ? -1 : 1) * (hw * 1.25 + 0.3)); }   // こだま帯（網点）
    // 段が高いと、帯から菱形の粒がこぼれる
    if (TI >= 2 && tr.n > 6) { tr.fleckT -= adv; if (tr.fleckT <= 0) { tr.fleckT = TI >= 3 ? 0.085 : 0.2; const r = hsh(real * 31.7), j = 2 + Math.floor(r * Math.min(10, tr.n - 3)), o = j * ST, cc = FLK[Math.floor(hsh(real * 9.1) * 4) % 4];
      diamond(tr.H[o] + (r - 0.5) * tr.w, tr.H[o + 1] + 0.12, tr.H[o + 2], (hsh(real * 5.3) - 0.5) * 3, 1.4 + r * 1.8, 0, { life: 0.42, size: 0.07 + r * 0.07 * (TI - 1), c0: cc, c1: cW, flow: 0.8, g: 5, stretch: 1.35 }); } }
  }

  // ───────── E05 風の筋 ─────────
  const WN = 18, WSEG = 14, wind = []; for (let i = 0; i < WN; i++) wind.push({ on: false, x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 1, cx: 0, cy: 1, cz: 0, spd: 0, len: 3, w: 0.04, t: 0, life: 9, seed: 0, burst: false, c1: cIC });
  let windT = 0;
  function spawnWind(burst, k) {
    let w = null; for (let i = 0; i < WN; i++) if (!wind[i].on) { w = wind[i]; break; } if (!w) return; const h = R.hero.root.position, r = hsh(real * 13.7 + k * 5.1), r2 = hsh(real * 3.3 + k * 9.7), r3 = hsh(real * 7.9 + k * 2.3), sd = sideOf();
    w.on = true; w.t = 0; w.seed = r * 50; w.burst = !!burst;
    if (burst) {   // 昇段：主人公の後ろから放射
      const a = (k / 12) * Math.PI * 2 + r * 0.4, cx = Math.cos(a), cy = Math.abs(Math.sin(a)) * 0.8 + 0.1; w.ax = cx * 0.62; w.ay = cy * 0.5; w.az = 0.62; const l = Math.hypot(w.ax, w.ay, w.az); w.ax /= l; w.ay /= l; w.az /= l;
      w.x = h.x + cx * 1.5; w.y = 0.8 + cy * 1.5; w.z = h.z - 0.5; /* 人物の半径の外・奥から出る（体に被せない） */ w.spd = 22 + r2 * 10; w.len = 2.2 + r3 * 1.6; w.w = 0.06 + r2 * 0.03; w.life = 0.36; w.cx = -cy; w.cy = cx; w.cz = 0; w.c1 = [cY, cC, cP][k % 3];
    } else {
      let dx = (r < 0.5 ? -1 : 1) * (1.3 + r2 * 4.6); if (dx * sd > 0 && Math.abs(dx) < 3.1) dx = sd * (3.1 + r2 * 2.5);   // 相手のいる側は、相手より外を流す（予兆を隠さない）
      w.ax = 0; w.ay = 0; w.az = 1; w.x = h.x + dx; w.y = 0.55 + r3 * 1.9; w.z = h.z - 16 - r * 16; w.spd = 0; w.len = 2 + r2 * 4; w.w = 0.028 + r3 * 0.03 + TI * 0.006; w.life = 9; w.cx = 0; w.cy = r3 < 0.7 ? 1 : -1; w.cz = 0; w.c1 = TI >= 3 && r2 > 0.6 ? cP : cIC;
    }
  }
  function updWind(dt, adv) {
    if (!heroOK()) { for (let i = 0; i < WN; i++) wind[i].on = false; return; }
    const hz = R.hero.root.position.z, st = R.state || {}, calm = st.enemy && st.enemy.kind === 'boss' && st.phase === 'intro';   // 無風の登場：風が止む
    let alive = 0; for (let i = 0; i < WN; i++) if (wind[i].on && !wind[i].burst) alive++;
    const want = calm ? 0 : Math.round(CFG.wind.n[TI] * sfx * (low ? 0.5 : 1)); windT -= adv;
    if (alive < want && windT <= 0 && speed > 2) { spawnWind(false, alive); windT = 0.05 + hsh(real) * 0.16; }
    for (let i = 0; i < WN; i++) { const w = wind[i]; if (!w.on) continue;
      w.t += adv; const mv = w.burst ? w.spd * dt : flow * (0.62 + 0.3 * hsh(w.seed)); w.x += w.ax * mv; w.y += w.ay * mv; w.z += w.az * mv;
      if (w.t > w.life || w.z - hz > 13) { w.on = false; continue; }
      const grow = w.burst ? Math.min(1, w.t / 0.08) : 1, fade = w.burst ? clamp((w.life - w.t) / 0.12, 0, 1) : 1, R0 = 0.09 + w.len * 0.022, ph = w.seed + (q12 % 4) * 0.9;
      for (let j = 0; j < WSEG; j++) {
        const u = j < 6 ? j * 0.05 : 0.25 + (j - 5) / (WSEG - 6) * 0.75; let a = 0, c = 0;   // a＝軸方向の位置、c＝巻く向きの位置
        if (u < 0.25) { const th = Math.pow(1 - u / 0.25, 1.2) * 3.7; a = R0 * Math.sin(th); c = R0 * (1 - Math.cos(th)); }   // 先端の鉤
        else { const b = (u - 0.25) / 0.75; a = -b * w.len * grow; c = Math.sin(b * 5 + ph) * 0.07 * w.len * 0.3; }
        TP[j * 3] = w.x + w.ax * a + w.cx * c; TP[j * 3 + 1] = w.y + w.ay * a + w.cy * c; TP[j * 3 + 2] = w.z + w.az * a + w.cz * c;
        TW[j] = w.w * fade * Math.min(1, u * 7 + 0.12) * Math.pow(1 - u, 0.6) * (1.25 - 0.25 * Math.min(1, u * 4)); TU[j] = u; TS[j] = u * w.len + w.seed;
      }
      sty(4, w.seed, 0, 0); bands(cW, w.c1); strip(TP, TW, TU, TS, WSEG, 2);
    }
  }
  X.burst = (n) => { if (!ready || !heroOK()) return; n = Math.min(12, n || 8); for (let i = 0; i < n; i++) spawnWind(true, i * 12 / n); };

  // ───────── E07 斬撃の弧 ─────────
  const AN = 26, arcs = []; for (let i = 0; i < 3; i++) arcs.push({ on: false, t: 0, ox: 0, oy: 0, oz: 0, dx: 1, dy: 0, dz: 0, ax: 0, ay: 1, az: 0, r: 2, w: 0.5, sw: 1.22, roll: 0, flip: false, ti: 0, hit: true, big: false, seed: 0, k: -1, step: 1 / 12 });
  const D2R = Math.PI / 180;
  function spawnArc(o) {
    if (!ready || !heroOK() || !isF(R.hero, 'chest')) return null; o = o || {};
    let A = arcs[0]; for (let i = 0; i < arcs.length; i++) { if (!arcs[i].on) { A = arcs[i]; break; } if (arcs[i].t > A.t) A = arcs[i]; }
    const h = R.hero, hp = h.root.position, c = h.chest(tA), cam = G.camera.position, ti = o.tier === undefined ? TI : o.tier;
    let dx, dy, dz, ed = 1.9; if (enemyOK()) { const e = R.enemy.chest(tB); dx = e.x - c.x; dy = (e.y - c.y) * 0.35; dz = e.z - c.z; ed = Math.hypot(dx, dy, dz); } else { dx = sideOf(); dy = 0; dz = 0; }
    if (o.dir) { dx = o.dir.x; dy = o.dir.y; dz = o.dir.z; } let l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    const chain = o.chain || 0; A.roll = (o.roll === undefined ? ROLL[chain % 3] : o.roll); A.flip = chain % 2 === 1;
    A.on = true; A.t = 0; A.k = -1; A.ox = c.x - hp.x + dx * 0.1; A.oy = c.y - hp.y + 0.08; A.oz = c.z - hp.z; A.dx = dx; A.dy = dy; A.dz = dz; arcPlane(A, c.x, c.y, c.z);
    A.hit = o.hit !== false; A.big = !!o.big; A.ti = ti; A.seed = hsh(real * 3.1) * 40; A.step = CFG.arc.step * (A.big ? 1.5 : 1);
    const ck = 1 + 0.1 * Math.min(chain, 3); A.r = (o.radius || CFG.arc.r[ti] * (A.big ? 1.5 : 1) * (A.hit ? 1 : 0.8)) * ck * (0.9 + 0.1 * juice); A.w = (o.width || CFG.arc.w[ti] * (A.big ? 1.7 : 1) * (A.hit ? 1 : 0.6)) * ck * juice; A.sw = (o.sweep || (A.big ? 215 : 140)) * D2R * 0.5;
    const back = Math.max(0, A.r - (clamp(ed, 1.2, 2.6) + 0.3)); A.ox -= dx * back; A.oy -= dy * back; A.oz -= dz * back;   // 弧の頂きが相手の体を通るように、中心を後ろへ引く（半径を誇張しても画面の外へ逃げない）
    return A;
  }
  // 弧の面：相手への向きを含み、できるだけカメラへ向ける（どの構図でも・カットが入っても大きく見える）。毎コマ決め直す
  function arcPlane(A, cx, cy, cz) {
    const cam = G.camera.position, dx = A.dx, dy = A.dy, dz = A.dz;
    let nx = cam.x - cx, ny = cam.y - cy, nz = cam.z - cz, d = nx * dx + ny * dy + nz * dz; nx -= dx * d; ny -= dy * d; nz -= dz * d; let l = Math.hypot(nx, ny, nz);
    if (l < 0.3) { nx = 0; ny = 0.6; nz = 0.8; } else { nx /= l; ny /= l; nz /= l; } ny += 0.25; d = nx * dx + ny * dy + nz * dz; nx -= dx * d; ny -= dy * d; nz -= dz * d; l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let ax = ny * dz - nz * dy, ay = nz * dx - nx * dz, az = nx * dy - ny * dx; const cr = Math.cos(A.roll), sr = Math.sin(A.roll);   // a = n × d
    ax = ax * cr + nx * sr; ay = ay * cr + ny * sr; az = az * cr + nz * sr; if ((ay > 0) !== A.flip) { ax = -ax; ay = -ay; az = -az; }   // 1発目は振り下ろし（上から始まる）、連鎖で交互
    A.ax = ax; A.ay = ay; A.az = az;
  }
  X.arc = spawnArc;
  function arcStrip(A, cx, cy, cz, th0, th1, r, hw, n) {
    const nx = A.dy * A.az - A.dz * A.ay, ny = A.dz * A.ax - A.dx * A.az, nz = A.dx * A.ay - A.dy * A.ax, pinOK = enemyOK(); if (pinOK) R.enemy.chest(tB);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), th = lerp(th0, th1, u), c = Math.cos(th) * r, s = Math.sin(th) * r;
      TP[i * 3] = cx + A.dx * c + A.ax * s; TP[i * 3 + 1] = cy + A.dy * c + A.ay * s; TP[i * 3 + 2] = cz + A.dz * c + A.az * s;
      let pin = 1; if (pinOK) { const ex = TP[i * 3] - tB.x, ey = (TP[i * 3 + 1] - tB.y) * 0.45, ez = TP[i * 3 + 2] - tB.z; pin = 1 - 0.88 * Math.exp(-(ex * ex + ey * ey + ez * ez) / 1.3); }
      TW[i] = hw * pin * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.72))), 0.6); TU[i] = 0; TS[i] = th * r; }
    strip(TP, TW, TU, TS, n, 1, nx, ny, nz);
  }
  function updArcs(adv) {
    if (!heroOK()) { for (let i = 0; i < arcs.length; i++) arcs[i].on = false; return; }
    const hp = R.hero.root.position;
    for (let i = 0; i < arcs.length; i++) { const A = arcs[i]; if (!A.on) continue;
      A.t += adv; const k = Math.floor(A.t / A.step), last = A.hit ? 3 : 2; if (k > last) { A.on = false; continue; }
      const cx = hp.x + A.ox, cy = hp.y + A.oy, cz = hp.z + A.oz, sw = A.sw, hw = A.w * 0.5, t2 = A.ti >= 2, t3 = A.ti >= 3 || A.big, n = low ? 18 : AN; arcPlane(A, cx, cy, cz);
      if (k !== A.k) { A.k = k;
        if (A.hit && k === 1) {   // 粒：外縁から飛ぶ
          const m = (A.big ? 9 : 5 + Math.min(4, A.ti + 1)); for (let j = 0; j < m; j++) { const r = hsh(A.seed + j * 7.7), th = sw * (0.95 - r * 1.25), c = Math.cos(th), s = Math.sin(th), rr = A.r + hw * 0.6, ox = A.dx * c + A.ax * s, oy = A.dy * c + A.ay * s, oz = A.dz * c + A.az * s, tx = -A.dx * s + A.ax * c, ty = -A.dy * s + A.ay * c, tz = -A.dz * s + A.az * c, sp = 4 + r * 5;
            diamond(cx + ox * rr, cy + oy * rr, cz + oz * rr, ox * sp + tx * 3, oy * sp + ty * 3, oz * sp + tz * 3, { life: 0.26 + r * 0.1, size: (0.1 + r * 0.12) * (A.big ? 1.5 : 1), c0: t3 && j % 3 === 0 ? cP : t2 && j % 3 === 1 ? cC : cY, c1: cW, stretch: 1.8, rot: Math.atan2(oy, ox * sideOf()) }); } }
      }
      const sd = A.seed + k * 3.3;
      if (k === 0) {
        if (!low) { sty(1, sd + 5, 0, 0, 0, 0.6); bands(A.hit ? cY : cIC); arcStrip(A, cx, cy, cz, -sw - 0.5, sw - 0.42, A.r * 0.95, hw * 0.8, n); }   // 残像のスミア（前の位置の弧を網点で）
        sty(1, sd, 0.1, 0, 0); if (calmFlash && A.hit) bands(cY, cY, cW); else bands(A.hit ? cW : cIC); arcStrip(A, cx, cy, cz, -sw, sw, A.r, hw * (calmFlash ? 0.75 : 1), n);   // フラッシュ控えめの設定では、白一色の大きな面を出さない
      } else if (k === 1) {
        if (!low && A.hit) { sty(1, sd + 5, 0, 0, 0.2, 0.42); bands(cY); arcStrip(A, cx, cy, cz, -sw - 0.3, sw - 0.5, A.r * 0.97, hw * 0.55, n); }
        if (t3 && A.hit) { sty(1, sd + 9, 0.16, 0, 0); bands(cP, cO); arcStrip(A, cx, cy, cz, -sw * 0.72, sw * 1.12, A.r * 1.16 + hw * 0.3, hw * 0.42, n); }      // 紅のこだま弧（1コマ遅れ）
        sty(1, sd, 0.12, 0, A.hit ? 0.1 : 0.34); if (!A.hit) bands(cIC); /* 通らなかった振り＝青白（黄・白は使わない。docs/70） */ else if (t2) bands(cY, cC, cW); else bands(cY, cY, cW); arcStrip(A, cx, cy, cz, -sw * 0.52, sw * 1.07, A.r * 1.05, hw * (A.hit ? 0.8 : 0.5), n);
      } else if (k === 2 && A.hit) {
        if (t3) { sty(1, sd + 9, 0.2, 0, 0.3); bands(cP, cO); arcStrip(A, cx, cy, cz, -sw * 0.3, sw * 1.2, A.r * 1.24 + hw * 0.3, hw * 0.3, n); }
        sty(1, sd, 0.16, 0, 0.47); if (t2) bands(cY, cC, cW); else bands(cY, cY, cW); arcStrip(A, cx, cy, cz, -sw * 0.12, sw * 1.14, A.r * 1.1, hw * 0.52, n);   // 3片に千切れる
      }
    }
  }

  // ───────── E26 人物のスミア ─────────
  const smears = []; for (let i = 0; i < 2; i++) smears.push({ on: false, t: 0, dx: 1, dy: 0, dz: 0, len: 1.4, w: 0.7, seed: 0 });
  function spawnSmear(dx, dy, dz, len, w) { if (!ready || !heroOK()) return; let s = smears[0].on && !smears[1].on ? smears[1] : smears[0]; const l = Math.hypot(dx, dy, dz) || 1; s.on = true; s.t = 0; s.dx = dx / l; s.dy = dy / l; s.dz = dz / l; s.len = len || 1.4; s.w = w || 0.7; s.seed = hsh(real * 5.7) * 30; }
  X.smear = (dir, len, w) => { if (dir) spawnSmear(dir.x, dir.y, dir.z, len, w); };
  function updSmears(adv) {
    for (let i = 0; i < 2; i++) { const s = smears[i]; if (!s.on) continue; if (!heroOK() || !isF(R.hero, 'chest')) { s.on = false; continue; }
      s.t += adv; const k = Math.floor(s.t * 12); if (k > 1) { s.on = false; continue; }
      const c = R.hero.chest(tA), L = s.len * (k ? 0.72 : 1) * juice, n = 7;
      for (let j = 0; j < n; j++) { const u = j / (n - 1), a = 0.5 + u * L; TP[j * 3] = c.x - s.dx * a; TP[j * 3 + 1] = c.y - 0.12 - s.dy * a + Math.sin(u * 3.1) * 0.05; TP[j * 3 + 2] = c.z - s.dz * a + u * u * 0.5; TW[j] = s.w * 0.5 * Math.min(1, 0.55 + u * 3) * (1 - 0.55 * u); TU[j] = 0.3 + u * 0.7; TS[j] = a * 1.5; }
      sty(0, s.seed + k * 2.1, 0.12, 1.05, k ? 0.3 : 0); bands(cNV, cY, cW); strip(TP, TW, TU, TS, n, 2);
    }
  }

  // ───────── E12 剥がれる風・差の線・刃の滴／E13 刃の光跡 ─────────
  const slip = { st: 'off', t: 0, grow: 0, ex: 0, ey: 0, ez: 0 }, gapS = { on: false, t: 0, v: 0, dripT: 0, evT: -9 };
  const TIPN = 20, tip = { H: new Float32Array(TIPN * 4), n: 0 };
  function gapOpen() { if (gapS.on) return; gapS.on = true; gapS.t = 0; gapS.dripT = 0.12; if (slip.st === 'on') { slip.st = 'tear'; slip.t = 0; }
    if (heroOK() && isF(R.hero, 'tip')) { const p = R.hero.tip(tA); for (let i = 0; i < 3; i++) diamond(p.x, p.y, p.z, (hsh(real + i) - 0.5) * 3, 1.5 + i, 0, { life: 0.3, size: 0.1, flow: 0.25, g: 9 }); } }
  function gapClose() { gapS.on = false; }
  function updGap(dt, adv) {
    const st = R.state || {}, g = typeof st.gap === 'number' ? st.gap : 0, fight = st.phase === 'duel' || st.phase === 'intro' || st.phase === undefined, eOK = enemyOK(), hOK = heroOK();
    // 差の開閉：イベントが来なくても、R.state.gap の読み取りで追う
    if (real - gapS.evT > 0.25) { if (g > 0.002 && !gapS.on && eOK) gapOpen(); else if (g <= 0.002 && gapS.on) gapClose(); }
    if (gapS.on && (!eOK || !hOK)) gapClose();
    gapS.t += adv; gapS.v = gapS.on ? Math.max(g, gapS.t < 0.25 ? 1 : 0) : 0;
    // 相手に巻き付いた風
    const ek = st.enemy || {}, downed = ek.st === 'down' || (R.enemy && (R.enemy.anim === 'down' || R.enemy.anim === 'fall'));
    const want = eOK && fight && !gapS.on && !downed && speed > 2;
    if (slip.st === 'off' && want) { slip.st = 'on'; slip.grow = 0; } else if (slip.st === 'on' && !want) { if (eOK) { slip.st = 'tear'; slip.t = 0; } else slip.st = 'off'; }
    else if (slip.st === 'tear') { slip.t += adv; if (slip.t > CFG.slip.tear) slip.st = 'off'; }
    if (slip.st === 'on' && eOK) { const e = R.enemy.root.position; slip.ex = e.x; slip.ey = e.y; slip.ez = e.z; slip.grow = Math.min(1, slip.grow + adv / 0.35); }
    if (slip.st !== 'off') {
      const n = low ? 3 : CFG.slip.n, tearK = slip.st === 'tear' ? clamp(slip.t / CFG.slip.tear, 0, 1) : 0, tk = Math.floor(tearK * 3 + 0.001) / 3, hx = hOK ? R.hero.root.position.x : slip.ex - 1, out = slip.ex >= hx ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const sg = slip.st === 'tear' || i % 2 === 0 ? out : -out, yb = 0.34 + i * 0.27, L = (1.15 + 0.22 * ((i * 3) % 5)) * slip.grow * (1 + tearK * 0.8), m = 10, td = slip.st === 'tear' ? slip.t : 0;
        for (let j = 0; j < m; j++) { const q = j / (m - 1), wv = Math.sin(q * 5.5 - real * 8 + i * 1.7);
          TP[j * 3] = slip.ex + sg * (0.3 + 0.2 * Math.sin(Math.min(1, q * 2.4) * Math.PI * 0.5) + 0.22 * q + td * 9 * (0.6 + 0.2 * i)) ; TP[j * 3 + 1] = slip.ey + yb + 0.07 * wv * q + 0.1 * q + td * (1.2 + 0.9 * i) * (0.4 + q); TP[j * 3 + 2] = slip.ez - 0.4 + q * L + td * (4 + 2 * i);
          TW[j] = (0.034 + 0.008 * (i % 3)) * Math.min(1, 0.15 + q * 6) * Math.min(1, (1 - q) * 4 + 0.1) * (1 + tearK * 0.8); TU[j] = q * (0.7 + 0.3 * tearK); TS[j] = q * L + odo * 0.6; }
        sty(0, 20 + i * 3.7, slip.st === 'tear' ? 0.2 : 0, 0.5, tk * 0.5); bands(cEN, cW, cEN); strip(TP, TW, TU, TS, m, 2);
      }
    }
    // 差の線：2枚の板のあいだの路面に、黄の矢羽の破線。差の残りに比例して縮む
    if (gapS.on && eOK && hOK) {
      const h = R.hero.root.position, e = R.enemy.root.position, dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, a0 = 0.3, a1 = a0 + Math.max(0.05, (d - 0.6)) * (0.3 + 0.7 * clamp(gapS.v, 0, 1)) * Math.min(1, gapS.t / 0.08 + 0.3);
      const w = CFG.gapLine.w * (1 + 0.25 * (q12 % 2));
      for (let j = 0; j < 2; j++) { const a = j ? a1 : a0; TP[j * 3] = h.x + ux * a; TP[j * 3 + 1] = 0.035; TP[j * 3 + 2] = h.z + uz * a; TW[j] = w; TU[j] = j; TS[j] = a; }
      sty(2, 3, 0.16); bands(cY); strip(TP, TW, TU, TS, 2, 1, 0, 1, 0);
      // 切先から黄の菱形が滴る（0.5 秒ごと）
      gapS.dripT -= adv; if (gapS.dripT <= 0 && isF(R.hero, 'tip')) { gapS.dripT = 0.5; const p = R.hero.tip(tA); diamond(p.x, p.y, p.z, 0, 0.4, 0, { life: 0.42, size: 0.085, flow: 0.12, g: 7, stretch: 1.7, rot: Math.PI / 2 }); diamond(p.x, p.y + 0.05, p.z, ux * 0.8, 1.2, 0, { life: 0.3, size: 0.055, flow: 0.12, g: 7, c0: cW, c1: cW }); }
    }
    // 刃の通り道：スロー（差）の中で「次の操作」を画で置く。主人公の胸の前から相手の胸へ、黄の細い線＋先端の菱形。差の残りに比例して縮む（残り時間）
    if (gapS.on && eOK && hOK && isF(R.hero, 'chest')) {
      const PC = CFG.path, a = R.hero.chest(tA), ax = a.x, ay = a.y, az = a.z, b = R.enemy.chest(tB), dx = b.x - ax, dy = b.y - ay, dz = b.z - az, d = Math.hypot(dx, dy, dz) || 1, f = clamp(gapS.v, 0, 1) * Math.min(1, gapS.t / 0.1 + 0.25), u0 = Math.min(0.9, 0.38 / d), m = 9;
      const wn = st.gapWarn || 0, pf = st.gapBy === 'perfect', u1 = u0 + (1 - u0) * f, wq = PC.w * (1 + 0.3 * (q12 % 2)) * (pf ? 1.7 : 1) * (wn > 0 ? 1.25 : 1);   // 一拍の差は太い線（長い差＝多く斬れる）。立ち直りの予兆（gapWarn）のあいだは珊瑚色で明滅＝「ここから先は返される」
      if (u1 - u0 > 0.04) {
        for (let j = 0; j < m; j++) { const q = j / (m - 1), u = lerp(u0, u1, q); TP[j * 3] = ax + dx * u; TP[j * 3 + 1] = ay + dy * u + PC.lift * Math.sin(Math.PI * u); TP[j * 3 + 2] = az + dz * u; TW[j] = wq * Math.min(1, 0.35 + q * 3); TU[j] = q; TS[j] = u * d; }
        const wc = wn > 0 && q12 % 2 === 0; sty(0, 4.4, 0.2); if (wc) bands(cT, cW, cT); else bands(cY, cW, cY); strip(TP, TW, TU, TS, m, 2);
        sty(3, 1, 0.22); if (wc) bands(cT, cW); else bands(cY, cW); quad(TP[(m - 1) * 3], TP[(m - 1) * 3 + 1], TP[(m - 1) * 3 + 2], PC.head * (1 + 0.2 * (q12 % 2)), PC.head * 0.62, Math.atan2(dy, Math.hypot(dx, dz)));
      }
    }
    // 刃の光跡：差が開いているあいだ・斬りととどめ（黄）、弾き（白・短い）
    const h = R.hero; if (!hOK || !isF(h, 'tip') || h.drawn === false) { tip.n = 0; return; }
    const an = h.anim, swing = an === 'slash' || an === 'finisher', show = gapS.on || swing || an === 'parry', life = CFG.tip.life * (swing ? 1.5 : an === 'parry' && !gapS.on ? 0.7 : 1), p = h.tip(tA), H = tip.H;
    for (let i = 0; i < tip.n; i++) H[i * 4 + 3] += adv;
    if (tip.n < 2 || (p.x - H[4]) * (p.x - H[4]) + (p.y - H[5]) * (p.y - H[5]) + (p.z - H[6]) * (p.z - H[6]) > 0.0016) { const m = Math.min(tip.n, TIPN - 1); H.copyWithin(4, 0, m * 4); tip.n = m + 1; }
    H[0] = p.x; H[1] = p.y; H[2] = p.z; H[3] = 0; while (tip.n > 1 && H[(tip.n - 1) * 4 + 3] > life) tip.n--;
    if (show && tip.n > 2) { const n = tip.n, w = CFG.tip.w * (swing ? 2 : 1) * juice; let m = 0;
      for (let j = 0; j < n; j++) { const u = clamp(H[j * 4 + 3] / life, 0, 1); TP[m * 3] = H[j * 4]; TP[m * 3 + 1] = H[j * 4 + 1]; TP[m * 3 + 2] = H[j * 4 + 2]; TW[m] = w * (1 - u) * Math.min(1, 0.4 + j * 0.6); TU[m] = u; TS[m] = j * 0.12; m++; }
      sty(0, 6.6, 0.18, 0.5); if (an === 'parry' && !gapS.on) bands(cW, cIC); else bands(cY, cW); strip(TP, TW, TU, TS, m, 2); }
  }

  // ───────── 予兆の印（技ごとに形と位置を変える。docs/70 §6-3） ─────────
  // 横斬り＝刃先の四芒星（char.js）。突き＝相手の刃先から主人公の胸の高さへ走る水平の線（線の下が空いている＝屈む）。足払い＝路面を這う低い弧（弧の上が空いている＝跳ぶ）。
  // 着弾の 0.17 秒前（R.state.tellGlint）は白く太く光る＝「いつ」。操作違いで被弾したら、その印を少し残す（「これが来ていた」）
  const tm = { a: '', until: 0, k: 1 };
  function drawMark(a, k, glint, ghost) {
    const TC = CFG.tell, h = R.hero, e = R.enemy, hp = h.root.position, ep = e.root.position, sd = ep.x >= hp.x ? 1 : -1, gk = glint ? TC.glint : 1, fl = 1 + 0.25 * (q12 % 2), grow = clamp(k * 2.2 + 0.15, 0, 1);
    if (a === 'thrust') {
      const c = isF(h, 'headPos') ? h.headPos(tA) : null, y = c ? c.y - 0.16 : 1.38, x0 = ep.x - sd * 0.25, z0 = ep.z, x1 = hp.x - sd * TC.past, z1 = hp.z, m = 6;   // 首の高さを横切る線（追走の画で主人公の体に隠れない。相手の体から主人公の向こうまで）
      for (let j = 0; j < m; j++) { const q = j / (m - 1) * grow; TP[j * 3] = lerp(x0, x1, q); TP[j * 3 + 1] = y; TP[j * 3 + 2] = lerp(z0, z1, q); TW[j] = TC.thrustW * gk * fl * (j === m - 1 ? 0.25 : 1); TU[j] = q; TS[j] = q * 3; }
      sty(0, 9.1, glint || ghost ? 0 : 0.2); if (glint) bands(cW); else if (ghost) bands(cT); else bands(cT, cW, cT); strip(TP, TW, TU, TS, m, 2);
    } else if (a === 'sweep') {
      const dx = hp.x - ep.x, dz = hp.z - ep.z, d = Math.hypot(dx, dz) || 1, r = d + 0.3, a0 = Math.atan2(dz, dx), sp = TC.arc * grow, m = 11;
      for (let j = 0; j < m; j++) { const q = j / (m - 1), an = a0 + (q * 2 - 1) * sp; TP[j * 3] = ep.x + Math.cos(an) * r; TP[j * 3 + 1] = 0.05; TP[j * 3 + 2] = ep.z + Math.sin(an) * r; TW[j] = TC.sweepW * gk * fl * Math.min(1, 0.3 + 4 * Math.min(q, 1 - q)); TU[j] = q; TS[j] = q * 4; }
      sty(0, 12.3, glint || ghost ? 0 : 0.18); if (glint) bands(cW); else if (ghost) bands(cT); else bands(cT, cW, cT); strip(TP, TW, TU, TS, m, 1, 0, 1, 0);
    }
  }
  function updTell() {
    const st = R.state || EMPTY, tl = st.tell;
    if (!enemyOK() || !heroOK() || R.enemy.tellFx === false) return;
    if (tl && (tl.attack === 'thrust' || tl.attack === 'sweep') && st.phase === 'duel') { tm.a = tl.attack; tm.k = tl.k; drawMark(tl.attack, tl.k, !!st.tellGlint, false); }
    else if (real < tm.until && tm.a) drawMark(tm.a, 1, false, true);
  }

  // ───────── 毎コマ ─────────
  const fin = { on: false, t0: 0, at: -1, prevT: 0, anim: '' };
  let chain = 0, lastSlash = -9;
  function update(dt, rdt) {
    if (dead || !X.enabled) { if (mesh) mesh.visible = false; return; }
    if (!ready) { if (!G.scene || !G.camera || !window.THREE) return; try { init(); tA = new T.Vector3(); tB = new T.Vector3(); tC = new T.Vector3(); } catch (e) { dead = true; console.error('[fx_ribbon] init', e); return; } }
    if (R.state && R.state.paused) return;
    const st = R.state || EMPTY, mo = (R.cfg && R.cfg.motion) || EMPTY; calmFlash = mo.flash === 'off' || mo.flash === 'low';
    real = R.time.real; q12 = Math.floor(real * 12); TI = tierNow(); low = (G.quality || R.cfg.quality) === 'low'; sfx = typeof mo.speedfx === 'number' ? clamp(mo.speedfx, 0, 1.5) : 1;
    juice = typeof st.juice === 'number' && st.juice > 0 ? clamp(st.juice, 0.7, 1.5) : 1;
    speed = (R.cfg.speed || 14) * (R.speedMul === undefined ? 1 : R.speedMul); flow = speed * dt; odo += flow; if (odo > 4096) odo -= 4096;
    const adv = Math.max(dt, rdt * 0.3);   // 効果の歳：ヒットストップ中も少しだけ進める（最初のコマを長く見せつつ、固まらない）
    vn = 0; inn = 0; nrib = 0;
    if (st.enemy && ENEMY[st.enemy.kind]) { const c = tC0 || (tC0 = new T.Color()); c.set(ENEMY[st.enemy.kind]); palU[cEN].set(c.r, c.g, c.b); }
    if (G.UN && G.UN.uInkC) { mat.uniforms.uFxInk.value.copy(G.UN.uInkC.value); } if (G.UN && G.UN.uRes) mat.uniforms.uFxRes.value.copy(G.UN.uRes.value);
    mat.uniforms.uT12.value = (q12 % 1200) / 12;
    // とどめの大弧：相手の倒れる／崩れる動きが始まったコマで出す（combat の時間割が変わっても合う）
    if (fin.on) { const e = R.enemy, t = real - fin.t0, started = e && t > 0.06 && (e.anim !== fin.anim || (e.animT || 0) < fin.prevT - 0.05); if (e) { fin.prevT = e.animT || 0; }
      if (started || t > 0.75) { fin.on = false; spawnArc({ hit: true, big: true, chain: 0, roll: 0.25 }); const s = sideOf(); spawnSmear(s, 0, -0.2, 2.6, 0.95); if (isF(trailApi, 'pulse')) trailApi.pulse(0.6, 0.3); } }
    updTrail(dt, adv); updWind(dt, adv); updGap(dt, adv); updTell(); updSmears(adv); updArcs(adv); updDiamonds(dt, adv);
    const A = geo.attributes; A.position.needsUpdate = true; A.aUV.needsUpdate = true; A.aA.needsUpdate = true; A.aB.needsUpdate = true; A.aC.needsUpdate = true; geo.index.needsUpdate = true;
    if (A.position.updateRange) { A.position.updateRange.count = Math.max(3, vn * 3); A.aUV.updateRange.count = Math.max(2, vn * 2); A.aA.updateRange.count = A.aB.updateRange.count = A.aC.updateRange.count = Math.max(4, vn * 4); geo.index.updateRange.count = Math.max(3, inn); }
    geo.setDrawRange(0, inn); mesh.visible = inn > 0; X.stats.tris = inn / 3; X.stats.ribbons = nrib; X.stats.verts = vn;
  }
  let tC0 = null, calmFlash = false;
  X.update = update;
  // gfx.update の直後（カメラが決まった後）に走る。gfx.js は書き換えない
  if (isF(G, 'update') && !G._fxrWrapped) { const gu = G.update; G.update = function (dt, rdt) { gu.call(G, dt, rdt); try { update(dt, rdt); } catch (e) { if (!dead) { dead = true; console.error('[fx_ribbon]', e); if (mesh) mesh.visible = false; } } }; G._fxrWrapped = true; }

  // ───────── バス ─────────
  const on = (ev, f) => R.bus.on(ev, (d) => { if (ready && !dead && X.enabled) f(d || {}); });
  on('slash', (d) => { chain = real - lastSlash < 1.1 && d.hit ? chain + 1 : 0; lastSlash = real; spawnArc({ hit: !!d.hit, chain });
    const s = sideOf(); if (d.hit) spawnSmear(s, 0, 0, 1.3 + 0.2 * Math.min(chain, 3), 0.72); });
  on('finisher', () => { fin.on = true; fin.t0 = real; fin.anim = R.enemy ? R.enemy.anim : ''; fin.prevT = R.enemy ? (R.enemy.animT || 0) : 0; });
  on('dodge', (d) => { if (d.away) spawnSmear(-sideOf(), 0, 0, 1.2, 0.7); });
  on('parry', (d) => { if (d.perfect) trailApi.pulse(0.35, 0.12); });
  on('tier', (d) => { if (d.up || (typeof d.value === 'number' && typeof d.prev === 'number' && d.value > d.prev)) { trailApi.pulse(0.6, 0.2); X.burst(low ? 5 : 10); } });
  on('gapopen', () => { gapS.evT = real; gapOpen(); }); on('gapclose', () => { gapS.evT = real; gapClose(); });
  on('miss', (d) => { if (d.why === 'wrong' && (d.attack === 'thrust' || d.attack === 'sweep')) { tm.a = d.attack; tm.until = real + CFG.tell.hold; } });   // 操作違い：来ていた技の印を少し残す
  on('duel:start', () => { slip.st = 'off'; gapS.on = false; chain = 0; fin.on = false; tm.until = 0; });
  on('enemy:down', () => { if (slip.st === 'on') { slip.st = 'tear'; slip.t = 0; } gapS.on = false; });
  on('duel:clear', () => { tr.flourT = 0; });
  on('title', () => { tr.n = 0; tr.nB = 0; tip.n = 0; slip.st = 'off'; gapS.on = false; for (let i = 0; i < DN; i++) dia[i].on = false; for (let i = 0; i < WN; i++) wind[i].on = false; for (let i = 0; i < arcs.length; i++) arcs[i].on = false; });
  X._dbg = { gapS, slip, tr, arcs, wind, dia, tip }; X.trail = trailApi; X.tierPulse = () => trailApi.pulse(0.6, 0.2); X.gapOpen = gapOpen; X.gapClose = gapClose;
})();
