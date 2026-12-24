// 予備の長さと、弾き・受けの別を一覧にする
import { okosu } from './me_rig.mjs'; const g = await okosu(-1150, 2100, 40, []); const { ukeru } = await import('file://' + process.env.HONPEN + '/js/uke.js'); const re = new RegExp(process.argv[2] ?? '^(lr_|ax_|pk_|el_)'); const MM = { ...g.M };
for (const n of Object.keys(MM)) { const c = MM[n]; if (!c?.hit || !re.test(n)) continue; console.log(n.padEnd(10), '当たり', c.hit.map(v => +v.toFixed(2)).join(), '動き出し', c.mv?.[0]?.toFixed(2), '首の鍵', c.ks.slice(0, 3).map(k => k.t.toFixed(2)).join(), ['受けられない', '受けだけ', '弾ける'][ukeru(c)]); } process.exit(0);
