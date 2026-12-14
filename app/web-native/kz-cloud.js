// kz-cloud.js（アプリだけ。docs/176）：保存を iCloud の鍵と値（NSUbiquitousKeyValueStore）にも置き、機種変更・アプリの削除の後に引き継ぐ。
//   旗：window.KZ_FLAGS.cloud（scripts/copy-web.mjs が KZ_CLOUD=1 の時だけ true。既定は切）。殻の部品：Capacitor.Plugins.KzCloud（plugins/kz-cloud の Swift）。
//   雲には 1 つの鍵 kz.cloud.v1 に、保存全部を { v, t, dev, seq, d: {鍵: 値} } で置く（kz-save の控えと同じ形）。
//   読む時に、手元と雲を鍵ごとに合わせてから書く（docs/176 §3）：
//     進み＝和と大きい方、成長＝累計の大きい方（初回・節目は和）、刀＝持ち物の和・研ぎと数は大きい方・天井の数えは打った回数の多い方、
//     玉鋼と復活の札＝新しい方を土台に、相手の購入の台帳にしか無い取引の分を足し直す（有償として）、購入の台帳＝取引 ID の和、ほか＝新しい方。
//   いつ：起動の時（kz-save の後）、隠れた時・閉じる時・30 秒ごと・購入の付与の直後（__kzSave.flush を包む）。雲が外から変わった時は、ホームにいる時だけ合わせて読み直す。
//   記録：kazekiri.recover.log に { key: 'kz.cloud', how: 'pull'|'merge'|'push' }。合わせる関数は node でも試せる（scripts/cloud-merge-check.mjs）
(function (root) {
  'use strict';
  var J = function (s) { try { return JSON.parse(s); } catch (e) { return null; } };
  var isObj = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
  var num = function (x) { return typeof x === 'number' && isFinite(x) ? x : 0; };
  var SKIP = /(\.ok|\.bad)$|^kazekiri\.recover\.log$/;   // 端末ごとの物（壊れた時の控え・戻しの記録）は雲に載せない
  var KP = 'kazekiri.progress.v1', KM = 'kazekiri.meta.v1', KS = 'kazekiri.swords.v1', KC = 'kazekiri.cont.v1', KI = 'kazekiri.iap.v1';
  function union(a, b) { var r = {}; [a, b].forEach(function (o) { if (isObj(o)) Object.keys(o).forEach(function (k) { if (o[k]) r[k] = o[k]; }); }); return r; }
  function maxNum(a, b, keys) { var r = {}; keys.forEach(function (k) { r[k] = Math.max(num(a && a[k]), num(b && b[k])); }); return r; }
  function mergeProgress(a, b) {
    var r = Object.assign({}, b, a);
    ['cleared', 'skills', 'shown'].forEach(function (k) { r[k] = union(a[k], b[k]); });
    var st = {}; [a.st, b.st].forEach(function (o) { if (!isObj(o)) return; Object.keys(o).forEach(function (n) { var x = o[n], y = st[n]; if (!isObj(x)) return; if (!y) { st[n] = Object.assign({}, x); return; }
      Object.keys(x).forEach(function (f) { if (typeof x[f] !== 'number') { if (y[f] == null) y[f] = x[f]; return; } y[f] = f === 'bestSec' ? (num(y[f]) && num(x[f]) ? Math.min(y[f], x[f]) : Math.max(num(y[f]), num(x[f]))) : Math.max(num(y[f]), num(x[f])); }); }); });
    r.st = st; r.ring = Object.assign({}, isObj(b.ring) ? b.ring : {}, isObj(a.ring) ? a.ring : {}, maxNum(a.ring, b.ring, ['best', 'fights', 'tries', 'deaths']));
    return r; }
  function mergeMeta(a, b, newerA, addTama, addPaid) {
    var grow = num(a.total) >= num(b.total) ? a : b, base = newerA ? a : b;
    var r = Object.assign({}, base);
    r.lv = grow.lv; r.xp = grow.xp; r.total = grow.total; r.first = union(a.first, b.first); r.ms = union(a.ms, b.ms);
    r.ringBest = Math.max(num(a.ringBest), num(b.ringBest)); r.bought = Math.max(num(a.bought), num(b.bought)); r.tipStat = a.tipStat || b.tipStat ? 1 : 0;
    r.tama = num(base.tama) + addTama; r.paid = Math.min(r.tama, num(base.paid) + addPaid);
    return r; }
  function mergeSwords(a, b, newerA) {
    var own = {}; [a.own, b.own].forEach(function (o) { if (!isObj(o)) return; Object.keys(o).forEach(function (id) { var x = o[id], y = own[id]; if (!isObj(x)) return;
      own[id] = y ? { n: Math.max(num(y.n), num(x.n)), togi: Math.max(num(y.togi), num(x.togi)), at: Math.min(num(y.at) || num(x.at), num(x.at) || num(y.at)) } : Object.assign({}, x); }); });
    var hot = num(a.pulls) >= num(b.pulls) ? a : b, base = newerA ? a : b;   // 天井の数え（cK・cJ・tK・tJ）は打った回数の多い方の物（2 台で数え直して同じ天井を 2 度使わない）
    var r = Object.assign({}, base, { own: own, pulls: hot.pulls, cK: hot.cK, cJ: hot.cJ, tK: hot.tK, tJ: hot.tJ, seen: Math.max(num(a.seen), num(b.seen)), log: hot.log });
    if (!own[r.eq]) r.eq = own[a.eq] ? a.eq : 'mumei';
    return r; }
  // 合わせる：A＝手元、B＝雲（どちらも { t, d }）。返り値は合わせた d
  function merge(A, B) {
    var da = (A && A.d) || {}, db = (B && B.d) || {}, newerA = num(A && A.t) >= num(B && B.t), out = {};
    var keys = {}; Object.keys(da).concat(Object.keys(db)).forEach(function (k) { if (!SKIP.test(k)) keys[k] = 1; });
    var ia = J(da[KI]), ib = J(db[KI]), la = (ia && isObj(ia.done)) ? ia.done : {}, lb = (ib && isObj(ib.done)) ? ib.done : {};
    var baseL = newerA ? la : lb, otherL = newerA ? lb : la, addT = 0, addC = 0;   // 土台に無く、相手の台帳にだけある取引＝土台に足す購入
    Object.keys(otherL).forEach(function (tx) { if (baseL[tx]) return; var e = otherL[tx] || {}, n = num(e.n); if (/cont/.test(String(e.p || ''))) addC += n; else addT += n; });
    Object.keys(keys).forEach(function (k) {
      var va = da[k], vb = db[k]; if (va == null) { out[k] = vb; return; } if (vb == null) { out[k] = va; return; }
      var oa = J(va), ob = J(vb); if (!isObj(oa) || !isObj(ob)) { out[k] = newerA ? va : vb; return; }
      var r;
      if (k === KP) r = mergeProgress(oa, ob);
      else if (k === KM) r = mergeMeta(oa, ob, newerA, addT, addT);
      else if (k === KS) r = mergeSwords(oa, ob, newerA);
      else if (k === KC) { var bc = newerA ? oa : ob; r = Object.assign({}, bc, { n: num(bc.n) + addC, bought: Math.max(num(oa.bought), num(ob.bought)), got: Math.max(num(oa.got), num(ob.got)) }); }
      else if (k === KI) r = Object.assign({}, newerA ? oa : ob, { done: Object.assign({}, lb, la) });
      else r = newerA ? oa : ob;
      out[k] = JSON.stringify(r); });
    // 片方にしか無い鍵：台帳だけの側の購入は上で足した。成長・札の鍵が土台に無い時は、足す先が無いので、そのまま相手の物を使う
    return out; }
  var API = { merge: merge, SKIP: SKIP };
  if (typeof module === 'object' && module.exports) { module.exports = API; return; }   // node の試し（scripts/cloud-merge-check.mjs）
  root.KZCLOUD = API;

  // ───────────── ここから端末の上だけ ─────────────
  var CAP = root.Capacitor, PL = CAP && CAP.Plugins && CAP.Plugins.KzCloud;
  if (!PL || !(CAP.isNativePlatform && CAP.isNativePlatform()) || !(root.KZ_FLAGS && root.KZ_FLAGS.cloud)) return;
  var CK = 'kz.cloud.v1', RE = /^(kazekiri\.|slice\.motion$)/;
  var dev = (function () { try { var x = localStorage.getItem('kz.cloud.dev'); if (!x) { x = Math.random().toString(36).slice(2, 10); localStorage.setItem('kz.cloud.dev', x); } return x; } catch (e) { return 'x'; } })();
  var seq = 0, last = '', pending = false, off = false;
  //   「iCloud の保存を消す」（設定、docs/176 §4）：雲の値を消し、この端末では雲を使わない（kz.cloud.optout）。「iCloud に保存する」で戻す。この端末の保存は残る
  var optout = function () { try { return localStorage.getItem('kz.cloud.optout') === '1'; } catch (e) { return false; } };
  function local() { var d = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (RE.test(k) && !SKIP.test(k)) { var v = localStorage.getItem(k); if (v != null && (J(v) !== null || !/^[{[]/.test(v))) d[k] = v; } } } catch (e) { /* */ } return d; }
  function stamp() { var t = 0; try { t = +(localStorage.getItem('kz.cloud.t') || 0); } catch (e) { /* */ } return t; }
  function note(how, n) { try { var a = J(localStorage.getItem('kazekiri.recover.log') || '[]'); if (!Array.isArray(a)) a = []; a.push({ t: Date.now(), key: 'kz.cloud', how: how, n: n }); while (a.length > 20) a.shift(); localStorage.setItem('kazekiri.recover.log', JSON.stringify(a)); } catch (e) { /* */ } }
  function push() { if (off || optout()) return Promise.resolve(false); var d = local(); if (!Object.keys(d).length) return Promise.resolve(false); var t = Date.now(), s = JSON.stringify({ v: 1, t: t, dev: dev, seq: ++seq, d: d }), body = JSON.stringify(d);
    if (body === last) return Promise.resolve(false); last = body; try { localStorage.setItem('kz.cloud.t', String(t)); } catch (e) { /* */ }
    return PL.set({ value: s }).then(function () { return true; }, function (e) { last = ''; console.warn('[kz-cloud] 雲へ書けない：' + (e && e.message)); return false; }); }
  function apply(d, how) { var n = 0; Object.keys(d).forEach(function (k) { if (!RE.test(k) || SKIP.test(k)) return; try { if (localStorage.getItem(k) !== d[k]) { localStorage.setItem(k, d[k]); n++; } } catch (e) { /* */ } }); if (n) note(how, n); return n; }
  // 雲を読んで合わせる。手元が変わったら 1 回だけ読み直す（同じ起動で 2 度は読み直さない）
  function pull(why) {
    if (off || optout()) return Promise.resolve(false);
    return PL.get().then(function (r) {
      var C = J((r && r.value) || 'null'); if (!C || C.v !== 1 || !isObj(C.d)) return push();
      var L = local(), empty = !Object.keys(L).length, d = empty ? C.d : merge({ t: stamp(), d: L }, C);
      var n = apply(d, empty ? 'pull' : 'merge');
      return push().then(function () { var once = false; try { once = !!sessionStorage.getItem('kz.cloud.reload'); } catch (e) { /* */ }
        if (n && !once) { try { sessionStorage.setItem('kz.cloud.reload', '1'); } catch (e) { /* */ } console.info('[kz-cloud] 雲と合わせた（' + n + ' 鍵、' + why + '）。読み直す'); location.reload(); } });
    }, function (e) { console.warn('[kz-cloud] 雲を読めない：' + (e && e.message)); });
  }
  var atHome = function () { var R = root.RIDE; return !!(R && R.home && R.home.kind && R.home.kind() === 'home'); };
  var start = function () { pull('start'); };
  if (root.__kzSave && root.__kzSave.flush) { var f0 = root.__kzSave.flush; root.__kzSave.flush = function () { var p = f0.apply(this, arguments); push(); return p; }; }   // 購入の付与の直後（iap.js）も雲へ
  if (document.readyState === 'complete') setTimeout(start, 0); else root.addEventListener('load', function () { setTimeout(start, 0); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) push(); else if (pending && atHome()) { pending = false; pull('changed'); } });
  root.addEventListener('pagehide', function () { push(); });
  setInterval(function () { push(); if (pending && atHome()) { pending = false; pull('changed'); } }, 30000);
  //   Apple ID が替わった：前の人の保存と新しい人の雲を混ぜない。この起動の間は読みも書きも止め、記録に残す（docs/176 §6 #7）
  if (PL.addListener) PL.addListener('changed', function (ev) { if (off) return; if (ev && ev.reason === 'account') { off = true; pending = false; note('account', 0); console.warn('[kz-cloud] iCloud のアカウントが替わった。この起動の間は雲を使わない'); return; }
    pending = true; if (atHome()) { pending = false; pull('changed'); } });
  function clearCloud() { try { localStorage.setItem('kz.cloud.optout', '1'); localStorage.removeItem('kz.cloud.t'); } catch (e) { /* */ } last = ''; note('clear', 0);
    return (PL.clear ? PL.clear() : PL.set({ value: '' })).then(function () { return true; }, function () { return false; }); }
  function resume() { try { localStorage.removeItem('kz.cloud.optout'); } catch (e) { /* */ } note('resume', 0); return push(); }
  root.__kzCloud = { push: push, pull: pull, merge: merge, clear: clearCloud, resume: resume, optedOut: optout, state: function () { return { dev: dev, seq: seq, pending: pending, optout: optout() }; } };
})(typeof window !== 'undefined' ? window : globalThis);
