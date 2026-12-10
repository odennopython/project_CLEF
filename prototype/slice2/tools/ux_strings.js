// 画面に出る文字列の棚卸し（UX、統括 2026-12-10）。node tools/ux_strings.js [出力=../../docs/135-ux-strings.md]
//   js/*.js の文字列（'…' "…" `…`、テンプレートの中も）から日本語を含む物を抜き、ファイル:行・画面（ファイルと囲む関数から）・文言を表にする。注釈は除く。
//   開発者用（dev.js・sk_*・rival_motion など）は外す。前の形（?ui3=0・?ui4=0）の分岐の字も混ざるので、同じ行に UI3/UI4 の三項がある物には「分岐」と印を付ける。
const fs = require('fs'), path = require('path');
const SL = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(SL, '..', '..', 'docs', '135-ux-strings.md');
const SKIP = /^(dev|sk_speed|sk_flow|sk_presence|sk_heavy|rival_motion|audio|vrm_|ktx2|lod|look_uni|mat|paint|post|shade|spark|sky|wear|world|wind_state|night|motion|present|ride_wait|native|shell|signs|rivals|nagi|cam|chars)/;
const SKIPLN = { 'combat.js': (n, fn) => n < 100 || /^(simulate|save)$/.test(fn), 'forge.js': (n) => n >= 895, 'meta.js': (n) => n >= 355, 'cont.js': (n) => n >= 69 };   // 開発者の板（調整の値・数えの表示）   // 調整の値の名（開発者の板）と模擬の名
const SCREEN = { 'home.js': 'ホーム・地図・設定・一時停止・負け', 'meta.js': '結果・成長・店', 'forge.js': '鍛冶場・刀', 'swords.js': '刀の表（名・能力・由来）', 'dojo.js': '修練（技）', 'hero.js': '主人公', 'cont.js': '続きの品', 'a2hs.js': 'ホーム画面に追加の案内', 'ui.js': '遊びの中の字', 'hpbar.js': '頭上のゲージ', 'combat.js': '遊びの中（教え・字幕）', 'main.js': '遊びの中・幕', 'boot.js': '起動の失敗', 'iap.js': '購入', 'stages.js': 'ステージの名', 'stage5.js': '終幕', 'icons.js': '印の名' };
const JA = /[぀-ヿ一-鿿]/;
function scan(src) {   // 文字列の断片 [{line, text}]。注釈は飛ばす。テンプレートの ${…} の中も読む
  const out = []; let i = 0, line = 1;
  const push = (t, l) => { if (/uniform |void main|gl_Frag|varying /.test(t)) return; const x = t.replace(/<[^>]*>/g, ' ').replace(/<[^>]*$/, ' ').replace(/^[^<]*>/, ' ').replace(/\s+/g, ' ').trim(); if (JA.test(x)) out.push({ line: l, text: x }); };   // 字だけ（タグ・SVG・GLSL は外す）
  function tpl() { let buf = '', l0 = line; i++; while (i < src.length) { const c = src[i]; if (c === '\n') line++; if (c === '\\') { buf += src[i + 1] || ''; i += 2; continue; } if (c === '`') { i++; push(buf, l0); return; } if (c === '$' && src[i + 1] === '{') { push(buf, l0); buf = ''; i += 2; code(1); l0 = line; continue; } buf += c; i++; } }
  function str(q) { let buf = '', l0 = line; i++; while (i < src.length) { const c = src[i]; if (c === '\\') { buf += src[i + 1] || ''; i += 2; continue; } if (c === q || c === '\n') { i++; if (c === '\n') line++; push(buf, l0); return; } buf += c; i++; } }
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
const rows = [];
for (const f of fs.readdirSync(path.join(SL, 'js')).filter((x) => x.endsWith('.js') && !SKIP.test(x)).sort()) {
  const src = fs.readFileSync(path.join(SL, 'js', f), 'utf8'), lines = src.split('\n');
  const fnAt = (n) => { for (let k = n - 1; k >= Math.max(0, n - 400); k--) { const m = lines[k].match(/function (\w+)\s*\(|const (\w+) = (?:\([^)]*\)|\w+) =>|^\s{2,4}(\w+): (?:\([^)]*\)|\w+) =>/); if (m) return m[1] || m[2] || m[3]; } return ''; };
  for (const s of scan(src)) { const L = lines[s.line - 1] || '', dev = /dev|開発者|R\.dev|debug|console\./.test(L) && !/devMode|開発者モード：購入/.test(L);
    if (dev || (SKIPLN[f] && SKIPLN[f](s.line, fnAt(s.line)))) continue; rows.push({ f, line: s.line, fn: fnAt(s.line), text: s.text, br: /UI[34] \?|!UI[34]/.test(L) }); }
}
const esc = (t) => t.replace(/\|/g, '｜').replace(/</g, '&lt;').slice(0, 160);
const md = ['# 135 画面に出る文字列の一覧（UX の棚卸し、2026-12-10）', '', `\`node prototype/slice2/tools/ux_strings.js\` で作り直す。${rows.length} 件。js の文字列から日本語を含む物を抜いた（注釈・開発者用は外す）。`, '「分岐」＝同じ行に ?ui3=0・?ui4=0 の前の形の字が混ざる（既定では出ない字を含む）。画面は、ファイルと囲む関数から見当を付けた物。', '',
  '| ファイル:行 | 画面 | 関数 | 文言 | 分岐 |', '|---|---|---|---|---|', ...rows.map((r) => `| ${r.f}:${r.line} | ${SCREEN[r.f] || ''} | ${r.fn} | ${esc(r.text)} | ${r.br ? '分岐' : ''} |`)].join('\n') + '\n';
fs.writeFileSync(OUT, md); console.log(OUT, rows.length, Object.entries(rows.reduce((a, r) => ((a[r.f] = (a[r.f] || 0) + 1), a), {})).map(([k, v]) => k + ':' + v).join(' '));
