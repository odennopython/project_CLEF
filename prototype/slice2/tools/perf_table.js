// perf_hitch.js の結果から、前と後の表（Markdown）を作る（docs/127 §5）。
//   node tools/perf_table.js <前の shots/perf の道> <後の shots/perf の道> [前の名=before] [後の名=after]
//   区間ごと（s1・boss_s1 …）に：コマ数、ふだんのコマ（中央値）、P95・P99、50ms を越えたコマ（絶対）、中央値を越えた分が 33・50・100ms を越えたコマ、一番長いコマ、越えた分の合計（秒）
const fs = require('fs'), path = require('path');
const [A, B, NA = 'before', NB = 'after'] = process.argv.slice(2);
const stat = (dir, nm) => { const f = path.join(dir, nm + '.json'), g = path.join(dir, nm + '_frames.json'); if (!fs.existsSync(f) || !fs.existsSync(g)) return null;
  const fr = JSON.parse(fs.readFileSync(g)), m = fr.map((r) => r[2] + r[4]).sort((a, b) => a - b), q = (x) => m[Math.min(m.length - 1, Math.floor(m.length * x))], med = q(0.5), over = m.map((x) => x - med);
  return { n: m.length, med, p95: q(0.95), p99: q(0.99), abs50: m.filter((x) => x > 50).length, o33: over.filter((x) => x > 33).length, o50: over.filter((x) => x > 50).length, o100: over.filter((x) => x > 100).length, max: m[m.length - 1], sum: over.filter((x) => x > 33).reduce((s, x) => s + x, 0) / 1000 }; };
const rows = [];
for (const seg of ['s1', 's2', 's3', 's4', 's5', 'boss_s1', 'boss_s2', 'boss_s3', 'boss_s4', 'boss_s5']) {
  const nmA = seg.startsWith('boss') ? NA + '_' + seg : NA + '_' + seg, nmB = seg.startsWith('boss') ? NB + '_' + seg : NB + '_' + seg, a = stat(A, nmA), b = stat(B, nmB); if (!a && !b) continue;
  const f = (x, k, d = 0) => (x ? (+x[k]).toFixed(d) : '—');
  rows.push(`| ${seg.replace('boss_s', 'S').replace(/^s/, 'S') + (seg.startsWith('boss') ? ' ボス' : ' 始め')} | ${f(a, 'n')} / ${f(b, 'n')} | ${f(a, 'med', 1)} / ${f(b, 'med', 1)} | ${f(a, 'p95', 1)} / ${f(b, 'p95', 1)} | ${f(a, 'p99', 1)} / ${f(b, 'p99', 1)} | ${f(a, 'o33')} / ${f(b, 'o33')} | ${f(a, 'o50')} / ${f(b, 'o50')} | ${f(a, 'o100')} / ${f(b, 'o100')} | ${f(a, 'max')} / ${f(b, 'max')} | ${f(a, 'sum', 1)} / ${f(b, 'sum', 1)} |`); }
console.log('| 区間 | コマ数 | 中央値 ms | P95 | P99 | 突き出し >33 | >50 | >100 | 最長 ms | 突き出しの合計 秒 |\n|---|---|---|---|---|---|---|---|---|---|\n' + rows.join('\n'));
console.log('\n（各欄は 前 / 後。CPU×4、195×422、q=low。突き出し＝そのコマの js+gap − 区間の中央値）');
