// ui.js（slice2、docs/78 §14）：**画面に言葉を出さない**。残す文字は題名『風切 KAZAKIRI』だけ（タイトルと、勝ち抜いた後の一枚）。
// 2026-12-03 オーナー「『早すぎ』『出鼻』などダサい文字は一切表示しない。UI はなければないほどよい」（docs/01「モーションと UI の方針」）、旧作の決定「画面に文字やバーを出さない。結果は手応えの組み合わせで伝える」（docs/14）。
// 無くした物：相手の名と体幹のバー・形態の点、自分の体力のバー、札（早い・遅い・見切り・出鼻・反撃・深手…）、教えの文、規則の一文、戦いの名、結果の文と数、負けた時の助言、タイトルの操作説明、休止の文、読み込みの文、向きの文。
// 残した物（どれも言葉を含まない）：
//   ・自分の体力＝視界の端が藍に沈む（傷が深いほど。浅いうちは出ない）。斬られた瞬間は必ず一度沈む。深手では鼓動の拍で脈打つ。息を継げば（体力が戻れば）晴れる
//   ・相手の体幹＝バーは出さない。体（よろけ・彩度＝present.js）と、得物からこぼれる火の粉（fx.js、体幹が半分を超えてから）と、弾きの音で読む。比べる用に ?bar で細い 1 本だけ出せる（既定は出さない）
//   ・教え＝時間が止まっている間だけ、親指の場所に小さな指の形（丸＋進む向きの山形）が、はじく向きへ流れる。答えたら消え、2 回目からは出ない（combat.js の teachHold）
//   ・待ち（タイトル・倒れた後・勝ち抜いた後）＝親指の場所でゆっくり広がる輪（触れる合図）。倒れた後は暗転し、触れたらすぐその戦いの始めへ
//   ・休止＝右上の 2 本線（薄く）・二本の指で軽く触れる・裏へ回る・横向き。休止の画面は home.js（docs/91）
// 遊びの外の画面（起動の一枚目・ホーム・景を巡る・設定・クレジット・一時停止・章の札）は js/home.js（2026-12-07 オーナー指示＝docs/01、docs/91）。ここは遊びの中だけ。
// 時計は R.time.real（実時間）。setTimeout を使わない＝コマ送りの撮影でも同じに写る。
(() => {
  const R = window.RIDE, UI = R.ui = R.ui || {}, Q = R.query;
  let root, vg, hint, tap, dark, title, res, pz, pzb, bar, barL, shim;
  const T = () => R.time.real;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ── 設定：光（閃光）・揺れ・音。端末が「視差効果を減らす」なら光と揺れの既定を弱く。保存は localStorage（読めなくても動く） ──
  const MKEY = 'slice.motion', MOT = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(MKEY) || 'null'); } catch (e) { /* */ }
    let red = false; try { red = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* */ }
    return Object.assign({ flash: red ? 'low' : 'normal', shake: red ? 'low' : 'normal', sound: 'normal' }, o || {}); })();
  R.cfg = R.cfg || {}; R.cfg.motion = MOT;   // cam.js の motK・main.js の flashK が読む
  // 端末の「視差効果を減らす」（docs/186）：home・hero・meta・sk_speed が読む R.cfg.motion.reduce は、前はどこでも立たず、入りの動き・揺れの省きが効いていなかった。端末の設定をその場で読む（保存はしない＝列挙しない）。?rm=1 で端末に関わらず立てる（撮る用）
  { let mq = null; try { mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { mq = null; } const force = (() => { try { return R.query && R.query.get('rm') === '1'; } catch (e) { return false; } })();
    Object.defineProperty(MOT, 'reduce', { enumerable: false, configurable: true, get: () => force || !!(mq && mq.matches) }); }
  const saveMot = () => { try { localStorage.setItem(MKEY, JSON.stringify(MOT)); } catch (e) { /* */ } };
  const LV = ['normal', 'low', 'off'], SNDK = { normal: 1, low: 0.5, off: 0 };
  const applySound = () => { if (R.home && R.home.applyVol) { R.home.applyVol(); return; } const A = R.audio, k = SNDK[MOT.sound] != null ? SNDK[MOT.sound] : 1; if (A && typeof A.setVolume === 'function') try { A.setVolume(0.7 * k, 0.9 * k); } catch (e) { /* 無音でも遊べる */ } };   // 音量は home.js の設定（曲・効果音）。無い時だけ旧の 3 段
  // 絵（言葉を含まない）。線は 1.6px、色は生成り
  const SVG = (w, h, body) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="#fff8ee" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICON = {
    flash: SVG(26, 26, '<circle cx="13" cy="13" r="4.2"/><path d="M13 2.5v3.2M13 20.3v3.2M2.5 13h3.2M20.3 13h3.2M5.6 5.6l2.2 2.2M18.2 18.2l2.2 2.2M5.6 20.4l2.2-2.2M18.2 7.8l2.2-2.2"/>'),   // 光＝日
    shake: SVG(26, 26, '<rect x="9" y="4.5" width="8" height="17" rx="1.6"/><path d="M5.2 9.5l-1.6 1.8 1.6 1.7-1.6 1.8 1.6 1.7M20.8 9.5l1.6 1.8-1.6 1.7 1.6 1.8-1.6 1.7"/>'),   // 揺れ＝震える端末
    sound: SVG(26, 26, '<path d="M4 10.5h3.6l4.9-4v13l-4.9-4H4z"/><path d="M16 9.6a4.6 4.6 0 0 1 0 6.8M18.8 6.8a8.4 8.4 0 0 1 0 12.4"/>'),   // 音＝スピーカー
    play: SVG(64, 64, '<circle cx="32" cy="32" r="29" opacity=".55"/><path d="M26 20.5v23l19-11.5z" fill="#fff8ee" fill-opacity=".9"/>'),
    again: SVG(44, 44, '<path d="M34.5 22a12.5 12.5 0 1 1-3.7-8.9"/><path d="M31.5 6.5v7h-7"/>'),   // 読み込みの失敗：もう一度
    // 環（エンドレス）の入口：輪の縁に 12 の点。越えた層の数だけ点がともる（12 を越えたら内側に輪が一つ増える）。言葉も数も出さない
    ring: (best) => { const b = Math.max(0, best | 0), dots = Array.from({ length: 12 }, (_, i) => { const a = (-90 + 30 * i) * Math.PI / 180, x = (30 + 24 * Math.cos(a)).toFixed(1), y = (30 + 24 * Math.sin(a)).toFixed(1); return i < b ? `<circle cx="${x}" cy="${y}" r="2.4" fill="#ffd9a0" stroke="none"/>` : `<circle cx="${x}" cy="${y}" r="1.7" opacity=".35"/>`; }).join('');
      return SVG(60, 60, `<circle cx="30" cy="30" r="24" opacity=".7"/>${b > 12 ? '<circle cx="30" cy="30" r="15" stroke="#ffd9a0"/>' : ''}${b > 24 ? '<circle cx="30" cy="30" r="8" stroke="#ffd9a0"/>' : ''}${dots}`); },
    rot: SVG(96, 96, '<rect x="14" y="52" width="46" height="26" rx="4" opacity=".4"/><rect x="58" y="22" width="26" height="56" rx="4"/><path d="M22 42a26 26 0 0 1 24-22"/><path d="M40 15l6.5 5-5.5 6"/>'),   // 縦に持つ
    finger: `<svg width="72" height="150" viewBox="0 0 72 150" fill="none" aria-hidden="true"><g class="fg"><path d="M36 6v50" stroke="url(#uiFg)" stroke-width="15" stroke-linecap="round"/><circle cx="36" cy="62" r="15" fill="rgba(255,248,238,.3)" stroke="#fff8ee" stroke-width="2.4"/><path d="M24 90l12 12 12-12" stroke="#fff8ee" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 104l9 9 9-9" stroke="#fff8ee" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/></g><defs><linearGradient id="uiFg" x1="0" y1="6" x2="0" y2="56" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff8ee" stop-opacity="0"/><stop offset="1" stop-color="#fff8ee" stop-opacity=".32"/></linearGradient></defs></svg>`,   // 指の形：指先の丸・来た方へ薄く引く尾・進む向きの山形 2 つ（下向きに描き、上向きは回す）
  };
  const INK = '24,17,46';
  const MIN = "'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP',serif";
  const ST = 'max(47px,env(safe-area-inset-top))', SB = 'max(34px,env(safe-area-inset-bottom))';   // 安全領域（ノッチ・ホームの線）
  // ── 読み込み：起動の一枚目（index.html の #splash、home.js）が地平の光で見せる。ここでは持たない ──
  const css = `
  #ui{color:#fff8ee}
  #ui .vg,#ui .hint,#ui .tap,#ui .bar{position:absolute;pointer-events:none}
  #ui .vg{inset:0;opacity:0;background:radial-gradient(ellipse 78% 64% at 50% 46%,rgba(${INK},0) 36%,rgba(${INK},.5) 74%,rgba(${INK},.94) 100%)}
  #ui .bar{left:34%;right:34%;top:calc(${ST} + 8px);height:2px;background:rgba(${INK},.3);border-radius:1px;overflow:hidden;opacity:0;transition:opacity .5s}
  #ui .bar i{position:absolute;top:0;bottom:0;left:50%;width:0;transform:translateX(-50%);background:rgba(255,236,208,.8)}
  #ui .hint{left:50%;top:82%;width:72px;height:150px;margin:-75px 0 0 -36px;opacity:0;transition:opacity .22s;filter:drop-shadow(0 0 6px rgba(${INK},.95)) drop-shadow(0 1px 2px rgba(${INK},.9))}
  #ui .hint.up{transform:rotate(180deg)}
  #ui .hint.side{transform:rotate(-90deg)}
  #ui .hint.far .fg{animation:uiFlickFar .85s linear infinite}
  #ui .ring{position:absolute;left:50%;bottom:calc(${SB} - 6px);width:56px;height:56px;margin-left:-28px;padding:0;background:none;border:0;opacity:.62;transition:opacity .4s}
  #ui .ring.on{opacity:1;filter:drop-shadow(0 0 7px rgba(255,200,140,.7))}
  #ui .rpulse{position:absolute;left:50%;top:46%;width:60px;height:60px;margin:-30px 0 0 -30px;box-sizing:border-box;border:1.6px solid rgba(255,226,170,.9);border-radius:50%;pointer-events:none;animation:uiRP 1.3s ease-out forwards}
  #ui .hint .fg{animation:uiFlick 1.05s linear infinite}
  #ui .hint.nudge svg{animation:uiNudge .28s ease-out}
  #ui .tap{left:50%;bottom:calc(${SB} + 96px);width:0;height:0;opacity:0;transition:opacity .5s}
  #ui .tap i{position:absolute;left:-22px;top:-22px;width:44px;height:44px;box-sizing:border-box;border:1.6px solid rgba(255,248,238,.85);border-radius:50%;box-shadow:0 0 10px rgba(${INK},.6)}
  #ui .tap i+i{animation:uiTap 2.2s ease-out infinite}
  #ui .tap i:first-child{animation:uiBreath 2.2s ease-in-out infinite}
  #ui .ti,#ui .res,#ui .pz,#ui .dark{position:absolute;inset:0;cursor:pointer}
  #ui .ti,#ui .res{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:calc(${ST} + 9vh);text-shadow:0 1px 2px rgba(${INK},.7),0 0 18px rgba(${INK},.5);font-family:${MIN}}
  #ui .ti{background:linear-gradient(180deg,rgba(${INK},.34),rgba(${INK},.1) 40%,rgba(${INK},.22) 78%,rgba(${INK},.4))}
  #ui .res{opacity:0;background:linear-gradient(180deg,rgba(${INK},.3),rgba(${INK},.06) 42%,rgba(${INK},.2))}
  #ui h1{font-weight:500;margin:0;padding-left:.5em;letter-spacing:.5em;font-size:64px;text-shadow:0 0 24px rgba(255,190,140,.45),0 1px 3px rgba(${INK},.8)}
  #ui .en{font-size:11px;letter-spacing:.6em;opacity:.75;margin:.6em 0 0 .6em;font-family:'Zen Kaku Gothic New','Hiragino Sans','Yu Gothic',sans-serif}
  #ui .dark{background:rgb(${INK});opacity:0;display:none}
  #ui .pz{background:rgba(${INK},.62);display:none;align-items:center;justify-content:center}
  #ui .mot{position:absolute;bottom:calc(${SB} + 18px);left:0;right:0;display:flex;justify-content:center;gap:26px;cursor:default}
  #ui .mot button{background:none;border:0;padding:10px 12px;display:flex;flex-direction:column;align-items:center;gap:7px;opacity:.9;-webkit-tap-highlight-color:transparent}
  #ui .mot .pip{display:flex;gap:5px}#ui .mot .pip i{width:5px;height:5px;border-radius:50%;border:1px solid rgba(255,248,238,.8);box-sizing:border-box}#ui .mot .pip i.on{background:#ffd9a0;border-color:#ffd9a0}
  #ui .mot button.off svg{opacity:.4}
  #ui .pzb{position:absolute;right:10px;top:calc(${ST} - 8px);width:48px;height:48px;display:flex;align-items:center;justify-content:center;gap:6px;opacity:0;transition:opacity .6s;pointer-events:none;background:radial-gradient(circle,rgba(${INK},.5) 0 38%,rgba(${INK},.22) 56%,rgba(${INK},0) 72%)}
  #ui .pzb i{display:block;width:3px;height:15px;background:#fff8ee;border-radius:1px;box-shadow:0 0 3px rgba(${INK},.9)}
  #ui .pzb.on{opacity:.92;pointer-events:auto}
  #ui .rot{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(${INK},.94);pointer-events:auto;z-index:30}
  @media (orientation:landscape) and (max-height:500px){#ui .rot{display:flex}}
  @keyframes uiBreath{0%,100%{opacity:.5}50%{opacity:.95}}
  @keyframes uiTap{0%{transform:scale(1);opacity:.8}70%,100%{transform:scale(2.1);opacity:0}}
  @keyframes uiFlick{0%{transform:translateY(-34px);opacity:0}8%{transform:translateY(-34px);opacity:1}28%{transform:translateY(-34px);opacity:1}60%{transform:translateY(26px);opacity:1}86%{transform:translateY(34px);opacity:1}100%{transform:translateY(34px);opacity:0}}   /* 指を置く（0.3 秒）→ はじく（0.33 秒）→ 残って消える */
  @keyframes uiFlickFar{0%{transform:translateY(-58px);opacity:0}8%{transform:translateY(-58px);opacity:1}26%{transform:translateY(-58px);opacity:1}58%{transform:translateY(46px);opacity:1}86%{transform:translateY(58px);opacity:1}100%{transform:translateY(58px);opacity:0}}   /* 風乗り：長く、速く */
  @keyframes uiRP{0%{transform:scale(.4);opacity:.95}100%{transform:scale(6.5);opacity:0}}
  @keyframes uiNudge{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}`;
  const el = (cls, html, par) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; (par || root).appendChild(d); return d; };
  function doPause() { const C = R.combat, st = R.state; if (!C || !C.setPaused || st.paused || V.defCb || !(st.phase === 'duel' || st.phase === 'intro')) return; C.setPaused(true); UI.pause({ onResume: () => C.setPaused(false) }); }
  // 設定の列：絵 3 つ。触れるたびに ふつう → 弱く → 切る（下の点が 2 → 1 → 0 個）
  function motRow() {
    const d = document.createElement('div'); d.className = 'mot';
    const draw = () => { d.innerHTML = ['flash', 'shake', 'sound'].map((k) => { const n = 2 - LV.indexOf(MOT[k] || 'normal'); return `<button data-k="${k}" aria-label="${k} ${MOT[k]}" class="${n ? '' : 'off'}">${ICON[k]}<span class="pip"><i class="${n >= 1 ? 'on' : ''}"></i><i class="${n >= 2 ? 'on' : ''}"></i></span></button>`; }).join(''); };
    draw(); d.addEventListener('pointerdown', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; MOT[k] = LV[(LV.indexOf(MOT[k] || 'normal') + 1) % 3]; saveMot(); if (k === 'sound') applySound(); draw(); });
    return d;
  }
  const V = { vg: 0, kick: 0, beat: 0, hint: '', hintAt: 0, nudgeAt: -9, tapOn: false, defAt: -9, defCb: null, defOut: -9, resAt: -9, snd: false };

  UI.init = (host) => {
    root = host; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    vg = el('vg');   // 色抜けは DOM では作らない（mix-blend-mode の層は #ui の中だけで混ざり、headless で画面が黒く潰れた＝撮って確認）。色を抜くなら後処理（post.js）の側
    if (Q && Q.has('bar')) { bar = el('bar', '<i></i>'); barL = bar.querySelector('i'); }   // 比べる用：相手の体幹の細い 1 本（既定は出さない）
    hint = el('hint', ICON.finger); tap = el('tap', '<i></i><i></i>');
    dark = el('dark'); dark.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); UI.go(); });
    pzb = el('pzb', '<i></i><i></i>'); pzb.setAttribute('aria-label', '一時停止'); pzb.setAttribute('role', 'button'); pzb.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); doPause(); });
    if (R.home && R.home.init) { R.home.init(root); R.home.boot(); } else el('rot', ICON.rot);
    R.bus.on('playerHit', () => { V.kick = 1; });
    R.bus.on('ring:layer', () => { const d = document.createElement('div'); d.className = 'rpulse'; root.appendChild(d); setTimeout(() => d.remove(), 1500); });   // 環：一つの層（5 戦）を越えた時、輪が広がって消える（言葉も数も無い）
    R.bus.on('teach', (d) => { if (d && d.wrong) V.nudgeAt = T(); });
    R.bus.on('duel:start', () => { if (V.defCb) { V.defCb = null; V.defOut = V.defHome ? -9 : T(); } V.defHome = false; dropShim(); V.kick = 0; });
    R.bus.on('title', () => { V.defCb = null; V.defHome = false; V.defOut = T(); dropShim(); if (res) { res.remove(); res = null; } });
    try { const mq = matchMedia('(orientation:landscape) and (max-height:500px)'); const onRot = () => { if (mq.matches) doPause(); }; mq.addEventListener ? mq.addEventListener('change', onRot) : mq.addListener(onRot); } catch (e) { /* */ }
    document.addEventListener('visibilitychange', () => { if (document.hidden) doPause(); });
  };
  // 言葉の口は全て空（呼ぶ側を壊さないために残す）
  UI.banner = UI.tag = UI.clearPrompt = UI.cutin = UI.ending = UI.hud = () => {};
  UI.wipe = (k, done) => { done && done(); };   // 暗転は main.js が差し替える
  UI.showTitle = (cb) => {
    if (R.home && R.home.title) { applySound(); title = R.home.title(cb); title._home = true; return; }
    if (title) title.remove(); applySound();
    title = el('ti', '<h1>風切</h1><div class="en">KAZAKIRI</div>');
    title._go = () => { if (!title) return; title.remove(); title = null; cb.onStart && cb.onStart(); };
    title.addEventListener('pointerdown', (e) => { e.stopPropagation(); title._go(); }, { once: true });
    // 環（エンドレス。docs/86 §4）の入口：ステージ 1 をクリアしたら、題名の下に輪が出る。触れると環の題名へ（もう一度触れると元へ）。環の中は輪が灯る。点＝越えた層
    { const SGs = R.stages; if (SGs && (SGs.ring || (SGs.ringOpen && SGs.ringOpen()))) { const b = document.createElement('button'); b.className = 'ring' + (SGs.ring ? ' on' : ''); b.setAttribute('aria-label', 'ring'); b.innerHTML = ICON.ring(SGs.ringBest ? SGs.ringBest() : 0);
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); try { location.replace(location.pathname + (SGs.ring ? '' : '?ring')); } catch (er) { /* 動かなくても遊べる */ } }); title.appendChild(b); } }
  };
  // 倒れた：言葉なし。0.5 秒後から 1.1 秒かけて暗くなり、0.7 秒後から触れたらすぐその戦いの始めへ（combat.js の retry）。触れなければ、暗い中で輪が待つ
  //   2026-12-07（docs/100 §5）：home.js に負けの流れ（暗転 → 一字「散」→ 記録の一枚）があれば、それに任せる（ここの暗転と輪は出さない）。V.defCb は検査の道具の waiting() のために残す
  UI.defeat = (cb) => { V.defAt = T(); V.defCb = cb; V.defOut = -9;
    if (R.home && R.home.lose) { V.defHome = true; R.home.lose({ onRetry: (cont) => { V.defCb = null; V.defHome = false; V.defOut = -9; dropShim(); if (cb.onRetry) cb.onRetry(cont === true); } });   // cont：続きの品（docs/134）
      if (!shim) { shim = el('res'); shim.style.display = 'none'; shim._go = () => UI.go(); } UI._resAt = V.defAt; return; }
    dark.style.display = 'block'; if (R.home && R.home.defeatShown) R.home.defeatShown();
    if (!shim) { shim = el('res'); shim.style.display = 'none'; shim._go = () => UI.go(); } UI._resAt = V.defAt; };   // shim＝検査の道具（#ui .res の _go を呼ぶ）のための見えない口。画面には何も出さない
  const dropShim = () => { if (shim) { shim.remove(); shim = null; } };
  // 勝ち抜いた：言葉なし。光の状態（日が差す）を見せたまま、1.2 秒後から題名だけを戻す。触れたら始めから
  UI.result = (d, cb) => {
    if (!d || !d.win) return;   // 負けは UI.defeat（combat.js は呼ばない）
    if (res) res.remove(); res = el('res', '<h1>風切</h1><div class="en">KAZAKIRI</div>'); V.resAt = T();
    res._go = () => { if (!res || T() - V.resAt < 1.0) return; res.remove(); res = null; cb.onRetry && cb.onRetry(); };
    res.addEventListener('pointerdown', (e) => { e.stopPropagation(); res._go(); });
    UI._resAt = V.resAt;
  };
  // 待っている物を進める（指・キー・検査の道具が同じ口を使う）。進めたら true
  UI.go = () => {
    if (title && title._home) { if (title.parentNode && R.home.go()) { title = null; return true; } title = null; }
    else if (title) { title._go(); return true; }
    if (R.home && R.home.kind() && R.home.kind() !== 'pause' && R.home.go()) return true;
    if (V.defCb && !V.defHome && T() - V.defAt >= 0.7) { const cb = V.defCb; V.defCb = null; V.defOut = T(); dropShim(); if (cb.onRetry) cb.onRetry(); return true; }
    if (res && T() - V.resAt >= 1.0) { res._go(); return true; }
    return false;
  };
  UI.waiting = () => ((title && (!title._home || title.parentNode)) ? 'title' : V.defCb ? 'defeat' : res ? 'win' : '');
  UI.doPause = doPause; UI.saveMotion = saveMot; UI.ringIcon = ICON.ring;
  UI._pauseEnd = () => {};
  window.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && UI.waiting()) UI.go(); });
  UI.pause = (cb) => {
    if (R.home && R.home.pause) { R.home.pause(cb); return; }
    if (!pz) { pz = el('pz', ICON.play); pz.appendChild(motRow()); }
    pz.style.display = 'flex'; pz.onpointerdown = (e) => { e.stopPropagation(); pz.style.display = 'none'; cb.onResume && cb.onResume(); };
  };
  UI.update = (rdt) => {
    const st = R.state, on = st.phase === 'duel' || st.phase === 'intro', now = T(); rdt = rdt || 1 / 60;
    if (R.home && R.home.frame) R.home.frame();
    if (!V.snd && R.audio) { V.snd = true; applySound(); }
    pzb.classList.toggle('on', on && !st.paused && !V.defCb);
    // 自分の体力：視界の端（藍）。傷 20% までは出さない。斬られた瞬間は必ず一度沈む。35% を切ると鼓動の拍（1.5 拍/秒）で脈打つ
    { const hp = st.hero && st.hero.maxHp ? clamp(st.hero.hp / st.hero.maxHp, 0, 1) : 1, d = on || st.phase === 'over' ? 1 - hp : 0;
      V.kick = Math.max(0, V.kick - rdt * 2.2); V.beat += rdt * 1.5;
      const ph = V.beat % 1, pulse = hp < 0.35 && on ? 0.5 * (Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.abs(ph - 0.22) * 14)) : 0;
      const want = clamp((d - 0.2) / 0.6, 0, 1) * 0.86 + 0.3 * V.kick * (on ? 1 : 0) + 0.14 * pulse;
      V.vg += (clamp(want, 0, 1) - V.vg) * (1 - Math.exp(-rdt * 9)); const a = V.vg < 0.004 ? 0 : V.vg;
      vg.style.opacity = a.toFixed(3);
      UI.vital = { hp, on, pulse, kick: V.kick }; }   // 板の灯（signs.js）が同じ値・同じ拍を読む（docs/100 §6.3）
    // 比べる用の細い 1 本（?bar）
    if (bar) { const e = st.enemy, p = e ? clamp(e.posture, 0, 1) : 0; bar.style.opacity = on && p > 0.02 ? 0.55 : 0; barL.style.width = (100 * p).toFixed(1) + '%'; }
    // 教えの止めの間だけ、指の形（下へ／上へ）。止まって 0.25 秒してから出す（まず「止まった」を見せる）。違う入力には一度ふくらんで応える
    { const hk = on ? (st.hold || '') : ''; if (hk !== V.hint) { V.hint = hk; V.hintAt = now; if (hk) { hint.classList.toggle('up', hk === 'cut' || hk === 'kaze'); hint.classList.toggle('side', hk === 'mawari'); hint.classList.toggle('far', hk === 'kaze'); } }   // 回り斬り＝左右へ（指の形が横へ流れる）、風乗り＝上へ長く速く
      hint.style.opacity = V.hint && now - V.hintAt > 0.25 ? 1 : 0;
      const nd = now - V.nudgeAt < 0.28; if (nd !== hint.classList.contains('nudge')) hint.classList.toggle('nudge', nd); }
    // 倒れた後の暗転と、待ちの輪
    { let k = 0; if (V.defCb && !V.defHome) k = clamp((now - V.defAt - 0.5) / 1.1, 0, 1) * 0.8; else if (V.defOut > 0) { k = clamp(1 - (now - V.defOut) / 0.3, 0, 1) * (dark._k || 0); if (k <= 0) { V.defOut = -9; dark.style.display = 'none'; } }
      if (V.defCb) dark._k = k; dark.style.opacity = k.toFixed(3);
      const tp = (!!title && !title._home) || (!!V.defCb && !V.defHome && now - V.defAt > 1.3) || (!!res && now - V.resAt > 2.2); if (tp !== V.tapOn) { V.tapOn = tp; tap.style.opacity = tp ? 1 : 0; } }
    if (res) res.style.opacity = clamp((now - V.resAt - 1.2) / 1.2, 0, 1).toFixed(3);
  };
})();
