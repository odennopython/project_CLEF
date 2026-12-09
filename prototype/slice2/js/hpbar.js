// hpbar.js：頭上の HP バー（オーナーの指示「主人公についても敵についても HP バーを導入しよう。小型の敵、および主人公の真上に出る感じ」。docs/01 2026-12-08、docs/102）
//   「遊ぶ画面に HUD を出さない」の撤回（docs/01 2026-12-08）の後の最初の HUD。数字は出さない（細い線だけ）。体と武器のひび（signs.js・shade.js の USE_CRK）は残す。
//   主人公のバーは少し大きく太く（幅 ×1.15・線 +1px＝3〜4px）、相手は 2〜3px。
//   描き方：3D の描画は増やさない。#game の上に 2D の canvas を 1 枚重ね、描いた後のカメラで頭の位置を画面に投影して線を引く（描く回数・三角形は 0 増）。
//   誰の上に出すか：主人公、番（今戦っている相手）、囲みの待ち手（R.combat.sim().waiters()）。
//   体力の割合（combat.js）：主人公＝1 − S.p.P/100（P は受けた傷。時間で戻る）。相手＝体幹の崩し S.e.B（0→100 で崩れる→一閃）と形（phase/phases）から
//     ((phases − phase) + (1 − B/100)) / phases。待ち手は w.B（待つ間は止まったまま）。
//   遅れの帯：減ったら、減った分を紅で 0.22 秒残してから追いつく（当たりが読める）。増えた時は帯なしで上がる。
//   出さない時：画面の外・倒れた人物・寄せの画（cam.cine＝とどめの一閃・勝ちの画・見晴らし）・とどめの静けさ・ホーム・一時停止・負け・結果。0.18 秒で薄れる。
//   付いていき方：頭の骨の位置を人物の根の局所で軽くならし（動きの細かな揺れを抑える）、描いた後のカメラ・根（手応えの止め・カメラの蹴り・当たりの押しを含む）でそのまま投影＝画の動きと一緒に動き、頭から外れない。
//   消す：?hpbar=0（設定より強い）。設定「HP バー：表示／非表示」（home.js、localStorage 'kazekiri.settings.v1' の hpbar）。
//   色は ui.css のトークン：縁＝藍墨 #18112e（1px）、地（空いた部分）＝生成り 30%、残り＝生成り #fff8ee、遅れ＝紅 #ec5b45。角丸・グラデ・光沢・影なし。
//   地を藍墨にしていた最初の形は、夜の路面に溶けて空いた長さが見えなかった（統括の判定、docs/102 §5）。
(() => {
  const R = window.RIDE; if (!R) return;
  const Q = R.query, OFFQ = !!(Q && Q.get('hpbar') === '0');
  const pref = () => { if (OFFQ) return false; try { const p = R.home && R.home.pref; if (p && typeof p.hpbar === 'boolean') return p.hpbar; const o = JSON.parse(localStorage.getItem('kazekiri.settings.v1') || 'null'); if (o && typeof o.hpbar === 'boolean') return o.hpbar; } catch (e) { /* 読めなければ既定 */ } return true; };
  const HB = R.hpbar = { off: OFFQ, on: pref, list: [], stat: { frames: 0, drawn: 0, maxBars: 0 } };
  const K = { hold: 0.22, tau: 0.09, rate: 0.7, fade: 0.18, smooth: 0.05, up: 0.40, wide: 0.44, minW: 18, maxW: 60, heroK: 1.15, ink: '24,17,46', paper: '255,248,238', beni: '236,91,69', edge: 1, inkA: 0.82, trackA: 0.30 };
  HB.K = K;
  let cv = null, g = null, cw = 0, ch = 0, dpr = 1, dirty = false;
  const ent = new Map();   // 人物 → { v, lag, holdT, a, sl（根の局所の頭）, init }
  let T = null, V1, V2, V3, RT;
  const ensure = () => {
    const host = document.getElementById('game'); if (!host) return false;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'hpbar'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;touch-action:none'; host.appendChild(cv); g = cv.getContext('2d'); }
    const w = host.clientWidth, h = host.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (w !== cw || h !== ch || d !== dpr) { cw = w; ch = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); dirty = true; }
    return !!g;
  };
  const headW = (c, out) => {   // 頭の骨（描いた後の行列）。無ければ chars.js の head()、それも無ければ根から 1.5m
    try { const H = c.vrm && c.vrm.humanoid, n = H && (H.getRawBoneNode('head') || H.getNormalizedBoneNode('head')); if (n) return n.getWorldPosition(out); } catch (e) { /* 下へ */ }
    if (c.head) return c.head(out); return c.root.getWorldPosition(out).add(V3.set(0, 1.5, 0));
  };
  const shown = (c) => { if (!c || c.disposed || c._warm === false) return false; for (let o = c.root; o; o = o.parent) if (!o.visible) return false; return true; };
  function gather(S) {   // [人物, 割合, 種別]
    const out = [], L = window.__slice; if (!S || !L) return out;
    const md = S.mode, dead = md === 'falling' || md === 'victory';
    if (md !== 'defeat') out.push([L.hero, 1 - (S.p.P || 0) / 100, 'hero']);
    const cOf = R.char && R.char.charOf, ei = S.actEi ? S.actEi() : S.ei, e = (cOf && cOf(ei)) || L.enemy;
    if (!dead && md !== 'defeat' && e && e !== L.hero) { const ph = S.E && S.E.phases > 1 ? S.E.phases : 1, p = Math.min(ph, S.phase || 1); out.push([e, ((ph - p) + (1 - (S.e.B || 0) / 100)) / ph, 'foe']); }
    if (S.waiters && cOf && md !== 'defeat') for (const w of S.waiters()) { const c = cOf(w.ei); if (!c || c === e || c === L.hero) continue; const ph = w.E && w.E.phases > 1 ? w.E.phases : 1; out.push([c, ((ph - 1) + (1 - (w.B || 0) / 100)) / ph, 'wait']); }
    return out;
  }
  function frame(rdt, draw) {
    const L = window.__slice; if (!L || !L.camera) return; T = T || L.THREE; if (!V1) { V1 = new T.Vector3(); V2 = new T.Vector3(); V3 = new T.Vector3(); RT = new T.Vector3(); }
    HB.stat.frames++; HB.list.length = 0;
    const C = R.combat, S = C && C.sim ? C.sim() : null, st = R.state || {}, cam = L.cam, camera = L.camera;
    const live = HB.on() && !!S && C.debug().mode === 'fight' && (st.phase === 'duel' || st.phase === 'intro') && !st.paused && !(cam && cam.cine) && !((L.FE && L.FE.quietL) > 0.2);
    const list = live ? gather(S) : [], seen = new Set();
    // 移ろい（描かないコマも進める）
    for (const [c, v0] of list) {
      const v = Math.max(0, Math.min(1, v0)); let E = ent.get(c); if (!E) { E = { v, lag: v, holdT: 0, a: 0, sl: new T.Vector3(), init: false }; ent.set(c, E); }
      if (v < E.v - 1e-4) E.holdT = K.hold;   // 減った瞬間：帯を残す
      E.v = v; if (E.lag < v) E.lag = v; else if (E.holdT > 0) E.holdT -= rdt; else E.lag = Math.max(v, E.lag - Math.max((E.lag - v) * (1 - Math.exp(-rdt / K.tau)), K.rate * rdt * 0.15));
      seen.add(c); E.want = 1;
    }
    for (const [c, E] of ent) { E.acc = (E.acc || 0) + rdt; if (!seen.has(c)) E.want = 0; if (!live) E.a = 0;   // 寄せの画・一時停止・ホームへ移る時は、その場で消す（寄せの 1 コマ目に残さない）。薄れるのは人物ごとの出入りだけ
      E.a = E.want ? Math.min(1, E.a + rdt / K.fade) : Math.max(0, E.a - rdt / K.fade); if (!E.a && !E.want) { ent.delete(c); } }
    if (!draw) return;
    if (!ensure()) return;
    const any = ent.size > 0; if (!any && !dirty) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); dirty = false; if (!any) return;
    camera.updateMatrixWorld(); RT.set(1, 0, 0).applyQuaternion(camera.quaternion);
    let n = 0;
    for (const [c, E] of ent) {
      if (E.a <= 0.01 || !shown(c)) { E.init = false; continue; }
      c.root.updateWorldMatrix(true, false); headW(c, V1); const loc = c.root.worldToLocal(V2.copy(V1));
      if (!E.init) { E.sl.copy(loc); E.init = true; } else E.sl.lerp(loc, 1 - Math.exp(-Math.min(0.5, E.acc) / K.smooth));   // 描かなかったコマの分もまとめてならす（道具の間引き描き）
      E.acc = 0;
      const s = c.s || 1, hw = c.root.localToWorld(V1.copy(E.sl)); hw.y += K.up * s;
      V2.copy(hw).addScaledVector(RT, K.wide * s);
      hw.project(camera); V2.project(camera);
      if (hw.z > 1 || hw.z < -1 || Math.abs(hw.x) > 1.05 || Math.abs(hw.y) > 1.05) continue;   // 画面の外・カメラの後ろ
      const hero = c === L.hero, hk = hero ? K.heroK : 1, x = (hw.x + 1) * 0.5 * cw, y = (1 - hw.y) * 0.5 * ch, w = Math.max(K.minW * hk, Math.min(K.maxW * hk, hk * Math.hypot((V2.x - hw.x) * 0.5 * cw, (V2.y - hw.y) * 0.5 * ch)));
      const th = (w >= 40 ? 3 : w >= 26 ? 2.5 : 2) + (hero ? 1 : 0), a = E.a;
      // 画素に揃えた箱で描く（端末の画素）：縁＝藍墨 1px（明るい昼の背景から切り離す）→ 地＝生成り 30%（夜の路面でも空いた長さが見える）→ 遅れ＝紅 → 残り＝生成り
      const X = Math.round((x - w / 2) * dpr), Wd = Math.max(4, Math.round(w * dpr)), Hd = Math.max(2, Math.round(th * dpr)), Y = Math.round(y * dpr - Hd / 2), b = Math.max(1, Math.round(K.edge * dpr));
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = `rgba(${K.ink},${(K.inkA * a).toFixed(3)})`; g.fillRect(X - b, Y - b, Wd + 2 * b, Hd + 2 * b);
      g.fillStyle = `rgba(${K.paper},${(K.trackA * a).toFixed(3)})`; g.fillRect(X, Y, Wd, Hd);
      const xv = Math.round(Wd * E.v), xl = Math.round(Wd * E.lag);
      if (xl > xv) { g.fillStyle = `rgba(${K.beni},${(0.95 * a).toFixed(3)})`; g.fillRect(X + xv, Y, xl - xv, Hd); }   // 遅れの帯（紅）
      if (xv > 0) { g.fillStyle = `rgba(${K.paper},${(0.96 * a).toFixed(3)})`; g.fillRect(X, Y, xv, Hd); }   // 残り（生成り）
      n++; HB.list.push({ role: hero ? 'hero' : 'foe', x: +x.toFixed(1), y: +y.toFixed(1), w: +w.toFixed(1), v: +E.v.toFixed(3), lag: +E.lag.toFixed(3), a: +a.toFixed(2) });
    }
    HB.stat.drawn += n ? 1 : 0; HB.stat.maxBars = Math.max(HB.stat.maxBars, n); dirty = true;
  }
  HB.frame = frame;
  // main.js の毎コマ（L.tick）の後ろに付ける：描いた後のカメラと人物の行列で投影する（main.js は変えない）
  let err = 0;
  const hook = () => { const L = window.__slice; if (!L || typeof L.tick !== 'function') return false; if (L.tick._hp) return true;
    const t0 = L.tick, t1 = function (rdt, draw = true) { t0.call(this, rdt, draw); try { frame(rdt, draw); } catch (e) { if (++err <= 3) console.error('[hpbar]', e); } }; t1._hp = true; L.tick = t1; return true; };
  if (!hook()) { const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 20); }
})();
