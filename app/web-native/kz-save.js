// kz-save.js（アプリだけ。docs/114 §2）：保存（localStorage）の控えを、端末の設定の置き場（Capacitor Preferences＝UserDefaults）にも持つ。
//   WKWebView の localStorage はアプリの中（Library/WebKit）に残り、ふつうはアプリを消すまで消えない。ただし WebKit の方針（追跡の防止など）や
//   置き場の不具合で消えた時に、進み・玉鋼・購入の台帳を失わないための保険。scripts/copy-web.mjs が www/index.html の boot.js の前に差し込む。
//   控える鍵：kazekiri. で始まる物（進み・成長・設定・音・購入の台帳など）と slice.motion。
//   書き出す時：画面が隠れた時・閉じる時・30 秒ごと・window.__kzSave.flush()（iap.js が付与の直後に呼ぶ）。
//   戻す時：起動の時に localStorage に kazekiri. の鍵が 1 つも無く、控えがある時だけ。戻したら 1 回だけ読み直す。
(function () {
  'use strict';
  var CAP = window.Capacitor, PREF = CAP && CAP.Plugins && CAP.Plugins.Preferences;
  if (!PREF || !(CAP.isNativePlatform && CAP.isNativePlatform())) return;
  var BK = 'kz.save.v1', RE = /^(kazekiri\.|slice\.motion$)/;
  function keys() { var a = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (RE.test(k)) a.push(k); } } catch (e) { /* 読めない */ } return a.sort(); }
  var empty = keys().length === 0, last = '';
  function snap() { var o = {}; keys().forEach(function (k) { try { o[k] = localStorage.getItem(k); } catch (e) { /* */ } }); return JSON.stringify({ v: 1, t: Date.now(), d: o }); }
  function flush() {
    if (!keys().length) return Promise.resolve(false);   // 空の保存で、中身のある控えを上書きしない（消えた直後に閉じた時など）
    var s = snap(), body = s.replace(/"t":\d+,/, '');
    if (body === last) return Promise.resolve(false);   // 変わっていなければ書かない
    last = body; return PREF.set({ key: BK, value: s }).then(function () { return true; }, function (e) { last = ''; console.warn('[kz-save] 控えを書けない：' + (e && e.message)); return false; });
  }
  var ready = Promise.resolve();
  if (empty) {   // 保存が空：控えがあれば戻して読み直す（同じ起動で 2 回はしない）
    var once = false; try { once = !!sessionStorage.getItem('kz.save.restored'); } catch (e) { /* */ }
    if (!once) ready = PREF.get({ key: BK }).then(function (r) {
      var o = null; try { o = JSON.parse((r && r.value) || 'null'); } catch (e) { /* 壊れた控えは使わない */ }
      if (!o || o.v !== 1 || !o.d || !Object.keys(o.d).length) return;
      Object.keys(o.d).forEach(function (k) { if (RE.test(k) && typeof o.d[k] === 'string') { try { localStorage.setItem(k, o.d[k]); } catch (e) { /* */ } } });
      try { sessionStorage.setItem('kz.save.restored', '1'); } catch (e) { /* */ }
      console.info('[kz-save] 控えから保存を戻した（' + Object.keys(o.d).length + ' 個）。読み直す');
      location.reload();
    }, function () { /* 控えが無い */ });
  }
  window.__kzSave = { flush: function () { return ready.then(flush); }, keys: keys };
  ready.then(function () {
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
    addEventListener('pagehide', flush);
    setInterval(flush, 30000);
    setTimeout(flush, 3000);
  });
})();
