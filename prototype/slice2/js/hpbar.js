// hpbar.js：頭上のバー（主人公＝命、相手＝構え。docs/01 2026-12-08・2026-12-09、docs/102）
//   オーナーの指示（2026-12-08）「主人公についても敵についても HP バーを導入しよう。小型の敵、および主人公の真上に出る感じ」。
//   オーナーの決定（2026-12-09）：相手の頭上のバーは「体力」ではなく「構え」（崩れ切るまでの余り）。この作品の相手は斬られて減るより、弾かれて崩されて倒れるため。
//     主（ボス）も小さい相手と同じ小さいバー（大きいバーは作らない）。主人公のバーは「命」のまま。
//   「遊ぶ画面に HUD を出さない」の撤回（docs/01 2026-12-08）の後の最初の HUD。数字は出さない（細い線だけ）。体と武器のひび（signs.js・shade.js の USE_CRK）は残す。
//   描き方：3D の描画は増やさない。#game の上に 2D の canvas を 1 枚重ね、描いた後のカメラで頭の位置を画面に投影して線を引く（描く回数・三角形は 0 増）。
//   誰の上に出すか：主人公、番（今戦っている相手）、囲みの待ち手（R.combat.sim().waiters()）。
//   命（主人公）：1 − S.p.P/100（P は受けた傷。時間で戻る）。左に寄せて右から減る。太い（3〜4px、幅 ×1.15）。遅れの帯は紅。
//   構え（相手）：1 − S.e.B/100（B は崩れ。100 で崩れ切り＝一閃の機。combat.js は読むだけ）。待ち手は w.B（待つ間は止まったまま）。
//     形で命と分ける：中から左右へ張った帯が、崩れるほど両端から中へ詰まる（命は左寄せ）。細い（2〜2.5px）。遅れの帯は西日（削った風の跡）。
//     崩れ切りの寸前（余り ≤ 20%）だけ、残りが紅に変わる（合図は一つ。0.08 秒で一度移るだけで点滅しない＝設定「光の点滅」に関わらず静か）。崩れ切り（とどめの機）で空。
//     立て直し（崩れの終わりに B が 62 へ戻る・時間での戻り）は、残りが中から 0.12 秒の時定数で張り直す＝戻るのが見える。
//     主の形（phases）は 1 形ごとに構えを張り直す。残りの形の数だけ、帯の左に小さな四角を置く（とどめの後にまた満ちる理由が分かる）。
//   遅れの帯：減ったら、減った分を 0.22 秒残してから追いつく（当たりが読める）。
//   出さない時：画面の外・倒れた人物・寄せの画（cam.cine＝とどめの一閃・勝ちの画・見晴らし）・とどめの静けさ・ホーム・一時停止・負け・結果。0.18 秒で薄れる。
//   付いていき方：頭の骨の位置を人物の根の局所で軽くならし（動きの細かな揺れを抑える）、描いた後のカメラ・根（手応えの止め・カメラの蹴り・当たりの押しを含む）でそのまま投影＝画の動きと一緒に動き、頭から外れない。
//   消す：?hpbar=0（設定より強い）。設定「頭上のバー：表示／非表示」（home.js、localStorage 'kazekiri.settings.v1' の hpbar）。
//   色は ui.css のトークン：縁＝藍墨 #18112e（1px）、地（空いた部分）＝生成り 30%、残り＝生成り #fff8ee、命の遅れ＝紅 #ec5b45、構えの遅れ＝西日 #ffd9a0、構えの寸前＝紅。角丸・グラデ・光沢・影なし。
//   地を藍墨にしていた最初の形は、夜の路面に溶けて空いた長さが見えなかった（統括の判定、docs/102 §5）。
(() => {
  const R = window.RIDE; if (!R) return;
  const Q = R.query, OFFQ = !!(Q && Q.get('hpbar') === '0'), LOWQ = !(Q && Q.get('lowhp') === '0');   // ?lowhp=0：崖っぷちの合図（珊瑚の脈・曲の絞り）を全部切る（docs/121 C-17）
  const pref = () => { if (OFFQ) return false; try { const p = R.home && R.home.pref; if (p && typeof p.hpbar === 'boolean') return p.hpbar; const o = JSON.parse(localStorage.getItem('kazekiri.settings.v1') || 'null'); if (o && typeof o.hpbar === 'boolean') return o.hpbar; } catch (e) { /* 読めなければ既定 */ } return true; };
  const HB = R.hpbar = { off: OFFQ, on: pref, list: [], stat: { frames: 0, drawn: 0, maxBars: 0 } };
  // 崖っぷち（主人公の命が 25% を切っている間）：残りが桃寄りの珊瑚（#ff7f9e）でゆっくり脈打つ（約 1Hz・明るさ ±15%。紅・橙・金と色相で離す。統括の指示）＋曲の高い方を絞る（audio.js の A.lowHp）。
  //   抜けた時（25% を上へ越えた時）は、色が戻るのと曲が開くのが合図（新しい音は足さない）。珊瑚＝失敗の理由（docs/01）。紅は相手の崩れる直前・金はとどめ専用なので使わない。
  const LOW = HB.low = { enabled: LOWQ, on: false, enter: 0.25, exit: 0.25, t0: 0, log: [] };
  const lowStep = (S, st, v) => {   // 命の割合 v が enter を切ったら入り、exit 以上へ戻ったら出る。戦いの外（寄せ・一時停止・ホーム・負け）では切る
    const act = LOWQ && !!S && S.mode !== 'defeat' && S.mode !== 'falling' && S.mode !== 'victory' && st.phase === 'duel' && !st.paused;
    const on = act && (LOW.on ? v < LOW.exit : v < LOW.enter);
    if (on === LOW.on) return; LOW.on = on;
    const rec = { ev: on ? 'enter' : 'exit', rt: +(S && S.rt != null ? S.rt : 0).toFixed(3), gt: +(S && S.gt != null ? S.gt : 0).toFixed(3), v: +v.toFixed(3), P: S ? +(+S.p.P).toFixed(2) : null, wall: +(performance.now() / 1000).toFixed(3) };
    const A = R.audio; if (A && A.lowHp) { A.lowHp(on); rec.ctx = A.low ? A.low.last : null; }
    if (LOW.log.length < 200) LOW.log.push(rec);
  };
  const K = { lowCoral: '255,127,158', lowK: 0.92, lowAmp: 0.15, lowHz: 1, lowIn: 0.12, lowOut: 0.25, hold: 0.22, tau: 0.09, rate: 0.7, fade: 0.18, smooth: 0.05, up: 0.40, wide: 0.44, minW: 18, maxW: 60, heroK: 1.15, ink: '24,17,46', paper: '255,248,238', beni: '236,91,69', gold: '255,217,160', edge: 1, inkA: 0.82, trackA: 0.30,
    near: 0.20, nearT: 0.08, rise: 0.12 };   // near：構えの寸前（余り ≤ 20%＝弾き 1〜2 回で崩れ切る。BRK.parry 11×brk・perfect 18×brk）。nearT：紅へ移る時定数。rise：構えの張り直しの時定数
  HB.K = K; const PAPER = [255, 248, 238], BENI = [236, 91, 69];
  let cv = null, g = null, cw = 0, ch = 0, dpr = 1, dirty = false;
  const ent = new Map();   // 人物 → { v（値）, d（見せる値：構えは張り直しをならす）, lag, holdT, a, hot（寸前の紅 0〜1）, kind, marks, sl（根の局所の頭）, init }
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
  function gather(S) {   // [人物, 割合, 種別（hero＝命／foe・wait＝構え）, 残りの形の数]
    const out = [], L = window.__slice; if (!S || !L) return out;
    const md = S.mode, dead = md === 'falling' || md === 'victory';
    if (md !== 'defeat' && !(R.stages && R.stages.dojo)) out.push([L.hero, 1 - (S.p.P || 0) / 100, 'hero', R.combat && R.combat.lifeLeft ? R.combat.lifeLeft() : 0]);   // 命 ＋1 の残り（右に小さな菱形）   // 修練では主人公は斬られても減らない（docs/147）＝命のバーは出さない
    const cOf = R.char && R.char.charOf, ei = S.actEi ? S.actEi() : S.ei, e = (cOf && cOf(ei)) || L.enemy;
    if (!dead && md !== 'defeat' && e && e !== L.hero) { const ph = S.E && S.E.phases > 1 ? S.E.phases : 1, p = Math.min(ph, S.phase || 1); out.push([e, md === 'broken' ? 0 : 1 - (S.e.B || 0) / 100, 'foe', ph - p]); }   // 崩れの間は空（とどめの機）
    if (S.waiters && cOf && md !== 'defeat') for (const w of S.waiters()) { const c = cOf(w.ei); if (!c || c === e || c === L.hero) continue; const ph = w.E && w.E.phases > 1 ? w.E.phases : 1; out.push([c, 1 - (w.B || 0) / 100, 'wait', ph - 1]); }
    return out;
  }
  function frame(rdt, draw) {
    const L = window.__slice; if (!L || !L.camera) return; T = T || L.THREE; if (!V1) { V1 = new T.Vector3(); V2 = new T.Vector3(); V3 = new T.Vector3(); RT = new T.Vector3(); }
    HB.stat.frames++; HB.list.length = 0;
    const C = R.combat, S = C && C.sim ? C.sim() : null, st = R.state || {}, cam = L.cam, camera = L.camera;
    const live = HB.on() && !!S && C.debug().mode === 'fight' && (st.phase === 'duel' || st.phase === 'intro') && !st.paused && !(cam && cam.cine) && !((L.FE && L.FE.quietL) > 0.2);
    const list = live ? gather(S) : [], seen = new Set();
    lowStep(S, st, S ? 1 - (S.p.P || 0) / 100 : 1);
    // 移ろい（描かないコマも進める）
    for (const [c, v0, kind, marks] of list) {
      const v = Math.max(0, Math.min(1, v0)); let E = ent.get(c); if (!E) { E = { v, d: v, lag: v, holdT: 0, a: 0, hot: 0, lowA: 0, pt: 0, sl: new T.Vector3(), init: false }; ent.set(c, E); }
      E.kind = kind; if (kind === 'hero' && (marks || 0) < (E.marks || 0)) E.shat = { t: 0, i: marks || 0 }; if (E.shat && (E.shat.t += rdt) > 0.5) E.shat = null; E.marks = marks || 0; const kam = kind !== 'hero';   // 命 ＋1 を使った：菱形が割れて飛ぶ（0.5 秒）
      if (v < E.v - 1e-4) E.holdT = K.hold;   // 減った瞬間：帯を残す
      E.v = v;
      if (v <= E.d || !kam) E.d = v; else E.d = Math.min(v, E.d + (v - E.d) * (1 - Math.exp(-rdt / K.rise)) + 0.02 * rdt);   // 構えの張り直し（崩れの終わり B 100→62・時間での戻り）は中から張り直すのが見える。減る時と命はその場
      if (E.lag < E.d) E.lag = E.d; else if (E.holdT > 0) E.holdT -= rdt; else E.lag = Math.max(E.d, E.lag - Math.max((E.lag - E.d) * (1 - Math.exp(-rdt / K.tau)), K.rate * rdt * 0.15));
      const hot = kam && E.d > 0 && E.d <= K.near && E.d >= E.v - 1e-3 ? 1 : 0; E.hot += (hot - E.hot) * (1 - Math.exp(-rdt / K.nearT));   // 寸前の紅：一度移るだけ（点滅しない）
      if (kind === 'hero') { E.lowA += ((LOW.on ? 1 : 0) - E.lowA) * (1 - Math.exp(-rdt / (LOW.on ? K.lowIn : K.lowOut))); if (LOW.on) E.pt = (E.pt || 0) + rdt; else if (E.lowA < 0.01) E.pt = 0; }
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
      const kam = E.kind !== 'hero', th = kam ? (w >= 26 ? 2.5 : 2) : (w >= 40 ? 3 : w >= 26 ? 2.5 : 2) + 1, a = E.a;   // 構えは細い帯（2〜2.5px）、命は 3〜4px
      // 画素に揃えた箱で描く（端末の画素）：縁＝藍墨 1px（明るい昼の背景から切り離す）→ 地＝生成り 30%（夜の路面でも空いた長さが見える）→ 遅れ → 残り
      const Wd = 2 * Math.max(2, Math.round(w * dpr / 2)), X = Math.round(x * dpr) - Wd / 2, Hd = Math.max(2, Math.round(th * dpr)), Y = Math.round(y * dpr - Hd / 2), b = Math.max(1, Math.round(K.edge * dpr));
      g.setTransform(1, 0, 0, 1, 0, 0);
      const hk2 = kam ? E.hot : 0, mix = (c0, c1) => c0.map((p, i) => Math.round(p + (c1[i] - p) * hk2)).join(',');   // 構えの寸前：残りが紅へ（一度移るだけ）。縁は藍墨のまま（縁まで紅にすると、細い帯では地と混ざって帯全体が紅に見え、余りが読めなかった）
      g.fillStyle = `rgba(${K.ink},${(K.inkA * a).toFixed(3)})`; g.fillRect(X - b, Y - b, Wd + 2 * b, Hd + 2 * b);
      g.fillStyle = `rgba(${K.paper},${(K.trackA * a).toFixed(3)})`; g.fillRect(X, Y, Wd, Hd);
      if (kam) {   // 構え：中から左右へ。崩れるほど両端から中へ詰まる
        const cx = X + Wd / 2, hv = E.d > 0.001 ? Math.max(1, Math.round(Wd * E.d / 2)) : 0, hl = Math.max(hv, Math.round(Wd * E.lag / 2));   // 残りが 0 でない間は最低 1 画素ずつ残す（QA 第 4 回：残り 1% で幅 0 に丸まっていた）
        if (hl > hv) { g.fillStyle = `rgba(${K.gold},${(0.95 * a).toFixed(3)})`; g.fillRect(cx - hl, Y, hl - hv, Hd); g.fillRect(cx + hv, Y, hl - hv, Hd); }   // 遅れ（西日）
        if (hv > 0) { g.fillStyle = `rgba(${hk2 ? mix(PAPER, BENI) : K.paper},${(0.96 * a).toFixed(3)})`; g.fillRect(cx - hv, Y, 2 * hv, Hd); }   // 残り（生成り。寸前は紅）
        for (let m = 0; m < E.marks; m++) { const q = Hd, gap = Math.max(2, Math.round(2 * dpr)), qx = X - b - gap - b - q - m * (q + 2 * b + gap);   // 残りの形：帯の左に小さな四角（縁つき）
          g.fillStyle = `rgba(${K.ink},${(K.inkA * a).toFixed(3)})`; g.fillRect(qx - b, Y - b, q + 2 * b, q + 2 * b); g.fillStyle = `rgba(${K.paper},${(0.96 * a).toFixed(3)})`; g.fillRect(qx, Y, q, q); }
      } else {   // 命：左に寄せて右から減る
        const xv = E.d > 0.001 ? Math.max(2, Math.round(Wd * E.d)) : 0, xl = Math.max(xv, Math.round(Wd * E.lag));   // 同上
        if (xl > xv) { g.fillStyle = `rgba(${K.beni},${(0.95 * a).toFixed(3)})`; g.fillRect(X + xv, Y, xl - xv, Hd); }   // 遅れの帯（紅）
        if (xv > 0) { let rgb = K.paper;   // 残り（生成り。崖っぷちは珊瑚色で脈打つ：位相は入った時から、sin で 1Hz、明るさ 1±0.25）
          if (E.lowA > 0.004) { const pul = 1 + K.lowAmp * Math.sin(2 * Math.PI * K.lowHz * E.pt) * E.lowA, cr = K.lowCoral.split(',').map(Number); rgb = PAPER.map((p0, i) => Math.min(255, Math.round((p0 + (cr[i] * K.lowK - p0) * E.lowA) * pul))).join(','); E.pulse = pul; } else E.pulse = 1;
          g.fillStyle = `rgba(${rgb},${(0.96 * a).toFixed(3)})`; g.fillRect(X, Y, xv, Hd); }
        for (let m = 0; m < E.marks; m++) { const q = Math.max(3, Math.round(Hd * 0.95)), gap = Math.max(3, Math.round(3 * dpr)), cx = X + Wd + b + gap + q + m * (2 * q + 2 * b + gap), cy = Y + Hd / 2;   // 命 ＋1：帯の右に小さな菱形（縁つき）。数字は出さない。残りの形の四角（相手）と形で分ける
          const dia = (r) => { g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.fill(); };
          g.fillStyle = `rgba(${K.ink},${(K.inkA * a).toFixed(3)})`; dia(q + b * 1.5); g.fillStyle = `rgba(${K.paper},${(0.96 * a).toFixed(3)})`; dia(q); }
        if (E.shat) { const q = Math.max(3, Math.round(Hd * 0.95)), gap = Math.max(3, Math.round(3 * dpr)), cx = X + Wd + b + gap + q + (E.shat.i | 0) * (2 * q + 2 * b + gap) /* 消えた菱形の所（神器刀の 2 つ目は右） */, cy = Y + Hd / 2, u = E.shat.t / 0.5, d = (2 + 14 * (1 - Math.pow(1 - u, 2))) * dpr, al = (1 - u) * a;   // 割れた菱形：4 つの欠けが斜めに飛んで薄れる
          g.fillStyle = `rgba(${K.paper},${al.toFixed(3)})`; for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) { const px = cx + sx * d, py = cy + sy * d * 0.8; g.beginPath(); g.moveTo(px, py - sy * q * 0.9); g.lineTo(px + sx * q * 0.9, py); g.lineTo(px, py); g.closePath(); g.fill(); } }
      }
      n++; HB.list.push({ role: hero ? 'hero' : 'foe', kind: E.kind, x: +x.toFixed(1), y: +y.toFixed(1), w: +w.toFixed(1), v: +E.v.toFixed(3), d: +E.d.toFixed(3), lag: +E.lag.toFixed(3), hot: +E.hot.toFixed(2), low: +E.lowA.toFixed(2), pulse: +(E.pulse || 1).toFixed(3), marks: E.marks, a: +a.toFixed(2) });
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
