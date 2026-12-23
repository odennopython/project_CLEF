// 遊びの本体（prototype/slice2）を Capacitor の webDir（app/www）へ写す（docs/114 §2）。
//   node scripts/copy-web.mjs            … 写して、中身を確かめる（足りない物・外への URL があれば 1 で終わる）
// 写し方：
//   - prototype/slice2 → www/（道具・撮った画・sw.js・設計の絵・?orig 用の VRM は写さない）
//   - prototype/slice/assets → www/slice/assets（main.js は '../slice/assets/' を読む。www/index.html から見た '../slice' は、根より上に出ないので
//     capacitor://localhost/slice/… になる＝本体のコードを変えずに同じ道で読める）
//   - app/web-native/*.js → www/native/、app/iap.config.json → www/native/iap.json
//   - 本体の module を esbuild で束ねて www/js/main.b.js に置き、www/index.html の読み込みをそれへ替える（scripts/lib/bundle.mjs。esbuild が無い・KZ_NOBUNDLE=1 なら束ねない）
//   - www/index.html の boot.js の前に native/flags.js と native/kz-save.js と native/kz-cloud.js を差し込む（アプリだけ。Web 版の index.html は変えない）
//   - 環境変数 KZ_DEV=1 の時だけ、開発者モードを開けるビルドにする（native/flags.js の dev。既定は閉じる＝審査ガイドライン 2.5.19。docs/114 §2）
// 確かめること：sw.js の一覧（SHELL・LIB・ASSETS＝オフラインで遊ぶのに要る物の全部）が www に揃っているか、js・css・html に外へ読みに行く URL が無いか。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bundleWww } from './lib/bundle.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(APP, '..');
const SRC = path.join(REPO, 'prototype', 'slice2');
const SLICE_ASSETS = path.join(REPO, 'prototype', 'slice', 'assets');
const WWW = path.join(APP, 'www');
const rel = (root, f) => path.relative(root, f).split(path.sep).join('/');

// 写さない物（slice2 の中の道。前方一致）
const SKIP = ['tools/', 'shots/', 'sw.js', 'assets/design/', 'assets/vrm_orig/', 'assets/body/'];   // assets/body：まだ既定でない新しい体（docs/188。既定にする時は外し、代わりに assets/vrm/ を入れる）
const SKIP_EXT = /\.(md|py|mjs|map|psd|blend|txt)$/i;
// ただし許諾の全文は写す（OFL 1.1 の条件 2「各写しに著作権の表示とこの許諾を含める」。クレジットの画面がここへ繋ぐ。docs/114 §9）
const KEEP = [/^assets\/fonts\/OFL-[^/]+\.txt$/];
const skipExt = (r) => SKIP_EXT.test(r) && !KEEP.some((k) => k.test(r));
// 外の URL として許す物（読みに行かない：共有のカードの meta と、遊びの外へ出す案内の a 要素）
const URL_OK = [/^https:\/\/odennopython\.github\.io\/project_CLEF\//, /^https:\/\/vroid\.pixiv\.help\//, /^http:\/\/www\.w3\.org\//];

function copyTree(from, to, filter) {
  let n = 0, bytes = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name), r = rel(from, f) + (e.isDirectory() ? '/' : '');
      if (!filter(r)) continue;
      if (e.isDirectory()) { walk(f); continue; }
      const dst = path.join(to, rel(from, f)); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(f, dst);
      n++; bytes += fs.statSync(f).size;
    }
  };
  walk(from); return { n, bytes };
}

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });
const a = copyTree(SRC, WWW, (r) => !SKIP.some((s) => r === s || r.startsWith(s)) && !skipExt(r) && !r.split('/').some((p) => p.startsWith('.')));
const b = copyTree(SLICE_ASSETS, path.join(WWW, 'slice', 'assets'), (r) => !SKIP_EXT.test(r) && !r.split('/').some((p) => p.startsWith('.')));
fs.mkdirSync(path.join(WWW, 'native'), { recursive: true });
for (const f of fs.readdirSync(path.join(APP, 'web-native'))) fs.copyFileSync(path.join(APP, 'web-native', f), path.join(WWW, 'native', f));
const iap = JSON.parse(fs.readFileSync(path.join(APP, 'iap.config.json'), 'utf8'));
fs.writeFileSync(path.join(WWW, 'native', 'iap.json'), JSON.stringify({ v: iap.v, packs: iap.packs }) + '\n');
const DEV = process.env.KZ_DEV === '1', CLOUD = process.env.KZ_CLOUD === '1';   // CLOUD：iCloud の引き継ぎ（kz-cloud.js、docs/176）。App ID に iCloud を付けるまでは切（既定）
fs.writeFileSync(path.join(WWW, 'native', 'flags.js'), '// copy-web.mjs が書く。dev：開発者モードを開けるか（KZ_DEV=1 の確かめ用ビルドだけ true）。cloud：iCloud の引き継ぎ（KZ_CLOUD=1 の時だけ true）\nwindow.KZ_FLAGS = Object.freeze({ dev: ' + DEV + ', cloud: ' + CLOUD + ' });\n');

// index.html に端末の控え（kz-save.js）を差し込む
const IX = path.join(WWW, 'index.html');
let ix = fs.readFileSync(IX, 'utf8');
const BOOT = '<script src="js/boot.js"></script>';
if (!ix.includes(BOOT)) throw new Error('index.html に boot.js の行が無い（差し込めない）');
ix = ix.replace(BOOT, '<script src="native/flags.js"></script><script src="native/kz-save.js"></script><script src="native/kz-cloud.js"></script>' + BOOT);   // kz-cloud は kz-save の後（控えを戻してから雲と合わせる）
fs.writeFileSync(IX, ix);

// 本体の module を束ねる（アプリの包みだけ。docs/127 §8.37）。esbuild が無い・KZ_NOBUNDLE=1 なら束ねない
const BUN = await bundleWww(WWW);
console.log(BUN.skipped ? `束ね：しない（${BUN.skipped}）` : `束ね：module ${BUN.inputs} 個 → ${BUN.files} 個（${(BUN.bytes / 1048576).toFixed(2)}MB）`);

// ── 確かめる ──
const errs = [];
// 1. sw.js の一覧の全部がある（'../slice/assets/x' は 'slice/assets/x'）
const sw = fs.readFileSync(path.join(SRC, 'sw.js'), 'utf8');
const gen = (sw.match(/\/\/ <gen>([\s\S]*?)\/\/ <\/gen>/) || [])[1] || '';
const listed = [...gen.matchAll(/^\s*'([^']+)',$/gm)].map((m) => m[1]);
if (listed.length < 20) errs.push('sw.js の一覧が読めない（' + listed.length + ' 個）');
for (const f of listed) { const w = f.replace(/^\.\.\/slice\//, 'slice/'); if (!fs.existsSync(path.join(WWW, w))) errs.push('足りない：' + w); }
// 2. 外へ読みに行く URL が無い（js・css・html・json・webmanifest）
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const texts = walk(WWW).filter((f) => /\.(js|css|html|json|webmanifest)$/.test(f) && !/\/vendor\//.test(f) && !/licenses\.json$/.test(f) && !/\/js\/(main\.b|b_[^/]+)\.js$/.test(f));   // 束ねた物（main.b.js・b_*.js）は元の js（ここで確かめる）と vendor でできているので外す（docs/127 §8.37）   // licenses.json は出典の記録（読みに行かない）
const urls = new Map();
for (const f of texts) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/https?:\/\/[^\s'"`)<>\\]+/g)) { if (URL_OK.some((re) => re.test(m[0]))) continue; const k = rel(WWW, f); urls.set(k, (urls.get(k) || []).concat(m[0])); }
}
for (const [f, us] of urls) errs.push('外への URL：' + f + ' ' + [...new Set(us)].slice(0, 5).join(' '));
// 3. importmap と basis の道が同梱の vendor を指す
if (!/"three":"\.\/vendor\/three@/.test(ix)) errs.push('importmap が vendor/ を指していない');

// 記録（写した元の版と数）
let commit = 'unknown'; try { commit = execFileSync('git', ['-C', REPO, 'rev-parse', '--short=12', 'HEAD']).toString().trim(); } catch (e) { /* git が無い */ }
const all = walk(WWW), size = all.reduce((s, f) => s + fs.statSync(f).size, 0);
const h = crypto.createHash('sha256'); for (const f of all.sort()) { h.update(rel(WWW, f)); h.update(fs.readFileSync(f)); }
fs.writeFileSync(path.join(WWW, 'native', 'build.json'), JSON.stringify({ from: 'prototype/slice2', commit, dev: DEV, files: all.length, bytes: size, sha256: h.digest('hex').slice(0, 16) }) + '\n');

console.log(`www/ に写した：slice2 ${a.n} 個（${(a.bytes / 1048576).toFixed(1)}MB）、slice/assets ${b.n} 個（${(b.bytes / 1048576).toFixed(1)}MB）、合計 ${all.length + 1} 個 ${(size / 1048576).toFixed(1)}MB。sw.js の一覧 ${listed.length} 個を照合`);
if (errs.length) { console.error('問題：\n  ' + errs.join('\n  ')); process.exit(1); }
console.log('揃っている。外へ読みに行く URL は無い。開発者モード：' + (DEV ? '開ける（KZ_DEV=1、確かめ用）' : '閉じる'));
