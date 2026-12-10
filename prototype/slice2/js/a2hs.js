// a2hs.js：ホーム画面への追加の案内（docs/78 §51）。控えめに、一生に一度だけ。
//   出す条件：iPhone／iPad の Safari（他のブラウザ・アプリ内ブラウザは追加できないので出さない）で、ホーム画面から開いていない（standalone でない）。
//            かつ「2 回目以降の起動」か「ステージ1 をクリアした後」で、ホーム（題名の画面）が 2.2 秒見えている時。遊びの最中・クリアの瞬間には出さない。
//   一度出したら二度と出さない（localStorage `kazekiri.a2hs.v1` の shown）。保存が使えない時は出さない（「一度だけ」を守れないため）。
//   起動の数え方：同じタブの読み直し（ステージの移り・ホームへ）は数えない（sessionStorage の印）。
//   見た目は docs/91：藍墨・生成り、明朝、箱・カード・絵文字なし、左上に寄せる（右上は題名、左下は操作）。共有の記号は SVG で描く。
//   確かめ用：?a2hs で条件を無視して出す（保存に印を付けない）。
(function () {
  'use strict';
  const R = window.RIDE, KEY = 'kazekiri.a2hs.v1', Q = new URLSearchParams(location.search), force = Q.has('a2hs');
  let st = null; try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = null; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* */ } };
  if (!st && !force) return;
  if (!st) st = {};
  const ua = navigator.userAgent || '';
  const ios = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = ios && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|YaBrowser|DuckDuckGo|Line\/|FBAN|FBAV|Instagram|MicroMessenger/.test(ua);
  const mm = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const standalone = navigator.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)');
  // 起動の数（同じタブの読み直しは数えない）
  let fresh = true; try { fresh = !sessionStorage.getItem('kz.a2hs'); sessionStorage.setItem('kz.a2hs', '1'); } catch (e) { /* */ }
  if (fresh && !force) { st.n = (st.n || 0) + 1; save(); }
  if (R && R.bus) R.bus.on('stage:clear', () => { const S = R.stages; if (S && !S.ring && S.n === 1 && !st.s1) { st.s1 = 1; save(); } });
  const due = () => force || (safari && !standalone && !st.shown && ((st.n || 0) >= 2 || !!st.s1));
  if (!force && (!safari || standalone || st.shown)) return;

  const css = `
.kz-a2hs{position:absolute;left:var(--gut);top:calc(var(--top) + 10px);max-width:min(210px,calc(100% - var(--gut) - var(--gutR) - 136px));z-index:2;
  padding:2px 0 0 14px;border-left:1px solid var(--hair);font-family:var(--f-min);color:var(--t2);text-shadow:0 1px 12px rgba(var(--ink-rgb),.55);
  opacity:0;transform:translateX(-8px);transition:opacity .7s var(--e-out),transform .9s var(--e-out);pointer-events:none}
.kz-a2hs.in{opacity:1;transform:none;pointer-events:auto}
.kz-a2hs.out{opacity:0;transition:opacity .26s var(--e-in)}
.kz-a2hs h3{margin:0 0 6px;font-size:15px;font-weight:500;letter-spacing:.16em;color:var(--t1)}
.kz-a2hs p{margin:0;font-size:12.5px;line-height:1.9;letter-spacing:.08em;font-feature-settings:'palt'}
.kz-a2hs svg{width:14px;height:17px;vertical-align:-2px;margin:0 3px;stroke:var(--t1);fill:none;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.kz-a2hs button{display:block;height:44px;min-width:44px;margin:2px 0 0 -2px;padding:0 2px;background:none;border:0;font:inherit;font-size:12.5px;letter-spacing:.24em;color:var(--t2);
  -webkit-tap-highlight-color:transparent;transition:opacity .24s,transform .24s}
.kz-a2hs button:active{opacity:.5;transform:translateX(2px);transition-duration:.12s}
@media (prefers-reduced-motion:reduce){.kz-a2hs{transition:opacity .3s linear;transform:none}}`;
  // 共有の記号（iOS の「四角から上へ出る矢」）
  const SHARE = '<svg viewBox="0 0 14 17" aria-label="共有" role="img"><path d="M4.5 6.5H2.5v9.5h9V6.5h-2"/><path d="M7 1.2v9.3M4.3 3.8 7 1.2l2.7 2.6"/></svg>';
  let el = null, timer = 0, seenAt = 0;
  function show(home) {
    if (el) return;
    if (!document.getElementById('kz-a2hs-css')) { const s = document.createElement('style'); s.id = 'kz-a2hs-css'; s.textContent = css; document.head.appendChild(s); }
    el = document.createElement('div'); el.className = 'kz-a2hs'; el.setAttribute('role', 'note');
    el.innerHTML = new URLSearchParams(location.search).get('ui3') !== '0'   // P3（docs/129）：手順は印と矢で。?ui3=0 で前
      ? (new URLSearchParams(location.search).get('ui4') !== '0' ? '<p>全画面で遊べます。記録も消えにくくなります。</p><p>' : '<h3>ホーム画面に追加</h3><p>全画面で遊べて、記録も消えにくくなります。</p><p>') + SHARE + '　→　ホーム画面に追加</p><button type="button">閉じる</button>'
      : '<h3>ホーム画面に追加</h3><p>全画面で遊べて、記録も消えにくくなります。オフラインでも遊べます。</p><p>' + SHARE + 'から「ホーム画面に追加」を選んでください。</p><button type="button">閉じる</button>';
    const stop = (e) => e.stopPropagation();
    for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) el.addEventListener(t, stop);   // 下の画面（遊び・ホームの操作）へ触れを渡さない
    el.querySelector('button').addEventListener('click', () => { if (R && R.audio && R.audio.sfx) try { R.audio.sfx('ui_back'); } catch (e) { /* */ } hide(); });
    home.appendChild(el); void el.offsetWidth; requestAnimationFrame(() => el && el.classList.add('in'));
    if (!force) { st.shown = Date.now(); save(); }   // 出したら二度と出さない（閉じなくても）
    if (window.__slice) window.__slice.a2hs = { shown: true };
  }
  function hide() { const e = el; if (!e) return; e.classList.add('out'); e.style.pointerEvents = 'none'; setTimeout(() => e.remove(), 300); clearInterval(timer); }
  // ホームが 2.2 秒見えていたら出す（ホームの層の中に置く＝ホームが閉じれば一緒に消える）
  timer = setInterval(() => {
    if (el) { if (!el.isConnected) { el = null; clearInterval(timer); } return; }
    const h = document.querySelector('.kz-home.in:not(.out)');
    if (!h || !due()) { seenAt = 0; return; }
    if (!seenAt) seenAt = performance.now();
    else if (performance.now() - seenAt > 2200) show(h);
  }, 400);
})();
