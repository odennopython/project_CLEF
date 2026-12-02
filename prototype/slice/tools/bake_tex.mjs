// 手続きで描いた街の絵（正面3枚・路面・植木の板・遠景の板）と焼いた空（雲2層）を、headless の Chromium で描き、KTX2（UASTC＋Zstandard、ミップ込み）に焼いて assets/tex/ へ置く。docs/75 §10。
// 実行時は KTX2Loader が端末の形式へ移す（iPhone は ASTC 4×4＝1画素 1byte。RGBA8 の 1/4）。焼いた絵が無い・読めない時は従来どおり起動時に描く（world.js・sky.js）。
// 使い方：npm i ktx2-encoder@0.6.0 を作業用の場所に入れ、KTX2_ENC にその node_modules/ktx2-encoder/dist/node/index.js を渡す。
//   KTX2_ENC=/path/node_modules/ktx2-encoder/dist/node/index.js node tools/bake_tex.mjs
// 注意：看板の日本語の字は headless の字形（IPAGothic 等）で焼かれる（iPhone で描くと Hiragino）。
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const SLICE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(SLICE, 'assets/tex');
const SC = process.env.SC || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad';
const THREE_DIR = process.env.THREE_DIR || SC + '/three_new/package';
const ENC = process.env.KTX2_ENC || SC + '/enc/node_modules/ktx2-encoder/dist/node/index.js';
const { encodeToKTX2 } = await import(ENC);
const { chromium } = require('playwright');
const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { makeAtlases, makeRoad, makeFoliage, makeBoards, CELL, FCELL } from './js/paint2.js';
import { makeNoise, bakeSky } from './js/sky.js';
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const px = (t) => { const im = t.image; if (im.data) return new Uint8Array(im.data.buffer, im.data.byteOffset, im.data.byteLength); const g = im.getContext('2d'); return new Uint8Array(g.getImageData(0, 0, im.width, im.height).data.buffer); };
const out = {}; const put = (k, w, h, d) => { out[k] = { w, h, b64: b64(d) }; };
const AT = makeAtlases(); AT.tex.forEach((t, i) => put('front' + i, t.image.width, t.image.height, px(t)));
const road = makeRoad(); put('road', road.tex.image.width, road.tex.image.height, px(road.tex));
const fol = makeFoliage(); put('foliage', fol.image.width, fol.image.height, px(fol));
const bt = makeBoards(); { const d = px(bt); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; d[i] = Math.round(d[i] * a); d[i + 1] = Math.round(d[i + 1] * a); d[i + 2] = Math.round(d[i + 2] * a); } put('boards', bt.image.width, bt.image.height, d); }   // 遠景の板は乗算済みで読む（CanvasTexture の premultiplyAlpha と同じ）
const renderer = new THREE.WebGLRenderer(); makeNoise(); const sk = bakeSky(renderer);
sk.rts.forEach((rt, i) => { const d = new Uint8Array(rt.width * rt.height * 4); renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, d); put('sky' + i, rt.width, rt.height, d); });
const meta = { v: 1, CELL, FCELL, fronts: AT.fronts, sides: AT.sides, road: { wm: road.wm, hm: road.hm } };
window.__out = { out, meta };
</script>`;
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('console', (m) => console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[err]', e.message));
await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', (r) => { const f = path.join(THREE_DIR, new URL(r.request().url()).pathname.replace('/npm/three@0.187.0/', '')); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } } : { status: 404, body: '' }); });
await p.route('http://slice.local/**', (r) => { const pn = decodeURIComponent(new URL(r.request().url()).pathname); if (pn === '/__bake.html') return r.fulfill({ body: PAGE, contentType: 'text/html' }); const f = path.join(SLICE, pn); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'application/javascript' } : { status: 404, body: '' }); });
await p.goto('http://slice.local/__bake.html'); await p.waitForFunction('window.__out', null, { timeout: 300000 });
const keys = await p.evaluate(() => Object.keys(window.__out.out)), meta = await p.evaluate(() => window.__out.meta);
fs.mkdirSync(OUT, { recursive: true });
const SPEC = { front0: 'srgb', front1: 'srgb', front2: 'srgb', road: 'srgb', foliage: 'srgb', boards: 'srgb', sky0: 'lin', sky1: 'lin' };
const files = {};
for (const k of keys) {
  const { w, h, b64 } = await p.evaluate((k) => window.__out.out[k], k), raw = Buffer.from(b64, 'base64'), srgb = SPEC[k] === 'srgb', mips = !/^sky/.test(k);
  const t0 = Date.now();
  const ktx = await encodeToKTX2(new Uint8Array(raw), { isUASTC: true, isKTX2File: true, generateMipmap: mips, isSetKTX2SRGBTransferFunc: srgb, isPerceptual: srgb, needSupercompression: true, enableRDO: true, rdoQualityLevel: +(process.env.RDO || 1), uastcLDRQualityLevel: 2, isYFlip: false, imageDecoder: async () => ({ data: new Uint8Array(raw), width: w, height: h }) });
  fs.writeFileSync(path.join(OUT, k + '.ktx2'), ktx); files[k] = { w, h, mips, srgb, bytes: ktx.length };
  console.log(k, w + 'x' + h, (ktx.length / 1048576).toFixed(2) + 'MB', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  if (process.env.RAW) fs.writeFileSync(path.join(process.env.RAW, k + '.rgba'), raw);
}
meta.files = files; meta.made = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta));
await b.close();
