// speed_ui.js：速さが上がる事を分かりやすくする（担当 SP、docs/142）。?spd=0 で前（この表示も、combat.js の段の持ち越し・倍率・風乗りの流れも前へ）。
//   段の差は、走る世界の物で見せる（オーナーの試遊 2026-12-11：画面に重ねた緑の筋は不可）：
//     路面の流れのぼかし：mat.js の uSpdBlur（寄った地面の細かい粒を進む向きへ 4 点でならす）を段に比例。
//     板のしぶき・土ぼこりと舞う落ち葉：sk_speed.js が SU.sway()（0〜1）を読み、量・大きさ・舞い上がる範囲を段で増やす。
//     髪のなびき：chars.js が SU.sway() を読み、主人公の髪の骨の重力を後ろへ強める（揺れの速さの分の位相は積む）。
//     カメラ：戦いの画でも段 4 で画角 +4°・高さ −0.15m（cam.js）。
//   上がる拍（combat.js が SU.ready() を待つ）：主人公が画の中ほどに居るコマで上げる。同じ拍に、カメラが主人公へ寄り（全身が画の高さの約半分まで、3.0m より寄らない）、
//     段の印が点いて一拍光り、昇段の音が段ごとに高く（全音・全音・短 3 度）。寄りと戻りの間は、相手の登場の画へ切り替えない。
//   下がる時（被弾）：印が紅で落ちる、画角が一瞬締まる。風乗り：画角を開きカメラを遅らせる（主人公が画の奥へ抜ける）。
//   段の印：命のバーの左に、前（上）を向く山形が 4 つ並び、点いた数が段。次の山形は勢いで下から満ちる。画の左 16px より外へ出る時だけ右へ押し込む。
//   描き方：印は #game の上の小さな 2D の canvas 1 枚（3D の描く回数・三角形 0）。
(() => {
  const R = window.RIDE; if (!R) return;
  const Q = R.query || new URLSearchParams(location.search);
  if (Q.get('spd') === '0') return;
  const SU = R.spdUi = { shown: 0, pop: [], log: [], stat: { frames: 0, drawn: 0 } };
  const A11Y = Q.get('a11y') !== '0';   // A6：点いた／消えた山形を形でも分ける（?a11y=0 で前）
  const PITCH = [1, 1, 1.122, 1.26, 1.498];   // 上がった先の段 → 昇段の音の速さ（=音の高さ）
  const C = { ink: '24,17,46', paper: '255,248,238', wind: '159,227,168', windHi: '214,250,218', beni: '236,91,69', show: 1.6 };
  let tier = 0, momV = 0, holdT = 0, a = 0, swayV = 0;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  // ── 出来事 ──
  const imp = [];   // カメラの足し：{ t, fov, lag, up（立ち上がり秒）, dur }（lag が負＝寄る）
  const kick = (fov, lag, up, dur) => imp.push({ t: 0, fov, lag, up, dur });
  const on = () => { if (!R.bus || !R.bus.on) return false;
    R.bus.on('tier', (d) => { if (!d) return; const v = d.value | 0, prev = tier;
      if (d.carry) { SU.pop.length = 0; return; }
      holdT = C.show;
      if (d.up) { SU.pop.push({ i: v - 1, t: 0, kind: 'up' });
        imp.push({ t: 0, fov: 0, lag: -7, up: 0.14, dur: 1.15, fit: true });   /* 寄り 0.14 秒・保つ 0.6 秒・戻り 0.41 秒（戻りの後に待たせた登場の画が出られるよう短く） */   /* 画角は加速の層（sk_speed.js の accel）が同じ拍に +10° 前後開くので、ここは −4° で打ち消し気味に */   // 主人公へ寄る（量は毎コマ fitMax で、全身が画に入る所まで）。後ろから風の筋の束が追い越す
        try { if (R.audio && R.audio.play) R.audio.play('tier_up', { rate: PITCH[v] || 1, vary: false, offset: 0.58 }); } catch (e) { /* 無音でも進む */ } }   // 昇段の音：前の逆再生の 0.58 秒を飛ばし、きらーんの山をこの拍に置く
      else { SU.pop.push({ i: prev - 1, t: 0, kind: 'down' }); kick(-3, 0, 0.06, 0.45); }
      tier = v; if (SU.log.length < 100) SU.log.push({ v, up: !!d.up, rt: +(R.time && R.time.real || 0).toFixed(2) }); });
    R.bus.on('skill', (d) => { if (d && d.name === 'kazenori') kick(9, 0.8, 0.08, 0.75); });
    return true; };
  if (!on()) { const iv = setInterval(() => { if (on()) clearInterval(iv); }, 20); }

  // 速さの筋（縁の筋・追い越す束）は、オーナーの試遊で不可（2026-12-11：画の中央へ向かう緑の集中線で、進む向きと合わず、人工物っぽい）。全部外した。
  //   段の差は走る世界の物で見せる：路面の流れ（mat.js の uSpdBlur）、板のしぶき・土ぼこりと舞う落ち葉（sk_speed.js が SU.sway() を読む）、髪（chars.js）、段が上がる拍の寄り
  function pre() {   // sk_speed.js の口から毎コマ（cam.js の後、描く前）
    const L = window.__slice; if (!L) return; const st = R.state || {};
    const ts = clamp(((st.tierSpd || 1) - 1) / 0.92, 0, 1); swayV = ts;
    if (L.U && L.U.uSpdBlur) L.U.uSpdBlur.value = 0.05 * ts;   // 寄った地面の粒を 4 点でならす幅（m）。段 4 で 0.15m の流れ
    const nt = L.night, ru = nt && nt.on && nt.rain && nt.rain.material.uniforms.uRideV;   // 雨の傾き（統括 2026-12-11）：雨粒は主人公との相対の速さで前から斜めに来る。段 1 はほぼ縦、段 4 は大きく寝る（本当の進む向きに沿う）
    if (ru) { const v = (R.roll && R.roll.v) || 0; ru.value += (v * (0.15 + 3.2 * ts) - ru.value) * 0.15; }
  }
  // sk_speed.js が毎コマ呼ぶ（cam.js の後）：画角（度）とカメラの遅れ（m、負＝寄る）。ここで筋も進める
  let dolly = 0;
  const ext = (rdt, md, k) => { try { pre(); } catch (e) { if (!SU.perr) { SU.perr = 1; console.error('[spdui]', e); } }
    let fov = 0, lag = 0, fm = null, mute = 0, fit = 0;
    const Lc = window.__slice && window.__slice.cam, cutNow = !!(Lc && (Lc.arr || Lc.cine)), sim = R.combat && R.combat.sim ? R.combat.sim() : null, vic = !!(sim && sim.mode === 'victory');
    let snap = false;
    for (let i = imp.length - 1; i >= 0; i--) { const p = imp[i]; p.t += rdt;
      if (p.fit && cutNow && p.t > p.up) { imp.splice(i, 1); snap = true; continue; }   // 画が切り替わったら、寄りはその切れ目で外す（戻りの動きを見せない）
      if (p.fit && vic && p.t > p.up + 0.6 && (p.ext = (p.ext || 0) + rdt) < 3.0) p.t = p.up + 0.6;   // 勝ちの画の間は寄りを保つ（勝ちの画のカメラの動きと、寄りの戻りを重ねない。統括 2026-12-11）。戻るのは勝ちの画が終わってから
      if (p.t >= p.dur) { imp.splice(i, 1); continue; }
      const hold = p.fit ? 0.6 : 0, uu = (p.t - p.up - hold) / (p.dur - p.up - hold), e = p.t < p.up ? (p.fit ? p.t / p.up * (p.t / p.up) * (3 - 2 * p.t / p.up) : p.t / p.up) : p.t < p.up + hold ? 1 : p.fit ? 1 - uu * uu * (3 - 2 * uu) : Math.pow(1 - uu, 2);   // 寄りの入りと戻りはなめらかに（戻りの始めで速さが 0 から急に最大になり、カメラが折れた） fov += p.fov * e;   // 寄りは 0.6 秒保ってから戻す
      if (p.fit) { if (p.fm == null || p.t < p.up) { if (fm === null) fm = fitMax(); if (p.t >= p.up) p.fm = fm; } const fmx = p.fm != null ? p.fm : fm; fit = Math.max(fit, Math.min(-p.lag, fmx) * e);   /* 寄る量は寄り切った所で決めて保つ（勝ちの画でカメラが回ると fitMax が毎コマ変わり、寄りが揺れた） */ mute = Math.max(mute, p.t < p.dur * 0.8 ? 1 : (p.dur - p.t) / (p.dur * 0.2)); } else lag += p.lag * e; }
    dolly = snap ? 0 : dolly + ((fit * Math.max(k, 0.5)) - dolly) * (1 - Math.exp(-rdt / 0.12));   // 寄る量をならす（切れ目では 0 へ）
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
    const w = 14, h = 12, th = 4.3, gap = 3, fillK = clamp(momV / 100, 0, 1), by = BY + 7;   // 山形 1 つは高さ 12px・幅 14px（オーナー 2026-12-11「少しだけ小さくても」）
    for (let i = 0; i < 4; i++) { const cx = BX - bw / 2 - 8 - w / 2 - (3 - i) * (w + gap), lit = i < tier, p = SU.pop.find((q) => q.i === i);
      let sc = 1, dy = 0, col = C.wind, al = lit ? 1 : 0.9, glow = 0;   // 消えた山形は暗い藍（明るさの差を大きく）
      if (p && p.kind === 'up') { const u = clamp(p.t / 0.45, 0, 1); sc = 1 + 0.8 * (1 - u) * (1 - u); col = u < 0.5 ? C.windHi : C.wind; al = 1; glow = 1 - u; }
      if (p && p.kind === 'down') { const u = clamp(p.t / 0.5, 0, 1); dy = 8 * u * u; col = C.beni; al = 1 - u; }
      g.save(); g.translate(cx, by - h / 2); g.scale(sc, sc); g.translate(-cx, -(by - h / 2));
      if (glow > 0) { g.shadowColor = `rgba(${C.windHi},${glow.toFixed(3)})`; g.shadowBlur = 14 * glow; }   // 上がった山形が一拍光る
      chev(cx, by + dy, w, h, th); g.lineWidth = 2.5; g.strokeStyle = `rgba(${C.ink},0.9)`; g.stroke();
      if (lit || p || !A11Y) { g.fillStyle = lit || p ? `rgba(${col},${al.toFixed(3)})` : `rgba(${C.ink},0.75)`; g.fill(); }
      else { g.fillStyle = `rgba(${C.ink},0.45)`; g.fill(); chev(cx, by + dy, w, h, th); g.lineWidth = 1.2; g.strokeStyle = `rgba(${C.paper},0.55)`; g.stroke(); }   // A6（docs/132 §30）：消えた山形は「中の抜けた細い縁」＝点いた山形（塗り）と色でなく形で分ける（色覚の型を問わない）
      g.shadowBlur = 0;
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
    const lx = x - bw / 2 - 8 - (4 * 14 + 3 * 3) - 3, dx = lx < 16 ? 16 - lx : 0;   // 山形の左の端（4 つ＋縁）。画の左 16px より外へ出る時だけ、山形を右へ押し込む（画の内に収まる時は前と同じ）
    const dy = dx > 8 ? 20 : 0; SU.stat.edge = [+lx.toFixed(1), +dx.toFixed(1), +x.toFixed(1), +bw.toFixed(1)];   /* 押し込みが命のバーに重なる時は、バーの下へ下ろす */
    cv.style.transform = `translate(${(x - BX + dx).toFixed(1)}px,${(y - BY + dy).toFixed(1)}px)`; cv.style.opacity = a.toFixed(3); SU.shown = 1; SU.stat.drawn++;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, GW, GH); g.lineJoin = 'miter';
    markA(bw, bh);
  }
  SU.holdCut = () => imp.some((q) => q.fit && q.t < q.up + 0.6);   // cam.js：寄りと戻りの間（拍から 1.4 秒）は相手の登場の画へ切り替えない。待たせた切り替わりは、その後の条件で出る
  SU.ready = () => !!SU.ok; SU.sway = () => swayV; SU.draw = draw; SU.ext = ext; SU.tier = () => tier;
  let err = 0;
  const hook = () => { const L = window.__slice; if (!L || typeof L.tick !== 'function') return false; if (L.tick._spd) return true;
    const t0 = L.tick, t1 = function (rdt, dr = true) { t0.call(this, rdt, dr); try { draw(Math.min(0.1, rdt || 0), dr); } catch (e) { if (++err <= 3) console.error('[spdui]', e); } };
    for (const k of Object.keys(t0)) t1[k] = t0[k]; t1._spd = true; L.tick = t1; return true; };
  if (!hook()) { const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 20); }
})();
