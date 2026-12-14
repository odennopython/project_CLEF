// boot.js（docs/78 §47 リリース基盤）：本編（main.js）より先に走る小さなクラシックスクリプト。3 つだけやる。
//  1. 失敗の画面：WebGL 2・import map が使えない端末、本編の読み込み失敗（オフラインの初回・部品の欠け）、読み込み中の例外、WebGL の文脈が戻らない時に、
//     空白ではなく控えめな和文 1 行と「再試行」を出す（#fail）。後から本編が立ち上がったら（__slice.ready）消す。
//  2. service worker（sw.js）の登録：本編が立ち上がった後（読み込みと取り合わない）。?nosw で登録を外し、キャッシュを消して使わない。
//  3. 開発者向けの窓口 window.__kzsw：state()（版・キャッシュの大きさ）／check()（新しい版を探す）／clear()（登録とキャッシュを消して読み直す）。dev.js の操作盤が使う。
// 版の差し替え（次の起動で）は sw.js が決める。ここは「起動したら確かめて」と頼むだけ。?dev の時だけ、新しい版が見つかればすぐ読み直す（開発中の更新が見えない事故を防ぐ）。
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search), d = document, root = d.documentElement;
  var NOSW = Q.has('nosw'), DEV = Q.has('dev');
  var NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());   // iOS アプリ（Capacitor・docs/114）：全部を同梱。sw は使わない（WKWebView では効かない）
  var shown = null;
  // ── 1. 失敗の画面 ──
  var CSS = '#fail{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:env(safe-area-inset-top) 24px env(safe-area-inset-bottom);background:#0d0a1c;color:rgba(232,226,242,.8);font:500 15px/1.7 "Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif;letter-spacing:.08em;text-align:center;-webkit-user-select:none;user-select:none}'
    + '#fail p{margin:0;max-width:22em}#fail button{min-width:120px;min-height:44px;padding:0 22px;border:1px solid rgba(232,226,242,.32);border-radius:2px;background:transparent;color:inherit;font:inherit;letter-spacing:.2em;-webkit-tap-highlight-color:transparent}#fail button:active{background:rgba(232,226,242,.08)}';
  function fail(kind, detail) {
    if (kind === 'offline' && NATIVE) kind = 'load';   // アプリは通信なしで動く＝「接続して」とは言わない
    if (shown === kind) return; if (window.__slice && window.__slice.ready && kind !== 'ctx') return;
    var msg = {
      gl: 'この端末は WebGL 2 に対応していないため、表示できません。',
      old: 'このブラウザでは動作しません。iOS 16.4 以降が必要です。',
      offline: 'インターネットに接続されていません。接続してから、もう一度お試しください。',
      load: '読み込めませんでした。',
      ctx: '表示が中断されました。',
      quota: '端末の空き容量が足りません。',
    }[kind] || '読み込めませんでした';
    var retry = kind !== 'gl' && kind !== 'old';
    shown = kind;
    var put = function () {
      if (!d.getElementById('fail-css')) { var s = d.createElement('style'); s.id = 'fail-css'; s.textContent = CSS; d.head.appendChild(s); }
      var el = d.getElementById('fail'); if (!el) { el = d.createElement('div'); el.id = 'fail'; el.setAttribute('role', 'alert'); d.body.appendChild(el); }
      el.innerHTML = ''; var p = d.createElement('p'); p.textContent = msg; el.appendChild(p);
      if (retry) { var b = d.createElement('button'); b.type = 'button'; b.textContent = '再試行'; b.addEventListener('click', function () { try { sessionStorage.removeItem('slice.ctxN'); } catch (e) { /* */ } location.reload(); }); el.appendChild(b); }
      var er = d.getElementById('err'); if (er && detail) er.textContent += '[boot] ' + kind + ' ' + detail + '\n';
    };
    if (d.body) put(); else d.addEventListener('DOMContentLoaded', put);
    watchReady();
  }
  var wr = 0;
  function watchReady() { if (wr) return; wr = setInterval(function () { if (window.__slice && window.__slice.ready && shown !== 'ctx' && shown !== 'gl') { var el = d.getElementById('fail'); if (el) el.remove(); shown = null; clearInterval(wr); wr = 0; } }, 500); }
  window.__kzFail = fail;
  // 端末の下調べ（本編の前）：import map（iOS 16.4〜）と WebGL 2（three r163 以降は WebGL 2 だけ）
  try { if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) fail('old'); } catch (e) { fail('old'); }
  if (!shown) {
    try { var c = d.createElement('canvas'), g = c.getContext('webgl2'); if (!g) fail('gl'); else { var lo = g.getExtension('WEBGL_lose_context'); if (lo) lo.loseContext(); } } catch (e) { fail('gl', e && e.message); }
  }
  // 本編の部品が読めない（module の取得失敗は script 要素の error。capture で拾う）
  addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && t.tagName === 'SCRIPT') { fail(navigator.onLine === false ? 'offline' : 'load', 'script ' + (t.src || '')); return; }
    // 実行時の例外は、立ち上がりを止める種類（部品の読み込み・構文・ WebGL の作成）だけを拾う（遊びに関係ない 1 回の例外で失敗の画面を出さない）
    if ((t === window || !t || !t.tagName) && /SyntaxError|module|export|import|WebGL|webgl|Quota/i.test(String(e.message))) late(e.message);
  }, true);
  addEventListener('unhandledrejection', function (e) { late((e.reason && (e.reason.message || e.reason)) || 'rejection'); });
  // 読み込み中の例外：boot() が止まると立ち上がらない。少し待ってまだなら失敗の画面（後で立ち上がれば消える）
  function late(m) {
    if (window.__slice && window.__slice.ready) return;
    if (/WebGL|webgl/.test(String(m)) && /context|Context/.test(String(m))) { fail('gl', m); return; }
    if (/QuotaExceeded|quota/i.test(String(m))) { fail('quota', m); return; }
    setTimeout(function () { if (!(window.__slice && window.__slice.ready)) fail(navigator.onLine === false ? 'offline' : 'load', m); }, 4000);
  }
  // WebGL の文脈が失われ、main.js の読み直し（3 回まで）でも戻らない時
  addEventListener('webglcontextlost', function () {
    setTimeout(function () { var n = 0; try { n = +(sessionStorage.getItem('slice.ctxN') || 0); } catch (e) { /* */ } var L = window.__slice; if (n >= 3 && L && !L.noReload && !(L.ctxRestored > 0)) fail('ctx'); }, 6000);
  }, true);

  // ── 2. service worker ──
  var SW = 'serviceWorker' in navigator && window.isSecureContext;
  function post(msg, ms) {   // 返事を待つ（ms で諦める）
    return new Promise(function (res) {
      var c = navigator.serviceWorker && navigator.serviceWorker.controller; if (!c) return res(null);
      var ch = new MessageChannel(), tm = setTimeout(function () { res(null); }, ms || 20000);
      ch.port1.onmessage = function (e) { clearTimeout(tm); res(e.data); }; c.postMessage(msg, [ch.port2]);
    });
  }
  function clearAll() {
    var ps = [];
    if (SW) ps.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
    if (window.caches) ps.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^kz-/.test(k); }).map(function (k) { return caches.delete(k); })); }));
    return Promise.all(ps).catch(function () { /* 消せない物は残る */ });
  }
  var api = window.__kzsw = {
    on: false,
    state: function () { return post({ t: 'state' }, 5000); },
    check: function () { return post({ t: 'check' }); },
    fill: function () { return post({ t: 'fill' }, 600000); },
    promote: function () { return post({ t: 'promote' }, 5000); },
    clear: function (reload) { return clearAll().then(function () { if (reload !== false) location.reload(); }); },
  };
  if (!SW || NATIVE) return;
  if (NOSW) {   // ?nosw：登録を外し、キャッシュを消す。このページがまだ古い sw に付いていれば 1 回だけ読み直す（付いていない状態で読み直す）
    clearAll().then(function () { var k = 'kz.nosw'; try { if (navigator.serviceWorker.controller && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); location.reload(); } } catch (e) { /* */ } });
    return;
  }
  navigator.serviceWorker.addEventListener('message', function (e) { var m = e.data || {}; if (m.t === 'quota') console.warn('[sw] キャッシュに置けない（容量）：' + m.url); });
  function afterReady(fn) { var t0 = Date.now(); var iv = setInterval(function () { var L = window.__slice; if ((L && L.ready) || Date.now() - t0 > 120000) { clearInterval(iv); fn(); } }, 1000); }
  afterReady(function () {
    navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (reg) {
      api.on = true; api.reg = reg;
      var go = function () {
        // TR（docs/156 §19）：新しい文書は、まず sw の取り（fill）を止める（前の文書が始めた fill が、この文書の読み込みと回線を取り合わないように）。
        //   探す・取るは、遊びが落ち着いてから（戦いが 10 秒続いた／ホームを 20 秒見ている／起動から 90 秒）。?swfill=0 で前（起動の 6 秒後）
        var OLDFILL = Q.get('swfill') === '0' || DEV || (function () { try { return localStorage.getItem('kz.swfill') === '0'; } catch (e) { return false; } })();   // 前の動き：?swfill=0 か localStorage の kz.swfill＝0（測り用）
        if (!OLDFILL) post({ t: 'pause' }, 3000);
        var calm = function (cb) { if (OLDFILL) { setTimeout(cb, DEV ? 500 : 6000); return; } var t0 = Date.now(), since = 0, kind = ''; var iv = setInterval(function () { var R = window.RIDE, k = ''; try { k = R && R.state && R.state.phase === 'duel' ? 'duel' : R && R.home && R.home.kind && R.home.kind() === 'home' ? 'home' : ''; } catch (e) { k = ''; }
          if (k !== kind) { kind = k; since = Date.now(); } var stay = Date.now() - since; if ((kind === 'duel' && stay > 10000) || (kind === 'home' && stay > 20000) || Date.now() - t0 > 90000) { if (d.hidden) return; clearInterval(iv); cb(); } }, 1000); };
        calm(function () {
          post({ t: 'check' }).then(function (r) {
            if (r && r.changed) console.info('[sw] 新しい版を見つけた（次の起動で差し替える）：' + r.changed + ' 個 ' + (r.urls || []).join(' '));
            if (r && r.next && DEV) { console.info('[sw] 新しい版を見つけた（?dev なので今すぐ差し替えて読み直す）'); post({ t: 'promote' }, 5000).then(function (p) { if (p && p.promoted) location.reload(); }); return; }
            return post({ t: 'fill' }, 600000);
          }).then(function (f) { if (f && f.quota) console.warn('[sw] 容量が足りず、一部の資産をオフライン用に置けなかった'); });
          try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* 任意 */ }
        });
      };
      if (navigator.serviceWorker.controller) go(); else navigator.serviceWorker.addEventListener('controllerchange', go, { once: true });
    }).catch(function (e) { console.warn('[sw] 登録できない：' + (e && e.message)); });
  });
})();
