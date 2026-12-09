// アプリのアイコンと起動画面の絵を作る（docs/114 §2）。元の絵は Web 版と同じ prototype/slice2/assets/brand/icon.svg（tools/icons.js と同じ元）。
//   node scripts/native-assets.mjs   … playwright（Chromium）で描き、python3 の Pillow で透明の層を外して書く。元の絵を変えた時だけ実行し、出来た png をコミットする
// 書き出し：
//   ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png（1024×1024。App Store はアルファの層のあるアイコンを受け付けない）
//   ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732*.png（藍墨の地の中央にアイコン。LaunchScreen.storyboard が画面いっぱいに切り抜いて出す。
//     Web 版の起動画像（tools/icons.js：画面の幅の 28% のアイコン）と同じ見え方になる大きさ）
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRAND = path.join(APP, '..', 'prototype', 'slice2', 'assets', 'brand', 'icon.svg');
const XC = path.join(APP, 'ios', 'App', 'App', 'Assets.xcassets');
const BG = '#0d0a1c';
const { chromium } = require('playwright');
const svg = fs.readFileSync(BRAND, 'utf8');
const uri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kz-native-'));

const b = await chromium.launch(), p = await b.newPage();
async function shot(file, w, h, html) {
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${BG}">${html}</body></html>`);
  await p.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))));
  await p.screenshot({ path: file, clip: { x: 0, y: 0, width: w, height: h } });
}
const icon = path.join(tmp, 'icon.png'), splash = path.join(tmp, 'splash.png');
await shot(icon, 1024, 1024, `<img src="${uri}" width="1024" height="1024" style="display:block">`);
// 2732 の正方形を縦の iPhone（例 1320×2868）に「いっぱいに切り抜き」で出すと、見える幅は約 1257px。その 28% ≈ 352px
const S = 352;
await shot(splash, 2732, 2732, `<div style="width:2732px;height:2732px;display:flex;align-items:center;justify-content:center"><img src="${uri}" width="${S}" height="${S}" style="display:block;border-radius:${Math.round(S * 0.22)}px"></div>`);
await b.close();

const PY = `
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2:]
im = Image.open(src).convert('RGB')
for d in dst: im.save(d, optimize=True)
`;
const py = path.join(tmp, 'flat.py'); fs.writeFileSync(py, PY);
execFileSync('python3', ['-I', py, icon, path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png')], { stdio: 'inherit' });
execFileSync('python3', ['-I', py, splash, ...['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'].map((f) => path.join(XC, 'Splash.imageset', f))], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
console.log('アイコン 1024×1024（RGB）と起動画面 2732×2732 ×3 を書いた');
