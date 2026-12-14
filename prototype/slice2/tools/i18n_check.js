// i18n_check.js（LC、docs/174）：英語の訳の抜けを数える。node tools/i18n_check.js [訳の無い字の記録.jsonl …]
//   ①静的：tools/i18n_keys.js の鍵（js と index.html の画面に出うる和文）を js/lang_en.js で引き、引けない物を出す。
//   ②実行時：KZ_LANG=en KZ_MISS=<file> で道具（qa_ui・qa_tour など）を回して溜めた「訳の無い字」を、今の辞書で引き直し、まだ引けない物を出す。
//   終了の値：①②の残りが 0 なら 0。
const path = require('path'), fs = require('fs');
const SL = path.join(__dirname, '..');
const { makeTr } = require(path.join(SL, 'js', 'i18n.js'));
global.window = {}; require(path.join(SL, 'js', 'lang_en.js')); const EN = global.window.KZ_EN, SKIP = new Set(global.window.KZ_EN_SKIP || []);
const { keys } = require('./i18n_keys');
const miss = new Set(), tr = makeTr(() => EN, (k) => miss.add(k));
const stat = []; for (const [k, at] of keys()) { if (SKIP.has(k) || /^[#.][\w-]+[\s{]|\{[^}]*:[^}]*\}/.test(k)) continue; const before = miss.size; tr(k); if (miss.size > before) stat.push(at + '\t' + k); }
const run = new Map(); for (const f of process.argv.slice(2)) for (const ln of fs.readFileSync(f, 'utf8').split('\n')) { if (!ln) continue; let k; try { k = JSON.parse(ln)[0]; } catch (e) { continue; } const before = miss.size; tr(k); if (miss.size > before || (run.has(k))) run.set(k, (run.get(k) || 0) + 1); }
const left = [...run.keys()].filter((k) => { const m0 = miss.size; miss.delete(k); tr(k); return miss.has(k); });
if (stat.length) { console.log('## 静的：訳の無い鍵 ' + stat.length); for (const s of stat) console.log(s); }
if (process.argv.length > 2) { console.log('## 実行時：訳の無い字 ' + left.length); for (const k of left) console.log(JSON.stringify(k)); }
console.error('静的 ' + stat.length + '・実行時 ' + left.length + '（辞書 ' + Object.keys(EN).length + '）');
process.exitCode = stat.length + left.length ? 1 : 0;
