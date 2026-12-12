// perf_hitch.js の結果を、木ごと・区間ごとに並べた表（Markdown）にする（docs/127 §8）。
//   node tools/perf_table2.js <名> <区間の並び 例 1,2,3,boss1> <見出し=道> [<見出し=道> ...]
//   区間 N は <名>_sN.json、bossN は <名>_sN.json を同じ名で（ボスの区間は別の名で呼ぶ）。各欄は 見出しの順に「/」で区切る。
//   コマ数・ふだんのコマ（js+gap の中央値）・P95・P99・突き出し（中央値を越えた分）>33・>50・>100・最長・突き出しの合計（秒）・shader の組み立て（数）
const fs = require('fs'), path = require('path');
const [NM, SEGS, ...TR] = process.argv.slice(2); const trees = TR.map((x) => x.split('='));
const stat = (dir, st) => { const f = path.join(dir, `${NM}_s${st}.json`), g = path.join(dir, `${NM}_s${st}_frames.json`); if (!fs.existsSync(f) || !fs.existsSync(g)) return null;
  const J = JSON.parse(fs.readFileSync(f)), fr = JSON.parse(fs.readFileSync(g)), m = fr.map((r) => r[2] + r[4]).sort((a, b) => a - b), q = (x) => m[Math.min(m.length - 1, Math.floor(m.length * x))], med = q(0.5), over = m.map((x) => x - med);
  return { n: m.length, med, p95: q(0.95), p99: q(0.99), o33: over.filter((x) => x > 33).length, o50: over.filter((x) => x > 50).length, o100: over.filter((x) => x > 100).length, max: m[m.length - 1], sum: over.filter((x) => x > 33).reduce((s, x) => s + x, 0) / 1000, pr: J.summary.progs, gpu: J.summary.gpuMed }; };
const rows = [];
for (const sg of SEGS.split(',')) { const st = sg.replace('boss', ''); const S = trees.map(([, d]) => stat(d, st)); if (S.every((x) => !x)) continue;
  const f = (k, d = 0) => S.map((x) => (x ? (+x[k]).toFixed(d) : '—')).join(' / ');
  rows.push(`| S${st}${sg.startsWith('boss') ? ' ボス' : ' 始め'} | ${f('n')} | ${f('med', 1)} | ${f('p95', 1)} | ${f('p99', 1)} | ${f('o33')} | ${f('o50')} | ${f('o100')} | ${f('max')} | ${f('sum', 1)} | ${f('pr')} |`); }
console.log(`（各欄は ${trees.map((t) => t[0]).join(' / ')}）\n\n| 区間 | コマ数 | ふだんのコマ ms | P95 | P99 | 突き出し >33 | >50 | >100 | 最長 ms | 突き出しの合計 秒 | shader 組み立て |\n|---|---|---|---|---|---|---|---|---|---|---|\n` + rows.join('\n'));
