// speed_ui.js：速さが上がる事を分かりやすくする（担当 SP、docs/142）。?spd=0 で前（この表示も、combat.js の段の持ち越し・倍率・風乗りの流れも前へ）。
//   一つの法則で見せる：「速さの段」は主人公の頭上の命のバーの上の、4 つの刻み（右へ上がる階段）。刻みが点いた数＝今の段（0〜4）。
//     次の刻みは、弾き・見切り・斬りで溜まる勢い（R.state.mom）に連れて下から満ちる（原因と結果を同じ場所に置く）。
//   上がる時（とどめで決まり、とどめの画の後に流れが戻り出す拍。combat.js の 'tier:soon' → 0.64 秒後に 'tier'）：
//     音＝昇段の音を段ごとに高く（段 1→4 で 全音・全音・短 3 度上がる＝音の高さの階段）。画＝新しい刻みが西日で大きく点いて縮む、画角が開きカメラが一瞬遅れる（主人公が前へ抜ける）。
//   下がる時（被弾）：落ちた刻みが紅で下へずれて消える、画角が一瞬締まる（音は audio.js の今のこもり）。
//   風乗り：画角を狭めず、開いてカメラを遅らせる（主人公が画の奥へ抜ける）。世界の流れも一瞬速い（combat.js）。
//   描き方：3D の描画は増やさない。#game の上に小さな 2D の canvas を 1 枚置き、毎コマ主人公の頭の上へ動かす（描く回数・三角形 0）。
//   出す時：戦いの間（命のバーと同じ条件）と、段が変わってから 1.6 秒（とどめの後の画でも）。設定「頭上のバー：非表示」では出さない。
//   カメラの足しは sk_speed.js の口（R.sk.ext）で、sk_speed.js が cam.js の後に足す（画面の揺れの設定に従う。「動きを減らす」で 0）。
(() => {
  const R = window.RIDE; if (!R) return;
  const Q = R.query || new URLSearchParams(location.search);
  if (Q.get('spd') === '0') return;
  const SU = R.spdUi = { shown: 0, pop: [], log: [], stat: { frames: 0, drawn: 0 } };
  const PITCH = [1, 1, 1.122, 1.26, 1.498];   // 上がった先の段 → 昇段の音の速さ（=音の高さ）。段 1 を元の高さに
  const C = { ink: '24,17,46', paper: '255,248,238', gold: '255,217,160', beni: '236,91,69', W: 10, G: 3, H: [6, 9, 12, 15], slant: 4, gap: 4, show: 1.6 };
  let tier = 0, momV = 0, holdT = 0, a = 0;
  // ── 出来事 ──
  const imp = [];   // カメラの足し：{ t, fov, lag, up（立ち上がり秒）, dur }
  const kick = (fov, lag, up, dur) => imp.push({ t: 0, fov, lag, up, dur });
  const bus = R.bus;
  const on = () => { if (!R.bus || !R.bus.on) return false;
    R.bus.on('tier', (d) => { if (!d) return; const v = d.value | 0, prev = tier; tier = v;
      if (d.carry) { SU.pop.length = 0; return; }
      holdT = C.show;
      if (d.up) { SU.pop.push({ i: v - 1, t: 0, kind: 'up' }); kick(7, 0.5, 0.1, 0.9); try { if (R.audio && R.audio.play) R.audio.play('tier_up', { rate: PITCH[v] || 1, vary: false, offset: 0.58 }); } catch (e) { /* 無音でも進む */ } }   // 昇段の音：前の逆再生の 0.58 秒を飛ばし、きらーんの山をこの拍に置く。段ごとに高く
      else { SU.pop.push({ i: prev - 1, t: 0, kind: 'down' }); kick(-3, 0, 0.06, 0.45); }
      if (SU.log.length < 100) SU.log.push({ v, up: !!d.up, rt: +(R.time && R.time.real || 0).toFixed(2) }); });
    R.bus.on('skill', (d) => { if (d && d.name === 'kazenori') kick(9, 0.8, 0.08, 0.75); });
    return true; };
  if (!on()) { const iv = setInterval(() => { if (on()) clearInterval(iv); }, 20); }
  // sk_speed.js が毎コマ呼ぶ（cam.js の後）：画角（度）とカメラの遅れ（m）
  const ext = (rdt, md, k) => { let fov = 0, lag = 0;
    for (let i = imp.length - 1; i >= 0; i--) { const p = imp[i]; p.t += rdt; if (p.t >= p.dur) { imp.splice(i, 1); continue; }
      const e = p.t < p.up ? p.t / p.up : Math.pow(1 - (p.t - p.up) / (p.dur - p.up), 2); fov += p.fov * e; lag += p.lag * e; }
    return { fov: fov * k, lag: lag * k }; };
  const hookSk = () => { if (!R.sk) return false; R.sk.ext = ext; return true; };
  if (!hookSk()) { const iv = setInterval(() => { if (hookSk()) clearInterval(iv); }, 50); }
  // ── 刻みの描き ──
  let cv = null, g = null, dpr = 1, T = null, V1 = null, V2 = null;
  const GW = C.W * 4 + C.G * 3 + C.slant + 6, GH = Math.max(...C.H) + 14;
  const ensure = () => { const host = document.getElementById('game'); if (!host) return false;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'spdui'; cv.setAttribute('aria-hidden', 'true'); dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(GW * dpr); cv.height = Math.round(GH * dpr); cv.style.cssText = `position:absolute;left:0;top:0;width:${GW}px;height:${GH}px;pointer-events:none;touch-action:none;opacity:0;will-change:transform`; host.appendChild(cv); g = cv.getContext('2d'); }
    return !!g; };
  const headW = (c, out) => { try { const H = c.vrm && c.vrm.humanoid, n = H && (H.getRawBoneNode('head') || H.getNormalizedBoneNode('head')); if (n) return n.getWorldPosition(out); } catch (e) { /* 下へ */ }
    if (c.head) return c.head(out); return c.root.getWorldPosition(out).add(V2.set(0, 1.5, 0)); };
  const para = (x, y, w, h, s) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + s, y - h); g.lineTo(x + s, y - h); g.closePath(); };   // 右へ傾いた刻み（下の辺が x〜x+w）
  function draw(dt, dr) {
    const L = window.__slice; if (!L || !L.camera || !L.hero) return; T = T || L.THREE; if (!V1) { V1 = new T.Vector3(); V2 = new T.Vector3(); }
    SU.stat.frames++;
    const Cm = R.combat, S = Cm && Cm.sim ? Cm.sim() : null, st = R.state || {}, cam = L.cam, HB = R.hpbar;
    holdT = Math.max(0, holdT - dt); for (let i = SU.pop.length - 1; i >= 0; i--) { SU.pop[i].t += dt; if (SU.pop[i].t > 0.6) SU.pop.splice(i, 1); }
    momV += ((st.mom || 0) - momV) * (1 - Math.exp(-dt / 0.12)); if (typeof st.tier === 'number') tier = st.tier | 0;   // 数は本当の段（R.state.tier）。出来事は動きの合図だけ
    { const cam0 = L.cam, h = L.hero.root; let ok = !!h.visible && !(cam0 && (cam0.cine || cam0.arr)); if (ok) { L.hero.root.updateWorldMatrix(true, false); headW(L.hero, V1); V1.project(L.camera); ok = V1.z < 1 && V1.z > -1 && Math.abs(V1.x) < 0.85 && Math.abs(V1.y) < 0.85; } SU.ok = ok; }   // 段を上げてよい拍か（主人公が画に居て、寄せ・望遠の画でない）
    const fight = !!S && Cm.debug && Cm.debug().mode === 'fight' && (st.phase === 'duel' || st.phase === 'intro') && !(cam && cam.cine) && !((L.FE && L.FE.quietL) > 0.2) && S.mode !== 'defeat';
    const want = (!HB || !HB.on || HB.on()) && !st.paused && !!S && S.mode !== 'defeat' && (fight || holdT > 0);
    a = want ? Math.min(1, a + dt / 0.18) : Math.max(0, a - dt / 0.18);
    if (!dr || !ensure()) return;
    if (a <= 0.01) { if (SU.shown) { cv.style.opacity = '0'; SU.shown = 0; } return; }
    // 置き場：頭の上 0.40m（命のバー）の下
    const camera = L.camera, host = cv.parentNode, cw = host.clientWidth, ch = host.clientHeight; L.hero.root.updateWorldMatrix(true, false); headW(L.hero, V1); V1.y += 0.40 * (L.hero.s || 1); V1.project(camera);
    if (V1.z > 1 || V1.z < -1 || Math.abs(V1.x) > 1.05 || Math.abs(V1.y) > 1.05) { cv.style.opacity = '0'; SU.shown = 0; return; }
    const x = (V1.x + 1) * 0.5 * cw, y = (1 - V1.y) * 0.5 * ch - C.gap - GH;   // 命のバーの上（頭に重ならない）
    cv.style.transform = `translate(${(x - GW / 2).toFixed(1)}px,${y.toFixed(1)}px)`; cv.style.opacity = a.toFixed(3); SU.shown = 1; SU.stat.drawn++;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, GW, GH); g.lineJoin = 'miter';
    const base = GH - 3, x0 = 3, fillK = Math.max(0, Math.min(1, momV / 100));
    for (let i = 0; i < 4; i++) {
      const h = C.H[i], xi = x0 + i * (C.W + C.G), lit = i < tier, p = SU.pop.find((q) => q.i === i);
      let sc = 1, dy = 0, col = C.paper, al = lit ? 0.96 : 0.3;
      if (p && p.kind === 'up') { const u = Math.min(1, p.t / 0.45); sc = 1 + 0.7 * (1 - u) * (1 - u); col = u < 0.6 ? C.gold : C.paper; al = 1; }
      if (p && p.kind === 'down') { const u = Math.min(1, p.t / 0.5); dy = 7 * u * u; col = C.beni; al = 1 - u; }
      g.save(); g.translate(xi + C.W / 2, base); g.scale(sc, sc); g.translate(-(xi + C.W / 2), -base);
      para(xi, base + dy, C.W, h, C.slant); g.lineWidth = 2; g.strokeStyle = `rgba(${C.ink},${(0.8 * Math.max(al, 0.6)).toFixed(3)})`; g.stroke();
      g.fillStyle = `rgba(${col},${al.toFixed(3)})`; g.fill();
      if (!lit && !(p && p.kind === 'down') && i === tier && fillK > 0.01) {   // 次の刻み：勢いで下から満ちる（西日）
        const fh = h * fillK; g.save(); para(xi, base, C.W, h, C.slant); g.clip(); g.fillStyle = `rgba(${C.gold},0.95)`; g.fillRect(xi - 1, base - fh, C.W + C.slant + 2, fh); g.restore(); }
      g.restore();
    }
  }
  SU.ready = () => !!SU.ok; SU.draw = draw; SU.ext = ext; SU.tier = () => tier;
  let err = 0;
  const hook = () => { const L = window.__slice; if (!L || typeof L.tick !== 'function') return false; if (L.tick._spd) return true;
    const t0 = L.tick, t1 = function (rdt, dr = true) { t0.call(this, rdt, dr); try { draw(Math.min(0.1, rdt || 0), dr); } catch (e) { if (++err <= 3) console.error('[spdui]', e); } };
    for (const k of Object.keys(t0)) t1[k] = t0[k]; t1._spd = true; L.tick = t1; return true; };
  if (!hook()) { const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 20); }
})();
