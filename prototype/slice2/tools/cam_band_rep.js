// cam_band.js の結果を読み、主人公の足の画面の y が「ふだんの帯」から外れるコマを、出来事と突き合わせて並べる（CM、docs/149）。
//   node tools/cam_band_rep.js <cb_s*.json...>   環境変数 BAND（帯の半幅、画の高さの割合。既定 0.06）、MINDUR（外れとして挙げる最短の秒。既定 0.1）
//   帯：遊びのコマ（戦いの既定の画 fz>0.9・寄せの画 cine なし・滑りなし・迎えの画なし・負けの画なし）の足の y の中央値 ± BAND。
//   外れ：遊びの中（phase が duel・intro・clear 以外の遊びの間）で、寄せの画（とどめ）を除き、足の y が帯より下（大きい）か上。続くコマを 1 つの区間にまとめ、区間の出来事（mode・pa・地形・速さの段など）を添える。
const fs = require('fs');
const BAND = +(process.env.BAND || 0.06), MINDUR = +(process.env.MINDUR || 0.1);
const out = [];
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(f, 'utf8')), K = d.K, ix = Object.fromEntries(K.map((k, i) => [k, i])), R = d.rows.map((r) => Object.fromEntries(K.map((k, i) => [k, r[i]])));
  const play = (r) => !r.cine && !r.gl && !r.arr && r.fz > 0.9 && !['defeat', 'falling', 'victory', 'intro', 'arrive', 'title'].includes(r.mode);
  const fy = R.filter(play).map((r) => r.fy).sort((a, b) => a - b), med = fy[Math.floor(fy.length / 2)], p05 = fy[Math.floor(fy.length * 0.05)], p95 = fy[Math.floor(fy.length * 0.95)];
  const hy = R.filter(play).map((r) => r.hy).sort((a, b) => a - b), hmed = hy[Math.floor(hy.length / 2)];
  // 遊びの中（寄せの画・とどめの画は外す。ほかの画＝迎え・滑り・負け・速さの段の寄りは入れる。主人公が画の内に居るべき時）
  const live = (r) => !r.cine && r.phase !== 'clear' && r.phase !== 'title' && r.phase !== 'over' && !(r.arr) && r.mode !== 'title';
  const segs = []; let cur = null;
  R.forEach((r, i) => { const bad = live(r) && (r.fy > med + BAND || r.fy < med - BAND * 2.5); const dir = r.fy > med + BAND ? 'low' : 'high';
    if (bad && cur && cur.dir === dir && i - cur.i1 <= 3) { cur.i1 = i; cur.max = dir === 'low' ? Math.max(cur.max, r.fy) : Math.min(cur.max, r.fy); }
    else if (bad) { cur = { dir, i0: i, i1: i, max: r.fy }; segs.push(cur); } });
  const evs = d.evs || [];
  const rows = segs.map((s) => { const a = R[s.i0], b = R[s.i1], dur = b.t - a.t + 1 / 60, seg = R.slice(s.i0, s.i1 + 1), cnt = (k) => { const m = {}; for (const r of seg) { const v = Array.isArray(r[k]) ? null : r[k]; if (v !== null && v !== '' && v !== 0) m[v] = (m[v] || 0) + 1; } return Object.keys(m).sort((x, y) => m[y] - m[x]).join('/'); };
    const tr = seg.map((r) => r.tr).filter(Boolean), air = tr.some((q) => q[1]), refD = tr.length ? +(tr[tr.length - 1][0] - tr[0][0]).toFixed(2) : 0, ahead = tr.length ? Math.min(...tr.map((q) => q[3])) : 0, lag = tr.length ? Math.max(...tr.map((q) => Math.abs(q[4]))) : 0;
    const ev = evs.filter((e) => e[0] >= a.t - 1.0 && e[0] <= b.t + 0.2 && !/^(k|input|enemy:tell|parry|slash|hp|anim)/.test(e[1])).map((e) => e[1]).filter((v, i, A) => A.indexOf(v) === i).slice(0, 6).join(',');
    const worst = seg.reduce((m, r) => (s.dir === 'low' ? r.fy > m.fy : r.fy < m.fy) ? r : m, seg[0]);
    return { stage: d.stage, shell: d.shell, t0: +a.t.toFixed(2), dur: +dur.toFixed(2), dir: s.dir, fyMax: +s.max.toFixed(3), hyAt: worst.hy, camY: worst.camY, pitch: worst.pitch, fov: worst.fov, set: a.set, mode: cnt('mode'), pa: cnt('pa'), gl: cnt('gl'), phase: cnt('phase'), tier: Math.max(...seg.map((r) => r.tier)), spdT: Math.max(...seg.map((r) => r.spdT)), fz: worst.fz, rest: cnt('rest'), yumi: cnt('yumi'), G: cnt('G'), slowIn: Math.max(...seg.map((r) => r.slowIn)), ten: Math.max(...seg.map((r) => r.ten)), win: Math.max(...seg.map((r) => r.win)), swing: Math.max(...seg.map((r) => r.swing)), air, refD, ahead, lag, ev }; }).filter((r) => r.dur >= MINDUR);
  out.push({ file: f, stage: d.stage, shell: d.shell, end: d.end, frames: R.length, playFrames: fy.length, med: +med.toFixed(3), p05: +p05.toFixed(3), p95: +p95.toFixed(3), headMed: +hmed.toFixed(3), calls: d.calls, tris: d.tris, errs: (d.errs || []).filter((e) => !/serialize Texture/.test(e)).length, nBad: rows.length, badSec: +rows.reduce((a, r) => a + r.dur, 0).toFixed(2), rows });
}
if (process.env.JSONOUT) fs.writeFileSync(process.env.JSONOUT, JSON.stringify(out, null, 1));
for (const o of out) { console.log(`\n## S${o.stage}${o.shell ? '（殻）' : ''}  end=${o.end} コマ=${o.frames} 遊び=${o.playFrames}  足の中央値=${o.med}（5%=${o.p05} 95%=${o.p95}） 頭=${o.headMed}  外れ=${o.nBad} 区間 ${o.badSec} 秒  calls=${o.calls} tris=${o.tris} errs=${o.errs}`);
  for (const r of o.rows) console.log(`  ${String(r.t0).padStart(7)}s ${r.dur.toFixed(2)}s ${r.dir} 足=${r.fyMax} 頭=${r.hyAt} camY=${r.camY} 見下ろし=${r.pitch} fov=${r.fov} 組=${r.set} mode=${r.mode} pa=${r.pa} gl=${r.gl} ph=${r.phase} 段=${r.tier}/${r.spdT} fz=${r.fz} rest=${r.rest} G=${r.G} slow=${r.slowIn} ten=${r.ten} win=${r.win} swing=${r.swing} 宙=${r.air ? 1 : 0} 高さの差=${r.refD} 先=${r.ahead} 遅れ=${r.lag} ev=${r.ev}`); }
