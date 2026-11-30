// fx_sprite.js：板・舞い物・画面の板・割れ物の効果。担当 FXS。docs/64 §3・§4、docs/65。
// 追加の描画は4つだけ：FXQ（カメラへ向く板の群れ。手描き風アトラス、1 draw）／FXI（舞い物 160、1 draw）／FXS（全画面の三角形。使う間だけ、1 draw）／割れ物（硝子割れ、使う間だけ、1 draw）。
// 形は 12fps で刻み（アトラスは各形3版の「ボイル」）、位置は毎コマ。色面は不透明（アルファはほぼ2値、加算合成は使わない）。全部プールで、毎コマの確保はしない。
// バスのイベントで動く（combat の呼び出しは増やさない）。他担当の API（G.post／G.flashGuard／G.rig.speedfx）は有無を確かめて使う。
(() => {
  const R = window.RIDE, T = window.THREE; R.fx2 = R.fx2 || {}; const S = R.fx2.sprite = R.fx2.sprite || {};
  if (!T || !R.gfx || !R.bus) return;
  const G = R.gfx, U = R.util, clamp = U.clamp, isF = (o, k) => !!o && typeof o[k] === 'function', rnd = Math.random, PI = Math.PI;
  const OFF = R.query && R.query.get('fxs') === '0';
  // ── 色 ──
  const cc = {}, col = (hex) => cc[hex] || (cc[hex] = (() => { const c = new T.Color(hex); return [c.r, c.g, c.b]; })());
  const WHT = col('#ffffff'), YEL = col('#ffd21e'), ORG = col('#ff9a2e'), COR = col('#ff5a4e'), PNK = col('#ff3d8a'), CYN = col('#2fe6ff'), PUR = col('#8a5cff'), CREAM = col('#fff6e2'), SHD = col('#c9c4ee'), PETAL = col('#ff8fc0'), WOOD = col('#e9b36a'), PALE = col('#e8eefa'), HAIR = col('#2a2a5a');
  const INK = [0.13, 0.14, 0.36];   // 区画の墨（毎コマ G.UN.uInkC から写す）
  const ACC = { day: ['#19c9b4', '#2f6bff', '#3fc46a'], dusk: ['#ff3d8a', '#b6f03c', '#6a5cff'], night: ['#ff3fa4', '#2fe6ff', '#8a5cff'] };
  const themeName = () => (R.world && ACC[R.world.theme] ? R.world.theme : 'day');
  const acc = (i) => { const th = R.world && R.world.THEMES && R.world.THEMES[R.world.theme], a = th && (th.accents || th.accent); return col(Array.isArray(a) && typeof a[i] === 'string' ? a[i] : ACC[themeName()][i]); };
  // ── 段位と強さ（64 の T0〜T3：tier 0→T0、1→T1、2→T2、3と4→T3） ──
  const TT = [0, 1, 2, 3, 3], KK = [0.8, 1, 1.15, 1.3];
  const tierT = () => TT[clamp((R.state && R.state.tier) | 0, 0, 4)];
  const kT = () => { const j = R.state && R.state.juice, p = j && typeof j.power === 'number' && R.time.real - (st.juiceAt || -9) < 0.3 ? clamp(j.power / 4, 0, 1) : 0; return KK[tierT()] * (1 + 0.15 * p); };
  const motion = () => (R.cfg && R.cfg.motion) || null;
  const flashMode = () => { const m = motion(); return m && (m.flash === 'low' || m.flash === 'off') ? m.flash : 'normal'; };
  const st = { ready: false, juiceAt: -9, boost: 0, calm: 0, calmUntil: 0, lastTierFx: -99, air: false, rigK: 1, fl0: -9, fl1: -9, theme: '', frame: 0 };
  // 全画面の明暗の遷移は1秒に2対まで（G.flashGuard があればそれに従う）。flash 'low'／'off' では出さない
  function flashOK() {
    if (flashMode() !== 'normal') return false;
    if (G.flashGuard && isF(G.flashGuard, 'ok')) return true;   // 数えるのは入口（G.impact／G.post.impactMode）の側。断られたら false が返る
    const now = R.time.real; if (now - st.fl0 < 1) return false; st.fl0 = st.fl1; st.fl1 = now; return true;
  }

  // ───────────────────────── アトラス（1024角・8×8升。R=塗り／G=墨線／B=内側の帯。各形3版でボイル） ─────────────────────────
  const SH = { SPIKE: 0, SPIKE4: 3, DIAMOND: 6, ARC: 9, PUFF: 12, PUFFH: 15, CRES: 18, GLASS: 21, SPARK: 24, CONF: 27, KANJI: 30, WEDGE: 37, DOT: 40, CHIP: 43, STAR5: 46, STREAK: 49, SCRAP: 52, SPLAT: 55, RAYS: 58, RING: -1, SPIN: -2 };
  const KFONT = "900 104px 'RideJ','Reggae One','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans CJK JP','IPAGothic',sans-serif";
  const KPIECE = [['キ', [-60, -60, 4, -60, -6, 2, -60, -8], -30, -30], ['キ', [4, -60, 60, -60, 60, 6, -6, 2], 28, -28], ['キ', [-60, -8, -6, 2, 2, 60, -60, 60], -30, 30], ['キ', [-6, 2, 60, 6, 60, 60, 2, 60], 30, 30],
    ['ン', [-60, -60, 14, -60, -4, 4, -60, -2], -28, -30], ['ン', [14, -60, 60, -60, 60, 60, 20, 60, -4, 4], 30, 0], ['ン', [-60, -2, -4, 4, 20, 60, -60, 60], -24, 30]];
  let atlasCv = null, atlasTex = null;
  function drawKanji(c) {
    KPIECE.forEach((k, i) => { const cell = SH.KANJI + i, cx = (cell % 8) * 128, cy = (cell >> 3) * 128;
      c.save(); c.fillStyle = '#000'; c.fillRect(cx, cy, 128, 128); c.beginPath(); c.rect(cx + 3, cy + 3, 122, 122); c.clip(); c.translate(cx + 64, cy + 64); c.scale(1.5, 1.5); c.translate(-k[2], -k[3]);
      c.beginPath(); for (let j = 0; j < k[1].length; j += 2) c[j ? 'lineTo' : 'moveTo'](k[1][j], k[1][j + 1]); c.closePath(); c.clip();
      c.font = KFONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#00ff00'; c.lineWidth = 11; c.strokeText(k[0], 0, 4); c.fillStyle = '#ff0000'; c.fillText(k[0], 0, 4);
      c.fillStyle = '#ff00ff'; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#0000ff'; c.fillRect(-70, 14, 140, 60); c.restore(); });   // 下半分は帯の色（2色の字）
  }
  function buildAtlas() {
    const cv = atlasCv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024);
    let r = U.rng(7); const J = (v, j) => v + (r() - 0.5) * j;
    const poly = (pts, k) => (x) => { k = k || 1; for (let i = 0; i < pts.length; i += 2) x[i ? 'lineTo' : 'moveTo'](pts[i] * k, pts[i + 1] * k); x.closePath(); };
    // 1升を描く：墨線（外側へ lw）→ 塗り → 帯（塗りの内側だけ）→ 追加
    const put = (cell, lw, path, band, extra) => { const cx = (cell % 8) * 128, cy = (cell >> 3) * 128;
      c.save(); c.beginPath(); c.rect(cx + 2, cy + 2, 124, 124); c.clip(); c.translate(cx + 64, cy + 64); c.lineJoin = 'round'; c.lineCap = 'round';
      c.strokeStyle = '#00ff00'; c.lineWidth = lw * 2; c.beginPath(); path(c); c.stroke(); c.fillStyle = '#ff0000'; c.beginPath(); path(c); c.fill();
      if (band) { c.save(); c.beginPath(); path(c); c.clip(); c.fillStyle = '#ff00ff'; band(c); c.restore(); }
      if (extra) extra(c); c.restore(); };
    const star = (n, ro, ri, uneq) => { const p = []; const a0 = r() * 6.28; for (let i = 0; i < n * 2; i++) { const a = a0 + (i + (r() - 0.5) * 0.35) / (n * 2) * 6.2832, rr = i % 2 ? J(ri, ri * 0.3) : ro * (1 - uneq * r()); p.push(Math.cos(a) * rr, Math.sin(a) * rr); } return p; };
    for (let v = 0; v < 3; v++) {
      r = U.rng(101 + v * 37);
      { const p = star(10 + v, 55, 15, 0.55); put(SH.SPIKE + v, 5, poly(p), (x) => { x.beginPath(); poly(p, 0.5)(x); x.fill(); }); }                       // トゲの星（長さ不揃い）
      { const p = []; const a0 = 0.2 + v * 0.5; for (let i = 0; i < 16; i++) { const a = a0 + i / 16 * 6.2832, rr = i % 2 ? J(8, 2) : (i % 4 === 0 ? J(54, 5) : J(22, 6)); p.push(Math.cos(a) * rr, Math.sin(a) * rr); } put(SH.SPIKE4 + v, 5, poly(p), (x) => { x.beginPath(); poly(p, 0.48)(x); x.fill(); }); }   // 4本トゲ
      { const h = J(13, 4), p = [-54, J(0, 3), J(-6, 10), -h, 54, J(0, 3), J(8, 10), h]; put(SH.DIAMOND + v, 4, poly(p), (x) => { x.beginPath(); poly([-54, 0, 54, 0, 8, h + 2])(x); x.fill(); }); }   // 菱形（速度方向に伸びる）
      { const a0 = J(-0.95, 0.2), a1 = J(0.95, 0.2), ri = J(40, 3); put(SH.ARC + v, 5, (x) => { x.arc(0, 0, 54, a0, a1); x.arc(0, 0, ri, a1, a0, true); x.closePath(); }, (x) => { x.beginPath(); x.arc(0, 0, ri + 6, 0, 7); x.fill(); }); }   // 輪の欠片
      { const cs = [[J(-21, 5), J(9, 5), J(25, 3)], [J(19, 5), J(11, 5), J(23, 3)], [J(0, 6), J(-15, 5), J(27, 3)]], pth = (x) => { cs.forEach((q) => { x.moveTo(q[0] + q[2], q[1]); x.arc(q[0], q[1], q[2], 0, 6.2832); }); };
        const shade = (x) => { x.fillRect(-64, -64, 128, 128); x.fillStyle = '#ff0000'; cs.forEach((q) => { x.beginPath(); x.arc(q[0] - 6, q[1] - 8, q[2] * 0.93, 0, 7); x.fill(); }); };   // 陰の三日月（右下）
        put(SH.PUFF + v, 5, pth, shade);
        put(SH.PUFFH + v, 5, pth, shade, (x) => { [[J(-12, 8), J(4, 8), J(12, 3)], [J(14, 6), J(-8, 8), J(9, 3)], [J(4, 8), J(20, 5), J(7, 2)]].forEach((q) => { x.strokeStyle = '#00ff00'; x.lineWidth = 8; x.beginPath(); x.arc(q[0], q[1], q[2], 0, 7); x.stroke(); x.fillStyle = '#000'; x.beginPath(); x.arc(q[0], q[1], q[2], 0, 7); x.fill(); }); }); }   // 穴の開いた煙
      { const a = J(1.3, 0.15), ox = J(-30, 5), ex = 52 * Math.cos(a) - ox, ey = 52 * Math.sin(a), rr = Math.hypot(ex, ey), b = Math.atan2(ey, ex); put(SH.CRES + v, 5, (x) => { x.arc(0, 0, 52, -a, a); x.arc(ox, 0, rr, b, -b, true); x.closePath(); }, (x) => { x.beginPath(); x.arc(ox + 5, 0, rr + 5, 0, 7); x.fill(); }); }   // 三日月
      { const p = [J(-40, 10), J(46, 6), J(50, 6), J(18, 12), J(-8, 12), J(-52, 5)]; put(SH.GLASS + v, 5, poly(p), (x) => { x.beginPath(); poly([-64, 30, -30, 60, 40, -64, 14, -64])(x); x.fill(); }); }   // 硝子の欠片
      { const p = []; const a0 = J(0, 0.12); for (let i = 0; i < 8; i++) { const a = a0 + i / 8 * 6.2832, rr = i % 2 ? J(8, 2) : (i % 4 === 0 ? 55 : J(36, 4)); p.push(Math.sin(a) * rr, -Math.cos(a) * rr); } put(SH.SPARK + v, 4, poly(p), (x) => { x.beginPath(); poly(p, 0.5)(x); x.fill(); }); }   // 四芒星
      { const sk = J(10, 8), p = [-32 + sk, J(-20, 4), 34 + sk, J(-18, 4), 32 - sk, J(20, 4), -34 - sk, J(18, 4)]; put(SH.CONF + v, 4, poly(p), (x) => { x.fillRect(0, -64, 64, 128); }); }   // 紙片
      { const h = J(10, 3); put(SH.WEDGE + v, 4, poly([-55, J(0, 3), 55, -h, 55, h]), (x) => { x.fillRect(-64, 0, 128, 64); }); }   // 楔
      { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, rr = J(30, 9); p.push(Math.cos(a) * rr, Math.sin(a) * rr); } put(SH.DOT + v, 5, poly(p), (x) => { x.beginPath(); x.arc(6, 8, 20, 0, 7); x.fill(); }); }   // 点
      { const p = [-50, J(-6, 6), J(-20, 8), J(-16, 3), J(30, 8), J(-10, 4), 52, J(4, 6), J(26, 8), J(14, 3), J(-24, 8), J(12, 4)]; put(SH.CHIP + v, 4, poly(p), (x) => { x.fillRect(-64, 2, 128, 64); }); }   // 木片
      { const p = []; const a0 = J(0, 0.3); for (let i = 0; i < 10; i++) { const a = a0 + i / 10 * 6.2832, rr = i % 2 ? J(22, 3) : J(53, 3); p.push(Math.sin(a) * rr, -Math.cos(a) * rr); } put(SH.STAR5 + v, 5, poly(p), (x) => { x.beginPath(); poly(p, 0.55)(x); x.fill(); }); }   // 星
      { const h = J(5, 1.5); put(SH.STREAK + v, 3, (x) => { x.moveTo(-56, 0); x.quadraticCurveTo(J(0, 20), -h * 1.6, 56, 0); x.quadraticCurveTo(J(0, 20), h * 1.6, -56, 0); x.closePath(); }, (x) => { x.fillRect(-64, 0, 128, 64); }); }   // 細い筋
      { const b = J(18, 10); put(SH.SCRAP + v, 4, (x) => { x.moveTo(-50, J(6, 6)); x.quadraticCurveTo(0, -b - 14, 50, J(-6, 6)); x.lineTo(46, J(8, 4)); x.quadraticCurveTo(0, -b + 6, -44, J(20, 4)); x.closePath(); }, (x) => { x.fillRect(0, -64, 64, 128); }); }   // 髪・マフラーの切れ端
      { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, rr = i % 2 ? J(22, 6) : J(34, 12) + (r() < 0.35 ? 18 : 0); p.push(Math.cos(a) * rr, Math.sin(a) * rr); } put(SH.SPLAT + v, 3, poly(p), null, (x) => { x.fillStyle = '#ff0000'; for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = J(50, 6); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, J(5, 3), 0, 7); x.fill(); } }); }   // 墨はね
      { put(SH.RAYS + v, 1.3, (x) => { const n = 11, a0 = r(); for (let i = 0; i < n; i++) { const a = a0 + (i + (r() - 0.5) * 0.5) / n * 6.2832, w = 0.05 + r() * 0.1, r0 = J(33, 8), r1 = J(54, 6); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1); x.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1); x.closePath(); } }); }   // 中心へ向く放射線
    }
    drawKanji(c);
    const up = () => { atlasTex.needsUpdate = true; if (G.renderer && G.renderer.initTexture) G.renderer.initTexture(atlasTex); };   // 描いたらその場で GPU へ送る（キャンバスを手放すので「あとで送る」は不可）
    if (!atlasTex) { atlasTex = new T.CanvasTexture(cv); atlasTex.minFilter = T.LinearMipmapLinearFilter; atlasTex.magFilter = T.LinearFilter; atlasTex.generateMipmaps = true; atlasTex.anisotropy = 2; } else atlasTex.image = cv;
    up();
    // 表示用の字体（ui.js が埋め込む RideJ＝Reggae One）が後から読み込まれたら、字の欠片だけ描き直す。済んだらキャンバスを手放す（iOS の上限）。?fxsdbg では残す
    const keep = R.query && R.query.has('fxsdbg'), done = () => { if (atlasCv === cv && !keep) { cv.width = cv.height = 0; atlasCv = null; } };
    let redone = false; const redo = () => { if (atlasCv !== cv || redone) return; redone = true; drawKanji(c); up(); done(); };
    try { if (document.fonts && document.fonts.load) { document.fonts.load("900 104px 'RideJ'", 'キン').then(redo, redo); setTimeout(redo, 4000); } else redo(); } catch (e) { redo(); }
    const t = atlasTex;
    return t;
  }

  // ───────────────────────── FXQ：板の群れ（インスタンス、1 draw） ─────────────────────────
  const QN = 384, pool = [], act = new Array(QN); let nAct = 0, qMesh = null, qGeo = null, qA = null;
  const Q_V = `attribute vec3 aPos; attribute vec4 aXf, aShape, aCol1, aMisc; attribute vec3 aCol2; uniform float uT12;
    varying vec2 vUv, vQ; varying vec4 vC1, vM; varying vec3 vC2;
    void main(){ vec2 q = position.xy; float cs = cos(aXf.z), sn = sin(aXf.z); vec2 c = q*aXf.xy; c = vec2(c.x*cs - c.y*sn, c.x*sn + c.y*cs);
      vec4 mv; if (aXf.w < .5) { mv = viewMatrix*vec4(aPos, 1.); mv.xy += c; } else mv = viewMatrix*vec4(aPos + vec3(c.x, 0., -c.y), 1.);   // 0=カメラへ向く／1=路面に寝る
      gl_Position = projectionMatrix*mv;
      if (aMisc.y > 0.) { vec4 pb = projectionMatrix*(mv + vec4(0., 0., aMisc.y, 0.)); gl_Position.z = pb.z/pb.w*gl_Position.w; }   // 奥行きだけ手前へ（人物に埋もれない。大きさは変えない）
      float cell = aShape.x; vUv = vec2(0.);
      if (cell >= 0.) { cell += mod(floor(uT12 + aShape.z), max(aShape.y, 1.)); vUv = (vec2(mod(cell, 8.), 7. - floor(cell/8.)) + q + .5)/8.; }   // ボイル：12fps で3版を差し替える
      vQ = q*2.; vC1 = aCol1; vC2 = aCol2; vM = vec4(aShape.x, aShape.w, aMisc.x, aShape.z); }`;
  const Q_F = `uniform sampler2D uAtlas; uniform vec3 uInkC; uniform float uT12; varying vec2 vUv, vQ; varying vec4 vC1, vM; varying vec3 vC2;
    float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
    void main(){ float m, k, band;
      if (vM.x >= 0.) { vec4 t = texture2D(uAtlas, vUv); float mm = max(t.r, t.g), w = clamp(fwidth(mm)*.8, .02, .3), w2 = clamp(fwidth(t.g)*.8, .02, .3);
        m = smoothstep(.5-w, .5+w, mm); k = smoothstep(.5-w2, .5+w2, t.g); band = step(.5, t.b); }
      else if (vM.x > -1.5) {   // 輪（式で描く：どの大きさでも縁が硬い）。vM.y＝太さ／半径
        float a = atan(vQ.y, vQ.x), r = length(vQ) + sin(a*7. + vM.w + uT12*2.4)*.012 + sin(a*17. - uT12*1.7)*.007;
        float th = clamp(vM.y, .004, .9)*.45, rc = .93 - th, d = abs(r - rc), w = fwidth(r) + .0005, iw = max(.02, w*2.2);
        float f = 1. - smoothstep(th - w, th + w, d); m = 1. - smoothstep(th + iw - w, th + iw + w, d); k = 1. - f; band = step(r, rc); }
      else {   // 紡錘（裂け目）
        float e = abs(vQ.y) - .74*pow(max(0., 1. - vQ.x*vQ.x), .7) + sin(vQ.x*23. + vM.w)*.03, w = fwidth(e) + .001;
        m = 1. - smoothstep(-w, w, e); k = smoothstep(-.34 - w, -.34 + w, e); band = 1. - smoothstep(-.62, -.58, e); }
      if (vM.z > 0. && vn(vQ*3.3 + vM.w*5.) < vM.z) discard;   // 侵食（穴が開いて消える）
      float al = m*vC1.a; if (al < .03) discard;
      vec3 c = mix(mix(vC1.rgb, vC2, band), uInkC, k); gl_FragColor = vec4(c, al); }`;
  function initQ() {
    const g = qGeo = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (n, sz) => { const a = new T.InstancedBufferAttribute(new Float32Array(QN * sz), sz); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    qA = { pos: mk('aPos', 3), xf: mk('aXf', 4), shape: mk('aShape', 4), c1: mk('aCol1', 4), c2: mk('aCol2', 3), misc: mk('aMisc', 4) }; g.instanceCount = 0;
    const mat = new T.ShaderMaterial({ vertexShader: Q_V, fragmentShader: Q_F, transparent: true, depthWrite: false, side: T.DoubleSide, extensions: { derivatives: true },
      uniforms: { uAtlas: { value: atlasTex }, uInkC: G.UN.uInkC, uT12: { value: 0 } } });
    qMesh = new T.Mesh(g, mat); qMesh.frustumCulled = false; qMesh.renderOrder = 32; qMesh.visible = false; G.scene.add(qMesh);
    for (let i = 0; i < QN; i++) pool.push({ on: false });
  }
  let pFree = 0;
  // 板を1枚出す。戻り値に続けて書き足す（kf＝コマごとの大きさ、sk＝コマごとの形、ck／ck2＝コマごとの色、tk＝コマごとの輪の太さ）
  function q(shape, x, y, z, size, life) {
    let p = null; for (let i = 0; i < QN; i++) { const c = pool[(pFree + i) % QN]; if (!c.on) { p = c; pFree = (pFree + i + 1) % QN; break; } }
    if (!p) { p = act[0]; for (let i = 1; i < nAct; i++) act[i - 1] = act[i]; nAct--; }   // 満杯なら最古を使い回す
    p.on = true; p.sh = shape; p.nv = shape === SH.RING || shape === SH.SPIN ? 1 : 3; p.x = x; p.y = y; p.z = z; p.sx = size; p.sy = size; p.life = life; p.t = 0; p.delay = 0;
    p.vx = p.vy = p.vz = 0; p.g = 0; p.drag = 0; p.flow = 0; p.rot = 0; p.rs = 0; p.mode = 0; p.bias = 0; p.c1 = WHT; p.c2 = WHT; p.kf = null; p.sk = null; p.ck = null; p.ck2 = null; p.tk = null; p.thick = 0.2;
    p.er = 0; p.fol = 0; p.bounce = 0; p.alpha = 1; p.seed = Math.floor(rnd() * 97); p.al = 0; act[nAct++] = p; return p;
  }
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), cR = new T.Vector3(1, 0, 0), cU = new T.Vector3(0, 1, 0), cB = new T.Vector3(0, 0, 1);
  const alive = (r) => !!(r && r.root && r.root.parent);
  const heroBoard = (o) => { if (alive(R.hero) && isF(R.hero, 'trailAnchor')) { R.hero.trailAnchor(o); o.z -= 0.35; } else o.set(0, 0.1, 0.3); return o; };
  const chest = (r, o, x, y) => { if (alive(r) && isF(r, 'chest')) r.chest(o); else if (alive(r)) { o.copy(r.root.position); o.y += 1.1; } else o.set(x || 0, y || 1.1, 0); return o; };
  const enemySide = () => (alive(R.enemy) ? (R.enemy.root.position.x >= (alive(R.hero) ? R.hero.root.position.x : 0) ? 1 : -1) : 1);
  function follow(p, o) {
    const e = R.enemy; if (p.fol === 1 && alive(e) && isF(e, 'tip')) e.tip(o); else if (p.fol === 2) chest(e, o); else if (p.fol === 3 && alive(e)) { o.copy(e.root.position); o.y = 0; } else { o.set(0, 0, 0); return false; } return true;
  }
  function updateQ(dtp, flow) {
    if (!nAct) { if (qMesh.visible) { qMesh.visible = false; qGeo.instanceCount = 0; } return; }
    const P = qA.pos.array, X = qA.xf.array, SHP = qA.shape.array, C1 = qA.c1.array, C2 = qA.c2.array, M = qA.misc.array; let n = 0, w = 0;
    for (let i = 0; i < nAct; i++) {
      const p = act[i]; if (p.delay > 0) { p.delay -= dtp; if (p.delay > 0) { act[w++] = p; continue; } }
      p.t += dtp; if (p.t >= p.life) { p.on = false; continue; } act[w++] = p;
      if (p.drag) { const d = Math.max(0, 1 - p.drag * dtp); p.vx *= d; p.vy *= d; p.vz *= d; }
      p.vy += p.g * dtp; p.x += p.vx * dtp; p.y += p.vy * dtp; p.z += p.vz * dtp + p.flow * flow;
      if (p.bounce && p.y < 0.05 && p.vy < 0) { p.y = 0.05; p.vy *= -0.5; p.bounce = 0; }
      const f = Math.floor(p.t * 12 + 0.02), s = p.kf ? p.kf[f < p.kf.length ? f : p.kf.length - 1] : 1; if (s <= 0) continue;
      let ax = p.x, ay = p.y, az = p.z; if (p.fol && follow(p, v1)) { ax += v1.x; ay += v1.y; az += v1.z; }
      let rot = p.rot + p.rs * f; if (p.mode === 2) rot += Math.atan2(p.vx * cU.x + p.vy * cU.y + p.vz * cU.z, p.vx * cR.x + p.vy * cR.y + p.vz * cR.z);   // 進む向きへ伸ばす
      const sh = p.sk ? p.sk[f < p.sk.length ? f : p.sk.length - 1] : p.sh, a = p.ck ? p.ck[f < p.ck.length ? f : p.ck.length - 1] : p.c1, b = p.ck2 ? p.ck2[f < p.ck2.length ? f : p.ck2.length - 1] : p.c2;
      const o3 = n * 3, o4 = n * 4; P[o3] = ax; P[o3 + 1] = ay; P[o3 + 2] = az; X[o4] = p.sx * s; X[o4 + 1] = p.sy * s; X[o4 + 2] = rot; X[o4 + 3] = p.mode === 1 ? 1 : 0;
      SHP[o4] = sh; SHP[o4 + 1] = sh < 0 ? 1 : p.nv; SHP[o4 + 2] = p.seed; SHP[o4 + 3] = p.tk ? p.tk[f < p.tk.length ? f : p.tk.length - 1] : p.thick;
      C1[o4] = a[0]; C1[o4 + 1] = a[1]; C1[o4 + 2] = a[2]; C1[o4 + 3] = p.alpha; C2[o3] = b[0]; C2[o3 + 1] = b[1]; C2[o3 + 2] = b[2];
      M[o4] = p.er > 0 ? p.er * Math.min(1, (f + 1) / Math.max(1, p.life * 12)) : 0; M[o4 + 1] = p.bias; M[o4 + 2] = 0; M[o4 + 3] = 0; n++;
    }
    nAct = w; qGeo.instanceCount = n; qMesh.visible = n > 0; if (!n) return;
    for (const k in qA) qA[k].needsUpdate = true;
  }

  // ───────────────────────── FXI：舞い物（花びら・落ち葉・紙片・紙吹雪・折り鶴。160、1 draw） ─────────────────────────
  const IN = 160, I = { x: new Float32Array(IN), y: new Float32Array(IN), z: new Float32Array(IN), vx: new Float32Array(IN), vy: new Float32Array(IN), vz: new Float32Array(IN), t: new Float32Array(IN), life: new Float32Array(IN), sz: new Float32Array(IN), ph: new Float32Array(IN), mode: new Uint8Array(IN), sp: new Float32Array(IN) };
  let iMesh = null, iGeo = null, iA = null, iPtr = IN - 1; const AMB = [40, 65, 90, 120];
  const I_V = `attribute float aPart, aSh; attribute vec4 aP, aR; attribute vec3 aC1, aC2; uniform float uTs, uTc; varying vec3 vC1, vC2; varying float vS;
    void main(){ float kind = aR.w, pk = aPart < .5 ? 0. : (aPart < 1.5 ? 1. : (aPart < 2.5 ? 2. : 4.)), kk = kind > 2.5 && kind < 3.5 ? 2. : kind, on = 1. - step(.25, abs(pk - kk));
      vec3 p = position;
      if (kind > 3.5) { if (aPart > 3.5) { float a = sin(uTc*13. + aR.x)*.9; p = vec3(p.x*cos(a), p.y + abs(p.x)*sin(a), p.z); } float cy = cos(aR.z), sy = sin(aR.z); p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy); }   // 折り鶴：羽ばたく
      else { float a = aR.x + uTs*aR.y, b = aR.z + uTs*aR.y*.61, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b); p = vec3(p.x, p.y*ca - p.z*sa, p.y*sa + p.z*ca); p = vec3(p.x*cb + p.z*sb, p.y, -p.x*sb + p.z*cb); }   // ひらひら（12fps 打ち）
      vC1 = aC1; vC2 = aC2; vS = aSh; gl_Position = projectionMatrix*viewMatrix*vec4(aP.xyz + p*aP.w*on, 1.); }`;
  const I_F = `uniform vec4 uDrainS; uniform vec2 uRes; uniform float uFx, uGrey; varying vec3 vC1, vC2; varying float vS;
    void main(){ vec3 c = (gl_FrontFacing ? vC1 : vC2)*mix(1., .8, vS);
      float dk = uGrey; if (uDrainS.w > 0.) { vec2 dq = gl_FragCoord.xy/uRes - uDrainS.xy; dq.x *= uRes.x/uRes.y; dk = max(dk, uDrainS.w*1.2*smoothstep(uDrainS.z*1.25, uDrainS.z*.45, length(dq))); }
      c = mix(c, vec3(dot(c, vec3(.3, .55, .15))*.9 + .06), clamp(dk, 0., 1.));   // 無風の半径に入ると灰色
      if (uFx > .5) c = vec3(1.); gl_FragColor = vec4(c, 1.); }`;
  function initI() {
    const pos = [], part = [], sh = [], tri = (pt, s, a, b, c) => { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); part.push(pt, pt, pt); sh.push(s, s, s); };
    tri(0, 0, [0, 0.5, 0], [-0.3, 0.05, 0.1], [0.3, 0.05, 0.1]); tri(0, 1, [-0.3, 0.05, 0.1], [0, -0.5, 0], [0.3, 0.05, 0.1]);                                    // 花びら
    tri(1, 0, [0, 0.55, 0], [-0.26, 0.1, 0], [0, 0, 0.12]); tri(1, 1, [0, 0.55, 0], [0, 0, 0.12], [0.26, 0.1, 0]); tri(1, 0, [-0.26, 0.1, 0], [0, -0.55, 0], [0, 0, 0.12]); tri(1, 1, [0, 0, 0.12], [0, -0.55, 0], [0.26, 0.1, 0]);   // 落ち葉（折れ）
    tri(2, 0, [-0.34, -0.5, 0], [0.34, -0.5, 0], [0.34, 0.5, 0.06]); tri(2, 1, [-0.34, -0.5, 0], [0.34, 0.5, 0.06], [-0.34, 0.5, 0]);                                // 紙片・チラシ・紙吹雪
    tri(3, 1, [0.05, 0, -0.12], [0, 0.34, -0.6], [-0.05, -0.1, 0.12]); tri(3, 1, [-0.05, 0, 0.05], [0, 0.3, 0.62], [0.05, -0.1, -0.05]);                            // 折り鶴：首・尾
    tri(4, 0, [0, 0, -0.22], [0, 0, 0.26], [-0.66, 0.08, 0.02]); tri(5, 0, [0, 0, 0.26], [0, 0, -0.22], [0.66, 0.08, 0.02]);                                          // 折り鶴：羽
    const g = iGeo = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aPart', new T.Float32BufferAttribute(part, 1)); g.setAttribute('aSh', new T.Float32BufferAttribute(sh, 1));
    const mk = (n, sz) => { const a = new T.InstancedBufferAttribute(new Float32Array(IN * sz), sz); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    iA = { p: mk('aP', 4), r: mk('aR', 4), c1: mk('aC1', 3), c2: mk('aC2', 3) }; g.instanceCount = IN;
    iMesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: I_V, fragmentShader: I_F, side: T.DoubleSide, uniforms: { uTs: { value: 0 }, uTc: { value: 0 }, uGrey: { value: 0 }, uDrainS: G.UN.uDrainS, uRes: G.UN.uRes, uFx: G.UN.uFx } }));
    iMesh.frustumCulled = false; iMesh.renderOrder = 28; G.scene.add(iMesh);
    for (let i = 0; i < IN; i++) ambSpawn(i, true);
  }
  const setIC = (i, a, b) => { const o = i * 3; iA.c1.array[o] = a[0]; iA.c1.array[o + 1] = a[1]; iA.c1.array[o + 2] = a[2]; iA.c2.array[o] = b[0]; iA.c2.array[o + 1] = b[1]; iA.c2.array[o + 2] = b[2]; };
  const NEON = [col('#ff3fa4'), CYN, PUR, col('#3dff9a')];
  // 区画ごとの舞い物：昼＝花びら（桃／白）、夕＝落ち葉（橙／紅）とチラシ、夜＝紙片とネオン色の紙吹雪
  function ambSpawn(i, anywhere) {
    const th = themeName(), h = rnd(), Rr = iA.r.array, o = i * 4; let kind = 0, a = PETAL, b = WHT, sz = 0.2;
    if (th === 'day') { kind = 0; a = h < 0.72 ? PETAL : WHT; b = h < 0.72 ? WHT : col('#ffd3e6'); sz = 0.17 + rnd() * 0.12; }
    else if (th === 'dusk') { if (h < 0.8) { kind = 1; a = h < 0.45 ? ORG : COR; b = h < 0.45 ? col('#ffc76a') : ORG; sz = 0.2 + rnd() * 0.14; } else { kind = 2; a = col('#fff0c8'); b = PNK; sz = 0.3 + rnd() * 0.1; } }
    else { if (h < 0.45) { kind = 2; a = col('#eaf6ff'); b = PUR; sz = 0.2 + rnd() * 0.12; } else { kind = 3; a = NEON[i % 4]; b = WHT; sz = 0.12 + rnd() * 0.08; } }
    I.mode[i] = 0; I.x[i] = (rnd() - 0.5) * 18; I.y[i] = 0.25 + rnd() * rnd() * 5.5; I.z[i] = anywhere ? -26 + rnd() * 36 : -26 - rnd() * 6; I.sz[i] = sz; I.ph[i] = rnd() * 6.28; I.sp[i] = 0.5 + rnd() * 0.45; I.t[i] = 0;
    Rr[o] = I.ph[i]; Rr[o + 1] = 3 + rnd() * 6; Rr[o + 2] = rnd() * 6.28; Rr[o + 3] = kind; setIC(i, a, b);
  }
  // 紙吹雪の破裂（E17）。pal＝色の配列（[r,g,b] の配列）
  function burst(x, y, z, n, pal, spd, up) {
    if (!iMesh) return; n = Math.min(IN, Math.round(n)); spd = spd || 6; const Rr = iA.r.array;
    for (let k = 0; k < n; k++) { let i = iPtr, tries = 0; while (I.mode[i] !== 0 && tries++ < IN) i = (i + IN - 1) % IN; iPtr = (i + IN - 1) % IN;
      const a = rnd() * 6.28, e = rnd() * 1.3 - 0.2, s = spd * (0.35 + rnd() * 0.75); I.mode[i] = 1; I.x[i] = x; I.y[i] = y; I.z[i] = z; I.vx[i] = Math.cos(a) * Math.cos(e) * s; I.vy[i] = Math.sin(e) * s * 0.9 + (up || 2.5); I.vz[i] = Math.sin(a) * Math.cos(e) * s;
      I.t[i] = 0; I.life[i] = 1.3 + rnd() * 0.9; I.sz[i] = 0.2 + rnd() * 0.2; const o = i * 4; Rr[o] = rnd() * 6.28; Rr[o + 1] = 7 + rnd() * 9; Rr[o + 2] = rnd() * 6.28; Rr[o + 3] = 3; const c = pal[k % pal.length]; setIC(i, c, k % 3 === 0 ? WHT : c); }
  }
  // 折り鶴（E20）：後ろから舞い上がる
  function cranes(n) {
    if (!iMesh) return; const Rr = iA.r.array, a1 = acc(0), a2 = acc(1);
    for (let k = 0; k < n; k++) { let i = iPtr, tries = 0; while (I.mode[i] !== 0 && tries++ < IN) i = (i + IN - 1) % IN; iPtr = (i + IN - 1) % IN;
      I.mode[i] = 2; I.x[i] = (rnd() - 0.5) * 6.5; I.y[i] = 0.2 + rnd() * 0.9; I.z[i] = 0.5 + rnd() * 3.5; I.vx[i] = (rnd() - 0.5) * 1.6; I.vy[i] = 2.0 + rnd() * 1.6; I.vz[i] = -(2.5 + rnd() * 3); I.t[i] = -k * 0.045; I.life[i] = 1.5; I.sz[i] = 0.62 + rnd() * 0.25;
      const o = i * 4; Rr[o] = rnd() * 6.28; Rr[o + 1] = 0; Rr[o + 2] = Math.atan2(-I.vx[i], -I.vz[i]); Rr[o + 3] = 4; setIC(i, k % 3 === 0 ? a1 : (k % 3 === 1 ? WHT : a2), WHT); }
  }
  function updateI(dt, dtp, flowSpeed) {
    const th = themeName(); if (th !== st.theme) { st.theme = th; for (let i = 0; i < IN; i++) if (I.mode[i] === 0) ambSpawn(i, true); }
    const na = AMB[tierT()], Pp = iA.p.array, wind = flowSpeed * (1 - st.calm), rt = R.time.real;
    for (let i = 0; i < IN; i++) {
      const o = i * 4, m = I.mode[i]; let sz = I.sz[i];
      if (m === 0) {
        if (i >= na) { Pp[o + 3] = 0; continue; }
        I.t[i] += dt; I.z[i] += wind * I.sp[i] * dt; I.x[i] += Math.sin(rt * 1.3 + I.ph[i]) * 0.7 * dtp; I.y[i] += (-0.3 + Math.sin(rt * 2.1 + I.ph[i] * 2) * 0.35) * dtp;
        if (I.z[i] > 10 || I.y[i] < 0.03) ambSpawn(i, false);
      } else {
        I.t[i] += dtp; if (I.t[i] < 0) { Pp[o + 3] = 0; continue; } if (I.t[i] >= I.life[i]) { ambSpawn(i, false); Pp[o + 3] = 0; continue; }
        if (m === 1) { const d = Math.max(0, 1 - 2.4 * dtp); I.vx[i] *= d; I.vz[i] *= d; I.vy[i] = I.vy[i] * d - 3.2 * dtp; I.z[i] += wind * 0.3 * dt; if (I.y[i] < 0.04 && I.vy[i] < 0) { I.y[i] = 0.04; I.vy[i] = 0; } }
        else { I.vy[i] += 0.6 * dtp; }
        I.x[i] += I.vx[i] * dtp; I.y[i] += I.vy[i] * dtp; I.z[i] += I.vz[i] * dtp; const left = I.life[i] - I.t[i]; if (left < 0.25) sz *= Math.ceil(left * 12) / 3;   // 終わりは3コマで縮む
      }
      Pp[o] = I.x[i]; Pp[o + 1] = I.y[i]; Pp[o + 2] = I.z[i]; Pp[o + 3] = sz;
    }
    iA.p.needsUpdate = true; iA.r.needsUpdate = true; iA.c1.needsUpdate = true; iA.c2.needsUpdate = true;
    const u = iMesh.material.uniforms; u.uTs.value = Math.floor(rt * 12) / 12; u.uTc.value = rt;
  }

  // ───────────────────────── 割れ物：硝子割れ（E14。破片20枚、頂点シェーダーが動かす、1 draw） ─────────────────────────
  let gMesh = null; const glass = { on: false, t: 0 };
  function initGlass() {
    const N = 7, r = U.rng(31), A = [], B = [], C0 = [0.08, -0.04], pos = [], cen = [], rd = [], bar = []; let idx = 0;
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + (r() - 0.5) * 0.5, ra = 0.34 + r() * 0.2, rb = 0.92 + r() * 0.16; A.push([Math.cos(a) * ra, Math.sin(a) * ra]); B.push([Math.cos(a + 0.2) * rb, Math.sin(a + 0.2) * rb * 1.12]); }
    const tri = (a, b, c) => { if (idx >= 20) return; const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, r1 = r(), r2 = r(), r3 = (r() - 0.5) * 2; [a, b, c].forEach((p, k) => { pos.push(p[0], p[1], 0); cen.push(cx, cy); rd.push(r1, r2, r3, idx); bar.push(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0); }); idx++; };
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(C0, A[i], A[j]); tri(A[i], B[i], B[j]); tri(A[i], B[j], A[j]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aCen', new T.Float32BufferAttribute(cen, 2)); g.setAttribute('aRnd', new T.Float32BufferAttribute(rd, 4)); g.setAttribute('aBary', new T.Float32BufferAttribute(bar, 3));
    gMesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, extensions: { derivatives: true },
      uniforms: { uT: { value: 0 }, uCount: { value: 20 }, uInkC: G.UN.uInkC, uCa: { value: new T.Vector3(CYN[0], CYN[1], CYN[2]) }, uCb: { value: new T.Vector3(1, 1, 1) }, uCc: { value: new T.Vector3(PETAL[0], PETAL[1], PETAL[2]) } },
      vertexShader: `attribute vec2 aCen; attribute vec4 aRnd; attribute vec3 aBary; uniform float uT, uCount; varying vec3 vB; varying vec3 vK;
        void main(){ float fly = step(.12, uT), tf = max(0., uT - .12), f = floor(tf*12.);
          vec2 c = aCen; float da = (aRnd.x - .5)*.9; vec2 d0 = normalize(c + vec2(.0001)), dir = vec2(d0.x*cos(da) - d0.y*sin(da), d0.x*sin(da) + d0.y*cos(da));
          float dist = fly*(1. - exp(-tf*6.5))*(.9 + aRnd.y*1.5), ang = fly*(f + 1.)*aRnd.z*.9, sc = mix(1., max(0., 1.08 - f*f*.07), fly);   // 位置は毎コマ、回転と縮みは 12fps
          vec2 l = position.xy - c; l = vec2(l.x*cos(ang) - l.y*sin(ang), l.x*sin(ang) + l.y*cos(ang))*sc; l.x *= mix(1., .45 + .55*cos(f*1.7*aRnd.y + aRnd.x*6.), fly);
          vec2 pp = c*(1. + .06*fly) + l + dir*dist + vec2(0., -tf*tf*1.6);
          if (aRnd.w >= uCount) pp = vec2(0.); vB = aBary; vK = vec3(aRnd.x, aRnd.y, fly);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(pp, 0., 1.); }`,
      fragmentShader: `uniform vec3 uInkC, uCa, uCb, uCc; varying vec3 vB; varying vec3 vK;
        void main(){ float e = min(vB.x, min(vB.y, vB.z)), w = fwidth(e) + .0005, px = e/w; vec3 c; float a;
          if (vK.z < .5) { a = px < 4.6 ? 1. : (vB.x > .5 && vB.x < .64 ? .9 : .2); c = px < 2. ? vec3(1.) : (px < 4.6 ? uInkC : vec3(.86, .97, 1.)); }   // ひび：白い芯＋墨。面は薄い水色とハイライトの筋
          else { c = vK.x < .4 ? uCa : (vK.x < .75 ? uCb : uCc); if (vB.y > .56) c = mix(c, vec3(1.), .55); if (px < 2.2) c = uInkC; a = 1.; }
          gl_FragColor = vec4(c, a); }` }));
    gMesh.frustumCulled = false; gMesh.renderOrder = 33; gMesh.visible = false; G.scene.add(gMesh);
  }
  function shatter(x, y, z, k) { if (!gMesh) return; glass.on = true; glass.t = 0; gMesh.material.uniforms.uCount.value = Math.round(clamp(12 + 6 * (k || 1), 14, 20)); gMesh.scale.set(1.25 * (k || 1), 1.35 * (k || 1), 1); gMesh.position.set(x, y, z); gMesh.visible = true; }
  function updateGlass(dtp) {
    if (!glass.on) return; glass.t += dtp; if (glass.t > 0.56) { glass.on = false; gMesh.visible = false; return; }
    if (glass.t < 0.12 && alive(R.enemy)) { chest(R.enemy, v1); gMesh.position.copy(v1).addScaledVector(cB, 0.45); }
    gMesh.quaternion.copy(G.camera.quaternion); gMesh.material.uniforms.uT.value = glass.t;
  }

  // ───────────────────────── FXS：画面の板（全画面の三角形1枚。使う間だけ描く） ─────────────────────────
  let sMesh = null, sU = null;
  const scr = { band: { type: 0, t0: 0, mode: '', seed: 0 }, ink: { t0: -9, side: 1, seed: 0 }, line: { on: false, split: 0, px: 0.5, py: 0.5, nx: 0, ny: 1, w: 0.012 } };
  const S_F = `uniform vec2 uRes, uSLc; uniform vec4 uSL, uBand, uInk, uLine, uLineK; uniform vec3 uInkC, uB1, uB2, uB3; uniform float uF, uSLr;
    float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
    vec4 over(vec4 o, vec3 c, float a){ float A = a + o.a*(1.-a); return vec4((c*a + o.rgb*o.a*(1.-a))/max(A, .0001), A); }
    void main(){ vec2 uv = gl_FragCoord.xy/uRes; float asp = uRes.x/uRes.y; vec4 o = vec4(0.); vec2 px = 1./uRes;
      if (uSL.x > .5) {   // E04 速度線：中心は空け、2コマごとに角度を引き直す。少数だけ水・紅（T3）／墨（集中線）
        vec2 q = uv - uSLc; q.x *= asp; float r = length(q)/(.5*length(vec2(asp, 1.))), n = uSL.x, an = atan(q.y, q.x)/6.2831853 + .5, s = floor(an*n), f = fract(an*n) - .5;
        float h1 = hh(vec2(s, uF)), h2 = hh(vec2(s + 7.3, uF*1.7 + 2.)), h3 = hh(vec2(s*3.1 + 1., uF + 9.)), hc = hh(vec2(s + 3.7, floor(uF*.5) + 5.1));
        float r0 = uSLr + h1*.3, k = (r - r0)/(1.2 - r0), wd = (.0036 + .02*h2*h2*h2)*n, d = abs(f - (h3 - .5)*.5) - wd*k, aa = fwidth(f)*1.2 + .0005;
        float m = (1. - smoothstep(-aa, aa, d))*step(0., k);
        vec3 c = hc < uSL.z ? (hc < uSL.z*.5 ? vec3(.184, .902, 1.) : vec3(1., .239, .541)) : (hc > 1. - uSL.w ? uInkC : vec3(1.));
        o = vec4(c, m*uSL.y); }
      if (uLineK.z > 0.) { float d = dot((uv - uLine.xy)*vec2(asp, 1.), uLine.zw); if (d > 0.) o = over(o, vec3(1., .824, .118), uLineK.z); }   // E15-2 の代替（G.post が無いとき）：線の片側を信号黄に
      if (uBand.x > .5 && uBand.x < 1.5) {   // E18 昇段：斜めの3本帯が左→右へ3コマで横切る
        float u = uv.x + (uv.y - .5)*.42 + (vn(vec2(uv.y*11., uBand.w)) - .5)*.035, t = (uBand.y - u)/.15;
        if (t > 0. && t < 3.) { float i = floor(t), e = min(fract(t), 1. - fract(t))*.15; vec3 c = i < .5 ? uB1 : (i < 1.5 ? vec3(1.) : uB2); if (e < .0075 || vn(vec2(uv.y*70., u*5. + i*3.)) > .8 + fract(t)*.4) c = uInkC; o = over(o, c, 1.); } }
      if (uBand.x > 1.5) {   // E30 ペンキのワイプ：差し色3本の刷毛（ぎざぎざの縁、かすれ）
        float vv = clamp(uv.y + (uv.x - .5)*.16, 0., .999), i = floor(vv*3.), fr = fract(vv*3.), jag = (vn(vec2(uv.y*46., uBand.w + i*7.)) - .5)*.11 + (vn(vec2(uv.y*9., uBand.w + i)) - .5)*.08;
        float hd = uBand.y*1.6 - i*.17 + jag, tl = uBand.z*1.6 - i*.17 + jag - .12, u = uv.x;
        if (u < hd && u > tl) { vec3 c = i < .5 ? uB1 : (i < 1.5 ? uB2 : uB3); float dry = vn(vec2(uv.y*120., u*2.5 + i));
          if (hd - u < .09 && dry > .62 + (hd - u)*3.) { } else { if (hd - u < .008 || u - tl < .008 || min(fr, 1. - fr) < .012) c = uInkC; else if (dry > .86) c *= .86; o = over(o, c, 1.); } } }
      if (uInk.w > .5) {   // E19 墨はね：当たった側の画面端に3つ（墨＋紅の縁）
        for (int j = 0; j < 3; j++) { float fj = float(j); vec2 c = vec2(uInk.x > 0. ? 1.03 - fj*.012 : -.03 + fj*.012, .2 + fj*.3 + hh(vec2(fj, uInk.z))*.08), d = (uv - c)*vec2(asp, 1.);
          float an = atan(d.y, d.x), R0 = (.2 + .1*hh(vec2(fj + 3., uInk.z)))*uInk.y, rr = R0*(.6 + .4*vn(vec2(an*2.3 + fj*5., uInk.z))) + R0*.75*pow(max(0., sin(an*4. + fj*2.1 + uInk.z)), 10.), l = length(d);
          if (l < rr + .012) o = over(o, l < rr ? uInkC : vec3(1., .239, .541), 1.); } }
      if (uLineK.x > .5) {   // E15-1 一閃線：端から端への白い線、両側に墨
        vec2 dd = (uv - uLine.xy)*vec2(asp, 1.); float d = abs(dot(dd, uLine.zw)), al = abs(dot(dd, vec2(-uLine.w, uLine.z))), hw = uLineK.y*max(.12, 1. - al*.42), aa = px.y*1.2;
        float mI = 1. - smoothstep(hw*2.3 - aa, hw*2.3 + aa, d), mW = 1. - smoothstep(hw - aa, hw + aa, d); o = over(o, mix(uInkC, vec3(1.), mW), mI); }
      if (o.a < .01) discard; gl_FragColor = o; }`;
  function initS() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    sU = { uRes: G.UN.uRes, uInkC: G.UN.uInkC, uSLc: { value: new T.Vector2(0.5, 0.52) }, uSL: { value: new T.Vector4() }, uSLr: { value: 0.45 }, uF: { value: 0 }, uBand: { value: new T.Vector4() }, uInk: { value: new T.Vector4() }, uLine: { value: new T.Vector4(0.5, 0.5, 0, 1) }, uLineK: { value: new T.Vector4() },
      uB1: { value: new T.Vector3() }, uB2: { value: new T.Vector3() }, uB3: { value: new T.Vector3() } };
    sMesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, extensions: { derivatives: true }, uniforms: sU, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: S_F }));
    sMesh.frustumCulled = false; sMesh.renderOrder = 95; sMesh.visible = false; G.scene.add(sMesh);
  }
  const SL_N = [0, 8, 18, 32], SL_A = [0, 0.4, 0.56, 0.72], B_IN = [0.3, 0.6, 0.85, 1.05], B_OUT = [0.25, 0.55, 0.85, 1.2], B_CER = [0.47, 0.9, 1.36];
  function setBands() { const a = acc(0), b = acc(1), c = acc(2); sU.uB1.value.set(a[0], a[1], a[2]); sU.uB2.value.set(b[0], b[1], b[2]); sU.uB3.value.set(c[0], c[1], c[2]); }
  function updateS(rdt) {
    const rt = R.time.real, ph = R.state ? R.state.phase : 'title', T3 = tierT(), mo = motion(), sfx = mo && typeof mo.speedfx === 'number' ? clamp(mo.speedfx, 0, 1) : 1; let any = false;
    // 速度線：段位で常時＋集中線（G.speedLines の強さ）。無風の登場では止む
    const tr = clamp((R.state && R.state.tier) | 0, 0, 4), rigK = st.rigK = st.rigK + ((G.rig && typeof G.rig.speedfx === 'number' && G.rig.speedfxOwned && tr > 0 && G.rig.speedfx < 0.004 && G.rig.tv && G.rig.tv[6] > 0.05 ? 0 : 1) - st.rigK) * Math.min(1, rdt * 6), play = ph !== 'title' && ph !== 'boot' && !(R.state && R.state.paused);
    let n = play ? SL_N[T3] : 0, a = SL_A[T3] * Math.min(1, rigK), minor = T3 >= 3 ? 0.33 : 0, inkF = 0, r0 = 0.45; const bs = st.boost;
    if (bs > 0.01 && play) { n = Math.max(n, Math.round(14 + 22 * bs)); a = Math.max(a, 0.55 + 0.35 * bs); inkF = 0.3 * bs; r0 = 0.45 - 0.07 * bs; }
    a *= sfx * (1 - st.calm); if (n > 0 && a > 0.02) { sU.uSL.value.set(n, a, minor, inkF); sU.uSLr.value = r0; sU.uF.value = Math.floor(rt * 6); any = true;   // 2コマ（12fps）ごとに引き直す
      v1.set(0, 1.0, -160).project(G.camera); const fwd = v1.z < 1 && Math.abs(v1.x) < 1.2 && Math.abs(v1.y) < 1.2; sU.uSLc.value.set(fwd ? clamp(v1.x * 0.5 + 0.5, 0.3, 0.7) : 0.5, fwd ? clamp(v1.y * 0.5 + 0.5, 0.35, 0.65) : 0.52); }   // 追走カメラでは道の消失点から
    else sU.uSL.value.x = 0;
    // 帯（昇段の儀式／ワイプ）
    const b = scr.band; if (b.type) { const f = Math.floor((rt - b.t0) * 12 + 0.02); let hd = 0, tl = -1, on = true;
      if (b.type === 1) { if (f >= 3) on = false; else hd = B_CER[f]; }
      else if (b.mode === 'in') { hd = B_IN[Math.min(3, f)]; if (f > 16) { b.mode = 'out'; b.t0 = rt; } }                                    // 覆ったまま放置されない（保険）
      else if (b.mode === 'full') { if (f < 4) hd = B_IN[f]; else if (f < 6) hd = 1.05; else if (f < 10) { hd = 2; tl = B_OUT[f - 6]; } else on = false; }
      else { hd = 2; if (f < 0) tl = -1; else if (f < 4) tl = B_OUT[f]; else on = false; }
      if (on) { sU.uBand.value.set(b.type, hd, tl, b.seed); any = true; } else { b.type = 0; sU.uBand.value.x = 0; } } else sU.uBand.value.x = 0;
    // 墨はね：1コマで出て 500ms で縮む
    const ik = scr.ink, fi = Math.floor((rt - ik.t0) * 12 + 0.02); if (fi >= 0 && fi < 6) { sU.uInk.value.set(ik.side, [1, 0.96, 0.82, 0.62, 0.4, 0.2][fi], ik.seed, 1); any = true; } else sU.uInk.value.w = 0;
    const ln = scr.line; sU.uLineK.value.set(ln.on ? 1 : 0, ln.w, ln.split, 0); if (ln.on || ln.split > 0) { sU.uLine.value.set(ln.px, ln.py, ln.nx, ln.ny); any = true; }
    sMesh.visible = any;
  }

  // ───────────────────────── 遅らせて呼ぶ（プール） ─────────────────────────
  const LQ = []; for (let i = 0; i < 24; i++) LQ.push({ t: -1, fn: null, a: 0, b: 0, c: 0, d: 0 });
  function later(dly, fn, a, b, c, d) { for (let i = 0; i < LQ.length; i++) { const l = LQ[i]; if (l.t < 0) { l.t = dly; l.fn = fn; l.a = a; l.b = b; l.c = c; l.d = d; return; } } }
  function updateLater(rdt) { for (let i = 0; i < LQ.length; i++) { const l = LQ[i]; if (l.t < 0) continue; l.t -= rdt; if (l.t <= 0) { l.t = -1; const f = l.fn; l.fn = null; try { f(l.a, l.b, l.c, l.d); } catch (e) { console.error('[fx_sprite later]', e); } } } }

  // ───────────────────────── 効果（E02〜E29） ─────────────────────────
  const KF_SPK = [1, 1, 0.7, 0.4], KF_SMOKE = [0.38, 1, 1.08, 0.42], SK_SMOKE = [SH.PUFF, SH.PUFF, SH.PUFFH, SH.DOT], KF_POP = [1, 0.8, 0.5, 0.25], CK_SPARK = [WHT, YEL, PNK, PNK], CK_SPARK2 = [YEL, PNK, PNK, PNK];
  // E02 蹴り出しの煙：雲形4コマ（出る→膨らむ→穴が開く→点）
  function smoke(x, y, z, n, dx, big) {
    const k = kT() * (big || 1); n = Math.round((n || 4) * (tierT() >= 2 ? 2 : 1));
    for (let i = 0; i < n; i++) { const p = q(SH.PUFF, x + (rnd() - 0.5) * 0.5, y + 0.22 + rnd() * 0.25, z + (rnd() - 0.5) * 0.5, (0.75 + rnd() * 0.45) * k, 0.333); p.kf = KF_SMOKE; p.sk = SK_SMOKE; p.c1 = CREAM; p.c2 = SHD; p.vx = (dx || 0) * (1.2 + rnd() * 1.6) + (rnd() - 0.5) * 1.2; p.vy = 0.5 + rnd() * 1.1; p.vz = 0.6 + rnd(); p.drag = 2.2; p.flow = 0.4; p.delay = i * 0.03; p.rot = (rnd() - 0.5) * 0.6; }
  }
  // E03 車輪の火花：速度方向に伸びた菱形。白→信号黄→紅。T2+ は地面で1回跳ねる
  function sparks(x, y, z, n, dx, dy, dz) {
    const k = kT(), T3 = tierT(); n = Math.round(clamp((n || 8) * k, 6, 16));
    for (let i = 0; i < n; i++) { const p = q(SH.DIAMOND, x, y, z, 1, 0.25 + rnd() * 0.09); p.sx = (0.9 + rnd() * 0.8) * k; p.sy = p.sx * 0.3; p.mode = 2; p.ck = CK_SPARK; p.ck2 = CK_SPARK2; p.kf = KF_SPK;
      p.vx = (dx || 0) * 5 + (rnd() - 0.5) * 7; p.vy = (dy || 0) * 5 + 1.5 + rnd() * 4.5; p.vz = (dz || 0) * 5 + (rnd() - 0.5) * 6; p.g = -16; p.bounce = T3 >= 2 ? 1 : 0; p.bias = 0.3; }
  }
  // E08 命中「裂け目」：敵を貫く紡錘（白、墨の縁）を2コマ＋直交する色片4＋小さな星
  const KF_RIFT = [1, 0.82], KF_HOLD2 = [1, 1];
  function rift(x, y, z, ang) {
    const k = kT(); ang = ang === undefined ? (rnd() < 0.5 ? 1 : -1) * (0.2 + rnd() * 0.45) : ang;
    const p = q(SH.SPIN, x, y, z, 1, 0.167); p.sx = 6.2 * k; p.sy = 0.42 * k; p.rot = ang; p.kf = KF_RIFT; p.c1 = WHT; p.c2 = YEL; p.bias = 1.2;
    const s = q(SH.SPIKE4, x, y, z, 2.1 * k, 0.167); s.c1 = YEL; s.c2 = WHT; s.kf = KF_RIFT; s.rs = 0.4; s.bias = 1.0;
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    for (let i = 0; i < 4; i++) { const sg = i < 2 ? 1 : -1, c = q(SH.GLASS, x, y, z, (0.5 + rnd() * 0.3) * k, 0.3); c.c1 = i % 2 ? CYN : PNK; c.c2 = WHT; c.kf = KF_POP; c.rs = (rnd() - 0.5) * 3; c.rot = rnd() * 6.28; c.bias = 1.2;
      const sp = 6 + rnd() * 5, al = (rnd() - 0.5) * 6; c.vx = (cR.x * nx + cU.x * ny) * sg * sp + (cR.x * Math.cos(ang) + cU.x * Math.sin(ang)) * al; c.vy = (cR.y * nx + cU.y * ny) * sg * sp + (cR.y * Math.cos(ang) + cU.y * Math.sin(ang)) * al; c.vz = (cR.z * nx + cU.z * ny) * sg * sp; c.drag = 4; }
  }
  // E09 弾きの火花「キン」：①トゲの星（最大）②22°回して4本トゲ ③輪だけ。字「キ」「ン」の欠片が外へ飛ぶ
  const KF_STAR = [1, 0.74], SK_STAR = [SH.SPIKE, SH.SPIKE4], KF_RING3 = [0.4, 0.75, 1], TK_RING3 = [0.34, 0.16, 0.06], KF_RAYS = [0.8, 1.25], KF_KANJI = [1, 1, 0.85, 0.55];
  function parry(x, y, z, perfect) {
    const T3 = tierT(), k = kT(), big = T3 >= 2 ? 1.6 : 1, sb = T3 >= 2 ? 1.35 : 1;
    if (!perfect) { const ry = q(SH.RAYS, x, y, z, 3.6 * k * big, 0.167); ry.kf = KF_RAYS; ry.c1 = WHT; ry.c2 = WHT; ry.bias = 0.8; ry.rot = rnd() * 6.28; }   // 完璧のときの放射線は衝撃波の側で出す（重ねて人物を隠さない）
    const rg = q(SH.RING, x, y, z, 3.0 * k, 0.25); rg.kf = KF_RING3; rg.tk = TK_RING3; rg.c1 = WHT; rg.c2 = YEL; rg.bias = 0.7;
    const s = q(SH.SPIKE, x, y, z, 2.7 * sb * (perfect ? 1.15 : 1), 0.167); s.c1 = YEL; s.c2 = WHT; s.kf = KF_STAR; s.sk = SK_STAR; s.rs = 0.384; s.rot = rnd() * 6.28; s.bias = 0.9;
    const n = perfect ? 7 : 5 + (T3 >= 2 ? 1 : 0), a0 = rnd() * 6.28;
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832 + (rnd() - 0.5) * 0.5, sp = 7.5 + rnd() * 4, p = q(SH.KANJI + (i % 7), x, y, z, (0.95 + rnd() * 0.25) * k * (big > 1 ? 1.25 : 1), 0.333); p.nv = 1; p.c1 = i % 2 ? ORG : WHT; p.c2 = i % 2 ? YEL : CREAM; p.kf = KF_KANJI; p.rot = (rnd() - 0.5) * 1.2; p.rs = (rnd() - 0.5) * 1.1; p.bias = 1.0;
      const ca = Math.cos(a), sa = Math.sin(a); p.vx = (cR.x * ca + cU.x * sa) * sp; p.vy = (cR.y * ca + cU.y * sa) * sp + 1.2; p.vz = (cR.z * ca + cU.z * sa) * sp; p.drag = 4.5; p.g = -4; }
    if (perfect) shock(x, y, z);
  }
  // E10 完璧な弾きの衝撃波：半径 0.3→2.2→3.8→5.0m を4コマで刻む（出だしが最速）。白→水、内外に墨。放射線16本。路面にも寝た輪。T2+ は1コマ遅れの紅の輪
  const KF_SHOCK = [0.06, 0.44, 0.76, 1], TK_SHOCK = [0.5, 0.16, 0.055, 0.012], CK_SHOCK = [WHT, WHT, CYN, CYN], CK_SHOCK2 = [WHT, CYN, CYN, WHT], KF_RAYS3 = [0.7, 1.05, 1.35], CK_PINK = [PNK, PNK, PNK, PNK];
  function shock(x, y, z, scale) {
    const T3 = tierT(), k = (scale || 1) * (0.9 + 0.1 * kT());
    const r = q(SH.RING, x, y, z, 10 * k, 0.333); r.kf = KF_SHOCK; r.tk = TK_SHOCK; r.ck = CK_SHOCK; r.ck2 = CK_SHOCK2; r.bias = 0.6;
    const ry = q(SH.RAYS, x, y, z, 5.6 * k, 0.25); ry.kf = KF_RAYS3; ry.c1 = WHT; ry.c2 = WHT; ry.bias = 0.7; ry.rot = rnd() * 6.28;
    const g = q(SH.RING, x, 0.04, z, 10 * k, 0.333); g.mode = 1; g.kf = KF_SHOCK; g.tk = TK_SHOCK; g.ck = CK_SHOCK; g.ck2 = CK_SHOCK2;
    if (T3 >= 2) { const pk = q(SH.RING, x, y, z, 10 * k, 0.333); pk.delay = 0.083; pk.kf = KF_SHOCK; pk.tk = TK_SHOCK; pk.c1 = PNK; pk.c2 = PNK; pk.bias = 0.5; }
  }
  // E16 板の破片：木片6（断面は信号黄）＋転がる車輪＋断面の黄の一閃
  const KF_FLASH2 = [1, 0.7], KF_ROLL = [1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.5], CK_WHEEL = [CREAM];
  function chips(x, y, z, side) {
    const k = kT(); const f = q(SH.DIAMOND, x, y + 0.1, z, 1, 0.167); f.sx = 3.6 * k; f.sy = 0.7 * k; f.c1 = YEL; f.c2 = WHT; f.kf = KF_FLASH2; f.rot = (rnd() - 0.5) * 0.5; f.bias = 0.6;
    for (let i = 0; i < 6; i++) { const p = q(SH.CHIP, x, y + 0.1, z, (0.45 + rnd() * 0.3) * k, 0.5 + rnd() * 0.2); p.c1 = WOOD; p.c2 = YEL; p.rot = rnd() * 6.28; p.rs = (rnd() - 0.5) * 2.4; p.vx = (rnd() - 0.5) * 7; p.vy = 3 + rnd() * 4; p.vz = (rnd() - 0.5) * 5; p.g = -13; p.bounce = 1; p.flow = 0.15; p.bias = 0.3; }
    const w = q(SH.RING, x, 0.14, z, 0.3, 0.92); w.thick = 0.6; w.c1 = CREAM; w.c2 = YEL; w.kf = KF_ROLL; w.vx = (side || 1) * 4.5; w.vz = 2.5; w.flow = 0.2;
  }
  // E18 昇段の儀式：斜めの3本帯（FXS）＋後ろから放射する風の筋12本＋路面の輪＋紙吹雪。10秒に1回まで
  const KF_GRING = [0.3, 0.7, 1], TK_GRING = [0.55, 0.3, 0.13], KF_WIND = [1, 0.9, 0.6, 0.3];
  function tierUp(force) {
    const rt = R.time.real; if (!force && rt - st.lastTierFx < 10) return false; st.lastTierFx = rt;
    setBands(); scr.band.type = 1; scr.band.t0 = rt; scr.band.seed = rnd() * 50;
    const hp = alive(R.hero) ? R.hero.root.position : v2.set(0, 0, 0), x = hp.x, y = 1.0, z = hp.z + 0.4, a1 = acc(0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + (rnd() - 0.5) * 0.3, ca = Math.cos(a), sa = Math.sin(a), sp = 13 + rnd() * 7, p = q(SH.STREAK, x + (cR.x * ca + cU.x * sa) * 1.3, y + (cR.y * ca + cU.y * sa) * 1.3, z + (cR.z * ca + cU.z * sa) * 1.3, 1, 0.333);
      p.sx = 3.4 + rnd() * 2; p.sy = 0.85; p.mode = 2; p.c1 = WHT; p.c2 = i % 3 === 0 ? a1 : WHT; p.kf = KF_WIND; p.vx = (cR.x * ca + cU.x * sa) * sp; p.vy = (cR.y * ca + cU.y * sa) * sp; p.vz = (cR.z * ca + cU.z * sa) * sp; p.drag = 1.5; }
    const g = q(SH.RING, x, 0.04, hp.z, 8.5, 0.25); g.mode = 1; g.kf = KF_GRING; g.tk = TK_GRING; g.c1 = WHT; g.c2 = a1;
    heroBoard(v3); smoke(v3.x, 0, v3.z + 0.5, 2, 0, 0.75); burst(x, 1.4, hp.z, 40, [acc(0), acc(1), WHT, YEL], 7, 3.5);
    return true;
  }
  // E19 被弾「墨はね」：画面端に墨3つ（FXS）＋人物のそばに墨の飛沫＋街の彩度を落とす（G.post.sat）＋色収差
  function hurt(side) {
    const rt = R.time.real; if (side === undefined) { v1.set(0, 1, 0); if (alive(R.enemy)) v1.copy(R.enemy.root.position); v1.project(G.camera); side = v1.x >= 0 ? 1 : -1; }
    scr.ink.t0 = rt; scr.ink.side = side; scr.ink.seed = rnd() * 40;
    chest(R.hero, v2); for (let i = 0; i < 3; i++) { const p = q(SH.SPLAT, v2.x - cB.x * 0.6 + (rnd() - 0.5) * 1.3, v2.y + (rnd() - 0.3) * 0.9, v2.z - cB.z * 0.6, (0.9 + rnd() * 0.6) * kT(), 0.25); p.c1 = INK; p.c2 = INK; p.kf = KF_POP; p.rot = rnd() * 6.28; p.delay = i * 0.02; }   // 人物の奥に出す（顔を隠さない）
    if (G.post) { if (isF(G.post, 'sat')) G.post.sat(0.35, 400, 300); if (isF(G.post, 'chroma') && flashMode() !== 'off') G.post.chroma(120); }
  }
  // E21 無風の登場「色抜けの波紋」：無風の足元から寝た輪を3回（12fps で半径を刻む）。前線に補色（橙）の細帯と墨線、内側は白
  const KF_DRAIN = [0.08, 0.2, 0.34, 0.48, 0.62, 0.76, 0.9, 1], TK_DRAIN = [0.5, 0.3, 0.2, 0.14, 0.1, 0.08, 0.06, 0.05];
  function drainRings() { for (let i = 0; i < 3; i++) { const g = q(SH.RING, 0, 0.05, 0, 20, 0.667); g.fol = 3; g.mode = 1; g.delay = i * 0.42; g.kf = KF_DRAIN; g.tk = TK_DRAIN; g.c1 = ORG; g.c2 = PALE; } }
  // E22 跳びの踏み切り：路面の寝た輪＋上向きの線4本
  const KF_UP = [1, 0.85, 0.5];
  function hop() {
    heroBoard(v3); const k = kT(), x = v3.x, z = v3.z - 0.1; const g = q(SH.RING, x, 0.04, z, 3.4 * k, 0.25); g.mode = 1; g.kf = KF_GRING; g.tk = TK_GRING; g.c1 = WHT; g.c2 = CYN;
    for (let i = 0; i < 4; i++) { const p = q(SH.STREAK, x + (i - 1.5) * 0.42 + (rnd() - 0.5) * 0.15, 0.5 + rnd() * 0.3, z + (rnd() - 0.5) * 0.4, 1, 0.25); p.sx = (1.7 + rnd() * 0.8) * k; p.sy = 0.6; p.rot = PI / 2; p.vy = 5 + rnd() * 3; p.c1 = WHT; p.c2 = CYN; p.kf = KF_UP; p.delay = (i % 2) * 0.03; }
  }
  // E23 着地：煙を左右へ2組＋寝た楕円の衝撃
  function land() {
    heroBoard(v3); const k = kT(), x = v3.x, z = v3.z - 0.2; smoke(x - 0.35, 0, z, 2, -1.6, 1.05); smoke(x + 0.35, 0, z, 2, 1.6, 1.05);
    const g = q(SH.RING, x, 0.04, z, 1, 0.25); g.mode = 1; g.sx = 4.6 * k; g.sy = 2.4 * k; g.kf = KF_GRING; g.tk = TK_GRING; g.c1 = WHT; g.c2 = CREAM;
    if (G.rig && isF(G.rig, 'kick') && !(G.rig.shot)) G.rig.kick(0, -0.05, 0);
  }
  // E24 屈み「紙一重」：頭上を白い薄い線が抜け、切れた髪／マフラーの欠片3。low＝足払いを跳び越えたとき（足元を線が抜ける）
  const KF_LINE = [1, 0.6], KF_SCRAP = [1, 1, 1, 0.9, 0.7, 0.4];
  function paperLine(low) {
    const hero = R.hero, sd = enemySide(); if (alive(hero) && isF(hero, 'headPos')) hero.headPos(v2); else v2.set(0, 1.5, 0);
    const y = low ? 0.3 : v2.y + 0.3, p = q(SH.STREAK, v2.x, y, v2.z, 1, 0.167); p.sx = 7.5; p.sy = 0.6; p.mode = 2; p.vx = -sd * 16; p.c1 = WHT; p.c2 = CYN; p.kf = KF_LINE; p.bias = 0.6;
    if (low) return;
    for (let i = 0; i < 3; i++) { const s = q(SH.SCRAP, v2.x + (rnd() - 0.5) * 0.3, y - 0.05, v2.z, 0.7 + rnd() * 0.25, 0.5); s.c1 = i === 1 ? HAIR : YEL; s.c2 = i === 1 ? HAIR : ORG; s.kf = KF_SCRAP; s.rot = rnd() * 6.28; s.rs = (rnd() - 0.5) * 1.6; s.vx = -sd * (1.5 + rnd() * 2.5); s.vy = 1.5 + rnd() * 1.5; s.vz = 0.5 + rnd(); s.g = -5; s.drag = 2; s.flow = 0.1; s.bias = 0.5; }
  }
  // E25 予兆の光「キラッ」：敵の得物に四芒星（白の芯＋珊瑚）を2コマ
  const KF_TELL = [1, 0.62];
  function tell() { if (!alive(R.enemy)) return; const k = kT(), p = q(SH.SPARK, 0, 0, 0, 2.3 * k, 0.167); p.fol = 1; p.c1 = COR; p.c2 = WHT; p.kf = KF_TELL; p.rs = 0.785; p.bias = 0.8; const d = q(SH.SPARK, 0, 0, 0, 1.1 * k, 0.167); d.fol = 1; d.c1 = WHT; d.c2 = WHT; d.rot = 0.785; d.delay = 0.083; d.bias = 0.9; }
  // E29 敵の退場「ドロン」：大きい煙1＋星2
  const KF_DORON = [0.6, 1, 1.12, 1.18, 0.5], SK_DORON = [SH.PUFF, SH.PUFF, SH.PUFFH, SH.PUFFH, SH.DOT], KF_STARF = [1, 1, 0.9, 0.7, 0.45, 0.2];
  function doron(x, y, z) {
    const k = kT(), p = q(SH.PUFF, x, y, z, 3.0 * k, 0.417); p.kf = KF_DORON; p.sk = SK_DORON; p.c1 = CREAM; p.c2 = SHD; p.bias = 0.8; p.flow = 0.2;
    for (let i = 0; i < 2; i++) { const s = q(SH.STAR5, x, y + 0.3, z, 0.8 * k, 0.5); s.c1 = YEL; s.c2 = WHT; s.kf = KF_STARF; s.rs = i ? 0.5 : -0.5; s.vx = (i ? 1 : -1) * (3 + rnd() * 2); s.vy = 4 + rnd() * 2; s.drag = 3; s.bias = 1; }
    smoke(x, y - 0.8, z, 2, 0, 0.9);
  }
  // E14 体幹ブレイク：硝子割れ（120ms のひび → 破片）＋板からの火花＋輪
  function breakFx() {
    if (!alive(R.enemy)) return; chest(R.enemy, v2); const k = kT(), x = v2.x, y = v2.y, z = v2.z; shatter(x, y, z, k);
    later(0.12, (a, b, c) => { const rg = q(SH.RING, a, b, c, 5.2 * kT(), 0.25); rg.kf = KF_RING3; rg.tk = TK_RING3; rg.c1 = WHT; rg.c2 = CYN; rg.bias = 0.5; const s = q(SH.SPIKE4, a, b, c, 2.6 * kT(), 0.167); s.c1 = CYN; s.c2 = WHT; s.kf = KF_STAR; s.rs = 0.4; s.bias = 0.4; sparks(a, 0.15, c, 12, 0, 0.4, 0.3); }, x, y, z);
  }
  // E15 とどめ「擦れ違い」：①一閃線 250ms（FXS、人物はシルエット）②線を境に色の反転 170ms（G.post.split。無ければ FXS の黄）③割れ：破片・紙吹雪・輪
  const fin = { on: false, t0: 0, stage: 0, full: false };
  function finisher(kill) {
    const rt = R.time.real, sd = enemySide(), ln = scr.line; chest(R.hero, v1, 0, 1.1); chest(R.enemy, v2, sd * 1.8, 1.1); v1.lerp(v2, 0.5).project(G.camera);
    ln.px = clamp(v1.x * 0.5 + 0.5, 0.3, 0.7); ln.py = clamp(v1.y * 0.5 + 0.5, 0.35, 0.65); const a = (sd > 0 ? 1 : -1) * 0.42; ln.nx = -Math.sin(a); ln.ny = Math.cos(a); ln.w = 0.011; ln.on = true; ln.split = 0;
    fin.on = true; fin.t0 = rt; fin.stage = 1; fin.kill = kill !== false; fin.full = flashOK();
    if (fin.full) { if (G.post && isF(G.post, 'impactMode')) fin.full = G.post.impactMode('ink', 250) !== false; else if (isF(G, 'impact')) G.impact('ink', 15); }
  }
  function updateFin() {
    if (!fin.on) return; const te = R.time.real - fin.t0, ln = scr.line;
    if (fin.stage === 1 && te >= 0.25) { fin.stage = 2; ln.w = 0.006;
      if (fin.full) { if (G.post && isF(G.post, 'split')) { G.post.split(true, { px: ln.px, py: ln.py, nx: ln.nx, ny: ln.ny, shift: 12 }); fin.post = true; if (isF(G.post, 'impactMode') && G.post.impactMode('split', 170) === false) { G.post.split(false); fin.post = false; } } else { ln.split = 0.86; if (isF(G, 'impact')) G.impact('ink', 10); fin.post = false; } } }
    if (fin.stage === 2 && te >= 0.42) { fin.stage = 3; ln.on = false; ln.split = 0; if (fin.post && G.post && isF(G.post, 'split')) G.post.split(false); fin.post = false;
      const sd = enemySide(); chest(R.enemy, v2, sd * 1.8, 1.1); const x = v2.x, y = v2.y, z = v2.z; chips(x, 0.12, z, sd); shock(x, y, z, 1.1); burst(x, y + 0.2, z, 80, [acc(0), acc(1), acc(2), WHT], 8, 3.5);
      const s = q(SH.SPIKE, x, y, z, 4.2 * kT(), 0.167); s.c1 = YEL; s.c2 = WHT; s.kf = KF_STAR; s.sk = SK_STAR; s.rs = 0.384; s.bias = 0.8; }
    if (fin.stage === 3 && te >= 1.2) fin.on = false;
  }
  // E30 ペンキのワイプ。mode：'in'（塗る）／'out'（塗られた状態から剥がれて次の景色）／'full'（塗って剥がす）
  function wipe(mode, dly) { setBands(); const b = scr.band; b.type = 2; b.mode = mode === 'in' || mode === 'full' ? mode : 'out'; b.t0 = R.time.real + (dly || 0); b.seed = rnd() * 50; }
  // E20 ラウンドクリア：紙吹雪100＋折り鶴12
  function clearFx() { const hp = alive(R.hero) ? R.hero.root.position : v2.set(0, 0, 0); burst(hp.x, 1.7, hp.z - 0.3, 100, [acc(0), acc(1), acc(2), WHT, YEL], 9, 4.5); cranes(12); }

  // ───────────────────────── バス（出来事 → 効果） ─────────────────────────
  function clash(o) { chest(R.hero, v1, 0, 1.1); chest(R.enemy, o, enemySide() * 1.8, 1.1); o.lerp(v1, 0.42); o.y = Math.max(1.05, o.y + 0.12); return o; }
  const safe = (fn) => (d) => { if (!st.ready || OFF) return; try { fn(d || {}); } catch (e) { console.error('[fx_sprite]', e); } };
  function wire() {
    const on = (e, fn) => R.bus.on(e, safe(fn));
    on('juice', () => { st.juiceAt = R.time.real; });
    on('parry', (d) => { clash(v3); const x = v3.x, y = v3.y, z = v3.z; parry(x, y, z, !!d.perfect);
      if (d.perfect && flashOK()) later(0.03, () => { if (G.post && isF(G.post, 'impactMode')) G.post.impactMode('comp', 33); else if (isF(G, 'impact')) G.impact('yellow', 2); }); });   // E11 補色コマ（地が信号黄・人物が墨）33ms
    on('slash', (d) => { if (!d.hit || !alive(R.enemy)) return; chest(R.enemy, v3); rift(v3.x, v3.y, v3.z); });
    on('stagger', () => { if (!alive(R.enemy)) return; const p = R.enemy.root.position; sparks(p.x, 0.12, p.z + 0.3, 9, -enemySide() * 0.3, 0.2, 0.6); smoke(p.x, 0, p.z + 0.5, 2, 0, 0.8); });
    on('break', () => breakFx());
    on('finisher', (d) => finisher(d.kill));
    on('enemy:tell', () => tell());
    on('enemy:down', () => later(0.85, () => { if (!alive(R.enemy)) return; chest(R.enemy, v3); if (Math.abs(v3.z) < 16) doron(v3.x, v3.y, v3.z); }));
    on('duel:start', (d) => { heroBoard(v3); smoke(v3.x, 0, v3.z, 3, 0, 1.1);
      if (d.n > 0) wipe('out', 0.05);
      if (d.kind === 'boss') { st.calmUntil = R.time.real + 2.6; later(0.9, drainRings); } else st.calmUntil = 0;
      later(0.5, () => { if (alive(R.enemy)) { chest(R.enemy, v3); burst(v3.x, v3.y + 0.3, v3.z, 20, themeName() === 'day' ? [PETAL, WHT] : themeName() === 'dusk' ? [ORG, COR] : NEON, 4, 1.5); } }); });
    on('duel:clear', () => clearFx());
    on('playerHit', () => hurt());
    on('dodge', (d) => { if (d.away) { heroBoard(v3); smoke(v3.x, 0, v3.z, 2, enemySide(), 0.9); } else if (d.attack === 'thrust') paperLine(false); else if (d.attack === 'sweep') paperLine(true); });
    on('tier', (d) => { if (d.up) tierUp(false); });
    on('wipe', (d) => wipe(d.mode || d.phase || 'full'));
    on('title', () => { scr.band.type = 0; scr.line.on = false; scr.line.split = 0; fin.on = false; st.boost = 0; });
  }

  // ───────────────────────── 起動と毎コマ ─────────────────────────
  function init() {
    if (st.ready || OFF || !G.scene || !G.camera || !G.UN) return false;
    buildAtlas(); initQ(); initI(); initGlass(); initS(); wire(); st.ready = true;
    if (G.canvas) G.canvas.addEventListener('webglcontextrestored', () => { try { buildAtlas(); } catch (e) { console.error('[fx_sprite atlas]', e); } });   // 文脈を失ったらアトラスを描き直す
    // 既存の集中線（2D の重ね画面）は FXS へ統合する：強さだけ受け取る（?fxsl=0 で元のまま）
    if (isF(G, 'speedLines') && !(R.query && R.query.get('fxsl') === '0')) { S._speedLinesOld = G.speedLines; G.speedLines = (s) => { st.boost = +s || 0; }; S.ownsSpeedLines = true; if (G.rig) G.rig.speedfxOwned = true; }
    return true;
  }
  function update(dt, rdt) {
    if (!st.ready && !init()) return;
    const cam = G.camera, e = cam.matrixWorld.elements; cR.set(e[0], e[1], e[2]); cU.set(e[4], e[5], e[6]); cB.set(e[8], e[9], e[10]);
    const ik = G.UN.uInkC.value; INK[0] = ik.x; INK[1] = ik.y; INK[2] = ik.z;
    const paused = !!(R.state && R.state.paused), sc = clamp(R.time.scale === undefined ? 1 : R.time.scale, 0, 1), dtp = paused ? 0 : rdt * (0.25 + 0.75 * sc);   // ヒットストップ中は効果も 1/4 の速さ（最大のコマが止め絵に残る）
    const speed = (R.cfg.speed || 14) * (R.speedMul === undefined ? 1 : R.speedMul), rt = R.time.real;
    st.calm += ((rt < st.calmUntil ? 1 : 0) - st.calm) * (1 - Math.exp(-rdt * 5));
    // 主人公の跳び：踏み切りと着地を姿勢から拾う（イベントが無いので）
    const h = R.hero; if (alive(h) && R.state && R.state.phase !== 'title') { const air = h.anim === 'ollie' && h.mv && h.mv.position.y > 0.06, was = st.air; if (h.anim === 'ollie' && !st.ol) hop(); st.ol = h.anim === 'ollie'; if (was && !air) land(); st.air = air; } else { st.air = false; st.ol = false; }
    updateLater(paused ? 0 : rdt); updateFin(); updateQ(dtp, speed * dt); updateI(dt, dtp, speed); updateGlass(dtp); updateS(rdt);
    qMesh.material.uniforms.uT12.value = Math.floor(rt * 12); st.frame++;
  }
  // gfx.update の後ろに付く（カメラが決まった後＝板の向きが同じコマで合う）。描画は場面の中の順番（renderOrder）で場面の後・UI の前
  if (isF(G, 'update')) { const orig = G.update; G.update = function (dt, rdt) { orig.call(this, dt, rdt); try { update(dt, rdt); } catch (e) { if (!st.err) { st.err = true; console.error('[fx_sprite update]', e); } } }; }
  Object.assign(S, { init, update, SH, state: st, smoke, sparks, rift, parry, shock, chips, tierUp, hurt, drainRings, hop, land, paperLine, tell, doron, breakFx, shatter, finisher, wipe, clearFx, burst, cranes,
    speedBoost: (s) => { st.boost = +s || 0; }, stats: () => ({ quads: qGeo ? qGeo.instanceCount : 0, quadMax: QN, flyers: IN, screen: !!(sMesh && sMesh.visible), glass: glass.on }), atlas: () => atlasTex, atlasCanvas: () => atlasCv });
})();
