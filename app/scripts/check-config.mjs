// iOS の包みの設定を確かめる（docs/114 §6）。Mac が無くても見られる所だけ：Capacitor の設定・Info.plist・Xcode の設定の値・画面の class・
// Swift のパッケージの一覧・アイコン・課金の品の表・写した web。GitHub Actions の archive の前にも走る。
//   node scripts/check-config.mjs   … 問題があれば 1 で終わる
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
const out = []; let ng = 0;
const ok = (name, cond, info) => { out.push((cond ? 'OK   ' : 'NG   ') + name + (info && !cond ? '  ' + info : '')); if (!cond) ng++; };

// Capacitor の設定（保存の置き場は capacitor://localhost に結び付く＝scheme と hostname は変えない）
const cap = JSON.parse(rd('capacitor.config.json'));
ok('capacitor：appId は仮の com.example.kazakiri（本物は Secrets の IOS_BUNDLE_ID で差し替え）', cap.appId === 'com.example.kazakiri', cap.appId);
ok('capacitor：webDir は www', cap.webDir === 'www');
ok('capacitor：起点は capacitor://localhost（変えると保存が読めなくなる）', cap.server && cap.server.iosScheme === 'capacitor' && cap.server.hostname === 'localhost' && !cap.server.url);
ok('capacitor：安全域は web の側で受ける（contentInset never、viewport-fit=cover）', cap.ios && cap.ios.contentInset === 'never');
ok('capacitor：web の調べ口は閉じる（webContentsDebuggingEnabled false）', cap.ios && cap.ios.webContentsDebuggingEnabled === false);
const pkg = JSON.parse(rd('package.json'));
ok('package.json：版の番号の形', /^\d+\.\d+\.\d+$/.test(pkg.version), pkg.version);
const exact = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([, v]) => !/^\d+\.\d+\.\d+$/.test(v) && !/^file:plugins\//.test(v));   // 手元の部品（plugins/kz-cloud、docs/176）はリポジトリの中にあるので版の固定は要らない
ok('package.json：依存は版を固定', exact.length === 0, exact.map((e) => e.join('@')).join(' '));
const capIos = pkg.dependencies['@capacitor/ios'];
ok('Capacitor の 3 つの版が揃う', capIos === pkg.dependencies['@capacitor/core'] && capIos === pkg.devDependencies['@capacitor/cli']);

// Info.plist
const plist = require('plist');
const info = plist.parse(rd('ios/App/App/Info.plist'));
ok('Info.plist：縦だけ', JSON.stringify(info.UISupportedInterfaceOrientations) === '["UIInterfaceOrientationPortrait"]' && !info['UISupportedInterfaceOrientations~ipad'], JSON.stringify(info.UISupportedInterfaceOrientations));
ok('Info.plist：暗号の申告（使っていない＝false）', info.ITSAppUsesNonExemptEncryption === false);
ok('Info.plist：状態表示を隠す・全画面', info.UIStatusBarHidden === true && info.UIRequiresFullScreen === true);
ok('Info.plist：版とビルドの番号は Xcode の設定から', info.CFBundleShortVersionString === '$(MARKETING_VERSION)' && info.CFBundleVersion === '$(CURRENT_PROJECT_VERSION)');
ok('Info.plist：名前は「風切」・日本語', info.CFBundleDisplayName === '風切' && info.CFBundleDevelopmentRegion === 'ja');
ok('Info.plist：対応言語は ja と en（docs/174）', JSON.stringify(info.CFBundleLocalizations) === '["ja","en"]', JSON.stringify(info.CFBundleLocalizations));
{ const strs = (l) => { try { return rd('ios/App/App/' + l + '.lproj/InfoPlist.strings'); } catch (e) { return ''; } }, nm = (t) => (t.match(/"CFBundleDisplayName"\s*=\s*"([^"]*)"\s*;/) || [])[1];
  ok('InfoPlist.strings：ホーム画面の名 en＝KAZAKIRI・ja＝風切（docs/174 §0.2）', nm(strs('en')) === 'KAZAKIRI' && nm(strs('ja')) === '風切', nm(strs('en')) + '／' + nm(strs('ja')));
  const pbx = rd('ios/App/App.xcodeproj/project.pbxproj');
  ok('Xcode：InfoPlist.strings（en・ja）が Resources に入り、knownRegions に ja', /path = en\.lproj\/InfoPlist\.strings/.test(pbx) && /path = ja\.lproj\/InfoPlist\.strings/.test(pbx) && /InfoPlist\.strings in Resources \*\/,/.test(pbx) && /knownRegions = \([^)]*\bja,/.test(pbx)); }
ok('Info.plist：起動画面は LaunchScreen', info.UILaunchStoryboardName === 'LaunchScreen');
ok('Info.plist：位置・カメラ・マイクなどの使用の申告が無い（使わない）', !Object.keys(info).some((k) => /UsageDescription$/.test(k)), Object.keys(info).filter((k) => /UsageDescription$/.test(k)).join(' '));

// Xcode の設定
const pbx = rd('ios/App/App.xcodeproj/project.pbxproj');
const all = (re) => [...pbx.matchAll(re)].map((m) => m[1]);
ok('Xcode：iPhone だけ（TARGETED_DEVICE_FAMILY = 1）', all(/TARGETED_DEVICE_FAMILY = ([^;]+);/g).every((v) => v === '1') && all(/TARGETED_DEVICE_FAMILY = ([^;]+);/g).length === 2);
ok('Xcode：最低 iOS 16.4（import map が要る＝boot.js）', all(/IPHONEOS_DEPLOYMENT_TARGET = ([^;]+);/g).every((v) => v === '16.4'));
ok('Xcode：バンドル ID は仮の物 2 か所（CI が差し替える）', all(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g).filter((v) => v === 'com.example.kazakiri').length === 2);
ok('Xcode：自動署名', all(/CODE_SIGN_STYLE = ([^;]+);/g).every((v) => v === 'Automatic'));
ok('Xcode：Swift のパッケージ（CapApp-SPM）を使う', /CapApp-SPM/.test(pbx));

// 画面の class
const story = rd('ios/App/App/Base.lproj/Main.storyboard'), appd = rd('ios/App/App/AppDelegate.swift');
ok('画面：Main.storyboard は GameViewController（App）', /customClass="GameViewController" customModule="App"/.test(story));
ok('画面：GameViewController は CAPBridgeViewController の子', /class GameViewController: CAPBridgeViewController/.test(appd));
ok('起動画面：地の色は #0d0a1c', /red="0\.05098" green="0\.03922" blue="0\.10980"/.test(rd('ios/App/App/Base.lproj/LaunchScreen.storyboard')));

// プライバシーの申告（PrivacyInfo.xcprivacy・docs/114 §7）：追跡しない・集めない・UserDefaults（Preferences が使う）の理由 CA92.1。Xcode の resources に入っていること
const pm = plist.parse(rd('ios/App/App/PrivacyInfo.xcprivacy'));
ok('PrivacyInfo：追跡しない・集めるデータ無し', pm.NSPrivacyTracking === false && pm.NSPrivacyCollectedDataTypes.length === 0 && pm.NSPrivacyTrackingDomains.length === 0);
ok('PrivacyInfo：UserDefaults の理由 CA92.1 だけ', JSON.stringify(pm.NSPrivacyAccessedAPITypes) === JSON.stringify([{ NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] }]));
ok('PrivacyInfo：Xcode の Resources に入っている', /PrivacyInfo\.xcprivacy in Resources \*\/ = \{isa = PBXBuildFile/.test(pbx) && /PrivacyInfo\.xcprivacy in Resources \*\/,/.test(pbx));

// Swift のパッケージ
const spm = rd('ios/App/CapApp-SPM/Package.swift');
ok('Package.swift：capacitor-swift-pm は @capacitor/ios と同じ版', spm.includes(`capacitor-swift-pm.git", exact: "${capIos}"`));
for (const n of ['CapacitorPreferences', 'CapacitorHaptics', 'CapacitorPluginCdvPurchase']) ok('Package.swift：' + n, spm.includes(`.product(name: "${n}"`));

// アイコン（1024×1024、アルファなし）
const png = fs.readFileSync(path.join(APP, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'));
const W = png.readUInt32BE(16), H = png.readUInt32BE(20), CT = png[25];
ok('アイコン：1024×1024・RGB（アルファの層なし）', W === 1024 && H === 1024 && CT === 2, `${W}x${H} color-type ${CT}`);

// 課金の品
const iap = JSON.parse(rd('iap.config.json'));
const pid = iap.packs.map((p) => p.productId), kid = iap.packs.map((p) => p.packId);
ok('課金：品がある', iap.packs.length > 0);
ok('課金：製品 ID は英数字・点・下線だけ、重ならない', pid.every((s) => /^[A-Za-z0-9._]+$/.test(s)) && new Set(pid).size === pid.length);
ok('課金：packId が重ならない', new Set(kid).size === kid.length);
const posI = (x) => Number.isInteger(x) && x > 0;
ok('課金：各品は玉鋼（tama）か続きの品（cont）のどちらか 1 つを、正の整数で持つ', iap.packs.every((p) => (p.tama != null) !== (p.cont != null) && posI(p.tama != null ? p.tama : p.cont)));
{ const contJs = fs.readFileSync(path.join(APP, '..', 'prototype', 'slice2', 'js', 'cont.js'), 'utf8'), m = contJs.match(/PACK = \{ id: '([\w.]+)', n: (\d+)/);
  const c = iap.packs.find((p) => p.cont != null);
  ok('課金：続きの品の packId と数が cont.js の PACK と同じ', !!(m && c && c.packId === m[1] && c.cont === +m[2]), m ? m[1] + '×' + m[2] : 'PACK が読めない'); }

// 写した web（あれば）
const www = path.join(APP, 'www');
if (fs.existsSync(path.join(www, 'index.html'))) {
  const ix = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
  ok('www：flags.js と kz-save.js と kz-cloud.js を boot.js の前に差し込み済み', ix.includes('<script src="native/flags.js"></script><script src="native/kz-save.js"></script><script src="native/kz-cloud.js"></script><script src="js/boot.js"></script>'));
  const flags = fs.existsSync(path.join(www, 'native', 'flags.js')) ? fs.readFileSync(path.join(www, 'native', 'flags.js'), 'utf8') : '';
  const devOn = /dev: true/.test(flags);
  ok('www：開発者モードは ' + (process.env.KZ_DEV === '1' ? '開ける（KZ_DEV=1）' : '閉じる'), /dev: (true|false)/.test(flags) && devOn === (process.env.KZ_DEV === '1'));
  ok('www：iCloud の引き継ぎは ' + (process.env.KZ_CLOUD === '1' ? '入（KZ_CLOUD=1）' : '切（既定）'), /cloud: (true|false)/.test(flags) && /cloud: true/.test(flags) === (process.env.KZ_CLOUD === '1'));
  ok('dev.js：アプリの版では開けない作り（LOCKED）', /LOCKED = .*isNativePlatform\(\)\) && !\(window\.KZ_FLAGS && window\.KZ_FLAGS\.dev\)/.test(fs.readFileSync(path.join(www, 'js', 'dev.js'), 'utf8')));
  ok('www：iap.js を読む', ix.includes('<script src="js/iap.js"></script>'));
  ok('www：viewport-fit=cover（ノッチ・安全域）', /viewport-fit=cover/.test(ix));
  ok('www：品の表 native/iap.json', fs.existsSync(path.join(www, 'native', 'iap.json')));
  ok('www：sw.js は写さない', !fs.existsSync(path.join(www, 'sw.js')));
  // 許諾の全文を同梱（docs/114 §9：OFL 1.1 の条件 2、MIT の「この許諾の表示を含める」）
  ok('www：許諾の全文（書体 OFL 2 つ・three.js と three-vrm の LICENSE）', ['assets/fonts/OFL-ShipporiMincho.txt', 'assets/fonts/OFL-ZenKakuGothicNew.txt', 'vendor/three@0.187.0/LICENSE', 'vendor/three-vrm@3.6.1/LICENSE'].every((f) => fs.existsSync(path.join(www, f))));
} else out.push('--   www/ が無い（node scripts/copy-web.mjs の後に見る）');

console.log(out.join('\n'));
console.log(ng ? `\n${ng} 件が通らない` : `\n全部通った（${out.length} 件）`);
process.exit(ng ? 1 : 0);
