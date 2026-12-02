// ui.js（縦切り）：静かな最小限の画面。体力（主人公）と相手の体幹だけ。教えの文字（TAP はじけ／弾くと、斬れる 等）は combat.js の台本どおり出す。
// 書体は明朝（Shippori Mincho、無ければ端末の明朝）。細い線と小さな字、画面の端に寄せる（docs/68 柱8・10：記号で画面を覆わない）。
// 時計は R.time.real（実時間）。setTimeout を使わない＝コマ送りの撮影でも同じに写る。
(() => {
  const R = window.RIDE, UI = R.ui = R.ui || {};
  let root, hud, hpL, poL, poName, ban, rule, tag, title, res, pz;
  const T = () => R.time.real;
  const css = `
  #ui{font-family:'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif;color:#fff8ee;letter-spacing:.08em}
  #ui .hud{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .6s}
  #ui .hp{position:fixed;left:max(22px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:min(26vw,220px)}
  #ui .po{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);width:min(30vw,260px);text-align:center}
  #ui .lab{font-size:11px;opacity:.78;text-shadow:0 0 6px rgba(40,20,60,.6);margin-bottom:5px}
  #ui .bar{height:2px;background:rgba(255,255,255,.18);position:relative;overflow:hidden;border-radius:1px}
  #ui .bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#fff4e0,#ffd9a0);box-shadow:0 0 6px rgba(255,220,170,.8)}
  #ui .po .bar i{left:auto;right:50%;transform-origin:right}
  #ui .ban{position:fixed;left:0;right:0;top:17%;text-align:center;font-size:clamp(18px,3.4vw,30px);text-shadow:0 0 14px rgba(80,40,90,.8),0 0 2px rgba(40,20,50,.9);opacity:0;pointer-events:none}
  #ui .ban.round{top:24%;font-size:clamp(16px,2.6vw,22px);letter-spacing:.4em}
  #ui .rule{position:fixed;left:0;right:0;top:25%;text-align:center;font-size:clamp(22px,4.2vw,40px);letter-spacing:.3em;text-shadow:0 0 18px rgba(80,40,90,.9);opacity:0;pointer-events:none}
  #ui .rule b{font-weight:inherit;color:#ffe2a8;text-shadow:0 0 12px rgba(255,190,110,.9),0 0 18px rgba(80,40,90,.9)}
  #ui .tag{position:fixed;left:0;right:0;text-align:center;top:10%;font-size:15px;color:#ffc2b4;text-shadow:0 0 8px rgba(60,20,40,.9);opacity:0;pointer-events:none}
  #ui .ti{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(20,18,50,.25),rgba(40,20,40,.55));cursor:pointer}
  #ui .ti h1{font-weight:500;font-size:clamp(34px,7vw,64px);letter-spacing:.5em;margin:0 0 .2em .5em;text-shadow:0 0 22px rgba(255,190,140,.55)}
  #ui .ti p{margin:.4em;font-size:13px;opacity:.8}
  #ui .res{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(20,16,40,.28);opacity:0;transition:opacity 1.2s}
  #ui .res h2{font-weight:500;font-size:clamp(26px,5vw,44px);letter-spacing:.5em;margin:0 0 .4em .5em}
  #ui .res button,#ui .pz button{font:inherit;color:#fff8ee;background:none;border:1px solid rgba(255,248,238,.5);padding:.5em 1.6em;margin:.4em;letter-spacing:.2em;border-radius:2px}
  #ui .pz{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(20,16,40,.5)}`;
  const el = (cls, html, par) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; (par || root).appendChild(d); return d; };
  const B = { ban: { t: -9, d: 0 }, rule: { t: -9, d: 0 }, tag: { t: -9, d: 0 } };
  UI.init = (host) => {
    root = host; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    hud = el('hud'); const hp = el('hp', '<div class="lab">ナギ</div><div class="bar"><i></i></div>', hud); hpL = hp.querySelector('i');
    const po = el('po', '<div class="lab">定速会</div><div class="bar"><i></i><i style="left:50%;right:auto;transform-origin:left"></i></div>', hud); poL = po.querySelectorAll('i'); poName = po.querySelector('.lab');
    ban = el('ban'); rule = el('rule'); tag = el('tag');
    R.bus.on('miss', (d) => { if (!d || d.guard) return; const w = d.why === 'early' ? '早い' : d.why === 'late' ? '遅い' : d.attack === 'slash' ? '技違い ── TAP はじけ' : d.attack === 'thrust' ? '技違い ── ↓ かがめ' : '技違い ── ↑ とべ'; tag.textContent = w; B.tag = { t: T(), d: 1.0 }; });
    R.bus.on('guard', () => { tag.textContent = '受け ── 早い'; B.tag = { t: T(), d: 0.9 }; });
  };
  UI.banner = (text, kind) => {
    if (kind === 'rule') { rule.innerHTML = String(text).replace('斬れる', '<b>斬れる</b>'); B.rule = { t: T(), d: 2.4 }; return; }
    ban.className = 'ban ' + (kind || ''); ban.textContent = String(text).replace(' — ', '　').replace('！', ''); B.ban = { t: T(), d: kind === 'round' ? 2.0 : kind === 'prompt' ? 1.4 : 1.6 };
  };
  UI.cutin = () => {};
  UI.showTitle = (cb) => {
    if (title) title.remove(); title = el('ti', '<h1>鈍</h1><p>NAMAKURA ── 縦切り</p><p style="margin-top:2.4em">画面をタップ</p><p style="font-size:11px;opacity:.6">音を出すとより楽しめます</p>');
    title.addEventListener('pointerdown', (e) => { e.stopPropagation(); title.remove(); title = null; cb.onStart && cb.onStart(); }, { once: true });
  };
  UI.result = (d, cb) => {
    if (res) res.remove(); res = el('res', `<h2>${d.win ? '勝ち' : '倒れた'}</h2><p style="font-size:13px;opacity:.8">${d.win ? '一拍 ' + d.perfects + '　' + Math.round(d.time) + ' 秒' : (d.tip || '')}</p><div><button data-a="retry">もう一度</button></div>`);
    res.addEventListener('pointerdown', (e) => e.stopPropagation());
    res.querySelector('button').onclick = () => { res.remove(); res = null; cb.onRetry && cb.onRetry(); };
    UI._resAt = T();
  };
  UI.wipe = (k, done) => { done && done(); };
  UI.ending = () => {};
  UI.pause = (cb) => { if (!pz) { pz = el('pz', '<div style="letter-spacing:.4em;margin-bottom:1em">休み</div><button>つづける</button>'); pz.addEventListener('pointerdown', (e) => e.stopPropagation()); } pz.style.display = 'flex'; pz.querySelector('button').onclick = () => { pz.style.display = 'none'; cb.onResume && cb.onResume(); }; };
  const fade = (b, inT = 0.12, outT = 0.35) => { const a = T() - b.t; if (a < 0 || a > b.d) return 0; return Math.min(1, a / inT, (b.d - a) / outT); };
  UI.update = () => {
    const st = R.state, on = st.phase === 'duel' || st.phase === 'intro';
    hud.style.opacity = on ? 1 : 0;
    hpL.style.width = (100 * st.hero.hp / st.hero.maxHp).toFixed(1) + '%';
    const e = st.enemy; const p = e ? Math.min(1, e.posture) : 0; poL[0].style.width = poL[1].style.width = (50 * p).toFixed(1) + '%';   // 体幹：中央から両側へ伸びる（満ちると崩れる）
    ban.style.opacity = fade(B.ban); rule.style.opacity = fade(B.rule, 0.2, 0.6); tag.style.opacity = fade(B.tag, 0.06, 0.3);
    if (res) res.style.opacity = Math.min(1, (T() - UI._resAt) / 1.2);
  };
  UI.hud = () => {};
})();
