// ui.js（slice2＝縦画面の版、docs/77 §4・docs/78）：上＝相手の名と体幹（ノッチの下）／空の下の帯＝言葉は一か所／左の縁の中ほど＝自分の体力／下 3 割＝親指の場所（何も置かない。置いた指の所に薄い輪だけ）。
// 以下は元の説明（書体・出す順・時計は同じ）：
// ui.js（縦切り）：静かな最小限の画面。体力（主人公）と相手の体幹だけ。教えの文字は combat.js の台本どおり出す。docs/75 §11。
// 書体：読ませる言葉（題・場所・規則の一文・勝ち負け）は明朝（Shippori Mincho）、一目で取る言葉（促し・失敗の札・名前）はゴシック（Zen Kaku Gothic New）。
// 置き場：言葉は一か所（主人公の左上の「教えの枠」）だけに出す＝2行が重ならない。夕空の明るい中央を避け、街の暗い側に置き、薄い藍の帯（ぼかした楕円）を敷く。
// 出す順と消す時：新しい言葉が古い言葉を置き換える。促しは、その動詞をした瞬間（弾いた・斬った・抜けた・とどめ・斬られた・差が閉じた）に消す。規則の一文は促しに消されない。
// 時計は R.time.real（実時間）。setTimeout を使わない＝コマ送りの撮影でも同じに写る。
(() => {
  const R = window.RIDE, UI = R.ui = R.ui || {};
  let quiet = false, pzb, root, hud, hpL, poL, po, teach, say, tag, title, res, pz, stk, knob, hint;
  const T = () => R.time.real;
  // ── 揺れ・閃光を弱める設定（docs/76 の3、[66] §2 安全）。端末が「視差効果を減らす」なら既定を弱く。保存は localStorage（読めなくても動く） ──
  const MKEY = 'slice.motion', MOT = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(MKEY) || 'null'); } catch (e) { /* */ }
    let red = false; try { red = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* */ }
    return Object.assign({ flash: red ? 'low' : 'normal', shake: red ? 'low' : 'normal' }, o || {}); })();
  R.cfg = R.cfg || {}; R.cfg.motion = MOT;   // combat.js の flashK・shakeK が読む（cam.js・main.js の白飛びと露出の跳ねは未対応＝docs/75 §11）
  const saveMot = () => { try { localStorage.setItem(MKEY, JSON.stringify(MOT)); } catch (e) { /* */ } };
  const MOPT = { flash: [['normal', 'ふつう'], ['low', '弱く'], ['off', '切る']], shake: [['normal', 'ふつう'], ['low', '弱く'], ['off', '切る']] };
  function motRow() {
    const d = document.createElement('div'); d.className = 'mot';
    const draw = () => { d.innerHTML = ['flash', 'shake'].map((k) => `<span class="mk">${k === 'flash' ? '光' : '揺れ'}</span>` + MOPT[k].map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${MOT[k] === v ? 'on' : ''}">${l}</button>`).join('')).join('<span class="sp"></span>'); };
    draw(); d.addEventListener('pointerdown', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; MOT[b.dataset.k] = b.dataset.v; saveMot(); draw(); });
    return d;
  }
  // ── 読み込みの表示：chars.js／main.js が R.bus.emit('load', { who: 'hero'|'enemy', p: 0..1, state: 'fetch'|'retry'|'mirror'|'standin'|'done' }) を出す。
  //    main.js が #load の文（MB）を書くので、こちらは別の要素（細い線と状態の一言、失敗の「もう一度」）。イベントが来なければ何も出さない ──
  const LP = { hero: 0, enemy: 0 }; let ldp = null;
  function loadShow(d) {
    if (!document.getElementById('load') || !d) return;
    if (!ldp) { ldp = document.createElement('div'); ldp.style.cssText = "position:fixed;left:0;right:0;top:calc(50% + 26px);display:flex;flex-direction:column;align-items:center;color:rgba(255,248,238,.72);font:11px/1.6 " + MIN + ";letter-spacing:.25em;pointer-events:none;z-index:8";
      ldp.innerHTML = '<div style="width:min(40vw,240px);height:2px;background:rgba(255,248,238,.16);border-radius:1px;overflow:hidden"><i style="display:block;height:100%;width:0;background:#ffd9a0;transition:width .3s"></i></div><div class="lm" style="margin-top:10px;min-height:1.6em"></div><button style="display:none;margin-top:10px;font:inherit;font-size:13px;color:#fff8ee;background:none;border:1px solid rgba(255,248,238,.5);padding:.4em 1.6em;letter-spacing:.3em;pointer-events:auto">もう一度</button>';
      ldp.querySelector('button').onclick = () => location.reload(); document.body.appendChild(ldp); }
    if (d.who && d.p != null) LP[d.who] = d.state === 'retry' || d.state === 'mirror' ? 0 : Math.max(0, Math.min(1, d.p));
    ldp.querySelector('i').style.width = (50 * (LP.hero + LP.enemy)).toFixed(0) + '%';
    const m = { retry: 'もう一度 取りに行きます', mirror: '別の写しから 取っています', standin: '代わりの姿で 始めます' }[d.state];
    if (m || d.error) ldp.querySelector('.lm').textContent = d.error ? '読み込めませんでした' : m;
    if (d.error) ldp.querySelector('button').style.display = 'block';
  }
  R.bus.on('load', (d) => { try { loadShow(d); } catch (e) { /* */ } });
  window.addEventListener('unhandledrejection', () => { try { loadShow({ error: true }); } catch (e) { /* */ } });
  const loadDone = () => { if (ldp && !document.getElementById('load')) { ldp.remove(); ldp = null; } };
  const INK = '24,17,46';
  const MIN = "'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP',serif";
  const GO = "'Zen Kaku Gothic New','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','YuGothic','Noto Sans JP',sans-serif";
  const ST = 'max(47px,env(safe-area-inset-top))', SB = 'max(34px,env(safe-area-inset-bottom))';   // 安全領域（ノッチ・ホームの線）。机の上の確認でも iPhone と同じ余白を取る
  const css = `
  #ui{font-family:${GO};color:#fff8ee;letter-spacing:.08em;font-feature-settings:"palt"}
  #ui .hud{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s}
  #ui .po{position:absolute;left:22%;right:22%;top:calc(${ST} + 4px);text-align:center}
  #ui .lab{font-family:${MIN};font-size:13px;font-weight:500;letter-spacing:.3em;padding-left:.3em;opacity:.95;text-shadow:0 1px 2px rgba(${INK},.9),0 0 8px rgba(${INK},.7);margin-bottom:7px}
  #ui .lab .ph{font-family:${GO};font-size:8px;letter-spacing:.3em;margin-left:.8em;vertical-align:.25em;opacity:.9}
  #ui .bar{height:5px;background:rgba(${INK},.45);box-shadow:0 0 0 1px rgba(${INK},.25);position:relative;overflow:hidden;border-radius:2px}
  #ui .bar i{position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#fff4e0,#ffd9a0);box-shadow:0 0 6px rgba(255,220,170,.7)}
  #ui .po .bar i{right:50%}#ui .po .bar i+i{left:50%;right:auto}
  #ui .po .bar::after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:#fff}
  #ui .po.full .bar i{background:#ffe6b8;box-shadow:0 0 10px rgba(255,210,150,.95)}
  #ui .hp{position:absolute;left:10px;top:42%;height:20%;width:5px;background:rgba(${INK},.45);box-shadow:0 0 0 1px rgba(${INK},.25);border-radius:2px;overflow:hidden}
  #ui .hp i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(0deg,#bfe9d2,#eafff2);box-shadow:0 0 6px rgba(190,240,215,.7)}
  #ui .hp.low i{background:#ff8a7a}
  #ui .teach{position:absolute;left:0;right:0;top:calc(${ST} + 52px);display:flex;flex-direction:column;align-items:center;pointer-events:none}
  #ui .say,#ui .tag{position:relative;white-space:nowrap;opacity:0;text-shadow:0 1px 2px rgba(${INK},.85),0 0 12px rgba(${INK},.55)}
  #ui .say::before,#ui .tag::before{content:"";position:absolute;inset:-.5em -2em;z-index:-1;background:radial-gradient(closest-side,rgba(${INK},.62),rgba(${INK},.48) 55%,rgba(${INK},0));border-radius:50%}
  #ui .say{font-size:20px;font-weight:700;letter-spacing:.12em;line-height:1.3;display:flex;flex-direction:column;align-items:center}
  #ui .say .k{font-size:12px;font-weight:700;letter-spacing:.25em;color:#ffd9a0;margin-top:.35em}
  #ui .say.m{font-family:${MIN};font-weight:500;letter-spacing:.2em;font-size:24px}
  #ui .say.m b{font-weight:inherit;color:#ffe2a8}
  #ui .say.round{font-size:19px;letter-spacing:.5em;padding-left:.5em}
  #ui .tag{margin-top:1.1em;font-size:15px;font-weight:700;letter-spacing:.14em}
  #ui .tag.perf{font-size:19px;color:#ffe9a8}#ui .tag.miss{color:#ffb9aa}
  #ui .stk{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border:1.5px solid rgba(255,248,238,.3);border-radius:50%;pointer-events:none;display:none}
  #ui .knob{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;background:rgba(255,248,238,.3);border-radius:50%;pointer-events:none;display:none}
  #ui .hint{position:absolute;left:50%;top:76%;width:0;height:0;pointer-events:none;opacity:0}
  #ui .hint i{position:absolute;left:-26px;top:-26px;width:52px;height:52px;border:2px solid rgba(255,248,238,.85);border-radius:50%;box-shadow:0 0 10px rgba(${INK},.7);animation:uiDown .9s ease-in infinite}
  #ui .hint.up i{animation:uiUp .9s ease-in infinite;border-style:solid}#ui .hint.lr i{animation:uiLR 1.4s ease-in-out infinite}
  #ui .hint svg{position:absolute;left:-40px;top:-70px;overflow:visible;filter:drop-shadow(0 1px 2px rgba(${INK},.9))}
  #ui .ti,#ui .res,#ui .pz{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;text-shadow:0 1px 2px rgba(${INK},.7),0 0 18px rgba(${INK},.5)}
  #ui .ti{background:linear-gradient(180deg,rgba(${INK},.34),rgba(${INK},.12) 40%,rgba(${INK},.5) 78%,rgba(${INK},.62));justify-content:flex-start;padding-top:calc(${ST} + 9vh)}
  #ui .ti h1,#ui .res h2{font-family:${MIN};font-weight:500;margin:0;padding-left:.5em;letter-spacing:.5em}
  #ui .ti h1{font-size:64px;text-shadow:0 0 24px rgba(255,190,140,.45),0 1px 3px rgba(${INK},.8)}
  #ui .ti .en{font-size:11px;letter-spacing:.6em;opacity:.75;margin:.6em 0 0 .6em}
  #ui .ti .sub{font-size:12px;letter-spacing:.3em;opacity:.8;margin:1.1em 0 0 .3em;font-family:${MIN}}
  #ui .ti .how{margin-top:auto;margin-bottom:3vh;font-size:13px;line-height:2.3;letter-spacing:.14em;display:grid;grid-template-columns:auto auto;column-gap:1.4em}
  #ui .ti .how b{font-weight:700;color:#ffe2a8;text-align:right}
  #ui .ti .rule{font-family:${MIN};font-size:19px;letter-spacing:.3em;margin-bottom:2.2vh}
  #ui .go{font-size:13px;letter-spacing:.35em;opacity:.9;animation:uiBreath 2.4s ease-in-out infinite}
  #ui .ti .go{margin-bottom:calc(${SB} + 60px)}
  #ui .ti .snd{position:absolute;bottom:calc(${SB} + 36px);font-size:10px;opacity:.6;letter-spacing:.2em}
  #ui .res{background:linear-gradient(180deg,rgba(${INK},.3),rgba(${INK},.62) 45%,rgba(${INK},.4));opacity:0}
  #ui .res h2{font-size:34px}
  #ui .res .sub{font-size:14px;letter-spacing:.2em;margin-top:1.1em;opacity:.92;max-width:84%;text-align:center;line-height:1.8}
  #ui .res .go{margin-top:2.4em}
  #ui .pz{background:rgba(${INK},.6);display:none}
  #ui .pz .h{font-family:${MIN};letter-spacing:.5em;font-size:22px;margin-bottom:1.2em}
  #ui .mot{position:absolute;bottom:calc(${SB} + 4px);left:0;right:0;display:flex;justify-content:center;align-items:center;gap:.2em;font-size:11px;letter-spacing:.12em;opacity:.85;cursor:default}
  #ui .mot button{font:inherit;color:#fff8ee;background:none;border:0;border-bottom:1px solid transparent;padding:.5em .45em;opacity:.6}
  #ui .mot button.on{opacity:1;border-bottom-color:#ffd9a0}
  #ui .mot .mk{opacity:.7;margin-right:.2em}#ui .mot .sp{width:1em}
  #ui .pzb{position:absolute;right:8px;top:calc(${ST} - 6px);width:40px;height:40px;display:flex;align-items:center;justify-content:center;gap:5px;opacity:0;transition:opacity .6s;pointer-events:none}
  #ui .pzb i{display:block;width:3px;height:13px;background:#fff8ee;border-radius:1px;box-shadow:0 0 4px rgba(${INK},.9)}
  #ui .pzb.on{opacity:.5;pointer-events:auto}
  #ui .rot{position:fixed;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:rgba(${INK},.94);font-family:${MIN};letter-spacing:.3em;font-size:16px;pointer-events:auto;z-index:30}
  @media (orientation:landscape) and (max-height:500px){#ui .rot{display:flex}}
  @keyframes uiBreath{0%,100%{opacity:.55}50%{opacity:.95}}
  @keyframes uiTap{0%{transform:scale(.55);opacity:1}70%{transform:scale(1.25);opacity:0}100%{transform:scale(1.25);opacity:0}}
  @keyframes uiDown{0%{transform:translateY(-50px);opacity:0}25%{opacity:1}100%{transform:translateY(50px);opacity:0}}
  @keyframes uiUp{0%{transform:translateY(34px);opacity:0}25%{opacity:1}100%{transform:translateY(-70px);opacity:0}}
  @keyframes uiLR{0%,100%{transform:translateX(-56px)}50%{transform:translateX(56px)}}`;
  const el = (cls, html, par) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; (par || root).appendChild(d); return d; };
  const S = { say: { t: -9, d: 0, kind: '', text: '', out: 0 }, tag: { t: -9, d: 0, out: 0 } };
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function fmt(text) { const parts = String(text).split(/\s+—\s+/); if (parts.length < 2 || !/TAP|FLICK|DRAG|[←→↑↓]/.test(parts[parts.length - 1])) return esc(text); return `${esc(parts.slice(0, -1).join(' — '))}<span class="k">${esc(parts[parts.length - 1])}</span>`; }
  function setSay(kind, text, dur) {
    const B = S.say, now = T(), vis = now - B.t < B.d && !B.out;
    if (B.kind === 'rule' && vis && kind !== 'rule' && kind !== 'prompt') return;   // 規則の一文は、促し以外には上書きさせない
    if (vis && B.kind === kind && B.text === text) { B.d = Math.max(B.d, now - B.t + dur); return; }
    say.className = 'say' + (kind === 'rule' || kind === 'round' ? ' m' : '') + (kind === 'round' ? ' round' : '');
    say.innerHTML = kind === 'rule' ? '<span>' + esc(text).replace('斬れる', '<b>斬れる</b>') + '</span>' : kind === 'round' ? esc(text) : '<span>' + fmt(text).replace('<span class="k">', '</span><span class="k">');
    S.say = { t: now, d: dur, kind, text, out: 0 };
  }
  function clearPrompt() { const B = S.say; if (B.kind === 'prompt' && !B.out && T() - B.t < B.d) B.out = T(); }
  function doPause() { const C = R.combat, st = R.state; if (!C || !C.setPaused || st.paused || !(st.phase === 'duel' || st.phase === 'intro')) return; C.setPaused(true); UI.pause({ onResume: () => C.setPaused(false) }); }
  function clearAll() { const n = T(); if (!S.say.out && n - S.say.t < S.say.d) S.say.out = n; if (!S.tag.out && n - S.tag.t < S.tag.d) S.tag.out = n; }

  UI.init = (host) => {
    loadDone(); root = host; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    hud = el('hud'); const hp = el('hp', '<i></i>', hud); hpL = hp.querySelector('i'); hpL._box = hp;
    po = el('po', '<div class="lab">定速会</div><div class="bar"><i></i><i></i></div>', hud); poL = po.querySelectorAll('i');
    teach = el('teach'); say = el('say', '', teach); tag = el('tag', '', teach);
    stk = el('stk'); knob = el('knob'); hint = el('hint', '<i></i>');
    ['gameover', 'stage:clear', 'title'].forEach((e) => R.bus.on(e, clearAll));
    R.bus.on('finisher:slash', () => { quiet = true; }); ['finisher:resume', 'duel:start', 'title', 'enemy:phase'].forEach((e) => R.bus.on(e, () => { quiet = false; }));   // とどめの二つの画の間は、帯を引っ込める
    R.bus.on('duel:start', (d) => { const n = (d && d.name) || (R.state.enemy && R.state.enemy.name); if (n) po.querySelector('.lab').textContent = n; });
    pzb = el('pzb', '<i></i><i></i>'); pzb.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); doPause(); });
    el('rot', '<div>縦にしてください</div>');
    try { const mq = matchMedia('(orientation:landscape) and (max-height:500px)'); const onRot = () => { if (mq.matches) doPause(); }; mq.addEventListener ? mq.addEventListener('change', onRot) : mq.addListener(onRot); } catch (e) { /* */ }
    document.addEventListener('visibilitychange', () => { if (document.hidden) doPause(); });
  };
  UI.banner = (text, kind) => {
    kind = kind || 'hint';
    if (kind === 'rule') return setSay('rule', text, 2.6);
    if (kind === 'round') return setSay('round', text, 2.0);
    setSay(kind, text, kind === 'prompt' ? 6 : 1.6);
  };
  UI.clearPrompt = clearPrompt;
  UI.tag = (text, cls) => { tag.className = 'tag ' + (cls || ''); tag.textContent = text; S.tag = { t: T(), d: 0.9, out: 0 }; };   // 結果の小札：0.9 秒。新しい札が古い札を置き換える
  UI.cutin = () => {};
  UI.showTitle = (cb) => {
    if (title) title.remove();
    title = el('ti', '<h1>風切</h1><div class="en">KAZEKIRI</div><div class="sub">風を切るのは、板か、刃か。</div><div class="how"><b>下へはじく</b><span>構える。届く直前なら 弾く</span><b>左右へはじく</b><span>避ける。直前なら 見切り</span><b>上へはじく</b><span>斬る。弾いた後は 反撃</span></div><div class="rule">弾くと、斬れる。</div><div class="go">触れて、はじめる</div><div class="snd">画面のどこでも・片手で　音を出して遊べます</div>');
    title._go = () => { if (!title) return; title.remove(); title = null; cb.onStart && cb.onStart(); };
    title.addEventListener('pointerdown', (e) => { e.stopPropagation(); title._go(); }, { once: true });
  };
  UI.result = (d, cb) => {
    if (res) res.remove();
    const all = d.win, sub = d.win ? `一拍 ${d.perfects}　${Math.round(d.time)} 秒　倒れた ${d.deaths || 0}` : esc(d.tip || '');
    const head = d.win ? '勝ち抜いた' : '倒れた', where = !d.win ? `<div class="sub" style="opacity:.75">${d.duel + 1} 戦目　${esc(d.name || '')}</div>` : '';
    res = el('res', `<h2>${head}</h2>${where}${sub ? `<div class="sub">${sub}</div>` : ''}<div class="go">触れて、${all ? 'はじめから' : 'この戦いから もう一度'}</div>`);
    const at = T(); res._go = () => { if (!res || T() - at < 0.25) return; res.remove(); res = null; cb.onRetry && cb.onRetry(); };
    res.addEventListener('pointerdown', (e) => { e.stopPropagation(); res._go(); });
    UI._resAt = at;
  };
  UI.wipe = (k, done) => { done && done(); };
  UI.ending = () => {};
  UI.pause = (cb) => { if (!pz) { pz = el('pz', '<div class="h">休み</div><div class="go">触れて、つづける</div>'); pz.appendChild(motRow()); } pz.style.display = 'flex'; pz.onpointerdown = (e) => { e.stopPropagation(); pz.style.display = 'none'; cb.onResume && cb.onResume(); }; };
  const fade = (b, inT, outT) => { const n = T(), a = n - b.t; if (a < 0 || a > b.d) return 0; let v = Math.min(1, a / inT, (b.d - a) / outT); if (b.out) v = Math.min(v, Math.max(0, 1 - (n - b.out) / 0.18)); return v; };
  let hintKind = '';
  UI.update = () => {
    const st = R.state, on = st.phase === 'duel' || st.phase === 'intro';
    if (ldp) loadDone();
    hud.style.opacity = on && !quiet ? 1 : 0; pzb.classList.toggle('on', on && !st.paused);
    const hp = Math.max(0, st.hero.hp / st.hero.maxHp); hpL.style.height = (100 * hp).toFixed(1) + '%'; hpL._box.classList.toggle('low', hp < 0.35);
    const e = st.enemy, p = e ? Math.min(1, e.posture) : 0; poL[0].style.width = poL[1].style.width = (50 * p).toFixed(1) + '%';   // 体幹：中央から両側へ伸びる（満ちると崩れる）
    po.classList.toggle('full', p >= 0.999);
    if (e && e.phases > 1) { const lab = po.querySelector('.lab'), t = e.name + `<span class="ph">${e.phase === 1 ? '●○' : '●●'}</span>`; if (lab._t !== t) { lab._t = t; lab.innerHTML = t; } }
    say.style.opacity = on ? fade(S.say, 0.12, 0.35) : 0; tag.style.opacity = on && !quiet ? fade(S.tag, 0.05, 0.3) : 0;
    // 置いた指の輪（置いて引いている間だけ）
    const sk = st.stick; if (sk && on) { stk.style.display = knob.style.display = 'block'; stk.style.left = sk.ox + 'px'; stk.style.top = sk.oy + 'px'; knob.style.left = (sk.ox + sk.sx * 56) + 'px'; knob.style.top = (sk.oy - sk.sy * 56) + 'px'; } else if (stk.style.display !== 'none') { stk.style.display = knob.style.display = 'none'; }
    // 教えの止めの間だけ、指の形を親指の場所に出す（下へ流れる輪／上へ流れる輪／左右に動く輪）
    const hk = on ? (st.hold || '') : ''; if (hk !== hintKind) { hintKind = hk; hint.className = 'hint' + (hk === 'cut' ? ' up' : hk === 'move' ? ' lr' : ''); hint.style.opacity = hk ? 1 : 0; }
    if (res) res.style.opacity = Math.min(1, (T() - UI._resAt) / 0.35);
  };
  UI.hud = () => {};
})();
