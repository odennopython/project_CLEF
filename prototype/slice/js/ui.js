// ui.js（縦切り）：静かな最小限の画面。体力（主人公）と相手の体幹だけ。教えの文字は combat.js の台本どおり出す。docs/75 §10。
// 書体：読ませる言葉（題・場所・規則の一文・勝ち負け）は明朝（Shippori Mincho）、一目で取る言葉（促し・失敗の札・名前）はゴシック（Zen Kaku Gothic New）。
// 置き場：言葉は一か所（主人公の左上の「教えの枠」）だけに出す＝2行が重ならない。夕空の明るい中央を避け、街の暗い側に置き、薄い藍の帯（ぼかした楕円）を敷く。
// 出す順と消す時：新しい言葉が古い言葉を置き換える。促しは、その動詞をした瞬間（弾いた・斬った・抜けた・とどめ・斬られた・差が閉じた）に消す。規則の一文は促しに消されない。
// 時計は R.time.real（実時間）。setTimeout を使わない＝コマ送りの撮影でも同じに写る。
(() => {
  const R = window.RIDE, UI = R.ui = R.ui || {};
  let quiet = false, root, hud, hpL, poL, po, teach, say, tag, title, res, pz;
  const T = () => R.time.real;
  const INK = '24,17,46';
  const MIN = "'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP',serif";
  const GO = "'Zen Kaku Gothic New','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','YuGothic','Noto Sans JP',sans-serif";
  const css = `
  #ui{font-family:${GO};color:#fff8ee;letter-spacing:.08em;font-feature-settings:"palt"}
  #ui .hud{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .6s}
  #ui .lab{font-size:12px;font-weight:500;letter-spacing:.18em;opacity:.9;text-shadow:0 1px 2px rgba(${INK},.9),0 0 8px rgba(${INK},.7);margin-bottom:6px}
  #ui .bar{height:3px;background:rgba(${INK},.45);box-shadow:0 0 0 1px rgba(${INK},.25);position:relative;overflow:hidden;border-radius:2px}
  #ui .bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#fff4e0,#ffd9a0);box-shadow:0 0 6px rgba(255,220,170,.7)}
  #ui .hp{position:fixed;left:max(22px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));width:min(24vw,200px)}
  #ui .po{position:fixed;right:max(22px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));width:min(24vw,200px);text-align:right;padding:6px 10px 8px;margin:-6px -10px;background:radial-gradient(closest-side,rgba(${INK},.38),rgba(${INK},0))}
  #ui .po .bar i{left:auto;right:50%}
  #ui .po.full .bar i{background:#ffe6b8;box-shadow:0 0 10px rgba(255,210,150,.95)}
  #ui .teach{position:fixed;right:62%;top:24%;display:flex;flex-direction:column;align-items:flex-end;pointer-events:none;max-width:56%}
  #ui .say,#ui .tag{position:relative;white-space:nowrap;opacity:0;text-shadow:0 1px 2px rgba(${INK},.85),0 0 12px rgba(${INK},.55)}
  #ui .say::before,#ui .tag::before{content:"";position:absolute;inset:-.55em -1.6em -.55em -2.2em;z-index:-1;background:radial-gradient(closest-side,rgba(${INK},.6),rgba(${INK},.46) 55%,rgba(${INK},0));border-radius:50%}
  #ui .say{font-size:clamp(19px,3.2vw,30px);font-weight:700;letter-spacing:.14em;line-height:1.3}
  #ui .say .k{font-size:.62em;font-weight:500;letter-spacing:.2em;opacity:.92;margin-right:.7em;vertical-align:.18em}
  #ui .say .k.r{margin:0 0 0 .7em}
  #ui .say.m{font-family:${MIN};font-weight:500;letter-spacing:.22em}
  #ui .say.m b{font-weight:inherit;color:#ffe2a8}
  #ui .say.round{font-size:clamp(16px,2.4vw,22px);letter-spacing:.5em}
  #ui .tag{margin-top:.9em;font-size:clamp(13px,1.9vw,17px);font-weight:500;letter-spacing:.16em;display:flex;align-items:center;gap:.6em}
  #ui .tag svg{display:block;overflow:visible;filter:drop-shadow(0 1px 1.5px rgba(${INK},.9))}
  #ui .ti,#ui .res,#ui .pz{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;text-shadow:0 1px 2px rgba(${INK},.7),0 0 18px rgba(${INK},.5)}
  #ui .ti{background:radial-gradient(ellipse at 50% 46%,rgba(${INK},.38),rgba(${INK},.12) 60%,rgba(${INK},.32))}
  #ui .ti h1,#ui .res h2{font-family:${MIN};font-weight:500;margin:0;padding-left:.5em;letter-spacing:.5em}
  #ui .ti h1{font-size:clamp(40px,8vw,72px);text-shadow:0 0 24px rgba(255,190,140,.45),0 1px 3px rgba(${INK},.8)}
  #ui .ti .en{font-size:11px;letter-spacing:.6em;opacity:.75;margin:.6em 0 0 .6em}
  #ui .go{margin-top:2.6em;font-size:13px;letter-spacing:.35em;opacity:.9}
  #ui .ti .snd{font-size:11px;opacity:.6;margin-top:.8em;letter-spacing:.2em}
  #ui .res{background:radial-gradient(ellipse at 50% 46%,rgba(${INK},.5),rgba(${INK},.2) 65%,rgba(${INK},.4));opacity:0}
  #ui .res h2{font-size:clamp(28px,5vw,46px)}
  #ui .res .sub{font-size:14px;letter-spacing:.2em;margin-top:1.1em;opacity:.92}
  #ui .pz{background:rgba(${INK},.55);display:none}
  #ui .pz .h{font-family:${MIN};letter-spacing:.5em;font-size:22px;margin-bottom:1.2em}
  #ui .go{animation:uiBreath 2.4s ease-in-out infinite}
  @keyframes uiBreath{0%,100%{opacity:.55}50%{opacity:.95}}`;
  const el = (cls, html, par) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; (par || root).appendChild(d); return d; };
  const S = { say: { t: -9, d: 0, kind: '', text: '', out: 0 }, tag: { t: -9, d: 0, out: 0 } };

  // ── 失敗の札の印（文字に頼らない）：時刻の物差し（窓＝暖色の太い線、着弾＝縦の刻み、押した時＝点）と、正しい動詞の形 ──
  const WIN = { slash: [-0.16, 0.06], thrust: [-0.44, 0.03], sweep: [-0.5, 0.03] };
  const svg = (w, h, body) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  function ruler(attack, off) {
    const W = 84, H = 16, x0 = 52, k = 70, X = (s) => Math.max(3, Math.min(W - 3, x0 + s * k)), w = WIN[attack] || WIN.slash;
    return svg(W, H, `<line x1="2" y1="8" x2="${W - 2}" y2="8" stroke="rgba(255,248,238,.45)" stroke-width="1"/>` +
      `<line x1="${X(w[0])}" y1="8" x2="${X(w[1])}" y2="8" stroke="#ffd9a0" stroke-width="3" stroke-linecap="round"/>` +
      `<line x1="${x0}" y1="2" x2="${x0}" y2="14" stroke="#fff8ee" stroke-width="1.5"/>` +
      `<circle cx="${X(off)}" cy="8" r="3.6" fill="#fff8ee" stroke="rgb(${INK})" stroke-width="1.2"/>`);
  }
  function verbIcon(a) {   // 正しい答えの形（促しと同じ形：TAP＝輪、↓、↑）
    const c = '#ffd9a0';
    if (a === 'slash') return svg(18, 18, `<circle cx="9" cy="9" r="7" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="9" cy="9" r="2.4" fill="${c}"/>`);
    const up = a === 'sweep', y0 = up ? 16 : 2, y1 = up ? 3 : 15, hy = up ? 8 : 10;
    return svg(18, 18, `<line x1="9" y1="${y0}" x2="9" y2="${y1}" stroke="${c}" stroke-width="2" stroke-linecap="round"/><polyline points="4,${hy} 9,${y1} 14,${hy}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  function greedIcon() {   // 差の中で斬りすぎた：差（暖色の線）の中の2点と、差の外へ出た3点目（珊瑚色）
    return svg(84, 16, `<line x1="4" y1="8" x2="54" y2="8" stroke="#ffd9a0" stroke-width="3" stroke-linecap="round"/><line x1="54" y1="2" x2="54" y2="14" stroke="#fff8ee" stroke-width="1.5"/>` +
      `<circle cx="18" cy="8" r="3" fill="#fff8ee"/><circle cx="36" cy="8" r="3" fill="#fff8ee"/><circle cx="68" cy="8" r="3.6" fill="#ff9c86" stroke="rgb(${INK})" stroke-width="1.2"/>`);
  }
  const VERB = { slash: 'はじけ', thrust: 'かがめ', sweep: 'とべ' }, NOUN = { slash: 'はじき', thrust: 'かがみ', sweep: 'とび' }, ATK = { slash: '横斬り', thrust: '突き', sweep: '足払い' };
  function showTag(html, dur, kind) { tag.innerHTML = html; S.tag = { t: T(), d: dur || 1.3, out: 0, kind: kind || '' }; }
  function onMiss(d) {
    if (!d) return; const a = d.attack || 'slash';
    if (d.greed) { showTag(`<span>欲張った</span>${greedIcon()}`, 1.5); return; }
    if (d.guard) { showTag(`<span>受け　早い</span>${ruler(a, d.off != null ? d.off : -0.25)}`, 1.1); return; }
    if (d.why === 'early') { showTag(`<span>${NOUN[a]}　早い</span>${ruler(a, d.off != null ? d.off : -0.4)}`); return; }
    if (d.why === 'late') { showTag(`<span>${NOUN[a]}　遅い</span>${ruler(a, d.off != null ? d.off : 0.15)}`); return; }
    if (d.why === 'wrong') { showTag(`<span>${ATK[a]}</span><span style="opacity:.6">→</span>${verbIcon(a)}<span>${VERB[a]}</span>`, 1.4, 'wrong'); }
  }

  // ── 教えの枠の文字 ──
  // combat.js の文字（'TAP — はじけ！' 'SWIPE → — 斬れ！' 'とどめ！ — ← SWIPE'）を、操作の印（小さく）と動詞（大きく）に分ける
  function fmt(text) {
    const parts = String(text).replace(/！/g, '').split(/\s+—\s+/);
    if (parts.length < 2) return { html: esc(parts[0]) };
    const isKey = (s) => /TAP|SWIPE|[←→↑↓]/.test(s), k0 = isKey(parts[0]);
    return { html: k0 ? `<span class="k">${esc(parts[0])}</span>${esc(parts[1])}` : `${esc(parts[0])}<span class="k r">${esc(parts[1])}</span>` };
  }
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function setSay(kind, text, dur) {
    const B = S.say, now = T(), vis = now - B.t < B.d && !B.out;
    if (B.kind === 'rule' && vis && kind !== 'rule' && kind !== 'prompt') return;   // 規則の一文は、促し以外には上書きさせない
    if (vis && B.kind === kind && B.text === text) { B.d = Math.max(B.d, now - B.t + dur); return; }   // 同じ促しの出し直し（教えの止めの間の繰り返し）＝延ばすだけ
    say.className = 'say' + (kind === 'rule' || kind === 'round' ? ' m' : '') + (kind === 'round' ? ' round' : '');
    say.innerHTML = kind === 'rule' ? esc(text).replace('斬れる', '<b>斬れる</b>') : kind === 'round' ? esc(text) : fmt(text).html;
    S.say = { t: now, d: dur, kind, text, out: 0 };
  }
  function clearPrompt() { const B = S.say; if (B.kind === 'prompt' && !B.out && T() - B.t < B.d) B.out = T(); }   // 促しはその動詞をした瞬間に消す（0.18 秒で）
  function clearAll() { const n = T(); if (!S.say.out && n - S.say.t < S.say.d) S.say.out = n; if (!S.tag.out && n - S.tag.t < S.tag.d) S.tag.out = n; }

  UI.init = (host) => {
    root = host; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    hud = el('hud'); const hp = el('hp', '<div class="lab">ナギ</div><div class="bar"><i></i></div>', hud); hpL = hp.querySelector('i');
    po = el('po', '<div class="lab">定速会</div><div class="bar"><i></i><i style="left:50%;right:auto"></i></div>', hud); poL = po.querySelectorAll('i');
    teach = el('teach'); say = el('say', '', teach); tag = el('tag', '', teach);
    R.bus.on('miss', onMiss);
    R.bus.on('playerHit', (d) => { clearPrompt(); if (d && d.greed && !d.why) onMiss({ greed: true }); });
    ['parry', 'guard', 'dodge', 'finisher', 'gapclose'].forEach((e) => R.bus.on(e, clearPrompt));
    R.bus.on('slash', (d) => { if (d && d.hit) clearPrompt(); });
    ['gameover', 'stage:clear', 'title'].forEach((e) => R.bus.on(e, clearAll));
    R.bus.on('finisher', () => { quiet = true; }); ['finisher:resume', 'duel:start', 'title'].forEach((e) => R.bus.on(e, () => { quiet = false; }));   // とどめの止め絵と静けさの間は、体力と体幹の帯も引っ込める（docs/68 §3.3-2）
    R.bus.on('duel:start', () => { const n = R.state.enemy && R.state.enemy.name; if (n) po.querySelector('.lab').textContent = n; });
    window.addEventListener('keydown', (ev) => { if (ev.code !== 'Space' && ev.code !== 'Enter') return; if (res && res._go) res._go(); else if (title && title._go) title._go(); });
  };
  UI.banner = (text, kind) => {
    kind = kind || 'hint';
    if (kind === 'rule') return setSay('rule', text, 2.4);
    if (kind === 'round') return setSay('round', text, 2.0);
    if (kind === 'prompt' && S.tag.kind === 'wrong' && T() - S.tag.t < 0.05) S.tag.d = 0;   // 操作違いの札と救済の促しが同じことを言う時は、大きい促しだけ（2行で同じことを言わない）
    setSay(kind, text, kind === 'prompt' ? 4.5 : 1.6);   // 促しは「した瞬間」に消える。最長 4.5 秒（教えの止め・斬るまで待つ差のあいだ残る）
  };
  UI.cutin = () => {};
  UI.showTitle = (cb) => {
    if (title) title.remove(); title = el('ti', '<h1>鈍</h1><div class="en">NAMAKURA</div><div class="go">画面をタップ</div><div class="snd">音を出して遊べます</div>');
    title._go = () => { if (!title) return; title.remove(); title = null; cb.onStart && cb.onStart(); };
    title.addEventListener('pointerdown', (e) => { e.stopPropagation(); title._go(); }, { once: true });
  };
  // 結果：画面のどこをタップしても、すぐやり直す（原理20。出てから 0.25 秒は、斬られた勢いの指を拾わない）
  UI.result = (d, cb) => {
    if (res) res.remove();
    const sub = d.win ? `一拍 ${d.perfects}　${Math.round(d.time)} 秒` : esc(d.tip || '');
    res = el('res', `<h2>${d.win ? '勝ち' : '倒れた'}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}<div class="go">タップで もう一度</div>`);
    const at = T(); res._go = () => { if (!res || T() - at < 0.25) return; res.remove(); res = null; cb.onRetry && cb.onRetry(); };
    res.addEventListener('pointerdown', (e) => { e.stopPropagation(); res._go(); });
    UI._resAt = at;
  };
  UI.wipe = (k, done) => { done && done(); };
  UI.ending = () => {};
  UI.pause = (cb) => { if (!pz) { pz = el('pz', '<div class="h">休み</div><div class="go">タップで つづける</div>'); } pz.style.display = 'flex'; pz.onpointerdown = (e) => { e.stopPropagation(); pz.style.display = 'none'; cb.onResume && cb.onResume(); }; };
  const fade = (b, inT, outT) => { const n = T(), a = n - b.t; if (a < 0 || a > b.d) return 0; let v = Math.min(1, a / inT, (b.d - a) / outT); if (b.out) v = Math.min(v, Math.max(0, 1 - (n - b.out) / 0.18)); return v; };
  UI.update = () => {
    const st = R.state, on = st.phase === 'duel' || st.phase === 'intro';
    hud.style.opacity = on && !quiet ? 1 : 0;
    hpL.style.width = (100 * st.hero.hp / st.hero.maxHp).toFixed(1) + '%';
    const e = st.enemy, p = e ? Math.min(1, e.posture) : 0; poL[0].style.width = poL[1].style.width = (50 * p).toFixed(1) + '%';   // 体幹：中央から両側へ伸びる（満ちると崩れる）
    po.classList.toggle('full', p >= 0.999);
    say.style.opacity = on ? fade(S.say, 0.12, 0.35) : 0; tag.style.opacity = on ? fade(S.tag, 0.06, 0.3) : 0;
    if (res) res.style.opacity = Math.min(1, (T() - UI._resAt) / 0.35);
  };
  UI.hud = () => {};
})();
