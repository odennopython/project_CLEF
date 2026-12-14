// sw.js の一覧（<gen> の印の間）を作り直す（docs/78 §47）。本体・資産・vendor を足したり消したりしたら実行する：node tools/swlist.js
//   本体（SHELL）：index.html・shell.html（殻のページ、docs/128 §9）・manifest・js/*.js・icons/*（起動画像は除く）・css/・assets/brand・assets/fonts・assets/ui・assets/sky（殻の道の空、docs/128 §13）の小さな物・assets/map（地図の焼いた景、P4）・assets/legal/licenses.json（クレジットの許諾の全文）（世代ごとに丸ごと持つ）
//   LIB：vendor/ の版付きの道（three@…・three-vrm@…）。LIB_ID は版の名前（変われば古い LIB を消す）
//   ASSETS：assets/vrm・assets/audio・../slice/assets（大きい資産。初回の後に後ろで全部取る＝オフラインで全ステージ）
//   BUILD：本体と一覧の中身の sha256 の頭 12 桁。本体を変えるたびに変わる＝sw.js が変わる＝ブラウザが新しい sw.js を入れる（次の起動で差し替え）
// node tools/swlist.js --check：一覧が古ければ 1 で終わる（検査用）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), SW = path.join(ROOT, 'sw.js');
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const shell = ['index.html', 'shell.html', 'manifest.webmanifest', ...walk(path.join(ROOT, 'js')).filter((f) => /\.js$/.test(f)).map(rel).sort(), ...walk(path.join(ROOT, 'icons')).filter((f) => /\.(png|svg|ico)$/.test(f) && !/splash-/.test(f)).map(rel).sort(), ...[path.join(ROOT, 'css'), ...['brand', 'fonts', 'ui', 'map', 'tech', 'sky'].map((d) => path.join(ROOT, 'assets', d))].flatMap(walk).filter((f) => /\.(svg|png|webp|woff2|css)$/.test(f)).map(rel).sort(), 'assets/legal/licenses.json'].filter((f) => fs.existsSync(path.join(ROOT, f)));
const lib = walk(path.join(ROOT, 'vendor')).map(rel).filter((f) => /\.(js|wasm|woff2|css)$/.test(f)).sort();
const assets = [...walk(path.join(ROOT, 'assets', 'vrm')), ...walk(path.join(ROOT, 'assets', 'audio')), ...walk(path.join(ROOT, 'assets', 'paint')), ...walk(path.join(ROOT, '..', 'slice', 'assets'))]   // assets/paint：焼いた町の絵（tools/bake_paint.js、docs/156 §19.11）
  .map(rel).filter((f) => /\.(vrm|ktx2|glb|json|bin|mp3|m4a|aac|ogg|opus|wav|flac|webm|gz)$/.test(f) && !/licenses\.json$/.test(f)).sort();
const libId = lib.map((f) => (f.match(/^vendor\/([^/]+@[^/]+)\//) || [])[1]).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('+');
const h = crypto.createHash('sha256'); for (const f of shell) { h.update(f); h.update(fs.readFileSync(path.join(ROOT, f))); } h.update(JSON.stringify([lib, assets]));
const build = h.digest('hex').slice(0, 12);
const J = (a) => '[\n' + a.map((s) => "  '" + s + "',").join('\n') + '\n]';
const gen = `// <gen>\nconst BUILD = '${build}';\nconst SHELL = ${J(shell)};\nconst LIB = ${J(lib)};\nconst ASSETS = ${J(assets)};\nconst LIB_ID = '${libId}';\n// </gen>`;
const src = fs.readFileSync(SW, 'utf8'), out = src.replace(/\/\/ <gen>[\s\S]*?\/\/ <\/gen>/, gen);
const size = (a) => a.reduce((s, f) => s + fs.statSync(path.join(ROOT, f)).size, 0) / 1048576;
if (process.argv.includes('--check')) { if (out !== src) { console.error('sw.js の一覧が古い：node tools/swlist.js を実行する'); process.exit(1); } console.log('sw.js の一覧は新しい（BUILD ' + build + '）'); process.exit(0); }
fs.writeFileSync(SW, out);
console.log(`BUILD ${build}：本体 ${shell.length} 個 ${size(shell).toFixed(2)}MB、LIB ${lib.length} 個 ${size(lib).toFixed(2)}MB（${libId}）、資産 ${assets.length} 個 ${size(assets).toFixed(2)}MB`);
