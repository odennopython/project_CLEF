// gfx.js：描画の土台（レンダラ・2階調の塗り・墨線・カメラリグ・焼いた空・演出の重ね画面・火花・軌跡）。担当A。docs/59 の契約を守って拡張する。
// 方針（docs/57 道B）：絵具は物体空間に置く（筆むら・焼いた空）。画面空間で触るのは線・周辺減光・インパクトフレームだけ。合成パスは持たない（全部フォワードの1パス）。
(() => {
  const R = window.RIDE, T = THREE, U = R.util;
  const G = R.gfx;
  const C = { sun: new T.Color('#fff1d6'), shade: new T.Color('#4d4fa8'), ink: new T.Color('#1b1c4a'), acc: '#ffd21f', rim: new T.Color('#fffbe8'), fog: new T.Color('#cfe6f7') };
  const LIGHT = new T.Vector3(0.55, 0.62, 0.4).normalize();   // 光の来る向き（world.js の setTheme が書き換える。参照は同じ物）
  const v3 = (c) => new T.Vector3(c.r, c.g, c.b);
  // 全材質で共有する uniform（パレット・光・霧・演出）
  const UN = {
    uLv: { value: new T.Vector3() }, uSun: { value: v3(C.sun) }, uShade: { value: v3(C.shade) }, uRes: { value: new T.Vector2(1, 1) },
    uRimC: { value: v3(C.rim) }, uInkC: { value: v3(C.ink) }, uFog: { value: v3(C.fog) }, uFogP: { value: new T.Vector4(26, 1 / 190, 0.94, 0) },
    uSunC: { value: v3(C.sun) }, uShadeC: { value: v3(C.shade) }, uRimG: { value: 0 }, uHeroL: { value: new T.Vector4(1, 0.85, 0.5, 0) }, uDrainS: { value: new T.Vector4(0.5, 0.5, 0, 0) },
    uFx: { value: 0 }, uVig: { value: 0.3 }, uGlow: { value: 0 }, uPx: { value: 1 }, uSkyRef: { value: new T.Vector3(0.6, 0.8, 1) }, uPulse: { value: 1 },
  };
  G.UN = UN;
  // ── GLSL の共通部品 ──
  const NOISE = `float h3(vec3 p){ p = fract(p*0.3183+0.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }`;
  // finish：霧 → 周辺の墨 → インパクトフレーム（1=白地に墨と網点／2=墨地に白／3=反転／4=黄と墨）
  const FINISH = `uniform vec3 uFog, uInkC; uniform vec4 uFogP, uDrainS; uniform vec2 uRes; uniform float uFx, uVig;
    float fogOf(float depth){ float f = clamp((depth-uFogP.x)*uFogP.y, 0., 1.); return f*(2.-f)*uFogP.z; }
    float halftone(){ vec2 g = gl_FragCoord.xy*(64./uRes.y); g = vec2(g.x+g.y, g.x-g.y); return step(length(fract(g)-.5), .36); }
    vec3 finish(vec3 col, float lit, float f){
      float ch = step(1.5, lit); lit -= 2.*ch;   // 人物の材質は lit+2 で呼ぶ（人物かどうかを finish に伝える）
      col = mix(col, uFog, f);
      if (uDrainS.w > 0. && ch < .5) { vec2 dq = gl_FragCoord.xy/uRes - uDrainS.xy; dq.x *= uRes.x/uRes.y; float g = dot(col, vec3(.3,.55,.15)); col = mix(col, vec3(g)*vec3(.95,.98,1.08) + .03, uDrainS.w*(.14 + .86*smoothstep(uDrainS.z, uDrainS.z*.3, length(dq)))); }   // 無風のまわり：街の色が抜ける（人物は抜かない＝ナギだけが色を持つ）
      vec2 q = gl_FragCoord.xy/uRes-.5; q.x *= .82; col = mix(col, uInkC*.55, smoothstep(.16,.5,dot(q,q))*uVig);
      if (uFx > .5) {
        float L = max(lit, smoothstep(.25,.6,f)), tone = max(L, 1.-halftone());
        if (uFx < 1.5) col = mix(uInkC, vec3(1.), tone);
        else if (uFx < 2.5) col = mix(vec3(1.), uInkC*.6, tone);
        else if (uFx < 3.5) col = ch > .5 ? mix(vec3(1.,.824,.122), vec3(1.), step(.5, lit)) : mix(vec3(.02,.02,.07), vec3(.22,.24,.66), (1.-L)*halftone());   // 完璧な弾き：墨の地に白い線、人物は白と黄（淡い反転をやめた。白い面は人物だけ＝大きな白の明滅にしない）
        else col = mix(uInkC, vec3(1.,.824,.122), step(.5, L));
      }
      return col;
    }`;
  // ── 人物・小物用の2階調の塗り（1物体1色。uniform で色を持つ） ──
  const TOON_V = `uniform float uSeed; varying vec3 vN, vO, vV;
    void main(){ vN = normalize(normalMatrix*normal);
      vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vO = position*s + uSeed;   // 物体空間（拡大だけ反映）＝むらが物に貼り付く
      vec4 mv = modelViewMatrix*vec4(position,1.); vV = mv.xyz; gl_Position = projectionMatrix*mv; }`;
  const TOON_F = `uniform vec3 uBase, uSunC, uShadeC, uLv, uRimC; uniform float uFlat, uTh, uForce, uBrush, uFlash, uRim, uRimG; varying vec3 vN, vO, vV;
    ${NOISE} ${FINISH}
    void main(){
      vec3 N = normalize(vN); float d = dot(N, uLv)*.5+.5; float aa = fwidth(d)*.9+.004;
      float lit = uForce < 0. ? smoothstep(uTh-aa, uTh+aa, d) : uForce;
      float m = uBrush > 0. ? n3(vO*1.3)*.6 + n3(vO*5.1)*.4 - .5 : 0.;
      vec3 base = uBase*(1.+m*uBrush);
      float lum = dot(uBase, vec3(.3,.5,.2));
      vec3 sh = mix(base*uShadeC*1.55, uShadeC*.85, uFlat*smoothstep(.1,.6,lum));   // 陰：色相を藍へ。暗い色は潰さない（陰が光より明るくならない）
      vec3 col = mix(sh, base*uSunC, lit);
      float rimK = max(uRim, uRimG);
      if (rimK > 0.) { float fr = 1.-abs(dot(N, normalize(-vV))); float ra = fwidth(fr)+.01; col = mix(col, uRimC, smoothstep(.66-ra,.66+ra, fr*(.55+.45*d))*rimK); }   // 光の側の縁だけ
      col = mix(col, vec3(1.), uFlash);
      gl_FragColor = vec4(finish(col, lit, fogOf(-vV.z)*.6), 1.);
    }`;
  let seedN = 0;
  // 2階調の塗りの材質。o: { flat（陰の中の色差を潰す量）, th（光と陰の境）, force（-1=計算／0=常に陰／1=常に光）, brush（筆むらの量）, rim（縁の光 0..1）, ink（0=線なし／'thin'／'mid'／'bold'）, side }
  G.toon = (hex, o) => {
    o = o || {}; const c = new T.Color(hex);
    return new T.ShaderMaterial({ extensions: { derivatives: true }, vertexShader: TOON_V, fragmentShader: TOON_F, side: o.side !== undefined ? o.side : T.FrontSide,
      uniforms: Object.assign({ uBase: { value: new T.Vector3(c.r, c.g, c.b) }, uFlat: { value: o.flat !== undefined ? o.flat : 0.45 }, uTh: { value: o.th || 0.52 }, uForce: { value: o.force !== undefined ? o.force : -1 }, uBrush: { value: o.brush !== undefined ? o.brush : 0.1 }, uFlash: { value: 0 }, uRim: { value: o.rim || 0 }, uSeed: { value: (seedN++ * 7.31) % 97 } }, UN) });
  };
  // 墨線（背面法）。太さは画面の高さ720を基準にした画素（端末の解像度によらず同じ見た目）
  const OUT_F = `uniform vec3 uCol; uniform float uUseInk; varying float vD; ${FINISH}
    void main(){ vec3 c = mix(uCol, uInkC, uUseInk); if (uFx > .5) c = uFx < 1.5 ? uInkC : (uFx < 3.5 ? vec3(1.) : uInkC); else { c = mix(c, uFog, fogOf(vD)); } gl_FragColor = vec4(c, 1.); }`;
  const outlineMat = (px, hex) => new T.ShaderMaterial({ side: T.BackSide, uniforms: Object.assign({ uW: { value: px }, uCol: { value: hex ? v3(new T.Color(hex)) : new T.Vector3() }, uUseInk: { value: hex ? 0 : 1 } }, UN),
    vertexShader: 'uniform float uW, uPx; uniform vec2 uRes; varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vec3 n = normalize(normalMatrix*normal); vec4 c = projectionMatrix*mv; vec2 dir = normalize((projectionMatrix*vec4(n,0.)).xy + 1e-5); c.xy += dir*uW*uPx*2./uRes*c.w; gl_Position = c; }',
    fragmentShader: OUT_F });
  G.OUT = { thin: outlineMat(1.3), mid: outlineMat(2.0), bold: outlineMat(3.0) };
  G.outlineMat = outlineMat;
  // 墨線つきのメッシュ
  G.mesh = (geo, hex, o) => { o = o || {}; const m = new T.Mesh(geo, G.toon(hex, o)); if (o.ink !== 0) m.add(new T.Mesh(geo, G.OUT[o.ink || 'mid'])); return m; };
  G.GEO = { cyl: new T.CylinderGeometry(1, 1, 1, 10, 1, true), sph: new T.SphereGeometry(1, 12, 9), box: new T.BoxGeometry(1, 1, 1) };
  const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  G.V = V;
  // 二点のあいだの太い棒（両端が丸い）。g.set(a, b, r2) で更新
  const _d = V(0, 0, 0);
  G.seg = (r, hex, o) => {
    const g = new T.Group(), cyl = G.mesh(G.GEO.cyl, hex, o), s1 = G.mesh(G.GEO.sph, hex, o), s2 = G.mesh(G.GEO.sph, hex, o); g.add(cyl, s1, s2);
    g.set = (a, b, r2) => { _d.copy(b).sub(a); const L = Math.max(1e-4, _d.length()); cyl.position.copy(a).add(b).multiplyScalar(0.5); cyl.scale.set(r, L, r); cyl.quaternion.setFromUnitVectors(UP, _d.normalize()); s1.position.copy(a); s1.scale.setScalar(r); s2.position.copy(b); s2.scale.setScalar(r2 || r); };
    return g;
  };
  G.ik2 = (root, target, l1, l2, bend) => {
    const d = target.clone().sub(root); let L = d.length(); L = Math.min(Math.max(L, 0.05), (l1 + l2) * 0.999); d.normalize();
    const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const e = bend.clone().addScaledVector(d, -bend.dot(d)).normalize();
    return root.clone().addScaledVector(d, a).addScaledVector(e, hh);
  };

  // ── 街（world.js）用の材質：1区画＝数回の描画にまとめるため、色・陰の扱い・発光を頂点に持つ ──
  // 属性：color（RGB）、aP（x: 0=計算／0.5=常に陰／1=常に光、y: 筆むら、z: 光の境のむら（葉）、w: 墨線の太さ）、aOcc（建物の落ち影の中=1）、aGlow（夜の発光色と量）、uv（絵の台帳）、aOut（墨線を押し出す向き）
  const WORLD_V = `attribute vec3 color; attribute vec4 aP; attribute float aOcc; attribute vec4 aGlow;
    varying vec3 vN, vO, vC; varying vec4 vP; varying float vD, vOcc; varying vec4 vG; varying vec2 vUv, vM;
    void main(){ vN = normalize(normalMatrix*normal); vO = position; vC = color; vP = aP; vOcc = aOcc; vG = aGlow; vUv = uv;
      vM = abs(normal.y) > .7 ? vec2(position.x*.7 + 3., position.z*.16) : vec2(position.x*.8 + position.z*.6, position.y*.26 + position.z*.03);   // 筆むらの向き：壁は縦に、路面は道なりに流れる
      vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`;
  const WORLD_F = `uniform vec3 uSun, uShade, uLv, uSkyRef; uniform float uGlow; uniform sampler2D uAtlas;
    uniform sampler2D uNoise; varying vec3 vN, vO, vC; varying vec4 vP; varying float vD, vOcc; varying vec4 vG; varying vec2 vUv, vM;
    ${FINISH}
    void main(){
      vec4 tx = texture2D(uAtlas, vUv);
      #ifndef OPQ
      if (tx.a < .5) discard;   // 切り抜き（標識・落書き・ひび等）だけ。不透明な面は OPQ の材質で描く（discard があると Apple の GPU で隠面消去が効かない）
      #endif
      vec3 N = normalize(vN);
      // 筆むら：物体空間の大きな斑（縦に流れる）＋細かい斑。少し段をつけて「塗った跡」にする
      float m1 = texture2D(uNoise, vM*.055).r, m2 = texture2D(uNoise, vM*.31 + .37).g;   // 焼いた雑音を2回引くだけ（画素ごとの計算を軽く）
      float m = m1*.62 + m2*.38 - .5; m = mix(m, floor(m*6.+.5)/6., .3)*1.3;
      float d = dot(N, uLv)*.5+.5 + (m2-.5)*vP.z; float aa = fwidth(d)*.9+.004;
      float lit = vP.x < .25 ? smoothstep(.52-aa, .52+aa, d) : step(.75, vP.x);
      lit *= 1.-step(.5, vOcc);
      vec3 base = vC*tx.rgb; base *= 1.+m*vP.y*2.;
      float lum = dot(base, vec3(.3,.5,.2));
      vec3 sh = mix(base*uShade*1.55, uShade*.85, .4*smoothstep(.1,.6,lum));
      sh *= 1.+.1*m; sh = mix(sh, base*uSun*vec3(1.,.9,.85), .2*exp(-max(vO.y-.2,0.)*.5)*step(.25, vO.y));   // 陰の中にも筆むら。地面に近い壁は照り返しで少し温かい
      vec3 col = mix(sh, base*uSun, lit);
      if (vP.x > .7 && vP.x < .8) { col = uSkyRef*(.9+m*.25); lit = 1.; }   // 水たまり・ガラスの空映り
      float g = clamp((vG.a+uGlow-1.)*4., 0., 1.)*step(.01, vG.a); col = mix(col, vG.rgb*tx.rgb*(1.+m*.2), g);
      float f = fogOf(vD)*(1.-g*.55);
      gl_FragColor = vec4(finish(col, max(lit, step(.5, g)), f), 1.);
    }`;
  // タイル状に繰り返す雑音（R=大きな斑、G=細かい斑）
  function noiseTex() {
    const S = 256, d = new Uint8Array(S * S * 4), rr = U.rng(99), lat = {};
    const layer = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = rr(); return (x, y) => { const fx = x / S * n, fy = y / S * n, ix = Math.floor(fx), iy = Math.floor(fy); let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); const a = g[(iy % n) * n + ix % n], b = g[(iy % n) * n + (ix + 1) % n], c = g[((iy + 1) % n) * n + ix % n], e = g[((iy + 1) % n) * n + (ix + 1) % n]; return a + (b - a) * tx + (c - a) * ty + (a - b - c + e) * tx * ty; }; };
    const A = [layer(4), layer(8), layer(16)], B = [layer(16), layer(32), layer(64)];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; d[o] = 255 * (A[0](x, y) * 0.5 + A[1](x, y) * 0.3 + A[2](x, y) * 0.2); d[o + 1] = 255 * (B[0](x, y) * 0.5 + B[1](x, y) * 0.3 + B[2](x, y) * 0.2); d[o + 2] = 128; d[o + 3] = 255; }
    const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  G.worldMat = (atlas, opaque) => new T.ShaderMaterial({ defines: opaque ? { OPQ: 1 } : {}, extensions: { derivatives: true }, vertexShader: WORLD_V, fragmentShader: WORLD_F, uniforms: Object.assign({ uAtlas: { value: atlas }, uNoise: { value: G.noise || (G.noise = noiseTex()) } }, UN) });
  // 街の墨線（背面法、aOut へ押し出す。遠くは細く）
  G.worldOutlineMat = () => new T.ShaderMaterial({ side: T.BackSide, uniforms: Object.assign({ uCol: { value: new T.Vector3() }, uUseInk: { value: 1 } }, UN),
    vertexShader: `attribute vec3 aOut; attribute vec4 aP; uniform float uPx; uniform vec2 uRes; varying float vD;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vec4 c = projectionMatrix*mv; vec3 n = normalize(normalMatrix*aOut);
        vec2 dir = normalize((projectionMatrix*vec4(n,0.)).xy + 1e-5); float w = aP.w*3.2*clamp(9./max(vD,.1), .0, 1.25); if (aP.w < .01) c.z = c.w*2.;
        c.xy += dir*w*uPx*2./uRes*c.w; gl_Position = c; }`, fragmentShader: OUT_F });
  // 線の束（電線・手すり・自転車・ひび割れ以外の細い物）：画面上の最小の太さを保つリボン
  G.lineMat = () => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: Object.assign({}, UN),
    vertexShader: `attribute vec3 aOther; attribute vec3 color; attribute vec2 aSW; uniform vec2 uRes; uniform float uPx; varying vec3 vC; varying float vD;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vec4 a = projectionMatrix*mv, b = projectionMatrix*modelViewMatrix*vec4(aOther,1.);
        if (a.w < .06 && b.w > .06) a = mix(a, b, (.06-a.w)/(b.w-a.w)); else if (b.w < .06 && a.w > .06) b = mix(b, a, (.06-b.w)/(a.w-b.w));   // 手前の面をまたぐ線は、見える側へ寄せる
        vec2 dir = (b.xy*a.w - a.xy*b.w)*uRes; dir = normalize(dir + 1e-6);
        float px = max(aSW.y*projectionMatrix[1][1]*uRes.y*.25/max(a.w,.05), .55*uPx);   // 半分の太さ（画素）。細くなりすぎない
        a.xy += vec2(-dir.y, dir.x)*aSW.x*px*2./uRes*a.w; vC = color; gl_Position = a; }`,
    fragmentShader: `uniform vec3 uSun, uShade; varying vec3 vC; varying float vD; ${FINISH}
      void main(){ float f = fogOf(vD); vec3 c = mix(vC*mix(uShade*1.5, uSun, .62), uFog, f); if (uFx > .5) c = uFx < 1.5 ? uInkC : (uFx < 3.5 ? vec3(1.) : uInkC); gl_FragColor = vec4(c, 1.); }` });
  // 落ち影（乗算）。ステンシルで二重に暗くしない。遠くは霧で消える。インパクトフレームでは網点
  G.shadowMat = () => new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendEquation: T.AddEquation,
    stencilWrite: true, stencilFunc: T.NotEqualStencilFunc, stencilRef: 1, stencilZPass: T.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: Object.assign({}, UN),
    vertexShader: 'varying float vD; varying vec3 vO; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vO = position; gl_Position = projectionMatrix*mv; }',
    fragmentShader: `uniform vec3 uSun, uShade; varying float vD; varying vec3 vO; ${FINISH}
      void main(){ vec3 k = clamp(uShade*1.5/uSun, 0., 1.); k = mix(k, vec3(1.), fogOf(vD));
        if (uFx > .5) k = uFx < 1.5 ? mix(vec3(1.), uInkC, halftone()) : vec3(uFx < 2.5 ? 1. : (uFx < 3.5 ? 1. : .25));
        gl_FragColor = vec4(k, 1.); }` });
  // 光のにじみ（加算の板。夜の窓・街灯・自販機、夕の太陽）。aC=角（±1）、aS=大きさ（0 なら position をそのまま使う＝路面の光だまり）
  G.glowMat = () => new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: Object.assign({}, UN),
    vertexShader: `attribute vec3 color; attribute vec3 aC; varying vec3 vC; varying vec2 vQ; varying float vD, vK;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); mv.xy += aC.xy*aC.z; vD = -mv.z; vQ = aC.xy; vK = step(.001, aC.z); vC = color; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uGlow, uFx, uPulse; uniform vec4 uFogP; varying vec3 vC; varying vec2 vQ; varying float vD, vK;
      void main(){ float r = length(vQ); float a = smoothstep(1., 0., r); a = mix(a*(.55+.45*a), a*a, vK); float f = clamp((vD-uFogP.x)*uFogP.y, 0., 1.);
        gl_FragColor = vec4(vC*a*uGlow*uPulse*(1.-f*.7)*(uFx > .5 ? 0. : 1.), 1.); }` });

  // ── パレット（world.js の setTheme から呼ぶ） ──
  // charSun／charShade＝人物だけの光と陰（背景より明るくして読みやすく）、rimAll＝全人物に掛ける縁の光
  // p: { sun, shade, ink, rim, fog, fogStart, fogEnd, fogMax, glow（夜の発光 0..1）, vig, skyRef }
  const setC = (u, col, hex) => { col.set(hex); u.value.set(col.r, col.g, col.b); };
  const _tc = new T.Color();
  G.setPalette = (p) => {
    if (p.sun) { setC(UN.uSun, C.sun, p.sun); _tc.set(p.charSun || p.sun); UN.uSunC.value.set(_tc.r, _tc.g, _tc.b); } if (p.shade) { setC(UN.uShade, C.shade, p.shade); _tc.set(p.charShade || p.shade); UN.uShadeC.value.set(_tc.r, _tc.g, _tc.b); } if (p.rimAll !== undefined) UN.uRimG.value = p.rimAll; UN.uHeroL.value.w = p.heroLift || 0; if (p.heroRim) { _tc.set(p.heroRim); UN.uHeroL.value.set(_tc.r, _tc.g, _tc.b, p.heroLift || 0); } if (p.ink) setC(UN.uInkC, C.ink, p.ink); if (p.rim) setC(UN.uRimC, C.rim, p.rim); if (p.fog) setC(UN.uFog, C.fog, p.fog);
    if (p.fogStart !== undefined) UN.uFogP.value.x = p.fogStart; if (p.fogEnd !== undefined) UN.uFogP.value.y = 1 / Math.max(1, p.fogEnd - UN.uFogP.value.x); if (p.fogMax !== undefined) UN.uFogP.value.z = p.fogMax;
    if (p.glow !== undefined) UN.uGlow.value = p.glow; if (p.vig !== undefined) { UN.uVig.value = p.vig; G._vig = p.vig; } if (p.skyRef) { _tc.set(p.skyRef); UN.uSkyRef.value.set(_tc.r, _tc.g, _tc.b); }
    if (p.fg && G.fg) G.fg.mat.color.set(p.fg);
    if (p.sunGlow !== undefined && G.sunGlow) { G.sunGlow.visible = p.sunGlow > 0; G.sunGlow.material.uniforms.uK.value = p.sunGlow; if (p.sunGlowCol) { _tc.set(p.sunGlowCol); G.sunGlow.material.uniforms.uC.value.set(_tc.r, _tc.g, _tc.b); } }
  };

  // ── 焼いた空（キャンバスに一度だけ描く。方位360°×仰角 -6°〜58°） ──
  const SKY_W = 4096, SKY_H = 1024, E0 = -6, E1 = 58;   // 絵の座標（論理）。実際の画素は SKY_S 倍
  const SKY_S = Math.min(1, Math.max(0.25, +R.query.get('sky') || 0.5));   // 空の実解像度：既定 2048×512（4096×1024 だと GPU 16MB＋キャンバス 16MB、描くのに 80〜170ms。?sky=1 で元の解像度）
  const skyY = (el) => SKY_H * (1 - (el - E0) / (E1 - E0)), skyX = (az) => { az = ((az % 360) + 360) % 360; if (az < 90) az = 180 - az; else if (az > 270) az = 540 - az; return (az - 90) / 180 * SKY_W; };   // az：0=道の先（-z）、90=+x、180=カメラの向く +z。絵は 90〜270° の半周だけ描き、裏は鏡映し（解像度を倍に使う）
  const azIn = (az) => { az = ((az % 360) + 360) % 360; return az >= 90 && az <= 270; };
  const SKY_DAY = { top: '#1c5fd6', mid: '#3f93ee', low: '#8fcdf8', hor: '#d8f0fb', ground: '#cfe6f7', cLit: '#ffffff', cSh: '#b4c6ee', cSh2: '#8ea2dc', cEdge: '#fff7e0', sunAz: 150, sunEl: 48, sunCol: 'rgba(255,250,225,', clouds: 1, strat: '#e9f6fd', seed: 11 };
  const hexA = (hex, a) => { const c = new T.Color(hex); return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`; };
  let skyT0 = 0; const SLICE = 2.5;   // 描く途中の区切り：前の yield から 2.5ms を超えたら譲る
  function* paintCloud(c, cx, baseY, w, h, sp, rnd, lx) {
    // 積雲：上の塊から順に「陰の円→光の円（光の側へずらして切り抜く）」を重ねる。縁は硬い
    const pad = 20, cw = Math.ceil(w + pad * 2), ch = Math.ceil(h + pad * 2); const t = document.createElement('canvas'); t.width = Math.ceil(cw * SKY_S); t.height = Math.ceil(ch * SKY_S); const x = t.getContext('2d'); x.scale(SKY_S, SKY_S);
    const blobs = [], n = Math.floor(16 + w / 16), towers = 1 + Math.floor(rnd() * 2.5), tw = [];
    for (let i = 0; i < towers; i++) tw.push({ u: 0.22 + rnd() * 0.56, k: 0.55 + rnd() * 0.45, s: 0.1 + rnd() * 0.14 });
    for (let i = 0; i < n; i++) {
      const u = rnd(); let prof = 0.24 * Math.sin(Math.PI * u); tw.forEach((q) => { prof = Math.max(prof, q.k * Math.exp(-Math.pow((u - q.s * 0 - q.u) / q.s, 2))); });
      const v = Math.pow(rnd(), 0.75) * prof, r = (0.055 + 0.085 * rnd()) * Math.min(w, h * 2.2) * (0.6 + 0.6 * (1 - v));
      blobs.push({ x: pad + u * w, y: pad + h - v * h - r * 0.45, r });
    }
    blobs.sort((a, b) => a.y - b.y);
    for (const b of blobs) {
      if (performance.now() - skyT0 > SLICE) { yield; skyT0 = performance.now(); }
      x.fillStyle = sp.cSh; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.fill();
      x.save(); x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.clip(); x.fillStyle = sp.cLit; x.beginPath(); x.arc(b.x + lx * b.r * 0.2, b.y - b.r * 0.3, b.r * 0.98, 0, 7); x.fill(); x.restore();
    }
    // 小さな光の房（陰の中のもこもこ）
    for (let i = 0; i < n * 1.2; i++) { const b = blobs[Math.floor(rnd() * blobs.length)], a = rnd() * 6.28, rr = b.r * (0.2 + rnd() * 0.3); x.globalCompositeOperation = 'source-atop'; x.fillStyle = sp.cLit; x.beginPath(); x.arc(b.x + Math.cos(a) * b.r * 0.55 + lx * b.r * 0.2, b.y - Math.abs(Math.sin(a)) * b.r * 0.5, rr, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-atop';
    let g = x.createLinearGradient(0, pad + h * 0.3, 0, pad + h); g.addColorStop(0, hexA(sp.cSh2, 0)); g.addColorStop(1, hexA(sp.cSh2, 1)); x.globalAlpha = 0.8; x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.globalAlpha = 1;
    // 底は平らに切り、地平の霞へ溶かす
    x.globalCompositeOperation = 'destination-out'; g = x.createLinearGradient(0, pad + h - 10, 0, pad + h + 6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, pad + h - 10, cw, 40);
    for (const dx of [0, -SKY_W, SKY_W]) c.drawImage(t, cx - cw / 2 + dx, baseY - h - pad, cw, ch);
    t.width = t.height = 0;   // iOS Safari はキャンバスの総量に上限がある（回収を待たず、すぐ手放す）
  }
  // 描く途中で何度か yield する（world.js が次の景色の空を、戦闘の裏で数コマに分けて描けるように）。一度に描くなら最後まで回す
  function* paintSky(sp) {
    const cv = G._skyCv || (G._skyCv = document.createElement('canvas')); cv.width = Math.round(SKY_W * SKY_S); cv.height = Math.round(SKY_H * SKY_S); const c = cv.getContext('2d'), rnd = U.rng(sp.seed || 5); c.setTransform(SKY_S, 0, 0, SKY_S, 0, 0); cv._tag = null; skyT0 = performance.now();
    const yH = skyY(0); let g = c.createLinearGradient(0, 0, 0, yH);
    g.addColorStop(0, sp.top); g.addColorStop(0.45, sp.mid); g.addColorStop(0.82, sp.low); g.addColorStop(1, sp.hor); c.fillStyle = g; c.fillRect(0, 0, SKY_W, yH + 1); yield; skyT0 = performance.now();
    // 太陽の側の色（夕：橙〜桃が方位で変わる）
    if (sp.warm) { for (const dx of [0, -SKY_W, SKY_W]) { const sx = skyX(sp.sunAz) + dx; g = c.createRadialGradient(sx, yH, 0, sx, yH, SKY_W * 0.42); sp.warm.forEach((s, i) => g.addColorStop(s[0], s[1])); c.save(); c.translate(0, yH); c.scale(1, sp.warmY || 0.42); c.translate(0, -yH); c.fillStyle = g; c.fillRect(sx - SKY_W * 0.45, yH - SKY_W, SKY_W * 0.9, SKY_W); c.restore(); yield; } c.fillStyle = 'rgba(0,0,0,0)'; skyT0 = performance.now(); }
    // 筆の跡：横長の淡い帯
    for (let i = 0; i < 900; i++) { const y = rnd() * yH, x = rnd() * SKY_W, w = 60 + rnd() * 320, h = 3 + rnd() * 14; c.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${(0.02 + rnd() * 0.035) * (sp.strokeA === undefined ? 1 : sp.strokeA)})` : `rgba(20,30,120,${0.015 + rnd() * 0.03})`; c.beginPath(); c.ellipse(x, y, w, h, (rnd() - 0.5) * 0.08, 0, 7); c.fill(); if (x < w) { c.beginPath(); c.ellipse(x + SKY_W, y, w, h, 0, 0, 7); c.fill(); } if ((i & 15) === 15 && performance.now() - skyT0 > SLICE) { yield; skyT0 = performance.now(); } }
    if (sp.stars) { for (let i = 0; i < sp.stars; i++) { const y = Math.pow(rnd(), 1.4) * yH * 0.96, x = rnd() * SKY_W, r = (rnd() < 0.06 ? 2.2 : 0.7 + rnd() * 0.8) * (SKY_S < 1 ? 1.25 : 1); c.fillStyle = `rgba(${220 + rnd() * 35},${225 + rnd() * 30},255,${0.45 + rnd() * 0.55})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
    yield; skyT0 = performance.now();
    // 太陽／月
    if (sp.sunCol && sp.sunEl < E1 - 2 && azIn(sp.sunAz)) { const sx = skyX(sp.sunAz), sy = skyY(sp.sunEl), rr = sp.sunR || 300; for (const dx of [0, -SKY_W, SKY_W]) { g = c.createRadialGradient(sx + dx, sy, 0, sx + dx, sy, rr); g.addColorStop(0, sp.sunCol + '1)'); g.addColorStop(sp.disc || 0.07, sp.sunCol + '1)'); g.addColorStop((sp.disc || 0.07) + 0.012, sp.sunCol + '0.55)'); g.addColorStop(0.4, sp.sunCol + '0.16)'); g.addColorStop(1, sp.sunCol + '0)'); c.fillStyle = g; c.fillRect(sx + dx - rr, sy - rr, rr * 2, rr * 2); } }
    if (sp.moon && azIn(sp.moon.az)) { const mx = skyX(sp.moon.az), my = skyY(sp.moon.el); g = c.createRadialGradient(mx, my, 0, mx, my, 260); g.addColorStop(0, 'rgba(190,210,255,0.5)'); g.addColorStop(1, 'rgba(190,210,255,0)'); c.fillStyle = g; c.fillRect(mx - 260, my - 260, 520, 520); c.fillStyle = '#fdfbe6'; c.beginPath(); c.arc(mx, my, 34, 0, 7); c.fill(); c.fillStyle = sp.top; c.globalAlpha = 0.0; c.globalAlpha = 1; c.fillStyle = 'rgba(200,205,235,0.55)'; [[-9, -6, 8], [8, 7, 6], [10, -12, 4], [-12, 12, 5]].forEach((q) => { c.beginPath(); c.arc(mx + q[0], my + q[1], q[2], 0, 7); c.fill(); }); }
    yield; skyT0 = performance.now();
    // 遠い層雲（地平の近く、薄く硬い帯）
    for (let i = 0; i < 22; i++) { const x = rnd() * SKY_W, el = 1.5 + rnd() * 12, y = skyY(el), w = 160 + rnd() * 420, h = 7 + rnd() * 12; c.fillStyle = sp.strat; c.globalAlpha = 0.5 + rnd() * 0.4; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + (rnd() - 0.5) * w, y + (rnd() - 0.5) * h, w * (0.3 + rnd() * 0.5), h * (0.5 + rnd() * 0.5), 0, 0, 7); c.fill(); } } c.globalAlpha = 1;
    yield; skyT0 = performance.now();
    // 積雲：遠くの小さい列 → 手前の大きな入道雲
    const lxOf = (az) => { let d = ((sp.sunAz - az + 540) % 360) - 180; return U.clamp(d / 70, -1, 1); };
    const N1 = Math.round(12 * sp.clouds), N2 = Math.round(5 * sp.clouds);
    for (let i = 0; i < N1; i++) { const az = 90 + (i / N1) * 180 + rnd() * 12, w = 200 + rnd() * 320, h = 50 + rnd() * 90; yield* paintCloud(c, skyX(az), skyY(1.2 + rnd() * 3.5), w, h, sp, rnd, lxOf(az)); }
    const big = sp.big || [146, 188, 250, 222, 108, 170, 262, 128, 205, 236];   // 3つごとに背の高い入道雲
    for (let i = 0; i < N2; i++) { const az = big[i % big.length] + (rnd() - 0.5) * 8, w = 700 + rnd() * 600, h = (i % 3 === 0 ? 560 : 300) + rnd() * 240; yield* paintCloud(c, skyX(az), skyY(2.5 + rnd() * 5), w, h, sp, rnd, lxOf(az)); yield; skyT0 = performance.now(); }
    // 地平の霞と、地平より下（遠い地面＝霧の色）
    g = c.createLinearGradient(0, skyY(7), 0, yH); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, sp.hazeA || 'rgba(225,242,252,0.85)'); c.fillStyle = g; c.fillRect(0, skyY(7), SKY_W, yH - skyY(7)); yield; skyT0 = performance.now();
    c.fillStyle = sp.ground; c.fillRect(0, yH, SKY_W, SKY_H - yH);
    // 紙の粒（±2%）
    cv._tag = sp.seed; return cv;
  }
  const mkSkyTex = () => { const t = new T.CanvasTexture(G._skyCv); t.wrapS = T.MirroredRepeatWrapping; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.onUpdate = () => { t.skyTag = G._skyCv._tag; }; return t; };   // skyTag＝GPU へ実際に送った絵の札（試験で「出ている空＝いまの景色」を確かめる）
  // キャンバスは1枚を使い回す（次の景色の空もここへ描く）ので、「あとで送る」は禁物：描いたらその場で GPU へ送る（描画を休んでいる間に次の空で上書きされ、昼の空が夜に出た）
  const skyUpload = (t) => { t.needsUpdate = true; if (G.renderer && G.renderer.initTexture) G.renderer.initTexture(t); };
  G.setSky = (sp) => {
    for (const _ of paintSky(Object.assign({}, SKY_DAY, sp || {}))) { /* 一度に描く */ }
    if (G._skyNext) { G._skyNext.dispose(); G._skyNext = null; }
    if (!G.skyTex) { G.skyTex = mkSkyTex(); G.sky.material.uniforms.uTex.value = G.skyTex; }
    skyUpload(G.skyTex);
  };
  // 次の景色の空を裏で用意する（world.js の先作り用）：skyPaint＝キャンバスへ数コマに分けて描く／skyStage＝別のテクスチャとして GPU へ送っておく／skyCommit＝差し替える（古い方は捨てる）
  G.skyPaint = (sp) => paintSky(Object.assign({}, SKY_DAY, sp || {}));
  G.skyStage = () => { if (G._skyNext) G._skyNext.dispose(); skyUpload(G._skyNext = mkSkyTex()); };
  G.skyCommit = () => { if (!G._skyNext) { if (!G.skyTex) { G.skyTex = mkSkyTex(); G.sky.material.uniforms.uTex.value = G.skyTex; } skyUpload(G.skyTex); return; } const old = G.skyTex; G.skyTex = G._skyNext; G._skyNext = null; G.sky.material.uniforms.uTex.value = G.skyTex; if (old) old.dispose(); };
  // 光のにじみ用の放射グラデーション／前景のぼけた物：キャンバスで焼く
  function bakeFg() {
    const S = 256, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S; const c = cv.getContext('2d');
    const blur = (i, draw) => { c.save(); c.beginPath(); c.rect(i * S, 0, S, S); c.clip(); c.shadowColor = '#fff'; c.shadowBlur = 26; c.shadowOffsetX = 2000; c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.translate(i * S - 2000, 0); draw(); c.restore(); };
    blur(0, () => { c.fillRect(104, -40, 48, 340); c.fillRect(60, 40, 136, 22); });                        // 電柱
    blur(1, () => { const r = U.rng(3); for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(40 + r() * 176, 30 + r() * 150, 22 + r() * 30, 14 + r() * 20, r() * 3, 0, 7); c.fill(); } });   // 葉の塊
    blur(2, () => { c.beginPath(); c.arc(128, 80, 56, 0, 7); c.fill(); c.fillRect(118, 120, 20, 180); }); // 標識
    blur(3, () => { c.fillRect(-40, 70, 340, 26); c.fillRect(-40, 150, 340, 20); for (let i = 0; i < 3; i++) c.fillRect(30 + i * 90, 60, 22, 240); });   // ガードレール
    const t = new T.CanvasTexture(cv); t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t;
  }

  // ── 初期化 ──
  G.init = (host) => {
    G.host = host; G.renderer = new T.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); G.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(G.renderer.domElement); G.canvas = G.renderer.domElement; G.canvas.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%';
    G.scene = new T.Scene(); G.camera = new T.PerspectiveCamera(78, 16 / 9, 0.1, 1400);
    // 演出の重ね画面（速度線・インパクトの放射線）とフラッシュ
    G.ov = document.createElement('canvas'); G.ov.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; host.appendChild(G.ov); G.ovc = G.ov.getContext('2d');
    G.flashEl = document.createElement('div'); G.flashEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:#fff;will-change:opacity'; host.appendChild(G.flashEl);
    // 空：焼いた絵を貼ったドーム。ゆっくり回る（雲が流れる）
    const sg = new T.SphereGeometry(900, 48, 20);
    G.sky = new T.Mesh(sg, new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: Object.assign({ uTex: { value: null }, uE: { value: new T.Vector2(E0, E1) }, uRot: { value: 0 }, uFlip: { value: 1 } }, UN),
      vertexShader: 'uniform vec2 uE; uniform float uRot; varying vec2 vUv; void main(){ float el = degrees(asin(clamp(normalize(position).y,-1.,1.))); float az = atan(position.x, -position.z)/6.2831853; vUv = vec2(uv.x, (el-uE.x)/(uE.y-uE.x)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D uTex; uniform float uRot, uFlip; varying vec2 vUv; ${FINISH}
        void main(){ vec3 col = texture2D(uTex, vec2(((vUv.x-.25)*2.-.5)*uFlip+.5+uRot, clamp(vUv.y,.002,.998))).rgb; gl_FragColor = vec4(finish(col, 1., 0.), 1.); }` }));
    // SphereGeometry の uv.x は +x から反時計回り。az=0 を -z（道の先）に合わせる：u = 0.75 - uv.x が方位／360
    { const uvA = sg.attributes.uv; for (let i = 0; i < uvA.count; i++) uvA.setX(i, 0.75 - uvA.getX(i)); }
    G.sky.renderOrder = -10; G.sky.frustumCulled = false; G.scene.add(G.sky);
    // 太陽のにじみ（加算の板。太陽の方向の遠くに置く）
    G.sunGlow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { uC: { value: new T.Vector3(1, 0.9, 0.7) }, uK: { value: 0.5 }, uFx: UN.uFx },
      vertexShader: 'varying vec2 vQ; void main(){ vQ = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uC; uniform float uK, uFx; varying vec2 vQ; void main(){ float r = length(vQ); float a = smoothstep(1.,0.,r); a = a*a*a; gl_FragColor = vec4(uC*a*uK*(uFx > .5 ? 0. : 1.), 1.); }' }));
    G.sunGlow.renderOrder = 50; G.sunGlow.frustumCulled = false; G.sunGlow.visible = false; G.scene.add(G.sunGlow);
    initFx(); initTrail(); initFg(); initBlob();
    R.bus.on('quality', (d) => G.setQuality(d && d.value)); if (R.cfg.quality) G.setQuality(R.cfg.quality);
    // カメラの小さな反応（combat は shake／impact だけ呼ぶので、画角の一撃・傾き・押しはここで足す）
    R.bus.on('parry', (d) => { rig.punch(d && d.perfect ? -7 : -3.5, d && d.perfect ? 0.32 : 0.22); });
    R.bus.on('playerHit', () => { const s = rig.opts.side || 1; rig.kick(-s * 0.16, 0.05, 0.12); rig.tilt(-0.07 * s, 0.45); rig.punch(4, 0.3); });
    R.bus.on('slash', (d) => { if (d && d.hit) rig.punch(-3, 0.2); });
    R.bus.on('break', () => { rig.punch(-6, 0.4); rig.tilt(0.06 * (rig.opts.side || 1), 0.5); });
    G.resize(); window.addEventListener('resize', G.resize);
  };
  // 画質：low＝画素比1・街の墨線なし・前景なし／mid＝画素比1.5まで／high＝2まで（ui の設定 R.cfg.quality とバス 'quality'）
  G.setQuality = (q) => { q = q === 'low' || q === 'high' ? q : 'mid'; G.quality = q; if (!G.renderer) return; const dpr = window.devicePixelRatio || 1; G.renderer.setPixelRatio(q === 'low' ? 1 : Math.min(dpr, q === 'high' ? 2 : 1.5)); if (G.fg) G.fg.enabled = q !== 'low'; G.resize(); };
  G.resize = () => {
    if (!G.renderer) return; const W = G.host.clientWidth || window.innerWidth, H = G.host.clientHeight || window.innerHeight;
    G.renderer.setSize(W, H, false); G.ov.width = W; G.ov.height = H; G.camera.aspect = W / H; G.camera.updateProjectionMatrix();
    const pr = G.renderer.getPixelRatio(); UN.uRes.value.set(W * pr, H * pr); UN.uPx.value = Math.max(1, H * pr / 720); G.W = W; G.H = H; ovDirty = true;
  };

  // ── カメラリグ：場面ごとの構図。go(…,{snap}) はカット、それ以外は指数でなじむ。揺れは 24fps 相当の離散オフセット ──
  // 既定は「低い・広角・一点透視」：道の消失点が画面の1/4〜1/3に来る。side は敵のいる側（+1=右）
  const tg = { pos: V(0, 0, 0), look: V(0, 0, 0), fov: 78, roll: 0 };
  const P = (px, py, pz, lx, ly, lz, fov, roll) => { tg.pos.set(px, py, pz); tg.look.set(lx, ly, lz); tg.fov = fov; tg.roll = roll; return tg; };
  // 構図（担当Bの依頼で改めた）：カメラは常に進行方向の前（-z）にいて、後ろ（+z）を向く＝二人の顔・マフラー・予兆が読める。道は二人の背後へ一点透視で遠ざかる
  const PRESETS = {
    run:   (o) => { const s = o.side || 1; return P(-s * 1.7, 0.3, -3.1, s * 0.25, 1.08, 0.8, 72, -0.06 * s); },      // 一人で滑る：前から、低く広く
    duel:  (o) => { const s = o.side || 1; return P(s * 2.15, 0.7, -4.0, s * 0.92, 1.0, 0, 50, 0.05 * s); },           // 並走：ほぼ真横＋少し主人公の顔側
    parry: (o) => { const s = o.side || 1; return P(s * 1.75, 0.9, -2.7, s * 0.95, 1.08, 0, 42, -0.11 * s); },        // 弾きの寄り
    finisher: (o) => { const s = o.side || 1; return P(s * 1.25, 0.38, -2.3, s * 0.1, 1.05, 0.1, 62, 0.19 * s); },    // 主人公の正面側、あおり
    intro: (o) => { const s = (o && o.side) || 1; return P(s * 3.0, 1.35, -6.0, s * 0.9, 0.95, 0.5, 46, 0.03 * s); },
    low:   (o) => { const s = (o && o.side) || 1; return P(s * 0.4, 0.14, -2.5, s * 0.75, 0.95, 0.6, 88, 0.14 * s); },
    open:  (o) => { const s = (o && o.side) || 1, t = R.time.real - (rig.t0 || 0);   // 開幕（アニメのOPの一拍）：路面すれすれで板と車輪 → 一気にあおって、ナギの顔の斜め前の寄り（マフラーが後ろへ流れる）。このあと combat が 'duel' へ引く
      if (t < 0.36) return P(s * 1.05, 0.07 + t * 0.25, -1.55, s * 0.0, 0.14 + t * 0.5, 0.05, 44, 0.14 * s);
      rig.k = 10; return P(s * 1.32, 1.27, -1.3, s * 0.2, 1.31, 0.02, 35, 0.07 * s); },
  };
  const rig = G.rig = { name: 'run', opts: {}, cur: { pos: V(-1.7, 0.3, -3.1), look: V(0.25, 1.08, 0.8), fov: 72, roll: -0.06 }, k: 6, shakeAmp: 0, shakeT: 0, shakeDur: 0.2, off: V(0, 0, 0),
    pn: { fov: 0, t: 1, dur: 1 }, tl: { a: 0, t: 1, dur: 1 }, kv: V(0, 0, 0), presets: PRESETS };
  rig.go = (name, opts) => { if (!PRESETS[name]) name = 'duel'; rig.name = name; rig.t0 = R.time.real; rig.opts = opts || {}; rig.k = (opts && opts.k) || 6; if (opts && opts.snap) { const p = PRESETS[name](rig.opts); rig.cur.pos.copy(p.pos); rig.cur.look.copy(p.look); rig.cur.fov = p.fov; rig.cur.roll = p.roll; } };
  rig.cut = (name, opts) => rig.go(name, Object.assign({}, opts, { snap: true }));
  rig.punch = (fov, dur) => { rig.pn.fov = fov; rig.pn.t = 0; rig.pn.dur = dur || 0.25; };          // 画角の一撃（負＝寄る）。dur で戻る
  rig.tilt = (rad, dur) => { rig.tl.a = rad; rig.tl.t = 0; rig.tl.dur = dur || 0.4; };              // 一時的な傾き
  rig.kick = (x, y, z) => { rig.kv.set(x || 0, y || 0, z || 0); };                                  // 被弾の押し（カメラ空間 m）。ばねで戻る
  G.shake = (amp, dur) => { rig.shakeAmp = Math.max(rig.shakeAmp, amp); rig.shakeT = Math.max(rig.shakeT, dur || 0.2); rig.shakeDur = rig.shakeT; };

  // ── 演出：インパクトフレーム（材質側の uFx で全画面を2値に）・放射線・速度線・フラッシュ ──
  const imp = { kind: null, left: 0, total: 0, last: -9 }, spd = { on: 0, t: 0, step: -1 }, fl = { t: 1, dur: 1, a: 1 }; let ovDirty = true, ovHas = false;
  const FXID = { white: 1, ink: 2, invert: 3, yellow: 4 };
  G.impact = (kind, frames) => { if (R.time.real - imp.last < 0.22 && imp.left <= 0) return; imp.kind = kind; imp.left = (frames || 2) / 60; imp.total = imp.left; imp.last = R.time.real; ovDirty = true; };   // 光過敏対策：直近 0.22 秒は省く
  G.speedLines = (strength) => { spd.on = strength || 0; };
  G.flash = (hex, dur, alpha) => { G.flashEl.style.background = hex || '#ffffff'; fl.t = 0; fl.dur = dur || 0.18; fl.a = alpha !== undefined ? alpha : 0.85; };
  function drawOverlay(rdt) {
    if (fl.t < fl.dur) { fl.t += rdt; const k = Math.max(0, 1 - fl.t / fl.dur); G.flashEl.style.opacity = (fl.a * k * k).toFixed(3); if (fl.t >= fl.dur) G.flashEl.style.opacity = '0'; }
    let fx = 0; if (imp.left > 0) { imp.left -= rdt; fx = FXID[imp.kind] || 1; if (imp.left <= 0) ovDirty = true; } UN.uFx.value = fx;
    UN.uVig.value = (G._vig !== undefined ? G._vig : 0.3) + spd.on * 0.25;
    const gap = R.state && R.state.gap > 0 && R.enemy && R.enemy.root && R.state.phase === 'duel' ? 1 : 0;
    const step = spd.on > 0.01 || gap ? Math.floor(R.time.real * 12) : -1; if (step !== spd.step) { spd.step = step; ovDirty = true; }
    if (!ovDirty) return; ovDirty = false; const c = G.ovc, W = G.W, H = G.H;
    if (ovHas) { c.clearRect(0, 0, W, H); ovHas = false; }
    const D = Math.hypot(W, H);
    if (spd.on > 0.01) {   // 集中線：12fps 打ち。白と墨を混ぜる
      const r = U.rng(step * 7919 + 13); c.save(); c.translate(W * 0.5, H * 0.52); const n = 54;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.12, w = 0.006 + r() * 0.016, r0 = D * (0.26 + r() * 0.2 - spd.on * 0.05), r1 = D * 0.75; c.fillStyle = r() < 0.4 ? `rgba(255,255,255,${0.75 * spd.on})` : `rgba(27,28,74,${0.5 * spd.on})`; c.beginPath(); c.moveTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1); c.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1); c.closePath(); c.fill(); }
      c.restore(); ovHas = true;
    }
    if (gap && !fx) {   // 速度差が開いている：遅れた敵の側にだけ、黄と白の流線（12fps 打ち）。「いま斬れる」を世界の中で見せる
      t1.copy(R.enemy.root.position); t1.y += 0.9; t1.project(G.camera); const ex = (t1.x * 0.5 + 0.5) * W, ey = (-t1.y * 0.5 + 0.5) * H, r = U.rng(step * 131 + 7), dir = ex > W * 0.5 ? 1 : -1;
      for (let i = 0; i < 16; i++) { const y = ey + (r() - 0.5) * H * 0.62, len = W * (0.1 + r() * 0.26), x0 = ex + dir * (W * 0.04 + r() * W * 0.1) - (dir < 0 ? len : 0), th = 1.5 + r() * 4; c.fillStyle = r() < 0.55 ? 'rgba(255,210,31,0.9)' : 'rgba(255,255,255,0.85)'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + len, y - th * 0.5); c.lineTo(x0 + len, y + th * 0.5); c.closePath(); if (dir < 0) { c.beginPath(); c.moveTo(x0 + len, y); c.lineTo(x0, y - th * 0.5); c.lineTo(x0, y + th * 0.5); c.closePath(); } c.fill(); }
      ovHas = true;
    }
    if (fx) {   // インパクトの放射線（画の2値化は材質がやる。ここは線だけ）
      const r = U.rng(Math.floor(imp.last * 1000) + 5); c.save(); let hx = W * 0.5, hy = H * 0.5; if (fx === 3 && R.hero && R.enemy && R.hero.root && R.enemy.root) { t1.copy(R.hero.root.position).add(R.enemy.root.position).multiplyScalar(0.5); t1.y += 1.15; t1.project(G.camera); if (t1.z < 1) { hx = U.clamp(t1.x * 0.5 + 0.5, 0.2, 0.8) * W; hy = U.clamp(-t1.y * 0.5 + 0.5, 0.2, 0.8) * H; } } c.translate(hx, hy); c.fillStyle = fx === 2 ? '#ffffff' : fx === 3 ? '#ffd21f' : '#1b1c4a'; const n = fx === 3 ? 30 : 38;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.2, w = 0.004 + r() * 0.02, r0 = D * (fx === 3 ? 0.1 + r() * 0.16 : 0.2 + r() * 0.22), r1 = D * (fx === 3 ? 1.1 : 0.8); c.beginPath(); c.moveTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1); c.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1); c.closePath(); c.fill(); }
      c.restore(); ovHas = true;
    }
  }

  // ── 火花・弧・砂埃：1つの動的メッシュにまとめる（描画1回、毎コマの確保なし）。形は硬く、12fps 打ちで変わる ──
  const fx = G.fx = { list: [], n: 0 };
  const FX_MAXV = 9000, FX_MAXP = 220; let fxPos, fxCol, fxGeo, fxN = 0;
  const cR = V(1, 0, 0), cU = V(0, 1, 0), cF = V(0, 0, -1), t1 = V(0, 0, 0), t2 = V(0, 0, 0), t3 = V(0, 0, 0);
  const colCache = {}; const rgb = (hex) => colCache[hex] || (colCache[hex] = (() => { const c = new T.Color(hex); return [c.r, c.g, c.b]; })());
  function initFx() {
    fxPos = new Float32Array(FX_MAXV * 3); fxCol = new Float32Array(FX_MAXV * 3); fxGeo = new T.BufferGeometry();
    fxGeo.setAttribute('position', new T.BufferAttribute(fxPos, 3).setUsage(T.DynamicDrawUsage)); fxGeo.setAttribute('color', new T.BufferAttribute(fxCol, 3).setUsage(T.DynamicDrawUsage));
    fx.mesh = new T.Mesh(fxGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false })); fx.mesh.frustumCulled = false; fx.mesh.renderOrder = 30; G.scene.add(fx.mesh);
    for (let i = 0; i < FX_MAXP; i++) fx.list.push({ kind: 0, p: V(0, 0, 0), v: V(0, 0, 0), b: V(0, 0, 0), t: 0, life: 0, size: 0, c: null, c2: null, seed: 0, flow: 0 });
  }
  const spawn = (kind, pos, life, size, hex) => { if (fx.n >= FX_MAXP) return fx.list[FX_MAXP - 1]; const f = fx.list[fx.n++]; f.kind = kind; f.p.copy(pos); f.v.set(0, 0, 0); f.t = 0; f.life = life; f.size = size; f.c = rgb(hex); f.c2 = null; f.seed = (Math.random() * 1e5) | 0; f.flow = 0; return f; };
  fx.spark = (pos, dir, color, n) => {
    n = n || 8; for (let i = 0; i < n; i++) { const f = spawn(1, pos, 0.26 + Math.random() * 0.16, 0.02 + Math.random() * 0.02, i % 3 === 2 ? '#ffffff' : (color || C.acc));
      if (dir) f.v.copy(dir); else f.v.set(0, 1, 0); f.v.x += (Math.random() - 0.5) * 1.6; f.v.y += (Math.random() - 0.2) * 1.2; f.v.z += (Math.random() - 0.5) * 1.6; f.v.multiplyScalar(2.5 + Math.random() * 5); }
  };
  fx.ring = (pos, color, size) => { spawn(2, pos, 0.24, size || 1.2, color || '#ffffff'); };
  fx.slashArc = (a, b, color) => { const f = spawn(3, a, 0.17, a.distanceTo(b), color || '#ffffff'); f.b.copy(b); };
  fx.dust = (pos, n) => { n = n || 4; for (let i = 0; i < n; i++) { const f = spawn(4, pos, 0.34 + Math.random() * 0.2, 0.09 + Math.random() * 0.1, i % 2 ? '#fff6e2' : '#e6e2f2'); f.p.x += (Math.random() - 0.5) * 0.25; f.p.y += 0.03 + Math.random() * 0.06; f.v.set((Math.random() - 0.5) * 0.9, 0.5 + Math.random() * 0.7, 0.6 + Math.random()); f.flow = 0.45; } };
  // 弾きの瞬間：大きな星形の火花＋放射線＋輪＋飛び散る火花
  fx.impactBurst = (pos, color, scale) => {
    const s = scale || 1, hex = color || C.acc;
    const st = spawn(5, pos, 0.25, 0.75 * s, '#ffffff'); st.c2 = rgb(hex); spawn(6, pos, 0.22, 1.5 * s, '#ffffff').c2 = rgb(hex); spawn(2, pos, 0.26, 1.7 * s, '#ffffff'); fx.spark(pos, null, hex, 12);
  };
  const tri = (a, b, c, col) => { if (fxN > FX_MAXV - 3) return; let i = fxN * 3; fxPos[i] = a.x; fxPos[i + 1] = a.y; fxPos[i + 2] = a.z; fxPos[i + 3] = b.x; fxPos[i + 4] = b.y; fxPos[i + 5] = b.z; fxPos[i + 6] = c.x; fxPos[i + 7] = c.y; fxPos[i + 8] = c.z;
    for (let k = 0; k < 3; k++) { fxCol[i + k * 3] = col[0]; fxCol[i + k * 3 + 1] = col[1]; fxCol[i + k * 3 + 2] = col[2]; } fxN += 3; };
  const bb = (out, c, x, y) => out.copy(c).addScaledVector(cR, x).addScaledVector(cU, y);   // カメラに正対する面の上の点
  const hsh = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const pA = V(0, 0, 0), pB = V(0, 0, 0), pC = V(0, 0, 0), pD = V(0, 0, 0);
  function polyRing(c, r0, r1, n, col, seed, jit) { for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.2832, a1 = ((i + 1) / n) * 6.2832, j0 = 1 + (hsh(seed + i) - 0.5) * jit, j1 = 1 + (hsh(seed + (i + 1) % n) - 0.5) * jit;
    bb(pA, c, Math.cos(a0) * r0 * j0, Math.sin(a0) * r0 * j0); bb(pB, c, Math.cos(a0) * r1 * j0, Math.sin(a0) * r1 * j0); bb(pC, c, Math.cos(a1) * r1 * j1, Math.sin(a1) * r1 * j1); bb(pD, c, Math.cos(a1) * r0 * j1, Math.sin(a1) * r0 * j1); tri(pA, pB, pC, col); tri(pA, pC, pD, col); } }
  function star(c, R1, R0, n, col, rot, seed) { for (let i = 0; i < n * 2; i++) { const a0 = rot + (i / (n * 2)) * 6.2832, a1 = rot + ((i + 1) / (n * 2)) * 6.2832, ra = (i % 2 ? R0 : R1 * (0.6 + 0.4 * hsh(seed + i))), rb = ((i + 1) % 2 ? R0 : R1 * (0.6 + 0.4 * hsh(seed + (i + 1) % (n * 2)))); bb(pA, c, Math.cos(a0) * ra, Math.sin(a0) * ra); bb(pB, c, Math.cos(a1) * rb, Math.sin(a1) * rb); tri(c, pA, pB, col); } }
  function updateFx(dt, flow) {
    const cam = G.camera; cR.setFromMatrixColumn(cam.matrixWorld, 0); cU.setFromMatrixColumn(cam.matrixWorld, 1); cF.setFromMatrixColumn(cam.matrixWorld, 2);
    fxN = 0;
    for (let i = fx.n - 1; i >= 0; i--) {
      const f = fx.list[i]; f.t += dt; if (f.t >= f.life) { fx.list[i] = fx.list[--fx.n]; fx.list[fx.n] = f; continue; }
      const q = Math.floor(f.t * 12), u = f.t / f.life, qu = Math.min(1, (q / 12) / f.life), sd = f.seed + q * 17;
      if (f.kind === 1) {   // 火花：進む向きに伸びた菱形
        f.p.addScaledVector(f.v, dt); f.v.y -= 9 * dt; f.p.z += flow * 0.2;
        t1.copy(f.v).normalize(); t2.crossVectors(t1, cF).normalize(); const len = (0.05 + f.v.length() * 0.03) * (1 - u * 0.6), w = f.size * (1 - u);
        pA.copy(f.p).addScaledVector(t1, len); pB.copy(f.p).addScaledVector(t2, w); pC.copy(f.p).addScaledVector(t1, -len * 1.6); pD.copy(f.p).addScaledVector(t2, -w); tri(pA, pB, pC, f.c); tri(pA, pC, pD, f.c);
      } else if (f.kind === 2) {   // 輪：広がりながら細る
        const r = f.size * (0.25 + 0.75 * U.ease.outCubic(Math.min(1, qu + 0.2))), th = f.size * 0.075 * (1 - qu) + 0.004; polyRing(f.p, r - th, r, 20, f.c, sd, 0.07);
      } else if (f.kind === 3) {   // 斬撃の三日月：a→b、手前は太く、12fps で細る
        const n = 10, k = 1 - qu; t1.copy(f.b).sub(f.p); const L = t1.length() || 1; t1.multiplyScalar(1 / L); t2.crossVectors(t1, cF).normalize(); if (t2.y < 0) t2.multiplyScalar(-1);
        for (let s = 0; s < n; s++) { const u0 = s / n, u1 = (s + 1) / n, b0 = Math.sin(u0 * Math.PI), b1 = Math.sin(u1 * Math.PI), w0 = b0 * (0.05 + L * 0.09) * k, w1 = b1 * (0.05 + L * 0.09) * k, bow = L * 0.22;
          pA.copy(f.p).addScaledVector(t1, L * u0).addScaledVector(t2, b0 * bow); pB.copy(pA).addScaledVector(t2, w0); pC.copy(f.p).addScaledVector(t1, L * u1).addScaledVector(t2, b1 * bow); pD.copy(pC).addScaledVector(t2, w1); tri(pA, pB, pD, f.c); tri(pA, pD, pC, f.c); }
      } else if (f.kind === 4) {   // 砂埃：硬い多角形のもこもこ。膨らんで、欠けて消える
        f.p.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - 2.5 * dt); f.p.z += flow * f.flow;
        const r = f.size * (0.6 + 1.6 * U.ease.outCubic(u)) * (qu > 0.7 ? 0.6 : 1), n = 7; for (let s = 0; s < n; s++) { const a0 = (s / n) * 6.2832, a1 = ((s + 1) / n) * 6.2832, r0 = r * (0.7 + 0.5 * hsh(f.seed + s)), r1 = r * (0.7 + 0.5 * hsh(f.seed + (s + 1) % n)); bb(pA, f.p, Math.cos(a0) * r0, Math.sin(a0) * r0 * 0.8); bb(pB, f.p, Math.cos(a1) * r1, Math.sin(a1) * r1 * 0.8); tri(f.p, pA, pB, f.c); }
      } else if (f.kind === 5) {   // 星形の火花：黄の外形＋白の芯。最初のコマが最大
        const k = q === 0 ? 1 : (q === 1 ? 0.72 : 0.4), rot = hsh(f.seed) * 6.28 + q * 0.5; star(f.p, f.size * k, f.size * k * 0.2, 6, f.c2, rot, sd); t3.copy(f.p).addScaledVector(cF, 0.02); star(t3, f.size * k * 0.62, f.size * k * 0.11, 6, f.c, rot, sd);
      } else if (f.kind === 6) {   // 放射線：外へ逃げる細い三角
        const n = 14, r0 = f.size * (0.35 + qu * 0.8), r1 = f.size * (0.9 + qu * 1.1);
        for (let s = 0; s < n; s++) { const a = (s / n) * 6.2832 + hsh(sd + s) * 0.35, w = 0.012 + hsh(sd + s * 3) * 0.03, ra = r0 * (0.8 + 0.4 * hsh(sd + s * 7)), rb = r1 * (0.7 + 0.6 * hsh(sd + s * 5)); bb(pA, f.p, Math.cos(a - w) * ra, Math.sin(a - w) * ra); bb(pB, f.p, Math.cos(a + w) * ra, Math.sin(a + w) * ra); bb(pC, f.p, Math.cos(a) * rb, Math.sin(a) * rb); tri(pA, pB, pC, s % 3 ? f.c : f.c2); }
      }
    }
    fxGeo.setDrawRange(0, fxN); fxGeo.attributes.position.needsUpdate = true; fxGeo.attributes.color.needsUpdate = true; fx.mesh.visible = fxN > 0;
  }

  // ── 板の軌跡：硬い縁の色帯（黄・白・水色）。位置は毎フレーム、縁の揺らぎは 12fps 打ち、尾は穴あきで消える ──
  const TR_N = 44, trail = G.trail = { fn: null, n: 0, on: true, width: 0.085, len: 3.6 };
  let trPts, trPos, trCol, trGeo; const trBands = [[-1, -0.38, '#ffd21f'], [-0.38, 0.42, '#ffffff'], [0.42, 1, '#35d6f2']], trTmp = V(0, 0, 0), trLast = V(0, 0, 0);
  function initTrail() {
    trPts = new Float32Array(TR_N * 4); trPos = new Float32Array(TR_N * 6 * 3 * 3); trCol = new Float32Array(TR_N * 6 * 3 * 3); trGeo = new T.BufferGeometry();
    trGeo.setAttribute('position', new T.BufferAttribute(trPos, 3).setUsage(T.DynamicDrawUsage)); trGeo.setAttribute('color', new T.BufferAttribute(trCol, 3));
    trail.mesh = new T.Mesh(trGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false })); trail.mesh.frustumCulled = false; trail.mesh.renderOrder = 20; G.scene.add(trail.mesh);
    // 色は固定（帯ごと）
    for (let i = 0; i < TR_N; i++) for (let b = 0; b < 3; b++) { const c = rgb(trBands[b][2]); for (let v = 0; v < 6; v++) { const o = ((i * 3 + b) * 6 + v) * 3; trCol[o] = c[0]; trCol[o + 1] = c[1]; trCol[o + 2] = c[2]; } }
  }
  trail.setTarget = (fn) => { trail.fn = fn; trail.n = 0; };
  trail.setColors = (a, b, c) => { [a, b, c].forEach((hex, bi) => { if (!hex) return; const cc = rgb(hex); for (let i = 0; i < TR_N; i++) for (let v = 0; v < 6; v++) { const o = ((i * 3 + bi) * 6 + v) * 3; trCol[o] = cc[0]; trCol[o + 1] = cc[1]; trCol[o + 2] = cc[2]; } }); trGeo.attributes.color.needsUpdate = true; };
  trail.clear = () => { trail.n = 0; };
  function updateTrail(dt, flow) {
    let fn = trail.fn; if (!fn && R.hero && R.hero.trailAnchor) fn = trail._auto || (trail._auto = (o) => R.hero.trailAnchor(o));
    if (!fn || !trail.on) { trail.mesh.visible = false; return; }
    const p = fn(trTmp) || trTmp; if (!p || isNaN(p.x)) { trail.mesh.visible = false; return; }
    // 世界が +z へ流れる分だけ、過去の点を流す
    for (let i = 0; i < trail.n; i++) { trPts[i * 4 + 2] += flow; trPts[i * 4 + 3] += dt; }
    if (trail.n === 0 || trLast.distanceToSquared(p) + flow * flow > 0.02) { const n = Math.min(trail.n, TR_N - 1); trPts.copyWithin(4, 0, n * 4); trPts[0] = p.x; trPts[1] = p.y; trPts[2] = p.z; trPts[3] = 0; trail.n = n + 1; trLast.copy(p); }
    else { trPts[0] = p.x; trPts[1] = p.y; trPts[2] = p.z; }
    while (trail.n > 2 && trPts[(trail.n - 1) * 4 + 2] - p.z > trail.len) trail.n--;
    const n = trail.n, q = Math.floor(R.time.real * 12), cam = G.camera.position; let vi = 0;
    for (let i = 0; i < n - 1; i++) {
      for (let b = 0; b < 3; b++) {
        for (let e = 0; e < 2; e++) {   // 区間の両端
          const j = i + e, x = trPts[j * 4], y = trPts[j * 4 + 1], z = trPts[j * 4 + 2], u = j / (n - 1);
          const j2 = Math.min(n - 1, j + 1), j1 = Math.max(0, j - 1); t1.set(trPts[j2 * 4] - trPts[j1 * 4], trPts[j2 * 4 + 1] - trPts[j1 * 4 + 1], trPts[j2 * 4 + 2] - trPts[j1 * 4 + 2]); t2.set(x - cam.x, y - cam.y, z - cam.z); t3.crossVectors(t1, t2).normalize();
          // 太さ：頭は細く→太く→尾へ細る。帯ごとに 12fps の揺らぎ。尾は穴あき
          let w = trail.width * Math.min(1, u * 9 + 0.15) * Math.pow(1 - u, 0.7); const jit = hsh(j * 3.1 + q * 13.7 + b * 5.3) - 0.5; w *= 1 + jit * 0.5;
          const hole = u > 0.55 && hsh(Math.floor((j + q) / 2) * 9.1 + q * 0.37 + b) < (u - 0.55) * 1.6 ? 0 : 1;
          const lo = trBands[b][0] + jit * 0.16 * (b === 0 ? 0 : 1), hi = trBands[b][1] + jit * 0.16 * (b === 2 ? 0 : 1), mid = (lo + hi) / 2, a = mid + (lo - mid) * hole, c = mid + (hi - mid) * hole;
          (e ? pC : pA).set(x + t3.x * w * a, y + t3.y * w * a + 0.02, z + t3.z * w * a); (e ? pD : pB).set(x + t3.x * w * c, y + t3.y * w * c + 0.02, z + t3.z * w * c);
        }
        const o = vi * 3; trPos[o] = pA.x; trPos[o + 1] = pA.y; trPos[o + 2] = pA.z; trPos[o + 3] = pB.x; trPos[o + 4] = pB.y; trPos[o + 5] = pB.z; trPos[o + 6] = pD.x; trPos[o + 7] = pD.y; trPos[o + 8] = pD.z;
        trPos[o + 9] = pA.x; trPos[o + 10] = pA.y; trPos[o + 11] = pA.z; trPos[o + 12] = pD.x; trPos[o + 13] = pD.y; trPos[o + 14] = pD.z; trPos[o + 15] = pC.x; trPos[o + 16] = pC.y; trPos[o + 17] = pC.z; vi += 6;
      }
    }
    trGeo.setDrawRange(0, vi); trGeo.attributes.position.needsUpdate = true; trail.mesh.visible = vi > 0;
  }

  // ── 前景のぼけた物：カメラのすぐ脇を、世界の速さで通り過ぎる（焼いたぼけ絵の板。被写界深度は使わない） ──
  const fg = { t: 1.2, z: 0, x: 0, on: false, enabled: true, h: 3, kind: 0 };
  function initFg() {
    const tex = bakeFg(); fg.mat = new T.MeshBasicMaterial({ map: tex, color: 0x23245c, transparent: true, depthWrite: false, depthTest: false, opacity: 0.9 });
    fg.mesh = new T.Mesh(new T.PlaneGeometry(1, 1), fg.mat); fg.mesh.renderOrder = 40; fg.mesh.frustumCulled = false; fg.mesh.visible = false; G.scene.add(fg.mesh); G.fg = fg; fg.uv = fg.mesh.geometry.attributes.uv;
  }
  function updateFg(rdt, flow, speed) {
    if (!fg.enabled || speed < 3) { fg.mesh.visible = false; fg.on = false; return; }
    const cam = G.camera; cF.setFromMatrixColumn(cam.matrixWorld, 2);   // cF＝カメラの後ろ向き
    if (!fg.on) { fg.t -= rdt; if (fg.t > 0) return; fg.on = true; fg.kind = Math.floor(Math.random() * 4); const k = fg.kind, u0 = k / 4, u1 = (k + 1) / 4, uv = fg.uv; uv.setXY(0, u0, 1); uv.setXY(1, u1, 1); uv.setXY(2, u0, 0); uv.setXY(3, u1, 0); uv.needsUpdate = true;
      // カメラの後ろから現れ、視線の外側（向いている向きと反対の脇）をかすめて遠ざかる
      const side = cF.x > 0 ? 1 : -1; fg.x = cam.position.x + side * (0.45 + Math.random() * 0.4); fg.z = cam.position.z - 5; fg.h = k === 3 ? 1.5 : (k === 1 ? 2.2 : 3.4); fg.y = k === 1 ? 1.5 + Math.random() * 0.5 : fg.h * 0.5 - 0.1; }
    fg.z += flow; const d = (fg.x - cam.position.x) * -cF.x + (fg.z - cam.position.z) * -cF.z;   // 視線に沿った距離
    if (d > 3.8 || fg.z - cam.position.z > 14) { fg.on = false; fg.mesh.visible = false; fg.t = 1.2 + Math.random() * 2.8; return; }
    const m = fg.mesh; m.visible = d > 0.25; m.position.set(fg.x, fg.y, fg.z); m.scale.set(fg.h, fg.h, 1); m.quaternion.copy(cam.quaternion); fg.mat.opacity = 0.92 * U.clamp((3.6 - d) / 1.5, 0, 1);   // 人物（約4m先）に届く前に消す：遠ざかった板が戦いの上に「煤」のように残らない
  }

  // ── 人物の足元の影（路面への投影の代わりの楕円。光の向きへ伸ばす。world の落ち影とステンシルを共有） ──
  const blob = { on: true, list: [] };
  function initBlob() {
    const n = 14, pos = []; for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.2832, a1 = ((i + 1) / n) * 6.2832; pos.push(0, 0, 0, Math.cos(a1), 0, Math.sin(a1), Math.cos(a0), 0, Math.sin(a0)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); blob.mat = G.shadowMat();
    for (let i = 0; i < 2; i++) { const m = new T.Mesh(g, blob.mat); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; G.scene.add(m); blob.list.push(m); }
    G.blob = blob;
    // 無風の足元の「色の抜けた輪」：淡い円盤と細い輪（路面に貼り付く。描画1回、無風のときだけ）
    drain.mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uFx: UN.uFx },
      vertexShader: 'varying vec2 vQ; void main(){ vQ = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uK, uT, uFx; varying vec2 vQ; void main(){ float r = length(vQ), w = fwidth(r)*1.2+.004; float a = .2*smoothstep(1.,.15,r) + .62*(1.-smoothstep(0., w, abs(r-.6))) + .34*(1.-smoothstep(0., w, abs(r-(.68+.26*fract(uT))) ))*(1.-fract(uT)); gl_FragColor = vec4(vec3(.9,.93,1.), a*uK*step(r,1.)*(uFx > .5 ? 0. : 1.)); }', extensions: { derivatives: true } }));
    drain.mesh.rotation.x = -Math.PI / 2; drain.mesh.frustumCulled = false; drain.mesh.renderOrder = 7; drain.mesh.visible = false; G.scene.add(drain.mesh);
  }
  const drain = { mesh: null, k: 0 };
  function updateDrain(rdt) {
    const e = R.enemy, on = !!(e && e.spec && e.spec.drain && e.root && e.root.parent && e.root.visible !== false && R.state && R.state.phase !== 'title');
    drain.k += ((on ? 1 : 0) - drain.k) * (1 - Math.exp(-rdt * (on ? 1.6 : 4))); if (!on && drain.k < 0.01) { drain.k = 0; UN.uDrainS.value.w = 0; drain.mesh.visible = false; return; }
    if (on) { const p = e.root.position; drain.mesh.position.set(p.x, 0.02, p.z); t1.set(p.x, 0.5, p.z).project(G.camera); UN.uDrainS.value.x = t1.x * 0.5 + 0.5; UN.uDrainS.value.y = t1.y * 0.5 + 0.5; }
    UN.uDrainS.value.z = 0.55; UN.uDrainS.value.w = 0.82 * drain.k; const m = drain.mesh; m.visible = true; m.scale.set(3.6, 3.6, 1); m.material.uniforms.uK.value = drain.k; m.material.uniforms.uT.value = R.time.real * 0.45;
  }
  function updateBlob() {
    const who = [R.hero, R.enemy];
    for (let i = 0; i < 2; i++) { const m = blob.list[i], r = who[i]; if (!blob.on || !r || !r.root || !r.root.parent || r.root.visible === false) { m.visible = false; continue; }
      const p = r.root.position, h = 0.55, ox = -LIGHT.x / LIGHT.y * h, oz = -LIGHT.z / LIGHT.y * h, L = Math.min(2.6, Math.hypot(ox, oz));
      const k = L / (Math.hypot(ox, oz) || 1); m.visible = true; m.position.set(p.x + ox * k * 0.8, 0.012, p.z + oz * k * 0.8); m.rotation.y = Math.atan2(-oz, ox); m.scale.set(0.34 + L * 0.8, 1, 0.3); }
  }

  // ── 毎コマの更新と描画 ──
  const camQ = new T.Quaternion(), rollQ = new T.Quaternion(), ZAX = V(0, 0, 1);
  G.update = (dt, rdt) => {
    const p = (PRESETS[rig.name] || PRESETS.duel)(rig.opts), k = 1 - Math.exp(-rdt * rig.k), c = rig.cur, rt = R.time.real;
    c.pos.lerp(p.pos, k); c.look.lerp(p.look, k); c.fov = U.lerp(c.fov, p.fov, k); c.roll = U.lerp(c.roll, p.roll, k);
    // 揺れ：24fps の離散。残り時間で減衰
    rig.shakeT = Math.max(0, rig.shakeT - rdt); const sa = rig.shakeT > 0 ? rig.shakeAmp * (0.35 + 0.65 * rig.shakeT / rig.shakeDur) : 0; if (rig.shakeT <= 0) rig.shakeAmp = 0;
    const q = Math.floor(rt * 24), rr = U.rng(q * 31 + 7); rig.off.set((rr() - 0.5) * sa, (rr() - 0.5) * sa, 0); const sroll = (rr() - 0.5) * sa * 0.25;
    let fov = c.fov, roll = c.roll + sroll;
    if (rig.pn.t < rig.pn.dur) { rig.pn.t += rdt; fov += rig.pn.fov * (1 - U.ease.outCubic(Math.min(1, rig.pn.t / rig.pn.dur))); }
    if (rig.tl.t < rig.tl.dur) { rig.tl.t += rdt; roll += rig.tl.a * (1 - U.ease.outCubic(Math.min(1, rig.tl.t / rig.tl.dur))); }
    rig.kv.multiplyScalar(Math.exp(-rdt * 9));
    // 手持ちの息づかい（ごく小さく）
    const bx = Math.sin(rt * 0.9) * 0.012 + Math.sin(rt * 2.3) * 0.005, by = Math.sin(rt * 1.3 + 1) * 0.01;
    const cam = G.camera; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.copy(c.pos); cam.lookAt(c.look);
    cam.translateX(rig.off.x + rig.kv.x + bx); cam.translateY(rig.off.y + rig.kv.y + by); cam.translateZ(rig.kv.z); cam.rotateZ(roll + Math.sin(rt * 0.7) * 0.004); cam.updateMatrixWorld(true);
    UN.uLv.value.copy(LIGHT).transformDirection(cam.matrixWorldInverse);
    G.sky.position.copy(cam.position); G.sky.material.uniforms.uRot.value = (rt * 0.0006) % 1;
    if (G.sunGlow.visible) { G.sunGlow.position.copy(cam.position).addScaledVector(G.sunDir || LIGHT, 600); G.sunGlow.quaternion.copy(cam.quaternion); G.sunGlow.scale.setScalar(G.sunGlowSize || 900); }
    const speed = (R.cfg.speed || 14) * (R.speedMul === undefined ? 1 : R.speedMul), flow = speed * dt;
    const bt = R.audio && typeof R.audio.beat === 'number' ? R.audio.beat : 1; UN.uPulse.value = 1 + 0.16 * (1 - bt) * (1 - bt);   // 灯りが拍で少し脈打つ
    updateFx(dt, flow); updateTrail(dt, flow); updateFg(rdt, flow, speed); updateBlob(); updateDrain(rdt);
  };
  G.render = (rdt) => { if (!G.skyTex) G.setSky(null); drawOverlay(rdt || 0); if (R.world.cull) R.world.cull(G.camera); G.renderer.render(G.scene, G.camera); };
  G.C = C; G.LIGHT = LIGHT; G.glsl = { noise: NOISE, finish: FINISH };   // 他の担当が自前の材質に霧・周辺の墨・インパクトフレームを入れるための部品（uniform は G.UN）
})();
