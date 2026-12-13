// 飆（辻風）の強さを頁の bot で測る（docs/150 §18.10）：部品の世界（?tworld=1）・流れの下限 0.6 の入った頁で、無敵なしの bot を負けるまで走らせ、届いた辻を数える。
//   node tools/tsuji_page.js [回数=12] [並べる頁=3] [bot=human] [上限の辻=12] [出力の json]
//   1 回ごとに ?es（飆の seed）と ?seed（bot の seed）を変える。辻の札は誓いでない最初の札を自動で取り、4 つ持っている時は一番古いのを手放す（?endpick=nv&enddrop=0。誓いの一太刀を引くと 1 太刀で倒れ、測りが歪む）。描くのは 20 コマに 1 回（速さのため）
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
const N = +(process.argv[2] || 12), PAR = +(process.argv[3] || 3), BOT = process.argv[4] || 'human', CAP = +(process.argv[5] || 12);
const OUT = process.argv[6] || path.join(__dirname, '..', 'shots', 'tsuji', `tsuji_page_${BOT}.json`);
async function one(b, i) {
  const t0 = Date.now(), es = 500 + i, q = `stage=1&tsuji=1&tworld=1&autostart&bot=${BOT}&seed=${11 + i}&q=low&es=${es}&endpick=nv&enddrop=0&endpickms=300`;
  const { p, errs } = await open(b, 390, 844, 1, q);
  let last = null;
  for (let it = 0; it < 400000; it++) {
    const s = await p.evaluate(() => { const L = window.__slice, R = window.RIDE; for (let i = 0; i < 20; i++) L.tick(1 / 60, i === 19);
      const S = R.combat.sim(); return { tsuji: R.end.run.tsuji, boons: (R.end.run.boons || []).join(','), ui: R.end.ui ? R.end.ui.kind : '', lose: !!R.end.loseEl, ei: S ? S.ei : -1, mode: S ? S.mode : '' }; });
    last = s;
    if (s.ui === 'tsuji' || s.ui === 'drop') { await p.waitForTimeout(350); continue; }
    if (s.lose || s.mode === 'over') break;
    if (s.tsuji >= CAP) break;
    if (Date.now() - t0 > 3000 * 1000) { s.timeout = true; break; }
  }
  await p.close();
  const r = { i, es, tsuji: last.tsuji, capped: last.tsuji >= CAP, boons: last.boons, ei: last.ei, mode: last.mode, realSec: Math.round((Date.now() - t0) / 1000), errs: errs.length, timeout: !!last.timeout };
  console.log(JSON.stringify(r)); return r;
}
(async () => { const b = await launch(), rows = []; let next = +(process.env.FROM || 0);
  await Promise.all(Array.from({ length: PAR }, async () => { while (next < N + (+(process.env.FROM || 0))) { const i = next++; try { rows.push(await one(b, i)); } catch (e) { console.log('err', i, e.message); } } }));
  const v = rows.map((r) => r.tsuji).sort((a, c) => a - c), at = (f) => v[Math.min(v.length - 1, Math.floor(f * v.length))];
  const sum = { bot: BOT, n: v.length, cap: CAP, median: v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null, p25: at(0.25), p75: at(0.75), all: v };
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ sum, rows: rows.sort((a, c) => a.i - c.i) }, null, 1)); console.log('done', JSON.stringify(sum));
  await b.close(); })();
