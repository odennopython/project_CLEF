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
  UN.uTier = { value: 0 }; UN.uSpeed = { value: 1 };   // 速度感の hook（担当 CAM が毎コマ書く）：uTier＝勢いの段 0..4（小数でなじむ）、uSpeed＝いまの世界の流速の倍率（ヒットストップ中は 0）。路面の流線などの材質が読む
  // v002（COL）：色の仕上げ用の共有 uniform。uGradeS/H＝分割トーン（暗部／明部に掛ける色）、uGrade＝(陰の明るさ, 彩度, コントラスト, 中間の持ち上げ)、uSat＝街の彩度（被弾・無風で落とす）、uHalftone＝陰の網点、
  // uD1＝(陰を区画の陰色へ寄せる量, 陰の彩度, 色トレスの幅, 色トレスの濃さ)、uD4＝(空の側の縁, 段3の差し色の縁, 街の日向の固有色を守る量, 路面の色帯)、uEdgeC＝色トレスの色、uAccC／uAccC2＝区画の差し色、uVigC＝周辺の色、uSplit＝(点 x,y／法線 x,y)、uClk＝実時間、uTierC＝なめらかな段位
  Object.assign(UN, { uGradeS: { value: new T.Vector3(1, 1, 1) }, uGradeH: { value: new T.Vector3(1, 1, 1) }, uGrade: { value: new T.Vector4(1, 1.12, 0.08, 0) }, uSat: { value: 1 }, uHalftone: { value: 0.08 }, uImpactMode: { value: 0 },
    uD1: { value: new T.Vector4(0.35, 1.15, 0.03, 0.8) }, uD4: { value: new T.Vector4(0.6, 0, 0, 0) }, uEdgeC: { value: new T.Vector3(1, 0.6, 0.18) }, uAccC: { value: new T.Vector3(0.1, 0.79, 0.7) }, uAccC2: { value: new T.Vector3(0.18, 0.42, 1) }, uVigC: { value: new T.Vector3(0.12, 0.14, 0.4) },
    uSplit: { value: new T.Vector4(0.5, 0.5, 0.7, 0.7) }, uClk: { value: 0 }, uTierC: { value: 0 }, uOutK: { value: 1.3 }, uShT: { value: new T.Vector3(1, 1, 1) } });   // uShT＝路面の落ち影の色み（空の青と同じ色相に重ねない）
  // ── GLSL の共通部品 ──
  const NOISE = `float h3(vec3 p){ p = fract(p*0.3183+0.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }`;
  // finish：霧 → 周辺の墨 → インパクトフレーム（1=白地に墨と網点／2=墨地に白／3=反転／4=黄と墨）
  // v002（COL）：colShade＝陰の色（D1：固有色×陰の明るさを、区画の陰の色相へ寄せる。暖色の面は赤紫へ、寒色・無彩の面は青へ）、colEdge＝光と陰の境の色トレス（D2）、
  //   グレーディング（分割トーン・彩度・コントラスト）、陰の網点、区画の陰色の周辺減光、インパクト（5=補色コマ：地が信号黄・人物が墨／6=斜めの分割：片側 3・片側 5）
  const FINISH = `uniform vec3 uFog, uInkC, uGradeS, uGradeH, uVigC, uEdgeC, uAccC, uAccC2; uniform vec4 uFogP, uDrainS, uGrade, uSplit, uD1, uD4; uniform vec2 uRes; uniform float uFx, uVig, uSat, uHalftone, uImpactMode, uClk, uTierC;
    const vec3 kLW = vec3(.3,.55,.15), kSY = vec3(1.,.824,.118);
    float fogOf(float depth){ float f = clamp((depth-uFogP.x)*uFogP.y, 0., 1.); return f*(2.-f)*uFogP.z; }
    float htDot(float r){ vec2 g = gl_FragCoord.xy*(64./uRes.y); g = vec2(g.x+g.y, g.x-g.y); return step(length(fract(g)-.5), r); }
    float halftone(){ return htDot(.36); }
    float splitSide(){ vec2 q = gl_FragCoord.xy/uRes - uSplit.xy; q.x *= uRes.x/uRes.y; return dot(q, uSplit.zw); }   // 分割線からの符号つき距離（画面の高さ=1）
    float fxOf(){ return uFx < 5.5 ? uFx : (splitSide() > 0. ? 3. : 5.); }
    vec3 colShade(vec3 base, vec3 shC, float flatK){
      float sl = dot(shC, kLW), bl = dot(base, kLW), tl = bl*sl*1.55; tl = mix(tl, sl*.85, flatK*smoothstep(.1,.6,bl))*uGrade.x;   // 明るさ（暗い色は潰さない）。uGrade.x＝区画ごとの陰の明るさ
      float mx = max(base.r, max(base.g, base.b)), sat = (mx - min(base.r, min(base.g, base.b)))/max(mx, .001), warm = clamp((base.r - base.b)/max(mx, .001)*2.6 + .08, 0., 1.);
      float grn = clamp((base.g - max(base.r, base.b))/max(mx, .001)*3.5, 0., 1.);   // 緑の面（葉）：陰を赤紫へ寄せると茶色に濁る → 青緑へ寄せ、寄せる量も半分に
      vec3 hue = shC*mix(mix(vec3(.78,1.02,1.2), vec3(1.42,.8,.98), warm), vec3(.62,1.3,.84), grn); hue *= tl/max(dot(hue, kLW), .001);
      vec3 own = (vec3(bl) + (base - bl)*(1. + .9*(1. - clamp(sat*2.5, 0., 1.))))*(tl/max(bl, .001));   // 淡い色（壁の地色）は、陰の中で色味を強める（陰が一色に濁らない）
      vec3 sh = mix(own, hue, mix(min(1., uD1.x + .28), uD1.x, clamp(sat*8., 0., 1.))*(1. - .5*grn));   // 無彩の面（路面・コンクリート）は陰色を強く、色のある面は固有色を残す
      return max(mix(vec3(dot(sh, kLW)), sh, uD1.y), 0.);
    }
    vec3 colEdge(vec3 col, float d, float th, float aa){ float e = smoothstep(th-aa, th+aa, d)*(1.-smoothstep(th+uD1.z-aa, th+uD1.z+aa, d)); return mix(col, uEdgeC, e*uD1.w); }
    vec3 finish(vec3 col, float lit, float f){
      float ch = step(1.5, lit); lit -= 2.*ch;   // 人物の材質は lit+2 で呼ぶ（人物かどうかを finish に伝える）
      col = mix(col, uFog, f);
      if (uDrainS.w > 0. && ch < .5) { vec2 dq = gl_FragCoord.xy/uRes - uDrainS.xy; dq.x *= uRes.x/uRes.y; float g = dot(col, vec3(.3,.55,.15)); col = mix(col, vec3(g)*vec3(.95,.98,1.08) + .03, uDrainS.w*(.14 + .86*smoothstep(uDrainS.z, uDrainS.z*.3, length(dq)))); }   // 無風のまわり：街の色が抜ける（人物は抜かない＝ナギだけが色を持つ）
      float gy = dot(col, kLW); col *= mix(uGradeS, uGradeH, smoothstep(.1,.75,gy));   // 分割トーン
      gy = dot(col, kLW); col = max(mix(vec3(gy), col, uGrade.y*mix(uSat, 1., ch)), 0.);   // 彩度（uSat は街だけ：人物は色を保つ）
      vec3 cc = min(col, 1.); col = mix(col, cc*cc*(3.-2.*cc), uGrade.z); col *= 1. + uGrade.w*(1.-cc);
      vec2 q = gl_FragCoord.xy/uRes-.5; q.x *= .82; float vq = smoothstep(.16,.5,dot(q,q));
      col *= 1. - uHalftone*(1.-lit)*(1.-f)*(1.-.6*ch)*(.3 + 1.5*vq)*htDot(.2 + .14*vq);   // 陰の網点：画面の中央は小さく薄く、四隅へ向けて大きく濃く（スクリーントーンの階調。壁一面の点々にしない）
      col = mix(col, uVigC, vq*uVig);
      if (uFx > .5) {
        float fx = fxOf(), L = max(lit, smoothstep(.25,.6,f)), tone = max(L, 1.-halftone());
        if (fx < 1.5) col = mix(uInkC, vec3(1.), tone);
        else if (fx < 2.5) col = mix(vec3(1.), uInkC*.6, tone);
        else if (fx < 3.5) col = ch > .5 ? mix(kSY, vec3(1.), step(.5, lit)) : mix(vec3(.02,.02,.07), vec3(.22,.24,.66), (1.-L)*halftone());   // 完璧な弾き：墨の地に白い線、人物は白と黄（淡い反転をやめた。白い面は人物だけ＝大きな白の明滅にしない）
        else if (fx < 4.5) col = mix(uInkC, kSY, step(.5, L));
        else col = ch > .5 ? mix(vec3(.02,.02,.07), uInkC, step(.5, lit)) : mix(kSY, vec3(1.,.6,.12), (1.-L)*halftone());   // 補色コマ：地が信号黄（陰は橙の網点）、人物は墨
        if (uFx > 5.5) { float sd = abs(splitSide())*720.; col = mix(col, vec3(.02,.02,.07), step(sd, 7.)); col = mix(col, vec3(1.), step(sd, 3.5)); }   // 分割線：白い線と両側の墨
      }
      return col;
    }`;
  // ── 人物・小物用の2階調の塗り（1物体1色。uniform で色を持つ） ──
  const TOON_V = `uniform float uSeed; varying vec3 vN, vO, vV;
    void main(){ vN = normalize(normalMatrix*normal);
      vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vO = position*s + uSeed;   // 物体空間（拡大だけ反映）＝むらが物に貼り付く
      vec4 mv = modelViewMatrix*vec4(position,1.); vV = mv.xyz; gl_Position = projectionMatrix*mv; }`;
  const TOON_F = `uniform vec3 uBase, uSunC, uShadeC, uLv, uRimC, uSkyRef; uniform float uFlat, uTh, uForce, uBrush, uFlash, uRim, uRimG, uSheen; varying vec3 vN, vO, vV;
    ${NOISE} ${FINISH}
    void main(){
      vec3 N = normalize(vN); float d = dot(N, uLv)*.5+.5; float aa = fwidth(d)*.9+.004;
      float lit = uForce < 0. ? smoothstep(uTh-aa, uTh+aa, d) : uForce;
      float m = uBrush > 0. ? n3(vO*1.3)*.6 + n3(vO*5.1)*.4 - .5 : 0.;
      vec3 base = uBase*(1.+m*uBrush);
      float lum = dot(uBase, vec3(.3,.5,.2));
      vec3 sh = colShade(base, uShadeC, uFlat);   // 陰（D1）：固有色を残して区画の陰の色相へ。暗い色は潰さない
      vec3 col = mix(sh, base*uSunC, lit);
      if (uForce < 0.) col = colEdge(col, d, uTh, aa);   // 光と陰の境の色トレス（D2）
      float rimK = max(uRim, uRimG), fr = 1.-abs(dot(N, normalize(-vV))), ra = fwidth(fr)+.01;
      if (uSheen > .5) { if (uSheen < 1.5) { float q12 = floor(uClk*12.); col = mix(col, vec3(1.), step(abs(N.y - .5 - .03*sin(q12*1.7) - .035*sin(atan(N.x, N.z)*9. + q12)), .05)*(.35+.65*lit)*.85); } else col = mix(col, vec3(1.), step(.955, dot(N, normalize(uLv + normalize(-vV))))); }   // D3：1=髪の天使の輪（視線空間の高さの帯、12fps で刻む）／2=金属の点ハイライト
      if (rimK > 0.) col = mix(col, mix(uRimC, uAccC, uD4.y), smoothstep(.66-ra,.66+ra, fr*(.55+.45*d))*rimK);   // 光の側の縁（暖色。段3では差し色）
      col = mix(col, uSkyRef, smoothstep(.7-ra,.7+ra, fr*(.45+.55*N.y))*(1.-lit)*uD4.x);   // D4：陰の側・上向きの縁は空の色
      col = mix(col, vec3(1.), uFlash);
      gl_FragColor = vec4(finish(col, lit, fogOf(-vV.z)*.6), 1.);
    }`;
  let seedN = 0;
  // 2階調の塗りの材質。o: { flat（陰の中の色差を潰す量）, th（光と陰の境）, force（-1=計算／0=常に陰／1=常に光）, brush（筆むらの量）, rim（縁の光 0..1）, ink（0=線なし／'thin'／'mid'／'bold'）, side }
  G.toon = (hex, o) => {
    o = o || {}; const c = new T.Color(hex);
    return new T.ShaderMaterial({ extensions: { derivatives: true }, vertexShader: TOON_V, fragmentShader: TOON_F, side: o.side !== undefined ? o.side : T.FrontSide,
      uniforms: Object.assign({ uBase: { value: new T.Vector3(c.r, c.g, c.b) }, uFlat: { value: o.flat !== undefined ? o.flat : 0.45 }, uTh: { value: o.th || 0.52 }, uForce: { value: o.force !== undefined ? o.force : -1 }, uBrush: { value: o.brush !== undefined ? o.brush : 0.1 }, uFlash: { value: 0 }, uRim: { value: o.rim || 0 }, uSheen: { value: o.sheen || 0 }, uSeed: { value: (seedN++ * 7.31) % 97 } }, UN) });
  };
  // 墨線（背面法）。太さは画面の高さ720を基準にした画素（端末の解像度によらず同じ見た目）
  const OUT_F = `uniform vec3 uCol; uniform float uUseInk; varying float vD; ${FINISH}
    void main(){ vec3 c = mix(uCol, uInkC, uUseInk); if (uFx > .5) { float fx = fxOf(); c = fx < 1.5 ? uInkC : (fx < 3.5 ? vec3(1.) : uInkC); } else { c = mix(c, uFog, fogOf(vD)); } gl_FragColor = vec4(c, 1.); }`;
  const outlineMat = (px, hex) => new T.ShaderMaterial({ side: T.BackSide, uniforms: Object.assign({ uW: { value: px }, uCol: { value: hex ? v3(new T.Color(hex)) : new T.Vector3() }, uUseInk: { value: hex ? 0 : 1 } }, UN),
    vertexShader: 'uniform float uW, uPx, uOutK; uniform vec2 uRes; varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vec3 n = normalize(normalMatrix*normal); vec4 c = projectionMatrix*mv; vec2 dir = normalize((projectionMatrix*vec4(n,0.)).xy + 1e-5); c.xy += dir*uW*uOutK*uPx*2./uRes*c.w; gl_Position = c; }',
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
  // aSway（v002）：x=量（×0.6m）、y=位相、w=1 なら揺れは x 方向（鯉のぼり）、z=種類（0=布：面の法線の向きへ揺れる／0.5=風車：position が中心・aOut が中心からの腕・法線まわりに回る（段位で速く）／1=サインポール：y 軸まわりに回る）
  const WORLD_V = `attribute vec3 color; attribute vec4 aP; attribute float aOcc; attribute vec4 aGlow; attribute vec4 aSway; attribute vec3 aOut; uniform float uClk, uTierC;
    varying vec3 vN, vO, vC; varying vec4 vP; varying float vD, vOcc, vWz; varying vec4 vG; varying vec2 vUv, vM;
    void main(){ vec3 pos = position, nrm = normal;
      if (aSway.x > 0.) { float ph = aSway.y*6.2832, amp = aSway.x*.6; vec3 dn = aSway.w > .5 ? vec3(1.,0.,0.) : normal*sign(normal.x + normal.z*1.37 + normal.y*.61 + .0001);
        if (aSway.z < .25) pos += dn*amp*(sin(uClk*(2.1 + uTierC*.45) + ph + position.z*1.7 + position.x*1.3) + .45*sin(uClk*5.3 + ph*2.1 + position.z*3.1));
        else if (aSway.z < .75) { float a = uClk*(2.2 + uTierC*2.6)*(.7 + aSway.y*.6) + ph; vec3 o = aOut*amp; pos = position + o*cos(a) + cross(dn, o)*sin(a); }
        else { float a = uClk*2.6, c = cos(a), sn = sin(a); vec3 o = aOut*amp; pos = position + vec3(o.x*c - o.z*sn, o.y, o.x*sn + o.z*c); nrm = vec3(nrm.x*c - nrm.z*sn, nrm.y, nrm.x*sn + nrm.z*c); } }
      vN = normalize(normalMatrix*nrm); vO = pos; vC = color; vP = aP; vOcc = aOcc; vG = aGlow; vUv = uv; vWz = (modelMatrix*vec4(pos,1.)).z;
      vM = abs(normal.y) > .7 ? vec2(position.x*.7 + 3., position.z*.16) : vec2(position.x*.8 + position.z*.6, position.y*.26 + position.z*.03);   // 筆むらの向き：壁は縦に、路面は道なりに流れる
      vec4 mv = modelViewMatrix*vec4(pos,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`;
  const WORLD_F = `uniform vec3 uSun, uShade, uLv, uSkyRef; uniform float uGlow; uniform sampler2D uAtlas;
    uniform sampler2D uNoise; varying vec3 vN, vO, vC; varying vec4 vP; varying float vD, vOcc, vWz; varying vec4 vG; varying vec2 vUv, vM;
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
      vec3 sh = colShade(base, uShade, .4);   // D1
      sh.g = mix(sh.g, sh.b, .5*clamp((min(base.g, base.b) - base.r)*8., 0., 1.));   // 水色の面（薄水の壁・硝子）の陰は水色へ（空と路面の影と同じ青に重ねない）
      sh *= 1.+.1*m; sh = mix(sh, base*uSun*vec3(1.,.9,.85), .2*exp(-max(vO.y-.2,0.)*.5)*step(.25, vO.y));   // 陰の中にも筆むら。地面に近い壁は照り返しで少し温かい
      vec3 col = mix(sh, base*mix(uSun, vec3(dot(uSun, kLW)*1.04), uD4.z), lit);   // 日向：色の強い光（夕・夜）でも壁の固有色が残る
      if (vP.z > .01 && vP.x < .25) col = colEdge(col, d, .52, aa);   // D2：丸い物（葉）の光と陰の境に色トレス
      if (uD4.w > .01 && vP.x > .05 && vP.x < .15) {   // E28 路面の色帯：主人公の周り 8m、進む向きへ流れる差し色の流線（段2から）
        float ln = vO.x*1.3 + .5, lane = floor(ln), h = fract(sin(lane*91.7)*43758.5), u = (vWz - uClk*(15. + h*16.))/(5. + h*5.) + h*7., sg = fract(u), hh = fract(sin((floor(u) + lane*13.)*12.9898)*43758.5), len = .4 + .45*hh, t = sg/len;
        float mk = step(t, 1.)*step(abs(fract(ln) - .5), (.08 + .15*hh)*t)*step(hh, .9*uD4.w*(1. - length(vec2(vO.x, vWz))/8.));
        col = mix(col, (hh < .12 ? vec3(1.) : (fract(hh*7.) < .5 ? uAccC : uAccC2))*(.8 + .2*lit), mk*.82); }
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
    vertexShader: `attribute vec3 aOut; attribute vec4 aP; attribute vec3 color; uniform float uPx; uniform vec2 uRes; varying float vD; varying vec3 vC;
      void main(){ vC = color; vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vec4 c = projectionMatrix*mv; vec3 n = normalize(normalMatrix*aOut);
        vec2 dir = normalize((projectionMatrix*vec4(n,0.)).xy + 1e-5); float w = aP.w*3.2*clamp(9./max(vD,.1), .0, 1.25); if (aP.w < .01) c.z = c.w*2.;
        c.xy += dir*w*uPx*2./uRes*c.w; gl_Position = c; }`,
    fragmentShader: `uniform vec3 uShade; varying float vD; varying vec3 vC; ${FINISH}
      void main(){ vec3 c = mix(uInkC, vC*(dot(uShade, kLW)*.72), smoothstep(9., 30., vD)*.86);   // D5：近くは墨、遠い建物の線は固有色を暗くした色（遠景が墨で黒ずまない）
        if (uFx > .5) { float fx = fxOf(); c = fx < 1.5 ? uInkC : (fx < 3.5 ? vec3(1.) : uInkC); } else c = mix(c, uFog, fogOf(vD)); gl_FragColor = vec4(c, 1.); }` });
  // 線の束（電線・手すり・自転車・ひび割れ以外の細い物）：画面上の最小の太さを保つリボン
  G.lineMat = () => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: Object.assign({}, UN),
    vertexShader: `attribute vec3 aOther; attribute vec3 color; attribute vec2 aSW; uniform vec2 uRes; uniform float uPx; varying vec3 vC; varying float vD;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vec4 a = projectionMatrix*mv, b = projectionMatrix*modelViewMatrix*vec4(aOther,1.);
        if (a.w < .06 && b.w > .06) a = mix(a, b, (.06-a.w)/(b.w-a.w)); else if (b.w < .06 && a.w > .06) b = mix(b, a, (.06-b.w)/(a.w-b.w));   // 手前の面をまたぐ線は、見える側へ寄せる
        vec2 dir = (b.xy*a.w - a.xy*b.w)*uRes; dir = normalize(dir + 1e-6);
        float px = max(aSW.y*projectionMatrix[1][1]*uRes.y*.25/max(a.w,.05), .55*uPx);   // 半分の太さ（画素）。細くなりすぎない
        a.xy += vec2(-dir.y, dir.x)*aSW.x*px*2./uRes*a.w; vC = color; gl_Position = a; }`,
    fragmentShader: `uniform vec3 uSun, uShade; varying vec3 vC; varying float vD; ${FINISH}
      void main(){ float f = fogOf(vD); vec3 c = mix(vC*mix(uShade*1.5, uSun, .62), uFog, f); if (uFx > .5) { float fx = fxOf(); c = fx < 1.5 ? uInkC : (fx < 3.5 ? vec3(1.) : uInkC); } gl_FragColor = vec4(c, 1.); }` });
  // 落ち影（乗算）。ステンシルで二重に暗くしない。遠くは霧で消える。インパクトフレームでは網点
  G.shadowMat = () => new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendEquation: T.AddEquation,
    stencilWrite: true, stencilFunc: T.NotEqualStencilFunc, stencilRef: 1, stencilZPass: T.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: Object.assign({}, UN),
    vertexShader: 'attribute vec2 aSh; varying float vD; varying vec3 vO; varying vec2 vSh; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; vO = position; vSh = aSh; gl_Position = projectionMatrix*mv; }',
    fragmentShader: `uniform vec3 uSun, uShade, uShT; varying float vD; varying vec3 vO; varying vec2 vSh; ${FINISH}
      void main(){ vec3 k = clamp(uShade*uShT*(1.25*uGrade.x)/uSun, 0., 1.); k *= 1. - uHalftone*.4*htDot(.22);
        k = mix(k, mix(vec3(1.), uEdgeC, .62), step(.5, vSh.y));   // D7：影の縁の色の筋（縁の三角は芯のあとに描く＝ステンシルで影の外側だけに残る）
        k = mix(k, vec3(1.), max(vSh.x, fogOf(vD)));
        if (uFx > .5) { float fx = fxOf(); k = fx < 1.5 ? mix(vec3(1.), uInkC, halftone()) : vec3(fx < 3.5 || fx > 4.5 ? 1. : .25); }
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
    if (p.grade && G.post) G.post.grade(p.grade);   // v002：区画のグレーディング・色トレス・差し色（下の G.post）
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
      x.save(); x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.clip(); if (sp.cMid) { x.fillStyle = sp.cMid; x.beginPath(); x.arc(b.x + lx * b.r * 0.09, b.y - b.r * 0.13, b.r * 0.99, 0, 7); x.fill(); } x.fillStyle = sp.cLit; x.beginPath(); x.arc(b.x + lx * b.r * 0.2, b.y - b.r * 0.3, b.r * 0.98, 0, 7); x.fill(); x.restore();   // cMid＝雲の陰と光のあいだの色の1段（D8：桃〜紫）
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
    rigBus();   // カメラの反応（画角の一撃・傾き・押し・ショットの切り替え）は rig がバスを聞いて自分で出す（docs/63）
    G.resize(); window.addEventListener('resize', G.resize);
  };
  // 画質：low＝画素比1・街の墨線なし・前景なし／mid＝画素比1.5まで／high＝2まで（ui の設定 R.cfg.quality とバス 'quality'）
  // 妥協返済 D8（headless の実測）：1コマの描画時間はほぼ画素数に比例し（high 1688×780：mid 1266×585：low 844×390 ＝ 1.8：1：0.47）、その約85%が街の面の塗り。人物の墨線・効果・網点は誤差の範囲。
  // ＝効く梯子は画素比だけ。low ではそれに加えて、街の墨線（描画 −3、三角形 −1.6万）・前景・帯の節の数（fx_ribbon）・陰の網点を落とす（網点は uniform を 0 にするだけで式は残る＝速さへの効果は測れなかった。見た目の差も 844×390 の撮影では小さい。効くのは画素比）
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
  rig.go = (name, opts) => { if (!PRESETS[name]) name = 'duel'; rig.name = name; rig.t0 = R.time.real; rig.opts = opts || {}; rig.k = (opts && opts.k) || 6; if (opts && opts.side) rig.side = opts.side < 0 ? -1 : 1; if (CHASE) { chaseGo(name, rig.opts); return; } if (opts && opts.snap) { const p = PRESETS[name](rig.opts); rig.cur.pos.copy(p.pos); rig.cur.look.copy(p.look); rig.cur.fov = p.fov; rig.cur.roll = p.roll; } };
  rig.cut = (name, opts) => rig.go(name, Object.assign({}, opts, { snap: true }));
  rig.punch = (fov, dur) => { rig.pn.fov = fov; rig.pn.t = 0; rig.pn.dur = dur || 0.25; };          // 画角の一撃（負＝寄る）。dur で戻る
  rig.tilt = (rad, dur) => { rig.tl.a = rad; rig.tl.t = 0; rig.tl.dur = dur || 0.4; };              // 一時的な傾き
  rig.kick = (x, y, z) => { rig.kv.set(x || 0, y || 0, z || 0); };                                  // 被弾の押し（カメラ空間 m）。ばねで戻る
  G.shake = (amp, dur) => { rig.shakeAmp = Math.max(rig.shakeAmp, amp); rig.shakeT = Math.max(rig.shakeT, dur || 0.2); rig.shakeDur = rig.shakeT; };

  // ════ v002 カメラ（docs/63）：基準＝後ろから前を見る追走（chase）。三層＝基準（段の表を小数で補間）／上書き（ショット1つ）／加算（punch・tilt・kick・shake・ばね）。担当 CAM ════
  // ?cam=side で v001 の側面の決闘（上の PRESETS）へ戻す。座標：主人公 H=(0,0,0)、道の先は -z、s＝敵の側（+1=+x）。後ろ側（z>0）から見ると +x が画面右＝敵の画面側は s のまま
  const CHASE = R.query.get('cam') !== 'side';
  //              fov   d    h    lookZ  k  揺れ(m) 速度線 ビネット
  const TIERS = [[62, 4.4, 1.50, -8, 6, 0, 0, 0.30], [66, 4.1, 1.42, -9, 6, 0, 0.15, 0.33], [70, 3.8, 1.32, -10, 5, 0.004, 0.30, 0.37], [75, 3.5, 1.22, -12, 5, 0.008, 0.50, 0.42], [80, 3.2, 1.12, -14, 4, 0.012, 0.70, 0.48]];
  const tv = TIERS[0].slice(), MOT0 = { shake: 1, speedfx: 1, camera: 'standard' }, D2R = Math.PI / 180;
  const mot = () => (R.cfg && R.cfg.motion) || MOT0, reduced = () => mot().camera === 'reduced', m01 = (v) => (typeof v === 'number' ? U.clamp(v, 0, 1) : 1);
  const fxK = () => m01(mot().speedfx) * (reduced() ? 0.5 : 1);   // 画角の段差・一撃・速度線の倍率（OPTIONS の速度線／控えめ）
  const bs = { pos: V(0.35, 1.5, 4.4), look: V(0.9, 1, -8), fov: 62, roll: 0 }, eP = V(1.9, 0, 0), hP = V(0, 0, 0);
  Object.assign(rig, { chase: CHASE, side: 1, tx: 0, tc: 0, tv, sp: { z: 0, v: 0, tgt: 0, sm: 1 }, sh: null, q: null, kOut: 0, kOutT: 0, snap: CHASE, lastCut: -9, cuts: [], hist: [], vr: {}, tellEnd: 0, still: 0, fin: 0, lastN: -1, boost: 0, speedfx: 0, vigAdd: 0, log: [], solo: true,
    // sideDuel＝予兆のたびに外側の肩越しへ寄る量（0..1）。妥協返済 D8：0.62→0.45（予兆ごとの向きの振れ 中央値 6.4°→4.3°、予兆中の敵の背丈22%以上は 94.4%→94.0%＝差なし。docs/01 の「v002 予兆のカメラの振れ」）。控えめ設定は従来と同じ実効 0.28
    // whip＝斬りが通ったときの振り（whip_slash）の向きの量（1＝敵まで振る。実測：1分に約15回、向きの振れ 中央値31°・最大 約210〜320°/秒＝頻度の高い動きの中でいちばん大きい）。実機で酔いを確かめるための調整口：?sway=0..1／?whip=0..1
    cfg: { sideDuel: R.query.has('sway') ? U.clamp(+R.query.get('sway') || 0, 0, 1) : 0.45, whip: R.query.has('whip') ? U.clamp(+R.query.get('whip') || 0, 0, 1) : 1, sideDuelRed: 0.62, sideDuelK: 5, tiltAt: 3, cutAt: 6, cutGap: 1.5, cutsPerMin: 12, stillSec: 8 } });
  function tierVals(x) {
    x = U.clamp(x || 0, 0, 4); const i = Math.min(3, Math.floor(x)), f = x - i, a = TIERS[i], b = TIERS[i + 1]; for (let j = 0; j < 8; j++) tv[j] = a[j] + (b[j] - a[j]) * f;
    const fk = fxK(); if (fk < 1) { const f0 = tv[0], f1 = 62 + (f0 - 62) * fk; tv[1] *= Math.tan(f0 * D2R / 2) / Math.tan(f1 * D2R / 2); tv[0] = f1; }   // 画角の段差を縮めても、人物の大きさは同じに保つ
    tv[5] *= reduced() ? 0 : m01(mot().shake); tv[6] *= fk;
  }
  rig.tier = (x) => { rig.tx = U.clamp(+x || 0, 0, 4); rig.tierManual = true; return rig; };   // 段（小数可）。呼ばなければ R.state.tier に追従する。rig.tierManual=false で追従へ戻す
  function baseCam() {
    const s = rig.side, e = R.enemy; bs.pos.set(0.35 * s, tv[2], tv[1] + rig.sp.z); bs.look.set(0.9 * s, 1.0, tv[3]); bs.fov = tv[0];
    bs.roll = e && e.root && e.root.visible && !rig.solo ? U.clamp((e.root.position.x - 1.9 * s) * 0.05, -0.02, 0.02) : 0; return bs;
  }
  // 遅れの偽装（二次のばね ζ=0.55, ω=12）：加速で置いてきぼり（+z）、減速で詰まる（-z）。昇段は +0.7m からばねで戻る（行き過ぎ約13%）
  function springStep(rdt) {
    const sp = rig.sp, sm = R.speedMul === undefined ? 1 : R.speedMul; sp.sm += (sm - sp.sm) * (1 - Math.exp(-rdt * 2)); sp.tgt = U.clamp((sm - sp.sm) * 2.2, -0.3, 0.5) * (reduced() ? 0.4 : 1);
    const z = reduced() ? 1 : 0.55, w = 12; let n = Math.max(1, Math.ceil(rdt / 0.012)); const h = rdt / n; while (n--) { sp.v += (-2 * z * w * sp.v - w * w * (sp.z - sp.tgt)) * h; sp.z += sp.v * h; }
  }
  const orb = (c, r, az, y, s) => { const a = az * D2R; tg.pos.set(c.x + s * r * Math.sin(a), y, c.z - r * Math.cos(a)); };   // 方位：0=道の先（-z）、90=敵の側、180=後ろ、負＝主人公の外側
  const avoid = (c, r) => { const dx = tg.pos.x - c.x, dz = tg.pos.z - c.z, d = Math.hypot(dx, dz); if (d < r && c.y < 1 && tg.pos.y < 2.6) { const k = (r - d) / (d || 1); tg.pos.x += dx * k; tg.pos.z += dz * k; tg.pos.y += (r - d) * 0.9; } };   // 回り込みが人物（c）を突き抜けないよう、半径 r の外へ押し出して少し持ち上げる
  const dolly = (d) => { t2.copy(tg.look).sub(tg.pos).normalize(); tg.pos.addScaledVector(t2, d); return tg; };
  const L = U.lerp, EO = U.ease.outCubic, EIO = U.ease.inOutCubic;
  // ショット定義：dur 秒／cut＝カットで入る／k＝なじむ速さ／kOut＝戻る速さ／latch＝左右を chase に固定／input＝raw|bank|none／side＝rear|front|orbit／pri＝優先度／seq＝頻度の制限の外（とどめ・登場）／lockOk＝予兆ロック中も可
  // fn(u, t, sh, B)：u=0..1、t=秒、sh=実行中の記録（s=敵の側、v=±1 の変種、E/H=敵と主人公の位置）、B=基準。P(...) か B を返す
  const SHOTS = rig.shots = {
    chase: { dur: 0.01, k: 6, input: 'raw', side: 'rear', lockOk: true, fn: (u, t, sh, B) => B },
    chase_low: { dur: 2.2, k: 5, kOut: 4, input: 'raw', side: 'rear', fn: (u, t, sh, B) => (sh.v > 0 ? P(-0.6 * sh.s, 0.35, 2.6, 0.3 * sh.s, 0.9, -10, 84, -0.05 * sh.s) : P(B.pos.x + 0.25 * sh.s, B.pos.y + 0.28, B.pos.z + 0.5, B.look.x, B.look.y, B.look.z, B.fov - 2, 0)) },
    side_duel: { dur: 0.8, k: 5, kOut: 5, input: 'raw', side: 'rear', lockOk: true, fn: (u, t, sh) => P(-0.5 * sh.s, 1.2, 3.4, 1.3 * sh.s, 1.05, -2, 56, 0.03 * sh.s) },
    gap_lean: { dur: 0.8, k: 7, kOut: 6, input: 'raw', side: 'rear', lockOk: true,   // 向きを敵側へ（5°〜）。寄り（z -0.3）は、遅れた敵（z≈+1.2）がカメラの真横へ来ない距離までに留める（設計値からの変更：高い段では敵まで 3.4m を保つ）
      fn: (u, t, sh, B) => { const e = R.enemy, ez = e && e.root && e.root.visible ? U.clamp(e.root.position.z, 0, 1.6) : 0, z = Math.max(B.pos.z - 0.3, ez + 3.4), yaw = (0.0875 + 0.05 * ez) * (reduced() ? 0.5 : 1); return P(B.pos.x, B.pos.y + (z - B.pos.z) * 0.12, z, B.look.x + sh.s * yaw * (z - B.look.z), B.look.y, B.look.z, B.fov - 3, 0); } },
    push_in_parry: { add: () => { rig.kick(0, 0, -0.12); rig.punch(-3.5, 0.22); } },
    perfect_hero_low: { dur: 0.42, cut: true, kOut: 9, latch: true, input: 'raw', side: 'rear', pri: 3, special: true,
      fn: (u, t, sh) => { if (sh.v > 0) P(-0.7 * sh.s, 0.25, 1.6, 0.6 * sh.s, 1.25, -0.6, 70, 0.14 * sh.s); else P(-1.05 * sh.s, 0.5, 1.15, 0.75 * sh.s, 1.2, -0.3, 66, 0.1 * sh.s); return dolly(0.3 * u); } },
    whip_slash: { dur: 0.26, extend: 0.1, k: 14, kOut: 8, latch: true, input: 'raw', side: 'rear', pri: 1, special: true,
      fn: (u, t, sh) => { const w = U.smooth(0, 0.1, t) * rig.cfg.whip, E = sh.E; return P(0.2 * sh.s, sh.v > 0 ? 1.1 : 1.45, 2.4, L(0, E.x, w), L(1.1, 1.05, w), L(0, E.z, w), 58, -0.1 * sh.s * sh.v); } },
    break_orbit: { dur: 0.9, cut: true, softOk: true, k: 30, kOut: 6, latch: true, input: 'bank', side: 'rear', pri: 4, special: true,
      fn: (u, t, sh) => { const e = reduced() ? 0.5 : EO(u), E = sh.E, hi = sh.v > 0 ? 0 : 0.5; orb(E, L(2.6, 2.9, e), sh.v > 0 ? L(200, 232, e) : L(196, 224, e), L(0.9, 0.6, e) + hi, sh.s); avoid(hP, 1.5);   /* 設計値は 250° まで。主人公の真横に来て脚が画面を塞ぐので 232° で止める */ tg.look.set(E.x, 0.95, E.z); tg.fov = L(50, 44, e); tg.roll = 0.08 * sh.s; return tg; } },
    fin_wide: { dur: 0.3, cut: true, input: 'none', side: 'rear', pri: 6, seq: true, next: 'fin_close', fn: (u, t, sh) => { P(0.95 * sh.s, 3.2, 7.5, 0.95 * sh.s, 0.8, -2, 40, 0); return dolly(0.5 * u); } },
    fin_close: { dur: 0.45, cut: true, input: 'none', side: 'front', pri: 6, seq: true, next: 'fin_orbit', fn: (u, t, sh) => P(1.25 * sh.s, 0.38, -2.3, 0.1 * sh.s, 1.05, 0.1, 62, 0.19 * sh.s) },
    fin_orbit: { dur: 0.9, cut: true, k: 30, kOut: 7, latch: true, input: 'bank', side: 'orbit', pri: 6, seq: true,
      fn: (u, t, sh, B) => { if (reduced()) return P(-1.7 * sh.s, 0.95, 2.7, 0.35 * sh.s, 1.0, 0, 52, 0);   // 控えめ：回り込みをカットに置き換える
        const e = EIO(u), rB = Math.hypot(B.pos.x, B.pos.z), azB = -360 + Math.atan2(B.pos.x * sh.s, -B.pos.z) / D2R; orb(hP, L(2.4, rB, e * e), L(-62, azB, e), L(0.5, B.pos.y, e), sh.s);
        tg.look.set(L(0.1 * sh.s, B.look.x, e * e), L(1.05, B.look.y, e), L(0.1, B.look.z, e * e * e)); tg.fov = L(62, 50, Math.sin(u * Math.PI * 0.5)); tg.roll = 0.19 * sh.s * (1 - e); return tg; } },
    dodge_dutch: { dur: 0.3, k: 10, kOut: 7, input: 'raw', side: 'rear', lockOk: true, fn: (u, t, sh, B) => P(B.pos.x - 0.4 * sh.s, B.pos.y, B.pos.z, B.look.x, B.look.y, B.look.z, B.fov + 4, -0.21 * sh.s) },
    hop_crane: { dur: 0.45, k: 10, kOut: 7, input: 'raw', side: 'rear', lockOk: true, end: () => rig.kick(0, -0.06, 0), fn: (u, t, sh, B) => P(0.95 * sh.s, 0.7, 3.7, 0.45 * sh.s, 1.9, -4, B.fov + 6, 0) },   // 設計値 (0.35s,0.55,3.6) は板の尾（虹の帯）の中に入るので、敵の側へ外した
    duck_skim: { dur: 0.3, k: 12, kOut: 7, input: 'raw', side: 'rear', lockOk: true, fn: (u, t, sh, B) => P(B.pos.x + 0.4 * sh.s, 0.48, B.pos.z + 0.2, B.look.x, B.look.y, B.look.z, B.fov + 5, 0) },   // 高さ0.40→0.48、板の尾を避けて敵の側へ0.4
    hurt_kick: { add: (o) => { const s = rig.side; rig.kick(-s * 0.16, 0.05, 0.12); rig.tilt(-0.07 * s, 0.45); rig.punch(o && o.drop ? -8 : 4, o && o.drop ? 0.5 : 0.3); } },
    tier_up_pullback: { add: () => { rig.sp.z += reduced() ? 0.3 : 0.7; rig.punch(7, 0.5); rig.boost = 1; } },
    // 無風の登場：①裏、板と車輪（敵を追う）／②後ろの望遠／③名札の寄り。カット3回、入力なし
    boss_entrance: { dur: 2.4, cut: true, kOut: 3, input: 'none', side: 'front', pri: 5, seq: true, skip: 0.5, beats: [0.292, 0.667],   // beats＝カットの位置（長さに対する割合。opts.dur で全体を伸縮）
      fn: (u, t, sh) => { const E = sh.E, s = sh.s; if (u < 0.292) return P(E.x - 0.7 * s, 0.08, E.z - 1.6, E.x, 0.15, E.z, 44, 0); if (u < 0.667) return P(0.9 * s, 1.6, 14 - (u - 0.292) * 2, 0.95 * s, 1.2, 0, 28, 0); return P(0.6 * s, 1.3, 2.2, E.x, 1.5, E.z, 38, 0.1 * s); } },
    // 勝ち：道端の置きカメラ（世界と一緒に流れる）が主人公を追って振り、通過後に後ろの遠景へカット
    round_clear_flyby: { dur: 1.6, cut: true, kOut: 2.5, input: 'none', side: 'front', pri: 5, seq: true, skip: 0.3,
      fn: (u, t, sh) => { const s = sh.s, cz = -7.5 + (R.world.distance - sh.d0); if (reduced() && !sh.beat) sh.beat = 1;   /* 控えめ：道端からの速い振り（主人公が脇を抜ける＝最大で毎秒 360° 近い向きの変化）を省き、後ろの遠景から始める */ if (cz < 2.2 && !sh.beat) return P(-2.2 * s, 0.3, cz, 0, 1.0, 0, L(50, 35, U.clamp((cz + 7.5) / 9.7, 0, 1)), 0.05 * s); if (!sh.beat) { sh.beat = 1; rig.snap = true; noteCut(true); } return P(0.7 * s, 2.5, 10 + t * 1.2, 0, 1.1, -8, 35, 0); } },
    // 一戦目：v001 の open（裏。路面すれすれの板と車輪 → 顔の斜め前の寄り）→ combat が 'duel' を呼んだら、敵の外を回り込んで chase へ
    intro_open: { dur: 30, cut: true, kOut: 6, input: 'none', side: 'front', pri: 5, seq: true,
      fn: (u, t, sh, B) => { const s = sh.s; if (sh.sweepAt === undefined) { sh.k = t < 0.36 ? 6 : 10; return PRESETS.open({ side: s }); } sh.k = 30;
        const T2 = reduced() ? 0.001 : 0.75, q = U.clamp((t - sh.sweepAt) / T2, 0, 1), e = EIO(q), rB = Math.hypot(B.pos.x, B.pos.z), azB = Math.atan2(B.pos.x * s, -B.pos.z) / D2R;
        if (q >= 1) { sh.dur = 0; if (reduced()) rig.snap = true; return B; } orb(hP, L(1.85, rB, e) + 1.0 * Math.sin(e * Math.PI), L(45, azB, e), L(1.27, B.pos.y, e), s); tg.look.set(L(0.2 * s, B.look.x, e * e), L(1.31, B.look.y, e), L(0.02, B.look.z, e * e * e)); tg.fov = L(35, B.fov, e); tg.roll = 0.07 * s * (1 - e); if (R.enemy && R.enemy.root && R.enemy.root.visible) avoid(R.enemy.root.position, 1.7); return tg; } },
    ending: { dur: 6, cut: true, hold: true, input: 'none', side: 'rear', pri: 7, seq: true, quiet: true, fn: (u) => { const e = EIO(u); return P(0, L(1.2, 6, e), L(3, 9, e), 0, L(1.0, 1.4, e), L(0, -6, e), 40, 0); } },
  };
  const gapCtx = { s: 1 };
  const combo = () => (R.state && R.state.combo) || 0;
  const tellOn = () => { const st = R.state; return st && st.tell !== undefined ? !!st.tell : R.time.t < rig.tellEnd; };
  const tellLocked = () => { const st = R.state; return st && st.tellLock !== undefined ? !!st.tellLock || R.time.t < rig.tellEnd : R.time.t < rig.tellEnd; };   // 予兆の150ms前〜答えの窓の終わり（combat の R.state.tellLock。無ければ予兆のイベントから）
  function noteCut(seq) { const now = R.time.real; rig.lastCut = now; if (!seq) rig.cuts.push(now); while (rig.cuts.length && now - rig.cuts[0] > 60) rig.cuts.shift(); }
  function endShot(snap) { const sh = rig.sh; if (!sh) return; rig.sh = null; rig.kOut = sh.def.kOut || 8; rig.kOutT = 0.6; if (snap) rig.snap = true; if (sh.def.end) sh.def.end(sh); if (sh.def.next && !snap) rig.shot(sh.def.next, { force: true }); }
  // ショットを掛ける。戻り値：true=始めた／'queued'=予兆ロック中なので予約した（明けて0.4秒以内なら実行）／false=規則で見送った
  rig.shot = (name, opts) => {
    const def = SHOTS[name]; opts = opts || {}; if (!def) return false; if (def.add) { def.add(opts); return true; } if (!CHASE) return false;
    const now = R.time.real, cur = rig.sh, pri = def.pri || 0;
    if (cur && cur.name === name && def.extend && !opts.force) { cur.t = Math.min(cur.t, def.extend); return true; }   // 連続の斬り：振り直さず伸ばす
    if (opts.side) rig.side = opts.side < 0 ? -1 : 1;
    if (cur && cur.name === name && def.seq && cur.t < 0.25 && !opts.force) return true;   // 二重の呼び出し（combat の直呼びと、自分のバスの契機）は1回にまとめる
    if (!opts.force) {
      if (cur && (cur.def.pri || 0) > pri) return false;
      if (tellLocked() && !(def.lockOk && !def.cut)) { if (!rig.q || (SHOTS[rig.q.name].pri || 0) <= pri) rig.q = { name, opts, at: now }; return 'queued'; }
      if (def.side === 'front' && tellOn()) return false;                                   // 裏のショットは入力を求める間は使わない
      if (def.cut && !def.seq && (now - rig.lastCut < rig.cfg.cutGap || rig.cuts.length >= rig.cfg.cutsPerMin)) { if (!def.softOk || reduced()) return false; opts = Object.assign({ soft: true }, opts); }   // softOk のショットは、カットの代わりに速くなじんで入る   // カットは1.5秒に1回・1分に12回まで
      if (def.special && rig.hist[0] === name && rig.hist[1] === name) { rig.hist[0] = ''; return false; }   // 同じ特別ショットを3回続けない
    }
    const v = rig.vr[name] = -(rig.vr[name] || -1), e = R.enemy, h = R.hero, s = rig.side;
    const sh = rig.sh = { name, def, t: 0, dur: opts.dur || def.dur, v: opts.v || v, s, beat: 0, o: opts, E: eP, H: hP, d0: (R.world && R.world.distance) || 0, hold: !!def.hold };
    if (e && e.root && e.root.visible) eP.copy(e.root.position); else eP.set(1.9 * s, 0, 0); if (h && h.root) hP.set(0, 0, 0);
    if (def.cut && !opts.soft) { rig.snap = true; noteCut(def.seq); } else if (opts.soft) sh.k = 9;
    if (def.special) { rig.hist.unshift(name); rig.hist.length = 2; }
    rig.still = 0; rig.q = null; if (rig.log.length > 120) rig.log.splice(0, 40); rig.log.push({ t: +now.toFixed(3), name, cut: !!def.cut, v: sh.v });
    return true;
  };
  rig.latchSide = () => (CHASE ? rig.side : 0);   // 左右の固定：chase では入力を受けるショットがすべて後ろ側（敵の画面側＝敵の側 s）なので、常に s を返す（裏のショットの間も chase の向きで解釈させる）。?cam=side では 0＝見たままで解釈
  rig.inputMode = () => (rig.sh ? rig.sh.def.input || 'raw' : 'raw');
  // combat の rig.go(...) を chase の言葉に読み替える（combat.js は変えない）
  function chaseGo(name, o) {
    const sh = rig.sh;
    if (name === 'open') { if (sh && sh.name === 'ending') return; rig.solo = true; rig.shot('intro_open', { force: true }); }
    else if (name === 'intro') { rig.solo = false; if (!sh || !sh.def.seq) { rig.sh = null; rig.cur.pos.set(0.7 * rig.side, 2.4, tv[1] + 4.5); rig.cur.look.set(0.9 * rig.side, 1.0, -5); rig.cur.fov = 48; rig.cur.roll = 0; rig.kOut = 2.2; rig.kOutT = 1.6; noteCut(true); } }
    else if (name === 'duel') { rig.solo = false; if (sh && sh.name === 'intro_open' && sh.sweepAt === undefined) { sh.sweepAt = sh.t; if (R.enemy && R.enemy.root) eP.copy(R.enemy.root.position); } }
    else if (name === 'run') { rig.solo = true; }
    else if (name === 'low') rig.shot('chase_low');
    if (o && o.snap && name !== 'open' && name !== 'parry' && name !== 'finisher' && name !== 'intro' && !rig.sh) rig.snap = true;
  }
  // 毎コマ：段 → 基準 → 上書き → cur へ（カットは写す、ほかは指数でなじむ）
  function rigStep(rdt) {
    const st = R.state || {}, c = rig.cur;
    if (!rig.tierManual && typeof st.tier === 'number') rig.tx = st.tier;
    rig.tc += (rig.tx - rig.tc) * (1 - Math.exp(-rdt * 4.5)); tierVals(rig.tc); springStep(rdt);
    rig.boost = Math.max(0, rig.boost - rdt * 2); const quiet = rig.sh && rig.sh.def.quiet;
    rig.speedfx = quiet ? 0 : U.clamp(tv[6] + rig.boost * 0.3 * fxK(), 0, 1); rig.vigAdd = quiet ? 0 : (tv[7] - 0.3) * fxK();
    if (!CHASE) { const p = (PRESETS[rig.name] || PRESETS.duel)(rig.opts), k = 1 - Math.exp(-rdt * rig.k); c.pos.lerp(p.pos, k); c.look.lerp(p.look, k); c.fov = U.lerp(c.fov, p.fov + (tv[0] - 62) * 0.5, k); c.roll = U.lerp(c.roll, p.roll, k); return; }
    const B = baseCam(), lock = tellLocked(), tell = tellOn(), fight = st.phase === 'duel';
    if (rig.finAt) { rig.finAt = 0; if (!(rig.sh && rig.sh.def.pri === 6)) rig.shot(rig.fin ? 'fin_close' : 'fin_wide', { force: true }); rig.fin++; }
    if (rig.q && !lock) { const q = rig.q; rig.q = null; if (R.time.real - q.at <= 0.4) rig.shot(q.name, q.opts); }
    let sh = rig.sh, T = B, k = rig.kOutT > 0 ? rig.kOut : tv[4];
    if (sh && tell && fight && !sh.def.lockOk && (sh.def.pri || 0) < 6) { endShot(sh.def.side !== 'rear'); sh = null; }   // 予兆が出たら、掛かっているショットを降りる（裏にいたらカットで戻る）
    if (sh) {
      sh.t += rdt; if (sh.def.beats && sh.beat < sh.def.beats.length && sh.t >= sh.def.beats[sh.beat] * sh.dur) { sh.beat++; rig.snap = true; noteCut(true); }
      if (R.enemy && R.enemy.root && R.enemy.root.visible && (sh.def.seq || sh.name === 'whip_slash')) eP.copy(R.enemy.root.position);
      T = sh.def.fn(Math.min(1, sh.t / sh.dur), sh.t, sh, B) || tg; k = sh.k || sh.def.k || 8; if (sh.t >= sh.dur && !sh.hold) endShot();
    } else if (tell && fight) { const w = rig.cfg.sideDuel * (reduced() ? rig.cfg.sideDuelRed : 1), s = rig.side; T = P(L(B.pos.x, -0.5 * s, w), L(B.pos.y, 1.2, w), L(B.pos.z, 3.4, w), L(B.look.x, (s < 0 ? 1.8 : 1.3) * s, w), L(B.look.y, 1.05, w), L(B.look.z, -2, w), L(B.fov, 56, w), 0.03 * s * w);   /* 敵が左のときは向きを多めに振って、敵を左の HUD（コンボ・体力）から中央へ離す */ k = rig.cfg.sideDuelK; rig.kOut = 5; rig.kOutT = 0.5; rig.still = 0; }   // 予兆の間：外側の肩越し（side_duel）へなじむ（カットしない）
    else if (st.gap > 0 && fight) { gapCtx.s = rig.side; T = SHOTS.gap_lean.fn(0, 0, gapCtx, B); k = 7; rig.kOut = 6; rig.kOutT = 0.4; rig.still = 0; }   // 差が開いている間：敵の側へ5°
    else if (fight && !lock && !reduced()) { rig.still += rdt; if (rig.still > rig.cfg.stillSec) { rig.still = 0; rig.shot('chase_low', { dur: 1.5 + Math.random() * 1.5 }); } }   // 同じ構図が8秒続いたら、予兆のない隙に低い変種
    rig.kOutT = Math.max(0, rig.kOutT - rdt);
    if (rig.snap) { rig.snap = false; c.pos.copy(T.pos); c.look.copy(T.look); c.fov = T.fov; c.roll = T.roll; return; }
    const a = 1 - Math.exp(-rdt * k); c.pos.lerp(T.pos, a); c.look.lerp(T.look, a); c.fov = U.lerp(c.fov, T.fov, a); c.roll = U.lerp(c.roll, T.roll, a);
  }
  // バスを聞いて自分でショットを掛ける（docs/63 §3 の契機）。強さは連続成功（combo）で上げる：0〜2＝加算だけ／3〜5＝傾きと振り／6〜＝完璧のたびにカット
  function rigBus() {
    const B = R.bus, C = rig.cfg;
    B.on('duel:start', (d) => { if (d && d.side) rig.side = d.side < 0 ? -1 : 1; rig.fin = 0; rig.q = null; rig.tellEnd = 0; rig.still = 0; const re = !!d && d.n === rig.lastN; rig.lastN = d ? d.n : -1; if (CHASE && d && d.kind === 'boss' && !re && !(rig.sh && rig.sh.name === 'boss_entrance')) rig.shot('boss_entrance', { force: true }); });
    B.on('enemy:tell', (d) => { rig.tellEnd = R.time.t + ((d && d.dur) || 0.6) + 0.19; rig.still = 0; rig.q = null; });
    B.on('parry', (d) => { const pf = !!(d && d.perfect), c = combo(), s = rig.side; rig.tellEnd = 0; rig.punch(pf ? -7 : -3.5, pf ? 0.32 : 0.22); if (!CHASE) return; rig.kick(0, 0, pf ? -0.2 : -0.12);
      if (pf && c >= C.cutAt && rig.shot('perfect_hero_low')) return; if (pf && c >= C.tiltAt) rig.tilt(0.07 * s * (rig.vr.pt = -(rig.vr.pt || -1)), 0.35); });
    B.on('playerHit', () => { rig.tellEnd = 0; rig.q = null; SHOTS.hurt_kick.add(); if (rig.sh && !rig.sh.def.seq) endShot(); });
    B.on('slash', (d) => { if (!(d && d.hit)) return; rig.punch(-3, 0.2); if (!CHASE) return; rig.kick(0.04 * rig.side, 0, -0.05); if (combo() >= C.tiltAt && !reduced()) rig.shot('whip_slash');   /* 控えめ：斬りのたびの速い振り（whip）は出さない。寄りの一撃（punch）と押し（kick）は残る */ });
    B.on('break', () => { rig.punch(-6, 0.4); if (CHASE) { if (rig.shot('break_orbit') !== true) rig.tilt(0.06 * rig.side, 0.5); } else rig.tilt(0.06 * (rig.opts.side || 1), 0.5); });
    B.on('finisher', () => { rig.q = null; rig.finAt = R.time.real; });   // とどめ：combat が rig.shot('fin_close'…) を直に呼ぶならそれに従う（時間割は combat の持ち物）。呼ばれなければ rigStep が自分の列（引き→あおり→回り込み。2回目からは引きを省く）を始める
    B.on('dodge', (d) => { rig.tellEnd = 0; if (CHASE && d) rig.shot(d.away ? 'dodge_dutch' : d.attack === 'sweep' ? 'hop_crane' : 'duck_skim'); });
    B.on('tier', (d) => { if (!d) return; if (!rig.tierManual) rig.tx = d.value; if (d.carry) return; if (d.up) SHOTS.tier_up_pullback.add(); else rig.punch(-8, 0.5); });
    B.on('duel:clear', () => { if (CHASE) rig.shot('round_clear_flyby', { force: true }); });
    B.on('ending', () => { if (CHASE) rig.shot('ending', { force: true }); });
    B.on('title', () => { rig.sh = null; rig.q = null; rig.solo = true; rig.kOutT = 0; });
    if (G.host) G.host.addEventListener('pointerdown', () => { const sh = rig.sh; if (sh && sh.def.skip && sh.t > sh.def.skip) endShot(true); });   // 登場・勝ちのカメラはタップで飛ばせる
  }

  // ── 演出：インパクトフレーム（材質側の uFx で全画面を2値に）・放射線・速度線・フラッシュ ──
  const imp = { kind: null, left: 0, total: 0, last: -9 }, spd = { on: 0, t: 0, step: -1 }, fl = { t: 1, dur: 1, a: 1 }; let ovDirty = true, ovHas = false;
  const FXID = { white: 1, ink: 2, invert: 3, yellow: 4, comp: 5, split: 6 };
  G.impact = (kind, frames) => { if (R.time.real - imp.last < 0.22 && imp.left <= 0) return; if (G.flashGuard && !G.flashGuard.ok('impact')) { G.flashGuard.local(); return; } imp.kind = kind; imp.left = (frames || 2) / 60; imp.total = imp.left; imp.last = R.time.real; ovDirty = true; };   // 光過敏対策：直近 0.22 秒は省く
  G.speedLines = (strength) => { spd.on = strength || 0; };
  G.flash = (hex, dur, alpha) => { if (G.flashGuard && (alpha === undefined || alpha >= 0.25)) { if (!G.flashGuard.ok('flash')) { G.flashGuard.local(); return; } if (G.flashGuard.mode() === 'low') alpha = (alpha !== undefined ? alpha : 0.85) * 0.5; } G.flashEl.style.background = hex || '#ffffff'; fl.t = 0; fl.dur = dur || 0.18; fl.a = alpha !== undefined ? alpha : 0.85; };
  function drawOverlay(rdt) {
    if (fl.t < fl.dur) { fl.t += rdt; const k = Math.max(0, 1 - fl.t / fl.dur); G.flashEl.style.opacity = (fl.a * k * k).toFixed(3); if (fl.t >= fl.dur) G.flashEl.style.opacity = '0'; }
    let fx = 0; if (imp.left > 0) { imp.left -= rdt; fx = FXID[imp.kind] || 1; if (imp.left <= 0) ovDirty = true; } UN.uFx.value = fx;
    UN.uVig.value = (G._vig !== undefined ? G._vig : 0.3) + spd.on * 0.25 + rig.vigAdd;   // 段のビネット（docs/63 §2 の表の差分）
    const amb = rig.speedfx > 0.01 && spd.on <= 0.01 && !rig.speedfxOwned && imp.left <= 0 ? rig.speedfx : 0;   // 段に連動した速度線（FXS が引き取ったら rig.speedfxOwned=true で止める。値は rig.speedfx 0..1）
    const gap = R.state && R.state.gap > 0 && R.enemy && R.enemy.root && R.state.phase === 'duel' ? 1 : 0;
    const step = spd.on > 0.01 || gap || amb ? Math.floor(R.time.real * 12) : -1; if (step !== spd.step) { spd.step = step; ovDirty = true; }
    if (!ovDirty) return; ovDirty = false; const c = G.ovc, W = G.W, H = G.H;
    if (ovHas) { c.clearRect(0, 0, W, H); ovHas = false; }
    const D = Math.hypot(W, H);
    if (spd.on > 0.01) {   // 集中線：12fps 打ち。白と墨を混ぜる
      const r = U.rng(step * 7919 + 13); c.save(); c.translate(W * 0.5, H * 0.52); const n = 54;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.12, w = 0.006 + r() * 0.016, r0 = D * (0.26 + r() * 0.2 - spd.on * 0.05), r1 = D * 0.75; c.fillStyle = r() < 0.4 ? `rgba(255,255,255,${0.75 * spd.on})` : `rgba(27,28,74,${0.5 * spd.on})`; c.beginPath(); c.moveTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1); c.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1); c.closePath(); c.fill(); }
      c.restore(); ovHas = true;
    }
    if (amb) {   // 段の速度線：消失点から外へ。本数 20+12×段、内側の半径は対角の0.30より外（中央の人物に掛けない）。外周に青緑と黄の2pxずれ
      const r = U.rng(step * 5381 + 3), n = Math.round(20 + 12 * rig.tc); t1.copy(bs.look).project(G.camera); c.save(); c.translate(U.clamp(t1.x * 0.5 + 0.5, 0.3, 0.7) * W, U.clamp(-t1.y * 0.5 + 0.5, 0.3, 0.6) * H);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.25, w = 0.003 + r() * 0.007, r0 = D * (0.31 + r() * 0.17), r1 = D * 0.8, al = (0.35 + 0.5 * r()) * Math.min(1, amb * 1.6), ca = Math.cos(a), sn = Math.sin(a);
        for (let p = 0; p < 3; p++) { const o = p === 0 ? 2 : p === 1 ? -2 : 0; c.fillStyle = p === 0 ? `rgba(53,214,242,${al * 0.6})` : p === 1 ? `rgba(255,210,31,${al * 0.6})` : `rgba(255,255,255,${al})`; c.beginPath(); c.moveTo(Math.cos(a - w) * r1 - sn * o, Math.sin(a - w) * r1 + ca * o); c.lineTo(ca * r0 - sn * o, sn * r0 + ca * o); c.lineTo(Math.cos(a + w) * r1 - sn * o, Math.sin(a + w) * r1 + ca * o); c.closePath(); c.fill(); } }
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
  // 追走（chase）用：前から来て、カメラの外側の脇 1〜1.5m をかすめて後ろへ抜ける（速度感の装置。段が上がるほど間隔が詰まる：24m→12m）。人物より手前（2.7m以内）に来てから見せる
  function updateFgChase(flow, speed) {
    const cam = G.camera, m = fg.mesh; if (!fg.enabled || speed < 3 || rig.sh || reduced() || cam.position.z < 2 || (R.state && R.state.phase === 'title')) { m.visible = false; fg.on = false; return; }
    if (!fg.on) { fg.t -= flow; if (fg.t > 0) return; fg.on = true; const k = fg.kind = [0, 2, 3, 0][Math.floor(Math.random() * 4)], u0 = k / 4, u1 = (k + 1) / 4, uv = fg.uv; uv.setXY(0, u0, 1); uv.setXY(1, u1, 1); uv.setXY(2, u0, 0); uv.setXY(3, u1, 0); uv.needsUpdate = true;
      fg.x = cam.position.x - rig.side * (1.15 + Math.random() * 0.4); fg.z = cam.position.z - 6; fg.h = k === 3 ? 1.5 : 3.4; fg.y = fg.h * 0.5 - 0.1; }
    fg.z += flow; const d = cam.position.z - fg.z;
    if (d < -0.4) { fg.on = false; m.visible = false; fg.t = U.lerp(24, 12, rig.tc / 4) + Math.random() * 8; return; }
    m.visible = d < 2.7 && d > 0.12; m.position.set(fg.x, fg.y, fg.z); m.scale.set(fg.h, fg.h, 1); m.quaternion.copy(cam.quaternion); fg.mat.opacity = 0.85 * U.clamp((2.7 - d) / 0.8, 0, 1) * m01(mot().speedfx);
  }
  function updateFg(rdt, flow, speed) {
    if (CHASE) return updateFgChase(flow, speed);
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
    for (let i = 0; i < 2; i++) { const gi = g.clone(); gi.setAttribute('aSh', new T.BufferAttribute(new Float32Array(n * 3 * 2), 2)); const m = new T.Mesh(gi, blob.mat); m.frustumCulled = false;   // v002 D6：aSh.x＝薄さ（跳ぶと薄く）
      m.renderOrder = 6; m.visible = false; G.scene.add(m); blob.list.push(m); }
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
      // v002 D6：板の真下に貼り付く硬い縁の楕円（接地影）。光の向きへ少しだけ伸ばす。跳ぶと小さく・薄く
      let jump = 0; if (r.trailAnchor) { const ay = r.trailAnchor(t2).y; if (m._y0 === undefined || ay < m._y0) m._y0 = ay; jump = U.clamp(ay - m._y0 - 0.03, 0, 1.4); }
      const k = L / (Math.hypot(ox, oz) || 1), js = 1 - 0.5 * Math.min(1, jump / 0.9), pale = Math.min(0.6, jump * 0.8); m.visible = true; m.position.set(p.x + ox * k * 0.3, 0.012, p.z + oz * k * 0.3); m.rotation.y = Math.atan2(-oz, ox); m.scale.set((0.5 + L * 0.42) * js, 1, 0.36 * js);
      if (m._pale !== pale) { m._pale = pale; const a = m.geometry.attributes.aSh; for (let j = 0; j < a.count; j++) a.array[j * 2] = pale; a.needsUpdate = true; } }
  }

  // ── 毎コマの更新と描画 ──
  const camQ = new T.Quaternion(), rollQ = new T.Quaternion(), ZAX = V(0, 0, 1);
  G.update = (dt, rdt) => {
    const c = rig.cur, rt = R.time.real, red = reduced(), shK = red ? 0 : m01(mot().shake), fK = fxK(), rK = red ? 0.3 : 1; rigStep(rdt);   // 構図（基準／ショット）は rigStep。以下は加算の層（OPTIONS の揺れ・速度線・控えめを掛ける）
    // 揺れ：24fps の離散。残り時間で減衰
    rig.shakeT = Math.max(0, rig.shakeT - rdt); const sa = (rig.shakeT > 0 ? rig.shakeAmp * (0.35 + 0.65 * rig.shakeT / rig.shakeDur) : 0) * shK + tv[5]; if (rig.shakeT <= 0) rig.shakeAmp = 0;
    const q = Math.floor(rt * 24), rr = U.rng(q * 31 + 7); rig.off.set((rr() - 0.5) * sa, (rr() - 0.5) * sa, 0); const sroll = (rr() - 0.5) * sa * 0.25;
    let fov = c.fov, roll = c.roll * rK + sroll;
    if (rig.pn.t < rig.pn.dur) { rig.pn.t += rdt; fov += rig.pn.fov * fK * (1 - U.ease.outCubic(Math.min(1, rig.pn.t / rig.pn.dur))); }
    if (rig.tl.t < rig.tl.dur) { rig.tl.t += rdt; roll += rig.tl.a * rK * (1 - U.ease.outCubic(Math.min(1, rig.tl.t / rig.tl.dur))); }
    if (CHASE) roll = U.clamp(roll, -0.21, 0.21);
    rig.kv.multiplyScalar(Math.exp(-rdt * 9));
    // 手持ちの息づかい（ごく小さく）
    const bx = red ? 0 : Math.sin(rt * 0.9) * 0.012 + Math.sin(rt * 2.3) * 0.005, by = red ? 0 : Math.sin(rt * 1.3 + 1) * 0.01;
    const cam = G.camera; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.copy(c.pos); cam.lookAt(c.look);
    cam.translateX(rig.off.x + rig.kv.x + bx); cam.translateY(rig.off.y + rig.kv.y + by); cam.translateZ(rig.kv.z); cam.rotateZ(roll + (red ? 0 : Math.sin(rt * 0.7) * 0.004)); cam.updateMatrixWorld(true);
    UN.uLv.value.copy(LIGHT).transformDirection(cam.matrixWorldInverse);
    UN.uTier.value = rig.tc; UN.uSpeed.value = (R.speedMul === undefined ? 1 : R.speedMul) * R.time.scale;
    G.sky.position.copy(cam.position); G.sky.material.uniforms.uRot.value = (rt * 0.0006) % 1;
    if (G.sunGlow.visible) { G.sunGlow.position.copy(cam.position).addScaledVector(G.sunDir || LIGHT, 600); G.sunGlow.quaternion.copy(cam.quaternion); G.sunGlow.scale.setScalar(G.sunGlowSize || 900); }
    const speed = (R.cfg.speed || 14) * (R.speedMul === undefined ? 1 : R.speedMul), flow = speed * dt;
    const bt = R.audio && typeof R.audio.beat === 'number' ? R.audio.beat : 1; UN.uPulse.value = 1 + 0.16 * (1 - bt) * (1 - bt);   // 灯りが拍で少し脈打つ
    updateFx(dt, flow); updateTrail(dt, flow); updateFg(rdt, flow, speed); updateBlob(); updateDrain(rdt);
  };
  G.render = (rdt) => { if (!G.skyTex) G.setSky(null); drawOverlay(rdt || 0); if (G.post) G.post.tick(rdt || 0); if (G.quality === 'low' && UN.uFx.value < 0.5) UN.uHalftone.value = 0; /* 画質 low：陰の網点なし（インパクトのコマの網点は残す） */ if (R.world.cull) R.world.cull(G.camera); if (G.post && G.post.draw) G.post.draw(); else G.renderer.render(G.scene, G.camera); };
  // ════ v002（COL）：画面の仕上げ G.post と、閃光の制限器 G.flashGuard ════
  // 常時の全画面パスは無い（色の仕上げは全部 finish() の中の式）。G.post は uniform を動かす：
  //   grade(区画名|{…})＝区画のグレーディング／impactMode('ink'|'comp'|'split', ms)＝インパクトのコマ（E11・E15）／sat(v, 保持ms, 戻りms)＝街の彩度（E19・E21）／split(on, {px,py,nx,ny,shift})＝分割線（shift＝両側を線に沿ってずらす量。720p 換算の px）／chroma(ms, px)＝色収差キック。ずらし・色収差・?mblur の放射ぼかしは、効いているコマだけ下の合成パス（post.draw）を通る
  const GRADES = {   // s/h＝暗部・明部へ寄せる色と量、sat＝彩度、con＝コントラスト、lift＝中間の持ち上げ、edge＝色トレス（D2・D7）、acc/acc2＝差し色 A1・A2、vig＝周辺の色、d1＝[陰色へ寄せる量, 陰の彩度, 色トレスの幅, 濃さ]、skyRim＝空の側の縁、keep＝街の日向で固有色を守る量
    day:   { shl: 0.82, s: '#5a6fd0', sk: 0.14, h: '#fff2da', hk: 0.07, sat: 1.2, con: 0.20, lift: 0.02, edge: '#ff9a2e', acc: '#19c9b4', acc2: '#2f6bff', vig: '#3346b4', d1: [0.22, 1.75, 0.03, 0.85], shT: [1.18, 0.86, 1.0], skyRim: 0.55, keep: 0 },
    dusk:  { shl: 0.95, s: '#5b3d9c', sk: 0.16, h: '#ffa25e', hk: 0.07, sat: 1.18, con: 0.16, lift: 0.03, edge: '#ff3d8a', acc: '#ff3d8a', acc2: '#b6f03c', vig: '#3a2278', d1: [0.24, 1.6, 0.03, 0.9], skyRim: 0.6, keep: 0.42 },
    night: { shl: 1.0, s: '#1b1d54', sk: 0.10, h: '#ffc86a', hk: 0.05, sat: 1.16, con: 0.06, lift: 0.07, edge: '#2fe6ff', acc: '#ff3fa4', acc2: '#2fe6ff', vig: '#0c0d38', d1: [0.18, 1.6, 0.03, 0.5], skyRim: 0.5, keep: 0.55 },
  };
  const post = G.post = { GRADES, name: 'day', satS: { v: 1, hold: 0, back: 0.3, from: 1 }, im: { left: 0, mode: 0 }, sp: { on: false, shift: 12 }, ch: { t0: -1e9, dur: 0.12, px: 6 }, tier: 0, log: [] };
  const _lw = (c) => 0.3 * c.r + 0.55 * c.g + 0.15 * c.b, _pc = new T.Color();
  post.grade = (g) => {
    if (typeof g === 'string') { post.name = g; g = GRADES[g] || GRADES.day; } if (!g) return;
    const tone = (u, hex, k) => { _pc.set(hex); const l = Math.max(0.05, _lw(_pc)); u.value.set(1 + (_pc.r / l - 1) * k, 1 + (_pc.g / l - 1) * k, 1 + (_pc.b / l - 1) * k); }, col = (u, hex) => { _pc.set(hex); u.value.set(_pc.r, _pc.g, _pc.b); };
    if (g.s) tone(UN.uGradeS, g.s, g.sk === undefined ? 0.14 : g.sk); if (g.h) tone(UN.uGradeH, g.h, g.hk === undefined ? 0.07 : g.hk);
    UN.uGrade.value.set(g.shl || 1, g.sat === undefined ? 1.12 : g.sat, g.con || 0, g.lift || 0); if (g.edge) col(UN.uEdgeC, g.edge); if (g.acc) col(UN.uAccC, g.acc); if (g.acc2) col(UN.uAccC2, g.acc2); if (g.vig) col(UN.uVigC, g.vig);
    { const st = g.shT || [1, 1, 1]; UN.uShT.value.set(st[0], st[1], st[2]); } if (g.d1) UN.uD1.value.set(g.d1[0], g.d1[1], g.d1[2], g.d1[3]); if (g.skyRim !== undefined) UN.uD4.value.x = g.skyRim; if (g.keep !== undefined) UN.uD4.value.z = g.keep;
    if (R.query.has('nograde')) { UN.uGradeS.value.set(1, 1, 1); UN.uGradeH.value.set(1, 1, 1); UN.uGrade.value.set(1, 1, 0, 0); }
  };
  post.sat = (v, holdMs, backMs) => { const s = post.satS; s.v = v; s.from = v; s.hold = (holdMs === undefined ? 400 : holdMs) / 1000; s.back = Math.max(0.001, (backMs === undefined ? 300 : backMs) / 1000); s.t0 = R.time.real; UN.uSat.value = v; };
  post.split = (on, o) => { o = o || {}; post.sp.on = !!on; if (o.px !== undefined) UN.uSplit.value.x = o.px; if (o.py !== undefined) UN.uSplit.value.y = o.py; if (o.nx !== undefined || o.ny !== undefined) { const nx = o.nx || 0, ny = o.ny || 0, l = Math.hypot(nx, ny) || 1; UN.uSplit.value.z = nx / l; UN.uSplit.value.w = ny / l; } if (o.shift !== undefined) post.sp.shift = o.shift; };
  post.impactMode = (mode, ms) => {   // 'ink'＝墨の地・白い線（人物は白と黄）／'comp'＝補色コマ（地が信号黄・人物が墨。既定 33ms）／'split'＝split() の線で斜めに分け、片側 ink・片側 comp（線に沿って両側を shift px ずらす）
    const id = { ink: 3, comp: 5, split: 6 }[mode]; if (!id) { post.im.left = 0; post.im.mode = 0; return false; }
    if (G.flashGuard && !G.flashGuard.ok('impactMode')) { G.flashGuard.local(); return false; }
    post.im.mode = id; post.im.until = R.time.real + (ms === undefined ? (mode === 'comp' ? 33 : 50) : ms) / 1000; post.im.left = 1; ovDirty = true; if (id !== 3) post.chroma(120, id === 6 ? 6 : 4);   /* 完璧（補色コマ）・とどめ（分割）は色収差も蹴る（docs/64 §6） */ return true;
  };
  post.chroma = (ms, px) => { post.ch.t0 = R.time.real; post.ch.dur = (ms || 120) / 1000; post.ch.px = px || 6; };   // 色収差キック：R と B を放射方向へ px（720p 換算。既定 6）ずらし、ms で減衰。合成パス（下の post.draw）が、効いているコマだけ動く
  // 全画面の明暗の遷移は 1 秒に 2 対まで（R.cfg.motion.flash：'low'＝1 対・'off'＝無し）。超えた分は局所の火花に置き換える。入口は G.impact／G.flash／G.post.impactMode の3つだけ
  const FG = G.flashGuard = { log: [], max: 2, denied: 0, passed: 0,
    mode: () => (R.cfg.motion && R.cfg.motion.flash) || 'normal',
    ok: (tag) => { const t = R.time.real, m = FG.mode(), lg = FG.log; while (lg.length && t - lg[0] > 1) lg.shift(); if (m === 'off') { FG.denied++; return false; } if (lg.length && t - lg[lg.length - 1] < 0.07) return true;   // 同じ出来事の重ね（弾きの白＋コマ）は1対と数える
      if (lg.length >= (m === 'low' ? 1 : FG.max)) { FG.denied++; return false; } lg.push(t); FG.passed++; return true; },
    local: () => { const h = R.hero, e = R.enemy; if (!h || !h.root || !fx.mesh) return; t3.copy(h.root.position); if (e && e.root && e.root.parent) t3.add(e.root.position).multiplyScalar(0.5); t3.y += 1.1; fx.ring(t3, '#ffffff', 1.4); fx.spark(t3, null, '#ffffff', 6); } };
  const postTick = (rdt) => {
    UN.uClk.value = R.time.real % 3600; const tr = (R.state && R.state.tier) || 0; post.tier += (tr - post.tier) * (1 - Math.exp(-rdt * 4)); UN.uTierC.value = post.tier;
    const t3k = U.clamp((post.tier - 2.4) / 0.6, 0, 1), sfx = R.cfg.motion && R.cfg.motion.speedfx !== undefined ? R.cfg.motion.speedfx : 1;
    UN.uD4.value.y = t3k; UN.uD4.value.w = U.clamp((post.tier - 1.5) / 0.7, 0, 1) * sfx;
    const s = post.satS; if (s.t0 !== undefined) { const st = R.time.real - s.t0; if (st > s.hold) { const k = Math.min(1, (st - s.hold) / s.back); UN.uSat.value = s.from + (1 - s.from) * k; if (k >= 1) s.t0 = undefined; } }   // 実時間で戻す（描画を休んだコマがあっても残らない）
    const im = post.im; if (im.left > 0 && R.time.real >= im.until) { im.left = 0; ovDirty = true; } if (im.left > 0) { UN.uFx.value = im.mode; UN.uImpactMode.value = im.mode === 3 ? 1 : im.mode === 5 ? 2 : 3; } else UN.uImpactMode.value = 0;
    UN.uHalftone.value = R.query.has('noht') ? 0 : 0.08 + 0.17 * Math.max(t3k, UN.uFx.value > 0.5 ? 1 : 0);
    // 合成パスの量（すべて実時間。0 のコマは合成パスを通らない）
    const cp = post.comp, fm = FG.mode(), fk = fm === 'off' ? 0 : fm === 'low' ? 0.5 : 1, ce = R.time.real - post.ch.t0, ck = ce >= 0 && ce < post.ch.dur ? (1 - ce / post.ch.dur) * (1 - ce / post.ch.dur) : 0;
    cp.shift = im.left > 0 && im.mode === 6 && post.sp.on ? post.sp.shift * fk : 0; cp.chroma = post.ch.px * ck * fk; cp.blur = cp.mblur ? (0.05 * U.clamp((post.tier - 1.5) / 1.5, 0, 1) + 0.09 * ck) * sfx : 0;
  };
  // ── 合成パス（妥協返済 D3）：斜めの分割の 12px ずらし（E15）・色収差キック・放射の速度ぼかし（?mblur のときだけ）──
  // 常時は動かない：量が 0 のコマは従来どおり画面へ直接描く（追加の描画 0）。量があるコマだけ、場面を 8bit RGBA の描画先へ描き、全画面の板 1 枚で画面へ写す（描画 +1）。
  // 描画先は長辺 1600px まで（iPhone のメモリ）。float の描画先は使わない。作れない・描けない端末では comp.ok=false にして、以後は直接描画（分割は線と色だけ、色収差なし）。画質 low では使わない。?nopost で切る。
  const comp = post.comp = { ok: !R.query.has('nopost'), mblur: R.query.has('mblur'), rt: null, shift: 0, chroma: 0, blur: 0, on: false, frames: 0, uses: 0, fail: '', prime: true, sceneCalls: 0 };
  const compU = { tD: { value: null }, uRes: UN.uRes, uSplit: UN.uSplit, uShift: { value: 0 }, uChroma: { value: 0 }, uBlur: { value: 0 } }, _cv = new T.Vector2(); let compScene = null, compCam = null;
  const compInit = () => {
    const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: compU, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tD; uniform vec2 uRes; uniform vec4 uSplit; uniform float uShift, uChroma, uBlur; varying vec2 vUv;
        void main(){ vec2 uv = vUv; float asp = uRes.x/uRes.y;
          if (uShift > 0.) { vec2 q = uv - uSplit.xy; q.x *= asp; vec2 t = vec2(-uSplit.w, uSplit.z)*(uShift/720.)*sign(dot(q, uSplit.zw)); t.x /= asp; uv += t; }   // 分割線の両側を、線に沿って逆向きへ（切れた絵）
          vec2 d = uv - .5; d.x *= asp; float r = length(d); vec2 dir = r > 1e-4 ? d/r : vec2(0.); dir.x /= asp; vec3 col;
          if (uBlur > 0.) { vec2 st = (uv - .5)*(uBlur*smoothstep(.22, .6, r)/8.); col = vec3(0.); for (int i = 0; i < 8; i++) col += texture2D(tD, uv - st*float(i)).rgb; col *= .125; }   // 中心から 8 タップ。中心の約 45% は鮮明
          else col = texture2D(tD, uv).rgb;
          if (uChroma > 0.) { vec2 o = dir*(uChroma/720.)*smoothstep(.04, .5, r); col.r = texture2D(tD, uv + o).r; col.b = texture2D(tD, uv - o).b; }   // R は外へ、B は内へ。画面の中心（人物）はずれない
          gl_FragColor = vec4(col, 1.); }` });
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), mat); m.frustumCulled = false; compScene = new T.Scene(); compScene.add(m); compCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  };
  const compTarget = () => {
    const sz = G.renderer.getDrawingBufferSize(_cv), k = Math.min(1, 1600 / Math.max(sz.x, sz.y)), w = Math.max(2, Math.round(sz.x * k)), h = Math.max(2, Math.round(sz.y * k)); if (comp.rt && comp.rt.width === w && comp.rt.height === h) return comp.rt; if (comp.rt) comp.rt.dispose();
    const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: T.UnsignedByteType, depthBuffer: true, stencilBuffer: true, generateMipmaps: false }, ms = G.renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget && G.renderer.getPixelRatio() < 1.4 && !comp.noMS;   // 画素比が低いときだけ MSAA（高精細の端末は素の描画先＝メモリを抑える）
    comp.rt = ms ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o); comp.ms = !!ms; return comp.rt;
  };
  post.draw = () => {
    const r = G.renderer, c = comp, act = c.shift > 0 || c.chroma > 0.02 || c.blur > 0.001;
    if (!c.ok || G.quality === 'low' || !(act || c.prime)) { if (c.on) c.on = false; r.render(G.scene, G.camera); return; }
    const ux = UN.uRes.value.x, uy = UN.uRes.value.y, upx = UN.uPx.value;
    try { if (!compScene) compInit(); const rt = compTarget(); UN.uRes.value.set(rt.width, rt.height); UN.uPx.value = Math.max(1, rt.height / 720);   // 場面のシェーダーは gl_FragCoord/uRes を使う（周辺減光・網点・分割線）＝描画先の大きさに合わせる
      r.setRenderTarget(rt); r.render(G.scene, G.camera); r.setRenderTarget(null); UN.uRes.value.set(ux, uy); UN.uPx.value = upx; const sc = r.info.render.calls, stri = r.info.render.triangles;
      if (c.prime) { const gl = r.getContext(); if (gl.isContextLost && gl.isContextLost()) throw new Error('context lost'); }
      compU.tD.value = rt.texture; compU.uShift.value = c.shift; compU.uChroma.value = c.chroma; compU.uBlur.value = c.blur; r.render(compScene, compCam); r.info.render.calls += sc; r.info.render.triangles += stri;   // ?stats の数字は「場面＋合成の板」
      c.sceneCalls = sc; if (act) { if (!c.on) c.uses++; c.on = true; c.frames++; } c.prime = false; }
    catch (e) { c.ok = false; c.fail = String((e && e.message) || e); c.prime = false; UN.uRes.value.set(ux, uy); UN.uPx.value = upx; try { r.setRenderTarget(null); } catch (e2) { /* 文脈喪失 */ } r.render(G.scene, G.camera); }
  };
  post.tick = postTick;
  post.grade('day');
  G.C = C; G.LIGHT = LIGHT; G.glsl = { noise: NOISE, finish: FINISH };   // 他の担当が自前の材質に霧・周辺の墨・インパクトフレームを入れるための部品（uniform は G.UN）
})();
