// kz-save.js（アプリだけ。docs/114 §2）：保存（localStorage）の控えを、端末の設定の置き場（Capacitor Preferences＝UserDefaults）にも持つ。
//   WKWebView の localStorage はアプリの中（Library/WebKit）に残り、ふつうはアプリを消すまで消えない。ただし WebKit の方針（追跡の防止など）や
//   置き場の不具合で消えた時に、進み・玉鋼・購入の台帳を失わないための保険。scripts/copy-web.mjs が www/index.html の boot.js の前に差し込む。
//   控える鍵：kazekiri. で始まる物（進み・成長・設定・音・購入の台帳など）と slice.motion。
//   書き出す時：画面が隠れた時・閉じる時・30 秒ごと・window.__kzSave.flush()（iap.js が付与の直後に呼ぶ）。
//   戻す時：起動の時に、(a) localStorage に kazekiri. の鍵が 1 つも無い → 控えを全部戻す、(b) 鍵はあるが読めない（JSON でない）物がある → その鍵だけを控えから戻す
//     （控えのその鍵が読める時だけ。保存に無い鍵は戻さない＝消す操作を打ち消さない）。戻したら 1 回だけ読み直し、記録 kazekiri.recover.log に残す（QA Q5、docs/155）。
//   控えに書くのは読める値だけ：読めない鍵は、前の控えの値（読める物）をそのまま残す（壊れた値で控えを上書きしない）。鍵 + '.bad'（壊れた写し）はそのまま写す。
(function () {
  'use strict';
  var CAP = window.Capacitor, PREF = CAP && CAP.Plugins && CAP.Plugins.Preferences;
  if (!PREF || !(CAP.isNativePlatform && CAP.isNativePlatform())) return;
  var BK = 'kz.save.v1', RE = /^(kazekiri\.|slice\.motion$)/;
  function keys() { var a = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (RE.test(k)) a.push(k); } } catch (e) { /* 読めない */ } return a.sort(); }
  var empty = keys().length === 0, last = '', prev = null;   // prev：起動の時に読んだ控えの中身（読めない鍵の値の代わりに使う）
  function readable(k, v) { if (typeof v !== 'string') return false; if (/\.bad$/.test(k)) return true; try { JSON.parse(v); return true; } catch (e) { return false; } }
  function snap() { var o = {}; keys().forEach(function (k) { var v = null; try { v = localStorage.getItem(k); } catch (e) { /* */ }
    if (readable(k, v)) o[k] = v; else if (prev && readable(k, prev[k])) o[k] = prev[k]; });   // 読めない値は控えに書かない（前の控えの読める値を残す）
    return JSON.stringify({ v: 1, t: Date.now(), d: o }); }
  function note(n, how) { try { var a = JSON.parse(localStorage.getItem('kazekiri.recover.log') || '[]'); if (!Array.isArray(a)) a = []; a.push({ t: Date.now(), key: 'kz.save', how: how, n: n }); while (a.length > 20) a.shift(); localStorage.setItem('kazekiri.recover.log', JSON.stringify(a)); } catch (e) { /* */ } }
  function flush() {
    if (!keys().length) return Promise.resolve(false);   // 空の保存で、中身のある控えを上書きしない（消えた直後に閉じた時など）
    var s = snap(), body = s.replace(/"t":\d+,/, '');
    if (body === last) return Promise.resolve(false);   // 変わっていなければ書かない
    last = body; return PREF.set({ key: BK, value: s }).then(function () { try { prev = JSON.parse(s).d; } catch (e) { /* */ } return true; },   // 書けた控えを次の「読めない時の代わり」に
       function (e) { last = ''; console.warn('[kz-save] 控えを書けない：' + (e && e.message)); return false; });
  }
  var once = false; try { once = !!sessionStorage.getItem('kz.save.restored'); } catch (e) { /* */ }
  var ready = PREF.get({ key: BK }).then(function (r) {
    var o = null; try { o = JSON.parse((r && r.value) || 'null'); } catch (e) { /* 壊れた控えは使わない */ }
    if (!o || o.v !== 1 || !o.d || !Object.keys(o.d).length) return;
    prev = o.d; if (once) return;   // 同じ起動で 2 回は戻さない
    var put = [];
    Object.keys(o.d).forEach(function (k) { if (!RE.test(k) || !readable(k, o.d[k])) return; var v = null; try { v = localStorage.getItem(k); } catch (e) { /* */ }
      if (empty ? true : (v != null && !readable(k, v))) put.push(k); });   // (a) 全部空なら全部、(b) 読めない鍵だけ
    if (!put.length) return;
    put.forEach(function (k) { try { localStorage.setItem(k, o.d[k]); } catch (e) { /* */ } });
    try { sessionStorage.setItem('kz.save.restored', '1'); } catch (e) { /* */ }
    note(put.length, empty ? 'all' : 'keys');
    console.info('[kz-save] 控えから保存を戻した（' + put.length + ' 個' + (empty ? '' : '：' + put.join(',')) + '）。読み直す');
    location.reload();
  }, function () { /* 控えが無い */ });
  window.__kzSave = { flush: function () { return ready.then(flush); }, keys: keys };
  ready.then(function () {
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
    addEventListener('pagehide', flush);
    setInterval(flush, 30000);
    setTimeout(flush, 3000);
  });
})();
