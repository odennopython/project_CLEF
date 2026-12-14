// i18n_keys.js（LC、docs/174）：画面に出うる和文の鍵を js と index.html から書き出す。node tools/i18n_keys.js [--json]
//   鍵＝js/i18n.js が引く形：文字列の中のタグで区切った一片ずつ、前後の空白を除き、テンプレートの ${…} は {0} {1}… に置く。
//   ux_strings.js と同じく注釈・開発者用（dev・console・調整の板）を外す。出力：鍵ごとに初めの場所。訳の無い鍵（js/lang_en.js に無い物）に印。
const fs = require('fs'), path = require('path');
const SL = path.join(__dirname, '..');
const SKIP = /^(dev|perfhud|sk_|rival_motion|audio|vrm_|ktx2|lod|look_uni|mat|paint|post|shade|spark|sky|wear|world|wind_state|night|motion|ride_wait|native|shell|signs|rivals|nagi|cam|chars|cache|grade|grime|lang_en|i18n|foe_kata|foe_arms)/;
const SKIPLN = { 'combat.js': (n, fn) => n < 100 || /^(simulate|save)$/.test(fn) };   // ux_strings.js の行の境（forge・meta・cont の後ろは開発者の板）は古いので使わない。開発者の字は下の SKIP（R.dev・console）と辞書の KZ_EN_SKIP で外す
const JA = /[぀-ヿ㐀-鿿！-｠]/;
function scan(src) {   // [{line, key}]
  const out = []; let i = 0, line = 1;
  const push = (t, l) => { if (/uniform |void main|gl_Frag|varying /.test(t)) return;
    for (let seg of t.split(/<[^>]*>|<[^>]*$|^[^<]*>/)) { seg = seg.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim(); if (JA.test(seg)) out.push({ line: l, key: seg }); } };
  function tpl() { let buf = '', l0 = line, n = 0; i++; while (i < src.length) { const c = src[i]; if (c === '\n') line++; if (c === '\\') { buf += src[i + 1] || ''; i += 2; continue; } if (c === '`') { i++; push(buf, l0); return; } if (c === '$' && src[i + 1] === '{') { i += 2; code(1); buf += '{' + (n++) + '}'; continue; } buf += c; i++; } }
  function str(q) { let buf = '', l0 = line; i++; while (i < src.length) { const c = src[i]; if (c === '\\') { const d = src[i + 1]; buf += d === 'n' ? '\n' : (d || ''); i += 2; continue; } if (c === q || c === '\n') { i++; if (c === '\n') line++; push(buf, l0); return; } buf += c; i++; } }
  function code(depth) { while (i < src.length) { const c = src[i], d = src[i + 1];
    if (c === '\n') { line++; i++; continue; }
    if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
    if (c === "'" || c === '"') { str(c); continue; }
    if (c === '`') { tpl(); continue; }
    if (depth) { if (c === '{') depth++; else if (c === '}') { depth--; if (!depth) { i++; return; } } }
    i++; } }
  code(0); return out;
}
function keys() {
  const rows = new Map();
  for (const f of fs.readdirSync(path.join(SL, 'js')).filter((x) => x.endsWith('.js') && !SKIP.test(x)).sort()) {
    const src = fs.readFileSync(path.join(SL, 'js', f), 'utf8'), lines = src.split('\n');
    const fnAt = (n) => { for (let k = n - 1; k >= Math.max(0, n - 400); k--) { const m = lines[k].match(/function (\w+)\s*\(|const (\w+) = (?:\([^)]*\)|\w+) =>|^\s{2,4}(\w+): (?:\([^)]*\)|\w+) =>/); if (m) return m[1] || m[2] || m[3]; } return ''; };
    // 開発者モードの欄（R.devExt に足す関数の中）は外す：始まりの行から、同じ字下げで閉じる行まで
    const devR = []; lines.forEach((ln, i) => { const m = ln.match(/^(\s*)(?:\(R\.devExt = R\.devExt \|\| \[\]\)\.push\(\(|const devSection = |function devSection)/); if (!m) return; const ind = m[1]; let j = i + 1; while (j < lines.length && !(lines[j].startsWith(ind + '}') || lines[j].startsWith(ind + '});'))) j++; devR.push([i + 1, j + 1]); });
    const inDev = (n) => devR.some(([a, b]) => n >= a && n <= b);
    for (const s of scan(src)) { const L = lines[s.line - 1] || '';
      if (inDev(s.line)) continue;
      if (f === 'kumi.js' && !/^\s+\w+: \{[^}]*name: '/.test(lines[s.line - 1] || '')) continue;   // kumi.js は型の名（TYPES の name）だけ：負けの画に相手の名として出る（home.js loseRp）。勢力・役の字は出ない
      if (f === 'kumi.js') { const nm = (lines[s.line - 1].match(/name: '([^']+)'/) || [])[1]; if (s.key !== nm) continue; }
      if ((/R\.dev|console\./.test(L) && !/devMode/.test(L)) || (SKIPLN[f] && SKIPLN[f](s.line, fnAt(s.line)))) continue;
      if (/^\[[a-z0-9_ ]+\]/i.test(s.key)) continue;   // [slice] などの記録の頭
      if (!rows.has(s.key)) rows.set(s.key, f + ':' + s.line); }
  }
  let html = fs.readFileSync(path.join(SL, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<(title|meta)\b[^>]*>/g, '');
  for (const seg of html.split(/<[^>]*>/)) { const k = seg.replace(/\s+/g, ' ').trim(); if (JA.test(k) && !rows.has(k)) rows.set(k, 'index.html'); }
  return rows;
}
module.exports = { keys, scan };
if (require.main === module) {
  global.window = {}; try { require(path.join(SL, 'js', 'lang_en.js')); } catch (e) { /* */ }
  const EN = global.window.KZ_EN || {}, rows = keys(); let miss = 0;
  const list = [...rows].map(([k, at]) => { const has = Object.prototype.hasOwnProperty.call(EN, k); if (!has) miss++; return { k, at, has }; });
  if (process.argv.includes('--json')) console.log(JSON.stringify(list, null, 1));
  else { for (const r of list) if (!r.has) console.log(r.at + '\t' + r.k); console.error(rows.size + ' keys, ' + miss + ' 訳なし'); }
}
