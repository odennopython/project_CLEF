// 前と後で「遊びの中身と画が同じか」をコマごとに突き合わせる（docs/127 §8.2）。
//   node tools/perf_same.js [stage=1] [コマ=600] [戦い=1]   環境変数 QA（既定 perf2=0）・QB（既定 perf2=1）・EVERY（画の指紋を取る間、既定 30）
//   ・Math.random を読み込みの前から種でそろえ、?duel=N から始めて、manual で 1/60 秒ずつ回す。
//   ・毎コマ：遊びの状態（模擬の両者の位置・型・時刻）、カメラの行列、見えている全部の物の matrixWorld、効果の網の数の指紋。EVERY コマごと：描いた画の全画素の指紋。
//   ・最初に食い違ったコマと、その中身の種類を返す。まず QA=QB（同じ設定どうし）で 0 であることを見る。
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 600), DU = +(process.argv[4] || 1), QA = process.env.QA || 'perf2=0', QB = process.env.QB || 'perf2=1', EVERY = +(process.env.EVERY || 30);
const DUMP = process.env.DUMP ? +process.env.DUMP : -1;
const SHOTS = process.env.SHOTS ? (() => { const [a, z, d] = process.env.SHOTS.split(':').map(Number); const o = []; for (let f = a; f <= z; f += d || 6) o.push(f); return o; })() : [];   // SHOTS=始め:終わり:刻み：そのコマの画を PNG で DUMPDIR へ（前と後の並べ画、docs/127 §8.16）
const MATSET = process.env.MATSET === '1', MATDUMP = process.env.MATDUMP ? +process.env.MATDUMP : -1;   // MATDUMP：そのコマの見えている物の名と行列を書き出す
//   // 見えている物の行列を、並びの順によらない指紋にする（docs/127 §8.11）
const DET = process.env.DET === '1';   // 時計を決まった刻みに（budget.js の時間の区切り・相手の先作りの進みを、実の速さに依らせない）。合羽の汚しも Worker を使わない（?gw=0）
const TITLE = +(process.env.TITLE || 0), TW = +(process.env.TW || 16);   // TITLE=<コマ>：遊ぶ人の入り（タイトルをそのコマ数、1 コマごとに TW ms 待って回し、はじめる。docs/127 §8.25）
const SITE = process.env.RNGSITE === '1';   // 乱数を呼び場所（呼んだ行）ごとの別の列にする：ある所で引く回数が変わっても、ほかの所の乱数はずれない（docs/127 §8.11）
const SEED = (DET ? '{ let __t = 0; performance.now = () => (__t += 0.05); }' : '') + (SITE
  ? 'Math.random = (() => { const M = new Map(); return () => { const k = (new Error().stack.split("\\n")[2] || "").replace(/^.*\\//, ""); let t = M.get(k); if (t === undefined) { t = 12345; for (let i = 0; i < k.length; i++) t = (t * 31 + k.charCodeAt(i)) % 2147483647; t = t || 1; } t = (t * 16807) % 2147483647; M.set(k, t); return (t - 1) / 2147483646; }; })();'
  : 'Math.random = (() => { let t = 12345; return () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; }; })();');
async function run(b, q) {
  const { p, errs } = await open(b, 195, 422, 1, `${TITLE ? '' : 'autostart&'}bot=human&seed=7&q=low&fresh&stage=${ST}${DU > 1 ? '&duel=' + DU : ''}${DET ? '&gw=0' : ''}&${q}`, { init: SEED });
  const r = await p.evaluate(async ({ N, EVERY, DUMP, MATSET, MATDUMP, SHOTS, TITLE, TW }) => {
    if (TITLE) { const L0 = window.__slice; await L0.enemyP; for (let i = 0; i < TITLE; i++) { L0.tick(1 / 60, i % 2 === 0); await new Promise((r) => setTimeout(r, TW)); } window.__warm = L0.warm && { done: L0.warm.done, n: L0.warm.n, first: L0.warm.first }; L0.R.combat.start(1); }
    const L = window.__slice, R = L.R, gl = L.renderer.getContext(), cv = L.renderer.domElement; const W = cv.width, H = cv.height, px = new Uint8Array(W * H * 4);
    const fnv = (h, x) => Math.imul(h ^ x, 16777619) >>> 0; const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer); const fh = (h, v) => { f32[0] = v; return fnv(h, u32[0]); };
    const rows = [];
    for (let i = 0; i < N; i++) { L.tick(1 / 60, true);
      const S = R.combat.sim(); let hs = 2166136261; if (S) { for (const v of [S.p.x, S.p.z, S.e.x, S.e.z, S.gt || 0, S.ei]) hs = fh(hs, v); for (const c of String(S.mode)) hs = fnv(hs, c.charCodeAt(0)); }
      let hc = 2166136261; for (const v of L.camera.matrixWorld.elements) hc = fh(hc, v); for (const v of L.camera.projectionMatrix.elements) hc = fh(hc, v);
      let hm = 2166136261, nv = 0; if (MATSET) { const hs1 = []; L.scene.traverseVisible((o) => { nv++; let h = 2166136261; for (const v of o.matrixWorld.elements) h = fh(h, v); hs1.push(h); }); hs1.sort((a, b) => a - b); for (const h of hs1) hm = fnv(hm, h); } else L.scene.traverseVisible((o) => { nv++; for (const v of o.matrixWorld.elements) hm = fh(hm, v); });   // MATSET：並びの順によらない（作る順が変わって子の並びが入れ替わるだけなら同じ）
      let hp = 0; if (i % EVERY === EVERY - 1) { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); hp = 2166136261; for (let k = 0; k < px.length; k++) hp = fnv(hp, px[k]); }
      rows.push([hs, hc, hm, nv, hp, S ? S.mode : R.state.phase]); if (DUMP === i) { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let b = ''; for (let k = 0; k < px.length; k += 8192) b += String.fromCharCode.apply(null, px.subarray(k, k + 8192)); window.__dump = [W, H, btoa(b)]; }
      if (SHOTS.includes(i)) { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const x2 = c2.getContext('2d'), im = x2.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); x2.putImageData(im, 0, 0); (window.__shots = window.__shots || []).push([i, c2.toDataURL('image/png')]); }
      if (MATDUMP === i) { const out = []; L.scene.traverseVisible((o) => { let pa = [], x = o; for (let k = 0; k < 4 && x; k++) { pa.push(x.name || x.type); x = x.parent; } out.push([pa.join('<'), Array.from(o.matrixWorld.elements, (v) => +v.toFixed(5)).join(',')]); }); window.__matdump = out; }
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    return rows; }, { N, EVERY, DUMP, MATSET, MATDUMP, SHOTS, TITLE, TW });
  if (SHOTS.length) { const d = await p.evaluate(() => window.__shots || []); for (const [f, u] of d) require('fs').writeFileSync(require('path').join(process.env.DUMPDIR || '.', 'shot_' + q.replace(/\W/g, '') + '_' + String(f).padStart(5, '0') + '.png'), Buffer.from(u.split(',')[1], 'base64')); }
  if (MATDUMP >= 0) { const d = await p.evaluate(() => window.__matdump); require('fs').writeFileSync(require('path').join(process.env.DUMPDIR || '.', 'mat_' + q.replace(/\W/g, '') + '.json'), JSON.stringify(d)); }
  if (DUMP >= 0) { const d = await p.evaluate(() => window.__dump); if (d) require('fs').writeFileSync(require('path').join(process.env.DUMPDIR || '.', 'same_' + q.replace(/\W/g, '') + '.raw'), JSON.stringify([d[0], d[1]]) + '\n' + d[2]); }
  await p.close(); return { r, errs };
}
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  if (process.env.SAVE) { const A = await run(b, QA); require('fs').writeFileSync(process.env.SAVE, JSON.stringify(A.r)); console.log('saved', A.r.length, A.errs.slice(0, 3)); await b.close(); return; }   // SAVE=道：QA の 1 本だけ回して指紋を書き出す（別の木と比べる。CMP=道で読み込んで比べる）
  const A = process.env.CMP ? { r: JSON.parse(require('fs').readFileSync(process.env.CMP)), errs: [] } : await run(b, QA), B = await run(b, QB);
  const names = ['sim', 'cam', 'mat', 'nvis', 'pix']; const first = {}; const cnt = {}; let pixN = 0, pixSame = 0;
  for (let i = 0; i < Math.min(A.r.length, B.r.length); i++) { for (let k = 0; k < 5; k++) { if (k === 4 && !A.r[i][4]) continue; if (k === 4) pixN++; if (A.r[i][k] !== B.r[i][k]) { cnt[names[k]] = (cnt[names[k]] || 0) + 1; if (first[names[k]] === undefined) first[names[k]] = [i, A.r[i][5]]; } else if (k === 4) pixSame++; } }
  console.log(JSON.stringify({ stage: ST, duel: DU, frames: A.r.length, QA, QB, firstDiff: first, diffFrames: cnt, pix: pixSame + '/' + pixN, modes: [...new Set(A.r.map((x) => x[5]))], errs: [A.errs.slice(0, 3), B.errs.slice(0, 3)] }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
