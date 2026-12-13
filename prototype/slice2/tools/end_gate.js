// エンドの画の門（docs/150 §2.5・§8.5）：時刻の状態ごとに、本編の同じ世界と同じ条件で撮って測り、並べ画を作る。
//   node tools/end_gate.js [出力のフォルダ] [秒の列=3,12,24]
//   1) art_metrics.js で撮る（固めた時計・UI を隠す・空だけの画も）　2) art_pair.js で描く回数と三角形　3) end_gate.py で数と合否と並べ画
//   合否の線（自動。質の合格ではなく「壊れていない」の確かめ＝開発の柱）：T3 暗い画素 ≤1%、T13 平らな塊が本編の最悪 +1 以下、空・上・下の輝度が本編の幅 ±0.08 の中、描く回数 ≤145、三角形 ≤130k。
//   人の目：並べ画（end_gate.jpg）を統括が見る。通った状態だけを js/end.js の STATES の ok にする
const path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots', 'end', 'gate')), SECS = process.argv[3] || '3,12,24';
const E = 'end=1&es=42';
const LIST = [['ref_s1', 'stage=1'], ['end_s1day', `stage=1&${E}`], ['end_s1yoi', `stage=1&${E}&endstate=s1yoi`], ['ref_s2', 'stage=2'], ['end_s2nishi', `stage=2&${E}&el=1&ef=0`], ['end_s2kata', `stage=2&${E}&el=1&ef=1`]];
fs.mkdirSync(OUT, { recursive: true });
const arg = LIST.map(([n, q]) => n + '=' + q).join(';');
cp.execFileSync('node', [path.join(__dirname, 'art_metrics.js'), OUT, arg, SECS], { stdio: 'inherit' });
const pair = cp.execFileSync('node', [path.join(__dirname, 'art_pair.js'), path.join(OUT, 'pair'), arg, SECS], { maxBuffer: 1e8 }).toString().trim().split('\n').pop();
fs.writeFileSync(path.join(OUT, 'budget.json'), pair);
cp.execFileSync('python3', [path.join(__dirname, 'end_gate.py'), OUT, SECS, ...LIST.map((x) => x[0])], { stdio: 'inherit' });
