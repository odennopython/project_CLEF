// forge_lux.js（GA、docs/146 §10）：鍛冶の演出「納め」の高級化。?lux=0 で前の見た目（forge_osame.js の元の作り）。
//   1. 障子越しの相槌：刀匠（烏帽子・白装束、座って小槌と箸）と向こう槌（立って大槌）の 3D の人形を、炉の火から障子へ影として落とす。
//      影は炉の位置から人形を写した小さい板（赤＝影、緑＝火花）を、紙の描き方でぼかして読む。打つ数と間は段で変わり、高い段は最後に重い一打。打つたびに画が小さく揺れる。
//   2. 十振りの場：黒漆の台、燭台二つ（灯明）、箱の角の丸み、紐の色の段、宝刀より上の箱は開ける前から蓋の合わせ目に光（国宝刀＝金、神器刀＝属性の色）。
//   3. 刀掛けの札：和紙の札（段の色の紐、朱の印・重ねの灯り・玉鋼の粒）を柄の端に下げる。1 回で描く（10 枚を 1 つの形に）。
(function () {
  'use strict';
  const R = window.RIDE = window.RIDE || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const ON = (() => { try { return new URLSearchParams(location.search).get('lux') !== '0'; } catch (e) { return true; } })();
  const hr = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const D2R = Math.PI / 180;

  // ───────────────────────── 相槌の拍（段で数と間。高い段は間を置いて重い一打） ─────────────────────────
  //   m：刀匠の小槌（軽い）、s：向こう槌の大槌（重い）。heavy 1＝国宝刀の締め、2＝神器刀の締め。確定の一振りは大槌の一打だけ
  function beats(tier, sure) {
    const mk = (a) => a.map(([who, t, heavy]) => ({ who, t, heavy: heavy || 0 }));
    if (sure) return { D: 1.0, st: mk([['s', 0.5, 1]]) };
    if (tier <= 1) return { D: 1.0, st: mk([['m', 0.16], ['s', 0.36], ['m', 0.56], ['s', 0.78]]) };
    const five = [['m', 0.14], ['s', 0.32], ['m', 0.5], ['s', 0.68], ['m', 0.86]];
    if (tier === 2) return { D: 1.2, st: mk([...five, ['s', 1.03]]) };
    if (tier === 3) return { D: 1.45, st: mk([...five, ['s', 1.2, 1]]) };
    return { D: 1.6, st: mk([...five, ['s', 1.32, 2]]) };
  }

  // ───────────────────────── 人形（影を落とす形）：骨は手で動かす ─────────────────────────
  function smith(THREE) {
    const fig = new THREE.Scene(), occ = new THREE.MeshBasicMaterial({ color: 0xff0000, depthTest: false, depthWrite: false }), parts = [];
    const add = (g, x, y, z, rz) => { const m = new THREE.Mesh(g, occ); m.position.set(x, y, z || 0); m.rotation.z = rz || 0; fig.add(m); parts.push(m); return m; };
    const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 8);
    const seg = (m, p, ang, len) => { m.position.set(p[0] + Math.cos(ang) * len / 2, p[1] + Math.sin(ang) * len / 2, m.position.z); m.rotation.z = ang - Math.PI / 2; };
    const dir = (a, l) => [Math.cos(a) * l, Math.sin(a) * l];
    const ZM = -0.8, ZS = -1.0, AX = -0.12, MX = -0.66, SX = 0.36;   // 金床・刀匠・向こう槌の位置（影が紙の内に収まるように）   // 刀匠は紙に近く、向こう槌は炉に近い（影が少し大きい）
    // 金床と台、打っている刀
    add(new THREE.CylinderGeometry(0.17, 0.2, 0.2, 12), AX, 0.1, -0.9); add(new THREE.BoxGeometry(0.26, 0.15, 0.2), AX, 0.27, -0.9); add(new THREE.BoxGeometry(0.3, 0.02, 0.1), AX + 0.01, 0.335, -0.9); add(new THREE.BoxGeometry(0.46, 0.012, 0.03), AX - 0.08, 0.352, -0.9, 0.025);   /* 金床：切り株の台に厚い鉄の塊（T 字に見せない） */
    // 刀匠：正座の袴、胴、頭、烏帽子、右腕（小槌）、左腕（箸）、袖
    const mBody = add(cap(0.15, 0.3), MX - 0.02, 0.17, ZM, Math.PI / 2), mBack = add(new THREE.BoxGeometry(0.16, 0.22, 0.2), MX - 0.18, 0.14, ZM, 0.2);
    const mTor = add(cap(0.145, 0.3), 0, 0, ZM), mHead = add(new THREE.SphereGeometry(0.095, 12, 8), 0, 0, ZM), mHat = add(new THREE.CylinderGeometry(0.045, 0.09, 0.3, 10), 0, 0, ZM), mHatT = add(new THREE.SphereGeometry(0.05, 10, 6), 0, 0, ZM);
    const mUa = add(cap(0.05, 0.2), 0, 0, ZM), mFa = add(cap(0.043, 0.19), 0, 0, ZM), mHnd = add(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 6), 0, 0, ZM), mHd = add(new THREE.BoxGeometry(0.06, 0.11, 0.05), 0, 0, ZM), mSl = add(new THREE.BoxGeometry(0.17, 0.2, 0.04), 0, 0, ZM);
    const mUa2 = add(cap(0.05, 0.2), 0, 0, ZM - 0.05), mFa2 = add(cap(0.043, 0.2), 0, 0, ZM - 0.05), mTg = add(new THREE.BoxGeometry(0.3, 0.012, 0.012), 0, 0, ZM - 0.05);
    // 向こう槌：袴（裾が広い）、胴、頭、鉢巻の尾、両腕と大槌
    add(new THREE.CylinderGeometry(0.13, 0.3, 0.82, 12), SX, 0.41, ZS).scale.set(1, 1, 0.5); add(new THREE.BoxGeometry(0.12, 0.05, 0.1), SX - 0.16, 0.025, ZS); add(new THREE.BoxGeometry(0.12, 0.05, 0.1), SX + 0.16, 0.025, ZS);
    const sTor = add(cap(0.16, 0.34), 0, 0, ZS), sHead = add(new THREE.SphereGeometry(0.1, 12, 8), 0, 0, ZS), sTail = add(new THREE.BoxGeometry(0.16, 0.035, 0.02), 0, 0, ZS), sTail2 = add(new THREE.BoxGeometry(0.13, 0.03, 0.02), 0, 0, ZS);
    const sUa = add(cap(0.06, 0.24), 0, 0, ZS), sFa = add(cap(0.05, 0.22), 0, 0, ZS), sHnd = add(new THREE.CylinderGeometry(0.016, 0.016, 0.66, 6), 0, 0, ZS), sHd = add(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10), 0, 0, ZS), sSl = add(new THREE.BoxGeometry(0.2, 0.22, 0.04), 0, 0, ZS);
    // 火花（緑）：打った所から飛ぶ粒。打った瞬間の白い光も一粒（大きく）
    const NP = 220, pos = new Float32Array(NP * 3), br = new Float32Array(NP), sz = new Float32Array(NP), pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aB', new THREE.BufferAttribute(br, 1)); pg.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
    const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aB, aS; varying float vB; void main(){ vB = aB; gl_PointSize = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vB; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d * d) * vB; gl_FragColor = vec4(0.0, a, 0.0, a); }' }));
    pts.frustumCulled = false; fig.add(pts);
    // 影の板（炉から見た人形）。紙の描き方がここを読む
    const rt = new THREE.WebGLRenderTarget(168, 272, { depthBuffer: false }), cam = new THREE.PerspectiveCamera();
    // 紙（障子）：画面いっぱいの板に、紙・火・影・火花・組子を描く
    const FS = `uniform sampler2D uSh; uniform vec2 uRes, uShake, uLp, uAp, uTx; uniform float uT, uFlare, uFl, uA, uWarm; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ return vn(p) * 0.5 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 1.3) * 0.2; }
      vec2 tap(vec2 u, float r){ vec2 o = vec2(0.0); const int N = 12; for (int i = 0; i < N; i++) { float a = float(i) * 2.39996, rr = sqrt((float(i) + 0.5) / float(N)) * r; o += texture2D(uSh, u + vec2(cos(a), sin(a)) * rr * uTx).rg; } return o / float(N); }
      void main(){
        vec2 st = vec2(vU.x, 1.0 - vU.y) + uShake, P0 = vec2(0.06, 0.17), P1 = vec2(0.94, 0.83), pu = (st - P0) / (P1 - P0);
        float asp = uRes.x / uRes.y; vec2 ps = (P1 - P0) * vec2(asp, 1.0);
        vec2 d = (pu - uLp) * ps; float r2 = dot(d, d);
        vec3 fire = mix(vec3(1.0, 0.42, 0.13), vec3(1.0, 0.8, 0.55), clamp(uFlare * 0.4 + uWarm * 0.2, 0.0, 1.0));
        vec2 da = (pu - uAp) * ps; float I = (0.05 + 1.0 * exp(-r2 / 0.06) + 0.26 * exp(-r2 / 0.4)) * uFl * (1.0 + uFlare * 0.6) + exp(-dot(da, da) / 0.004) * (0.35 + uFlare * 0.5);   /* 炉の火：低い所が一番明るく、上は暗い。打つと明るむ。金床の上の焼けた刀も小さく光る */
        vec2 ru = vec2(1.0 - pu.x, 1.0 - pu.y), a1 = tap(ru, 1.6), a2 = tap(ru, 4.5);
        float oc = clamp(a1.r * 0.75 + a2.r * 0.25, 0.0, 1.0), sp = a1.g * 2.4 + a2.g * 1.4;   /* 影は近い所でくっきり・外側でにじむ。火花は紙越しの丸いにじみ */
        float fib = fb(pu * vec2(70.0, 110.0)) * 0.6 + fb(vec2(pu.x * 9.0, pu.y * 160.0 + fb(pu * 6.0) * 4.0)) * 0.4;   /* 和紙の繊維 */
        vec3 paper = fire * I * (1.0 - 0.86 * oc) * (0.78 + 0.36 * fib) + vec3(1.0, 0.78, 0.5) * sp * (0.9 + 0.4 * fib);
        float lx = 0.0065 / (P1.x - P0.x), ly = 0.0065 * asp / (P1.y - P0.y); vec2 g = abs(fract(pu * vec2(4.0, 6.0) + 0.5) - 0.5) / vec2(4.0, 6.0);
        float kum = max(1.0 - smoothstep(lx * 0.55, lx, g.x), 1.0 - smoothstep(ly * 0.55, ly, g.y)), edge = max(smoothstep(lx * 0.55, lx, g.x) * (1.0 - smoothstep(lx, lx * 1.6, g.x)), 0.0);
        vec3 wood = vec3(0.04, 0.026, 0.017) * (0.8 + 0.4 * vn(pu * vec2(4.0, 300.0)));
        vec3 col = mix(paper, wood, kum) + fire * I * edge * 0.05;
        vec2 q = max(P0 - st, st - P1); float out1 = max(q.x * asp, q.y);
        if (out1 > 0.0) { float fr = 1.0 - smoothstep(0.0, 0.012, out1); col = mix(vec3(0.02, 0.014, 0.01) + fire * 0.04 * exp(-out1 * 18.0) * uFl, vec3(0.05, 0.033, 0.022), fr); }   /* 外の枠と、暗い部屋（紙の周りに火の色がわずかに漏れる） */
        col = col / (1.0 + col * 0.45); gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), uA); }`;
    const pm = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uSh: { value: rt.texture }, uRes: { value: new THREE.Vector2(390, 844) }, uShake: { value: new THREE.Vector2() }, uLp: { value: new THREE.Vector2(0.5, 0.8) }, uAp: { value: new THREE.Vector2(0.5, 0.8) }, uTx: { value: new THREE.Vector2(1 / 168, 1 / 272) }, uT: { value: 0 }, uFlare: { value: 0 }, uFl: { value: 1 }, uA: { value: 1 }, uWarm: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS });
    const pS = new THREE.Scene(), pC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pm); quad.frustumCulled = false; pS.add(quad);
    // 振りの量 k（0＝打った所、1＝振りかぶった所）。打つ前にゆっくり振りかぶり、最後の 0.07 秒で速く振り下ろす。重い一打は深く振りかぶる
    const swingK = (t, st, who) => { const mine = st.filter((s) => s.who === who); let k = 0.25;
      for (const s of mine) { const w = s.heavy ? 0.42 : who === 's' ? 0.2 : 0.13, top = s.heavy ? 1.1 : 1;
        if (t >= s.t - w && t < s.t - 0.07) return 0.25 + (top - 0.25) * ease((t - (s.t - w)) / (w - 0.07));
        if (t >= s.t - 0.07 && t < s.t) { const x = (t - (s.t - 0.07)) / 0.07; return top * (1 - x * x); }
        if (t >= s.t && t < s.t + 0.2) k = 0.25 * sm(0.04, 0.2, t - s.t); }
      return k; };
    const IMP = [AX - 0.02, 0.36, -0.9];
    function pose(t, st) {
      // 刀匠
      const km = swingK(t, st, 'm'), lean = 0.12 + 0.12 * (1 - Math.min(1, km)), th = Math.PI / 2 - lean, hip = [MX, 0.3];
      seg(mTor, hip, th, 0.42); const sh = [hip[0] + Math.cos(th) * 0.4, hip[1] + Math.sin(th) * 0.4], hd = [hip[0] + Math.cos(th) * 0.6, hip[1] + Math.sin(th) * 0.6];
      mHead.position.set(hd[0], hd[1], ZM); const ha = th - Math.PI / 2 + 0.38; mHat.position.set(hd[0] - Math.sin(ha) * 0.17, hd[1] + Math.cos(ha) * 0.17, ZM); mHat.rotation.z = ha; mHatT.position.set(hd[0] - Math.sin(ha) * 0.31, hd[1] + Math.cos(ha) * 0.31, ZM);   /* 烏帽子：高く、後ろへ傾く（先は丸い） */
      const fm = (-40 + (75 + 40) * Math.min(1.1, km)) * D2R, hand = [sh[0] + Math.cos(fm) * 0.36, sh[1] + Math.sin(fm) * 0.36], mid = [(sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2], el = [mid[0] + Math.sin(fm) * 0.06, mid[1] - Math.cos(fm) * 0.06];
      seg(mUa, sh, Math.atan2(el[1] - sh[1], el[0] - sh[0]), 0.2); seg(mFa, el, Math.atan2(hand[1] - el[1], hand[0] - el[0]), 0.2);
      const fh = fm - 0.35; seg(mHnd, hand, fh, 0.26); mHd.position.set(hand[0] + Math.cos(fh) * 0.25, hand[1] + Math.sin(fh) * 0.25, ZM); mHd.rotation.z = fh;
      mSl.position.set(el[0] - 0.03, el[1] - 0.08, ZM); mSl.rotation.z = 0.1;   /* 袖は下へ垂れる */
      const sh2 = [sh[0] + 0.02, sh[1] - 0.02], h2 = [AX - 0.3, 0.44], e2 = [(sh2[0] + h2[0]) / 2 - 0.02, (sh2[1] + h2[1]) / 2 - 0.08];
      seg(mUa2, sh2, Math.atan2(e2[1] - sh2[1], e2[0] - sh2[0]), Math.hypot(e2[0] - sh2[0], e2[1] - sh2[1])); seg(mFa2, e2, Math.atan2(h2[1] - e2[1], h2[0] - e2[0]), Math.hypot(h2[0] - e2[0], h2[1] - e2[1]));
      seg(mTg, h2, Math.atan2(0.36 - h2[1], AX - 0.04 - h2[0]), 0.3); mTg.rotation.z += Math.PI / 2;   /* 箸で刀を押さえる */
      // 向こう槌
      const ks = swingK(t, st, 's'), lk = Math.min(1.1, ks), sl = 0.42 - 0.46 * lk / 1.1, th2 = Math.PI / 2 + sl, hip2 = [SX, 0.84];
      seg(sTor, hip2, th2, 0.5); const ss = [hip2[0] + Math.cos(th2) * 0.46, hip2[1] + Math.sin(th2) * 0.46], hh = [hip2[0] + Math.cos(th2) * 0.68, hip2[1] + Math.sin(th2) * 0.68];
      sHead.position.set(hh[0], hh[1], ZS); const fl = Math.sin(t * 17) * 0.08; sTail.position.set(hh[0] + 0.12, hh[1] + 0.01, ZS); sTail.rotation.z = -0.5 + fl; sTail2.position.set(hh[0] + 0.11, hh[1] - 0.03, ZS); sTail2.rotation.z = -0.85 + fl;   /* 鉢巻の尾 */
      const fs = (244 - (244 - 100) * lk) * D2R, hs = [ss[0] + Math.cos(fs) * 0.46, ss[1] + Math.sin(fs) * 0.46], ms = [(ss[0] + hs[0]) / 2, (ss[1] + hs[1]) / 2], es = [ms[0] - Math.sin(fs) * 0.07, ms[1] + Math.cos(fs) * 0.07];
      seg(sUa, ss, Math.atan2(es[1] - ss[1], es[0] - ss[0]), 0.24); seg(sFa, es, Math.atan2(hs[1] - es[1], hs[0] - es[0]), 0.24);
      seg(sHnd, hs, fs, 0.64); sHd.position.set(hs[0] + Math.cos(fs) * 0.64, hs[1] + Math.sin(fs) * 0.64, ZS); sHd.rotation.z = fs;
      sSl.position.set(es[0] + 0.02, es[1] - 0.09, ZS); sSl.rotation.z = -0.1;
      // 火花：打った数だけ、決まった乱数で（毎回同じ）
      let n = 0;
      st.forEach((s, si) => { const age = t - s.t; if (age < 0 || age > 0.75) return; const N = s.heavy === 2 ? 90 : s.heavy ? 70 : s.who === 's' ? 30 : 14;
        if (n < NP) { pos.set([IMP[0], IMP[1] + 0.02, IMP[2]], n * 3); br[n] = Math.exp(-age / (s.heavy ? 0.11 : 0.06)) * 1.5; sz[n] = s.heavy ? 34 : 20; n++; }   /* 打った瞬間の光 */
        for (let j = 0; j < N && n < NP; j++) { const life = 0.3 + 0.4 * hr(j + si * 31, 3); if (age > life) continue; const an = (10 + 160 * hr(j + si * 7, 5)) * D2R, v = (1.4 + 2.6 * hr(j + si * 13, 7)) * (s.heavy ? 1.3 : 1), vz = (hr(j + si * 3, 9) - 0.3) * 1.4;
          pos.set([IMP[0] + Math.cos(an) * v * age, IMP[1] + Math.sin(an) * v * age - 4.9 * age * age, IMP[2] + vz * age], n * 3); br[n] = (1 - age / life) * (0.7 + 0.5 * hr(j, 11)); sz[n] = 2.6 + 1.8 * hr(j, 13); n++; } });
      for (let i = n; i < NP; i++) br[i] = 0; pg.attributes.position.needsUpdate = true; pg.attributes.aB.needsUpdate = true; pg.attributes.aS.needsUpdate = true; pg.setDrawRange(0, Math.max(1, n));
    }
    let last = null;
    return {
      // r：描き手、t：B1 の時刻、plan：beats() の結果、a：重ねの濃さ（0〜1）。主の場を描いた後に、上へ重ねる
      render(r, t, plan, a) { if (a <= 0) return; const st = plan.st, sz2 = r.getSize(new THREE.Vector2()), W = sz2.x, H = sz2.y;
        pose(t, st);
        // 炉の光の位置（ゆらぐ＝影も揺れる）と、紙の広さ（画面の比に合わせる）
        const lx = -0.08 + 0.018 * Math.sin(t * 23) + 0.01 * Math.sin(t * 37 + 1), ly = 0.5 + 0.012 * Math.sin(t * 31 + 2), lz = -3.0, X0 = -1.22, X1 = 1.12, Y0 = -0.34, Y1 = Y0 + (X1 - X0) * (0.66 * H) / (0.88 * W);
        const n = 0.05, d = -lz; cam.position.set(lx, ly, lz); cam.up.set(0, 1, 0); cam.lookAt(lx, ly, 0); cam.updateMatrixWorld();
        cam.projectionMatrix.makePerspective(-(X1 - lx) * n / d, -(X0 - lx) * n / d, (Y1 - ly) * n / d, (Y0 - ly) * n / d, n, 8); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        // 打った光・揺れ
        let flare = 0, shx = 0, shy = 0; for (const s of st) { const g = t - s.t; if (g < 0) continue; const k = s.heavy === 2 ? 1.5 : s.heavy ? 1.2 : s.who === 's' ? 0.6 : 0.35; flare += k * Math.exp(-g / (s.heavy ? 0.2 : 0.1)); const am = s.heavy ? 0.007 : s.who === 's' ? 0.0026 : 0.0009, e = am * Math.exp(-g / 0.09); shx += e * Math.sin(g * 95 + s.t * 7); shy += e * Math.cos(g * 77); }
        const cc = new THREE.Color(), ca = r.getClearAlpha(), rt0 = r.getRenderTarget(), ac = r.autoClear; r.getClearColor(cc);
        r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(fig, cam);
        const U = pm.uniforms; U.uRes.value.set(W, H); U.uShake.value.set(shx, shy); U.uLp.value.set((lx - X0) / (X1 - X0), (Y1 - ly) / (Y1 - Y0)); const ax = lx + (AX - lx) * d / (d - 0.9), ay = ly + (0.36 - ly) * d / (d - 0.9); U.uAp.value.set((ax - X0) / (X1 - X0), (Y1 - ay) / (Y1 - Y0)); U.uT.value = t; U.uFlare.value = flare; U.uFl.value = 0.88 + 0.07 * Math.sin(t * 29) + 0.05 * Math.sin(t * 43 + 1.3); U.uA.value = a; U.uWarm.value = plan.st.some((s) => s.heavy) ? sm(plan.D - 0.5, plan.D, t) : 0;
        r.setRenderTarget(null); r.autoClear = false; r.render(pS, pC); r.autoClear = ac; r.setRenderTarget(rt0); r.setClearColor(cc, ca); last = t; },
      dispose() { rt.dispose(); pm.dispose(); occ.dispose(); pg.dispose(); pts.material.dispose(); quad.geometry.dispose(); fig.traverse((m) => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); },
      _parts: parts.length };
  }

  // ───────────────────────── 箱の形：角の丸い身と蓋（押し出し） ─────────────────────────
  function rrect(THREE, w, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  function boxBody(THREE, BL, BW, BH, T) {   // 身：外は角の丸い四角、内はくり抜き。底を足す。押し出しの向き（z）を上（y）へ
    const outer = rrect(THREE, BL, BW, 0.01); outer.holes.push(rrect(THREE, BL - 2 * T, BW - 2 * T, 0.003));
    const g1 = new THREE.ExtrudeGeometry(outer, { depth: BH - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 3 });
    const g2 = new THREE.ExtrudeGeometry(rrect(THREE, BL - 0.004, BW - 0.004, 0.009), { depth: T, bevelEnabled: false, curveSegments: 3 });
    for (const g of [g1, g2]) g.rotateX(-Math.PI / 2); g1.translate(0, 0.002, 0); return [g1, g2]; }
  function boxLid(THREE, BL, BW, th) { const g = new THREE.ExtrudeGeometry(rrect(THREE, BL - 0.006, BW - 0.006, 0.01), { depth: th - 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 3 }); g.rotateX(-Math.PI / 2); g.translate(0, -th / 2 + 0.003, 0); return g; }

  // 真田紐の色（段で一意）：侍刀 生成り、名刀 藍、宝刀以上 紫（国宝刀以上は金の房が付く）
  const RIB = ['#e8e0cf', '#2f4b7e', '#5b3c7e', '#5b3c7e', '#5b3c7e'];
  // 蓋の合わせ目から漏れる光（国宝刀＝金、神器刀＝属性の色）。蓋が開くまで、ゆっくり脈打つ
  function seam(THREE, BL, BW, y, col) {
    const parts = [], t = 0.005, hgt = 0.011; for (const [w, d, x, z] of [[BL + 0.004, t, 0, BW / 2 + 0.001], [BL + 0.004, t, 0, -BW / 2 - 0.001], [t, BW, BL / 2 + 0.001, 0], [t, BW, -BL / 2 - 0.001, 0]]) { const g = new THREE.BoxGeometry(w, hgt, d); g.translate(x, y, z); parts.push(g); }
    const P = [], I = []; let b = 0; for (const g of parts) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) P.push(p.getX(i), p.getY(i), p.getZ(i)); for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + b); b += p.count; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Vector3(...col) }, uA: { value: 0 } },
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ gl_FragColor = vec4(uC * uA * 2.2, uA); }' })); }

  // ───────────────────────── 十振りの場：黒漆の台と、燭台二つ（灯明の炎は板に描く） ─────────────────────────
  function flameMat(THREE) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uS: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uA, uS; varying vec2 vU; void main(){ vec2 p = vU - vec2(0.5, 0.28); float sw = sin(uT * 9.0 + uS) * 0.03 * p.y * 3.0; p.x += sw;
      float fl = length(vec2(p.x * 3.4 / max(0.25, 1.0 - p.y * 1.6), (p.y < 0.0 ? p.y * 2.6 : p.y * 1.15))); float core = exp(-fl * fl * 9.0), body = exp(-fl * fl * 2.4), halo = exp(-dot(p, p) * 9.0) * 0.35;
      vec3 c = vec3(1.0, 0.95, 0.8) * core + vec3(1.0, 0.55, 0.18) * body * 0.9 + vec3(1.0, 0.5, 0.2) * halo; float a = clamp(core + body * 0.8 + halo, 0.0, 1.0) * uA; gl_FragColor = vec4(c * uA, a); }` }); }
  function hall(THREE, matF, U0, o) {   // o：{ w, z0, z1, x0, x1 }（台の広さ）、燭台の位置
    const M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), parts = [], cand = [], g = new THREE.Group();
    const dais = (x0, x1, z0, z1) => { const geo = new THREE.BoxGeometry(x1 - x0, 0.06, z1 - z0); geo.translate((x0 + x1) / 2, 0.03, (z0 + z1) / 2); return geo; };   /* 黒漆の台（高さ 6cm、縁に灯明の照り） */
    parts.push(...o.dais.map((d) => dais(...d)));
    const L = o.lamps; for (const [x, z] of L) { const a = new THREE.CylinderGeometry(0.07, 0.085, 0.025, 16); a.translate(x, 0.0125, z); const b = new THREE.CylinderGeometry(0.009, 0.012, 0.56, 8); b.translate(x, 0.3, z); const c = new THREE.CylinderGeometry(0.045, 0.03, 0.014, 16); c.translate(x, 0.585, z); parts.push(a, b, c);
      const cd = new THREE.CylinderGeometry(0.011, 0.012, 0.06, 10); cd.translate(x, 0.622, z); cand.push(cd); }
    const mg = (list) => { const P = [], N = [], I = []; let b = 0; for (const q of list) { const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } for (let i = 0; i < q.index.count; i++) I.push(q.index.getX(i) + b); b += p.count; q.dispose(); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); gg.setIndex(I); return gg; };
    const stand = new THREE.Mesh(mg(parts), matF(THREE, U0, 5)), candle = new THREE.Mesh(mg(cand), matF(THREE, U0, 4, { a: '#efe6d2', b: '#e2d6bb' })); g.add(stand, candle);
    const fl = L.map(([x, z], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.16), flameMat(THREE)); m.position.set(x, 0.68, z); m.material.uniforms.uS.value = i * 2.1; g.add(m); return m; });
    return { g, fl, pos: L.map(([x, z]) => [x, 0.69, z]) }; }

  // ───────────────────────── 刀掛けの札（和紙）：10 枚を 1 枚の絵（アトラス）と 1 つの形で ─────────────────────────
  function tags(THREE, items, KM) {   // items：{ x, y, z（札の上の吊り点）, ex, ey, ez（柄の端）, col（段の色）, mark：'new'|'kas'|'cap', kas }
    const n = items.length, CW = 64, CH = 128, cv = document.createElement('canvas'); cv.width = CW * n; cv.height = CH; const x = cv.getContext('2d');
    items.forEach((it, i) => { const X = i * CW; x.fillStyle = '#ebe2cc'; x.fillRect(X + 4, 0, CW - 8, CH);
      for (let j = 0; j < 260; j++) { x.fillStyle = `rgba(110,80,40,${0.05 + 0.08 * hr(j + i * 300, 3)})`; x.fillRect(X + 4 + hr(j + i * 300, 5) * (CW - 8), hr(j + i * 300, 7) * CH, 1, 1 + 2 * hr(j, 9)); }   /* 和紙の地 */
      x.fillStyle = it.col; x.fillRect(X + 4, 0, CW - 8, 13); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(X + 4, 13, CW - 8, 2);   /* 上に段の色 */
      x.fillStyle = '#2a1d12'; x.beginPath(); x.arc(X + CW / 2, 7, 3, 0, Math.PI * 2); x.fill();
      const cx = X + CW / 2, cy = 74;
      if (it.mark === 'new') { x.fillStyle = '#a3301d'; x.beginPath(); x.arc(cx, cy, 21, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#efe4cf'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 17, 0, Math.PI * 2); x.stroke();
        x.fillStyle = '#f3e9d6'; x.font = '700 22px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('新', cx, cy + 1); }   /* 朱の印（初入手） */
      else if (it.mark === 'cap') { const g = x.createRadialGradient(cx - 5, cy - 6, 2, cx, cy, 18); g.addColorStop(0, '#fff1c0'); g.addColorStop(0.5, '#d9a63e'); g.addColorStop(1, '#7a5418'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 17, 13, -0.3, 0, Math.PI * 2); x.fill(); }   /* 玉鋼の粒（上限） */
      else for (let j = 0; j < KM; j++) { const on = j < it.kas, Y = cy + 30 - j * 20; x.save(); x.translate(cx, Y); x.rotate(Math.PI / 4); if (on) { const g = x.createLinearGradient(-7, -7, 7, 7); g.addColorStop(0, '#ffe7a6'); g.addColorStop(1, '#a8741e'); x.fillStyle = g; x.fillRect(-7, -7, 14, 14); } x.strokeStyle = on ? '#6b4a14' : 'rgba(110,80,40,0.55)'; x.lineWidth = 2; x.strokeRect(-7, -7, 14, 14); x.restore(); } });   /* 重ねの灯り（下から灯る） */
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    const TW = 0.044, TH = 0.088, P = [], UV = [], PV = [], PH = [], I = [];
    items.forEach((it, i) => { const b = i * 4, u0 = (i * CW + 4) / cv.width, u1 = ((i + 1) * CW - 4) / cv.width;
      for (const [dx, dy, u, v] of [[-TW / 2, 0, u0, 1], [TW / 2, 0, u1, 1], [TW / 2, -TH, u1, 0], [-TW / 2, -TH, u0, 0]]) { P.push(it.x + dx, it.y + dy, it.z); UV.push(u, v); PV.push(it.x, it.y, it.z); PH.push(i * 1.7); }
      I.push(b, b + 2, b + 1, b, b + 3, b + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aPiv', new THREE.Float32BufferAttribute(PV, 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(PH, 1)); g.setIndex(I);
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { uMap: { value: tex }, uT: { value: 0 }, uA: { value: 0 }, uL: { value: 1 } },
      vertexShader: 'attribute vec3 aPiv; attribute float aPh; uniform float uT; varying vec2 vU; void main(){ vU = uv; vec3 p = position - aPiv; float a = 0.07 * sin(uT * 1.9 + aPh); p = vec3(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a), p.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + aPiv, 1.0); }',
      fragmentShader: 'uniform sampler2D uMap; uniform float uA, uL; varying vec2 vU; void main(){ vec4 c = texture2D(uMap, vU); float sh = 0.75 + 0.25 * vU.y; gl_FragColor = vec4(c.rgb * uL * sh, c.a * uA); }' }));   /* 札は少し揺れる */
    const LP = [], LC = [], col = new THREE.Color(); items.forEach((it) => { col.set(it.col); LP.push(it.ex, it.ey, it.ez, it.x, it.y, it.z); LC.push(col.r, col.g, col.b, col.r, col.g, col.b); });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(LC, 3));
    const cord = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0 }));
    return { mesh, cord, set(t, a, L) { mesh.material.uniforms.uT.value = t; mesh.material.uniforms.uA.value = a; mesh.material.uniforms.uL.value = L; cord.material.opacity = a; }, dispose() { tex.dispose(); g.dispose(); lg.dispose(); mesh.material.dispose(); cord.material.dispose(); } }; }

  R.forgeLux = { ON, beats, smith, boxBody, boxLid, RIB, seam, hall, tags };
})();
