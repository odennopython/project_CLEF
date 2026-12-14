// i18n.js（LC、docs/174）：言語の切り替え。<head> の一番初め（boot.js より前）に読む。
//   言語の決め方：?lang=ja|en（このタブの間だけ）→ 設定（localStorage 'kazekiri.lang'）→ 端末の言語（navigator.languages の先頭が ja なら ja、他は en）。
//     自動の検査（navigator.webdriver）では端末の言語を見ずに ja にする：今までの道具は全部、日本語の画面を前提に書いてある（Chromium の既定は en-US）。
//   ja：何もしない（辞書も読まない・DOM も canvas も触らない）＝ja の画は前と同じ。
//   en：js/lang_en.js（日本語の原文 → 英語の表。GNU gettext の msgid と同じく、原文そのものを鍵にする）を同期で読み、
//     ①DOM：文字のノードと aria-label・title・alt・placeholder を、作られた時（MutationObserver。描く前の microtask で走るので和文は一コマも出ない）に差し替える。
//     ②canvas：fillText・strokeText・measureText に渡る字を差し替える。
//     各担当は今まで通り和文を書けばよい。訳の無い字は R.i18n.miss に溜まり、tools/i18n_check.js が数える。
//   画として残す字（題名のロゴ「風切」・街の看板）は、要素に data-i18n="keep" を付けるか、R.i18n.raw(fn) の中で描く。
// 訳の引き方（node からも使う：tools/i18n_check.js）。src＝辞書を返す関数、onMiss＝訳の無い字
function makeTr(getSrc, onMiss) {
  var JA = /[\u3040-\u30fa\u30fc-\u30ff\u3400-\u9fff]/, EX = null, PAT = null, KEEP = null;   // かな・漢字（中黒 30fb は約物）
  function build() {
    EX = Object.create(null); PAT = [];
    KEEP = Object.create(null); var kp = (typeof window !== 'undefined' && window.KZ_EN_KEEP) || (typeof global !== 'undefined' && global.window && global.window.KZ_EN_KEEP) || []; for (var q = 0; q < kp.length; q++) KEEP[kp[q]] = 1;
    var src = getSrc();
    for (var k0 in src) { var k = k0.replace(/\s+/g, ' ').trim(), to = src[k0];
      if (k.indexOf('{') >= 0) {   // {0} {1}…：数・名などの差し込み。並びは英語の側で入れ替えてよい
        var names = [], re = k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, function (_, n) { names.push(+n); return '(.+?)'; });
        PAT.push({ re: new RegExp('^' + re + '$'), names: names, to: to });
      } else EX[k] = to;
    }
    PAT.sort(function (a, b) { return b.re.source.length - a.re.source.length; });   // 長い（具体的な）型から当てる
  }
  var KAN = /^[〇一二三四五六七八九十百千万]+$/, KD = { '〇': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  function kan(s) { var tot = 0, sec = 0, d = 0; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c in KD) d = d * 10 + KD[c]; else if (c === '十' || c === '百' || c === '千') { sec += (d || 1) * (c === '十' ? 10 : c === '百' ? 100 : 1000); d = 0; } else if (c === '万') { tot += (sec + d || 1) * 10000; sec = 0; d = 0; } } return tot + sec + d; }
  // 和文の約物・全角の英数（「」。、・（）／＋ など）：訳の後に欧文の形へ。かな・漢字の無い字（「0／4」など）はこれだけで済ませる
  var CJK = /[　-〿・！-｠]/, FW = { '。': '. ', '、': ', ', '「': '“', '」': '”', '『': '“', '』': '”', '・': ' · ', '〜': '–', '　': ' ', '（': ' (', '）': ') ', '：': ': ', '／': '/', '＋': '+', '−': '−', '！': '!', '？': '?', '％': '%', '〈': '‹', '〉': '›', '【': '[', '】': ']', '…': '…' };
  function punct(v) { return v.replace(/[　-〿・！-｠]/g, function (c) { if (FW[c] != null) return FW[c]; var k = c.charCodeAt(0); return k >= 0xff01 && k <= 0xff5e ? String.fromCharCode(k - 0xfee0) : c; }).replace(/ {2,}/g, ' ').replace(/\( /g, '(').replace(/ ([).,:])/g, '$1'); }
  function tr(s) {
    if (!s) return s;
    if (!JA.test(s)) return CJK.test(s) ? punct(s) : s;
    if (!EX) build();
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2].replace(/\s+/g, ' ');   // 中の空白（全角の間も）は 1 つの半角に揃えて引く
    if (KEEP[core]) return s;   // 和文のまま残す字（KZ_EN_KEEP）
    var v = EX[core];
    if (v == null) for (var i = 0; i < PAT.length; i++) { var p = PAT[i], mm = core.match(p.re); if (!mm) continue; var bad = false;
      var w = p.to.replace(/\{(\d)\}/g, function (_, n) { var j = p.names.indexOf(+n); if (j < 0) return ''; var part = mm[j + 1], o = onMiss, ok = true; onMiss = function () { ok = false; }; var x; try { x = tr(part); } finally { onMiss = o; } if (!ok) bad = true; return x; });
      if (!bad) { v = w; break; } }   // 差し込みの中に訳の無い和文が残る型は使わない（次の型へ）
    if (v == null && KAN.test(core)) v = String(kan(core));   // 縦組みの漢数字（home.js の kan）は算用数字へ
    if (v == null) { if (onMiss) onMiss(core); return s; }
    return m[1] + (CJK.test(v) ? punct(v) : v) + m[3];
  }
  // has：訳が引けるか（記録しない）
  tr.has = function (s) { if (!s || !JA.test(s)) return true; var o = onMiss, hit = true; onMiss = function () { hit = false; }; try { tr(s); } finally { onMiss = o; } return hit; };
  tr.JA = JA; return tr;
}
if (typeof module !== 'undefined' && module.exports) module.exports = { makeTr: makeTr };
if (typeof window !== 'undefined') (function () {
  var W = window, D = document, R = (W.RIDE = W.RIDE || {});
  var JA = /[\u3000-\u30ff\u3400-\u9fff\uff01-\uff60]/;   // DOM で見る字：かな・漢字と和文の約物・全角
  function pick() {
    var q = null; try { q = new URLSearchParams(location.search).get('lang'); } catch (e) { /* */ }
    if (q === 'ja' || q === 'en') { try { sessionStorage.setItem('kz.lang', q); } catch (e) { /* */ } return q; }
    try { var s = sessionStorage.getItem('kz.lang'); if (s === 'ja' || s === 'en') return s; } catch (e) { /* */ }
    try { var v = localStorage.getItem('kazekiri.lang'); if (v === 'ja' || v === 'en') return v; } catch (e) { /* */ }
    if (navigator.webdriver) return 'ja';
    var ls = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ja']);
    return /^ja\b/i.test(ls[0] || '') ? 'ja' : 'en';
  }
  var lang = pick();
  var I = (R.i18n = {
    lang: lang, miss: {}, seen: 0,
    t: function (s) { return s; },
    // 設定から替える：保存して読み直す（このタブの ?lang の持ち越しは消す）
    set: function (v) { try { localStorage.setItem('kazekiri.lang', v); sessionStorage.removeItem('kz.lang'); } catch (e) { /* */ } },
    raw: function (fn) { return fn(); },
  });
  if (lang !== 'en') return;
  D.documentElement.lang = 'en';
  D.documentElement.classList.add('lang-en');
  // 辞書と英語の組みの CSS（同期で読む＝最初の字が出る前に揃う）
  var base = (D.currentScript && D.currentScript.src) ? D.currentScript.src.replace(/js\/i18n\.js.*$/, '') : '';
  D.write('<script src="' + base + 'js/lang_en.js"><\/script><link rel="stylesheet" href="' + base + 'css/lang_en.css">');
  var rawDepth = 0, tr = makeTr(function () { return W.KZ_EN || {}; }, function (core) { if (!I.miss[core] && W.__kzMiss) try { W.__kzMiss(core, ''); } catch (e) { /* */ } I.miss[core] = (I.miss[core] || 0) + 1; });
  I.t = tr;
  I.raw = function (fn) { rawDepth++; try { return fn(); } finally { rawDepth--; } };
  var ATTR = ['aria-label', 'title', 'alt', 'placeholder'];
  function keep(el) { for (var e = el; e && e.nodeType === 1; e = e.parentNode) { if (e.getAttribute('data-i18n') === 'keep') return true; var n = e.nodeName; if (n === 'SCRIPT' || n === 'STYLE') return true; } return false; }
  function doText(n) { var v = n.nodeValue; if (!v || !JA.test(v) || keep(n.parentNode)) return; var w = tr(v); if (w !== v) n.nodeValue = w; }
  function doEl(el) {
    if (keep(el)) return;
    for (var i = 0; i < ATTR.length; i++) { var a = el.getAttribute(ATTR[i]); if (a && JA.test(a)) { var w = tr(a); if (w !== a) el.setAttribute(ATTR[i], w); } }
    var it = D.createTreeWalker(el, 5 /* 要素と文字 */, null), x;
    while ((x = it.nextNode())) {
      if (x.nodeType === 3) doText(x);
      else { var nn = x.nodeName; if (nn === 'SCRIPT' || nn === 'STYLE' || (x.getAttribute && x.getAttribute('data-i18n') === 'keep')) continue; for (var j = 0; j < ATTR.length; j++) { var b = x.getAttribute(ATTR[j]); if (b && JA.test(b)) { var w2 = tr(b); if (w2 !== b) x.setAttribute(ATTR[j], w2); } } }
    }
  }
  var mo = new MutationObserver(function (recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'attributes') { var el = r.target, a = el.getAttribute(r.attributeName); if (a && JA.test(a) && !keep(el)) { var w = tr(a); if (w !== a) el.setAttribute(r.attributeName, w); } }
      else for (var j = 0; j < r.addedNodes.length; j++) { var n = r.addedNodes[j]; if (n.nodeType === 3) doText(n); else if (n.nodeType === 1) doEl(n); }
    }
  });
  mo.observe(D.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  I.sweep = function () { doEl(D.documentElement); };
  if (D.title && JA.test(D.title)) D.title = 'KAZAKIRI';
  // canvas の字。街の看板・表札・路面の字（paint.js・paint2.js・night.js・signs.js が描く世界の絵）は訳さずに残す（docs/174 §2：舞台が日本の街）。
  //   見分け方：訳の無い字だけ、呼び出し元をその時一度だけ見る（字ごとに覚える）
  var WORLD = Object.create(null);
  function world(s) { if (WORLD[s] !== undefined) return WORLD[s]; if (tr.has(s)) return (WORLD[s] = false); var st = ''; try { st = new Error().stack || ''; } catch (e) { /* */ } return (WORLD[s] = /\/js\/(paint2?|night|signs|world)\.js/.test(st)); }
  function wrap(P) { if (!P || P.__kzI18n) return; P.__kzI18n = 1;
    ['fillText', 'strokeText', 'measureText'].forEach(function (k) { var f = P[k]; if (!f) return; P[k] = function (s) { if (!rawDepth && typeof s === 'string' && JA.test(s) && !world(s)) { var a = Array.prototype.slice.call(arguments); a[0] = tr(s); return f.apply(this, a); } return f.apply(this, arguments); }; });
  }
  wrap(W.CanvasRenderingContext2D && W.CanvasRenderingContext2D.prototype);
  wrap(W.OffscreenCanvasRenderingContext2D && W.OffscreenCanvasRenderingContext2D.prototype);
})();
