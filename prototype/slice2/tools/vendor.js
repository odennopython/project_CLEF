// 外部 CDN を使わないための自前配信（docs/78 §47）。npm から現在と完全に同じ版を取り、prototype/slice2/vendor/ と assets/vrm/ に置く。
//   node tools/vendor.js            … three・three-vrm を置き直す。VRM は無い時だけ取る
//   VRM_SRC=<dir> node tools/vendor.js … VRM を手元の写し（madjin_vrm-samples_master_vroid_stable_AvatarSample_X.vrm か AvatarSample_X.vrm）から置く。置いた VRM は tools/vrm_slim.py で軽くする（docs/78 §51）
// 版を上げる時は THREE・VRM_LIB を変え、index.html の importmap と js/main.js の basis の道を同じ名前に直す（道に版が入る＝service worker は中身を変わらない物として扱う）。
// 置いた物の一覧・sha256・出所は vendor/VERSIONS.json に書く。
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), VEN = path.join(ROOT, 'vendor');
const THREE = '0.187.0', VRM_LIB = '3.6.1';
const ADDONS = ['loaders/GLTFLoader.js', 'loaders/KTX2Loader.js', 'utils/BufferGeometryUtils.js', 'utils/SkeletonUtils.js', 'utils/WorkerPool.js', 'libs/ktx-parse.module.js', 'libs/zstddec.module.js', 'math/ColorSpaces.js', 'libs/basis/basis_transcoder.js', 'libs/basis/basis_transcoder.wasm'];
const VRM_URL = 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kz-vendor-'));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const cp = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); };
function pack(spec) { const dir = fs.mkdtempSync(path.join(tmp, 'p-')); const name = execFileSync('npm', ['pack', spec, '--silent'], { cwd: dir }).toString().trim().split('\n').pop();
  execFileSync('tar', ['xzf', path.join(dir, name), '-C', dir]); return path.join(dir, 'package'); }
const list = [];
const rec = (rel, src) => list.push({ path: rel, bytes: fs.statSync(path.join(ROOT, rel)).size, sha256: sha(path.join(ROOT, rel)), from: src });

// three
const T = pack('three@' + THREE), TD = 'vendor/three@' + THREE;
fs.rmSync(path.join(ROOT, TD), { recursive: true, force: true });
for (const f of ['build/three.module.js', 'build/three.core.js', 'LICENSE']) { cp(path.join(T, f), path.join(ROOT, TD, f)); rec(TD + '/' + f, 'npm three@' + THREE + ' ' + f); }
for (const f of ADDONS) { cp(path.join(T, 'examples/jsm', f), path.join(ROOT, TD, 'examples/jsm', f)); rec(TD + '/examples/jsm/' + f, 'npm three@' + THREE + ' examples/jsm/' + f); }
// three-vrm（three だけを import する 1 本）
const V = pack('@pixiv/three-vrm@' + VRM_LIB), VD = 'vendor/three-vrm@' + VRM_LIB;
fs.rmSync(path.join(ROOT, VD), { recursive: true, force: true });
for (const f of ['lib/three-vrm.module.min.js', 'LICENSE']) { cp(path.join(V, f), path.join(ROOT, VD, f)); rec(VD + '/' + f, 'npm @pixiv/three-vrm@' + VRM_LIB + ' ' + f); }
// 書体は UI 担当の自前配信（assets/fonts・tools/font_subset.py、docs/91）。ここでは扱わない
// VRM（VRoid 公式の見本 AvatarSample A・B・C。利用条件は docs/78 §47.3・docs/72 §4.2）
const VRMD = path.join(ROOT, 'assets', 'vrm'); fs.mkdirSync(VRMD, { recursive: true });
for (const k of ['A', 'B', 'C']) {
  const dst = path.join(VRMD, 'AvatarSample_' + k + '.vrm');
  let fresh = !!process.env.VRM_SRC; if (process.env.VRM_SRC) { const d = process.env.VRM_SRC, c = [path.join(d, 'madjin_vrm-samples_master_vroid_stable_AvatarSample_' + k + '.vrm'), path.join(d, 'AvatarSample_' + k + '.vrm')].find((f) => fs.existsSync(f)); if (!c) throw new Error('VRM が無い：' + k); cp(c, dst); }
  else if (!fs.existsSync(dst)) { execFileSync('curl', ['-fsSL', '-o', dst, VRM_URL + k + '.vrm']); fresh = true; }
  if (fresh) execFileSync('python3', ['-I', path.join(__dirname, 'vrm_slim.py'), dst, dst], { stdio: 'inherit' });   // 元の写し（約 14MB）→ 軽くした物（約 2.5MB）。docs/78 §51
  rec('assets/vrm/AvatarSample_' + k + '.vrm', 'github.com/madjin/vrm-samples（master）vroid/stable/AvatarSample_' + k + '.vrm＝VRoid Studio の見本の第三者の写し');
}
fs.writeFileSync(path.join(VEN, 'VERSIONS.json'), JSON.stringify({ made: 'tools/vendor.js', three: THREE, threeVrm: VRM_LIB, files: list }, null, 1) + '\n');
fs.rmSync(tmp, { recursive: true, force: true });
const sum = (re) => list.filter((f) => re.test(f.path)).reduce((a, f) => a + f.bytes, 0);
console.log('vendor/ ' + (sum(/^vendor\//) / 1048576).toFixed(2) + ' MB、assets/vrm/ ' + (sum(/^assets\/vrm\//) / 1048576).toFixed(2) + ' MB、' + list.length + ' 個');
