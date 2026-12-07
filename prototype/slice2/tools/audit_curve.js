// 監査（docs/89）：難易度の曲線。組ごとに「その組の最初から始めて、負けずに組を抜ける率」・被弾・所要（模擬秒）・行動の内訳を、bot ごとに測る。
//   node tools/audit_curve.js [runs=200] [bots=human,novice,expert,eager] [stages=1,2,3,4,5]
//   技は実際の遊びに合わせる：ステージ1＝なし、2＝回り斬り、3〜5＝両方。教えの止めは切る（組ごとの独立測定のため）。
//   さらにステージ全体を「チェックポイントあり（0/5/10）・負けても続ける」で通し、クリアまでの負け回数と模擬の時間を出す。
//   出力：標準出力に表、shots/audit/curve.json に全数値。bot の腕は仮定（combat.js の BOTS）。人を測った値ではない。
const path = require('path'), fs = require('fs');
const N = +(process.argv[2] || 200), BOTS = (process.argv[3] || 'human,novice,expert,eager').split(','), STAGES = (process.argv[4] || '1,2,3,4,5').split(',').map(Number);
const out = {};
for (const st of STAGES) {
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + st + '&fresh'), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js');
  const C = window.RIDE.combat, F = C.FIGHTS, SK = process.env.SKILLS, skills = SK === 'none' ? {} : SK === 'mawari' ? { mawari: true } : st === 1 ? {} : st === 2 ? { mawari: true } : { mawari: true, kazenori: true };
  const nSets = F[F.length - 1].set + 1; out[st] = {};
  for (const bot of BOTS) {
    const rows = [];
    for (let s = 0; s < nSets; s++) {
      const e0 = F.findIndex((f) => f.set === s); let ok = 0, dur = 0, hits = 0, ev = {}, tells = 0;
      for (let i = 0; i < N; i++) {
        const S = C.makeSim({ seed: 9000 + st * 977 + s * 131 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, start: e0, skills }), b = C.makeBot(S, bot, 77 + i * 31 + s);
        let n = 0, seen = 0, t0 = 0, done = false;
        while (!S.done && n++ < 120 * 900) { b(); S.step();
          while (seen < S.events.length) { const e = S.events[seen++]; if (e.type === 'fightEnd') { if (!e.won) { done = true; break; } if (e.set !== s || e.last) { ok++; dur += S.rt - t0; done = true; break; } }
            if (e.type === 'fightStart' && seen === 1) t0 = S.rt;
            if (['hit', 'block', 'parry', 'perfect', 'mikiri', 'dodge', 'cut', 'shallow', 'deflected', 'whiff', 'mawari', 'kazenori', 'issen', 'evaded', 'tell', 'punish', 'greed'].includes(e.type)) ev[e.type] = (ev[e.type] || 0) + 1; }
          if (done) break; }
      }
      const per = {}; for (const k in ev) per[k] = +(ev[k] / N).toFixed(2);
      rows.push({ set: s === nSets - 1 ? 'boss' : s + 1, clear: +(ok / N).toFixed(3), sec: ok ? +(dur / ok).toFixed(1) : null, hit: per.hit || 0, ev: per });
    }
    // 全体：チェックポイントあり、負けても続ける（最大 60 回）
    const att = [], tot = []; let capped = 0; const M = Math.min(N, 80);
    for (let i = 0; i < M; i++) { const S = C.makeSim({ seed: 5000 + st * 31 + i, fast: true, seamless: true, flow: true, fights: F, teach: st === 1, restart: true, maxLoss: 60, skills }), b = C.makeBot(S, bot, 3 + i * 17); let n = 0; while (!S.done && n++ < 120 * 6000) { b(); S.step(); } if (S.done && S.done.won) { att.push(S.losses); tot.push(S.rt); } else capped++; }
    const mean = (a) => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null);
    out[st][bot] = { sets: rows, whole: { deathsMean: mean(att), deathsMax: att.length ? Math.max(...att) : null, minMean: tot.length ? +(mean(tot) / 60).toFixed(1) : null, capped } };
    console.log(`\nステージ${st} ${bot}：通すまでの負け 平均 ${mean(att)}（最大 ${att.length ? Math.max(...att) : '-'}）・時間 ${tot.length ? (mean(tot) / 60).toFixed(1) : '-'} 分・打ち切り ${capped}/${M}`);
    console.log('  組   抜ける率  秒    被弾  弾き 一拍 見切り 斬り 一閃 技');
    for (const r of rows) { const e = r.ev; console.log(`  ${String(r.set).padStart(4)}  ${(100 * r.clear).toFixed(0).padStart(5)}%  ${String(r.sec).padStart(5)}  ${String(r.hit).padStart(4)}  ${String(e.parry || 0).padStart(4)} ${String(e.perfect || 0).padStart(4)} ${String(e.mikiri || 0).padStart(5)} ${String(e.cut || 0).padStart(4)} ${String(e.issen || 0).padStart(4)} ${((e.mawari || 0) + (e.kazenori || 0)).toFixed(2)}`); }
  }
}
fs.mkdirSync(path.join(__dirname, '..', 'shots', 'audit'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'shots', 'audit', 'curve' + (process.env.SKILLS ? '_' + process.env.SKILLS : '') + '.json'), JSON.stringify(out, null, 1));
