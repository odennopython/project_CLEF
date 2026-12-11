// speed_ui.js：速さが上がる事を分かりやすくする（担当 SP、docs/142）。?spd=0 で前（この表示も、combat.js の段の持ち越し・倍率・風乗りの流れも前へ）。
//   主役は世界の側（止めた 1 枚で段 0 と段 4 が見分けられる事。統括の判定 2026-12-10）：
//     速さの筋：路面の側（主人公から横へ 1.8〜4m・高さ 0〜1.6m）だけに、風の粒の流れを細く短い筋で描く。世界に置いた粒なので、主人公が追い越して後ろへ流れる。
//       段で本数（0・6・12・20・30）と長さ（流速×0.06×(1＋0.35×段)）が増える。生まれて 0.15 秒で濃くなり、カメラの 3m 内と相手の 1.6m 内では消える（刃・接点・体に纏わない）。
//       残らない（流れ去る）。色は若竹の緑（#9fe3a8。白＝弾き・金＝とどめ・琥珀＝主人公の剣筋・藍紫＝相手・属性の色から離す。統括の可）。
//     路面の流れのぼかし：mat.js の uSpdBlur（寄った地面の細かい粒を進む向きへ 4 点でならす）を段に比例。
//     髪のなびき：chars.js が SU.sway()（0〜1）を読み、主人公の髪の骨の重力を後ろへ強める。
//     カメラ：画角は段ごとに +2°（present.js）、高さは段で下がる（cam.js、前から）。
//   上がる拍（combat.js が SU.ready() を待つ）：主人公が画の中ほどに居るコマで上げる。同じ拍に、カメラが主人公へ寄り（最大 2.2m）画角が開く、
//     後ろから風の筋の束（12 本）が主人公の横 0.8〜1.6m を 0.3 秒で追い越して抜ける、段の印が点く、昇段の音が段ごとに高く（全音・全音・短 3 度）。
//   下がる時（被弾）：印が紅で落ちる、画角が一瞬締まる、筋が減る（段に従う）。風乗り：画角を開きカメラを遅らせる（主人公が画の奥へ抜ける）。
//   段の印（統括の決定：山形）：命のバーの左に、前（上）を向く山形が 4 つ並び、点いた数が段。次の山形は勢いで下から満ちる。
//   描き方：筋は 1 回の描画（三角形 最大 96）。印は #game の上の小さな 2D の canvas 1 枚（3D の描く回数・三角形 0）。
(() => {
  const R = window.RIDE; if (!R) return;
  const Q = R.query || new URLSearchParams(location.search);
  if (Q.get('spd') === '0') return;
  const SU = R.spdUi = { shown: 0, pop: [], log: [], stat: { frames: 0, drawn: 0, streaks: 0 } };
  const rainSt = () => !!(R.stages && R.stages.n === 4);
  const nightSt = () => !!(R.stages && (R.stages.n === 4 || R.stages.n === 7));   // 夜のステージ：筋を明るく、段 1・2 の本数を増やす（統括：雨の夜に溶けた）
  const NSN = [0, 32, 36, 38, 40];   // S4（雨の夜）：雨の筋と混ざらないよう、短く太い形に（統括 ②）
  const PITCH = [1, 1, 1.122, 1.26, 1.498];   // 上がった先の段 → 昇段の音の速さ（=音の高さ）
  const C = { ink: '24,17,46', paper: '255,248,238', wind: '159,227,168', windHi: '214,250,218', beni: '236,91,69', show: 1.6 };
  const NS = [0, 22, 28, 34, 40];   // 段 1 から目に入る量（統括 ④）。段 4 は上限   // 段ごとの筋の本数
  let tier = 0, momV = 0, holdT = 0, a = 0, swayV = 0, quietT = 0, quietK = 1;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  // ── 出来事 ──
  const imp = [];   // カメラの足し：{ t, fov, lag, up（立ち上がり秒）, dur }（lag が負＝寄る）
  const kick = (fov, lag, up, dur) => imp.push({ t: 0, fov, lag, up, dur });
  let burstN = 0;   // 上がる拍の追い越す束（次の pre で生む）
  const on = () => { if (!R.bus || !R.bus.on) return false;
    R.bus.on('tier', (d) => { if (!d) return; const v = d.value | 0, prev = tier;
      if (d.carry) { SU.pop.length = 0; return; }
      holdT = C.show;
      if (d.up) { SU.pop.push({ i: v - 1, t: 0, kind: 'up' });
        imp.push({ t: 0, fov: 0, lag: -7, up: 0.14, dur: 1.15, fit: true });   /* 寄り 0.14 秒・保つ 0.6 秒・戻り 0.41 秒（戻りの後に待たせた登場の画が出られるよう短く） */   /* 画角は加速の層（sk_speed.js の accel）が同じ拍に +10° 前後開くので、ここは −4° で打ち消し気味に */ burstN = 16;   // 主人公へ寄る（量は毎コマ fitMax で、全身が画に入る所まで）。後ろから風の筋の束が追い越す
        try { if (R.audio && R.audio.play) R.audio.play('tier_up', { rate: PITCH[v] || 1, vary: false, offset: 0.58 }); } catch (e) { /* 無音でも進む */ } }   // 昇段の音：前の逆再生の 0.58 秒を飛ばし、きらーんの山をこの拍に置く
      else { SU.pop.push({ i: prev - 1, t: 0, kind: 'down' }); kick(-3, 0, 0.06, 0.45); }
      tier = v; if (SU.log.length < 100) SU.log.push({ v, up: !!d.up, rt: +(R.time && R.time.real || 0).toFixed(2) }); });
    R.bus.on('k', (e) => { if (e && /^(cut|issen|kuzushi|iaigiri|parry|perfect|hit|deflected)$/.test(e.type)) quietT = 0.6; });   // 斬り・弾きなどの後の 0.6 秒は縁の筋を薄く（刃の光が主役。隠れ率の線を越えている所へ足さない。統括）
    R.bus.on('skill', (d) => { if (d && d.name === 'kazenori') kick(9, 0.8, 0.08, 0.75); });
    return true; };
  if (!on()) { const iv = setInterval(() => { if (on()) clearInterval(iv); }, 20); }

  // ── 速さの筋（世界に置いた風の粒。1 回の描画）──
  const NMAX = 60;
  const P = []; for (let i = 0; i < NMAX; i++) P.push({ on: false, x: 0, y: 0, z: 0, len: 0, dz: 1, vz: 0, age: 0, life: 9, a: 0, burst: false });
  let mesh = null, pos = null, aA = null, gvis = 0, sd = 7741;
  const rnd = (lo, hi) => lo + ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296) * (hi - lo);   // 自前の乱数（撮り直しで同じ画）
  const build = (L) => { const T = L.THREE, g = new T.BufferGeometry(); pos = new Float32Array(NMAX * 4 * 3); aA = new Float32Array(NMAX * 4 * 2); const idx = [];
    for (let i = 0; i < NMAX; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aA', new T.BufferAttribute(aA, 2));
    const m = new T.ShaderMaterial({ uniforms: { uCol: { value: new T.Color('#9fe3a8') } }, transparent: true, depthWrite: false, side: T.DoubleSide,   // 幅の向きはカメラから決めるので、表裏は問わない
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,   // 画面の alpha は書かない（後処理の空の抜けを壊さない）
      vertexShader: 'attribute vec2 aA; varying vec2 vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uCol; varying vec2 vA; void main(){ float a = vA.x * (1.0 - vA.y * vA.y); if (a < 0.004) discard; gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.45 * vA.x), a); }' });   // x＝濃さ（頭 1→尾 0）、y＝幅の中の位置 −1〜1（縁を柔らかく）
    mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 15; mesh.name = 'spd_streaks'; L.scene.add(mesh); };
  let V3 = null, V4 = null, V5 = null, V6 = null, V7 = null;
  function pre(rdt) {   // sk_speed.js の口から毎コマ（cam.js の後、描く前）
    const L = window.__slice; if (!L || !L.scene || !L.hero || !L.camera) return; if (!mesh) build(L); const T = L.THREE; if (!V3) { V3 = new T.Vector3(); V4 = new T.Vector3(); V5 = new T.Vector3(); V6 = new T.Vector3(); V7 = new T.Vector3(); }
    const st = R.state || {}, cam = L.cam, S = R.combat && R.combat.sim ? R.combat.sim() : null;
    const ts = clamp(((st.tierSpd || 1) - 1) / 0.92, 0, 1); swayV = ts;
    if (L.U && L.U.uSpdBlur) L.U.uSpdBlur.value = 0.04 * ts;   // 寄った地面の粒を 4 点でならす幅（m）。段 4 で 0.12m の流れ
    const live = !!S && (st.phase === 'duel' || st.phase === 'intro') && !st.paused && !(cam && cam.cine) && S.mode !== 'defeat';
    gvis = live ? Math.min(1, gvis + rdt / 0.3) : Math.max(0, gvis - rdt / 0.15);
    quietT = Math.max(0, quietT - rdt); quietK = quietT > 0 ? Math.max(0.2, quietK - rdt / 0.05) : Math.min(1, quietK + rdt / 0.2);   // 0.05 秒で 0.2 へ、明けて 0.2 秒で戻す
    const v = R.roll && isFinite(R.roll.v) ? R.roll.v : 0, hp = L.hero.root.getWorldPosition(V3), cp = L.camera.getWorldPosition(V4);
    const en = L.enemy && L.enemy.root && L.enemy.root.visible ? L.enemy.root.getWorldPosition(V5) : null;
    const NIGHT = nightSt(); mesh.material.uniforms.uCol.value.set(NIGHT ? '#c6f7cf' : '#9fe3a8'); const want = live ? (NIGHT ? NSN : NS)[clamp(tier, 0, 4)] : 0; let n = 0; for (const p of P) if (p.on && !p.burst) n++;
    // 縁の速さの筋：カメラの座標で持つ（画の縁の帯に必ず居る）。奥 9〜15m の画の縁（x＝±0.55〜0.9、y＝−0.95〜0.55）に生まれ、流速で手前へ来て縁の外へ抜ける＝消点から外へ流れる筋。
    //   世界に置くと、縦の画では横の画角が狭く、主人公の速さですぐ画の外へ出て、段 4 でも 1〜2 本しか写らなかった
    const tY = Math.tan(L.camera.fov * Math.PI / 360), tX = tY * L.camera.aspect;
    const fwd = L.camera.getWorldDirection(V7);
    for (let k = 0; k < 4 && n < want; k++) { const p = P.find((q) => !q.on); if (!p) break; const sg = rnd(0, 1) < 0.5 ? -1 : 1, nx0 = sg * rnd(0.55, 0.9), ny0 = rnd(0, 1) < 0.7 ? rnd(-0.95, -0.2) : rnd(-0.2, 0.5);
      // 地面より下へ入らない奥行き：その画素の視線が、路面から 0.05〜0.6m の高さを通る所（画の下の方は路面が近い）
      const dir = V5.set(nx0, ny0, 0.5).unproject(L.camera).sub(cp).normalize(); let cz = rnd(9, 15);
      if (dir.y < -0.01) { const t = (0.05 + rnd(0, 0.55) - cp.y) / dir.y; if (t > 3 && t < 16) cz = t * dir.dot(fwd); else if (t <= 3) continue; }
      Object.assign(p, { on: true, burst: false, cx: nx0 * cz * tX, cy: ny0 * cz * tY, cz, age: 0, life: 9 }); n++; }
    // 追い越す束（世界）：主人公の後ろ 3〜5m から前へ、横 0.8〜1.6m を 0.3 秒で抜ける
    for (; burstN > 0; burstN--) { const p = P.find((q) => !q.on); if (!p) { burstN = 0; break; } const sg = burstN % 2 ? -1 : 1;
      Object.assign(p, { on: true, burst: true, x: hp.x + sg * rnd(0.8, 1.6), y: rnd(0.15, 1.7), z: hp.z + rnd(3, 5), age: -rnd(0, 0.06), life: 0.34, vz: -(v + rnd(22, 30)) }); }
    // 進める・描く
    L.camera.updateMatrixWorld(); let i = 0, shown = 0;
    // 人物の画の箱（足元〜頭の上 0.5m、横は ±0.6m）：筋はここへ入れない（体と刃に纏わせない。FX の注意）
    const boxes = []; for (const c of [L.hero, L.enemy]) { if (!c || !c.root || !c.root.visible) continue; const r0 = c.root.getWorldPosition(V3).clone(); const a0 = r0.clone().project(L.camera), a1 = r0.add(V5.set(0, 2.1 * (c.s || 1), 0)).project(L.camera);
      if (a0.z > 1 || a1.z > 1) continue; const hw = Math.abs(a1.y - a0.y) * 0.4 / L.camera.aspect * 0.5;   /* 横の半幅：背丈の画の高さ × 0.4m/2.1m の比を画の縦横比で直した程度（余裕を見て） */ boxes.push([Math.min(a0.x, a1.x) - hw - 0.06, Math.max(a0.x, a1.x) + hw + 0.06, Math.min(a0.y, a1.y) - 0.05, Math.max(a0.y, a1.y) + 0.05]); }
    const inBox = (x, y) => { for (const q of boxes) if (x > q[0] && x < q[1] && y > q[2] && y < q[3]) return true; return false; };
    const put = (b, c, q, ax, ay) => { pos[(b + c) * 3] = q.x; pos[(b + c) * 3 + 1] = q.y; pos[(b + c) * 3 + 2] = q.z; aA[(b + c) * 2] = ax; aA[(b + c) * 2 + 1] = ay; };
    const hide = (b) => { for (let c = 0; c < 4; c++) { aA[(b + c) * 2] = 0; pos[(b + c) * 3 + 1] = -99; } };
    for (const p of P) { const b = i * 4; i++;
      if (!p.on) { hide(b); continue; }
      p.age += rdt;
      if (p.burst) {
        p.z += p.vz * rdt; if (p.age > p.life) { p.on = false; hide(b); continue; }
        const len = 1.8, al = 1.0 * clamp(p.age / 0.05, 0, 1) * clamp((p.life - p.age) / 0.12, 0, 1) * clamp((Math.hypot(p.x - cp.x, p.y - cp.y, p.z - cp.z) - 3.5) / 2, 0, 1) * gvis;
        const vx = cp.x - p.x, vy = cp.y - p.y; let wx = vy, wy = -vx; const wl = Math.hypot(wx, wy) || 1; const bw = 0.03 * clamp(Math.hypot(p.x - cp.x, p.y - cp.y, p.z - cp.z) / 5, 0.6, 1.6); wx = wx / wl * bw; wy = wy / wl * bw;   // 筋の向き（z）とカメラへの向きに直交
        put(b, 0, V6.set(p.x - wx, p.y - wy, p.z), al, -1); put(b, 1, V6.set(p.x + wx, p.y + wy, p.z), al, 1); put(b, 2, V6.set(p.x - wx, p.y - wy, p.z + len), 0, -1); put(b, 3, V6.set(p.x + wx, p.y + wy, p.z + len), 0, 1);
        if (al > 0.01) shown++; continue; }
      p.cz -= v * rdt; const nx = p.cx / (p.cz * tX), ny = p.cy / (p.cz * tY);
      if (p.cz < 2.2 || Math.abs(nx) > 1.15 || Math.abs(ny) > 1.15 || (want < n && Math.abs(nx) > 0.95)) { p.on = false; n--; hide(b); continue; }   // 手前・画の外へ抜けた。減らす時は縁を出かかった物から
      const RAIN = rainSt(), len = RAIN ? clamp(v * 0.06 * (1 + 0.15 * tier), 0.5, 1.1) : clamp(v * 0.11 * (1 + 0.3 * tier), 0.6, 4), fx2 = p.cx / ((p.cz + len) * tX), fy2 = p.cy / ((p.cz + len) * tY);
      if (inBox(nx, ny) || inBox(fx2, fy2) || inBox((nx + fx2) / 2, (ny + fy2) / 2)) { p.on = false; n--; hide(b); continue; }   // 人物の箱に掛かったら消す
      const al = (tier <= 2 && nightSt() ? 1 : tier <= 1 ? 0.9 : 0.75) * clamp(p.age / 0.12, 0, 1) * clamp((p.cz - 2.2) / 1.5, 0, 1) * clamp((Math.abs(nx) - 0.45) / 0.1, 0, 1) * gvis * quietK;   // 画の中ほど（|x|<0.45＝二人・刃・接点）には入れない
      const rl = Math.hypot(p.cx, p.cy) || 1, w = (RAIN ? 0.045 : 0.024) * clamp(p.cz / 6, 0.7, 2), ux = p.cy / rl * w, uy = -p.cx / rl * w;   // 幅：消点から外への向きに直交
      put(b, 0, L.camera.localToWorld(V6.set(p.cx - ux, p.cy - uy, -p.cz)), al, -1); put(b, 1, L.camera.localToWorld(V6.set(p.cx + ux, p.cy + uy, -p.cz)), al, 1);
      put(b, 2, L.camera.localToWorld(V6.set(p.cx - ux, p.cy - uy, -(p.cz + len))), 0, -1); put(b, 3, L.camera.localToWorld(V6.set(p.cx + ux, p.cy + uy, -(p.cz + len))), 0, 1);
      if (al > 0.01) shown++; }
    mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.aA.needsUpdate = true; mesh.visible = shown > 0; SU.stat.streaks = shown;
  }
  // sk_speed.js が毎コマ呼ぶ（cam.js の後）：画角（度）とカメラの遅れ（m、負＝寄る）。ここで筋も進める
  let dolly = 0;
  const ext = (rdt, md, k) => { try { pre(rdt); } catch (e) { if (!SU.perr) { SU.perr = 1; console.error('[spdui]', e); } }
    let fov = 0, lag = 0, fm = null, mute = 0, fit = 0;
    for (let i = imp.length - 1; i >= 0; i--) { const p = imp[i]; p.t += rdt; if (p.t >= p.dur) { imp.splice(i, 1); continue; }
      const hold = p.fit ? 0.6 : 0, e = p.t < p.up ? p.t / p.up : p.t < p.up + hold ? 1 : Math.pow(1 - (p.t - p.up - hold) / (p.dur - p.up - hold), 2); fov += p.fov * e;   // 寄りは 0.6 秒保ってから戻す
      if (p.fit) { if (fm === null) fm = fitMax(); fit = Math.max(fit, Math.min(-p.lag, fm) * e); mute = Math.max(mute, p.t < p.dur * 0.8 ? 1 : (p.dur - p.t) / (p.dur * 0.2)); } else lag += p.lag * e; }
    dolly += ((fit * Math.max(k, 0.5)) - dolly) * (1 - Math.exp(-rdt / 0.12));   // 寄る量をならす
    let off = null; const L = window.__slice; if (dolly > 0.01 && L && L.camera && L.hero) { const T = L.THREE, cp = L.camera.getWorldPosition(new T.Vector3()), hc = L.hero.root.getWorldPosition(new T.Vector3()); hc.y += 0.9 * (L.hero.s || 1); const u = hc.sub(cp).normalize().multiplyScalar(dolly); off = [u.x, u.y, u.z]; }
    return { fov: fov * k, lag: lag * k, mute, off }; };   // 寄り（負）は「動きを減らす」でも半分は残す（主人公を大きく見せる画なので）
  // 寄ってよい量（m）：cam.js が置いたままのカメラ（この口は寄りを足す前に呼ばれる）で、主人公の足元〜頭の画の高さ hN から、全身が画の高さの 37%（hN 0.75）になる距離まで。
  //   3.5m より近くへは寄らない。主人公が画の横の端に寄っている時は寄りを弱める（視線の向きへ寄ると端の物は外へ逃げ、頭や足が切れた）
  const _f0 = { a: null, b: null };
  function fitMax() { const L = window.__slice; if (!L || !L.camera || !L.hero || (L.cam && L.cam.arr)) return 0;   /* 相手の登場の望遠では寄らない（主人公が手前に大きく、寄ると頭が切れた） */ const T = L.THREE; _f0.a = _f0.a || new T.Vector3(); _f0.b = _f0.b || new T.Vector3();
    const r = L.hero.root, s = L.hero.s || 1; r.getWorldPosition(_f0.a); _f0.b.copy(_f0.a).y += 1.75 * s; const cp = L.camera.getWorldPosition(new T.Vector3()), d = cp.distanceTo(_f0.a.clone().add(_f0.b).multiplyScalar(0.5));
    _f0.a.project(L.camera); _f0.b.project(L.camera); if (_f0.a.z > 1 || _f0.b.z > 1) return 0;
    const hN = _f0.b.y - _f0.a.y, cx = Math.abs((_f0.a.x + _f0.b.x) / 2); if (!(hN > 0.05)) return 0;
    const d2 = Math.max(3.0, d * hN / 1.0);   /* 3.0m より寄らない（統括） */   /* 全身が画の高さの 50%（hN 1.0）。統括の目安 */ SU.fit = { d: +d.toFixed(2), hN: +hN.toFixed(3), cx: +cx.toFixed(3) };
    return Math.max(0, d - d2) * clamp((0.6 - cx) / 0.25, 0, 1); }
  const hookSk = () => { if (!R.sk) return false; R.sk.ext = ext; return true; };
  if (!hookSk()) { const iv = setInterval(() => { if (hookSk()) clearInterval(iv); }, 50); }

  // ── 段の印（2D）──
  let cv = null, g = null, dpr = 1, T = null, V1 = null, V2 = null;
  const GW = 280, GH = 48, BX = 140, BY = 28;   /* 案a の山形 4 つがバーの左に収まる幅（150 では一番左が外へ切れた） */   // canvas の中の命のバーの中心
  const ensure = () => { const host = document.getElementById('game'); if (!host) return false;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'spdui'; cv.setAttribute('aria-hidden', 'true'); dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(GW * dpr); cv.height = Math.round(GH * dpr); cv.style.cssText = `position:absolute;left:0;top:0;width:${GW}px;height:${GH}px;pointer-events:none;touch-action:none;opacity:0;will-change:transform`; host.appendChild(cv); g = cv.getContext('2d'); }
    return !!g; };
  const headW = (c, out) => { try { const H = c.vrm && c.vrm.humanoid, n = H && (H.getRawBoneNode('head') || H.getNormalizedBoneNode('head')); if (n) return n.getWorldPosition(out); } catch (e) { /* 下へ */ }
    if (c.head) return c.head(out); return c.root.getWorldPosition(out).add(V2.set(0, 1.5, 0)); };
  const chev = (cx, by, w, h, th) => { g.beginPath(); g.moveTo(cx - w / 2, by); g.lineTo(cx, by - h); g.lineTo(cx + w / 2, by); g.lineTo(cx + w / 2 - th, by); g.lineTo(cx, by - h + th * 1.5); g.lineTo(cx - w / 2 + th, by); g.closePath(); };   // 上を向く山形（太さ th）
  function markA(bw, bh) {   // 命のバーの左に 4 つの山形。右（バーに近い方）から点く
    const w = 17, h = 14, th = 5, gap = 3.5, fillK = clamp(momV / 100, 0, 1), by = BY + 7;   // 山形 1 つの高さ 14px（統括 ③：10px 以上）
    for (let i = 0; i < 4; i++) { const cx = BX - bw / 2 - 8 - w / 2 - (3 - i) * (w + gap), lit = i < tier, p = SU.pop.find((q) => q.i === i);
      let sc = 1, dy = 0, col = C.wind, al = lit ? 1 : 0.9, glow = 0;   // 消えた山形は暗い藍（明るさの差を大きく）
      if (p && p.kind === 'up') { const u = clamp(p.t / 0.45, 0, 1); sc = 1 + 0.8 * (1 - u) * (1 - u); col = u < 0.5 ? C.windHi : C.wind; al = 1; glow = 1 - u; }
      if (p && p.kind === 'down') { const u = clamp(p.t / 0.5, 0, 1); dy = 8 * u * u; col = C.beni; al = 1 - u; }
      g.save(); g.translate(cx, by - h / 2); g.scale(sc, sc); g.translate(-cx, -(by - h / 2));
      if (glow > 0) { g.shadowColor = `rgba(${C.windHi},${glow.toFixed(3)})`; g.shadowBlur = 14 * glow; }   // 上がった山形が一拍光る
      chev(cx, by + dy, w, h, th); g.lineWidth = 2.5; g.strokeStyle = `rgba(${C.ink},0.9)`; g.stroke(); g.fillStyle = lit || p ? `rgba(${col},${al.toFixed(3)})` : `rgba(${C.ink},0.75)`; g.fill(); g.shadowBlur = 0;
      if (!lit && !p && i === tier && fillK > 0.01) { g.save(); chev(cx, by, w, h, th); g.clip(); g.fillStyle = `rgba(${C.wind},0.95)`; g.fillRect(cx - w / 2 - 1, by - h * fillK, w + 2, h * fillK); g.restore(); }   // 次の山形：勢いで下から満ちる
      g.restore(); } }
  function draw(dt, dr) {
    const L = window.__slice; if (!L || !L.camera || !L.hero) return; T = T || L.THREE; if (!V1) { V1 = new T.Vector3(); V2 = new T.Vector3(); }
    SU.stat.frames++;
    { const h = L.hero.root; h.getWorldPosition(V1); V2.copy(V1); V2.y += 1.75 * (L.hero.s || 1); V1.project(L.camera); V2.project(L.camera); SU.hsz = V1.z < 1 && V2.z < 1 ? +((V2.y - V1.y) / 2).toFixed(3) : 0; }   // 測り：主人公の足元〜頭の画の高さの割合（描いた後のカメラ）
    const Cm = R.combat, S = Cm && Cm.sim ? Cm.sim() : null, st = R.state || {}, cam = L.cam, HB = R.hpbar;
    holdT = Math.max(0, holdT - dt); for (let i = SU.pop.length - 1; i >= 0; i--) { SU.pop[i].t += dt; if (SU.pop[i].t > 0.6) SU.pop.splice(i, 1); }
    momV += ((st.mom || 0) - momV) * (1 - Math.exp(-dt / 0.12)); if (typeof st.tier === 'number') tier = st.tier | 0;   // 数は本当の段（R.state.tier）。出来事は動きの合図だけ
    { const h = L.hero.root; let ok = !!h.visible && !(cam && cam.cine);   /* 相手の登場の望遠（cam.arr）でも、主人公が手前に大きく居れば上げてよい */ if (ok) { h.updateWorldMatrix(true, false); headW(L.hero, V1); V1.project(L.camera); ok = V1.z < 1 && V1.z > -1 && Math.abs(V1.x) < 0.5 && V1.y > -0.7 && V1.y < 0.45; } SU.ok = ok; }   // 大きさは問わない（上がる拍の寄りが fitMax で全身の入る所まで寄せる）   // 段を上げてよい拍か（主人公が画の中ほどに居て、寄せ・望遠の画でない）
    const fight = !!S && Cm.debug && Cm.debug().mode === 'fight' && (st.phase === 'duel' || st.phase === 'intro') && !(cam && cam.cine) && !((L.FE && L.FE.quietL) > 0.2) && S.mode !== 'defeat';
    const want = (!HB || !HB.on || HB.on()) && !st.paused && !!S && S.mode !== 'defeat' && (fight || holdT > 0);
    a = want ? Math.min(1, a + dt / 0.18) : Math.max(0, a - dt / 0.18);
    if (!dr || !ensure()) return;
    if (a <= 0.01) { if (SU.shown) { cv.style.opacity = '0'; SU.shown = 0; } return; }
    // 置き場：命のバー（hpbar.js が描いた主人公のバー）に合わせる。描かれていない時は頭の上 0.40m へ投影
    const host = cv.parentNode, cw = host.clientWidth, ch = host.clientHeight, hb = HB && HB.list && HB.list.find((q) => q.role === 'hero');
    let x, y, bw, bh = 4;
    if (hb) { x = hb.x; y = hb.y; bw = hb.w; } else { L.hero.root.updateWorldMatrix(true, false); headW(L.hero, V1); V1.y += 0.40 * (L.hero.s || 1); V1.project(L.camera);
      if (V1.z > 1 || V1.z < -1 || Math.abs(V1.x) > 1.05 || Math.abs(V1.y) > 1.05) { cv.style.opacity = '0'; SU.shown = 0; return; }
      x = (V1.x + 1) * 0.5 * cw; y = (1 - V1.y) * 0.5 * ch; bw = 56; }
    const lx = x - bw / 2 - 8 - (4 * 17 + 3 * 3.5) - 3, dx = lx < 16 ? 16 - lx : 0;   // 山形の左の端（4 つ＋縁）。画の左 16px より外へ出る時だけ、山形を右へ押し込む（画の内に収まる時は前と同じ）
    const dy = dx > 8 ? 20 : 0; SU.stat.edge = [+lx.toFixed(1), +dx.toFixed(1), +x.toFixed(1), +bw.toFixed(1)];   /* 押し込みが命のバーに重なる時は、バーの下へ下ろす */
    cv.style.transform = `translate(${(x - BX + dx).toFixed(1)}px,${(y - BY + dy).toFixed(1)}px)`; cv.style.opacity = a.toFixed(3); SU.shown = 1; SU.stat.drawn++;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, GW, GH); g.lineJoin = 'miter';
    markA(bw, bh);
  }
  SU.holdCut = () => imp.some((q) => q.fit);   // cam.js：寄りと戻りの間（拍から 1.4 秒）は相手の登場の画へ切り替えない。待たせた切り替わりは、その後の条件で出る
  SU.ready = () => !!SU.ok; SU.sway = () => swayV; SU.draw = draw; SU.ext = ext; SU.tier = () => tier;
  let err = 0;
  const hook = () => { const L = window.__slice; if (!L || typeof L.tick !== 'function') return false; if (L.tick._spd) return true;
    const t0 = L.tick, t1 = function (rdt, dr = true) { t0.call(this, rdt, dr); try { draw(Math.min(0.1, rdt || 0), dr); } catch (e) { if (++err <= 3) console.error('[spdui]', e); } };
    for (const k of Object.keys(t0)) t1[k] = t0[k]; t1._spd = true; L.tick = t1; return true; };
  if (!hook()) { const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 20); }
})();
