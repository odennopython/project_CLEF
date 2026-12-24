// 行の途中の // が、後ろの命令を飲み込んでいないか。全部の js を見る（check_js.sh から呼ばれるので、公開の束ねの前に必ず通る）
//  2026-12-24：lords.js の二か所で、水鏡の偽者の武器・影・足音と、オルスの聴く音が丸ごと消えていた。構文としては正しいので、構文の検査では見つからない
//   node tools/check_chuu.mjs [game のある所/game]      自分の見分けを試す：--jibun
//  見分け：文字列・正規表現・ひな形（GLSL も）を読み分け、命令の後に続く // の中に、命令の形（代入・呼び出し・if など）が ; か } で終わっている物を挙げる。本当に注釈なら /* */ で書く
import fs from 'node:fs'; import path from 'node:path';
const CODE = [/(?:^|[\s;])(?:if|for|while|switch) ?\([^\n]*\)[^\n]*[;}]/, /(?:^|[\s;])(?:const|let|var|return|throw|break|continue)\b[^\n]*;/, /(?:^|[\s;])[A-Za-z_$][\w$]*(?:\??\.[\w$]+|\[[^\]]*\])*\s*(?:=(?![=>])|\+=|-=|\*=|\/=|\?\?=|\|\|=|&&=|\+\+|--)[^\n]*[;}]/, /(?:^|[\s;])[A-Za-z_$][\w$]*(?:\??\.[\w$]+)*\((?:[^()\n]|\([^()\n]*\))*\)\s*;/];
export function scan(src) {
  const out = [], n = src.length, st = []; let i = 0, line = 1, code = '', prev = ''; // code＝この行の、注釈でない文字　prev＝直前の字（割り算か正規表現かの見分け）
  const see = (j, glsl) => { let e = src.indexOf('\n', j); if (glsl) for (let k = j; k < n && src[k] !== '\n'; k++) if (src[k] === '\\') k++; else if (src[k] === '`' || src[k] === '$' && src[k + 1] === '{') { e = k; break; } /* ひな形の終わりまで */ const t = src.slice(j + 2, e < 0 ? n : e); if (code.trim() && CODE.some(r => r.test(t)) && !/^\s*(node|tools|bash|cd|npx|https?:)/.test(t)) out.push({ line, t: t.trim(), glsl }); return e < 0 ? n : e; };
  while (i < n) {
    const c = src[i], d = src[i + 1], tpl = st.at(-1) === '`';
    if (c === '\n') { line++; code = ''; i++; continue; }
    if (tpl) { if (c === '\\') { i += 2; continue; } if (c === '`') { st.pop(); prev = 'x'; i++; continue; } if (c === '$' && d === '{') { st.push('{'); prev = ''; i += 2; continue; } if (c === '/' && d === '/' && src[i - 1] !== ':') { i = see(i, 1); continue; } code += c; i++; continue; }
    if (c === '/' && d === '/') { i = see(i, 0); continue; } if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); for (const x of src.slice(i, e)) if (x === '\n') { line++; code = ''; } i = e + 2; continue; }
    if (c === "'" || c === '"') { let j = i + 1; while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1; code += 's'; prev = 'x'; i = j + 1; continue; }
    if (c === '`') { st.push('`'); code += '`'; i++; continue; }
    if (c === '/' && (!prev || /[=(,:;!&|?{}\[+\-*%<>~^]/.test(prev) || /(?:^|[^\w$.])(?:return|typeof|case|in|of)\s*$/.test(code))) { let j = i + 1, b = 0; while (j < n && src[j] !== '\n' && (src[j] !== '/' || b)) { if (src[j] === '\\') j++; else if (src[j] === '[') b = 1; else if (src[j] === ']') b = 0; j++; } code += 'r'; prev = 'x'; i = j + 1; continue; }
    if (c === '{') st.push('b'); if (c === '}') st.pop(); code += c; if (!/\s/.test(c)) prev = c; i++;
  } return out;
}
if (process.argv[2] === '--jibun') { const T = [["a(); // 影は色で見分ける twinArm(s); rig(s, ctx);", 1], ["n = 1; // 蹴り出した所だけ if (f.hit8) { f.hit8 = 0; n = 1; }", 1], ["x = 2; // 前と同じ let q = 3;", 1], ["const u = 'http://a/b'; f(u);", 0], ["if (/https?:\\/\\//.test(u)) go(); // 網の外は読まない", 0], ["a = b / c; d = e / f; // 割り算", 0], ["s = `void main(){ float a=1.; // 端 float b=2.;\n}`;", 1], ["// 頭の説明 a = 1;", 0], ["a(); // f.hush の間だけ（約1秒）", 0], ["s = `${ /* x */ q ? '//' : 1 } // `; r();", 0]]; let bad = 0; for (const [q, k] of T) { const r = scan(q).length; if (r !== k) { bad++; console.log('見分けの誤り', JSON.stringify(q), r, '≠', k); } } console.log(bad ? `違反 ${bad} 件` : `合格 ${T.length} 例`); process.exit(bad ? 1 : 0); }
const G = process.argv[2] ?? path.join(path.dirname(new URL(import.meta.url).pathname), '../game'); let k = 0, bad = 0; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.js')) { k++; for (const o of scan(fs.readFileSync(p, 'utf8'))) { bad++; console.log(`注釈が命令を飲み込んでいる ${path.relative(G, p)}:${o.line}${o.glsl ? '（ひな形の中）' : ''}： // ${o.t.slice(0, 110)}`); } } } }; walk(path.join(G, 'js'));
console.log(`${k} 個を見て、飲み込み ${bad}`); process.exit(bad ? 1 : 0);
