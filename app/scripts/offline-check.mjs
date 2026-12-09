// 写した web（app/www）が、外へ 1 本も通信せずに立ち上がるかを確かめる（docs/114 §6）。
//   node scripts/copy-web.mjs && node scripts/offline-check.mjs [出力の場所]
// www をアプリの根と同じ形（/index.html、/slice/assets/…）で 127.0.0.1 から出し、その外への要求は全部止めて数える。
// iOS アプリの中を真似る（lib/mock-native.js：Capacitor・PurchasePlugin・Preferences の代わり。端末の名乗りは WKWebView の形＝「Safari/」が無い）。
// 見ること：本編が立ち上がる（__slice.ready）／外への要求 0／手元の 404 0／service worker を登録しない／失敗の画面もホーム画面への追加の案内も出ない／
//   購入の口がアプリの形で立ち上がる／例外 0。画面を 1 枚撮る。
// これは Chromium（ソフトウェアの WebGL）での確かめ。本物の WKWebView・iPhone の GPU では確かめていない（Xcode が要る）。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './lib/serve.mjs';

const require = createRequire(import.meta.url);
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(APP, 'www');
const OUT = process.argv[2] || path.join(APP, 'build');
fs.mkdirSync(OUT, { recursive: true });
if (!fs.existsSync(path.join(WWW, 'index.html'))) { console.error('www/ が無い：先に node scripts/copy-web.mjs'); process.exit(1); }
const MOCK = fs.readFileSync(path.join(APP, 'scripts', 'lib', 'mock-native.js'), 'utf8');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';   // WKWebView の既定の名乗り（Safari/ が付かない）

const srv = await serve(WWW);
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: UA, hasTouch: true, isMobile: true });
const ext = [], bad = [], errs = [];
await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(srv.origin + '/') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); ext.push(u); return r.abort('internetdisconnected'); });
await ctx.addInitScript(MOCK);
const p = await ctx.newPage();
p.on('response', (res) => { if (res.status() >= 400) bad.push(res.status() + ' ' + res.url().replace(srv.origin, '')); });
p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 300)); });
const t0 = Date.now();
await p.goto(srv.origin + '/index.html');
let ready = true;
await p.waitForFunction(() => window.__slice && window.__slice.ready, null, { timeout: 400000, polling: 1000 }).catch(() => { ready = false; });
const bootMs = Date.now() - t0;
await p.waitForTimeout(5000);   // boot.js は立ち上がりの 1 秒後に sw を登録する作り。その後まで待つ
const st = await p.evaluate(async () => ({
  sw: navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0,
  swOn: !!(window.__kzsw && window.__kzsw.on),
  fail: !!document.getElementById('fail'),
  a2hs: !!document.querySelector('.kz-a2hs'),
  iap: window.RIDE && window.RIDE.iap ? { native: window.RIDE.iap.native, state: window.RIDE.iap.state } : null,
  save: typeof window.__kzSave,
  safe: getComputedStyle(document.documentElement).getPropertyValue('--gw'),
}));
await p.screenshot({ path: path.join(OUT, 'offline-boot.png') });
// 開発者モード：左上の隅を 1.3 秒押す → 開くのは KZ_DEV=1 で写した時だけ（審査ガイドライン 2.5.19）
const DEVB = fs.readFileSync(path.join(WWW, 'native', 'flags.js'), 'utf8').includes('dev: true');
await p.mouse.move(10, 10); await p.mouse.down(); await p.waitForTimeout(1300);
const dev1 = await p.evaluate(() => !!(window.RIDE.dev && window.RIDE.dev.open));   // 押している間に開く（HOLD_MS の後）
await p.mouse.up(); await p.waitForTimeout(300);
await p.evaluate(() => { const D = window.RIDE.dev; if (D && D.open && D.closePanel) D.closePanel(); if (D && D.openPanel) D.openPanel(); });
const dev2 = await p.evaluate(() => !!(window.RIDE.dev && window.RIDE.dev.open));
await browser.close(); await srv.close();

const checks = [
  ['本編が立ち上がる（__slice.ready）', ready, (bootMs / 1000).toFixed(1) + ' 秒'],
  ['外への要求 0', ext.length === 0, ext.slice(0, 8).join(' ')],
  ['手元の 404 など 0', bad.length === 0, bad.slice(0, 8).join(' ')],
  ['service worker を登録しない', st.sw === 0 && !st.swOn, 'registrations=' + st.sw],
  ['失敗の画面が出ない', !st.fail, ''],
  ['ホーム画面への追加の案内が出ない（アプリの中）', !st.a2hs, ''],
  ['購入の口がアプリの形で立ち上がる', !!st.iap && st.iap.native === true && st.iap.state === 'ready', JSON.stringify(st.iap)],
  ['保存の控え（kz-save）が動く', st.save === 'object', ''],
  ['開発者モード：' + (DEVB ? '開ける（KZ_DEV=1）' : '開けない（隅の長押し・openPanel）'), dev1 === DEVB && dev2 === DEVB, 'long-press=' + dev1 + ' openPanel=' + dev2],
  ['例外 0', errs.length === 0, errs.slice(0, 6).join(' | ')],
];
let ng = 0; for (const [n, ok, info] of checks) { if (!ok) ng++; console.log((ok ? 'OK   ' : 'NG   ') + n + (info ? '  ' + info : '')); }
console.log('画：' + path.join(OUT, 'offline-boot.png') + '（手元のファイル数 ' + srv.hits.length + '）');
process.exit(ng ? 1 : 0);
