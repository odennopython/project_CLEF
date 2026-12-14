// 確かめ用：iOS アプリの中（Capacitor）を真似る init script。本物の StoreKit の代わりに、PurchasePlugin（capacitor-plugin-cdv-purchase 13.20.0 の
// native の口と同じ名前・同じ出来事の形）と Preferences を置く。状態は localStorage の mock.* に置く＝読み直しても残る（StoreKit の未完了の取引と同じ）。
//   設定 localStorage 'mock.cfg'：{ purchase: 'success'|'cancel'|'pending'|'error'|'hang', loadFail, dropFinish, meta: 'now'|'late'|'none' }
//   記録 localStorage 'mock.log'：[{ k:'add'|'finish'|'purchase', ... }]（順序の確かめ用）
(function () {
  var J = function (k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  var S = function (k, v) { localStorage.setItem(k, JSON.stringify(v)); };
  var cfg = J('mock.cfg', {});
  var log = function (o) { var a = J('mock.log', []); a.push(o); S('mock.log', a); };
  var listeners = [];
  var emit = function (d) { setTimeout(function () { listeners.forEach(function (f) { f(d); }); }, 0); };
  var b64u = function (o) { return btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var jws = function (tx) { return b64u({ alg: 'ES256' }) + '.' + b64u({ transactionId: tx.id, productId: tx.p, type: 'Consumable', bundleId: 'com.example.kazakiri', environment: 'Sandbox' }) + '.sig'; };
  var PRODUCTS = { 'kazakiri.tama.s': '¥160', 'kazakiri.tama.m': '¥800', 'kazakiri.tama.l': '¥1,600', 'kazakiri.tama.xl': '¥4,500', 'kazakiri.cont.1': '¥160' };
  var txEvent = function (tx, state, extra) { var d = { state: state, transactionIdentifier: tx.id, productId: tx.p, quantity: 1, transactionDate: String(Date.now()), jwsRepresentation: jws(tx) }; for (var k in extra || {}) d[k] = extra[k]; return d; };
  var newTx = function (p) { var n = (J('mock.seq', 0) || 0) + 1; S('mock.seq', n); var tx = { id: String(2000000000 + n), p: p }; var sk = J('mock.sk', []); sk.push(tx); S('mock.sk', sk); return tx; };
  window.__mock = {
    approveDeferred: function () { var d = J('mock.deferred', null); if (!d) return; localStorage.removeItem('mock.deferred'); var tx = newTx(d); emit(txEvent(tx, 'PaymentTransactionStatePurchased')); },
    unfinished: function () { return J('mock.sk', []); },
  };
  var PurchasePlugin = {
    addListener: function (ev, cb) { if (ev === 'transactionUpdated') listeners.push(cb); return Promise.resolve({ remove: function () {} }); },
    init: function () { J('mock.sk', []).forEach(function (tx) { emit(txEvent(tx, 'PaymentTransactionStateRestored', { isFinished: false })); }); return new Promise(function (r) { setTimeout(r, 5); }); },
    load: function (o) {
      if (J('mock.cfg', {}).loadFail || navigator.onLine === false) return Promise.reject(new Error('Failed to load products: The Internet connection appears to be offline.'));
      return Promise.resolve({ validProducts: o.productIds.filter(function (id) { return PRODUCTS[id]; }).map(function (id) { return { id: id, title: id, price: PRODUCTS[id], currency: 'JPY' }; }), invalidProductIds: o.productIds.filter(function (id) { return !PRODUCTS[id]; }) });
    },
    purchase: function (o) {
      var mode = J('mock.cfg', {}).purchase || 'success'; log({ k: 'purchase', p: o.productId, mode: mode });
      if (mode === 'error') return Promise.reject(new Error(navigator.onLine === false ? 'Purchase failed: The Internet connection appears to be offline.' : 'Purchase failed: unknown'));
      if (mode === 'cancel') { emit({ state: 'PaymentTransactionStateFailed', errorCode: 6777006, errorText: 'Payment cancelled', productId: o.productId, transactionIdentifier: '' }); return Promise.resolve(); }
      if (mode === 'hang') return new Promise(function () {});   // 購入の約束が解けない（iap.js の保険を確かめる）
      if (mode === 'pending') { S('mock.deferred', o.productId); emit({ state: 'PaymentTransactionStateDeferred', productId: o.productId, transactionIdentifier: '' }); return Promise.resolve(); }
      var tx = newTx(o.productId); emit(txEvent(tx, 'PaymentTransactionStatePurchased')); return new Promise(function (r) { setTimeout(r, 1); });
    },
    finish: function (o) {
      log({ k: 'finish', id: o.transactionId });
      if (J('mock.cfg', {}).dropFinish) return new Promise(function () {});   // アプリが落ちて finish が届かなかった
      S('mock.sk', J('mock.sk', []).filter(function (t) { return t.id !== o.transactionId; }));
      emit({ state: 'PaymentTransactionStateFinished', transactionIdentifier: o.transactionId }); return Promise.resolve();
    },
    canMakePayments: function () { return Promise.resolve({ canMakePayments: true }); },
  };
  var Preferences = {
    get: function (o) { var p = J('mock.prefs', {}); return Promise.resolve({ value: p[o.key] == null ? null : p[o.key] }); },
    set: function (o) { var p = J('mock.prefs', {}); p[o.key] = o.value; S('mock.prefs', p); return Promise.resolve(); },
  };
  // iCloud の鍵と値の代わり（plugins/kz-cloud の KzCloud と同じ口、docs/176）。雲は localStorage 'mock.cloud'（文字のまま）。window.__mock.cloudChanged(reason) で外からの変化を真似る
  var cloudL = [];
  var KzCloud = {
    get: function () { var v = localStorage.getItem('mock.cloud'); return Promise.resolve(v == null ? {} : { value: v }); },
    set: function (o) { localStorage.setItem('mock.cloud', o.value); var n = (J('mock.cloudSets', 0) || 0) + 1; S('mock.cloudSets', n); return Promise.resolve(); },
    clear: function () { localStorage.removeItem('mock.cloud'); return Promise.resolve(); },
    available: function () { return Promise.resolve({ ok: true }); },
    addListener: function (ev, cb) { if (ev === 'changed') cloudL.push(cb); return Promise.resolve({ remove: function () {} }); },
  };
  window.__mock.cloudChanged = function (reason) { cloudL.forEach(function (f) { f({ reason: reason || 'server' }); }); };
  window.Capacitor = { isNativePlatform: function () { return true; }, getPlatform: function () { return 'ios'; }, Plugins: { PurchasePlugin: PurchasePlugin, Preferences: Preferences, KzCloud: KzCloud } };
  // 成長（meta.js）の口の代わり（本物の meta.js が入れば上書きされる）
  var meta = { add: function (kind, n, why) { log({ k: 'add', kind: kind, n: n, why: why }); } };
  window.RIDE = window.RIDE || {};
  if (cfg.purchase === 'hang') window.KZ_IAP_GUARD_MS = 1500;   // 保険の秒を縮める（確かめ用）
  window.RIDE.cont = window.RIDE.cont || { add: function (n, why) { log({ k: 'add', kind: 'cont', n: n, why: why }); return n; } };   // 続きの品（docs/134）の付与先
  if (cfg.meta === 'late') setTimeout(function () { window.RIDE.meta = window.RIDE.meta || meta; }, 1000);
  else if (cfg.meta !== 'none') window.RIDE.meta = meta;
})();
