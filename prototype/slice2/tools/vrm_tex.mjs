// vrm_tex.mjs：tools/vrm_tex.py が書いた生の RGBA を KTX2（UASTC＋Zstandard、ミップ込み、sRGB）へ焼き、assets/vrm/tex/<キー>/ に置く（docs/99 §3）。
//   使い方：KTX2_ENC=<ktx2-encoder の dist/node/index.js> node tools/vrm_tex.mjs <作業の場所> [A,B,C]
//   実行時は KTX2Loader が端末の形式へ移す（iPhone は ASTC 4×4＝1 画素 1 バイト。RGBA8 の 1/4）。顔・目は RDO を弱く（細部を残す）、体・髪は強く（ファイルを小さく）。
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const SLICE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SC = process.env.SC || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad';
const { encodeToKTX2 } = await import(process.env.KTX2_ENC || SC + '/enc/node_modules/ktx2-encoder/dist/node/index.js');
const W = process.argv[2], keys = (process.argv[3] || 'A,B,C').split(',');
for (const k of keys) {
  const L = JSON.parse(fs.readFileSync(path.join(W, k, 'list.json'), 'utf8')), out = path.join(SLICE, process.env.VDIR || 'assets/vrm', 'tex', k); fs.mkdirSync(out, { recursive: true });
  const man = { v: 1, images: {}, materials: L.materials }; let tot = 0;
  for (const [i, im] of Object.entries(L.images)) {
    const raw = fs.readFileSync(path.join(W, k, i + '.rgba')), fine = /Face_00|Eye|Brow|lash|Mouth/i.test(im.name);
    const ktx = await encodeToKTX2(new Uint8Array(raw), { isUASTC: true, isKTX2File: true, generateMipmap: true, isSetKTX2SRGBTransferFunc: true, isPerceptual: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: fine ? 0.5 : 1.5, uastcLDRQualityLevel: 2, isYFlip: false, imageDecoder: async () => ({ data: new Uint8Array(raw), width: im.w, height: im.h }) });
    fs.writeFileSync(path.join(out, i + '.ktx2'), Buffer.from(ktx)); tot += ktx.byteLength;
    man.images[i] = { name: im.name, w: im.w, h: im.h, role: im.role, bytes: ktx.byteLength };
  }
  fs.writeFileSync(path.join(out, 'tex.json'), JSON.stringify(man));
  console.log(k, Object.keys(L.images).length, 'files', (tot / 1048576).toFixed(2), 'MB');
}
